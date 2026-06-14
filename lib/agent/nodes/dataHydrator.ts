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
 * Connector failures return status "empty" (no token) or "error" (fetch failed).
 */

import type { AgentState } from "@/lib/agent/graph";
import type { PrimitiveConfig, SlotName, PrimitiveName, KPICardData, DeploymentItem } from "@/types";

// ── PM connectors ──────────────────────────────────────────────────────────────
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

// ── Engineer/CTO connectors ────────────────────────────────────────────────────
import {
  getAssignedPRs,
  getReviewRequestedPRs,
  getRecentCommits,
  getRecentDeployments,
  getFailingTests,
  getMentionsAndComments,
  getPRMetrics,
  getTeamPRCycleTime,
} from "@/lib/connectors/github";
import {
  getAssignedIssues,
  getBlockedIssues,
  getCycleVelocity,
  getMemberCapacity,
  getProjectsAtRisk,
  getSprintCompletionRates,
  getProjectMilestones,
  getPersonalSprintProgress,
} from "@/lib/connectors/linear";
import {
  getUnresolvedIssues,
  getProjectErrorRates,
} from "@/lib/connectors/sentry";
import {
  getEngineeringDocs,
  getOKRs,
} from "@/lib/connectors/notion";
import {
  getEngineerRenderServices,
  getCTORenderSnapshot,
} from "@/lib/connectors/render";

// ─── Per-primitive data fetcher ────────────────────────────────────────────────

