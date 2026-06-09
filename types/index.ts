export type Role = "engineer" | "cto";

export type SlotName =
  | "top-bar"
  | "main-panel"
  | "side-panel"
  | "bottom-feed";

export type PrimitiveStatus = "empty" | "loading" | "hydrated" | "error";

export type PrimitiveName =
  | "KPICard"
  | "PRFeed"
  | "IssueQueue"
  | "SentryAlertFeed"
  | "VelocityGraph"
  | "RiskMatrix"
  | "BurndownChart"
  | "TeamCapacityBar"
  | "PRReviewQueue"
  | "BlockerList"
  | "MilestoneTracker"
  | "ThroughputChart";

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

export interface KPICardData {
  label: string;
  value: string | number;
  trend?: "up" | "down" | "neutral";
  delta?: string;
}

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
  url: string;
}

export interface SentryIssue {
  id: string;
  title: string;
  level: "fatal" | "error" | "warning";
  count: number;
  lastSeen: string;
  project: string;
  url: string;
}