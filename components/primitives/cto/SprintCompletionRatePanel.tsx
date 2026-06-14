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
import type { SprintCompletionPoint, PrimitiveStatus } from "@/types";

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
      <p className="text-textmuted font-mono">{d.completed}/{d.committed} pts</p>
      <p className={`font-mono font-bold ${d.rate >= 80 ? "text-success" : d.rate >= 60 ? "text-warning" : "text-danger"}`}>
        {d.rate}% delivery
      </p>
    </div>
  );
}

function barFill(rate: number): string {
  if (rate >= 80) return "#10B981";
  if (rate >= 60) return "#F59E0B";
  return "#EF4444";
}

export function SprintCompletionRatePanel({ data }: SprintCompletionRatePanelProps) {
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
          <h3 className="text-sm font-semibold text-textprimary">Sprint Completion Rate</h3>
          <p className="text-[10px] text-textmuted mt-0.5">Last {points.length} sprints</p>
        </div>
        <div className="text-right">
          <div className="flex items-baseline gap-1">
            <span className={`text-xl font-mono font-bold ${avgRate >= 80 ? "text-success" : avgRate >= 60 ? "text-warning" : "text-danger"}`}>
              {avgRate}%
            </span>
            {trend !== 0 && (
              <span className={`text-[10px] font-mono ${trend > 0 ? "text-success" : "text-danger"}`}>
                {trend > 0 ? "↑" : "↓"}{Math.abs(trend)}%
              </span>
            )}
          </div>
          <p className="text-[9px] text-textmuted">avg rate</p>
        </div>
      </div>

      {points.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No cycle data. Connect Linear.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={140}>
          <BarChart
            data={points}
            barSize={20}
            margin={{ top: 8, right: 4, bottom: 0, left: -22 }}
          >
            <defs>
              <linearGradient id="ctoBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.4} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="sprint"
              tick={{ fill: "#6B7280", fontSize: 9, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: "#6B7280", fontSize: 9, fontFamily: "Geist Mono, monospace" }}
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
              stroke="#6B7280"
              strokeDasharray="3 3"
              strokeOpacity={0.5}
              label={{ value: "80%", position: "right", fill: "#6B7280", fontSize: 9 }}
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
