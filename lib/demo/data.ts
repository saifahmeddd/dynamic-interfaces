import type {
  AssignedTicket,
  CommitItem,
  DeploymentItem,
  FigmaComment,
  FigmaFileItem,
  IntentProfile,
  NotionDoc,
  NotionOKR,
  PRItem,
  ProjectHealth,
  Role,
  SentryIssue,
  SprintBurndown,
  SprintCompletionPoint,
  ZeplinComponentStats,
  ZeplinHandoff,
} from "@/types";
import type { DemoPrimitive } from "@/lib/demo/mode";

const ago = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();
const inDays = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** Sample signals per role; KPICard and the thinking messages read these. */
export function demoProfile(role: Role): IntentProfile {
  const signals: Record<Role, Record<string, unknown>> = {
    pm: { sprintPercentComplete: 62, sprintDaysRemaining: 4, totalTasks: 18, overdueTaskCount: 2, inAppTasksCount: 18 },
    designer: { recentFilesCount: 4, unresolvedComments: 3, designTokenCount: 86, colorTokenCount: 24 },
    engineer: { openPRs: 3, assignedIssues: 5, reviewRequestedPRs: 2, unresolvedErrors: 4, fatalErrors: 0, blockedIssues: 1 },
    cto: { fatalErrors: 1, teamBlockers: 3, avgVelocity: 34, velocityTrend: 1, okrsAtRisk: 1, renderLiveCount: 5 },
  };
  const focus: Record<Role, IntentProfile["focusMode"]> = {
    pm: "planning",
    designer: "reviewing",
    engineer: "shipping",
    cto: "monitoring",
  };
  return { role, focusMode: focus[role], urgencyLevel: 3, contextSignals: signals[role], timestamp: Date.now() };
}

