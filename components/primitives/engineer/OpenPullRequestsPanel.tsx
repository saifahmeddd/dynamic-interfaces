"use client";

import type { PRItem, PrimitiveStatus } from "@/types";

interface OpenPullRequestsPanelProps {
  data?: PRItem[] | null;
  status?: PrimitiveStatus;
}

const PR_STATUS_STYLE: Record<PRItem["status"], string> = {
  open: "bg-engineer/15 text-engineer border-engineer/30",
  draft: "bg-textmuted/10 text-textmuted border-border/40",
  review_requested: "bg-warning/15 text-warning border-warning/30",
};

const PR_STATUS_LABEL: Record<PRItem["status"], string> = {
  open: "Open",
  draft: "Draft",
  review_requested: "Review",
};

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

const CI_LABEL: Record<PRItem["ciStatus"], string> = {
  passing: "Passing",
  failing: "Failing",
  pending: "Pending",
};

function ageInfo(isoDate: string): { label: string; cls: string } {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (hours < 1) return { label: "just now", cls: "text-textmuted" };
  if (hours < 24) return { label: `${hours}h`, cls: "text-textmuted" };
  if (days >= 3) return { label: `${days}d`, cls: "text-warning" };
  return { label: `${days}d`, cls: "text-textmuted" };
}

function repoInitials(repo: string): string {
  const name = repo.split("/").pop() ?? repo;
  return name.slice(0, 2).toUpperCase();
}

export function OpenPullRequestsPanel({ data }: OpenPullRequestsPanelProps) {
  const prs = (data ?? []).slice().sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  const failingCI = prs.filter((p) => p.ciStatus === "failing").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Pull Requests</h3>
          {failingCI > 0 && (
            <p className="text-[10px] text-danger mt-0.5">{failingCI} CI failing</p>
          )}
        </div>
        <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full">
          {prs.length} open
        </span>
      </div>

      {prs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center">
            <span className="text-success text-sm font-bold">✓</span>
          </div>
          <p className="text-xs text-textmuted">No open pull requests</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {prs.map((pr) => {
            const age = ageInfo(pr.createdAt);
            return (
              <a
                key={pr.id}
                href={pr.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2.5 rounded-lg border border-border/50 bg-background/60 p-2.5 hover:bg-border/20 hover:border-engineer/30 transition-all group"
              >
                <div className="shrink-0 w-6 h-6 rounded bg-engineer/15 border border-engineer/20 flex items-center justify-center mt-0.5">
                  <span className="text-[8px] font-mono font-bold text-engineer">{repoInitials(pr.repo)}</span>
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs text-textprimary truncate group-hover:text-engineer transition-colors">
                    {pr.title}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono text-textmuted truncate max-w-[100px]">{pr.repo}</span>
                    <span className={`shrink-0 text-[9px] font-mono px-1.5 py-0.5 rounded border ${PR_STATUS_STYLE[pr.status]}`}>
                      {PR_STATUS_LABEL[pr.status]}
                    </span>
                    <span className={`shrink-0 flex items-center gap-1 text-[9px] font-mono ${CI_TEXT_CLS[pr.ciStatus]}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${CI_DOT_CLS[pr.ciStatus]}`} />
                      {CI_LABEL[pr.ciStatus]}
                    </span>
                    <span className={`text-[9px] font-mono ml-auto shrink-0 ${age.cls}`}>{age.label}</span>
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
