"use client";

import type { IssueItem, PrimitiveStatus } from "@/types";

interface IssueQueueProps {
  data?: IssueItem[];
  status: PrimitiveStatus;
}

const PRIORITY_STYLES: Record<IssueItem["priority"], string> = {
  urgent: "text-danger",
  high: "text-warning",
  medium: "text-engineer",
  low: "text-textmuted",
};

const PRIORITY_LABELS: Record<IssueItem["priority"], string> = {
  urgent: "!!",
  high: "!",
  medium: "—",
  low: "·",
};

function IssueQueueSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-24 bg-border rounded" />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-2 py-1.5 border-b border-border/50 last:border-0">
          <div className="h-3 w-3 bg-border rounded shrink-0" />
          <div className="h-3 w-12 bg-border rounded shrink-0" />
          <div className="h-3 flex-1 bg-border rounded" />
          <div className="h-4 w-16 bg-border rounded" />
        </div>
      ))}
    </div>
  );
}

export default function IssueQueue({ data, status }: IssueQueueProps) {
  if (status === "loading" || status === "empty") return <IssueQueueSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Linear unavailable</span>
      </div>
    );
  }

  const items = data ?? [];

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Assigned Issues
        </span>
        <span className="text-xs font-mono text-textmuted">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-textmuted font-sans">No assigned issues</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {items.map((issue) => (
            <div key={issue.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-border/20 transition-colors">
              <span className={`shrink-0 text-sm font-mono font-bold w-4 text-center ${PRIORITY_STYLES[issue.priority]}`}>
                {PRIORITY_LABELS[issue.priority]}
              </span>
              <span className="shrink-0 text-xs font-mono text-textmuted w-16 truncate">
                {issue.id}
              </span>
              <span className="flex-1 text-sm text-textprimary font-sans truncate">
                {issue.title}
              </span>
              <span className="shrink-0 text-xs font-mono px-1.5 py-0.5 rounded bg-border/60 text-textmuted">
                {issue.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
