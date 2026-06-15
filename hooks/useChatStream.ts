"use client";

/**
 * useChatStream
 *
 * Sends a user message to /api/agent/chat, reads the SSE stream,
 * and dispatches events to the Zustand layout store.
 *
 * Usage:
 *   const { sendMessage, isStreaming, error } = useChatStream();
 *   sendMessage("Add a burndown chart");
 */

import { useCallback, useRef, useState } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import type { AGUIEvent, Role, SlotName, PrimitiveConfig, ChatMessage } from "@/types";

interface UseChatStreamResult {
  sendMessage: (content: string) => void;
  isStreaming: boolean;
  error: string | null;
}

export function useChatStream(): UseChatStreamResult {
  const processEvent = useLayoutStore((s) => s.processEvent);
  const addChatMessage = useLayoutStore((s) => s.addChatMessage);
  const role = useLayoutStore((s) => s.role);
  const slots = useLayoutStore((s) => s.slots);
  const chatMessages = useLayoutStore((s) => s.chatMessages);

  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    (content: string) => {
      if (!role) {
        setError("No role selected");
        return;
      }

      // Cancel any in-flight request
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      // Optimistically add user message to store
      const userMsg: ChatMessage = {
        role: "user",
        content,
        timestamp: Date.now(),
      };
      addChatMessage(userMsg);

      setIsStreaming(true);
      setError(null);

      const run = async () => {
        try {
          // Build messages array from existing history + new user message
          const history = chatMessages.map((m) => ({
            role: m.role,
            content: m.content,
          }));
          const messages = [
            ...history,
            { role: "user" as const, content },
          ];

          // Pass current slots so agent knows what's on screen
          const currentSlots: Record<SlotName, PrimitiveConfig[]> = slots;
          const urlParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
          const workspaceId = urlParams.get("workspaceId");

          const response = await fetch("/api/agent/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              messages,
              role,
              currentSlots,
              userId: "demo-user",
              workspaceId,
            }),
            signal: abortRef.current!.signal,
          });

          if (!response.ok) {
            throw new Error(`Chat request failed: ${response.status}`);
          }

          if (!response.body) {
            throw new Error("No response body");
          }

          // Parse SSE stream
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;

              const jsonStr = trimmed.slice("data:".length).trim();
              if (!jsonStr || jsonStr === "[DONE]") continue;

              try {
                const event = JSON.parse(jsonStr) as AGUIEvent;
                processEvent(event);

                if (event.type === "RUN_FINISHED") {
                  setIsStreaming(false);
                  return;
                }
              } catch {
                console.warn(
                  "[useChatStream] Failed to parse event:",
                  jsonStr
                );
              }
            }
          }
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") {
            return;
          }
          console.error("[useChatStream] Stream error:", err);
          setError(
            err instanceof Error ? err.message : "Unknown error"
          );
          setIsStreaming(false);
        }
      };

      void run();
    },
    [role, slots, chatMessages, processEvent, addChatMessage]
  );

  return { sendMessage, isStreaming, error };
}
