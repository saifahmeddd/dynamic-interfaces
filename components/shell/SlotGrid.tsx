"use client";

/**
 * SlotGrid
 *
 * The 4-slot layout engine. Renders the dashboard grid.
 * Reads slot state from Zustand, renders PrimitiveRenderer for each item.
 *
 * Layout:
 *   top-bar     ─────────────────────────── (3 KPI cards)
 *   main-panel  ──────────────  side-panel  (8 + 4 col)
 *   bottom-feed ───────────────────────────
 */

import { useLayoutStore } from "@/store/layoutStore";
import { PrimitiveRenderer } from "./PrimitiveRenderer";
import { AgentOverlay } from "./AgentOverlay";

export function SlotGrid() {
  const slots = useLayoutStore((s) => s.slots);
  const isThinking = useLayoutStore((s) => s.agent.thinking);

  return (
    <div className="relative min-h-screen bg-background">
      {/* Agent thinking overlay */}
      {isThinking && <AgentOverlay />}

      {/* Top Bar */}
      {slots["top-bar"].length > 0 && (
        <div className="flex gap-4 px-6 pt-6 pb-0">
          {slots["top-bar"].map((config, i) => (
            <div key={`top-bar-${i}`} className="flex-1">
              <PrimitiveRenderer config={config} />
            </div>
          ))}
        </div>
      )}

      {/* Main + Side Panel */}
      <div className="flex gap-4 px-6 pt-4 pb-0" style={{ minHeight: "420px" }}>
        {/* Main panel — full width if side panel is empty, otherwise 8/12 columns */}
        <div className={slots["side-panel"].length > 0 ? "flex-[8] min-w-0" : "flex-1 min-w-0"}>
          {slots["main-panel"].map((config, i) => (
            <PrimitiveRenderer key={`main-${i}`} config={config} />
          ))}
          {slots["main-panel"].length === 0 && !isThinking && (
            <EmptySlot label="main panel" />
          )}
        </div>

        {/* Side panel — 4/12 columns (rendered only when populated or during agent planning) */}
        {(slots["side-panel"].length > 0 || isThinking) && (
          <div className="flex-[4] min-w-0 flex flex-col gap-4">
            {slots["side-panel"].map((config, i) => (
              <PrimitiveRenderer key={`side-${i}`} config={config} />
            ))}
          </div>
        )}
      </div>

      {/* Bottom Feed (rendered only when populated) */}
      {slots["bottom-feed"].length > 0 && (
        <div className="px-6 pt-4 pb-6">
          {slots["bottom-feed"].map((config, i) => (
            <PrimitiveRenderer key={`bottom-${i}`} config={config} />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptySlot({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border/40 h-32 flex items-center justify-center">
      <span className="text-xs text-textmuted uppercase tracking-widest">
        {label}
      </span>
    </div>
  );
}
