# Prism: Dynamic UI Dashboard

Authors: Aiman Ameer Malik and Muhammad Saif.

Prism is a role-based Next.js 16 application where a LangGraph agent assembles the interface at runtime. Instead of shipping one static dashboard, the app reads role and workspace context, chooses primitives from a fixed catalog, hydrates them with real connector data, and streams the result into the browser slot by slot.

The current codebase centers on the landing page, dynamic dashboard assembly, and workspace management. The primary showcase roles are PM and Designer, while the UI also includes Engineer and CTO entry points in the role selector.

## What This Repo Contains

- Landing page with role selection and integration entry points.
- Dynamic dashboard rendering at `/dashboard?role=...`.
- Workspace management under `/workspaces` and `/workspaces/[workspaceId]`.
- OAuth setup and connector status at `/connect`.
- Agent graph and connector code under `lib/agent` and `lib/connectors`.
- Persistent workspace and integration storage through Supabase.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Agent orchestration | LangGraph.js v1.3.7 with `Annotation.Root()` |
| UI state | Zustand v5 |
| Styling | Tailwind CSS v4 |
| Database / auth | Supabase |
| UI primitives | React + shadcn/ui |
| Connector integrations | Figma, ClickUp, Zeplin |

## How It Works

1. The landing page lets a user choose a role and enter the dashboard.
2. The dashboard calls the agent route, which profiles role signals, plans a layout, then hydrates the selected primitives.
3. The agent streams assembly events over SSE so the UI can show skeletons immediately and swap them for live data as soon as each connector resolves.
4. Connector tokens are stored in Supabase and can be refreshed on the server when OAuth is configured.

## Project Structure

```
app/
  page.tsx                   Landing page and role selector
  dashboard/page.tsx         Role-gated dashboard entry
  connect/page.tsx           OAuth setup and connector status UI
  workspaces/                Workspace management screens
  api/agent/route.ts         SSE agent stream endpoint
  api/auth/[provider]/       OAuth start and callback routes
components/
  shell/                     Slot grid, renderer, overlays, client wrappers
  primitives/                PM, Designer, shared, and role-specific widgets
lib/
  agent/                     Graph, registry, and agent nodes
  connectors/                Figma, ClickUp, Zeplin integrations
  supabase/                  Browser and server clients
store/
  layoutStore.ts             UI state for streamed slot updates
supabase/
  schema.sql                 Database schema for workspaces and integrations
```

## Quickstart

1. Install dependencies.

   ```bash
   npm install
   ```

2. Create your local environment file.

   Copy `.env.example` to `.env.local` and fill in the values listed below.

3. Apply the database schema.

   Run `supabase/schema.sql` in your Supabase SQL editor so the app can store workspaces and connector tokens.

4. Start the app.

   ```bash
   npm run dev
   ```

5. Open the app.

   Visit `http://localhost:3000`.

## Environment Variables

These are the variables used by the app and connector routes:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Base URL used to build OAuth redirect links, usually `http://localhost:3000` in dev. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase key used by the client. |
| `SUPABASE_SECRET_KEY` | Server-only Supabase key used for reading and writing integration tokens. |
| `FIGMA_CLIENT_ID` | Figma OAuth client ID. |
| `FIGMA_CLIENT_SECRET` | Figma OAuth client secret. |
| `FIGMA_ACCESS_TOKEN` | Optional demo fallback token for Figma if OAuth is not configured. |
| `CLICKUP_CLIENT_ID` | ClickUp OAuth client ID. |
| `CLICKUP_CLIENT_SECRET` | ClickUp OAuth client secret. |
| `CLICKUP_ACCESS_TOKEN` | Optional demo fallback token for ClickUp if OAuth is not configured. |
| `ZEPLIN_CLIENT_ID` | Zeplin OAuth client ID. |
| `ZEPLIN_CLIENT_SECRET` | Zeplin OAuth client secret. |
| `ZEPLIN_ACCESS_TOKEN` | Optional demo fallback token for Zeplin if OAuth is not configured. |

## Connect Your Apps

Use `/connect` to wire up live connector access. The app stores successful OAuth tokens in the `mcp_integrations` table in Supabase and reads them from there on subsequent runs.

### Figma

1. Set `FIGMA_CLIENT_ID` and `FIGMA_CLIENT_SECRET` in `.env.local`.
2. Make sure `NEXT_PUBLIC_APP_URL` matches the URL you are running locally.
3. Open `/connect` and click Connect on the Figma card.
4. Figma redirects through `/api/auth/figma/start` and back to `/api/auth/figma/callback`.
5. If you only need demo mode, set `FIGMA_ACCESS_TOKEN` instead of OAuth credentials.

### ClickUp

1. Set `CLICKUP_CLIENT_ID` and `CLICKUP_CLIENT_SECRET` in `.env.local`.
2. Open `/connect` and click Connect on the ClickUp card.
3. The OAuth flow starts at `/api/auth/clickup/start` and stores the token in Supabase when it returns.
4. If you only need demo mode, set `CLICKUP_ACCESS_TOKEN`.

### Zeplin

1. Set `ZEPLIN_CLIENT_ID` and `ZEPLIN_CLIENT_SECRET` in `.env.local`.
2. Open `/connect` and click Connect on the Zeplin card.
3. The OAuth flow starts at `/api/auth/zeplin/start` and stores the token in Supabase when it returns.
4. If you only need demo mode, set `ZEPLIN_ACCESS_TOKEN`.

## Using the App

- Start at `/` and choose a role.
- Use `/dashboard?role=pm`, `/dashboard?role=designer`, `/dashboard?role=engineer`, or `/dashboard?role=cto` to load a dashboard directly.
- Use `/connect` to connect or disconnect integrations.
- Use `/workspaces` to create and browse workspaces, then drill into the workspace-level task, sprint, epic, label, and settings views.

## Notes

- The agent stream is one-shot per page load and is delivered over SSE.
- Connector data always comes from the real APIs or the stored demo fallback token; there is no inline mocked connector payload in the UI.
- The dashboard and workspace surfaces are intentionally separate: the dashboard is the role-driven demo layer, while `/workspaces` is the operational project-management surface.
