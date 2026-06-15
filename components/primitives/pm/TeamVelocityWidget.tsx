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
import type { VelocityPoint, PrimitiveStatus } from "@/types";

interface TeamVelocityWidgetProps {
  data?: VelocityPoint[] | null;
  status?: PrimitiveStatus;
}

export function TeamVelocityWidget({ data, status }: TeamVelocityWidgetProps) {
  const velocityData = data ?? [];

  if (velocityData.length === 0) {
    return (
      <div className="surface-card p-4">
        <p className="text-textmuted text-sm">No velocity data available.</p>
      </div>
    );
  }

  const avg =
    velocityData.reduce((s, p) => s + p.completed, 0) / velocityData.length;

  return (
    <div className="surface-card p-4">
      <div className="mb-4 flex items-center justify-between border-b border-border/80 pb-3">
        <h3 className="text-sm font-semibold tracking-[-0.01em] text-textprimary">
          Team Velocity
        </h3>
        <span className="text-[10px] uppercase tracking-[0.14em] text-textmuted/60">
          avg <span className="text-textprimary font-mono">{avg.toFixed(0)}</span> pts/sprint
        </span>
      </div>
      <ResponsiveContainer width="100%" height={140}>
        <BarChart data={velocityData} barSize={20}>
          <XAxis
            dataKey="sprintName"
            tick={{ fontSize: 10, fill: "#6B7280" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide />
          <Tooltip
            contentStyle={{
              backgroundColor: "#13131A",
              border: "1px solid #1E1E2E",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            labelStyle={{ color: "#F8F8FF" }}
          />
          <Bar dataKey="completed" radius={[4, 4, 0, 0]}>
            {velocityData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={
                  entry.completed >= entry.planned
                    ? "#10B981"
                    : entry.completed >= entry.planned * 0.7
                    ? "#3B82F6"
                    : "#F59E0B"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
