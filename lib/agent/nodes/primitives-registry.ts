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
    description: "Current sprint burndown with projected completion line",
    roleAffinity: ["cto", "engineer"],
    slots: ["side-panel"],
    dataSource: "linear.cycles.current",
    size: "medium",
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