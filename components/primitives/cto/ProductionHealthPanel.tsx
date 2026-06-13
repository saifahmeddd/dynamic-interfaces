"use client";

import type { ServiceHealth, PrimitiveStatus } from "@/types";

interface ProductionHealthPanelProps {
  data?: ServiceHealth[] | null;
  status?: PrimitiveStatus;
}

const STATUS_STYLE: Record<ServiceHealth["status"], string> = {
  healthy: "text-success bg-success/10 border-success/20",
  degraded: "text-warning bg-warning/10 border-warning/20",
  down: "text-danger bg-danger/10 border-danger/20",
};

const STATUS_DOT: Record<ServiceHealth["status"], string> = {
  healthy: "bg-success",
  degraded: "bg-warning",
  down: "bg-danger animate-pulse",
};

export function ProductionHealthPanel({ data }: ProductionHealthPanelProps) {
  const services = data ?? [];
  const downCount = services.filter((s) => s.status === "down").length;
  const degradedCount = services.filter((s) => s.status === "degraded").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Production Health</h3>
        {downCount > 0 ? (
          <span className="text-xs bg-danger/10 text-danger rounded-full px-2 py-0.5">
            {downCount} down
          </span>
        ) : degradedCount > 0 ? (
          <span className="text-xs bg-warning/10 text-warning rounded-full px-2 py-0.5">
            {degradedCount} degraded
          </span>
        ) : (
          <span className="text-xs text-success">All healthy</span>
        )}
      </div>

      {services.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">Connect Sentry to see service health.</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {services.map((svc, i) => (
            <div
              key={`${svc.service}-${i}`}
              className="flex items-center gap-3 rounded-lg border border-border bg-background/40 px-3 py-2"
            >
              <div className={`w-2 h-2 rounded-full shrink-0 ${STATUS_DOT[svc.status]}`} />
              <span className="text-xs text-textprimary flex-1 truncate">{svc.service}</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${STATUS_STYLE[svc.status]}`}>
                {svc.status}
              </span>
              <span className="text-[10px] font-mono text-textmuted w-16 text-right">
                {svc.errorRate.toFixed(1)}/h
              </span>
              <span className="text-[10px] font-mono text-textmuted w-12 text-right">
                {svc.uptime.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
