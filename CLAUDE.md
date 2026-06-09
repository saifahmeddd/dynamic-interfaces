# CLAUDE.md — Dynamic UI Dashboard

This file is the single source of truth for how this project is built.
Read it fully before touching any file. Follow it exactly.

---

## What This Project Is

A project management dashboard where an AI agent assembles the UI at
runtime based on the user's role. Not role-based views — role-based
interfaces. The same component kit, orchestrated differently per role.

Two roles: **Engineer** and **CTO**.
Three connectors: **GitHub**, **Linear**, **Sentry**.
One agent: **LangGraph** with three nodes, powered by **Claude Sonnet 4**.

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
   It lives at `lib/agent/primitives-registry.ts`. Every new primitive
   must be registered there before it can be used by the agent.

10. **Streaming is sacred.** The AG-UI event stream in
    `app/api/agent/route.ts` must always emit events in the correct
    order: `AGENT_THINKING` → `TOOL_CALL_START` → `TOOL_CALL_END` →
    `RUN_FINISHED`. Never collapse this into a single response.

---

## Tech Stack (Locked)

```
Next.js 15.3.3 (App Router)    Framework
TypeScript (strict)             Language
Tailwind CSS v4                 Styling
ShadCN/UI (radix-nova preset)   Base components
LangGraph.js                    Agent orchestration
@anthropic-ai/sdk               Claude API (layout planner)
ai (Vercel AI SDK)              AG-UI streaming transport
zustand v5                      Slot state management
@octokit/rest                   GitHub connector
@linear/sdk                     Linear connector
recharts                        Charts (CTO primitives)
```

No Clerk. No auth. Role is passed via URL search param `?role=engineer`
or `?role=cto`. Do not add authentication.

---

## Folder Structure (Final)

```
/
├── CLAUDE.md                          ← this file
├── middleware.ts                      ← do not touch
├── tailwind.config.ts                 ← do not touch
├── types/
│   └── index.ts                       ← add types here, never modify existing
├── store/
│   └── layoutStore.ts                 ← zustand store for slot state
├── lib/
│   ├── agent/
│   │   ├── graph.ts                   ← LangGraph graph definition
│   │   ├── primitives-registry.ts     ← metadata the agent reasons about
│   │   └── nodes/
│   │       ├── roleProfiler.ts        ← node 1: reads context signals
│   │       ├── layoutPlanner.ts       ← node 2: claude decides layout
│   │       └── dataHydrator.ts        ← node 3: fetches real data
│   └── connectors/
│       ├── github.ts                  ← GitHub REST via @octokit/rest
│       ├── linear.ts                  ← Linear via @linear/sdk
│       └── sentry.ts                  ← Sentry REST via fetch
├── components/
│   ├── primitives/                    ← elastic UI components
│   │   ├── KPICard.tsx
│   │   ├── PRFeed.tsx
│   │   ├── PRReviewQueue.tsx
│   │   ├── IssueQueue.tsx
│   │   ├── BlockerList.tsx
│   │   ├── SentryAlertFeed.tsx
│   │   ├── VelocityGraph.tsx
│   │   ├── RiskMatrix.tsx
│   │   ├── BurndownChart.tsx
│   │   ├── TeamCapacityBar.tsx
│   │   ├── MilestoneTracker.tsx
│   │   └── ThroughputChart.tsx
│   └── shell/
│       ├── SlotGrid.tsx               ← layout engine, renders 4 slots
│       ├── PrimitiveRenderer.tsx      ← looks up + renders any primitive
│       └── AgentOverlay.tsx           ← thinking indicator during assembly
├── hooks/
│   └── useAgentStream.ts             ← SSE client, dispatches to zustand
└── app/
    ├── globals.css                    ← color variables, base styles
    ├── layout.tsx                     ← root layout, no auth provider
    ├── page.tsx                       ← role selector (Engineer / CTO)
    ├── dashboard/
    │   └── page.tsx                   ← reads ?role= param, renders SlotGrid
    └── api/
        └── agent/
            └── route.ts              ← POST: runs LangGraph, streams AG-UI events
```

---

## Types (Source of Truth)

All types live in `types/index.ts`. Never redefine them elsewhere.

