/**
 * LangGraph Agent — PM + Designer Layout Orchestrator
 *
 * Architecture (v1.3.7):
 *   roleProfiler → layoutPlanner → dataHydrator
 *
 * State uses Annotation.Root() — the correct LangGraph 1.3.7 pattern.
 * Never use interface-based StateGraph<AgentState> — that's the old API.
 */

import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import { roleProfilerNode } from "./nodes/roleProfiler";
import { layoutPlannerNode } from "./nodes/layoutPlanner";
import { dataHydratorNode } from "./nodes/dataHydrator";
import type {
  Role,
  SlotName,
  PrimitiveConfig,
  IntentProfile,
  LayoutSpec,
  PrimitiveStatus,
} from "@/types";

// ─── State Definition ──────────────────────────────────────────────────────────

/**
 * Annotation.Root is the correct LangGraph 1.3.7 state pattern.
 * Each field can optionally have a `reducer` (for accumulating values)
 * and a `default` (for initialization).
 */
export const AgentStateAnnotation = Annotation.Root({
  // Input
  role: Annotation<Role>(),
  userId: Annotation<string>(),
  workspaceId: Annotation<string | null>(),

  // Connector tokens (populated by roleProfiler)
  tokens: Annotation<Record<string, string | null>>({
    reducer: (existing, update) => ({ ...existing, ...update }),
    default: () => ({}),
  }),

  // Context from connectors (populated by roleProfiler)
  intentProfile: Annotation<IntentProfile | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),

  // Agent's layout decision (populated by layoutPlanner)
  layoutSpec: Annotation<LayoutSpec | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),

  // Hydrated slot contents (populated by dataHydrator)
  slots: Annotation<Record<SlotName, PrimitiveConfig[]>>({
    reducer: (_, update) => update,
    default: (): Record<SlotName, PrimitiveConfig[]> => ({
      "top-bar": [],
      "main-panel": [],
      "side-panel": [],
      "bottom-feed": [],
    }),
  }),

  // Stream writer — injected at runtime by the API route
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  streamWriter: Annotation<((event: Record<string, unknown>) => void) | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),
});

export type AgentState = typeof AgentStateAnnotation.State;

// ─── Graph Definition ──────────────────────────────────────────────────────────

const agentGraph = new StateGraph(AgentStateAnnotation)
  .addNode("roleProfiler", roleProfilerNode)
  .addNode("layoutPlanner", layoutPlannerNode)
  .addNode("dataHydrator", dataHydratorNode)
  .addEdge(START, "roleProfiler")
  .addEdge("roleProfiler", "layoutPlanner")
  .addEdge("layoutPlanner", "dataHydrator")
  .addEdge("dataHydrator", END);

export const compiledAgent = agentGraph.compile();

// ─── Type helpers ──────────────────────────────────────────────────────────────

/** Helper to create an empty slot record */
export function emptySlots(): Record<SlotName, PrimitiveConfig[]> {
  return {
    "top-bar": [],
    "main-panel": [],
    "side-panel": [],
    "bottom-feed": [],
  };
}

/** Creates a loading placeholder for a primitive */
export function loadingPrimitive(
  name: PrimitiveConfig["primitive"]
): PrimitiveConfig {
  return {
    primitive: name,
    props: {},
    status: "loading" as PrimitiveStatus,
    data: null,
  };
}
