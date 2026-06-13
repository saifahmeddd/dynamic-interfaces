# CLAUDE.md — Dynamic UI Dashboard

This file is the single source of truth for how this project is built.
Read it fully before touching any file. Follow it exactly.

---

## What This Project Is

A project management dashboard where an AI agent assembles the UI at
runtime based on the user's role. Not role-based views — role-based
interfaces. The same component kit, orchestrated differently per role.

**This codebase covers:** **Designer** and **PM** roles.
**Engineer and CTO** roles are handled in a separate branch by a teammate.

Three MCP connectors: **Figma** (Designer primary), **Zeplin** (Designer secondary),
**ClickUp** (PM secondary). Linear is handled by the Engineer/CTO branch.
One agent: **LangGraph** v1.3.7 with three nodes, powered by **Claude Sonnet 4**.

The UI assembles itself visibly in real time as the agent streams
decisions. This streaming assembly is the core demo moment — protect it.

---

## Non-Negotiable Rules

1. **Never break working code.** If a file has no errors, do not touch it
   unless the task explicitly requires it.

2. **One task at a time.** Only modify files directly related to the
   current task. Do not refactor unrelated files while fixing something
   else.

3. **No new dependencies without asking.** The stack is locked. If you
   think a new package is needed, say so and wait for confirmation before
   installing.

4. **Never delete files.** Deprecate or comment out instead, then ask.

5. **TypeScript strict mode is on.** No `any` types. No `@ts-ignore`.
   Fix the actual type problem.

6. **No hardcoded strings for data.** All connector data comes from the
   actual API functions in `lib/connectors/`. Never mock data inline
   inside components.

7. **Do not touch `types/index.ts` unless adding new types.** Never
   modify existing type definitions without explicit instruction.

8. **Do not reorganize folder structure.** The structure is defined below
   and is final.

9. **Always check the primitives registry before adding a new primitive.**
   It lives at `lib/agent/nodes/primitives-registry.ts`. Every new primitive
   must be registered there before it can be used by the agent.

10. **Streaming is sacred.** The AG-UI event stream in
    `app/api/agent/route.ts` must always emit events in the correct
    order: `AGENT_THINKING` → `TOOL_CALL_START` → `TOOL_CALL_END` →
    `RUN_FINISHED`. Never collapse this into a single response.

11. **LangGraph 1.3.7 API only.** Use `Annotation.Root()` for state
    definition. Never use the old interface-based `StateGraph<AgentState>` pattern.
    The correct form is `new StateGraph(StateAnnotation)` where `StateAnnotation`
    is an `Annotation.Root({...})` result.

12. **MCP OAuth is the auth method.** Tokens are stored per-user in the
    `mcp_integrations` Supabase table. Always read tokens from there (or
    fall back to env vars for demo mode). Never hardcode tokens.

---

## Tech Stack (Locked)

```
Next.js 16 (App Router)        Framework
TypeScript (strict)             Language
Tailwind CSS v4                 Styling
ShadCN/UI (radix-nova preset)   Base components
LangGraph.js v1.3.7             Agent orchestration
@langchain/openai               ChatOpenAI client (pointed at NIM)
NVIDIA NIM API                  LLM provider (layout planner)
  model: nvidia/llama-3.3-70b-instruct
  endpoint: https://integrate.api.nvidia.com/v1
  structured output: guided_json (xgrammar constrained decoding)
ai (Vercel AI SDK)              SSE streaming transport
zustand v5                      Slot state management
@modelcontextprotocol/sdk v1.29.0  MCP client (Figma, ClickUp)
recharts                        Charts (PM + Designer primitives)
@supabase/supabase-js           Token storage + DB
```

Role is passed via URL search param `?role=pm` or `?role=designer`.
No authentication system — roles are demo-selected from the landing page.

---

## Folder Structure (Final)

