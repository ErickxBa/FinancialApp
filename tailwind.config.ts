import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/frontend/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--bg-canvas) / <alpha-value>)",
        surface: "rgb(var(--bg-surface) / <alpha-value>)",
        "surface-border": "rgb(var(--border-surface) / <alpha-value>)",
        ink: "rgb(var(--text-ink) / <alpha-value>)",
        "ink-muted": "rgb(var(--text-muted) / <alpha-value>)",
        brand: "rgb(var(--brand-primary) / <alpha-value>)",
        growth: "rgb(var(--growth-accent) / <alpha-value>)",
        vault: "rgb(var(--vault-accent) / <alpha-value>)",
        danger: "rgb(var(--danger-accent) / <alpha-value>)",
      },
    },
  },
  plugins: [],
};

export default config;
