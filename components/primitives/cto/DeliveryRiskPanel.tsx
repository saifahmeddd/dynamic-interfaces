"use client";

import type { DeliveryRiskItem, PrimitiveStatus } from "@/types";

interface DeliveryRiskPanelProps {
  data?: DeliveryRiskItem[] | null;
  status?: PrimitiveStatus;
}

const RISK_STYLE: Record<DeliveryRiskItem["riskLevel"], string> = {
  low: "bg-success/10 text-success border-success/20",
  medium: "bg-warning/10 text-warning border-warning/20",
  high: "bg-danger/10 text-danger border-danger/20",
  critical: "bg-danger/20 text-danger border-danger/40",
};

export function DeliveryRiskPanel({ data }: DeliveryRiskPanelProps) {
  const items = data ?? [];
  const highRisk = items.filter((i) => i.riskLevel === "high" || i.riskLevel === "critical").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Delivery Risk</h3>
        {highRisk > 0 && (
          <span className="text-xs bg-danger/10 text-danger rounded-full px-2 py-0.5">
            {highRisk} at risk
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No projects at risk. Connect Linear to see delivery risk.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {items.map((item, i) => (
            <div
              key={`${item.project}-${i}`}
              className="rounded-lg border border-border bg-background/40 p-3 space-y-2"
            >
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-textprimary truncate">{item.project}</p>
                  <p className="text-[10px] text-textmuted mt-0.5">{item.owner}</p>
                </div>
                <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${RISK_STYLE[item.riskLevel]}`}>
                  {item.riskLevel}
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-textmuted">Progress</span>
                  <span className="font-mono text-textprimary">{item.progress}%</span>
                </div>
                <div className="h-1 rounded-full bg-border overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${item.riskLevel === "low" ? "bg-success" : item.riskLevel === "medium" ? "bg-warning" : "bg-danger"}`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
              {item.daysOverdue > 0 && (
                <p className="text-[10px] text-danger font-mono">{item.daysOverdue}d overdue · due {item.targetDate}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