```typescript
Role            = "engineer" | "cto"
SlotName        = "top-bar" | "main-panel" | "side-panel" | "bottom-feed"
PrimitiveStatus = "empty" | "loading" | "hydrated" | "error"
PrimitiveName   = (see types/index.ts for full union)

PrimitiveConfig = { primitive, props, status, data? }
LayoutSpec      = { role, reasoning, slots: Record<SlotName, PrimitiveConfig[]> }
AGUIEvent       = { type, message?, tool?, args?, result?, key?, value? }
IntentProfile   = { role, focusMode, urgencyLevel, contextSignals, timestamp }
```

---

## Color System (Do Not Change)

```
background:  #0A0A0F   → page background
surface:     #13131A   → cards, panels
border:      #1E1E2E   → all borders
engineer:    #3B82F6   → engineer accent (blue)
cto:         #8B5CF6   → CTO accent (violet)
success:     #10B981
warning:     #F59E0B
danger:      #EF4444
textprimary: #F8F8FF
textmuted:   #6B7280
```

Font: `Inter` for all UI labels and body text.
Font: `Geist Mono` for all data values, numbers, metrics, code.

Use Tailwind classes only. Never inline styles. Never hardcode hex values
in components — always use the Tailwind token (e.g. `text-engineer`,
`bg-surface`, `border-border`).

---

## Role Behavior

### Engineer
- Time horizon: today and this sprint
- Primary concern: my PRs, my issues, CI status, blockers
- UI density: high — list-heavy, action-oriented
- Default main-panel: `PRFeed`
- Agent shifts main-panel to `IssueQueue` if sprint ends in < 2 days
- Agent shifts `SentryAlertFeed` up if CI is failing

### CTO
- Time horizon: this quarter
- Primary concern: team velocity, delivery risk, production health
- UI density: low — charts, trends, signal-oriented
- Default main-panel: `VelocityGraph`
- Agent shifts main-panel to `RiskMatrix` if a project is off-track
- Agent shifts `SentryAlertFeed` up if a P0 incident is active

---

## Primitives — What Each One Does

| Primitive | Role | Slot | Connector |
|-----------|------|------|-----------|
| KPICard | both | top-bar | computed |
| PRFeed | engineer | main-panel, side-panel | github |
| PRReviewQueue | engineer | side-panel, main-panel | github |
| IssueQueue | engineer | main-panel, bottom-feed | linear |
| BlockerList | engineer | bottom-feed, side-panel | linear |
| SentryAlertFeed | both | side-panel, bottom-feed | sentry |
| VelocityGraph | cto | main-panel | linear |
| RiskMatrix | cto | main-panel, side-panel | linear |
| BurndownChart | both | side-panel | linear |
| TeamCapacityBar | cto | bottom-feed, side-panel | linear |
| MilestoneTracker | cto | bottom-feed | linear |
| ThroughputChart | cto | bottom-feed, side-panel | github |

Every primitive must:
- Accept a `data` prop (typed, never `any`)
- Accept a `status` prop of type `PrimitiveStatus`
- Render a `<Skeleton>` when `status === "loading"`
- Render an error state when `status === "error"`
- Never fetch its own data — data is injected by the hydrator

---

## LangGraph Agent — Three Nodes

### Node 1: roleProfiler
- Input: `role: Role`
- Calls all three connectors in parallel with `Promise.allSettled`
- Returns: `IntentProfile` with focusMode and urgencyLevel derived from
  the signals
- Never throws — if a connector fails, degrade gracefully with empty data

### Node 2: layoutPlanner
- Input: `IntentProfile`
- Makes ONE Claude API call using `claude-sonnet-4-20250514`
- System prompt includes the full `PRIMITIVES_REGISTRY` as JSON
- Must return valid JSON matching `LayoutSpec` — nothing else
- If Claude returns invalid JSON, retry once, then fall back to the
  default layout for that role (defined in `lib/agent/graph.ts`)

### Node 3: dataHydrator
- Input: `LayoutSpec`
- Fetches data for each primitive's `dataSource` in parallel
- Streams each result into the Zustand store as it resolves via the
  AG-UI event stream — do not wait for all to finish before emitting

---

## AG-UI Event Stream (The Transport Layer)

The `/api/agent` route streams Server-Sent Events. Every UI update
happens through this stream. The client hook `useAgentStream.ts` listens
and dispatches to Zustand.

### Event order (strict):

```
AGENT_THINKING   → "Analyzing your context..."
AGENT_THINKING   → "Planning your layout..."
TOOL_CALL_START  → { primitive, slot }   (one per primitive, triggers skeleton)
TOOL_CALL_END    → { primitive, slot, data }  (triggers hydration)
RUN_FINISHED     → agent done, overlay dismissed
```

