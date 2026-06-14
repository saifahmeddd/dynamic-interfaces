/**
 * Linear connector — Engineer + CTO data source
 *
 * Uses @linear/sdk with a personal API key.
 *
 * Env vars:
 *   LINEAR_API_KEY — personal API key (required)
 */

import { LinearClient } from "@linear/sdk";
import type {
  IssueItem,
  VelocityDataPoint,
  BurndownDataPoint,
  TeamMemberCapacity,
  RiskMatrixItem,
  SprintCompletionDataPoint,
  MilestoneItem,
} from "@/types";

export function getLinearToken(): string | null {
  return process.env.LINEAR_API_KEY ?? null;
}

function makeClient(token: string): LinearClient {
  return new LinearClient({ apiKey: token });
}

// ─── Priority mapping ──────────────────────────────────────────────────────────

function linearPriorityToLabel(priority: number): IssueItem["priority"] {
  if (priority === 1) return "urgent";
  if (priority === 2) return "high";
  if (priority === 3) return "medium";
  return "low";
}

// ─── Public functions ──────────────────────────────────────────────────────────

/**
 * Issues assigned to the authenticated user, sorted by priority.
 * Used by IssueQueue.
 */
export async function getAssignedIssues(token: string): Promise<IssueItem[]> {
  const client = makeClient(token);
  const me = await client.viewer;
  const issues = await me.assignedIssues({
    filter: { state: { type: { nin: ["completed", "cancelled"] } } },
    first: 25,
  });

  return issues.nodes.map((issue) => ({
    id: issue.identifier,
    title: issue.title,
    priority: linearPriorityToLabel(issue.priority),
    status: "open",
    assignee: me.name,
    dueDate: issue.dueDate ?? undefined,
    url: issue.url,
  }));
}

/**
 * Issues in a "blocked" state (by convention: state name includes "blocked").
 * The Linear SDK doesn't expose relation-based filtering — we filter by state name.
 * Used by BlockerList.
 */
export async function getBlockedIssues(token: string): Promise<IssueItem[]> {
  const client = makeClient(token);
  const issues = await client.issues({
    filter: {
      state: { name: { containsIgnoreCase: "block" } },
    },
    first: 20,
  });

  return issues.nodes.map((issue) => ({
    id: issue.identifier,
    title: issue.title,
    priority: linearPriorityToLabel(issue.priority),
    status: "blocked",
    dueDate: issue.dueDate ?? undefined,
    url: issue.url,
  }));
}

/**
 * Velocity across up to 6 cycles using the Cycle's built-in history arrays.
 * Uses completedScopeHistory (estimate points) or falls back to issueCountHistory.
 * Used by VelocityGraph.
 */
export async function getCycleVelocity(token: string): Promise<VelocityDataPoint[]> {
  const client = makeClient(token);
  const teams = await client.teams({ first: 1 });
  const team = teams.nodes[0];
  if (!team) return [];

  // Get past cycles (isPast = true)
  const cycles = await team.cycles({
    filter: { isPast: { eq: true } },
    first: 6,
  });

  return cycles.nodes.map((cycle) => {
    // Use the last entry from the scope history arrays (end-of-cycle snapshot)
    const scopeHistory = cycle.completedScopeHistory;
    const points =
      scopeHistory.length > 0
        ? scopeHistory[scopeHistory.length - 1]
        : cycle.completedIssueCountHistory.length > 0
        ? cycle.completedIssueCountHistory[cycle.completedIssueCountHistory.length - 1]
        : 0;

    return {
      cycle: cycle.name ?? `Cycle ${cycle.number}`,
      points: Math.round(points),
    };
  });
}

/**
 * Burndown data for the current active cycle using built-in history arrays.
 * Used by BurndownChart.
 */
