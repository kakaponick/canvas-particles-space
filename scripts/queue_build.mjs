// The queue's page (queue.mjs) out of its sources, src/queue: React and shadcn's components, joined into one file that
// needs nothing beside it but its fonts. It is built when it is asked for and its sources have changed since, in about a
// second, so nothing built is kept in git and a landing shows at once.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FROM = path.join(root, 'src', 'queue')
const each = folder => fs.readdirSync(folder, { withFileTypes: true }).flatMap(one => one.isDirectory() ? each(path.join(folder, one.name)) : [path.join(folder, one.name)])
// When the page's sources last changed: a page that is open loads itself anew by it
let stamped = { at: 0, stamp: 0 }
export function pageStamp () {
  if (Date.now() - stamped.at > 1000) {
    try { stamped = { at: Date.now(), stamp: Math.max(...[...each(FROM), fileURLToPath(import.meta.url)].map(file => fs.statSync(file).mtimeMs)) } } catch { /* a landing is writing them */ }
  }
  return stamped.stamp
}

// shadcn's tokens as Tailwind's names (queue.css gives their values)
const token = name => `hsl(var(--${name}) / <alpha-value>)`
const pair = name => ({ DEFAULT: token(name), foreground: token(`${name}-foreground`) })
const tailwind = {
  darkMode: ['class'],
  content: [`${FROM.replaceAll('\\', '/')}/**/*.{ts,tsx}`],
  theme: {
    extend: {
      colors: {
        background: token('background'), foreground: token('foreground'), border: token('border'), input: token('input'), ring: token('ring'), now: token('now'),
        card: pair('card'), primary: pair('primary'), secondary: pair('secondary'), muted: pair('muted'), accent: pair('accent'),
        destructive: { ...pair('destructive'), text: token('destructive-text') }
      },
      borderRadius: { lg: 'var(--radius)', md: 'calc(var(--radius) - 2px)', sm: 'calc(var(--radius) - 4px)' },
      fontFamily: { sans: ['Noto Sans', 'system-ui', 'sans-serif'] }
    }
  }
}

async function build () {
  const [{ build: join }, { default: postcss }, { default: wind }] = await Promise.all([import('esbuild'), import('postcss'), import('tailwindcss')])
  const css = path.join(FROM, 'queue.css')
  const [script, style] = await Promise.all([
    join({ entryPoints: [path.join(FROM, 'main.tsx')], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', jsx: 'automatic', tsconfig: path.join(root, 'tsconfig.json'), define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none', logLevel: 'silent' }),
    postcss([wind(tailwind)]).process(fs.readFileSync(css, 'utf8'), { from: css })
  ])
  return `<!doctype html>
<html lang="ru" class="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Поды и задачи</title>
<link rel="icon" id="icon" href="data:,">
<style>${style.css}</style>
</head>
<body>
<div id="root"></div>
<script>window.SNAPSHOT = /*SNAPSHOT*/null</script>
<script>${script.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>
</body>
</html>
`
}

let built = { stamp: -1, page: null }
// `shot`: a state for the page to stand still at. A source that does not build leaves the last page that did
export async function page (shot = null) {
  const stamp = pageStamp()
  if (built.stamp !== stamp) {
    const now = { stamp, page: build() }
    const before = built
    built = now
    now.page.catch(() => { if (built === now && before.page) built = { ...before, stamp } })
  }
  return (await built.page).replace('/*SNAPSHOT*/null', () => shot ? JSON.stringify(shot).replaceAll('<', '\\u003c') : 'null')
}
