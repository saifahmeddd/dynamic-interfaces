"use client";

import type { BranchHealth, PrimitiveStatus } from "@/types";

interface BranchHealthPanelProps {
  data?: BranchHealth[] | null;
  status?: PrimitiveStatus;
}

const HEALTH_STYLE: Record<BranchHealth["status"], string> = {
  healthy: "text-success bg-success/10 border-success/20",
  failing: "text-danger bg-danger/10 border-danger/20",
  stale: "text-warning bg-warning/10 border-warning/20",
};

const HEALTH_DOT: Record<BranchHealth["status"], string> = {
  healthy: "bg-success",
  failing: "bg-danger",
  stale: "bg-warning",
};

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function BranchHealthPanel({ data }: BranchHealthPanelProps) {
  const branches = data ?? [];
  const failing = branches.filter((b) => b.status === "failing").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Branch Health</h3>
        {failing > 0 ? (
          <span className="text-xs bg-danger/10 text-danger rounded-full px-2 py-0.5">
            {failing} failing
          </span>
        ) : (
          <span className="text-xs text-success">All healthy</span>
        )}
      </div>

      {branches.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No branches tracked.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {branches.map((branch, i) => (
            <div
              key={`${branch.repo}-${branch.branch}-${i}`}
              className="flex items-center gap-3 rounded-lg border border-border bg-background/40 p-2.5"
            >
              <div className={`w-2 h-2 rounded-full shrink-0 ${HEALTH_DOT[branch.status]}`} />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-textprimary font-mono truncate">{branch.branch}</p>
                <p className="text-[10px] text-textmuted font-mono">
                  {branch.repo} · {timeAgo(branch.lastCommit)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {branch.openPRs > 0 && (
                  <span className="text-[10px] font-mono text-textmuted">{branch.openPRs} PR{branch.openPRs !== 1 ? "s" : ""}</span>
                )}
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${HEALTH_STYLE[branch.status]}`}>
                  {branch.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
