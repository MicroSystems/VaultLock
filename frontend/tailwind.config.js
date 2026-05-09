/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'monospace'],
      },
      colors: {
        claude: {
          50:  '#fdf6f0',
          100: '#fae8db',
          200: '#f5d0b7',
          300: '#efb08e',
          400: '#e48d5f',
          500: '#da7756',
          600: '#c85e3c',
          700: '#a8482b',
          800: '#87371d',
          900: '#6a2813',
          950: '#3d150a',
        },
        surface: {
          50:  '#f6f6f8',
          100: '#eaeaef',
          200: '#d5d5e0',
          300: '#b3b3c8',
          400: '#8a8aa8',
          500: '#6a6a88',
          600: '#505068',
          700: '#3a3a4f',
          800: '#26263a',
          850: '#1a1a2e',
          900: '#12121f',
          950: '#0a0a14',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'slide-in': 'slideIn 0.2s ease-out',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'scale-in': 'scaleIn 0.15s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
}
