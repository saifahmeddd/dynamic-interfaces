"use client";

import type { DeploymentItem, PrimitiveStatus } from "@/types";

interface DeploymentStatusPanelProps {
  data?: DeploymentItem[] | null;
  status?: PrimitiveStatus;
}

const STATUS_STYLE: Record<DeploymentItem["status"], string> = {
  success: "bg-success/10 text-success border-success/20",
  failed: "bg-danger/10 text-danger border-danger/20",
  in_progress: "bg-warning/10 text-warning border-warning/20",
  cancelled: "bg-border/30 text-textmuted border-border/30",
};

const STATUS_LABEL: Record<DeploymentItem["status"], string> = {
  success: "Success",
  failed: "Failed",
  in_progress: "In Progress",
  cancelled: "Cancelled",
};

const ENV_STYLE: Record<DeploymentItem["environment"], string> = {
  production: "text-danger",
  staging: "text-warning",
  preview: "text-textmuted",
};

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function DeploymentStatusPanel({ data }: DeploymentStatusPanelProps) {
  const deployments = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Deployments</h3>
        <span className="text-xs font-mono text-textmuted">{deployments.length}</span>
      </div>

      {deployments.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No recent deployments.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {deployments.map((dep) => (
            <div
              key={dep.id}
              className="rounded-lg border border-border bg-background/40 p-3 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${STATUS_STYLE[dep.status]}`}
                >
                  {STATUS_LABEL[dep.status]}
                </span>
                <span className={`text-[10px] font-mono uppercase tracking-wider ${ENV_STYLE[dep.environment]}`}>
                  {dep.environment}
                </span>
                <span className="text-[10px] text-textmuted ml-auto">{timeAgo(dep.deployedAt)}</span>
              </div>
              <p className="text-xs text-textprimary font-mono truncate">{dep.service}</p>
              <p className="text-[10px] text-textmuted font-mono truncate">
                {dep.branch} · {dep.triggeredBy}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
