"use client";

import type { Role } from "@/types";

interface FocusChip {
  label: string;
  prompt: string;
  shortcut?: string;
}

const FOCUS_CHIPS: Partial<Record<Role, FocusChip[]>> = {
  engineer: [
    { label: "Blockers", prompt: "show me what is blocking the release", shortcut: "1" },
    { label: "PRs", prompt: "show me all open pull requests and review queue", shortcut: "2" },
    { label: "CI / Tests", prompt: "show me failing tests and CI status", shortcut: "3" },
    { label: "Deployments", prompt: "show me recent deployments and infra health", shortcut: "4" },
    { label: "My Tickets", prompt: "show me my assigned tickets and sprint progress", shortcut: "5" },
  ],
  cto: [
    { label: "Delivery Risk", prompt: "show me delivery risk front and center", shortcut: "1" },
    { label: "Production", prompt: "show me production health and error rates", shortcut: "2" },
    { label: "OKRs", prompt: "show me engineering OKRs and milestone progress", shortcut: "3" },
    { label: "Team Load", prompt: "show me team workload and capacity", shortcut: "4" },
    { label: "Blockers", prompt: "show me all active team blockers", shortcut: "5" },
  ],
};

const ROLE_ACCENT: Partial<Record<Role, { chip: string; active: string }>> = {
  engineer: {
    chip: "border-border text-textmuted hover:border-border hover:text-textprimary",
    active: "border-border text-textprimary bg-surface",
  },
  cto: {
    chip: "border-border text-textmuted hover:border-border hover:text-textprimary",
    active: "border-border text-textprimary bg-surface",
  },
};

interface FocusModeBarProps {
  role: Role;
  activePrompt?: string;
  onSelect: (prompt: string) => void;
}

export function FocusModeBar({ role, activePrompt, onSelect }: FocusModeBarProps) {
  const chips = FOCUS_CHIPS[role];
  const accent = ROLE_ACCENT[role];
  if (!chips || !accent) return null;

  return (
    <div className="shrink-0 px-4 pb-1 flex items-center gap-2 overflow-x-auto scrollbar-none">
      <span className="text-[9px] font-mono text-textmuted uppercase tracking-widest shrink-0">
        Focus
      </span>
      {chips.map((chip) => {
        const isActive = activePrompt === chip.prompt;
        return (
          <button
            key={chip.label}
            onClick={() => onSelect(chip.prompt)}
            className={`shrink-0 text-[10px] font-mono px-2.5 py-1 rounded-lg border transition-all duration-150 ${
              isActive ? accent.active : accent.chip
            }`}
          >
            {chip.shortcut && (
              <span className="opacity-40 mr-1">{chip.shortcut}</span>
            )}
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}
