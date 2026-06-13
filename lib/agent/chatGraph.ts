/**
 * Chat Graph — Runtime Layout Customization Agent
 *
 * Architecture: Router → Specialist Pattern
 *   classifyIntentNode
 *       ↓              ↓
 *   layoutCustomizerNode   chatResponderNode
 *
 * State flows through a LangGraph StateGraph with Annotation.Root().
 * Uses the same SSE event format as the init agent so the Zustand store
 * processes TOOL_CALL_START / TOOL_CALL_END / CHAT_MESSAGE events unchanged.
 *
 * Handoff contract (classifyIntent → layoutCustomizer):
 *   { intent, action, targetComponent, targetSlot }
 */

import { Annotation, StateGraph, START, END } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import type { Role, SlotName, PrimitiveName, PrimitiveConfig } from "@/types";
import {
  PRIMITIVES_REGISTRY,
  getPrimitivesByRole,
} from "@/lib/agent/nodes/primitives-registry";
import {
  getFigmaRecentFiles,
  getFigmaAllUnresolvedComments,
} from "@/lib/connectors/figma";
import {
  getZeplinHandoffStatusAll,
  getZeplinStyleguideStatsFirst,
} from "@/lib/connectors/zeplin";
import {
  getClickUpWorkspaceTasks,
  getClickUpSprintStatus,
} from "@/lib/connectors/clickup";

// ─── Chat Message Type ────────────────────────────────────────────────────────

export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

// ─── Intent Classification Result ────────────────────────────────────────────

type ChatIntent = "customize_layout" | "general_chat";
type CustomizeAction = "add" | "remove";

// ─── State Definition ─────────────────────────────────────────────────────────

export const ChatStateAnnotation = Annotation.Root({
  role: Annotation<Role>(),
  messages: Annotation<ChatMsg[]>({
    reducer: (_, update) => update,
    default: () => [],
  }),
  currentSlots: Annotation<Record<SlotName, PrimitiveConfig[]>>({
    reducer: (_, update) => update,
    default: () => ({
      "top-bar": [],
      "main-panel": [],
      "side-panel": [],
      "bottom-feed": [],
    }),
  }),
  tokens: Annotation<Record<string, string | null>>({
    reducer: (existing, update) => ({ ...existing, ...update }),
    default: () => ({}),
  }),

  // Populated by classifyIntentNode
  intent: Annotation<ChatIntent | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),
  action: Annotation<CustomizeAction | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),
  targetComponent: Annotation<PrimitiveName | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),
  targetSlot: Annotation<SlotName | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),
  chatReply: Annotation<string | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),

  // Injected at runtime by the API route
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  streamWriter: Annotation<((event: Record<string, unknown>) => void) | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),
});

export type ChatState = typeof ChatStateAnnotation.State;

// ─── LLM Clients ─────────────────────────────────────────────────────────────

/**
 * Fast classifier — low temperature, short output, uses NIM.
 * The same NIM endpoint used by layoutPlanner.ts.
 */
const classifierLLM = new ChatOpenAI({
  apiKey: process.env.NVIDIA_API_KEY,
  configuration: { baseURL: "https://integrate.api.nvidia.com/v1" },
  model: process.env.NVIDIA_NIM_MODEL ?? "meta/llama-3.3-70b-instruct",
  temperature: 0,
  maxTokens: 256,
});

/**
 * Responder LLM — slightly warmer for natural replies.
 */
const responderLLM = new ChatOpenAI({
  apiKey: process.env.NVIDIA_API_KEY,
  configuration: { baseURL: "https://integrate.api.nvidia.com/v1" },
  model: process.env.NVIDIA_NIM_MODEL ?? "meta/llama-3.3-70b-instruct",
  temperature: 0.7,
  maxTokens: 512,
});

// ─── Helper: fetch data for a single primitive ────────────────────────────────

async function fetchDataForPrimitive(
  primitive: PrimitiveName,
  tokens: Record<string, string | null>
): Promise<unknown> {
  const figmaToken = tokens["figma"] ?? null;
  const zeplinToken = tokens["zeplin"] ?? null;
  const clickupToken = tokens["clickup"] ?? null;

  switch (primitive) {
    case "SprintTimeline":
      return clickupToken ? getClickUpSprintStatus(clickupToken) : null;
    case "KanbanBoard":
      return clickupToken ? getClickUpWorkspaceTasks(clickupToken) : null;
    case "DependencyGraph":
      return clickupToken
        ? getClickUpWorkspaceTasks(clickupToken).then((t) =>
            t.filter((task) => task.status.toLowerCase().includes("block"))
          )
        : null;
    case "RoadmapView":
      return clickupToken
        ? getClickUpWorkspaceTasks(clickupToken).then((t) =>
            t.filter((task) => task.dueDate).slice(0, 10)
          )
        : null;
    case "TeamVelocityWidget":
      return Array.from({ length: 6 }, (_, i) => ({
        sprintName: `Sprint ${i + 1}`,
        completed: Math.floor(Math.random() * 30) + 10,
        planned: 35,
      }));
    case "FigmaFileList":
      return figmaToken ? getFigmaRecentFiles(figmaToken) : null;
    case "AnnotationFeed":
      return figmaToken ? getFigmaAllUnresolvedComments(figmaToken) : null;
    case "DesignChecklistPanel":
      return figmaToken
        ? getFigmaAllUnresolvedComments(figmaToken).then((c) =>
            c.slice(0, 10).map((item) => ({
              label: item.message.substring(0, 60),
              completed: false,
              author: item.author,
            }))
          )
        : null;
    case "DesignHandoffStatus":
      return zeplinToken ? getZeplinHandoffStatusAll(zeplinToken) : null;
    case "AssetLibraryStatus":
      return zeplinToken ? getZeplinStyleguideStatsFirst(zeplinToken) : null;
    case "KPICard":
      return {};
    default:
      return null;
  }
}

