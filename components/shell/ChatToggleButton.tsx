"use client";

/**
 * ChatToggleButton
 *
 * Floating action button that opens/closes the ChatPanel.
 * Pulses subtly when the agent is thinking or streaming.
 * Goes in the dashboard header next to "Connect apps".
 */

import { useLayoutStore } from "@/store/layoutStore";
import { MessageSquare, X } from "lucide-react";

interface ChatToggleButtonProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function ChatToggleButton({ isOpen, onToggle }: ChatToggleButtonProps) {
  const isThinking = useLayoutStore((s) => s.agent.thinking);
  const chatMessages = useLayoutStore((s) => s.chatMessages);
  const hasMessages = chatMessages.length > 0;
  const role = useLayoutStore((s) => s.role);

  const accentColor =
    role === "pm"
      ? "var(--pm)"
      : role === "designer"
      ? "var(--designer)"
      : "var(--textprimary)";

  return (
    <>
      <style>{`
        @keyframes chatPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(212,163,115,0.28); }
          50% { box-shadow: 0 0 0 6px rgba(212,163,115,0); }
        }
        @keyframes designerPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(124,138,106,0.28); }
          50% { box-shadow: 0 0 0 6px rgba(124,138,106,0); }
        }
      `}</style>
      <button
        id="chat-toggle-btn"
        onClick={onToggle}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
        style={{
          border: `1px solid ${isOpen ? accentColor : "var(--border)"}`,
          background: isOpen
            ? `color-mix(in srgb, ${accentColor} 15%, transparent)`
            : "transparent",
          color: isOpen ? accentColor : "var(--textmuted)",
          animation:
            isThinking
              ? role === "designer"
                ? "designerPulse 1.5s ease-in-out infinite"
                : "chatPulse 1.5s ease-in-out infinite"
              : "none",
        }}
        onMouseEnter={(e) => {
          if (!isOpen) {
            (e.currentTarget as HTMLButtonElement).style.color =
              "var(--textprimary)";
            (e.currentTarget as HTMLButtonElement).style.borderColor =
              "var(--textprimary)";
          }
        }}
        onMouseLeave={(e) => {
          if (!isOpen) {
            (e.currentTarget as HTMLButtonElement).style.color =
              "var(--textmuted)";
            (e.currentTarget as HTMLButtonElement).style.borderColor =
              "var(--border)";
          }
        }}
        aria-label={isOpen ? "Close chat assistant" : "Open chat assistant"}
        aria-expanded={isOpen}
      >
        {isOpen ? <X className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />}
        <span>
          {isOpen
            ? "Close"
            : hasMessages
            ? `Chat (${chatMessages.length})`
            : "Customize"}
        </span>
      </button>
    </>
  );
}
