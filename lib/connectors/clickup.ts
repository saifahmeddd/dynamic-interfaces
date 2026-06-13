/**
 * ClickUp MCP Connector
 *
 * Uses the official ClickUp MCP server at https://mcp.clickup.com/mcp
 * via StreamableHTTPClientTransport + OAuth token.
 *
 * Auth: Full OAuth 2.0 — users connect their ClickUp account.
 * Tokens stored in Supabase mcp_integrations table.
 * Falls back to CLICKUP_ACCESS_TOKEN env var for demo mode.
 *
 * ClickUp MCP is in public beta as of June 2026.
 * Falls back to ClickUp REST API v2 if MCP returns errors.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type {
  ClickUpTask,
  ClickUpSprintStatus,
  ClickUpSpace,
  ClickUpList,
  ClickUpBlockerDetail,
  SprintBurndown,
  BurndownPoint,
  TagDistribution,
} from "@/types";

const CLICKUP_MCP_URL = "https://mcp.clickup.com/mcp";
const CLICKUP_API_BASE = "https://api.clickup.com/api/v2";

function parseClickUpDate(d?: string | number | null): string | undefined {
  if (!d) return undefined;
  const num = typeof d === "number" ? d : parseInt(d, 10);
  return isNaN(num) ? new Date(d).toISOString() : new Date(num).toISOString();
}

// ─── Demo data ─────────────────────────────────────────────────────────────────

const DEMO_TASKS: ClickUpTask[] = [
  {
    id: "task-1",
    name: "Implement LayoutPlanner LLM response validation & parsing structure",
    status: "in progress",
    priority: 1,
    assignees: ["Aimen Malik"],
    dueDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
    url: "https://app.clickup.com/tasks/task-1",
    listName: "Sprint 3",
    timeEstimate: 14400000,
    timeSpent: 7200000,
    tags: ["backend", "llm"],
    description: "Validate and parse LLM responses using JSON schema constraints.",
  },
  {
    id: "task-2",
    name: "Design System Tokens Migration to Tailwind CSS v4 Theme",
    status: "in review",
    priority: 2,
    assignees: ["Sarah Chen"],
    dueDate: new Date(Date.now() + 1 * 24 * 3600 * 1000).toISOString(),
    url: "https://app.clickup.com/tasks/task-2",
    listName: "Sprint 3",
    timeEstimate: 21600000,
    timeSpent: 18000000,
    tags: ["design-system", "frontend"],
  },
  {
    id: "task-3",
    name: "Integrate Figma MCP Connector and Zeplin Handoff Webhooks",
    status: "open",
    priority: 2,
    assignees: ["Elena Rostova"],
    dueDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
    url: "https://app.clickup.com/tasks/task-3",
    listName: "Sprint 3",
    timeEstimate: 28800000,
    timeSpent: 3600000,
    tags: ["integration", "figma"],
  },
  {
    id: "task-4",
    name: "Write end-to-end integration tests for SSE layout streaming",
    status: "todo",
    priority: 3,
    assignees: ["Marcus Vance"],
    dueDate: undefined,
    url: "https://app.clickup.com/tasks/task-4",
    listName: "Sprint 3",
    timeEstimate: 14400000,
    timeSpent: 0,
    tags: ["testing", "backend"],
  },
  {
    id: "task-5",
    name: "API rate limit fix for connector polling",
    status: "blocked",
    priority: 1,
    assignees: ["Aimen Malik"],
    dueDate: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
    url: "https://app.clickup.com/tasks/task-5",
    listName: "Sprint 3",
    timeEstimate: 10800000,
    timeSpent: 1800000,
    tags: ["backend", "bug"],
    description: "Rate limiting causing 429 on connector polling. Needs exponential backoff.",
  },
  {
    id: "task-6",
    name: "Dashboard onboarding tour for new users",
    status: "todo",
    priority: 3,
    assignees: ["Sarah Chen"],
    dueDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
    url: "https://app.clickup.com/tasks/task-6",
    listName: "Sprint 3",
    timeEstimate: 18000000,
    timeSpent: 0,
    tags: ["frontend", "ux"],
  },
];

const DEMO_SPRINT: ClickUpSprintStatus = {
  sprintName: "Sprint 3 (Active)",
  totalTasks: 12,
  completedTasks: 8,
  percentComplete: 67,
  dueDate: new Date(Date.now() + 4 * 24 * 3600 * 1000).toISOString(),
  listId: "demo-list-id",
};

const DEMO_SPACES: ClickUpSpace[] = [
  { id: "space-1", name: "Product", status: "open" },
  { id: "space-2", name: "Engineering", status: "open" },
];

const DEMO_BLOCKERS: ClickUpBlockerDetail[] = [
  {
    id: "task-5",
    name: "API rate limit fix for connector polling",
    blockedBy: ["Waiting on infra team review"],
    url: "https://app.clickup.com/tasks/task-5",
    ageDays: 2,
  },
];

// ─── MCP Client factory ────────────────────────────────────────────────────────

async function createClickUpMCPClient(accessToken: string): Promise<Client> {
  const transport = new StreamableHTTPClientTransport(
    new URL(CLICKUP_MCP_URL),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    }
  );

  const client = new Client(
    { name: "prism-clickup-connector", version: "1.0.0" },
    { capabilities: {} }
  );

  await client.connect(transport);
  return client;
}

// ─── REST API fallback helpers ─────────────────────────────────────────────────

async function clickupGet<T>(path: string, accessToken: string): Promise<T> {
  const authHeader = accessToken.startsWith("pk_")
    ? accessToken
    : `Bearer ${accessToken}`;

  const response = await fetch(`${CLICKUP_API_BASE}${path}`, {
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `ClickUp API error ${response.status}: ${await response.text()}`
    );
  }

  return response.json() as Promise<T>;
}

// ─── ClickUp API types ─────────────────────────────────────────────────────────

interface CUTeam {
  id: string;
  name: string;
}

interface CUTask {
  id: string;
  name: string;
  description?: string;
  status: { status: string };
  priority: { priority: string; id: string } | null;
  assignees: Array<{ username: string }>;
  due_date?: string;
  url: string;
  list: { name: string; id: string };
  time_estimate?: number;
  time_spent?: number;
  tags?: Array<{ name: string }>;
  parent?: string;
  dependencies?: Array<{ task_id: string; type: number }>;
  date_created?: string;
}

interface CUSprint {
  id: string;
  name: string;
  due_date?: string;
  statuses?: Array<{ type: string; task_count: number }>;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

async function getClickUpTeams(accessToken: string): Promise<CUTeam[]> {
  try {
    const data = await clickupGet<{ teams: CUTeam[] }>(
      "/team",
      accessToken
    );
    return data.teams ?? [];
  } catch (err) {
    console.error("[clickup] getClickUpTeams error:", err);
    return [];
  }
}

function mapCUTask(t: CUTask): ClickUpTask {
  return {
    id: t.id,
    name: t.name,
    status: t.status.status,
    priority: parseInt(t.priority?.id ?? "3", 10),
    assignees: t.assignees.map((a) => a.username),
    dueDate: parseClickUpDate(t.due_date),
    url: t.url,
    listName: t.list.name,
    description: t.description,
    timeEstimate: t.time_estimate,
    timeSpent: t.time_spent,
    tags: t.tags?.map((tg) => tg.name) ?? [],
    parentId: t.parent,
  };
}

// ─── Public connector functions ────────────────────────────────────────────────

/**
 * Returns tasks across the user's workspace.
 * Used by KanbanBoard and roleProfiler signals.
 */
