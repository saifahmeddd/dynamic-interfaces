/**
 * POST /api/agent
 *
 * Runs the LangGraph agent and streams AG-UI events via Server-Sent Events.
 *
 * Request body: { role: "pm" | "designer", userId?: string }
 *
 * Event stream format (text/event-stream):
 *   data: {"type":"AGENT_THINKING","message":"..."}
 *   data: {"type":"TOOL_CALL_START","tool":"SprintTimeline","args":{"slot":"main-panel"}}
 *   data: {"type":"TOOL_CALL_END","tool":"SprintTimeline","result":{...}}
 *   data: {"type":"RUN_FINISHED"}
 */

import { NextRequest } from "next/server";
import { compiledAgent } from "@/lib/agent/graph";
import { getPreferences } from "@/lib/connectors/supabase";
import type { Role } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: { role?: string; userId?: string; workspaceId?: string; userPrompt?: string; currentLayout?: Record<string, unknown> } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch (err) {
    // Return a bad request response for empty or malformed requests
    return Response.json({ error: "Empty or invalid JSON body" }, { status: 400 });
  }
  const role = body.role as Role | undefined;
  const userId = body.userId ?? "demo-user";
  let workspaceId = body.workspaceId ?? null;
  const userPrompt = body.userPrompt;
  const currentLayout = body.currentLayout;

  if (!workspaceId) {
    try {
      const { createClient } = await import("@/lib/supabase/server");
      const supabase = await createClient();
      const { data: ws } = await (supabase as any)
        .from("workspaces")
        .select("id")
        .eq("slug", "halyo")
        .maybeSingle();
      if (ws) {
        workspaceId = ws.id;
      } else {
        const { data: firstWs } = await (supabase as any)
          .from("workspaces")
          .select("id")
          .limit(1)
          .maybeSingle();
        if (firstWs) workspaceId = firstWs.id;
      }
    } catch (err) {
      console.warn("[agent/route] Failed to resolve default workspaceId:", err);
    }
  }

  const layoutSummary = currentLayout
    ? Object.entries(currentLayout)
        .map(([slot, items]) => `${slot}:${Array.isArray(items) ? items.map((p: Record<string, unknown>) => p.primitive).join("+") || "—" : "—"}`)
        .join(" ")
    : "none";
  console.log(`[agent] role=${role} workspaceId=${workspaceId} prompt=${userPrompt ? `"${userPrompt}"` : "none"} layout=[${layoutSummary}]`);

  if (!role || !["pm", "designer", "engineer", "cto"].includes(role)) {
    return Response.json({ error: "Invalid or missing role" }, { status: 400 });
  }

  // Create the SSE stream
  const encoder = new TextEncoder();
  let streamController: ReadableStreamDefaultController<Uint8Array>;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      streamController = controller;
    },
    cancel() {
      // Client disconnected
    },
  });

  function emit(event: Record<string, unknown>) {
    const data = `data: ${JSON.stringify(event)}\n\n`;
    try {
      streamController.enqueue(encoder.encode(data));
    } catch {
      // Stream already closed — ignore
    }
  }

  // Run the agent asynchronously (non-blocking).
  // The outer .catch() is a last-resort safety net: if any error escapes the
  // internal try/catch (e.g. ECONNRESET from an aborted undici socket), it is
  // caught here instead of becoming an uncaughtException at the process level.
  const aborted = { current: false };
  request.signal?.addEventListener("abort", () => { aborted.current = true; });

  const runAgent = async () => {
    // Load user preferences before planning so the agent can respect them
    const prefs = await getPreferences(userId, role);

    try {
      await compiledAgent.invoke({
        role,
        userId,
        workspaceId,
        tokens: {},
        intentProfile: (prefs.pinned.length > 0 || prefs.dismissed.length > 0 || userPrompt)
          ? {
              role,
              focusMode: "planning" as const,
              urgencyLevel: 2 as const,
              contextSignals: {
                ...(prefs.pinned.length > 0 ? { pinnedPrimitives: prefs.pinned } : {}),
                ...(prefs.dismissed.length > 0 ? { dismissedPrimitives: prefs.dismissed } : {}),
                ...(userPrompt ? { userPrompt } : {}),
                ...(currentLayout ? { currentLayout } : {}),
              },
              timestamp: Date.now(),
            }
          : null,
        layoutSpec: null,
        slots: {
          "top-bar": [],
          "main-panel": [],
          "side-panel": [],
          "bottom-feed": [],
        },
        streamWriter: emit,
      });
    } catch (err) {
      const isAbortError =
        (err instanceof Error && (err.name === "AbortError" || (err as NodeJS.ErrnoException).code === "ECONNRESET"));
      if (!isAbortError) {
        console.error("[agent/route] Agent error:", err);
      }
      if (!aborted.current) {
        emit({
          type: "AGENT_THINKING",
          message: "Something went wrong — using defaults.",
        });
        emit({ type: "RUN_FINISHED", message: undefined });
      }
    } finally {
      try {
        streamController.close();
      } catch {
        // Already closed
      }
    }
  };

  void runAgent().catch((err) => {
    const isAbortError =
      err instanceof Error &&
      (err.name === "AbortError" || (err as NodeJS.ErrnoException).code === "ECONNRESET");
    if (!isAbortError) {
      console.error("[agent/route] Unhandled runAgent error:", err);
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
