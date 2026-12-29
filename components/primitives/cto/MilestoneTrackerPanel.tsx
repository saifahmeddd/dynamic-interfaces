"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { MilestoneItem, PrimitiveStatus } from "@/types";

interface MilestoneTrackerPanelProps {
  data?: MilestoneItem[] | null;
  status?: PrimitiveStatus;
}

const STATUS_BADGE: Record<MilestoneItem["status"], string> = {
  on_track: "bg-success/15 text-success border-success/30",
  at_risk: "bg-warning/15 text-warning border-warning/30",
  slipped: "bg-danger/15 text-danger border-danger/30",
};

const STATUS_LABEL: Record<MilestoneItem["status"], string> = {
  on_track: "On track",
  at_risk: "At risk",
  slipped: "Slipped",
};

const BAR_COLOR: Record<MilestoneItem["status"], string> = {
  on_track: "bg-success",
  at_risk: "bg-warning",
  slipped: "bg-danger",
};

const LEFT_BORDER: Record<MilestoneItem["status"], string> = {
  on_track: "border-l-success",
  at_risk: "border-l-warning",
  slipped: "border-l-danger",
};

const STATUS_ORDER: Record<MilestoneItem["status"], number> = {
  slipped: 0, at_risk: 1, on_track: 2,
};

function ownerInitials(name: string): string {
  const parts = name.split(/[\s._-]/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function MilestoneTrackerPanel({ data, status }: MilestoneTrackerPanelProps) {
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
        <div className="space-y-2.5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-lg border border-border/40 bg-background/60 p-3 space-y-2">
              <div className="flex items-start gap-2">
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-3/4 rounded" />
                  <div className="flex items-center gap-2">
                    <Skeleton className="w-4 h-4 rounded-full shrink-0" />
                    <Skeleton className="h-2.5 w-20 rounded" />
                  </div>
                </div>
                <Skeleton className="h-4 w-14 rounded shrink-0" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-2.5 w-16 rounded" />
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
        <p className="text-xs text-danger font-medium">Failed to load milestones</p>
        <p className="text-[11px] text-textmuted">Check Linear connector</p>
      </div>
    );
  }

  const milestones = (data ?? []).slice().sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
  );
  const atRisk = milestones.filter((m) => m.status !== "on_track").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Milestones</h3>
          {atRisk > 0 && (
            <p className="text-[11px] text-warning mt-0.5">{atRisk} need attention</p>
          )}
        </div>
        {atRisk > 0 ? (
          <span className="text-xs font-mono bg-warning/15 text-warning px-2 py-0.5 rounded-full border border-warning/30 tabular-nums">
            {atRisk} at risk
          </span>
        ) : milestones.length > 0 ? (
          <span className="text-xs font-mono bg-success/15 text-success px-2 py-0.5 rounded-full border border-success/30">
            On track
          </span>
        ) : null}
      </div>

      {milestones.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No milestones found</p>
          <p className="text-[11px] text-textmuted">Connect Linear to track milestones</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {milestones.map((m) => (
            <div key={m.id} className={`rounded-lg border-l-2 border border-border/50 bg-background/60 p-3 space-y-2 ${LEFT_BORDER[m.status]}`}>
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-textprimary truncate font-medium">{m.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="w-4 h-4 rounded-full bg-cto/15 border border-cto/25 flex items-center justify-center shrink-0">
                      <span className="text-[10.5px] font-mono font-bold text-cto">{ownerInitials(m.owner)}</span>
                    </div>
                    <span className="text-[10.5px] text-textmuted">{m.owner}</span>
                  </div>
                </div>
                <span className={`shrink-0 text-[10.5px] font-mono px-1.5 py-0.5 rounded border ${STATUS_BADGE[m.status]}`}>
                  {STATUS_LABEL[m.status]}
                </span>
              </div>

              <div className="space-y-1">
                <div className="relative h-2 rounded-full bg-border/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${BAR_COLOR[m.status]}`}
                    style={{ width: `${m.percentComplete}%` }}
                  />
                  {m.percentComplete > 10 && (
                    <span className="absolute inset-0 flex items-center pl-2 text-[11px] font-mono font-bold text-white/70 tabular-nums">
                      {m.percentComplete}%
                    </span>
                  )}
                </div>
              </div>

              <p className="text-[10.5px] font-mono text-textmuted">due {m.dueDate}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
