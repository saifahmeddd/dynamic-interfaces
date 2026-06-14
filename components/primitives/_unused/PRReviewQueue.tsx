"use client";

import type { PRItem, PrimitiveStatus } from "@/types";

interface PRReviewQueueProps {
  data?: PRItem[];
  status: PrimitiveStatus;
}

const CI_STYLES: Record<PRItem["ciStatus"], string> = {
  passing: "text-success",
  failing: "text-danger",
  pending: "text-warning",
};

function PRReviewQueueSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-28 bg-border rounded" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
          <div className="h-8 w-8 rounded-full bg-border shrink-0" />
          <div className="flex flex-col gap-1.5 flex-1">
            <div className="h-3 w-3/4 bg-border rounded" />
            <div className="h-3 w-1/2 bg-border rounded" />
          </div>
          <div className="h-5 w-14 bg-border rounded shrink-0" />
        </div>
      ))}
    </div>
  );
}

function waitLabel(createdAt: string): string {
  const ms = Date.now() - new Date(createdAt).getTime();
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default function PRReviewQueue({ data, status }: PRReviewQueueProps) {
  if (status === "loading" || status === "empty") return <PRReviewQueueSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">GitHub unavailable</span>
      </div>
    );
  }

  const items = data ?? [];

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Review Queue
        </span>
        <span className="text-xs font-mono text-textmuted">{items.length} waiting</span>
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-textmuted font-sans">No reviews pending</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {items.map((pr) => (
            <div key={pr.id} className="px-4 py-3 flex items-center gap-3 hover:bg-border/20 transition-colors">
              <div className="shrink-0 w-8 h-8 rounded-full bg-engineer/20 flex items-center justify-center">
                <span className="text-xs font-mono text-engineer">PR</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-textprimary font-sans truncate">{pr.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs font-mono text-textmuted">{pr.repo}</span>
                  <span className={`text-xs font-mono ${CI_STYLES[pr.ciStatus]}`}>
                    ● {pr.ciStatus}
                  </span>
                </div>
              </div>
              <span className="shrink-0 text-xs font-mono text-warning">
                {waitLabel(pr.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
