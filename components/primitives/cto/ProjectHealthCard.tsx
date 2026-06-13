"use client";

import type { ProjectHealth, PrimitiveStatus } from "@/types";

interface ProjectHealthCardProps {
  data?: ProjectHealth[] | null;
  status?: PrimitiveStatus;
}

const STATUS_STYLE: Record<ProjectHealth["status"], string> = {
  on_track: "bg-success/10 text-success border-success/20",
  at_risk: "bg-warning/10 text-warning border-warning/20",
  off_track: "bg-danger/10 text-danger border-danger/20",
  completed: "bg-border/30 text-textmuted border-border/30",
};

const STATUS_LABEL: Record<ProjectHealth["status"], string> = {
  on_track: "On Track",
  at_risk: "At Risk",
  off_track: "Off Track",
  completed: "Done",
};

const BAR_COLOR: Record<ProjectHealth["status"], string> = {
  on_track: "bg-success",
  at_risk: "bg-warning",
  off_track: "bg-danger",
  completed: "bg-border",
};

export function ProjectHealthCard({ data }: ProjectHealthCardProps) {
  const projects = data ?? [];
  const offTrack = projects.filter((p) => p.status === "off_track" || p.status === "at_risk").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Project Health</h3>
        {offTrack > 0 && (
          <span className="text-xs bg-warning/10 text-warning rounded-full px-2 py-0.5">
            {offTrack} need attention
          </span>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-textmuted text-sm">No projects found. Connect Linear.</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {projects.map((project) => (
            <div key={project.id} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs text-textprimary flex-1 truncate">{project.name}</span>
                <span className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${STATUS_STYLE[project.status]}`}>
                  {STATUS_LABEL[project.status]}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${BAR_COLOR[project.status]}`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-textmuted w-8 text-right">{project.progress}%</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-textmuted">
                <span>{project.owner}</span>
                <span className="ml-auto">due {project.targetDate}</span>
                {project.openIssues > 0 && (
                  <span className="font-mono">{project.openIssues} issues</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
