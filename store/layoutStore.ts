/**
 * Zustand v5 layout store
 *
 * Manages slot state for the current dashboard session.
 * Updated by useAgentStream as SSE events arrive from /api/agent.
 *
 * Zustand v5 syntax: create<Store>((set) => ...)  ✓
 * NOT v4 curried:    create<Store>()(...)           ✗
 */

import { create } from "zustand";
import type {
  SlotName,
  PrimitiveConfig,
  PrimitiveName,
  AGUIEvent,
  PrimitiveStatus,
  Role,
  ChatMessage,
} from "@/types";

// ─── Store shape ───────────────────────────────────────────────────────────────

interface AgentState {
  thinking: boolean;
  message: string | null;
}

interface LayoutStore {
  // Role for the current session
  role: Role | null;
  setRole: (role: Role) => void;

  // Slot contents
  slots: Record<SlotName, PrimitiveConfig[]>;

  // Agent metadata
  agent: AgentState;

  // Chat history
  chatMessages: ChatMessage[];

  // Core mutations
  mountPrimitive: (
    slot: SlotName,
    config: Partial<PrimitiveConfig> & { primitive: PrimitiveName }
  ) => void;
  setAgentState: (state: Partial<AgentState>) => void;
  resetLayout: () => void;
  addChatMessage: (msg: ChatMessage) => void;
  clearChat: () => void;

  // Process a raw AG-UI event from the SSE stream
  processEvent: (event: AGUIEvent) => void;
}

const emptySlots = (): Record<SlotName, PrimitiveConfig[]> => ({
  "top-bar": [],
  "main-panel": [],
  "side-panel": [],
  "bottom-feed": [],
});

// ─── Store ─────────────────────────────────────────────────────────────────────

export const useLayoutStore = create<LayoutStore>((set) => ({
  role: null,
  slots: emptySlots(),
  agent: { thinking: false, message: null },
  chatMessages: [],

  setRole: (role) => set({ role }),

  addChatMessage: (msg) =>
    set((state) => ({ chatMessages: [...state.chatMessages, msg] })),

  clearChat: () => set({ chatMessages: [] }),

  mountPrimitive: (slot, config) =>
    set((state) => {
      const existing = state.slots[slot];
      const index = existing.findIndex((p) => p.primitive === config.primitive);
      const updated = [...existing];

      if (index >= 0) {
        updated[index] = {
          ...updated[index],
          ...config,
          props: config.props ?? updated[index].props,
        };
      } else {
        updated.push({ props: {}, status: "loading", ...config });
      }

      return { slots: { ...state.slots, [slot]: updated } };
    }),

  setAgentState: (agentState) =>
    set((state) => ({
      agent: { ...state.agent, ...agentState },
    })),

  resetLayout: () =>
    set({ slots: emptySlots(), agent: { thinking: false, message: null } }),

  processEvent: (event: AGUIEvent) => {
    switch (event.type) {
      case "AGENT_THINKING":
        set({ agent: { thinking: true, message: event.message ?? null } });
        break;

      case "TOOL_CALL_START": {
        const slot = event.args?.slot as SlotName | undefined;
        const primitive = event.tool as PrimitiveName | undefined;
        if (!slot || !primitive) break;

        set((state) => {
          const existing = state.slots[slot] ?? [];
          const alreadyLoading = existing.some(
            (p) => p.primitive === primitive && p.status === "loading"
          );
          if (alreadyLoading) return state;

          return {
            slots: {
              ...state.slots,
              [slot]: [
                ...existing,
                {
                  primitive,
                  props: {},
                  status: "loading" as PrimitiveStatus,
                  data: null,
                },
              ],
            },
          };
        });
        break;
      }

      case "TOOL_CALL_END": {
        const slot = event.result?.slot as SlotName | undefined;
        const primitive = event.tool as PrimitiveName | undefined;
        const status = (event.result?.status as PrimitiveStatus) ?? "hydrated";
        const data = (event.result as Record<string, unknown> | undefined)?.data ?? null;

        if (!slot || !primitive) break;

        set((state) => ({
          slots: {
            ...state.slots,
            [slot]: state.slots[slot].map((p) =>
              p.primitive === primitive && p.status === "loading"
                ? { ...p, status, data }
                : p
            ),
          },
        }));
        break;
      }

      case "CHAT_MESSAGE":
        if (event.role && event.content) {
          set((state) => ({
            chatMessages: [
              ...state.chatMessages,
              {
                role: event.role as "user" | "assistant",
                content: event.content!,
                timestamp: Date.now(),
              },
            ],
          }));
        }
        break;

      case "LAYOUT_UPDATED":
        // Signal that a layout change occurred (can trigger animations)
        set({ agent: { thinking: false, message: null } });
        break;

      case "RUN_FINISHED":
        set({ agent: { thinking: false, message: null } });
        break;

      case "STATE_DELTA":
        if (event.key === "slots" && event.value) {
          set({ slots: event.value as Record<SlotName, PrimitiveConfig[]> });
        }
        break;
    }
  },
}));