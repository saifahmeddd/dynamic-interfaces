"use client";

import { Pin, PinOff, X } from "lucide-react";
import { useLayoutStore } from "@/store/layoutStore";
import type { PrimitiveName } from "@/types";

interface PrimitiveControlsProps {
  primitive: PrimitiveName;
  isPinned: boolean;
}

export function PrimitiveControls({ primitive, isPinned }: PrimitiveControlsProps) {
  const role = useLayoutStore((s) => s.role);
  const dismissPrimitive = useLayoutStore((s) => s.dismissPrimitive);
  const pinPrimitive = useLayoutStore((s) => s.pinPrimitive);
  const unpinPrimitive = useLayoutStore((s) => s.unpinPrimitive);

  if (!role) return null;

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    dismissPrimitive(role, primitive);
  };

  const handlePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPinned) {
      unpinPrimitive(role, primitive);
    } else {
      pinPrimitive(role, primitive);
    }
  };

  return (
    <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-10">
      <button
        onClick={handlePin}
        title={isPinned ? "Unpin" : "Pin"}
        className={`flex items-center justify-center w-6 h-6 rounded border transition-colors ${
          isPinned
            ? "bg-cto/20 border-cto/40 text-cto hover:bg-cto/30"
            : "bg-surface/80 border-border text-textmuted hover:text-textprimary hover:border-border/80"
        }`}
      >
        {isPinned ? <PinOff size={11} /> : <Pin size={11} />}
      </button>
      <button
        onClick={handleDismiss}
        title="Dismiss"
        className="flex items-center justify-center w-6 h-6 rounded border bg-surface/80 border-border text-textmuted hover:text-danger hover:border-danger/40 hover:bg-danger/10 transition-colors"
      >
        <X size={11} />
      </button>
    </div>
  );
}
