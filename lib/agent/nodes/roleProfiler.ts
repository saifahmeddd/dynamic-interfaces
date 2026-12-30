/**
 * Node 1: roleProfiler
 *
 * Reads connector tokens from Supabase (or env var fallback),
 * then calls connectors in parallel to build an IntentProfile.
 *
 * PM path:  ClickUp → task count, sprint progress, time tracking,
 *           blockers (named), tag distribution, project count, overdue
 * Designer: Figma → file count, unread comments, design tokens/variables,
 *           styles, components + Zeplin → handoff, colors, text styles,
 *           screen annotation counts
 *
 * Uses Promise.allSettled — one failing connector never crashes the run.
 */

import type { AgentState } from "@/lib/agent/graph";
import { resolveIntegrationToken } from "@/lib/connectors/integrations";
import {
  getFigmaRecentFiles,
  getFigmaAllUnresolvedComments,
  getFigmaAllDesignTokens,
  getFigmaDemoToken,
} from "@/lib/connectors/figma";
import {
  getZeplinHandoffStatusAll,
  getZeplinAllDesignTokens,
  getZeplinProjectScreens,
  getZeplinProjects,
  getZeplinDemoToken,
} from "@/lib/connectors/zeplin";
import {
  getClickUpWorkspaceTasks,
  getClickUpSprintStatus,
  getClickUpSpaces,
  getClickUpBlockerDetails,
  getClickUpDemoToken,
} from "@/lib/connectors/clickup";
import {
  getGitHubToken,
  getAssignedPRs,
  getReviewRequestedPRs,
} from "@/lib/connectors/github";
import {
  getLinearToken,
  getAssignedIssues,
  getBlockedIssues,
  getCycleVelocity,
} from "@/lib/connectors/linear";
import {
  getSentryToken,
  getUnresolvedIssues,
} from "@/lib/connectors/sentry";
import {
  getRenderToken,
  getEngineerRenderServices,
  getCTORenderSnapshot,
} from "@/lib/connectors/render";
import { getNotionToken, getOKRs } from "@/lib/connectors/notion";
import type { IntentProfile, Role } from "@/types";
import { DEMO_MODE } from "@/lib/demo/mode";
import { demoProfile } from "@/lib/demo/data";

// ─── PM context profiler ───────────────────────────────────────────────────────

