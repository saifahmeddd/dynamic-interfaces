"use client";

import type { ServiceHealth, PrimitiveStatus } from "@/types";

interface ProductionHealthPanelProps {
  data?: ServiceHealth[];
  status: PrimitiveStatus;
}

const HEALTH_STYLES: Record<ServiceHealth["status"], string> = {
  healthy: "text-success",
  degraded: "text-warning",
  down: "text-danger",
};

const HEALTH_LABELS: Record<ServiceHealth["status"], string> = {
  healthy: "Healthy",
  degraded: "Degraded",
  down: "Down",
};

const HEALTH_DOT: Record<ServiceHealth["status"], string> = {
  healthy: "bg-success",
  degraded: "bg-warning",
  down: "bg-danger",
};

function ProductionHealthSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-32 bg-border rounded" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
          <div className="h-2.5 w-2.5 rounded-full bg-border shrink-0" />
          <div className="flex-1 h-3 bg-border rounded" />
          <div className="h-3 w-10 bg-border rounded" />
          <div className="h-3 w-14 bg-border rounded" />
          <div className="h-3 w-12 bg-border rounded" />
        </div>
      ))}
    </div>
  );
}

export default function ProductionHealthPanel({ data, status }: ProductionHealthPanelProps) {
  if (status === "loading" || status === "empty") return <ProductionHealthSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Health data unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const downCount = items.filter((s) => s.status === "down").length;
  const degradedCount = items.filter((s) => s.status === "degraded").length;
  const allHealthy = downCount === 0 && degradedCount === 0;

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Production Health
        </span>
        <div className="flex items-center gap-2">
          {allHealthy ? (
            <span className="text-xs font-mono text-success">All systems nominal</span>
          ) : (
            <>
              {downCount > 0 && <span className="text-xs font-mono text-danger">{downCount} down</span>}
              {degradedCount > 0 && <span className="text-xs font-mono text-warning">{degradedCount} degraded</span>}
            </>
          )}
        </div>
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-textmuted font-sans">No services configured</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="px-4 py-2 text-left font-sans text-textmuted font-normal">Service</th>
                <th className="px-4 py-2 text-right font-mono text-textmuted font-normal">Err%</th>
                <th className="px-4 py-2 text-right font-mono text-textmuted font-normal">p50</th>
                <th className="px-4 py-2 text-right font-mono text-textmuted font-normal">p99</th>
                <th className="px-4 py-2 text-right font-mono text-textmuted font-normal">Uptime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {items.map((svc) => (
                <tr key={svc.service} className="hover:bg-border/20 transition-colors">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${HEALTH_DOT[svc.status]}`} />
                      <span className="font-sans text-textprimary truncate">{svc.service}</span>
                    </div>
                  </td>
                  <td className={`px-4 py-2.5 text-right font-mono ${svc.errorRate > 1 ? "text-danger" : "text-textmuted"}`}>
                    {svc.errorRate.toFixed(2)}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-textmuted">{svc.p50Latency}ms</td>
                  <td className={`px-4 py-2.5 text-right font-mono ${svc.p99Latency > 500 ? "text-warning" : "text-textmuted"}`}>
                    {svc.p99Latency}ms
                  </td>
                  <td className={`px-4 py-2.5 text-right font-mono ${HEALTH_STYLES[svc.status]}`}>
                    {svc.uptime.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
