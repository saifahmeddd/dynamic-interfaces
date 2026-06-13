"use client";

import type { MentionItem, PrimitiveStatus } from "@/types";

interface MentionsCommentsPanelProps {
  data?: MentionItem[] | null;
  status?: PrimitiveStatus;
}

const TYPE_LABEL: Record<MentionItem["type"], string> = {
  pr_comment: "PR",
  issue_comment: "Issue",
  review: "Review",
};

const TYPE_COLOR: Record<MentionItem["type"], string> = {
  pr_comment: "text-engineer bg-engineer/10 border-engineer/20",
  issue_comment: "text-warning bg-warning/10 border-warning/20",
  review: "text-designer bg-designer/10 border-designer/20",
};

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function MentionsCommentsPanel({ data }: MentionsCommentsPanelProps) {
  const mentions = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Mentions & Comments</h3>
        {mentions.length > 0 && (
          <span className="text-xs bg-engineer/10 text-engineer rounded-full px-2 py-0.5">
            {mentions.length} new
          </span>
        )}
      </div>

      {mentions.length === 0 ? (
        <div className="py-4 text-center">
          <p className="text-textmuted text-sm">No new mentions.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
          {mentions.map((mention) => (
            <a
              key={mention.id}
              href={mention.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg bg-border/10 border border-border/40 p-2.5 space-y-1 hover:border-engineer/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-engineer/20 flex items-center justify-center text-[10px] text-engineer shrink-0">
                  {mention.author.charAt(0).toUpperCase()}
                </span>
                <span className="text-xs font-medium text-textprimary flex-1 truncate">
                  {mention.author}
                </span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${TYPE_COLOR[mention.type]}`}>
                  {TYPE_LABEL[mention.type]}
                </span>
                <span className="text-[10px] text-textmuted shrink-0">{timeAgo(mention.createdAt)}</span>
              </div>
              <p className="text-xs text-textmuted line-clamp-2 pl-7">{mention.body}</p>
              <p className="text-[10px] text-textmuted/60 pl-7 font-mono">{mention.repo}</p>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
