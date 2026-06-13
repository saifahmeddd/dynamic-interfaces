"use client";

import type { PRItem, PrimitiveStatus } from "@/types";

interface OpenPullRequestsPanelProps {
  data?: PRItem[] | null;
  status?: PrimitiveStatus;
}

const STATUS_STYLE: Record<PRItem["status"], string> = {
  open: "bg-engineer/10 text-engineer border-engineer/20",
  draft: "bg-textmuted/10 text-textmuted border-border/30",
  review_requested: "bg-warning/10 text-warning border-warning/20",
};

const STATUS_LABEL: Record<PRItem["status"], string> = {
  open: "Open",
  draft: "Draft",
  review_requested: "Review",
};

const CI_DOT: Record<PRItem["ciStatus"], string> = {
  passing: "text-success",
  failing: "text-danger",
  pending: "text-warning",
};

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function OpenPullRequestsPanel({ data }: OpenPullRequestsPanelProps) {
  const prs = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Open Pull Requests</h3>
        <span className="text-xs font-mono text-textmuted">{prs.length}</span>
      </div>

      {prs.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No open pull requests.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {prs.map((pr) => (
            <a
              key={pr.id}
              href={pr.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg border border-border bg-background/40 p-3 hover:border-engineer/40 transition-colors group"
            >
              <div className="flex items-start gap-2 mb-1.5">
                <span
                  className={`shrink-0 mt-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded border ${STATUS_STYLE[pr.status]}`}
                >
                  {STATUS_LABEL[pr.status]}
                </span>
                <span className="text-xs text-textprimary leading-snug group-hover:text-engineer transition-colors">
                  {pr.title}
                </span>
              </div>
              <div className="flex items-center gap-3 pl-0.5">
                <span className="text-[10px] font-mono text-textmuted">{pr.repo}</span>
                <span className={`text-[10px] font-mono ${CI_DOT[pr.ciStatus]}`}>
                  ● {pr.ciStatus}
                </span>
                <span className="text-[10px] text-textmuted ml-auto">{timeAgo(pr.createdAt)}</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
