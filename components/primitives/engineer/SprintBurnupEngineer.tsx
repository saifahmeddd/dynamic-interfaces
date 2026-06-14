"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { PrimitiveStatus, PersonalSprintProgress } from "@/types";
import { TOKENS } from "@/lib/tokens";

interface SprintBurnupEngineerProps {
  data?: PersonalSprintProgress | null;
  status?: PrimitiveStatus;
}

function progressColor(pct: number): string {
  if (pct >= 80) return "text-success";
  if (pct >= 50) return "text-engineer";
  if (pct >= 30) return "text-warning";
  return "text-danger";
}

function strokeColor(pct: number): string {
  if (pct >= 80) return TOKENS.success;
  if (pct >= 50) return TOKENS.engineer;
  if (pct >= 30) return TOKENS.warning;
  return TOKENS.danger;
}

export function SprintBurnupEngineer({ data, status }: SprintBurnupEngineerProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28 rounded" />
            <Skeleton className="h-2.5 w-20 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Skeleton className="w-20 h-20 rounded-full shrink-0" />
          <div className="flex-1 space-y-2.5">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <Skeleton className="h-2.5 w-20 rounded" />
                <Skeleton className="h-3 w-6 rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 flex flex-col items-center justify-center gap-2 min-h-[120px]">
        <p className="text-xs text-danger font-medium">Failed to load sprint progress</p>
        <p className="text-[10px] text-textmuted">Check Linear connector</p>
      </div>
    );
  }

  if (!data || data.assignedIssues === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <h3 className="text-sm font-semibold text-textprimary tracking-tight">Sprint Progress</h3>
        <div className="flex flex-col items-center justify-center py-6 gap-2">
          <p className="text-xs text-textmuted">No issues assigned this sprint</p>
          <p className="text-[10px] text-textmuted/60">Connect Linear to track your sprint</p>
        </div>
      </div>
    );
  }

  const pct = Math.min(100, Math.max(0, data.percentComplete));
  const remaining = data.assignedIssues - data.completedIssues;
  const circumference = 2 * Math.PI * 32;
  const strokeDash = (pct / 100) * circumference;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Sprint Progress</h3>
          <p className="text-[10px] text-textmuted mt-0.5 font-mono">{data.sprintName}</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <svg width="80" height="80" viewBox="0 0 80 80" className="-rotate-90">
            <circle
              cx="40" cy="40" r="32"
              fill="none"
              stroke="rgba(30,30,46,1)"
              strokeWidth="6"
            />
            <circle
              cx="40" cy="40" r="32"
              fill="none"
              stroke={strokeColor(pct)}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${strokeDash} ${circumference}`}
              strokeDashoffset={0}
              style={{ transition: "stroke-dasharray 0.8s ease-out" }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-lg font-mono font-bold leading-none tabular-nums ${progressColor(pct)}`}>
              {pct}%
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-textmuted">Completed</span>
            <span className="text-xs font-mono font-bold text-success tabular-nums">{data.completedIssues}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-textmuted">In Progress</span>
            <span className="text-xs font-mono text-engineer tabular-nums">{data.inProgressIssues}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-textmuted">Remaining</span>
            <span className="text-xs font-mono text-textmuted tabular-nums">{remaining}</span>
          </div>
          <div className="flex items-center justify-between border-t border-border/40 pt-1.5 mt-1.5">
            <span className="text-[10px] text-textmuted">Total assigned</span>
            <span className="text-xs font-mono text-textprimary font-bold tabular-nums">{data.assignedIssues}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
