/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        avani: {
          bg: '#04100E',        // Deepest royal emerald canvas
          dark: '#071815',      // Midnight emerald teal
          surface: '#0B221E',   // Container surface
          card: '#0F2C26',      // Card surface
          cardHover: '#143831', // Card hover state
          border: '#1A423B',    // Subtle emerald teal border
          borderGold: '#9E7D3B',// Metallic gold border
          gold: '#D4AF37',      // Authentic metallic imperial gold
          goldLight: '#F3E5AB', // Pale champagne gold
          goldMuted: '#B38F3F', // Brushed brass gold
          goldDark: '#785A1C',
          teal: '#1B4D44',
          tealLight: '#2C7366',
          textMuted: '#8BA5A0',
          textSub: '#A4C0BB',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['Cinzel', 'Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        'gold-glow': '0 0 25px -5px rgba(212, 175, 55, 0.3)',
        'emerald-glow': '0 0 30px -5px rgba(11, 34, 30, 0.7)',
      },
    },
  },
  plugins: [],
};
