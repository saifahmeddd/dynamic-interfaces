"use client";

import type { CommitItem, PrimitiveStatus } from "@/types";

interface RecentCommitsPanelProps {
  data?: CommitItem[] | null;
  status?: PrimitiveStatus;
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export function RecentCommitsPanel({ data }: RecentCommitsPanelProps) {
  const commits = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Recent Commits</h3>
        <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full">
          {commits.length}
        </span>
      </div>

      {commits.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No recent commits</p>
        </div>
      ) : (
        <div className="space-y-0 divide-y divide-border/30 max-h-64 overflow-y-auto pr-1">
          {commits.map((commit) => (
            <div
              key={commit.sha}
              className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0 hover:bg-border/10 transition-colors rounded px-1 -mx-1 group"
              title={commit.message}
            >
              <span className="shrink-0 mt-0.5 text-[10px] font-mono text-engineer bg-engineer/10 px-1.5 py-0.5 rounded border border-engineer/20 tracking-wider">
                {commit.sha}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-textprimary truncate group-hover:text-engineer transition-colors">
                  {commit.message}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[9px] font-mono text-textmuted truncate">{commit.repo}</span>
                  {commit.branch && commit.branch !== "main" && (
                    <span className="text-[9px] font-mono text-engineer/60 bg-engineer/5 border border-engineer/15 px-1 rounded truncate max-w-[80px]">
                      {commit.branch}
                    </span>
                  )}
                  <span className="text-[9px] font-mono text-textmuted ml-auto shrink-0">{timeAgo(commit.authoredAt)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
