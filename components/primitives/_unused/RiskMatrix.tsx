"use client";

import type { RiskMatrixItem, PrimitiveStatus } from "@/types";

interface RiskMatrixProps {
  data?: RiskMatrixItem[];
  status: PrimitiveStatus;
}

const RISK_STYLES: Record<RiskMatrixItem["risk"], string> = {
  high: "bg-danger/15 text-danger border-danger/40",
  medium: "bg-warning/15 text-warning border-warning/40",
  low: "bg-success/15 text-success border-success/40",
};

const RISK_LABELS: Record<RiskMatrixItem["risk"], string> = {
  high: "HIGH",
  medium: "MED",
  low: "LOW",
};

function RiskMatrixSkeleton() {
  return (
    <div className="h-full bg-surface border border-border rounded-lg p-4 flex flex-col gap-3 animate-pulse">
      <div className="h-4 w-24 bg-border rounded" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
          <div className="h-5 w-12 bg-border rounded" />
          <div className="flex-1 h-3 bg-border rounded" />
          <div className="h-3 w-16 bg-border rounded" />
          <div className="h-3 w-12 bg-border rounded" />
        </div>
      ))}
    </div>
  );
}

export default function RiskMatrix({ data, status }: RiskMatrixProps) {
  if (status === "loading" || status === "empty") return <RiskMatrixSkeleton />;

  if (status === "error") {
    return (
      <div className="h-full bg-surface border border-danger/30 rounded-lg p-4 flex items-center justify-center">
        <span className="text-xs text-danger/70 font-mono">Linear unavailable</span>
      </div>
    );
  }

  const items = data ?? [];
  const sorted = [...items].sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.risk] - order[b.risk];
  });

  const highCount = items.filter((i) => i.risk === "high").length;

  return (
    <div className="h-full bg-surface border border-border rounded-lg flex flex-col transition-opacity duration-500">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-xs font-sans font-medium text-textprimary uppercase tracking-wider">
          Delivery Risk
        </span>
        {highCount > 0 && (
          <span className="text-xs font-mono text-danger">{highCount} at risk</span>
        )}
      </div>
      {sorted.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-xs text-success font-sans">All projects on track</span>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto divide-y divide-border/50">
          {sorted.map((item, i) => (
            <div key={i} className="px-4 py-3 flex items-center gap-3 hover:bg-border/20 transition-colors">
              <span className={`shrink-0 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${RISK_STYLES[item.risk]}`}>
                {RISK_LABELS[item.risk]}
              </span>
              <span className="flex-1 text-sm text-textprimary font-sans truncate">
                {item.project}
              </span>
              <span className="shrink-0 text-xs font-mono text-textmuted">
                {item.owner}
              </span>
              {item.daysOverdue > 0 && (
                <span className="shrink-0 text-xs font-mono text-danger">
                  +{item.daysOverdue}d
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
