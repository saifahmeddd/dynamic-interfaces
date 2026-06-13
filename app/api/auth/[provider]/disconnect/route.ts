import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import type { MCPProvider } from "@/types";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!["figma", "clickup", "zeplin"].includes(provider)) {
    return Response.redirect(`${appUrl}/connect?error=unknown_provider`);
  }

  const mcpProvider = provider as MCPProvider;
  const role = request.nextUrl.searchParams.get("role");

  try {
    const supabase = (await createAdminClient()) as any;
    const { error } = await supabase
      .from("mcp_integrations")
      .delete()
      .eq("user_id", "demo-user")
      .eq("provider", mcpProvider);

    if (error) {
      throw new Error(`Failed to delete token: ${error.message}`);
    }

    const redirectUrl = `${appUrl}/connect?disconnected=${provider}${role ? `&role=${role}` : ""}`;
    return Response.redirect(redirectUrl);
  } catch (err) {
    console.error(`[auth/disconnect] ${provider} disconnect failed:`, err);
    return Response.redirect(
      `${appUrl}/connect?error=${encodeURIComponent(String(err))}${role ? `&role=${role}` : ""}`
    );
  }
}
