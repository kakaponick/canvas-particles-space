/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    // Tables of numbers, a megabyte: no classes there, but a build would search every number for one
    '!./src/lib/*_table.ts',
    // The queue's page is built apart, by its own (scripts/queue_build.mjs)
    '!./src/queue/**'
  ],
  theme: {
    // Tailwind's own five in rem, the deck's measure: a window too small for the text it is read at folds as a phone's
    // does. A media query's rem is the browser's font size, never a root style of the page. All five or none: with px
    // among them Tailwind writes no max-* variant. md is NARROW of use_narrow.ts and the queries of index.css
    screens: { sm: '40rem', md: '48rem', lg: '64rem', xl: '80rem', '2xl': '96rem' },
    extend: {
      colors: {
        // The shell has no hue: the picture beside it is judged by eye, and a tinted surround would shift its white.
        // Three steps of carbon, two rules, three inks: the third still reads as text (4.5 to 1 and over) on every
        // ground of the shell, a row under the pointer included
        carbon: '#0b0b0b',
        surface: '#121212',
        raised: '#1b1b1b',
        rule: '#2c2c2c',
        'rule-strong': '#4d4d4d',
        ink: '#e9e7e2',
        'ink-2': '#b4b2ad',
        'ink-3': '#8f8e8a',
        // Hue is data alone, one colour a job. A setting above its default or below takes the scene's Doppler tints
        // (Flight Tint Ahead and Behind): light from what comes and what goes
        up: '#8fbcff',
        down: '#ff9169',
        // Time: a film's playhead and the played part of its seek bar
        now: '#f1c15b',
        // What is wrong, and what cannot be taken back
        danger: '#ff6f6f',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))'
      },
      fontFamily: {
        // Names in the films' caption face, which holds Latin, Cyrillic and Greek; numbers in a face of one width
        sans: ['Noto Sans', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'ui-monospace', 'monospace']
      },
      fontSize: {
        // A panel's or a dialog's name, a row's name, a number, a note: each a step larger where the screen is
        // a phone's, held at arm's length (index.css)
        title: ['var(--type-title)', '1.25rem'],
        label: ['var(--type-label)', 'var(--type-line)'],
        data: ['var(--type-data)', 'var(--type-line)'],
        micro: ['var(--type-micro)', '1rem']
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      }
    }
  },
  plugins: []
}