// ─── Node 1: classifyIntentNode ───────────────────────────────────────────────

const CLASSIFY_SCHEMA = {
  type: "object" as const,
  required: ["intent"],
  properties: {
    intent: { type: "string", enum: ["customize_layout", "general_chat"] },
    action: { type: "string", enum: ["add", "remove"] },
    targetComponent: { type: "string" },
    targetSlot: {
      type: "string",
      enum: ["top-bar", "main-panel", "side-panel", "bottom-feed"],
    },
    chatReply: { type: "string" },
  },
};

async function classifyIntentNode(
  state: ChatState
): Promise<Partial<ChatState>> {
  const { role, messages, currentSlots, streamWriter } = state;

  streamWriter?.({
    type: "AGENT_THINKING",
    message: "Understanding your request...",
  });

  const userMessage = messages[messages.length - 1]?.content ?? "";
  const availablePrimitives = getPrimitivesByRole(role).map((p) => ({
    name: p.name,
    description: p.description,
    slots: p.slots,
  }));

  const currentPrimitiveNames = Object.entries(currentSlots).flatMap(
    ([slot, configs]) =>
      configs.map((c) => `${c.primitive} (in ${slot})`)
  );

  const systemPrompt = `You are a dashboard assistant for a ${role.toUpperCase()} role user.

Classify the user's message into one of two intents:
1. "customize_layout" — the user wants to add or remove a component from their dashboard
2. "general_chat" — any other question or request

AVAILABLE COMPONENTS (can be added):
${JSON.stringify(availablePrimitives, null, 2)}

CURRENTLY ON SCREEN:
${currentPrimitiveNames.length > 0 ? currentPrimitiveNames.join(", ") : "None yet"}

RULES:
- If intent is "customize_layout", set action ("add" or "remove"), targetComponent (exact name from the list), and targetSlot (best slot from the registry)
- For "add": targetComponent must NOT already be on screen
- For "remove": targetComponent MUST already be on screen
- For "general_chat", provide a helpful chatReply (1-2 sentences)
- If the user asks to add a component not in the available list, set intent to "general_chat" and explain in chatReply
- Output ONLY valid JSON matching the schema`;

  try {
    const response = await classifierLLM.invoke(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      {
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "ClassifyResult",
            schema: CLASSIFY_SCHEMA,
            strict: true,
          },
        },
      }
    );

    const raw =
      typeof response.content === "string"
        ? response.content
        : (response.content[0] as { text?: string })?.text ?? "{}";

    const clean = raw.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
    const parsed = JSON.parse(clean) as {
      intent: ChatIntent;
      action?: CustomizeAction;
      targetComponent?: string;
      targetSlot?: string;
      chatReply?: string;
    };

    console.log("[chatGraph/classifyIntent] Result:", parsed);

    // Validate targetComponent is a real PrimitiveName in registry
    const validComponent =
      parsed.targetComponent &&
      PRIMITIVES_REGISTRY.find((p) => p.name === parsed.targetComponent)
        ? (parsed.targetComponent as PrimitiveName)
        : null;

    return {
      intent: parsed.intent ?? "general_chat",
      action: parsed.action ?? null,
      targetComponent: validComponent,
      targetSlot: (parsed.targetSlot as SlotName) ?? null,
      chatReply: parsed.chatReply ?? null,
    };
  } catch (err) {
    console.error("[chatGraph/classifyIntent] Failed:", err);
    return {
      intent: "general_chat",
      chatReply:
        "I had trouble understanding that. Could you rephrase your request?",
    };
  }
}

// ─── Node 2a: layoutCustomizerNode ───────────────────────────────────────────

