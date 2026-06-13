# Project Roadmap: Role-Based Dynamic PM Dashboard

**Timeline:** June 8-14, 2026 (6 days)
**Goal:** YC Hackathon submission demonstrating agent-driven dynamic UI generation with role-based personalization

---

## 📍 Current Status (as of June 13, 2026)

| Phase | Status | Notes |
|-------|--------|-------|
| Phase 0: Setup | ✅ Complete | Next.js scaffolded, Supabase schema + types done |
| Phase 1: Primitives & Catalog | 🟡 Partial | Registry exists for Engineer + CTO only. **PM + Designer primitives missing.** |
| Phase 2: Agent Logic | 🔴 Not started | LangGraph graph, nodes, API route not yet built |
| Phase 3: Frontend Integration | 🔴 Not started | Shell components, useAgentStream hook missing |
| Phase 4: Connectors | 🔴 Not started | GitHub/Linear/Sentry connector stubs not built yet |
| **Phase 5: MCP Connectors** | 🔴 Not started | **NEW — See Phase 5 below** |

### 🔑 Immediate Next Step
Expand the type system to 4 roles (add `"pm"` and `"designer"`), then build the PM and Designer primitive components + the MCP connector layer. See `implementation_plan.md` in the artifacts for the detailed build order.

---

## Phase 0: Pre-Build Setup (Friday June 6-7, 1-2 hours)

### Critical Path Items (Do These First)

- [ ] Create Next.js 15 project with TypeScript + Tailwind
  ```bash
  npx create-next-app@latest flux --typescript --tailwind --app
  ```
- [ ] Install core dependencies:
  ```bash
  npm install ai @ai-sdk/anthropic langchain @langchain/core @langchain/anthropic
  npm install @langchain/langgraph zod typescript
  npm install @radix-ui/react-icons shadcn-ui
  npm install prisma @prisma/client
  ```
- [ ] Setup `.env.local`:
  ```
  ANTHROPIC_API_KEY=sk-xxx
  DATABASE_URL=postgresql://user:pass@host/db
  NEXT_PUBLIC_ROLE_AVATAR_URL=...
  ```
- [ ] Initialize Prisma schema (see Appendix A)
- [ ] Create project structure (see Section 7)

**Skip if time-constrained:**
- Database migrations (use in-memory store initially)
- Logging/observability

---

## Phase 1: Foundation & Primitives (Days 1-2, Saturday-Sunday)

### Day 1 Saturday: Primitive Catalog & Core Data Models

**Morning (4 hours):**
1. **Define primitive specifications**
   - TaskCard (for engineers: shows task, assignee, due date, status)
   - SprintTimeline (for PMs: shows sprint progress, burndown)
   - DesignChecklistPanel (for designers: shows design tasks, reviews pending)
   - ExecutiveMetricsWidget (for CTOs: shows system health, deployment freq)
   - KanbanBoard (cross-role: high-level task organization)
   - DocumentExplorer (for designers: shows specs, prototypes)
   - CodeReviewQueue (for engineers: pending PRs)
   - DependencyGraph (for PMs/CTOs: cross-team blockers)

2. **Create shadcn/ui wrapper components** for each primitive
   ```
   src/components/primitives/
   ├── TaskCard.tsx
   ├── SprintTimeline.tsx
   ├── DesignChecklistPanel.tsx
   ├── ExecutiveMetricsWidget.tsx
   ├── KanbanBoard.tsx
   └── ...
   ```
   Each component:
   - Takes `props` object (role-specific)
   - Renders via shadcn/ui base (Button, Card, Table, etc.)
   - Accepts mock data initially

3. **Build Primitive Registry** (in-memory JSON)
   ```typescript
   // lib/primitives/registry.ts
   export const PRIMITIVES: PrimitiveSpec[] = [
     {
       id: "task-card",
       name: "TaskCard",
       displayName: "Task Card",
       component: TaskCard,
       propsSchema: { taskId: "string", status: "enum", ... },
       roleAffinities: ["engineer", "pm"],
       description: "Single task with details and actions",
       thumbnail: "/primitives/task-card.png",
     },
     // ... 7 more
   ];
   ```

