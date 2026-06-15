/**
 * Figma Connector
 *
 * Uses the Figma REST API directly.
 *
 * Auth: Full OAuth 2.0 flow — users connect their own Figma account.
 * Tokens are stored in Supabase (mcp_integrations table).
 * Falls back to FIGMA_ACCESS_TOKEN env var for demo mode.
 *
 * Phase 2 additions:
 * - getFigmaFileVariables: Reads design tokens via Variables API (file_variables:read scope)
 * - getFigmaFileStyles: Reads published styles (FILL, TEXT, EFFECT, GRID)
 * - getFigmaFileComponents: Reads published components (stale detection at 30 days)
 * - getFigmaAllDesignTokens: Aggregates tokens/styles/components across top 3 files
 *
 * Design Token Setup Note:
 * To populate design tokens in Figma: open your file, go to the Variables panel
 * (right sidebar → Local Variables), create a Collection, and add Color/Number/String
 * variables. Organize into groups using "/" separators (e.g. "Color/Primary/500").
 * Once published, GET /v1/files/:key/variables/local returns them with resolved values.
 */

import type {
  FigmaFileItem,
  FigmaComment,
  FigmaVariable,
  FigmaVariableCollection,
  FigmaStyle,
  FigmaComponent,
  FigmaDesignTokenSummary,
} from "@/types";

const FIGMA_API_BASE = "https://api.figma.com/v1";
const STALE_DAYS = 30;

