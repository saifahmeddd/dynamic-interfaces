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
import { DEMO_MODE, isDemoPrimitive } from "@/lib/demo/mode";
import { demoData } from "@/lib/demo/data";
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
import {
  getAssignedPRs,
  getReviewRequestedPRs,
  getRecentCommits,
  getFailingTests,
  getMentionsAndComments,
  getPRMetrics,
  getTeamPRCycleTime,
} from "@/lib/connectors/github";
import {
  getAssignedIssues,
  getBlockedIssues,
  getMemberCapacity,
  getProjectMilestones,
  getProjectsAtRisk,
  getSprintCompletionRates,
  getPersonalSprintProgress,
  getCycleVelocity,
} from "@/lib/connectors/linear";
import {
  getUnresolvedIssues,
  getProjectErrorRates,
} from "@/lib/connectors/sentry";
import {
  getEngineerRenderServices,
  getCTORenderSnapshot,
  getRenderToken,
} from "@/lib/connectors/render";
import {
  getClickUpSprintBurndown,
  getClickUpListTasks,
  getClickUpBlockerDetails,
  getClickUpTagDistribution,
} from "@/lib/connectors/clickup";
import { getFigmaAllDesignTokens } from "@/lib/connectors/figma";
import {
  getZeplinAllDesignTokens,
  getZeplinProjects,
  getZeplinProjectScreens,
} from "@/lib/connectors/zeplin";
import { getEngineeringDocs, getOKRs } from "@/lib/connectors/notion";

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
  workspaceId: Annotation<string | null>(),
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
  apiKey: process.env.NVIDIA_NIM_API_KEY,
  configuration: { baseURL: "https://integrate.api.nvidia.com/v1" },
  model: process.env.NVIDIA_NIM_MODEL ?? "meta/llama-3.3-70b-instruct",
  temperature: 0,
  maxTokens: 256,
});

/**
 * Responder LLM — slightly warmer for natural replies.
 */
const responderLLM = new ChatOpenAI({
  apiKey: process.env.NVIDIA_NIM_API_KEY,
  configuration: { baseURL: "https://integrate.api.nvidia.com/v1" },
  model: process.env.NVIDIA_NIM_MODEL ?? "meta/llama-3.3-70b-instruct",
  temperature: 0.7,
  maxTokens: 512,
});

// ─── Helper: fetch data for a single primitive ────────────────────────────────

