"use client";

/**
 * AgentOverlay
 *
 * Translucent overlay shown while the agent is thinking.
 * Displays the current thinking message.
 * Dismissed automatically when RUN_FINISHED event arrives.
 */

import { useLayoutStore } from "@/store/layoutStore";

const ROLE_DOT: Record<string, string> = {
  pm: "bg-pm",
  designer: "bg-designer",
  engineer: "bg-engineer",
  cto: "bg-cto",
};

const ROLE_RING: Record<string, string> = {
  pm: "border-pm/20",
  designer: "border-designer/20",
  engineer: "border-engineer/20",
  cto: "border-cto/20",
};

export function AgentOverlay() {
  const { thinking, message } = useLayoutStore((s) => s.agent);
  const role = useLayoutStore((s) => s.role);

  if (!thinking) return null;

  const dotColor = ROLE_DOT[role ?? "pm"] ?? "bg-pm";
  const ringColor = ROLE_RING[role ?? "pm"] ?? "border-border";

  return (
    <div
      className="absolute inset-0 z-50 flex items-start justify-center pt-20 pointer-events-none"
      style={{ animation: "overlayFadeIn 0.25s ease-out" }}
    >
      <div className={`flex items-center gap-3 rounded-full px-5 py-2.5 bg-surface/95 border ${ringColor} shadow-2xl backdrop-blur-md`}>
        <span className="relative flex h-2.5 w-2.5">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${dotColor} opacity-60`} />
          <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${dotColor}`} />
        </span>
        <span className="text-sm text-textprimary font-medium tracking-tight">
          {message ?? "Assembling your dashboard..."}
        </span>
      </div>
      <style>{`
        @keyframes overlayFadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