4. **Create role-to-primitive affinity map**
   ```typescript
   // lib/roles/defaults.ts
   export const ROLE_DEFAULTS = {
     engineer: {
       preferredPrimitives: ["task-card", "code-review-queue", "dependency-graph"],
       layoutMode: "grid",
       gridCols: 12,
     },
     designer: {
       preferredPrimitives: ["design-checklist", "document-explorer", "kanban"],
       layoutMode: "flex",
     },
     pm: {
       preferredPrimitives: ["sprint-timeline", "kanban", "dependency-graph"],
       layoutMode: "grid",
     },
     cto: {
       preferredPrimitives: ["metrics-widget", "dependency-graph", "code-review-queue"],
       layoutMode: "grid",
     },
   };
   ```

**Afternoon (4 hours):**
5. **Build basic layout renderer**
   ```typescript
   // lib/layout/renderer.tsx
   export function renderA2UI(spec: A2UINode): React.ReactNode {
     return spec.children.map(child => {
       const Primitive = PRIMITIVES.find(p => p.id === child.name)?.component;
       return <Primitive key={child.id} {...child.props} />;
     });
   }
   ```

6. **Create mock data generator**
   ```typescript
   // lib/mocks/data.ts
   export function generateMockContext(role: string) {
     return {
       assignedProjects: ["Project Alpha", "Project Beta"],
       recentTasks: [/* 5-10 tasks */],
       metrics: { velocity: 45, burnRate: 0.8 },
       // ...
     };
   }
   ```

**Deliverable:** 8 shadcn/ui components rendering mock data, role defaults mapped, in-memory registry ready

---

### Day 2 Sunday: User Context Tool & First Agent Node

**Morning (4 hours):**
1. **Implement `get_user_context` tool**
   ```typescript
   // lib/agent/tools/get-user-context.ts
   const getUserContextTool = tool({
     name: "get_user_context",
     description: "Fetch user's behavioral profile and role-specific metadata",
     schema: z.object({
       user_id: z.string(),
       role: z.enum(["engineer", "designer", "pm", "cto"]),
     }),
     execute: async ({ user_id, role }) => {
       // For hackathon: return mock data based on role
       return generateMockContext(role);
     },
   });
   ```

2. **Build LangGraph graph skeleton**
   ```typescript
   // lib/agent/graph.ts
   export async function createLayoutGraph(role: string) {
     const model = new ChatAnthropic({
       modelName: "claude-3-5-sonnet-20241022",
     });

     const graph = new StateGraph(AgentState)
       .addNode("classify_intent", async (state) => {
         // Placeholder: call Claude to classify intent
         return state;
       })
       .addNode("select_primitives", async (state) => {
         // Placeholder: skeleton only
         return state;
       })
       .addEdge("START", "classify_intent")
       .addEdge("classify_intent", "select_primitives")
       .addEdge("select_primitives", "END");

     return graph.compile();
   }
   ```

3. **Create AgentState interface**
   ```typescript
   // lib/agent/types.ts
   export interface AgentState {
     user_id: string;
     role: "engineer" | "designer" | "pm" | "cto";
     intent: string;
     selectedPrimitives: string[];
     layoutSpec: LayoutSpec | null;
     a2uiPayload: A2UINode[] | null;
     messages: { role: string; content: string }[];
   }
   ```

**Afternoon (4 hours):**
4. **Build API route scaffold**
   ```typescript
   // app/api/agent/chat/route.ts
   export async function POST(request: Request) {
     const { messages, role } = await request.json();
     
     const agent = await createLayoutGraph(role);
     const result = await agent.invoke({
       user_id: "user-123", // Mock for hackathon
       role,
       intent: messages[messages.length - 1].content,
       messages,
       selectedPrimitives: [],
       layoutSpec: null,
       a2uiPayload: null,
     });

     return Response.json({ 
       message: "Dashboard initialized",
       a2ui: result.a2uiPayload,
     });
   }
   ```

