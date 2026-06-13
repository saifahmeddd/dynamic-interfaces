"use client";

import type { FigmaDesignTokenSummary, ZeplinDesignTokenSummary, FigmaVariable, PrimitiveStatus } from "@/types";

interface DesignTokenGridProps {
  data?: {
    figma: FigmaDesignTokenSummary | null;
    zeplin: ZeplinDesignTokenSummary | null;
  } | null;
  status?: PrimitiveStatus;
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
}

function ColorSwatch({ variable }: { variable: FigmaVariable }) {
  if (variable.resolvedType !== "COLOR" || typeof variable.value !== "object") return null;
  const c = variable.value as { r: number; g: number; b: number; a: number };
  const hex = toHex(c.r, c.g, c.b);
  const shortName = variable.name.split("/").pop() ?? variable.name;
  return (
    <div className="flex flex-col items-center gap-1 group cursor-default" title={`${variable.name}\n${hex}`}>
      <div
        className="w-8 h-8 rounded-full border-2 border-border/30 shadow-sm group-hover:scale-110 transition-transform"
        style={{ backgroundColor: hex, opacity: c.a }}
      />
      <span className="text-[9px] text-textmuted truncate max-w-[48px] text-center leading-tight">
        {shortName}
      </span>
    </div>
  );
}

function ZeplinColorSwatch({ name, r, g, b }: { name: string; r: number; g: number; b: number }) {
  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  return (
    <div className="flex flex-col items-center gap-1 group cursor-default" title={`${name}\n${hex}`}>
      <div
        className="w-8 h-8 rounded-full border-2 border-border/30 shadow-sm group-hover:scale-110 transition-transform"
        style={{ backgroundColor: hex }}
      />
      <span className="text-[9px] text-textmuted truncate max-w-[48px] text-center leading-tight">
        {name}
      </span>
    </div>
  );
}

export function DesignTokenGrid({ data, status }: DesignTokenGridProps) {
  if (!data || (!data.figma && !data.zeplin)) {
    return (
      <div className="rounded-xl border border-border bg-surface p-6">
        <p className="text-textmuted text-sm">Connect Figma or Zeplin for design tokens.</p>
      </div>
    );
  }

  const { figma, zeplin } = data;

  // Collect all color variables from Figma collections
  const figmaColorVars: FigmaVariable[] = figma?.collections.flatMap((c) =>
    c.variables.filter((v) => v.resolvedType === "COLOR")
  ).slice(0, 24) ?? [];

  const zeplinColors = zeplin?.colors.slice(0, 12) ?? [];

  const totalTokens = (figma?.totalVariables ?? 0) + (zeplin?.tokenCount ?? 0);
  const totalColors = (figma?.colorCount ?? 0) + (zeplin?.colorCount ?? 0);
  const totalTextStyles = (figma?.textStyleCount ?? 0) + (zeplin?.textStyleCount ?? 0);
  const totalComponents = figma?.componentCount ?? 0;

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      {/* Header stats bar */}
      <div className="flex items-center gap-6 px-5 py-3 border-b border-border bg-background/40">
        <h3 className="text-sm font-semibold text-textprimary mr-auto">Design Tokens</h3>
        {[
          { label: "Tokens", value: totalTokens },
          { label: "Colors", value: totalColors },
          { label: "Text Styles", value: totalTextStyles },
          { label: "Components", value: totalComponents },
        ].map((stat) => (
          <div key={stat.label} className="text-center">
            <div className="text-base font-mono font-bold text-textprimary">{stat.value}</div>
            <div className="text-[9px] text-textmuted uppercase tracking-wider">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="p-4 space-y-5">
        {/* Figma variables by collection */}
        {figma && figma.collections.length > 0 && (
          <div className="space-y-4">
            {figma.collections.map((coll) => {
              const colorVars = coll.variables.filter((v) => v.resolvedType === "COLOR");
              if (colorVars.length === 0) return null;
              return (
                <div key={coll.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium text-textmuted uppercase tracking-wider">
                      {coll.name}
                    </span>
                    <span className="text-[9px] text-textmuted/60">
                      {coll.modes.join(" / ")}
                    </span>
                    {/* Source badge */}
                    <span className="ml-auto text-[9px] bg-pm/10 text-pm rounded px-1.5 py-0.5">
                      Figma
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {colorVars.slice(0, 16).map((v) => (
                      <ColorSwatch key={v.id} variable={v} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Figma text styles summary */}
        {figma && figma.textStyleCount > 0 && (
          <div className="flex flex-wrap gap-2 pt-1 border-t border-border/30">
            <span className="text-[10px] text-textmuted mr-1 self-center">Text Styles:</span>
            {figma.styles
              .filter((s) => s.styleType === "TEXT")
              .slice(0, 6)
              .map((s) => (
                <span key={s.key} className="text-[10px] bg-border/20 text-textprimary rounded px-2 py-0.5">
                  {s.name}
                </span>
              ))}
          </div>
        )}

        {/* Zeplin colors */}
        {zeplin && zeplinColors.length > 0 && (
          <div className="space-y-2 border-t border-border/30 pt-4">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-medium text-textmuted uppercase tracking-wider">
                Zeplin Palette
              </span>
              <span className="ml-auto text-[9px] bg-warning/10 text-warning rounded px-1.5 py-0.5">
                Zeplin
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              {zeplinColors.map((c) => (
                <ZeplinColorSwatch key={c.name} name={c.name} r={c.r} g={c.g} b={c.b} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
