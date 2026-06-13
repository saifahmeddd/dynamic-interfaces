/**
 * GET /api/auth/[provider]/callback
 *
 * Handles OAuth callback after user grants access.
 * Exchanges the authorization code for tokens and stores them in Supabase.
 *
 * On success: redirects to /connect?connected=[provider]
 * On failure: redirects to /connect?error=[message]
 */

import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";
import type { MCPProvider } from "@/types";

export const runtime = "nodejs";

// ─── Token exchange ────────────────────────────────────────────────────────────

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  error?: string;
  error_description?: string;
}

async function exchangeCodeForTokens(
  provider: "figma" | "clickup" | "zeplin",
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<TokenResponse> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  type OAuthProvider = "figma" | "clickup" | "zeplin";

  const tokenUrls: Record<OAuthProvider, string> = {
    figma: "https://api.figma.com/v1/oauth/token",
    clickup: "https://api.clickup.com/api/v2/oauth/token",
    zeplin: "https://api.zeplin.dev/v1/oauth/token",
  };

  const clientIds: Record<OAuthProvider, string> = {
    figma: process.env.FIGMA_CLIENT_ID ?? "",
    clickup: process.env.CLICKUP_CLIENT_ID ?? "",
    zeplin: process.env.ZEPLIN_CLIENT_ID ?? "",
  };

  const clientSecrets: Record<OAuthProvider, string> = {
    figma: process.env.FIGMA_CLIENT_SECRET ?? "",
    clickup: process.env.CLICKUP_CLIENT_SECRET ?? "",
    zeplin: process.env.ZEPLIN_CLIENT_SECRET ?? "",
  };

  const oauthProvider = provider as OAuthProvider;

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientIds[oauthProvider],
    client_secret: clientSecrets[oauthProvider],
  });

  // Add PKCE verifier for providers that support it
  if (oauthProvider === "figma" || oauthProvider === "zeplin") {
    body.set("code_verifier", codeVerifier);
  }

  const response = await fetch(tokenUrls[oauthProvider], {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  return response.json() as Promise<TokenResponse>;
}

// ─── Token storage ─────────────────────────────────────────────────────────────

async function storeToken(
  userId: string,
  provider: MCPProvider,
  tokenResponse: TokenResponse
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase = await createAdminClient() as any;

  const expiresAt = tokenResponse.expires_in
    ? new Date(Date.now() + tokenResponse.expires_in * 1000).toISOString()
    : null;

  const { error } = await supabase.from("mcp_integrations").upsert(
    {
      user_id: userId,
      provider,
      access_token: tokenResponse.access_token,
      refresh_token: tokenResponse.refresh_token ?? null,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,provider" }
  );

  if (error) {
    throw new Error(`Failed to store token: ${error.message}`);
  }
}

// ─── Route handler ─────────────────────────────────────────────────────────────

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!["figma", "clickup", "zeplin"].includes(provider)) {
    return Response.redirect(`${appUrl}/connect?error=unknown_provider`);
  }

  const oauthProvider = provider as "figma" | "clickup" | "zeplin";
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const returnedState = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    return Response.redirect(
      `${appUrl}/connect?error=${encodeURIComponent(error)}`
    );
  }

  if (!code) {
    return Response.redirect(`${appUrl}/connect?error=no_code`);
  }

  // Verify state + retrieve code verifier from cookies
  const cookieStore = await cookies();
  const savedState = cookieStore.get(`oauth_state_${provider}`)?.value;
  const codeVerifier =
    cookieStore.get(`oauth_verifier_${provider}`)?.value ?? "";
  const role = cookieStore.get(`oauth_role_${provider}`)?.value;

  if (!savedState || savedState !== returnedState) {
    return Response.redirect(`${appUrl}/connect?error=state_mismatch`);
  }

  // Clean up cookies
  cookieStore.delete(`oauth_state_${provider}`);
  cookieStore.delete(`oauth_verifier_${provider}`);
  cookieStore.delete(`oauth_role_${provider}`);

  const redirectUri = `${appUrl}/api/auth/${provider}/callback`;

  try {
    const tokenResponse = await exchangeCodeForTokens(
      oauthProvider,
      code,
      codeVerifier,
      redirectUri
    );

    if (tokenResponse.error || !tokenResponse.access_token) {
      throw new Error(
        tokenResponse.error_description ?? tokenResponse.error ?? "Token exchange failed"
      );
    }

    // For demo mode: use a static user ID
    // In production, read from Supabase auth session
    const userId = "demo-user";

    await storeToken(userId, oauthProvider, tokenResponse);

    return Response.redirect(
      `${appUrl}/connect?connected=${provider}${role ? `&role=${role}` : ""}`
    );
  } catch (err) {
    console.error(`[auth/callback] ${provider} token exchange failed:`, err);
    return Response.redirect(
      `${appUrl}/connect?error=${encodeURIComponent(String(err))}${role ? `&role=${role}` : ""}`
    );
  }
}
