# Prism: Project Brief & Technical Introduction

**Project:** Prism — Role-Based Dynamic Project Management Dashboard
**Challenge:** YC Summer 2026 RFS: Dynamic Software Interfaces
**Timeline:** 6 days (June 8-14, 2026)
**Status:** Pre-build, ready for development

---

## 1. Executive Summary

**What is Prism?**

Prism is a project management tool that generates **personalized dashboards in real-time** based on user role. Instead of a one-size-fits-all interface, each user (Engineer, Designer, PM, CTO) gets a completely different layout—selected and composed by an AI agent—instantly upon login.

**Demo (60 seconds):**
1. Load app → Select "Engineer" role → Dashboard assembles with task-centric layout (TaskCard + CodeReviewQueue + DependencyGraph)
2. Switch to "Designer" → Entire dashboard rebuilds with design-centric layout (DesignChecklistPanel + DocumentExplorer + KanbanBoard)
3. Type in chat: "Add a burndown chart" → Agent adds SprintTimeline component, slides in smoothly
4. **Key insight:** No developer touched the code. The agent chose which primitives to show, then composed them into a layout.

**Why This Matters:**

YC asks: "We think that in the future, software companies will ship shared primitives with full intention that users will heavily modify the final interfaces."

Prism proves this works. Shared primitives (8 shadcn/ui components) + intelligent agent orchestration = infinitely customizable UX without developer involvement.

---

## 2. Core Architecture (Hydration-First, Not Code-Generation)

### **Design Philosophy**

**Hydration-first:** Agent configures pre-built components, not generates code from scratch.

**Why?**
- Faster: Agent inference ~150ms + React render ~50ms = <1s total
- Safe: No arbitrary code execution, no sandbox overhead
- Reliable: Constrained to known primitives, guaranteed to render
- Scalable: Add new primitives to catalog without retraining agent

### **Data Flow**

```
User selects role + provides intent
    ↓
LangGraph 4-node state machine invokes:
    1. classify_intent: Is this init_dashboard or customize_layout?
    2. get_user_context: Load role profile (projects, tasks, preferences)
    3. select_primitives: Agent picks best components for role + intent
    4. compose_layout: Assemble selected components into A2UI JSON spec
    ↓
Vercel AI SDK streams A2UI JSON to frontend via useChat hook
    ↓
React DashboardRenderer maps JSON component IDs to React components
    ↓
shadcn/ui components render live with animations
    ↓
User sees dashboard <3 seconds after role selection
```

### **Key Distinction: A2UI vs. Code Generation**

| Approach | How It Works | Cost | Safety | Reliability |
|----------|-------------|------|--------|-------------|
| **Hydration (Prism)** | Agent selects from primitive catalog, configures props | ~200ms | ✅ Safe (no code execution) | ✅ Guaranteed |
| **Code Generation** | Agent writes JSX → sandboxed execution → renders | ~2-5s | ⚠️ Risky (arbitrary code) | ⚠️ Variable quality |

**For hackathon:** Hydration-first is the only viable path.

---

## 3. Tech Stack

### **Frontend**
- **Framework:** Next.js 15 (App Router, React Server Components)
- **UI Library:** shadcn/ui (8 elastic primitives)
- **Styling:** Tailwind CSS
- **Agent Bridge:** Vercel AI SDK (`useChat` hook, SSE streaming)
- **Animations:** Framer Motion (optional, for polish)

### **Backend / Agent Orchestration**
- **Runtime:** Node.js (Next.js API routes)
- **Agent Framework:** LangGraph (TypeScript) — state machine, tool binding
- **LLM Provider:** Anthropic Claude 3.5 Sonnet (structured tool calling)
- **Tool Definitions:** Zod (schema validation)

### **Data Layer**
- **Database (Hackathon):** In-memory JavaScript objects (no setup)
- **Database (Production):** Prisma + PostgreSQL (schema included)
- **OAuth Token Storage:** Prisma `MCPIntegration` table

### **Deployment**
- **Hosting:** Vercel (one command)
- **Environment:** Node.js 18+, no Docker needed for hackathon

### **Why This Stack?**

1. **Tight integration:** Vercel AI SDK + LangGraph is the 2026 consensus for agent-driven generative UI
2. **Type safety:** End-to-end TypeScript from API to React prevents runtime surprises
3. **Streaming native:** Built-in SSE support means users see "Assembling interface..." feedback
4. **No E2B overhead:** No sandbox cold starts, no rate limits, no complexity

