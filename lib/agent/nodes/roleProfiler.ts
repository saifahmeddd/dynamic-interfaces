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
import { createAdminClient } from "@/lib/supabase/server";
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
import type { IntentProfile, MCPProvider, Role } from "@/types";

// ─── Token resolution ──────────────────────────────────────────────────────────

async function resolveToken(
  userId: string,
  provider: MCPProvider,
  demoFallback: string | null
): Promise<string | null> {
  try {
    let supabase: any;
    try {
      supabase = await createAdminClient();
    } catch {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;
      if (supabaseUrl && supabaseSecretKey) {
        const { createClient } = await import("@supabase/supabase-js");
        supabase = createClient(supabaseUrl, supabaseSecretKey);
      } else {
        return demoFallback;
      }
    }

    const { data, error } = await supabase
      .from("mcp_integrations")
      .select("access_token")
      .eq("user_id", userId)
      .eq("provider", provider)
      .maybeSingle();

    if (error || !data) return demoFallback;
    return (data as { access_token: string }).access_token;
  } catch (err) {
    console.warn(`[roleProfiler] resolveToken warning:`, err);
    return demoFallback;
  }
}

// ─── PM context profiler ───────────────────────────────────────────────────────

async function buildPMIntentProfile(
  userId: string
): Promise<{ intentProfile: IntentProfile; tokens: Record<string, string | null> }> {
  const clickupToken = await resolveToken(
    userId,
    "clickup",
    getClickUpDemoToken()
  );

  const contextSignals: Record<string, unknown> = {
    clickupConnected: Boolean(clickupToken),
  };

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

async function buildDesignerIntentProfile(userId: string): Promise<{
  intentProfile: IntentProfile;
  tokens: Record<string, string | null>;
}> {
  const [figmaToken, zeplinToken] = await Promise.all([
    resolveToken(userId, "figma", getFigmaDemoToken()),
    resolveToken(userId, "zeplin", getZeplinDemoToken()),
  ]);

  const contextSignals: Record<string, unknown> = {
    figmaConnected: Boolean(figmaToken),
    zeplinConnected: Boolean(zeplinToken),
  };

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

// ─── Node export ───────────────────────────────────────────────────────────────

export async function roleProfilerNode(
  state: AgentState
): Promise<Partial<AgentState>> {
  state.streamWriter?.({
    type: "AGENT_THINKING",
    message: "Analyzing your workspace...",
  });

  const { role, userId } = state;
  console.log(`[roleProfiler] Invoking role profiler node for role: ${role}, userId: ${userId}`);

  try {
    if (role === "pm") {
      const { intentProfile, tokens } = await buildPMIntentProfile(userId);
      console.log(`[roleProfiler] Resolved ClickUp token present: ${Boolean(tokens.clickup)}`);
      console.log(`[roleProfiler] Aggregated PM context signals:\n${JSON.stringify(intentProfile.contextSignals, null, 2)}`);
      console.log(`[roleProfiler] Derived states - focusMode: ${intentProfile.focusMode}, urgencyLevel: ${intentProfile.urgencyLevel}`);
      return { intentProfile, tokens };
    }

    if (role === "designer") {
      const { intentProfile, tokens } = await buildDesignerIntentProfile(userId);
      console.log(`[roleProfiler] Resolved tokens - Figma: ${Boolean(tokens.figma)}, Zeplin: ${Boolean(tokens.zeplin)}`);
      console.log(`[roleProfiler] Aggregated Designer context signals:\n${JSON.stringify(intentProfile.contextSignals, null, 2)}`);
      console.log(`[roleProfiler] Derived states - focusMode: ${intentProfile.focusMode}, urgencyLevel: ${intentProfile.urgencyLevel}`);
      return { intentProfile, tokens };
    }

    // Unknown role — return minimal profile
    console.warn(`[roleProfiler] Unknown role: ${role}. Returning minimal profile.`);
    return {
      intentProfile: {
        role,
        focusMode: "planning",
        urgencyLevel: 2,
        contextSignals: {},
        timestamp: Date.now(),
      },
      tokens: {},
    };
  } catch (err) {
    console.error("[roleProfiler] Unexpected error:", err);
    return {
      intentProfile: {
        role,
        focusMode: "planning",
        urgencyLevel: 2,
        contextSignals: { error: String(err) },
        timestamp: Date.now(),
      },
      tokens: {},
    };
  }
}
