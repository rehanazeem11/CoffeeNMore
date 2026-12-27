/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FAF6F0',
          100: '#F5ECE1',
          200: '#EFE4D3',
          300: '#E5D5C0',
          400: '#D5C0A5',
        },
        espresso: {
          DEFAULT: '#2B1B12',
          900: '#2B1B12',
          800: '#3D281C',
          700: '#543B2B',
          600: '#6C4F3B',
          500: '#8C6F5B',
          400: '#AFA093',
          300: '#C8BEB5',
          200: '#DFD8D1',
          100: '#EFECE9',
        },
        terracotta: {
          DEFAULT: '#C8553D',
          hover: '#B34731',
          dark: '#993B27',
          light: '#F8ECE8',
          soft: '#E37A65',
        },
        sage: {
          DEFAULT: '#7A8F6B',
          hover: '#687B5B',
          light: '#EFF3ED',
          dark: '#586A4C',
        },
        egg: {
          DEFAULT: '#D99B26',
          light: '#FDF6E7',
        },
        meat: {
          DEFAULT: '#C73838',
          light: '#FDECEB',
        },
        latte: '#F3ECE2',
      },
      fontFamily: {
        serif: ['"Bodoni Moda"', 'Playfair Display', 'Didot', 'Georgia', 'serif'],
        display: ['"Bodoni Moda"', 'Playfair Display', 'serif'],
        sans: ['"DM Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '20px',
        '3xl': '24px',
        '4xl': '28px',
      },
      boxShadow: {
        'warm-sm': '0 2px 8px rgba(43, 27, 18, 0.04)',
        'warm-md': '0 6px 18px rgba(43, 27, 18, 0.07)',
        'warm-lg': '0 12px 30px rgba(43, 27, 18, 0.10)',
        'float': '0 16px 36px -6px rgba(43, 27, 18, 0.16)',
        'glass': '0 8px 32px 0 rgba(43, 27, 18, 0.06)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'steam': 'steam 2s ease-out infinite',
      },
      keyframes: {
        steam: {
          '0%': { transform: 'translateY(0) scaleX(1)', opacity: '0.7' },
          '50%': { transform: 'translateY(-6px) scaleX(1.15)', opacity: '0.4' },
          '100%': { transform: 'translateY(-14px) scaleX(1.3)', opacity: '0' },
        }
      }
    },
  },
  plugins: [],
}