export async function getCurrentCycleBurndown(
  token: string
): Promise<BurndownDataPoint[]> {
  const client = makeClient(token);
  const teams = await client.teams({ first: 1 });
  const team = teams.nodes[0];
  if (!team) return [];

  const cycles = await team.cycles({
    filter: { isActive: { eq: true } },
    first: 1,
  });

  const cycle = cycles.nodes[0];
  if (!cycle) return [];

  const start = cycle.startsAt;
  const end = cycle.endsAt;
  const totalDays = Math.max(
    1,
    Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  );

  // scopeHistory[i] = total scope on day i
  // completedScopeHistory[i] = completed scope on day i
  // remaining[i] = scopeHistory[i] - completedScopeHistory[i]
  const scopeHistory = cycle.scopeHistory;
  const completedHistory = cycle.completedScopeHistory;

  const days = Math.min(scopeHistory.length, totalDays);
  const totalScope = scopeHistory[0] ?? 0;

  const burndown: BurndownDataPoint[] = [];
  for (let d = 0; d < days; d++) {
    const date = new Date(start);
    date.setDate(date.getDate() + d);
    const label = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });

    const scope = scopeHistory[d] ?? totalScope;
    const completed = completedHistory[d] ?? 0;
    const remaining = Math.max(0, scope - completed);
    const ideal = totalScope > 0 ? Math.round(totalScope * (1 - d / totalDays)) : 0;

    burndown.push({ day: label, remaining, ideal });
  }

  return burndown;
}

/**
 * Per-member capacity signal: assigned open issue count per team member.
 * Used by TeamCapacityBar.
 */
export async function getMemberCapacity(token: string): Promise<TeamMemberCapacity[]> {
  const client = makeClient(token);
  const teams = await client.teams({ first: 1 });
  const team = teams.nodes[0];
  if (!team) return [];

  const members = await team.members({ first: 20 });

  const capacities = await Promise.allSettled(
    members.nodes.map(async (member) => {
      const assigned = await member.assignedIssues({
        filter: { state: { type: { nin: ["completed", "cancelled"] } } },
        first: 100,
      });
      const count = assigned.nodes.length;
      let capacity: TeamMemberCapacity["capacity"] = "normal";
      if (count > 8) capacity = "over";
      else if (count < 2) capacity = "under";

      return {
        name: member.displayName,
        issueCount: count,
        capacity,
      };
    })
  );

  return capacities
    .filter((r) => r.status === "fulfilled")
    .map((r) => (r as PromiseFulfilledResult<TeamMemberCapacity>).value);
}

/**
 * Projects flagged as at-risk based on scope/timeline signals.
 * Used by RiskMatrix.
 */
export async function getProjectsAtRisk(token: string): Promise<RiskMatrixItem[]> {
  const client = makeClient(token);
  const projects = await client.projects({
    filter: { state: { nin: ["completed", "cancelled"] } },
    first: 15,
  });

  const results: RiskMatrixItem[] = [];
  for (const project of projects.nodes) {
    const targetDate = project.targetDate ? new Date(project.targetDate) : null;
    const now = new Date();
    const daysOverdue = targetDate
      ? Math.max(0, Math.ceil((now.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24)))
      : 0;

    const progress = project.progress ?? 0;
    let risk: RiskMatrixItem["risk"] = "low";
    if (daysOverdue > 7 || (targetDate && progress < 0.3 && daysOverdue > 0))
      risk = "high";
    else if (daysOverdue > 0 || (targetDate && progress < 0.5 && daysOverdue === 0))
      risk = "medium";

    const lead = await project.lead;

    results.push({
      project: project.name,
      risk,
      daysOverdue,
      status: project.state ?? "in_progress",
      owner: lead?.displayName ?? "Unassigned",
    });
  }

  return results.sort((a, b) => {
    const riskOrder = { high: 0, medium: 1, low: 2 };
    return riskOrder[a.risk] - riskOrder[b.risk];
  });
}

/**
 * Sprint completion rate across last 6 cycles (committed vs delivered).
 * Uses built-in history arrays — no separate issue queries needed.
 * Used by SprintCompletionRate.
 */
