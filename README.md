# Dynamic UI Dashboard

Role-based dynamic interfaces assembled by an AI agent at runtime.

---

## Overview

Dynamic UI Dashboard is a project management tool where a LangGraph agent reads live signals from GitHub, Linear, and Sentry, then decides which UI components to mount and in which layout slots. The same set of components renders differently depending on whether the user is an engineer or a CTO. Layout decisions are streamed to the client in real time, so each primitive appears as the agent resolves it. No layout is hardcoded; every arrangement is a product of the agent's reasoning over current context.

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15.3.3 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Base components | ShadCN/UI (radix-nova preset) |
| Agent orchestration | LangGraph.js |
| Layout planner model | Claude Sonnet 4 via `@anthropic-ai/sdk` |
| Streaming transport | Vercel AI SDK (AG-UI events over SSE) |
| State management | Zustand v5 |
| GitHub connector | `@octokit/rest` |
| Linear connector | `@linear/sdk` |
| Charts | recharts |

---

## Project structure

```
/
├── CLAUDE.md                          ← architecture rules and build order
├── tailwind.config.ts
├── types/
│   └── index.ts                       ← all shared types, single source of truth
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
│       ├── github.ts
│       ├── linear.ts
│       └── sentry.ts
├── components/
│   ├── primitives/                    ← UI components mounted by the agent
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
│       ├── SlotGrid.tsx               ← renders 4 layout slots
│       ├── PrimitiveRenderer.tsx      ← resolves and renders primitives by name
│       └── AgentOverlay.tsx           ← thinking indicator during assembly
├── hooks/
│   └── useAgentStream.ts             ← SSE client, dispatches events to zustand
└── app/
    ├── globals.css
    ├── layout.tsx
    ├── page.tsx                       ← role selector
    ├── dashboard/
    │   └── page.tsx                   ← reads ?role= param, renders SlotGrid
    └── api/
        └── agent/
            └── route.ts              ← POST: runs LangGraph, streams AG-UI events
```

---

## Getting started

**Prerequisites**

- Node.js 20 or later
- npm 10 or later
- API credentials for Anthropic, GitHub, Linear, and Sentry (see environment variables below)

**Clone and install**

```bash
git clone git@github.com:saifahmeddd/dynamic-interfaces.git
cd dynamic-interfaces
npm install
```

**Environment setup**

```bash
cp .env.local.example .env.local
```

Fill in all values in `.env.local` (see the environment variables section below).

**Run the dev server**

```bash
npm run dev
```

Open `http://localhost:3000`.

---

## Environment variables

| Variable | Required | Where to get it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | [console.anthropic.com](https://console.anthropic.com) |
| `GITHUB_TOKEN` | Yes | GitHub Settings > Developer settings > Personal access tokens |
| `GITHUB_ORG` | Yes | Your GitHub organization slug |
| `GITHUB_USERNAME` | Yes | Your GitHub username |
| `LINEAR_API_KEY` | Yes | Linear Settings > API > Personal API keys |
| `SENTRY_AUTH_TOKEN` | Yes | Sentry Settings > Auth Tokens |
| `SENTRY_ORG` | Yes | Your Sentry organization slug |
| `SENTRY_PROJECT` | Yes | Your Sentry project slug |

All variables are read from `process.env` at runtime. The app will throw a descriptive error on startup if any required variable is missing.

---

## How it works

**1. Role selection**

The user navigates to `/?role=engineer` or `/?role=cto`, or selects a role from the home page. The role is passed as a URL search param to `/dashboard?role=engineer`. No authentication, no session storage.

**2. Agent runs**

On dashboard load, the client POSTs to `/api/agent`. The LangGraph graph runs three nodes in sequence: `roleProfiler` fetches live signals from all three connectors in parallel; `layoutPlanner` sends the resulting intent profile to Claude Sonnet 4, which returns a `LayoutSpec` JSON object naming which primitives go in which slots; `dataHydrator` fetches the data each primitive needs and streams results back as AG-UI events over SSE.

**3. UI assembles**

The `useAgentStream` hook receives SSE events and dispatches them to the Zustand store. Each `TOOL_CALL_START` event mounts a primitive in its slot with a loading skeleton. Each `TOOL_CALL_END` event hydrates that primitive with real data. The assembly is visible in sequence as the agent resolves each slot.

---

## Roles

| | Engineer | CTO |
|---|---|---|
| Time horizon | Today and current sprint | Current quarter |
| Primary concern | My PRs, my issues, CI status, blockers | Team velocity, delivery risk, production health |
| UI density | High, list-heavy, action-oriented | Low, chart-heavy, signal-oriented |
| Default main panel | `PRFeed` | `VelocityGraph` |
| Agent shifts main panel when | Sprint ends in less than 2 days (to `IssueQueue`) | A project is off-track (to `RiskMatrix`) |
| Agent elevates Sentry feed when | CI is failing | A P0 incident is active |

---

## Connectors

**GitHub** (`lib/connectors/github.ts`)

Uses `@octokit/rest`. Provides open PRs assigned to the user, PRs awaiting the user's review, CI check status per ref, and merged PR throughput per week over the last 6 weeks.

**Linear** (`lib/connectors/linear.ts`)

Uses `@linear/sdk`. Provides issues assigned to the user, issues with active blockers, current sprint burndown data, velocity across the last 6 cycles, projects flagged as at-risk, and per-member issue counts for capacity estimation.

**Sentry** (`lib/connectors/sentry.ts`)

Uses `fetch` against the Sentry REST API. Provides unresolved errors sorted by event count, fatal-level issues across the org, and a per-day error rate trend over the last 14 days.

---

## Branch strategy

| Branch | Purpose |
|---|---|
| `main` | Stable, releasable state |
| `dev` | Integration branch; all feature branches merge here first |
| `feat/*` | One branch per feature or fix, cut from `dev` |

`main` receives merges from `dev` only when `dev` is verified stable. Direct commits to `main` are not permitted.

---

## Contributing

Cut a branch from `dev`:

```bash
git checkout dev
git pull origin dev
git checkout -b feat/your-feature-name
```

Commit format follows [Conventional Commits](https://www.conventionalcommits.org/):

```
type(scope): short description

Types: feat, fix, chore, refactor, docs, test
Example: feat(primitives): add BurndownChart component
```

Before opening a PR:

```bash
npm run lint
npx tsc --noEmit
```

Open the PR against `dev`, not `main`. Include a short description of what changed and why. One approval required before merge.
