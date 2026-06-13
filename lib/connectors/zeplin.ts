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
 *
 * Phase 2 additions:
 * - getZeplinProjects (exported): List all user projects
 * - getZeplinProjectScreens: Screens with status, note count, last updated
 * - getZeplinProjectTokens: Design tokens (falls back to colors + text styles)
 * - getZeplinAllDesignTokens: Aggregate summary across top 3 projects
 *
 * Design Token Setup Note:
 * To populate design tokens in Zeplin: go to your project Styleguide panel.
 * Add Colors and Text Styles manually or via the Zeplin Figma Plugin (sync from Figma).
 * Once added, GET /v1/projects/:id/colors and GET /v1/projects/:id/textstyles will return them.
 * For structured design tokens: go to Styleguide -> Design Tokens and add token groups.
 * GET /v1/projects/:id/designtokens returns these. If empty, this connector gracefully
 * falls back to the colors + textstyles endpoints.
 */

import type {
  ZeplinHandoff,
  ZeplinComponentStats,
  ZeplinScreen,
  ZeplinColor,
  ZeplinTextStyle,
  ZeplinDesignToken,
  ZeplinDesignTokenSummary,
} from "@/types";

const ZEPLIN_API_BASE = "https://api.zeplin.dev/v1";

// ─── Demo data ─────────────────────────────────────────────────────────────────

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

const DEMO_SCREENS: ZeplinScreen[] = [
  { id: "s1", name: "Dashboard / Overview", status: "in_development", noteCount: 3, updatedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString() },
  { id: "s2", name: "Dashboard / PM Role", status: "ready_for_development", noteCount: 7, updatedAt: new Date(Date.now() - 5 * 3600 * 1000).toISOString() },
  { id: "s3", name: "Dashboard / Designer Role", status: "ready_for_development", noteCount: 5, updatedAt: new Date(Date.now() - 8 * 3600 * 1000).toISOString() },
  { id: "s4", name: "Settings / Integrations", status: "implemented", noteCount: 0, updatedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString() },
  { id: "s5", name: "Onboarding / Connect Tools", status: "implemented", noteCount: 1, updatedAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString() },
  { id: "s6", name: "Chat Panel / Expanded", status: "ready_for_development", noteCount: 4, updatedAt: new Date(Date.now() - 1 * 3600 * 1000).toISOString() },
  { id: "s7", name: "Mobile / Dashboard", status: "in_development", noteCount: 2, updatedAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString() },
];

const DEMO_TOKEN_SUMMARY: ZeplinDesignTokenSummary = {
  colorCount: 24,
  textStyleCount: 8,
  tokenCount: 0,
  projectNames: ["Prism Dashboard App", "Mobile App v2"],
  colors: [
    { name: "Primary", r: 34, g: 106, b: 246, a: 1 },
    { name: "Background", r: 11, g: 13, b: 15, a: 1 },
    { name: "Surface", r: 18, g: 22, b: 27, a: 1 },
    { name: "Border", r: 40, g: 48, b: 59, a: 1 },
    { name: "Success", r: 34, g: 197, b: 94, a: 1 },
    { name: "Warning", r: 245, g: 158, b: 11, a: 1 },
    { name: "Danger", r: 239, g: 68, b: 68, a: 1 },
    { name: "Text Primary", r: 248, g: 250, b: 252, a: 1 },
    { name: "Text Muted", r: 148, g: 163, b: 184, a: 1 },
  ],
  textStyles: [
    { name: "Heading / Large", fontFamily: "Inter", fontSize: 32, fontWeight: 700 },
    { name: "Heading / Medium", fontFamily: "Inter", fontSize: 24, fontWeight: 600 },
    { name: "Heading / Small", fontFamily: "Inter", fontSize: 20, fontWeight: 600 },
    { name: "Body / Regular", fontFamily: "Inter", fontSize: 16, fontWeight: 400 },
    { name: "Body / Medium", fontFamily: "Inter", fontSize: 16, fontWeight: 500 },
    { name: "Label / SemiBold", fontFamily: "Inter", fontSize: 14, fontWeight: 600 },
    { name: "Caption / Regular", fontFamily: "Inter", fontSize: 12, fontWeight: 400 },
    { name: "Mono / Regular", fontFamily: "JetBrains Mono", fontSize: 13, fontWeight: 400 },
  ],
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

// ─── Internal Zeplin API types ─────────────────────────────────────────────────

interface ZPProject {
  id: string;
  name: string;
  platform: string;
  status: string;
}

interface ZPScreen {
  id: string;
  name: string;
  status: string;
  numberOfNotes?: number;
  updated?: number;
  updatedAt?: string;
  image?: { originalUrl?: string };
}

interface ZPComponent {
  id: string;
  name: string;
  updatedAt?: string;
}

interface ZPStyleguide {
  id: string;
  name: string;
}

interface ZPColor {
  name?: string;
  r: number;
  g: number;
  b: number;
  a: number;
}

interface ZPTextStyle {
  name: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color?: ZPColor;
}

interface ZPDesignToken {
  name: string;
  type: string;
  value: { type: string; data: unknown };
}

// ─── Public connector functions ────────────────────────────────────────────────

/**
 * Returns a list of the user's Zeplin projects (exported for Phase 2 use).
 */
export async function getZeplinProjects(
  accessToken: string
): Promise<Array<{ id: string; name: string; platform: string }>> {
  try {
    const data = await zeplinGet<{ projects?: ZPProject[] }>(
      "/projects",
      accessToken
    );
    return (data.projects ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      platform: p.platform,
    }));
  } catch (err) {
    console.error("[zeplin] getZeplinProjects error:", err);
    return [];
  }
}