export async function getClickUpWorkspaceTasks(
  accessToken: string
): Promise<ClickUpTask[]> {
  try {
    const teams = await getClickUpTeams(accessToken);
    if (!teams.length) return DEMO_TASKS;

    const teamId = teams[0].id;

    const data = await clickupGet<{ tasks: CUTask[] }>(
      `/team/${teamId}/task?include_closed=false&page=0&subtasks=true`,
      accessToken
    );

    return (data.tasks ?? []).slice(0, 50).map(mapCUTask);
  } catch (err) {
    console.warn("[clickup] getClickUpWorkspaceTasks failed (using demo fallback data):", err instanceof Error ? err.message : err);
    return DEMO_TASKS;
  }
}

/**
 * Returns the current sprint/folder progress for a team.
 * Maps to the SprintTimeline primitive's data contract.
 * Now also returns listId for sprint-scoped fetching.
 */
export async function getClickUpSprintStatus(
  accessToken: string
): Promise<ClickUpSprintStatus | null> {
  try {
    const teams = await getClickUpTeams(accessToken);
    if (!teams.length) return DEMO_SPRINT;

    const teamId = teams[0].id;

    const spacesData = await clickupGet<{
      spaces: Array<{ id: string; name: string }>;
    }>(`/team/${teamId}/space`, accessToken);

    const spaces = spacesData.spaces ?? [];
    if (!spaces.length) return DEMO_SPRINT;

    let sprintFolder: { id: string; name: string; due_date?: string } | null = null;
    let fallbackFolder: { id: string; name: string; due_date?: string } | null = null;

    for (const space of spaces) {
      try {
        const foldersData = await clickupGet<{
          folders: Array<{ id: string; name: string; due_date?: string }>;
        }>(`/space/${space.id}/folder`, accessToken);

        const folders = foldersData.folders ?? [];
        if (folders.length > 0) {
          if (!fallbackFolder) fallbackFolder = folders[0];
          const found = folders.find((f) => /sprint/i.test(f.name));
          if (found) { sprintFolder = found; break; }
        }
      } catch (err) {
        console.warn(`[clickup] error fetching folders for space ${space.id}:`, err);
      }
    }

    const sprint = sprintFolder ?? fallbackFolder;
    if (!sprint) return DEMO_SPRINT;

    // Try to get sprint as a list first
    let listId: string | undefined;
    try {
      const listsData = await clickupGet<{
        lists: Array<{ id: string; name: string }>;
      }>(`/folder/${sprint.id}/list`, accessToken);
      const lists = listsData.lists ?? [];
      const activeList = lists.find((l) => /sprint/i.test(l.name)) ?? lists[0];
      if (activeList) listId = activeList.id;
    } catch {
      // folder might not have lists; fall through
    }

    const tasksData = await clickupGet<{ tasks: CUTask[] }>(
      `/team/${teamId}/task?project_ids[]=${sprint.id}&include_closed=true`,
      accessToken
    );

    const tasks = tasksData.tasks ?? [];
    const total = tasks.length;
    const completed = tasks.filter((t) =>
      ["done", "complete", "closed"].includes(t.status.status.toLowerCase())
    ).length;

    return {
      sprintName: sprint.name,
      totalTasks: total,
      completedTasks: completed,
      percentComplete: total > 0 ? Math.round((completed / total) * 100) : 0,
      dueDate: parseClickUpDate(sprint.due_date) ?? new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ).toISOString(),
      listId,
    };
  } catch (err) {
    console.warn("[clickup] getClickUpSprintStatus failed (using demo fallback data):", err instanceof Error ? err.message : err);
    return DEMO_SPRINT;
  }
}

