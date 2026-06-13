"use client";

/**
 * AgentOverlay
 *
 * Translucent overlay shown while the agent is thinking.
 * Displays the current thinking message.
 * Dismissed automatically when RUN_FINISHED event arrives.
 */

import { useLayoutStore } from "@/store/layoutStore";

export function AgentOverlay() {
  const { thinking, message } = useLayoutStore((s) => s.agent);

  if (!thinking) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-start justify-center pt-20 pointer-events-none">
      <div className="flex items-center gap-3 rounded-full px-5 py-2.5 bg-surface/90 border border-border shadow-2xl backdrop-blur-md">
        {/* Pulsing dot */}
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pm opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-pm" />
        </span>
        <span className="text-sm text-textprimary font-medium">
          {message ?? "Assembling your dashboard..."}
        </span>
      </div>
    </div>
  );
}
