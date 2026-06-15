"use client";

import { useEffect } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import type {
  Role,
  KPICardData,
  PRItem,
  AssignedTicket,
  SentryIssue,
  TeamMemberCapacity,
  MilestoneItem,
  CommitItem,
  DeploymentItem,
  ServiceHealth,
  SprintCompletionPoint,
  ProjectHealth,
  DeliveryRiskItem,
  ExecutiveSummary,
} from "@/types";

const ENGINEER_KPI_CARDS: KPICardData[] = [
  { label: "Open PRs", value: 4, trend: "up", delta: "+1 today" },
  { label: "Assigned Issues", value: 11, trend: "neutral", delta: "0 change" },
  { label: "CI Pass Rate", value: "94%", trend: "down", delta: "-2% vs last week" },
];

const ENGINEER_PRS: PRItem[] = [
  { id: "pr-1", title: "feat: add streaming SSE transport to agent route", repo: "dynamic-interfaces", status: "open", ciStatus: "passing", createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString(), url: "#" },
  { id: "pr-2", title: "fix: resolve race condition in layout store mount", repo: "dynamic-interfaces", status: "review_requested", ciStatus: "pending", createdAt: new Date(Date.now() - 18 * 3_600_000).toISOString(), url: "#" },
  { id: "pr-3", title: "chore: upgrade @linear/sdk to v86", repo: "platform-api", status: "draft", ciStatus: "failing", createdAt: new Date(Date.now() - 5 * 3_600_000).toISOString(), url: "#" },
  { id: "pr-4", title: "refactor: extract primitive registry to top-level", repo: "dynamic-interfaces", status: "open", ciStatus: "passing", createdAt: new Date(Date.now() - 30 * 3_600_000).toISOString(), url: "#" },
];

const ENGINEER_ISSUES: AssignedTicket[] = [
  { id: "ENG-142", title: "Implement roleProfiler node with real connector calls", priority: "urgent", status: "In Progress", url: "#" },
  { id: "ENG-139", title: "Wire dataHydrator to Linear cycle velocity", priority: "high", status: "Todo", url: "#" },
  { id: "ENG-135", title: "Add skeleton animations to all primitives", priority: "medium", status: "Done", url: "#" },
  { id: "ENG-128", title: "Sentry connector: getP0Issues implementation", priority: "high", status: "In Progress", url: "#" },
  { id: "ENG-120", title: "Write E2E test for agent SSE stream order", priority: "low", status: "Todo", url: "#" },
];

const ENGINEER_SENTRY: SentryIssue[] = [
  { id: "s-1", title: "TypeError: Cannot read properties of undefined (reading 'slots')", level: "fatal", count: 1240, lastSeen: "2m ago", project: "dynamic-interfaces", url: "#" },
  { id: "s-2", title: "Failed to fetch: POST /api/agent — network error", level: "error", count: 87, lastSeen: "15m ago", project: "dynamic-interfaces", url: "#" },
  { id: "s-3", title: "Unhandled promise rejection in useAgentStream", level: "warning", count: 12, lastSeen: "1h ago", project: "dynamic-interfaces", url: "#" },
];

const ENGINEER_REVIEW_QUEUE: PRItem[] = [
  { id: "rq-1", title: "feat: CTO executive summary panel with delta sparklines", repo: "dynamic-interfaces", status: "review_requested", ciStatus: "passing", createdAt: new Date(Date.now() - 26 * 3_600_000).toISOString(), url: "#" },
  { id: "rq-2", title: "fix: Sentry auth token not forwarded in fetch headers", repo: "platform-api", status: "review_requested", ciStatus: "passing", createdAt: new Date(Date.now() - 48 * 3_600_000).toISOString(), url: "#" },
];

const CTO_KPIS: KPICardData[] = [
  { label: "Team Velocity", value: "78 pts", trend: "up", delta: "+8 vs last sprint" },
  { label: "Delivery Risk", value: "3 projects", trend: "down", delta: "−1 resolved" },
  { label: "P0 Incidents", value: 1, trend: "neutral", delta: "ongoing" },
];

const CTO_CAPACITY: TeamMemberCapacity[] = [
  { name: "Sara K.", issueCount: 12, capacity: "over" },
  { name: "James L.", issueCount: 9, capacity: "normal" },
  { name: "Priya R.", issueCount: 7, capacity: "normal" },
  { name: "Alex M.", issueCount: 3, capacity: "under" },
  { name: "Wei C.", issueCount: 11, capacity: "over" },
];

