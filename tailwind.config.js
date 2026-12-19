/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#fbf6f8',
          100: '#f5e9ee',
          200: '#ebd2dd',
          300: '#dbaec1',
          400: '#c37f9d',
          500: '#a55679',
          600: '#873d5e',
          700: '#6e2e4b',
          800: '#5b273f',
          900: '#4c2437',
        },
        cream: {
          50: '#fdfcfb',
          100: '#f9f6f2',
          200: '#f1ebe4',
        },
      },
    },
  },
  plugins: [],
};
