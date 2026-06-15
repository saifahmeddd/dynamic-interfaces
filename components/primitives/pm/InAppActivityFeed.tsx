"use client";

import Link from "next/link";
import type { PrimitiveStatus } from "@/types";

interface ActivityItem {
  id: string;
  action: string;
  old_value: any;
  new_value: any;
  created_at: string;
  tasks: {
    title: string;
  };
  href?: string;
}

interface InAppActivityFeedProps {
  data?: ActivityItem[] | null;
  status?: PrimitiveStatus;
}

export function InAppActivityFeed({ data, status }: InAppActivityFeedProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-pm/20 bg-surface p-6 flex flex-col items-center justify-center text-center space-y-2">
        <span className="text-3xl">🔔</span>
        <h3 className="text-sm font-semibold text-textprimary">No Recent Activities</h3>
        <p className="text-xs text-textmuted max-w-[240px]">
          Make modifications to tasks to see the chronological audit feed update.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden transition-all duration-200 hover:border-pm/30">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface/50">
        <div className="flex items-center gap-2">
          <span className="text-lg">🔔</span>
          <h3 className="text-sm font-semibold text-textprimary">Recent Workspace Updates</h3>
        </div>
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
      </div>

      {/* Feed list */}
      <div className="divide-y divide-border/30 max-h-[350px] overflow-y-auto">
        {data.map((item) => {
          const actionDetails = () => {
            const oldVal = item.old_value ? String(item.old_value) : "";
            const newVal = item.new_value ? String(item.new_value) : "";

            switch (item.action) {
              case "status_changed":
                return (
                  <span>
                    changed status of <strong className="text-textprimary font-medium">{item.tasks?.title || "Task"}</strong> from{" "}
                    <span className="line-through text-textmuted">{oldVal}</span> to{" "}
                    <span className="text-pm font-semibold">{newVal}</span>
                  </span>
                );
              case "priority_changed":
                return (
                  <span>
                    updated priority of <strong className="text-textprimary font-medium">{item.tasks?.title || "Task"}</strong> to{" "}
                    <span className="text-warning font-semibold">{newVal}</span>
                  </span>
                );
              case "assigned":
                return (
                  <span>
                    assigned <strong className="text-textprimary font-medium">{item.tasks?.title || "Task"}</strong> to{" "}
                    <span className="text-textprimary font-semibold">{newVal || "unassigned"}</span>
                  </span>
                );
              default:
                return (
                  <span>
                    updated <strong className="text-textprimary font-medium">{item.tasks?.title || "Task"}</strong> (action: {item.action})
                  </span>
                );
            }
          };

          return (
            <Link
              key={item.id}
              href={item.href ?? "#"}
              className="flex items-start gap-3 px-4 py-3 hover:bg-border/5 transition-all text-xs text-textmuted"
            >
              {/* Timeline dot */}
              <div className="flex-shrink-0 w-2 h-2 rounded-full bg-border/80 border border-background mt-1.5" />

              {/* Text detail */}
              <div className="flex-1 space-y-1">
                <p className="leading-relaxed">{actionDetails()}</p>
                <p className="text-[10px] font-mono text-textmuted/60">
                  {new Date(item.created_at).toLocaleString()}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
