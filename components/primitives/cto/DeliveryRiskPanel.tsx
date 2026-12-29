"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { DeliveryRiskItem, PrimitiveStatus } from "@/types";

interface DeliveryRiskPanelProps {
  data?: DeliveryRiskItem[] | null;
  status?: PrimitiveStatus;
}

const RISK_BADGE: Record<DeliveryRiskItem["riskLevel"], string> = {
  low: "bg-success/15 text-success border-success/30",
  medium: "bg-warning/15 text-warning border-warning/30",
  high: "bg-danger/15 text-danger border-danger/30",
  critical: "bg-danger/25 text-danger border-danger/50",
};

const RISK_LABEL: Record<DeliveryRiskItem["riskLevel"], string> = {
  low: "LOW",
  medium: "MED",
  high: "HIGH",
  critical: "CRIT",
};

const RISK_BAR: Record<DeliveryRiskItem["riskLevel"], string> = {
  low: "bg-success",
  medium: "bg-warning",
  high: "bg-danger",
  critical: "bg-danger",
};

const RISK_LEFT: Record<DeliveryRiskItem["riskLevel"], string> = {
  low: "border-l-success",
  medium: "border-l-warning",
  high: "border-l-danger",
  critical: "border-l-danger",
};

const RISK_ORDER: Record<DeliveryRiskItem["riskLevel"], number> = {
  critical: 0, high: 1, medium: 2, low: 3,
};

function ownerInitials(name: string): string {
  const parts = name.split(/[\s._-]/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function DeliveryRiskPanel({ data, status }: DeliveryRiskPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-2.5 w-28 rounded" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-lg border border-border/40 bg-background/60 p-3 space-y-2">
              <div className="flex items-start gap-2">
                <Skeleton className="h-5 w-10 rounded shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-3/4 rounded" />
                  <div className="flex gap-2">
                    <Skeleton className="w-4 h-4 rounded-full shrink-0" />
                    <Skeleton className="h-2.5 w-20 rounded" />
                    <Skeleton className="h-2.5 w-16 rounded ml-auto" />
                  </div>
                </div>
              </div>
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 h-full flex flex-col items-center justify-center gap-2">
        <div className="w-8 h-8 rounded-full bg-danger/10 border border-danger/20 flex items-center justify-center">
          <span className="text-danger text-sm font-bold font-mono">!</span>
        </div>
        <p className="text-xs text-danger font-medium">Failed to load delivery risk</p>
        <p className="text-[11px] text-textmuted">Check Linear connector</p>
      </div>
    );
  }

  const items = (data ?? []).slice().sort(
    (a, b) => RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel]
  );
  const highRisk = items.filter((i) => i.riskLevel === "high" || i.riskLevel === "critical").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Delivery Risk</h3>
          {highRisk > 0 && (
            <p className="text-[11px] text-danger mt-0.5">{highRisk} project{highRisk !== 1 ? "s" : ""} at high risk</p>
          )}
        </div>
        {highRisk > 0 ? (
          <span className="text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30 tabular-nums">
            {highRisk} at risk
          </span>
        ) : (
          <span className="text-xs font-mono bg-success/15 text-success px-2 py-0.5 rounded-full border border-success/30">
            On track
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center border border-success/20">
            <span className="text-success text-sm font-bold">✓</span>
          </div>
          <p className="text-xs text-textmuted">No projects at risk</p>
          <p className="text-[11px] text-textmuted">Connect Linear to see delivery risk</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {items.map((item, i) => (
            <div
              key={`${item.project}-${i}`}
              className={`rounded-lg border-l-2 border border-border/50 bg-background/60 p-3 space-y-2 ${RISK_LEFT[item.riskLevel]}`}
            >
              <div className="flex items-start gap-2">
                <span className={`shrink-0 mt-0.5 text-[10.5px] font-mono font-bold px-1.5 py-0.5 rounded border ${RISK_BADGE[item.riskLevel]}`}>
                  {RISK_LABEL[item.riskLevel]}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-textprimary truncate font-medium">{item.project}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="w-4 h-4 rounded-full bg-cto/15 border border-cto/25 flex items-center justify-center shrink-0">
                      <span className="text-[10.5px] font-mono font-bold text-cto">{ownerInitials(item.owner)}</span>
                    </div>
                    <span className="text-[10.5px] text-textmuted truncate">{item.owner}</span>
                    <span className="text-[10.5px] font-mono text-textmuted ml-auto shrink-0">due {item.targetDate}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] text-textmuted">Progress</span>
                  <span className="text-[10.5px] font-mono text-textprimary tabular-nums">{item.progress}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-border/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${RISK_BAR[item.riskLevel]}`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>

              {item.daysOverdue > 0 && (
                <p className="text-[10.5px] text-danger font-mono font-bold tabular-nums">
                  {item.daysOverdue}d overdue
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
