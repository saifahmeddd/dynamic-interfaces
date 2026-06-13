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
      accent: "text-engineer",
      alert: summary.openPRs > 10,
    },
    {
      label: "Active Blockers",
      value: summary.activeBlockers,
      accent: summary.activeBlockers > 0 ? "text-danger" : "text-success",
      alert: summary.activeBlockers > 3,
    },
    {
      label: "Production Errors",
      value: summary.productionErrors,
      accent: summary.productionErrors > 0 ? "text-danger" : "text-success",
      alert: summary.productionErrors > 0,
    },
    {
      label: "Sprint Progress",
      value: `${summary.sprintProgress}%`,
      accent: summary.sprintProgress >= 70 ? "text-success" : "text-warning",
      alert: false,
    },
    {
      label: "Over Capacity",
      value: summary.teamMembersOver,
      accent: summary.teamMembersOver > 0 ? "text-warning" : "text-success",
      alert: summary.teamMembersOver > 2,
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
      <h3 className="text-sm font-semibold text-textprimary">Executive Summary</h3>
      <div className="grid grid-cols-5 gap-3">
        {metrics.map((m) => (
          <div
            key={m.label}
            className={`rounded-lg border p-3 text-center ${m.alert ? "border-danger/30 bg-danger/5" : "border-border bg-background/40"}`}
          >
            <p className={`text-2xl font-mono font-bold ${m.accent}`}>{m.value}</p>
            <p className="text-[10px] text-textmuted mt-1 leading-tight">{m.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
