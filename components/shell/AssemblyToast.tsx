"use client";

import { useEffect, useState } from "react";
import { useLayoutStore } from "@/store/layoutStore";

export function AssemblyToast() {
  const lastReasoning = useLayoutStore((s) => s.lastReasoning);
  const [visible, setVisible] = useState(false);
  const [displayed, setDisplayed] = useState<string | null>(null);

  useEffect(() => {
    if (!lastReasoning) return;
    setDisplayed(lastReasoning);
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(t);
  }, [lastReasoning]);

  if (!displayed) return null;

  return (
    <div
      className={`fixed bottom-32 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4 transition-all duration-300 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
      }`}
    >
      <div className="bg-surface border border-border rounded-xl px-4 py-3 shadow-float flex items-start gap-3">
        <span className="text-xs font-medium text-textmuted mt-px shrink-0">
          Why this layout
        </span>
        <p className="text-[13px] text-textprimary leading-relaxed">{displayed}</p>
        <button
          onClick={() => setVisible(false)}
          aria-label="Dismiss" className="text-textmuted hover:text-textprimary ml-auto shrink-0 text-base leading-none"
        >
          ×
        </button>
      </div>
    </div>
  );
}
