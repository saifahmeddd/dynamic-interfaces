"use client";

import type { TeamMemberCapacity, PrimitiveStatus } from "@/types";

interface EngineerWorkloadPanelProps {
  data?: TeamMemberCapacity[] | null;
  status?: PrimitiveStatus;
}

const CAPACITY_STYLE: Record<TeamMemberCapacity["capacity"], string> = {
  under: "bg-textmuted/10 text-textmuted border-border/30",
  normal: "bg-success/10 text-success border-success/20",
  over: "bg-danger/10 text-danger border-danger/20",
};

const BAR_COLOR: Record<TeamMemberCapacity["capacity"], string> = {
  under: "bg-textmuted/40",
  normal: "bg-success",
  over: "bg-danger",
};

export function EngineerWorkloadPanel({ data }: EngineerWorkloadPanelProps) {
  const members = data ?? [];
  const maxCount = Math.max(...members.map((m) => m.issueCount), 1);
  const overCount = members.filter((m) => m.capacity === "over").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Engineer Workload</h3>
        {overCount > 0 && (
          <span className="text-xs bg-danger/10 text-danger rounded-full px-2 py-0.5">
            {overCount} over capacity
          </span>
        )}
      </div>

      {members.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">Connect Linear to see team workload.</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {members.map((member, i) => (
            <div key={`${member.name}-${i}`} className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-textprimary flex-1 truncate">{member.name}</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${CAPACITY_STYLE[member.capacity]}`}>
                  {member.capacity}
                </span>
                <span className="text-xs font-mono text-textmuted w-6 text-right">{member.issueCount}</span>
              </div>
              <div className="h-1.5 rounded-full bg-border overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${BAR_COLOR[member.capacity]}`}
                  style={{ width: `${Math.min(100, (member.issueCount / maxCount) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
