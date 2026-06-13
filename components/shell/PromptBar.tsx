"use client";

import { useState, useRef, type FormEvent, type KeyboardEvent } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import type { Role } from "@/types";

interface PromptBarProps {
  role: Role;
  onSubmit: (prompt: string) => void;
}

export default function PromptBar({ role, onSubmit }: PromptBarProps) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const isThinking = useLayoutStore((s) => s.agent.thinking);

  const accentBorder = role === "engineer" ? "focus-within:border-engineer/60" : "focus-within:border-cto/60";
  const accentText = role === "engineer" ? "text-engineer" : "text-cto";
  const accentBg = role === "engineer" ? "bg-engineer" : "bg-cto";

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || isThinking) return;
    onSubmit(trimmed);
    setValue("");
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const trimmed = value.trim();
      if (!trimmed || isThinking) return;
      onSubmit(trimmed);
      setValue("");
    }
  }

  return (
    <div className="shrink-0 px-4 pb-4 pt-2">
      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-2 bg-surface border border-border ${accentBorder} rounded-lg px-4 py-2.5 transition-colors duration-200`}
      >
        <span className={`shrink-0 text-xs font-mono ${accentText} opacity-60`}>
          {isThinking ? "thinking..." : ">_"}
        </span>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isThinking}
          placeholder={
            isThinking
              ? "Agent is working..."
              : 'Ask your dashboard anything... e.g. "Show me team capacity front and center"'
          }
          className="flex-1 bg-transparent text-sm text-textprimary placeholder:text-textmuted/50 outline-none font-sans disabled:opacity-40"
          autoComplete="off"
          spellCheck={false}
        />
        {value.trim() && !isThinking && (
          <button
            type="submit"
            className={`shrink-0 text-xs font-mono text-white ${accentBg} hover:opacity-90 transition-opacity px-2.5 py-1 rounded`}
          >
            ↵
          </button>
        )}
      </form>
    </div>
  );
}