async function fetchDataForPrimitive(
  primitive: PrimitiveName,
  tokens: Record<string, string | null>,
  workspaceId?: string | null
): Promise<unknown> {
  if (DEMO_MODE && primitive !== "KPICard") return isDemoPrimitive(primitive) ? demoData(primitive) : null;
  const figma = tokens["figma"] ?? null;
  const zeplin = tokens["zeplin"] ?? null;
  const clickup = tokens["clickup"] ?? null;
  const github = tokens["github"] ?? null;
  const linear = tokens["linear"] ?? null;
  const sentry = tokens["sentry"] ?? null;
  const render = tokens["render"] ?? null;
  const notion = tokens["notion"] ?? null;

  switch (primitive) {
    // ── PM ───────────────────────────────────────────────────────────────────
    case "SprintTimeline":
      return clickup ? getClickUpSprintStatus(clickup) : null;
    case "KanbanBoard":
      return clickup ? getClickUpWorkspaceTasks(clickup) : null;
    case "DependencyGraph":
      return clickup
        ? getClickUpWorkspaceTasks(clickup).then((t) =>
            t.filter((task) => task.status.toLowerCase().includes("block"))
          )
        : null;
    case "RoadmapView":
      return clickup
        ? getClickUpWorkspaceTasks(clickup).then((t) =>
            t.filter((task) => task.dueDate).slice(0, 10)
          )
        : null;
    case "TeamVelocityWidget":
      return clickup
        ? getClickUpWorkspaceTasks(clickup).then((tasks) => {
            const done = tasks.filter((t) => t.status.toLowerCase() === "done").length;
            return [{ sprintName: "Current Sprint", completed: done, planned: tasks.length }];
          })
        : null;

    // ── PM Phase 2 ────────────────────────────────────────────────────────────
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
      return clickup ? getClickUpBlockerDetails(clickup) : null;
    case "TimeTrackingWidget":
      if (!clickup) return null;
      return getClickUpSprintStatus(clickup).then(async (sprint) => {
        const listId = sprint?.listId ?? "demo-list-id";
        return getClickUpSprintBurndown(listId, clickup);
      });
    case "TagDistributionChart":
      return clickup ? getClickUpTagDistribution(clickup) : null;

    // ── PM In-App PM new cases ───────────────────────────────────────────────
    case "InAppProjectOverview": {
      if (!workspaceId) return null;
      const { createAdminClient } = await import("@/lib/supabase/server");
      const supabase = await createAdminClient();
      let resolvedId = workspaceId;
      if (!workspaceId.includes("-")) {
        const { data } = await supabase.from("workspaces").select("id").eq("slug", workspaceId).maybeSingle();
        if (data) resolvedId = (data as { id: string }).id;
      }
      const { data: projects } = await supabase.from("projects").select("*").eq("workspace_id", resolvedId);
      return projects;
    }

    case "InAppEpicTracker": {
      if (!workspaceId) return null;
      const { createAdminClient } = await import("@/lib/supabase/server");
      const supabase = await createAdminClient();
      let resolvedId = workspaceId;
      if (!workspaceId.includes("-")) {
        const { data } = await supabase.from("workspaces").select("id").eq("slug", workspaceId).maybeSingle();
        if (data) resolvedId = (data as { id: string }).id;
      }
      const { data: epics } = await supabase.from("epics").select("*").eq("workspace_id", resolvedId);
      return epics;
    }

    case "InAppSprintPlanner": {
      if (!workspaceId) return null;
      const { createAdminClient } = await import("@/lib/supabase/server");
      const supabase = await createAdminClient();
      let resolvedId = workspaceId;
      if (!workspaceId.includes("-")) {
        const { data } = await supabase.from("workspaces").select("id").eq("slug", workspaceId).maybeSingle();
        if (data) resolvedId = (data as { id: string }).id;
      }
      const { data: sprints } = await supabase.from("sprints").select("*").eq("workspace_id", resolvedId);
      return sprints;
    }

    case "InAppTaskMetrics": {
      if (!workspaceId) return null;
      const { createAdminClient } = await import("@/lib/supabase/server");
      const supabase = await createAdminClient();
      let resolvedId = workspaceId;
      if (!workspaceId.includes("-")) {
        const { data } = await supabase.from("workspaces").select("id").eq("slug", workspaceId).maybeSingle();
        if (data) resolvedId = (data as { id: string }).id;
      }
      const { data: tasks } = await supabase.from("tasks").select("*").eq("workspace_id", resolvedId);
      return tasks;
    }

    case "InAppWikiTree": {
      if (!workspaceId) return null;
      const { createAdminClient } = await import("@/lib/supabase/server");
      const supabase = await createAdminClient();
      let resolvedId = workspaceId;
      if (!workspaceId.includes("-")) {
        const { data } = await supabase.from("workspaces").select("id").eq("slug", workspaceId).maybeSingle();
        if (data) resolvedId = (data as { id: string }).id;
      }
      const { data: pages } = await supabase.from("pages").select("*").eq("workspace_id", resolvedId);
      return pages;
    }

    case "InAppActivityFeed": {
      if (!workspaceId) return null;
      const { createAdminClient } = await import("@/lib/supabase/server");
      const supabase = await createAdminClient();
      let resolvedId = workspaceId;
      if (!workspaceId.includes("-")) {
        const { data } = await supabase.from("workspaces").select("id").eq("slug", workspaceId).maybeSingle();
        if (data) resolvedId = (data as { id: string }).id;
      }
      const { data: activities } = await supabase
        .from("task_activities")
        .select("*, tasks!inner(workspace_id, title)")
        .eq("tasks.workspace_id", resolvedId)
        .order("created_at", { ascending: false })
        .limit(20);
      return activities;
    }

    case "InAppCustomFieldsSummary": {
      if (!workspaceId) return null;
      const { createAdminClient } = await import("@/lib/supabase/server");
      const supabase = await createAdminClient();
      let resolvedId = workspaceId;
      if (!workspaceId.includes("-")) {
        const { data } = await supabase.from("workspaces").select("id").eq("slug", workspaceId).maybeSingle();
        if (data) resolvedId = (data as { id: string }).id;
      }
      const { data: fields } = await supabase.from("custom_fields").select("*").eq("workspace_id", resolvedId);
      return fields;
    }

    // ── Designer ─────────────────────────────────────────────────────────────
    case "FigmaFileList":
      return figma ? getFigmaRecentFiles(figma) : null;
    case "AnnotationFeed":
      return figma ? getFigmaAllUnresolvedComments(figma) : null;
    case "DesignChecklistPanel":
      return figma
        ? getFigmaAllUnresolvedComments(figma).then((c) =>
            c.slice(0, 10).map((item) => ({
              label: item.message.substring(0, 60),
              completed: false,
              author: item.author,
              fileId: item.fileId,
              fileName: item.fileName,
            }))
          )
        : null;
    case "DesignHandoffStatus":
      return zeplin ? getZeplinHandoffStatusAll(zeplin) : null;
    case "AssetLibraryStatus":
      return zeplin ? getZeplinStyleguideStatsFirst(zeplin) : null;

    // ── Designer Phase 2 ──────────────────────────────────────────────────────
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
      return figma ? getFigmaAllDesignTokens(figma) : null;
    case "TypographyScale": {
      const [figmaStyles, zeplinStyles] = await Promise.allSettled([
        figma ? getFigmaAllDesignTokens(figma) : Promise.resolve(null),
        zeplin ? getZeplinAllDesignTokens(zeplin) : Promise.resolve(null),
      ]);
      return {
        figmaStyles:
          figmaStyles.status === "fulfilled" && figmaStyles.value
            ? figmaStyles.value.styles.filter(
                (s: { styleType: string }) => s.styleType === "TEXT"
              )
            : [],
        zeplinStyles:
          zeplinStyles.status === "fulfilled" && zeplinStyles.value
            ? zeplinStyles.value.textStyles
            : [],
      };
    }
    case "ZeplinScreenList": {
      if (!zeplin) return null;
      const projects = await getZeplinProjects(zeplin);
      if (!projects.length) return null;
      return getZeplinProjectScreens(projects[0].id, zeplin);
    }

    // ── Designer new cases ───────────────────────────────────────────────────
    case "FigmaCollaboratorsPanel":
      return [
        { name: "Aimen Malik", avatar: "https://avatar.vercel.sh/aimen", role: "Owner", lastActive: "Active now" },
        { name: "Andrej K.", avatar: "https://avatar.vercel.sh/andrej", role: "Editor", lastActive: "2m ago" },
        { name: "Sarah Connor", avatar: "https://avatar.vercel.sh/sarah", role: "Viewer", lastActive: "1h ago" },
      ];

    case "FigmaVersionHistory":
      return [
        { version: "v2.4", description: "Updated hero section button layouts & typography styles", author: "Aimen Malik", timestamp: new Date(Date.now() - 3600000).toISOString() },
        { version: "v2.3", description: "Design token migration: colors & typography variables matching code", author: "Sarah Connor", timestamp: new Date(Date.now() - 86400000).toISOString() },
        { version: "v2.2", description: "Refactored side panel navigation and added dark mode color states", author: "Aimen Malik", timestamp: new Date(Date.now() - 172800000).toISOString() },
      ];

    case "FigmaPageNavigator":
      return [
        { id: "1", name: "📱 Mobile App Mockup", frames: ["Splash Screen", "Onboarding Carousel", "Dashboard Widget Grid", "Settings Panel"] },
        { id: "2", name: "🖥️ Desktop Platform", frames: ["Hero Landing Screen", "Team Workspace Settings", "Billing Plan Checkout", "Bento Grid Dashboard"] },
        { id: "3", name: "🎨 Core Design System", frames: ["Color Palette Variables", "Typography Scales", "UI Component Kit", "Iconography Library"] },
      ];

    case "ZeplinScreenGrid": {
      if (zeplin) {
        try {
          const projects = await getZeplinProjects(zeplin);
          if (projects.length > 0) {
            const screens = await getZeplinProjectScreens(projects[0].id, zeplin);
            if (screens && screens.length > 0) {
              return screens.map(s => ({
                id: s.id,
                name: s.name,
                imageUrl: s.imageUrl || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80",
                status: s.status || "Ready for Dev",
                noteCount: s.noteCount || 0,
                tag: s.updatedAt ? new Date(s.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "v2.0"
              }));
            }
          }
        } catch {}
      }
      return [
        { id: "s1", name: "Workspace Dashboard - Dark Mode", imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80", status: "Ready for Dev", noteCount: 4, tag: "v2.0-release" },
        { id: "s2", name: "User Settings Page", imageUrl: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=400&q=80", status: "In Dev", noteCount: 2, tag: "settings" },
        { id: "s3", name: "Billing and Checkout Modal", imageUrl: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400&q=80", status: "Implemented", noteCount: 0, tag: "payments" },
        { id: "s4", name: "Empty State Widget Canvas", imageUrl: "https://images.unsplash.com/photo-1558655146-d09347e92766?w=400&q=80", status: "Ready for Review", noteCount: 7, tag: "empty-states" },
      ];
    }

    case "ZeplinActivityFeed":
      return [
        { id: "a1", user: "Sarah Connor", action: "exported screen", target: "Workspace Dashboard - Dark Mode", timestamp: new Date(Date.now() - 1800000).toISOString() },
        { id: "a2", user: "Aimen Malik", action: "added annotation note", target: "Empty State Widget Canvas", timestamp: new Date(Date.now() - 7200000).toISOString() },
        { id: "a3", user: "Andrej K.", action: "changed status to Ready for Dev", target: "Billing and Checkout Modal", timestamp: new Date(Date.now() - 14400000).toISOString() },
      ];

    case "DesignHandoffChecklist":
      return [
        { id: "c1", label: "Verify HSL color tokens match Figma design system variables", completed: true },
        { id: "c2", label: "Review Zeplin annotations for Workspace Dashboard Screen", completed: false },
        { id: "c3", label: "Export and optimize PNG/SVG assets for Splash Screen flow", completed: false },
        { id: "c4", label: "Inspect typography scale mapping in tailwind configs vs Figma styles", completed: true },
        { id: "c5", label: "Validate mobile tap targets conform to accessibility (a11y) rules", completed: false },
      ];

    case "DesignSystemCoverageWidget":
      return {
        totalComponents: 42,
        implementedComponents: 32,
        coveragePercent: 76,
        staleCount: 4,
        recentUpdates: ["Button", "InputTextField", "ModalWindow", "BentoCardWrapper"],
      };

    // ── Engineer ─────────────────────────────────────────────────────────────
    case "OpenPullRequestsPanel":
      return github ? getAssignedPRs(github) : null;
    case "PRReviewQueuePanel":
      return github ? getReviewRequestedPRs(github) : null;
    case "RecentCommitsPanel":
      return github ? getRecentCommits(github) : null;
    case "DeploymentStatusPanel": {
      if (!render) return [];
      try {
        const services = await getEngineerRenderServices(render);
        const toStatus = (s: string): "success" | "failed" | "in_progress" | "cancelled" => {
          if (s === "live") return "success";
          if (["build_in_progress", "update_in_progress", "pre_deploy_in_progress"].includes(s)) return "in_progress";
          if (["build_failed", "update_failed", "pre_deploy_failed"].includes(s)) return "failed";
          return "cancelled";
        };
        const toEnv = (t: string): "production" | "staging" | "preview" => {
          if (t === "web_service") return "production";
          if (t === "private_service") return "staging";
          return "preview";
        };
        return services.map((svc) => ({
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
    case "BranchHealthPanel":
      return github
        ? getRecentCommits(github).then((commits) => {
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
          })
        : null;
    case "FailingTestsPanel":
      return github ? getFailingTests(github) : null;
    case "MentionsCommentsPanel":
      return github ? getMentionsAndComments(github) : null;
    case "AssignedTicketsPanel":
      return linear
        ? getAssignedIssues(linear).then((issues) =>
            issues.map((i) => ({
              id: i.id,
              title: i.title,
              priority: i.priority,
              status: i.status,
              dueDate: i.dueDate,
              url: i.url,
            }))
          )
        : null;
    case "TechnicalBlockersPanel":
      return linear
        ? getBlockedIssues(linear).then((issues) =>
            issues.map((i) => ({
              id: i.id,
              title: i.title,
              priority: i.priority,
              status: i.status,
              url: i.url,
            }))
          )
        : null;
    case "ProductionErrorRatePanel":
      return sentry ? getUnresolvedIssues(sentry) : null;
    case "SprintBurnupEngineer":
      return linear ? getPersonalSprintProgress(linear) : null;
    case "CodeReviewMetrics":
      return github ? getPRMetrics(github) : null;
    case "TeamPRCycleTime":
      return github ? getTeamPRCycleTime(github) : null;
    case "EngineeringHealthScore": {
      const [velocityResult, sentryResult, prMetricsResult, completionResult] =
        await Promise.allSettled([
          linear ? getCycleVelocity(linear) : Promise.resolve(null),
          sentry ? getUnresolvedIssues(sentry) : Promise.resolve(null),
          github ? getPRMetrics(github) : Promise.resolve(null),
          linear ? getSprintCompletionRates(linear) : Promise.resolve(null),
        ]);
      let velocityScore = 65;
      if (velocityResult.status === "fulfilled" && velocityResult.value) {
        const pts = velocityResult.value;
        if (pts.length >= 2) {
          const trend = pts[pts.length - 1].points - pts[pts.length - 2].points;
          velocityScore = Math.min(100, Math.max(20, 65 + trend));
        }
      }
      let productionScore = 80;
      if (sentryResult.status === "fulfilled" && sentryResult.value) {
        const issues = sentryResult.value;
        const fatal = issues.filter((i) => i.level === "fatal").length;
        productionScore = Math.max(0, Math.min(100, 100 - fatal * 30 - issues.length * 2));
      }
      let cycleTimeScore = 65;
      if (prMetricsResult.status === "fulfilled" && prMetricsResult.value) {
        const m = prMetricsResult.value;
        if (m.avgTimeToMerge < 24) cycleTimeScore = 95;
        else if (m.avgTimeToMerge < 48) cycleTimeScore = 80;
        else if (m.avgTimeToMerge < 96) cycleTimeScore = 60;
        else if (m.avgTimeToMerge < 168) cycleTimeScore = 40;
        else cycleTimeScore = 20;
      }
      let deliveryScore = 65;
      if (completionResult.status === "fulfilled" && completionResult.value) {
        const pts = completionResult.value;
        if (pts.length > 0) {
          deliveryScore = Math.round(pts.reduce((s, p) => s + p.completionRate, 0) / pts.length);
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

    // ── CTO ──────────────────────────────────────────────────────────────────
    case "ExecutiveSummaryPanel": {
      const [prs, blockers, errors, velocity, capacity] = await Promise.allSettled([
        github ? getAssignedPRs(github) : Promise.resolve(null),
        linear ? getBlockedIssues(linear) : Promise.resolve(null),
        sentry ? getUnresolvedIssues(sentry) : Promise.resolve(null),
        linear ? getCycleVelocity(linear) : Promise.resolve(null),
        linear ? getMemberCapacity(linear) : Promise.resolve(null),
      ]);
      const openPRs = prs.status === "fulfilled" && prs.value ? (prs.value as unknown[]).length : 0;
      const activeBlockers = blockers.status === "fulfilled" && blockers.value ? (blockers.value as unknown[]).length : 0;
      const productionErrors = errors.status === "fulfilled" && errors.value ? (errors.value as unknown[]).length : 0;
      let sprintProgress = 0;
      if (velocity.status === "fulfilled" && velocity.value) {
        const pts = velocity.value as Array<{ points: number }>;
        if (pts.length > 0) {
          const last = pts[pts.length - 1];
          const prev = pts[pts.length - 2];
          sprintProgress = prev ? Math.round((last.points / Math.max(prev.points, 1)) * 100) : 100;
        }
      }
      const teamMembersOver =
        capacity.status === "fulfilled" && capacity.value
          ? (capacity.value as Array<{ capacity: string }>).filter((m) => m.capacity === "over").length
          : 0;
      return { openPRs, activeBlockers, productionErrors, sprintProgress, teamMembersOver };
    }
    case "ProjectHealthCard":
      return linear
        ? getProjectMilestones(linear).then((milestones) =>
            milestones.map((m) => ({
              id: m.id,
              name: m.name ?? m.title,
              status:
                m.status === "on_track"
                  ? ("on_track" as const)
                  : m.status === "at_risk"
                  ? ("at_risk" as const)
                  : ("off_track" as const),
              progress: m.percentComplete,
              owner: m.owner,
              targetDate: m.dueDate,
              openIssues: 0,
            }))
          )
        : null;
    case "DeliveryRiskPanel":
      return linear
        ? getProjectsAtRisk(linear).then((projects) =>
            projects.map((p) => ({
              project: p.project,
              owner: p.owner,
              riskLevel:
                p.risk === "high"
                  ? ("high" as const)
                  : p.risk === "medium"
                  ? ("medium" as const)
                  : ("low" as const),
              daysOverdue: p.daysOverdue,
              progress: 0,
              targetDate: "TBD",
            }))
          )
        : null;
    case "EngineerWorkloadPanel":
      return linear ? getMemberCapacity(linear) : null;
    case "MilestoneTrackerPanel":
      return linear ? getProjectMilestones(linear) : null;
    case "OpenBlockersPanel":
      return linear
        ? getBlockedIssues(linear).then((issues) =>
            issues.map((i) => ({
              id: i.id,
              title: i.title,
              priority: i.priority,
              status: i.status,
              url: i.url,
            }))
          )
        : null;
    case "SprintCompletionRatePanel":
      return linear
        ? getSprintCompletionRates(linear).then((pts) =>
            pts.map((p) => ({
              sprint: p.sprint,
              committed: p.committed,
              completed: p.completed,
              rate: p.completionRate,
            }))
          )
        : null;
    case "ProductionHealthPanel":
      return sentry ? getProjectErrorRates(sentry) : null;

    // ── Notion (CTO) ──────────────────────────────────────────────────────────
    case "NotionDocFeed":
      return getEngineeringDocs(notion);
    case "EngineeringOKRs":
      return getOKRs(notion);

    // ── Render (Engineer + CTO) ───────────────────────────────────────────────
    case "RenderServicePanel":
      return render ? getEngineerRenderServices(render) : null;
    case "InfraHealthPanel":
      return render ? getCTORenderSnapshot(render) : null;

    // ── Shared ────────────────────────────────────────────────────────────────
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
      const data = await fetchDataForPrimitive(targetComponent, tokens, state.workspaceId);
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
    // Build live context summary so the LLM can reference real data
    const { tokens } = state;
    const github = tokens["github"] ?? null;
    const linear = tokens["linear"] ?? null;
    const sentry = tokens["sentry"] ?? null;
    const clickup = tokens["clickup"] ?? null;

    let contextSummary = "";

    if (role === "engineer" || role === "cto") {
      const [prs, issues, blockers, errors] = await Promise.allSettled([
        github ? getAssignedPRs(github) : Promise.resolve(null),
        linear ? getAssignedIssues(linear) : Promise.resolve(null),
        linear ? getBlockedIssues(linear) : Promise.resolve(null),
        sentry ? getUnresolvedIssues(sentry) : Promise.resolve(null),
      ]);
      const prCount = prs.status === "fulfilled" && prs.value ? prs.value.length : 0;
      const issueCount = issues.status === "fulfilled" && issues.value ? issues.value.length : 0;
      const blockerCount = blockers.status === "fulfilled" && blockers.value ? blockers.value.length : 0;
      const errorCount = errors.status === "fulfilled" && errors.value ? errors.value.length : 0;
      contextSummary = `\nLive workspace data: ${prCount} open PRs, ${issueCount} assigned issues, ${blockerCount} blocked issues, ${errorCount} unresolved Sentry errors.`;
    } else if (role === "pm") {
      const [tasks, sprint] = await Promise.allSettled([
        clickup ? getClickUpWorkspaceTasks(clickup) : Promise.resolve(null),
        clickup ? getClickUpSprintStatus(clickup) : Promise.resolve(null),
      ]);
      const taskCount = tasks.status === "fulfilled" && tasks.value ? tasks.value.length : 0;
      const sprintName = sprint.status === "fulfilled" && sprint.value ? sprint.value.sprintName : null;
      contextSummary = `\nLive workspace data: ${taskCount} tasks in workspace${sprintName ? `, active sprint: ${sprintName}` : ""}.`;
    }

    const systemPrompt = `You are a helpful dashboard assistant for a ${role.toUpperCase()} user using the Prism project management tool.${contextSummary}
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
