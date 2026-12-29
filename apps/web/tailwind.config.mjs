/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,ts,tsx,md,mdx}"],
  theme: {
    extend: {
      colors: {
        // The React tools are written against slate and blue. Pointing those two
        // ramps at the site's navy ink and brand blue puts every tool on the
        // palette of styles/global.css without touching its classes.
        slate: {
          50: "#f2f6fd", 100: "#e8eef9", 200: "#d5deec", 300: "#b9c6dd", 400: "#66738f",
          500: "#56637f", 600: "#4a5773", 700: "#364363", 800: "#222f52", 900: "#17223f", 950: "#101a33"
        },
        blue: {
          50: "#eaf2ff", 100: "#d3e4ff", 200: "#b9d3fb", 300: "#8db8ff", 400: "#5692f0",
          500: "#2f77e4", 600: "#1763d1", 700: "#104b9f", 800: "#103f85", 900: "#0f3269"
        }
      },
      fontFamily: {
        sans: ["Instrument Sans", "Segoe UI", "system-ui", "sans-serif"]
      },
      borderRadius: {
        lg: "0.625rem", xl: "0.875rem", "2xl": "1.25rem"
      }
    }
  },
  plugins: []
};

