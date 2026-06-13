"use client";

import type { DeploymentItem, PrimitiveStatus } from "@/types";

interface DeploymentStatusPanelProps {
  data?: DeploymentItem[];
  status: PrimitiveStatus;
}

const ENV_STYLES: Record<DeploymentItem["environment"], string> = {
  production: "text-danger border-danger/40 bg-danger/10",
  staging: "text-warning border-warning/40 bg-warning/10",
  preview: "text-textmuted border-border bg-border/40",
};

const STATUS_STYLES: Record<DeploymentItem["status"], string> = {
  success: "text-success",
  failed: "text-danger",
  in_progress: "text-warning",
  cancelled: "text-textmuted",
};

const STATUS_ICONS: Record<DeploymentItem["status"], string> = {
  success: "●",
  failed: "●",
  in_progress: "◌",
  cancelled: "○",
};

const STATUS_LABELS: Record<DeploymentItem["status"], string> = {
  success: "Deployed",
  failed: "Failed",
  in_progress: "Deploying",
  cancelled: "Cancelled",
};

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function DeploymentStatusSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-32 bg-border rounded" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
          <div className="h-5 w-16 bg-border rounded shrink-0" />
          <div className="flex flex-col gap-1.5 flex-1">
            <div className="h-3 w-2/3 bg-border rounded" />
            <div className="h-3 w-1/3 bg-border rounded" />
          </div>
          <div className="h-3 w-12 bg-border rounded shrink-0" />
        </div>
      ))}
    </div>
  );
}

export default function DeploymentStatusPanel({ data, status }: DeploymentStatusPanelProps) {
  if (status === "loading" || status === "empty") return <DeploymentStatusSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Deploy data unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const failedCount = items.filter((d) => d.status === "failed").length;
  const inProgress = items.filter((d) => d.status === "in_progress").length;

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Deployments
        </span>
        <div className="flex items-center gap-2">
          {inProgress > 0 && (
            <span className="text-xs font-mono text-warning">{inProgress} live</span>
          )}
          {failedCount > 0 && (
            <span className="text-xs font-mono text-danger">{failedCount} failed</span>
          )}
        </div>
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-textmuted font-sans">No recent deployments</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {items.map((deploy) => (
            <div key={deploy.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-border/20 transition-colors">
              <span className={`shrink-0 text-[10px] font-mono font-medium px-1.5 py-0.5 rounded border ${ENV_STYLES[deploy.environment]}`}>
                {deploy.environment.toUpperCase().slice(0, 4)}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-textprimary font-sans truncate">{deploy.service}</p>
                <span className="text-xs font-mono text-textmuted">{deploy.branch} · {deploy.triggeredBy}</span>
              </div>
              <div className="shrink-0 text-right">
                <p className={`text-xs font-mono ${STATUS_STYLES[deploy.status]}`}>
                  {STATUS_ICONS[deploy.status]} {STATUS_LABELS[deploy.status]}
                </p>
                <p className="text-[10px] font-mono text-textmuted">{timeAgo(deploy.deployedAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
