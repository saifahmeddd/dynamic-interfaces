import { create } from "zustand";
import type { SlotName, PrimitiveConfig, PrimitiveName } from "@/types";

interface AgentState {
  thinking: boolean;
  message: string | null;
}

interface LayoutStore {
  slots: Record<SlotName, PrimitiveConfig[]>;
  agent: AgentState;
  mountPrimitive: (
    slot: SlotName,
    config: Partial<PrimitiveConfig> & { primitive: PrimitiveName }
  ) => void;
  setAgentState: (state: Partial<AgentState>) => void;
  resetLayout: () => void;
}

const emptySlots: Record<SlotName, PrimitiveConfig[]> = {
  "top-bar": [],
  "main-panel": [],
  "side-panel": [],
  "bottom-feed": [],
};

export const useLayoutStore = create<LayoutStore>((set) => ({
  slots: emptySlots,
  agent: { thinking: false, message: null },

  mountPrimitive: (slot, config) =>
    set((state) => {
      const existing = state.slots[slot];
      const index = existing.findIndex(
        (p) => p.primitive === config.primitive
      );

      const updated = [...existing];
      if (index >= 0) {
        updated[index] = {
          ...updated[index],
          ...config,
          props: config.props ?? updated[index].props,
        };
      } else {
        updated.push({
          props: {},
          status: "loading",
          ...config,
        });
      }

      return { slots: { ...state.slots, [slot]: updated } };
    }),

  setAgentState: (agentState) =>
    set((state) => ({
      agent: { ...state.agent, ...agentState },
    })),

  resetLayout: () =>
    set({ slots: emptySlots, agent: { thinking: false, message: null } }),
}));