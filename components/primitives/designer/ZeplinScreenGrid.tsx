"use client";

import type { PrimitiveStatus } from "@/types";

interface ZeplinScreenGridItem {
  id: string;
  name: string;
  imageUrl?: string;
  status: string;
  noteCount: number;
  tag?: string;
}

interface ZeplinScreenGridProps {
  data?: ZeplinScreenGridItem[] | null;
  status?: PrimitiveStatus;
}

const STATUS_STYLES: Record<string, string> = {
  "Ready for Dev": "bg-success/10 text-success",
  "Ready for Review": "bg-engineer/10 text-engineer",
  "In Dev": "bg-warning/10 text-warning",
  Implemented: "bg-cto/10 text-cto",
};

export function ZeplinScreenGrid({ data, status }: ZeplinScreenGridProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-designer/20 bg-surface p-6 text-center">
        <p className="text-sm font-semibold text-textprimary">No Zeplin screens available</p>
        <p className="mt-1 text-xs text-textmuted">Connect Zeplin to render the handoff gallery.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-designer/30">
      <div className="flex items-center justify-between border-b border-border bg-surface/50 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Zeplin Screen Gallery</h3>
          <p className="text-[11px] text-textmuted">Visual handoff queue for the current design system</p>
        </div>
        <span className="rounded-full bg-designer/10 px-2 py-1 text-[11px] font-mono text-designer">
          {data.length} screens
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
        {data.slice(0, 6).map((screen) => (
          <article key={screen.id} className="overflow-hidden rounded-xl border border-border/40 bg-background/30">
            <div className="aspect-[16/10] overflow-hidden bg-border/20">
              {screen.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={screen.imageUrl} alt={screen.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-4xl text-textmuted/70">▦</div>
              )}
            </div>
            <div className="space-y-3 p-3">
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-xs font-semibold text-textprimary">{screen.name}</h4>
                <span className={`rounded-full px-2 py-1 text-[11px] ${STATUS_STYLES[screen.status] ?? "bg-border/60 text-textmuted"}`}>
                  {screen.status}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-textmuted">
                <span>{screen.noteCount} notes</span>
                <span className="font-mono">{screen.tag ?? "screen"}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
