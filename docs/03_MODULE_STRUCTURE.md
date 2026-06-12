# Module Structure & Key File Templates

---

## Directory Tree (Complete)

```
flux/
├── app/
│   ├── api/
│   │   └── agent/
│   │       └── chat/
│   │           └── route.ts              [API endpoint for agent]
│   ├── dashboard/
│   │   ├── layout.tsx                    [RoleSwitcher + shared layout]
│   │   └── [role]/
│   │       └── page.tsx                  [Main dashboard page]
│   ├── layout.tsx                        [Root layout + providers]
│   └── page.tsx                          [Landing/login page]
│
├── lib/
│   ├── agent/
│   │   ├── graph.ts                      [LangGraph state machine]
│   │   ├── types.ts                      [AgentState interface]
│   │   └── tools/
│   │       ├── get-user-context.ts       [Tool: fetch user data]
│   │       ├── list-primitives.ts        [Tool: search primitives]
│   │       ├── compose-layout.ts         [Tool: build A2UI spec]
│   │       └── customize-layout.ts       [Tool: modify existing layout]
│   │
│   ├── primitives/
│   │   ├── registry.ts                   [Primitive catalog]
│   │   └── specs/
│   │       ├── task-card.ts              [TaskCard component]
│   │       ├── sprint-timeline.ts        [SprintTimeline component]
│   │       ├── design-checklist.ts       [DesignChecklistPanel]
│   │       ├── metrics-widget.ts         [ExecutiveMetricsWidget]
│   │       ├── kanban-board.ts           [KanbanBoard]
│   │       ├── document-explorer.ts      [DocumentExplorer]
│   │       ├── code-review-queue.ts      [CodeReviewQueue]
│   │       └── dependency-graph.ts       [DependencyGraph]
│   │
│   ├── roles/
│   │   └── defaults.ts                   [Role-to-primitive affinity map]
│   │
│   ├── a2ui/
│   │   ├── types.ts                      [A2UINode, LayoutSpec types]
│   │   ├── serialize.ts                  [A2UI to JSON]
│   │   └── validate.ts                   [A2UI spec validation]
│   │
│   ├── hooks/
│   │   └── useA2UIRenderer.ts            [Hook: parse and render A2UI]
│   │
│   ├── mocks/
│   │   └── data.ts                       [Mock user data by role]
│   │
│   ├── logger.ts                         [Debug logging]
│   └── env.ts                            [Environment validation]
│
├── components/
│   ├── RoleSwitcher.tsx                  [Role selector buttons]
│   ├── DashboardRenderer.tsx             [A2UI spec renderer]
│   ├── DashboardSkeleton.tsx             [Loading skeleton]
│   ├── ChatMessages.tsx                  [Message display]
│   ├── ComponentAdder.tsx                [Add component dialog]
│   └── primitives/                       [shadcn/ui wrapper components]
│       ├── TaskCard.tsx
│       ├── SprintTimeline.tsx
│       ├── DesignChecklistPanel.tsx
│       ├── ExecutiveMetricsWidget.tsx
│       ├── KanbanBoard.tsx
│       ├── DocumentExplorer.tsx
│       ├── CodeReviewQueue.tsx
│       └── DependencyGraph.tsx
│
├── public/
│   └── primitives/                       [Component thumbnails]
│       ├── task-card.png
│       ├── sprint-timeline.png
│       └── ...
│
├── prisma/
│   └── schema.prisma                     [Database schema (optional)]
│
├── .env.local                            [Secrets]
├── .env.example                          [Template]
├── tsconfig.json                         [TypeScript config]
├── tailwind.config.ts                    [Tailwind config]
├── next.config.ts                        [Next.js config]
├── package.json
├── package-lock.json
├── README.md
└── TECHNICAL_NOTES.md                    [Explanation for judges]
```

---

## Key File Templates

### 1. lib/agent/types.ts

