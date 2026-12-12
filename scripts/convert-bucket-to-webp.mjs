#!/usr/bin/env node
/**
 * One-off migration: convert every raster image in the Supabase "image" bucket to WebP.
 *
 * Photos are handled strictly ONE AT A TIME, each going through the full sequence before the
 * next one starts:
 *   1. download the original   2. convert to WebP   3. upload the .webp   4. point every
 *   database reference at the new URL   5. verify   6. delete the original from the bucket
 * so a failure at any step only ever affects that one photo, and the original is never
 * deleted unless the new file is uploaded AND every reference was updated.
 *
 * Usage (from the project root):
 *   node --env-file=.env scripts/convert-bucket-to-webp.mjs              # dry run: reports only
 *   node --env-file=.env scripts/convert-bucket-to-webp.mjs --apply      # do it, photo by photo
 * Options:
 *   --limit N              only process the first N photos (try 1 first)
 *   --keep-old             do not delete originals
 *   --include-unreferenced also convert/delete files no database row points at (skipped by
 *                          default, because something outside the database might use them)
 *
 * Re-running is safe: finished photos no longer exist as originals, and a leftover .webp from
 * an interrupted run is reused. Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 */
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const BUCKET = "image";
const QUALITY = 90; // visually lossless for photos
const MAX_DIMENSION = 3840; // never enlarges
const CONVERTIBLE = new Set(["png", "jpg", "jpeg", "avif", "tiff", "tif", "bmp", "heic"]);
// Tables scanned for references to the old URLs (every text / array / jsonb column).
const TABLES = [
  "achievements",
  "campus_statistics",
  "catalyst_matrix",
  "catalyst_timeline",
  "certificate_requests",
  "events",
  "execom_members",
  "execom_sections",
  "members",
  "pioneers",
  "site_settings",
];

const apply = process.argv.includes("--apply");
const keepOld = process.argv.includes("--keep-old");
const includeUnreferenced = process.argv.includes("--include-unreferenced");
const limitArg = process.argv.indexOf("--limit");
const limit = limitArg > -1 ? Number(process.argv[limitArg + 1]) : Infinity;

let url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (run with --env-file=.env).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const publicUrl = (path) => db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
const fmt = (b) => (b / 1024 / 1024).toFixed(2) + " MB";
const extOf = (p) => (p.includes(".") ? p.split(".").pop().toLowerCase() : "");

/** Recursively list every object path in the bucket. */
async function listAll(prefix = "") {
  const out = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await db.storage.from(BUCKET).list(prefix, { limit: 100, offset });
    if (error) throw error;
    if (!data.length) break;
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) out.push(...(await listAll(path))); // folder
      else out.push({ path, size: item.metadata?.size ?? 0 });
    }
    if (data.length < 100) break;
  }
  return out;
}

console.log(`Mode: ${apply ? "APPLY" : "DRY RUN (no changes)"}${apply && !keepOld ? " (originals are deleted after each photo)" : ""}`);
const files = await listAll();
const existing = new Set(files.map((f) => f.path));
const todo = files.filter((f) => CONVERTIBLE.has(extOf(f.path)));
const skipped = files.filter((f) => !CONVERTIBLE.has(extOf(f.path)));
console.log(`Bucket "${BUCKET}": ${files.length} files, ${todo.length} to convert, ${skipped.length} left as-is`);
if (skipped.length) {
  const kinds = {};
  skipped.forEach((f) => (kinds[extOf(f.path) || "(none)"] = (kinds[extOf(f.path) || "(none)"] || 0) + 1));
  console.log("  left as-is:", JSON.stringify(kinds), "(webp already done, svg/gif kept, etc.)");
}

// ---- load every table once; kept up to date in memory as rows are updated ----
const cache = new Map(); // table -> rows
for (const table of TABLES) {
  const { data, error } = await db.from(table).select("*");
  if (error) console.warn(`DB: skipping ${table}: ${error.message}`);
  else cache.set(table, data);
}

/** Replace oldUrl with newUrl inside any value (string, array or jsonb). */
function rewrite(value, oldUrl, newUrl) {
  if (typeof value === "string") return value.includes(oldUrl) ? value.split(oldUrl).join(newUrl) : value;
  if (Array.isArray(value)) return value.map((v) => rewrite(v, oldUrl, newUrl));
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rewrite(v, oldUrl, newUrl)]));
  return value;
}

