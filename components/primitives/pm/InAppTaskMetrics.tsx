"use client";

import type { PrimitiveStatus } from "@/types";
import { ChartColumnIncreasing } from "lucide-react";

interface TaskItem {
  id: string;
  status: string;
  priority: string;
  estimate_points: number | string | null;
}

interface InAppTaskMetricsProps {
  data?: TaskItem[] | null;
  status?: PrimitiveStatus;
}

export function InAppTaskMetrics({ data, status }: InAppTaskMetricsProps) {
  if (!data || data.length === 0) {
    return (
      <div className="surface-card flex flex-col items-center justify-center space-y-2 border-pm/20 p-6 text-center">
        <ChartColumnIncreasing className="h-8 w-8 text-textmuted" />
        <h3 className="text-sm font-semibold tracking-[-0.01em] text-textprimary">No Task Data</h3>
        <p className="text-xs text-textmuted max-w-60">
          Create and assign tasks in your projects to populate metrics.
        </p>
      </div>
    );
  }

  // Aggregate stats
  const totalTasks = data.length;
  const statusCounts: Record<string, number> = {};
  const priorityCounts: Record<string, number> = {};
  let totalPoints = 0;

  for (const task of data) {
    const s = task.status.toLowerCase();
    statusCounts[s] = (statusCounts[s] ?? 0) + 1;

    const p = task.priority.toLowerCase();
    priorityCounts[p] = (priorityCounts[p] ?? 0) + 1;

    if (task.estimate_points) {
      totalPoints += Number(task.estimate_points);
    }
  }

  const inProgress = statusCounts["in_progress"] ?? 0;
  const completed = statusCounts["done"] ?? 0;
  const blocked = statusCounts["blocked"] ?? 0;
  const backlog = statusCounts["backlog"] ?? 0;
  const todo = statusCounts["todo"] ?? 0;

  const completionRate = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0;

  return (
    <div className="surface-card overflow-hidden transition-all duration-200 hover:border-pm/30">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/80 bg-surface/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <ChartColumnIncreasing className="h-4 w-4 text-textmuted" />
          <h3 className="text-sm font-semibold tracking-[-0.01em] text-textprimary">Task Metrics & Delivery</h3>
        </div>
        <span className="text-xs font-mono text-pm bg-pm/10 rounded px-2.5 py-0.5 font-medium">
          {totalPoints} Story Points
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* Main stats grid */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="p-2.5 rounded-lg border border-border/30 bg-background/20">
            <p className="text-xs text-textmuted">Total</p>
            <p className="text-lg font-bold text-textprimary">{totalTasks}</p>
          </div>
          <div className="p-2.5 rounded-lg border border-border/30 bg-background/20">
            <p className="text-xs text-textmuted">Done</p>
            <p className="text-lg font-bold text-success">{completed}</p>
          </div>
          <div className="p-2.5 rounded-lg border border-border/30 bg-background/20">
            <p className="text-xs text-textmuted">In Dev</p>
            <p className="text-lg font-bold text-textprimary">{inProgress}</p>
          </div>
          <div className="p-2.5 rounded-lg border border-border/30 bg-background/20">
            <p className="text-xs text-textmuted">Blocked</p>
            <p className="text-lg font-bold text-danger">{blocked}</p>
          </div>
        </div>

        {/* Completion rate bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-textmuted">
            <span>Sprint Completion Rate</span>
            <span className="font-semibold text-textprimary">{completionRate}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-border/40 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>

        {/* Statuses and priorities breakdown side-by-side */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border/30">
          <div className="space-y-2">
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-textmuted">Tasks by Status</h4>
            <div className="space-y-1.5 text-xs text-textprimary font-mono">
              <div className="flex items-center justify-between">
                <span className="text-textmuted">Backlog</span>
                <span>{backlog}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textmuted">To Do</span>
                <span>{todo}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textmuted">In Progress</span>
                <span className="text-textprimary">{inProgress}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textmuted">Done</span>
                <span className="text-success">{completed}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-textmuted">Tasks by Priority</h4>
            <div className="space-y-1.5 text-xs text-textprimary font-mono">
              <div className="flex items-center justify-between">
                <span className="text-textmuted">Urgent</span>
                <span className="text-danger font-bold">{priorityCounts["urgent"] ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textmuted">High</span>
                <span className="text-warning">{priorityCounts["high"] ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textmuted">Medium</span>
                <span className="text-pm">{priorityCounts["medium"] ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-textmuted">Low</span>
                <span>{priorityCounts["low"] ?? 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
