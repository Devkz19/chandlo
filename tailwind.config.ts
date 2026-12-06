import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: "#FFFBF5",
        kumkum: {
          50: "#FFF7ED",
          100: "#FFEDD5",
          500: "#EA580C",
          600: "#C2410C",
          700: "#9A3412",
          900: "#7C2D12",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-gujarati)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
