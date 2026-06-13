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
  | "TeamVelocityWidget"
  // Phase 2 new:
  | "BurndownChart"
  | "SprintListView"
  | "BlockerFeed"
  | "TimeTrackingWidget"
  | "TagDistributionChart";

/** Designer-specific primitives */
type DesignerPrimitiveName =
  | "DesignHandoffStatus"
  | "FigmaFileList"
  | "DesignChecklistPanel"
  | "AnnotationFeed"
  | "AssetLibraryStatus"
  // Phase 2 new:
  | "DesignTokenGrid"
  | "ComponentLibraryStatus"
  | "TypographyScale"
  | "ZeplinScreenList";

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
    | "RUN_FINISHED"
    | "CHAT_MESSAGE"
    | "LAYOUT_UPDATED";
  message?: string;
  tool?: string;
  args?: Record<string, unknown>;
  result?: Record<string, unknown>;
  key?: string;
  value?: unknown;
  /** For CHAT_MESSAGE events */
  role?: "user" | "assistant";
  content?: string;
}

// ─── Chat Types ───────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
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

// ─── ClickUp Types (extended for Phase 2) ────────────────────────────────────

export interface ClickUpTask {
  id: string;
  name: string;
  status: string;
  priority: number;
  assignees: string[];
  dueDate?: string;
  url: string;
  listName: string;
  // Phase 2 additions:
  description?: string;
  timeEstimate?: number;   // milliseconds
  timeSpent?: number;      // milliseconds
  tags?: string[];
  parentId?: string;       // subtask parent task id
}

export interface ClickUpSprintStatus {
  sprintName: string;
  totalTasks: number;
  completedTasks: number;
  percentComplete: number;
  dueDate: string;
  listId?: string;         // Phase 2: list ID for sprint-scoped task fetching
}

export interface ClickUpSpace {
  id: string;
  name: string;
  status: string;
}

export interface ClickUpList {
  id: string;
  name: string;
  taskCount: number;
  status: string;
  dueDate?: string;
}

export interface ClickUpBlockerDetail {
  id: string;
  name: string;
  blockedBy: string[];   // names of blocking tasks
  url: string;
  ageDays: number;
}

export interface BurndownPoint {
  day: number;
  label: string;
  ideal: number;
  actual: number;
}

export interface SprintBurndown {
  sprintName: string;
  totalEstimatedHours: number;
  totalSpentHours: number;
  velocityRatio: number;
  daysRemaining: number;
  points: BurndownPoint[];
}

export interface TagDistribution {
  tag: string;
  count: number;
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

// ─── Figma Design Token Types (Phase 2) ──────────────────────────────────────

export interface FigmaVariable {
  id: string;
  name: string;
  resolvedType: "COLOR" | "FLOAT" | "STRING" | "BOOLEAN";
  value: string | number | { r: number; g: number; b: number; a: number };
}

export interface FigmaVariableCollection {
  id: string;
  name: string;
  modes: string[];
  variables: FigmaVariable[];
}

export interface FigmaStyle {
  key: string;
  name: string;
  styleType: "FILL" | "TEXT" | "EFFECT" | "GRID";
  description: string;
}

export interface FigmaComponent {
  key: string;
  name: string;
  description: string;
  updatedAt: string;
}

export interface FigmaDesignTokenSummary {
  colorCount: number;
  textStyleCount: number;
  componentCount: number;
  staleComponentCount: number;
  totalVariables: number;
  topFileNames: string[];
  collections: FigmaVariableCollection[];
  styles: FigmaStyle[];
  components: FigmaComponent[];
}

// ─── Zeplin Types ─────────────────────────────────────────────────────────────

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

// ─── Zeplin Design Token Types (Phase 2) ─────────────────────────────────────

export interface ZeplinDesignToken {
  name: string;
  type: "color" | "spacing" | "typography" | "other";
  value: string;
}

export interface ZeplinTextStyle {
  name: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color?: string;
}

export interface ZeplinColor {
  name: string;
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface ZeplinScreen {
  id: string;
  name: string;
  status: "ready_for_development" | "in_development" | "implemented" | "unknown";
  noteCount: number;
  updatedAt: string;
  imageUrl?: string;
}

export interface ZeplinDesignTokenSummary {
  colorCount: number;
  textStyleCount: number;
  tokenCount: number;
  projectNames: string[];
  colors: ZeplinColor[];
  textStyles: ZeplinTextStyle[];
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