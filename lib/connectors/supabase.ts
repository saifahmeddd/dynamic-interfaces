/**
 * Supabase user preference connector
 *
 * Persists dismiss and pin choices to the user_preferences table.
 * Falls back gracefully on any error — preferences are non-blocking.
 *
 * Table schema (must exist in Supabase):
 *   CREATE TABLE user_preferences (
 *     id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *     user_id    TEXT NOT NULL,
 *     role       TEXT NOT NULL,
 *     primitive  TEXT NOT NULL,
 *     type       TEXT NOT NULL CHECK (type IN ('pin', 'dismiss')),
 *     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 *     UNIQUE (user_id, role, primitive, type)
 *   );
 */

import { createClient } from "@supabase/supabase-js";
import type { Role, PrimitiveName } from "@/types";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function savePreference(
  userId: string,
  role: Role,
  primitive: PrimitiveName,
  type: "pin" | "dismiss"
): Promise<void> {
  try {
    const client = getAdminClient();
    if (!client) return;
    await client.from("user_preferences").upsert(
      { user_id: userId, role, primitive, type },
      { onConflict: "user_id,role,primitive,type" }
    );
  } catch {
    // Preferences are non-blocking — silently skip on error
  }
}

export async function removePreference(
  userId: string,
  role: Role,
  primitive: PrimitiveName,
  type: "pin" | "dismiss"
): Promise<void> {
  try {
    const client = getAdminClient();
    if (!client) return;
    await client
      .from("user_preferences")
      .delete()
      .eq("user_id", userId)
      .eq("role", role)
      .eq("primitive", primitive)
      .eq("type", type);
  } catch {
    // Non-blocking
  }
}

export async function getPreferences(
  userId: string,
  role: Role
): Promise<{ pinned: PrimitiveName[]; dismissed: PrimitiveName[] }> {
  try {
    const client = getAdminClient();
    if (!client) return { pinned: [], dismissed: [] };

    const { data, error } = await client
      .from("user_preferences")
      .select("primitive, type")
      .eq("user_id", userId)
      .eq("role", role);

    if (error || !data) return { pinned: [], dismissed: [] };

    const pinned = data
      .filter((r) => r.type === "pin")
      .map((r) => r.primitive as PrimitiveName);
    const dismissed = data
      .filter((r) => r.type === "dismiss")
      .map((r) => r.primitive as PrimitiveName);

    return { pinned, dismissed };
  } catch {
    return { pinned: [], dismissed: [] };
  }
}
