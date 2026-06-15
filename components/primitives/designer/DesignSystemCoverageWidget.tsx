"use client";

import type { PrimitiveStatus } from "@/types";

interface CoverageData {
  totalComponents: number;
  implementedComponents: number;
  coveragePercent: number;
  staleCount: number;
  recentUpdates: string[];
}

interface DesignSystemCoverageWidgetProps {
  data?: CoverageData | null;
  status?: PrimitiveStatus;
}

export function DesignSystemCoverageWidget({ data, status }: DesignSystemCoverageWidgetProps) {
  if (!data) {
    return (
      <div className="rounded-xl border border-designer/20 bg-surface p-4">
        <p className="text-xs text-textmuted">No design system coverage data available.</p>
      </div>
    );
  }

  const missing = Math.max(data.totalComponents - data.implementedComponents, 0);

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[10px] font-semibold uppercase tracking-wider text-textmuted">Design System Coverage</h3>
          <p className="mt-1 text-sm font-semibold text-textprimary">{data.coveragePercent}% mapped</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-mono text-designer">{data.implementedComponents}</p>
          <p className="text-[10px] text-textmuted">implemented</p>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-border/50">
        <div className="h-full rounded-full bg-designer transition-all duration-500" style={{ width: `${data.coveragePercent}%` }} />
      </div>

      <div className="grid grid-cols-2 gap-2 text-[10px]">
        <div className="rounded-lg border border-border/30 bg-background/20 p-2">
          <p className="text-textmuted">Missing</p>
          <p className="mt-1 font-mono text-textprimary">{missing}</p>
        </div>
        <div className="rounded-lg border border-border/30 bg-background/20 p-2">
          <p className="text-textmuted">Stale</p>
          <p className="mt-1 font-mono text-amber-300">{data.staleCount}</p>
        </div>
      </div>

      {data.recentUpdates.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {data.recentUpdates.slice(0, 3).map((item) => (
            <span key={item} className="rounded-full bg-designer/10 px-2 py-1 text-[10px] text-designer">
              {item}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
