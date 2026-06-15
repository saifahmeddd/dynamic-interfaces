"use client";

import type { PrimitiveStatus } from "@/types";

interface VersionItem {
  version: string;
  description: string;
  author: string;
  timestamp: string;
}

interface FigmaVersionHistoryProps {
  data?: VersionItem[] | null;
  status?: PrimitiveStatus;
}

export function FigmaVersionHistory({ data, status }: FigmaVersionHistoryProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-designer/20 bg-surface p-4 flex flex-col items-center justify-center text-center space-y-1">
        <span className="text-xl">⏳</span>
        <h4 className="text-xs font-semibold text-textprimary">No Version History</h4>
        <p className="text-[10px] text-textmuted">No design commits logged yet.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-designer/30">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-surface/50">
        <div className="flex items-center gap-1.5">
          <span className="text-sm">⏳</span>
          <h4 className="text-xs font-semibold text-textprimary">Figma File Version History</h4>
        </div>
        <span className="text-[10px] font-mono text-designer bg-designer/10 rounded px-1.5 py-0.5">
          {data.length} commits
        </span>
      </div>

      {/* Version timeline */}
      <div className="p-4 space-y-4 max-h-[250px] overflow-y-auto">
        {data.map((item, idx) => (
          <div key={idx} className="flex gap-3 text-xs text-textmuted relative">
            {/* Left line & dot indicator */}
            <div className="flex flex-col items-center shrink-0">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-designer bg-background z-10" />
              {idx < data.length - 1 && (
                <span className="w-0.5 flex-1 bg-border/40 my-1 z-0" />
              )}
            </div>

            {/* Version body */}
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-textprimary text-xs">{item.version}</span>
                <span className="text-[10px] text-textmuted/60">
                  {new Date(item.timestamp).toLocaleString()}
                </span>
              </div>
              <p className="text-textmuted leading-relaxed">{item.description}</p>
              <p className="text-[10px] text-designer font-medium">by {item.author}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
