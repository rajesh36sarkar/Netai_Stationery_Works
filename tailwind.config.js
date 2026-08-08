/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./*.html",
    "./admin/*.html",
    "./assets/partials/*.html",
    "./assets/js/**/*.js",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#E09C27",
          hover: "#E5CD2F",
          dark: "#c4881f",
        },
        dark: {
          DEFAULT: "#1a1a2e",
          2: "#16213e",
        },
        body: {
          bg: "#faf7f2",
          text: "#2c2822",
        },
        muted: {
          light: "#b8c6db",
          DEFAULT: "#8892b0",
          dim: "#6b7280",
        },
      },
      fontFamily: {
        sans: ["Poppins", "sans-serif"],
      },
      maxWidth: {
        container: "1200px",
        "container-lg": "1400px",
      },
      boxShadow: {
        glow: "0 8px 25px rgba(224,156,39,0.4)",
        "glow-lg": "0 12px 35px rgba(224,156,39,0.5)",
      },
      keyframes: {
        pulse2: {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.1)" },
        },
      },
      animation: {
        pulse2: "pulse2 1.5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
