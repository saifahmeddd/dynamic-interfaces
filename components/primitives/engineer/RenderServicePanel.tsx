"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { RenderServiceSummary, RenderDeployStatus, PrimitiveStatus } from "@/types";

interface RenderServicePanelProps {
  data?: RenderServiceSummary[] | null;
  status?: PrimitiveStatus;
}

const STATUS_DOT: Partial<Record<RenderDeployStatus, string>> = {
  live: "bg-success",
  build_in_progress: "bg-warning animate-pulse",
  update_in_progress: "bg-warning animate-pulse",
  pre_deploy_in_progress: "bg-warning animate-pulse",
  build_failed: "bg-danger animate-pulse",
  update_failed: "bg-danger animate-pulse",
  pre_deploy_failed: "bg-danger animate-pulse",
  deactivated: "bg-border/60",
  canceled: "bg-border/60",
};

const STATUS_BADGE: Partial<Record<RenderDeployStatus, string>> = {
  live: "bg-success/15 text-success border-success/30",
  build_in_progress: "bg-warning/15 text-warning border-warning/30",
  update_in_progress: "bg-warning/15 text-warning border-warning/30",
  pre_deploy_in_progress: "bg-warning/15 text-warning border-warning/30",
  build_failed: "bg-danger/15 text-danger border-danger/30",
  update_failed: "bg-danger/15 text-danger border-danger/30",
  pre_deploy_failed: "bg-danger/15 text-danger border-danger/30",
  deactivated: "bg-border/30 text-textmuted border-border/40",
  canceled: "bg-border/30 text-textmuted border-border/40",
};

const STATUS_LABEL: Record<RenderDeployStatus, string> = {
  live: "Live",
  build_in_progress: "Building",
  update_in_progress: "Updating",
  pre_deploy_in_progress: "Pre-deploy",
  build_failed: "Build Failed",
  update_failed: "Failed",
  pre_deploy_failed: "Pre-deploy Failed",
  deactivated: "Deactivated",
  canceled: "Canceled",
};

function getStatusDot(status: RenderDeployStatus): string {
  return STATUS_DOT[status] ?? "bg-textmuted";
}

function getStatusBadge(status: RenderDeployStatus): string {
  return STATUS_BADGE[status] ?? "bg-border/30 text-textmuted border-border/40";
}

function isFailedStatus(status: RenderDeployStatus): boolean {
  return status === "build_failed" || status === "update_failed" || status === "pre_deploy_failed";
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function RenderServicePanel({ data, status }: RenderServicePanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28 rounded" />
            <Skeleton className="h-2.5 w-20 rounded" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <div className="space-y-1.5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-lg border border-border/40 bg-background/60 p-3 space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="w-2 h-2 rounded-full shrink-0" />
                <Skeleton className="h-4 w-12 rounded" />
                <Skeleton className="h-4 w-20 rounded" />
                <Skeleton className="h-3 w-14 rounded ml-auto" />
              </div>
              <Skeleton className="h-3 w-3/4 rounded" />
              <Skeleton className="h-2.5 w-1/2 rounded" />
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
        <p className="text-xs text-danger font-medium">Failed to load Render services</p>
        <p className="text-[10px] text-textmuted">Check RENDER_SERVICE_IDS in env</p>
      </div>
    );
  }

  const services = (data ?? []).slice().sort((a, b) => {
    const aFailed = isFailedStatus(a.status) ? 0 : a.status === "live" ? 2 : 1;
    const bFailed = isFailedStatus(b.status) ? 0 : b.status === "live" ? 2 : 1;
    return aFailed - bFailed;
  });

  const failedCount = services.filter((s) => isFailedStatus(s.status)).length;
  const liveCount = services.filter((s) => s.status === "live").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Render Services</h3>
          <p className="text-[10px] text-textmuted mt-0.5">
            <span className="text-success tabular-nums">{liveCount} live</span>
            {failedCount > 0 && (
              <>
                <span className="mx-1 text-border/60">·</span>
                <span className="text-danger tabular-nums">{failedCount} failed</span>
              </>
            )}
          </p>
        </div>
        {failedCount > 0 ? (
          <span className="text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30 tabular-nums">
            {failedCount} failed
          </span>
        ) : (
          <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full tabular-nums">
            {services.length} total
          </span>
        )}
      </div>

      {services.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No Render services configured</p>
          <p className="text-[10px] text-textmuted/60">Set RENDER_SERVICE_IDS in env</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {services.map((svc) => (
            <div
              key={svc.id}
              className={`rounded-lg border bg-background/60 p-3 space-y-1.5 ${isFailedStatus(svc.status) ? "border-danger/30" : "border-border/50"}`}
            >
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full shrink-0 ${getStatusDot(svc.status)}`} />
                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${getStatusBadge(svc.status)}`}>
                  {STATUS_LABEL[svc.status]}
                </span>
                <span className="text-[9px] font-mono text-textmuted/60 uppercase tracking-wider">
                  {svc.type.replace(/_/g, " ")}
                </span>
                {svc.latestDeploy && (
                  <span className="text-[9px] font-mono text-textmuted ml-auto tabular-nums">{timeAgo(svc.latestDeploy.createdAt)}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <p className="text-xs text-textprimary font-semibold truncate flex-1">{svc.name}</p>
                {svc.recentFailures > 0 && (
                  <span className="text-[9px] font-mono text-danger shrink-0 tabular-nums">
                    {svc.recentFailures} recent {svc.recentFailures === 1 ? "failure" : "failures"}
                  </span>
                )}
              </div>
              {(svc.branch ?? svc.serviceUrl) && (
                <div className="flex items-center gap-2 text-[9px] font-mono text-textmuted">
                  {svc.branch && <span className="truncate">{svc.branch}</span>}
                  {svc.serviceUrl && (
                    <a
                      href={svc.serviceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-engineer transition-colors ml-auto truncate max-w-[140px]"
                    >
                      {svc.serviceUrl.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