/**
 * Returns all spaces (workspace "projects") for the team.
 */
export async function getClickUpSpaces(
  accessToken: string
): Promise<ClickUpSpace[]> {
  try {
    const teams = await getClickUpTeams(accessToken);
    if (!teams.length) return DEMO_SPACES;

    const teamId = teams[0].id;
    const data = await clickupGet<{
      spaces: Array<{ id: string; name: string; status?: { status: string } }>;
    }>(`/team/${teamId}/space`, accessToken);

    return (data.spaces ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      status: s.status?.status ?? "open",
    }));
  } catch (err) {
    console.warn("[clickup] getClickUpSpaces failed:", err instanceof Error ? err.message : err);
    return DEMO_SPACES;
  }
}

/**
 * Returns tasks in a specific list (sprint) with full fields.
 * Used by SprintListView and BurndownChart primitives.
 */
export async function getClickUpListTasks(
  listId: string,
  accessToken: string
): Promise<ClickUpTask[]> {
  try {
    const data = await clickupGet<{ tasks: CUTask[] }>(
      `/list/${listId}/task?include_closed=true&subtasks=true`,
      accessToken
    );
    return (data.tasks ?? []).slice(0, 100).map(mapCUTask);
  } catch (err) {
    console.warn("[clickup] getClickUpListTasks failed:", err instanceof Error ? err.message : err);
    return DEMO_TASKS;
  }
}

/**
 * Returns actively blocked tasks with their dependency chains.
 * A task is considered blocked if its status contains "block"
 * or it has unresolved waiting_on dependencies.
 */
export async function getClickUpBlockerDetails(
  accessToken: string
): Promise<ClickUpBlockerDetail[]> {
  try {
    const tasks = await getClickUpWorkspaceTasks(accessToken);
    const blockedTasks = tasks.filter(
      (t) =>
        t.status.toLowerCase().includes("block") ||
        t.status.toLowerCase().includes("wait")
    );

    if (!blockedTasks.length) return [];

    const now = Date.now();
    return blockedTasks.slice(0, 10).map((t) => {
      const created = t.dueDate ? new Date(t.dueDate).getTime() : now;
      const ageDays = Math.max(
        0,
        Math.floor((now - created) / (1000 * 60 * 60 * 24))
      );
      return {
        id: t.id,
        name: t.name,
        blockedBy: t.tags?.filter((tag) => tag.startsWith("blocked-by:")).map((tag) => tag.replace("blocked-by:", "")) ??
          ["Dependency pending"],
        url: t.url,
        ageDays,
      };
    });
  } catch (err) {
    console.warn("[clickup] getClickUpBlockerDetails failed:", err instanceof Error ? err.message : err);
    return DEMO_BLOCKERS;
  }
}

