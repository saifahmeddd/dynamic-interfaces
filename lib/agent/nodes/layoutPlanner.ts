/**
 * Node 2: layoutPlanner
 *
 * Uses NVIDIA NIM as the LLM provider via the OpenAI-compatible API.
 * NIM is accessed through @langchain/openai's ChatOpenAI with a custom baseURL.
 *
 * Model: meta/llama-3.3-70b-instruct (configurable via NVIDIA_NIM_MODEL)
 * (Strong JSON adherence, fast, available on build.nvidia.com)
 *
 * Structured output is enforced via NIM's `guided_json` extra_body parameter —
 * this uses xgrammar constrained decoding, which is far more reliable than
 * prompt-only JSON requests.
 *
 * Retries once on parse failure, then falls back to role defaults.
 */

import { ChatOpenAI } from "@langchain/openai";
import type { AgentState } from "@/lib/agent/graph";
import { getRegistryForPrompt } from "@/lib/agent/nodes/primitives-registry";
import type { LayoutSpec, PrimitiveConfig, SlotName, Role } from "@/types";

// ─── NIM client ────────────────────────────────────────────────────────────────

/**
 * ChatOpenAI pointed at the NVIDIA NIM API catalog.
 * NIM is OpenAI API-compatible — no custom SDK needed.
 * Get your nvapi- key at https://build.nvidia.com
 */
const nim = new ChatOpenAI({
  apiKey: process.env.NVIDIA_API_KEY,
  configuration: {
    baseURL: "https://integrate.api.nvidia.com/v1",
  },
  model: process.env.NVIDIA_NIM_MODEL ?? "meta/llama-3.3-70b-instruct",
  temperature: 0.1,   // Low temperature for deterministic JSON layout decisions
  maxTokens: 1024,
});

// ─── LayoutSpec JSON Schema (for guided_json constrained decoding) ─────────────

/**
 * NIM's `guided_json` parameter forces xgrammar-constrained generation.
 * The model CANNOT deviate from this schema at the token level.
 * This eliminates JSON parse errors entirely.
 */
const LAYOUT_SPEC_SCHEMA = {
  type: "object",
  required: ["role", "reasoning", "slots"],
  properties: {
    role: { type: "string" },
    reasoning: { type: "string" },
    slots: {
      type: "object",
      required: ["top-bar", "main-panel", "side-panel", "bottom-feed"],
      properties: {
        "top-bar": {
          type: "array",
          items: { $ref: "#/$defs/PrimitiveConfig" },
        },
        "main-panel": {
          type: "array",
          items: { $ref: "#/$defs/PrimitiveConfig" },
        },
        "side-panel": {
          type: "array",
          items: { $ref: "#/$defs/PrimitiveConfig" },
        },
        "bottom-feed": {
          type: "array",
          items: { $ref: "#/$defs/PrimitiveConfig" },
        },
      },
    },
  },
  $defs: {
    PrimitiveConfig: {
      type: "object",
      required: ["primitive", "props", "status"],
      properties: {
        primitive: { type: "string" },
        props: { type: "object" },
        status: { type: "string", enum: ["loading"] },
      },
    },
  },
};

// ─── Role defaults (fallback if NIM fails) ─────────────────────────────────────

