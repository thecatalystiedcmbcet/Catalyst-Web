import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";

// Supabase Free plan quotas; override with env vars if the project is on another plan.
const STORAGE_LIMIT_BYTES = Number(process.env.SUPABASE_STORAGE_LIMIT_MB || 1024) * 1024 * 1024;
const DB_LIMIT_BYTES = Number(process.env.SUPABASE_DB_LIMIT_MB || 500) * 1024 * 1024;

// Listing every file is a handful of API calls, so reuse the result for a minute.
const CACHE_MS = 60_000;
let cached: { at: number; body: UsageBody } | null = null;

interface UsageBody {
  storage: { usedBytes: number; limitBytes: number; files: number };
  database: { usedBytes: number | null; limitBytes: number };
  updatedAt: string;
}

function serviceClient() {
  let url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  if (url.endsWith("/")) url = url.slice(0, -1);
  if (url.endsWith("/rest/v1")) url = url.slice(0, -8);
  return createSupabaseClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY || "", {
    auth: { persistSession: false },
  });
}

type Db = ReturnType<typeof serviceClient>;

/** Total bytes and file count under a bucket (folders are walked recursively). */
async function bucketUsage(db: Db, bucket: string, prefix = ""): Promise<{ bytes: number; files: number }> {
  let bytes = 0;
  let files = 0;
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 100, offset });
    if (error) throw error;
    if (!data.length) break;
    for (const item of data) {
      if (item.id === null) {
        const sub = await bucketUsage(db, bucket, prefix ? `${prefix}/${item.name}` : item.name);
        bytes += sub.bytes;
        files += sub.files;
      } else {
        bytes += Number(item.metadata?.size ?? 0);
        files += 1;
      }
    }
    if (data.length < 100) break;
  }
  return { bytes, files };
}

export async function GET() {
  // Any signed-in admin (same rule as the admin layout).
  const authClient = await createServerClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server is missing SUPABASE_SERVICE_ROLE_KEY" }, { status: 500 });
  }

  if (cached && Date.now() - cached.at < CACHE_MS) {
    return NextResponse.json(cached.body);
  }

  try {
    const db = serviceClient();

    const { data: buckets, error: bucketsErr } = await db.storage.listBuckets();
    if (bucketsErr) throw bucketsErr;
    let usedBytes = 0;
    let files = 0;
    for (const b of buckets) {
      const u = await bucketUsage(db, b.name);
      usedBytes += u.bytes;
      files += u.files;
    }

    // Needs supabase/migrations/0006_usage_stats.sql; until it is applied the size is unknown.
    const { data: dbSize, error: dbErr } = await db.rpc("get_db_size");
    const databaseBytes = dbErr || dbSize == null ? null : Number(dbSize);

    const body: UsageBody = {
      storage: { usedBytes, limitBytes: STORAGE_LIMIT_BYTES, files },
      database: { usedBytes: databaseBytes, limitBytes: DB_LIMIT_BYTES },
      updatedAt: new Date().toISOString(),
    };
    cached = { at: Date.now(), body };
    return NextResponse.json(body);
  } catch (err) {
    console.error("[admin usage]", err);
    return NextResponse.json({ error: "Could not read usage" }, { status: 500 });
  }
}
