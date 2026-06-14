"use client";

import type { ServiceHealth, PrimitiveStatus } from "@/types";

interface ProductionHealthPanelProps {
  data?: ServiceHealth[] | null;
  status?: PrimitiveStatus;
}

const STATUS_DOT: Record<ServiceHealth["status"], string> = {
  healthy: "bg-success",
  degraded: "bg-warning animate-pulse",
  down: "bg-danger animate-pulse",
};

const STATUS_BADGE: Record<ServiceHealth["status"], string> = {
  healthy: "bg-success/15 text-success border-success/30",
  degraded: "bg-warning/15 text-warning border-warning/30",
  down: "bg-danger/15 text-danger border-danger/30",
};

function errorRateStyle(rate: number): string {
  if (rate > 1) return "text-danger";
  if (rate > 0.1) return "text-warning";
  return "text-success";
}

function uptimeStyle(uptime: number): string {
  if (uptime < 99) return "text-danger";
  if (uptime < 99.9) return "text-warning";
  return "text-success";
}

function latencyStyle(p99: number): string {
  if (p99 > 500) return "text-danger";
  if (p99 > 200) return "text-warning";
  return "text-textprimary";
}

export function ProductionHealthPanel({ data }: ProductionHealthPanelProps) {
  const services = (data ?? []).slice().sort((a, b) => {
    const order = { down: 0, degraded: 1, healthy: 2 };
    return order[a.status] - order[b.status];
  });

  const downCount = services.filter((s) => s.status === "down").length;
  const degradedCount = services.filter((s) => s.status === "degraded").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Production Health</h3>
          <p className="text-[10px] text-textmuted mt-0.5">
            {downCount === 0 && degradedCount === 0
              ? <span className="text-success">All services healthy</span>
              : <>{downCount > 0 && <span className="text-danger">{downCount} down</span>}{downCount > 0 && degradedCount > 0 && <span className="text-border/60 mx-1">·</span>}{degradedCount > 0 && <span className="text-warning">{degradedCount} degraded</span>}</>}
          </p>
        </div>
        {downCount > 0 ? (
          <span className="text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30">
            {downCount} down
          </span>
        ) : degradedCount > 0 ? (
          <span className="text-xs font-mono bg-warning/15 text-warning px-2 py-0.5 rounded-full border border-warning/30">
            {degradedCount} degraded
          </span>
        ) : (
          <span className="text-xs font-mono bg-success/15 text-success px-2 py-0.5 rounded-full border border-success/30">
            Healthy
          </span>
        )}
      </div>

      {services.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">Connect Sentry to see service health</p>
        </div>
      ) : (
        <div className="space-y-0 max-h-72 overflow-y-auto pr-1">
          {/* Table header */}
          <div className="grid grid-cols-[1fr_60px_60px_60px_56px] gap-2 px-3 pb-1.5 border-b border-border/40">
            <span className="text-[9px] font-mono text-textmuted uppercase tracking-wider">Service</span>
            <span className="text-[9px] font-mono text-textmuted uppercase tracking-wider text-right">Err/hr</span>
            <span className="text-[9px] font-mono text-textmuted uppercase tracking-wider text-right">p50</span>
            <span className="text-[9px] font-mono text-textmuted uppercase tracking-wider text-right">p99</span>
            <span className="text-[9px] font-mono text-textmuted uppercase tracking-wider text-right">Uptime</span>
          </div>

          {services.map((svc, i) => (
            <div
              key={`${svc.service}-${i}`}
              className={`grid grid-cols-[1fr_60px_60px_60px_56px] gap-2 items-center px-3 py-2 hover:bg-border/10 transition-colors ${svc.status === "down" ? "bg-danger/5" : ""}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT[svc.status]}`} />
                <span className="text-xs text-textprimary truncate">{svc.service}</span>
              </div>
              <span className={`text-[10px] font-mono text-right ${errorRateStyle(svc.errorRate)}`}>
                {svc.errorRate.toFixed(2)}
              </span>
              <span className="text-[10px] font-mono text-textmuted text-right">
                {svc.p50Latency}ms
              </span>
              <span className={`text-[10px] font-mono text-right ${latencyStyle(svc.p99Latency)}`}>
                {svc.p99Latency}ms
              </span>
              <span className={`text-[10px] font-mono text-right ${uptimeStyle(svc.uptime)}`}>
                {svc.uptime.toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
