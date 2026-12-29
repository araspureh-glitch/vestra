/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#f7f6f2',
        ink: '#171717',
        muted: '#6d6862',
        'editorial-accent': '#8c7e6d',
        taupe: '#b4a99a',
        paper: '#ffffff',
        line: '#eae9e5',
        stone: '#edeae3',
      },
      fontFamily: {
        sans: ['"DM Sans"', '"Noto Sans Devanagari"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        ui: ['"DM Sans"', '"Noto Sans Devanagari"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        editorial: ['"DM Sans"', '"Noto Sans Devanagari"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        magazine: ['"Cormorant Garamond"', '"Noto Serif Devanagari"', 'Georgia', 'serif'],
      },
      boxShadow: {
        dock: '0 14px 36px -10px rgba(23, 23, 23, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
        glass: '0 10px 28px -12px rgba(23, 23, 23, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
        phone: '0 32px 84px -22px rgba(23, 23, 23, 0.34)',
        sheet: '0 -14px 40px -10px rgba(23, 23, 23, 0.16)',
      },
    },
  },
  plugins: [],
};
