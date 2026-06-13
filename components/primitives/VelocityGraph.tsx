"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { VelocityDataPoint, PrimitiveStatus } from "@/types";

interface VelocityGraphProps {
  data?: VelocityDataPoint[];
  status: PrimitiveStatus;
}

function VelocityGraphSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-4 animate-pulse">
      <div className="h-4 w-28 bg-border rounded" />
      <div className="flex-1 flex items-end gap-2 pb-2">
        {[60, 80, 45, 90, 70, 55].map((h, i) => (
          <div
            key={i}
            className="flex-1 bg-border rounded-t"
            style={{ height: `${h}%` }}
          />
        ))}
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
      <p className="text-sm font-mono text-cto">{payload[0].value} pts</p>
    </div>
  );
}

export default function VelocityGraph({ data, status }: VelocityGraphProps) {
  if (status === "loading" || status === "empty") return <VelocityGraphSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Linear unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const avg = items.length
    ? Math.round(items.reduce((s, d) => s + d.points, 0) / items.length)
    : 0;

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Sprint Velocity
        </span>
        <div className="flex items-center gap-1">
          <span className="text-xs text-textmuted font-sans">avg</span>
          <span className="text-sm font-mono text-cto">{avg} pts</span>
        </div>
      </div>
      <div className="flex-1 p-4 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={items} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <XAxis
              dataKey="cycle"
              tick={{ fill: "#6B7280", fontSize: 11, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#6B7280", fontSize: 11, fontFamily: "Geist Mono, monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <Bar dataKey="points" radius={[4, 4, 0, 0]}>
              {items.map((entry, i) => (
                <Cell
                  key={i}
                  fill={i === items.length - 1 ? "#8B5CF6" : "rgba(139,92,246,0.4)"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