const ROLE_DEFAULTS: Record<Role, LayoutSpec["slots"]> = {
  pm: {
    "top-bar": [
      primitiveConfig("KPICard", { label: "Sprint Progress", value: "—" }),
      primitiveConfig("KPICard", { label: "Open Tasks", value: "—" }),
      primitiveConfig("TimeTrackingWidget", {}),
    ],
    "main-panel": [primitiveConfig("SprintTimeline", {})],
    "side-panel": [primitiveConfig("BlockerFeed", {})],
    "bottom-feed": [primitiveConfig("TeamVelocityWidget", {})],
  },
  designer: {
    "top-bar": [
      primitiveConfig("KPICard", { label: "Open Files", value: "—" }),
      primitiveConfig("ComponentLibraryStatus", {}),
      primitiveConfig("AssetLibraryStatus", {}),
    ],
    "main-panel": [primitiveConfig("FigmaFileList", {})],
    "side-panel": [primitiveConfig("DesignHandoffStatus", {})],
    "bottom-feed": [primitiveConfig("TypographyScale", {})],
  },
  engineer: {
    "top-bar": [primitiveConfig("KPICard", {})],
    "main-panel": [primitiveConfig("PRFeed", {})],
    "side-panel": [primitiveConfig("PRReviewQueue", {})],
    "bottom-feed": [primitiveConfig("BlockerList", {})],
  },
  cto: {
    "top-bar": [primitiveConfig("KPICard", {})],
    "main-panel": [primitiveConfig("VelocityGraph", {})],
    "side-panel": [primitiveConfig("RiskMatrix", {})],
    "bottom-feed": [primitiveConfig("MilestoneTracker", {})],
  },
};

function primitiveConfig(
  name: PrimitiveConfig["primitive"],
  props: Record<string, unknown> = {}
): PrimitiveConfig {
  return { primitive: name, props, status: "loading" };
}

// ─── System prompt builder ─────────────────────────────────────────────────────

function buildSystemPrompt(role: Role): string {
  const registry = getRegistryForPrompt(role);

  const roleBiases: Record<string, string> = {
    pm: `
ROLE BIASES FOR PM:
- If sprintDaysRemaining < 2: promote KanbanBoard to main-panel (sprint closing urgency)
- If sprintDaysRemaining >= 2 AND totalTasks > 15: prefer SprintListView in main-panel for full task visibility
- If blockedTasks > 0 OR topBlockerNames has entries: place BlockerFeed in side-panel
- If urgencyLevel >= 4: add KPICard("Blockers") and TimeTrackingWidget in top-bar
- If sprintVelocityRatio < 0.3 AND sprintDaysRemaining < 5: add BurndownChart to side-panel (team is behind)
- If topTags has entries: add TagDistributionChart in bottom-feed
- If overdueTaskCount > 3: include TimeTrackingWidget in side-panel
- If sprintPercentComplete < 20 AND sprintDaysRemaining > 7: prefer RoadmapView in main-panel
- TimeTrackingWidget is always a valid top-bar item when sprint is active
- Default main-panel: SprintTimeline
`,
    designer: `
ROLE BIASES FOR DESIGNER:
- If designTokenCount > 50: use DesignTokenGrid as main-panel
- If designTokenCount > 50 AND componentCount > 20: add ComponentLibraryStatus in top-bar
- If textStyleCount > 0 OR zeplinTextStyleCount > 0: add TypographyScale in side-panel or bottom-feed
- If screensWithAnnotations > 3: prefer ZeplinScreenList as main-panel (over FigmaFileList)
- If unresolvedComments > 10: promote AnnotationFeed to side-panel
- If unresolvedComments === 0: do NOT include AnnotationFeed or DesignChecklistPanel in any slot
- If screensReadyForDev > 5: promote DesignHandoffStatus to main-panel
- If figmaConnected AND designTokenCount === 0: always include FigmaFileList in main-panel
- If zeplinConnected: always include DesignHandoffStatus or ZeplinScreenList
- ComponentLibraryStatus is always a valid top-bar item when figmaConnected
- Default main-panel: FigmaFileList
`,
  };

  return `You are a dashboard layout planner for a ${role.toUpperCase()} role dashboard.

Your job: given context signals about the user's current work state, decide
which UI primitives to place in which dashboard slots.

AVAILABLE PRIMITIVES (JSON):
${registry}

SLOT CONSTRAINTS:
- "top-bar": 1-3 small components (KPICard, AssetLibraryStatus, DesignHandoffStatus, TimeTrackingWidget, ComponentLibraryStatus)
- "main-panel": exactly 1 large component
- "side-panel": 0-2 medium/small components
- "bottom-feed": 0-1 medium components (omit if no relevant content exists)

${roleBiases[role] ?? ""}

RULES:
1. Only use primitives from the registry above that are valid for the ${role} role
2. main-panel must have exactly 1 item
3. Every primitive name MUST be an exact match from the registry
4. Set status to "loading" for all primitives
5. The "reasoning" field should be 1-2 concise sentences explaining your choices

Output ONLY the JSON object. No explanation, no markdown.`;
}

