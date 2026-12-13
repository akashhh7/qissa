/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17191c",
        paper: "#f7f5ef",
        coral: "#ef6a58",
        gold: "#f2bd58",
        mint: "#71b99a",
      },
      fontFamily: {
        sans: ["Inter Variable", "Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