5. **Setup basic error handling & logging**
   ```typescript
   // lib/logger.ts
   export function logAgent(node: string, state: AgentState) {
     console.log(`[${node}] Role=${state.role}, Intent=${state.intent}`);
   }
   ```

6. **Create dashboard page shell**
   ```typescript
   // app/dashboard/[role]/page.tsx
   export default async function RoleBasedDashboard({ params: { role } }) {
     return (
       <div className="p-8">
         <h1>Dashboard for {role}</h1>
         <div id="dashboard-content">
           {/* Will be populated by agent */}
         </div>
       </div>
     );
   }
   ```

**Deliverable:** LangGraph graph skeleton, API route responding, AgentState types defined, role-specific mock data flowing through system

---

## Phase 2: Core Agent Logic & Hydration (Days 3-4, Monday-Tuesday)

### Day 3 Monday: Primitive Selection & Layout Composition

**Morning (4 hours):**
1. **Implement `list_primitives` tool**
   ```typescript
   // lib/agent/tools/list-primitives.ts
   const listPrimitivesTool = tool({
     name: "list_primitives",
     description: "Search the component primitive catalog by role and intent",
     schema: z.object({
       role: z.enum(["engineer", "designer", "pm", "cto"]),
       intent: z.string(),
       limit: z.number().default(6),
     }),
     execute: async ({ role, intent, limit }) => {
       // Filter primitives by role affinity
       const candidates = PRIMITIVES.filter(p =>
         p.roleAffinities.includes(role)
       );
       
       // Simple scoring: prefer high-affinity primitives
       const scored = candidates.map(c => ({
         ...c,
         score: c.roleAffinities.indexOf(role) === 0 ? 10 : 5,
       }));
       
       return scored
         .sort((a, b) => b.score - a.score)
         .slice(0, limit)
         .map(p => ({
           id: p.id,
           name: p.name,
           displayName: p.displayName,
           description: p.description,
         }));
     },
   });
   ```

2. **Implement `compose_layout` tool**
   ```typescript
   // lib/agent/tools/compose-layout.ts
   const composeLayoutTool = tool({
     name: "compose_layout",
     description: "Arrange selected primitives into a layout with props",
     schema: z.object({
       primitiveIds: z.array(z.string()),
       layoutMode: z.enum(["grid", "flex"]).default("grid"),
     }),
     execute: async ({ primitiveIds, layoutMode }) => {
       const specs = primitiveIds.map(id => 
         PRIMITIVES.find(p => p.id === id)
       );
       
       // Create A2UI spec
       const a2ui: A2UINode = {
         type: "container",
         layout: layoutMode,
         gap: "md",
         children: specs.map((spec, idx) => ({
           type: "component",
           name: spec!.id,
           props: {
             // Mock props for hackathon
             title: spec!.displayName,
           },
           width: layoutMode === "grid" ? 6 : "auto",
           height: 3,
         })),
       };

       return a2ui;
     },
   });
   ```

3. **Wire tools into LangGraph model**
   ```typescript
   const modelWithTools = model.bindTools([
     getUserContextTool,
     listPrimitivesTool,
     composeLayoutTool,
   ]);
   ```

4. **Implement `select_primitives` node**
   ```typescript
   .addNode("select_primitives", async (state) => {
     const response = await modelWithTools.invoke([
       {
         role: "user",
         content: `Role: ${state.role}. Intent: ${state.intent}. Select best primitives.`,
       },
     ]);

     // Extract tool calls
     const toolCalls = response.tool_calls || [];
     // Parse which primitives were selected
     
     return {
       ...state,
       selectedPrimitives: extractSelectedIds(toolCalls),
     };
   })
   ```

