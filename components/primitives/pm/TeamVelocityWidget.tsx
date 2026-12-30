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
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-textmuted text-sm">No velocity data available.</p>
      </div>
    );
  }

  const avg =
    velocityData.reduce((s, p) => s + p.completed, 0) / velocityData.length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-textprimary">
          Team Velocity
        </h3>
        <span className="text-xs text-textmuted">
          avg <span className="text-textprimary font-mono">{avg.toFixed(0)}</span> pts/sprint
        </span>
      </div>
      <ResponsiveContainer width="100%" height={140}>
        <BarChart data={velocityData} barSize={20}>
          <XAxis
            dataKey="sprintName"
            tick={{ fontSize: 10, fill: "var(--textmuted)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            labelStyle={{ color: "var(--textprimary)" }}
          />
          <Bar dataKey="completed" radius={[4, 4, 0, 0]}>
            {velocityData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={
                  entry.completed >= entry.planned
                    ? "var(--success)"
                    : entry.completed >= entry.planned * 0.7
                    ? "var(--pm)"
                    : "var(--warning)"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
