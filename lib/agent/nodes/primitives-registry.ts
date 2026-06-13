import type { PrimitiveName, Role, SlotName } from "@/types";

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

  // ─── Engineer + CTO Primitives (teammate's branch) ─────────────────────────
  {
    name: "PRFeed",
    description:
      "Live list of open pull requests assigned to user with CI status badges",
    roleAffinity: ["engineer"],
    slots: ["main-panel", "side-panel"],
    dataSource: "github.prs.assigned",
    size: "large",
  },
  {
    name: "PRReviewQueue",
    description: "PRs waiting on my review, sorted by wait time",
    roleAffinity: ["engineer"],
    slots: ["side-panel", "main-panel"],
    dataSource: "github.prs.review_requested",
    size: "large",
  },
  {
    name: "IssueQueue",
    description: "Prioritized Linear issues assigned to current user",
    roleAffinity: ["engineer"],
    slots: ["main-panel", "bottom-feed"],
    dataSource: "linear.issues.assigned",
    size: "large",
  },
  {
    name: "BlockerList",
    description: "Issues currently blocked, with blocker owner and age",
    roleAffinity: ["engineer"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "linear.issues.blocked",
    size: "medium",
  },
  {
    name: "SentryAlertFeed",
    description: "Recent unresolved P0/P1 errors with affected user count",
    roleAffinity: ["engineer", "cto"],
    slots: ["side-panel", "bottom-feed"],
    dataSource: "sentry.issues.unresolved",
    size: "medium",
  },
  {
    name: "VelocityGraph",
    description:
      "Sprint velocity trend across last 6 sprints for the whole team",
    roleAffinity: ["cto"],
    slots: ["main-panel"],
    dataSource: "linear.cycles.velocity",
    size: "large",
  },
  {
    name: "RiskMatrix",
    description:
      "Projects flagged as at-risk with delay probability and owner",
    roleAffinity: ["cto"],
    slots: ["main-panel", "side-panel"],
    dataSource: "linear.projects.atrisk",
    size: "large",
  },
  {
    name: "BurndownChart",
    description:
      "Current sprint burndown with projected completion line. For PM role: sourced from ClickUp sprint time estimates vs spent. For CTO/Engineer: sourced from Linear cycle data.",
    roleAffinity: ["cto", "engineer", "pm"],
    slots: ["main-panel", "side-panel"],
    dataSource: "clickup.sprint.burndown | linear.cycles.current",
    size: "large",
  },
  {
    name: "TeamCapacityBar",
    description:
      "Per-engineer workload signal — who is over or under capacity",
    roleAffinity: ["cto"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "linear.members.capacity",
    size: "medium",
  },
  {
    name: "MilestoneTracker",
    description:
      "Key product milestones — on track, at risk, or slipped — with owner",
    roleAffinity: ["cto"],
    slots: ["bottom-feed"],
    dataSource: "linear.milestones",
    size: "medium",
  },
  {
    name: "ThroughputChart",
    description: "Org-wide PR merge rate over time — proxy for team flow",
    roleAffinity: ["cto"],
    slots: ["bottom-feed", "side-panel"],
    dataSource: "github.prs.throughput",
    size: "medium",
  },
];

// ─── Helper functions ──────────────────────────────────────────────────────────

export function getPrimitivesByRole(role: Role): PrimitiveMetadata[] {
  return PRIMITIVES_REGISTRY.filter((p) => p.roleAffinity.includes(role));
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