**Afternoon (4 hours):**
5. **Implement `compose_layout` node**
   ```typescript
   .addNode("compose_layout", async (state) => {
     if (!state.selectedPrimitives.length) {
       // Fallback to role defaults
       const defaults = ROLE_DEFAULTS[state.role];
       state.selectedPrimitives = defaults.preferredPrimitives;
     }

     const a2ui = buildLayoutA2UI(state.selectedPrimitives, state.role);
     
     return {
       ...state,
       a2uiPayload: [a2ui],
     };
   })
   ```

6. **Create A2UI serialization helper**
   ```typescript
   // lib/a2ui/serialize.ts
   export function a2uiToJSON(node: A2UINode): string {
     return JSON.stringify(node, null, 2);
   }
   ```

7. **Update API route to stream responses**
   ```typescript
   // app/api/agent/chat/route.ts - improved
   export async function POST(request: Request) {
     const { messages, role } = await request.json();
     const agent = await createLayoutGraph(role);
     
     const result = await agent.invoke({
       user_id: "user-123",
       role,
       intent: messages[messages.length - 1].content,
       // ...
     });

     // Return A2UI in response
     return Response.json({
       status: "success",
       a2ui: result.a2uiPayload,
       selectedPrimitives: result.selectedPrimitives,
     });
   }
   ```

**Deliverable:** Full agent graph executing, A2UI specs being generated, role-specific primitive selection working

---

### Day 4 Tuesday: Frontend Integration & useChat Hook

**Morning (4 hours):**
1. **Implement `useA2UIRenderer` hook**
   ```typescript
   // lib/hooks/useA2UIRenderer.ts
   export function useA2UIRenderer(messages: any[]) {
     const [components, setComponents] = useState<A2UINode[]>([]);
     const [isRendering, setIsRendering] = useState(false);

     useEffect(() => {
       setIsRendering(true);
       
       // Find latest A2UI payload in messages
       const lastResponse = messages
         .filter(m => m.role === "assistant")
         .pop();

       if (lastResponse?.content) {
         try {
           const a2ui = JSON.parse(lastResponse.content);
           setComponents(a2ui.children || []);
         } catch (e) {
           console.error("Failed to parse A2UI", e);
         }
       }
       
       setIsRendering(false);
     }, [messages]);

     return { components, isRendering };
   }
   ```

2. **Implement `DashboardRenderer` component**
   ```typescript
   // components/DashboardRenderer.tsx
   export function DashboardRenderer({ components }: { components: A2UINode[] }) {
     return (
       <div className="grid grid-cols-12 gap-4">
         {components.map((spec) => {
           const Primitive = getPrimitiveComponent(spec.name);
           return (
             <div
               key={spec.name}
               className={`col-span-${spec.width || 6}`}
             >
               <Primitive {...spec.props} />
             </div>
           );
         })}
       </div>
     );
   }
   ```

3. **Wire useChat into dashboard page**
   ```typescript
   // app/dashboard/[role]/page.tsx
   "use client";

   import { useChat } from "@ai/react";
   import { useA2UIRenderer } from "@/lib/hooks/useA2UIRenderer";

   export default function RoleBasedDashboard({ params: { role } }) {
     const { messages, isLoading, input, handleInputChange, handleSubmit } = useChat({
       api: "/api/agent/chat",
       body: { role },
       streamProtocol: "sse",
     });

     const { components, isRendering } = useA2UIRenderer(messages);

     return (
       <div className="space-y-4">
         <h1 className="text-3xl font-bold">Dashboard: {role}</h1>
         
         {isRendering && <p className="text-gray-500">Assembling interface...</p>}
         
         <DashboardRenderer components={components} />

         <form onSubmit={handleSubmit} className="mt-6">
           <input
             value={input}
             onChange={handleInputChange}
             placeholder="Ask to customize your dashboard..."
             className="w-full border rounded p-2"
           />
         </form>
       </div>
     );
   }
   ```