```
/
├── CLAUDE.md                          ← this file
├── DIARY.md                           ← session changelog (update every session)
├── types/
│   └── index.ts                       ← add types here, never modify existing
├── store/
│   └── layoutStore.ts                 ← zustand v5 store for slot state
├── lib/
│   ├── agent/
│   │   ├── graph.ts                   ← LangGraph 1.3.7 graph definition
│   │   └── nodes/
│   │       ├── primitives-registry.ts ← metadata the agent reasons about
│   │       ├── roleProfiler.ts        ← node 1: reads context signals from connectors
│   │       ├── layoutPlanner.ts       ← node 2: claude decides layout
│   │       └── dataHydrator.ts        ← node 3: fetches real data, streams events
│   ├── connectors/
│   │   ├── figma.ts                   ← Figma MCP via StreamableHTTPClientTransport
│   │   ├── clickup.ts                 ← ClickUp MCP via StreamableHTTPClientTransport
│   │   └── zeplin.ts                  ← Zeplin REST API v2 (no public MCP server yet)
│   └── supabase/
│       ├── client.ts                  ← Supabase browser client
│       ├── server.ts                  ← Supabase server client
│       └── types.ts                   ← generated Supabase types
├── components/
│   ├── primitives/                    ← elastic UI components
│   │   ├── pm/
│   │   │   ├── SprintTimeline.tsx
│   │   │   ├── KanbanBoard.tsx
│   │   │   ├── DependencyGraph.tsx
│   │   │   ├── RoadmapView.tsx
│   │   │   └── TeamVelocityWidget.tsx
│   │   └── designer/
│   │       ├── DesignHandoffStatus.tsx
│   │       ├── FigmaFileList.tsx
│   │       ├── DesignChecklistPanel.tsx
│   │       ├── AnnotationFeed.tsx
│   │       └── AssetLibraryStatus.tsx
│   └── shell/
│       ├── SlotGrid.tsx               ← layout engine, renders 4 slots
│       ├── PrimitiveRenderer.tsx      ← looks up + renders any primitive
│       └── AgentOverlay.tsx           ← thinking indicator during assembly
├── hooks/
│   └── useAgentStream.ts             ← SSE client, dispatches to zustand
└── app/
    ├── globals.css                    ← color variables, base styles
    ├── layout.tsx                     ← root layout
    ├── page.tsx                       ← role selector (Designer / PM)
    ├── dashboard/
    │   └── page.tsx                   ← reads ?role= param, renders SlotGrid
    ├── connect/
    │   └── page.tsx                   ← OAuth connect UI (Figma, ClickUp, Zeplin)
    └── api/
        ├── agent/
        │   └── route.ts               ← POST: runs LangGraph, streams AG-UI events
        └── auth/
            └── [provider]/
                ├── start/
                │   └── route.ts       ← GET: initiates OAuth (PKCE redirect)
                └── callback/
                    └── route.ts       ← GET: handles OAuth callback, saves token
```

---

## Types (Source of Truth)

All types live in `types/index.ts`. Never redefine them elsewhere.

```typescript
Role            = "pm" | "designer"   (Engineer/CTO handled by teammate branch)
SlotName        = "top-bar" | "main-panel" | "side-panel" | "bottom-feed"
PrimitiveStatus = "empty" | "loading" | "hydrated" | "error"

// PM primitives
PrimitiveName includes: "SprintTimeline" | "KanbanBoard" | "DependencyGraph"
                        | "RoadmapView" | "TeamVelocityWidget"

// Designer primitives
PrimitiveName includes: "DesignHandoffStatus" | "FigmaFileList"
                        | "DesignChecklistPanel" | "AnnotationFeed"
                        | "AssetLibraryStatus"

// Also includes KPICard (shared between roles)
```

---

## Color System (Do Not Change)

```
background:  #0A0A0F   → page background
surface:     #13131A   → cards, panels
border:      #1E1E2E   → all borders
pm:          #3B82F6   → PM accent (blue)
designer:    #8B5CF6   → Designer accent (violet)
success:     #10B981
warning:     #F59E0B
danger:      #EF4444
textprimary: #F8F8FF
textmuted:   #6B7280
```