async function layoutCustomizerNode(
  state: ChatState
): Promise<Partial<ChatState>> {
  const { action, targetComponent, targetSlot, currentSlots, tokens, streamWriter } =
    state;

  if (!targetComponent || !action) {
    streamWriter?.({
      type: "CHAT_MESSAGE",
      role: "assistant",
      content:
        "I couldn't identify which component you'd like to change. Try: \"Add a KanbanBoard\" or \"Remove the SprintTimeline\".",
    });
    streamWriter?.({ type: "RUN_FINISHED" });
    return {};
  }

  const actionVerb = action === "add" ? "Adding" : "Removing";
  const friendlyName = targetComponent.replace(/([A-Z])/g, " $1").trim();

  // Emit a chat message so the panel shows what we're doing
  streamWriter?.({
    type: "CHAT_MESSAGE",
    role: "assistant",
    content: `${actionVerb} **${friendlyName}** to your dashboard...`,
  });

  if (action === "add") {
    // Find the best slot from registry if not specified
    const registryEntry = PRIMITIVES_REGISTRY.find(
      (p) => p.name === targetComponent
    );
    const slot: SlotName =
      targetSlot ??
      (registryEntry?.slots[0] as SlotName) ??
      "side-panel";

    // Emit loading state
    streamWriter?.({
      type: "TOOL_CALL_START",
      tool: targetComponent,
      args: { slot },
    });

    // Fetch data
    try {
      const data = await fetchDataForPrimitive(targetComponent, tokens);
      const status = data !== null ? "hydrated" : "empty";

      streamWriter?.({
        type: "TOOL_CALL_END",
        tool: targetComponent,
        result: { slot, status, data },
      });
    } catch (err) {
      console.error("[chatGraph/layoutCustomizer] Hydration error:", err);
      streamWriter?.({
        type: "TOOL_CALL_END",
        tool: targetComponent,
        result: { slot, status: "error", error: String(err) },
      });
    }
  } else {
    // Remove: find which slot it's in and emit a REMOVE event
    // We use STATE_DELTA to update slots directly
    const newSlots = { ...currentSlots } as Record<SlotName, PrimitiveConfig[]>;
    let removed = false;

    for (const slotName of Object.keys(newSlots) as SlotName[]) {
      const before = newSlots[slotName];
      const after = before.filter((c) => c.primitive !== targetComponent);
      if (after.length < before.length) {
        newSlots[slotName] = after;
        removed = true;
      }
    }

    if (removed) {
      streamWriter?.({
        type: "STATE_DELTA",
        key: "slots",
        value: newSlots,
      });
      streamWriter?.({
        type: "CHAT_MESSAGE",
        role: "assistant",
        content: `Removed **${friendlyName}** from your dashboard.`,
      });
    } else {
      streamWriter?.({
        type: "CHAT_MESSAGE",
        role: "assistant",
        content: `I couldn't find **${friendlyName}** on your current dashboard.`,
      });
    }
  }

  streamWriter?.({ type: "LAYOUT_UPDATED" });
  streamWriter?.({ type: "RUN_FINISHED" });
  return {};
}

// ─── Node 2b: chatResponderNode ───────────────────────────────────────────────

async function chatResponderNode(
  state: ChatState
): Promise<Partial<ChatState>> {
  const { role, messages, chatReply, streamWriter } = state;

  // If the classifier already provided a chatReply, use it directly
  if (chatReply) {
    streamWriter?.({
      type: "CHAT_MESSAGE",
      role: "assistant",
      content: chatReply,
    });
    streamWriter?.({ type: "RUN_FINISHED" });
    return {};
  }

  // Otherwise ask the LLM for a response
  try {
    const systemPrompt = `You are a helpful dashboard assistant for a ${role.toUpperCase()} user using the Prism project management tool. 
Answer their question concisely (1-3 sentences). 
You can help them customize their dashboard by telling them to say things like "Add a KanbanBoard" or "Remove the SprintTimeline".`;

    const response = await responderLLM.invoke([
      { role: "system", content: systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ]);

    const reply =
      typeof response.content === "string"
        ? response.content
        : (response.content[0] as { text?: string })?.text ??
          "I'm not sure how to help with that.";

    streamWriter?.({
      type: "CHAT_MESSAGE",
      role: "assistant",
      content: reply,
    });
  } catch (err) {
    console.error("[chatGraph/chatResponder] Error:", err);
    streamWriter?.({
      type: "CHAT_MESSAGE",
      role: "assistant",
      content:
        "I had trouble responding. Please try again.",
    });
  }

  streamWriter?.({ type: "RUN_FINISHED" });
  return {};
}

// ─── Routing function ─────────────────────────────────────────────────────────

function routeAfterClassify(
  state: ChatState
): "layoutCustomizerNode" | "chatResponderNode" {
  return state.intent === "customize_layout"
    ? "layoutCustomizerNode"
    : "chatResponderNode";
}

// ─── Graph Definition ─────────────────────────────────────────────────────────

const chatGraph = new StateGraph(ChatStateAnnotation)
  .addNode("classifyIntentNode", classifyIntentNode)
  .addNode("layoutCustomizerNode", layoutCustomizerNode)
  .addNode("chatResponderNode", chatResponderNode)
  .addEdge(START, "classifyIntentNode")
  .addConditionalEdges("classifyIntentNode", routeAfterClassify, {
    layoutCustomizerNode: "layoutCustomizerNode",
    chatResponderNode: "chatResponderNode",
  })
  .addEdge("layoutCustomizerNode", END)
  .addEdge("chatResponderNode", END);

export const compiledChatAgent = chatGraph.compile();