**Afternoon (4 hours):**
4. **Build role switcher**
   ```typescript
   // components/RoleSwitcher.tsx
   export function RoleSwitcher({ currentRole, onSwitch }: Props) {
     const roles = ["engineer", "designer", "pm", "cto"];
     
     return (
       <div className="flex gap-2 mb-4">
         {roles.map(role => (
           <button
             key={role}
             onClick={() => onSwitch(role)}
             className={`px-4 py-2 rounded ${
               role === currentRole ? "bg-blue-600 text-white" : "bg-gray-200"
             }`}
           >
             {role.charAt(0).toUpperCase() + role.slice(1)}
           </button>
         ))}
       </div>
     );
   }
   ```

5. **Add role switching to main layout**
   ```typescript
   // app/dashboard/layout.tsx
   "use client";

   import { useState } from "react";
   import { RoleSwitcher } from "@/components/RoleSwitcher";

   export default function DashboardLayout({ children }) {
     const [role, setRole] = useState("engineer");

     return (
       <div className="p-8">
         <RoleSwitcher currentRole={role} onSwitch={setRole} />
         {children}
       </div>
     );
   }
   ```

6. **Test end-to-end: log in → select role → agent generates layout → render**
   - Verify A2UI payload is serialized correctly
   - Check Tailwind grid classes are applied
   - Test role switcher rebuilds dashboard

7. **Add basic animations for assembly**
   ```typescript
   // Add to DashboardRenderer
   <motion.div
     initial={{ opacity: 0, y: 10 }}
     animate={{ opacity: 1, y: 0 }}
     transition={{ delay: idx * 0.1 }}
   >
     <Primitive {...spec.props} />
   </motion.div>
   ```

**Deliverable:** Full frontend integration working, role switching triggers agent re-run, visible UI assembly with animations

---

## Phase 3: Polish & Customization (Days 5-6, Wednesday-Thursday)

### Day 5 Wednesday: Runtime Customization & Second Role Template

**Morning (4 hours):**
1. **Implement `customize_layout` tool**
   ```typescript
   const customizeLayoutTool = tool({
     name: "customize_layout",
     description: "Add, remove, or update components in the current layout",
     schema: z.object({
       action: z.enum(["add", "remove", "update"]),
       componentId: z.string().optional(),
       newComponent: z.string().optional(),
     }),
     execute: async ({ action, componentId, newComponent }) => {
       // Return updated A2UI spec
       // For hackathon: mock implementation
       return { success: true };
     },
   });
   ```

2. **Add customize node to graph**
   ```typescript
   .addNode("customize", async (state) => {
     // Optional: only if user provides customization intent
     if (state.intent.includes("add") || state.intent.includes("remove")) {
       // Call customize tool
       return updateA2UI(state);
     }
     return state;
   })
   ```

3. **Build "Add Component" UI**
   ```typescript
   // components/ComponentAdder.tsx
   export function ComponentAdder({ onAdd }: { onAdd: (id: string) => void }) {
     const available = PRIMITIVES.filter(p => /* not already in layout */);
     
     return (
       <Dialog>
         <DialogTrigger>+ Add Component</DialogTrigger>
         <DialogContent>
           <div className="grid grid-cols-2 gap-4">
             {available.map(p => (
               <button
                 key={p.id}
                 onClick={() => onAdd(p.id)}
                 className="border rounded p-4 hover:bg-gray-100"
               >
                 {p.displayName}
               </button>
             ))}
           </div>
         </DialogContent>
       </Dialog>
     );
   }
   ```

**Afternoon (4 hours):**
4. **Build role-specific second template (Designer)**
   - Ensure Designer sees: DesignChecklistPanel, DocumentExplorer, KanbanBoard
   - Different from Engineer: no CodeReviewQueue, no SprintTimeline
   - Verify smooth transition when switching roles

