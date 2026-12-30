/**
 * Node 2: layoutPlanner
 *
 * Uses NVIDIA NIM as the LLM provider via the OpenAI-compatible API.
 * NIM is accessed through @langchain/openai's ChatOpenAI with a custom baseURL.
 *
 * Model: meta/llama-3.3-70b-instruct (configurable via NVIDIA_NIM_MODEL)
 * Retries once on parse failure, then falls back to role defaults.
 */

import type { AgentState } from "@/lib/agent/graph";
import { getPrimitivesByRole, getRegistryForPrompt } from "@/lib/agent/nodes/primitives-registry";
import type { LayoutSpec, PrimitiveConfig, SlotName, Role } from "@/types";
import { nimClient as nim } from "@/lib/llm/client";

// ─── LayoutSpec JSON Schema ────────────────────────────────────────────────────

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
        "top-bar": { type: "array", items: { $ref: "#/$defs/PrimitiveConfig" } },
        "main-panel": { type: "array", items: { $ref: "#/$defs/PrimitiveConfig" } },
        "side-panel": { type: "array", items: { $ref: "#/$defs/PrimitiveConfig" } },
        "bottom-feed": { type: "array", items: { $ref: "#/$defs/PrimitiveConfig" } },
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

function primitiveConfig(
  name: PrimitiveConfig["primitive"],
  props: Record<string, unknown> = {}
): PrimitiveConfig {
  return { primitive: name, props, status: "loading" };
}

const ROLE_DEFAULTS: Record<Role, LayoutSpec["slots"]> = {
  pm: {
    "top-bar": [
      primitiveConfig("KPICard", { label: "Sprint Progress", value: "—" }),
      primitiveConfig("TimeTrackingWidget", {}),
      primitiveConfig("InAppCustomFieldsSummary", {}),
    ],
    "main-panel": [
      primitiveConfig("InAppProjectOverview", { span: "full" }),
      primitiveConfig("InAppTaskMetrics", {}),
    ],
    "side-panel": [primitiveConfig("InAppWikiTree", {})],
    "bottom-feed": [primitiveConfig("InAppActivityFeed", {})],
  },
  designer: {
    "top-bar": [
      primitiveConfig("KPICard", { label: "Open Files", value: "—" }),
      primitiveConfig("AssetLibraryStatus", {}),
      primitiveConfig("DesignSystemCoverageWidget", {}),
    ],
    "main-panel": [
      primitiveConfig("FigmaFileList", { span: "full" }),
      primitiveConfig("ZeplinScreenGrid", {}),
    ],
    "side-panel": [primitiveConfig("DesignHandoffStatus", {})],
    "bottom-feed": [primitiveConfig("AnnotationFeed", {})],
  },
  engineer: {
    "top-bar": [
      primitiveConfig("KPICard", { label: "Open PRs", value: "—" }),
      primitiveConfig("KPICard", { label: "Assigned Issues", value: "—" }),
      primitiveConfig("KPICard", { label: "Failing Tests", value: "—" }),
    ],
    "main-panel": [
      primitiveConfig("OpenPullRequestsPanel", {}),
      primitiveConfig("AssignedTicketsPanel", {}),
    ],
    "side-panel": [
      primitiveConfig("DeploymentStatusPanel", {}),
      primitiveConfig("ProductionErrorRatePanel", {}),
    ],
    "bottom-feed": [primitiveConfig("RecentCommitsPanel", {})],
  },
  cto: {
    "top-bar": [
      primitiveConfig("KPICard", { label: "Production Health", value: "—" }),
      primitiveConfig("KPICard", { label: "Active Blockers", value: "—" }),
      primitiveConfig("KPICard", { label: "Sprint Completion", value: "—" }),
    ],
    "main-panel": [
      primitiveConfig("EngineeringOKRs", {}),
      primitiveConfig("ProjectHealthCard", {}),
    ],
    "side-panel": [
      primitiveConfig("ProductionErrorRatePanel", {}),
      primitiveConfig("NotionDocFeed", {}),
    ],
    "bottom-feed": [primitiveConfig("SprintCompletionRatePanel", {})],
  },
};

