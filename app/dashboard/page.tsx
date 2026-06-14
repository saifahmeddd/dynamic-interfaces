"use client";

import { useEffect, use, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAgentStream } from "@/hooks/useAgentStream";
import { SlotGrid } from "@/components/shell/SlotGrid";
import { ChatPanel } from "@/components/shell/ChatPanel";
import { ChatToggleButton } from "@/components/shell/ChatToggleButton";
import type { Role } from "@/types";

interface DashboardPageProps {
  searchParams: Promise<{ role?: string }>;
}

const ROLE_META: Record<string, { label: string; accent: string }> = {
  pm: { label: "Product Manager", accent: "text-pm" },
  designer: { label: "Designer", accent: "text-designer" },
  engineer: { label: "Engineer", accent: "text-textprimary" },
  cto: { label: "CTO", accent: "text-textprimary" },
};

export default function DashboardPage({ searchParams }: DashboardPageProps) {
  const router = useRouter();
  const params = use(searchParams);
  const role = params.role as Role | undefined;

  const { trigger, isRunning, error } = useAgentStream();
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    if (!role || !["pm", "designer", "engineer", "cto"].includes(role)) {
      router.replace("/");
      return;
    }

    // Kick off the agent run
    trigger(role, "demo-user");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  if (!role) return null;

  const meta = ROLE_META[role] ?? { label: role, accent: "text-textprimary" };

  return (
    <div className="min-h-screen bg-background text-textprimary">
      {/* Topnav */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <span className="text-xl">◎</span>
          <span className="text-sm font-medium text-textprimary">Prism</span>
          <span className="text-border mx-1">·</span>
          <span className={`text-sm font-medium ${meta.accent}`}>
            {meta.label}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {error && (
            <span className="text-xs text-danger">
              Agent error: {error}
            </span>
          )}
          {isRunning && (
            <span className="text-xs text-textmuted animate-pulse">
              Assembling dashboard...
            </span>
          )}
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

          {/* Chat toggle */}
          <ChatToggleButton
            isOpen={isChatOpen}
            onToggle={() => setIsChatOpen((v) => !v)}
          />

          <button
            id="switch-role-btn"
            onClick={() => router.push("/")}
            className="text-xs text-textmuted hover:text-textprimary transition-colors"
          >
            Switch role
          </button>
        </div>
      </header>

      {/* Dashboard grid — shifts left to make visual room when chat is open */}
      <main
        className="relative transition-all duration-300"
        style={{
          marginRight: isChatOpen ? "380px" : "0",
        }}
      >
        <SlotGrid />
      </main>

      {/* Chat panel — fixed right overlay */}
      <ChatPanel isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
    </div>
  );
}
