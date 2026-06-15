"use client";

import Link from "next/link";
import type { PrimitiveStatus } from "@/types";

interface ProjectItem {
  id: string;
  name: string;
  description: string | null;
  status: string;
  color: string;
  identifier: string;
  created_at: string;
  href?: string;
}

interface InAppProjectOverviewProps {
  data?: ProjectItem[] | null;
  status?: PrimitiveStatus;
}

export function InAppProjectOverview({ data, status }: InAppProjectOverviewProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-pm/20 bg-surface p-6 flex flex-col items-center justify-center text-center space-y-2">
        <span className="text-3xl">📁</span>
        <h3 className="text-sm font-semibold text-textprimary">No Projects Found</h3>
        <p className="text-xs text-textmuted max-w-[240px]">
          Create a project to start planning sprints and tracking epics.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-pm/30">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface/50">
        <div className="flex items-center gap-2">
          <span className="text-lg">📁</span>
          <h3 className="text-sm font-semibold text-textprimary">Workspace Projects</h3>
        </div>
        <span className="text-xs font-mono text-pm bg-pm/10 rounded px-2.5 py-0.5 font-medium">
          {data.length} Total
        </span>
      </div>

      {/* Grid of Projects */}
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto">
        {data.map((project) => {
          const statusColors: Record<string, string> = {
            active: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
            completed: "text-blue-400 bg-blue-500/10 border-blue-500/20",
            planning: "text-amber-400 bg-amber-500/10 border-amber-500/20",
          };
          const badgeClass = statusColors[project.status.toLowerCase()] || "text-textmuted bg-border/30 border-border/40";

          return (
            <Link
              key={project.id}
              href={project.href ?? "#"}
              className="flex flex-col justify-between p-4 rounded-lg border border-border/50 bg-background/40 hover:border-border transition-all group"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: project.color || "#3B82F6" }}
                    />
                    <h4 className="text-xs font-semibold text-textprimary truncate group-hover:text-pm transition-colors">
                      {project.name}
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-border/50 text-textprimary shrink-0">
                    {project.identifier}
                  </span>
                </div>
                <p className="text-[11px] text-textmuted line-clamp-2 h-8">
                  {project.description || "No description provided."}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-border/30 flex items-center justify-between">
                <span className={`text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border ${badgeClass}`}>
                  {project.status}
                </span>
                <span className="text-[10px] font-mono text-textmuted">
                  Created {new Date(project.created_at).toLocaleDateString()}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
