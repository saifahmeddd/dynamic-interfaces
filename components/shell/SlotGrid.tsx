"use client";

import { useState, useRef, useCallback } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import { PrimitiveRenderer } from "./PrimitiveRenderer";
import { AgentOverlay } from "./AgentOverlay";
import type { SlotName, PrimitiveConfig } from "@/types";
import { PRIMITIVES_REGISTRY } from "@/lib/agent/nodes/primitives-registry";

// ─── Constants ────────────────────────────────────────────────────────────────

const ROLE_ACCENT: Record<string, string> = {
  pm: "text-pm",
  designer: "text-designer",
  engineer: "text-engineer",
  cto: "text-cto",
};

const SLOT_LABEL = "text-[9px] font-medium uppercase tracking-[0.15em] mb-1.5 opacity-40";

function topBarWidthClass(config: PrimitiveConfig): string {
  switch (config.primitive) {
    case "KPICard":
      return "lg:flex-[0.8]";
    case "TimeTrackingWidget":
    case "AssetLibraryStatus":
    case "DesignSystemCoverageWidget":
      return "lg:flex-[1.05]";
    case "InAppCustomFieldsSummary":
      return "lg:flex-[1.35]";
    default:
      return "lg:flex-1";
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface DragSrc { slot: SlotName; index: number }

// ─── Grip icon (2×3 dots) ─────────────────────────────────────────────────────

function Grip() {
  return (
    <div className="grid grid-cols-2 gap-[3px] pointer-events-none">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="w-[3px] h-[3px] rounded-full bg-textmuted/70" />
      ))}
    </div>
  );
}

// ─── Vertical drop zone (between stacked cards) ───────────────────────────────

function VDrop({
  slot, index, active, onDrop,
}: {
  slot: SlotName; index: number; active: boolean;
  onDrop: (to: DragSrc) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <div
      className={`rounded-lg mx-1 transition-all duration-150 border border-dashed
        ${active
          ? over
            ? "h-10 border-white/35 bg-white/[0.04]"
            : "h-2 border-white/10 hover:h-4 hover:border-white/20"
          : "h-4 border-transparent"
        }`}
      onDragOver={active ? (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setOver(true); } : undefined}
      onDragLeave={active ? () => setOver(false) : undefined}
      onDrop={active ? (e) => { e.preventDefault(); setOver(false); onDrop({ slot, index }); } : undefined}
    />
  );
}

// ─── Horizontal drop zone (between top-bar cards) ─────────────────────────────

function HDrop({
  slot, index, active, onDrop,
}: {
  slot: SlotName; index: number; active: boolean;
  onDrop: (to: DragSrc) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <div
      className={`self-stretch shrink-0 rounded-lg transition-all duration-150 border border-dashed
        ${active
          ? over
            ? "w-12 border-white/35 bg-white/[0.04]"
            : "w-2 border-white/10 hover:w-4 hover:border-white/20"
          : "w-4 border-transparent"
        }`}
      onDragOver={active ? (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setOver(true); } : undefined}
      onDragLeave={active ? () => setOver(false) : undefined}
      onDrop={active ? (e) => { e.preventDefault(); setOver(false); onDrop({ slot, index }); } : undefined}
    />
  );
}

// ─── Draggable + resizable card wrapper ───────────────────────────────────────

