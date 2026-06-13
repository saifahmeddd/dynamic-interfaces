"use client";

import type { ClickUpBlockerDetail, PrimitiveStatus } from "@/types";

interface BlockerFeedProps {
  data?: ClickUpBlockerDetail[] | null;
  status?: PrimitiveStatus;
}

function AgeBadge({ days }: { days: number }) {
  const color = days >= 5 ? "text-danger bg-danger/10" : days >= 2 ? "text-warning bg-warning/10" : "text-textmuted bg-border/30";
  return (
    <span className={`text-[10px] font-mono rounded px-1.5 py-0.5 ${color}`}>
      {days}d
    </span>
  );
}

export function BlockerFeed({ data, status }: BlockerFeedProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-success/20 bg-success/5 p-4 flex items-center gap-3">
        <span className="text-success text-lg">✓</span>
        <div>
          <p className="text-sm font-medium text-success">No active blockers</p>
          <p className="text-xs text-textmuted">All tasks are unblocked</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-danger animate-pulse" />
          <h3 className="text-sm font-semibold text-textprimary">Active Blockers</h3>
        </div>
        <span className="text-xs font-mono text-danger bg-danger/10 rounded px-2 py-0.5">
          {data.length}
        </span>
      </div>

      {/* Blocker list */}
      <div className="divide-y divide-border/30 max-h-[300px] overflow-y-auto">
        {data.map((blocker) => (
          <a
            key={blocker.id}
            href={blocker.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex gap-3 px-4 py-3 hover:bg-border/10 transition-colors group"
          >
            {/* Left danger stripe */}
            <div className="w-0.5 rounded-full bg-danger/60 flex-shrink-0 self-stretch" />

            {/* Content */}
            <div className="flex-1 min-w-0 space-y-1">
              <p className="text-xs font-medium text-textprimary line-clamp-2 group-hover:text-pm transition-colors">
                {blocker.name}
              </p>
              {blocker.blockedBy.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {blocker.blockedBy.map((reason, i) => (
                    <span key={i} className="text-[10px] text-textmuted bg-border/30 rounded px-1.5 py-0.5 flex items-center gap-1">
                      <span className="text-danger opacity-70">⊘</span>
                      {reason}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Age badge */}
            <div className="flex-shrink-0 pt-0.5">
              <AgeBadge days={blocker.ageDays} />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
