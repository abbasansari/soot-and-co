import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        kora: "#F9F7F2",
        sand: "#F1ECE3",
        charcoal: "#1E2421",
        bottle: "#1B3B2B",
        brass: "#B89B72",
        whatsapp: "#25D366",
      },
      fontFamily: {
        serif: ["var(--font-cormorant)", "serif"],
        sans: ["var(--font-jakarta)", "sans-serif"],
        urdu: ["var(--font-nastaliq)", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