function DCard({
  slot, index, config, height, isDragging,
  onDragStart, onDragEnd, onHeightChange,
}: {
  slot: SlotName; index: number; config: PrimitiveConfig;
  height?: number; isDragging: boolean;
  onDragStart: (src: DragSrc) => void;
  onDragEnd: () => void;
  onHeightChange: (key: string, h: number) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const heightKey = `${slot}-${config.primitive}-${index}`;

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startY = e.clientY;
    const startH = cardRef.current?.offsetHeight ?? 200;
    document.body.style.cssText += ";cursor:row-resize!important;user-select:none!important";

    const onMove = (ev: PointerEvent) => {
      onHeightChange(heightKey, Math.max(80, startH + ev.clientY - startY));
    };
    const onUp = () => {
      document.body.style.cssText = document.body.style.cssText
        .replace(/cursor:[^;]+;?/g, "")
        .replace(/user-select:[^;]+;?/g, "");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      ref={cardRef}
      className={`relative group/dcard transition-opacity duration-100 ${isDragging ? "opacity-25 scale-[0.99]" : "opacity-100"}`}
      style={height ? { height, overflow: "hidden" } : undefined}
    >
      {/* Drag handle — floats above card on hover */}
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/x-card", JSON.stringify({ slot, index }));
          e.dataTransfer.effectAllowed = "move";
          if (cardRef.current) e.dataTransfer.setDragImage(cardRef.current, 40, 20);
          onDragStart({ slot, index });
        }}
        onDragEnd={onDragEnd}
        className="absolute top-2 left-1/2 -translate-x-1/2 z-30
          opacity-0 group-hover/dcard:opacity-100 transition-opacity duration-150
          cursor-grab active:cursor-grabbing select-none
          bg-background/90 border border-border/70 rounded-full
          px-2.5 py-1 flex items-center gap-1.5
          hover:border-border hover:bg-surface shadow-sm"
      >
        <Grip />
      </div>

      {/* Card content */}
      <PrimitiveRenderer config={config} />

      {/* Resize handle — bottom edge, appears on hover */}
      <div
        onPointerDown={startResize}
        className="absolute bottom-0 left-0 right-0 h-4 z-30
          cursor-row-resize flex items-end justify-center pb-1
          opacity-0 group-hover/dcard:opacity-100 transition-opacity duration-150"
      >
        <div className="w-10 h-0.5 rounded-full bg-border/50 group-hover/dcard:bg-border/80 transition-colors" />
      </div>
    </div>
  );
}

// ─── Empty drop target (shown when a slot is empty during drag) ───────────────

