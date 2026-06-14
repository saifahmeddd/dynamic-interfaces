"use client";

import type { PrimitiveStatus } from "@/types";

export interface PersonalSprintProgress {
  sprintName: string;
  assignedIssues: number;
  completedIssues: number;
  inProgressIssues: number;
  percentComplete: number;
}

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

function barColor(pct: number): string {
  if (pct >= 80) return "bg-success";
  if (pct >= 50) return "bg-engineer";
  if (pct >= 30) return "bg-warning";
  return "bg-danger";
}

export function SprintBurnupEngineer({ data }: SprintBurnupEngineerProps) {
  const progress = data ?? {
    sprintName: "Current Sprint",
    assignedIssues: 0,
    completedIssues: 0,
    inProgressIssues: 0,
    percentComplete: 0,
  };

  const pct = Math.min(100, Math.max(0, progress.percentComplete));
  const remaining = progress.assignedIssues - progress.completedIssues;

  const circumference = 2 * Math.PI * 32;
  const strokeDash = (pct / 100) * circumference;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Sprint Progress</h3>
          <p className="text-[10px] text-textmuted mt-0.5">{progress.sprintName}</p>
        </div>
      </div>

      {progress.assignedIssues === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 gap-2">
          <p className="text-xs text-textmuted">No issues assigned this sprint</p>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          {/* Arc progress */}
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
                stroke={pct >= 80 ? "#10B981" : pct >= 50 ? "#3B82F6" : pct >= 30 ? "#F59E0B" : "#EF4444"}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${strokeDash} ${circumference}`}
                strokeDashoffset={0}
                style={{ transition: "stroke-dasharray 0.8s ease-out" }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-lg font-mono font-bold leading-none ${progressColor(pct)}`}>
                {pct}%
              </span>
            </div>
          </div>

          {/* Stats */}
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-textmuted">Completed</span>
              <span className="text-xs font-mono font-bold text-success">{progress.completedIssues}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-textmuted">In Progress</span>
              <span className="text-xs font-mono text-engineer">{progress.inProgressIssues}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-textmuted">Remaining</span>
              <span className="text-xs font-mono text-textmuted">{remaining}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border/40 pt-1.5 mt-1.5">
              <span className="text-[10px] text-textmuted">Total assigned</span>
              <span className="text-xs font-mono text-textprimary font-bold">{progress.assignedIssues}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