export async function getSprintCompletionRates(
  token: string
): Promise<SprintCompletionDataPoint[]> {
  const client = makeClient(token);
  const teams = await client.teams({ first: 1 });
  const team = teams.nodes[0];
  if (!team) return [];

  const cycles = await team.cycles({
    filter: { isPast: { eq: true } },
    first: 6,
  });

  return cycles.nodes.map((cycle) => {
    const scopeHistory = cycle.scopeHistory;
    const completedHistory = cycle.completedScopeHistory;

    // End-of-cycle values
    const committed =
      scopeHistory.length > 0 ? scopeHistory[scopeHistory.length - 1] : 0;
    const delivered =
      completedHistory.length > 0
        ? completedHistory[completedHistory.length - 1]
        : 0;
    const rate = committed > 0 ? Math.round((delivered / committed) * 100) : 0;

    return {
      sprint: cycle.name ?? `Cycle ${cycle.number}`,
      committed: Math.round(committed),
      completed: Math.round(delivered),
      completionRate: rate,
    };
  });
}

/**
 * Project milestones with progress and status signals.
 * Used by MilestoneTracker.
 */
export async function getProjectMilestones(token: string): Promise<MilestoneItem[]> {
  const client = makeClient(token);
  const projects = await client.projects({
    filter: { state: { nin: ["completed", "cancelled"] } },
    first: 10,
  });

  const milestones: MilestoneItem[] = [];
  for (const project of projects.nodes) {
    const now = new Date();
    const targetDate = project.targetDate ?? null;
    const progress = project.progress ?? 0;

    let status: MilestoneItem["status"] = "on_track";
    if (targetDate) {
      const due = new Date(targetDate);
      const daysLeft = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      if (daysLeft < 0) status = "slipped";
      else if (daysLeft < 7 && progress < 0.7) status = "at_risk";
    }

    const lead = await project.lead;

    milestones.push({
      id: project.id,
      title: project.name,
      name: project.name,
      dueDate: targetDate ?? "TBD",
      status,
      owner: lead?.displayName ?? "Unassigned",
      percentComplete: Math.round(progress * 100),
      progress: Math.round(progress * 100),
    });
  }

  return milestones;
}

// ─── New: Personal sprint progress for SprintBurnupEngineer primitive ─────────

export interface PersonalSprintProgress {
  sprintName: string;
  assignedIssues: number;
  completedIssues: number;
  inProgressIssues: number;
  percentComplete: number;
}

/**
 * Personal sprint progress for the current engineer.
 * Reads the active cycle and counts issues assigned to the viewer.
 * Used by SprintBurnupEngineer primitive (Engineer).
 */
export async function getPersonalSprintProgress(token: string): Promise<PersonalSprintProgress> {
  const client = makeClient(token);

  const me = await client.viewer;
  const teams = await client.teams({ first: 1 });
  const team = teams.nodes[0];

  if (!team) {
    return { sprintName: "No sprint", assignedIssues: 0, completedIssues: 0, inProgressIssues: 0, percentComplete: 0 };
  }

  const cycles = await team.cycles({
    filter: { isActive: { eq: true } },
    first: 1,
  });

  const cycle = cycles.nodes[0];
  if (!cycle) {
    return { sprintName: "No active sprint", assignedIssues: 0, completedIssues: 0, inProgressIssues: 0, percentComplete: 0 };
  }

  const issues = await cycle.issues({
    filter: { assignee: { id: { eq: me.id } } },
    first: 50,
  });

  const all = issues.nodes;
  const completed = all.filter((i) => i.completedAt !== null).length;
  const inProgress = all.filter((i) => i.completedAt === null && i.startedAt !== null).length;
  const pct = all.length > 0 ? Math.round((completed / all.length) * 100) : 0;

  return {
    sprintName: cycle.name ?? `Cycle ${cycle.number}`,
    assignedIssues: all.length,
    completedIssues: completed,
    inProgressIssues: inProgress,
    percentComplete: pct,
  };
}
