"use client";

import type { IssueItem, PrimitiveStatus } from "@/types";

interface BlockerListProps {
  data?: IssueItem[];
  status: PrimitiveStatus;
}

function BlockerListSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-20 bg-border rounded" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
          <div className="h-5 w-5 rounded bg-border shrink-0" />
          <div className="flex flex-col gap-1 flex-1">
            <div className="h-3 w-2/3 bg-border rounded" />
            <div className="h-3 w-1/3 bg-border rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function BlockerList({ data, status }: BlockerListProps) {
  if (status === "loading" || status === "empty") return <BlockerListSkeleton />;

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
          Blockers
        </span>
        <span className="text-xs font-mono text-danger">{items.length} active</span>
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-success font-sans">No active blockers</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {items.map((issue) => (
            <div key={issue.id} className="px-4 py-3 flex items-start gap-3 hover:bg-border/20 transition-colors">
              <div className="shrink-0 mt-0.5 w-5 h-5 rounded bg-danger/20 border border-danger/40 flex items-center justify-center">
                <span className="text-[10px] font-mono text-danger font-bold">!</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-textprimary font-sans truncate">{issue.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs font-mono text-textmuted">{issue.id}</span>
                  {issue.assignee && (
                    <span className="text-xs font-sans text-textmuted">→ {issue.assignee}</span>
                  )}
                </div>
              </div>
              {issue.dueDate && (
                <span className="shrink-0 text-xs font-mono text-warning">
                  due {issue.dueDate}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
