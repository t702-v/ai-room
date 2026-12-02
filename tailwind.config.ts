import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        night: {
          900: "#0d0f14",
          800: "#12151c",
          700: "#181c25",
          600: "#1f2430",
          500: "#2a3040",
        },
        warm: {
          100: "#f7e7c8",
          200: "#ffd9a0",
          300: "#ffb27a",
          400: "#f08a5d",
        },
      },
      fontFamily: {
        round: [
          "ui-rounded",
          "\"PingFang SC\"",
          "\"Hiragino Sans GB\"",
          "\"Microsoft YaHei\"",
          "system-ui",
          "sans-serif",
        ],
      },
      boxShadow: {
        lamp: "0 0 60px -10px rgba(255, 190, 120, 0.35)",
      },
      keyframes: {
        breathe: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        floatIn: {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        breathe: "breathe 4s ease-in-out infinite",
        floatIn: "floatIn 260ms ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
