"use client";

import type { FigmaDesignTokenSummary, PrimitiveStatus } from "@/types";

interface ComponentLibraryStatusProps {
  data?: FigmaDesignTokenSummary | null;
  status?: PrimitiveStatus;
}

export function ComponentLibraryStatus({ data, status }: ComponentLibraryStatusProps) {
  if (!data) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-textmuted text-xs">Connect Figma for component library stats.</p>
      </div>
    );
  }

  const { componentCount, staleComponentCount, collections, topFileNames } = data;

  const freshCount = componentCount - staleComponentCount;
  const coveragePct = componentCount > 0
    ? Math.round((freshCount / componentCount) * 100)
    : 0;

  const healthColor =
    coveragePct >= 85 ? "text-success" :
    coveragePct >= 60 ? "text-warning" :
    "text-danger";

  const ringColor =
    coveragePct >= 85 ? "#22c55e" :
    coveragePct >= 60 ? "#f59e0b" :
    "#ef4444";

  // SVG ring params
  const r = 18;
  const circ = 2 * Math.PI * r;
  const dash = (coveragePct / 100) * circ;

  return (
    <div className="rounded-xl border border-border bg-surface p-3 space-y-2">
      {/* Title */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold text-textmuted uppercase tracking-wider">
          Component Library
        </span>
        <span className={`text-xs font-mono font-bold ${healthColor}`}>
          {coveragePct}%
        </span>
      </div>

      {/* Ring + stats row */}
      <div className="flex items-center gap-3">
        {/* SVG ring */}
        <svg width={48} height={48} viewBox="0 0 48 48" className="flex-shrink-0">
          <circle cx={24} cy={24} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={4} />
          <circle
            cx={24} cy={24} r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth={4}
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            transform="rotate(-90 24 24)"
            style={{ transition: "stroke-dasharray 0.7s ease" }}
          />
          <text x={24} y={28} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="white">
            {componentCount}
          </text>
        </svg>

        {/* Stats */}
        <div className="flex-1 space-y-1">
          <div className="flex justify-between text-[10px]">
            <span className="text-textmuted">Fresh</span>
            <span className="font-mono text-success">{freshCount}</span>
          </div>
          <div className="flex justify-between text-[10px]">
            <span className="text-textmuted">Stale (&gt;30d)</span>
            <span className={`font-mono ${staleComponentCount > 0 ? "text-warning" : "text-textmuted"}`}>
              {staleComponentCount}
            </span>
          </div>
        </div>
      </div>

      {/* File source pills */}
      {topFileNames.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1 border-t border-border/30">
          {topFileNames.slice(0, 2).map((name) => (
            <span key={name} className="text-[9px] text-pm/70 bg-pm/5 rounded px-1.5 py-0.5 truncate max-w-[120px]">
              {name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