Font: `Inter` for all UI labels and body text.
Font: `Geist Mono` for all data values, numbers, metrics, code.

Use Tailwind classes only. Never inline styles. Never hardcode hex values
in components — always use the Tailwind token (e.g. `text-designer`,
`bg-surface`, `border-border`).

---

## Role Behavior

### PM (Product Manager)
- Time horizon: this sprint + next quarter
- Primary concern: sprint progress, team velocity, cross-team blockers
- UI density: medium — charts + lists, progress-oriented
- Default main-panel: `SprintTimeline`
- Agent shifts main-panel to `KanbanBoard` if sprint ends in < 2 days
- Agent shifts `DependencyGraph` up if there are active blockers
- MCP connectors:
  - Primary: **ClickUp** (`https://mcp.clickup.com/mcp`) — task overview, reporting
  - Secondary: **Linear** (handled by teammate) — sprint data

### Designer
- Time horizon: current sprint + pending design reviews
- Primary concern: Figma files, handoff status, annotation activity
- UI density: low-medium — visual, whitespace-generous
- Default main-panel: `FigmaFileList`
- Agent shifts main-panel to `DesignHandoffStatus` if many screens are pending dev
- Agent shifts `AnnotationFeed` up if there are unread comments
- MCP connectors:
  - Primary: **Figma** (`https://mcp.figma.com/mcp`) — recent files, comments, components
  - Secondary: **Zeplin** (REST API v2) — handoff status, styleguide stats

---

## Primitives — What Each One Does

### PM Primitives

| Primitive | Slot | Connector |
|-----------|------|-----------|
| SprintTimeline | main-panel, top-bar | clickup / linear |
| KanbanBoard | main-panel | clickup |
| DependencyGraph | side-panel | clickup |
| RoadmapView | main-panel, side-panel | clickup |
| TeamVelocityWidget | bottom-feed, side-panel | clickup / linear |
| KPICard | top-bar | computed |

### Designer Primitives

| Primitive | Slot | Connector |
|-----------|------|-----------|
| FigmaFileList | main-panel, side-panel | figma |
| DesignHandoffStatus | top-bar, side-panel | zeplin |
| DesignChecklistPanel | side-panel, bottom-feed | figma |
| AnnotationFeed | bottom-feed | figma |
| AssetLibraryStatus | top-bar, side-panel | zeplin |
| KPICard | top-bar | computed |

Every primitive must:
- Accept a `data` prop (typed, never `any`)
- Accept a `status` prop of type `PrimitiveStatus`
- Render a `<Skeleton>` when `status === "loading"`
- Render an error state when `status === "error"`
- Never fetch its own data — data is injected by the hydrator

---

## LangGraph Agent — Three Nodes (v1.3.7)

**CRITICAL: Use `Annotation.Root()` for state. Never use interface-based state.**

```typescript
import { Annotation, StateGraph, START, END } from "@langchain/langgraph";

const StateAnnotation = Annotation.Root({
  role: Annotation<Role>(),
  slots: Annotation<Record<SlotName, PrimitiveConfig[]>>({
    reducer: (_, update) => update,
    default: () => ({ "top-bar": [], "main-panel": [], "side-panel": [], "bottom-feed": [] }),
  }),
  intentProfile: Annotation<IntentProfile | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),
  layoutSpec: Annotation<LayoutSpec | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),
});

const graph = new StateGraph(StateAnnotation)
  .addNode("roleProfiler", roleProfilerNode)
  .addNode("layoutPlanner", layoutPlannerNode)
  .addNode("dataHydrator", dataHydratorNode)
  .addEdge(START, "roleProfiler")
  .addEdge("roleProfiler", "layoutPlanner")
  .addEdge("layoutPlanner", "dataHydrator")
  .addEdge("dataHydrator", END);

export const app = graph.compile();
```

