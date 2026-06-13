"use client";

/**
 * PrimitiveRenderer
 *
 * Looks up a primitive by name and renders the correct component.
 * Handles loading skeletons, error states, and empty states centrally.
 */

import { Skeleton } from "@/components/ui/skeleton";
import type { PrimitiveConfig } from "@/types";

// ── PM Primitives ──────────────────────────────────────────────────────────────
import { SprintTimeline } from "@/components/primitives/pm/SprintTimeline";
import { KanbanBoard } from "@/components/primitives/pm/KanbanBoard";
import { DependencyGraph } from "@/components/primitives/pm/DependencyGraph";
import { RoadmapView } from "@/components/primitives/pm/RoadmapView";
import { TeamVelocityWidget } from "@/components/primitives/pm/TeamVelocityWidget";
// Phase 2 PM
import { BurndownChart } from "@/components/primitives/pm/BurndownChart";
import { SprintListView } from "@/components/primitives/pm/SprintListView";
import { BlockerFeed } from "@/components/primitives/pm/BlockerFeed";
import { TimeTrackingWidget } from "@/components/primitives/pm/TimeTrackingWidget";
import { TagDistributionChart } from "@/components/primitives/pm/TagDistributionChart";

// ── Designer Primitives ────────────────────────────────────────────────────────
import { FigmaFileList } from "@/components/primitives/designer/FigmaFileList";
import { DesignHandoffStatus } from "@/components/primitives/designer/DesignHandoffStatus";
import { DesignChecklistPanel } from "@/components/primitives/designer/DesignChecklistPanel";
import { AnnotationFeed } from "@/components/primitives/designer/AnnotationFeed";
import { AssetLibraryStatus } from "@/components/primitives/designer/AssetLibraryStatus";
// Phase 2 Designer
import { DesignTokenGrid } from "@/components/primitives/designer/DesignTokenGrid";
import { ComponentLibraryStatus } from "@/components/primitives/designer/ComponentLibraryStatus";
import { TypographyScale } from "@/components/primitives/designer/TypographyScale";
import { ZeplinScreenList } from "@/components/primitives/designer/ZeplinScreenList";

// ── Shared Primitives ──────────────────────────────────────────────────────────
import { KPICard } from "@/components/primitives/shared/KPICard";

// ── Engineer Primitives ────────────────────────────────────────────────────────
import { AssignedTicketsPanel } from "@/components/primitives/engineer/AssignedTicketsPanel";
import { OpenPullRequestsPanel } from "@/components/primitives/engineer/OpenPullRequestsPanel";
import { RecentCommitsPanel } from "@/components/primitives/engineer/RecentCommitsPanel";
import { MentionsCommentsPanel } from "@/components/primitives/engineer/MentionsCommentsPanel";
import { DeploymentStatusPanel } from "@/components/primitives/engineer/DeploymentStatusPanel";
import { BranchHealthPanel } from "@/components/primitives/engineer/BranchHealthPanel";
import { FailingTestsPanel } from "@/components/primitives/engineer/FailingTestsPanel";
import { PRReviewQueuePanel } from "@/components/primitives/engineer/PRReviewQueuePanel";
import { TechnicalBlockersPanel } from "@/components/primitives/engineer/TechnicalBlockersPanel";

// ── CTO Primitives ─────────────────────────────────────────────────────────────
import { ExecutiveSummaryPanel } from "@/components/primitives/cto/ExecutiveSummaryPanel";
import { ProductionHealthPanel } from "@/components/primitives/cto/ProductionHealthPanel";
import { DeliveryRiskPanel } from "@/components/primitives/cto/DeliveryRiskPanel";
import { EngineerWorkloadPanel } from "@/components/primitives/cto/EngineerWorkloadPanel";
import { MilestoneTrackerPanel } from "@/components/primitives/cto/MilestoneTrackerPanel";
import { OpenBlockersPanel } from "@/components/primitives/cto/OpenBlockersPanel";
import { SprintCompletionRatePanel } from "@/components/primitives/cto/SprintCompletionRatePanel";
import { ProductionErrorRatePanel } from "@/components/primitives/cto/ProductionErrorRatePanel";
import { ProjectHealthCard } from "@/components/primitives/cto/ProjectHealthCard";

