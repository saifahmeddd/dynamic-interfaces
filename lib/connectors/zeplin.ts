/**
 * Zeplin Connector
 *
 * Zeplin does not have a publicly-hosted MCP server as of June 2026.
 * This connector uses the Zeplin REST API v2 directly.
 *
 * API Docs: https://docs.zeplin.dev/reference
 * Auth: OAuth 2.0 — users connect their Zeplin account via /api/auth/zeplin/start.
 * Tokens stored in Supabase mcp_integrations table.
 * Falls back to ZEPLIN_ACCESS_TOKEN env var for demo mode.
 */

import type { ZeplinHandoff, ZeplinComponentStats } from "@/types";

const ZEPLIN_API_BASE = "https://api.zeplin.dev/v1";

const DEMO_HANDOFF: ZeplinHandoff = {
  projectId: "demo-project-id",
  projectName: "Prism Dashboard App",
  readyForDev: 8,
  inDev: 5,
  implemented: 12,
  totalScreens: 25,
};

const DEMO_STYLEGUIDE_STATS: ZeplinComponentStats = {
  totalComponents: 42,
  outdatedComponents: 3,
  lastSyncedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
  coveragePercent: 93,
};

// ─── HTTP helper ───────────────────────────────────────────────────────────────

async function zeplinGet<T>(path: string, accessToken: string): Promise<T> {
  const response = await fetch(`${ZEPLIN_API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Zeplin API error ${response.status}: ${await response.text()}`
    );
  }

  return response.json() as Promise<T>;
}

// ─── Workspace / project types ─────────────────────────────────────────────────

interface ZeplinProject {
  id: string;
  name: string;
  platform: string;
  status: string;
}

interface ZeplinScreen {
  id: string;
  name: string;
  status: string; // 'ready_for_development' | 'in_development' | 'implemented'
}

interface ZeplinComponent {
  id: string;
  name: string;
  updatedAt?: string;
}

interface ZeplinStyleguide {
  id: string;
  name: string;
}

// ─── Public connector functions ────────────────────────────────────────────────

/**
 * Returns a list of the user's Zeplin projects.
 */
async function getZeplinProjects(accessToken: string): Promise<ZeplinProject[]> {
  try {
    const data = await zeplinGet<{ projects: ZeplinProject[] }>(
      "/projects",
      accessToken
    );
    return data.projects ?? [];
  } catch (err) {
    console.error("[zeplin] getZeplinProjects error:", err);
    return [];
  }
}

/**
 * Returns handoff status counts for a given project.
 * Shows how many screens are in each stage of the design-to-dev pipeline.
 */
export async function getZeplinHandoffStatus(
  projectId: string,
  accessToken: string
): Promise<ZeplinHandoff> {
  const empty: ZeplinHandoff = {
    projectId,
    projectName: "Unknown Project",
    readyForDev: 0,
    inDev: 0,
    implemented: 0,
    totalScreens: 0,
  };

  try {
    const data = await zeplinGet<{
      screens: ZeplinScreen[];
      project?: { name: string };
    }>(`/projects/${projectId}/screens`, accessToken);

    const screens = data.screens ?? [];

    return {
      projectId,
      projectName: data.project?.name ?? "Unknown Project",
      readyForDev: screens.filter(
        (s) => s.status === "ready_for_development"
      ).length,
      inDev: screens.filter((s) => s.status === "in_development").length,
      implemented: screens.filter((s) => s.status === "implemented").length,
      totalScreens: screens.length,
    };
  } catch (err) {
    console.error("[zeplin] getZeplinHandoffStatus error:", err);
    return empty;
  }
}

/**
 * Returns handoff status across all the user's projects.
 * Aggregates counts from the first N projects.
 */
export async function getZeplinHandoffStatusAll(
  accessToken: string
): Promise<ZeplinHandoff | null> {
  try {
    const projects = await getZeplinProjects(accessToken);
    if (!projects.length) return DEMO_HANDOFF;

    const topProjects = projects.slice(0, 3);
    const results = await Promise.allSettled(
      topProjects.map((p) => getZeplinHandoffStatus(p.id, accessToken))
    );

    const successful = results
      .filter(
        (r): r is PromiseFulfilledResult<ZeplinHandoff> =>
          r.status === "fulfilled"
      )
      .map((r) => r.value);

    if (!successful.length) return DEMO_HANDOFF;

    // Aggregate across projects
    return {
      projectId: "all",
      projectName: "All Projects",
      readyForDev: successful.reduce((s, p) => s + p.readyForDev, 0),
      inDev: successful.reduce((s, p) => s + p.inDev, 0),
      implemented: successful.reduce((s, p) => s + p.implemented, 0),
      totalScreens: successful.reduce((s, p) => s + p.totalScreens, 0),
    };
  } catch (err) {
    console.warn("[zeplin] getZeplinHandoffStatusAll failed (using demo fallback data):", err instanceof Error ? err.message : err);
    return DEMO_HANDOFF;
  }
}

/**
 * Returns component library health stats for a styleguide.
 */
export async function getZeplinStyleguideStats(
  styleguideId: string,
  accessToken: string
): Promise<ZeplinComponentStats> {
  const empty: ZeplinComponentStats = {
    totalComponents: 0,
    outdatedComponents: 0,
    lastSyncedAt: new Date().toISOString(),
    coveragePercent: 0,
  };

  try {
    const data = await zeplinGet<{
      components: ZeplinComponent[];
      updatedAt?: string;
    }>(`/styleguides/${styleguideId}/components`, accessToken);

    const components = data.components ?? [];
    const now = Date.now();
    const STALE_DAYS = 30;

    const outdated = components.filter((c) => {
      if (!c.updatedAt) return true;
      const ageDays =
        (now - new Date(c.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
      return ageDays > STALE_DAYS;
    });

    return {
      totalComponents: components.length,
      outdatedComponents: outdated.length,
      lastSyncedAt: data.updatedAt ?? new Date().toISOString(),
      coveragePercent:
        components.length > 0
          ? Math.round(
              ((components.length - outdated.length) / components.length) * 100
            )
          : 0,
    };
  } catch (err) {
    console.error("[zeplin] getZeplinStyleguideStats error:", err);
    return empty;
  }
}

/**
 * Fetches stats from the user's first styleguide.
 */
export async function getZeplinStyleguideStatsFirst(
  accessToken: string
): Promise<ZeplinComponentStats | null> {
  try {
    const data = await zeplinGet<{ styleguides: ZeplinStyleguide[] }>(
      "/styleguides",
      accessToken
    );
    const styleguides = data.styleguides ?? [];
    if (!styleguides.length) return DEMO_STYLEGUIDE_STATS;

    return getZeplinStyleguideStats(styleguides[0].id, accessToken);
  } catch (err) {
    console.warn("[zeplin] getZeplinStyleguideStatsFirst failed (using demo fallback data):", err instanceof Error ? err.message : err);
    return DEMO_STYLEGUIDE_STATS;
  }
}

/**
 * Resolves a token from environment variables (demo fallback).
 */
export function getZeplinDemoToken(): string | null {
  return process.env.ZEPLIN_ACCESS_TOKEN ?? null;
}
