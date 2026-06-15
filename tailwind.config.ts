import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background:  "#0A0A0F",
        surface:     "#13131A",
        border:      "#1E1E2E",
        engineer:    "#64748B",
        cto:         "#94A3B8",
        success:     "#10B981",
        warning:     "#F59E0B",
        danger:      "#EF4444",
        textprimary: "#F8F8FF",
        textmuted:   "#6B7280",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        mono: ["Geist Mono", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;