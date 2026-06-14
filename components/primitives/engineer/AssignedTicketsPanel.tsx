"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { AssignedTicket, PrimitiveStatus } from "@/types";

interface AssignedTicketsPanelProps {
  data?: AssignedTicket[] | null;
  status?: PrimitiveStatus;
}

const PRIORITY_BADGE: Record<AssignedTicket["priority"], string> = {
  urgent: "bg-danger/15 text-danger border-danger/30",
  high:   "bg-warning/15 text-warning border-warning/30",
  medium: "bg-engineer/15 text-engineer border-engineer/30",
  low:    "bg-border/40 text-textmuted border-border/50",
};

const PRIORITY_ICON: Record<AssignedTicket["priority"], string> = {
  urgent: "URGENT",
  high:   "HIGH",
  medium: "MED",
  low:    "LOW",
};

const PRIORITY_LEFT: Record<AssignedTicket["priority"], string> = {
  urgent: "border-l-danger",
  high:   "border-l-warning",
  medium: "border-l-engineer",
  low:    "border-l-border",
};

const PRIORITY_ORDER: Record<AssignedTicket["priority"], number> = {
  urgent: 0, high: 1, medium: 2, low: 3,
};

function dueLabel(isoDate: string): { label: string; cls: string } {
  const diff = new Date(isoDate).getTime() - Date.now();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  if (days < 0)  return { label: `${Math.abs(days)}d overdue`, cls: "text-danger" };
  if (days === 0) return { label: "Due today", cls: "text-warning" };
  if (days <= 2)  return { label: `${days}d left`, cls: "text-warning" };
  return { label: `${days}d left`, cls: "text-textmuted" };
}

export function AssignedTicketsPanel({ data, status }: AssignedTicketsPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-32 rounded" />
            <Skeleton className="h-2.5 w-20 rounded" />
          </div>
          <Skeleton className="h-5 w-6 rounded-full" />
        </div>
        <div className="space-y-1.5">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-start gap-2.5 rounded-lg border border-border/40 bg-background/60 p-2.5">
              <Skeleton className="h-5 w-12 rounded mt-0.5 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-full rounded" />
                <Skeleton className="h-2.5 w-2/3 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 space-y-3 h-full flex flex-col items-center justify-center gap-2">
        <div className="w-8 h-8 rounded-full bg-danger/10 border border-danger/20 flex items-center justify-center">
          <span className="text-danger text-sm font-bold font-mono">!</span>
        </div>
        <p className="text-xs text-danger font-medium">Failed to load tickets</p>
        <p className="text-[10px] text-textmuted">Check Linear connector</p>
      </div>
    );
  }

  const tickets = (data ?? [])
    .slice()
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

  const urgentCount = tickets.filter((t) => t.priority === "urgent").length;
  const highCount   = tickets.filter((t) => t.priority === "high").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Assigned Tickets</h3>
          {(urgentCount > 0 || highCount > 0) && (
            <p className="text-[10px] text-textmuted mt-0.5">
              {urgentCount > 0 && <span className="text-danger">{urgentCount} urgent</span>}
              {urgentCount > 0 && highCount > 0 && <span className="text-border/80 mx-1">·</span>}
              {highCount > 0 && <span className="text-warning">{highCount} high</span>}
            </p>
          )}
        </div>
        <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full tabular-nums">
          {tickets.length}
        </span>
      </div>

      {tickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <div className="w-8 h-8 rounded-full bg-success/10 border border-success/20 flex items-center justify-center">
            <span className="text-success text-sm font-bold">✓</span>
          </div>
          <p className="text-xs text-success font-medium">No assigned tickets</p>
          <p className="text-[10px] text-textmuted">Queue is clear</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {tickets.map((ticket) => {
            const due = ticket.dueDate ? dueLabel(ticket.dueDate) : null;
            return (
              <a
                key={ticket.id}
                href={ticket.url ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-start gap-2.5 rounded-lg border-l-2 border border-border/50 bg-background/60 p-2.5 hover:bg-border/20 hover:border-engineer/30 transition-all group ${PRIORITY_LEFT[ticket.priority]}`}
              >
                <span className={`shrink-0 mt-0.5 text-[9px] font-mono px-1.5 py-0.5 rounded border font-bold tracking-wider ${PRIORITY_BADGE[ticket.priority]}`}>
                  {PRIORITY_ICON[ticket.priority]}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-textprimary truncate group-hover:text-engineer transition-colors leading-relaxed">
                    {ticket.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-textmuted font-mono">{ticket.id}</span>
                    {ticket.status && (
                      <span className="text-[10px] text-textmuted/60 font-mono">{ticket.status}</span>
                    )}
                    {due && (
                      <span className={`text-[10px] font-mono ml-auto ${due.cls}`}>{due.label}</span>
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
