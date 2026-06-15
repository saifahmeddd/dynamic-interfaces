"use client";

import type { ClickUpTask, PrimitiveStatus } from "@/types";

interface RoadmapViewProps {
  data?: ClickUpTask[] | null;
  status?: PrimitiveStatus;
}

const STATUS_STYLES = {
  on_track: { label: "On Track", cls: "bg-success/10 text-success border-success/20" },
  at_risk: { label: "At Risk", cls: "bg-warning/10 text-warning border-warning/20" },
  slipped: { label: "Slipped", cls: "bg-danger/10 text-danger border-danger/20" },
};

function getRoadmapStatus(task: ClickUpTask): keyof typeof STATUS_STYLES {
  if (!task.dueDate) return "on_track";
  const daysUntilDue = Math.ceil(
    (new Date(task.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  if (daysUntilDue < 0) return "slipped";
  if (daysUntilDue < 7) return "at_risk";
  return "on_track";
}

export function RoadmapView({ data, status }: RoadmapViewProps) {
  const milestones = (data ?? []).filter((t) => t.dueDate).slice(0, 8);

  return (
    <div className="surface-card space-y-4 p-6">
      <div className="flex items-center justify-between border-b border-border/80 pb-3">
        <h3 className="text-sm font-semibold tracking-[-0.01em] text-textprimary">Roadmap</h3>
        <span className="text-[10px] uppercase tracking-[0.14em] text-textmuted/60">Milestones</span>
      </div>
      {milestones.length === 0 ? (
        <p className="text-textmuted text-sm">No upcoming milestones.</p>
      ) : (
        <div className="space-y-3">
          {milestones.map((task) => {
            const roadmapStatus = getRoadmapStatus(task);
            const { label, cls } = STATUS_STYLES[roadmapStatus];
            const dueDate = new Date(task.dueDate!).toLocaleDateString(
              "en-US",
              { month: "short", day: "numeric" }
            );

            return (
              <a
                key={task.id}
                href={task.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 group"
              >
                <div className={`shrink-0 rounded border px-2 py-0.5 text-[10px] font-medium ${cls}`}>
                  {label}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-textprimary truncate group-hover:text-pm transition-colors">
                    {task.name}
                  </p>
                </div>
                <span className="text-[10px] text-textmuted font-mono shrink-0">
                  {dueDate}
                </span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
