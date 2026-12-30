"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { FailingTest, PrimitiveStatus } from "@/types";

interface FailingTestsPanelProps {
  data?: FailingTest[] | null;
  status?: PrimitiveStatus;
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(mins / 60);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function FailingTestsPanel({ data, status }: FailingTestsPanelProps) {
  if (status === "loading") {
    return (
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-24 rounded" />
            <Skeleton className="h-2.5 w-20 rounded" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <div className="space-y-1.5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/5 p-2.5">
              <Skeleton className="w-4 h-4 rounded-full shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-full rounded" />
                <div className="flex gap-2">
                  <Skeleton className="h-2.5 w-20 rounded" />
                  <Skeleton className="h-2.5 w-14 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="rounded-xl border border-danger/20 bg-surface p-4 h-full flex flex-col items-center justify-center gap-2">
        <div className="w-8 h-8 rounded-full bg-danger/10 border border-danger/20 flex items-center justify-center">
          <span className="text-danger text-sm font-bold font-mono">!</span>
        </div>
        <p className="text-xs text-danger font-medium">Failed to load test results</p>
        <p className="text-[11px] text-textmuted">Check GitHub connector</p>
      </div>
    );
  }

  const tests = data ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textprimary tracking-tight">Failing Tests</h3>
          {tests.length > 0 && (
            <p className="text-[11px] text-danger mt-0.5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-danger animate-pulse inline-block" />
              CI pipeline blocked
            </p>
          )}
        </div>
        {tests.length > 0 ? (
          <span className="text-xs font-mono bg-danger/15 text-danger px-2 py-0.5 rounded-full border border-danger/30 tabular-nums">
            {tests.length} failing
          </span>
        ) : (
          <span className="text-xs font-mono bg-success/15 text-success px-2 py-0.5 rounded-full border border-success/30">
            All passing
          </span>
        )}
      </div>

      {tests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center border border-success/20">
            <span className="text-success text-sm font-bold">✓</span>
          </div>
          <p className="text-xs text-success font-medium">All tests passing</p>
          <p className="text-[11px] text-textmuted">CI pipeline is green</p>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {tests.map((test) => (
            <a
              key={test.id}
              href={test.url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/8 p-2.5 hover:border-danger/50 hover:bg-danger/12 transition-all group"
            >
              <div className="shrink-0 mt-0.5 w-4 h-4 rounded-full bg-danger/20 border border-danger/30 flex items-center justify-center">
                <span className="text-danger text-[11px] font-bold">✗</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-textprimary truncate group-hover:text-danger/90 transition-colors">
                  {test.name}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10.5px] font-mono text-textmuted truncate">{test.repo}</span>
                  <span className="text-[10.5px] font-mono text-danger/60 truncate max-w-[80px]">{test.branch}</span>
                  <span className="text-[10.5px] font-mono text-textmuted ml-auto shrink-0 tabular-nums">{timeAgo(test.failedAt)}</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