### Rules:
- Emit `TOOL_CALL_START` immediately when the agent decides a primitive
  goes in a slot — before data is fetched. This shows the skeleton.
- Emit `TOOL_CALL_END` when that primitive's data is ready.
- Never batch events. Emit them as they happen.
- Always emit `RUN_FINISHED` even if some connectors failed.

---

## Connector Implementation

### GitHub (`lib/connectors/github.ts`)
Uses `@octokit/rest`. Requires `GITHUB_TOKEN` env var.

Key functions:
- `getAssignedPRs(username)` → open PRs assigned to user
- `getReviewRequestedPRs(username)` → PRs awaiting user's review
- `getCIStatus(owner, repo, ref)` → latest check run status
- `getOrgThroughput(org)` → merged PRs per week for last 6 weeks

### Linear (`lib/connectors/linear.ts`)
Uses `@linear/sdk`. Requires `LINEAR_API_KEY` env var.

Key functions:
- `getAssignedIssues(userId)` → open issues assigned to user
- `getBlockedIssues(teamId)` → issues with blockers
- `getCurrentCycle(teamId)` → active sprint with burndown data
- `getCycleVelocity(teamId)` → last 6 cycles, points completed
- `getProjectsAtRisk(teamId)` → projects past due or flagged
- `getMemberCapacity(teamId)` → issues per member this cycle

### Sentry (`lib/connectors/sentry.ts`)
Uses `fetch` against Sentry REST API. Requires `SENTRY_AUTH_TOKEN`,
`SENTRY_ORG`, `SENTRY_PROJECT` env vars.

Key functions:
- `getUnresolvedIssues(project)` → unresolved errors, sorted by events
- `getP0Issues(org)` → fatal-level issues across org
- `getErrorRateTrend(project)` → error count per day last 14 days

---

## Environment Variables

```bash
# Anthropic
ANTHROPIC_API_KEY=

# GitHub
GITHUB_TOKEN=
GITHUB_ORG=
GITHUB_USERNAME=

# Linear
LINEAR_API_KEY=

# Sentry
SENTRY_AUTH_TOKEN=
SENTRY_ORG=
SENTRY_PROJECT=
```

Never hardcode these. Always read from `process.env`. Always check they
exist before making API calls and throw a descriptive error if missing.

---

## Role Selection (No Auth)

Role comes from the URL search param `?role=engineer` or `?role=cto`.

```typescript
// app/dashboard/page.tsx
const role = searchParams.role === "cto" ? "cto" : "engineer";
```

The home page (`app/page.tsx`) is a simple selector — two buttons, one
for each role, each linking to `/dashboard?role=engineer` or
`/dashboard?role=cto`.

Do not add cookies, localStorage, sessions, or any auth system.

---

## Build Order (Follow This Exactly)

Build in phases. Complete and verify each phase before starting the next.
Never skip ahead.

### Phase 1 — Shell (no agent, no data)
1. `app/page.tsx` — role selector, two buttons
2. `components/shell/SlotGrid.tsx` — 4 slots, skeleton states
3. `components/shell/PrimitiveRenderer.tsx` — lookup + render by name
4. `store/layoutStore.ts` — zustand store
5. `app/dashboard/page.tsx` — reads role param, renders SlotGrid

Verify: role selector loads, clicking a role shows the empty dashboard
with 4 slot areas visible.

### Phase 2 — Primitives (static, no connector data yet)
6. `components/primitives/KPICard.tsx`
7. `components/primitives/PRFeed.tsx`
8. `components/primitives/IssueQueue.tsx`
9. `components/primitives/SentryAlertFeed.tsx`
10. `components/primitives/VelocityGraph.tsx`
11. `components/primitives/RiskMatrix.tsx`

Verify: hardcode a test LayoutSpec in dashboard/page.tsx and confirm
all 6 primitives render correctly with mock data.

### Phase 3 — Agent (layout planning, no real connector data yet)
12. `lib/agent/primitives-registry.ts`
13. `lib/agent/nodes/layoutPlanner.ts` — Claude API call
14. `lib/agent/nodes/roleProfiler.ts` — stub signals for now
15. `lib/agent/graph.ts` — wire the LangGraph graph
16. `app/api/agent/route.ts` — SSE stream
17. `hooks/useAgentStream.ts` — client SSE listener

