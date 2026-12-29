"use client";

import { Skeleton } from "@/components/ui/skeleton";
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

export function EngineerWorkloadPanel({ data, status }: EngineerWorkloadPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28 rounded" />
            <Skeleton className="h-2.5 w-32 rounded" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="w-5 h-5 rounded-full shrink-0" />
                <Skeleton className="h-3 flex-1 rounded" />
                <Skeleton className="h-4 w-16 rounded shrink-0" />
                <Skeleton className="h-3 w-6 rounded shrink-0" />
              </div>
              <Skeleton className="h-1.5 w-full rounded-full ml-7" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 h-full flex flex-col items-center justify-center gap-2">
        <div className="w-8 h-8 rounded-full bg-danger/10 border border-danger/20 flex items-center justify-center">
          <span className="text-danger text-sm font-bold font-mono">!</span>
        </div>
        <p className="text-xs text-danger font-medium">Failed to load team capacity</p>
        <p className="text-[11px] text-textmuted">Check Linear connector</p>
      </div>
    );
  }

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
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Team Capacity</h3>
          {overCount > 0 && (
            <p className="text-[11px] text-danger mt-0.5">{overCount} engineer{overCount !== 1 ? "s" : ""} overloaded</p>
          )}
        </div>
        {overCount > 0 ? (
          <span className="text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30 tabular-nums">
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
                    <span className="text-[10.5px] font-mono font-bold text-cto">{initials(member.name)}</span>
                  </div>
                  <span className="text-xs text-textprimary flex-1 truncate">{member.name}</span>
                  <span className={`shrink-0 text-[10.5px] font-mono px-1.5 py-0.5 rounded border ${CAPACITY_BADGE[member.capacity]}`}>
                    {CAPACITY_LABEL[member.capacity]}
                  </span>
                  <span className="text-xs font-mono text-textmuted w-8 text-right shrink-0 tabular-nums">{member.issueCount}</span>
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
