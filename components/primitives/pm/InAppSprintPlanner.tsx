"use client";

import Link from "next/link";
import type { PrimitiveStatus } from "@/types";

interface SprintItem {
  id: string;
  name: string;
  goal: string | null;
  start_date: string;
  end_date: string;
  status: string;
  href?: string;
}

interface InAppSprintPlannerProps {
  data?: SprintItem[] | null;
  status?: PrimitiveStatus;
}

export function InAppSprintPlanner({ data, status }: InAppSprintPlannerProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-pm/20 bg-surface p-6 flex flex-col items-center justify-center text-center space-y-2">
        <span className="text-3xl">📅</span>
        <h3 className="text-sm font-semibold text-textprimary">No Sprints Configured</h3>
        <p className="text-xs text-textmuted max-w-[240px]">
          Create a sprint to start assigning tasks and tracking velocity.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-pm/30">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface/50">
        <div className="flex items-center gap-2">
          <span className="text-lg">📅</span>
          <h3 className="text-sm font-semibold text-textprimary">Workspace Sprint Cycles</h3>
        </div>
        <span className="text-xs font-mono text-pm bg-pm/10 rounded px-2.5 py-0.5 font-medium">
          {data.length} Cycles
        </span>
      </div>

      {/* Sprints List */}
      <div className="divide-y divide-border/40 max-h-[350px] overflow-y-auto">
        {data.map((sprint) => {
          const statusColors: Record<string, string> = {
            active: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
            completed: "text-textmuted bg-border/20 border-border/30",
            planning: "text-amber-400 bg-amber-500/10 border-amber-500/20",
          };
          const badgeClass = statusColors[sprint.status.toLowerCase()] || "text-textmuted bg-border/30 border-border/40";

          return (
            <Link
              key={sprint.id}
              href={sprint.href ?? "#"}
              className="block p-4 hover:bg-border/5 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2.5">
                  <h4 className="text-xs font-semibold text-textprimary">
                    {sprint.name}
                  </h4>
                  <span className={`text-[9px] font-medium uppercase tracking-wider px-2 py-0.5 rounded border ${badgeClass}`}>
                    {sprint.status}
                  </span>
                </div>
                <p className="text-[11px] text-textmuted leading-relaxed">
                  {sprint.goal || "No sprint goal defined."}
                </p>
              </div>

              {/* Date & Action */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <p className="text-[10px] text-textmuted">Duration</p>
                  <p className="text-[10px] font-mono text-textprimary font-semibold">
                    {new Date(sprint.start_date).toLocaleDateString()} - {new Date(sprint.end_date).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