function getFigmaHeaders(accessToken: string): Record<string, string> {
  const headers: Record<string, string> = {};
  if (accessToken.startsWith("figd_")) {
    headers["X-Figma-Token"] = accessToken;
  } else {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  return headers;
}

async function figmaGet<T>(
  path: string,
  accessToken: string
): Promise<T> {
  const response = await fetch(`${FIGMA_API_BASE}${path}`, {
    headers: getFigmaHeaders(accessToken),
  });
  if (!response.ok) {
    throw new Error(`Figma API error ${response.status} on ${path}`);
  }
  return response.json() as Promise<T>;
}

async function isUsableFigmaFileKey(fileKey: string, accessToken: string): Promise<boolean> {
  try {
    const response = await fetch(`${FIGMA_API_BASE}/files/${fileKey}`, {
      headers: getFigmaHeaders(accessToken),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// ─── Demo data ─────────────────────────────────────────────────────────────────

const DEMO_FILES: FigmaFileItem[] = [
  {
    id: "demo-file-1",
    name: "Design System — Web & Mobile (v2.4)",
    thumbnailUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=60",
    lastModified: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    collaborators: 4,
    fileUrl: "https://www.figma.com/file/demo-file-1",
  },
  {
    id: "demo-file-2",
    name: "Dashboard Screens — Iteration 3",
    thumbnailUrl: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=120&auto=format&fit=crop&q=60",
    lastModified: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    collaborators: 2,
    fileUrl: "https://www.figma.com/file/demo-file-2",
  },
  {
    id: "demo-file-3",
    name: "Onboarding Flow UX Map",
    thumbnailUrl: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=120&auto=format&fit=crop&q=60",
    lastModified: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
    collaborators: 3,
    fileUrl: "https://www.figma.com/file/demo-file-3",
  }
];

const DEMO_COMMENTS: FigmaComment[] = [
  {
    id: "c1",
    message: "We need to update the padding on the primary button in the hero section to match the 16px grid standard.",
    author: "Sarah Chen (Lead PM)",
    fileId: "demo-file-2",
    fileName: "Dashboard Screens — Iteration 3",
    createdAt: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
    resolved: false,
  },
  {
    id: "c2",
    message: "Should we use a skeleton loading state here instead of a spinner? It would feel much more premium.",
    author: "Marcus Vance (Engineering Lead)",
    fileId: "demo-file-2",
    fileName: "Dashboard Screens — Iteration 3",
    createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    resolved: false,
  },
  {
    id: "c3",
    message: "This SVG export has some weird path grouping issues. Can we re-export it with clean outlines?",
    author: "Elena Rostova (Senior Frontend)",
    fileId: "demo-file-1",
    fileName: "Design System — Web & Mobile (v2.4)",
    createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    resolved: false,
  }
];

const DEMO_TOKEN_SUMMARY: FigmaDesignTokenSummary = {
  colorCount: 48,
  textStyleCount: 12,
  componentCount: 67,
  staleComponentCount: 4,
  totalVariables: 142,
  topFileNames: ["Design System — Web & Mobile (v2.4)", "Dashboard Screens — Iteration 3"],
  collections: [
    {
      id: "coll-1",
      name: "Primitives",
      modes: ["Default"],
      variables: [
        { id: "v1", name: "Color/Primary/500", resolvedType: "COLOR", value: { r: 0.133, g: 0.416, b: 0.965, a: 1 } },
        { id: "v2", name: "Color/Primary/400", resolvedType: "COLOR", value: { r: 0.373, g: 0.588, b: 0.980, a: 1 } },
        { id: "v3", name: "Color/Neutral/900", resolvedType: "COLOR", value: { r: 0.071, g: 0.086, b: 0.102, a: 1 } },
        { id: "v4", name: "Color/Neutral/100", resolvedType: "COLOR", value: { r: 0.953, g: 0.961, b: 0.973, a: 1 } },
        { id: "v5", name: "Color/Success/500", resolvedType: "COLOR", value: { r: 0.133, g: 0.773, b: 0.369, a: 1 } },
        { id: "v6", name: "Color/Warning/500", resolvedType: "COLOR", value: { r: 0.961, g: 0.620, b: 0.043, a: 1 } },
        { id: "v7", name: "Color/Danger/500", resolvedType: "COLOR", value: { r: 0.937, g: 0.267, b: 0.267, a: 1 } },
        { id: "v8", name: "Spacing/4", resolvedType: "FLOAT", value: 4 },
        { id: "v9", name: "Spacing/8", resolvedType: "FLOAT", value: 8 },
        { id: "v10", name: "Spacing/16", resolvedType: "FLOAT", value: 16 },
      ],
    },
    {
      id: "coll-2",
      name: "Semantic",
      modes: ["Light", "Dark"],
      variables: [
        { id: "v11", name: "Background/Primary", resolvedType: "COLOR", value: { r: 1, g: 1, b: 1, a: 1 } },
        { id: "v12", name: "Background/Surface", resolvedType: "COLOR", value: { r: 0.969, g: 0.973, b: 0.980, a: 1 } },
        { id: "v13", name: "Text/Primary", resolvedType: "COLOR", value: { r: 0.071, g: 0.086, b: 0.102, a: 1 } },
        { id: "v14", name: "Text/Secondary", resolvedType: "COLOR", value: { r: 0.373, g: 0.404, b: 0.455, a: 1 } },
      ],
    },
  ],
  styles: [
    { key: "s1", name: "H1/Bold", styleType: "TEXT", description: "Heading 1, 32px, 700" },
    { key: "s2", name: "H2/SemiBold", styleType: "TEXT", description: "Heading 2, 24px, 600" },
    { key: "s3", name: "Body/Regular", styleType: "TEXT", description: "Body text, 16px, 400" },
    { key: "s4", name: "Body/Medium", styleType: "TEXT", description: "Body text, 16px, 500" },
    { key: "s5", name: "Caption/Regular", styleType: "TEXT", description: "Caption, 12px, 400" },
    { key: "s6", name: "Label/SemiBold", styleType: "TEXT", description: "Label, 14px, 600" },
    { key: "s7", name: "Fill/Primary", styleType: "FILL", description: "Primary brand fill" },
    { key: "s8", name: "Fill/Surface", styleType: "FILL", description: "Card surface fill" },
  ],
  components: [
    { key: "c1", name: "Button/Primary", description: "Primary action button", updatedAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString() },
    { key: "c2", name: "Button/Secondary", description: "Secondary action button", updatedAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString() },
    { key: "c3", name: "Input/Text", description: "Text input field", updatedAt: new Date(Date.now() - 45 * 24 * 3600 * 1000).toISOString() }, // stale
    { key: "c4", name: "Card/Default", description: "Standard card container", updatedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString() },
    { key: "c5", name: "Badge/Status", description: "Status indicator badge", updatedAt: new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString() }, // stale
  ],
};

interface FigmaFileResponse {
  name: string;
  lastModified?: string;
  last_modified?: string;
  thumbnailUrl?: string;
  thumbnail_url?: string;
  styles?: Record<string, {
    key?: string;
    name: string;
    styleType?: string;
    style_type?: string;
    description?: string;
  }>;
  components?: Record<string, {
    key?: string;
    name: string;
    description?: string;
  }>;
  document?: {
    children?: Array<{
      id: string;
      name: string;
      type: string;
      children?: Array<{ id: string; name: string; type: string }>;
    }>;
  };
}

interface FigmaVersionResponse {
  versions?: Array<{
    id: string;
    created_at: string;
    label: string;
    description?: string;
    user?: {
      handle?: string;
      email?: string;
    };
  }>;
}

function isConfiguredDemoToken(accessToken: string): boolean {
  return accessToken === (process.env.FIGMA_ACCESS_TOKEN ?? "");
}

// ─── Public connector functions ────────────────────────────────────────────────

/**
 * Returns the user's recent Figma files.
 */
export async function getFigmaRecentFiles(
  accessToken: string
): Promise<FigmaFileItem[]> {
  try {
    const headers = getFigmaHeaders(accessToken);
    const teamId = process.env.FIGMA_TEAM_ID;
    const fileKeysEnv = process.env.FIGMA_FILE_KEYS;

    if (fileKeysEnv) {
      const keys = fileKeysEnv.split(",").map(k => k.trim()).filter(Boolean);
      const files: FigmaFileItem[] = [];
      for (const key of keys) {
        try {
          const res = await fetch(`${FIGMA_API_BASE}/files/${key}`, { headers });
          if (res.ok) {
            const fileData = await res.json() as FigmaFileResponse;
            files.push({
              id: key,
              name: fileData.name || "Unnamed File",
              thumbnailUrl: fileData.thumbnail_url ?? fileData.thumbnailUrl,
              lastModified: fileData.last_modified ?? fileData.lastModified ?? new Date().toISOString(),
              collaborators: 0,
              fileUrl: `https://www.figma.com/file/${key}`,
            });
          }
        } catch (err) {
          console.warn(`[figma] Failed to fetch file ${key}:`, err);
        }
      }
      if (files.length > 0) return files;
    }

    if (teamId) {
      const projectsRes = await fetch(`${FIGMA_API_BASE}/teams/${teamId}/projects`, { headers });
      if (!projectsRes.ok) throw new Error(`Figma Projects API error: ${projectsRes.status}`);
      const projectsData = await projectsRes.json() as { projects?: Array<{ id: string; name: string }> };
      const projects = projectsData.projects ?? [];
      const files: FigmaFileItem[] = [];

      for (const project of projects) {
        const filesRes = await fetch(`${FIGMA_API_BASE}/projects/${project.id}/files`, { headers });
        if (filesRes.ok) {
          const filesData = await filesRes.json() as { files?: Array<{ key: string; name: string; thumbnail_url?: string; last_modified: string }> };
          for (const f of filesData.files ?? []) {
            if (!(await isUsableFigmaFileKey(f.key, accessToken))) continue;
            files.push({
              id: f.key,
              name: f.name,
              thumbnailUrl: f.thumbnail_url,
              lastModified: f.last_modified,
              collaborators: 0,
              fileUrl: `https://www.figma.com/file/${f.key}`,
            });
          }
        }
      }
      if (files.length) return files.slice(0, 10);
    }

    const response = await fetch(`${FIGMA_API_BASE}/me/files`, { headers });
    if (!response.ok) throw new Error(`Figma API error: ${response.status}`);

    const data = (await response.json()) as {
      files?: Array<{ key: string; name: string; thumbnail_url?: string; last_modified: string }>;
    };

    return (data.files ?? []).slice(0, 10).map((f) => ({
      id: f.key,
      name: f.name,
      thumbnailUrl: f.thumbnail_url,
      lastModified: f.last_modified,
      collaborators: 0,
      fileUrl: `https://www.figma.com/file/${f.key}`,
    }));
  } catch (err) {
    console.warn("[figma] getFigmaRecentFiles failed (using demo fallback data):", err instanceof Error ? err.message : err);
    return isConfiguredDemoToken(accessToken) ? DEMO_FILES : [];
  }
}

/**
 * Returns unresolved comments for a Figma file.
 */
export async function getFigmaFileComments(
  fileId: string,
  accessToken: string
): Promise<FigmaComment[]> {
  try {
    const response = await fetch(
      `${FIGMA_API_BASE}/files/${fileId}/comments`,
      { headers: getFigmaHeaders(accessToken) }
    );

    if (!response.ok) throw new Error(`Figma API error: ${response.status}`);

    const data = (await response.json()) as {
      comments?: Array<{
        id: string;
        message: string;
        user: { handle: string };
        created_at: string;
        resolved_at?: string | null;
      }>;
    };

    return (data.comments ?? [])
      .filter((c) => !c.resolved_at)
      .map((c) => ({
        id: c.id,
        message: c.message,
        author: c.user.handle,
        fileId,
        fileName: "",
        createdAt: c.created_at,
        resolved: false,
      }));
  } catch (err) {
    console.warn(`[figma] getFigmaFileComments failed for ${fileId}:`, err instanceof Error ? err.message : err);
    return isConfiguredDemoToken(accessToken) ? DEMO_COMMENTS.filter(c => c.fileId === fileId) : [];
  }
}

/**
 * Fetches unresolved comments across the user's recent files.
 */
export async function getFigmaAllUnresolvedComments(
  accessToken: string
): Promise<FigmaComment[]> {
  try {
    const files = await getFigmaRecentFiles(accessToken);
    const topFiles = files.slice(0, 5);

    const results = await Promise.allSettled(
      topFiles.map(async (file) => {
        const comments = await getFigmaFileComments(file.id, accessToken);
        return comments.map((c) => ({ ...c, fileName: file.name }));
      })
    );

    const comments = results
      .filter((r): r is PromiseFulfilledResult<FigmaComment[]> => r.status === "fulfilled")
      .flatMap((r) => r.value)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const isDemo = files.some((f) => f.id.startsWith("demo-"));
    if (comments.length === 0 && isDemo) return DEMO_COMMENTS;
    return comments;
  } catch (err) {
    console.warn("[figma] getFigmaAllUnresolvedComments failed:", err instanceof Error ? err.message : err);
    return isConfiguredDemoToken(accessToken) ? DEMO_COMMENTS : [];
  }
}

/**
 * Fetches design token variables from a Figma file.
 * This endpoint is Enterprise-only in Figma's REST API.
 * Returns variable collections with resolved values per mode.
 */
export async function getFigmaFileVariables(
  fileKey: string,
  accessToken: string
): Promise<FigmaVariableCollection[]> {
  try {
    const data = await figmaGet<{
      meta: {
        variableCollections: Record<string, {
          id: string;
          name: string;
          modes: Array<{ modeId: string; name: string }>;
          variableIds: string[];
          defaultModeId: string;
        }>;
        variables: Record<string, {
          id: string;
          name: string;
          resolvedType: string;
          valuesByMode: Record<string, unknown>;
          hiddenFromPublishing?: boolean;
        }>;
      };
    }>(`/files/${fileKey}/variables/local`, accessToken);

    const { variableCollections, variables } = data.meta;

    return Object.values(variableCollections).map((coll) => {
      const defaultMode = coll.modes[0]?.modeId ?? "";
      const collVars: FigmaVariable[] = coll.variableIds
        .map((varId) => {
          const v = variables[varId];
          if (!v || v.hiddenFromPublishing) return null;
          const rawValue = v.valuesByMode[defaultMode] ?? v.valuesByMode[Object.keys(v.valuesByMode)[0]];
          let value: FigmaVariable["value"] = String(rawValue ?? "");
          if (v.resolvedType === "COLOR" && rawValue && typeof rawValue === "object") {
            const c = rawValue as { r?: number; g?: number; b?: number; a?: number };
            value = { r: c.r ?? 0, g: c.g ?? 0, b: c.b ?? 0, a: c.a ?? 1 };
          } else if (v.resolvedType === "FLOAT") {
            value = typeof rawValue === "number" ? rawValue : parseFloat(String(rawValue));
          }
          return {
            id: v.id,
            name: v.name,
            resolvedType: v.resolvedType as FigmaVariable["resolvedType"],
            value,
          };
        })
        .filter((v): v is FigmaVariable => v !== null);

      return {
        id: coll.id,
        name: coll.name,
        modes: coll.modes.map((m) => m.name),
        variables: collVars,
      };
    });
  } catch (err) {
    console.warn(`[figma] getFigmaFileVariables failed for ${fileKey}:`, err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Fetches published styles from a Figma file.
 * Returns FILL (color), TEXT (typography), EFFECT (shadow/blur), GRID styles.
 */
export async function getFigmaFileStyles(
  fileKey: string,
  accessToken: string
): Promise<FigmaStyle[]> {
  try {
    const data = await figmaGet<FigmaFileResponse>(`/files/${fileKey}`, accessToken);
    return Object.values(data.styles ?? {}).map((style) => ({
      key: style.key ?? "",
      name: style.name,
      styleType: (style.style_type ?? style.styleType ?? "FILL") as FigmaStyle["styleType"],
      description: style.description ?? "",
    }));
  } catch (err) {
    console.warn(`[figma] getFigmaFileStyles failed for ${fileKey}:`, err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Fetches published components from a Figma file.
 * Components not updated in 30+ days are considered stale.
 */
export async function getFigmaFileComponents(
  fileKey: string,
  accessToken: string
): Promise<FigmaComponent[]> {
  try {
    const data = await figmaGet<FigmaFileResponse>(`/files/${fileKey}`, accessToken);
    const updatedAt = data.last_modified ?? data.lastModified ?? new Date().toISOString();
    return Object.values(data.components ?? {}).map((component) => ({
      key: component.key ?? "",
      name: component.name,
      description: component.description ?? "",
      updatedAt,
    }));
  } catch (err) {
    console.warn(`[figma] getFigmaFileComponents failed for ${fileKey}:`, err instanceof Error ? err.message : err);
    return [];
  }
}

export async function getFigmaFilePageStructure(
  fileKey: string,
  accessToken: string
): Promise<Array<{ id: string; name: string; frames: string[] }>> {
  try {
    const data = await figmaGet<FigmaFileResponse>(`/files/${fileKey}?depth=2`, accessToken);
    const pages = data.document?.children ?? [];
    return pages
      .filter((page) => page.type === "CANVAS")
      .map((page) => ({
        id: page.id,
        name: page.name,
        frames: (page.children ?? [])
          .filter((child) => ["FRAME", "SECTION", "COMPONENT_SET", "COMPONENT"].includes(child.type))
          .map((child) => child.name),
      }));
  } catch (err) {
    console.warn(`[figma] getFigmaFilePageStructure failed for ${fileKey}:`, err instanceof Error ? err.message : err);
    return [];
  }
}

export async function getFigmaFileVersions(
  fileKey: string,
  accessToken: string
): Promise<Array<{ version: string; description: string; author: string; timestamp: string }>> {
  try {
    const data = await figmaGet<FigmaVersionResponse>(`/files/${fileKey}/versions`, accessToken);
    return (data.versions ?? []).slice(0, 10).map((version) => ({
      version: version.label || version.id,
      description: version.description || "No description provided.",
      author: version.user?.handle || version.user?.email || "Unknown author",
      timestamp: version.created_at,
    }));
  } catch (err) {
    console.warn(`[figma] getFigmaFileVersions failed for ${fileKey}:`, err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Aggregates design tokens, styles, and components across the top 3 recent files.
 * Used by roleProfiler for contextSignals and by dataHydrator for DesignTokenGrid
 * and ComponentLibraryStatus primitives.
 */
export async function getFigmaAllDesignTokens(
  accessToken: string
): Promise<FigmaDesignTokenSummary> {
  try {
    const files = await getFigmaRecentFiles(accessToken);
    const isDemo = files.some((f) => f.id.startsWith("demo-"));
    if (isDemo) return DEMO_TOKEN_SUMMARY;

    const topFiles = files.slice(0, 3);
    const topFileNames = topFiles.map((f) => f.name);

    const results = await Promise.allSettled(
      topFiles.map((file) =>
        Promise.all([
          getFigmaFileVariables(file.id, accessToken),
          getFigmaFileStyles(file.id, accessToken),
          getFigmaFileComponents(file.id, accessToken),
        ])
      )
    );

    const allCollections: FigmaVariableCollection[] = [];
    const allStyles: FigmaStyle[] = [];
    const allComponents: FigmaComponent[] = [];

    results.forEach((r) => {
      if (r.status === "fulfilled") {
        const [collections, styles, components] = r.value;
        allCollections.push(...collections);
        allStyles.push(...styles);
        allComponents.push(...components);
      }
    });

    const now = Date.now();
    const staleComponents = allComponents.filter((c) => {
      const ageDays = (now - new Date(c.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
      return ageDays > STALE_DAYS;
    });

    const allVariables = allCollections.flatMap((c) => c.variables);
    const colorVars = allVariables.filter((v) => v.resolvedType === "COLOR");
    const textStyles = allStyles.filter((s) => s.styleType === "TEXT");

    return {
      colorCount: colorVars.length,
      textStyleCount: textStyles.length,
      componentCount: allComponents.length,
      staleComponentCount: staleComponents.length,
      totalVariables: allVariables.length,
      topFileNames,
      collections: allCollections,
      styles: allStyles,
      components: allComponents,
    };
  } catch (err) {
    console.warn("[figma] getFigmaAllDesignTokens failed:", err instanceof Error ? err.message : err);
    return isConfiguredDemoToken(accessToken)
      ? DEMO_TOKEN_SUMMARY
      : {
          colorCount: 0,
          textStyleCount: 0,
          componentCount: 0,
          staleComponentCount: 0,
          totalVariables: 0,
          topFileNames: [],
          collections: [],
          styles: [],
          components: [],
        };
  }
}

/**
 * Resolves a token from environment variables (demo fallback).
 */
export function getFigmaDemoToken(): string | null {
  return process.env.FIGMA_ACCESS_TOKEN ?? null;
}
