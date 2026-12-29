/**
 * POST /api/primitive
 *
 * Refreshes a single primitive's data on demand.
 * Used by PrimitiveRenderer's refresh button.
 *
 * Request body: { primitive: PrimitiveName, workspaceId?: string }. Needs a Supabase session
 * unless DEMO_MODE=1.
 * Response: { data: unknown, fetchedAt: number } | { error: string }
 */

import { NextRequest } from "next/server";
import { fetchDataForPrimitive } from "@/lib/agent/nodes/dataHydrator";
import { resolveIntegrationToken } from "@/lib/connectors/integrations";
import { getFigmaDemoToken } from "@/lib/connectors/figma";
import { getZeplinDemoToken } from "@/lib/connectors/zeplin";
import { getClickUpDemoToken } from "@/lib/connectors/clickup";
import { resolveCaller, SHARED_CONNECTOR_USER } from "@/lib/auth/caller";
import { DEMO_MODE } from "@/lib/demo/mode";
import type { PrimitiveName } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: { primitive?: string; workspaceId?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const primitive = body.primitive as PrimitiveName | undefined;
  if (!primitive) {
    return Response.json({ error: "Missing primitive" }, { status: 400 });
  }

  let workspaceId: string | null = null;
  if (!DEMO_MODE) {
    const caller = await resolveCaller(body.workspaceId);
    if (!caller.ok) return Response.json({ error: caller.error }, { status: caller.status });
    workspaceId = caller.workspaceId;
  }

  try {
    const [figma, clickup, zeplin] = DEMO_MODE
      ? [null, null, null]
      : await Promise.all([
          resolveIntegrationToken(SHARED_CONNECTOR_USER, "figma", getFigmaDemoToken()),
          resolveIntegrationToken(SHARED_CONNECTOR_USER, "clickup", getClickUpDemoToken()),
          resolveIntegrationToken(SHARED_CONNECTOR_USER, "zeplin", getZeplinDemoToken()),
        ]);

    const data = await fetchDataForPrimitive(primitive, {
      figma,
      clickup,
      zeplin,
      github: process.env.GITHUB_TOKEN ?? null,
      linear: process.env.LINEAR_API_KEY ?? null,
      sentry: process.env.SENTRY_AUTH_TOKEN ?? null,
      render: process.env.RENDER_API_KEY ?? null,
      notion: process.env.NOTION_API_KEY ?? null,
    }, { workspaceId });

    return Response.json({ data, fetchedAt: Date.now() });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Fetch failed" },
      { status: 500 }
    );
  }
}
