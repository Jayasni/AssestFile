/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#102A43",
        teal: "#0F8B8D",
      },
    },
  },
  plugins: [],
};
