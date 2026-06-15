import { createAdminClient } from "@/lib/supabase/server";
import type { MCPProvider } from "@/types";

interface StoredIntegration {
  access_token: string;
  refresh_token: string | null;
  expires_at: string | null;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  error?: string;
  error_description?: string;
}

function getOAuthEnv(provider: "figma" | "zeplin") {
  switch (provider) {
    case "figma":
      return {
        clientId: process.env.FIGMA_CLIENT_ID ?? "",
        clientSecret: process.env.FIGMA_CLIENT_SECRET ?? "",
        tokenUrl: "https://api.figma.com/v1/oauth/token",
      };
    case "zeplin":
      return {
        clientId: process.env.ZEPLIN_CLIENT_ID ?? "",
        clientSecret: process.env.ZEPLIN_CLIENT_SECRET ?? "",
        tokenUrl: "https://api.zeplin.dev/v1/oauth/token",
      };
  }
}

function expiresSoon(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  return new Date(expiresAt).getTime() <= Date.now() + 60_000;
}

async function storeRefreshedToken(
  userId: string,
  provider: "figma" | "zeplin",
  current: StoredIntegration,
  refreshed: TokenResponse
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = (await createAdminClient()) as any;
  const expiresAt = refreshed.expires_in
    ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString()
    : current.expires_at;

  const { error } = await supabase
    .from("mcp_integrations")
    .update({
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token ?? current.refresh_token,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("provider", provider);

  if (error) {
    throw new Error(`Failed to persist refreshed ${provider} token: ${error.message}`);
  }
}

async function refreshOAuthToken(
  userId: string,
  provider: "figma" | "zeplin",
  current: StoredIntegration
): Promise<string | null> {
  if (!current.refresh_token) return null;

  const { clientId, clientSecret, tokenUrl } = getOAuthEnv(provider);
  if (!clientId || !clientSecret) return null;

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: current.refresh_token,
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const payload = (await response.json()) as TokenResponse;
  if (!response.ok || !payload.access_token) {
    console.warn(
      `[integrations] ${provider} token refresh failed:`,
      payload.error_description ?? payload.error ?? response.statusText
    );
    return null;
  }

  await storeRefreshedToken(userId, provider, current, payload);
  return payload.access_token;
}

export async function resolveIntegrationToken(
  userId: string,
  provider: MCPProvider,
  demoFallback: string | null
): Promise<string | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabase = (await createAdminClient()) as any;
    const { data, error } = await supabase
      .from("mcp_integrations")
      .select("access_token, refresh_token, expires_at")
      .eq("user_id", userId)
      .eq("provider", provider)
      .maybeSingle();

    if (error || !data) return demoFallback;

    const integration = data as StoredIntegration;
    if ((provider === "figma" || provider === "zeplin") && expiresSoon(integration.expires_at)) {
      const refreshed = await refreshOAuthToken(userId, provider, integration);
      if (refreshed) return refreshed;
    }

    return integration.access_token;
  } catch {
    return demoFallback;
  }
}
