"use client";

import type { SprintBurndown, PrimitiveStatus } from "@/types";

interface BurndownChartProps {
  data?: SprintBurndown | null;
  status?: PrimitiveStatus;
}

const W = 480;
const H = 180;
const PADDING = { top: 12, right: 16, bottom: 28, left: 48 };

function toSvgX(day: number, totalDays: number): number {
  return PADDING.left + (day / totalDays) * (W - PADDING.left - PADDING.right);
}

function toSvgY(hours: number, maxHours: number): number {
  return PADDING.top + (1 - hours / Math.max(maxHours, 1)) * (H - PADDING.top - PADDING.bottom);
}

export function BurndownChart({ data, status }: BurndownChartProps) {
  if (!data || !data.points.length) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6">
        <p className="text-textmuted text-sm">No sprint burndown data available.</p>
      </div>
    );
  }

  const { sprintName, totalEstimatedHours, totalSpentHours, velocityRatio, daysRemaining, points } = data;
  const totalDays = points.length - 1;
  const maxHours = totalEstimatedHours;

  // Ideal line points
  const idealPoints = points
    .map((p) => `${toSvgX(p.day, totalDays)},${toSvgY(p.ideal, maxHours)}`)
    .join(" ");

  // Actual line — only plot points where actual >= 0
  const actualPoints = points
    .filter((p) => p.actual >= 0)
    .map((p) => `${toSvgX(p.day, totalDays)},${toSvgY(p.actual, maxHours)}`)
    .join(" ");

  const velocityColor =
    velocityRatio >= 0.7 ? "#22c55e" : velocityRatio >= 0.4 ? "#f59e0b" : "#ef4444";

  // Y axis tick values
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
    hrs: Math.round(maxHours * frac),
    y: toSvgY(maxHours * frac, maxHours),
  }));

  // X axis: show every 2nd day label
  const xTicks = points.filter((p) => p.day % 2 === 0 || p.day === totalDays);

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">{sprintName}</h3>
          <p className="text-xs text-textmuted">{daysRemaining}d remaining</p>
        </div>
        <div className="flex items-center gap-4 text-right">
          <div>
            <div className="text-xs text-textmuted">Estimated</div>
            <div className="text-sm font-mono font-semibold text-textprimary">{totalEstimatedHours}h</div>
          </div>
          <div>
            <div className="text-xs text-textmuted">Spent</div>
            <div className="text-sm font-mono font-semibold text-textprimary">{totalSpentHours}h</div>
          </div>
          <div>
            <div className="text-xs text-textmuted">Velocity</div>
            <div className="text-sm font-mono font-semibold" style={{ color: velocityColor }}>
              {Math.round(velocityRatio * 100)}%
            </div>
          </div>
        </div>
      </div>

      {/* SVG Chart */}
      <div className="relative w-full overflow-hidden rounded-lg bg-background/60">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ height: H }}
          aria-label="Sprint burndown chart"
        >
          {/* Grid lines */}
          {yTicks.map((tick, yi) => (
            <g key={yi}>
              <line
                x1={PADDING.left}
                y1={tick.y}
                x2={W - PADDING.right}
                y2={tick.y}
                stroke="rgba(255,255,255,0.05)"
                strokeWidth={1}
              />
              <text
                x={PADDING.left - 6}
                y={tick.y + 4}
                textAnchor="end"
                fontSize={9}
                fill="rgba(148,163,184,0.8)"
              >
                {tick.hrs}h
              </text>
            </g>
          ))}

          {/* X axis labels */}
          {xTicks.map((p, xi) => (
            <text
              key={`x-${p.day}-${xi}`}
              x={toSvgX(p.day, totalDays)}
              y={H - 4}
              textAnchor="middle"
              fontSize={9}
              fill="rgba(148,163,184,0.7)"
            >
              {p.label}
            </text>
          ))}

          {/* Ideal line */}
          {idealPoints && (
            <polyline
              points={idealPoints}
              fill="none"
              stroke="rgba(148,163,184,0.4)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
          )}

          {/* Actual line */}
          {actualPoints && (
            <polyline
              points={actualPoints}
              fill="none"
              stroke="#2263f6"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Today marker */}
          {(() => {
            const todayIdx = points.filter((p) => p.actual >= 0).length - 1;
            const todayPt = points[todayIdx];
            if (!todayPt) return null;
            const cx = toSvgX(todayPt.day, totalDays);
            const cy = toSvgY(todayPt.actual, maxHours);
            return (
              <circle cx={cx} cy={cy} r={4} fill="#2263f6" stroke="var(--color-surface, #16202b)" strokeWidth={2} />
            );
          })()}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-[10px] text-textmuted">
        <span className="flex items-center gap-1">
          <span className="inline-block w-4 border-t border-dashed border-textmuted/40" />
          Ideal
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-4 border-t-2 border-pm" />
          Actual
        </span>
      </div>
    </div>
  );
}
