/**
 * Node 3: dataHydrator
 *
 * Takes the LayoutSpec from layoutPlanner and fetches real data for
 * each primitive. Emits streaming events as data resolves.
 *
 * Event order per primitive:
 *   TOOL_CALL_START → (skeleton shown in UI)
 *   TOOL_CALL_END   → (real data shown)
 *
 * Uses Promise.allSettled — one failing primitive never blocks others.
 */

import type { AgentState } from "@/lib/agent/graph";
import type { PrimitiveConfig, SlotName, PrimitiveName } from "@/types";
import {
  getFigmaRecentFiles,
  getFigmaAllUnresolvedComments,
  getFigmaAllDesignTokens,
  getFigmaFileStyles,
} from "@/lib/connectors/figma";
import {
  getZeplinHandoffStatusAll,
  getZeplinStyleguideStatsFirst,
  getZeplinAllDesignTokens,
  getZeplinProjectScreens,
  getZeplinProjects,
} from "@/lib/connectors/zeplin";
import {
  getClickUpWorkspaceTasks,
  getClickUpSprintStatus,
  getClickUpListTasks,
  getClickUpBlockerDetails,
  getClickUpSprintBurndown,
  getClickUpTagDistribution,
} from "@/lib/connectors/clickup";

// ─── Per-primitive data fetcher ────────────────────────────────────────────────

async function fetchDataForPrimitive(
  primitive: PrimitiveName,
  tokens: Record<string, string | null>
): Promise<unknown> {
  const figmaToken = tokens["figma"] ?? null;
  const zeplinToken = tokens["zeplin"] ?? null;
  const clickupToken = tokens["clickup"] ?? null;

  switch (primitive) {
    // ── PM Primitives ──────────────────────────────────────────────────────────
    case "SprintTimeline":
      if (!clickupToken) return null;
      return getClickUpSprintStatus(clickupToken);

    case "KanbanBoard":
      if (!clickupToken) return null;
      return getClickUpWorkspaceTasks(clickupToken);

    case "DependencyGraph":
      if (!clickupToken) return null;
      return getClickUpWorkspaceTasks(clickupToken).then((tasks) =>
        tasks.filter((t) => t.status.toLowerCase().includes("block"))
      );

    case "RoadmapView":
      if (!clickupToken) return null;
      // Return milestone-like data from tasks
      return getClickUpWorkspaceTasks(clickupToken).then((tasks) =>
        tasks.filter((t) => t.dueDate).slice(0, 10)
      );

    case "TeamVelocityWidget":
      // Returns placeholder velocity data — real data from Linear (teammate's branch)
      return Array.from({ length: 6 }, (_, i) => ({
        sprintName: `Sprint ${i + 1}`,
        completed: Math.floor(Math.random() * 30) + 10,
        planned: 35,
      }));

    // ── PM Phase 2 Primitives ─────────────────────────────────────────────────
    case "BurndownChart":
      if (!clickupToken) return null;
      return getClickUpSprintStatus(clickupToken).then(async (sprint) => {
        const listId = sprint?.listId ?? "demo-list-id";
        return getClickUpSprintBurndown(listId, clickupToken);
      });

    case "SprintListView":
      if (!clickupToken) return null;
      return getClickUpSprintStatus(clickupToken).then((sprint) => {
        if (sprint?.listId && sprint.listId !== "demo-list-id") {
          return getClickUpListTasks(sprint.listId, clickupToken);
        }
        return getClickUpWorkspaceTasks(clickupToken);
      });

    case "BlockerFeed":
      if (!clickupToken) return null;
      return getClickUpBlockerDetails(clickupToken);

    case "TimeTrackingWidget":
      if (!clickupToken) return null;
      return getClickUpSprintStatus(clickupToken).then(async (sprint) => {
        const listId = sprint?.listId ?? "demo-list-id";
        return getClickUpSprintBurndown(listId, clickupToken);
      });

    case "TagDistributionChart":
      if (!clickupToken) return null;
      return getClickUpTagDistribution(clickupToken);

    // ── Designer Primitives ────────────────────────────────────────────────────
    case "FigmaFileList":
      if (!figmaToken) return null;
      return getFigmaRecentFiles(figmaToken);

    case "AnnotationFeed":
      if (!figmaToken) return null;
      return getFigmaAllUnresolvedComments(figmaToken);

    case "DesignChecklistPanel":
      if (!figmaToken) return null;
      return getFigmaAllUnresolvedComments(figmaToken).then((comments) =>
        comments.slice(0, 10).map((c) => ({
          label: c.message.substring(0, 60),
          completed: false,
          author: c.author,
          fileId: c.fileId,
          fileName: c.fileName,
        }))
      );

    case "DesignHandoffStatus":
      if (!zeplinToken) return null;
      return getZeplinHandoffStatusAll(zeplinToken);

    case "AssetLibraryStatus":
      if (!zeplinToken) return null;
      return getZeplinStyleguideStatsFirst(zeplinToken);

    // ── Designer Phase 2 Primitives ────────────────────────────────────────────
    case "DesignTokenGrid": {
      const [figmaTokens, zeplinTokens] = await Promise.allSettled([
        figmaToken ? getFigmaAllDesignTokens(figmaToken) : Promise.resolve(null),
        zeplinToken ? getZeplinAllDesignTokens(zeplinToken) : Promise.resolve(null),
      ]);
      return {
        figma: figmaTokens.status === "fulfilled" ? figmaTokens.value : null,
        zeplin: zeplinTokens.status === "fulfilled" ? zeplinTokens.value : null,
      };
    }

    case "ComponentLibraryStatus":
      if (!figmaToken) return null;
      return getFigmaAllDesignTokens(figmaToken);

    case "TypographyScale": {
      const [figmaTokens, zeplinTokens] = await Promise.allSettled([
        figmaToken ? getFigmaAllDesignTokens(figmaToken) : Promise.resolve(null),
        zeplinToken ? getZeplinAllDesignTokens(zeplinToken) : Promise.resolve(null),
      ]);
      return {
        figmaStyles: figmaTokens.status === "fulfilled" && figmaTokens.value
          ? figmaTokens.value.styles.filter((s: { styleType: string }) => s.styleType === "TEXT")
          : [],
        zeplinStyles: zeplinTokens.status === "fulfilled" && zeplinTokens.value
          ? zeplinTokens.value.textStyles
          : [],
      };
    }

    case "ZeplinScreenList": {
      if (!zeplinToken) return null;
      const projects = await getZeplinProjects(zeplinToken);
      if (!projects.length) return null;
      return getZeplinProjectScreens(projects[0].id, zeplinToken);
    }

    // ── Shared ─────────────────────────────────────────────────────────────────
    case "KPICard":
      // KPICard data is computed from the primitive's props (no separate fetch)
      return {};

    default:
      return null;
  }
}