---

## 4. The Agent Harness: How It Works

### **Agent State Schema**

```typescript
interface AgentState {
  user_id: string;
  role: "engineer" | "designer" | "pm" | "cto";
  intent: string; // User's free-form request
  
  selectedPrimitives: string[]; // Component IDs from catalog
  layoutSpec: LayoutSpec | null; // grid/flex, gap size, responsive
  a2uiPayload: A2UINode[] | null; // Final JSON spec sent to frontend
  
  messages: Array<{ role: string; content: string }>;
  tool_calls: ToolCall[];
}
```

### **LangGraph Graph Structure**

```typescript
StateGraph<AgentState>
  .addNode("classify_intent", async (state) => { ... })
  .addNode("get_user_context", async (state) => { ... })
  .addNode("select_primitives", async (state) => { ... })
  .addNode("compose_layout", async (state) => { ... })
  .addEdge(START, "classify_intent")
  .addEdge("classify_intent", "get_user_context")
  .addEdge("get_user_context", "select_primitives")
  .addEdge("select_primitives", "compose_layout")
  .addEdge("compose_layout", END)
```

### **Tool Definitions (4 Core Tools)**

| Tool | Purpose | Input | Output |
|------|---------|-------|--------|
| `get_user_context` | Fetch role profile (projects, tasks, preferences) | `(user_id, role)` | `{ assignedProjects, recentTasks, preferredComponents }` |
| `list_primitives` | Search component catalog by role + intent | `(role, intent, limit)` | `[{ id, name, displayName, description }]` |
| `compose_layout` | Assemble selected primitives into A2UI spec | `(primitiveIds, layoutMode, gap)` | `{ a2ui: A2UINode, estimatedLoadTime }` |
| `customize_layout` | Add/remove/reorder components (runtime) | `(action, componentId, props)` | `{ updatedA2UI, success }` |

### **API Route: `/api/agent/chat`**

```typescript
POST /api/agent/chat
{
  messages: Message[],  // Conversation history
  role: "engineer" | "designer" | "pm" | "cto"
}

Response:
{
  status: "success",
  a2ui: A2UINode,  // JSON spec for frontend
  selectedPrimitives: string[],
  estimatedLoadTime: number (ms)
}
```

---

## 5. The Eight Primitives (Elastic Component Catalog)

Each primitive is a shadcn/ui wrapper component that accepts a `props` object. The agent configures which primitives appear, and in what order.

### **Task Management**
1. **TaskCard** — Single task with details (status, assignee, due date)
   - Affinity: Engineer (primary), PM (secondary)
   - Props: `taskId`, `title`, `status`, `assignee`, `dueDate`

2. **KanbanBoard** — Drag-friendly task columns
   - Affinity: Designer, PM
   - Props: `columns[]`, `tasks[]`, `onDragEnd`

### **Planning & Visibility**
3. **SprintTimeline** — Sprint progress, burndown, velocity
   - Affinity: PM (primary), CTO (secondary)
   - Props: `sprintId`, `percentComplete`, `startDate`, `endDate`

4. **DependencyGraph** — Task/team dependencies, blockers
   - Affinity: CTO (primary), PM (secondary)
   - Props: `nodes[]`, `edges[]`, `highlightPath`

### **Design-Specific**
5. **DesignChecklistPanel** — Design review tasks, approval status
   - Affinity: Designer (primary)
   - Props: `items[]`, `onToggle`

6. **DocumentExplorer** — Browse design specs, prototypes, component library
   - Affinity: Designer (primary)
   - Props: `documents[]`, `selectedId`, `onSelect`

### **Engineering-Specific**
7. **CodeReviewQueue** — Pending PRs, review status, comments
   - Affinity: Engineer (primary), CTO (secondary)
   - Props: `prs[]`, `onReview`

### **Executive**
8. **ExecutiveMetricsWidget** — System health, deployment frequency, MTTR
   - Affinity: CTO (primary)
   - Props: `healthScore`, `deploymentFreq`, `incidents`

---

## 6. Role-Based Defaults (What Each User Sees on First Load)

Agent selects these if no customization is provided. Designer/PM/Engineer can ask to "add X" or "remove Y" via chat.

