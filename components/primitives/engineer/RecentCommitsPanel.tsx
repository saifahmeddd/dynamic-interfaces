"use client";

import type { CommitItem, PrimitiveStatus } from "@/types";

interface RecentCommitsPanelProps {
  data?: CommitItem[] | null;
  status?: PrimitiveStatus;
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function RecentCommitsPanel({ data }: RecentCommitsPanelProps) {
  const commits = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Recent Commits</h3>
        <span className="text-xs font-mono text-textmuted">{commits.length}</span>
      </div>

      {commits.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No recent commits found.</p>
        </div>
      ) : (
        <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
          {commits.map((commit) => (
            <div
              key={commit.sha}
              className="flex items-start gap-2.5 rounded-lg p-2 hover:bg-border/20 transition-colors"
            >
              <span className="shrink-0 mt-0.5 text-[10px] font-mono text-engineer bg-engineer/10 px-1.5 py-0.5 rounded border border-engineer/20">
                {commit.sha}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-textprimary truncate">{commit.message}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] font-mono text-textmuted truncate">{commit.repo}</span>
                  <span className="text-[10px] text-textmuted shrink-0">{timeAgo(commit.authoredAt)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
