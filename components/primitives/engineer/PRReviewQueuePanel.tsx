"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { PRItem, PrimitiveStatus } from "@/types";

interface PRReviewQueuePanelProps {
  data?: PRItem[] | null;
  status?: PrimitiveStatus;
}

const CI_DOT_CLS: Record<PRItem["ciStatus"], string> = {
  passing: "bg-success",
  failing: "bg-danger animate-pulse",
  pending: "bg-warning",
};

const CI_TEXT_CLS: Record<PRItem["ciStatus"], string> = {
  passing: "text-success",
  failing: "text-danger",
  pending: "text-warning",
};

function waitInfo(isoDate: string): { label: string; cls: string } {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (hours < 1) return { label: "< 1h waiting", cls: "text-textmuted" };
  if (hours < 24) return { label: `${hours}h waiting`, cls: "text-textmuted" };
  if (days >= 2) return { label: `${days}d waiting`, cls: "text-danger" };
  return { label: `${days}d waiting`, cls: "text-warning" };
}

function repoInitials(repo: string): string {
  const name = repo.split("/").pop() ?? repo;
  return name.slice(0, 2).toUpperCase();
}

export function PRReviewQueuePanel({ data, status }: PRReviewQueuePanelProps) {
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
            <div key={i} className="flex items-start gap-2.5 rounded-lg border border-warning/20 bg-warning/5 p-2.5">
              <Skeleton className="h-6 w-6 rounded shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-full rounded" />
                <div className="flex gap-2">
                  <Skeleton className="h-2.5 w-20 rounded" />
                  <Skeleton className="h-2.5 w-16 rounded" />
                </div>
              </div>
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
        <p className="text-xs text-danger font-medium">Failed to load review queue</p>
        <p className="text-[11px] text-textmuted">Check GitHub connector</p>
      </div>
    );
  }

  const prs = (data ?? []).slice().sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const overdue = prs.filter((p) => {
    const hours = (Date.now() - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
    return hours >= 48;
  }).length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Review Queue</h3>
          {overdue > 0 && (
            <p className="text-[11px] text-danger mt-0.5">{overdue} waiting 48h+</p>
          )}
        </div>
        {prs.length > 0 ? (
          <span className="text-xs font-mono bg-warning/15 text-warning px-2 py-0.5 rounded-full border border-warning/30 tabular-nums">
            {prs.length} awaiting
          </span>
        ) : (
          <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full">0</span>
        )}
      </div>

      {prs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center">
            <span className="text-success text-sm font-bold">✓</span>
          </div>
          <p className="text-xs text-textmuted">Review queue clear</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {prs.map((pr) => {
            const wait = waitInfo(pr.createdAt);
            return (
              <a
                key={pr.id}
                href={pr.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2.5 rounded-lg border border-warning/20 bg-warning/5 p-2.5 hover:border-warning/40 hover:bg-warning/8 transition-all group"
              >
                <div className="shrink-0 w-6 h-6 rounded bg-warning/10 border border-warning/20 flex items-center justify-center mt-0.5">
                  <span className="text-[11px] font-mono font-bold text-warning">{repoInitials(pr.repo)}</span>
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs text-textprimary truncate group-hover:text-engineer transition-colors">
                    {pr.title}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-[10.5px] font-mono text-textmuted truncate max-w-[100px]">{pr.repo}</span>
                    <span className={`shrink-0 flex items-center gap-1 text-[10.5px] font-mono ${CI_TEXT_CLS[pr.ciStatus]}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${CI_DOT_CLS[pr.ciStatus]}`} />
                      CI {pr.ciStatus}
                    </span>
                    <span className={`text-[10.5px] font-mono ml-auto shrink-0 font-bold tabular-nums ${wait.cls}`}>{wait.label}</span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
