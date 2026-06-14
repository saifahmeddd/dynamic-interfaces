"use client";

import type { PrimitiveStatus } from "@/types";

export interface HealthScoreData {
  score: number;
  trend: "up" | "down" | "neutral";
  trendDelta: number;
  factors: {
    label: string;
    score: number;
    weight: number;
  }[];
}

interface EngineeringHealthScoreProps {
  data?: HealthScoreData | null;
  status?: PrimitiveStatus;
}

function scoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 60) return "text-cto";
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
  if (score >= 60) return "bg-cto";
  if (score >= 40) return "bg-warning";
  return "bg-danger";
}

export function EngineeringHealthScore({ data }: EngineeringHealthScoreProps) {
  const d = data ?? {
    score: 0,
    trend: "neutral" as const,
    trendDelta: 0,
    factors: [],
  };

  const scoreStr = d.score.toFixed(0);
  const color = scoreColor(d.score);
  const label = scoreLabel(d.score);

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Engineering Health Score</h3>
          <p className="text-[10px] text-textmuted mt-0.5">Composite of velocity, incidents, cycle time & delivery</p>
        </div>
        {d.trend !== "neutral" && d.trendDelta > 0 && (
          <span className={`text-xs font-mono ${d.trend === "up" ? "text-success" : "text-danger"}`}>
            {d.trend === "up" ? "↑" : "↓"}{d.trendDelta} vs last month
          </span>
        )}
      </div>

      {/* Main score */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className={`text-6xl font-mono font-black leading-none ${color}`}>
            {scoreStr}
          </div>
          <div className={`text-[10px] font-mono uppercase tracking-widest mt-1 ${color} opacity-70`}>
            {label}
          </div>
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="h-3 rounded-full bg-border/60 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${color.replace("text-", "bg-")}`}
              style={{ width: `${d.score}%` }}
            />
          </div>
          <div className="flex justify-between text-[9px] font-mono text-textmuted">
            <span>0</span>
            <span>50</span>
            <span>100</span>
          </div>
        </div>
      </div>

      {/* Factor breakdown */}
      {d.factors.length > 0 && (
        <div className="space-y-2 pt-1 border-t border-border/40">
          <p className="text-[9px] font-mono text-textmuted uppercase tracking-wider">Contributing factors</p>
          {d.factors.map((factor) => (
            <div key={factor.label} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-textmuted">{factor.label}</span>
                <span className={`text-[10px] font-mono font-bold ${scoreColor(factor.score)}`}>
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