// ─── NIM call with guided_json ─────────────────────────────────────────────────

async function callNIMForLayout(
  role: Role,
  intentProfile: AgentState["intentProfile"]
): Promise<LayoutSpec | null> {
  const userMessage = `Context signals for the ${role.toUpperCase()} user:
${JSON.stringify(intentProfile?.contextSignals ?? {}, null, 2)}

Focus mode: ${intentProfile?.focusMode ?? "planning"}
Urgency level: ${intentProfile?.urgencyLevel ?? 2}/5

Choose the best layout for this user right now.`;

  console.log(`[layoutPlanner] Contacting NVIDIA NIM model: ${process.env.NVIDIA_NIM_MODEL ?? "meta/llama-3.3-70b-instruct"}`);
  console.log(`[layoutPlanner] User Context Signals sent to LLM:\n${userMessage}`);

  async function attempt(): Promise<LayoutSpec | null> {
    /**
     * LangChain's ChatOpenAI passes extra_body through to NIM.
     * guided_json enables xgrammar constrained decoding — the model
     * physically cannot output invalid JSON for our schema.
     */
    const response = await nim.invoke(
      [
        { role: "system", content: buildSystemPrompt(role) },
        { role: "user", content: userMessage },
      ],
      {
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "LayoutSpec",
            schema: LAYOUT_SPEC_SCHEMA,
            strict: true,
          },
        },
      }
    );

    const rawText =
      typeof response.content === "string"
        ? response.content
        : (response.content[0] as { text?: string })?.text ?? "";

    // Strip markdown code fences if present (defensive)
    const clean = rawText
      .replace(/```json\s*/g, "")
      .replace(/```\s*/g, "")
      .trim();

    const parsed = JSON.parse(clean) as LayoutSpec;

    if (!parsed.slots || !parsed.role) {
      throw new Error("Invalid layout spec: missing slots or role");
    }

    return parsed;
  }

  try {
    const planned = await attempt();
    console.log(`[layoutPlanner] ✓ LLM planned successfully. Reasoning: "${planned?.reasoning}"`);
    console.log(`[layoutPlanner] planned layout slots:\n${JSON.stringify(planned?.slots, null, 2)}`);
    return planned;
  } catch (firstErr) {
    console.warn("[layoutPlanner/NIM] First attempt failed:", firstErr);
    try {
      const planned = await attempt();
      console.log(`[layoutPlanner] ✓ LLM planned successfully on retry. Reasoning: "${planned?.reasoning}"`);
      return planned;
    } catch (secondErr) {
      console.error("[layoutPlanner/NIM] Both attempts failed:", secondErr);
      return null;
    }
  }
}

// ─── Node export ───────────────────────────────────────────────────────────────

export async function layoutPlannerNode(
  state: AgentState
): Promise<Partial<AgentState>> {
  state.streamWriter?.({
    type: "AGENT_THINKING",
    message: "Planning your dashboard layout...",
  });

  const { role, intentProfile } = state;
  console.log(`[layoutPlanner] Invoking layout planner node for role: ${role}`);

  const layoutSpec = await callNIMForLayout(role, intentProfile);

  if (!layoutSpec) {
    console.warn("[layoutPlanner] NIM unavailable — using fallback defaults for role:", role);
    const defaultSlots = ROLE_DEFAULTS[role] ?? ROLE_DEFAULTS.pm;
    console.log(`[layoutPlanner] Fallback slots:\n${JSON.stringify(defaultSlots, null, 2)}`);
    return {
      layoutSpec: {
        role,
        reasoning: "Using default layout (NIM planner unavailable)",
        slots: defaultSlots as Record<SlotName, PrimitiveConfig[]>,
      },
    };
  }

  return { layoutSpec };
}
