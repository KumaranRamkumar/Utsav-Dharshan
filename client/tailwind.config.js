/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1B2140',
        turmeric: { DEFAULT: '#E8A317', soft: '#FCEFCB' },
        kumkum: '#A8322D',
        leaf: '#2F6B4F',
        chalk: '#F4F5F8',
      },
      fontFamily: {
        display: ['var(--font-display)', 'serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
