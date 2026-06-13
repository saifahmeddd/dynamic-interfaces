"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { SentryIssue, PrimitiveStatus } from "@/types";

interface ProductionErrorRatePanelProps {
  data?: SentryIssue[] | null;
  status?: PrimitiveStatus;
}

const LEVEL_STYLE: Record<SentryIssue["level"], string> = {
  fatal: "bg-danger/20 text-danger border-danger/30",
  error: "bg-warning/10 text-warning border-warning/20",
  warning: "bg-border/30 text-textmuted border-border/30",
};

export function ProductionErrorRatePanel({ data }: ProductionErrorRatePanelProps) {
  const issues = data ?? [];
  const fatal = issues.filter((i) => i.level === "fatal").length;
  const errors = issues.filter((i) => i.level === "error").length;

  // Derive a simple timeline from lastSeen timestamps for the chart
  const hourBuckets = new Map<string, number>();
  issues.forEach((issue) => {
    const hour = new Date(issue.lastSeen);
    hour.setMinutes(0, 0, 0);
    const key = hour.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
    hourBuckets.set(key, (hourBuckets.get(key) ?? 0) + issue.count);
  });
  const chartData = Array.from(hourBuckets.entries())
    .slice(-8)
    .map(([time, errors]) => ({ time, errors }));

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Production Error Rate</h3>
        <div className="flex items-center gap-2">
          {fatal > 0 && (
            <span className="text-xs bg-danger/10 text-danger rounded-full px-2 py-0.5">
              {fatal} fatal
            </span>
          )}
          <span className="text-xs text-textmuted font-mono">{issues.length} issues</span>
        </div>
      </div>

      {issues.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">Connect Sentry to see error rates.</p>
        </div>
      ) : (
        <>
          {chartData.length > 1 && (
            <ResponsiveContainer width="100%" height={80}>
              <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: -20 }}>
                <XAxis
                  dataKey="time"
                  tick={{ fill: "#6B7280", fontSize: 9, fontFamily: "Geist Mono, monospace" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide />
                <Tooltip
                  contentStyle={{ backgroundColor: "#13131A", border: "1px solid #1E1E2E", borderRadius: "8px", fontSize: "11px" }}
                  labelStyle={{ color: "#F8F8FF" }}
                />
                <Area
                  type="monotone"
                  dataKey="errors"
                  stroke="#EF4444"
                  fill="rgba(239,68,68,0.1)"
                  strokeWidth={1.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}

          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {issues.slice(0, 6).map((issue) => (
              <a
                key={issue.id}
                href={issue.url ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg border border-border bg-background/40 p-2 hover:border-danger/30 transition-colors"
              >
                <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${LEVEL_STYLE[issue.level]}`}>
                  {issue.level}
                </span>
                <span className="text-xs text-textprimary truncate flex-1">{issue.title}</span>
                <span className="text-[10px] font-mono text-textmuted shrink-0">{issue.count.toLocaleString()}</span>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
