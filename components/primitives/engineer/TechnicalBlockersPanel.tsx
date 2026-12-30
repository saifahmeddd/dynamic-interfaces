"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { AssignedTicket, PrimitiveStatus } from "@/types";

interface TechnicalBlockersPanelProps {
  data?: AssignedTicket[] | null;
  status?: PrimitiveStatus;
}

const PRIORITY_BADGE: Record<AssignedTicket["priority"], string> = {
  urgent: "bg-danger/15 text-danger border-danger/30",
  high: "bg-warning/15 text-warning border-warning/30",
  medium: "bg-engineer/15 text-engineer border-engineer/30",
  low: "bg-border/30 text-textmuted border-border/40",
};

function ageLabel(isoDate: string): { label: string; cls: string } {
  const diff = Date.now() - new Date(isoDate).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (days >= 2) return { label: `${days}d blocked`, cls: "text-danger" };
  if (hours >= 1) return { label: `${hours}h blocked`, cls: "text-warning" };
  return { label: "just now", cls: "text-textmuted" };
}

export function TechnicalBlockersPanel({ data, status }: TechnicalBlockersPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-32 rounded" />
            <Skeleton className="h-2.5 w-20 rounded" />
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
                  <Skeleton className="h-2.5 w-12 rounded" />
                  <Skeleton className="h-2.5 w-10 rounded" />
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

  const blockers = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Technical Blockers</h3>
          {blockers.length > 0 && (
            <p className="text-[11px] text-danger mt-0.5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-danger animate-pulse inline-block" />
              Blocking active work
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
          <p className="text-xs text-success font-medium">No technical blockers</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {blockers.slice(0, 8).map((blocker) => {
            const age = blocker.dueDate ? ageLabel(blocker.dueDate) : null;
            return (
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
                    <span className="text-[10.5px] font-mono text-textmuted">{blocker.id}</span>
                    <span className={`text-[10.5px] font-mono px-1 rounded border ${PRIORITY_BADGE[blocker.priority]}`}>
                      {blocker.priority}
                    </span>
                    {age && (
                      <span className={`text-[10.5px] font-mono ml-auto font-bold tabular-nums ${age.cls}`}>{age.label}</span>
                    )}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