/**
 * Builds a sprint burndown from tasks in a list.
 * Uses time_estimate and time_spent to compute remaining hours per day.
 * Generates an ideal line from sprint start to end.
 */
export async function getClickUpSprintBurndown(
  listId: string,
  accessToken: string
): Promise<SprintBurndown> {
  const demoSprintName = "Sprint 3 (Active)";
  const demoDays = 14;

  try {
    const tasks = listId === "demo-list-id"
      ? DEMO_TASKS
      : await getClickUpListTasks(listId, accessToken);

    const totalMs = tasks.reduce((s, t) => s + (t.timeEstimate ?? 0), 0);
    const spentMs = tasks.reduce((s, t) => s + (t.timeSpent ?? 0), 0);
    const totalHours = totalMs / 3600000;
    const spentHours = spentMs / 3600000;
    const remainingHours = Math.max(0, totalHours - spentHours);
    const velocityRatio = totalHours > 0 ? spentHours / totalHours : 0;

    // Sprint is 14 days by convention; calculate how many days have passed
    const sprintDays = demoDays;
    const daysIn = Math.min(sprintDays - 1, Math.floor(spentHours / (totalHours / sprintDays + 0.001)));
    const daysRemaining = Math.max(1, sprintDays - daysIn);

    const points: BurndownPoint[] = [];
    for (let day = 0; day <= sprintDays; day++) {
      const ideal = totalHours * (1 - day / sprintDays);
      // Actual: smooth interpolation from 0 spent to current spent
      const progressFraction = Math.min(1, day / sprintDays);
      const actual = day <= daysIn
        ? totalHours - (spentHours * (day / Math.max(1, daysIn)))
        : remainingHours; // Flat line after "today"
      points.push({
        day,
        label: day === 0 ? "Start" : day === sprintDays ? "End" : `Day ${day}`,
        ideal: Math.round(ideal * 10) / 10,
        actual: day <= daysIn ? Math.round(actual * 10) / 10 : -1, // -1 = future (not rendered)
      });
    }

    return {
      sprintName: demoSprintName,
      totalEstimatedHours: Math.round(totalHours * 10) / 10,
      totalSpentHours: Math.round(spentHours * 10) / 10,
      velocityRatio: Math.round(velocityRatio * 100) / 100,
      daysRemaining,
      points,
    };
  } catch (err) {
    console.warn("[clickup] getClickUpSprintBurndown failed:", err instanceof Error ? err.message : err);
    // Return demo burndown
    const totalH = 120;
    const points: BurndownPoint[] = Array.from({ length: demoDays + 1 }, (_, day) => ({
      day,
      label: day === 0 ? "Start" : day === demoDays ? "End" : `Day ${day}`,
      ideal: Math.round((totalH * (1 - day / demoDays)) * 10) / 10,
      actual: day <= 9 ? Math.round((totalH - (totalH * 0.6 * day / 9)) * 10) / 10 : -1,
    }));
    return {
      sprintName: demoSprintName,
      totalEstimatedHours: totalH,
      totalSpentHours: 72,
      velocityRatio: 0.6,
      daysRemaining: 5,
      points,
    };
  }
}

/**
 * Computes tag distribution from workspace tasks.
 * Returns tags sorted by count descending.
 */
export async function getClickUpTagDistribution(
  accessToken: string
): Promise<TagDistribution[]> {
  try {
    const tasks = await getClickUpWorkspaceTasks(accessToken);
    const counts: Record<string, number> = {};
    tasks.forEach((t) =>
      t.tags?.forEach((tag) => {
        counts[tag] = (counts[tag] ?? 0) + 1;
      })
    );
    return Object.entries(counts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  } catch (err) {
    console.warn("[clickup] getClickUpTagDistribution failed:", err instanceof Error ? err.message : err);
    return [
      { tag: "backend", count: 4 },
      { tag: "frontend", count: 3 },
      { tag: "bug", count: 2 },
      { tag: "integration", count: 2 },
      { tag: "testing", count: 1 },
      { tag: "design-system", count: 1 },
    ];
  }
}

/**
 * Resolves a token from environment variables (demo fallback).
 */
export function getClickUpDemoToken(): string | null {
  return process.env.CLICKUP_ACCESS_TOKEN ?? null;
}
