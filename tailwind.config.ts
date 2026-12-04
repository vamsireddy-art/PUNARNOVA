import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
        heading: ["var(--font-jakarta)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
      colors: {
        primary: {
          DEFAULT: "var(--primary)",
          hover: "var(--primary-hover)",
          foreground: "var(--primary-foreground)",
          soft: "var(--primary-soft)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
        },
        "accent-sage": "var(--accent-sage)",
        gold: "var(--gold-accent)",
        background: "var(--background)",
        sidebar: "var(--sidebar)",
        surface: {
          DEFAULT: "var(--surface)",
          secondary: "var(--surface-secondary)",
        },
        heading: "var(--heading)",
        body: "var(--body-text)",
        muted: "var(--muted-text)",
        border: "var(--border)",
        success: "var(--success)",
        warning: "var(--warning)",
        error: "var(--error)",
        // Legacy aliases mapped cleanly to tokens so existing components never break
        brand: {
          blue: "var(--primary)",
          "blue-hover": "var(--primary-hover)",
          green: "var(--secondary)",
          "green-dark": "var(--primary-hover)",
          emerald: "var(--primary)",
          "emerald-dark": "var(--primary-hover)",
          navy: "var(--heading)",
          mint: "var(--primary-soft)",
          "green-light": "var(--surface-secondary)",
          accent: "var(--accent-sage)",
          amber: "var(--warning)",
        },
        navy: {
          900: "var(--heading)",
          950: "var(--sidebar)",
          DEFAULT: "var(--heading)",
        },
      },
      boxShadow: {
        soft: "0 1px 3px 0 rgba(22, 101, 52, 0.06), 0 1px 2px -1px rgba(0, 0, 0, 0.04)",
        card: "0 2px 8px -2px rgba(22, 101, 52, 0.08), 0 1px 3px 0 rgba(0, 0, 0, 0.04)",
        elevated: "0 12px 28px -6px rgba(22, 101, 52, 0.12), 0 4px 10px -2px rgba(0, 0, 0, 0.05)",
        emerald: "0 8px 20px -4px rgba(22, 101, 52, 0.22)",
        xs: "0 1px 2px 0 rgba(0, 0, 0, 0.04)",
      },
      borderRadius: {
        lg: "0.625rem", // 10px
        xl: "0.75rem",  // 12px
        "2xl": "1rem",  // 16px
        "3xl": "1.25rem",
      },
    },
  },
  plugins: [],
};
export default config;