/** Rows (with their table) whose data mentions this URL. */
function referencesTo(oldUrl) {
  const hits = [];
  for (const [table, rows] of cache) for (const row of rows) if (JSON.stringify(row).includes(oldUrl)) hits.push({ table, row });
  return hits;
}

const queue = todo;
let before = 0;
let after = 0;
let converted = 0;
let failed = 0;
const unreferenced = [];

for (const [i, f] of queue.entries()) {
  if (converted + failed >= limit) break; // --limit counts photos actually processed
  const newPath = f.path.replace(/\.[^./]+$/, ".webp");
  const oldUrl = publicUrl(f.path);
  const newUrl = publicUrl(newPath);
  const tag = `[${i + 1}/${queue.length}] ${f.path}`;
  const refs = referencesTo(oldUrl);

  if (!refs.length && !includeUnreferenced) {
    unreferenced.push(f.path);
    console.log(`${tag} skipped: no database row uses it`);
    continue;
  }
  if (!apply) {
    console.log(`${tag} (${fmt(f.size)}) -> ${newPath}  [${refs.length} DB reference(s)]`);
    before += f.size;
    continue;
  }

  try {
    // 1-3. download, convert, upload (reuse a .webp left by an interrupted run)
    let inSize = f.size;
    let outSize = 0;
    if (existing.has(newPath)) {
      console.log(`${tag}: ${newPath} already exists, reusing it`);
    } else {
      const { data: blob, error: dlErr } = await db.storage.from(BUCKET).download(f.path);
      if (dlErr) throw dlErr;
      const input = Buffer.from(await blob.arrayBuffer());
      const output = await sharp(input)
        .rotate() // honour EXIF orientation
        .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
        .webp({ quality: QUALITY, effort: 5 })
        .toBuffer();
      if (output.length > input.length * 1.05) {
        console.log(`${tag} skipped: WebP (${fmt(output.length)}) is larger than the original (${fmt(input.length)})`);
        continue;
      }
      const { error: upErr } = await db.storage
        .from(BUCKET)
        .upload(newPath, output, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
      if (upErr) throw upErr;
      existing.add(newPath);
      inSize = input.length;
      outSize = output.length;
    }

    // 4. repoint every database reference at the new file
    for (const { table, row } of refs) {
      const changes = {};
      for (const [col, val] of Object.entries(row)) {
        if (col === "id" || val == null) continue;
        const next = rewrite(val, oldUrl, newUrl);
        if (JSON.stringify(next) !== JSON.stringify(val)) changes[col] = next;
      }
      if (row.id === undefined) throw new Error(`${table} row has no id column, cannot update`);
      const { error: updErr } = await db.from(table).update(changes).eq("id", row.id);
      if (updErr) throw new Error(`${table} ${row.id}: ${updErr.message}`);
      Object.assign(row, changes); // keep the cache current
    }

    // 5. verify: the new file is reachable and no row still points at the old one
    const check = await fetch(newUrl, { method: "HEAD" });
    if (!check.ok) throw new Error(`new file not reachable (HTTP ${check.status}), keeping the original`);
    if (referencesTo(oldUrl).length) throw new Error("some references still point at the original, keeping it");

    // 6. only now remove the original
    if (!keepOld) {
      const { error: delErr } = await db.storage.from(BUCKET).remove([f.path]);
      if (delErr) throw new Error(`could not delete original: ${delErr.message}`);
    }

    converted++;
    before += inSize;
    after += outSize || inSize;
    console.log(
      `${tag}: ${fmt(inSize)} -> ${outSize ? fmt(outSize) : "(existing)"}, ${refs.length} reference(s) updated${keepOld ? "" : ", original deleted"}`
    );
  } catch (err) {
    failed++;
    console.error(`${tag} FAILED (original left in place): ${err.message || err}`);
  }
}

if (!apply) {
  console.log(`\nDry run: ${Math.min(limit, queue.length - unreferenced.length)} photos would be converted, ${fmt(before)} total.`);
} else {
  console.log(`\nDone: ${converted} converted, ${failed} failed. ${fmt(before)} -> ${fmt(after)}`);
}
if (unreferenced.length) {
  console.log(`\n${unreferenced.length} file(s) skipped because no database row uses them (re-run with --include-unreferenced to convert them too):`);
  unreferenced.forEach((p) => console.log("  " + p));
}
