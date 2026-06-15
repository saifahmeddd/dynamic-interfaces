"use client";

import type { FigmaFileItem, PrimitiveStatus } from "@/types";
import { Sparkles } from "lucide-react";

interface FigmaFileListProps {
  data?: FigmaFileItem[] | null;
  status?: PrimitiveStatus;
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function FigmaFileList({ data, status }: FigmaFileListProps) {
  const files = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">
          Recent Figma Files
        </h3>
        <span className="text-xs text-textmuted">{files.length} files</span>
      </div>

      {files.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-textmuted text-sm">
            Connect Figma to see your recent files.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {files.map((file) => (
            <a
              key={file.id}
              href={file.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-border/20 transition-colors group"
            >
              {/* Thumbnail */}
              <div className="w-10 h-10 rounded-lg bg-border/30 shrink-0 overflow-hidden flex items-center justify-center">
                {file.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={file.thumbnailUrl}
                    alt={file.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Sparkles className="h-4 w-4 text-textmuted" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-textprimary truncate group-hover:text-designer transition-colors">
                  {file.name}
                </p>
                <p className="text-xs text-textmuted">
                  {timeAgo(file.lastModified)}
                  {file.collaborators > 0 && (
                    <> · {file.collaborators} collaborator{file.collaborators !== 1 ? "s" : ""}</>
                  )}
                </p>
              </div>

              {/* Arrow */}
              <span className="text-textmuted text-sm opacity-0 group-hover:opacity-100 transition-opacity">
                →
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
