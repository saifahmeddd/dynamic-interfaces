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

interface CustomTooltipProps {
  active?: boolean;
  payload?: { value: number; payload: SprintCompletionPoint }[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-surface border border-border rounded px-3 py-2 text-xs space-y-1">
      <p className="text-textprimary font-medium">{label}</p>
      <p className="text-textmuted font-mono">{d.completed}/{d.committed} pts</p>
      <p className={`font-mono font-bold ${d.rate >= 80 ? "text-success" : d.rate >= 60 ? "text-warning" : "text-danger"}`}>
        {d.rate}%
      </p>
    </div>
  );
}

export function SprintCompletionRatePanel({ data }: SprintCompletionRatePanelProps) {
  const points = data ?? [];
  const avgRate = points.length
    ? Math.round(points.reduce((s, p) => s + p.rate, 0) / points.length)
    : 0;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Sprint Completion Rate</h3>
        <div className="flex items-center gap-1">
          <span className="text-xs text-textmuted">avg</span>
          <span className={`text-sm font-mono font-bold ${avgRate >= 80 ? "text-success" : avgRate >= 60 ? "text-warning" : "text-danger"}`}>
            {avgRate}%
          </span>
        </div>
      </div>

      {points.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No cycle data. Connect Linear.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={140}>
          <BarChart data={points} barSize={24} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <XAxis
              dataKey="sprint"
              tick={{ fill: "#6B7280", fontSize: 10, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: "#6B7280", fontSize: 10, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <ReferenceLine y={80} stroke="#6B7280" strokeDasharray="3 3" />
            <Bar dataKey="rate" radius={[4, 4, 0, 0]}>
              {points.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.rate >= 80 ? "#10B981" : entry.rate >= 60 ? "#F59E0B" : "#EF4444"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
