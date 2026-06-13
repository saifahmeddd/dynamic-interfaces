// ─── Core Role + Slot Types ───────────────────────────────────────────────────

/**
 * Roles handled in this branch: pm | designer
 * Engineer and CTO are handled in the teammate's branch.
 * We keep the full union here for type-compatibility with shared primitives.
 */
export type Role = "engineer" | "cto" | "pm" | "designer";

export type SlotName =
  | "top-bar"
  | "main-panel"
  | "side-panel"
  | "bottom-feed";

export type PrimitiveStatus = "empty" | "loading" | "hydrated" | "error";

// ─── Primitive Names ──────────────────────────────────────────────────────────

/** Shared primitive (both roles) */
type SharedPrimitiveName = "KPICard";

/** PM-specific primitives */
type PMPrimitiveName =
  | "SprintTimeline"
  | "KanbanBoard"
  | "DependencyGraph"
  | "RoadmapView"
  | "TeamVelocityWidget";

/** Designer-specific primitives */
type DesignerPrimitiveName =
  | "DesignHandoffStatus"
  | "FigmaFileList"
  | "DesignChecklistPanel"
  | "AnnotationFeed"
  | "AssetLibraryStatus";

/** Engineer/CTO primitives — defined here for type-compatibility, built by teammate */
type EngineerCTOPrimitiveName =
  | "PRFeed"
  | "PRReviewQueue"
  | "IssueQueue"
  | "BlockerList"
  | "SentryAlertFeed"
  | "VelocityGraph"
  | "RiskMatrix"
  | "BurndownChart"
  | "TeamCapacityBar"
  | "MilestoneTracker"
  | "ThroughputChart";

export type PrimitiveName =
  | SharedPrimitiveName
  | PMPrimitiveName
  | DesignerPrimitiveName
  | EngineerCTOPrimitiveName;

// ─── Agent State Types ────────────────────────────────────────────────────────

export interface PrimitiveConfig {
  primitive: PrimitiveName;
  props: Record<string, unknown>;
  status: PrimitiveStatus;
  data?: unknown;
}

export interface LayoutSpec {
  role: Role;
  reasoning: string;
  slots: Record<SlotName, PrimitiveConfig[]>;
}

export interface AGUIEvent {
  type:
    | "AGENT_THINKING"
    | "TOOL_CALL_START"
    | "TOOL_CALL_END"
    | "STATE_DELTA"
    | "RUN_FINISHED";
  message?: string;
  tool?: string;
  args?: Record<string, unknown>;
  result?: Record<string, unknown>;
  key?: string;
  value?: unknown;
}

export interface IntentProfile {
  role: Role;
  focusMode: "shipping" | "reviewing" | "monitoring" | "planning";
  urgencyLevel: 1 | 2 | 3 | 4 | 5;
  contextSignals: Record<string, unknown>;
  timestamp: number;
}

// ─── Shared Data Types (KPICard) ──────────────────────────────────────────────

export interface KPICardData {
  label: string;
  value: string | number;
  trend?: "up" | "down" | "neutral";
  delta?: string;
}

// ─── PM Data Types ────────────────────────────────────────────────────────────

export interface SprintData {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  percentComplete: number;
  totalPoints: number;
  completedPoints: number;
  remainingDays: number;
}

export interface KanbanTask {
  id: string;
  title: string;
  assignee: string;
  priority: "urgent" | "high" | "medium" | "low";
  status: "backlog" | "todo" | "in_progress" | "in_review" | "done";
  dueDate?: string;
  url: string;
}

export interface BlockerItem {
  id: string;
  title: string;
  blockedBy: string;
  blockerOwner: string;
  ageDays: number;
  url: string;
}

export interface MilestoneItem {
  id: string;
  title: string;
  dueDate: string;
  status: "on_track" | "at_risk" | "slipped";
  owner: string;
  percentComplete: number;
}

export interface VelocityPoint {
  sprintName: string;
  completed: number;
  planned: number;
}

// ─── Designer Data Types ──────────────────────────────────────────────────────

export interface FigmaFileItem {
  id: string;
  name: string;
  thumbnailUrl?: string;
  lastModified: string;
  collaborators: number;
  fileUrl: string;
}

export interface FigmaComment {
  id: string;
  message: string;
  author: string;
  fileId: string;
  fileName: string;
  createdAt: string;
  resolved: boolean;
}

export interface ZeplinHandoff {
  projectId: string;
  projectName: string;
  readyForDev: number;
  inDev: number;
  implemented: number;
  totalScreens: number;
}

export interface ZeplinComponentStats {
  totalComponents: number;
  outdatedComponents: number;
  lastSyncedAt: string;
  coveragePercent: number;
}

export interface ClickUpTask {
  id: string;
  name: string;
  status: string;
  priority: number;
  assignees: string[];
  dueDate?: string;
  url: string;
  listName: string;
}

export interface ClickUpSprintStatus {
  sprintName: string;
  totalTasks: number;
  completedTasks: number;
  percentComplete: number;
  dueDate: string;
}

// ─── MCP Integration ──────────────────────────────────────────────────────────

export type MCPProvider = "figma" | "clickup" | "zeplin";

export interface MCPIntegration {
  id: string;
  userId: string;
  provider: MCPProvider;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Auth / OAuth State ───────────────────────────────────────────────────────

export interface OAuthState {
  codeVerifier: string;
  state: string;
  provider: MCPProvider;
  redirectUri: string;
}