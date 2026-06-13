"use client";

import type { ZeplinComponentStats, PrimitiveStatus } from "@/types";

interface AssetLibraryStatusProps {
  data?: ZeplinComponentStats | null;
  status?: PrimitiveStatus;
}

export function AssetLibraryStatus({ data, status }: AssetLibraryStatusProps) {
  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-textmuted text-xs">Connect Zeplin for library stats.</p>
      </div>
    );
  }

  const { totalComponents, outdatedComponents, coveragePercent, lastSyncedAt } =
    data;

  const lastSynced = new Date(lastSyncedAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  const healthColor =
    coveragePercent >= 80
      ? "text-success"
      : coveragePercent >= 60
      ? "text-warning"
      : "text-danger";

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-textprimary uppercase tracking-wider">
          Component Library
        </h3>
        <span className={`text-sm font-mono font-bold ${healthColor}`}>
          {coveragePercent}%
        </span>
      </div>

      <div className="h-1 rounded-full bg-border overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            coveragePercent >= 80
              ? "bg-success"
              : coveragePercent >= 60
              ? "bg-warning"
              : "bg-danger"
          }`}
          style={{ width: `${coveragePercent}%` }}
        />
      </div>

      <div className="flex gap-4 pt-1">
        <div>
          <span className="text-base font-mono text-textprimary">{totalComponents}</span>
          <span className="text-xs text-textmuted ml-1">total</span>
        </div>
        <div>
          <span className="text-base font-mono text-warning">{outdatedComponents}</span>
          <span className="text-xs text-textmuted ml-1">outdated</span>
        </div>
      </div>

      <p className="text-[10px] text-textmuted">Synced {lastSynced}</p>
    </div>
  );
}
