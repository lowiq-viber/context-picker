/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Retro monochrome palette
        retro: {
          black: '#000000',
          darkest: '#0a0a0a',
          darker: '#1a1a1a',
          dark: '#2a2a2a',
          'mid-dark': '#3a3a3a',
          mid: '#6a6a6a',
          'mid-light': '#8a8a8a',
          light: '#aaaaaa',
          lighter: '#cccccc',
          lightest: '#e5e5e5',
          white: '#ffffff',
        },
      },
      fontFamily: {
        mono: ['IBM Plex Mono', 'Courier New', 'Courier', 'monospace'],
        retro: ['VT323', 'Courier New', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'scale-in': 'scaleIn 0.2s ease-out forwards',
        'scanline': 'scanline 8s linear infinite',
        'flicker': 'flicker 0.15s infinite',
        'blink': 'blink 1s step-end infinite',
        'type': 'type 0.5s steps(40) forwards',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.97' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        type: {
          '0%': { width: '0' },
          '100%': { width: '100%' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
      },
      boxShadow: {
        'retro-sm': '2px 2px 0px 0px rgba(0,0,0,1)',
        'retro': '4px 4px 0px 0px rgba(0,0,0,1)',
        'retro-lg': '6px 6px 0px 0px rgba(0,0,0,1)',
        'retro-inset': 'inset 2px 2px 4px rgba(0,0,0,0.5)',
      },
      borderWidth: {
        '3': '3px',
      },
    },
  },
  plugins: [],
};