5. **Add visual feedback for assembly**
   ```typescript
   // Skeleton loading state
   export function DashboardSkeleton() {
     return (
       <div className="grid grid-cols-12 gap-4">
         {[1, 2, 3, 4].map(i => (
           <Skeleton key={i} className="col-span-6 h-64" />
         ))}
       </div>
     );
   }

   // In page:
   {isLoading ? <DashboardSkeleton /> : <DashboardRenderer ... />}
   ```

6. **Add chat message display**
   ```typescript
   // components/ChatMessages.tsx
   export function ChatMessages({ messages }) {
     return (
       <div className="space-y-4 max-h-64 overflow-y-auto">
         {messages.map((msg, idx) => (
           <div
             key={idx}
             className={`p-3 rounded ${
               msg.role === "user" ? "bg-blue-100" : "bg-gray-100"
             }`}
           >
             <p className="font-semibold capitalize">{msg.role}</p>
             <p className="text-sm">{msg.content}</p>
           </div>
         ))}
       </div>
     );
   }
   ```

**Deliverable:** Runtime customization working, second role template polished, smooth UX with animations and feedback

---

### Day 6 Thursday: Demo Video & Final Polish

**Morning (4 hours):**
1. **Create clean demo script** (2-minute video)
   - Scene 1: Open app → select Engineer role → watch dashboard assemble
   - Scene 2: Switch to Designer → completely different layout appears
   - Scene 3: Type "add a dependency graph" → new component slides in
   - Voice-over: Explain how agent selected primitives based on role

2. **Record demo video**
   - Use OBS or Loom
   - Screen recording of the app
   - Add captions/text overlays for clarity
   - Export as MP4

3. **Improve visual polish**
   - Ensure all typography is clean (use shadcn/ui typography)
   - Add proper spacing/padding throughout
   - Set up dark mode toggle (optional but nice)
   - Verify responsive on mobile (use Tailwind breakpoints)

4. **Write README**
   ```markdown
   # Flux: Role-Based Dynamic Project Management

   An AI-driven project management tool that generates personalized dashboards based on user role.

   ## Quick Start

   ```bash
   git clone ...
   npm install
   npm run dev
   ```

   ## Demo

   [Link to demo video]

   ## How It Works

   1. User logs in with a role (Engineer, Designer, PM, CTO)
   2. LangGraph agent analyzes role context
   3. Agent selects appropriate primitives from elastic catalog
   4. Frontend renders A2UI spec into live UI
   5. User can customize via chat interface

   ## Architecture

   - **Frontend:** Next.js 15 + shadcn/ui + Vercel AI SDK
   - **Agent:** LangGraph + Anthropic Claude
   - **Primitives:** Hydration-first elastic components

   ## Submission

   YC S26 RFS: Dynamic Software Interfaces
   ```

**Afternoon (4 hours):**
5. **Final testing & bug fixes**
   - [ ] Role switcher works for all 4 roles
   - [ ] A2UI payload serializes correctly
   - [ ] Components render without errors
   - [ ] Chat interface accepts text input
   - [ ] No TypeScript errors
   - [ ] Deploys to Vercel without warnings

6. **Deploy to Vercel**
   ```bash
   vercel deploy --prod
   ```

7. **Create submission package**
   - [ ] GitHub repo link
   - [ ] Live demo URL
   - [ ] 2-minute demo video
   - [ ] README with architecture
   - [ ] Technical notes (see Appendix B)

**Deliverable:** Polished, deployed, submission-ready application with demo video

---

## Critical Path Dependencies

```
Primitives (Day 1) ─┐
                    ├─→ Registry (Day 2) ─┐
Role Defaults (D1) ─┘                     │
                                          ├─→ Agent Graph (Day 3) ──→ Frontend (Day 4)
API Route (Day 2) ───────────────────────┘
```

**If running behind:**
- **Skip Day 5:** Can submit with 2 roles instead of 4. Still demonstrates core thesis.
- **Reduce primitives:** Demo with 5 components instead of 8.
- **Use mock agent:** If LangGraph setup fails, use simple rule-based primitive selector instead.

