"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { MentionItem, PrimitiveStatus } from "@/types";

interface MentionsCommentsPanelProps {
  data?: MentionItem[] | null;
  status?: PrimitiveStatus;
}

const TYPE_STYLE: Record<MentionItem["type"], string> = {
  pr_comment: "bg-engineer/15 text-engineer border-engineer/30",
  issue_comment: "bg-warning/15 text-warning border-warning/30",
  review: "bg-cto/15 text-cto border-cto/30",
};

const TYPE_LABEL: Record<MentionItem["type"], string> = {
  pr_comment: "PR",
  issue_comment: "Issue",
  review: "Review",
};

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(mins / 60);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function authorInitials(name: string): string {
  const parts = name.split(/[\s._-]/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function MentionsCommentsPanel({ data, status }: MentionsCommentsPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3.5 w-36 rounded" />
          <Skeleton className="h-5 w-10 rounded-full" />
        </div>
        <div className="space-y-1.5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-lg border border-border/40 bg-background/60 p-2.5 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="w-5 h-5 rounded-full shrink-0" />
                <Skeleton className="h-3 flex-1 rounded" />
                <Skeleton className="h-4 w-10 rounded shrink-0" />
                <Skeleton className="h-3 w-10 rounded shrink-0" />
              </div>
              <Skeleton className="h-3 w-5/6 rounded ml-7" />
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
        <p className="text-xs text-danger font-medium">Failed to load mentions</p>
        <p className="text-[11px] text-textmuted">Check GitHub connector</p>
      </div>
    );
  }

  const mentions = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary tracking-tight">Mentions & Comments</h3>
        {mentions.length > 0 ? (
          <span className="text-xs font-mono bg-engineer/15 text-engineer px-2 py-0.5 rounded-full border border-engineer/30 tabular-nums">
            {mentions.length} new
          </span>
        ) : (
          <span className="text-xs font-mono text-textmuted bg-border/30 px-2 py-0.5 rounded-full">0</span>
        )}
      </div>

      {mentions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No new mentions</p>
          <p className="text-[11px] text-textmuted">Connect GitHub to see activity</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
          {mentions.map((mention) => (
            <a
              key={mention.id}
              href={mention.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg border border-border/50 bg-background/60 p-2.5 hover:border-engineer/30 hover:bg-border/10 transition-all"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-5 h-5 rounded-full bg-engineer/15 border border-engineer/25 flex items-center justify-center shrink-0">
                  <span className="text-[11px] font-mono font-bold text-engineer">{authorInitials(mention.author)}</span>
                </div>
                <span className="text-xs font-medium text-textprimary flex-1 truncate">{mention.author}</span>
                <span className={`shrink-0 text-[10.5px] font-mono px-1.5 py-0.5 rounded border ${TYPE_STYLE[mention.type]}`}>
                  {TYPE_LABEL[mention.type]}
                </span>
                <span className="text-[10.5px] font-mono text-textmuted shrink-0 tabular-nums">{timeAgo(mention.createdAt)}</span>
              </div>
              <p className="text-[11px] text-textmuted line-clamp-2 pl-7 leading-relaxed">{mention.body}</p>
              <p className="text-[10.5px] text-textmuted pl-7 font-mono mt-1 truncate">{mention.repo}</p>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
