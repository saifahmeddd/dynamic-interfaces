"use client";

/**
 * PrimitiveRenderer
 *
 * Looks up a primitive by name and renders the correct component.
 * Handles loading skeletons, error states, and empty states centrally.
 */

import { useState, useCallback } from "react";
import { useLayoutStore } from "@/store/layoutStore";
import { Skeleton } from "@/components/ui/skeleton";
import { PrimitiveControls } from "@/components/shell/PrimitiveControls";
import type { PrimitiveConfig, SlotName } from "@/types";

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
import { InAppProjectOverview } from "@/components/primitives/pm/InAppProjectOverview";
import { InAppEpicTracker } from "@/components/primitives/pm/InAppEpicTracker";
import { InAppSprintPlanner } from "@/components/primitives/pm/InAppSprintPlanner";
import { InAppTaskMetrics } from "@/components/primitives/pm/InAppTaskMetrics";
import { InAppWikiTree } from "@/components/primitives/pm/InAppWikiTree";
import { InAppActivityFeed } from "@/components/primitives/pm/InAppActivityFeed";
import { InAppCustomFieldsSummary } from "@/components/primitives/pm/InAppCustomFieldsSummary";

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
import { FigmaCollaboratorsPanel } from "@/components/primitives/designer/FigmaCollaboratorsPanel";
import { FigmaVersionHistory } from "@/components/primitives/designer/FigmaVersionHistory";
import { FigmaPageNavigator } from "@/components/primitives/designer/FigmaPageNavigator";
import { ZeplinScreenGrid } from "@/components/primitives/designer/ZeplinScreenGrid";
import { ZeplinActivityFeed } from "@/components/primitives/designer/ZeplinActivityFeed";
import { DesignHandoffChecklist } from "@/components/primitives/designer/DesignHandoffChecklist";
import { DesignSystemCoverageWidget } from "@/components/primitives/designer/DesignSystemCoverageWidget";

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
import { RenderServicePanel } from "@/components/primitives/engineer/RenderServicePanel";
import { CodeReviewMetrics } from "@/components/primitives/engineer/CodeReviewMetrics";
import { SprintBurnupEngineer } from "@/components/primitives/engineer/SprintBurnupEngineer";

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
import { InfraHealthPanel } from "@/components/primitives/cto/InfraHealthPanel";
import { EngineeringHealthScore } from "@/components/primitives/cto/EngineeringHealthScore";
import { TeamPRCycleTime } from "@/components/primitives/cto/TeamPRCycleTime";
import { NotionDocFeed } from "@/components/primitives/cto/NotionDocFeed";
import { EngineeringOKRs } from "@/components/primitives/cto/EngineeringOKRs";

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
  InAppProjectOverview,
  InAppEpicTracker,
  InAppSprintPlanner,
  InAppTaskMetrics,
  InAppWikiTree,
  InAppActivityFeed,
  InAppCustomFieldsSummary,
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
  FigmaCollaboratorsPanel,
  FigmaVersionHistory,
  FigmaPageNavigator,
  ZeplinScreenGrid,
  ZeplinActivityFeed,
  DesignHandoffChecklist,
  DesignSystemCoverageWidget,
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
  RenderServicePanel,
  CodeReviewMetrics,
  SprintBurnupEngineer,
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
  InfraHealthPanel,
  EngineeringHealthScore,
  TeamPRCycleTime,
  NotionDocFeed,
  EngineeringOKRs,
};

// ── Component ──────────────────────────────────────────────────────────────────

interface PrimitiveRendererProps {
  config: PrimitiveConfig;
}

const ROLE_ACCENT_CLASS: Record<string, string> = {
  pm: "border-pm/20",
  designer: "border-designer/20",
  engineer: "border-engineer/20",
  cto: "border-cto/20",
};

function useSlotForPrimitive(primitive: string): SlotName | null {
  const slots = useLayoutStore((s) => s.slots);
  for (const [slot, configs] of Object.entries(slots)) {
    if (configs.some((c) => c.primitive === primitive)) return slot as SlotName;
  }
  return null;
}

function timeAgo(ts: number): string {
  const sec = Math.floor((Date.now() - ts) / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  return `${Math.floor(min / 60)}h ago`;
}

export function PrimitiveRenderer({ config }: PrimitiveRendererProps) {
  const { primitive, status, data, props, fetchedAt } = config;
  const role = useLayoutStore((s) => s.role);
  const pinnedPrimitives = useLayoutStore((s) => s.pinnedPrimitives);
  const refreshPrimitive = useLayoutStore((s) => s.refreshPrimitive);
  const mountPrimitive = useLayoutStore((s) => s.mountPrimitive);
  const slot = useSlotForPrimitive(primitive);
  const accentBorder = ROLE_ACCENT_CLASS[role ?? "pm"] ?? "border-border";
  const isPinned = role ? (pinnedPrimitives[role] ?? []).includes(primitive) : false;
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    if (!slot || refreshing) return;
    setRefreshing(true);
    refreshPrimitive(slot, primitive);
    try {
      const res = await fetch("/api/primitive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primitive }),
      });
      const json = await res.json() as { data?: unknown; fetchedAt?: number; error?: string };
      if (json.data !== undefined) {
        mountPrimitive(slot, {
          primitive,
          props,
          status: "hydrated",
          data: json.data,
          fetchedAt: json.fetchedAt,
        });
      } else {
        mountPrimitive(slot, { primitive, props, status: "error" });
      }
    } catch {
      mountPrimitive(slot, { primitive, props, status: "error" });
    } finally {
      setRefreshing(false);
    }
  }, [slot, primitive, props, refreshing, refreshPrimitive, mountPrimitive]);

  if (status === "loading" || status === "clearing") {
    return <LoadingSkeleton primitiveName={primitive} />;
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/25 bg-danger/5 p-4 text-[13px] text-danger">
        This widget couldn’t load its data. Refresh the page to try again.
      </div>
    );
  }

  const Component = COMPONENT_MAP[primitive];

  if (!Component) {
    return null;
  }

  const refreshBar = fetchedAt && status === "hydrated" ? (
    <div className="flex items-center justify-between px-1 mb-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
      <span className="text-[11px] text-textmuted">Updated {timeAgo(fetchedAt)}</span>
      <button
        onClick={handleRefresh}
        disabled={refreshing}
        className="text-[11px] font-medium text-textmuted hover:text-textprimary transition-colors disabled:opacity-40"
        aria-label="Refresh"
      >
        {refreshing ? "Refreshing…" : "Refresh"}
      </button>
    </div>
  ) : null;

  if (status === "empty") {
    return (
      <div
        className="relative group transition-opacity duration-500 rounded-xl"
        style={{ animation: "primitiveIn 0.4s ease-out" }}
      >
        <style>{`
          @keyframes primitiveIn {
            from { opacity: 0; transform: translateY(6px); }
            to   { opacity: 1; transform: translateY(0); }
          }
        `}</style>
        <PrimitiveControls primitive={primitive} isPinned={isPinned} />
        <Component {...props} data={null} status="empty" />
      </div>
    );
  }

  return (
    <div
      className="relative group transition-opacity duration-500 rounded-xl"
      style={{ animation: "primitiveIn 0.4s ease-out" }}
    >
      <PrimitiveControls primitive={primitive} isPinned={isPinned} />
      {refreshBar}
      <Component {...props} data={data} status={status} />
    </div>
  );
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
  "EngineeringHealthScore",
  // In-App PM & Designer new large
  "InAppProjectOverview",
  "InAppEpicTracker",
  "InAppSprintPlanner",
  "ZeplinScreenGrid",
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
