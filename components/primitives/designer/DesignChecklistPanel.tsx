"use client";

import type { PrimitiveStatus } from "@/types";

interface ChecklistItem {
  label: string;
  completed: boolean;
  author?: string;
  fileName?: string;
}

interface DesignChecklistPanelProps {
  data?: ChecklistItem[] | null;
  status?: PrimitiveStatus;
}

export function DesignChecklistPanel({
  data,
  status,
}: DesignChecklistPanelProps) {
  const items = data ?? [];
  const completed = items.filter((i) => i.completed).length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">
          Design Checklist
        </h3>
        <span className="text-xs text-textmuted">
          {completed}/{items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="py-4 text-center">
          <span className="text-success text-lg">✓</span>
          <p className="text-xs text-textmuted mt-1">All clear!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item, i) => (
            <div
              key={i}
              className={`flex items-start gap-2 rounded-lg p-2 ${
                item.completed ? "opacity-50" : ""
              }`}
            >
              <div
                className={`mt-0.5 w-4 h-4 rounded shrink-0 border flex items-center justify-center ${
                  item.completed
                    ? "bg-success border-success"
                    : "border-border bg-transparent"
                }`}
              >
                {item.completed && (
                  <span className="text-white text-[10px]">✓</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={`text-xs ${
                    item.completed
                      ? "line-through text-textmuted"
                      : "text-textprimary"
                  }`}
                >
                  {item.label}
                </p>
                {item.fileName && (
                  <p className="text-[10px] text-textmuted mt-0.5">
                    {item.fileName}
                    {item.author && ` · ${item.author}`}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
