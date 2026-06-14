"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { NotionOKR, PrimitiveStatus } from "@/types";

interface EngineeringOKRsProps {
  data?: NotionOKR[] | null;
  status?: PrimitiveStatus;
}

const STATUS_STYLE: Record<string, string> = {
  "On Track": "bg-success/10 text-success border-success/20",
  "At Risk": "bg-warning/10 text-warning border-warning/20",
  "Off Track": "bg-danger/10 text-danger border-danger/20",
  Done: "bg-border/30 text-textmuted border-border/30",
  "In Progress": "bg-cto/10 text-cto border-cto/20",
};

function statusStyle(status: string): string {
  return STATUS_STYLE[status] ?? "bg-border/30 text-textmuted border-border/30";
}

export function EngineeringOKRs({ data, status }: EngineeringOKRsProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3.5 w-32 rounded" />
          <Skeleton className="h-4 w-6 rounded-full" />
        </div>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 flex-1 rounded mr-4" />
              <Skeleton className="h-4 w-16 rounded" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-1.5 flex-1 rounded-full" />
              <Skeleton className="h-3 w-8 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 flex flex-col items-center justify-center gap-2 min-h-[120px]">
        <p className="text-xs text-danger font-medium">Failed to load OKRs</p>
        <p className="text-[10px] text-textmuted">Check Notion connector</p>
      </div>
    );
  }

  const okrs = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary tracking-tight">Engineering OKRs</h3>
        {okrs.length > 0 && (
          <span className="text-[10px] font-mono bg-border/40 text-textmuted rounded-full px-1.5 py-0.5 tabular-nums">
            {okrs.length}
          </span>
        )}
      </div>

      {okrs.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No OKRs found</p>
          <p className="text-[10px] text-textmuted/60 mt-1">Connect Notion to see OKR progress</p>
        </div>
      ) : (
        <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1">
          {okrs.map((okr) => (
            <a
              key={okr.id}
              href={okr.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block space-y-1.5 group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs text-textprimary group-hover:text-white transition-colors leading-snug flex-1">
                  {okr.title
                    .replace(/^OKR\s+Q\d+\s+\d+:\s*/i, "")
                    .replace(/^OKR:\s*/i, "")}
                </span>
                <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${statusStyle(okr.status)}`}>
                  {okr.status}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-border/40 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-cto rounded-full transition-all duration-500"
                    style={{ width: `${okr.progress}%` }}
                  />
                </div>
                <span className="shrink-0 text-[10px] font-mono text-cto w-8 text-right tabular-nums">
                  {okr.progress}%
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
