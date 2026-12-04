/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        wordle: {
          correct: '#6aaa64',
          correctDark: '#538d4e',
          present: '#c9b458',
          presentDark: '#b59f3b',
          absent: '#787c7e',
          absentDark: '#3a3a3c',
        },
      },
      keyframes: {
        pop: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.08)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-6px)' },
          '40%, 80%': { transform: 'translateX(6px)' },
        },
        flip: {
          '0%': { transform: 'rotateX(0deg)' },
          '50%': { transform: 'rotateX(90deg)' },
          '100%': { transform: 'rotateX(0deg)' },
        },
      },
      animation: {
        pop: 'pop 0.12s ease-in-out',
        shake: 'shake 0.35s ease-in-out',
        flip: 'flip 0.5s ease-in-out',
      },
    },
  },
  plugins: [],
};