---

## Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| LangGraph streaming complexity | Start with simple `.invoke()` before adding streaming |
| Prisma/Postgres setup slow | Use in-memory store (JavaScript object) initially |
| A2UI spec mismatch | Create TypeScript interfaces early (Day 1) and validate with `zod` |
| Role switching breaks state | Test each role in isolation first, then add switcher |
| Anthropic API rate limits | Use 3.5 Sonnet (cheaper) + mock responses for testing |

---

## Success Criteria

✅ **Minimal:** Load app → login as Engineer → dashboard assembles in <3 seconds with task-centric layout
✅ **Target:** Switch to Designer → completely different layout (design-centric) assembles smoothly
✅ **Stretch:** Chat interface allows adding/removing components dynamically
✅ **Demo Video:** 2 minutes showing the full flow

---

## Phase 5: MCP Connector Integration (NEW — Required for PM + Designer Telemetry)

> Added June 13, 2026. This phase must be completed **after Phase 4 connectors** but the architecture decisions below inform Phase 1-4 development.

### Why MCP?

Each role's dashboard needs live, up-to-date telemetry from the tools that role actually uses. Raw API calls work for GitHub/Linear/Sentry (already planned). For Figma, Zeplin, and ClickUp, the **official vendor-hosted MCP servers** are the correct integration path in June 2026 — they handle auth, rate limiting, and schema stability.

### MCP Architecture: Streamable HTTP (2026 Standard)

```typescript
// Pattern for all remote MCP calls in lib/connectors/
import { createMCPClient } from '@ai-sdk/mcp';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp';

async function getMCPData(mcpUrl: string, token: string) {
  const transport = new StreamableHTTPClientTransport(
    new URL(mcpUrl),
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const client = await createMCPClient({ transport });
  return client.tools(); // Tool list from vendor MCP server
}
```

**Key decisions:**
- Transport: Streamable HTTP (single endpoint, POST + GET) — replaces old SSE
- Auth: API token / access token in `.env.local` for hackathon (OAuth post-submission)
- Library: `@ai-sdk/mcp` (Vercel AI SDK official) + `@modelcontextprotocol/sdk`

### New Dependencies (need approval before install)

```bash
npm install @ai-sdk/mcp @modelcontextprotocol/sdk
```

---

### Connector Assignments by Role

| Role | Primary MCP | Secondary Connector | Key Data Surfaces |
|------|------------|--------------------|--------------------|
| **Engineer** | Linear (`https://mcp.linear.app/mcp`) | GitHub (`@octokit/rest`) | Assigned issues, PRs, CI status |
| **CTO** | Linear MCP | Sentry REST | Velocity, risk matrix, production errors |
| **PM** | Linear MCP | ClickUp (`https://mcp.clickup.com/mcp`) | Sprint progress, task overview, reporting |
| **Designer** | Figma (`https://mcp.figma.com/mcp`) | Zeplin MCP | Recent files, comments, handoff status |

---

### Designer Connector Rationale: Why Zeplin (not Notion/Storybook)?

**Zeplin** is the correct second connector for Designer because:
- It surfaces **design handoff progress** — how many screens are Ready for Dev, In Dev, Implemented — which is genuine PM telemetry for a designer
- It does not add in-app design creation features (stays within scope)
- Zeplin's MCP server provides structured access to: component specs, handoff status, styleguide components, design token diffs
- The data is dashboard-worthy: a designer can see "5 screens shipped this sprint" alongside Figma comment activity

Notion is explicitly flagged in the project brief as "less reliable for headless agents" and its June 2026 OAuth-only server further confirms this.

---

### Phase 5 Build Tasks

**5.1 Install MCP SDK packages**
```bash
npm install @ai-sdk/mcp @modelcontextprotocol/sdk
```

