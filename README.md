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
   Create `.env.local` with your credentials:
   ```bash
   # NVIDIA NIM Planner
   NVIDIA_NIM_API_KEY=nvapi-...

   # Supabase Client
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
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

### Run the demo locally

Demo mode shows every role with sample data. It needs no sign-in, no Supabase project and no connector logins.

1. Install [Node.js](https://nodejs.org) 20.9 or newer, and git.
2. Get the code:
   ```bash
   git clone https://github.com/saifahmeddd/dynamic-interfaces.git
   cd dynamic-interfaces
   git checkout feat/ui-redesign
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Optional, for typed requests and chat: create a file named `.env.local` in the project folder with your NVIDIA NIM key (free at build.nvidia.com):
   ```bash
   NVIDIA_NIM_API_KEY=nvapi-...
   ```
   Without it, each role still opens with its default dashboard, but the prompt bar and chat can't change it.
5. Start the app:
   ```bash
   npm run demo
   ```
6. Open http://localhost:3000 and pick a role, or go straight to one:
   - http://localhost:3000/dashboard?role=pm
   - http://localhost:3000/dashboard?role=engineer
   - http://localhost:3000/dashboard?role=cto
   - http://localhost:3000/dashboard?role=designer
7. Stop it with Ctrl+C.

For recording, `npm run demo:prod` builds and serves the production version: it loads faster and hides the development badge. Useful controls while recording: the role switcher in the header, the focus chips for engineer and CTO (keys 1 to 5), Cmd/Ctrl+K to jump to the prompt bar, and Cmd/Ctrl+R to rebuild the dashboard.

`npm run demo` sets `DEMO_MODE=1` and placeholder Supabase values for you. To run demo mode another way, set `DEMO_MODE=1` yourself, and give `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` any value if you have no Supabase project.

Outside demo mode, the agent, chat, primitive and workspace member APIs need a signed-in user who belongs to the workspace, and `/dashboard` redirects to `/login` without a session.

---

## How It Works

1. **Role Profiling:** On mounting `/dashboard`, the page calls `/api/agent?role=pm` (or `designer`). The first node in the graph collects user signals by querying the integrated tokens stored in Supabase.
2. **Layout Planning:** The layout planner node uses NVIDIA NIM to match the user's signals against the primitives registry, generating a `LayoutSpec` JSON stating which widgets fit the current context.
3. **Data Hydration:** The data hydrator node fetches real-time API details for the chosen widgets in parallel, sending live layout frames back to the client using a SSE stream.
4. **SSE Rendering:** The client hook (`useAgentStream`) reads events and pushes them to the Zustand store, mounting skeletons instantly and loading hydrated data widgets smoothly as they resolve.
