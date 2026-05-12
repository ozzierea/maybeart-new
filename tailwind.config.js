/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // MaybeArt Brand Colors
        primary: {
          DEFAULT: '#D91A85',
          light: '#E91E8F',
          dark: '#B81570',
        },
        secondary: {
          DEFAULT: '#00D4FF',
          light: '#33DDFF',
          dark: '#00B8E6',
        },
        accent: {
          purple: '#8B5CF6',
          gold: '#FFD700',
          orange: '#FFA500',
        },
        dark: {
          DEFAULT: '#0a0a0a',
          100: '#1a1a1a',
          200: '#2a2a2a',
          300: '#3a3a3a',
          400: '#4a4a4a',
        },
        gray: {
          DEFAULT: '#888888',
          light: '#AAAAAA',
          dark: '#666666',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'neon-pink': '0 0 20px rgba(233, 30, 143, 0.5)',
        'neon-cyan': '0 0 20px rgba(0, 212, 255, 0.5)',
        'neon-purple': '0 0 20px rgba(139, 92, 246, 0.5)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 20px rgba(233, 30, 143, 0.5)' },
          '100%': { boxShadow: '0 0 30px rgba(233, 30, 143, 0.8)' },
        }
      }
    },
  },
  plugins: [],
}
