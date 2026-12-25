import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0b0e14",
        canvas: "#090c11",
        surface: {
          DEFAULT: "#11161f",
          elevated: "#151b26",
          hover: "#1a2230",
          border: "#222b3b",
        },
        line: {
          subtle: "#1b2230",
          DEFAULT: "#242e3f",
          strong: "#324056",
        },
        accent: {
          DEFAULT: "#38bdf8",
          hover: "#7dd3fc",
          muted: "rgba(56, 189, 248, 0.12)",
          border: "rgba(56, 189, 248, 0.28)",
        },
        cyber: {
          cyan: "#38bdf8",
          emerald: "#10b981",
          amber: "#f59e0b",
          red: "#f43f5e",
          purple: "#94a3b8",
          slate: "#222b3b",
          dark: "#0b0e14",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        "panel": "0 1px 2px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.02)",
        "modal": "0 24px 48px -12px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(148, 163, 184, 0.12)",
        "cyan-glow": "0 1px 2px rgba(0, 0, 0, 0.35)",
        "red-glow": "0 1px 2px rgba(0, 0, 0, 0.35)",
        "emerald-glow": "0 1px 2px rgba(0, 0, 0, 0.35)",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
