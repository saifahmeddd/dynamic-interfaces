"use client";

import type { ClickUpTask, PrimitiveStatus } from "@/types";

interface SprintListViewProps {
  data?: ClickUpTask[] | null;
  status?: PrimitiveStatus;
}

const PRIORITY_COLORS: Record<number, { dot: string; label: string; text: string }> = {
  1: { dot: "bg-danger", label: "bg-danger/10 text-danger", text: "Urgent" },
  2: { dot: "bg-warning", label: "bg-warning/10 text-warning", text: "High" },
  3: { dot: "bg-pm/50", label: "bg-pm/10 text-pm", text: "Normal" },
  4: { dot: "bg-textmuted/30", label: "bg-textmuted/10 text-textmuted", text: "Low" },
};

const STATUS_COLORS: Record<string, string> = {
  "done": "bg-success/10 text-success",
  "complete": "bg-success/10 text-success",
  "closed": "bg-success/10 text-success",
  "in review": "bg-warning/10 text-warning",
  "in_review": "bg-warning/10 text-warning",
  "in progress": "bg-pm/10 text-pm",
  "in_progress": "bg-pm/10 text-pm",
  "blocked": "bg-danger/10 text-danger",
  "todo": "bg-textmuted/10 text-textmuted",
  "open": "bg-textmuted/10 text-textmuted",
  "backlog": "bg-border/30 text-textmuted",
};

function statusColor(status: string): string {
  return STATUS_COLORS[status.toLowerCase()] ?? "bg-textmuted/10 text-textmuted";
}

function formatHours(ms?: number): string {
  if (!ms) return "\u2014";
  const h = ms / 3600000;
  return h < 1 ? `${Math.round(h * 60)}m` : `${Math.round(h * 10) / 10}h`;
}

function isOverdue(task: ClickUpTask): boolean {
  if (!task.dueDate) return false;
  const done = ["done", "complete", "closed"].includes(task.status.toLowerCase());
  return !done && new Date(task.dueDate).getTime() < Date.now();
}

export function SprintListView({ data, status }: SprintListViewProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6">
        <p className="text-textmuted text-sm">No tasks in active sprint.</p>
      </div>
    );
  }

  const sorted = [...data]
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.status.localeCompare(b.status);
    })
    .slice(0, 20);

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h3 className="text-sm font-semibold text-textprimary">Sprint Tasks</h3>
        <span className="text-xs text-textmuted bg-border/30 rounded px-2 py-0.5">
          {data.length} total
        </span>
      </div>

      {/* Table header */}
      <div className="grid gap-2 px-4 py-2 text-[10px] font-medium text-textmuted uppercase tracking-wider border-b border-border/50"
        style={{ gridTemplateColumns: "1fr 90px 80px 60px 70px 70px" }}>
        <span>Task</span>
        <span>Status</span>
        <span>Assignee</span>
        <span>Pri</span>
        <span>Est</span>
        <span>Spent</span>
      </div>

      {/* Rows */}
      <div className="max-h-[340px] overflow-y-auto divide-y divide-border/30">
        {sorted.map((task) => {
          const pColor = PRIORITY_COLORS[task.priority] ?? PRIORITY_COLORS[4];
          const overdue = isOverdue(task);
          return (
            <a
              key={task.id}
              href={task.url}
              target="_blank"
              rel="noopener noreferrer"
              className="grid gap-2 px-4 py-2.5 hover:bg-border/10 transition-colors group items-center"
              style={{ gridTemplateColumns: "1fr 90px 80px 60px 70px 70px" }}
            >
              {/* Task name */}
              <div className="min-w-0">
                <p className={`text-xs text-textprimary line-clamp-1 group-hover:text-pm transition-colors ${overdue ? "text-danger" : ""}`}>
                  {overdue && <span className="text-danger mr-1">!</span>}
                  {task.name}
                </p>
                {task.tags && task.tags.length > 0 && (
                  <div className="flex gap-1 mt-0.5 flex-wrap">
                    {task.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="text-[9px] rounded px-1 bg-pm/5 text-pm/70">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Status */}
              <span className={`text-[10px] rounded px-1.5 py-0.5 font-medium truncate ${statusColor(task.status)}`}>
                {task.status}
              </span>

              {/* Assignee */}
              <span className="text-[10px] text-textmuted truncate">
                {task.assignees[0] ?? "\u2014"}
              </span>

              {/* Priority dot */}
              <span className={`text-[10px] rounded px-1 ${pColor.label}`}>
                {pColor.text}
              </span>

              {/* Est */}
              <span className="text-[10px] font-mono text-textmuted">
                {formatHours(task.timeEstimate)}
              </span>

              {/* Spent */}
              <span className={`text-[10px] font-mono ${task.timeSpent && task.timeEstimate && task.timeSpent > task.timeEstimate ? "text-danger" : "text-textmuted"}`}>
                {formatHours(task.timeSpent)}
              </span>
            </a>
          );
        })}
      </div>

      {data.length > 20 && (
        <div className="px-4 py-2 text-[10px] text-textmuted border-t border-border/30">
          Showing 20 of {data.length} tasks
        </div>
      )}
    </div>
  );
}
