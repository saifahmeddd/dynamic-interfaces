"use client";

import type { KPICardData, PrimitiveStatus } from "@/types";

interface KPICardProps {
  data?: KPICardData;
  status: PrimitiveStatus;
}

function KPICardSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-2 animate-pulse">
      <div className="h-3 w-20 bg-border rounded" />
      <div className="h-7 w-16 bg-border rounded" />
      <div className="h-3 w-12 bg-border rounded" />
    </div>
  );
}

function TrendArrow({ trend }: { trend: KPICardData["trend"] }) {
  if (trend === "up") return <span className="text-success">↑</span>;
  if (trend === "down") return <span className="text-danger">↓</span>;
  return <span className="text-textmuted">→</span>;
}

export default function KPICard({ data, status }: KPICardProps) {
  if (status === "loading" || status === "empty") return <KPICardSkeleton />;

  if (status === "error" || !data) {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Failed to load</span>
      </div>
    );
  }

  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col justify-between transition-opacity duration-500">
      <span className="text-xs text-textmuted font-sans uppercase tracking-wider">
        {data.label}
      </span>
      <span className="text-2xl font-mono text-textprimary leading-none">
        {data.value}
      </span>
      {data.delta !== undefined && (
        <div className="flex items-center gap-1">
          <TrendArrow trend={data.trend} />
          <span className="text-xs font-mono text-textmuted">{data.delta}</span>
        </div>
      )}
    </div>
  );
}
