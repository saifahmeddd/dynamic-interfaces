"use client";

import type { MilestoneItem, PrimitiveStatus } from "@/types";

interface MilestoneTrackerProps {
  data?: MilestoneItem[];
  status: PrimitiveStatus;
}

const STATUS_STYLES: Record<MilestoneItem["status"], string> = {
  on_track: "bg-success/15 text-success border-success/40",
  at_risk: "bg-warning/15 text-warning border-warning/40",
  slipped: "bg-danger/15 text-danger border-danger/40",
};

const STATUS_LABELS: Record<MilestoneItem["status"], string> = {
  on_track: "On Track",
  at_risk: "At Risk",
  slipped: "Slipped",
};

function MilestoneTrackerSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-28 bg-border rounded" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-2 py-2 border-b border-border/50 last:border-0">
          <div className="flex items-center justify-between">
            <div className="h-3 w-32 bg-border rounded" />
            <div className="h-5 w-16 bg-border rounded" />
          </div>
          <div className="h-1.5 w-full bg-border rounded-full" />
          <div className="flex justify-between">
            <div className="h-3 w-20 bg-border rounded" />
            <div className="h-3 w-16 bg-border rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MilestoneTracker({ data, status }: MilestoneTrackerProps) {
  if (status === "loading" || status === "empty") return <MilestoneTrackerSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Linear unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const slippedCount = items.filter((m) => m.status === "slipped").length;

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Milestones
        </span>
        {slippedCount > 0 && (
          <span className="text-xs font-mono text-danger">{slippedCount} slipped</span>
        )}
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-textmuted font-sans">No milestones defined</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {items.map((milestone, i) => (
            <div key={i} className="px-4 py-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-textprimary font-sans truncate flex-1">
                  {milestone.title ?? milestone.name}
                </span>
                <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${STATUS_STYLES[milestone.status]}`}>
                  {STATUS_LABELS[milestone.status]}
                </span>
              </div>
              <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-cto rounded-full transition-all duration-700"
                  style={{ width: `${(milestone.percentComplete ?? milestone.progress ?? 0)}%` }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-sans text-textmuted">{milestone.owner}</span>
                <span className="text-xs font-mono text-textmuted">{milestone.percentComplete ?? milestone.progress ?? 0}% · {milestone.dueDate}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
