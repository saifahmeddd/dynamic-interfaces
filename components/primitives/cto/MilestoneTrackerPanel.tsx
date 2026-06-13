"use client";

import type { MilestoneItem, PrimitiveStatus } from "@/types";

interface MilestoneTrackerPanelProps {
  data?: MilestoneItem[] | null;
  status?: PrimitiveStatus;
}

const STATUS_STYLE: Record<MilestoneItem["status"], string> = {
  on_track: "bg-success/10 text-success border-success/20",
  at_risk: "bg-warning/10 text-warning border-warning/20",
  slipped: "bg-danger/10 text-danger border-danger/20",
};

const STATUS_LABEL: Record<MilestoneItem["status"], string> = {
  on_track: "On track",
  at_risk: "At risk",
  slipped: "Slipped",
};

const BAR_COLOR: Record<MilestoneItem["status"], string> = {
  on_track: "bg-success",
  at_risk: "bg-warning",
  slipped: "bg-danger",
};

export function MilestoneTrackerPanel({ data }: MilestoneTrackerPanelProps) {
  const milestones = data ?? [];
  const atRisk = milestones.filter((m) => m.status !== "on_track").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Milestones</h3>
        {atRisk > 0 && (
          <span className="text-xs bg-warning/10 text-warning rounded-full px-2 py-0.5">
            {atRisk} at risk
          </span>
        )}
      </div>

      {milestones.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No milestones found. Connect Linear.</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
          {milestones.map((m) => (
            <div key={m.id} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs text-textprimary flex-1 truncate">{m.title}</span>
                <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${STATUS_STYLE[m.status]}`}>
                  {STATUS_LABEL[m.status]}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${BAR_COLOR[m.status]}`}
                    style={{ width: `${m.percentComplete}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-textmuted w-8 text-right">{m.percentComplete}%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-textmuted">{m.owner}</span>
                <span className="text-[10px] text-textmuted ml-auto">due {m.dueDate}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