const CTO_MILESTONES: MilestoneItem[] = [
  { id: "m-1", title: "Auth Refactor GA", name: "Auth Refactor GA", dueDate: "Jun 20", status: "at_risk", owner: "Sara K.", percentComplete: 62, progress: 62 },
  { id: "m-2", title: "Mobile SDK v2.0", name: "Mobile SDK v2.0", dueDate: "Jun 30", status: "slipped", owner: "James L.", percentComplete: 35, progress: 35 },
  { id: "m-3", title: "Search v2 Beta", name: "Search v2 Beta", dueDate: "Jul 15", status: "on_track", owner: "Priya R.", percentComplete: 48, progress: 48 },
  { id: "m-4", title: "Billing Portal v3", name: "Billing Portal v3", dueDate: "Jul 31", status: "on_track", owner: "Alex M.", percentComplete: 71, progress: 71 },
];

const CTO_SENTRY: SentryIssue[] = [
  { id: "cs-1", title: "P0: Payment service returning 500 on checkout", level: "fatal", count: 4820, lastSeen: "8m ago", project: "billing-service", url: "#" },
  { id: "cs-2", title: "High error rate on /api/search — Elasticsearch timeout", level: "error", count: 912, lastSeen: "22m ago", project: "search-api", url: "#" },
];

const ENGINEER_COMMITS: CommitItem[] = [
  { sha: "a3f9c12", message: "feat: add SSE streaming to agent route handler", repo: "dynamic-interfaces", branch: "feat/agent-sse", authoredAt: new Date(Date.now() - 45 * 60_000).toISOString() },
  { sha: "b7e2d41", message: "fix: race condition in layout store mount order", repo: "dynamic-interfaces", branch: "fix/store-race", authoredAt: new Date(Date.now() - 3 * 3_600_000).toISOString() },
  { sha: "c1a8e93", message: "chore: upgrade recharts to 2.14", repo: "platform-api", branch: "main", authoredAt: new Date(Date.now() - 6 * 3_600_000).toISOString() },
  { sha: "d4f3b27", message: "refactor: extract primitive renderer switch to separate fn", repo: "dynamic-interfaces", branch: "refactor/renderer", authoredAt: new Date(Date.now() - 9 * 3_600_000).toISOString() },
];

const ENGINEER_DEPLOYMENTS: DeploymentItem[] = [
  { id: "dep-1", environment: "production", status: "success", service: "dynamic-interfaces", branch: "main", deployedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(), triggeredBy: "saif.ahmed", url: "https://dashboard.render.com/web/srv-dynamic-interfaces" },
  { id: "dep-2", environment: "staging", status: "in_progress", service: "platform-api", branch: "feat/agent-sse", deployedAt: new Date(Date.now() - 15 * 60_000).toISOString(), triggeredBy: "saif.ahmed", url: "https://dashboard.render.com/web/srv-platform-api" },
  { id: "dep-3", environment: "preview", status: "failed", service: "dynamic-interfaces", branch: "fix/store-race", deployedAt: new Date(Date.now() - 40 * 60_000).toISOString(), triggeredBy: "saif.ahmed", url: "https://dashboard.render.com/web/srv-dynamic-interfaces-preview" },
];

const CTO_PRODUCTION_HEALTH: ServiceHealth[] = [
  { service: "billing-service", status: "down", errorRate: 8.42, p50Latency: 1240, p99Latency: 4800, uptime: 97.23 },
  { service: "search-api", status: "degraded", errorRate: 2.14, p50Latency: 310, p99Latency: 1900, uptime: 99.11 },
  { service: "auth-service", status: "healthy", errorRate: 0.04, p50Latency: 42, p99Latency: 180, uptime: 99.97 },
  { service: "api-gateway", status: "healthy", errorRate: 0.12, p50Latency: 68, p99Latency: 290, uptime: 99.91 },
  { service: "notification-svc", status: "healthy", errorRate: 0.01, p50Latency: 55, p99Latency: 210, uptime: 99.99 },
];

const CTO_SPRINT_COMPLETION: SprintCompletionPoint[] = [
  { sprint: "S-18", committed: 60, completed: 49, rate: 82 },
  { sprint: "S-19", committed: 55, completed: 50, rate: 91 },
  { sprint: "S-20", committed: 65, completed: 48, rate: 74 },
  { sprint: "S-21", committed: 58, completed: 51, rate: 88 },
  { sprint: "S-22", committed: 62, completed: 59, rate: 95 },
  { sprint: "S-23", committed: 70, completed: 55, rate: 78 },
];

