"use client";

import type { SprintBurndown, PrimitiveStatus } from "@/types";

interface TimeTrackingWidgetProps {
  data?: SprintBurndown | null;
  status?: PrimitiveStatus;
}

export function TimeTrackingWidget({ data, status }: TimeTrackingWidgetProps) {
  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-surface p-3">
        <p className="text-textmuted text-xs">Connect ClickUp for time tracking.</p>
      </div>
    );
  }

  const { totalEstimatedHours, totalSpentHours, velocityRatio } = data;
  const pct = Math.min(100, Math.round(velocityRatio * 100));

  const trackColor =
    pct >= 90 ? "bg-success" :
    pct >= 50 ? "bg-pm" :
    pct >= 30 ? "bg-warning" :
    "bg-danger";

  const textColor =
    pct >= 90 ? "text-success" :
    pct >= 50 ? "text-pm" :
    pct >= 30 ? "text-warning" :
    "text-danger";

  return (
    <div className="rounded-xl border border-border bg-surface p-3 space-y-2">
      {/* Title row */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold text-textmuted uppercase tracking-wider">
          Time Tracking
        </span>
        <span className={`text-sm font-mono font-bold ${textColor}`}>
          {pct}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 rounded-full bg-border overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${trackColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Stats row */}
      <div className="flex gap-3 text-center">
        <div className="flex-1">
          <div className="text-sm font-mono font-semibold text-textprimary">
            {totalEstimatedHours}h
          </div>
          <div className="text-[9px] text-textmuted">Est.</div>
        </div>
        <div className="w-px bg-border/50" />
        <div className="flex-1">
          <div className="text-sm font-mono font-semibold text-textprimary">
            {totalSpentHours}h
          </div>
          <div className="text-[9px] text-textmuted">Spent</div>
        </div>
        <div className="w-px bg-border/50" />
        <div className="flex-1">
          <div className={`text-sm font-mono font-semibold ${textColor}`}>
            {Math.max(0, Math.round((totalEstimatedHours - totalSpentHours) * 10) / 10)}h
          </div>
          <div className="text-[9px] text-textmuted">Left</div>
        </div>
      </div>
    </div>
  );
}
