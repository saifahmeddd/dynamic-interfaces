"use client";

import type { TagDistribution, PrimitiveStatus } from "@/types";

interface TagDistributionChartProps {
  data?: TagDistribution[] | null;
  status?: PrimitiveStatus;
}

const TAG_COLORS = [
  "bg-pm",
  "bg-success",
  "bg-warning",
  "bg-danger",
  "bg-purple-500",
  "bg-cyan-500",
  "bg-orange-500",
  "bg-indigo-500",
];

export function TagDistributionChart({ data, status }: TagDistributionChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-textmuted text-sm">No tag data available.</p>
      </div>
    );
  }

  const top = data.slice(0, 6);
  const maxCount = top[0]?.count ?? 1;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-textprimary uppercase tracking-wider">
          Tag Distribution
        </h3>
        <span className="text-[10px] text-textmuted">
          {data.length} tags
        </span>
      </div>

      {/* Bars */}
      <div className="space-y-2">
        {top.map((item, i) => {
          const widthPct = Math.round((item.count / maxCount) * 100);
          const colorClass = TAG_COLORS[i % TAG_COLORS.length];
          return (
            <div key={item.tag} className="flex items-center gap-2">
              {/* Tag label */}
              <span className="text-[11px] text-textmuted w-20 truncate flex-shrink-0 text-right pr-2">
                {item.tag}
              </span>

              {/* Bar track */}
              <div className="flex-1 h-5 bg-border/20 rounded overflow-hidden relative">
                <div
                  className={`h-full rounded transition-all duration-700 ${colorClass} opacity-70`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>

              {/* Count */}
              <span className="text-[11px] font-mono text-textmuted w-5 text-right flex-shrink-0">
                {item.count}
              </span>
            </div>
          );
        })}
      </div>

      {data.length > 6 && (
        <p className="text-[10px] text-textmuted">+{data.length - 6} more tags</p>
      )}
    </div>
  );
}
