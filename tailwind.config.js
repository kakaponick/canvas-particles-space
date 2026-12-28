// A colour of src/index.css that takes an opacity
const tone = name => `oklch(var(${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    // Tables of numbers, a megabyte: no classes there, but a build would search every number for one
    '!./src/lib/*_table.ts'
  ],
  theme: {
    // Tailwind's own five in rem, the deck's measure: a window too small for the text it is read at folds as a phone's
    // does. A media query's rem is the browser's font size, never a root style of the page. All five or none: with px
    // among them Tailwind writes no max-* variant. md is NARROW of use_narrow.ts and the queries of index.css
    screens: { sm: '40rem', md: '48rem', lg: '64rem', xl: '80rem', '2xl': '96rem' },
    extend: {
      // shadcn's names, their values the preset's (src/index.css)
      colors: {
        background: tone('--background'),
        foreground: tone('--foreground'),
        card: tone('--card'),
        'card-foreground': tone('--card-foreground'),
        // A card's header, and the ground of whatever surface an element stands on, for what covers a part of it
        'card-head': tone('--card-head'),
        surface: tone('--surface'),
        // Under the pointer: weaker than what is chosen (`muted`, `accent`)
        hover: 'var(--hover)',
        popover: tone('--popover'),
        'popover-foreground': tone('--popover-foreground'),
        primary: tone('--primary'),
        'primary-foreground': tone('--primary-foreground'),
        secondary: tone('--secondary'),
        'secondary-foreground': tone('--secondary-foreground'),
        muted: tone('--muted'),
        'muted-foreground': tone('--muted-foreground'),
        accent: tone('--accent'),
        'accent-foreground': tone('--accent-foreground'),
        destructive: tone('--destructive'),
        ring: tone('--ring'),
        // White over any ground, a tenth of it and more
        border: 'var(--border)',
        input: 'var(--input)',
        'input-fill': 'var(--input-fill)',
        // The third ink, which the preset has not: what cannot be pressed, a row that changes nothing. It still reads as
        // text, 4.5 to 1 and over, on every ground of the shell, a row under the pointer included
        'subtle-foreground': tone('--subtle-foreground'),
        // Hue is data alone, one colour a job. A setting above its default or below takes the scene's Doppler tints
        // (Flight Tint Ahead and Behind): light from what comes and what goes
        up: '#8fbcff',
        down: '#ff9169',
        // Time: a film's playhead and the played part of its seek bar
        now: '#f1c15b'
      },
      fontFamily: {
        // The preset's faces: Oxanium for names, JetBrains Mono for headings and numbers. Oxanium has no Cyrillic or Greek:
        // those letters are the films' caption face's, which ships with the page
        sans: ['Oxanium', 'Noto Sans', 'system-ui', 'sans-serif'],
        heading: ['JetBrains Mono', 'ui-monospace', 'monospace'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace']
      },
      fontSize: {
        // A panel's or a dialog's name, a row's name, a number, a note: each a step larger where the screen is
        // a phone's, held at arm's length (index.css)
        title: ['var(--type-title)', '1.25rem'],
        label: ['var(--type-label)', 'var(--type-line)'],
        data: ['var(--type-data)', 'var(--type-line)'],
        micro: ['var(--type-micro)', '1rem']
      },
      // The preset has no corners: its round forms are `rounded-full`
      borderRadius: { sm: '0', DEFAULT: '0', md: '0', lg: '0', xl: '0' }
    }
  },
  plugins: []
}