Verify: agent runs for both roles, layout spec is logged to console,
primitives mount in correct slots with mock data.

### Phase 4 — Connectors (real data)
18. `lib/connectors/github.ts`
19. `lib/connectors/linear.ts`
20. `lib/connectors/sentry.ts`
21. `lib/agent/nodes/dataHydrator.ts` — wire connectors to layout spec
22. `lib/agent/nodes/roleProfiler.ts` — replace stubs with real signals

Verify: each connector returns real data, primitives hydrate with live
information.

### Phase 5 — Polish
23. `components/shell/AgentOverlay.tsx` — thinking indicator
24. Remaining primitives: BurndownChart, TeamCapacityBar,
    PRReviewQueue, BlockerList, MilestoneTracker, ThroughputChart
25. Role-specific accent colors applied per dashboard
26. Skeleton → hydrated transition animations
27. Error states for failed connector calls

---

## Claude API Call (Layout Planner)

Model: `claude-sonnet-4-20250514`
Max tokens: 1000
Temperature: not set (use default)

The system prompt must:
- Explain the agent's job clearly
- Include the full PRIMITIVES_REGISTRY as JSON
- Define all 4 slot names and their constraints
- State role-specific biases
- Demand JSON-only output — no prose, no markdown, no code fences

The user message must include:
- Role
- Focus mode
- Urgency level (1-5)
- Context signals as JSON

If the response is not valid JSON, retry once with an added instruction
"Your last response was not valid JSON. Return only the JSON object."
If it fails again, use the default layout for that role.

---

## Default Layouts (Fallback)

### Engineer default
```json
{
  "top-bar": ["KPICard", "KPICard", "KPICard"],
  "main-panel": ["PRFeed"],
  "side-panel": ["IssueQueue"],
  "bottom-feed": ["SentryAlertFeed"]
}
```

### CTO default
```json
{
  "top-bar": ["KPICard", "KPICard", "KPICard"],
  "main-panel": ["VelocityGraph"],
  "side-panel": ["RiskMatrix"],
  "bottom-feed": ["TeamCapacityBar"]
}
```

---

## Demo Script (What Must Work Perfectly)

1. Land on `localhost:3000` — see role selector with Engineer and CTO buttons
2. Click **Engineer** — dashboard opens, agent thinking overlay appears
3. Slots show skeletons one by one as agent streams TOOL_CALL_START events
4. Skeletons replaced with live data as TOOL_CALL_END events arrive
5. Overlay dismisses on RUN_FINISHED
6. Navigate back, click **CTO** — completely different layout assembles
7. Main panel shows VelocityGraph instead of PRFeed
8. Side panel shows RiskMatrix instead of IssueQueue

This contrast — same primitives, different orchestration — is the entire
thesis. It must be smooth, visible, and fast.

---

## What Not to Build

- No user accounts or authentication
- No ability for users to manually rearrange primitives
- No settings or preferences page
- No mobile layout (desktop only for hackathon)
- No dark/light mode toggle (dark only)
- No Figma, Slack, HubSpot, or Notion connectors
- No real-time polling or websockets (one-shot agent run per page load)
- No database or persistent storage
- No deployment configuration (Vercel, Docker, etc.)

---

## Common Mistakes to Avoid

**Zustand v5 syntax** — `create<Store>()` not `create<Store>()(`. The
extra parenthesis pattern is v4. In v5 it is `create<Store>(set => ...)`.

**Tailwind v4** — No `tailwind.config.js` content array needed for v4
in some setups. If classes are not applying, check `globals.css` has
`@import "tailwindcss"` at the top.

**LangGraph streaming** — Use `streamEvents` not `stream` if you need
granular node-level events. For this project, manually emit SSE events
inside each node rather than relying on LangGraph's built-in streaming.

**Connector errors** — All connector functions must use
`Promise.allSettled` not `Promise.all`. One failing connector must never
crash the agent run.

**ShadCN components** — Always install with
`npx shadcn@latest add [component]` before importing. Do not import
components that haven't been added yet.

**Claude API JSON** — Strip markdown fences before parsing.
`text.replace(/```json|```/g, "").trim()` before `JSON.parse()`.

**Next.js 15 async params** — `searchParams` in page components is now
a Promise in Next.js 15. Always await it:
`const params = await searchParams`.