// ─── System prompt builder ─────────────────────────────────────────────────────

function buildSystemPrompt(
  role: Role,
  pinned: string[] = [],
  dismissed: string[] = [],
  userPrompt?: string,
  currentLayout?: Record<string, unknown>
): string {
  const registry = getRegistryForPrompt(role);

  const slotGuidance: Record<Role, string> = {
    pm: `SLOT CONSTRAINTS:
- "top-bar": 1-3 small components (KPICard, TimeTrackingWidget, InAppCustomFieldsSummary)
- "main-panel": 1-3 components configured in a responsive Bento grid layout. Valid components: SprintTimeline, KanbanBoard, RoadmapView, SprintListView, BurndownChart, InAppProjectOverview, InAppEpicTracker, InAppSprintPlanner, InAppTaskMetrics
- "side-panel": 0-2 medium components (e.g. InAppWikiTree, BlockerFeed)
- "bottom-feed": 0-1 medium/wide components (e.g. InAppActivityFeed, TeamVelocityWidget)`,
    designer: `SLOT CONSTRAINTS:
- "top-bar": 1-3 small components (KPICard, AssetLibraryStatus, DesignSystemCoverageWidget, FigmaCollaboratorsPanel)
- "main-panel": 1-3 components configured in a responsive Bento grid layout. Valid components: FigmaFileList, DesignTokenGrid, ZeplinScreenList, DesignHandoffStatus, ZeplinScreenGrid, FigmaPageNavigator
- "side-panel": 0-2 medium components (e.g. FigmaVersionHistory, DesignHandoffChecklist)
- "bottom-feed": 0-1 medium/wide components (e.g. ZeplinActivityFeed, TypographyScale)`,
    engineer: `SLOT CONSTRAINTS:
- "top-bar": exactly 3 compact KPICards (Open PRs, Assigned Issues, Failing Tests — always all three)
- "main-panel": 1-2 primary Engineer components stacked — use 2 to fill space; valid: OpenPullRequestsPanel, AssignedTicketsPanel, TechnicalBlockersPanel, PRReviewQueuePanel
- "side-panel": 1-2 medium Engineer components — REQUIRED at least 1 (DeploymentStatusPanel, ProductionErrorRatePanel, BranchHealthPanel, MentionsCommentsPanel)
- "bottom-feed": exactly 1 activity component — REQUIRED, never leave empty (RecentCommitsPanel, FailingTestsPanel, MentionsCommentsPanel)`,
    cto: `SLOT CONSTRAINTS:
- "top-bar": 1-3 compact executive KPI components (KPICard for production health, risk, sprint completion)
- "main-panel": 1-2 primary CTO components stacked vertically — use 2 when the primary component shows sparse data (e.g. ProductionHealthPanel with ≤2 services) to fill the space; valid: EngineeringOKRs, ProjectHealthCard, ProductionHealthPanel, DeliveryRiskPanel, MilestoneTrackerPanel
- "side-panel": 0-2 medium CTO components (ProductionErrorRatePanel, NotionDocFeed, EngineerWorkloadPanel, OpenBlockersPanel, SprintCompletionRatePanel)
- "bottom-feed": exactly 1 component — REQUIRED, never leave empty (choose from: SprintCompletionRatePanel, OpenBlockersPanel, NotionDocFeed, EngineerWorkloadPanel)`,
  };

  const roleBiases: Record<Role, string> = {
    pm: `ROLE BIASES FOR PM:
- If inAppConnected is true: include in-app PM primitives, but do NOT suppress ClickUp primitives. Mixed layouts are preferred when both sources are live.
- If inAppProjectsCount > 0: include InAppProjectOverview in main-panel.
- If inAppSprintsCount > 0: include InAppSprintPlanner in main-panel.
- If inAppTasksCount > 0: include InAppTaskMetrics in main-panel or side-panel.
- If inAppPagesCount > 0: include InAppWikiTree in side-panel.
- If clickupConnected is true and totalTasks > 0: include at least one ClickUp task primitive such as KanbanBoard, SprintListView, SprintTimeline, BurndownChart, or TeamVelocityWidget.
- If both inAppTasksCount > 0 and totalTasks > 0: prefer a split layout where one primary card reflects in-app PM data and one supporting card reflects ClickUp sprint execution.
- If overdueTaskCount > 0 OR inAppOverdueTasks > 0: include TimeTrackingWidget or InAppTaskMetrics.
- If sprintDaysRemaining < 2: promote KanbanBoard to main-panel.
- If blockedTasks > 0: place BlockerFeed or InAppTaskMetrics.
- If activity feed is relevant: place InAppActivityFeed in bottom-feed.
- Default main-panel if both sources are connected: [InAppProjectOverview, SprintListView]
- Default main-panel if only database is connected: [InAppProjectOverview, InAppSprintPlanner]`,
    designer: `ROLE BIASES FOR DESIGNER:
- If figmaConnected is true: prioritize FigmaPageNavigator (main-panel/side-panel), FigmaFileList, AnnotationFeed, and ComponentLibraryStatus.
- If zeplinConnected is true: prioritize ZeplinScreenGrid (main-panel), DesignHandoffStatus (side-panel), AssetLibraryStatus, and DesignSystemCoverageWidget.
- If designTokenCount > 50: use DesignTokenGrid as main-panel.
- If unresolvedComments > 10: promote AnnotationFeed.
- If screensReadyForDev > 5: promote DesignHandoffStatus or ZeplinScreenGrid to main-panel.
- Default main-panel if connected: [FigmaFileList, ZeplinScreenGrid]`,
    engineer: `ROLE BIASES FOR ENGINEER:
- top-bar ALWAYS has exactly 3 KPICards: "Open PRs", "Assigned Issues", "Failing Tests"
- ALWAYS pair 2 components in main-panel: first = primary work view, second = secondary context
- If openPRs > 0 AND assignedIssues > 0: main-panel = [OpenPullRequestsPanel, AssignedTicketsPanel]
- If openPRs === 0 AND assignedIssues > 0: main-panel = [AssignedTicketsPanel, TechnicalBlockersPanel]
- If reviewRequestedPRs > 0: include PRReviewQueuePanel in main-panel or side-panel
- If blockedIssues > 0: include TechnicalBlockersPanel in side-panel
- If unresolvedErrors > 0: include ProductionErrorRatePanel in side-panel (non-negotiable)
- If fatalErrors > 0: promote ProductionErrorRatePanel to first item in main-panel
- side-panel ALWAYS has 2 items: prefer DeploymentStatusPanel + ProductionErrorRatePanel
- bottom-feed ALWAYS required — default to RecentCommitsPanel
- Default main-panel: [OpenPullRequestsPanel, AssignedTicketsPanel]
- Do NOT include CTO-only primitives: ProductionHealthPanel, EngineerWorkloadPanel, DeliveryRiskPanel, ProjectHealthCard`,
    cto: `ROLE BIASES FOR CTO:
- If fatalErrors > 0: set main-panel = [ProductionHealthPanel, EngineeringOKRs] (incident + strategic view together)
- If sentryConnected: ALWAYS include ProductionErrorRatePanel in side-panel (non-negotiable)
- If notionConnected: ALWAYS include NotionDocFeed in side-panel — this is non-negotiable when Notion is connected
- If notionConnected AND okrCount > 0: use EngineeringOKRs as first item in main-panel, pair with ProjectHealthCard as second
- If notionConnected AND okrsAtRisk > 0: EngineeringOKRs MUST be first in main-panel, ProjectHealthCard MUST be second
- If !notionConnected: main-panel = [ProjectHealthCard, DeliveryRiskPanel]
- If teamBlockers > 0: include OpenBlockersPanel in side-panel or bottom-feed
- ALWAYS put exactly 2 components in main-panel: valid pairs are [EngineeringOKRs, ProjectHealthCard], [ProjectHealthCard, DeliveryRiskPanel], [ProductionHealthPanel, EngineeringOKRs], [EngineeringOKRs, MilestoneTrackerPanel]
- bottom-feed is ALWAYS required — default to SprintCompletionRatePanel if no other choice fits
- Default main-panel: [EngineeringOKRs, ProjectHealthCard] (use this unless a signal above overrides it)
- Do NOT include Engineer-only primitives: AssignedTicketsPanel, OpenPullRequestsPanel, RecentCommitsPanel, PRReviewQueuePanel, BranchHealthPanel, FailingTestsPanel`,
  };

  const promptSection = userPrompt
    ? `\nUSER PROMPT: "${userPrompt}"

CRITICAL — A user prompt is present. You MUST produce a layout that is meaningfully different from the current one:
- Reinterpret which primitives are most relevant to the user's stated intent
- Change the main-panel primitive unless it is the ONLY valid choice for this intent
- Swap at least 2 primitives across slots compared to the current layout below
- The "reasoning" field MUST explain specifically how this layout addresses the user's prompt
- Do NOT fall back to the role default layout${
  currentLayout
    ? `\n\nThe user's current layout is: ${JSON.stringify(currentLayout)}
Your new layout MUST change the main-panel primitive.
Your new layout MUST swap at least 2 primitives compared to the current layout.
If your output would be identical to the current layout you have failed to understand the prompt.
Produce a meaningfully different arrangement.`
    : ""
}`
    : "";

  return `You are a dashboard layout planner for a ${role.toUpperCase()} role dashboard.

Your job: given context signals about the user's current work state, decide which UI primitives to place in which dashboard slots.

AVAILABLE PRIMITIVES (JSON):
${registry}

${slotGuidance[role]}

${roleBiases[role]}
${promptSection}
RULES:
1. Only use primitives from the registry above that are valid for the ${role} role
2. main-panel should have 1-3 items for PM and Designer roles and 1-2 items for Engineer and CTO roles
3. Every primitive name MUST be an exact match from the registry
4. Set status to "loading" for all primitives
5. The "reasoning" field should be 1-2 concise sentences explaining your choices
6. Each primitive name must appear ONLY ONCE across ALL slots — never repeat a primitive in multiple slots
7. Prefer primitives that have live connector signals in the context signals provided
8. If a connector or in-app source has no data, do not choose primitives that depend on it
9. For PM and Designer, use Bento thinking: mix one anchor card with 1-2 supporting cards when the signals justify it. Do not stretch every card full width.${pinned.length > 0 ? `
10. ALWAYS include these user-pinned primitives (non-negotiable): ${pinned.join(", ")}` : ""}${dismissed.length > 0 ? `
${pinned.length > 0 ? "11" : "10"}. NEVER include these user-dismissed primitives: ${dismissed.join(", ")}` : ""}

Output ONLY the JSON object. No explanation, no markdown.`;
}

