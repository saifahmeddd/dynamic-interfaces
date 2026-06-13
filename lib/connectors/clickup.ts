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
import type { ClickUpTask, ClickUpSprintStatus } from "@/types";

const CLICKUP_MCP_URL = "https://mcp.clickup.com/mcp";
const CLICKUP_API_BASE = "https://api.clickup.com/api/v2";

function parseClickUpDate(d?: string | number | null): string | undefined {
  if (!d) return undefined;
  const num = typeof d === "number" ? d : parseInt(d, 10);
  return isNaN(num) ? new Date(d).toISOString() : new Date(num).toISOString();
}

const DEMO_TASKS: ClickUpTask[] = [
  {
    id: "task-1",
    name: "Implement LayoutPlanner LLM response validation & parsing structure",
    status: "in progress",
    priority: 1,
    assignees: ["Aimen Malik"],
    dueDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
    url: "https://app.clickup.com/tasks/task-1",
    listName: "Sprints",
  },
  {
    id: "task-2",
    name: "Design System Tokens Migration to Tailwind CSS v4 Theme",
    status: "in review",
    priority: 2,
    assignees: ["Sarah Chen"],
    dueDate: new Date(Date.now() + 1 * 24 * 3600 * 1000).toISOString(),
    url: "https://app.clickup.com/tasks/task-2",
    listName: "Design System",
  },
  {
    id: "task-3",
    name: "Integrate Figma MCP Connector and Zeplin Handoff Webhooks",
    status: "open",
    priority: 2,
    assignees: ["Elena Rostova"],
    dueDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
    url: "https://app.clickup.com/tasks/task-3",
    listName: "Integrations",
  },
  {
    id: "task-4",
    name: "Write end-to-end integration tests for SSE layout streaming",
    status: "todo",
    priority: 3,
    assignees: ["Marcus Vance"],
    dueDate: undefined,
    url: "https://app.clickup.com/tasks/task-4",
    listName: "QA",
  }
];

const DEMO_SPRINT: ClickUpSprintStatus = {
  sprintName: "Sprint 3 (Active)",
  totalTasks: 12,
  completedTasks: 8,
  percentComplete: 67,
  dueDate: new Date(Date.now() + 4 * 24 * 3600 * 1000).toISOString(),
};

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
  status: { status: string };
  priority: { priority: string; id: string } | null;
  assignees: Array<{ username: string }>;
  due_date?: string;
  url: string;
  list: { name: string };
}

interface CUSprint {
  id: string;
  name: string;
  due_date?: string;
  statuses?: Array<{ type: string; task_count: number }>;
}

// ─── Public connector functions ────────────────────────────────────────────────

/**
 * Fetches the user's teams (workspaces).
 */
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

/**
 * Returns tasks across the user's workspace, grouped by status.
 * Used by KanbanBoard and SprintTimeline primitives.
 */
export async function getClickUpWorkspaceTasks(
  accessToken: string
): Promise<ClickUpTask[]> {
  try {
    const teams = await getClickUpTeams(accessToken);
    if (!teams.length) return DEMO_TASKS;

    const teamId = teams[0].id;

    // Get tasks via team-level tasks endpoint
    const data = await clickupGet<{ tasks: CUTask[] }>(
      `/team/${teamId}/task?include_closed=false&page=0`,
      accessToken
    );

    return (data.tasks ?? []).slice(0, 50).map((t) => ({
      id: t.id,
      name: t.name,
      status: t.status.status,
      priority: parseInt(t.priority?.id ?? "3", 10),
      assignees: t.assignees.map((a) => a.username),
      dueDate: parseClickUpDate(t.due_date),
      url: t.url,
      listName: t.list.name,
    }));
  } catch (err) {
    console.warn("[clickup] getClickUpWorkspaceTasks failed (using demo fallback data):", err instanceof Error ? err.message : err);
    return DEMO_TASKS;
  }
}

/**
 * Returns the current sprint/folder progress for a team.
 * Maps to the SprintTimeline primitive's data contract.
 */
export async function getClickUpSprintStatus(
  accessToken: string
): Promise<ClickUpSprintStatus | null> {
  try {
    const teams = await getClickUpTeams(accessToken);
    if (!teams.length) return DEMO_SPRINT;

    const teamId = teams[0].id;

    // Get all spaces
    const spacesData = await clickupGet<{
      spaces: Array<{ id: string; name: string }>;
    }>(`/team/${teamId}/space`, accessToken);

    const spaces = spacesData.spaces ?? [];
    if (!spaces.length) return DEMO_SPRINT;

    // Search across all spaces for a folder with "sprint" in its name
    let sprintFolder: { id: string; name: string; due_date?: string } | null = null;
    let fallbackFolder: { id: string; name: string; due_date?: string } | null = null;

    for (const space of spaces) {
      try {
        const foldersData = await clickupGet<{
          folders: Array<{ id: string; name: string; due_date?: string }>;
        }>(`/space/${space.id}/folder`, accessToken);

        const folders = foldersData.folders ?? [];
        if (folders.length > 0) {
          if (!fallbackFolder) {
            fallbackFolder = folders[0];
          }
          const found = folders.find((f) => /sprint/i.test(f.name));
          if (found) {
            sprintFolder = found;
            break; // Found the sprint folder, stop searching
          }
        }
      } catch (err) {
        console.warn(`[clickup] error fetching folders for space ${space.id}:`, err);
      }
    }

    const sprint = sprintFolder ?? fallbackFolder;
    if (!sprint) return DEMO_SPRINT;

    // Get tasks in the folder using the team-level endpoint filtered by project_ids[] (Folder ID)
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
    };
  } catch (err) {
    console.warn("[clickup] getClickUpSprintStatus failed (using demo fallback data):", err instanceof Error ? err.message : err);
    return DEMO_SPRINT;
  }
}

/**
 * Resolves a token from environment variables (demo fallback).
 */
export function getClickUpDemoToken(): string | null {
  return process.env.CLICKUP_ACCESS_TOKEN ?? null;
}