### **Engineer**
**Template:** Task-centric, code-focused
- **Default Primitives:** TaskCard, CodeReviewQueue, DependencyGraph
- **Layout Mode:** Grid (12 columns)
- **Why:** Engineers want to see their assigned work + what's blocking them + how it fits in the broader system
- **MCP Connectors:**
  - Primary: **Linear MCP** (list assigned issues, create bugs, check sprint status)
  - Secondary: GitHub MCP (optional, pull recent commit context)

### **Designer**
**Template:** Design-focused, review-centric
- **Default Primitives:** DesignChecklistPanel, DocumentExplorer, KanbanBoard
- **Layout Mode:** Flex (more visual whitespace)
- **Why:** Designers need to track design reviews, reference specs, and organize work by status
- **MCP Connectors:**
  - Primary: **Figma MCP** (get design context, pull component specs, export assets)
  - Secondary: Notion MCP (optional, pull design system docs)

### **PM**
**Template:** Planning-focused, roadmap-centric
- **Default Primitives:** SprintTimeline, KanbanBoard, DependencyGraph
- **Layout Mode:** Grid
- **Why:** PMs orchestrate sprints, track progress, identify cross-team dependencies
- **MCP Connectors:**
  - Primary: **Linear MCP** (list issues by status, manage sprints, create initiatives)
  - Secondary: Notion MCP (optional, pull roadmap docs)

### **CTO**
**Template:** Visibility-focused, health-centric
- **Default Primitives:** ExecutiveMetricsWidget, DependencyGraph, CodeReviewQueue
- **Layout Mode:** Grid
- **Why:** CTOs need system visibility + architectural clarity + engineering velocity signals
- **MCP Connectors:**
  - Primary: **Linear MCP** (cross-team issue visibility, cycle progress, blocked items)
  - Secondary: Custom metrics API (optional, system health endpoints)

---

## 7. MCP Connectors: How They Integrate

### **What is an MCP Connector?**

MCP = Model Context Protocol. It's a standardized way for AI agents to interact with external services (Figma, Linear, etc.) via OAuth, without storing API keys in your codebase.

When the agent needs to pull data from Figma/Linear, it calls an MCP tool. The tool uses your stored OAuth token to fetch real data, then returns structured JSON.

### **Integration Pattern**

```typescript
// 1. User authenticates with Figma/Linear (one-time)
// OAuth flow stores token in Prisma MCPIntegration table

// 2. Agent invokes MCP tool
const figmaContextTool = tool({
  name: "get_figma_design_context",
  schema: z.object({ file_id: z.string() }),
  execute: async ({ file_id }) => {
    const token = await getMCPToken(user_id, "figma");
    const response = await figmaOAuthClient.getDesignContext({ fileId: file_id });
    return response; // Structured JSON
  },
});

// 3. Agent receives data, uses it to inform primitive selection
// Example: "Designer is working on component library → select DocumentExplorer + highlight Figma specs"
```

### **Connector Specifics**

#### **Figma MCP (Designer Primary)**
- **URL:** `https://mcp.figma.com/mcp`
- **Auth:** OAuth 2.0 (one-click, browser-based)
- **Tools You'll Use:**
  - `get_design_context(file_id)` — Pull design specs, components, color palette
  - `list_files()` — Browse designer's recent Figma files
  - `export_nodes(node_ids)` — Extract assets as PNG/SVG
  - `add_comment(file_id, text)` — Post feedback on designs
- **Setup Time:** ~10 minutes (includes OAuth redirect URI config)
- **Hackathon Viability:** ✅ Excellent — stable, well-documented

#### **Linear MCP (PM & Engineer Primary)**
- **URL:** `https://mcp.linear.app/mcp`
- **Auth:** OAuth 2.1 (one-click, browser-based)
- **Tools You'll Use:**
  - `list_issues(status, assignee, project)` — Fetch issues with filters
  - `create_issue(title, description, priority, assignee)` — Create tasks from chat
  - `update_issue(issue_id, status, priority)` — Update task status
  - `get_project(project_id)` — Fetch project scope and milestones
  - `list_cycles()` — Get sprint info (start date, velocity, burndown)
- **Setup Time:** ~5 minutes (most streamlined OAuth)
- **Hackathon Viability:** ✅ Excellent — actively maintained by Linear + Anthropic partnership

#### **Notion MCP (Secondary for All Roles)**
- **URL:** `https://mcp.notion.com/mcp` (hosted)
- **Auth:** OAuth 2.0 (one-click)
- **Tools You'll Use:**
  - `search_pages(query)` — Find docs in workspace
  - `get_page(page_id)` — Fetch page content
  - `list_databases()` — Enumerate databases
