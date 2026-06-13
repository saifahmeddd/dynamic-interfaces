"use client";

import { useEffect, useRef } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import { useAgentStream } from "@/hooks/useAgentStream";
import type { Role } from "@/types";
import { SlotGrid } from "./SlotGrid";
import { AgentOverlay } from "./AgentOverlay";
import PromptBar from "./PromptBar";

interface DashboardClientProps {
  role: Role;
}

export default function DashboardClient({ role }: DashboardClientProps) {
  const { trigger, error } = useAgentStream();
  const hasBooted = useRef(false);

  useLayoutStore((s) => s.slots);

  useEffect(() => {
    if (hasBooted.current) return;
    hasBooted.current = true;
    trigger(role);
  }, [role, trigger]);

  function handlePromptSubmit(userPrompt: string) {
    trigger(role, userPrompt);
  }

  return (
    <div className="min-h-screen bg-background text-textprimary flex flex-col">
      <AgentOverlay />
      <div className="flex-1 min-h-0">
        <SlotGrid />
      </div>
      <PromptBar role={role} onSubmit={handlePromptSubmit} />
      {error && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-danger/90 text-white text-xs font-mono px-4 py-2 rounded-lg">
          {error}
        </div>
      )}
    </div>
  );
}
