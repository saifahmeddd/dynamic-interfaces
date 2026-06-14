"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import { useAgentStream } from "@/hooks/useAgentStream";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import type { Role } from "@/types";
import { SlotGrid } from "./SlotGrid";
import { AgentOverlay } from "./AgentOverlay";
import PromptBar, { type PromptBarHandle } from "./PromptBar";
import { AssemblyToast } from "./AssemblyToast";
import { FocusModeBar } from "./FocusModeBar";
import { ReasoningPanel } from "./ReasoningPanel";

const DEMO_USER_ID = "demo-user";

interface DashboardClientProps {
  role: Role;
}

export default function DashboardClient({ role }: DashboardClientProps) {
  const { trigger, error } = useAgentStream();
  const hasBooted = useRef(false);
  const slots = useLayoutStore((s) => s.slots);
  const lastIntentProfile = useLayoutStore((s) => s.lastIntentProfile);
  const [activePrompt, setActivePrompt] = useState<string | undefined>(undefined);
  const [showReasoning, setShowReasoning] = useState(false);
  const promptBarRef = useRef<PromptBarHandle>(null);

  const urgencyLevel = lastIntentProfile?.urgencyLevel ?? 0;

  useEffect(() => {
    if (hasBooted.current) return;
    hasBooted.current = true;
    trigger(role, DEMO_USER_ID);
  }, [role, trigger]);

  function handlePromptSubmit(userPrompt: string) {
    setActivePrompt(undefined);
    trigger(role, DEMO_USER_ID, userPrompt, slots);
  }

  function handleFocusSelect(prompt: string) {
    setActivePrompt(prompt);
    trigger(role, DEMO_USER_ID, prompt, slots);
  }

  const FOCUS_PROMPTS: Partial<Record<Role, string[]>> = {
    engineer: [
      "show me what is blocking the release",
      "show me all open pull requests and review queue",
      "show me failing tests and CI status",
      "show me recent deployments and infra health",
      "show me my assigned tickets and sprint progress",
    ],
    cto: [
      "show me delivery risk front and center",
      "show me production health and error rates",
      "show me engineering OKRs and milestone progress",
      "show me team workload and capacity",
      "show me all active team blockers",
    ],
  };

  const handleChipShortcut = useCallback((index: number) => {
    const prompts = FOCUS_PROMPTS[role] ?? [];
    const prompt = prompts[index];
    if (prompt) handleFocusSelect(prompt);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, slots]);

  useKeyboardShortcuts({
    onFocusPrompt: () => promptBarRef.current?.focus(),
    onRefresh: () => trigger(role, DEMO_USER_ID),
    onEscape: () => (document.activeElement as HTMLElement)?.blur(),
    onFocusChip: handleChipShortcut,
    onToggleReasoning: () => setShowReasoning((v) => !v),
  });

  return (
    <div className="min-h-screen bg-background text-textprimary flex flex-col">
      {urgencyLevel >= 3 && (
        <div
          className={`fixed top-0 left-0 right-0 h-0.5 z-50 ${
            urgencyLevel >= 4 ? "bg-danger/80" : "bg-warning/60"
          }`}
          style={{ animation: "urgencyBarIn 0.8s ease-out" }}
        />
      )}
      <style>{`
        @keyframes urgencyBarIn {
          from { opacity: 0; transform: scaleX(0); transform-origin: left; }
          to   { opacity: 1; transform: scaleX(1); transform-origin: left; }
        }
      `}</style>
      <AgentOverlay />
      <div className="flex-1 min-h-0">
        <SlotGrid />
      </div>
      <FocusModeBar role={role} activePrompt={activePrompt} onSelect={handleFocusSelect} />
      <PromptBar ref={promptBarRef} role={role} onSubmit={handlePromptSubmit} />
      <AssemblyToast />
      {showReasoning && (
        <ReasoningPanel onClose={() => setShowReasoning(false)} />
      )}
      {error && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-danger/90 text-white text-xs font-mono px-4 py-2 rounded-lg">
          {error}
        </div>
      )}
    </div>
  );
}
