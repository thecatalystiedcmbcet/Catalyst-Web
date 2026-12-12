"use client";

import * as React from "react";
import { Database, HardDrive, RefreshCw } from "lucide-react";

interface Usage {
  storage: { usedBytes: number; limitBytes: number; files: number };
  database: { usedBytes: number | null; limitBytes: number };
  updatedAt: string;
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

function Meter({
  icon: Icon,
  label,
  used,
  limit,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  used: number | null;
  limit: number;
  hint?: string;
}) {
  const pct = used === null ? 0 : Math.min(100, (used / limit) * 100);
  // Amber from 70%, red from 90%: the point where it is time to clean up or upgrade.
  const color = pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-400" : "bg-emerald-400";
  return (
    <div className="space-y-1.5" title={hint}>
      <div className="flex items-center justify-between text-[11px] font-secondary">
        <span className="flex items-center gap-1.5 text-white/70">
          <Icon className="h-3.5 w-3.5" />
          {label}
        </span>
        <span className="text-white/50 tabular-nums">
          {used === null ? "n/a" : `${formatBytes(used)} / ${formatBytes(limit)}`}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${used === null ? 0 : Math.max(pct, 1)}%` }}
        />
      </div>
      {hint && used === null && <p className="text-[10px] leading-snug text-white/40">{hint}</p>}
    </div>
  );
}

/** Storage and database usage against the plan quotas, for the admin sidebar. */
export default function UsageStatus() {
  const [usage, setUsage] = React.useState<Usage | null>(null);
  const [error, setError] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/usage", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setUsage(await res.json());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-3 group-data-[collapsible=icon]:hidden">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-secondary uppercase tracking-widest text-white/40">Usage</span>
        <button
          onClick={load}
          disabled={loading}
          aria-label="Refresh usage"
          className="text-white/40 hover:text-white transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {error && !usage ? (
        <p className="text-[11px] font-secondary text-white/50">Could not load usage.</p>
      ) : usage ? (
        <>
          <Meter
            icon={HardDrive}
            label="Storage"
            used={usage.storage.usedBytes}
            limit={usage.storage.limitBytes}
            hint={`${usage.storage.files} files`}
          />
          <Meter
            icon={Database}
            label="Database"
            used={usage.database.usedBytes}
            limit={usage.database.limitBytes}
            hint={usage.database.usedBytes === null ? "Run migration 0006_usage_stats.sql to enable" : undefined}
          />
        </>
      ) : (
        <div className="space-y-3 animate-pulse">
          <div className="h-8 rounded bg-white/5" />
          <div className="h-8 rounded bg-white/5" />
        </div>
      )}
    </div>
  );
}
