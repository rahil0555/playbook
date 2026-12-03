import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

/**
 * Tailwind is scoped to PlayLab so it can live next to another Tailwind (or
 * non-Tailwind) app without collisions:
 *  - `important: '.pl-root.pl-root'` scopes every utility under the PlayLab root element. The class is doubled on
 *    purpose: it raises specificity to (0,3,0) so utilities beat PlayLab's own reset (0,2,1), which in turn
 *    beats ordinary host rules such as `button {}` or `.app button {}`.
 *  - `preflight: false` means no global reset leaks out; a scoped reset lives in
 *    src/playlab/styles/playlab.css
 */
export default {
  content: ['./src/playlab/**/*.{ts,tsx}', './src/standalone/**/*.{ts,tsx}', './index.html'],
  important: '.pl-root.pl-root',
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        // "Toybox & Candy" system: high-saturation toy faces, each with a darker bottom lip.
        // The scale lives in CSS variables (see styles/playlab.css and lib/theme.ts) so hosts can re-brand
        // via the `theme` prop. The toy faces and darker bottom lips are defined in lib/accents.ts.
        brand: Object.fromEntries(
          [50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((n) => [n, `rgb(var(--pl-brand-${n}) / <alpha-value>)`]),
        ),
        cream: '#ffffff',
        ink: { DEFAULT: '#0F172A', soft: '#334155' },
        // Cherry Pop
        coral: { 100: '#FFE4E6', 300: '#FDA4AF', 500: '#FF3B5C', 700: '#BE123C' },
        // Superstar Gold
        sun: { 100: '#FEF3C7', 300: '#FDE047', 500: '#FACC15', 700: '#854D0E' },
        // Cobalt Splash
        sky: { 100: '#DBEAFE', 300: '#93C5FD', 500: '#3B82F6', 700: '#1D4ED8' },
        // Grape Fizz
        plum: { 100: '#EDE9FE', 300: '#C4B5FD', 500: '#8B5CF6', 700: '#6D28D9' },
      },
      fontFamily: {
        // Andika is designed for early literacy: single-storey a/g, clear I/l.
        body: ['Andika', 'ui-rounded', 'system-ui', 'sans-serif'],
        display: ['"Fredoka Variable"', 'Andika', 'ui-rounded', 'system-ui', 'sans-serif'],
      },
      borderRadius: { '4xl': '2rem', '5xl': '2.5rem' },
      boxShadow: {
        soft: '0 2px 0 rgba(18,49,44,0.04), 0 10px 24px -12px rgba(18,49,44,0.22)',
        chunk: '0 5px 0 rgba(18,49,44,0.16)',
      },
    },
  },
  plugins: [
    // `short:` = a landscape phone. Wide enough for a one-row header, but only ~320-412 px tall, so the chrome
    // (header, title sign, instruction) has to shrink or the game area is pushed off the screen. It is a variant
    // rather than a `screens` entry on purpose: a `raw` screen stops Tailwind sorting `min-[...]` width variants.
    plugin(({ addVariant }) => {
      addVariant('short', '@media (max-height: 480px)');
    }),
  ],
} satisfies Config;
