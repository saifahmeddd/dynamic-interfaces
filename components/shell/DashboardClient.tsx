"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLayoutStore } from "@/store/layoutStore";
import { useAgentStream } from "@/hooks/useAgentStream";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import type { Role } from "@/types";
import { SlotGrid } from "./SlotGrid";
import PromptBar, { type PromptBarHandle } from "./PromptBar";
import { AssemblyToast } from "./AssemblyToast";
import { FocusModeBar } from "./FocusModeBar";
import { ReasoningPanel } from "./ReasoningPanel";
import { ChatPanel } from "./ChatPanel";

const DEMO_USER_ID = "demo-user";

const ROLE_META: Record<Role, { label: string; accent: string }> = {
  engineer: { label: "Engineer",        accent: "text-engineer" },
  cto:      { label: "CTO",             accent: "text-cto" },
  pm:       { label: "Product Manager", accent: "text-pm" },
  designer: { label: "Designer",        accent: "text-designer" },
};

interface DashboardClientProps {
  role: Role;
}

export default function DashboardClient({ role }: DashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const workspaceId = searchParams.get("workspaceId");
  const { trigger, error } = useAgentStream();
  const hasBooted = useRef(false);
  const slots = useLayoutStore((s) => s.slots);
  const lastIntentProfile = useLayoutStore((s) => s.lastIntentProfile);
  const setRole = useLayoutStore((s) => s.setRole);
  const [activePrompt, setActivePrompt] = useState<string | undefined>(undefined);
  const [showReasoning, setShowReasoning] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const promptBarRef = useRef<PromptBarHandle>(null);

  const urgencyLevel = lastIntentProfile?.urgencyLevel ?? 0;
  const meta = ROLE_META[role] ?? { label: role, accent: "text-textprimary" };

  useEffect(() => {
    setRole(role);
  }, [role, setRole]);

  useEffect(() => {
    if (hasBooted.current) return;
    hasBooted.current = true;
    trigger(role, DEMO_USER_ID, undefined, undefined, workspaceId);
  }, [role, trigger, workspaceId]);

  function handlePromptSubmit(userPrompt: string) {
    setActivePrompt(undefined);
    trigger(role, DEMO_USER_ID, userPrompt, slots, workspaceId);
  }

  function handleFocusSelect(prompt: string) {
    setActivePrompt(prompt);
    trigger(role, DEMO_USER_ID, prompt, slots, workspaceId);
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
    onRefresh: () => trigger(role, DEMO_USER_ID, undefined, undefined, workspaceId),
    onEscape: () => (document.activeElement as HTMLElement)?.blur(),
    onFocusChip: handleChipShortcut,
    onToggleReasoning: () => setShowReasoning((v) => !v),
  });

  return (
    <div className="min-h-screen bg-background text-textprimary flex flex-col">

      {/* Urgency indicator bar — only after intentProfile arrives AND at least one slot is hydrated */}
      {lastIntentProfile !== null &&
        urgencyLevel >= 3 &&
        Object.values(slots).some((arr) => arr.some((p) => p.status === "hydrated")) && (
        <div
          className={`fixed top-0 left-0 right-0 h-0.5 z-50 ${
            urgencyLevel >= 4 ? "bg-danger/80" : "bg-warning/60"
          }`}
          style={{ animation: "urgencyBarIn 0.8s ease-out" }}
        />
      )}

      {/* Topnav */}
      <header className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <span className="text-xl">◎</span>
          <span className="text-sm font-medium text-textprimary">Prism</span>
          <span className="text-border mx-1">·</span>
          <span className={`text-sm font-medium ${meta.accent}`}>{meta.label}</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/workspaces"
            className="text-xs text-textmuted hover:text-textprimary transition-colors"
          >
            📂 Workspaces
          </Link>
          <Link
            href={`/connect?role=${role}`}
            className="text-xs text-textmuted hover:text-textprimary transition-colors"
          >
            ⊕ Connect apps
          </Link>
          <button
            onClick={() => router.push("/")}
            className="text-xs text-textmuted hover:text-textprimary transition-colors"
          >
            Switch role
          </button>
          <button
            onClick={() => setChatOpen((v) => !v)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-all ${
              chatOpen
                ? "bg-textprimary/10 border-textprimary/30 text-textprimary"
                : "border-border text-textmuted hover:text-textprimary hover:border-textprimary/30"
            }`}
            aria-label="Toggle chat assistant"
          >
            <span>✦</span>
            <span>Chat</span>
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0">
        <SlotGrid />
      </div>

      <FocusModeBar role={role} activePrompt={activePrompt} onSelect={handleFocusSelect} />
      <PromptBar ref={promptBarRef} role={role} onSubmit={handlePromptSubmit} />
      <AssemblyToast />

      {showReasoning && (
        <ReasoningPanel onClose={() => setShowReasoning(false)} />
      )}

      <ChatPanel isOpen={chatOpen} onClose={() => setChatOpen(false)} />

      {error && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-danger/90 text-white text-xs font-mono px-4 py-2 rounded-lg">
          {error}
        </div>
      )}
    </div>
  );
}