/** Sample data for one primitive, in the shape its component renders (KPICard is computed from demoProfile). */
export function demoData(primitive: Exclude<DemoPrimitive, "KPICard">): unknown {
  switch (primitive) {
    case "TimeTrackingWidget":
      return {
        sprintName: "Sprint 14",
        totalEstimatedHours: 120,
        totalSpentHours: 74,
        velocityRatio: 0.92,
        daysRemaining: 4,
        points: [
          { day: 1, label: "Mon", ideal: 120, actual: 120 },
          { day: 2, label: "Tue", ideal: 108, actual: 112 },
          { day: 3, label: "Wed", ideal: 96, actual: 101 },
          { day: 4, label: "Thu", ideal: 84, actual: 90 },
          { day: 5, label: "Fri", ideal: 72, actual: 74 },
          { day: 6, label: "Mon", ideal: 60, actual: 58 },
        ],
      } satisfies SprintBurndown;

    case "InAppCustomFieldsSummary":
      return [
        { id: "cf-1", name: "Story Points", field_type: "number", options: null, is_required: true },
        { id: "cf-2", name: "Estimated Hours", field_type: "number", options: null, is_required: false },
        { id: "cf-3", name: "UI Component Status", field_type: "select", options: ["Not started", "In Figma", "Built"], is_required: false },
      ];

    case "InAppProjectOverview":
      return [
        { id: "p-1", name: "Onboarding revamp", description: "New signup flow and first-run tour", status: "active", color: "#6366f1", identifier: "ONB", created_at: ago(24 * 30) },
        { id: "p-2", name: "Billing v2", description: "Usage-based plans and invoices", status: "active", color: "#10b981", identifier: "BIL", created_at: ago(24 * 21) },
        { id: "p-3", name: "Mobile app", description: "React Native client", status: "on_hold", color: "#f59e0b", identifier: "MOB", created_at: ago(24 * 60) },
      ];

    case "InAppTaskMetrics":
      return [
        ...Array.from({ length: 7 }, (_, i) => ({ id: `t-d${i}`, status: "done", priority: "medium", estimate_points: 3 })),
        ...Array.from({ length: 5 }, (_, i) => ({ id: `t-p${i}`, status: "in_progress", priority: i < 2 ? "high" : "medium", estimate_points: 5 })),
        ...Array.from({ length: 2 }, (_, i) => ({ id: `t-r${i}`, status: "in_review", priority: "high", estimate_points: 2 })),
        ...Array.from({ length: 4 }, (_, i) => ({ id: `t-t${i}`, status: "todo", priority: i === 0 ? "urgent" : "low", estimate_points: 1 })),
      ];

    case "InAppWikiTree":
      return [
        { id: "w-1", parent_id: null, title: "Product specs", icon: "📘" },
        { id: "w-2", parent_id: "w-1", title: "Onboarding flow", icon: null },
        { id: "w-3", parent_id: "w-1", title: "Billing plans", icon: null },
        { id: "w-4", parent_id: null, title: "Engineering", icon: "🛠️" },
        { id: "w-5", parent_id: "w-4", title: "Agent architecture", icon: null },
      ];

    case "InAppActivityFeed":
      return [
        { id: "a-1", action: "status_changed", old_value: "in_progress", new_value: "in_review", created_at: ago(1), tasks: { title: "Signup form validation" } },
        { id: "a-2", action: "assigned", old_value: null, new_value: "Sara", created_at: ago(3), tasks: { title: "Invoice PDF export" } },
        { id: "a-3", action: "priority_changed", old_value: "medium", new_value: "high", created_at: ago(6), tasks: { title: "Fix plan downgrade bug" } },
        { id: "a-4", action: "status_changed", old_value: "todo", new_value: "in_progress", created_at: ago(9), tasks: { title: "First-run tour copy" } },
      ];

    case "FigmaFileList":
      return [
        { id: "f-1", name: "Onboarding flow v3", lastModified: ago(2), collaborators: 4, fileUrl: "#" },
        { id: "f-2", name: "Design system", lastModified: ago(20), collaborators: 6, fileUrl: "#" },
        { id: "f-3", name: "Billing screens", lastModified: ago(48), collaborators: 3, fileUrl: "#" },
        { id: "f-4", name: "Mobile explorations", lastModified: ago(120), collaborators: 2, fileUrl: "#" },
      ] satisfies FigmaFileItem[];

    case "AnnotationFeed":
      return [
        { id: "c-1", message: "Can the CTA stay visible on small screens?", author: "Omar", fileId: "f-1", fileName: "Onboarding flow v3", createdAt: ago(1), resolved: false },
        { id: "c-2", message: "Spacing between plan cards looks uneven at 1024px", author: "Lena", fileId: "f-3", fileName: "Billing screens", createdAt: ago(5), resolved: false },
        { id: "c-3", message: "Use the new danger token for the delete button", author: "Ravi", fileId: "f-2", fileName: "Design system", createdAt: ago(26), resolved: false },
      ] satisfies FigmaComment[];

    case "AssetLibraryStatus":
      return { totalComponents: 64, outdatedComponents: 5, lastSyncedAt: ago(3), coveragePercent: 92 } satisfies ZeplinComponentStats;

    case "DesignSystemCoverageWidget":
      return {
        totalComponents: 64,
        implementedComponents: 59,
        coveragePercent: 92,
        staleCount: 5,
        recentUpdates: ["Button: new danger variant", "Modal: focus trap fix"],
      };

    case "DesignHandoffStatus":
      return { projectId: "z-1", projectName: "Onboarding revamp", readyForDev: 6, inDev: 4, implemented: 11, totalScreens: 21 } satisfies ZeplinHandoff;

    case "ZeplinScreenGrid":
      return [
        { id: "s-1", name: "Welcome", status: "Implemented", noteCount: 0, tag: "v3" },
        { id: "s-2", name: "Create account", status: "In Dev", noteCount: 2, tag: "v3" },
        { id: "s-3", name: "Pick a plan", status: "Ready for Dev", noteCount: 3, tag: "v3" },
        { id: "s-4", name: "Invite team", status: "Ready for Dev", noteCount: 1, tag: "v3" },
      ];

    case "OpenPullRequestsPanel":
      return [
        { id: "pr-1", title: "feat: usage-based plan selector", repo: "web-app", status: "open", ciStatus: "passing", createdAt: ago(3), url: "#" },
        { id: "pr-2", title: "fix: retry webhook delivery on 5xx", repo: "billing-api", status: "review_requested", ciStatus: "pending", createdAt: ago(18), url: "#" },
        { id: "pr-3", title: "chore: bump eslint config", repo: "web-app", status: "draft", ciStatus: "failing", createdAt: ago(40), url: "#" },
      ] satisfies PRItem[];

    case "AssignedTicketsPanel":
      return [
        { id: "BIL-42", title: "Prorate upgrades mid-cycle", priority: "high", status: "In Progress", dueDate: inDays(2), url: "#" },
        { id: "BIL-47", title: "Invoice PDF missing tax line", priority: "urgent", status: "Todo", dueDate: inDays(1), url: "#" },
        { id: "ONB-18", title: "Track tour completion", priority: "medium", status: "Todo", dueDate: inDays(5), url: "#" },
        { id: "ONB-21", title: "Remember skipped steps", priority: "low", status: "Backlog", url: "#" },
        { id: "MOB-7", title: "Crash on Android 12 login", priority: "high", status: "In Review", dueDate: inDays(3), url: "#" },
      ] satisfies AssignedTicket[];

    case "DeploymentStatusPanel":
      return [
        { id: "d-1", environment: "production", status: "success", service: "web-app", branch: "main", deployedAt: ago(2), triggeredBy: "auto" },
        { id: "d-2", environment: "staging", status: "in_progress", service: "billing-api", branch: "feat/proration", deployedAt: ago(0.2), triggeredBy: "manual" },
        { id: "d-3", environment: "preview", status: "failed", service: "web-app", branch: "chore/eslint", deployedAt: ago(5), triggeredBy: "auto" },
      ] satisfies DeploymentItem[];

    case "ProductionErrorRatePanel":
      return [
        { id: "e-1", title: "TypeError: Cannot read properties of undefined (plan)", level: "fatal", count: 37, project: "web-app", lastSeen: ago(0.5), url: "#" },
        { id: "e-2", title: "Stripe webhook signature mismatch", level: "error", count: 12, project: "billing-api", lastSeen: ago(2), url: "#" },
        { id: "e-3", title: "Slow query: invoices by account", level: "warning", count: 58, project: "billing-api", lastSeen: ago(1), url: "#" },
        { id: "e-4", title: "ResizeObserver loop limit exceeded", level: "warning", count: 140, project: "web-app", lastSeen: ago(0.1), url: "#" },
      ] satisfies SentryIssue[];

    case "RecentCommitsPanel":
      return [
        { sha: "a1b2c3d", message: "Add proration preview endpoint", repo: "billing-api", branch: "feat/proration", authoredAt: ago(1) },
        { sha: "e4f5a6b", message: "Plan selector: keyboard navigation", repo: "web-app", branch: "main", authoredAt: ago(4) },
        { sha: "c7d8e9f", message: "Fix flaky invoice snapshot test", repo: "billing-api", branch: "main", authoredAt: ago(9) },
        { sha: "0a1b2c3", message: "Tour: persist skipped steps", repo: "web-app", branch: "feat/tour", authoredAt: ago(22) },
      ] satisfies CommitItem[];

    case "EngineeringOKRs":
      return [
        { id: "o-1", title: "Cut checkout errors by 50%", status: "On track", progress: 64, lastEdited: ago(30), url: "#" },
        { id: "o-2", title: "Ship usage-based billing to all plans", status: "At risk", progress: 38, lastEdited: ago(50), url: "#" },
        { id: "o-3", title: "p95 API latency under 300 ms", status: "On track", progress: 81, lastEdited: ago(72), url: "#" },
      ] satisfies NotionOKR[];

    case "ProjectHealthCard":
      return [
        { id: "ph-1", name: "Billing v2", status: "at_risk", progress: 46, owner: "Sara", targetDate: inDays(18), openIssues: 9 },
        { id: "ph-2", name: "Onboarding revamp", status: "on_track", progress: 72, owner: "Omar", targetDate: inDays(10), openIssues: 4 },
        { id: "ph-3", name: "Mobile app", status: "off_track", progress: 21, owner: "Ravi", targetDate: inDays(30), openIssues: 15 },
      ] satisfies ProjectHealth[];

    case "NotionDocFeed":
      return [
        { id: "n-1", title: "RFC: usage metering pipeline", author: "Sara", type: "RFC", lastEdited: ago(6), url: "#", status: "In review" },
        { id: "n-2", title: "Postmortem: checkout outage", author: "Ravi", type: "Postmortem", lastEdited: ago(28), url: "#", status: "Published" },
        { id: "n-3", title: "Q1 hiring plan", author: "Lena", type: "Planning", lastEdited: ago(75), url: "#", status: "Draft" },
      ] satisfies NotionDoc[];

    case "SprintCompletionRatePanel":
      return [
        { sprint: "Sprint 10", committed: 40, completed: 31, rate: 78 },
        { sprint: "Sprint 11", committed: 38, completed: 33, rate: 87 },
        { sprint: "Sprint 12", committed: 42, completed: 30, rate: 71 },
        { sprint: "Sprint 13", committed: 36, completed: 34, rate: 94 },
      ] satisfies SprintCompletionPoint[];
  }
}
