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

export type PrimitiveStatus = "empty" | "loading" | "hydrated" | "error" | "clearing";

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
  | "TagDistributionChart"
  // In-App PM new:
  | "InAppProjectOverview"
  | "InAppEpicTracker"
  | "InAppSprintPlanner"
  | "InAppTaskMetrics"
  | "InAppWikiTree"
  | "InAppActivityFeed"
  | "InAppCustomFieldsSummary";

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
  | "ZeplinScreenList"
  // Designer new:
  | "FigmaCollaboratorsPanel"
  | "FigmaVersionHistory"
  | "FigmaPageNavigator"
  | "ZeplinScreenGrid"
  | "ZeplinActivityFeed"
  | "DesignHandoffChecklist"
  | "DesignSystemCoverageWidget";

/** Engineer primitives */
type EngineerPrimitiveName =
  | "AssignedTicketsPanel"
  | "OpenPullRequestsPanel"
  | "RecentCommitsPanel"
  | "MentionsCommentsPanel"
  | "DeploymentStatusPanel"
  | "BranchHealthPanel"
  | "FailingTestsPanel"
  | "PRReviewQueuePanel"
  | "TechnicalBlockersPanel"
  | "RenderServicePanel"
  | "CodeReviewMetrics"
  | "SprintBurnupEngineer";

/** CTO primitives */
type CTOPrimitiveName =
  | "ExecutiveSummaryPanel"
  | "ProductionHealthPanel"
  | "DeliveryRiskPanel"
  | "EngineerWorkloadPanel"
  | "MilestoneTrackerPanel"
  | "OpenBlockersPanel"
  | "SprintCompletionRatePanel"
  | "ProductionErrorRatePanel"
  | "ProjectHealthCard"
  | "InfraHealthPanel"
  | "EngineeringHealthScore"
  | "TeamPRCycleTime"
  | "NotionDocFeed"
  | "EngineeringOKRs";

export type PrimitiveName =
  | SharedPrimitiveName
  | PMPrimitiveName
  | DesignerPrimitiveName
  | EngineerPrimitiveName
  | CTOPrimitiveName;

// ─── Agent State Types ────────────────────────────────────────────────────────