```typescript
// Define the state schema for the agent
export interface AgentState {
  user_id: string;
  role: "engineer" | "designer" | "pm" | "cto";
  intent: string;
  
  // Intermediate outputs
  selectedPrimitives: string[]; // Component IDs
  layoutSpec: LayoutSpec | null;
  a2uiPayload: A2UINode[] | null;
  
  // Streaming
  messages: Array<{ role: string; content: string }>;
  tool_calls: Array<{ name: string; args: Record<string, any> }>;
  
  // Metadata
  timestamp: number;
  error?: string;
}

export interface LayoutSpec {
  mode: "grid" | "flex" | "stack";
  gridCols: number;
  gap: "sm" | "md" | "lg";
  responsive: boolean;
}

export interface A2UINode {
  type: "container" | "component";
  layout?: "grid" | "flex" | "stack";
  gap?: "sm" | "md" | "lg";
  children?: A2UIChild[];
  id?: string;
  key?: string;
}

export interface A2UIChild {
  type: "component";
  name: string; // Primitive ID
  props: Record<string, any>;
  width?: number; // 1-12 for grid
  height?: number;
  className?: string;
}

export interface PrimitiveSpec {
  id: string;
  name: string;
  displayName: string;
  component: React.ComponentType<any>;
  propsSchema: Record<string, any>; // Zod schema
  roleAffinities: ("engineer" | "designer" | "pm" | "cto")[];
  description: string;
  thumbnail?: string;
  category?: string;
}
```

---

### 2. lib/primitives/registry.ts

```typescript
import { PrimitiveSpec } from "@/lib/agent/types";
import { TaskCard } from "@/components/primitives/TaskCard";
import { SprintTimeline } from "@/components/primitives/SprintTimeline";
// ... import all primitives

export const PRIMITIVES: PrimitiveSpec[] = [
  {
    id: "task-card",
    name: "TaskCard",
    displayName: "Task Card",
    component: TaskCard,
    propsSchema: {
      taskId: "string",
      title: "string",
      status: "enum:todo|in-progress|done",
      assignee: "string",
      dueDate: "date",
    },
    roleAffinities: ["engineer", "pm"],
    description: "Single task with details, assignee, and status",
    thumbnail: "/primitives/task-card.png",
    category: "task-management",
  },
  {
    id: "sprint-timeline",
    name: "SprintTimeline",
    displayName: "Sprint Timeline",
    component: SprintTimeline,
    propsSchema: {
      sprintId: "string",
      name: "string",
      startDate: "date",
      endDate: "date",
      percentComplete: "number",
    },
    roleAffinities: ["pm"],
    description: "Sprint progress timeline with burndown",
    thumbnail: "/primitives/sprint-timeline.png",
    category: "planning",
  },
  {
    id: "design-checklist",
    name: "DesignChecklistPanel",
    displayName: "Design Checklist",
    component: DesignChecklistPanel,
    propsSchema: {
      items: "array:{ label: string, completed: boolean }",
    },
    roleAffinities: ["designer"],
    description: "Design tasks and review checkpoints",
    thumbnail: "/primitives/design-checklist.png",
    category: "design",
  },
  // ... 5 more
];

export function getPrimitiveById(id: string): PrimitiveSpec | undefined {
  return PRIMITIVES.find(p => p.id === id);
}

export function getPrimitivesByRole(role: string): PrimitiveSpec[] {
  return PRIMITIVES.filter(p => p.roleAffinities.includes(role as any));
}

export function getAllPrimitiveIds(): string[] {
  return PRIMITIVES.map(p => p.id);
}
```

---

### 3. lib/roles/defaults.ts

```typescript
export const ROLE_DEFAULTS = {
  engineer: {
    displayName: "Software Engineer",
    icon: "Code",
    preferredPrimitives: ["task-card", "code-review-queue", "dependency-graph"],
    layoutMode: "grid" as const,
    gridCols: 12,
    gap: "md" as const,
    theme: "slate",
    description: "Task-centric view with PR queue and dependencies",
  },
  designer: {
    displayName: "Designer",
    icon: "Palette",
    preferredPrimitives: ["design-checklist", "document-explorer", "kanban-board"],
    layoutMode: "flex" as const,
    gridCols: 12,
    gap: "md" as const,
    theme: "purple",
    description: "Design system, prototypes, and review workflow",
  },
  pm: {
    displayName: "Product Manager",
    icon: "BarChart3",
    preferredPrimitives: ["sprint-timeline", "kanban-board", "dependency-graph"],
    layoutMode: "grid" as const,
    gridCols: 12,
    gap: "md" as const,
    theme: "blue",
    description: "Sprint planning, roadmap, and cross-team dependencies",
  },
  cto: {
    displayName: "CTO",
    icon: "Zap",
    preferredPrimitives: ["metrics-widget", "dependency-graph", "code-review-queue"],
    layoutMode: "grid" as const,
    gridCols: 12,
    gap: "md" as const,
    theme: "amber",
    description: "System health, deployments, and architectural decisions",
  },
};

export function getRoleConfig(role: string) {
  return ROLE_DEFAULTS[role as keyof typeof ROLE_DEFAULTS] || ROLE_DEFAULTS.engineer;
}
```

