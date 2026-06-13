"use client";

import type { FigmaComment, PrimitiveStatus } from "@/types";

interface AnnotationFeedProps {
  data?: FigmaComment[] | null;
  status?: PrimitiveStatus;
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function AnnotationFeed({ data, status }: AnnotationFeedProps) {
  const comments = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">
          Annotation Feed
        </h3>
        {comments.length > 0 && (
          <span className="text-xs bg-designer/10 text-designer rounded-full px-2 py-0.5">
            {comments.length} unresolved
          </span>
        )}
      </div>

      {comments.length === 0 ? (
        <div className="py-4 text-center">
          <p className="text-textmuted text-sm">No unresolved annotations.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="rounded-lg bg-border/10 border border-border/40 p-2.5 space-y-1"
            >
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-designer/20 flex items-center justify-center text-[10px] text-designer shrink-0">
                  {comment.author.charAt(0).toUpperCase()}
                </span>
                <span className="text-xs font-medium text-textprimary">
                  {comment.author}
                </span>
                <span className="text-[10px] text-textmuted ml-auto">
                  {timeAgo(comment.createdAt)}
                </span>
              </div>
              <p className="text-xs text-textmuted line-clamp-2 pl-7">
                {comment.message}
              </p>
              {comment.fileName && (
                <p className="text-[10px] text-textmuted/60 pl-7">
                  in {comment.fileName}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
