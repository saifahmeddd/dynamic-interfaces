"use client";

/**
 * useAgentStream
 *
 * Opens an SSE connection to /api/agent and dispatches events to
 * the Zustand layout store as they arrive.
 *
 * Usage:
 *   const { trigger, isRunning } = useAgentStream();
 *   trigger("pm"); // kicks off agent run for PM role
 */

import { useCallback, useRef, useState } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import type { AGUIEvent, Role, SlotName, PrimitiveConfig } from "@/types";

interface UseAgentStreamResult {
  trigger: (
    role: Role,
    userId?: string,
    userPrompt?: string,
    currentLayout?: Record<SlotName, PrimitiveConfig[]>,
    workspaceId?: string | null
  ) => void;
  isRunning: boolean;
  error: string | null;
}

export function useAgentStream(): UseAgentStreamResult {
  const processEvent = useLayoutStore((s) => s.processEvent);
  const resetLayout = useLayoutStore((s) => s.resetLayout);
  const setRole = useLayoutStore((s) => s.setRole);
  const clearForReassembly = useLayoutStore((s) => s.clearForReassembly);
  const setLastReasoning = useLayoutStore((s) => s.setLastReasoning);

  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const trigger = useCallback(
    (
      role: Role,
      userId = "demo-user",
      userPrompt?: string,
      currentLayout?: Record<SlotName, PrimitiveConfig[]>,
      workspaceId?: string | null
    ) => {
      // Cancel any in-flight request
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      setRole(role);
      setIsRunning(true);
      setError(null);

      const run = async () => {
        // If re-assembling with a prompt, animate existing cards out first
        if (userPrompt) {
          clearForReassembly();
          await new Promise((r) => setTimeout(r, 200));
        }
        resetLayout();

        try {
          const response = await fetch("/api/agent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role, userId, userPrompt, currentLayout, workspaceId }),
            signal: abortRef.current!.signal,
          });

          if (!response.ok) {
            throw new Error(`Agent request failed: ${response.status}`);
          }

          if (!response.body) {
            throw new Error("No response body");
          }

          // Parse the SSE stream
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            // Process complete SSE lines
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? ""; // Keep incomplete line in buffer

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;

              const jsonStr = trimmed.slice("data:".length).trim();
              if (!jsonStr || jsonStr === "[DONE]") continue;

              try {
                const event = JSON.parse(jsonStr) as AGUIEvent;
                processEvent(event);

                if (event.type === "RUN_FINISHED") {
                  if (event.message) setLastReasoning(event.message);
                  setIsRunning(false);
                  return;
                }
              } catch {
                // ignore malformed SSE lines
              }
            }
          }
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") {
            return; // User navigated away
          }
          console.error("[useAgentStream] Stream error:", err);
          setError(err instanceof Error ? err.message : "Unknown error");
          setIsRunning(false);
        }
      };

      void run();
    },
    [processEvent, resetLayout, setRole, clearForReassembly, setLastReasoning]
  );

  return { trigger, isRunning, error };
}
