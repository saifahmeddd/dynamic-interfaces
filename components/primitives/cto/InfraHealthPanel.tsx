"use client";

import type { RenderInfraSnapshot, RenderServiceSummary, RenderDeployStatus, PrimitiveStatus } from "@/types";

interface InfraHealthPanelProps {
  data?: RenderInfraSnapshot | null;
  status?: PrimitiveStatus;
}

const STATUS_DOT: Partial<Record<RenderDeployStatus, string>> = {
  live: "bg-success",
  build_failed: "bg-danger animate-pulse",
  update_failed: "bg-danger animate-pulse",
  pre_deploy_failed: "bg-danger animate-pulse",
  build_in_progress: "bg-warning animate-pulse",
  update_in_progress: "bg-warning animate-pulse",
  pre_deploy_in_progress: "bg-warning animate-pulse",
  deactivated: "bg-border/60",
};

const STATUS_LABEL_SHORT: Partial<Record<RenderDeployStatus, string>> = {
  live: "Live",
  build_failed: "Failed",
  update_failed: "Failed",
  pre_deploy_failed: "Failed",
  build_in_progress: "Building",
  update_in_progress: "Updating",
  deactivated: "Inactive",
  canceled: "Cancelled",
};

function getStatusDot(status: RenderDeployStatus): string {
  return STATUS_DOT[status] ?? "bg-textmuted";
}

function getStatusText(status: RenderDeployStatus): string {
  return STATUS_LABEL_SHORT[status] ?? status;
}

function isFailedStatus(status: RenderDeployStatus): boolean {
  return status === "build_failed" || status === "update_failed" || status === "pre_deploy_failed";
}

function ServiceRow({ svc }: { svc: RenderServiceSummary }) {
  const failed = isFailedStatus(svc.status);
  return (
    <div className={`flex items-center gap-2.5 py-2 border-b border-border/30 last:border-0 ${failed ? "bg-danger/3" : ""}`}>
      <span className={`w-2 h-2 rounded-full shrink-0 ${getStatusDot(svc.status)}`} />
      <span className="text-xs text-textprimary flex-1 truncate">{svc.name}</span>
      <span className="text-[9px] font-mono text-textmuted/70 shrink-0">
        {svc.type.replace(/_/g, " ")}
      </span>
      {svc.recentFailures > 0 && (
        <span className="text-[9px] font-mono text-danger shrink-0">
          {svc.recentFailures}✗
        </span>
      )}
      <span className={`text-[9px] font-mono shrink-0 ${failed ? "text-danger" : svc.status === "live" ? "text-success" : "text-textmuted"}`}>
        {getStatusText(svc.status)}
      </span>
      {svc.serviceUrl && (
        <a
          href={svc.serviceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[9px] font-mono text-textmuted hover:text-cto transition-colors shrink-0 max-w-[110px] truncate"
        >
          {svc.serviceUrl.replace(/^https?:\/\//, "")}
        </a>
      )}
    </div>
  );
}

export function InfraHealthPanel({ data }: InfraHealthPanelProps) {
  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <h3 className="text-sm font-semibold text-textprimary">Infrastructure Health</h3>
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No Render services configured</p>
          <p className="text-[10px] text-textmuted/60">Set RENDER_SERVICE_IDS in env</p>
        </div>
      </div>
    );
  }

  const allHealthy = data.failedCount === 0 && data.buildingCount === 0;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Infrastructure Health</h3>
          <p className="text-[10px] text-textmuted mt-0.5">Render · {data.totalServices} services</p>
        </div>
        {allHealthy ? (
          <span className="text-xs font-mono bg-success/15 text-success px-2 py-0.5 rounded-full border border-success/30">
            All live
          </span>
        ) : data.failedCount > 0 ? (
          <span className="text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30">
            {data.failedCount} failed
          </span>
        ) : (
          <span className="text-xs font-mono bg-warning/15 text-warning px-2 py-0.5 rounded-full border border-warning/30">
            {data.buildingCount} building
          </span>
        )}
      </div>

      {/* Summary counters */}
      <div className="grid grid-cols-3 gap-2">
        {data.liveCount > 0 && (
          <div className="rounded-lg border border-success/25 bg-success/8 p-2.5 text-center">
            <p className="text-lg font-mono font-bold text-success">{data.liveCount}</p>
            <p className="text-[9px] font-mono text-success/70 uppercase tracking-wider mt-0.5">Live</p>
          </div>
        )}
        {data.failedCount > 0 && (
          <div className="rounded-lg border border-danger/25 bg-danger/8 p-2.5 text-center">
            <p className="text-lg font-mono font-bold text-danger">{data.failedCount}</p>
            <p className="text-[9px] font-mono text-danger/70 uppercase tracking-wider mt-0.5">Failed</p>
          </div>
        )}
        {data.buildingCount > 0 && (
          <div className="rounded-lg border border-warning/25 bg-warning/8 p-2.5 text-center">
            <p className="text-lg font-mono font-bold text-warning">{data.buildingCount}</p>
            <p className="text-[9px] font-mono text-warning/70 uppercase tracking-wider mt-0.5">Building</p>
          </div>
        )}
        {data.deactivatedCount > 0 && data.liveCount === 0 && data.failedCount === 0 && data.buildingCount === 0 && (
          <div className="rounded-lg border border-border/40 bg-border/8 p-2.5 text-center col-span-3">
            <p className="text-lg font-mono font-bold text-textmuted">{data.deactivatedCount}</p>
            <p className="text-[9px] font-mono text-textmuted/70 uppercase tracking-wider mt-0.5">Deactivated</p>
          </div>
        )}
      </div>

      {/* Per-service list */}
      {data.services.length > 0 && (
        <div className="space-y-0 max-h-44 overflow-y-auto pr-1">
          {data.services.map((svc) => (
            <ServiceRow key={svc.id} svc={svc} />
          ))}
        </div>
      )}
    </div>
  );
}
