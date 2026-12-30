import type { PrimitiveName } from "@/types";

/** DEMO_MODE=1 serves sample data for every role: no sign-in, Supabase or connector logins needed. */
export const DEMO_MODE = process.env.DEMO_MODE === "1";

/** Primitives with sample data; in demo mode the planner and chat only pick from these. */
export const DEMO_PRIMITIVES = [
  "KPICard",
  "TimeTrackingWidget",
  "InAppCustomFieldsSummary",
  "InAppProjectOverview",
  "InAppTaskMetrics",
  "InAppWikiTree",
  "InAppActivityFeed",
  "FigmaFileList",
  "AnnotationFeed",
  "AssetLibraryStatus",
  "DesignSystemCoverageWidget",
  "DesignHandoffStatus",
  "ZeplinScreenGrid",
  "OpenPullRequestsPanel",
  "AssignedTicketsPanel",
  "DeploymentStatusPanel",
  "ProductionErrorRatePanel",
  "RecentCommitsPanel",
  "EngineeringOKRs",
  "ProjectHealthCard",
  "NotionDocFeed",
  "SprintCompletionRatePanel",
] as const satisfies readonly PrimitiveName[];

export type DemoPrimitive = (typeof DEMO_PRIMITIVES)[number];

/** True when the primitive has sample data. */
export function isDemoPrimitive(name: string): name is DemoPrimitive {
  return (DEMO_PRIMITIVES as readonly string[]).includes(name);
}
