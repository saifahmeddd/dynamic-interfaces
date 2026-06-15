"use client";

import Link from "next/link";
import type { PrimitiveStatus } from "@/types";

interface EpicItem {
  id: string;
  title: string;
  description: string | null;
  status: string;
  color: string;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  href?: string;
}

interface InAppEpicTrackerProps {
  data?: EpicItem[] | null;
  status?: PrimitiveStatus;
}

export function InAppEpicTracker({ data, status }: InAppEpicTrackerProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-pm/20 bg-surface p-6 flex flex-col items-center justify-center text-center space-y-2">
        <span className="text-3xl">🎯</span>
        <h3 className="text-sm font-semibold text-textprimary">No Epics Tracking</h3>
        <p className="text-xs text-textmuted max-w-[240px]">
          Create epics to group features and track high-level roadmap execution.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-pm/30">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface/50">
        <div className="flex items-center gap-2">
          <span className="text-lg">🎯</span>
          <h3 className="text-sm font-semibold text-textprimary">Epic Progress Tracker</h3>
        </div>
        <span className="text-xs font-mono text-pm bg-pm/10 rounded px-2.5 py-0.5 font-medium">
          {data.length} Epics
        </span>
      </div>

      {/* Epics List */}
      <div className="p-4 space-y-4 max-h-[350px] overflow-y-auto">
        {data.map((epic) => {
          const statusColors: Record<string, string> = {
            done: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
            in_progress: "text-pm bg-pm/10 border-pm/20",
            backlog: "text-textmuted bg-border/30 border-border/40",
          };
          const badgeClass = statusColors[epic.status.toLowerCase()] || "text-textmuted bg-border/30 border-border/40";

          return (
            <Link
              key={epic.id}
              href={epic.href ?? "#"}
              className="block p-4 rounded-lg border border-border/40 bg-background/25 space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded shrink-0"
                      style={{ backgroundColor: epic.color || "#8B5CF6" }}
                    />
                    <h4 className="text-xs font-semibold text-textprimary line-clamp-1">
                      {epic.title}
                    </h4>
                  </div>
                  <p className="text-[11px] text-textmuted line-clamp-1">
                    {epic.description || "No description provided."}
                  </p>
                </div>
                <span className={`text-[9px] font-medium uppercase tracking-wider px-2 py-0.5 rounded border ${badgeClass} shrink-0`}>
                  {epic.status}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-textmuted font-mono">
                  <span>Progress</span>
                  <span className="font-semibold text-textprimary">{epic.progress}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-border/30 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${epic.progress}%`,
                      backgroundColor: epic.color || "#8B5CF6",
                    }}
                  />
                </div>
              </div>

              {/* Date Footer */}
              {(epic.start_date || epic.due_date) && (
                <div className="flex items-center gap-2 text-[10px] text-textmuted pt-1">
                  <span>📅</span>
                  <span>
                    {epic.start_date ? new Date(epic.start_date).toLocaleDateString() : "TBD"}
                    {" — "}
                    {epic.due_date ? new Date(epic.due_date).toLocaleDateString() : "TBD"}
                  </span>
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
