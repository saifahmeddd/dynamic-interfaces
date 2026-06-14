"use client";

import type { ProjectHealth, PrimitiveStatus } from "@/types";

interface ProjectHealthCardProps {
  data?: ProjectHealth[] | null;
  status?: PrimitiveStatus;
}

const STATUS_BADGE: Record<ProjectHealth["status"], string> = {
  on_track: "bg-success/15 text-success border-success/30",
  at_risk: "bg-warning/15 text-warning border-warning/30",
  off_track: "bg-danger/15 text-danger border-danger/30",
  completed: "bg-border/30 text-textmuted border-border/40",
};

const STATUS_LABEL: Record<ProjectHealth["status"], string> = {
  on_track: "On Track",
  at_risk: "At Risk",
  off_track: "Off Track",
  completed: "Done",
};

const STATUS_DOT: Record<ProjectHealth["status"], string> = {
  on_track: "bg-success",
  at_risk: "bg-warning animate-pulse",
  off_track: "bg-danger animate-pulse",
  completed: "bg-border",
};

const BAR_COLOR: Record<ProjectHealth["status"], string> = {
  on_track: "bg-success",
  at_risk: "bg-warning",
  off_track: "bg-danger",
  completed: "bg-border",
};

const STATUS_ORDER: Record<ProjectHealth["status"], number> = {
  off_track: 0, at_risk: 1, on_track: 2, completed: 3,
};

function ownerInitials(name: string): string {
  const parts = name.split(/[\s._-]/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function ProjectHealthCard({ data }: ProjectHealthCardProps) {
  const projects = (data ?? []).slice().sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
  );
  const offTrack = projects.filter((p) => p.status === "off_track" || p.status === "at_risk").length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary">Project Health</h3>
          {offTrack > 0 && (
            <p className="text-[10px] text-warning mt-0.5">{offTrack} need attention</p>
          )}
        </div>
        {offTrack > 0 ? (
          <span className="text-xs font-mono bg-warning/15 text-warning px-2 py-0.5 rounded-full border border-warning/30">
            {offTrack} issues
          </span>
        ) : projects.length > 0 ? (
          <span className="text-xs font-mono bg-success/15 text-success px-2 py-0.5 rounded-full border border-success/30">
            Healthy
          </span>
        ) : null}
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <p className="text-xs text-textmuted">No projects found</p>
          <p className="text-[10px] text-textmuted/60">Connect Linear to see project health</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {projects.map((project) => (
            <div key={project.id} className="space-y-1.5 rounded-lg border border-border/50 bg-background/60 p-2.5">
              <div className="flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT[project.status]}`} />
                <span className="text-xs text-textprimary flex-1 truncate font-medium">{project.name}</span>
                <span className={`shrink-0 text-[9px] font-mono px-1.5 py-0.5 rounded border ${STATUS_BADGE[project.status]}`}>
                  {STATUS_LABEL[project.status]}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-border/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${BAR_COLOR[project.status]}`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
                <span className="text-[9px] font-mono text-textmuted w-8 text-right shrink-0">{project.progress}%</span>
              </div>

              <div className="flex items-center gap-2 text-[9px] text-textmuted">
                <div className="w-4 h-4 rounded-full bg-cto/15 border border-cto/25 flex items-center justify-center shrink-0">
                  <span className="text-[7px] font-mono font-bold text-cto">{ownerInitials(project.owner)}</span>
                </div>
                <span className="truncate">{project.owner}</span>
                <span className="ml-auto font-mono shrink-0">due {project.targetDate}</span>
                {project.openIssues > 0 && (
                  <span className="font-mono text-warning shrink-0">{project.openIssues} open</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
