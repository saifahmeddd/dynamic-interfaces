# Prism: Dynamic UI Dashboard

An AI-assembled, role-based dashboard where a LangGraph agent plans, hydrates, and streams UI slots at runtime based on the user's role and real-time connector signals.

---

## Overview

Prism generates tailored workspaces dynamically. A LangGraph agent reads telemetry signals via ClickUp, Figma, and Zeplin, decides which UI components to mount across layout slots, hydrates them in parallel, and streams the visual assembly state to the browser via Server-Sent Events (SSE). 

This branch focuses on **Product Manager (PM)** and **Designer** dashboards, leaving Engineer and CTO scopes to teammate branches.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router) |
| **Language** | TypeScript (Strict) |
| **Orchestration** | LangGraph.js v1.3.7 (`Annotation.Root()`) |
| **LLM Model** | NVIDIA NIM (`nvidia/llama-3.3-70b-instruct` via `@langchain/openai`) |
| **Database & Auth** | Supabase (OAuth 2.0 PKCE token management) |
| **State Management**| Zustand v5 (Events-driven, non-curried store) |
| **Styling** | Tailwind CSS v4 |
| **Connectors** | Figma REST API v1, ClickUp REST API v2, Zeplin REST API v2 |

---

## Key Folder Structure

```
├── app/
│   ├── page.tsx                           ← PM & Designer selector
│   ├── dashboard/page.tsx                 ← Renders dynamic SlotGrid
│   ├── connect/page.tsx                   ← OAuth connector status UI
│   ├── api/agent/route.ts                 ← SSE graph stream endpoint
│   └── api/auth/[provider]/               ← OAuth PKCE routes (start + callback)
├── components/
│   ├── primitives/                        ← Live layout widgets
│   │   ├── shared/KPICard.tsx
│   │   ├── pm/                            ← SprintTimeline, KanbanBoard, DependencyGraph, etc.
│   │   └── designer/                      ← FigmaFileList, DesignHandoffStatus, AnnotationFeed, etc.
│   └── shell/
│       ├── SlotGrid.tsx                   ← 4-slot grid engine
│       ├── PrimitiveRenderer.tsx          ← Matches names to imports & handles skeletons
│       └── AgentOverlay.tsx               ← Thinking status indicator
├── lib/
│   ├── agent/
│   │   ├── graph.ts                       ← LangGraph structure
│   │   ├── nodes/
│   │   │   ├── primitives-registry.ts     ← Metadata injected into prompt
│   │   │   ├── roleProfiler.ts            ← Parallel context profiling
│   │   │   ├── layoutPlanner.ts           ← NIM layout planner
│   │   │   └── dataHydrator.ts            ← Component data hydrator
│   │   └── connectors/                    ← Figma, ClickUp, and Zeplin integrations
└── store/layoutStore.ts                   ← Zustand v5 layout events store
```

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**
   Copy `.env.example` to `.env.local` and configure your credentials:
   ```bash
   # NVIDIA NIM Planner
   NVIDIA_API_KEY=nvapi-...

   # Supabase Client
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...

   # OAuth Client Configs (For Figma, ClickUp, Zeplin)
   FIGMA_CLIENT_ID=...
   FIGMA_CLIENT_SECRET=...
   # ...
   ```

3. **Deploy Database Schema:**
   Apply the SQL migration at `supabase/schema.sql` inside your Supabase project's SQL editor to enable the `mcp_integrations` lookup table.

4. **Start the Development Server:**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

### Demo mode

To try the dashboard without Supabase or any connector logins, set `DEMO_MODE=1`. Every role gets sample data, no sign-in is needed, and the planner only picks widgets that have sample data. `NVIDIA_API_KEY` is optional; without it the planner falls back to each role's default layout.

```bash
DEMO_MODE=1 npm run dev
```

The Supabase client still needs its two public variables at build time, so a demo deployment with no project can set placeholders for `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

Outside demo mode, the agent, chat, primitive and workspace member APIs need a signed-in user who belongs to the workspace, and `/dashboard` redirects to `/login` without a session.

---

## How It Works

1. **Role Profiling:** On mounting `/dashboard`, the page calls `/api/agent?role=pm` (or `designer`). The first node in the graph collects user signals by querying the integrated tokens stored in Supabase.
2. **Layout Planning:** The layout planner node uses NVIDIA NIM to match the user's signals against the primitives registry, generating a `LayoutSpec` JSON stating which widgets fit the current context.
3. **Data Hydration:** The data hydrator node fetches real-time API details for the chosen widgets in parallel, sending live layout frames back to the client using a SSE stream.
4. **SSE Rendering:** The client hook (`useAgentStream`) reads events and pushes them to the Zustand store, mounting skeletons instantly and loading hydrated data widgets smoothly as they resolve.
