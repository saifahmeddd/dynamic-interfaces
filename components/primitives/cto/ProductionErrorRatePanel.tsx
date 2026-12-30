"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { SentryIssue, PrimitiveStatus } from "@/types";
import { TOKENS } from "@/lib/tokens";

interface ProductionErrorRatePanelProps {
  data?: SentryIssue[] | null;
  status?: PrimitiveStatus;
}

const LEVEL_BADGE: Record<SentryIssue["level"], string> = {
  fatal: "bg-danger/20 text-danger border-danger/40",
  error: "bg-warning/15 text-warning border-warning/30",
  warning: "bg-border/30 text-textmuted border-border/40",
};

const LEVEL_DOT: Record<SentryIssue["level"], string> = {
  fatal: "bg-danger animate-pulse",
  error: "bg-warning",
  warning: "bg-textmuted",
};

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}

function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded-lg px-2.5 py-1.5 text-[11px] shadow-xl">
      <p className="text-textmuted font-mono">{label}</p>
      <p className="text-danger font-mono font-bold tabular-nums">{payload[0].value} events</p>
    </div>
  );
}

export function ProductionErrorRatePanel({ data, status }: ProductionErrorRatePanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-40 rounded" />
            <Skeleton className="h-2.5 w-24 rounded" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>
        <Skeleton className="w-full h-20 rounded-lg" />
        <div className="space-y-1.5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg border border-border/40 bg-background/60 px-2.5 py-2">
              <Skeleton className="w-1.5 h-1.5 rounded-full shrink-0" />
              <Skeleton className="h-4 w-10 rounded shrink-0" />
              <Skeleton className="h-3 flex-1 rounded" />
              <Skeleton className="h-2.5 w-10 rounded shrink-0" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 h-full flex flex-col items-center justify-center gap-2">
        <div className="w-8 h-8 rounded-full bg-danger/10 border border-danger/20 flex items-center justify-center">
          <span className="text-danger text-sm font-bold font-mono">!</span>
        </div>
        <p className="text-xs text-danger font-medium">Failed to load error rate</p>
        <p className="text-[11px] text-textmuted">Check Sentry connector</p>
      </div>
    );
  }

  const issues = data ?? [];
  const fatal = issues.filter((i) => i.level === "fatal").length;
  const errors = issues.filter((i) => i.level === "error").length;

  const hourBuckets = new Map<string, number>();
  issues.forEach((issue) => {
    const hour = new Date(issue.lastSeen);
    hour.setMinutes(0, 0, 0);
    const key = hour.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
    hourBuckets.set(key, (hourBuckets.get(key) ?? 0) + issue.count);
  });
  const chartData = Array.from(hourBuckets.entries())
    .slice(-8)
    .map(([time, count]) => ({ time, errors: count }));

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Production Error Rate</h3>
          <p className="text-[11px] text-textmuted mt-0.5">Sentry · last 8h</p>
        </div>
        <div className="flex items-center gap-2">
          {fatal > 0 && (
            <span className="flex items-center gap-1 text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30 tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-danger animate-pulse" />
              {fatal} fatal
            </span>
          )}
          {errors > 0 && (
            <span className="text-xs font-mono text-warning bg-warning/10 border border-warning/20 px-2 py-0.5 rounded-full tabular-nums">
              {errors} errors
            </span>
          )}
          {fatal === 0 && errors === 0 && issues.length === 0 && (
            <span className="text-xs font-mono bg-success/15 text-success px-2 py-0.5 rounded-full border border-success/30">
              Clean
            </span>
          )}
        </div>
      </div>

      {issues.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center border border-success/20">
            <span className="text-success text-sm font-bold">✓</span>
          </div>
          <p className="text-xs text-success font-medium">No production errors</p>
          <p className="text-[11px] text-textmuted">Connect Sentry to monitor errors</p>
        </div>
      ) : (
        <>
          {chartData.length > 1 && (
            <ResponsiveContainer width="100%" height={80}>
              <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: -22 }}>
                <defs>
                  <linearGradient id="errorAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={TOKENS.danger} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={TOKENS.danger} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="time"
                  tick={{ fill: TOKENS.textmuted, fontSize: 8, fontFamily: "Geist Mono, monospace" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="errors"
                  stroke={TOKENS.danger}
                  strokeWidth={1.5}
                  fill="url(#errorAreaGrad)"
                  isAnimationActive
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
                className="flex items-center gap-2 rounded-lg border border-border/50 bg-background/60 px-2.5 py-2 hover:border-danger/30 hover:bg-danger/5 transition-all group"
              >
                <span className={`shrink-0 w-1.5 h-1.5 rounded-full ${LEVEL_DOT[issue.level]}`} />
                <span className={`shrink-0 text-[10.5px] font-mono px-1.5 py-0.5 rounded border ${LEVEL_BADGE[issue.level]}`}>
                  {issue.level.toUpperCase()}
                </span>
                <span className="text-[11px] text-textprimary truncate flex-1 group-hover:text-danger/90 transition-colors">{issue.title}</span>
                <span className="shrink-0 text-[10.5px] font-mono text-textmuted tabular-nums">{timeAgo(issue.lastSeen)}</span>
                <span className="shrink-0 text-[10.5px] font-mono text-textmuted tabular-nums">{issue.count.toLocaleString()}×</span>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
