"use client";

import { useState, useRef, useEffect, forwardRef, useImperativeHandle, type FormEvent, type KeyboardEvent } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import type { Role } from "@/types";

export interface PromptBarHandle {
  focus: () => void;
}

interface PromptBarProps {
  role: Role;
  onSubmit: (prompt: string) => void;
}

const ROLE_PLACEHOLDER: Record<Role, string> = {
  engineer: `Ask your dashboard anything... try "show me what is blocking the release"`,
  cto: `Ask your dashboard anything... try "show me delivery risk front and center"`,
  pm: `Ask your dashboard anything... try "show me team velocity this sprint"`,
  designer: `Ask your dashboard anything... try "show me pending handoffs"`,
};

const ROLE_ACCENT: Record<Role, { border: string; text: string; bg: string; gradient: string }> = {
  engineer: {
    border: "focus-within:border-engineer/60",
    text: "text-engineer",
    bg: "bg-engineer",
    gradient: "focus-within:shadow-[0_0_0_1px_rgba(59,130,246,0.3)]",
  },
  cto: {
    border: "focus-within:border-cto/60",
    text: "text-cto",
    bg: "bg-cto",
    gradient: "focus-within:shadow-[0_0_0_1px_rgba(139,92,246,0.3)]",
  },
  pm: {
    border: "focus-within:border-pm/60",
    text: "text-pm",
    bg: "bg-pm",
    gradient: "focus-within:shadow-[0_0_0_1px_rgba(59,130,246,0.3)]",
  },
  designer: {
    border: "focus-within:border-designer/60",
    text: "text-designer",
    bg: "bg-designer",
    gradient: "focus-within:shadow-[0_0_0_1px_rgba(139,92,246,0.3)]",
  },
};

const PromptBar = forwardRef<PromptBarHandle, PromptBarProps>(function PromptBar({ role, onSubmit }, ref) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const isThinking = useLayoutStore((s) => s.agent.thinking);
  const prevThinking = useRef(isThinking);

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
  }));

  const accent = ROLE_ACCENT[role] ?? ROLE_ACCENT.pm;
  const placeholder = ROLE_PLACEHOLDER[role] ?? ROLE_PLACEHOLDER.pm;

  // Refocus and clear after agent finishes thinking
  useEffect(() => {
    if (prevThinking.current && !isThinking) {
      setValue("");
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    prevThinking.current = isThinking;
  }, [isThinking]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || isThinking) return;
    onSubmit(trimmed);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const trimmed = value.trim();
      if (!trimmed || isThinking) return;
      onSubmit(trimmed);
    }
  }

  return (
    <div className="shrink-0 px-4 pb-4 pt-2">
      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-2.5 bg-surface border border-border ${accent.border} ${accent.gradient} rounded-xl px-4 py-3 transition-all duration-200`}
      >
        {isThinking ? (
          <span className={`shrink-0 text-xs font-mono ${accent.text} flex items-center gap-1`}>
            <span className="inline-flex gap-0.5">
              <span className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: "300ms" }} />
            </span>
          </span>
        ) : (
          <span className={`shrink-0 text-xs font-mono ${accent.text} opacity-50`}>
            {">_"}
          </span>
        )}

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isThinking}
          placeholder={isThinking ? "Assembling your dashboard..." : placeholder}
          className="flex-1 bg-transparent text-sm text-textprimary placeholder:text-textmuted/40 outline-none font-sans disabled:opacity-40"
          autoComplete="off"
          spellCheck={false}
        />

        {value.trim() && !isThinking && (
          <button
            type="submit"
            className={`shrink-0 text-xs font-mono text-white ${accent.bg} hover:opacity-90 active:opacity-75 transition-opacity px-2.5 py-1 rounded-lg`}
          >
            ↵
          </button>
        )}

        {!value && !isThinking && (
          <span className="shrink-0 text-[9px] font-mono text-textmuted/30 hidden sm:block">
            ⌘K
          </span>
        )}
      </form>
    </div>
  );
});

export default PromptBar;
