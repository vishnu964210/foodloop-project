/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Explicit FoodLoop Nature-Inspired Palette
        forest: "#234D3C",
        deep: "#16382B",
        sage: "#A8C3A0",
        cream: "#F7F5EC",
        earth: "#987554",
        warm: "#FFFDF7",
        lime: "#C8E6A0",
        // Map brand scale to Forest Green & Sage so every dashboard harmonizes automatically
        brand: {
          50: "#F2F6F1",
          100: "#E1ECE0",
          200: "#C5D8C2",
          300: "#A8C3A0",
          400: "#6F9B7B",
          500: "#3E6F57",
          600: "#234D3C",
          700: "#1C4032",
          800: "#16382B",
          900: "#112A20",
          950: "#0B1D16",
        },
        obsidian: {
          900: "#142D23",
          950: "#0C1E17",
        },
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
      },
      transitionDuration: {
        250: "250ms",
      },
    },
  },
  plugins: [],
};
