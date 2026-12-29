"use client";

import type { FigmaStyle, ZeplinTextStyle, PrimitiveStatus } from "@/types";

interface TypographyScaleProps {
  data?: {
    figmaStyles: FigmaStyle[];
    zeplinStyles: ZeplinTextStyle[];
  } | null;
  status?: PrimitiveStatus;
}

/** Parses size from Figma style description e.g. "Heading 2, 24px, 600" */
function parseFigmaStyleMeta(description: string): { size?: string; weight?: string } {
  const sizeMatch = description.match(/(\d+)px/);
  const weightMatch = description.match(/,\s*(\d{3})/);
  return {
    size: sizeMatch?.[1],
    weight: weightMatch?.[1],
  };
}

const WEIGHT_LABELS: Record<string, string> = {
  "100": "Thin",
  "200": "ExtraLight",
  "300": "Light",
  "400": "Regular",
  "500": "Medium",
  "600": "SemiBold",
  "700": "Bold",
  "800": "ExtraBold",
  "900": "Black",
};

export function TypographyScale({ data, status }: TypographyScaleProps) {
  if (!data || (data.figmaStyles.length === 0 && data.zeplinStyles.length === 0)) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-textmuted text-sm">No typography styles found.</p>
      </div>
    );
  }

  const { figmaStyles, zeplinStyles } = data;

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h3 className="text-sm font-semibold text-textprimary">Typography Scale</h3>
        <span className="text-[11px] text-textmuted">
          {figmaStyles.length + zeplinStyles.length} styles
        </span>
      </div>

      <div className="max-h-[300px] overflow-y-auto divide-y divide-border/30">
        {/* Figma text styles */}
        {figmaStyles.slice(0, 5).map((style) => {
          const { size, weight } = parseFigmaStyleMeta(style.description);
          const fontSizePx = size ? parseInt(size) : 16;
          // Clamp preview size to fit in the panel
          const previewSize = Math.min(fontSizePx, 28);
          const weightNum = parseInt(weight ?? "400");

          return (
            <div key={style.key} className="px-4 py-3 flex items-center gap-4 group hover:bg-border/10 transition-colors">
              {/* Preview */}
              <div className="flex-1 min-w-0">
                <div
                  className="text-textprimary truncate leading-tight"
                  style={{ fontSize: previewSize, fontWeight: weightNum, lineHeight: 1.2 }}
                >
                  The quick brown fox
                </div>
              </div>
              {/* Meta */}
              <div className="flex-shrink-0 text-right space-y-0.5">
                <div className="text-[11px] font-medium text-textprimary">{style.name}</div>
                <div className="text-[10.5px] text-textmuted">
                  {size ? `${size}px` : ""} {weight ? `· ${WEIGHT_LABELS[weight] ?? weight}` : ""}
                </div>
                <span className="text-[10.5px] text-pm/70 bg-pm/5 rounded px-1">Figma</span>
              </div>
            </div>
          );
        })}

        {/* Zeplin text styles */}
        {zeplinStyles.slice(0, 5).map((style) => {
          const previewSize = Math.min(style.fontSize, 28);
          return (
            <div key={style.name} className="px-4 py-3 flex items-center gap-4 group hover:bg-border/10 transition-colors">
              {/* Preview */}
              <div className="flex-1 min-w-0">
                <div
                  className="text-textprimary truncate leading-tight"
                  style={{
                    fontSize: previewSize,
                    fontWeight: style.fontWeight,
                    fontFamily: style.fontFamily,
                    lineHeight: 1.2,
                  }}
                >
                  The quick brown fox
                </div>
              </div>
              {/* Meta */}
              <div className="flex-shrink-0 text-right space-y-0.5">
                <div className="text-[11px] font-medium text-textprimary">{style.name}</div>
                <div className="text-[10.5px] text-textmuted">
                  {style.fontSize}px · {WEIGHT_LABELS[String(style.fontWeight)] ?? style.fontWeight}
                </div>
                <div className="text-[10.5px] text-textmuted">{style.fontFamily}</div>
                <span className="text-[10.5px] text-warning/70 bg-warning/5 rounded px-1">Zeplin</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
