/**
 * POST /api/primitive
 *
 * Refreshes a single primitive's data on demand.
 * Used by PrimitiveRenderer's refresh button.
 *
 * Request body: { primitive: PrimitiveName, userId?: string }
 * Response: { data: unknown, fetchedAt: number } | { error: string }
 */

import { NextRequest } from "next/server";
import { fetchDataForPrimitive } from "@/lib/agent/nodes/dataHydrator";
import { resolveIntegrationToken } from "@/lib/connectors/integrations";
import { getFigmaDemoToken } from "@/lib/connectors/figma";
import { getZeplinDemoToken } from "@/lib/connectors/zeplin";
import { getClickUpDemoToken } from "@/lib/connectors/clickup";
import type { PrimitiveName } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: { primitive?: string; userId?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const primitive = body.primitive as PrimitiveName | undefined;
  if (!primitive) {
    return Response.json({ error: "Missing primitive" }, { status: 400 });
  }

  try {
    const userId = body.userId ?? "demo-user";
    const [figma, clickup, zeplin] = await Promise.all([
      resolveIntegrationToken(userId, "figma", getFigmaDemoToken()),
      resolveIntegrationToken(userId, "clickup", getClickUpDemoToken()),
      resolveIntegrationToken(userId, "zeplin", getZeplinDemoToken()),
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
    });

    return Response.json({ data, fetchedAt: Date.now() });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Fetch failed" },
      { status: 500 }
    );
  }
}
