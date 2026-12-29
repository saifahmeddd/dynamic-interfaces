import type { PrimitiveName, Role, SlotName } from "@/types";
import { DEMO_MODE, isDemoPrimitive } from "@/lib/demo/mode";

export interface PrimitiveMetadata {
  name: PrimitiveName;
  description: string;
  roleAffinity: Role[];
  slots: SlotName[];
  dataSource: string;
  size: "small" | "medium" | "large";
}

/**
 * Primitive registry — metadata used by the agent's layoutPlanner node
 * to reason about which components to place in which slots.
 *
 * PM + Designer entries are owned by this branch.
 * Engineer + CTO entries are owned by the teammate's branch
 * and are kept here for type-compatibility only.
 */
export const PRIMITIVES_REGISTRY: PrimitiveMetadata[] = [
  // ─── Shared ────────────────────────────────────────────────────────────────
  {
    name: "KPICard",
    description:
      "Single key metric with trend indicator and percentage delta. Use up to 3 in the top-bar for at-a-glance KPIs.",
    roleAffinity: ["engineer", "cto", "pm", "designer"],
    slots: ["top-bar"],
    dataSource: "computed",
    size: "small",
  },

  // ─── PM Primitives ─────────────────────────────────────────────────────────
  {
    name: "SprintTimeline",
    description:
      "Current sprint progress bar with completion %, days remaining, and story-point burndown. Primary PM view.",
    roleAffinity: ["pm"],
    slots: ["main-panel", "top-bar"],
    dataSource: "clickup.sprint.current",
    size: "large",
  },
  {
    name: "KanbanBoard",
    description:
      "Task columns: Backlog / In Progress / In Review / Done. Each card shows assignee, priority, and due date. Becomes main panel when sprint ends < 2 days.",
    roleAffinity: ["pm"],
    slots: ["main-panel"],
    dataSource: "clickup.tasks.by_status",
    size: "large",
  },
  {
    name: "DependencyGraph",
    description:
      "Visual graph of cross-team blocked/blocking relationships. Promote to side-panel when there are active blockers.",
    roleAffinity: ["pm"],
    slots: ["side-panel"],
    dataSource: "clickup.tasks.blocked",
    size: "medium",
  },
  {
    name: "RoadmapView",
    description:
      "Milestone timeline bar chart for the next quarter. Shows on-track, at-risk, and slipped milestones.",
    roleAffinity: ["pm"],
    slots: ["main-panel", "side-panel"],
    dataSource: "clickup.milestones",
    size: "large",
  },
  {
    name: "TeamVelocityWidget",
    description:
      "Bar chart of completed story points per sprint across the last 6 sprints. Shows team throughput trend.",
    roleAffinity: ["pm"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "clickup.sprints.velocity",
    size: "medium",
  },
  // ── PM Phase 2 ─────────────────────────────────────────────────────────────
  {
    name: "SprintListView",
    description:
      "Sortable table of all tasks in the active sprint. Columns: name, assignee, status, priority, time estimate vs spent, tags. Best when totalTasks > 15 or when the PM needs to scan the full sprint at a glance.",
    roleAffinity: ["pm"],
    slots: ["main-panel"],
    dataSource: "clickup.sprint.tasks",
    size: "large",
  },
  {
    name: "BlockerFeed",
    description:
      "Named list of actively blocked tasks with their dependency chain (what is blocking them, by name). Promote to side-panel when topBlockerNames is non-empty. Shows blocker age in days.",
    roleAffinity: ["pm"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "clickup.tasks.blockers",
    size: "medium",
  },
  {
    name: "TimeTrackingWidget",
    description:
      "Sprint time tracking summary: estimated hours vs actual hours spent, with velocity ratio bar. Use in top-bar when sprintVelocityRatio < 0.3 (team behind) or > 0.9 (near complete). Compact view.",
    roleAffinity: ["pm"],
    slots: ["top-bar", "side-panel"],
    dataSource: "clickup.sprint.time",
    size: "small",
  },
  {
    name: "TagDistributionChart",
    description:
      "Horizontal bar chart showing task count by tag (e.g. 'frontend', 'backend', 'bug', 'feature'). Use in side-panel or bottom-feed to show work type distribution across the sprint. Show when topTags has entries.",
    roleAffinity: ["pm"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "clickup.tasks.tags",
    size: "medium",
  },
  // ── PM In-App Project Management new ───────────────────────────────────────
  {
    name: "InAppProjectOverview",
    description:
      "Workspace project list tracker showing all active/completed projects, descriptions, progress bars, and status codes.",
    roleAffinity: ["pm"],
    slots: ["main-panel", "side-panel"],
    dataSource: "supabase.projects",
    size: "large",
  },
  {
    name: "InAppEpicTracker",
    description:
      "Milestone tracker displaying active epics, status badges, progress lines, and start/due dates.",
    roleAffinity: ["pm"],
    slots: ["main-panel", "side-panel"],
    dataSource: "supabase.epics",
    size: "large",
  },
  {
    name: "InAppSprintPlanner",
    description:
      "Lists sprints in active, planning, and completed cycles along with goals and dates.",
    roleAffinity: ["pm"],
    slots: ["main-panel", "side-panel"],
    dataSource: "supabase.sprints",
    size: "large",
  },
  {
    name: "InAppTaskMetrics",
    description:
      "Comprehensive breakdown of task status, priority counts, and story-point metrics.",
    roleAffinity: ["pm"],
    slots: ["main-panel", "side-panel"],
    dataSource: "supabase.tasks",
    size: "medium",
  },
  {
    name: "InAppWikiTree",
    description:
      "Nestable navigation tree structure of project wiki guides, pages, and documentation.",
    roleAffinity: ["pm"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "supabase.pages",
    size: "medium",
  },
  {
    name: "InAppActivityFeed",
    description:
      "Chronological workspace task updates feed tracking status movements, priorities, and edits.",
    roleAffinity: ["pm"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "supabase.task_activities",
    size: "medium",
  },
  {
    name: "InAppCustomFieldsSummary",
    description:
      "Lists active custom fields defined in the workspace with field types and options.",
    roleAffinity: ["pm"],
    slots: ["side-panel", "top-bar"],
    dataSource: "supabase.custom_fields",
    size: "small",
  },

  // ─── Designer Primitives ───────────────────────────────────────────────────
  {
    name: "FigmaFileList",
    description:
      "Recent Figma files with thumbnail, last-modified timestamp, and active collaborator count. Primary Designer view.",
    roleAffinity: ["designer"],
    slots: ["main-panel", "side-panel"],
    dataSource: "figma.files.recent",
    size: "large",
  },
  {
    name: "DesignHandoffStatus",
    description:
      "Handoff pipeline counts: Ready for Dev / In Dev / Implemented. Sourced from Zeplin. Promote to main-panel when many screens are pending dev.",
    roleAffinity: ["designer"],
    slots: ["top-bar", "side-panel"],
    dataSource: "zeplin.screens.handoff_status",
    size: "medium",
  },
  {
    name: "DesignChecklistPanel",
    description:
      "Design review checklist with completion toggles. Items sourced from unresolved Figma comments and design review tasks.",
    roleAffinity: ["designer"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "figma.comments.unresolved",
    size: "medium",
  },
  {
    name: "AnnotationFeed",
    description:
      "Chronological feed of Figma annotations and comments from collaborators. Promote when there are many unread annotations.",
    roleAffinity: ["designer"],
    slots: ["bottom-feed"],
    dataSource: "figma.files.comments",
    size: "medium",
  },
  {
    name: "AssetLibraryStatus",
    description:
      "Component library health: total components, outdated count, last sync timestamp, coverage percent. Sourced from Zeplin styleguide.",
    roleAffinity: ["designer"],
    slots: ["top-bar", "side-panel"],
    dataSource: "zeplin.styleguides.components",
    size: "small",
  },
  // ── Designer Phase 2 ───────────────────────────────────────────────────────
  {
    name: "DesignTokenGrid",
    description:
      "Visual grid of design tokens from Figma variables and Zeplin colors. Shows color swatches grouped by collection, total token count, and text style samples. Use as main-panel when designTokenCount > 50.",
    roleAffinity: ["designer"],
    slots: ["main-panel", "side-panel"],
    dataSource: "figma.variables + zeplin.tokens",
    size: "large",
  },
  {
    name: "ComponentLibraryStatus",
    description:
      "Figma component library health: total published components, stale count (not updated in 30 days), coverage percentage, collection names. Use in top-bar or side-panel when componentCount > 20.",
    roleAffinity: ["designer"],
    slots: ["top-bar", "side-panel"],
    dataSource: "figma.components",
    size: "small",
  },
  {
    name: "TypographyScale",
    description:
      "Live typography scale showing all text styles from Figma and Zeplin: font family, size, weight, and a live preview string. Use in side-panel or bottom-feed when textStyleCount > 0.",
    roleAffinity: ["designer"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "figma.styles + zeplin.textstyles",
    size: "medium",
  },
  {
    name: "ZeplinScreenList",
    description:
      "Tabular list of Zeplin screens with handoff status badge (Ready for Dev / In Dev / Implemented), annotation count, and last updated timestamp. Use as main-panel alternative when screensWithAnnotations > 3.",
    roleAffinity: ["designer"],
    slots: ["main-panel", "side-panel"],
    dataSource: "zeplin.screens.list",
    size: "large",
  },
  // ── Designer new ───────────────────────────────────────────────────────────
  {
    name: "FigmaCollaboratorsPanel",
    description:
      "Lists active users collaborating and editing Figma files with live statuses.",
    roleAffinity: ["designer"],
    slots: ["side-panel", "top-bar"],
    dataSource: "figma.collaborators",
    size: "medium",
  },
  {
    name: "FigmaVersionHistory",
    description:
      "Version history log of figma file edits, revision messages, and commit times.",
    roleAffinity: ["designer"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "figma.versions",
    size: "medium",
  },
  {
    name: "FigmaPageNavigator",
    description:
      "Outline list of pages, frames, and layers inside the active Figma file.",
    roleAffinity: ["designer"],
    slots: ["side-panel", "main-panel"],
    dataSource: "figma.pages",
    size: "medium",
  },
  {
    name: "ZeplinScreenGrid",
    description:
      "Visual grid card view of screens in Zeplin showing images, tags, and notes.",
    roleAffinity: ["designer"],
    slots: ["main-panel", "side-panel"],
    dataSource: "zeplin.screens.grid",
    size: "large",
  },
  {
    name: "ZeplinActivityFeed",
    description:
      "Recent comments, annotation updates, and export logs feed from Zeplin projects.",
    roleAffinity: ["designer"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "zeplin.activity",
    size: "medium",
  },
  {
    name: "DesignHandoffChecklist",
    description:
      "Actionable checklist of screen handoff tasks pending implementation.",
    roleAffinity: ["designer"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "zeplin.handoff_checklist",
    size: "medium",
  },
  {
    name: "DesignSystemCoverageWidget",
    description:
      "Composite metrics and chart tracking Figma component matching and coverage against implemented code.",
    roleAffinity: ["designer"],
    slots: ["top-bar", "side-panel"],
    dataSource: "zeplin.coverage",
    size: "small",
  },

  // ─── Engineer Primitives ───────────────────────────────────────────────────
  {
    name: "AssignedTicketsPanel",
    description:
      "Prioritized list of Linear tickets assigned to the current engineer. Shows priority badge, identifier, status, and due date. Primary view for personal task load.",
    roleAffinity: ["engineer"],
    slots: ["main-panel", "side-panel"],
    dataSource: "linear.issues.assigned",
    size: "large",
  },
  {
    name: "OpenPullRequestsPanel",
    description:
      "Open GitHub pull requests created by the engineer. Shows PR status (open/draft/review), repo, CI pass/fail badge, and age. Promote to main-panel when PRs > 5.",
    roleAffinity: ["engineer"],
    slots: ["main-panel", "side-panel"],
    dataSource: "github.prs.assigned",
    size: "large",
  },
  {
    name: "RecentCommitsPanel",
    description:
      "Engineer's recent commits across repos — sha, message, repo name, and timestamp. Good bottom-feed signal for recent activity.",
    roleAffinity: ["engineer"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "github.commits.recent",
    size: "medium",
  },
  {
    name: "MentionsCommentsPanel",
    description:
      "GitHub mentions and PR/issue comments directed at the engineer. Grouped by type: PR comment, issue comment, review request. Promotes when mentions > 3.",
    roleAffinity: ["engineer"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "github.mentions",
    size: "medium",
  },
  {
    name: "DeploymentStatusPanel",
    description:
      "Recent deployment events for engineer's repos — environment (prod/staging/preview), status (success/failed/in-progress), branch, and who triggered it.",
    roleAffinity: ["engineer"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "github.deployments.recent",
    size: "medium",
  },
  {
    name: "BranchHealthPanel",
    description:
      "Health status of active branches — healthy, failing CI, or stale. Shows open PR count per branch and last commit age. Promotes to side-panel when branches are failing.",
    roleAffinity: ["engineer"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "github.branches.health",
    size: "medium",
  },
  {
    name: "FailingTestsPanel",
    description:
      "CI tests that are currently failing across the engineer's repos. Shows test name, repo, branch, and failure timestamp. Always visible when failures exist.",
    roleAffinity: ["engineer"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "github.ci.failures",
    size: "medium",
  },
  {
    name: "PRReviewQueuePanel",
    description:
      "Pull requests awaiting the engineer's review, sorted by wait time. Shows repo, CI status, and how long the PR has been waiting. Promote to side-panel when queue > 3.",
    roleAffinity: ["engineer"],
    slots: ["side-panel", "main-panel"],
    dataSource: "github.prs.review_requested",
    size: "medium",
  },
  {
    name: "TechnicalBlockersPanel",
    description:
      "Linear issues in a blocked state that are preventing the engineer's work. Shows blocker id, title, priority, and age. Always present when blockers exist.",
    roleAffinity: ["engineer"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "linear.issues.blocked",
    size: "medium",
  },

  // ─── CTO Primitives ────────────────────────────────────────────────────────
  {
    name: "ExecutiveSummaryPanel",
    description:
      "Five-metric executive summary card: open PRs, active blockers, production errors, sprint progress, team members over capacity. Always in top-bar for CTO.",
    roleAffinity: ["cto"],
    slots: ["top-bar", "main-panel"],
    dataSource: "computed.executive",
    size: "large",
  },
  {
    name: "ProductionHealthPanel",
    description:
      "Per-service production health from Sentry: status (healthy/degraded/down), error rate per hour, uptime percentage. Promote to main-panel when any service is down.",
    roleAffinity: ["cto"],
    slots: ["main-panel", "side-panel"],
    dataSource: "sentry.services.health",
    size: "large",
  },
  {
    name: "BurndownChart",
    description:
      "Current sprint burndown with projected completion line. Sourced from ClickUp sprint time estimates vs spent.",
    roleAffinity: ["pm"],
    slots: ["main-panel", "side-panel"],
    dataSource: "clickup.sprint.burndown",
    size: "large",
  },
  {
    name: "DeliveryRiskPanel",
    description:
      "Projects with delivery risk: risk level (low/medium/high/critical), progress bar, days overdue, and owner. Promote to main-panel when high-risk count > 2.",
    roleAffinity: ["cto"],
    slots: ["main-panel", "side-panel"],
    dataSource: "linear.projects.risk",
    size: "large",
  },
  {
    name: "EngineerWorkloadPanel",
    description:
      "Per-engineer issue count bar chart showing who is under, normal, or over capacity. Sourced from Linear team membership. Promotes when over-capacity count > 2.",
    roleAffinity: ["cto"],
    slots: ["side-panel", "main-panel"],
    dataSource: "linear.members.capacity",
    size: "medium",
  },
  {
    name: "MilestoneTrackerPanel",
    description:
      "Project milestones with status (on-track/at-risk/slipped), progress bar, owner, and due date. Sourced from Linear projects. Key CTO visibility into delivery.",
    roleAffinity: ["cto"],
    slots: ["main-panel", "side-panel"],
    dataSource: "linear.milestones",
    size: "large",
  },
  {
    name: "OpenBlockersPanel",
    description:
      "Team-wide open blockers from Linear — issues in a blocked state across all engineers. Shows priority, identifier. Always visible when blockers > 0.",
    roleAffinity: ["cto"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "linear.issues.blocked",
    size: "medium",
  },
  {
    name: "SprintCompletionRatePanel",
    description:
      "Sprint completion rate trend across last 6 cycles — committed vs delivered story points as a percentage bar chart. Green ≥ 80%, yellow ≥ 60%, red below.",
    roleAffinity: ["cto"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "linear.cycles.completion",
    size: "medium",
  },
  {
    name: "ProductionErrorRatePanel",
    description:
      "Production error rate area chart from Sentry with per-issue breakdown below. Fatal errors shown with urgency badge. Always visible when fatal > 0.",
    roleAffinity: ["cto", "engineer"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "sentry.errors.rate",
    size: "medium",
  },
  {
    name: "ProjectHealthCard",
    description:
      "All active projects with status (on-track/at-risk/off-track), progress bar, owner, due date, and open issue count. Sourced from Linear. Default CTO main panel.",
    roleAffinity: ["cto"],
    slots: ["main-panel", "side-panel"],
    dataSource: "linear.projects.health",
    size: "large",
  },
  {
    name: "RenderServicePanel",
    description:
      "Live status of each Render service (web_service, background_worker, etc.) — shows deploy status, recent failures, branch, and service URL. Promote to side-panel when any service has a failed deploy.",
    roleAffinity: ["engineer"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "render.services",
    size: "medium",
  },
  {
    name: "CodeReviewMetrics",
    description:
      "Three personal PR cycle time KPIs: avg time to first review, avg time to merge, and approval rate. Shows the engineer's review performance over the last 30 days. Use in side-panel or top-bar.",
    roleAffinity: ["engineer"],
    slots: ["side-panel", "top-bar"],
    dataSource: "github.prs.metrics",
    size: "small",
  },
  {
    name: "SprintBurnupEngineer",
    description:
      "Personal sprint burnup for the current engineer: completed vs total assigned issues in the active sprint. Shows a circular progress arc with large percentage. Use in side-panel.",
    roleAffinity: ["engineer"],
    slots: ["side-panel"],
    dataSource: "linear.cycles.personal",
    size: "small",
  },
  {
    name: "InfraHealthPanel",
    description:
      "Infrastructure health snapshot across all Render services — live / failed / building counts with per-service status list and URLs. Always visible for CTO when Render is connected.",
    roleAffinity: ["cto"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "render.infra_snapshot",
    size: "medium",
  },
  {
    name: "EngineeringHealthScore",
    description:
      "Composite engineering health score (0-100) derived from velocity trend, incident rate, PR cycle time, and sprint completion rate. Shows large number with factor breakdown. Use in top-bar or main-panel for CTO.",
    roleAffinity: ["cto"],
    slots: ["top-bar", "main-panel"],
    dataSource: "computed.health_score",
    size: "medium",
  },
  {
    name: "TeamPRCycleTime",
    description:
      "Average PR open-to-merge time per engineer sorted slowest to fastest. Horizontal bar chart highlighting outliers. Use in side-panel or bottom-feed to identify review bottlenecks.",
    roleAffinity: ["cto"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "github.prs.cycletime",
    size: "medium",
  },
  // ─── Notion / CTO Doc Primitives ──────────────────────────────────────────
  {
    name: "NotionDocFeed",
    description:
      "Recent engineering documents from Notion: ADRs, RFCs, OKRs, Meeting Notes. Shows type badge, title, author initials, and last-edited time. Use in side-panel or bottom-feed when notionConnected. Always include when notionConnected.",
    roleAffinity: ["cto"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "notion.docs",
    size: "medium",
  },
  {
    name: "EngineeringOKRs",
    description:
      "OKR progress bars from Notion. Shows each OKR title, status badge (On Track/At Risk/Off Track), and progress bar with percentage in CTO color. Use in main-panel or side-panel when okrCount > 0. Promote to main-panel when any OKR is At Risk.",
    roleAffinity: ["cto"],
    slots: ["main-panel", "side-panel"],
    dataSource: "notion.okrs",
    size: "large",
  },
];

// ─── Helper functions ──────────────────────────────────────────────────────────

export function getPrimitivesByRole(role: Role): PrimitiveMetadata[] {
  return PRIMITIVES_REGISTRY.filter(
    (p) => p.roleAffinity.includes(role) && (!DEMO_MODE || isDemoPrimitive(p.name))
  );
}

export function getPrimitiveByName(
  name: string
): PrimitiveMetadata | undefined {
  return PRIMITIVES_REGISTRY.find((p) => p.name === name);
}

/**
 * Returns the subset of registry entries as a compact JSON string
 * suitable for injecting into the agent's system prompt.
 */
export function getRegistryForPrompt(role: Role): string {
  const entries = getPrimitivesByRole(role).map((p) => ({
    name: p.name,
    description: p.description,
    slots: p.slots,
    size: p.size,
    dataSource: p.dataSource,
  }));
  return JSON.stringify(entries, null, 2);
}