/**
 * Returns handoff status counts for a given project.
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
      screens: ZPScreen[];
      project?: { name: string };
    }>(`/projects/${projectId}/screens`, accessToken);

    const screens = data.screens ?? [];

    return {
      projectId,
      projectName: data.project?.name ?? "Unknown Project",
      readyForDev: screens.filter((s) => s.status === "ready_for_development").length,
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
 * Returns handoff status across all the user's projects (aggregated).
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
      .filter((r): r is PromiseFulfilledResult<ZeplinHandoff> => r.status === "fulfilled")
      .map((r) => r.value);

    if (!successful.length) return DEMO_HANDOFF;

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
 * Returns a detailed list of screens for a project.
 * Includes status, note count, and last updated timestamp.
 * Used by the ZeplinScreenList primitive.
 */
export async function getZeplinProjectScreens(
  projectId: string,
  accessToken: string
): Promise<ZeplinScreen[]> {
  try {
    const data = await zeplinGet<{ screens?: ZPScreen[] }>(
      `/projects/${projectId}/screens`,
      accessToken
    );

    return (data.screens ?? []).map((s) => {
      const validStatus = ["ready_for_development", "in_development", "implemented"];
      return {
        id: s.id,
        name: s.name,
        status: (validStatus.includes(s.status) ? s.status : "unknown") as ZeplinScreen["status"],
        noteCount: s.numberOfNotes ?? 0,
        updatedAt: s.updatedAt ?? (s.updated ? new Date(s.updated * 1000).toISOString() : new Date().toISOString()),
        imageUrl: s.image?.originalUrl,
      };
    });
  } catch (err) {
    console.warn(`[zeplin] getZeplinProjectScreens failed for ${projectId}:`, err instanceof Error ? err.message : err);
    return DEMO_SCREENS;
  }
}

/**
 * Returns design tokens for a project.
 * Falls back to colors + text styles if design tokens endpoint returns empty.
 */
