"use client";

/**
 * PrimitiveRenderer
 *
 * Looks up a primitive by name in the component map and renders it.
 * Handles loading skeletons, error states, and empty states.
 *
 * This is the "hydration" step: a PrimitiveConfig from the agent
 * becomes a real React component with data.
 */

import { Skeleton } from "@/components/ui/skeleton";
import type { PrimitiveConfig } from "@/types";

// ─── PM Primitives ─────────────────────────────────────────────────────────────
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

// ─── Designer Primitives ───────────────────────────────────────────────────────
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

// ─── Shared Primitives ─────────────────────────────────────────────────────────
import { KPICard } from "@/components/primitives/shared/KPICard";

// ─── Component registry map ────────────────────────────────────────────────────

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
};

// ─── Large primitives (get taller loading skeleton) ───────────────────────────

const LARGE_PRIMITIVES = new Set([
  "SprintTimeline",
  "KanbanBoard",
  "FigmaFileList",
  "RoadmapView",
  "BurndownChart",
  "SprintListView",
  "DesignTokenGrid",
  "ZeplinScreenList",
]);

// ─── Component ─────────────────────────────────────────────────────────────────

interface PrimitiveRendererProps {
  config: PrimitiveConfig;
}

export function PrimitiveRenderer({ config }: PrimitiveRendererProps) {
  const { primitive, status, data, props } = config;

  // Loading state — show skeleton
  if (status === "loading") {
    return <LoadingSkeleton primitiveName={primitive} />;
  }

  // Error state
  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger/70">
        ⚠ {primitive} unavailable
      </div>
    );
  }

  // Empty state (connector not connected)
  if (status === "empty") {
    return (
      <div className="rounded-xl border border-dashed border-border/30 p-6 text-center text-xs text-textmuted">
        {primitive} — Connect a data source to enable this widget
      </div>
    );
  }

  // Look up the component
  const Component = COMPONENT_MAP[primitive];

  if (!Component) {
    console.warn(`[PrimitiveRenderer] Unknown primitive: ${primitive}`);
    return null;
  }

  // Render with merged props + data
  return <Component {...props} data={data} status={status} />;
}

// ─── Loading skeleton ──────────────────────────────────────────────────────────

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
