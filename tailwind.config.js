/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        creme: '#FDFBF7',
        rosaCha: '#F6E8EC',
        rosaAntigo: '#C87D8C',
        rosaEscuro: '#A85F6E',
        lavanda: '#EFEBF8',
        dourado: '#B5945B',
        marrom: '#3D3134',
        marromSuave: '#6E5D61',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(61, 49, 52, 0.06)',
        card: '0 4px 20px rgba(61, 49, 52, 0.05)',
      },
    },
  },
  plugins: [],
};
