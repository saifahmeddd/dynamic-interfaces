"use client";

import { useLayoutStore } from "@/store/layoutStore";

interface ReasoningPanelProps {
  onClose: () => void;
}

export function ReasoningPanel({ onClose }: ReasoningPanelProps) {
  const lastReasoning = useLayoutStore((s) => s.lastReasoning);
  const lastIntentProfile = useLayoutStore((s) => s.lastIntentProfile);
  const slots = useLayoutStore((s) => s.slots);

  const allPrimitives = Object.entries(slots).flatMap(([slot, configs]) =>
    configs.map((c) => ({ slot, primitive: c.primitive, status: c.status }))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end p-4 pointer-events-none">
      <div
        className="pointer-events-auto w-80 max-h-[70vh] flex flex-col bg-surface border border-border rounded-xl shadow-2xl overflow-hidden"
        role="dialog"
        aria-label="Agent reasoning"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <span className="text-[10px] font-mono text-textmuted uppercase tracking-widest">
            Agent Reasoning
          </span>
          <button
            onClick={onClose}
            className="text-textmuted hover:text-textprimary text-sm leading-none"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-4 space-y-4">
          {/* Layout reasoning */}
          {lastReasoning && (
            <section className="space-y-1.5">
              <p className="text-[9px] font-mono text-textmuted uppercase tracking-widest">Decision</p>
              <p className="text-xs text-textprimary leading-relaxed">{lastReasoning}</p>
            </section>
          )}

          {/* Intent profile */}
          {lastIntentProfile && (
            <section className="space-y-1.5">
              <p className="text-[9px] font-mono text-textmuted uppercase tracking-widest">Context Signals</p>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-textmuted">Focus mode</span>
                  <span className="text-[10px] font-mono text-textprimary">{lastIntentProfile.focusMode}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-textmuted">Urgency</span>
                  <span className="text-[10px] font-mono text-textprimary">{lastIntentProfile.urgencyLevel}/5</span>
                </div>
                {Object.entries(lastIntentProfile.contextSignals)
                  .filter(([k]) => k !== "userPrompt" && k !== "currentLayout" && k !== "pinnedPrimitives" && k !== "dismissedPrimitives")
                  .slice(0, 8)
                  .map(([key, val]) => (
                    <div key={key} className="flex items-start justify-between gap-2">
                      <span className="text-[10px] text-textmuted shrink-0">{key}</span>
                      <span className="text-[10px] font-mono text-textprimary text-right truncate max-w-[120px]">
                        {typeof val === "object" ? JSON.stringify(val) : String(val)}
                      </span>
                    </div>
                  ))}
              </div>
            </section>
          )}

          {/* Current primitives */}
          {allPrimitives.length > 0 && (
            <section className="space-y-1.5">
              <p className="text-[9px] font-mono text-textmuted uppercase tracking-widest">Primitives</p>
              <div className="space-y-1">
                {allPrimitives.map(({ slot, primitive, status }) => (
                  <div key={`${slot}-${primitive}`} className="flex items-center justify-between">
                    <span className="text-[10px] text-textprimary font-mono">{primitive}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] text-textmuted">{slot}</span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          status === "hydrated"
                            ? "bg-success"
                            : status === "error"
                            ? "bg-danger"
                            : status === "loading"
                            ? "bg-warning animate-pulse"
                            : "bg-border"
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!lastReasoning && !lastIntentProfile && (
            <p className="text-xs text-textmuted text-center py-4">
              Run the agent to see reasoning.
            </p>
          )}
        </div>

        <div className="px-4 py-2 border-t border-border shrink-0">
          <p className="text-[9px] font-mono text-textmuted/50">⌘P to toggle</p>
        </div>
      </div>
    </div>
  );
}
