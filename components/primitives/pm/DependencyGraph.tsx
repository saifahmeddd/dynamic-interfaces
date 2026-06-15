"use client";

import type { ClickUpTask, PrimitiveStatus } from "@/types";

interface DependencyGraphProps {
  data?: ClickUpTask[] | null;
  status?: PrimitiveStatus;
}

export function DependencyGraph({ data, status }: DependencyGraphProps) {
  const blockers = data ?? [];

  return (
    <div className="surface-card h-full p-4">
      <div className="mb-4 flex items-center justify-between border-b border-border/80 pb-3">
        <h3 className="text-sm font-semibold tracking-[-0.01em] text-textprimary">Blockers</h3>
        {blockers.length > 0 && (
          <span className="text-xs bg-danger/10 text-danger rounded-full px-2 py-0.5">
            {blockers.length} blocked
          </span>
        )}
      </div>

      {blockers.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-32 gap-2">
          <span className="text-2xl">✓</span>
          <span className="text-xs text-success">No active blockers</span>
        </div>
      ) : (
        <div className="space-y-2">
          {blockers.slice(0, 8).map((task) => (
            <a
              key={task.id}
              href={task.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 rounded-lg bg-danger/5 border border-danger/20 p-2.5 hover:border-danger/40 transition-colors"
            >
              <span className="text-danger mt-0.5 shrink-0">⊗</span>
              <div className="min-w-0">
                <p className="text-xs text-textprimary truncate">{task.name}</p>
                <p className="text-[10px] text-textmuted mt-0.5">
                  {task.listName}
                </p>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
