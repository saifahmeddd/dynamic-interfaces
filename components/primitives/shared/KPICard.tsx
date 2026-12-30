"use client";

import { useLayoutStore } from "@/store/layoutStore";
import type { KPICardData, PrimitiveStatus } from "@/types";

interface KPICardProps {
  data?: KPICardData | null;
  status?: PrimitiveStatus;
  label?: string;
  value?: string | number;
}

const ROLE_BAND: Record<string, string> = {
  engineer: "bg-engineer",
  cto:      "bg-cto",
  pm:       "bg-pm",
  designer: "bg-designer",
};

const TREND = {
  up:      { text: "text-success",   bg: "bg-success/10",   arrow: "↑" },
  down:    { text: "text-danger",    bg: "bg-danger/10",    arrow: "↓" },
  neutral: { text: "text-textmuted", bg: "bg-background",   arrow: "" },
} as const;

export function KPICard({ data, status: _status, label, value }: KPICardProps) {
  const role = useLayoutStore((s) => s.role) ?? "pm";
  const band = ROLE_BAND[role] ?? ROLE_BAND.pm;

  const displayLabel = data?.label ?? label ?? "—";
  const displayValue = data?.value ?? value ?? "—";
  const trend = TREND[data?.trend ?? "neutral"] ?? TREND.neutral;
  const delta = data?.delta;

  return (
    <div className="relative h-full overflow-hidden rounded-xl border border-border bg-surface px-4 pb-4 pt-5">
      <span aria-hidden className={`absolute inset-x-0 top-0 h-[3px] ${band}`} />
      <p className="text-[13px] font-medium text-textmuted">{displayLabel}</p>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-[34px] font-semibold leading-none tabular-nums text-textprimary" style={{ fontStretch: "85%" }}>
          {displayValue}
        </span>
        {delta && (
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${trend.text} ${trend.bg}`}>
            {trend.arrow && <span aria-hidden className="mr-0.5">{trend.arrow}</span>}
            {delta}
          </span>
        )}
      </div>
    </div>
  );
}
