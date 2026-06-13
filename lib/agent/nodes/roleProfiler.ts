/**
 * Node 1: roleProfiler
 *
 * Reads connector tokens from Supabase (or env var fallback),
 * then calls connectors in parallel to build an IntentProfile.
 *
 * PM path:  ClickUp → task count, sprint progress
 * Designer: Figma → file count, unread comments; Zeplin → handoff status
 *
 * Uses Promise.allSettled — one failing connector never crashes the run.
 */

import type { AgentState } from "@/lib/agent/graph";
import { createAdminClient } from "@/lib/supabase/server";
import {
  getFigmaRecentFiles,
  getFigmaAllUnresolvedComments,
  getFigmaDemoToken,
} from "@/lib/connectors/figma";
import {
  getZeplinHandoffStatusAll,
  getZeplinDemoToken,
} from "@/lib/connectors/zeplin";
import {
  getClickUpWorkspaceTasks,
  getClickUpSprintStatus,
  getClickUpDemoToken,
} from "@/lib/connectors/clickup";
import type { IntentProfile, MCPProvider, Role } from "@/types";

// ─── Token resolution ──────────────────────────────────────────────────────────

/**
 * Reads the user's MCP token from Supabase.
 * Falls back to env var demo token if not found.
 */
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
    const [tasksResult, sprintResult] = await Promise.allSettled([
      getClickUpWorkspaceTasks(clickupToken),
      getClickUpSprintStatus(clickupToken),
    ]);

    if (tasksResult.status === "fulfilled") {
      const tasks = tasksResult.value;
      contextSignals.totalTasks = tasks.length;
      contextSignals.blockedTasks = tasks.filter(
        (t) => t.status.toLowerCase().includes("block")
      ).length;
      contextSignals.urgentTasks = tasks.filter((t) => t.priority === 1).length;
      contextSignals.inProgressTasks = tasks.filter(
        (t) => t.status.toLowerCase() === "in progress"
      ).length;
    }

    if (sprintResult.status === "fulfilled" && sprintResult.value) {
      const sprint = sprintResult.value;
      contextSignals.sprintPercentComplete = sprint.percentComplete;
      contextSignals.sprintName = sprint.sprintName;
      contextSignals.sprintDueDate = sprint.dueDate;

      // Calculate days remaining
      const daysLeft = Math.ceil(
        (new Date(sprint.dueDate).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24)
      );
      contextSignals.sprintDaysRemaining = daysLeft;
    }
  }

  // Derive urgency level from signals
  const blocked = (contextSignals.blockedTasks as number) ?? 0;
  const daysLeft = (contextSignals.sprintDaysRemaining as number) ?? 7;
  const urgentTasks = (contextSignals.urgentTasks as number) ?? 0;

  let urgencyLevel: IntentProfile["urgencyLevel"] = 2;
  if (blocked > 3 || urgentTasks > 5) urgencyLevel = 4;
  else if (blocked > 0 || daysLeft < 2) urgencyLevel = 3;
  else if (daysLeft > 7 && urgentTasks === 0) urgencyLevel = 1;

  const focusMode: IntentProfile["focusMode"] =
    daysLeft < 2 ? "shipping" : blocked > 0 ? "monitoring" : "planning";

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

  if (figmaToken) {
    connectorCalls.push(
      Promise.allSettled([
        getFigmaRecentFiles(figmaToken),
        getFigmaAllUnresolvedComments(figmaToken),
      ]).then(([filesResult, commentsResult]) => {
        if (filesResult.status === "fulfilled") {
          contextSignals.recentFilesCount = filesResult.value.length;
        }
        if (commentsResult.status === "fulfilled") {
          contextSignals.unresolvedComments = commentsResult.value.length;
        }
      })
    );
  }

  if (zeplinToken) {
    connectorCalls.push(
      getZeplinHandoffStatusAll(zeplinToken)
        .then((handoff) => {
          if (handoff) {
            contextSignals.screensReadyForDev = handoff.readyForDev;
            contextSignals.screensInDev = handoff.inDev;
            contextSignals.screensImplemented = handoff.implemented;
          }
        })
        .catch(() => {
          // ignore
        })
    );
  }

  await Promise.allSettled(connectorCalls);

  // Derive urgency + focus from signals
  const pendingDev = (contextSignals.screensReadyForDev as number) ?? 0;
  const unresolved = (contextSignals.unresolvedComments as number) ?? 0;

  let urgencyLevel: IntentProfile["urgencyLevel"] = 2;
  if (pendingDev > 10 || unresolved > 20) urgencyLevel = 4;
  else if (pendingDev > 3 || unresolved > 5) urgencyLevel = 3;
  else if (pendingDev === 0 && unresolved === 0) urgencyLevel = 1;

  const focusMode: IntentProfile["focusMode"] =
    unresolved > 10 ? "reviewing" : pendingDev > 5 ? "shipping" : "planning";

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
