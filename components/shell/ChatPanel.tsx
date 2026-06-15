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

"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import { useChatStream } from "@/hooks/useChatStream";
import { ArrowUp, Bot, MessageSquare, Sparkles, X } from "lucide-react";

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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isStreaming]);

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
    <div
      className={`surface-panel fixed right-0 top-0 z-50 flex h-screen w-95 flex-col border-y-0 border-r-0 border-l border-border/80 bg-surface/95 transition-transform duration-300 ${isOpen ? "translate-x-0" : "translate-x-full"}`}
      role="dialog"
      aria-label="Dashboard chat assistant"
      aria-modal="true"
    >
      <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-semibold ${role === "pm" ? "border-pm/30 bg-pm/15 text-pm" : role === "designer" ? "border-designer/30 bg-designer/15 text-designer" : "border-border/80 bg-surface/70 text-textprimary"}`}>
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-textprimary">Dashboard Assistant</p>
            <p className="text-xs capitalize text-textmuted">
              {role} mode · {isStreaming ? <span style={{ color: "var(--success)" }}>thinking...</span> : "ready"}
            </p>
          </div>
        </div>

        <button
          id="chat-panel-close-btn"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-border/80 text-textmuted transition-colors hover:border-border hover:text-textprimary"
          aria-label="Close chat panel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {chatMessages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-4 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border/80 bg-background/40 text-2xl">
              <MessageSquare className="h-7 w-7 text-textmuted" />
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-textprimary">Customize your dashboard</p>
              <p className="max-w-60 text-xs leading-relaxed text-textmuted">
                Ask to add or remove components, or ask questions about your current view.
              </p>
            </div>
            <div className="mt-2 w-full space-y-2">
              {getSuggestions(role).map((s, i) => (
                <button
                  key={i}
                  id={`chat-suggestion-${i}`}
                  onClick={() => {
                    setInput(s);
                    inputRef.current?.focus();
                  }}
                  className="w-full rounded-lg border border-border/80 bg-background/30 px-3 py-2 text-left text-xs text-textmuted transition-colors hover:border-border hover:bg-background/45 hover:text-textprimary"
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

        {isStreaming && (
          <div className="flex items-start gap-2">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border/80 bg-background/40 text-xs">
              <Bot className="h-3 w-3" />
            </div>
            <div className="rounded-xl rounded-tl-sm border border-border/80 bg-background/35 px-3 py-2.5">
              <TypingIndicator />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-border/80 px-4 pb-4 pt-3">
        <div className="flex items-end gap-2 rounded-2xl border border-border/80 bg-background/40 p-2">
          <textarea
            ref={inputRef}
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholderExamples}
            disabled={isStreaming}
            rows={1}
            className="flex-1 resize-none bg-transparent text-sm leading-relaxed text-textprimary outline-none placeholder:text-textmuted"
            style={{ maxHeight: "120px", minHeight: "24px" }}
            aria-label="Chat message input"
          />

          <button
            id="chat-send-btn"
            onClick={handleSend}
            disabled={isStreaming || !input.trim()}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm transition-all ${
              !isStreaming && input.trim()
                ? role === "pm"
                  ? "bg-pm text-white"
                  : role === "designer"
                  ? "bg-designer text-white"
                  : "bg-textprimary text-background"
                : "cursor-not-allowed bg-white/8 text-textmuted opacity-50"
            }`}
            aria-label="Send message"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-textmuted">Enter to send · Shift+Enter for newline</p>
      </div>
    </div>
  );
}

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
      style={{ animation: isLatest ? "fadeSlideIn 0.25s ease-out" : "none" }}
    >
      {!isUser && (
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border/80 bg-background/40 text-xs">
          <Bot className="h-3 w-3" />
        </div>
      )}

      <div
        className={`max-w-[80%] rounded-xl px-3 py-2.5 text-sm leading-relaxed ${
          isUser ? `rounded-tr-sm border ${roleAccentClass}` : "rounded-tl-sm border border-border/80 bg-background/35 text-textprimary"
        }`}
        dangerouslySetInnerHTML={{
          __html: content
            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
            .replace(/\n/g, "<br/>")
        }}
      />
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex h-4 items-center gap-1">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="typing-dot h-1.5 w-1.5 rounded-full bg-textmuted"
          style={{ animationDelay: `${i * 0.2}s` }}
        />
      ))}
    </div>
  );
}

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
      return ["Add a component", "Remove a component", "What can you do?"];
  }
}
