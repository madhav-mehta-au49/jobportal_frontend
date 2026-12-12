/* eslint-disable @typescript-eslint/no-var-requires */
const { pick, omit } = require("lodash")
const colors = require("tailwindcss/colors")
const defaultTheme = require("tailwindcss/defaultTheme")

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
        },
        // Joblumin Brand Colors
        'joblumin': {
          'primary-teal': '#14B8A6',
          'dark-navy': '#0F172A',
          'bright-coral': '#F97316',
          'soft-teal-bg': '#E0F2F1',
          'neutral-light': '#F8FAFC',
          'seafoam-green': '#81E6D9',
          'deep-blue': '#1E3A8A',
          'warm-coral': '#FB923C',
          'accent-yellow': '#FBBF24',
          'charcoal': '#333333',
          'pure-white': '#FFFFFF',
          'text-primary': '#0F172A',
          'text-secondary': '#333333',
          'text-muted': '#6B7280',
          'bg-primary': '#FFFFFF',
          'bg-light': '#F8FAFC',
          'bg-subtle': '#E0F2F1',
          'bg-teal-light': '#E0F2F1',
        },
      },
      keyframes: {
        "slide-up": {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        "slide-in": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "fadeInUp": {
          "0%": { opacity: "0", transform: "translateY(30px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        "fadeInRight": {
          "0%": { opacity: "0", transform: "translateX(30px)" },
          "100%": { opacity: "1", transform: "translateX(0)" }
        },
        "gradientShift": {
          "0%, 100%": { backgroundPosition: "0% 0%" },
          "50%": { backgroundPosition: "100% 0%" }
        },
        "blink": {
          "0%, 50%": { opacity: "1" },
          "51%, 100%": { opacity: "0" }
        },
        "particleFloat": {
          "0%, 100%": {
            transform: "translateY(100vh) scale(0)",
            opacity: "0"
          },
          "10%": {
            opacity: "0.6",
            transform: "scale(1)"
          },
          "90%": {
            opacity: "0.6",
            transform: "scale(1)"
          },
          "100%": {
            transform: "translateY(-100px) scale(0)",
            opacity: "0"
          }
        }
      },
      animation: {
        "slide-up": "slide-up 0.3s ease-out",
        "slide-in": "slide-in 0.3s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
        "fadeInUp": "fadeInUp 0.8s ease-out forwards",
        "fadeInRight": "fadeInRight 0.8s ease-out forwards",
        "gradientShift": "gradientShift 3s ease-in-out infinite",
        "blink": "blink 1s infinite",
        "particleFloat": "particleFloat 8s infinite ease-in-out",
      },
      backgroundColor: {
        'linkedin-gray': '#f3f2ef',
      },
      fontFamily: {
        body: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "system-ui",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "Noto Sans",
          "sans-serif",
          "Apple Color Emoji",
          "Segoe UI Emoji",
          "Segoe UI Symbol",
          "Noto Color Emoji",
        ],
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "system-ui",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "Noto Sans",
          "sans-serif",
          "Apple Color Emoji",
          "Segoe UI Emoji",
          "Segoe UI Symbol",
          "Noto Color Emoji",
        ],
      },
      borderWidth: {
        DEFAULT: "1px",
        0: "0",
        2: "2px",
        3: "3px",
        4: "4px",
        6: "6px",
        8: "8px",
      },
      minHeight: {
        ...defaultTheme.height,
      },
      minWidth: {
        ...defaultTheme.width,
      },
    },
  },
  plugins: [
    function ({ addUtilities }) {
      addUtilities({
        '.scrollbar-hide': {
          /* IE and Edge */
          '-ms-overflow-style': 'none',
          /* Firefox */
          'scrollbar-width': 'none',
          /* Safari and Chrome */
          '&::-webkit-scrollbar': {
            display: 'none'
          }
        }
      })
    }
  ],
  future: {
    hoverOnlyWhenSupported: true,
  },
}
