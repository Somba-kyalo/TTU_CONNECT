/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ttu: {
          green: "#00AB32",
          greenDark: "#008C28",
          greenSoft: "#EAF7EE",
          blue: "#00AEEB",
          blueDark: "#008CBE",
          blueSoft: "#E8F7FD",
          gold: "#9C7C05",
          goldSoft: "#FBF7E6",
          red: "#B91C1C",
          surface: "#FFFFFF",
          canvas: "#F6F9F7",
          ink: "#18231D",
          muted: "#68756D",
          border: "#DCE5DF",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
