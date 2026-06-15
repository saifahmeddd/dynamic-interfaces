/**
 * POST /api/agent/chat
 *
 * Runtime layout customization endpoint.
 * Accepts a user message + current role + current slots, returns an SSE stream
 * of AG-UI events (same format as /api/agent) so the frontend Zustand store
 * handles all events without any changes.
 *
 * Request body:
 *   {
 *     messages: { role: "user" | "assistant", content: string }[],
 *     role: "pm" | "designer" | "engineer" | "cto",
 *     currentSlots: Record<SlotName, PrimitiveConfig[]>,  // current dashboard state
 *     userId?: string
 *   }
 *
 * Event stream (text/event-stream):
 *   data: {"type":"AGENT_THINKING","message":"..."}
 *   data: {"type":"CHAT_MESSAGE","role":"assistant","content":"..."}
 *   data: {"type":"TOOL_CALL_START","tool":"BurndownChart","args":{"slot":"side-panel"}}
 *   data: {"type":"TOOL_CALL_END","tool":"BurndownChart","result":{...}}
 *   data: {"type":"LAYOUT_UPDATED"}
 *   data: {"type":"RUN_FINISHED"}
 */

import { NextRequest } from "next/server";
import { compiledChatAgent } from "@/lib/agent/chatGraph";
import type { Role, SlotName, PrimitiveConfig } from "@/types";
import { createAdminClient } from "@/lib/supabase/server";
import { getGitHubToken } from "@/lib/connectors/github";
import { getLinearToken } from "@/lib/connectors/linear";
import { getSentryToken } from "@/lib/connectors/sentry";
import { getRenderToken } from "@/lib/connectors/render";
import { getNotionToken } from "@/lib/connectors/notion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: {
    messages?: { role: "user" | "assistant"; content: string }[];
    role?: string;
    currentSlots?: Record<SlotName, PrimitiveConfig[]>;
    userId?: string;
    workspaceId?: string;
  } = {};

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Empty or invalid JSON body" },
      { status: 400 }
    );
  }

  const role = body.role as Role | undefined;
  const userId = body.userId ?? "demo-user";
  let workspaceId = body.workspaceId ?? null;
  const messages = body.messages ?? [];
  const currentSlots = body.currentSlots ?? {
    "top-bar": [],
    "main-panel": [],
    "side-panel": [],
    "bottom-feed": [],
  };

  if (!role || !["pm", "designer", "engineer", "cto"].includes(role)) {
    return Response.json({ error: "Invalid or missing role" }, { status: 400 });
  }

  if (messages.length === 0) {
    return Response.json({ error: "No messages provided" }, { status: 400 });
  }

  // Load OAuth tokens from Supabase (figma, clickup, zeplin)
  // Load direct API key tokens from env (github, linear, sentry)
  const tokens: Record<string, string | null> = {
    figma: null,
    clickup: null,
    zeplin: null,
    github: getGitHubToken(),
    linear: getLinearToken(),
    sentry: getSentryToken(),
    render: getRenderToken(),
    notion: getNotionToken(),
  };

  try {
    const supabase = await createAdminClient();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any)
      .from("mcp_integrations")
      .select("provider, access_token")
      .eq("user_id", userId);

    if (data) {
      for (const row of data as { provider: string; access_token: string }[]) {
        tokens[row.provider] = row.access_token;
      }
    }

    if (!workspaceId) {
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
    }
  } catch (err) {
    console.warn("[agent/chat] Could not load tokens from Supabase:", err);
    // Non-fatal — continue with null tokens (empty states will show)
  }

  // Create SSE stream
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

  const aborted = { current: false };
  request.signal?.addEventListener("abort", () => { aborted.current = true; });

  const runChat = async () => {
    try {
      await compiledChatAgent.invoke({
        role,
        messages,
        currentSlots,
        tokens,
        workspaceId,
        streamWriter: emit,
      });
    } catch (err) {
      const isAbortError =
        err instanceof Error &&
        (err.name === "AbortError" || (err as NodeJS.ErrnoException).code === "ECONNRESET");
      if (!isAbortError) {
        console.error("[agent/chat] Chat agent error:", err);
      }
      if (!aborted.current) {
        emit({
          type: "CHAT_MESSAGE",
          role: "assistant",
          content: "Something went wrong. Please try again.",
        });
        emit({ type: "RUN_FINISHED" });
      }
    } finally {
      try {
        streamController.close();
      } catch {
        // Already closed
      }
    }
  };

  void runChat().catch((err) => {
    const isAbortError =
      err instanceof Error &&
      (err.name === "AbortError" || (err as NodeJS.ErrnoException).code === "ECONNRESET");
    if (!isAbortError) {
      console.error("[agent/chat] Unhandled runChat error:", err);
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
