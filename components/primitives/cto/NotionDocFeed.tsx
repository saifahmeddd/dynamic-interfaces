"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { NotionDoc, NotionDocType, PrimitiveStatus } from "@/types";

interface NotionDocFeedProps {
  data?: NotionDoc[] | null;
  status?: PrimitiveStatus;
}

const TYPE_STYLE: Record<NotionDocType | string, string> = {
  ADR: "bg-engineer/10 text-engineer border-engineer/20",
  OKR: "bg-cto/10 text-cto border-cto/20",
  RFC: "bg-warning/10 text-warning border-warning/20",
  "Meeting Notes": "bg-border/30 text-textmuted border-border/30",
};

function typeStyle(type: string): string {
  return TYPE_STYLE[type] ?? "bg-border/30 text-textmuted border-border/30";
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
}

export function NotionDocFeed({ data, status }: NotionDocFeedProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3.5 w-32 rounded" />
          <Skeleton className="h-4 w-6 rounded-full" />
        </div>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-3 py-1.5">
            <Skeleton className="h-4 w-14 rounded shrink-0" />
            <Skeleton className="h-3 flex-1 rounded" />
            <Skeleton className="h-6 w-6 rounded-full shrink-0" />
            <Skeleton className="h-3 w-10 rounded shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 flex flex-col items-center justify-center gap-2 min-h-[120px]">
        <p className="text-xs text-danger font-medium">Failed to load engineering docs</p>
        <p className="text-[10px] text-textmuted">Check Notion connector</p>
      </div>
    );
  }

  const docs = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary tracking-tight">Engineering Docs</h3>
        {docs.length > 0 && (
          <span className="text-[10px] font-mono bg-border/40 text-textmuted rounded-full px-1.5 py-0.5 tabular-nums">
            {docs.length}
          </span>
        )}
      </div>

      {docs.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No recent documents</p>
          <p className="text-[10px] text-textmuted/60 mt-1">Connect Notion to see ADRs, RFCs, and OKRs</p>
        </div>
      ) : (
        <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
          {docs.map((doc) => (
            <a
              key={doc.id}
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-lg border border-border bg-background/40 px-2.5 py-2 hover:border-border/80 transition-colors group"
            >
              <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${typeStyle(doc.type)}`}>
                {doc.type === "Meeting Notes" ? "MTG" : doc.type}
              </span>

              <span className="text-xs text-textprimary truncate flex-1 group-hover:text-white transition-colors">
                {doc.title.replace(/^(ADR|RFC|OKR)-\d+:\s*/, "").replace(/^Meeting Notes:\s*/i, "")}
              </span>

              {doc.author && (
                <span className="shrink-0 w-6 h-6 rounded-full bg-surface border border-border flex items-center justify-center text-[9px] font-mono text-textmuted">
                  {initials(doc.author)}
                </span>
              )}

              <span className="shrink-0 text-[10px] font-mono text-textmuted tabular-nums">
                {timeAgo(doc.lastEdited)}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
