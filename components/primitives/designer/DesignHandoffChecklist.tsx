"use client";

import type { PrimitiveStatus } from "@/types";

interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

interface DesignHandoffChecklistProps {
  data?: ChecklistItem[] | null;
  status?: PrimitiveStatus;
}

export function DesignHandoffChecklist({ data, status }: DesignHandoffChecklistProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-designer/20 bg-surface p-5 text-center">
        <p className="text-sm font-semibold text-textprimary">No handoff checklist</p>
        <p className="mt-1 text-xs text-textmuted">Pending review items will be listed when available.</p>
      </div>
    );
  }

  const completed = data.filter((item) => item.completed).length;
  const percent = Math.round((completed / data.length) * 100);

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <div className="border-b border-border bg-surface/50 px-4 py-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-textprimary">Design Handoff Checklist</h3>
          <span className="text-[10px] font-mono text-designer">{percent}% done</span>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div className="h-2 overflow-hidden rounded-full bg-border/50">
          <div className="h-full rounded-full bg-designer transition-all duration-500" style={{ width: `${percent}%` }} />
        </div>
        <div className="space-y-2">
          {data.map((item) => (
            <div key={item.id} className="flex items-start gap-3 rounded-lg border border-border/30 bg-background/20 px-3 py-2">
              <div className={`mt-0.5 h-4 w-4 rounded-full border ${item.completed ? "border-emerald-400 bg-emerald-400/20" : "border-border bg-transparent"}`} />
              <p className={`text-xs ${item.completed ? "text-textmuted line-through" : "text-textprimary"}`}>{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
