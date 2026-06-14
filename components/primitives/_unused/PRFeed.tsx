"use client";

import type { PRItem, PrimitiveStatus } from "@/types";

interface PRFeedProps {
  data?: PRItem[];
  status: PrimitiveStatus;
}

const STATUS_STYLES: Record<PRItem["status"], string> = {
  open: "bg-engineer/15 text-engineer border-engineer/30",
  draft: "bg-warning/15 text-warning border-warning/30",
  review_requested: "bg-cto/15 text-cto border-cto/30",
};

const STATUS_LABELS: Record<PRItem["status"], string> = {
  open: "Open",
  draft: "Draft",
  review_requested: "Review",
};

const CI_STYLES: Record<PRItem["ciStatus"], string> = {
  passing: "text-success",
  failing: "text-danger",
  pending: "text-warning",
};

const CI_ICONS: Record<PRItem["ciStatus"], string> = {
  passing: "●",
  failing: "●",
  pending: "○",
};

function PRFeedSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-24 bg-border rounded" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col gap-1.5 py-2 border-b border-border/50 last:border-0">
          <div className="h-3 w-3/4 bg-border rounded" />
          <div className="flex gap-2">
            <div className="h-3 w-16 bg-border rounded" />
            <div className="h-3 w-12 bg-border rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function PRFeed({ data, status }: PRFeedProps) {
  if (status === "loading" || status === "empty") return <PRFeedSkeleton />;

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
          My Pull Requests
        </span>
        <span className="text-xs font-mono text-textmuted">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-textmuted font-sans">No open pull requests</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {items.map((pr) => (
            <div key={pr.id} className="px-4 py-3 hover:bg-border/20 transition-colors">
              <div className="flex items-start gap-2 mb-1.5">
                <span
                  className={`shrink-0 mt-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded border ${STATUS_STYLES[pr.status]}`}
                >
                  {STATUS_LABELS[pr.status]}
                </span>
                <span className="text-sm text-textprimary font-sans leading-snug line-clamp-2">
                  {pr.title}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-textmuted">{pr.repo}</span>
                <span className={`text-xs font-mono ${CI_STYLES[pr.ciStatus]}`}>
                  {CI_ICONS[pr.ciStatus]} CI {pr.ciStatus}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
