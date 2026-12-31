/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}', './public/index.html'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', 'system-ui', 'sans-serif'] },
      colors: {
        ink: '#0e0e12', panel: '#19191f', raised: '#24242c',
        line: '#323239', muted: '#b2b2bf', sun: '#ffda48', blush: '#ff879c',
      },
      letterSpacing: { display: '-.048em' },
    },
  },
};
