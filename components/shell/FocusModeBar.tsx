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
    { label: "CI and tests", prompt: "show me failing tests and CI status", shortcut: "3" },
    { label: "Deployments", prompt: "show me recent deployments and infra health", shortcut: "4" },
    { label: "My tickets", prompt: "show me my assigned tickets and sprint progress", shortcut: "5" },
  ],
  cto: [
    { label: "Delivery risk", prompt: "show me delivery risk front and center", shortcut: "1" },
    { label: "Production", prompt: "show me production health and error rates", shortcut: "2" },
    { label: "OKRs", prompt: "show me engineering OKRs and milestone progress", shortcut: "3" },
    { label: "Team load", prompt: "show me team workload and capacity", shortcut: "4" },
    { label: "Blockers", prompt: "show me all active team blockers", shortcut: "5" },
  ],
};

const ROLE_ACCENT: Partial<Record<Role, { chip: string; active: string }>> = {
  engineer: {
    chip: "hover:border-engineer/40 hover:text-engineer",
    active: "border-engineer/40 text-engineer bg-engineer/10",
  },
  cto: {
    chip: "hover:border-cto/40 hover:text-cto",
    active: "border-cto/40 text-cto bg-cto/10",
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
    <div className="mx-auto flex w-full max-w-3xl shrink-0 items-center gap-1.5 overflow-x-auto px-4 pb-1 scrollbar-none">
      <span className="mr-1 shrink-0 text-xs font-medium text-textmuted">Focus on</span>
      {chips.map((chip) => {
        const isActive = activePrompt === chip.prompt;
        return (
          <button
            key={chip.label}
            onClick={() => onSelect(chip.prompt)}
            aria-pressed={isActive}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border bg-surface px-3 py-1 text-xs font-medium transition-colors duration-150 ${
              isActive ? accent.active : `border-border text-textprimary ${accent.chip}`
            }`}
          >
            {chip.label}
            {chip.shortcut && (
              <span className="tabular-nums text-[11px] text-textmuted">{chip.shortcut}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