### Node 1: roleProfiler
- Input: `role: Role`
- Calls all connectors in parallel with `Promise.allSettled`
- PM: calls ClickUp MCP to get task counts, sprint status
- Designer: calls Figma MCP for recent files + comment counts; Zeplin for handoff status
- Returns: `IntentProfile` with focusMode and urgencyLevel
- Never throws — degrade gracefully with empty data if connector fails

### Node 2: layoutPlanner
- Input: `IntentProfile`
- Makes ONE Claude API call using `claude-sonnet-4-20250514`
- System prompt includes full `PRIMITIVES_REGISTRY` as JSON + role-specific biases
- Must return valid JSON matching `LayoutSpec` — nothing else
- If Claude returns invalid JSON, retry once, then fall back to role defaults

### Node 3: dataHydrator
- Input: `LayoutSpec`
- Fetches data for each slot's primitives in parallel
- Streams SSE events as data resolves (do NOT wait for all to finish)
- Event order: `TOOL_CALL_START` (skeleton) → `TOOL_CALL_END` (data)

---

## MCP OAuth Flow

### Initiating OAuth
```
GET /api/auth/[provider]/start
  → generates PKCE (code_verifier + code_challenge)
  → stores code_verifier in Supabase session
  → redirects to provider OAuth URL
```

### Handling Callback
```
GET /api/auth/[provider]/callback?code=...&state=...
  → exchanges code for access_token + refresh_token
  → stores in mcp_integrations table:
    { user_id, provider, access_token, refresh_token, expires_at }
  → redirects to /connect (success)
```

### Using Tokens in Connectors
```typescript
// lib/connectors/figma.ts
const token = await getMCPToken(userId, "figma")
  ?? process.env.FIGMA_ACCESS_TOKEN; // demo fallback

if (!token) throw new Error("Figma not connected");
```

### mcp_integrations Supabase Table
Added to `supabase/schema.sql`:
```sql
CREATE TABLE mcp_integrations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider      TEXT NOT NULL, -- 'figma' | 'clickup' | 'zeplin'
  access_token  TEXT NOT NULL,
  refresh_token TEXT,
  expires_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, provider)
);
```

---

## AG-UI Event Stream (The Transport Layer)

The `/api/agent` route streams Server-Sent Events. Every UI update
happens through this stream. The client hook `useAgentStream.ts` listens
and dispatches to Zustand.

### Event order (strict):

```
AGENT_THINKING   → "Analyzing your workspace..."
AGENT_THINKING   → "Planning your layout..."
TOOL_CALL_START  → { primitive, slot }   (one per primitive, triggers skeleton)
TOOL_CALL_END    → { primitive, slot, data }  (triggers hydration)
RUN_FINISHED     → agent done, overlay dismissed
```

### Rules:
- Emit `TOOL_CALL_START` immediately when a primitive is assigned to a slot
- Emit `TOOL_CALL_END` when that primitive's data is ready
- Never batch events. Emit them as they happen.
- Always emit `RUN_FINISHED` even if some connectors failed.

---

## Connector Implementation

### Figma (`lib/connectors/figma.ts`)
Uses `StreamableHTTPClientTransport` + `OAuthClientProvider`.
MCP endpoint: `https://mcp.figma.com/mcp`

Key functions:
- `getFigmaRecentFiles(token)` → list of recent files with metadata
- `getFigmaFileComments(fileId, token)` → unresolved comments/annotations
- `getFigmaComponents(fileId, token)` → component library inventory

### ClickUp (`lib/connectors/clickup.ts`)
Uses `StreamableHTTPClientTransport` + `OAuthClientProvider`.
MCP endpoint: `https://mcp.clickup.com/mcp`

Key functions:
- `getClickUpWorkspaceTasks(token)` → task overview by status
- `getClickUpSprintStatus(token)` → active sprint progress

### Zeplin (`lib/connectors/zeplin.ts`)
Uses Zeplin REST API v2 (no public MCP server as of June 2026).
Base URL: `https://api.zeplin.dev/v2`