- **Setup Time:** ~5 minutes
- **Hackathon Viability:** ⚠️ Works, but designed for interactive tools (less reliable for headless agents)
- **Use Case:** Optional, for pulling reference docs (design system, roadmap, onboarding)

---

## 8. User Flows: The Demo Script

### **Flow 1: First Login (Engineer)**

```
User arrives at /dashboard/select-role
  ↓ Clicks "Engineer"
  ↓ Navigates to /dashboard/engineer
  ↓ useChat hook sends POST /api/agent/chat { role: "engineer", intent: "initialize" }
  ↓ LangGraph agent invokes:
    - get_user_context(role="engineer") → Returns: { projects: [...], tasks: [...] }
    - list_primitives(role="engineer", limit=6) → Returns: [TaskCard, CodeReviewQueue, DependencyGraph]
    - compose_layout(primitives) → Returns A2UI JSON
  ↓ A2UI JSON streams to frontend
  ↓ DashboardRenderer maps JSON to React components
  ↓ TaskCard, CodeReviewQueue, DependencyGraph appear with fade-in animation
  ↓ User sees their 10 assigned tasks, 3 pending code reviews, team dependencies
  ✅ Total time: <3 seconds
```

### **Flow 2: Role Switch (Designer)**

```
User clicks "Designer" button
  ↓ RoleSwitcher captures click
  ↓ useChat sends POST /api/agent/chat { role: "designer", intent: "initialize" }
  ↓ LangGraph agent runs with role="designer"
  ↓ Selects: DesignChecklistPanel, DocumentExplorer, KanbanBoard
  ↓ Old layout fades out (CSS animation), new layout fades in
  ✅ Dramatic visual change: entirely different dashboard
```

### **Flow 3: Runtime Customization (Chat)**

```
Engineer types: "Add a burndown chart"
  ↓ useChat sends POST /api/agent/chat { intent: "Add a burndown chart" }
  ↓ Agent classifies intent as "customize_layout"
  ↓ Calls customize_layout(action="add", component="sprint-timeline")
  ↓ Compose new A2UI with 4 components (was 3)
  ↓ SprintTimeline slides in from bottom
  ✅ Smooth interaction, feels responsive
```

---

## 9. Development Phases & Deliverables

### **Phase 1: Primitives & Catalog (Days 1-2, ~12 hours)**
- [ ] Create 8 shadcn/ui wrapper components
- [ ] Build in-memory PRIMITIVES registry
- [ ] Define ROLE_DEFAULTS mapping
- [ ] Create mock data generator

**Deliverable:** 8 components rendering mock data, role defaults mapped

### **Phase 2: Agent & Tools (Days 3-4, ~10 hours)**
- [ ] Build LangGraph state machine (4 nodes)
- [ ] Implement tool definitions (get_user_context, list_primitives, compose_layout)
- [ ] Create `/api/agent/chat` route
- [ ] Wire Vercel AI SDK useChat hook

**Deliverable:** Agent executes end-to-end, A2UI spec generated and streamed

### **Phase 3: Frontend Integration & Polish (Days 5-6, ~10 hours)**
- [ ] Implement useA2UIRenderer hook
- [ ] Build DashboardRenderer component
- [ ] Add RoleSwitcher component
- [ ] Animations, loading states, error handling
- [ ] Deploy to Vercel

**Deliverable:** Role switching rebuilds dashboard visibly, demo video recorded, submitted

### **Post-Hackathon (Production Roadmap)**
- [ ] Add MCP connectors (Figma for designers, Linear for PM/Engineer)
- [ ] Prisma + PostgreSQL for persistence
- [ ] OAuth token management
- [ ] Chat customization (add/remove components)
- [ ] User behavior tracking → improve role affinity over time
- [ ] CopilotKit integration for enterprise features

---

## 10. Critical Implementation Notes

### **A2UI JSON Specification**

The agent generates JSON that looks like this:

```json
{
  "type": "container",
  "layout": "grid",
  "gap": "md",
  "children": [
    {
      "type": "component",
      "name": "task-card",
      "props": {
        "taskId": "t123",
        "title": "Fix login bug",
        "status": "in-progress",
        "assignee": "alice@company.com",
        "dueDate": "2026-06-15"
      },
      "width": 6,
      "height": 2
    },
    {
      "type": "component",
      "name": "code-review-queue",
      "props": {
        "prs": [...]
      },
      "width": 6,
      "height": 3
    }
  ]
}
```

