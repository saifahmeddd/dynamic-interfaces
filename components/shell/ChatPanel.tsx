"use client";

/**
 * ChatPanel
 *
 * Glassmorphism slide-in chat overlay (380px wide, fixed right side).
 * Reads chatMessages from Zustand, sends via useChatStream.
 *
 * Features:
 * - Message bubbles: user (right, role-accent) + assistant (left, surface)
 * - Typing indicator while streaming (animated dots)
 * - Send on Enter or click
 * - Slide-in from right with CSS transition
 * - Auto-scroll to bottom on new messages
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import { useChatStream } from "@/hooks/useChatStream";

interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ChatPanel({ isOpen, onClose }: ChatPanelProps) {
  const chatMessages = useLayoutStore((s) => s.chatMessages);
  const role = useLayoutStore((s) => s.role);
  const { sendMessage, isStreaming } = useChatStream();

  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isStreaming]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const handleSend = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    sendMessage(trimmed);
  }, [input, isStreaming, sendMessage]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  const roleAccentClass =
    role === "pm"
      ? "bg-pm/20 text-pm border-pm/30"
      : role === "designer"
      ? "bg-designer/20 text-designer border-designer/30"
      : "bg-textprimary/10 text-textprimary border-border";

  const placeholderExamples =
    role === "pm"
      ? "Add a burndown chart..."
      : role === "designer"
      ? "Add annotation feed..."
      : role === "engineer"
      ? "Add PR review queue..."
      : role === "cto"
      ? "Add engineer workload panel..."
      : "Ask me anything...";

  return (
    <>
      {/* Chat Panel */}
      <div
        className="fixed top-0 right-0 z-50 h-screen flex flex-col"
        style={{
          width: "380px",
          transform: isOpen ? "translateX(0)" : "translateX(100%)",
          transition: "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          background: "rgba(19, 19, 26, 0.97)",
          borderLeft: "1px solid var(--border)",
          boxShadow: isOpen ? "-20px 0 60px rgba(0,0,0,0.5)" : "none",
        }}
        role="dialog"
        aria-label="Dashboard chat assistant"
        aria-modal="true"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
              style={{
                background:
                  role === "pm"
                    ? "rgba(59,130,246,0.2)"
                    : role === "designer"
                    ? "rgba(139,92,246,0.2)"
                    : "rgba(248,248,255,0.1)",
                border:
                  role === "pm"
                    ? "1px solid rgba(59,130,246,0.4)"
                    : role === "designer"
                    ? "1px solid rgba(139,92,246,0.4)"
                    : "1px solid var(--border)",
              }}
            >
              ✦
            </div>
            <div>
              <p className="text-sm font-semibold text-textprimary">
                Dashboard Assistant
              </p>
              <p className="text-xs text-textmuted capitalize">
                {role} mode ·{" "}
                {isStreaming ? (
                  <span style={{ color: "var(--success)" }}>thinking...</span>
                ) : (
                  "ready"
                )}
              </p>
            </div>
          </div>
          <button
            id="chat-panel-close-btn"
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-textmuted hover:text-textprimary transition-colors"
            style={{ border: "1px solid var(--border)" }}
            aria-label="Close chat panel"
          >
            ✕
          </button>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {chatMessages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center gap-4 text-center py-8">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
                style={{
                  background: "rgba(248,248,255,0.05)",
                  border: "1px solid var(--border)",
                }}
              >
                ◈
              </div>
              <div>
                <p className="text-sm font-medium text-textprimary mb-1">
                  Customize your dashboard
                </p>
                <p className="text-xs text-textmuted leading-relaxed max-w-[240px]">
                  Ask to add or remove components, or ask questions about your
                  current view.
                </p>
              </div>
              <div className="w-full space-y-2 mt-2">
                {getSuggestions(role).map((s, i) => (
                  <button
                    key={i}
                    id={`chat-suggestion-${i}`}
                    onClick={() => {
                      setInput(s);
                      inputRef.current?.focus();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-textmuted hover:text-textprimary transition-all"
                    style={{
                      border: "1px solid var(--border)",
                      background: "rgba(248,248,255,0.02)",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background =
                        "rgba(248,248,255,0.05)";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background =
                        "rgba(248,248,255,0.02)";
                    }}
                  >
                    &ldquo;{s}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          )}

          {chatMessages.map((msg, i) => (
            <MessageBubble
              key={i}
              role={msg.role}
              content={msg.content}
              roleAccentClass={roleAccentClass}
              isLatest={i === chatMessages.length - 1}
            />
          ))}

          {/* Typing indicator */}
          {isStreaming && (
            <div className="flex items-start gap-2">
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0"
                style={{
                  background: "rgba(248,248,255,0.08)",
                  border: "1px solid var(--border)",
                }}
              >
                ✦
              </div>
              <div
                className="px-3 py-2.5 rounded-xl rounded-tl-sm"
                style={{
                  background: "rgba(248,248,255,0.06)",
                  border: "1px solid var(--border)",
                }}
              >
                <TypingIndicator />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div
          className="px-4 pb-4 pt-3"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <div
            className="flex gap-2 items-end rounded-xl p-2"
            style={{
              background: "rgba(248,248,255,0.04)",
              border: "1px solid var(--border)",
              transition: "border-color 0.2s",
            }}
            onFocus={() => {}}
          >
            <textarea
              ref={inputRef}
              id="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholderExamples}
              disabled={isStreaming}
              rows={1}
              className="flex-1 bg-transparent text-sm text-textprimary placeholder:text-textmuted resize-none outline-none leading-relaxed"
              style={{
                maxHeight: "120px",
                minHeight: "24px",
              }}
              aria-label="Chat message input"
            />
            <button
              id="chat-send-btn"
              onClick={handleSend}
              disabled={isStreaming || !input.trim()}
              className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-all"
              style={{
                background:
                  !isStreaming && input.trim()
                    ? role === "pm"
                      ? "var(--pm)"
                      : role === "designer"
                      ? "var(--designer)"
                      : "var(--textprimary)"
                    : "rgba(248,248,255,0.08)",
                color:
                  !isStreaming && input.trim()
                    ? "#fff"
                    : "var(--textmuted)",
                cursor:
                  !isStreaming && input.trim() ? "pointer" : "not-allowed",
                opacity: !isStreaming && input.trim() ? 1 : 0.5,
              }}
              aria-label="Send message"
            >
              ↑
            </button>
          </div>
          <p className="text-xs text-textmuted mt-2 text-center">
            Enter to send · Shift+Enter for newline
          </p>
        </div>
      </div>
    </>
  );
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({
  role,
  content,
  roleAccentClass,
  isLatest,
}: {
  role: "user" | "assistant";
  content: string;
  roleAccentClass: string;
  isLatest: boolean;
}) {
  const isUser = role === "user";

  return (
    <div
      className={`flex items-start gap-2 ${isUser ? "flex-row-reverse" : ""}`}
      style={{
        animation: isLatest ? "fadeSlideIn 0.25s ease-out" : "none",
      }}
    >
      {!isUser && (
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0 mt-0.5"
          style={{
            background: "rgba(248,248,255,0.08)",
            border: "1px solid var(--border)",
          }}
        >
          ✦
        </div>
      )}
      <div
        className={`max-w-[80%] px-3 py-2.5 rounded-xl text-sm leading-relaxed ${
          isUser
            ? `rounded-tr-sm border ${roleAccentClass}`
            : "rounded-tl-sm"
        }`}
        style={
          !isUser
            ? {
                background: "rgba(248,248,255,0.06)",
                border: "1px solid var(--border)",
                color: "var(--textprimary)",
              }
            : {}
        }
        dangerouslySetInnerHTML={{
          __html: content
            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
            .replace(/\n/g, "<br/>"),
        }}
      />
    </div>
  );
}

// ─── Typing Indicator ─────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <>
      <style>{`
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-4px); opacity: 1; }
        }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      <div className="flex gap-1 items-center h-4">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full"
            style={{
              background: "var(--textmuted)",
              animation: `typingBounce 1.2s ease-in-out ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>
    </>
  );
}

// ─── Suggestions ──────────────────────────────────────────────────────────────

function getSuggestions(role: string | null): string[] {
  switch (role) {
    case "pm":
      return [
        "Add a burndown chart",
        "Show me the team velocity",
        "Remove the dependency graph",
      ];
    case "designer":
      return [
        "Add annotation feed",
        "Show asset library status",
        "What's in my Figma workspace?",
      ];
    case "engineer":
      return [
        "Add PR review queue",
        "Show my recent commits",
        "Add production error rate panel",
      ];
    case "cto":
      return [
        "Add engineer workload panel",
        "Show delivery risk",
        "Add milestone tracker",
      ];
    default:
      return [
        "Add a component",
        "Remove a component",
        "What can you do?",
      ];
  }
}
