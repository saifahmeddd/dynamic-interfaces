"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { DeploymentItem, PrimitiveStatus } from "@/types";

interface DeploymentStatusPanelProps {
  data?: DeploymentItem[] | null;
  status?: PrimitiveStatus;
}

const STATUS_STYLE: Record<DeploymentItem["status"], string> = {
  success: "bg-success/15 text-success border-success/30",
  failed: "bg-danger/15 text-danger border-danger/30",
  in_progress: "bg-warning/15 text-warning border-warning/30",
  cancelled: "bg-border/30 text-textmuted border-border/40",
};

const STATUS_DOT: Record<DeploymentItem["status"], string> = {
  success: "bg-success",
  failed: "bg-danger animate-pulse",
  in_progress: "bg-warning animate-pulse",
  cancelled: "bg-border",
};

const STATUS_LABEL: Record<DeploymentItem["status"], string> = {
  success: "Success",
  failed: "Failed",
  in_progress: "In Progress",
  cancelled: "Cancelled",
};

const ENV_PILL: Record<DeploymentItem["environment"], string> = {
  production: "bg-danger/10 text-danger border-danger/20",
  staging: "bg-warning/10 text-warning border-warning/20",
  preview: "bg-border/30 text-textmuted border-border/40",
};

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function DeploymentStatusPanel({ data, status }: DeploymentStatusPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-2.5 w-16 rounded" />
          </div>
          <Skeleton className="h-5 w-6 rounded-full" />
        </div>
        <div className="space-y-1.5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-lg border border-border/40 bg-background/60 p-3 space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="w-2 h-2 rounded-full shrink-0" />
                <Skeleton className="h-4 w-14 rounded" />
                <Skeleton className="h-4 w-14 rounded" />
                <Skeleton className="h-3 w-16 rounded ml-auto" />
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
        <p className="text-xs text-danger font-medium">Failed to load deployments</p>
        <p className="text-[10px] text-textmuted">Check Render connector</p>
      </div>
    );
  }

  const deployments = data ?? [];
  const failed = deployments.filter((d) => d.status === "failed").length;
  const inProgress = deployments.filter((d) => d.status === "in_progress").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Deployments</h3>
          {(failed > 0 || inProgress > 0) && (
            <p className="text-[10px] mt-0.5">
              {failed > 0 && <span className="text-danger">{failed} failed</span>}
              {failed > 0 && inProgress > 0 && <span className="text-border/60 mx-1">·</span>}
              {inProgress > 0 && <span className="text-warning">{inProgress} deploying</span>}
            </p>
          )}
        </div>
        <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full tabular-nums">
          {deployments.length}
        </span>
      </div>

      {deployments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No recent deployments</p>
          <p className="text-[10px] text-textmuted/60">Connect Render to see deploy history</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {deployments.map((dep) => (
            <div
              key={dep.id}
              className={`rounded-lg border bg-background/60 p-3 space-y-1.5 ${dep.status === "failed" ? "border-danger/30" : "border-border/50"}`}
            >
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_DOT[dep.status]}`} />
                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${STATUS_STYLE[dep.status]}`}>
                  {STATUS_LABEL[dep.status]}
                </span>
                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${ENV_PILL[dep.environment]}`}>
                  {dep.environment}
                </span>
                <span className="text-[9px] font-mono text-textmuted ml-auto tabular-nums">{timeAgo(dep.deployedAt)}</span>
              </div>
              <p className="text-xs text-textprimary font-semibold truncate">{dep.service}</p>
              <div className="flex items-center gap-2 text-[9px] font-mono text-textmuted">
                <span className="truncate">{dep.branch}</span>
                <span className="shrink-0">by {dep.triggeredBy}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
