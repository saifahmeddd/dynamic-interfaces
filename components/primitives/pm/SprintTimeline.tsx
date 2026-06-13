"use client";

import type { ClickUpSprintStatus, PrimitiveStatus } from "@/types";

interface SprintTimelineProps {
  data?: ClickUpSprintStatus | null;
  status?: PrimitiveStatus;
}

export function SprintTimeline({ data, status }: SprintTimelineProps) {
  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6">
        <p className="text-textmuted text-sm">No active sprint found.</p>
      </div>
    );
  }

  const { sprintName, percentComplete, completedTasks, totalTasks, dueDate } =
    data;

  const daysLeft = Math.max(
    0,
    Math.ceil(
      (new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
  );

  const barColor =
    percentComplete >= 80
      ? "bg-success"
      : percentComplete >= 50
      ? "bg-pm"
      : "bg-warning";

  return (
    <div className="rounded-xl border border-border bg-surface p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-textprimary">
            {sprintName}
          </h3>
          <p className="text-xs text-textmuted mt-0.5">
            {daysLeft} day{daysLeft !== 1 ? "s" : ""} remaining
          </p>
        </div>
        <span className="text-3xl font-mono font-bold text-textprimary">
          {percentComplete}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="relative h-3 rounded-full bg-border overflow-hidden">
        <div
          className={`absolute inset-y-0 left-0 rounded-full transition-all duration-700 ${barColor}`}
          style={{ width: `${percentComplete}%` }}
        />
      </div>

      {/* Task stats */}
      <div className="flex gap-6">
        <Stat label="Completed" value={completedTasks} />
        <Stat label="Total" value={totalTasks} />
        <Stat label="Remaining" value={totalTasks - completedTasks} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xl font-mono font-bold text-textprimary">
        {value}
      </span>
      <span className="text-xs text-textmuted">{label}</span>
    </div>
  );
}