---

### 4. lib/agent/tools/list-primitives.ts

```typescript
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { PRIMITIVES, getPrimitivesByRole } from "@/lib/primitives/registry";

export const listPrimitivesTool = tool({
  name: "list_primitives",
  description: "Search the component primitive catalog by role and intent",
  schema: z.object({
    role: z.enum(["engineer", "designer", "pm", "cto"]),
    intent: z.string().describe("User's intent or description"),
    limit: z.number().default(6).describe("Max results to return"),
  }),
  execute: async ({ role, intent, limit }) => {
    // Filter by role affinity
    const candidates = getPrimitivesByRole(role);

    // Simple scoring: first affinity gets higher score
    const scored = candidates.map(prim => {
      const affinityIndex = prim.roleAffinities.indexOf(role as any);
      const score = affinityIndex === 0 ? 10 : affinityIndex === 1 ? 5 : 1;
      
      // Boost score if description matches intent
      const descriptionMatch = prim.description
        .toLowerCase()
        .includes(intent.toLowerCase()) ? 5 : 0;

      return { ...prim, score: score + descriptionMatch };
    });

    // Sort by score and return top N
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(p => ({
        id: p.id,
        name: p.name,
        displayName: p.displayName,
        description: p.description,
        category: p.category,
      }));
  },
});
```

---

### 5. lib/agent/tools/compose-layout.ts

```typescript
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { PRIMITIVES } from "@/lib/primitives/registry";
import { A2UINode, A2UIChild } from "@/lib/agent/types";

export const composeLayoutTool = tool({
  name: "compose_layout",
  description: "Arrange selected primitives into a layout with data binding",
  schema: z.object({
    primitiveIds: z.array(z.string()).describe("IDs of primitives to include"),
    layoutMode: z.enum(["grid", "flex"]).default("grid"),
    gapSize: z.enum(["sm", "md", "lg"]).default("md"),
  }),
  execute: async ({ primitiveIds, layoutMode, gapSize }) => {
    // Resolve IDs to specs
    const specs = primitiveIds
      .map(id => PRIMITIVES.find(p => p.id === id))
      .filter(Boolean);

    if (specs.length === 0) {
      return { error: "No valid primitives found" };
    }

    // Build A2UI spec
    const children: A2UIChild[] = specs.map((spec, idx) => ({
      type: "component",
      name: spec!.id,
      props: {
        title: spec!.displayName,
        // Role-specific mock data would be set here
      },
      width: layoutMode === "grid" ? 6 : undefined,
      height: 3,
    }));

    const a2ui: A2UINode = {
      type: "container",
      layout: layoutMode,
      gap: gapSize,
      children,
    };

    return {
      success: true,
      a2ui,
      componentCount: specs.length,
      estimatedLoadTime: 1500, // ms
    };
  },
});
```

---

### 6. lib/agent/graph.ts

