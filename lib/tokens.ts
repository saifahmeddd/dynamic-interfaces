// Shared color constants for recharts and SVG elements
// that cannot use Tailwind classes directly.
// All values must match tailwind.config.ts exactly.

export const TOKENS = {
  engineer:    "#3B82F6",
  cto:         "#8B5CF6",
  success:     "#10B981",
  warning:     "#F59E0B",
  danger:      "#EF4444",
  textmuted:   "#6B7280",
  border:      "#1E1E2E",
  surface:     "#13131A",
  background:  "#0A0A0F",
  textprimary: "#F8F8FF",
} as const;

export type TokenKey = keyof typeof TOKENS;
