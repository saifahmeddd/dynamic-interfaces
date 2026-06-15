"use client";

import type { PrimitiveStatus } from "@/types";

interface FigmaPageNode {
  id: string;
  name: string;
  frames: string[];
}

interface FigmaPageNavigatorProps {
  data?: FigmaPageNode[] | null;
  status?: PrimitiveStatus;
}

export function FigmaPageNavigator({ data, status }: FigmaPageNavigatorProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-designer/20 bg-surface p-5 text-center">
        <p className="text-sm font-semibold text-textprimary">No Figma pages available</p>
        <p className="mt-1 text-xs text-textmuted">Connect a file to inspect page and frame structure.</p>
      </div>
    );
  }

  const totalFrames = data.reduce((sum, page) => sum + page.frames.length, 0);

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-designer/30">
      <div className="flex items-center justify-between border-b border-border bg-surface/50 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Figma Page Navigator</h3>
          <p className="text-[11px] text-textmuted">{data.length} pages · {totalFrames} frames</p>
        </div>
        <span className="rounded-full bg-designer/10 px-2 py-1 text-[10px] font-mono text-designer">
          live map
        </span>
      </div>

      <div className="space-y-3 p-4">
        {data.map((page) => (
          <section key={page.id} className="rounded-lg border border-border/40 bg-background/30 p-3">
            <div className="flex items-center justify-between gap-3">
              <h4 className="truncate text-xs font-semibold text-textprimary">{page.name}</h4>
              <span className="text-[10px] font-mono text-textmuted">{page.frames.length} frames</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {page.frames.slice(0, 6).map((frame) => (
                <span
                  key={frame}
                  className="rounded-full border border-designer/15 bg-designer/5 px-2 py-1 text-[10px] text-textmuted"
                >
                  {frame}
                </span>
              ))}
              {page.frames.length > 6 ? (
                <span className="rounded-full border border-border/50 px-2 py-1 text-[10px] text-textmuted">
                  +{page.frames.length - 6} more
                </span>
              ) : null}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
