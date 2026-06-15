"use client";

import type { ClickUpTask, PrimitiveStatus } from "@/types";

interface KanbanBoardProps {
  data?: ClickUpTask[] | null;
  status?: PrimitiveStatus;
}

type Column = "backlog" | "todo" | "in_progress" | "in_review" | "done";

const COLUMNS: { key: Column; label: string; color: string }[] = [
  { key: "backlog", label: "Backlog", color: "border-border/50" },
  { key: "todo", label: "To Do", color: "border-border" },
  { key: "in_progress", label: "In Progress", color: "border-pm/50" },
  { key: "in_review", label: "In Review", color: "border-warning/50" },
  { key: "done", label: "Done", color: "border-success/50" },
];

function normalizeStatus(status: string): Column {
  const s = status.toLowerCase().replace(/[\s-]/g, "_");
  if (s.includes("done") || s.includes("complete") || s.includes("closed"))
    return "done";
  if (s.includes("review")) return "in_review";
  if (s.includes("progress") || s.includes("in_progress")) return "in_progress";
  if (s.includes("backlog")) return "backlog";
  return "todo";
}

const PRIORITY_COLORS: Record<number, string> = {
  1: "bg-danger/10 text-danger",
  2: "bg-warning/10 text-warning",
  3: "bg-pm/10 text-pm",
  4: "bg-textmuted/10 text-textmuted",
};

export function KanbanBoard({ data, status }: KanbanBoardProps) {
  if (!data || data.length === 0) {
    return (
      <div className="surface-card p-6">
        <p className="text-textmuted text-sm">No tasks found.</p>
      </div>
    );
  }

  const grouped = COLUMNS.reduce(
    (acc, col) => {
      acc[col.key] = data.filter(
        (t) => normalizeStatus(t.status) === col.key
      );
      return acc;
    },
    {} as Record<Column, ClickUpTask[]>
  );

  return (
    <div className="surface-card p-4">
      <div className="mb-4 flex items-center justify-between border-b border-border/80 pb-3">
        <h3 className="text-sm font-semibold tracking-[-0.01em] text-textprimary">
        Kanban Board
        </h3>
        <span className="text-[10px] uppercase tracking-[0.14em] text-textmuted/60">Workflow</span>
      </div>
      <div className="grid grid-cols-5 gap-3 min-h-[260px]">
        {COLUMNS.map((col) => (
          <div key={col.key} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-textmuted uppercase tracking-wider">
                {col.label}
              </span>
              <span className="text-xs text-textmuted bg-border/30 rounded px-1">
                {grouped[col.key].length}
              </span>
            </div>
            <div
              className={`flex-1 rounded-lg border-t-2 ${col.color} bg-background/40 p-2 space-y-2`}
            >
              {grouped[col.key].slice(0, 5).map((task) => (
                <a
                  key={task.id}
                  href={task.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg bg-surface border border-border p-2 hover:border-pm/50 transition-colors"
                >
                  <p className="text-xs text-textprimary line-clamp-2 leading-snug">
                    {task.name}
                  </p>
                  <div className="flex items-center gap-1 mt-1.5">
                    {task.priority && (
                      <span
                        className={`text-[10px] rounded px-1 ${
                          PRIORITY_COLORS[task.priority] ?? PRIORITY_COLORS[4]
                        }`}
                      >
                        P{task.priority}
                      </span>
                    )}
                    {task.assignees[0] && (
                      <span className="text-[10px] text-textmuted truncate">
                        {task.assignees[0]}
                      </span>
                    )}
                  </div>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
