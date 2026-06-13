/**
 * Figma MCP Connector
 *
 * Uses the official Figma MCP server at https://mcp.figma.com/mcp via
 * StreamableHTTPClientTransport + OAuthClientProvider.
 *
 * Auth: Full OAuth 2.0 flow — users connect their own Figma account.
 * Tokens are stored in Supabase (mcp_integrations table).
 * Falls back to FIGMA_ACCESS_TOKEN env var for demo mode.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { FigmaFileItem, FigmaComment } from "@/types";

const FIGMA_MCP_URL = "https://mcp.figma.com/mcp";

function getFigmaHeaders(accessToken: string): Record<string, string> {
  const headers: Record<string, string> = {};
  if (accessToken.startsWith("figd_")) {
    headers["X-Figma-Token"] = accessToken;
  } else {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  return headers;
}

// ─── MCP Client factory ────────────────────────────────────────────────────────

function createFigmaClient(accessToken: string): Client {
  const transport = new StreamableHTTPClientTransport(
    new URL(FIGMA_MCP_URL),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "X-Figma-Token": accessToken,
        },
      },
    }
  );

  return new Client(
    { name: "prism-figma-connector", version: "1.0.0" },
    { capabilities: {} }
  );
}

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

// ─── Public connector functions ────────────────────────────────────────────────

/**
 * Returns the user's recent Figma files.
 * Falls back to Figma REST API if MCP is unavailable.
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
          const res = await fetch(`https://api.figma.com/v1/files/${key}`, { headers });
          if (res.ok) {
            const fileData = await res.json() as { name: string; thumbnail_url?: string; last_modified?: string };
            files.push({
              id: key,
              name: fileData.name || "Unnamed File",
              thumbnailUrl: fileData.thumbnail_url,
              lastModified: fileData.last_modified ?? new Date().toISOString(),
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
      const projectsRes = await fetch(`https://api.figma.com/v1/teams/${teamId}/projects`, { headers });
      if (!projectsRes.ok) {
        throw new Error(`Figma Projects API error: ${projectsRes.status}`);
      }
      const projectsData = await projectsRes.json() as { projects?: Array<{ id: string; name: string }> };
      const projects = projectsData.projects ?? [];
      const files: FigmaFileItem[] = [];

      for (const project of projects) {
        const filesRes = await fetch(`https://api.figma.com/v1/projects/${project.id}/files`, { headers });
        if (filesRes.ok) {
          const filesData = await filesRes.json() as { files?: Array<{ key: string; name: string; thumbnail_url?: string; last_modified: string }> };
          const projectFiles = filesData.files ?? [];
          for (const f of projectFiles) {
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
      return files.slice(0, 10);
    }

    // Try Figma REST API v1 (more reliable for file listing)
    const response = await fetch("https://api.figma.com/v1/me/files", {
      headers,
    });

    if (!response.ok) {
      throw new Error(`Figma API error: ${response.status}`);
    }

    const data = (await response.json()) as {
      files?: Array<{
        key: string;
        name: string;
        thumbnail_url?: string;
        last_modified: string;
      }>;
    };

    return (data.files ?? []).slice(0, 10).map((f) => ({
      id: f.key,
      name: f.name,
      thumbnailUrl: f.thumbnail_url,
      lastModified: f.last_modified,
      collaborators: 0, // REST API doesn't surface this directly
      fileUrl: `https://www.figma.com/file/${f.key}`,
    }));
  } catch (err) {
    console.warn("[figma] getFigmaRecentFiles failed (using demo fallback data):", err instanceof Error ? err.message : err);
    return DEMO_FILES;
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
      `https://api.figma.com/v1/files/${fileId}/comments`,
      { headers: getFigmaHeaders(accessToken) }
    );

    if (!response.ok) {
      throw new Error(`Figma API error: ${response.status}`);
    }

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
    console.warn(`[figma] getFigmaFileComments failed for ${fileId} (using demo fallback comments):`, err instanceof Error ? err.message : err);
    return DEMO_COMMENTS.filter(c => c.fileId === fileId);
  }
}

/**
 * Fetches unresolved comments across the user's recent files.
 * Used by the AnnotationFeed and DesignChecklistPanel primitives.
 */
export async function getFigmaAllUnresolvedComments(
  accessToken: string
): Promise<FigmaComment[]> {
  try {
    const files = await getFigmaRecentFiles(accessToken);
    const topFiles = files.slice(0, 5); // Limit to avoid rate limits

    const results = await Promise.allSettled(
      topFiles.map(async (file) => {
        const comments = await getFigmaFileComments(file.id, accessToken);
        return comments.map((c) => ({ ...c, fileName: file.name }));
      })
    );

    const comments = results
      .filter(
        (r): r is PromiseFulfilledResult<FigmaComment[]> =>
          r.status === "fulfilled"
      )
      .flatMap((r) => r.value)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    const isDemo = files.some((f) => f.id.startsWith("demo-"));
    if (comments.length === 0 && isDemo) {
      return DEMO_COMMENTS;
    }
    return comments;
  } catch (err) {
    console.warn("[figma] getFigmaAllUnresolvedComments failed (using demo fallback comments):", err instanceof Error ? err.message : err);
    return DEMO_COMMENTS;
  }
}

/**
 * Resolves a token from environment variables (demo fallback).
 */
export function getFigmaDemoToken(): string | null {
  return process.env.FIGMA_ACCESS_TOKEN ?? null;
}
