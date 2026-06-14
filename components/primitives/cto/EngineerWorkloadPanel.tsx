"use client";

import type { TeamMemberCapacity, PrimitiveStatus } from "@/types";

interface EngineerWorkloadPanelProps {
  data?: TeamMemberCapacity[] | null;
  status?: PrimitiveStatus;
}

const CAPACITY_BADGE: Record<TeamMemberCapacity["capacity"], string> = {
  under: "bg-textmuted/10 text-textmuted border-border/30",
  normal: "bg-success/15 text-success border-success/30",
  over: "bg-danger/15 text-danger border-danger/30",
};

const CAPACITY_LABEL: Record<TeamMemberCapacity["capacity"], string> = {
  under: "Light",
  normal: "Normal",
  over: "Overloaded",
};

const BAR_COLOR: Record<TeamMemberCapacity["capacity"], string> = {
  under: "bg-textmuted/40",
  normal: "bg-success",
  over: "bg-danger",
};

function initials(name: string): string {
  const parts = name.split(/[\s._-]/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function EngineerWorkloadPanel({ data }: EngineerWorkloadPanelProps) {
  const members = (data ?? []).slice().sort((a, b) => {
    const order = { over: 0, normal: 1, under: 2 };
    return order[a.capacity] - order[b.capacity];
  });

  const maxCount = Math.max(...members.map((m) => m.issueCount), 1);
  const overCount = members.filter((m) => m.capacity === "over").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Team Capacity</h3>
          {overCount > 0 && (
            <p className="text-[10px] text-danger mt-0.5">{overCount} engineer{overCount !== 1 ? "s" : ""} overloaded</p>
          )}
        </div>
        {overCount > 0 ? (
          <span className="text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30">
            {overCount} over
          </span>
        ) : (
          <span className="text-xs font-mono bg-success/15 text-success px-2 py-0.5 rounded-full border border-success/30">
            Balanced
          </span>
        )}
      </div>

      {members.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">Connect Linear to see team workload</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
          {members.map((member, i) => {
            const pct = Math.min(100, Math.round((member.issueCount / maxCount) * 100));
            return (
              <div key={`${member.name}-${i}`} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-cto/15 border border-cto/25 flex items-center justify-center shrink-0">
                    <span className="text-[7px] font-mono font-bold text-cto">{initials(member.name)}</span>
                  </div>
                  <span className="text-xs text-textprimary flex-1 truncate">{member.name}</span>
                  <span className={`shrink-0 text-[9px] font-mono px-1.5 py-0.5 rounded border ${CAPACITY_BADGE[member.capacity]}`}>
                    {CAPACITY_LABEL[member.capacity]}
                  </span>
                  <span className="text-xs font-mono text-textmuted w-8 text-right shrink-0">{member.issueCount}</span>
                </div>
                <div className="h-1.5 rounded-full bg-border/60 overflow-hidden ml-7">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${BAR_COLOR[member.capacity]}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
