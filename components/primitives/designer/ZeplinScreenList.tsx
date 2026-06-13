"use client";

import type { ZeplinScreen, PrimitiveStatus } from "@/types";

interface ZeplinScreenListProps {
  data?: ZeplinScreen[] | null;
  status?: PrimitiveStatus;
}

const STATUS_CONFIG: Record<ZeplinScreen["status"], { label: string; color: string; dot: string }> = {
  ready_for_development: { label: "Ready for Dev", color: "bg-pm/10 text-pm", dot: "bg-pm" },
  in_development: { label: "In Dev", color: "bg-warning/10 text-warning", dot: "bg-warning" },
  implemented: { label: "Implemented", color: "bg-success/10 text-success", dot: "bg-success" },
  unknown: { label: "Unknown", color: "bg-textmuted/10 text-textmuted", dot: "bg-textmuted/30" },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export function ZeplinScreenList({ data, status }: ZeplinScreenListProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6">
        <p className="text-textmuted text-sm">No screens found in your Zeplin projects.</p>
      </div>
    );
  }

  // Sort: ready_for_development first, then in_development, then implemented
  const sortOrder: Record<ZeplinScreen["status"], number> = {
    ready_for_development: 0,
    in_development: 1,
    implemented: 2,
    unknown: 3,
  };

  const sorted = [...data].sort(
    (a, b) => sortOrder[a.status] - sortOrder[b.status] || b.noteCount - a.noteCount
  );

  // Summary counts
  const readyCount = data.filter((s) => s.status === "ready_for_development").length;
  const inDevCount = data.filter((s) => s.status === "in_development").length;
  const doneCount = data.filter((s) => s.status === "implemented").length;

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      {/* Header with summary pills */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-wrap">
        <h3 className="text-sm font-semibold text-textprimary mr-auto">Zeplin Screens</h3>
        <span className="text-[10px] bg-pm/10 text-pm rounded px-2 py-0.5 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-pm" />
          {readyCount} Ready
        </span>
        <span className="text-[10px] bg-warning/10 text-warning rounded px-2 py-0.5 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-warning" />
          {inDevCount} In Dev
        </span>
        <span className="text-[10px] bg-success/10 text-success rounded px-2 py-0.5 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-success" />
          {doneCount} Done
        </span>
      </div>

      {/* Column headers */}
      <div
        className="grid gap-3 px-4 py-2 text-[10px] font-medium text-textmuted uppercase tracking-wider border-b border-border/40"
        style={{ gridTemplateColumns: "1fr 130px 60px 70px" }}
      >
        <span>Screen</span>
        <span>Status</span>
        <span>Notes</span>
        <span>Updated</span>
      </div>

      {/* Rows */}
      <div className="max-h-[340px] overflow-y-auto divide-y divide-border/30">
        {sorted.map((screen) => {
          const cfg = STATUS_CONFIG[screen.status];
          return (
            <div
              key={screen.id}
              className="grid gap-3 px-4 py-2.5 hover:bg-border/10 transition-colors items-center"
              style={{ gridTemplateColumns: "1fr 130px 60px 70px" }}
            >
              {/* Screen name */}
              <p className="text-xs text-textprimary truncate">{screen.name}</p>

              {/* Status badge */}
              <span className={`text-[10px] rounded px-1.5 py-0.5 font-medium flex items-center gap-1 ${cfg.color}`}>
                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
                {cfg.label}
              </span>

              {/* Notes count */}
              <span className={`text-[11px] font-mono text-center ${screen.noteCount > 0 ? "text-warning" : "text-textmuted/40"}`}>
                {screen.noteCount > 0 ? screen.noteCount : "—"}
              </span>

              {/* Updated */}
              <span className="text-[10px] text-textmuted">{timeAgo(screen.updatedAt)}</span>
            </div>
          );
        })}
      </div>

      {data.length > 20 && (
        <div className="px-4 py-2 text-[10px] text-textmuted border-t border-border/30">
          Showing top {Math.min(data.length, 20)} of {data.length} screens
        </div>
      )}
    </div>
  );
}
