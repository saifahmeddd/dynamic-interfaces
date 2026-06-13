"use client";

import type { ZeplinHandoff, PrimitiveStatus } from "@/types";

interface DesignHandoffStatusProps {
  data?: ZeplinHandoff | null;
  status?: PrimitiveStatus;
}

export function DesignHandoffStatus({ data, status }: DesignHandoffStatusProps) {
  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-textmuted text-sm">
          Connect Zeplin to see handoff status.
        </p>
      </div>
    );
  }

  const { projectName, readyForDev, inDev, implemented, totalScreens } = data;
  const handedOffPercent =
    totalScreens > 0
      ? Math.round(((inDev + implemented) / totalScreens) * 100)
      : 0;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-textprimary">
          Design Handoff
        </h3>
        <p className="text-xs text-textmuted mt-0.5 truncate">{projectName}</p>
      </div>

      {/* Pipeline stages */}
      <div className="space-y-2">
        <Stage
          label="Ready for Dev"
          count={readyForDev}
          color="bg-warning"
          total={totalScreens}
        />
        <Stage
          label="In Development"
          count={inDev}
          color="bg-pm"
          total={totalScreens}
        />
        <Stage
          label="Implemented"
          count={implemented}
          color="bg-success"
          total={totalScreens}
        />
      </div>

      {/* Overall progress */}
      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="text-textmuted">Overall handoff</span>
          <span className="text-textprimary font-mono">{handedOffPercent}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-border overflow-hidden">
          <div
            className="h-full bg-designer rounded-full transition-all duration-700"
            style={{ width: `${handedOffPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function Stage({
  label,
  count,
  color,
  total,
}: {
  label: string;
  count: number;
  color: string;
  total: number;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full shrink-0 ${color}`} />
      <span className="text-xs text-textmuted flex-1">{label}</span>
      <span className="text-xs font-mono text-textprimary">{count}</span>
    </div>
  );
}
