"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { ExecutiveSummary, PrimitiveStatus } from "@/types";

interface ExecutiveSummaryPanelProps {
  data?: ExecutiveSummary | null;
  status?: PrimitiveStatus;
}

const statusStyle = {
  danger: { value: "text-danger", bg: "bg-danger/8 border-danger/25", left: "border-l-danger" },
  warning: { value: "text-warning", bg: "bg-warning/8 border-warning/25", left: "border-l-warning" },
  success: { value: "text-success", bg: "bg-success/8 border-success/25", left: "border-l-success" },
  neutral: { value: "text-cto", bg: "border-border/40 bg-background/60", left: "border-l-cto" },
} as const;

type StatusKey = keyof typeof statusStyle;

export function ExecutiveSummaryPanel({ data, status }: ExecutiveSummaryPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-36 rounded" />
            <Skeleton className="h-2.5 w-48 rounded" />
          </div>
          <Skeleton className="w-2 h-2 rounded-full" />
        </div>
        <div className="grid grid-cols-5 gap-2.5">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="rounded-lg border border-border/40 bg-background/60 p-3 text-center space-y-2">
              <Skeleton className="h-8 w-8 rounded mx-auto" />
              <Skeleton className="h-2.5 w-12 rounded mx-auto" />
              <Skeleton className="h-2.5 w-10 rounded mx-auto" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 flex flex-col items-center justify-center gap-2 min-h-[100px]">
        <p className="text-xs text-danger font-medium">Failed to load executive summary</p>
        <p className="text-[10px] text-textmuted">Check connector health</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 flex flex-col items-center justify-center gap-2 min-h-[100px]">
        <p className="text-xs text-textmuted">No summary data available</p>
        <p className="text-[10px] text-textmuted/60">Connect Linear and Sentry to populate</p>
      </div>
    );
  }

  const metrics: { label: string; value: number; unit: string; status: StatusKey; desc: string }[] = [
    {
      label: "Open PRs",
      value: data.openPRs,
      unit: "",
      status: data.openPRs > 10 ? "danger" : data.openPRs > 5 ? "warning" : "neutral",
      desc: data.openPRs > 10 ? "High queue" : data.openPRs > 5 ? "Moderate" : "Healthy",
    },
    {
      label: "Active Blockers",
      value: data.activeBlockers,
      unit: "",
      status: data.activeBlockers > 3 ? "danger" : data.activeBlockers > 0 ? "warning" : "success",
      desc: data.activeBlockers === 0 ? "Clear" : data.activeBlockers > 3 ? "Critical" : "Action needed",
    },
    {
      label: "Prod Errors",
      value: data.productionErrors,
      unit: "",
      status: data.productionErrors > 0 ? "danger" : "success",
      desc: data.productionErrors === 0 ? "All clear" : "Investigate",
    },
    {
      label: "Sprint",
      value: data.sprintProgress,
      unit: "%",
      status: data.sprintProgress >= 70 ? "success" : data.sprintProgress >= 40 ? "warning" : "danger",
      desc: data.sprintProgress >= 70 ? "On track" : "At risk",
    },
    {
      label: "Over Capacity",
      value: data.teamMembersOver,
      unit: "",
      status: data.teamMembersOver > 2 ? "danger" : data.teamMembersOver > 0 ? "warning" : "success",
      desc: data.teamMembersOver === 0 ? "Balanced" : `${data.teamMembersOver} engineers`,
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Executive Summary</h3>
          <p className="text-[10px] text-textmuted mt-0.5">Engineering health at a glance</p>
        </div>
        <div className="w-2 h-2 rounded-full bg-cto animate-pulse" />
      </div>

      <div className="grid grid-cols-5 gap-2.5">
        {metrics.map((m) => {
          const s = statusStyle[m.status];
          return (
            <div
              key={m.label}
              className={`rounded-lg border-l-2 border p-3 text-center ${s.bg} ${s.left}`}
            >
              <p className={`text-2xl font-mono font-bold leading-none tabular-nums ${s.value}`}>
                {m.value}{m.unit}
              </p>
              <p className="text-[9px] text-textmuted mt-1.5 leading-tight font-medium uppercase tracking-wider">{m.label}</p>
              <p className={`text-[9px] mt-1 font-mono ${s.value} opacity-80`}>{m.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
