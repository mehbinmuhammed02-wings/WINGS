/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        midnightGraphite: '#101820',
        deepNavy: '#142536',
        slateBlue: '#263B4D',
        teal: '#29C7B7',
        softCyan: '#83E5DE',
        solarAmber: '#F4B942',
        warmWhite: '#F2F4F1',
        mutedGrey: '#AAB7C2',
      },
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        studio: '0 24px 60px -18px rgba(8, 12, 18, 0.78), inset 0 1px 0 rgba(242, 244, 241, 0.1)',
        amberSoft: '0 12px 32px -12px rgba(244, 185, 66, 0.35)',
        tealSoft: '0 12px 32px -12px rgba(41, 199, 183, 0.28)',
      },
    },
  },
  plugins: [],
};
