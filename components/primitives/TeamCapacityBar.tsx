"use client";

import type { TeamMemberCapacity, PrimitiveStatus } from "@/types";

interface TeamCapacityBarProps {
  data?: TeamMemberCapacity[];
  status: PrimitiveStatus;
}

const CAPACITY_STYLES: Record<TeamMemberCapacity["capacity"], string> = {
  over: "bg-danger",
  normal: "bg-success",
  under: "bg-textmuted",
};

const CAPACITY_LABELS: Record<TeamMemberCapacity["capacity"], string> = {
  over: "Over",
  normal: "OK",
  under: "Under",
};

const CAPACITY_TEXT: Record<TeamMemberCapacity["capacity"], string> = {
  over: "text-danger",
  normal: "text-success",
  under: "text-textmuted",
};

const MAX_ISSUES = 10;

function TeamCapacityBarSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-28 bg-border rounded" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-3 w-20 bg-border rounded shrink-0" />
          <div className="flex-1 h-3 bg-border rounded" />
          <div className="h-3 w-8 bg-border rounded shrink-0" />
        </div>
      ))}
    </div>
  );
}

export default function TeamCapacityBar({ data, status }: TeamCapacityBarProps) {
  if (status === "loading" || status === "empty") return <TeamCapacityBarSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Linear unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const overCount = items.filter((m) => m.capacity === "over").length;

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Team Capacity
        </span>
        {overCount > 0 && (
          <span className="text-xs font-mono text-danger">{overCount} overloaded</span>
        )}
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-textmuted font-sans">No capacity data</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-2 flex flex-col gap-3">
          {items.map((member) => {
            const pct = Math.min(100, (member.issueCount / MAX_ISSUES) * 100);
            return (
              <div key={member.name} className="flex items-center gap-3">
                <span className="shrink-0 text-xs font-sans text-textprimary w-20 truncate">
                  {member.name}
                </span>
                <div className="flex-1 h-2 bg-border rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${CAPACITY_STYLES[member.capacity]}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="shrink-0 flex items-center gap-1.5 w-16">
                  <span className="text-xs font-mono text-textprimary">{member.issueCount}</span>
                  <span className={`text-[10px] font-mono ${CAPACITY_TEXT[member.capacity]}`}>
                    {CAPACITY_LABELS[member.capacity]}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