```typescript
import { StateGraph, START, END } from "@langchain/langgraph";
import { ChatAnthropic } from "@langchain/anthropic";
import { AgentState } from "@/lib/agent/types";
import { listPrimitivesTool } from "@/lib/agent/tools/list-primitives";
import { composeLayoutTool } from "@/lib/agent/tools/compose-layout";
import { getUserContextTool } from "@/lib/agent/tools/get-user-context";

export async function createLayoutGraph(role: string) {
  const model = new ChatAnthropic({
    modelName: "claude-3-5-sonnet-20241022",
    temperature: 0.2, // Low temp for deterministic selection
  });

  // Bind tools
  const modelWithTools = model.bindTools([
    getUserContextTool,
    listPrimitivesTool,
    composeLayoutTool,
  ]);

  const graph = new StateGraph<AgentState>(AgentState);

  // Node: Classify intent
  graph.addNode("classify_intent", async (state) => {
    const response = await modelWithTools.invoke([
      {
        role: "user",
        content: `Role: ${state.role}. User intent: "${state.intent}". 
        Classify if this is: init_dashboard, customize_layout, or chat. 
        Respond with classification only.`,
      },
    ]);

    return {
      ...state,
      messages: [
        ...state.messages,
        { role: "assistant", content: response.content.toString() },
      ],
    };
  });

  // Node: Get user context
  graph.addNode("get_context", async (state) => {
    const response = await getUserContextTool.invoke({
      user_id: state.user_id,
      role: state.role,
    });

    return {
      ...state,
      messages: [
        ...state.messages,
        {
          role: "tool",
          content: JSON.stringify(response),
        },
      ],
    };
  });

  // Node: Select primitives
  graph.addNode("select_primitives", async (state) => {
    const response = await modelWithTools.invoke([
      {
        role: "user",
        content: `Role: ${state.role}. Intent: "${state.intent}". 
        Which primitives best serve this role? Call list_primitives tool.`,
      },
    ]);

    // Extract primitive IDs from tool calls
    const toolCalls = response.tool_calls || [];
    const primitiveIds =
      toolCalls[0]?.args?.primitiveIds ||
      ["task-card", "sprint-timeline"]; // Fallback

    return {
      ...state,
      selectedPrimitives: primitiveIds,
    };
  });

  // Node: Compose layout
  graph.addNode("compose_layout", async (state) => {
    if (!state.selectedPrimitives.length) {
      // Use role defaults
      const defaults = {
        engineer: ["task-card", "code-review-queue"],
        designer: ["design-checklist", "kanban-board"],
        pm: ["sprint-timeline", "kanban-board"],
        cto: ["metrics-widget", "dependency-graph"],
      };
      state.selectedPrimitives = defaults[state.role as keyof typeof defaults];
    }

    const response = await composeLayoutTool.invoke({
      primitiveIds: state.selectedPrimitives,
      layoutMode: "grid",
      gapSize: "md",
    });

    return {
      ...state,
      layoutSpec: {
        mode: "grid",
        gridCols: 12,
        gap: "md",
        responsive: true,
      },
      a2uiPayload: response.a2ui?.children || [],
    };
  });

  // Wire edges
  graph.addEdge(START, "classify_intent");
  graph.addEdge("classify_intent", "get_context");
  graph.addEdge("get_context", "select_primitives");
  graph.addEdge("select_primitives", "compose_layout");
  graph.addEdge("compose_layout", END);

  return graph.compile();
}
```

---

### 7. app/api/agent/chat/route.ts

```typescript
import { createLayoutGraph } from "@/lib/agent/graph";
import { AgentState } from "@/lib/agent/types";

export async function POST(request: Request) {
  try {
    const { messages, role } = await request.json();

    if (!["engineer", "designer", "pm", "cto"].includes(role)) {
      return Response.json({ error: "Invalid role" }, { status: 400 });
    }

    // Initialize agent
    const agent = await createLayoutGraph(role);

    // Get last user message
    const lastMessage = messages[messages.length - 1];
    const intent = lastMessage.content;

    // Invoke agent
    const result = await agent.invoke({
      user_id: "user-123", // Mock for hackathon
      role,
      intent,
      selectedPrimitives: [],
      layoutSpec: null,
      a2uiPayload: null,
      messages: [],
      tool_calls: [],
      timestamp: Date.now(),
    } as AgentState);

    // Return A2UI spec
    return Response.json({
      status: "success",
      a2ui: {
        type: "container",
        layout: "grid",
        gap: "md",
        children: result.a2uiPayload,
      },
      selectedPrimitives: result.selectedPrimitives,
    });
  } catch (error) {
    console.error("Agent error:", error);
    return Response.json(
      { error: "Failed to generate layout" },
      { status: 500 }
    );
  }
}
```

---

### 8. lib/hooks/useA2UIRenderer.ts

