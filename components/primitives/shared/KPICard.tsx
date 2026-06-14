"use client";

import { useLayoutStore } from "@/store/layoutStore";
import type { KPICardData, PrimitiveStatus } from "@/types";

interface KPICardProps {
  data?: KPICardData | null;
  status?: PrimitiveStatus;
  label?: string;
  value?: string | number;
}

const ROLE_ACCENT: Record<string, { border: string; text: string; bg: string }> = {
  engineer: { border: "border-l-engineer", text: "text-engineer", bg: "bg-engineer/5" },
  cto:      { border: "border-l-cto",      text: "text-cto",      bg: "bg-cto/5" },
  pm:       { border: "border-l-pm",        text: "text-pm",       bg: "bg-pm/5" },
  designer: { border: "border-l-designer",  text: "text-designer", bg: "bg-designer/5" },
};

export function KPICard({ data, status: _status, label, value }: KPICardProps) {
  const role = useLayoutStore((s) => s.role) ?? "pm";
  const accent = ROLE_ACCENT[role] ?? ROLE_ACCENT.pm;

  const displayLabel = data?.label ?? label ?? "—";
  const displayValue = data?.value ?? value ?? "—";
  const trend = data?.trend;
  const delta = data?.delta;

  return (
    <div
      className={`rounded-xl border-l-2 border border-border bg-surface p-4 flex flex-col gap-1.5 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-default ${accent.border} ${accent.bg}`}
    >
      <span className="text-[10px] font-medium text-textmuted uppercase tracking-widest leading-none">
        {displayLabel}
      </span>
      <div className="flex items-end gap-2 mt-1">
        <span className={`text-3xl font-bold font-mono ${accent.text} leading-none`}>
          {displayValue}
        </span>
        {delta && (
          <div className="flex items-center gap-0.5 mb-0.5">
            <span
              className={`text-sm font-mono font-semibold ${
                trend === "up"
                  ? "text-success"
                  : trend === "down"
                  ? "text-danger"
                  : "text-textmuted"
              }`}
            >
              {trend === "up" ? "↑" : trend === "down" ? "↓" : "→"}
            </span>
            <span
              className={`text-xs font-mono ${
                trend === "up"
                  ? "text-success"
                  : trend === "down"
                  ? "text-danger"
                  : "text-textmuted"
              }`}
            >
              {delta}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