const CTO_PROJECT_HEALTH: ProjectHealth[] = [
  { id: "ph-1", name: "Auth Refactor", status: "at_risk", progress: 62, owner: "Sara K.", targetDate: "Jun 20", openIssues: 5 },
  { id: "ph-2", name: "Mobile SDK v2.0", status: "off_track", progress: 35, owner: "James L.", targetDate: "Jun 30", openIssues: 12 },
  { id: "ph-3", name: "Search v2 Beta", status: "on_track", progress: 48, owner: "Priya R.", targetDate: "Jul 15", openIssues: 3 },
  { id: "ph-4", name: "Billing Portal v3", status: "on_track", progress: 71, owner: "Alex M.", targetDate: "Jul 31", openIssues: 1 },
];

const CTO_DELIVERY_RISK: DeliveryRiskItem[] = [
  { project: "Auth Refactor", owner: "Sara K.", riskLevel: "high", daysOverdue: 5, progress: 62, targetDate: "Jun 20" },
  { project: "Mobile SDK", owner: "James L.", riskLevel: "critical", daysOverdue: 12, progress: 35, targetDate: "Jun 30" },
  { project: "Search v2", owner: "Priya R.", riskLevel: "medium", daysOverdue: 2, progress: 48, targetDate: "Jul 15" },
];

const CTO_EXECUTIVE_SUMMARY: ExecutiveSummary = {
  openPRs: 4,
  activeBlockers: 3,
  productionErrors: 2,
  sprintProgress: 78,
  teamMembersOver: 2,
};

interface DashboardBootstrapProps {
  role: Role;
}

export default function DashboardBootstrap({ role }: DashboardBootstrapProps) {
  const { mountPrimitive, resetLayout } = useLayoutStore();

  useEffect(() => {
    resetLayout();

    if (role === "engineer") {
      ENGINEER_KPI_CARDS.forEach((kpi) => {
        mountPrimitive("top-bar", { primitive: "KPICard", status: "hydrated", data: kpi });
      });
      mountPrimitive("main-panel", { primitive: "OpenPullRequestsPanel", status: "hydrated", data: ENGINEER_PRS });
      mountPrimitive("side-panel", { primitive: "AssignedTicketsPanel", status: "hydrated", data: ENGINEER_ISSUES });
      mountPrimitive("side-panel", { primitive: "PRReviewQueuePanel", status: "hydrated", data: ENGINEER_REVIEW_QUEUE });
      mountPrimitive("bottom-feed", { primitive: "RecentCommitsPanel", status: "hydrated", data: ENGINEER_COMMITS });
      mountPrimitive("bottom-feed", { primitive: "DeploymentStatusPanel", status: "hydrated", data: ENGINEER_DEPLOYMENTS });
      mountPrimitive("bottom-feed", { primitive: "ProductionErrorRatePanel", status: "hydrated", data: ENGINEER_SENTRY });
    } else {
      CTO_KPIS.forEach((kpi) => {
        mountPrimitive("top-bar", { primitive: "KPICard", status: "hydrated", data: kpi });
      });
      mountPrimitive("main-panel", { primitive: "ExecutiveSummaryPanel", status: "hydrated", data: CTO_EXECUTIVE_SUMMARY });
      mountPrimitive("main-panel", { primitive: "SprintCompletionRatePanel", status: "hydrated", data: CTO_SPRINT_COMPLETION });
      mountPrimitive("side-panel", { primitive: "DeliveryRiskPanel", status: "hydrated", data: CTO_DELIVERY_RISK });
      mountPrimitive("side-panel", { primitive: "MilestoneTrackerPanel", status: "hydrated", data: CTO_MILESTONES });
      mountPrimitive("bottom-feed", { primitive: "ProductionHealthPanel", status: "hydrated", data: CTO_PRODUCTION_HEALTH });
      mountPrimitive("bottom-feed", { primitive: "EngineerWorkloadPanel", status: "hydrated", data: CTO_CAPACITY });
      mountPrimitive("bottom-feed", { primitive: "ProjectHealthCard", status: "hydrated", data: CTO_PROJECT_HEALTH });
      mountPrimitive("bottom-feed", { primitive: "ProductionErrorRatePanel", status: "hydrated", data: CTO_SENTRY });
    }
  }, [role, mountPrimitive, resetLayout]);

  return null;
}
