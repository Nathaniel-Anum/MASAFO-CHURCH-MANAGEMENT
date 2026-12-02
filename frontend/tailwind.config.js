/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Quicksand', 'system-ui', 'sans-serif'],
        quicksand: ['Quicksand', 'system-ui', 'sans-serif']
      },
      colors: {
        brand: {
          navy: '#1E3A8A',
          gold: '#D4AF37',
          emerald: '#0F766E',
          ink: '#111827',
          muted: '#6B7280',
          canvas: '#F8FAFC'
        }
      },
      boxShadow: {
        glass: '0 28px 80px rgba(15, 23, 42, 0.18)',
        premium: '0 22px 60px rgba(15, 23, 42, 0.10)',
        lift: '0 16px 36px rgba(30, 58, 138, 0.16)'
      }
    }
  },
  plugins: []
};
