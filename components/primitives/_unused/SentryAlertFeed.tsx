"use client";

import type { SentryIssue, PrimitiveStatus } from "@/types";

interface SentryAlertFeedProps {
  data?: SentryIssue[];
  status: PrimitiveStatus;
}

const LEVEL_STYLES: Record<SentryIssue["level"], string> = {
  fatal: "bg-danger/15 text-danger border-danger/40",
  error: "bg-warning/15 text-warning border-warning/40",
  warning: "bg-border text-textmuted border-border",
};

const LEVEL_LABELS: Record<SentryIssue["level"], string> = {
  fatal: "FATAL",
  error: "ERROR",
  warning: "WARN",
};

function SentryAlertFeedSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-24 bg-border rounded" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
          <div className="h-5 w-14 bg-border rounded" />
          <div className="flex flex-col gap-1 flex-1">
            <div className="h-3 w-3/4 bg-border rounded" />
            <div className="h-3 w-1/4 bg-border rounded" />
          </div>
          <div className="h-3 w-10 bg-border rounded" />
        </div>
      ))}
    </div>
  );
}

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export default function SentryAlertFeed({ data, status }: SentryAlertFeedProps) {
  if (status === "loading" || status === "empty") return <SentryAlertFeedSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Sentry unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const fatalCount = items.filter((i) => i.level === "fatal").length;

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Sentry Alerts
        </span>
        <div className="flex items-center gap-2">
          {fatalCount > 0 && (
            <span className="text-xs font-mono text-danger">{fatalCount} fatal</span>
          )}
          <span className="text-xs font-mono text-textmuted">{items.length} total</span>
        </div>
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-success font-sans">No active alerts</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {items.map((issue) => (
            <div key={issue.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-border/20 transition-colors">
              <span className={`shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${LEVEL_STYLES[issue.level]}`}>
                {LEVEL_LABELS[issue.level]}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-textprimary font-sans truncate">{issue.title}</p>
                <span className="text-xs font-mono text-textmuted">{issue.project}</span>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-mono text-textprimary">{formatCount(issue.count)}</p>
                <p className="text-[10px] font-mono text-textmuted">events</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
