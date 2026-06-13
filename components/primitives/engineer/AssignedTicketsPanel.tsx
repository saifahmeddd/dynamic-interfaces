"use client";

import type { AssignedTicket, PrimitiveStatus } from "@/types";

interface AssignedTicketsPanelProps {
  data?: AssignedTicket[] | null;
  status?: PrimitiveStatus;
}

const PRIORITY_BADGE: Record<AssignedTicket["priority"], string> = {
  urgent: "bg-danger/10 text-danger border-danger/20",
  high: "bg-warning/10 text-warning border-warning/20",
  medium: "bg-engineer/10 text-engineer border-engineer/20",
  low: "bg-border/30 text-textmuted border-border/30",
};

function timeUntil(isoDate: string): string {
  const diff = new Date(isoDate).getTime() - Date.now();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  return `${days}d left`;
}

export function AssignedTicketsPanel({ data }: AssignedTicketsPanelProps) {
  const tickets = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Assigned Tickets</h3>
        <span className="text-xs font-mono text-textmuted">{tickets.length} open</span>
      </div>

      {tickets.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No assigned tickets.</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {tickets.map((ticket) => (
            <a
              key={ticket.id}
              href={ticket.url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2.5 rounded-lg p-2.5 hover:bg-border/20 transition-colors group"
            >
              <span
                className={`shrink-0 mt-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded border ${PRIORITY_BADGE[ticket.priority]}`}
              >
                {ticket.priority[0].toUpperCase()}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-textprimary truncate group-hover:text-engineer transition-colors">
                  {ticket.title}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-textmuted font-mono">{ticket.id}</span>
                  {ticket.dueDate && (
                    <span className="text-[10px] text-textmuted">{timeUntil(ticket.dueDate)}</span>
                  )}
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
