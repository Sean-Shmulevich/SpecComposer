import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f5f5f2",
        ink: "#171717",
        accent: "#0f766e",
      },
      boxShadow: {
        panel: "0 12px 32px rgba(0, 0, 0, 0.08)",
      },
      borderRadius: {
        panel: "1.25rem",
      },
      fontFamily: {
        sans: ["'IBM Plex Sans'", "'Segoe UI'", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
