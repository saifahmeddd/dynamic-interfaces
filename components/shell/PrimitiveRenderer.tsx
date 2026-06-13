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

// ─── Designer Primitives ───────────────────────────────────────────────────────
import { FigmaFileList } from "@/components/primitives/designer/FigmaFileList";
import { DesignHandoffStatus } from "@/components/primitives/designer/DesignHandoffStatus";
import { DesignChecklistPanel } from "@/components/primitives/designer/DesignChecklistPanel";
import { AnnotationFeed } from "@/components/primitives/designer/AnnotationFeed";
import { AssetLibraryStatus } from "@/components/primitives/designer/AssetLibraryStatus";

// ─── Shared Primitives ─────────────────────────────────────────────────────────
import { KPICard } from "@/components/primitives/shared/KPICard";

// ─── Component registry map ────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COMPONENT_MAP: Record<string, React.ComponentType<any>> = {
  // PM
  SprintTimeline,
  KanbanBoard,
  DependencyGraph,
  RoadmapView,
  TeamVelocityWidget,
  // Designer
  FigmaFileList,
  DesignHandoffStatus,
  DesignChecklistPanel,
  AnnotationFeed,
  AssetLibraryStatus,
  // Shared
  KPICard,
};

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
  // Taller skeletons for main-panel primitives
  const isLarge = [
    "SprintTimeline",
    "KanbanBoard",
    "FigmaFileList",
    "RoadmapView",
  ].includes(primitiveName);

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