// ─── Node export ───────────────────────────────────────────────────────────────

export async function dataHydratorNode(
  state: AgentState
): Promise<Partial<AgentState>> {
  const { layoutSpec, tokens, streamWriter } = state;

  if (!layoutSpec) {
    streamWriter?.({ type: "RUN_FINISHED" });
    return {};
  }

  const slotNames = Object.keys(layoutSpec.slots) as SlotName[];
  const hydratedSlots: Record<SlotName, PrimitiveConfig[]> = {
    "top-bar": [],
    "main-panel": [],
    "side-panel": [],
    "bottom-feed": [],
  };

  // Collect all primitives to hydrate (slot, index, config)
  const allPrimitives: Array<{
    slot: SlotName;
    idx: number;
    config: PrimitiveConfig;
  }> = [];

  for (const slot of slotNames) {
    const configs = layoutSpec.slots[slot] ?? [];
    for (let i = 0; i < configs.length; i++) {
      allPrimitives.push({ slot, idx: i, config: configs[i] });
    }

    // Initialize slot with loading states
    hydratedSlots[slot] = configs.map((c) => ({ ...c, status: "loading" }));

    // Emit TOOL_CALL_START for each primitive in slot
    for (const config of configs) {
      streamWriter?.({
        type: "TOOL_CALL_START",
        tool: config.primitive,
        args: { slot },
      });
    }
  }

  console.log(`[dataHydrator] Starting parallel hydration for ${allPrimitives.length} primitives...`);

  // Hydrate all primitives in parallel
  const results = await Promise.allSettled(
    allPrimitives.map(({ config }) => {
      console.log(`[dataHydrator] Fetching data for: ${config.primitive} (${config.status})`);
      return fetchDataForPrimitive(config.primitive, tokens);
    })
  );

  // Apply results + emit TOOL_CALL_END events
  results.forEach((result, i) => {
    const { slot, idx, config } = allPrimitives[i];

    if (result.status === "fulfilled" && result.value !== null) {
      console.log(`[dataHydrator] ✓ Hydrated ${config.primitive} in ${slot} successfully.`);
      hydratedSlots[slot][idx] = {
        ...config,
        status: "hydrated",
        data: result.value,
      };
      streamWriter?.({
        type: "TOOL_CALL_END",
        tool: config.primitive,
        result: { slot, status: "hydrated", data: result.value },
      });
    } else {
      const isNullResult =
        result.status === "fulfilled" && result.value === null;
      const errorMsg =
        result.status === "rejected"
          ? String(result.reason)
          : "No data available";

      console.warn(
        `[dataHydrator] ⚠ Failed to hydrate ${config.primitive} in ${slot}. Reason: ${
          isNullResult ? "Connector not connected (empty result)" : errorMsg
        }`
      );

      hydratedSlots[slot][idx] = {
        ...config,
        status: isNullResult ? "empty" : "error",
        data: null,
      };
      streamWriter?.({
        type: "TOOL_CALL_END",
        tool: config.primitive,
        result: { slot, status: isNullResult ? "empty" : "error", error: errorMsg },
      });
    }
  });

  console.log("[dataHydrator] Hydration completed. Emitting RUN_FINISHED.");
  streamWriter?.({ type: "RUN_FINISHED" });

  return { slots: hydratedSlots };
}
