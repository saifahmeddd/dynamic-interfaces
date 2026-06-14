"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import type { BurndownDataPoint, PrimitiveStatus } from "@/types";

interface BurndownChartProps {
  data?: BurndownDataPoint[];
  status: PrimitiveStatus;
}

function BurndownChartSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-4 animate-pulse">
      <div className="h-4 w-28 bg-border rounded" />
      <div className="flex-1 relative">
        <div className="absolute inset-0 flex items-end">
          <svg className="w-full h-3/4 opacity-20" viewBox="0 0 200 80" preserveAspectRatio="none">
            <polyline points="0,0 50,20 100,45 150,60 200,75" fill="none" stroke="#1E1E2E" strokeWidth="2" />
          </svg>
        </div>
      </div>
    </div>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { value: number; name: string; color: string }[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded px-3 py-2 flex flex-col gap-1">
      <p className="text-xs text-textmuted font-sans">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="text-xs font-mono" style={{ color: p.color }}>
          {p.name === "remaining" ? "Remaining" : "Ideal"}: {p.value} pts
        </p>
      ))}
    </div>
  );
}

export default function BurndownChart({ data, status }: BurndownChartProps) {
  if (status === "loading" || status === "empty") return <BurndownChartSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Linear unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const last = items[items.length - 1];
  const behindIdeal = last ? last.remaining - last.ideal : 0;

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Sprint Burndown
        </span>
        {behindIdeal > 0 ? (
          <span className="text-xs font-mono text-warning">+{behindIdeal} pts behind</span>
        ) : (
          <span className="text-xs font-mono text-success">On track</span>
        )}
      </div>
      <div className="flex-1 p-4 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={items} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <XAxis
              dataKey="day"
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
            <ReferenceLine y={0} stroke="#1E1E2E" />
            <Line
              type="monotone"
              dataKey="ideal"
              stroke="#1E1E2E"
              strokeWidth={1}
              strokeDasharray="4 4"
              dot={false}
              name="ideal"
            />
            <Line
              type="monotone"
              dataKey="remaining"
              stroke="#8B5CF6"
              strokeWidth={2}
              dot={false}
              name="remaining"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
