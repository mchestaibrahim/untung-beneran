/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#0B3C5D', // Dark Ocean Blue
        secondary: '#1CA7A6', // Teal
        profit: '#2E9E5B', // Green
        loss: '#D64545', // Red
        warning: '#F2A93B', // Yellow Orange
        canvas: '#F5F8FA', // Background
        ink: '#1F2933', // Main Text
        muted: '#6B7785', // Secondary Text
      },
      borderRadius: {
        card: '1rem',
      },
      boxShadow: {
        card: '0 1px 3px rgba(15,60,93,0.08), 0 4px 12px rgba(15,60,93,0.06)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