export async function getZeplinProjectTokens(
  projectId: string,
  accessToken: string
): Promise<ZeplinDesignToken[]> {
  try {
    const data = await zeplinGet<{ designTokens?: ZPDesignToken[] }>(
      `/projects/${projectId}/designtokens`,
      accessToken
    );
    const tokens = data.designTokens ?? [];
    if (tokens.length > 0) {
      return tokens.map((t) => ({
        name: t.name,
        type: t.value?.type === "color" ? "color" :
              t.value?.type === "spacing" ? "spacing" :
              t.value?.type === "typography" ? "typography" : "other",
        value: String(t.value?.data ?? ""),
      }));
    }
    // Fall back to individual endpoints
    return [];
  } catch (err) {
    console.warn(`[zeplin] getZeplinProjectTokens failed for ${projectId}:`, err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Returns colors for a project.
 */
async function getZeplinProjectColors(
  projectId: string,
  accessToken: string
): Promise<ZeplinColor[]> {
  try {
    const data = await zeplinGet<{ colors?: ZPColor[] }>(
      `/projects/${projectId}/colors`,
      accessToken
    );
    return (data.colors ?? []).map((c) => ({
      name: c.name ?? "Unnamed Color",
      r: Math.round(c.r * 255),
      g: Math.round(c.g * 255),
      b: Math.round(c.b * 255),
      a: c.a,
    }));
  } catch (err) {
    console.warn(`[zeplin] getZeplinProjectColors failed for ${projectId}:`, err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Returns text styles for a project.
 */
async function getZeplinProjectTextStyles(
  projectId: string,
  accessToken: string
): Promise<ZeplinTextStyle[]> {
  try {
    const data = await zeplinGet<{ textStyles?: ZPTextStyle[] }>(
      `/projects/${projectId}/textstyles`,
      accessToken
    );
    return (data.textStyles ?? []).map((s) => ({
      name: s.name,
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
    }));
  } catch (err) {
    console.warn(`[zeplin] getZeplinProjectTextStyles failed for ${projectId}:`, err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Aggregates design tokens, colors, and text styles across top 3 projects.
 * Used by roleProfiler contextSignals and DesignTokenGrid/TypographyScale primitives.
 */
export async function getZeplinAllDesignTokens(
  accessToken: string
): Promise<ZeplinDesignTokenSummary> {
  try {
    const projects = await getZeplinProjects(accessToken);
    if (!projects.length) return DEMO_TOKEN_SUMMARY;

    const topProjects = projects.slice(0, 3);
    const projectNames = topProjects.map((p) => p.name);

    const results = await Promise.allSettled(
      topProjects.map((p) =>
        Promise.all([
          getZeplinProjectColors(p.id, accessToken),
          getZeplinProjectTextStyles(p.id, accessToken),
          getZeplinProjectTokens(p.id, accessToken),
        ])
      )
    );

    const allColors: ZeplinColor[] = [];
    const allTextStyles: ZeplinTextStyle[] = [];
    let totalTokenCount = 0;

    results.forEach((r) => {
      if (r.status === "fulfilled") {
        const [colors, textStyles, tokens] = r.value;
        allColors.push(...colors);
        allTextStyles.push(...textStyles);
        totalTokenCount += tokens.length;
      }
    });

    if (allColors.length === 0 && allTextStyles.length === 0) {
      return DEMO_TOKEN_SUMMARY;
    }

    return {
      colorCount: allColors.length,
      textStyleCount: allTextStyles.length,
      tokenCount: totalTokenCount,
      projectNames,
      colors: allColors.slice(0, 20),
      textStyles: allTextStyles.slice(0, 12),
    };
  } catch (err) {
    console.warn("[zeplin] getZeplinAllDesignTokens failed (using demo):", err instanceof Error ? err.message : err);
    return DEMO_TOKEN_SUMMARY;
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
      components: ZPComponent[];
      updatedAt?: string;
    }>(`/styleguides/${styleguideId}/components`, accessToken);

    const components = data.components ?? [];
    const now = Date.now();
    const STALE_DAYS = 30;

    const outdated = components.filter((c) => {
      if (!c.updatedAt) return true;
      const ageDays = (now - new Date(c.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
      return ageDays > STALE_DAYS;
    });

    return {
      totalComponents: components.length,
      outdatedComponents: outdated.length,
      lastSyncedAt: data.updatedAt ?? new Date().toISOString(),
      coveragePercent: components.length > 0
        ? Math.round(((components.length - outdated.length) / components.length) * 100)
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
    const data = await zeplinGet<{ styleguides: ZPStyleguide[] }>(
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
