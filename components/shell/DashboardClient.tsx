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
import { LayoutGrid, Sparkles } from "lucide-react";

const DEMO_USER_ID = "demo-user";

const ROLE_META: Record<Role, { label: string; accent: string }> = {
  engineer: { label: "Engineer",        accent: "text-textmuted" },
  cto:      { label: "CTO",             accent: "text-textmuted" },
  pm:       { label: "Product Manager", accent: "text-textmuted" },
  designer: { label: "Designer",        accent: "text-textmuted" },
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
      <header className="shrink-0 flex items-center justify-between border-b border-border/80 bg-background/80 px-6 py-4 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <LayoutGrid className="h-5 w-5 text-textprimary" />
          <div className="flex flex-col leading-none">
            <span className="text-sm font-semibold tracking-[-0.01em] text-textprimary">Prism</span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-textmuted/60">Dynamic workspace</span>
          </div>
          <span className="mx-1 text-border/80">·</span>
          <span className={`text-sm font-medium ${meta.accent}`}>{meta.label}</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/workspaces"
            className="rounded-lg border border-border/80 bg-surface/60 px-3 py-1.5 text-xs text-textmuted transition-colors hover:border-border hover:text-textprimary"
          >
            Workspaces
          </Link>
          <Link
            href={`/connect?role=${role}`}
            className="rounded-lg border border-border/80 bg-surface/60 px-3 py-1.5 text-xs text-textmuted transition-colors hover:border-border hover:text-textprimary"
          >
            Connect apps
          </Link>
          <button
            onClick={() => router.push("/")}
            className="rounded-lg border border-border/80 bg-surface/60 px-3 py-1.5 text-xs text-textmuted transition-colors hover:border-border hover:text-textprimary"
          >
            Switch role
          </button>
          <button
            onClick={() => setChatOpen((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-all ${
              chatOpen
                ? "border-border bg-surface text-textprimary"
                : "border-border/80 text-textmuted hover:border-border hover:text-textprimary"
            }`}
            aria-label="Toggle chat assistant"
          >
            <Sparkles className="h-3.5 w-3.5" />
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
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 surface-card px-4 py-2 text-xs font-mono text-danger">
          {error}
        </div>
      )}
    </div>
  );
}
