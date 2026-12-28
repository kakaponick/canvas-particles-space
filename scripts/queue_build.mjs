// The queue's page (queue.mjs) out of its sources, src/queue: React and shadcn's components, joined into one file that
// needs nothing beside it. It is built when it is asked for and its sources have changed since, in about a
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

// Inter's letters, Latin and Cyrillic, within the page: a snapshot then needs nothing beside it
const INTER = path.join(root, 'node_modules', '@fontsource-variable', 'inter', 'files')
const face = (set, range) => `@font-face { font-family: 'Inter Variable'; font-weight: 100 900; src: url(data:font/woff2;base64,${fs.readFileSync(path.join(INTER, `inter-${set}-wght-normal.woff2`)).toString('base64')}) format('woff2-variations'); unicode-range: ${range}; }`
async function styled () {
  const [{ compile, optimize }, { Scanner }] = await Promise.all([import('@tailwindcss/node'), import('@tailwindcss/oxide')])
  const wind = await compile(fs.readFileSync(path.join(FROM, 'queue.css'), 'utf8'), { base: FROM, onDependency () {} })
  const css = wind.build(new Scanner({ sources: wind.sources }).scan())
  return `${face('latin', 'U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+20AC, U+2122, U+2212')}${face('cyrillic', 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116')}${optimize(css, { minify: true }).code}`
}

async function build () {
  const { build: join } = await import('esbuild')
  const [script, style] = await Promise.all([
    join({ entryPoints: [path.join(FROM, 'main.tsx')], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', jsx: 'automatic', tsconfig: path.join(root, 'tsconfig.json'), define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none', logLevel: 'silent' }),
    styled()
  ])
  return `<!doctype html>
<html lang="ru" class="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0a0a0a">
<title>Поды и задачи</title>
<link rel="icon" id="icon" href="data:,">
<style>${style}</style>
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
