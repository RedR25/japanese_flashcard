/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { paper: v('paper'), card: v('card'), ink: v('ink'), muted: v('muted'), line: v('line'), seal: v('seal'), jade: v('jade'),
        fg: v('fg'), 'on-fg': v('on-fg'), pop: v('pop'), shade: v('shade'), flame: v('flame') },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Instrument Serif"', 'serif'],
        ja: ['"Noto Serif JP"', 'serif'],
        zh: ['"Noto Serif SC"', 'serif'],
      },
    },
  },
  plugins: [],
};
