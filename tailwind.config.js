/** @type {import('tailwindcss').Config} */

// "Chart paper" palette. The stock Tailwind scales are remapped so every
// existing utility class (gray-300, blue-600 …) picks up the new identity.
//   gray  — cool isobar neutrals; 100 is chart paper, 900 is ink
//   blue  — cold front: the only colour that means "you can act here".
//           Also the single-hue ramp for quality grades A–F.
//   red   — warm front: errors only, never "required"
//   green / amber — success and warning, muted to sit with the rest
const gray = {
  50: '#F6F8FA',
  100: '#EEF2F5',
  200: '#DDE4EA',
  300: '#AEBAC6',
  400: '#647689',
  500: '#55687B',
  600: '#475A6E',
  700: '#34475A',
  800: '#243649',
  900: '#18293B',
  950: '#0F1C2A',
};

const blue = {
  50: '#EEF3FC',
  100: '#DCE6F9',
  200: '#B9CDF2',
  300: '#8DADE8',
  400: '#5E88DA',
  500: '#3A6BD0',
  600: '#1F55C4',
  700: '#1A47A6',
  800: '#173B86',
  900: '#142F68',
  950: '#0E2149',
};

const red = {
  50: '#FCF1EF',
  100: '#F8DFDA',
  200: '#F0BDB3',
  300: '#E59383',
  400: '#D46A55',
  500: '#C44A33',
  600: '#B8321F',
  700: '#962819',
  800: '#752015',
  900: '#5A1A12',
  950: '#3A100B',
};

const green = {
  50: '#EEF7F2',
  100: '#D6EEE0',
  200: '#AEDCC2',
  300: '#7CC39E',
  400: '#4DA77B',
  500: '#2E8B61',
  600: '#217451',
  700: '#1B5E42',
  800: '#164A35',
  900: '#113A2A',
  950: '#0A241A',
};

const amber = {
  50: '#FDF6E9',
  100: '#FAEACB',
  200: '#F3D293',
  300: '#EAB55A',
  400: '#DD9A2E',
  500: '#C7801A',
  600: '#A66612',
  700: '#855010',
  800: '#683F0F',
  900: '#52320E',
  950: '#2F1C07',
};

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
        paper: gray[100],
        ink: gray[900],
      },
      fontFamily: {
        sans: [
          '"Atkinson Hyperlegible Next Variable"',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'sans-serif',
        ],
        mono: [
          '"Atkinson Hyperlegible Mono Variable"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      borderRadius: {
        sm: '2px',
        DEFAULT: '3px',
        md: '4px',
        lg: '6px',
        xl: '8px',
      },
      boxShadow: {
        sheet: '0 1px 0 rgba(24, 41, 59, 0.04), 0 0 0 1px rgba(24, 41, 59, 0.06)',
        lift: '0 12px 32px -8px rgba(15, 28, 42, 0.28), 0 0 0 1px rgba(24, 41, 59, 0.08)',
      },
    },
  },
  plugins: [],
}
