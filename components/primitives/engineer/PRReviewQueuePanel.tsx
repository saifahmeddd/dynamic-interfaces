"use client";

import type { PRItem, PrimitiveStatus } from "@/types";

interface PRReviewQueuePanelProps {
  data?: PRItem[] | null;
  status?: PrimitiveStatus;
}

const CI_STYLE: Record<PRItem["ciStatus"], string> = {
  passing: "text-success",
  failing: "text-danger",
  pending: "text-warning",
};

function waitTime(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h waiting`;
  return `${Math.floor(hours / 24)}d waiting`;
}

export function PRReviewQueuePanel({ data }: PRReviewQueuePanelProps) {
  const prs = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Review Queue</h3>
        {prs.length > 0 && (
          <span className="text-xs bg-warning/10 text-warning rounded-full px-2 py-0.5">
            {prs.length} awaiting
          </span>
        )}
      </div>

      {prs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 gap-2">
          <span className="text-xl">✓</span>
          <p className="text-xs text-success">Review queue clear</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {prs.map((pr) => (
            <a
              key={pr.id}
              href={pr.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg border border-warning/20 bg-warning/5 p-2.5 hover:border-warning/40 transition-colors group"
            >
              <p className="text-xs text-textprimary leading-snug group-hover:text-engineer transition-colors">
                {pr.title}
              </p>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="text-[10px] font-mono text-textmuted">{pr.repo}</span>
                <span className={`text-[10px] font-mono ${CI_STYLE[pr.ciStatus]}`}>
                  ● {pr.ciStatus}
                </span>
                <span className="text-[10px] text-warning ml-auto">{waitTime(pr.createdAt)}</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
