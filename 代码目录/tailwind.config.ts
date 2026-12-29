/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff4ff',
          100: '#dbe6fe',
          200: '#bfd3fe',
          300: '#93b4fd',
          400: '#6090fa',
          500: '#3b6df6',
          600: '#2565fb',
          700: '#1f65eb',
          800: '#1e54c0',
          900: '#1e4996',
        },
        accent: { blue: '#2565fb', dark: '#06448b', light: '#c2d5f5' },
        surface: { nav: '#ececec', page: '#f9f8fd', card: '#ffffff', tint: '#ebf2fa' },
        risk: { high: '#ef4444', 'high-bg': '#fef2f2', medium: '#f59e0b', 'medium-bg': '#fffbeb', low: '#3b82f6', 'low-bg': '#eff6ff' },
      },
      fontFamily: {
        sans: ['"Source Han Sans SC"','"Noto Sans CJK SC"','"PingFang SC"','"Hiragino Sans GB"','"Microsoft YaHei"', '-apple-system','BlinkMacSystemFont','"Segoe UI"','Roboto','"Helvetica Neue"','Arial','sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0,0,0,0.06), 0 1px 2px -1px rgba(0,0,0,0.06)',
        'card-hover': '0 4px 12px 0 rgba(0,0,0,0.08), 0 2px 4px -2px rgba(0,0,0,0.06)',
        'dropdown': '0 10px 25px -5px rgba(0,0,0,0.1), 0 4px 10px -5px rgba(0,0,0,0.05)',
      },
    },
  },
  plugins: [],
}
