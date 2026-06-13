"use client";

import type { FailingTest, PrimitiveStatus } from "@/types";

interface FailingTestsPanelProps {
  data?: FailingTest[] | null;
  status?: PrimitiveStatus;
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function FailingTestsPanel({ data }: FailingTestsPanelProps) {
  const tests = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-textprimary">Failing Tests</h3>
        {tests.length > 0 ? (
          <span className="text-xs bg-danger/10 text-danger rounded-full px-2 py-0.5">
            {tests.length} failing
          </span>
        ) : (
          <span className="text-xs text-success">All passing</span>
        )}
      </div>

      {tests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 gap-2">
          <span className="text-xl">✓</span>
          <p className="text-xs text-success">No failing tests</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {tests.map((test) => (
            <a
              key={test.id}
              href={test.url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/5 p-2.5 hover:border-danger/40 transition-colors"
            >
              <span className="text-danger mt-0.5 shrink-0 text-sm">✗</span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-textprimary truncate">{test.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] font-mono text-textmuted">{test.repo}</span>
                  <span className="text-[10px] font-mono text-textmuted/60">{test.branch}</span>
                  <span className="text-[10px] text-textmuted ml-auto">{timeAgo(test.failedAt)}</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
