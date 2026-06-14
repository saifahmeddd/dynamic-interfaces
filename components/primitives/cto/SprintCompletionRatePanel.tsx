"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { SprintCompletionPoint, PrimitiveStatus } from "@/types";
import { TOKENS } from "@/lib/tokens";

interface SprintCompletionRatePanelProps {
  data?: SprintCompletionPoint[] | null;
  status?: PrimitiveStatus;
}

interface TooltipProps {
  active?: boolean;
  payload?: { value: number; payload: SprintCompletionPoint }[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-surface border border-border rounded-lg px-3 py-2 text-xs space-y-1 shadow-xl">
      <p className="text-textprimary font-medium">{label}</p>
      <p className="text-textmuted font-mono tabular-nums">{d.completed}/{d.committed} pts</p>
      <p className={`font-mono font-bold tabular-nums ${d.rate >= 80 ? "text-success" : d.rate >= 60 ? "text-warning" : "text-danger"}`}>
        {d.rate}% delivery
      </p>
    </div>
  );
}

function barFill(rate: number): string {
  if (rate >= 80) return TOKENS.success;
  if (rate >= 60) return TOKENS.warning;
  return TOKENS.danger;
}

export function SprintCompletionRatePanel({ data, status }: SprintCompletionRatePanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-44 rounded" />
            <Skeleton className="h-2.5 w-24 rounded" />
          </div>
          <div className="text-right space-y-1">
            <Skeleton className="h-7 w-14 rounded ml-auto" />
            <Skeleton className="h-2.5 w-14 rounded ml-auto" />
          </div>
        </div>
        <Skeleton className="w-full h-36 rounded-lg" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 h-full flex flex-col items-center justify-center gap-2">
        <p className="text-xs text-danger font-medium">Failed to load sprint data</p>
        <p className="text-[10px] text-textmuted">Check Linear connector</p>
      </div>
    );
  }

  const points = data ?? [];
  const avgRate = points.length
    ? Math.round(points.reduce((s, p) => s + p.rate, 0) / points.length)
    : 0;

  const trend = points.length >= 2
    ? points[points.length - 1].rate - points[points.length - 2].rate
    : 0;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Sprint Completion Rate</h3>
          <p className="text-[10px] text-textmuted mt-0.5">Last {points.length} sprints</p>
        </div>
        <div className="text-right">
          <div className="flex items-baseline gap-1">
            <span className={`text-xl font-mono font-bold tabular-nums ${avgRate >= 80 ? "text-success" : avgRate >= 60 ? "text-warning" : "text-danger"}`}>
              {avgRate}%
            </span>
            {trend !== 0 && (
              <span className={`text-[10px] font-mono tabular-nums ${trend > 0 ? "text-success" : "text-danger"}`}>
                {trend > 0 ? "↑" : "↓"}{Math.abs(trend)}%
              </span>
            )}
          </div>
          <p className="text-[9px] text-textmuted">avg rate</p>
        </div>
      </div>

      {points.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No cycle data available</p>
          <p className="text-[10px] text-textmuted/60">Connect Linear to see sprint history</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={140}>
          <BarChart
            data={points}
            barSize={20}
            margin={{ top: 8, right: 4, bottom: 0, left: -22 }}
          >
            <XAxis
              dataKey="sprint"
              tick={{ fill: TOKENS.textmuted, fontSize: 9, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: TOKENS.textmuted, fontSize: 9, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
            />
            <ReferenceLine
              y={80}
              stroke={TOKENS.textmuted}
              strokeDasharray="3 3"
              strokeOpacity={0.5}
              label={{ value: "80%", position: "right", fill: TOKENS.textmuted, fontSize: 9 }}
            />
            <Bar dataKey="rate" radius={[3, 3, 0, 0]} isAnimationActive>
              {points.map((entry, i) => (
                <Cell key={i} fill={barFill(entry.rate)} fillOpacity={0.85} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
