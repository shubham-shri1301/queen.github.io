import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: { DEFAULT: '#FAF6EE', 50: '#FFFDF8', 100: '#FAF6EE', 200: '#F3ECDD', 300: '#E8DFCC' },
        gold: { DEFAULT: '#C2A26A', 300: '#DCC598', 400: '#CDB07B', 500: '#C2A26A', 600: '#A98543', 700: '#86682F' },
        ink: { DEFAULT: '#1C1B19', 700: '#3A3833', 500: '#6B665C', 400: '#8C877C', 300: '#B5B0A3' },
        danger: '#A63D2F',
        success: '#3E7A57',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond Variable"', 'Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { luxe: '0.22em' },
      boxShadow: {
        soft: '0 10px 40px -12px rgba(28,27,25,0.14)',
        lift: '0 24px 60px -20px rgba(28,27,25,0.22)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: '0', transform: 'translateY(18px)' }, '100%': { opacity: '1', transform: 'none' } },
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
        slideLeft: { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'none' } },
        slideRight: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'none' } },
        slideUp: { '0%': { transform: 'translateY(100%)' }, '100%': { transform: 'none' } },
        reveal: { '0%': { clipPath: 'inset(0 0 100% 0)' }, '100%': { clipPath: 'inset(0 0 0 0)' } },
      },
      animation: {
        'fade-up': 'fadeUp .8s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fadeIn .6s ease both',
        shimmer: 'shimmer 1.6s linear infinite',
        'slide-left': 'slideLeft .38s cubic-bezier(.2,.7,.2,1) both',
        'slide-right': 'slideRight .38s cubic-bezier(.2,.7,.2,1) both',
        'slide-up': 'slideUp .35s cubic-bezier(.2,.7,.2,1) both',
        reveal: 'reveal 1.1s cubic-bezier(.7,0,.2,1) both',
      },
    },
  },
  plugins: [],
};
export default config;
