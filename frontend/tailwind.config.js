/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}", "./src/app/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        night: '#0b0f1a',
        neon: '#4de7c8',
        blush: '#ff5e91'
      },
      backgroundImage: {
        'hero-gradient': 'radial-gradient(circle at top, #2a1b4a 0%, #0b0f1a 55%, #090b10 100%)'
      }
    }
  },
  plugins: []
};
