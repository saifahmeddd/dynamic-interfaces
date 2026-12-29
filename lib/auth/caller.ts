import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { WorkspaceRole } from "@/lib/supabase/types";

/**
 * Connector logins (Figma, ClickUp, Zeplin) are still saved under one shared row by the
 * OAuth callback; moving them to per-user rows is a separate change.
 */
export const SHARED_CONNECTOR_USER = "demo-user";

export type Caller =
  | { ok: true; userId: string; workspaceId: string | null; role: WorkspaceRole | null }
  | { ok: false; status: 401 | 403; error: string };

/** Signed-in user from the session cookie, or null. */
export async function getSessionUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/**
 * Resolve the signed-in caller and a workspace they belong to.
 * `requested` may be a workspace id or slug; without it, the caller's first workspace is used.
 */
export async function resolveCaller(requested?: string | null): Promise<Caller> {
  const userId = await getSessionUserId();
  if (!userId) return { ok: false, status: 401, error: "Sign in required" };

  const admin = await createAdminClient();
  const { data: memberships } = await admin
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true })
    .overrideTypes<{ workspace_id: string; role: WorkspaceRole }[], { merge: false }>();
  const rows = memberships ?? [];
  const ids = rows.map((m) => m.workspace_id);
  const roleIn = (id: string) => rows.find((m) => m.workspace_id === id)?.role ?? null;

  if (!requested) return { ok: true, userId, workspaceId: ids[0] ?? null, role: ids[0] ? roleIn(ids[0]) : null };

  let workspaceId = requested;
  if (!ids.includes(requested)) {
    const { data: bySlug } = await admin
      .from("workspaces")
      .select("id")
      .eq("slug", requested)
      .maybeSingle()
      .overrideTypes<{ id: string } | null, { merge: false }>();
    workspaceId = bySlug?.id ?? "";
  }
  return ids.includes(workspaceId)
    ? { ok: true, userId, workspaceId, role: roleIn(workspaceId) }
    : { ok: false, status: 403, error: "Not a member of this workspace" };
}
