import type { Config } from 'tailwindcss'

export default {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: '#0b0f14',
        card: '#111827',
        accent: '#22d3ee'
      }
    },
  },
  plugins: [],
} satisfies Config
