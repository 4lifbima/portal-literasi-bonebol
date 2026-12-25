/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0f172a',
          navyLight: '#1e293b',
          blueHeader: '#1e3a8a',
          gold: '#d97706',
          goldLight: '#f59e0b',
          goldHover: '#b45309',
          bg: '#f8fafc',
          cardBg: '#ffffff'
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
      }
    },
  },
  plugins: [],
}