Frontend renders this by:
1. Finding `task-card` ID in PRIMITIVES registry
2. Getting the React component: `const TaskCard = PRIMITIVES.find(p => p.id === "task-card").component`
3. Rendering: `<TaskCard {...props} />`

### **Error Handling (Fallbacks)**

If agent fails, show role defaults:
```typescript
if (!state.a2uiPayload) {
  const defaults = ROLE_DEFAULTS[state.role];
  state.selectedPrimitives = defaults.preferredPrimitives;
  // Compose default layout
}
```

### **Token & Context Management**

- Agent state is ephemeral (recreated per request in hackathon)
- For production: Use LangGraph checkpoints + Postgres
- No need to manage conversation history in DB yet

### **Performance Expectations**

- Agent inference: ~150ms (Claude 3.5 Sonnet)
- React render: ~50ms (8 components)
- Frontend animation: ~500ms (fade-in stagger)
- **Total E2E: <1 second** (users see "Assembling interface..." feedback for 3-5 seconds to feel responsive)

---

## 11. Testing Strategy (Hackathon-Minimal)

**Manual testing only (no unit tests needed):**

1. **Role switching:** Load engineer → switch to designer → verify completely different UI
2. **Agent inference:** Check LangGraph graph executes all 4 nodes without error
3. **A2UI rendering:** Verify JSON deserialization doesn't crash frontend
4. **MCP tools (if integrated):** Manually test Figma/Linear OAuth flow one time
5. **Fallbacks:** Disable agent, verify role defaults render correctly

**No need for:**
- E2E test suites
- Unit tests on primitives
- Integration tests on agent nodes

---

## 12. Success Criteria

### **Minimal (Must-Have)**
- ✅ Load app, select Engineer role, dashboard assembles with 3+ Engineer-appropriate components in <3 seconds
- ✅ Switch to Designer, completely different layout appears
- ✅ 2-minute demo video showing the above
- ✅ Deployed to Vercel with live URL

### **Target (Nice-to-Have)**
- ✅ All 4 roles render visibly different dashboards
- ✅ Chat interface lets user say "add X component" and component appears
- ✅ Smooth animations during role switch and component addition

### **Stretch (If Time Permits)**
- ✅ Figma MCP integration (Designer pulls real design specs)
- ✅ Linear MCP integration (PM/Engineer see real issues)
- ✅ Persistent dashboard storage (Prisma + Postgres)

---

## 13. Getting Started (First 60 Minutes)

1. **Clone template Next.js project:**
   ```bash
   npx create-next-app@latest prism --typescript --tailwind --app
   cd prism
   npm install ai @ai-sdk/anthropic langchain @langchain/core @langchain/anthropic @langchain/langgraph zod prisma @prisma/client
   ```

2. **Create `.env.local`:**
   ```
   ANTHROPIC_API_KEY=sk-...
   ```

3. **Create folder structure:**
   ```
   lib/agent/
   lib/primitives/
   lib/roles/
   lib/a2ui/
   lib/hooks/
   components/primitives/
   app/api/agent/chat/
   ```

4. **Copy code templates from the accompanying Module Structure doc** (03_MODULE_STRUCTURE.md)

5. **Start dev server:**
   ```bash
   npm run dev
   # Open http://localhost:3000
   ```

---

## 14. Key References

- **YC RFS:** https://www.ycombinator.com/launches/MhU-dynamic-software-interfaces
- **Figma MCP Docs:** https://help.figma.com/hc/en-us/articles/32132100833559
- **Linear MCP Docs:** https://linear.app/docs/mcp
- **LangGraph JS:** https://langchain-ai.github.io/langgraphjs/
- **Vercel AI SDK:** https://sdk.vercel.ai

---

## Questions to Ask Yourself Before Starting

1. **Do I understand the hydration-first approach?** (Agent configures, doesn't generate)
2. **Can I explain the 4-node LangGraph graph?** (classify → context → select → compose)
3. **Do I know what A2UI JSON looks like?** (Component IDs + props in JSON)
4. **Have I created a Next.js app with TypeScript before?** (If not, budget 2 extra hours)
5. **Am I comfortable with Zod schema validation?** (Used in tool definitions)

If you answer "no" to #1-2, re-read sections 2 & 4. If "no" to #3, re-read section 8.

---

**Good luck. Ship fast. Focus on the demo.**
