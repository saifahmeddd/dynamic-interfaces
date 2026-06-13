"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import type { SprintCompletionDataPoint, PrimitiveStatus } from "@/types";

interface SprintCompletionRateProps {
  data?: SprintCompletionDataPoint[];
  status: PrimitiveStatus;
}

function SprintCompletionSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-4 animate-pulse">
      <div className="h-4 w-36 bg-border rounded" />
      <div className="flex-1 flex items-end gap-2 pb-2">
        {[82, 91, 74, 88, 95, 78].map((h, i) => (
          <div key={i} className="flex-1 bg-border rounded-t" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { payload: SprintCompletionDataPoint }[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-surface border border-border rounded px-3 py-2 flex flex-col gap-1">
      <p className="text-xs text-textmuted font-sans">{label}</p>
      <p className="text-xs font-mono text-textprimary">{d.completed}/{d.committed} pts</p>
      <p className="text-sm font-mono text-cto">{d.completionRate}% complete</p>
    </div>
  );
}

export default function SprintCompletionRate({ data, status }: SprintCompletionRateProps) {
  if (status === "loading" || status === "empty") return <SprintCompletionSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Linear unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const avg = items.length
    ? Math.round(items.reduce((s, d) => s + d.completionRate, 0) / items.length)
    : 0;

  const chartData = items.map((d) => ({ ...d, rate: d.completionRate }));

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Sprint Completion
        </span>
        <div className="flex items-center gap-1">
          <span className="text-xs text-textmuted font-sans">avg</span>
          <span className={`text-sm font-mono ${avg >= 80 ? "text-success" : avg >= 60 ? "text-warning" : "text-danger"}`}>
            {avg}%
          </span>
        </div>
      </div>
      <div className="flex-1 p-4 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <XAxis
              dataKey="sprint"
              tick={{ fill: "#6B7280", fontSize: 11, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: "#6B7280", fontSize: 11, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <ReferenceLine y={80} stroke="#1E1E2E" strokeDasharray="4 4" />
            <Bar dataKey="rate" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell
                  key={i}
                  fill={
                    entry.completionRate >= 80
                      ? i === chartData.length - 1 ? "#8B5CF6" : "rgba(139,92,246,0.45)"
                      : entry.completionRate >= 60
                      ? "rgba(245,158,11,0.6)"
                      : "rgba(239,68,68,0.6)"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
