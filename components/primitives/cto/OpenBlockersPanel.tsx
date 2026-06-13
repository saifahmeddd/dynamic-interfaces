"use client";

import type { AssignedTicket, PrimitiveStatus } from "@/types";

interface OpenBlockersPanelProps {
  data?: AssignedTicket[] | null;
  status?: PrimitiveStatus;
}

const PRIORITY_STYLE: Record<AssignedTicket["priority"], string> = {
  urgent: "bg-danger/10 text-danger border-danger/20",
  high: "bg-warning/10 text-warning border-warning/20",
  medium: "bg-cto/10 text-cto border-cto/20",
  low: "bg-border/30 text-textmuted border-border/30",
};

export function OpenBlockersPanel({ data }: OpenBlockersPanelProps) {
  const blockers = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-textprimary">Open Blockers</h3>
        {blockers.length > 0 ? (
          <span className="text-xs bg-danger/10 text-danger rounded-full px-2 py-0.5">
            {blockers.length} blocked
          </span>
        ) : (
          <span className="text-xs text-success">No blockers</span>
        )}
      </div>

      {blockers.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 gap-2">
          <span className="text-2xl">✓</span>
          <span className="text-xs text-success">No open blockers</span>
        </div>
      ) : (
        <div className="space-y-2">
          {blockers.slice(0, 8).map((blocker) => (
            <a
              key={blocker.id}
              href={blocker.url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 rounded-lg bg-danger/5 border border-danger/20 p-2.5 hover:border-danger/40 transition-colors"
            >
              <span className="text-danger mt-0.5 shrink-0">⊗</span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-textprimary truncate">{blocker.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`text-[10px] font-mono px-1 rounded border ${PRIORITY_STYLE[blocker.priority]}`}>
                    {blocker.priority}
                  </span>
                  <span className="text-[10px] font-mono text-textmuted">{blocker.id}</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
