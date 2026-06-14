"use client";

import type { ExecutiveSummary, PrimitiveStatus } from "@/types";

interface ExecutiveSummaryPanelProps {
  data?: ExecutiveSummary | null;
  status?: PrimitiveStatus;
}

export function ExecutiveSummaryPanel({ data }: ExecutiveSummaryPanelProps) {
  const summary: ExecutiveSummary = data ?? {
    openPRs: 0,
    activeBlockers: 0,
    productionErrors: 0,
    sprintProgress: 0,
    teamMembersOver: 0,
  };

  const metrics = [
    {
      label: "Open PRs",
      value: summary.openPRs,
      unit: "",
      status: summary.openPRs > 10 ? "danger" : summary.openPRs > 5 ? "warning" : "neutral",
      desc: summary.openPRs > 10 ? "High queue" : summary.openPRs > 5 ? "Moderate" : "Healthy",
    },
    {
      label: "Active Blockers",
      value: summary.activeBlockers,
      unit: "",
      status: summary.activeBlockers > 3 ? "danger" : summary.activeBlockers > 0 ? "warning" : "success",
      desc: summary.activeBlockers === 0 ? "Clear" : summary.activeBlockers > 3 ? "Critical" : "Action needed",
    },
    {
      label: "Prod Errors",
      value: summary.productionErrors,
      unit: "",
      status: summary.productionErrors > 0 ? "danger" : "success",
      desc: summary.productionErrors === 0 ? "All clear" : "Investigate",
    },
    {
      label: "Sprint",
      value: summary.sprintProgress,
      unit: "%",
      status: summary.sprintProgress >= 70 ? "success" : summary.sprintProgress >= 40 ? "warning" : "danger",
      desc: summary.sprintProgress >= 70 ? "On track" : "At risk",
    },
    {
      label: "Over Capacity",
      value: summary.teamMembersOver,
      unit: "",
      status: summary.teamMembersOver > 2 ? "danger" : summary.teamMembersOver > 0 ? "warning" : "success",
      desc: summary.teamMembersOver === 0 ? "Balanced" : `${summary.teamMembersOver} engineers`,
    },
  ] as const;

  const statusStyle = {
    danger: { value: "text-danger", bg: "bg-danger/8 border-danger/25", left: "border-l-danger" },
    warning: { value: "text-warning", bg: "bg-warning/8 border-warning/25", left: "border-l-warning" },
    success: { value: "text-success", bg: "bg-success/8 border-success/25", left: "border-l-success" },
    neutral: { value: "text-cto", bg: "border-border/40 bg-background/60", left: "border-l-cto" },
  } as const;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Executive Summary</h3>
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
              <p className={`text-2xl font-mono font-bold leading-none ${s.value}`}>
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
