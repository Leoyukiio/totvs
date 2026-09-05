import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Identidade TOTVS: azul como cor de marca + azul-marinho profundo
        totvs: {
          blue: "#0C63CE",
          "blue-dark": "#0A4FA6",
          "blue-light": "#E7F0FC",
          navy: "#0A2540",
          "navy-light": "#12345C",
          "navy-deep": "#061A2E",
        },
        brand: {
          50: "#E7F0FC",
          100: "#CFE1F9",
          200: "#9EC3F3",
          300: "#6DA5ED",
          400: "#3C87E4",
          500: "#0C63CE",
          600: "#0A4FA6",
          700: "#083D80",
          800: "#052B5A",
          900: "#031A38",
        },
        sentiment: {
          positive: "#16A34A",
          "positive-bg": "#DCFCE7",
          neutral: "#64748B",
          "neutral-bg": "#F1F5F9",
          negative: "#DC2626",
          "negative-bg": "#FEE2E2",
        },
      },
      fontFamily: {
        sans: ["var(--font-lato)", "Lato", "Tahoma", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.25rem",
      },
      boxShadow: {
        card: "0 1px 3px rgba(16, 24, 40, 0.06), 0 1px 2px rgba(16, 24, 40, 0.04)",
        "card-hover": "0 8px 24px rgba(16, 24, 40, 0.10)",
        panel: "0 4px 24px rgba(27, 42, 74, 0.08)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.2s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