export interface PrimitiveConfig {
  primitive: PrimitiveName;
  props: Record<string, unknown>;
  status: PrimitiveStatus;
  data?: unknown;
  fetchedAt?: number;
  span?: "full" | "half";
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
  name?: string;
  progress?: number;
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

export type MCPProvider = "figma" | "clickup" | "zeplin" | "github" | "linear" | "sentry" | "render" | "notion";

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

// ─── Engineer / CTO Data Types ────────────────────────────────────────────────

export interface PRItem {
  id: string;
  title: string;
  repo: string;
  status: "open" | "draft" | "review_requested";
  ciStatus: "passing" | "failing" | "pending";
  createdAt: string;
  url: string;
}

export interface IssueItem {
  id: string;
  title: string;
  priority: "urgent" | "high" | "medium" | "low";
  status: string;
  assignee?: string;
  dueDate?: string;
  url?: string;
}

export interface SentryIssue {
  id: string;
  title: string;
  level: "fatal" | "error" | "warning";
  count: number;
  project: string;
  firstSeen?: string;
  lastSeen: string;
  url?: string;
}

// Legacy types used by lib/connectors/linear.ts and lib/connectors/github.ts
// and the old flat primitives in components/primitives/*.tsx

export interface VelocityDataPoint {
  cycle: string;
  points: number;
}

export interface RiskMatrixItem {
  project: string;
  risk: "low" | "medium" | "high";
  daysOverdue: number;
  status: string;
  owner: string;
}

export interface BurndownDataPoint {
  day: string;
  remaining: number;
  ideal: number;
}

export interface TeamMemberCapacity {
  name: string;
  issueCount: number;
  capacity: "under" | "normal" | "over";
}

export interface ThroughputDataPoint {
  week: string;
  merged: number;
}

export interface SprintCompletionDataPoint {
  sprint: string;
  committed: number;
  completed: number;
  completionRate: number;
}

export interface CommitItem {
  sha: string;
  message: string;
  repo: string;
  branch: string;
  authoredAt: string;
}

export interface DeploymentItem {
  id: string;
  environment: "production" | "staging" | "preview";
  status: "success" | "failed" | "in_progress" | "cancelled";
  service: string;
  branch: string;
  deployedAt: string;
  triggeredBy: string;
  url: string;
}

export interface ServiceHealth {
  service: string;
  status: "healthy" | "degraded" | "down";
  errorRate: number;
  p50Latency: number;
  p99Latency: number;
  uptime: number;
}

// ─── Engineer Primitive Data Types ────────────────────────────────────────────

export interface AssignedTicket {
  id: string;
  title: string;
  priority: "urgent" | "high" | "medium" | "low";
  status: string;
  dueDate?: string;
  url?: string;
}

export interface BranchHealth {
  branch: string;
  repo: string;
  status: "healthy" | "failing" | "stale";
  lastCommit: string;
  openPRs: number;
}

export interface FailingTest {
  id: string;
  name: string;
  repo: string;
  branch: string;
  failedAt: string;
  url?: string;
}

export interface MentionItem {
  id: string;
  body: string;
  author: string;
  repo: string;
  url: string;
  createdAt: string;
  type: "pr_comment" | "issue_comment" | "review";
}

// ─── CTO Primitive Data Types ─────────────────────────────────────────────────

export interface ExecutiveSummary {
  openPRs: number;
  activeBlockers: number;
  productionErrors: number;
  sprintProgress: number;
  teamMembersOver: number;
}

export interface DeliveryRiskItem {
  project: string;
  owner: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  daysOverdue: number;
  progress: number;
  targetDate: string;
}

export interface SprintCompletionPoint {
  sprint: string;
  committed: number;
  completed: number;
  rate: number;
}

export interface ErrorRateTrend {
  time: string;
  errors: number;
}

export interface ProjectHealth {
  id: string;
  name: string;
  status: "on_track" | "at_risk" | "off_track" | "completed";
  progress: number;
  owner: string;
  targetDate: string;
  openIssues: number;
}

// ─── Engineer Connector Return Types ─────────────────────────────────────────

export interface PRMetrics {
  avgTimeToFirstReview: number;
  avgTimeToMerge: number;
  approvalRate: number;
  totalReviewed: number;
}

export interface EngineerCycleTime {
  name: string;
  avgCycleHours: number;
  prCount: number;
}

export interface PersonalSprintProgress {
  sprintName: string;
  assignedIssues: number;
  completedIssues: number;
  inProgressIssues: number;
  percentComplete: number;
}

export interface HealthScoreData {
  score: number;
  trend: "up" | "down" | "neutral";
  trendDelta: number;
  factors: {
    label: string;
    score: number;
    weight: number;
  }[];
}

// ─── Render Data Types ────────────────────────────────────────────────────────

export type RenderDeployStatus =
  | "live"
  | "build_in_progress"
  | "update_in_progress"
  | "deactivated"
  | "build_failed"
  | "update_failed"
  | "canceled"
  | "pre_deploy_in_progress"
  | "pre_deploy_failed";

export type RenderServiceType =
  | "web_service"
  | "private_service"
  | "background_worker"
  | "static_site"
  | "cron_job";

export interface RenderDeploy {
  id: string;
  status: RenderDeployStatus;
  trigger: "api" | "deploy_hook" | "auto" | "manual" | "rollback" | "other";
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  commitMessage?: string;
  commitId?: string;
}

export interface RenderServiceSummary {
  id: string;
  name: string;
  type: RenderServiceType;
  status: RenderDeployStatus;
  serviceUrl?: string;
  branch?: string;
  latestDeploy?: RenderDeploy;
  recentFailures: number;
}

export interface RenderInfraSnapshot {
  totalServices: number;
  liveCount: number;
  failedCount: number;
  buildingCount: number;
  deactivatedCount: number;
  services: RenderServiceSummary[];
}

// ─── Notion Data Types ────────────────────────────────────────────────────────

export type NotionDocType = "ADR" | "RFC" | "OKR" | "Meeting Notes";

export interface NotionDoc {
  id: string;
  title: string;
  author: string;
  type: NotionDocType | string;
  lastEdited: string;
  url: string;
  status: string;
}

export interface NotionOKR {
  id: string;
  title: string;
  status: string;
  progress: number;
  lastEdited: string;
  url: string;
}
