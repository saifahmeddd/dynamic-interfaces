"use client";

import { useEffect } from "react";

interface ShortcutHandlers {
  onFocusPrompt: () => void;
  onRefresh: () => void;
  onEscape: () => void;
  onFocusChip?: (index: number) => void;
  onToggleReasoning?: () => void;
}

export function useKeyboardShortcuts({
  onFocusPrompt,
  onRefresh,
  onEscape,
  onFocusChip,
  onToggleReasoning,
}: ShortcutHandlers) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      const isInput = tag === "INPUT" || tag === "TEXTAREA";

      // Cmd+K — focus prompt bar
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onFocusPrompt();
        return;
      }

      // Cmd+R — refresh / re-run agent
      if ((e.metaKey || e.ctrlKey) && e.key === "r") {
        e.preventDefault();
        onRefresh();
        return;
      }

      // Cmd+P — toggle reasoning panel
      if ((e.metaKey || e.ctrlKey) && e.key === "p") {
        e.preventDefault();
        onToggleReasoning?.();
        return;
      }

      // Escape — blur / dismiss
      if (e.key === "Escape") {
        onEscape();
        return;
      }

      // 1-6 — focus chips (only when not in an input)
      if (!isInput && onFocusChip && e.key >= "1" && e.key <= "6" && !e.metaKey && !e.ctrlKey) {
        onFocusChip(parseInt(e.key, 10) - 1);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onFocusPrompt, onRefresh, onEscape, onFocusChip, onToggleReasoning]);
}
