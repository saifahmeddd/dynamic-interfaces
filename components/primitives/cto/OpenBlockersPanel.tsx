"use client";

import { Skeleton } from "@/components/ui/skeleton";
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

export function OpenBlockersPanel({ data, status }: OpenBlockersPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28 rounded" />
            <Skeleton className="h-2.5 w-16 rounded" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <div className="space-y-1.5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/5 p-2.5">
              <Skeleton className="w-4 h-4 rounded-full shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-full rounded" />
                <div className="flex gap-2">
                  <Skeleton className="h-4 w-12 rounded" />
                  <Skeleton className="h-2.5 w-16 rounded" />
                </div>
              </div>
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
        <p className="text-xs text-danger font-medium">Failed to load blockers</p>
        <p className="text-[11px] text-textmuted">Check Linear connector</p>
      </div>
    );
  }

  const blockers = (data ?? []).slice().sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  );

  const urgentCount = blockers.filter((b) => b.priority === "urgent").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Open Blockers</h3>
          {urgentCount > 0 && (
            <p className="text-[11px] text-danger mt-0.5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-danger animate-pulse inline-block" />
              {urgentCount} urgent
            </p>
          )}
        </div>
        {blockers.length > 0 ? (
          <span className="text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30 tabular-nums">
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
                <span className="text-danger text-[11px] font-bold">⊗</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-textprimary truncate group-hover:text-danger/90 transition-colors">
                  {blocker.title}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`text-[10.5px] font-mono px-1.5 py-0.5 rounded border ${PRIORITY_BADGE[blocker.priority]}`}>
                    {PRIORITY_LABEL[blocker.priority]}
                  </span>
                  <span className="text-[10.5px] font-mono text-textmuted">{blocker.id}</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
