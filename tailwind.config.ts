import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        volt: {
          bg: "#050507",
          carbon: "#0b0b0f",
          card: "#111117",
          red: "#ef4444",
          crimson: "#dc2626",
          yellow: "#facc15",
          amber: "#eab308",
        },
      },
      fontFamily: {
        sans: ["var(--font-space-grotesk)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      boxShadow: {
        "glow-cyan": "0 8px 30px -8px rgba(239, 68, 68, 0.35)",
        "glow-green": "0 8px 30px -8px rgba(250, 204, 21, 0.32)",
        "glow-danger": "0 8px 30px -8px rgba(220, 38, 38, 0.45)",
      },
    },
  },
  plugins: [],
};

export default config;
