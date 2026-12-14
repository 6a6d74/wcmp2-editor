/** @type {import('tailwindcss').Config} */

// Colours come from CSS variables (src/theme-colors.css), one set per theme,
// so every utility class (gray-300, blue-600 …) follows the selected theme.
//   gray  — neutrals; 100 is the page, 900 is ink
//   blue  — the one colour that means "you can act here", and the grade ramp
//   red   — errors only, never "required"
//   green / amber — success and warning
const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const scale = name =>
  Object.fromEntries(steps.map(s => [s, `rgb(var(--${name}-${s}) / <alpha-value>)`]));
const token = name => `rgb(var(--${name}) / <alpha-value>)`;

const gray = scale('gray');
const blue = scale('blue');
const red = scale('red');
const green = scale('green');
const amber = scale('amber');

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gray,
        slate: gray,
        blue,
        red,
        green,
        emerald: green,
        amber,
        yellow: amber,
        // "white" is the surface colour: white in light themes, dark in dark ones.
        white: token('surface'),
        paper: token('paper'),
        ink: token('ink'),
        // Text on a filled accent (blue, red) button.
        'on-accent': token('on-accent'),
        scrim: token('scrim'),
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        DEFAULT: 'var(--radius)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        full: 'var(--radius-full)',
      },
      boxShadow: {
        sm: 'var(--shadow-sheet)',
        DEFAULT: 'var(--shadow-sheet)',
        md: 'var(--shadow-sheet)',
        lg: 'var(--shadow-lift)',
        xl: 'var(--shadow-lift)',
        '2xl': 'var(--shadow-lift)',
        sheet: 'var(--shadow-sheet)',
        lift: 'var(--shadow-lift)',
      },
    },
  },
  plugins: [],
}
