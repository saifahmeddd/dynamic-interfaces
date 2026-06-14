"use client";

import type { AssignedTicket, PrimitiveStatus } from "@/types";

interface OpenBlockersPanelProps {
  data?: AssignedTicket[] | null;
  status?: PrimitiveStatus;
}

const PRIORITY_BADGE: Record<AssignedTicket["priority"], string> = {
  urgent: "bg-danger/15 text-danger border-danger/30",
  high: "bg-warning/15 text-warning border-warning/30",
  medium: "bg-cto/15 text-cto border-cto/30",
  low: "bg-border/30 text-textmuted border-border/40",
};

const PRIORITY_LABEL: Record<AssignedTicket["priority"], string> = {
  urgent: "URGENT",
  high: "HIGH",
  medium: "MED",
  low: "LOW",
};

const PRIORITY_ORDER: Record<AssignedTicket["priority"], number> = {
  urgent: 0, high: 1, medium: 2, low: 3,
};

export function OpenBlockersPanel({ data }: OpenBlockersPanelProps) {
  const blockers = (data ?? []).slice().sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  );

  const urgentCount = blockers.filter((b) => b.priority === "urgent").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Open Blockers</h3>
          {urgentCount > 0 && (
            <p className="text-[10px] text-danger mt-0.5">{urgentCount} urgent</p>
          )}
        </div>
        {blockers.length > 0 ? (
          <span className="text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30">
            {blockers.length} blocked
          </span>
        ) : (
          <span className="text-xs font-mono bg-success/15 text-success px-2 py-0.5 rounded-full border border-success/30">
            Clear
          </span>
        )}
      </div>

      {blockers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center border border-success/20">
            <span className="text-success text-sm font-bold">✓</span>
          </div>
          <p className="text-xs text-success font-medium">No open blockers</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {blockers.slice(0, 8).map((blocker) => (
            <a
              key={blocker.id}
              href={blocker.url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2.5 rounded-lg border-l-2 border-l-danger border border-danger/25 bg-danger/5 p-2.5 hover:border-danger/40 hover:bg-danger/8 transition-all group"
            >
              <div className="shrink-0 mt-0.5 w-4 h-4 rounded-full bg-danger/20 border border-danger/30 flex items-center justify-center">
                <span className="text-danger text-[8px] font-bold">⊗</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-textprimary truncate group-hover:text-danger/90 transition-colors">
                  {blocker.title}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${PRIORITY_BADGE[blocker.priority]}`}>
                    {PRIORITY_LABEL[blocker.priority]}
                  </span>
                  <span className="text-[9px] font-mono text-textmuted">{blocker.id}</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