function EmptyDropTarget({ slot, onDrop }: { slot: SlotName; onDrop: (to: DragSrc) => void }) {
  const [over, setOver] = useState(false);
  return (
    <div
      className={`rounded-xl border-2 border-dashed h-28 flex items-center justify-center transition-all duration-150
        ${over ? "border-white/30 bg-white/[0.04]" : "border-border/30"}`}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onDrop({ slot, index: 0 }); }}
    >
      <span className="text-[10px] text-textmuted/50 uppercase tracking-widest">Drop here</span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function SlotGrid() {
  const slots = useLayoutStore((s) => s.slots);
  const isThinking = useLayoutStore((s) => s.agent.thinking);
  const role = useLayoutStore((s) => s.role);
  const moveCard = useLayoutStore((s) => s.moveCard);
  const accentText = ROLE_ACCENT[role ?? "pm"] ?? "text-textmuted";

  // Column resize
  const [mainPct, setMainPct] = useState(64);
  const containerRef = useRef<HTMLDivElement>(null);
  const colDrag = useRef({ x: 0, pct: 64 });

  // Card heights (purely presentational, keyed by slot-primitive-index)
  const [cardHeights, setCardHeights] = useState<Record<string, number>>({});

  // Drag state
  const [dragging, setDragging] = useState<DragSrc | null>(null);

  const startColumnDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    colDrag.current = { x: e.clientX, pct: mainPct };
    document.body.style.cssText += ";cursor:col-resize!important;user-select:none!important";

    const onMove = (ev: PointerEvent) => {
      const container = containerRef.current;
      if (!container) return;
      const w = container.offsetWidth - 48;
      const delta = ev.clientX - colDrag.current.x;
      setMainPct(Math.max(28, Math.min(82, colDrag.current.pct + (delta / w) * 100)));
    };
    const onUp = () => {
      document.body.style.cssText = document.body.style.cssText
        .replace(/cursor:[^;]+;?/g, "")
        .replace(/user-select:[^;]+;?/g, "");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }, [mainPct]);

  const handleDrop = useCallback((to: DragSrc) => {
    if (!dragging) return;
    moveCard(dragging.slot, dragging.index, to.slot, to.index);
    setDragging(null);
  }, [dragging, moveCard]);

  const updateHeight = useCallback((key: string, h: number) => {
    setCardHeights((prev) => ({ ...prev, [key]: h }));
  }, []);

  const isDraggingCard = (slot: SlotName, i: number) =>
    dragging?.slot === slot && dragging?.index === i;

  const hasSide = slots["side-panel"].length > 0 || isThinking;

  const hasUsefulTopBar = slots["top-bar"].some((p) => {
    if (p.status === "loading") return true;
    if (p.status !== "hydrated") return false;
    if (p.primitive === "KPICard") {
      const d = p.data as { value?: unknown } | null;
      return d != null && d.value !== "—" && d.value !== undefined;
    }
    return p.data != null;
  });

  const hasUsefulFeed = slots["bottom-feed"].some(
    (p) => p.status === "loading" || p.status === "hydrated"
  );

  return (
    <div
      className="relative min-h-screen bg-background"
      onDragOver={(e) => e.preventDefault()}
    >
      {isThinking && <AgentOverlay />}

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

      {/* ── Top Bar ─────────────────────────────────────────────────────────── */}
      {(hasUsefulTopBar || (!!dragging && slots["top-bar"].length === 0)) && (
        <div className="px-6 pt-6 pb-0">
          {slots["top-bar"].length > 0 && (
            <p className={`${SLOT_LABEL} ${accentText}`}>Overview</p>
          )}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
            <HDrop slot="top-bar" index={0} active={!!dragging} onDrop={handleDrop} />
            {slots["top-bar"].map((config, i) => (
              <div
                key={`top-${i}`}
                className={`min-w-0 ${topBarWidthClass(config)} ${config.status === "clearing" ? "slot-clearing" : `slot-anim-top-${Math.min(i, 2)}`}`}
              >
                <DCard
                  slot="top-bar" index={i} config={config}
                  height={cardHeights[`top-bar-${config.primitive}-${i}`]}
                  isDragging={isDraggingCard("top-bar", i)}
                  onDragStart={setDragging}
                  onDragEnd={() => setDragging(null)}
                  onHeightChange={updateHeight}
                />
              </div>
            ))}
            {slots["top-bar"].map((_, i) => (
              <HDrop key={`hdrop-${i}`} slot="top-bar" index={i + 1} active={!!dragging} onDrop={handleDrop} />
            ))}
            {slots["top-bar"].length === 0 && dragging && (
              <div className="flex-1"><EmptyDropTarget slot="top-bar" onDrop={handleDrop} /></div>
            )}
          </div>
        </div>
      )}

      {/* ── Main + Side ─────────────────────────────────────────────────────── */}
      <div
        ref={containerRef}
        className="flex items-start gap-0 px-6 pt-4 pb-0 min-h-[300px]"
      >
        {/* Main panel */}
        <div
          className="min-w-0 slot-anim-main"
          style={{ width: hasSide ? `${mainPct}%` : "100%", flexShrink: 0 }}
        >
          {slots["main-panel"].length > 0 && (
            <p className={`${SLOT_LABEL} ${accentText}`}>Main</p>
          )}
          <VDrop slot="main-panel" index={0} active={!!dragging} onDrop={handleDrop} />
          {slots["main-panel"].length === 0 && dragging ? (
            <EmptyDropTarget slot="main-panel" onDrop={handleDrop} />
          ) : slots["main-panel"].length >= 2 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {slots["main-panel"].map((config, i) => {
                const getColSpan = (cfg: PrimitiveConfig) => {
                  if (cfg.span === "full") return "lg:col-span-2";
                  if (cfg.span === "half") return "lg:col-span-1";
                  const metadata = PRIMITIVES_REGISTRY.find((p) => p.name === cfg.primitive);
                  if (metadata?.size === "large") return "lg:col-span-2";
                  return "lg:col-span-1";
                };

                return (
                  <div
                    key={`main-${i}`}
                    className={`${config.status === "clearing" ? "slot-clearing" : ""} flex flex-col ${getColSpan(config)}`}
                  >
                    <DCard
                      slot="main-panel"
                      index={i}
                      config={config}
                      height={cardHeights[`main-panel-${config.primitive}-${i}`]}
                      isDragging={isDraggingCard("main-panel", i)}
                      onDragStart={setDragging}
                      onDragEnd={() => setDragging(null)}
                      onHeightChange={updateHeight}
                    />
                    <VDrop slot="main-panel" index={i + 1} active={!!dragging} onDrop={handleDrop} />
                  </div>
                );
              })}
            </div>
          ) : (
            slots["main-panel"].map((config, i) => (
              <div key={`main-${i}`} className={config.status === "clearing" ? "slot-clearing" : ""}>
                <DCard
                  slot="main-panel" index={i} config={config}
                  height={cardHeights[`main-panel-${config.primitive}-${i}`]}
                  isDragging={isDraggingCard("main-panel", i)}
                  onDragStart={setDragging}
                  onDragEnd={() => setDragging(null)}
                  onHeightChange={updateHeight}
                />
                <VDrop slot="main-panel" index={i + 1} active={!!dragging} onDrop={handleDrop} />
              </div>
            ))
          )}
          {slots["main-panel"].length === 0 && !isThinking && !dragging && (
            <EmptySlot label="main panel" />
          )}
        </div>

        {/* Column resize handle */}
        {hasSide && (
          <div
            onPointerDown={startColumnDrag}
            className="w-5 self-stretch shrink-0 flex items-center justify-center cursor-col-resize group/col"
          >
            <div className="w-px h-full min-h-[120px] rounded-full bg-border/20 group-hover/col:bg-border/60 group-active/col:bg-white/30 transition-colors duration-150" />
          </div>
        )}

        {/* Side panel */}
        {hasSide && (
          <div className="flex-1 min-w-0 flex flex-col slot-anim-side">
            {slots["side-panel"].length > 0 && (
              <p className={`${SLOT_LABEL} ${accentText}`}>Side</p>
            )}
            <VDrop slot="side-panel" index={0} active={!!dragging} onDrop={handleDrop} />
            {slots["side-panel"].length === 0 && dragging ? (
              <EmptyDropTarget slot="side-panel" onDrop={handleDrop} />
            ) : (
              slots["side-panel"].map((config, i) => (
                <div key={`side-${i}`} className={config.status === "clearing" ? "slot-clearing" : ""}>
                  <DCard
                    slot="side-panel" index={i} config={config}
                    height={cardHeights[`side-panel-${config.primitive}-${i}`]}
                    isDragging={isDraggingCard("side-panel", i)}
                    onDragStart={setDragging}
                    onDragEnd={() => setDragging(null)}
                    onHeightChange={updateHeight}
                  />
                  <VDrop slot="side-panel" index={i + 1} active={!!dragging} onDrop={handleDrop} />
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ── Bottom Feed ─────────────────────────────────────────────────────── */}
      {(hasUsefulFeed || (!!dragging && slots["bottom-feed"].length === 0)) && (
        <div className="px-6 pt-4 pb-6 slot-anim-feed">
          {(hasUsefulFeed || slots["bottom-feed"].length > 0) && (
            <p className={`${SLOT_LABEL} ${accentText}`}>Feed</p>
          )}
          <VDrop slot="bottom-feed" index={0} active={!!dragging} onDrop={handleDrop} />
          {slots["bottom-feed"].length === 0 && dragging ? (
            <EmptyDropTarget slot="bottom-feed" onDrop={handleDrop} />
          ) : (
            slots["bottom-feed"].map((config, i) => (
              <div key={`feed-${i}`} className={config.status === "clearing" ? "slot-clearing" : ""}>
                <DCard
                  slot="bottom-feed" index={i} config={config}
                  height={cardHeights[`bottom-feed-${config.primitive}-${i}`]}
                  isDragging={isDraggingCard("bottom-feed", i)}
                  onDragStart={setDragging}
                  onDragEnd={() => setDragging(null)}
                  onHeightChange={updateHeight}
                />
                <VDrop slot="bottom-feed" index={i + 1} active={!!dragging} onDrop={handleDrop} />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function EmptySlot({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border/40 h-32 flex items-center justify-center">
      <span className="text-xs text-textmuted uppercase tracking-widest">{label}</span>
    </div>
  );
}
