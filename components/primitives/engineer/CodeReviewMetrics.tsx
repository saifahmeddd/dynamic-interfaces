"use client";

import type { PrimitiveStatus } from "@/types";

export interface PRMetrics {
  avgTimeToFirstReview: number;
  avgTimeToMerge: number;
  approvalRate: number;
  totalReviewed: number;
}

interface CodeReviewMetricsProps {
  data?: PRMetrics | null;
  status?: PrimitiveStatus;
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  if (hours < 24) return `${Math.round(hours)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

function reviewTimeColor(hours: number): string {
  if (hours > 24) return "text-danger";
  if (hours > 8) return "text-warning";
  return "text-success";
}

function mergeTimeColor(hours: number): string {
  if (hours > 72) return "text-danger";
  if (hours > 24) return "text-warning";
  return "text-success";
}

function approvalColor(rate: number): string {
  if (rate >= 90) return "text-success";
  if (rate >= 70) return "text-warning";
  return "text-danger";
}

export function CodeReviewMetrics({ data }: CodeReviewMetricsProps) {
  const metrics = data ?? {
    avgTimeToFirstReview: 0,
    avgTimeToMerge: 0,
    approvalRate: 0,
    totalReviewed: 0,
  };

  const stats = [
    {
      label: "First Review",
      value: formatHours(metrics.avgTimeToFirstReview),
      color: reviewTimeColor(metrics.avgTimeToFirstReview),
      desc: "avg wait time",
    },
    {
      label: "Time to Merge",
      value: formatHours(metrics.avgTimeToMerge),
      color: mergeTimeColor(metrics.avgTimeToMerge),
      desc: "open → merged",
    },
    {
      label: "Approval Rate",
      value: `${Math.round(metrics.approvalRate)}%`,
      color: approvalColor(metrics.approvalRate),
      desc: `${metrics.totalReviewed} reviewed`,
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Code Review Metrics</h3>
          <p className="text-[10px] text-textmuted mt-0.5">Personal PR cycle time</p>
        </div>
        <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full">
          {metrics.totalReviewed} PRs
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-border/50 bg-background/60 p-3 text-center"
          >
            <p className={`text-xl font-mono font-bold leading-none ${stat.color}`}>
              {stat.value}
            </p>
            <p className="text-[9px] text-textmuted uppercase tracking-wider mt-1.5 font-medium">{stat.label}</p>
            <p className={`text-[9px] font-mono mt-0.5 ${stat.color} opacity-70`}>{stat.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
