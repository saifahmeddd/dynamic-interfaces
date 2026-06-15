/**
 * GET /api/auth/[provider]/start
 *
 * Initiates the OAuth 2.0 + PKCE flow for a given MCP provider.
 * Generates a code_verifier, stores it in a cookie, and redirects
 * the user to the provider's authorization URL.
 *
 * Supported providers: figma | clickup | zeplin
 */

import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import type { MCPProvider } from "@/types";

export const runtime = "nodejs";

// ─── Provider OAuth config ─────────────────────────────────────────────────────

interface ProviderConfig {
  authUrl: string;
  clientId: string;
  scopes: string[];
}

function getProviderConfig(provider: "figma" | "clickup" | "zeplin"): ProviderConfig {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  switch (provider) {
    case "figma":
      return {
        authUrl: "https://www.figma.com/oauth",
        clientId: process.env.FIGMA_CLIENT_ID ?? "",
        scopes: ["file_content:read", "file_comments:read", "file_versions:read", "projects:read", "current_user:read"],
      };
    case "clickup":
      return {
        authUrl: "https://app.clickup.com/api",
        clientId: process.env.CLICKUP_CLIENT_ID ?? "",
        scopes: ["read:everything"], // ClickUp uses a single scope
      };
    case "zeplin":
      return {
        authUrl: "https://api.zeplin.dev/v1/oauth/authorize",
        clientId: process.env.ZEPLIN_CLIENT_ID ?? "",
        scopes: [],
      };
  }
}

// ─── PKCE helpers ──────────────────────────────────────────────────────────────

function generateCodeVerifier(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

async function generateCodeChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

function generateState(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

// ─── Route handler ─────────────────────────────────────────────────────────────

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!["figma", "clickup", "zeplin"].includes(provider)) {
    return Response.json({ error: "Unknown provider" }, { status: 400 });
  }

  const mcpProvider = provider as "figma" | "clickup" | "zeplin";
  const config = getProviderConfig(mcpProvider);

  if (!config.clientId) {
    return Response.json(
      { error: `${provider} OAuth not configured (missing CLIENT_ID)` },
      { status: 500 }
    );
  }

  // Generate PKCE
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  const state = generateState();

  const searchParams = request.nextUrl.searchParams;
  const role = searchParams.get("role");

  // Store verifier + state in cookies (expire in 10 minutes)
  const cookieStore = await cookies();
  cookieStore.set(`oauth_verifier_${provider}`, codeVerifier, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    sameSite: "lax",
  });
  cookieStore.set(`oauth_state_${provider}`, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    sameSite: "lax",
  });

  if (role) {
    cookieStore.set(`oauth_role_${provider}`, role, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 600,
      sameSite: "lax",
    });
  }

  // Build redirect URI
  const redirectUri = `${appUrl}/api/auth/${provider}/callback`;

  // Build authorization URL
  const authUrl = new URL(config.authUrl);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", config.clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  if (config.scopes.length > 0) {
    authUrl.searchParams.set("scope", config.scopes.join(" "));
  }
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  // ClickUp uses a slightly different param name
  if (provider === "clickup") {
    authUrl.searchParams.delete("code_challenge");
    authUrl.searchParams.delete("code_challenge_method");
  }

  return Response.redirect(authUrl.toString());
}