Key functions:
- `getZeplinHandoffStatus(projectId, token)` → screens by handoff stage
- `getZeplinStyleguideStats(styleguideId, token)` → component counts

---

## Environment Variables

```bash
# Anthropic
ANTHROPIC_API_KEY=

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=

# Figma OAuth (Designer primary connector)
FIGMA_CLIENT_ID=
FIGMA_CLIENT_SECRET=
FIGMA_ACCESS_TOKEN=      # demo fallback (pre-authed token)

# ClickUp OAuth (PM secondary connector)
CLICKUP_CLIENT_ID=
CLICKUP_CLIENT_SECRET=
CLICKUP_ACCESS_TOKEN=    # demo fallback

# Zeplin OAuth (Designer secondary connector)
ZEPLIN_CLIENT_ID=
ZEPLIN_CLIENT_SECRET=
ZEPLIN_ACCESS_TOKEN=     # demo fallback
ZEPLIN_WORKSPACE_ID=

# App URL (for OAuth redirect)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Never hardcode these. Always read from `process.env`.
For demo: check Supabase token first, fall back to env var.

---

## Default Layouts (Fallback)

### PM default
```json
{
  "top-bar": ["KPICard", "KPICard", "KPICard"],
  "main-panel": ["SprintTimeline"],
  "side-panel": ["DependencyGraph"],
  "bottom-feed": ["TeamVelocityWidget"]
}
```

### Designer default
```json
{
  "top-bar": ["KPICard", "KPICard", "AssetLibraryStatus"],
  "main-panel": ["FigmaFileList"],
  "side-panel": ["DesignHandoffStatus"],
  "bottom-feed": ["AnnotationFeed"]
}
```

---

## Demo Script (What Must Work Perfectly)

1. Land on `localhost:3000` — see role selector with Designer and PM cards
2. Click **PM** — dashboard opens, agent thinking overlay appears
3. Slots show skeletons as agent streams `TOOL_CALL_START` events
4. Skeletons replaced with live data as `TOOL_CALL_END` events arrive
5. Overlay dismisses on `RUN_FINISHED`
6. Navigate back, click **Designer** — completely different layout assembles
7. Main panel shows FigmaFileList instead of SprintTimeline
8. Side panel shows DesignHandoffStatus instead of DependencyGraph

---

## What Not to Build (Our Scope)

- No Engineer or CTO roles (teammate's branch)
- No Linear connector (teammate's branch)
- No GitHub or Sentry connectors
- No user accounts (role from URL param)
- No mobile layout (desktop only)
- No dark/light toggle (dark only)
- No Notion connector (unreliable for headless agents)
- No real-time polling or websockets (one-shot agent run per page load)

---

## Common Mistakes to Avoid

**LangGraph 1.3.7** — Use `Annotation.Root()` not interface-based state.
`new StateGraph(StateAnnotation)` not `new StateGraph<AgentState>(AgentState)`.

**Zustand v5 syntax** — `create<Store>(set => ...)` not `create<Store>()(`.
The extra parenthesis pattern is v4. In v5: `create<Store>((set) => ...)`.

**Tailwind v4** — `@import "tailwindcss"` at top of `globals.css`.
No `tailwind.config.js` content array needed.

**MCP StreamableHTTP** — Import from `@modelcontextprotocol/sdk/client/streamableHttp`
not from the root package. The transport class is `StreamableHTTPClientTransport`.

**Claude API JSON** — Strip markdown fences before parsing.
`text.replace(/```json|```/g, "").trim()` before `JSON.parse()`.

**Next.js 16 async params** — `searchParams` in page components is a Promise.
Always `const params = await searchParams` before accessing `.role`.

**ShadCN components** — Always `npx shadcn@latest add [component]` before importing.

**Connector errors** — All connector functions must use `Promise.allSettled`.
One failing connector must never crash the agent run.
