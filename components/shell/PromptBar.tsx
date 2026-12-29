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
  engineer: `Ask for a different view, like "show me what is blocking the release"`,
  cto: `Ask for a different view, like "show me delivery risk front and center"`,
  pm: `Ask for a different view, like "show me team velocity this sprint"`,
  designer: `Ask for a different view, like "show me pending handoffs"`,
};

const ROLE_ACCENT: Record<Role, { focus: string; text: string; bg: string }> = {
  engineer: { focus: "focus-within:border-engineer/50 focus-within:ring-engineer/10", text: "text-engineer", bg: "bg-engineer" },
  cto:      { focus: "focus-within:border-cto/50 focus-within:ring-cto/10",           text: "text-cto",      bg: "bg-cto" },
  pm:       { focus: "focus-within:border-pm/50 focus-within:ring-pm/10",             text: "text-pm",       bg: "bg-pm" },
  designer: { focus: "focus-within:border-designer/50 focus-within:ring-designer/10", text: "text-designer", bg: "bg-designer" },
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
        className={`mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-2.5 shadow-float ring-4 ring-transparent transition-[border-color,box-shadow] duration-200 ${accent.focus}`}
      >
        <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center ${accent.text}`}>
          {isThinking ? (
            <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
          ) : (
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <path d="M10 2.5 17 16H3L10 2.5Z" />
            </svg>
          )}
        </span>

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isThinking}
          aria-label="Ask your dashboard"
          placeholder={isThinking ? "Assembling your dashboard…" : placeholder}
          className="min-w-0 flex-1 bg-transparent py-1 text-[15px] text-textprimary placeholder:text-textmuted outline-none focus-visible:outline-none disabled:opacity-50"
          autoComplete="off"
          spellCheck={false}
        />

        {value.trim() && !isThinking ? (
          <button
            type="submit"
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-white ${accent.bg} transition-opacity hover:opacity-90 active:opacity-75`}
          >
            Ask
          </button>
        ) : (
          !isThinking && (
            <kbd className="hidden shrink-0 rounded-md border border-border bg-background px-1.5 py-0.5 font-sans text-[11px] text-textmuted sm:block">
              ⌘K
            </kbd>
          )
        )}
      </form>
    </div>
  );
});

export default PromptBar;