// ── Component registry ─────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COMPONENT_MAP: Record<string, React.ComponentType<any>> = {
  // PM — existing
  SprintTimeline,
  KanbanBoard,
  DependencyGraph,
  RoadmapView,
  TeamVelocityWidget,
  // PM — Phase 2
  BurndownChart,
  SprintListView,
  BlockerFeed,
  TimeTrackingWidget,
  TagDistributionChart,
  // Designer — existing
  FigmaFileList,
  DesignHandoffStatus,
  DesignChecklistPanel,
  AnnotationFeed,
  AssetLibraryStatus,
  // Designer — Phase 2
  DesignTokenGrid,
  ComponentLibraryStatus,
  TypographyScale,
  ZeplinScreenList,
  // Shared
  KPICard,
  // Engineer
  AssignedTicketsPanel,
  OpenPullRequestsPanel,
  RecentCommitsPanel,
  MentionsCommentsPanel,
  DeploymentStatusPanel,
  BranchHealthPanel,
  FailingTestsPanel,
  PRReviewQueuePanel,
  TechnicalBlockersPanel,
  // CTO
  ExecutiveSummaryPanel,
  ProductionHealthPanel,
  DeliveryRiskPanel,
  EngineerWorkloadPanel,
  MilestoneTrackerPanel,
  OpenBlockersPanel,
  SprintCompletionRatePanel,
  ProductionErrorRatePanel,
  ProjectHealthCard,
};

// ── Component ──────────────────────────────────────────────────────────────────

interface PrimitiveRendererProps {
  config: PrimitiveConfig;
}

export function PrimitiveRenderer({ config }: PrimitiveRendererProps) {
  const { primitive, status, data, props } = config;

  if (status === "loading") {
    return <LoadingSkeleton primitiveName={primitive} />;
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger/70">
        ⚠ {primitive} unavailable
      </div>
    );
  }

  if (status === "empty") {
    return (
      <div className="rounded-xl border border-dashed border-border/30 p-6 text-center text-xs text-textmuted">
        {primitive} — Connect a data source to enable this widget
      </div>
    );
  }

  const Component = COMPONENT_MAP[primitive];

  if (!Component) {
    return null;
  }

  return <Component {...props} data={data} status={status} />;
}

// ── Loading skeleton ───────────────────────────────────────────────────────────

const LARGE_PRIMITIVES = new Set([
  // PM
  "SprintTimeline",
  "KanbanBoard",
  "RoadmapView",
  "BurndownChart",
  "SprintListView",
  // Designer
  "FigmaFileList",
  "DesignTokenGrid",
  "ZeplinScreenList",
  // Engineer
  "OpenPullRequestsPanel",
  "AssignedTicketsPanel",
  // CTO
  "ExecutiveSummaryPanel",
  "ProjectHealthCard",
  "DeliveryRiskPanel",
  "MilestoneTrackerPanel",
  "ProductionHealthPanel",
]);

function LoadingSkeleton({ primitiveName }: { primitiveName: string }) {
  const isLarge = LARGE_PRIMITIVES.has(primitiveName);

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 animate-pulse">
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-24 rounded" />
        <Skeleton className="h-3 w-12 rounded ml-auto" />
      </div>
      <Skeleton className={`w-full rounded-lg ${isLarge ? "h-48" : "h-20"}`} />
      {isLarge && (
        <>
          <Skeleton className="h-3 w-3/4 rounded" />
          <Skeleton className="h-3 w-1/2 rounded" />
        </>
      )}
    </div>
  );
}
