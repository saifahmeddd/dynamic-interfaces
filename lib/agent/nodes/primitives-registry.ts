import type { PrimitiveName, Role, SlotName } from "@/types";

export interface PrimitiveMetadata {
  name: PrimitiveName;
  description: string;
  roleAffinity: Role[];
  slots: SlotName[];
  dataSource: string;
  size: "small" | "medium" | "large";
}

export const PRIMITIVES_REGISTRY: PrimitiveMetadata[] = [
  {
    name: "KPICard",
    description: "Single metric with trend indicator and delta",
    roleAffinity: ["engineer", "cto"],
    slots: ["top-bar"],
    dataSource: "computed",
    size: "small",
  },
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