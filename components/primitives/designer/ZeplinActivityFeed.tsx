"use client";

import type { PrimitiveStatus } from "@/types";

interface ZeplinActivityItem {
  id: string;
  user: string;
  action: string;
  target: string;
  timestamp: string;
}

interface ZeplinActivityFeedProps {
  data?: ZeplinActivityItem[] | null;
  status?: PrimitiveStatus;
}

function timeAgo(timestamp: string) {
  const diff = Date.now() - new Date(timestamp).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function ZeplinActivityFeed({ data, status }: ZeplinActivityFeedProps) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-designer/20 bg-surface p-5 text-center">
        <p className="text-sm font-semibold text-textprimary">No Zeplin activity</p>
        <p className="mt-1 text-xs text-textmuted">Recent handoff events will appear here.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      <div className="border-b border-border bg-surface/50 px-4 py-3">
        <h3 className="text-sm font-semibold text-textprimary">Zeplin Activity Feed</h3>
      </div>
      <div className="max-h-[320px] divide-y divide-border/30 overflow-y-auto">
        {data.map((item) => (
          <div key={item.id} className="flex items-start gap-3 px-4 py-3">
            <div className="mt-1 h-2.5 w-2.5 rounded-full bg-designer/70" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-textprimary">
                <span className="font-semibold">{item.user}</span> {item.action}{" "}
                <span className="text-designer">{item.target}</span>
              </p>
              <p className="mt-1 text-[10px] text-textmuted">{timeAgo(item.timestamp)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
