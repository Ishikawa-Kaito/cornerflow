import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        "bg-deep": "#0C0C0C",
        "bg-card": "#1A1A1A",
        "bg-elevated": "#242424",
        "bg-hover": "#2E2E2E",
        "border-default": "#2A2A2A",
        "border-strong": "#3A3A3A",
        "text-primary": "#FFFFFF",
        "text-secondary": "#8A8A8A",
        "text-muted": "#525252",
        "accent-red": "#FF3B30",
        "accent-blue": "#007AFF",
        "accent-green": "#32D74B",
        "accent-orange": "#FF9500",
        "gradient-start": "#FF3B30",
        "gradient-end": "#FF6B3B",
      },
      fontFamily: {
        sora: ["Sora", "sans-serif"],
        inter: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