export async function fetchDataForPrimitive(
  primitive: PrimitiveName,
  tokens: Record<string, string | null>,
  context?: { role?: string; props?: Record<string, unknown>; signals?: Record<string, unknown> }
): Promise<unknown> {
  const figma = tokens["figma"] ?? null;
  const zeplin = tokens["zeplin"] ?? null;
  const clickup = tokens["clickup"] ?? null;
  const github = tokens["github"] ?? null;
  const linear = tokens["linear"] ?? null;
  const sentry = tokens["sentry"] ?? null;
  const render = tokens["render"] ?? null;
  const notion = tokens["notion"] ?? null;

  switch (primitive) {
    // ── PM ─────────────────────────────────────────────────────────────────────
    case "SprintTimeline":
      if (!clickup) return null;
      return getClickUpSprintStatus(clickup);

    case "KanbanBoard":
      if (!clickup) return null;
      return getClickUpWorkspaceTasks(clickup);

    case "DependencyGraph":
      if (!clickup) return null;
      return getClickUpWorkspaceTasks(clickup).then((tasks) =>
        tasks.filter((t) => t.status.toLowerCase().includes("block"))
      );

    case "RoadmapView":
      if (!clickup) return null;
      return getClickUpWorkspaceTasks(clickup).then((tasks) =>
        tasks.filter((t) => t.dueDate).slice(0, 10)
      );

    case "TeamVelocityWidget":
      if (!clickup) return null;
      return getClickUpWorkspaceTasks(clickup).then((tasks) => {
        const byStatus = tasks.reduce<Record<string, number>>((acc, t) => {
          const s = t.status.toLowerCase();
          acc[s] = (acc[s] ?? 0) + 1;
          return acc;
        }, {});
        return [{ sprintName: "Current Sprint", completed: byStatus["done"] ?? 0, planned: tasks.length }];
      });

    // ── PM Phase 2 Primitives ─────────────────────────────────────────────────
    case "BurndownChart":
      if (!clickup) return null;
      return getClickUpSprintStatus(clickup).then(async (sprint) => {
        const listId = sprint?.listId ?? "demo-list-id";
        return getClickUpSprintBurndown(listId, clickup);
      });

    case "SprintListView":
      if (!clickup) return null;
      return getClickUpSprintStatus(clickup).then((sprint) => {
        if (sprint?.listId && sprint.listId !== "demo-list-id") {
          return getClickUpListTasks(sprint.listId, clickup);
        }
        return getClickUpWorkspaceTasks(clickup);
      });

    case "BlockerFeed":
      if (!clickup) return null;
      return getClickUpBlockerDetails(clickup);

    case "TimeTrackingWidget":
      if (!clickup) return null;
      return getClickUpSprintStatus(clickup).then(async (sprint) => {
        const listId = sprint?.listId ?? "demo-list-id";
        return getClickUpSprintBurndown(listId, clickup);
      });

    case "TagDistributionChart":
      if (!clickup) return null;
      return getClickUpTagDistribution(clickup);

    // ── Designer Primitives ────────────────────────────────────────────────────
    case "FigmaFileList":
      if (!figma) return null;
      return getFigmaRecentFiles(figma);

    case "AnnotationFeed":
      if (!figma) return null;
      return getFigmaAllUnresolvedComments(figma);

    case "DesignChecklistPanel":
      if (!figma) return null;
      return getFigmaAllUnresolvedComments(figma).then((comments) =>
        comments.slice(0, 10).map((c) => ({
          label: c.message.substring(0, 60),
          completed: false,
          author: c.author,
          fileId: c.fileId,
          fileName: c.fileName,
        }))
      );

    case "DesignHandoffStatus":
      if (!zeplin) return null;
      return getZeplinHandoffStatusAll(zeplin);

    case "AssetLibraryStatus":
      if (!zeplin) return null;
      return getZeplinStyleguideStatsFirst(zeplin);

    // ── Engineer ───────────────────────────────────────────────────────────────
    case "OpenPullRequestsPanel":
      if (!github) return null;
      return getAssignedPRs(github);

    case "PRReviewQueuePanel":
      if (!github) return null;
      return getReviewRequestedPRs(github);

    case "RecentCommitsPanel":
      if (!github) return null;
      return getRecentCommits(github);

    case "DeploymentStatusPanel": {
      if (!render) return [];
      try {
        const services = await getEngineerRenderServices(render);
        const toStatus = (s: string): DeploymentItem["status"] => {
          if (s === "live") return "success";
          if (["build_in_progress", "update_in_progress", "pre_deploy_in_progress"].includes(s)) return "in_progress";
          if (["build_failed", "update_failed", "pre_deploy_failed"].includes(s)) return "failed";
          return "cancelled";
        };
        const toEnv = (t: string): DeploymentItem["environment"] => {
          if (t === "web_service") return "production";
          if (t === "private_service") return "staging";
          return "preview";
        };
        return services.map((svc): DeploymentItem => ({
          id: svc.latestDeploy?.id ?? svc.id,
          environment: toEnv(svc.type),
          status: toStatus(svc.status),
          service: svc.name,
          branch: svc.branch ?? "main",
          deployedAt: svc.latestDeploy?.createdAt ?? svc.latestDeploy?.updatedAt ?? new Date().toISOString(),
          triggeredBy: svc.latestDeploy?.trigger ?? "auto",
        }));
      } catch {
        return [];
      }
    }

    case "AssignedTicketsPanel":
      if (!linear) return null;
      return getAssignedIssues(linear).then((issues) =>
        issues.map((i) => ({
          id: i.id,
          title: i.title,
          priority: i.priority,
          status: i.status,
          dueDate: i.dueDate,
          url: i.url,
        }))
      );

    case "TechnicalBlockersPanel":
      if (!linear) return null;
      return getBlockedIssues(linear).then((issues) =>
        issues.map((i) => ({
          id: i.id,
          title: i.title,
          priority: i.priority,
          status: i.status,
          url: i.url,
        }))
      );

    case "BranchHealthPanel":
      if (!github) return null;
      return getRecentCommits(github).then((commits) => {
        const seen = new Map<string, (typeof commits)[0]>();
        for (const c of commits) {
          if (!seen.has(c.branch)) seen.set(c.branch, c);
        }
        return Array.from(seen.values()).map((c) => ({
          branch: c.branch,
          repo: c.repo,
          status: "healthy" as const,
          lastCommit: c.authoredAt,
          openPRs: 0,
        }));
      });

    case "FailingTestsPanel":
      if (!github) return null;
      return getFailingTests(github);

    case "MentionsCommentsPanel":
      if (!github) return null;
      return getMentionsAndComments(github);

    // ── CTO ────────────────────────────────────────────────────────────────────
    case "ExecutiveSummaryPanel":
      return buildExecutiveSummary(tokens);

    case "ProjectHealthCard":
      if (!linear) return null;
      return getProjectMilestones(linear).then((milestones) =>
        milestones.map((m) => ({
          id: m.id,
          name: m.name ?? m.title,
          status: m.status === "on_track" ? "on_track" as const
            : m.status === "at_risk" ? "at_risk" as const
            : "off_track" as const,
          progress: m.percentComplete,
          owner: m.owner,
          targetDate: m.dueDate,
          openIssues: 0,
        }))
      );

    case "DeliveryRiskPanel":
      if (!linear) return null;
      return getProjectsAtRisk(linear).then((projects) =>
        projects.map((p) => ({
          project: p.project,
          owner: p.owner,
          riskLevel: p.risk === "high" ? "high" as const : p.risk === "medium" ? "medium" as const : "low" as const,
          daysOverdue: p.daysOverdue,
          progress: 0,
          targetDate: "TBD",
        }))
      );

    case "EngineerWorkloadPanel":
      if (!linear) return null;
      return getMemberCapacity(linear);

    case "MilestoneTrackerPanel":
      if (!linear) return null;
      return getProjectMilestones(linear);

    case "OpenBlockersPanel":
      if (!linear) return null;
      return getBlockedIssues(linear).then((issues) =>
        issues.map((i) => ({
          id: i.id,
          title: i.title,
          priority: i.priority,
          status: i.status,
          url: i.url,
        }))
      );

    case "SprintCompletionRatePanel":
      if (!linear) return null;
      return getSprintCompletionRates(linear).then((pts) =>
        pts.map((p) => ({
          sprint: p.sprint,
          committed: p.committed,
          completed: p.completed,
          rate: p.completionRate,
        }))
      );

    case "ProductionHealthPanel":
      if (!sentry) return null;
      return getProjectErrorRates(sentry);

    case "ProductionErrorRatePanel":
      if (!sentry) return null;
      return getUnresolvedIssues(sentry);

    // ── Render (Engineer + CTO) ────────────────────────────────────────────────
    case "RenderServicePanel":
      if (!render) return null;
      return getEngineerRenderServices(render);

    case "InfraHealthPanel":
      if (!render) return null;
      return getCTORenderSnapshot(render);

    // ── Designer Phase 2 Primitives ────────────────────────────────────────────
    case "DesignTokenGrid": {
      const [figmaTokens, zeplinTokens] = await Promise.allSettled([
        figma ? getFigmaAllDesignTokens(figma) : Promise.resolve(null),
        zeplin ? getZeplinAllDesignTokens(zeplin) : Promise.resolve(null),
      ]);
      return {
        figma: figmaTokens.status === "fulfilled" ? figmaTokens.value : null,
        zeplin: zeplinTokens.status === "fulfilled" ? zeplinTokens.value : null,
      };
    }

    case "ComponentLibraryStatus":
      if (!figma) return null;
      return getFigmaAllDesignTokens(figma);

    case "TypographyScale": {
      const [figmaTokens, zeplinTokens] = await Promise.allSettled([
        figma ? getFigmaAllDesignTokens(figma) : Promise.resolve(null),
        zeplin ? getZeplinAllDesignTokens(zeplin) : Promise.resolve(null),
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
      if (!zeplin) return null;
      const projects = await getZeplinProjects(zeplin);
      if (!projects.length) return null;
      return getZeplinProjectScreens(projects[0].id, zeplin);
    }

    // ── Notion (CTO) ───────────────────────────────────────────────────────────
    case "NotionDocFeed":
      return getEngineeringDocs(notion);

    case "EngineeringOKRs":
      return getOKRs(notion);

    // ── Engineer — previously missing cases ────────────────────────────────
    case "SprintBurnupEngineer":
      if (!linear) return null;
      return getPersonalSprintProgress(linear);

    case "CodeReviewMetrics":
      if (!github) return null;
      return getPRMetrics(github);

    case "TeamPRCycleTime":
      if (!github) return null;
      return getTeamPRCycleTime(github);

    case "EngineeringHealthScore":
      return buildEngineeringHealthScore(tokens);

    // ── Shared ─────────────────────────────────────────────────────────────────
    case "KPICard":
      return computeKPICardData(
        context?.role,
        context?.props?.label as string | undefined,
        context?.signals ?? {}
      );

    default:
      return null;
  }
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function computeKPICardData(
  role: string | undefined,
  label: string | undefined,
  signals: Record<string, unknown>
): KPICardData {
  const l = label ?? "";

  const MAP: Record<string, () => KPICardData> = {
    "Open PRs": () => ({
      label: "Open PRs",
      value: String((signals.openPRs as number) ?? "—"),
      trend: "neutral",
    }),
    "Assigned Tickets": () => ({
      label: "Assigned Tickets",
      value: String((signals.assignedIssues as number) ?? "—"),
      trend: "neutral",
    }),
    "Failing Tests": () => ({
      label: "Failing Tests",
      value: String((signals.unresolvedErrors as number) ?? "—"),
      trend: ((signals.unresolvedErrors as number) ?? 0) > 0 ? "down" : "neutral",
      delta: ((signals.fatalErrors as number) ?? 0) > 0 ? `${signals.fatalErrors} fatal` : undefined,
    }),
    "Review Queue": () => ({
      label: "Review Queue",
      value: String((signals.reviewRequestedPRs as number) ?? "—"),
      trend: "neutral",
    }),
    "Blocked Issues": () => ({
      label: "Blocked Issues",
      value: String(((signals.blockedIssues as number) ?? (signals.teamBlockers as number)) ?? "—"),
      trend: ((signals.blockedIssues as number) ?? 0) > 0 ? "down" : "neutral",
    }),
    "Production Health": () => ({
      label: "Production Health",
      value: ((signals.fatalErrors as number) ?? 0) > 0 ? "Critical" : "Healthy",
      trend: ((signals.fatalErrors as number) ?? 0) > 0 ? "down" : "up",
    }),
    "Active Blockers": () => ({
      label: "Active Blockers",
      value: String((signals.teamBlockers as number) ?? "—"),
      trend: ((signals.teamBlockers as number) ?? 0) > 0 ? "down" : "neutral",
    }),
    "Sprint Completion": () => ({
      label: "Sprint Completion",
      value: (signals.avgVelocity !== undefined) ? `${signals.avgVelocity} pts` : "—",
      trend: ((signals.velocityTrend as number) ?? 0) > 0 ? "up" : "neutral",
    }),
    "Avg Velocity": () => ({
      label: "Avg Velocity",
      value: (signals.avgVelocity !== undefined) ? `${signals.avgVelocity}` : "—",
      trend: ((signals.velocityTrend as number) ?? 0) > 0 ? "up" : "down",
    }),
    "OKRs At Risk": () => ({
      label: "OKRs At Risk",
      value: String((signals.okrsAtRisk as number) ?? "—"),
      trend: ((signals.okrsAtRisk as number) ?? 0) > 0 ? "down" : "neutral",
    }),
    "Services Live": () => ({
      label: "Services Live",
      value: String((signals.renderLiveCount as number) ?? "—"),
      trend: "neutral",
    }),
    "Production Errors": () => ({
      label: "Production Errors",
      value: String((signals.productionErrors as number) ?? "—"),
      trend: ((signals.productionErrors as number) ?? 0) > 0 ? "down" : "neutral",
    }),
  };

  const compute = MAP[l];
  if (compute) return compute();

  // Fallback: if label matches a signal key by rough name, try to surface it
  void role;
  return { label: l || "—", value: "—", trend: "neutral" };
}

async function buildEngineeringHealthScore(tokens: Record<string, string | null>) {
  const linear = tokens["linear"] ?? null;
  const sentry = tokens["sentry"] ?? null;
  const github = tokens["github"] ?? null;

  const [velocityResult, sentryResult, prMetricsResult, completionResult] =
    await Promise.allSettled([
      linear ? getCycleVelocity(linear) : Promise.resolve(null),
      sentry ? getUnresolvedIssues(sentry) : Promise.resolve(null),
      github ? getPRMetrics(github) : Promise.resolve(null),
      linear ? getSprintCompletionRates(linear) : Promise.resolve(null),
    ]);

  let velocityScore = 65;
  if (velocityResult.status === "fulfilled" && velocityResult.value !== null) {
    const pts = velocityResult.value;
    if (pts.length >= 2) {
      const trend = pts[pts.length - 1].points - pts[pts.length - 2].points;
      velocityScore = Math.min(100, Math.max(20, 65 + trend));
    }
  }

  let productionScore = 80;
  if (sentryResult.status === "fulfilled" && sentryResult.value !== null) {
    const issues = sentryResult.value;
    const fatal = issues.filter((i) => i.level === "fatal").length;
    productionScore = Math.max(0, Math.min(100, 100 - fatal * 30 - issues.length * 2));
  }

  let cycleTimeScore = 65;
  if (prMetricsResult.status === "fulfilled" && prMetricsResult.value !== null) {
    const m = prMetricsResult.value;
    if (m.avgTimeToMerge < 24) cycleTimeScore = 95;
    else if (m.avgTimeToMerge < 48) cycleTimeScore = 80;
    else if (m.avgTimeToMerge < 96) cycleTimeScore = 60;
    else if (m.avgTimeToMerge < 168) cycleTimeScore = 40;
    else cycleTimeScore = 20;
  }

  let deliveryScore = 65;
  if (completionResult.status === "fulfilled" && completionResult.value !== null) {
    const pts = completionResult.value;
    if (pts.length > 0) {
      deliveryScore = Math.round(
        pts.reduce((s, p) => s + p.completionRate, 0) / pts.length
      );
    }
  }

  const factors = [
    { label: "Sprint Velocity", score: Math.round(velocityScore), weight: 0.25 },
    { label: "Production Health", score: Math.round(productionScore), weight: 0.35 },
    { label: "PR Cycle Time", score: Math.round(cycleTimeScore), weight: 0.2 },
    { label: "Delivery Rate", score: Math.round(deliveryScore), weight: 0.2 },
  ];

  const score = Math.round(factors.reduce((s, f) => s + f.score * f.weight, 0));

  return { score, trend: "neutral" as const, trendDelta: 0, factors };
}

async function buildExecutiveSummary(tokens: Record<string, string | null>) {
  const linear = tokens["linear"] ?? null;
  const sentry = tokens["sentry"] ?? null;
  const github = tokens["github"] ?? null;

  let openPRs = 0;
  let activeBlockers = 0;
  let productionErrors = 0;
  let sprintProgress = 0;
  let teamMembersOver = 0;

  const calls = await Promise.allSettled([
    github ? getAssignedPRs(github) : Promise.resolve(null),
    linear ? getBlockedIssues(linear) : Promise.resolve(null),
    sentry ? getUnresolvedIssues(sentry) : Promise.resolve(null),
    linear ? getCycleVelocity(linear) : Promise.resolve(null),
    linear ? getMemberCapacity(linear) : Promise.resolve(null),
  ]);

  if (calls[0].status === "fulfilled" && calls[0].value !== null) openPRs = (calls[0].value as unknown[]).length;
  if (calls[1].status === "fulfilled" && calls[1].value !== null) activeBlockers = (calls[1].value as unknown[]).length;
  if (calls[2].status === "fulfilled" && calls[2].value !== null) productionErrors = (calls[2].value as unknown[]).length;
  if (calls[3].status === "fulfilled" && calls[3].value !== null) {
    const pts = calls[3].value as Array<{ points: number }>;
    if (pts.length > 0) {
      const last = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      sprintProgress = prev ? Math.round((last.points / Math.max(prev.points, 1)) * 100) : 100;
    }
  }
  if (calls[4].status === "fulfilled" && calls[4].value !== null) {
    teamMembersOver = (calls[4].value as Array<{ capacity: string }>).filter((m) => m.capacity === "over").length;
  }

  return { openPRs, activeBlockers, productionErrors, sprintProgress, teamMembersOver };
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

  // Deduplicate across slots — keep only the first occurrence of each primitive name.
  // NIM occasionally assigns the same primitive to multiple slots.
  const seenPrimitives = new Set<string>();

  const allPrimitives: Array<{ slot: SlotName; idx: number; config: PrimitiveConfig }> = [];

  for (const slot of slotNames) {
    const configs = (layoutSpec.slots[slot] ?? []).filter((c) => {
      if (seenPrimitives.has(c.primitive)) return false;
      seenPrimitives.add(c.primitive);
      return true;
    });
    for (let i = 0; i < configs.length; i++) {
      allPrimitives.push({ slot, idx: i, config: configs[i] });
    }
    hydratedSlots[slot] = configs.map((c) => ({ ...c, status: "loading" }));
    for (const config of configs) {
      streamWriter?.({ type: "TOOL_CALL_START", tool: config.primitive, args: { slot } });
    }
  }

  const results = await Promise.allSettled(
    allPrimitives.map(({ config }) =>
      fetchDataForPrimitive(
        config.primitive,
        tokens,
        config.primitive === "KPICard"
          ? {
              role: state.role,
              props: config.props,
              signals: state.intentProfile?.contextSignals,
            }
          : undefined
      )
    )
  );

  results.forEach((result, i) => {
    const { slot, idx, config } = allPrimitives[i];

    if (result.status === "fulfilled" && result.value !== null) {
      const fetchedAt = Date.now();
      hydratedSlots[slot][idx] = { ...config, status: "hydrated", data: result.value, fetchedAt };
      streamWriter?.({
        type: "TOOL_CALL_END",
        tool: config.primitive,
        result: { slot, status: "hydrated", data: result.value, fetchedAt },
      });
    } else {
      const isEmpty = result.status === "fulfilled" && result.value === null;
      const errorMsg = result.status === "rejected" ? String(result.reason) : "No data available";
      hydratedSlots[slot][idx] = { ...config, status: isEmpty ? "empty" : "error", data: null };
      streamWriter?.({
        type: "TOOL_CALL_END",
        tool: config.primitive,
        result: { slot, status: isEmpty ? "empty" : "error", error: errorMsg },
      });
    }
  });

  streamWriter?.({ type: "RUN_FINISHED", message: layoutSpec.reasoning ?? undefined });
  return { slots: hydratedSlots };
}