async function buildPMIntentProfile(
  userId: string,
  workspaceId: string | null
): Promise<{ intentProfile: IntentProfile; tokens: Record<string, string | null> }> {
  const clickupToken = await resolveIntegrationToken(
    userId,
    "clickup",
    getClickUpDemoToken()
  );

  const contextSignals: Record<string, unknown> = {
    clickupConnected: Boolean(clickupToken),
    inAppConnected: false,
  };

  if (workspaceId) {
    try {
      const { createAdminClient } = await import("@/lib/supabase/server");
      const supabase = await createAdminClient();

      const [projectsRes, sprintsRes, epicsRes, tasksRes, pagesRes, notificationsRes] = await Promise.all([
        supabase.from("projects").select("id, name").eq("workspace_id", workspaceId),
        supabase.from("sprints").select("id").eq("workspace_id", workspaceId),
        supabase.from("epics").select("id, progress, status").eq("workspace_id", workspaceId),
        supabase.from("tasks").select("id, status, priority, due_date").eq("workspace_id", workspaceId),
        supabase.from("pages").select("id").eq("workspace_id", workspaceId),
        supabase.from("notifications").select("id").eq("workspace_id", workspaceId).eq("read", false)
      ]);

      contextSignals.inAppConnected = true;

      if (projectsRes.data) {
        contextSignals.inAppProjectsCount = projectsRes.data.length;
        contextSignals.inAppProjectNames = projectsRes.data.map((p: any) => p.name);
      }

      if (sprintsRes.data) {
        contextSignals.inAppSprintsCount = sprintsRes.data.length;
      }

      if (epicsRes.data) {
        contextSignals.inAppEpicsCount = epicsRes.data.length;
        const activeEpics = epicsRes.data.filter((epic: any) => epic.status !== "completed" && epic.status !== "cancelled");
        contextSignals.inAppActiveEpicsCount = activeEpics.length;
        contextSignals.inAppAvgEpicProgress = activeEpics.length > 0
          ? Math.round(activeEpics.reduce((sum: number, epic: any) => sum + (epic.progress ?? 0), 0) / activeEpics.length)
          : 0;
      }

      if (tasksRes.data) {
        const tasks = tasksRes.data;
        contextSignals.inAppTasksCount = tasks.length;
        contextSignals.inAppUrgentTasks = tasks.filter((t: any) => t.priority === "urgent").length;
        contextSignals.inAppHighPriorityTasks = tasks.filter((t: any) => t.priority === "high" || t.priority === "urgent").length;
        contextSignals.inAppInProgressTasks = tasks.filter((t: any) => t.status === "in_progress").length;
        contextSignals.inAppBlockedTasks = tasks.filter((t: any) => t.status === "blocked" || t.status === "waiting").length;

        const now = new Date().toISOString();
        contextSignals.inAppOverdueTasks = tasks.filter((t: any) => t.due_date && t.status !== "done" && t.status !== "cancelled" && t.due_date < now).length;
      }

      if (pagesRes.data) {
        contextSignals.inAppPagesCount = pagesRes.data.length;
      }

      if (notificationsRes.data) {
        contextSignals.inAppNotificationsCount = notificationsRes.data.length;
      }
    } catch (err) {
      console.warn("[roleProfiler] Failed to query inApp signals:", err);
    }
  }

  if (clickupToken) {
    const [tasksResult, sprintResult, spacesResult, blockersResult] =
      await Promise.allSettled([
        getClickUpWorkspaceTasks(clickupToken),
        getClickUpSprintStatus(clickupToken),
        getClickUpSpaces(clickupToken),
        getClickUpBlockerDetails(clickupToken),
      ]);

    // ── Tasks aggregate signals ─────────────────────────────────────────────
    if (tasksResult.status === "fulfilled") {
      const tasks = tasksResult.value;
      const now = Date.now();

      contextSignals.totalTasks = tasks.length;
      contextSignals.blockedTasks = tasks.filter(
        (t) => t.status.toLowerCase().includes("block") || t.status.toLowerCase().includes("wait")
      ).length;
      contextSignals.urgentTasks = tasks.filter((t) => t.priority === 1).length;
      contextSignals.highPriorityTaskCount = tasks.filter((t) => t.priority <= 2).length;
      contextSignals.inProgressTasks = tasks.filter(
        (t) => t.status.toLowerCase() === "in progress"
      ).length;

      // Overdue: tasks with a past dueDate that aren't done
      contextSignals.overdueTaskCount = tasks.filter((t) => {
        if (!t.dueDate) return false;
        const isDone = ["done", "complete", "closed"].includes(t.status.toLowerCase());
        return !isDone && new Date(t.dueDate).getTime() < now;
      }).length;

      // Time tracking
      const totalEstimateMs = tasks.reduce((s, t) => s + (t.timeEstimate ?? 0), 0);
      const totalSpentMs = tasks.reduce((s, t) => s + (t.timeSpent ?? 0), 0);
      contextSignals.sprintTimeEstimateHours = Math.round((totalEstimateMs / 3600000) * 10) / 10;
      contextSignals.sprintTimeSpentHours = Math.round((totalSpentMs / 3600000) * 10) / 10;
      contextSignals.sprintVelocityRatio = totalEstimateMs > 0
        ? Math.round((totalSpentMs / totalEstimateMs) * 100) / 100
        : 0;

      // Top tags (first 3 by frequency)
      const tagCounts: Record<string, number> = {};
      tasks.forEach((t) => t.tags?.forEach((tag) => {
        tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
      }));
      contextSignals.topTags = Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([tag, count]) => `${tag}(${count})`);
    }

    // ── Sprint signals ──────────────────────────────────────────────────────
    if (sprintResult.status === "fulfilled" && sprintResult.value) {
      const sprint = sprintResult.value;
      contextSignals.sprintPercentComplete = sprint.percentComplete;
      contextSignals.sprintName = sprint.sprintName;
      contextSignals.sprintDueDate = sprint.dueDate;

      const daysLeft = Math.ceil(
        (new Date(sprint.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      contextSignals.sprintDaysRemaining = daysLeft;
    }

    // ── Spaces / project count ──────────────────────────────────────────────
    if (spacesResult.status === "fulfilled") {
      contextSignals.projectCount = spacesResult.value.length;
    }

    // ── Blockers (named) — max 2 names for LLM budget ──────────────────────
    if (blockersResult.status === "fulfilled") {
      const blockers = blockersResult.value;
      contextSignals.activeBlockerCount = blockers.length;
      contextSignals.topBlockerNames = blockers.slice(0, 2).map((b) => b.name);
    }
  }

  // Derive urgency level from signals
  const blocked = (contextSignals.blockedTasks as number) ?? 0;
  const overdueCount = (contextSignals.overdueTaskCount as number) ?? 0;
  const daysLeft = (contextSignals.sprintDaysRemaining as number) ?? 7;
  const urgentTasks = (contextSignals.urgentTasks as number) ?? 0;
  const topBlockerNames = (contextSignals.topBlockerNames as string[]) ?? [];
  const velocityRatio = (contextSignals.sprintVelocityRatio as number) ?? 0;

  let urgencyLevel: IntentProfile["urgencyLevel"] = 2;
  if (overdueCount > 5 || (topBlockerNames.length > 0 && daysLeft < 3)) urgencyLevel = 5;
  else if (blocked > 3 || urgentTasks > 5 || overdueCount > 2) urgencyLevel = 4;
  else if (blocked > 0 || daysLeft < 2) urgencyLevel = 3;
  else if (daysLeft > 7 && urgentTasks === 0) urgencyLevel = 1;

  const focusMode: IntentProfile["focusMode"] =
    daysLeft < 2 ? "shipping"
    : blocked > 0 ? "monitoring"
    : velocityRatio < 0.3 && daysLeft < 5 ? "monitoring"
    : "planning";

  return {
    intentProfile: {
      role: "pm" as Role,
      focusMode,
      urgencyLevel,
      contextSignals,
      timestamp: Date.now(),
    },
    tokens: { clickup: clickupToken },
  };
}

// ─── Designer context profiler ─────────────────────────────────────────────────

async function buildDesignerIntentProfile(
  userId: string,
  workspaceId: string | null
): Promise<{
  intentProfile: IntentProfile;
  tokens: Record<string, string | null>;
}> {
  const [figmaToken, zeplinToken] = await Promise.all([
    resolveIntegrationToken(userId, "figma", getFigmaDemoToken()),
    resolveIntegrationToken(userId, "zeplin", getZeplinDemoToken()),
  ]);

  const contextSignals: Record<string, unknown> = {
    figmaConnected: Boolean(figmaToken),
    zeplinConnected: Boolean(zeplinToken),
  };
  void workspaceId;

  const connectorCalls: Promise<void>[] = [];

  // ── Figma signals ───────────────────────────────────────────────────────────
  if (figmaToken) {
    connectorCalls.push(
      Promise.allSettled([
        getFigmaRecentFiles(figmaToken),
        getFigmaAllUnresolvedComments(figmaToken),
        getFigmaAllDesignTokens(figmaToken),
      ]).then(([filesResult, commentsResult, tokensResult]) => {
        if (filesResult.status === "fulfilled") {
          const files = filesResult.value;
          contextSignals.recentFilesCount = files.length;
          // Top 2 file names for LLM context
          contextSignals.topFileNames = files
            .slice(0, 2)
            .map((f) => f.name);
        }
        if (commentsResult.status === "fulfilled") {
          contextSignals.unresolvedComments = commentsResult.value.length;
        }
        if (tokensResult.status === "fulfilled") {
          const tokens = tokensResult.value;
          contextSignals.designTokenCount = tokens.totalVariables;
          contextSignals.colorTokenCount = tokens.colorCount;
          contextSignals.textStyleCount = tokens.textStyleCount;
          contextSignals.componentCount = tokens.componentCount;
          contextSignals.staleComponentCount = tokens.staleComponentCount;
        }
      })
    );
  }

  // ── Zeplin signals ──────────────────────────────────────────────────────────
  if (zeplinToken) {
    connectorCalls.push(
      Promise.allSettled([
        getZeplinHandoffStatusAll(zeplinToken),
        getZeplinAllDesignTokens(zeplinToken),
        getZeplinProjects(zeplinToken),
      ]).then(async ([handoffResult, tokensResult, projectsResult]) => {
        if (handoffResult.status === "fulfilled" && handoffResult.value) {
          const handoff = handoffResult.value;
          contextSignals.screensReadyForDev = handoff.readyForDev;
          contextSignals.screensInDev = handoff.inDev;
          contextSignals.screensImplemented = handoff.implemented;
        }
        if (tokensResult.status === "fulfilled") {
          const tokens = tokensResult.value;
          contextSignals.zeplinColorCount = tokens.colorCount;
          contextSignals.zeplinTextStyleCount = tokens.textStyleCount;
          // First 2 project names for LLM
          contextSignals.activeProjectNames = tokens.projectNames.slice(0, 2);
        }
        if (projectsResult.status === "fulfilled" && zeplinToken) {
          const projects = projectsResult.value;
          if (projects.length > 0) {
            // Fetch screens from first project to count annotation-rich screens
            try {
              const screens = await getZeplinProjectScreens(projects[0].id, zeplinToken);
              const screensWithAnnotations = screens.filter((s) => s.noteCount > 0).length;
              const totalAnnotations = screens.reduce((s, sc) => s + sc.noteCount, 0);
              contextSignals.screensWithAnnotations = screensWithAnnotations;
              contextSignals.totalAnnotations = totalAnnotations;
            } catch {
              // ignore
            }
          }
        }
      }).catch(() => { /* ignore chain failures */ })
    );
  }

  await Promise.allSettled(connectorCalls);

  // Derive urgency + focus from signals
  const pendingDev = (contextSignals.screensReadyForDev as number) ?? 0;
  const unresolved = (contextSignals.unresolvedComments as number) ?? 0;
  const screensWithAnnotations = (contextSignals.screensWithAnnotations as number) ?? 0;
  const staleComponents = (contextSignals.staleComponentCount as number) ?? 0;

  let urgencyLevel: IntentProfile["urgencyLevel"] = 2;
  if (pendingDev > 10 || unresolved > 20) urgencyLevel = 4;
  else if (pendingDev > 3 || unresolved > 5 || staleComponents > 10) urgencyLevel = 3;
  else if (pendingDev === 0 && unresolved === 0) urgencyLevel = 1;

  const focusMode: IntentProfile["focusMode"] =
    unresolved > 10 ? "reviewing"
    : screensWithAnnotations > 3 ? "reviewing"
    : pendingDev > 5 ? "shipping"
    : "planning";

  return {
    intentProfile: {
      role: "designer" as Role,
      focusMode,
      urgencyLevel,
      contextSignals,
      timestamp: Date.now(),
    },
    tokens: { figma: figmaToken, zeplin: zeplinToken },
  };
}

// ─── Engineer context profiler ─────────────────────────────────────────────────

async function buildEngineerIntentProfile(_userId: string): Promise<{
  intentProfile: IntentProfile;
  tokens: Record<string, string | null>;
}> {
  const githubToken = getGitHubToken();
  const linearToken = getLinearToken();
  const sentryToken = getSentryToken();
  const renderToken = getRenderToken();

  const contextSignals: Record<string, unknown> = {
    githubConnected: Boolean(githubToken),
    linearConnected: Boolean(linearToken),
    sentryConnected: Boolean(sentryToken),
    renderConnected: Boolean(renderToken),
  };

  const calls: Promise<void>[] = [];

  if (githubToken) {
    calls.push(
      Promise.allSettled([
        getAssignedPRs(githubToken),
        getReviewRequestedPRs(githubToken),
      ]).then(([assignedResult, reviewResult]) => {
        if (assignedResult.status === "fulfilled") {
          contextSignals.openPRs = assignedResult.value.length;
        }
        if (reviewResult.status === "fulfilled") {
          contextSignals.reviewRequestedPRs = reviewResult.value.length;
        }
      })
    );
  }

  if (linearToken) {
    calls.push(
      Promise.allSettled([
        getAssignedIssues(linearToken),
        getBlockedIssues(linearToken),
      ]).then(([assignedResult, blockedResult]) => {
        if (assignedResult.status === "fulfilled") {
          contextSignals.assignedIssues = assignedResult.value.length;
          contextSignals.urgentIssues = assignedResult.value.filter(
            (i) => i.priority === "urgent"
          ).length;
        }
        if (blockedResult.status === "fulfilled") {
          contextSignals.blockedIssues = blockedResult.value.length;
        }
      })
    );
  }

  if (sentryToken) {
    calls.push(
      getUnresolvedIssues(sentryToken)
        .then((issues) => {
          contextSignals.unresolvedErrors = issues.length;
          contextSignals.fatalErrors = issues.filter((i) => i.level === "fatal").length;
        })
        .catch(() => {})
    );
  }

  if (renderToken) {
    calls.push(
      getEngineerRenderServices(renderToken)
        .then((services) => {
          contextSignals.renderServiceCount = services.length;
          contextSignals.renderFailedCount = services.filter(
            (s) =>
              s.status === "build_failed" ||
              s.status === "update_failed" ||
              s.status === "pre_deploy_failed"
          ).length;
          contextSignals.renderBuildingCount = services.filter(
            (s) =>
              s.status === "build_in_progress" ||
              s.status === "update_in_progress"
          ).length;
        })
        .catch(() => {})
    );
  }

  await Promise.allSettled(calls);

  const blocked = (contextSignals.blockedIssues as number) ?? 0;
  const fatal = (contextSignals.fatalErrors as number) ?? 0;
  const urgent = (contextSignals.urgentIssues as number) ?? 0;
  const reviewPRs = (contextSignals.reviewRequestedPRs as number) ?? 0;
  const renderFailed = (contextSignals.renderFailedCount as number) ?? 0;

  let urgencyLevel: IntentProfile["urgencyLevel"] = 2;
  if (fatal > 0 || blocked > 3 || renderFailed > 0) urgencyLevel = 4;
  else if (blocked > 0 || urgent > 2 || reviewPRs > 5) urgencyLevel = 3;
  else if (blocked === 0 && fatal === 0 && urgent === 0 && renderFailed === 0) urgencyLevel = 1;

  const focusMode: IntentProfile["focusMode"] =
    fatal > 0 || renderFailed > 0 ? "monitoring"
    : blocked > 0 ? "monitoring"
    : reviewPRs > 3 ? "reviewing"
    : "planning";

  return {
    intentProfile: {
      role: "engineer" as Role,
      focusMode,
      urgencyLevel,
      contextSignals,
      timestamp: Date.now(),
    },
    tokens: {
      github: githubToken,
      linear: linearToken,
      sentry: sentryToken,
      render: renderToken,
    },
  };
}

// ─── CTO context profiler ──────────────────────────────────────────────────────

async function buildCTOIntentProfile(_userId: string): Promise<{
  intentProfile: IntentProfile;
  tokens: Record<string, string | null>;
}> {
  const githubToken = getGitHubToken();
  const linearToken = getLinearToken();
  const sentryToken = getSentryToken();
  const renderToken = getRenderToken();
  const notionToken = getNotionToken();

  const contextSignals: Record<string, unknown> = {
    githubConnected: Boolean(githubToken),
    linearConnected: Boolean(linearToken),
    sentryConnected: Boolean(sentryToken),
    renderConnected: Boolean(renderToken),
    notionConnected: Boolean(notionToken),
  };

  const calls: Promise<void>[] = [];

  if (linearToken) {
    calls.push(
      Promise.allSettled([
        getCycleVelocity(linearToken),
        getBlockedIssues(linearToken),
      ]).then(([velocityResult, blockedResult]) => {
        if (velocityResult.status === "fulfilled" && velocityResult.value.length > 1) {
          const pts = velocityResult.value.map((v) => v.points);
          const recent = pts.slice(-2);
          contextSignals.velocityTrend = recent.length === 2 ? recent[1] - recent[0] : 0;
          contextSignals.avgVelocity = Math.round(pts.reduce((s, p) => s + p, 0) / pts.length);
        }
        if (blockedResult.status === "fulfilled") {
          contextSignals.teamBlockers = blockedResult.value.length;
        }
      })
    );
  }

  if (sentryToken) {
    calls.push(
      getUnresolvedIssues(sentryToken)
        .then((issues) => {
          contextSignals.productionErrors = issues.length;
          contextSignals.fatalErrors = issues.filter((i) => i.level === "fatal").length;
        })
        .catch(() => {})
    );
  }

  if (renderToken) {
    calls.push(
      getCTORenderSnapshot(renderToken)
        .then((snapshot) => {
          contextSignals.renderTotalServices = snapshot.totalServices;
          contextSignals.renderLiveCount = snapshot.liveCount;
          contextSignals.renderFailedCount = snapshot.failedCount;
          contextSignals.renderBuildingCount = snapshot.buildingCount;
        })
        .catch(() => {})
    );
  }

  if (notionToken) {
    calls.push(
      getOKRs(notionToken)
        .then((okrs) => {
          contextSignals.okrCount = okrs.length;
          contextSignals.okrsAtRisk = okrs.filter((o) => o.status === "At Risk").length;
        })
        .catch(() => {})
    );
  }

  await Promise.allSettled(calls);

  const fatal = (contextSignals.fatalErrors as number) ?? 0;
  const blockers = (contextSignals.teamBlockers as number) ?? 0;
  const velocityTrend = (contextSignals.velocityTrend as number) ?? 0;
  const renderFailed = (contextSignals.renderFailedCount as number) ?? 0;

  let urgencyLevel: IntentProfile["urgencyLevel"] = 2;
  if (fatal > 0 || blockers > 5 || renderFailed > 0) urgencyLevel = 4;
  else if (blockers > 2 || velocityTrend < -10) urgencyLevel = 3;
  else if (velocityTrend > 5 && fatal === 0 && blockers === 0 && renderFailed === 0) urgencyLevel = 1;

  const focusMode: IntentProfile["focusMode"] =
    fatal > 0 || renderFailed > 0 ? "monitoring"
    : blockers > 3 ? "monitoring"
    : velocityTrend < -5 ? "planning"
    : "reviewing";

  return {
    intentProfile: {
      role: "cto" as Role,
      focusMode,
      urgencyLevel,
      contextSignals,
      timestamp: Date.now(),
    },
    tokens: {
      github: githubToken,
      linear: linearToken,
      sentry: sentryToken,
      render: renderToken,
      notion: notionToken,
    },
  };
}

// ─── Signal-aware thinking message builders ────────────────────────────────────

function buildEngineerThinkingMessage(signals: Record<string, unknown>): string {
  const parts: string[] = [];
  const prs = (signals.openPRs as number) ?? 0;
  const reviews = (signals.reviewRequestedPRs as number) ?? 0;
  const blocked = (signals.blockedIssues as number) ?? 0;
  const fatal = (signals.fatalErrors as number) ?? 0;
  const renderFailed = (signals.renderFailedCount as number) ?? 0;

  if (fatal > 0) parts.push(`${fatal} fatal error${fatal !== 1 ? "s" : ""} in production`);
  if (renderFailed > 0) parts.push(`${renderFailed} service${renderFailed !== 1 ? "s" : ""} failing`);
  if (blocked > 0) parts.push(`${blocked} blocked issue${blocked !== 1 ? "s" : ""}`);
  if (reviews > 0) parts.push(`${reviews} review${reviews !== 1 ? "s" : ""} requested`);
  if (prs > 0 && parts.length < 2) parts.push(`${prs} open PR${prs !== 1 ? "s" : ""}`);

  if (parts.length === 0) return "Workspace clear — planning your layout...";
  return `Detected: ${parts.slice(0, 3).join(", ")} — prioritizing accordingly...`;
}

function buildCTOThinkingMessage(signals: Record<string, unknown>): string {
  const parts: string[] = [];
  const fatal = (signals.fatalErrors as number) ?? 0;
  const blockers = (signals.teamBlockers as number) ?? 0;
  const velocityTrend = (signals.velocityTrend as number) ?? 0;
  const renderFailed = (signals.renderFailedCount as number) ?? 0;
  const okrsAtRisk = (signals.okrsAtRisk as number) ?? 0;

  if (fatal > 0) parts.push(`${fatal} fatal production error${fatal !== 1 ? "s" : ""}`);
  if (renderFailed > 0) parts.push(`${renderFailed} infra service${renderFailed !== 1 ? "s" : ""} down`);
  if (blockers > 0) parts.push(`${blockers} team blocker${blockers !== 1 ? "s" : ""}`);
  if (okrsAtRisk > 0) parts.push(`${okrsAtRisk} OKR${okrsAtRisk !== 1 ? "s" : ""} at risk`);
  if (velocityTrend < -5 && parts.length < 3) parts.push("velocity declining");

  if (parts.length === 0) return "All systems nominal — composing executive view...";
  return `Detected: ${parts.slice(0, 3).join(", ")} — assembling leadership view...`;
}

// ─── Node export ───────────────────────────────────────────────────────────────

export async function roleProfilerNode(
  state: AgentState
): Promise<Partial<AgentState>> {
  // Capture user-provided context signals from the initial intentProfile so they
  // survive the profiler rebuilding intentProfile from live connector data.
  const priorSignals = state.intentProfile?.contextSignals ?? {};
  const preservedKeys = ["userPrompt", "currentLayout", "pinnedPrimitives", "dismissedPrimitives"] as const;
  const preserved: Record<string, unknown> = {};
  for (const key of preservedKeys) {
    if (priorSignals[key] !== undefined) preserved[key] = priorSignals[key];
  }

  const mergePreserved = (profile: IntentProfile): IntentProfile => ({
    ...profile,
    contextSignals: { ...profile.contextSignals, ...preserved },
  });

  state.streamWriter?.({
    type: "AGENT_THINKING",
    message: "Analyzing your workspace...",
  });

  const { role, userId } = state;

  const emitProfileSignals = (intentProfile: IntentProfile) => {
    // Emit the intentProfile so the client can show urgency indicators during assembly
    state.streamWriter?.({ type: "STATE_DELTA", key: "intentProfile", value: intentProfile });

    // Role-specific signal narration
    if (role === "engineer") {
      state.streamWriter?.({
        type: "AGENT_THINKING",
        message: buildEngineerThinkingMessage(intentProfile.contextSignals),
      });
    } else if (role === "cto") {
      state.streamWriter?.({
        type: "AGENT_THINKING",
        message: buildCTOThinkingMessage(intentProfile.contextSignals),
      });
    }
  };

  if (DEMO_MODE) {
    const intentProfile = demoProfile(role);
    if (role === "engineer" || role === "cto") emitProfileSignals(intentProfile);
    return { intentProfile: mergePreserved(intentProfile), tokens: {} };
  }

  try {
    if (role === "pm") {
      const { intentProfile, tokens } = await buildPMIntentProfile(userId, state.workspaceId);
      return { intentProfile: mergePreserved(intentProfile), tokens };
    }

    if (role === "designer") {
      const { intentProfile, tokens } = await buildDesignerIntentProfile(userId, state.workspaceId);
      return { intentProfile: mergePreserved(intentProfile), tokens };
    }

    if (role === "engineer") {
      const { intentProfile, tokens } = await buildEngineerIntentProfile(userId);
      emitProfileSignals(intentProfile);
      return { intentProfile: mergePreserved(intentProfile), tokens };
    }

    if (role === "cto") {
      const { intentProfile, tokens } = await buildCTOIntentProfile(userId);
      emitProfileSignals(intentProfile);
      return { intentProfile: mergePreserved(intentProfile), tokens };
    }

    return {
      intentProfile: mergePreserved({
        role,
        focusMode: "planning",
        urgencyLevel: 2,
        contextSignals: {},
        timestamp: Date.now(),
      }),
      tokens: {},
    };
  } catch {
    return {
      intentProfile: mergePreserved({
        role,
        focusMode: "planning",
        urgencyLevel: 2,
        contextSignals: {},
        timestamp: Date.now(),
      }),
      tokens: {},
    };
  }
}
