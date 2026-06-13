"use client";

import type { KPICardData, PrimitiveStatus } from "@/types";

interface KPICardProps {
  data?: KPICardData | null;
  status?: PrimitiveStatus;
  label?: string;
  value?: string | number;
}

export function KPICard({ data, status, label, value }: KPICardProps) {
  const displayLabel = data?.label ?? label ?? "—";
  const displayValue = data?.value ?? value ?? "—";
  const trend = data?.trend;
  const delta = data?.delta;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 flex flex-col gap-1">
      <span className="text-xs text-textmuted uppercase tracking-wider">
        {displayLabel}
      </span>
      <div className="flex items-end gap-2">
        <span className="text-2xl font-semibold font-mono text-textprimary">
          {displayValue}
        </span>
        {delta && (
          <span
            className={`text-xs mb-0.5 font-medium ${
              trend === "up"
                ? "text-success"
                : trend === "down"
                ? "text-danger"
                : "text-textmuted"
            }`}
          >
            {trend === "up" ? "↑" : trend === "down" ? "↓" : "→"} {delta}
          </span>
        )}
      </div>
    </div>
  );
}
