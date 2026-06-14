"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { PrimitiveStatus, PRMetrics } from "@/types";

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

export function CodeReviewMetrics({ data, status }: CodeReviewMetricsProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-36 rounded" />
            <Skeleton className="h-2.5 w-28 rounded" />
          </div>
          <Skeleton className="h-5 w-12 rounded-full" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-lg border border-border/40 bg-background/60 p-3 text-center space-y-2">
              <Skeleton className="h-7 w-12 rounded mx-auto" />
              <Skeleton className="h-2.5 w-14 rounded mx-auto" />
              <Skeleton className="h-2.5 w-10 rounded mx-auto" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 flex flex-col items-center justify-center gap-2 min-h-[120px]">
        <p className="text-xs text-danger font-medium">Failed to load review metrics</p>
        <p className="text-[10px] text-textmuted">Check GitHub connector</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 flex flex-col items-center justify-center gap-2 min-h-[120px]">
        <p className="text-xs text-textmuted">No review metrics available</p>
        <p className="text-[10px] text-textmuted/60">Connect GitHub to see cycle time</p>
      </div>
    );
  }

  const stats = [
    {
      label: "First Review",
      value: formatHours(data.avgTimeToFirstReview),
      color: reviewTimeColor(data.avgTimeToFirstReview),
      desc: "avg wait time",
    },
    {
      label: "Time to Merge",
      value: formatHours(data.avgTimeToMerge),
      color: mergeTimeColor(data.avgTimeToMerge),
      desc: "open → merged",
    },
    {
      label: "Approval Rate",
      value: `${Math.round(data.approvalRate)}%`,
      color: approvalColor(data.approvalRate),
      desc: `${data.totalReviewed} reviewed`,
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Code Review Metrics</h3>
          <p className="text-[10px] text-textmuted mt-0.5">Personal PR cycle time</p>
        </div>
        <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full tabular-nums">
          {data.totalReviewed} PRs
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-border/50 bg-background/60 p-3 text-center"
          >
            <p className={`text-xl font-mono font-bold leading-none tabular-nums ${stat.color}`}>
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
