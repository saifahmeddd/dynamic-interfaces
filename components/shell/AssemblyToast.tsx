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
      className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4 transition-all duration-300 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
      }`}
    >
      <div className="bg-surface border border-border rounded-xl px-4 py-3 shadow-xl flex items-start gap-3">
        <span className="text-[10px] font-mono text-textmuted uppercase tracking-widest mt-0.5 shrink-0">
          Layout
        </span>
        <p className="text-xs text-textprimary leading-relaxed">{displayed}</p>
        <button
          onClick={() => setVisible(false)}
          className="text-textmuted hover:text-textprimary ml-auto shrink-0 text-xs leading-none"
        >
          ×
        </button>
      </div>
    </div>
  );
}
