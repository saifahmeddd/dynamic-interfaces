"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { PrimitiveStatus, HealthScoreData } from "@/types";

interface EngineeringHealthScoreProps {
  data?: HealthScoreData | null;
  status?: PrimitiveStatus;
}

function scoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 60) return "text-textmuted";
  if (score >= 40) return "text-warning";
  return "text-danger";
}

function scoreLabel(score: number): string {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 55) return "Fair";
  if (score >= 40) return "Poor";
  return "Critical";
}

function factorBarColor(score: number): string {
  if (score >= 80) return "bg-success";
  if (score >= 60) return "bg-border";
  if (score >= 40) return "bg-warning";
  return "bg-danger";
}

const TEXT_TO_BG: Record<string, string> = {
  "text-success": "bg-success",
  "text-cto":     "bg-border",
  "text-warning":  "bg-warning",
  "text-danger":   "bg-danger",
};

export function EngineeringHealthScore({ data, status }: EngineeringHealthScoreProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-4 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-44 rounded" />
            <Skeleton className="h-2.5 w-64 rounded" />
          </div>
          <Skeleton className="h-3 w-20 rounded" />
        </div>
        <div className="flex items-center gap-4">
          <div className="space-y-1">
            <Skeleton className="h-16 w-16 rounded" />
            <Skeleton className="h-2.5 w-14 rounded" />
          </div>
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-full rounded-full" />
            <div className="flex justify-between">
              <Skeleton className="h-2.5 w-4 rounded" />
              <Skeleton className="h-2.5 w-4 rounded" />
              <Skeleton className="h-2.5 w-6 rounded" />
            </div>
          </div>
        </div>
        <div className="space-y-2 pt-1 border-t border-border/40">
          <Skeleton className="h-2.5 w-32 rounded" />
          {[...Array(3)].map((_, i) => (
            <div key={i} className="space-y-1">
              <div className="flex items-center justify-between">
                <Skeleton className="h-2.5 w-24 rounded" />
                <Skeleton className="h-2.5 w-6 rounded" />
              </div>
              <Skeleton className="h-1 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 h-full flex flex-col items-center justify-center gap-2">
        <p className="text-xs text-textmuted font-medium">Failed to load health score</p>
        <p className="text-[10px] text-textmuted">Check connector health</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 h-full flex flex-col items-center justify-center gap-2">
        <p className="text-xs text-textmuted">No health score data available</p>
        <p className="text-[10px] text-textmuted/60">Connect Linear, GitHub, and Sentry to compute</p>
      </div>
    );
  }

  const color = scoreColor(data.score);
  const label = scoreLabel(data.score);

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Engineering Health Score</h3>
          <p className="text-[10px] text-textmuted mt-0.5">Composite of velocity, incidents, cycle time & delivery</p>
        </div>
        {data.trend !== "neutral" && data.trendDelta > 0 && (
          <span className={`text-xs font-mono tabular-nums ${data.trend === "up" ? "text-success" : "text-danger"}`}>
            {data.trend === "up" ? "↑" : "↓"}{data.trendDelta} vs last month
          </span>
        )}
      </div>

      <div className="flex items-center gap-4">
        <div className="relative">
          <div className={`text-6xl font-mono font-black leading-none tabular-nums ${color}`}>
            {data.score.toFixed(0)}
          </div>
          <div className={`text-[10px] font-mono uppercase tracking-widest mt-1 ${color} opacity-70`}>
            {label}
          </div>
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="h-3 rounded-full bg-border/60 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${TEXT_TO_BG[color] ?? "bg-textmuted"}`}
              style={{ width: `${data.score}%` }}
            />
          </div>
          <div className="flex justify-between text-[9px] font-mono text-textmuted">
            <span>0</span>
            <span>50</span>
            <span>100</span>
          </div>
        </div>
      </div>

      {data.factors.length > 0 && (
        <div className="space-y-2 pt-1 border-t border-border/40">
          <p className="text-[9px] font-mono text-textmuted uppercase tracking-wider">Contributing factors</p>
          {data.factors.map((factor) => (
            <div key={factor.label} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-textmuted">{factor.label}</span>
                <span className={`text-[10px] font-mono font-bold tabular-nums ${scoreColor(factor.score)}`}>
                  {factor.score}
                </span>
              </div>
              <div className="h-1 rounded-full bg-border/60 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${factorBarColor(factor.score)}`}
                  style={{ width: `${factor.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
