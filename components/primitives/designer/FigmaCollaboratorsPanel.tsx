"use client";

import type { PrimitiveStatus } from "@/types";

interface Collaborator {
  name: string;
  avatar: string;
  role: string;
  lastActive: string;
}

interface FigmaCollaboratorsPanelProps {
  data?: Collaborator[] | null;
  status?: PrimitiveStatus;
}

export function FigmaCollaboratorsPanel({ data, status }: FigmaCollaboratorsPanelProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-designer/20 bg-surface p-4 flex flex-col items-center justify-center text-center space-y-1">
        <span className="text-xl">👥</span>
        <h4 className="text-xs font-semibold text-textprimary">No Collaborators</h4>
        <p className="text-[10px] text-textmuted">Figma file is currently idle.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-designer/30">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-surface/50">
        <div className="flex items-center gap-1.5">
          <span className="text-sm">👥</span>
          <h4 className="text-xs font-semibold text-textprimary">Active Figma Collaborators</h4>
        </div>
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
      </div>

      {/* Collaborators List */}
      <div className="p-3 space-y-2.5 max-h-[200px] overflow-y-auto">
        {data.map((user, idx) => {
          const isOnline = user.lastActive.toLowerCase() === "active now";

          return (
            <div key={idx} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Avatar with status indicator */}
                <div className="relative shrink-0">
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-7 h-7 rounded-full bg-border"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://avatar.vercel.sh/${user.name}`;
                    }}
                  />
                  {isOnline && (
                    <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 border border-surface" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-textprimary truncate">{user.name}</p>
                  <p className="text-[10px] text-textmuted">{user.role}</p>
                </div>
              </div>

              <span className={`text-[10px] font-mono ${isOnline ? "text-emerald-400 font-medium" : "text-textmuted"}`}>
                {user.lastActive}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
