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

const ROLE_ACCENT: Record<string, string> = {
  pm: "text-pm",
  designer: "text-designer",
  engineer: "text-engineer",
  cto: "text-cto",
};

const SLOT_LABEL_STYLE = "text-[9px] font-medium uppercase tracking-[0.15em] mb-2 opacity-40";

export function SlotGrid() {
  const slots = useLayoutStore((s) => s.slots);
  const isThinking = useLayoutStore((s) => s.agent.thinking);
  const role = useLayoutStore((s) => s.role);
  const accentText = ROLE_ACCENT[role ?? "pm"] ?? "text-textmuted";

  return (
    <div className="relative min-h-screen bg-background">
      {/* Agent thinking overlay */}
      {isThinking && <AgentOverlay />}

      {/* Keyframes for slot animations */}
      <style>{`
        @keyframes slotFadeUp {
          from { opacity: 0; transform: translateY(8px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes slotFadeIn {
          from { opacity: 0; transform: scale(0.97); }
          to   { opacity: 1; transform: scale(1); }
        }
        @keyframes slotClear {
          from { opacity: 1; transform: translateY(0) scale(1); }
          to   { opacity: 0; transform: translateY(6px) scale(0.97); }
        }
        .slot-anim-top-0 { animation: slotFadeUp 0.3s ease-out 0ms both; }
        .slot-anim-top-1 { animation: slotFadeUp 0.3s ease-out 100ms both; }
        .slot-anim-top-2 { animation: slotFadeUp 0.3s ease-out 200ms both; }
        .slot-anim-main  { animation: slotFadeUp 0.35s ease-out 200ms both; }
        .slot-anim-side  { animation: slotFadeIn 0.35s ease-out 350ms both; }
        .slot-anim-feed  { animation: slotFadeIn 0.35s ease-out 500ms both; }
        .slot-clearing   { animation: slotClear 0.15s ease-in both; pointer-events: none; }
      `}</style>

      {/* Top Bar */}
      {slots["top-bar"].length > 0 && (
        <div className="flex gap-4 px-6 pt-6 pb-0">
          {slots["top-bar"].map((config, i) => (
            <div
              key={`top-bar-${i}`}
              className={`flex-1 ${config.status === "clearing" ? "slot-clearing" : `slot-anim-top-${Math.min(i, 2)}`}`}
            >
              <PrimitiveRenderer config={config} />
            </div>
          ))}
        </div>
      )}

      {/* Main + Side Panel */}
      <div className="flex gap-4 px-6 pt-4 pb-0 min-h-[420px]">
        {/* Main panel */}
        <div className={`${slots["side-panel"].length > 0 ? "flex-[8]" : "flex-1"} min-w-0 slot-anim-main`}>
          {slots["main-panel"].length > 0 && (
            <p className={`${SLOT_LABEL_STYLE} ${accentText}`}>Main</p>
          )}
          {slots["main-panel"].map((config, i) => (
            <div key={`main-${i}`} className={config.status === "clearing" ? "slot-clearing" : ""}>
              <PrimitiveRenderer config={config} />
            </div>
          ))}
          {slots["main-panel"].length === 0 && !isThinking && (
            <EmptySlot label="main panel" />
          )}
        </div>

        {/* Side panel */}
        {(slots["side-panel"].length > 0 || isThinking) && (
          <div className="flex-[4] min-w-0 flex flex-col gap-4 slot-anim-side">
            {slots["side-panel"].length > 0 && (
              <p className={`${SLOT_LABEL_STYLE} ${accentText}`}>Side</p>
            )}
            {slots["side-panel"].map((config, i) => (
              <div key={`side-${i}`} className={config.status === "clearing" ? "slot-clearing" : ""}>
                <PrimitiveRenderer config={config} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Feed */}
      {slots["bottom-feed"].length > 0 && (
        <div className="px-6 pt-4 pb-6 slot-anim-feed">
          <p className={`${SLOT_LABEL_STYLE} ${accentText}`}>Feed</p>
          {slots["bottom-feed"].map((config, i) => (
            <div key={`bottom-${i}`} className={config.status === "clearing" ? "slot-clearing" : ""}>
              <PrimitiveRenderer config={config} />
            </div>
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
