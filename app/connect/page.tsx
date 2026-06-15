import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import type { MCPProvider } from "@/types";
import type { LucideIcon } from "lucide-react";
import { FolderOpen, LayoutGrid, Sparkles } from "lucide-react";

const CONNECTORS = [
  {
    id: "figma",
    name: "Figma",
    description: "Sync recent files, comments, and design activity.",
    role: "Designer",
    icon: Sparkles,
    iconColor: "text-designer",
    borderColor: "border-designer/30",
    accentColor: "bg-designer",
  },
  {
    id: "zeplin",
    name: "Zeplin",
    description: "Track design handoff status and component library health.",
    role: "Designer",
    icon: LayoutGrid,
    iconColor: "text-designer",
    borderColor: "border-designer/30",
    accentColor: "bg-designer",
  },
  {
    id: "clickup",
    name: "ClickUp",
    description: "Pull sprint progress, tasks, and team velocity.",
    role: "PM",
    icon: FolderOpen,
    iconColor: "text-pm",
    borderColor: "border-pm/30",
    accentColor: "bg-pm",
  },
] as const;

interface ConnectPageProps {
  searchParams: Promise<{ connected?: string; disconnected?: string; error?: string; role?: string }>;
}

export default async function ConnectPage({ searchParams }: ConnectPageProps) {
  const params = await searchParams;
  const connected = params.connected;
  const disconnected = params.disconnected;
  const error = params.error;
  const role = params.role;

  // Fetch active integrations from Supabase for demo-user
  const connectedProviders = new Set<string>();
  try {
    const supabase = await createAdminClient() as any;
    const { data: integrations } = await supabase
      .from("mcp_integrations")
      .select("provider")
      .eq("user_id", "demo-user");

    if (integrations) {
      integrations.forEach((i: { provider: string }) => {
        connectedProviders.add(i.provider);
      });
    }
  } catch (err) {
    console.error("[connect/page] Failed to load integrations status:", err);
  }

  return (
    <div className="min-h-screen bg-background text-textprimary">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-textprimary" />
            <span className="text-sm font-medium text-textprimary">Prism</span>
          </Link>
        </div>
        {role ? (
          <Link
            href={`/dashboard?role=${role}`}
            className="text-xs text-textmuted hover:text-textprimary transition-colors font-medium"
          >
            ← Back to dashboard
          </Link>
        ) : (
          <Link
            href="/"
            className="text-xs text-textmuted hover:text-textprimary transition-colors font-medium"
          >
            ← Back to role select
          </Link>
        )}
      </header>

      <main className="max-w-2xl mx-auto px-6 py-12">
        {/* Title */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-textprimary">
            Connect Your Apps
          </h1>
          <p className="text-sm text-textmuted mt-2">
            Connect your tools so the agent can read live data from your
            workspace. Tokens are stored securely and used only to assemble your
            dashboard.
          </p>
        </div>

        {/* Status notifications */}
        {connected && (
          <div className="mb-6 rounded-lg border border-success/30 bg-success/5 px-4 py-3 text-sm text-success">
            ✓ {connected.charAt(0).toUpperCase() + connected.slice(1)} connected
            successfully.
          </div>
        )}
        {disconnected && (
          <div className="mb-6 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-textmuted">
            ✓ {disconnected.charAt(0).toUpperCase() + disconnected.slice(1)} disconnected.
          </div>
        )}
        {error && (
          <div className="mb-6 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
            ⚠ OAuth error: {decodeURIComponent(error)}
          </div>
        )}

        {/* Connector cards */}
        <div className="space-y-4">
          {CONNECTORS.map((connector) => {
            const isConnected = connectedProviders.has(connector.id);

            return (
              <div
                key={connector.id}
                className={`rounded-xl border ${connector.borderColor} bg-surface p-5 flex items-center gap-4`}
              >
                {/* Icon */}
                <div className={`w-10 h-10 rounded-lg bg-border/30 flex items-center justify-center shrink-0 ${connector.iconColor}`}>
                  <connector.icon className="h-4 w-4" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-textprimary">
                      {connector.name}
                    </p>
                    <span className="text-[10px] text-textmuted bg-border/30 rounded px-1.5 py-0.5">
                      {connector.role}
                    </span>
                  </div>
                  <p className="text-xs text-textmuted mt-0.5">
                    {connector.description}
                  </p>
                </div>

                {/* Connect button / Connected indicator */}
                {isConnected ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-success border border-success/30 rounded-lg px-3 py-1.5 bg-success/5 select-none">
                      ✓ Connected
                    </span>
                    <a
                      href={`/api/auth/${connector.id}/disconnect${role ? `?role=${role}` : ""}`}
                      className="text-xs text-textmuted hover:text-danger border border-border hover:border-danger/30 rounded-lg px-3 py-1.5 bg-surface transition-colors"
                    >
                      Disconnect
                    </a>
                  </div>
                ) : (
                  <a
                    id={`connect-${connector.id}`}
                    href={`/api/auth/${connector.id}/start${role ? `?role=${role}` : ""}`}
                    className={`shrink-0 text-xs font-medium text-white rounded-lg px-3 py-1.5 ${connector.accentColor} hover:opacity-90 transition-opacity`}
                  >
                    Connect
                  </a>
                )}
              </div>
            );
          })}
        </div>

        {/* Note */}
        <p className="mt-8 text-xs text-textmuted text-center">
          Don&apos;t have OAuth credentials yet?{" "}
          <span className="text-textprimary">
            Set <code className="font-mono">FIGMA_ACCESS_TOKEN</code>,{" "}
            <code className="font-mono">CLICKUP_ACCESS_TOKEN</code>, or{" "}
            <code className="font-mono">ZEPLIN_ACCESS_TOKEN</code> in{" "}
            <code className="font-mono">.env.local</code> for demo mode.
          </span>
        </p>
      </main>
    </div>
  );
}
