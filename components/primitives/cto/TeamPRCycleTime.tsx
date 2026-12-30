"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { PrimitiveStatus, EngineerCycleTime } from "@/types";

interface TeamPRCycleTimeProps {
  data?: EngineerCycleTime[] | null;
  status?: PrimitiveStatus;
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  if (hours < 24) return `${Math.round(hours)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

function cycleTimeColor(hours: number): string {
  if (hours > 72) return "text-danger";
  if (hours > 24) return "text-warning";
  return "text-success";
}

function cycleTimeBar(hours: number): string {
  if (hours > 72) return "bg-danger";
  if (hours > 24) return "bg-warning";
  return "bg-success";
}

function initials(name: string): string {
  const parts = name.split(/[\s._-]/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function TeamPRCycleTime({ data, status }: TeamPRCycleTimeProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28 rounded" />
            <Skeleton className="h-2.5 w-36 rounded" />
          </div>
          <div className="text-right space-y-1">
            <Skeleton className="h-5 w-10 rounded ml-auto" />
            <Skeleton className="h-2.5 w-14 rounded ml-auto" />
          </div>
        </div>
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="w-5 h-5 rounded-full shrink-0" />
                <Skeleton className="h-3 flex-1 rounded" />
                <Skeleton className="h-2.5 w-10 rounded shrink-0" />
                <Skeleton className="h-3 w-8 rounded shrink-0" />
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
        <p className="text-xs text-danger font-medium">Failed to load PR cycle time</p>
        <p className="text-[11px] text-textmuted">Check GitHub connector</p>
      </div>
    );
  }

  const members = (data ?? []).slice().sort(
    (a, b) => b.avgCycleHours - a.avgCycleHours
  );

  const maxHours = Math.max(...members.map((m) => m.avgCycleHours), 1);
  const avgHours = members.length
    ? members.reduce((s, m) => s + m.avgCycleHours, 0) / members.length
    : 0;

  const outliers = members.filter((m) => m.avgCycleHours > avgHours * 1.5).length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">PR Cycle Time</h3>
          <p className="text-[11px] text-textmuted mt-0.5">Open → merged per engineer</p>
        </div>
        <div className="text-right">
          <p className={`text-sm font-mono font-bold tabular-nums ${cycleTimeColor(avgHours)}`}>{formatHours(avgHours)}</p>
          <p className="text-[10.5px] text-textmuted">team avg</p>
        </div>
      </div>

      {outliers > 0 && (
        <p className="text-[11px] text-warning tabular-nums">{outliers} engineer{outliers !== 1 ? "s" : ""} significantly above average</p>
      )}

      {members.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No PR cycle data</p>
          <p className="text-[11px] text-textmuted">Connect GitHub to see cycle time</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
          {members.map((member, i) => {
            const pct = Math.min(100, Math.round((member.avgCycleHours / maxHours) * 100));
            const isOutlier = member.avgCycleHours > avgHours * 1.5;
            return (
              <div key={`${member.name}-${i}`} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${isOutlier ? "bg-warning/15 border-warning/30" : "bg-cto/15 border-cto/25"}`}>
                    <span className={`text-[10.5px] font-mono font-bold ${isOutlier ? "text-warning" : "text-cto"}`}>
                      {initials(member.name)}
                    </span>
                  </div>
                  <span className="text-xs text-textprimary flex-1 truncate">{member.name}</span>
                  <span className="text-[10.5px] font-mono text-textmuted shrink-0 tabular-nums">{member.prCount} PRs</span>
                  <span className={`text-xs font-mono font-bold shrink-0 tabular-nums ${cycleTimeColor(member.avgCycleHours)}`}>
                    {formatHours(member.avgCycleHours)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-border/60 overflow-hidden ml-7">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${cycleTimeBar(member.avgCycleHours)}`}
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
