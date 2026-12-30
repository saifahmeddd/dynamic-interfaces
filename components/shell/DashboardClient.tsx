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
import { PrismMark, ROLES } from "@/components/brand/Prism";

const DEMO_USER_ID = "demo-user";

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

      <header className="sticky top-0 z-40 shrink-0 border-b border-border bg-surface/85 backdrop-blur-md">
        <div className="flex h-14 items-center gap-4 px-6">
          <Link href="/" className="flex items-center gap-2 text-textprimary" aria-label="Prism home">
            <PrismMark />
            <span className="text-[15px] font-semibold" style={{ fontStretch: "88%" }}>Prism</span>
          </Link>

          <nav aria-label="Role" className="ml-2 hidden items-center rounded-xl border border-border bg-background p-0.5 md:flex">
            {ROLES.map((r) => {
              const active = r.id === role;
              return (
                <button
                  key={r.id}
                  onClick={() => !active && router.push(`/dashboard?role=${r.id}`)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition-colors ${
                    active ? "bg-surface text-textprimary shadow-sm" : "text-textmuted hover:text-textprimary"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${r.bg} ${active ? "" : "opacity-50"}`} />
                  {r.label}
                </button>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button
              onClick={() => router.push("/")}
              className="rounded-lg px-2.5 py-1.5 text-[13px] text-textmuted transition-colors hover:bg-background hover:text-textprimary md:hidden"
            >
              Switch role
            </button>
            <Link
              href="/workspaces"
              className="rounded-lg px-2.5 py-1.5 text-[13px] text-textmuted transition-colors hover:bg-background hover:text-textprimary"
            >
              Workspaces
            </Link>
            <Link
              href={`/connect?role=${role}`}
              className="rounded-lg px-2.5 py-1.5 text-[13px] text-textmuted transition-colors hover:bg-background hover:text-textprimary"
            >
              Connect apps
            </Link>
            <button
              onClick={() => setChatOpen((v) => !v)}
              aria-pressed={chatOpen}
              aria-label="Toggle chat assistant"
              className={`ml-1 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                chatOpen
                  ? "border-textprimary bg-textprimary text-background"
                  : "border-border bg-surface text-textprimary hover:border-border-strong"
              }`}
            >
              Chat
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0">
        <SlotGrid />
      </main>

      <div className="sticky bottom-0 z-30 bg-gradient-to-t from-background via-background/95 to-transparent pt-8">
        <FocusModeBar role={role} activePrompt={activePrompt} onSelect={handleFocusSelect} />
        <PromptBar ref={promptBarRef} role={role} onSubmit={handlePromptSubmit} />
      </div>
      <AssemblyToast />

      {showReasoning && (
        <ReasoningPanel onClose={() => setShowReasoning(false)} />
      )}

      <ChatPanel isOpen={chatOpen} onClose={() => setChatOpen(false)} />

      {error && (
        <div role="alert" className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-danger px-4 py-2 text-[13px] text-white shadow-float">
          {error}
        </div>
      )}
    </div>
  );
}