// ─── NIM call ──────────────────────────────────────────────────────────────────

async function callNIMForLayout(
  role: Role,
  intentProfile: AgentState["intentProfile"]
): Promise<LayoutSpec | null> {
  const signals = intentProfile?.contextSignals ?? {};
  const pinned = Array.isArray(signals["pinnedPrimitives"])
    ? (signals["pinnedPrimitives"] as string[])
    : [];
  const dismissed = Array.isArray(signals["dismissedPrimitives"])
    ? (signals["dismissedPrimitives"] as string[])
    : [];
  const userPrompt = typeof signals["userPrompt"] === "string" ? signals["userPrompt"] : undefined;
  const currentLayout = signals["currentLayout"] as Record<string, unknown> | undefined;

  const currentSummary = currentLayout
    ? Object.entries(currentLayout)
        .map(([slot, items]) => `${slot}:${Array.isArray(items) ? items.map((p: Record<string, unknown>) => p.primitive).join("+") || "—" : "—"}`)
        .join(" ")
    : "none";
  console.log(`[planner] prompt=${userPrompt ? `"${userPrompt}"` : "none"} current=[${currentSummary}]`);

  const userMessage = `Context signals for the ${role.toUpperCase()} user:
${JSON.stringify(signals, null, 2)}

Focus mode: ${intentProfile?.focusMode ?? "planning"}
Urgency level: ${intentProfile?.urgencyLevel ?? 2}/5

Choose the best layout for this user right now.`;

  async function attempt(): Promise<LayoutSpec | null> {
    const response = await nim.invoke(
      [
        { role: "system", content: buildSystemPrompt(role, pinned, dismissed, userPrompt, currentLayout) },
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

    const clean = rawText
      .replace(/```json\s*/g, "")
      .replace(/```\s*/g, "")
      .trim();

    const parsed = JSON.parse(clean) as LayoutSpec;

    if (!parsed.slots || !parsed.role) {
      throw new Error("Invalid layout spec: missing slots or role");
    }

    // Keep only widgets this role can show (in demo mode, those with sample data); the model can invent names.
    const allowed = new Set<string>(getPrimitivesByRole(role).map((p) => p.name));
    const slots = Object.fromEntries(
      (["top-bar", "main-panel", "side-panel", "bottom-feed"] as const).map((slot) => [
        slot,
        (parsed.slots[slot] ?? [])
          .filter((p) => allowed.has(p.primitive))
          .map((p) => ({ primitive: p.primitive, props: p.props ?? {}, status: "loading" as const })),
      ])
    ) as LayoutSpec["slots"];
    const dropped = Object.values(parsed.slots).flat().length - Object.values(slots).flat().length;
    if (dropped) console.warn(`[planner] dropped ${dropped} unknown or unavailable widget(s)`);
    if (!Object.values(slots).some((items) => items.length)) {
      throw new Error("Invalid layout spec: no usable widgets");
    }

    return { ...parsed, role, slots };
  }

  let layoutSpec: LayoutSpec | null = null;
  try {
    layoutSpec = await attempt();
  } catch {
    try {
      layoutSpec = await attempt();
    } catch {
      layoutSpec = null;
    }
  }
  if (layoutSpec) {
    const outSummary = Object.entries(layoutSpec.slots)
      .map(([slot, items]) => `${slot}:${items.map((p) => p.primitive).join("+") || "—"}`)
      .join(" ");
    console.log(`[planner] → [${outSummary}] reason="${layoutSpec.reasoning.slice(0, 80)}${layoutSpec.reasoning.length > 80 ? "…" : ""}"`);
  } else {
    console.log("[planner] → null (falling back to role defaults)");
  }
  return layoutSpec;
}

// ─── Node export ───────────────────────────────────────────────────────────────

export async function layoutPlannerNode(
  state: AgentState
): Promise<Partial<AgentState>> {
  const { role, intentProfile } = state;

  const focusLabel: Record<string, string> = {
    shipping:   "shipping mode",
    reviewing:  "review mode",
    monitoring: "monitoring mode",
    planning:   "planning mode",
  };
  const urgency = intentProfile?.urgencyLevel ?? 2;
  const focus = intentProfile?.focusMode ?? "planning";
  const urgencyHint = urgency >= 4 ? " — high urgency detected" : urgency >= 3 ? " — moderate urgency" : "";
  state.streamWriter?.({
    type: "AGENT_THINKING",
    message: `Planning layout for ${focusLabel[focus] ?? focus}${urgencyHint}...`,
  });

  const layoutSpec = await callNIMForLayout(role, intentProfile);

  if (!layoutSpec) {
    const defaultSlots = ROLE_DEFAULTS[role] ?? ROLE_DEFAULTS.pm;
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
