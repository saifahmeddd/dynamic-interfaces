"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { BranchHealth, PrimitiveStatus } from "@/types";

interface BranchHealthPanelProps {
  data?: BranchHealth[] | null;
  status?: PrimitiveStatus;
}

const HEALTH_DOT: Record<BranchHealth["status"], string> = {
  healthy: "bg-success",
  failing: "bg-danger animate-pulse",
  stale: "bg-warning",
};

const HEALTH_BADGE: Record<BranchHealth["status"], string> = {
  healthy: "bg-success/15 text-success border-success/30",
  failing: "bg-danger/15 text-danger border-danger/30",
  stale: "bg-warning/15 text-warning border-warning/30",
};

const HEALTH_LEFT: Record<BranchHealth["status"], string> = {
  healthy: "border-l-success",
  failing: "border-l-danger",
  stale: "border-l-warning",
};

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function BranchHealthPanel({ data, status }: BranchHealthPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28 rounded" />
            <Skeleton className="h-2.5 w-20 rounded" />
          </div>
          <Skeleton className="h-5 w-6 rounded-full" />
        </div>
        <div className="space-y-1.5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-2.5 rounded-lg border border-border/40 bg-background/60 px-3 py-2">
              <Skeleton className="w-2 h-2 rounded-full shrink-0" />
              <div className="flex-1 space-y-1">
                <Skeleton className="h-3 w-3/4 rounded" />
                <Skeleton className="h-2.5 w-1/2 rounded" />
              </div>
              <Skeleton className="h-4 w-12 rounded shrink-0" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 h-full flex flex-col items-center justify-center gap-2">
        <div className="w-8 h-8 rounded-full bg-danger/10 border border-danger/20 flex items-center justify-center">
          <span className="text-danger text-sm font-bold font-mono">!</span>
        </div>
        <p className="text-xs text-danger font-medium">Failed to load branch health</p>
        <p className="text-[11px] text-textmuted">Check GitHub connector</p>
      </div>
    );
  }

  const branches = (data ?? []).slice().sort((a, b) => {
    const order = { failing: 0, stale: 1, healthy: 2 };
    return order[a.status] - order[b.status];
  });
  const failing = branches.filter((b) => b.status === "failing").length;
  const stale = branches.filter((b) => b.status === "stale").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Branch Health</h3>
          {(failing > 0 || stale > 0) ? (
            <p className="text-[11px] mt-0.5">
              {failing > 0 && <span className="text-danger">{failing} failing</span>}
              {failing > 0 && stale > 0 && <span className="text-border/60 mx-1">·</span>}
              {stale > 0 && <span className="text-warning">{stale} stale</span>}
            </p>
          ) : (
            <p className="text-[11px] text-success mt-0.5">All branches healthy</p>
          )}
        </div>
        <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full tabular-nums">
          {branches.length}
        </span>
      </div>

      {branches.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No branches tracked</p>
          <p className="text-[11px] text-textmuted">Connect GitHub to monitor branches</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {branches.map((branch, i) => (
            <div
              key={`${branch.repo}-${branch.branch}-${i}`}
              className={`flex items-center gap-2.5 rounded-lg border-l-2 border border-border/50 bg-background/60 px-3 py-2 ${HEALTH_LEFT[branch.status]}`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${HEALTH_DOT[branch.status]}`} />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-textprimary font-mono truncate">{branch.branch}</p>
                <p className="text-[10.5px] text-textmuted font-mono">{branch.repo}</p>
              </div>
              <div className="shrink-0 flex flex-col items-end gap-1">
                <span className={`text-[10.5px] font-mono px-1.5 py-0.5 rounded border ${HEALTH_BADGE[branch.status]}`}>
                  {branch.status}
                </span>
                <span className="text-[10.5px] font-mono text-textmuted tabular-nums">{timeAgo(branch.lastCommit)}</span>
              </div>
              {branch.openPRs > 0 && (
                <span className="shrink-0 text-[10.5px] font-mono text-engineer bg-engineer/10 border border-engineer/20 px-1.5 py-0.5 rounded tabular-nums">
                  {branch.openPRs} PR
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
