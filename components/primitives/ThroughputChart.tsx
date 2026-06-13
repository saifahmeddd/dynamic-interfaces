"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { ThroughputDataPoint, PrimitiveStatus } from "@/types";

interface ThroughputChartProps {
  data?: ThroughputDataPoint[];
  status: PrimitiveStatus;
}

function ThroughputChartSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-4 animate-pulse">
      <div className="h-4 w-28 bg-border rounded" />
      <div className="flex-1 relative overflow-hidden">
        <div className="absolute bottom-0 left-0 right-0 h-3/4 bg-border/30 rounded" />
      </div>
    </div>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded px-3 py-2">
      <p className="text-xs text-textmuted font-sans">{label}</p>
      <p className="text-sm font-mono text-cto">{payload[0].value} merged</p>
    </div>
  );
}

export default function ThroughputChart({ data, status }: ThroughputChartProps) {
  if (status === "loading" || status === "empty") return <ThroughputChartSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">GitHub unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const total = items.reduce((s, d) => s + d.merged, 0);
  const avg = items.length ? Math.round(total / items.length) : 0;

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          PR Throughput
        </span>
        <div className="flex items-center gap-1">
          <span className="text-xs text-textmuted font-sans">avg</span>
          <span className="text-sm font-mono text-cto">{avg}/wk</span>
        </div>
      </div>
      <div className="flex-1 p-4 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={items} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="throughputGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="week"
              tick={{ fill: "#6B7280", fontSize: 11, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#6B7280", fontSize: 11, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="merged"
              stroke="#8B5CF6"
              strokeWidth={2}
              fill="url(#throughputGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
