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
  IntentProfile,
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

  // User customization — persisted to Supabase, read by agent before planning
  dismissedPrimitives: Record<Role, PrimitiveName[]>;
  pinnedPrimitives: Record<Role, PrimitiveName[]>;
  dismissPrimitive: (role: Role, primitive: PrimitiveName) => void;
  pinPrimitive: (role: Role, primitive: PrimitiveName) => void;
  unpinPrimitive: (role: Role, primitive: PrimitiveName) => void;

  // Re-assembly animation
  clearForReassembly: () => void;

  // Agent reasoning (set from RUN_FINISHED event)
  lastReasoning: string | null;
  setLastReasoning: (reasoning: string) => void;

  // Intent profile (set from STATE_DELTA event)
  lastIntentProfile: IntentProfile | null;
  setLastIntentProfile: (profile: IntentProfile) => void;

  // Drag-and-drop card repositioning
  moveCard: (fromSlot: SlotName, fromIndex: number, toSlot: SlotName, toIndex: number) => void;

  // Per-primitive refresh
  refreshPrimitive: (slot: SlotName, primitive: PrimitiveName) => void;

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

const emptyByRole = (): Record<Role, PrimitiveName[]> => ({
  pm: [],
  designer: [],
  engineer: [],
  cto: [],
});

// ─── Store ─────────────────────────────────────────────────────────────────────

export const useLayoutStore = create<LayoutStore>((set) => ({
  role: null,
  slots: emptySlots(),
  agent: { thinking: false, message: null },
  chatMessages: [],
  dismissedPrimitives: emptyByRole(),
  pinnedPrimitives: emptyByRole(),
  lastReasoning: null,
  lastIntentProfile: null,

  setRole: (role) => set({ role }),

  dismissPrimitive: (role, primitive) =>
    set((state) => {
      const already = state.dismissedPrimitives[role].includes(primitive);
      const dismissed = already
        ? state.dismissedPrimitives
        : { ...state.dismissedPrimitives, [role]: [...state.dismissedPrimitives[role], primitive] };
      // Also remove from slots immediately
      const slots = { ...state.slots };
      for (const slot of Object.keys(slots) as SlotName[]) {
        slots[slot] = slots[slot].filter((p) => p.primitive !== primitive);
      }
      return { dismissedPrimitives: dismissed, slots };
    }),

  pinPrimitive: (role, primitive) =>
    set((state) => {
      const already = state.pinnedPrimitives[role].includes(primitive);
      if (already) return state;
      return {
        pinnedPrimitives: {
          ...state.pinnedPrimitives,
          [role]: [...state.pinnedPrimitives[role], primitive],
        },
      };
    }),

  unpinPrimitive: (role, primitive) =>
    set((state) => ({
      pinnedPrimitives: {
        ...state.pinnedPrimitives,
        [role]: state.pinnedPrimitives[role].filter((p) => p !== primitive),
      },
    })),

  clearForReassembly: () =>
    set((state) => {
      const slots = { ...state.slots };
      for (const slot of Object.keys(slots) as SlotName[]) {
        slots[slot] = slots[slot].map((p) => ({ ...p, status: "clearing" as PrimitiveStatus }));
      }
      return { slots };
    }),

  setLastReasoning: (reasoning) => set({ lastReasoning: reasoning }),

  setLastIntentProfile: (profile) => set({ lastIntentProfile: profile }),

  moveCard: (fromSlot, fromIndex, toSlot, toIndex) =>
    set((state) => {
      const from = [...state.slots[fromSlot]];
      const [item] = from.splice(fromIndex, 1);
      if (fromSlot === toSlot) {
        const insertAt = toIndex > fromIndex ? toIndex - 1 : toIndex;
        from.splice(Math.min(insertAt, from.length), 0, item);
        return { slots: { ...state.slots, [fromSlot]: from } };
      }
      const to = [...state.slots[toSlot]];
      to.splice(Math.min(toIndex, to.length), 0, item);
      return { slots: { ...state.slots, [fromSlot]: from, [toSlot]: to } };
    }),

  refreshPrimitive: (slot, primitive) =>
    set((state) => ({
      slots: {
        ...state.slots,
        [slot]: state.slots[slot].map((p) =>
          p.primitive === primitive ? { ...p, status: "loading" as PrimitiveStatus } : p
        ),
      },
    })),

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
        const props = (event.args?.props as Record<string, unknown> | undefined) ?? {};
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
                  props,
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
        const fetchedAt = (event.result as Record<string, unknown> | undefined)?.fetchedAt as number | undefined;

        if (!slot || !primitive) break;

        set((state) => ({
          slots: {
            ...state.slots,
            [slot]: state.slots[slot].map((p) =>
              p.primitive === primitive && p.status === "loading"
                ? { ...p, status, data, fetchedAt }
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
        set({
          agent: { thinking: false, message: null },
          ...(event.message ? { lastReasoning: event.message } : {}),
        });
        break;

      case "STATE_DELTA":
        if (event.key === "slots" && event.value) {
          set({ slots: event.value as Record<SlotName, PrimitiveConfig[]> });
        }
        if (event.key === "intentProfile" && event.value) {
          set({ lastIntentProfile: event.value as IntentProfile });
        }
        break;
    }
  },
}));
