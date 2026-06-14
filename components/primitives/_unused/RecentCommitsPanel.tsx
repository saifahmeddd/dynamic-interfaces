"use client";

import type { CommitItem, PrimitiveStatus } from "@/types";

interface RecentCommitsPanelProps {
  data?: CommitItem[];
  status: PrimitiveStatus;
}

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function RecentCommitsSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-28 bg-border rounded" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
          <div className="h-5 w-14 bg-border rounded shrink-0" />
          <div className="flex flex-col gap-1.5 flex-1">
            <div className="h-3 w-3/4 bg-border rounded" />
            <div className="h-3 w-1/3 bg-border rounded" />
          </div>
          <div className="h-3 w-10 bg-border rounded shrink-0" />
        </div>
      ))}
    </div>
  );
}

export default function RecentCommitsPanel({ data, status }: RecentCommitsPanelProps) {
  if (status === "loading" || status === "empty") return <RecentCommitsSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">GitHub unavailable</span>
      </div>
    );
  }

  const items = data ?? [];

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Recent Commits
        </span>
        <span className="text-xs font-mono text-textmuted">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-textmuted font-sans">No recent commits</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {items.map((commit) => (
            <div key={commit.sha} className="px-4 py-2.5 flex items-center gap-3 hover:bg-border/20 transition-colors">
              <span className="shrink-0 text-xs font-mono text-engineer bg-engineer/10 border border-engineer/20 px-1.5 py-0.5 rounded">
                {commit.sha.slice(0, 7)}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-textprimary font-sans truncate">{commit.message}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs font-mono text-textmuted">{commit.repo}</span>
                  <span className="text-xs font-mono text-engineer/70">@ {commit.branch}</span>
                </div>
              </div>
              <span className="shrink-0 text-xs font-mono text-textmuted">
                {timeAgo(commit.authoredAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
