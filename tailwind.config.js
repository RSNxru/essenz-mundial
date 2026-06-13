/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: "#020617",
          900: "#0b1220",
          800: "#111c30",
        },
        live: "#ef4444",
        win: "#10b981",
      },
      fontFamily: {
        display: ["'Inter'", "system-ui", "sans-serif"],
      },
      keyframes: {
        "pulse-live": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.3" },
        },
      },
    },
  },
  plugins: [],
};
