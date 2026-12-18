import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: '#252D29',
        ivory: '#F5F2E9',
        sage: '#718875',
        'soft-sage': '#A8B9A7',
        amber: '#C18A56',
        neutral: '#E6E3DA',
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        display: ['Manrope', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