```typescript
"use client";

import { useEffect, useState } from "react";
import { A2UIChild } from "@/lib/agent/types";

export function useA2UIRenderer(messages: any[]) {
  const [components, setComponents] = useState<A2UIChild[]>([]);
  const [isRendering, setIsRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!messages || messages.length === 0) return;

    setIsRendering(true);
    setError(null);

    // Find the last assistant message
    const lastAssistant = messages
      .filter((m) => m.role === "assistant")
      .at(-1);

    if (!lastAssistant) {
      setIsRendering(false);
      return;
    }

    try {
      // Parse A2UI spec from response
      const content = lastAssistant.content;
      
      // Handle both plain JSON and structured responses
      let a2ui;
      if (typeof content === "string") {
        a2ui = JSON.parse(content);
      } else if (content?.a2ui) {
        a2ui = content.a2ui;
      } else {
        throw new Error("No A2UI spec found");
      }

      // Extract children components
      setComponents(a2ui.children || []);
    } catch (err) {
      console.error("Failed to parse A2UI spec:", err);
      setError(err instanceof Error ? err.message : "Parse error");
    } finally {
      setIsRendering(false);
    }
  }, [messages]);

  return { components, isRendering, error };
}
```

---

### 9. components/DashboardRenderer.tsx

```typescript
"use client";

import { A2UIChild } from "@/lib/agent/types";
import { PRIMITIVES } from "@/lib/primitives/registry";

interface DashboardRendererProps {
  components: A2UIChild[];
  isLoading?: boolean;
}

export function DashboardRenderer({ components, isLoading }: DashboardRendererProps) {
  if (isLoading) {
    return <div className="text-center py-8 text-gray-500">Assembling interface...</div>;
  }

  if (!components.length) {
    return <div className="text-center py-8 text-gray-500">No components to display</div>;
  }

  return (
    <div className="grid grid-cols-12 gap-4 auto-rows-max">
      {components.map((spec, idx) => {
        const primitive = PRIMITIVES.find((p) => p.id === spec.name);

        if (!primitive) {
          return (
            <div key={idx} className="col-span-6 p-4 bg-red-100 text-red-800 rounded">
              Unknown component: {spec.name}
            </div>
          );
        }

        const Component = primitive.component;
        const colSpan = spec.width || 6;

        return (
          <div
            key={`${spec.name}-${idx}`}
            className={`col-span-${colSpan} animate-in fade-in duration-500`}
            style={{ animationDelay: `${idx * 100}ms` }}
          >
            <Component {...spec.props} />
          </div>
        );
      })}
    </div>
  );
}
```

---

### 10. components/RoleSwitcher.tsx

```typescript
"use client";

import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ROLE_DEFAULTS } from "@/lib/roles/defaults";

interface RoleSwitcherProps {
  currentRole: string;
  onSwitch: (role: string) => void;
}

export function RoleSwitcher({ currentRole, onSwitch }: RoleSwitcherProps) {
  const roles = ["engineer", "designer", "pm", "cto"];

  return (
    <div className="flex gap-2 mb-6 p-4 bg-gray-100 rounded-lg">
      {roles.map((role) => {
        const config = ROLE_DEFAULTS[role as keyof typeof ROLE_DEFAULTS];
        const isActive = role === currentRole;

        return (
          <Button
            key={role}
            onClick={() => onSwitch(role)}
            className={`transition-all ${
              isActive
                ? "bg-blue-600 text-white shadow-lg"
                : "bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {config.icon} {config.displayName}
          </Button>
        );
      })}
    </div>
  );
}
```

---

## Key Architectural Notes

### State Persistence
- AgentState is reconstructed per request in hackathon version
- For production: Use LangGraph's checkpoint system + Postgres

### Tool Binding
- All tools are bound to the model at initialization
- Model can call any tool, but the agent nodes orchestrate which tools are actually invoked
- This prevents the agent from making arbitrary calls

### A2UI Serialization
- A2UINode is pure JSON, no JSX
- Frontend parses JSON and maps component names to actual React components
- This creates a clean separation between agent decisions and UI rendering

### Error Boundaries
- Each node can fail gracefully and return fallback state
- Validate A2UI spec before rendering (use Zod schema)
- Log all errors to console for debugging