**5.2 Build `lib/connectors/figma.ts`**
- `getRecentFiles(token)` — recent Figma files with metadata
- `getFileComments(fileId, token)` — unresolved annotations/comments
- `getFileComponents(fileId, token)` — component library inventory

**5.3 Build `lib/connectors/zeplin.ts`**
- `getHandoffStatus(projectId, token)` — screen counts by handoff stage
- `getStyleguideStats(styleguideId, token)` — component library health

**5.4 Build `lib/connectors/clickup.ts`**
- `getWorkspaceTasks(workspaceId, token)` — PM's task overview
- `getSprintStatus(spaceId, token)` — sprint-level reporting

**5.5 Update `lib/agent/nodes/roleProfiler.ts`**
- Add PM branch: calls Linear (cycles + dependencies) + ClickUp
- Add Designer branch: calls Figma (recent files + comments) + Zeplin

**5.6 Add environment variables**
```bash
# .env.local additions for Phase 5
FIGMA_ACCESS_TOKEN=your_figma_personal_access_token
ZEPLIN_ACCESS_TOKEN=your_zeplin_access_token
ZEPLIN_WORKSPACE_ID=your_workspace_id
CLICKUP_API_KEY=your_clickup_api_key
CLICKUP_WORKSPACE_ID=your_workspace_id
```

**5.7 Update `.env.example`** to document all new vars

**5.8 Update `CLAUDE.md`** to add:
- PM and Designer role behavior descriptions
- New primitive names in the catalog table
- New connectors in the connector table
- New env vars in the environment variables section

---

### Phase 5 Success Criteria

- [ ] `lib/connectors/figma.ts` returns real file list for a configured Figma token
- [ ] `lib/connectors/zeplin.ts` returns handoff status for a configured project
- [ ] `lib/connectors/clickup.ts` returns task overview for a configured workspace
- [ ] PM dashboard hydrates with Linear + ClickUp data
- [ ] Designer dashboard hydrates with Figma + Zeplin data
- [ ] All connectors degrade gracefully (return empty data, not crash) when tokens missing

---

## Appendix A: Prisma Schema (Optional)


```prisma
// prisma/schema.prisma

model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String?
  role          String   @default("engineer")
  createdAt     DateTime @default(now())
  
  preferences   UserPreference[]
  dashboards    Dashboard[]
}

model UserPreference {
  id        String   @id @default(cuid())
  userId    String
  role      String
  layoutMode String  @default("grid")
  components String[] // JSON serialized
  
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([userId, role])
}

model Dashboard {
  id        String   @id @default(cuid())
  userId    String
  name      String
  role      String
  a2uiSpec  String   // JSON
  createdAt DateTime @default(now())
  
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

---

## Appendix B: Technical Notes for Judges

Write a `TECHNICAL_NOTES.md` file for submission explaining:

1. **Why hydration-first over code generation?**
   - Safer (no arbitrary code execution)
   - Faster (no sandbox overhead)
   - Still demonstrates YC thesis: flexible, personalized UI

2. **How role-based selection works**
   - User context (role) fed to agent
   - Agent reasons about role-specific goals
   - Primitive selection biased by role affinity map
   - Result: Engineer sees task-centric UI, Designer sees design-centric UI

3. **What makes this different from traditional dashboards**
   - Traditional: Static layout, users customize manually (if at all)
   - Flux: Agent generates layout based on role, no developer involved
   - User can further customize via chat (optional feature)

4. **Scalability notes**
   - Primitives = fixed set of components (currently 8, easily extends to 20+)
   - Agent reasoning is O(1) relative to catalog size
   - A2UI serialization is efficient JSON
   - No E2B/sandbox overhead

5. **What would ship in production (post-hackathon)**
   - Persistent dashboard storage (Prisma + Postgres)
   - User behavior tracking → improve role affinity over time
   - CopilotKit integration for enterprise features
   - MCP server for connecting to external tools (Jira, Linear, etc.)
