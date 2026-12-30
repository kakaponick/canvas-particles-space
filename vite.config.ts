import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { createRequire } from 'module'
import { pathToFileURL } from 'url'

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// The inline marks public/index.md uses: `code` and bare links
const inlineHtml = (text: string) => escapeHtml(text)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/(^|\s)(https:\/\/[^\s<]+)/g, '$1<a href="$2">$2</a>')

// The blocks public/index.md uses: headings, paragraphs, one-level lists and indented code
function markdownToHtml (markdown: string) {
  return markdown.replace(/\r\n/g, '\n').trim().split(/\n{2,}/).map(block => {
    const heading = /^(#{1,3}) (.*)$/.exec(block)
    if (heading) return `<h${heading[1].length}>${inlineHtml(heading[2])}</h${heading[1].length}>`
    const rows = block.split('\n')
    if (rows.every(row => row.startsWith('- '))) return `<ul>${rows.map(row => `<li>${inlineHtml(row.slice(2))}</li>`).join('')}</ul>`
    if (rows.every(row => row.startsWith('    '))) return `<pre>${rows.map(row => inlineHtml(row.slice(4))).join('\n')}</pre>`
    return `<p>${inlineHtml(rows.join(' '))}</p>`
  }).join('\n')
}

// public/index.md goes into the page's HTML as plain markup where the scene will stand, so a reader that runs no script
// (an agent fetching the address as text, a browser with scripts off) learns what the page is, from a description
// written once. Not a <noscript>: the text extractors such agents use throw it away
function describePage (): Plugin {
  return {
    name: 'describe-page',
    transformIndexHtml (html) {
      if (!html.includes('<!--page-description-->')) throw new Error('index.html has no place for the page description')
      return html.replace('<!--page-description-->', markdownToHtml(fs.readFileSync(path.resolve(import.meta.dirname, 'public/index.md'), 'utf8')))
    }
  }
}

const FILM_TIMES = 'virtual:film-times'
const FILMS = path.resolve(import.meta.dirname, 'films')
// What of films/ the times are read from: a film folder's meta.json, a scratch film loose at the top
const TIMED_FILE = /^(?:[^/]+\/meta\.json|[^/]+\.(?:js|json))$/i

// When each film of films/ was created, in milliseconds, for the order of the page's library (film_library.ts): a
// folder's from its meta.json's "created" (films/README.md), by the folder's name; a scratch film's (a draft of the
// live page, out of git, with no meta.json) from its file's date on disk, by the file's name, its own since a draft
// lives only on that disk (a file system that keeps no creation date gives the last change). Read here, not imported
// from each meta.json, so a film without "created" goes to the list's end rather than failing the build: films.mjs
// check, in pnpm lint, asks for it and says how to give it
function readFilmTimes () {
  const films: Record<string, number> = {}
  const scratch: Record<string, number> = {}
  for (const entry of fs.readdirSync(FILMS, { withFileTypes: true })) {
    const where = path.join(FILMS, entry.name)
    if (entry.isDirectory()) {
      let stamp: unknown
      try {
        stamp = JSON.parse(fs.readFileSync(path.join(where, 'meta.json'), 'utf8')).created
      } catch {
        continue
      }
      const time = typeof stamp === 'string' ? Date.parse(stamp) : NaN
      if (Number.isFinite(time)) films[entry.name.toLowerCase()] = time
    } else if (TIMED_FILE.test(entry.name)) {
      const stat = fs.statSync(where)
      scratch[entry.name.toLowerCase()] = Math.round(stat.birthtimeMs || stat.mtimeMs)
    }
  }
  return { films, scratch }
}

function filmTimes (): Plugin {
  return {
    name: 'film-times',
    resolveId: id => id === FILM_TIMES ? `\0${FILM_TIMES}` : null,
    load: id => id === `\0${FILM_TIMES}` ? `export default ${JSON.stringify(readFilmTimes())}` : null,
    // Keeps the library current while the dev server runs
    configureServer (server) {
      const refresh = (file: string) => {
        if (!TIMED_FILE.test(path.relative(FILMS, file).replace(/\\/g, '/'))) return
        const module = server.moduleGraph.getModuleById(`\0${FILM_TIMES}`)
        if (module) void server.reloadModule(module)
      }
      server.watcher.on('add', refresh)
      server.watcher.on('unlink', refresh)
      server.watcher.on('change', file => { if (file.endsWith('meta.json')) refresh(file) })
    }
  }
}

const FILM_LENGTHS = 'virtual:film-lengths'
// What of films/ a film's length is read from: any film file, and a meta.json, which names a folder's own
const LENGTH_FILE = /\.(?:js|json)$/i

// How long each film of films/ runs, seconds by its folder's name, and the scenes of each reel, for the library's list
// (films_card.tsx) and the palette (deck/found_films.ts): planned here by the page's own planners
// (scripts/film_lengths.mjs), so both are told without the page fetching a film. A film that does not plan has none, and the build goes on
function filmLengths (): Plugin {
  // In its own process, started with the build: planning every film takes the processor for seconds, in which this one
  // reads the page's modules
  const read = () => new Promise<string>((resolve, reject) => {
    execFile(process.execPath, [path.resolve(import.meta.dirname, 'scripts/film_lengths.mjs'), '--json'], { encoding: 'utf8', windowsHide: true }, (error, told) => { if (error) reject(error); else resolve(told) })
  })
  let started: Promise<string> | null = null
  return {
    name: 'film-lengths',
    resolveId: id => id === FILM_LENGTHS ? `\0${FILM_LENGTHS}` : null,
    buildStart () {
      if (this.meta.watchMode) return
      started = read()
      // A failure is told where the module is loaded
      started.catch(() => {})
    },
    load: async id => id === `\0${FILM_LENGTHS}` ? `export const { lengths, scenes } = ${await (started ?? read())}` : null,
    // A film written or changed while the dev server runs tells its new length at once
    configureServer (server) {
      const refresh = (file: string) => {
        if (!LENGTH_FILE.test(file) || path.relative(FILMS, file).startsWith('..')) return
        const module = server.moduleGraph.getModuleById(`\0${FILM_LENGTHS}`)
        if (module) void server.reloadModule(module)
      }
      server.watcher.on('add', refresh)
      server.watcher.on('unlink', refresh)
      server.watcher.on('change', refresh)
    }
  }
}

const OPENING = 'virtual:opening'
const OPENING_FILM = path.resolve(FILMS, 'opening/opening.json')

// The page's opening is a film, films/opening/opening.json, played over the page's own settings (src/lib/opening.ts).
// Planned here by planFilm (bundled for Node as the audit bundles it), so the page's first script carries its tracks
// and not the planner: what the film sets at its start, its tracks as planned, the second its first shot ends at (the
// scene is the viewer's from then on) and, for each track, whether it comes back to its setting's default
async function planOpening () {
  const esbuild = createRequire(import.meta.url)('esbuild') as { build: (options: Record<string, unknown>) => Promise<unknown> }
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-opening-')), 'planner.mjs')
  try {
    await esbuild.build({
      stdin: {
        contents: `export { planFilm } from ${JSON.stringify(path.resolve(import.meta.dirname, 'src/lib/film.ts').replace(/\\/g, '/'))}
export { DEFAULT_PRESET } from ${JSON.stringify(path.resolve(import.meta.dirname, 'src/store/preset_store.ts').replace(/\\/g, '/'))}`,
        resolveDir: import.meta.dirname,
        loader: 'ts'
      },
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
    })
    const planner = await import(`${pathToFileURL(out).href}?${Date.now()}`) as {
      planFilm: (film: unknown) => {
        duration: number
        shots: { to: number }[]
        settings: Record<string, unknown>
        tracks: { key: string, values: number[], toggle: boolean, color: boolean, words?: string[] }[]
        notes: string[]
      }
      DEFAULT_PRESET: { settings: Record<string, unknown> }
    }
    const film = JSON.parse(fs.readFileSync(OPENING_FILM, 'utf8')) as { settings?: Record<string, unknown> }
    const plan = planner.planFilm(film)
    for (const note of plan.notes) console.warn(`films/opening: ${note}`)
    const defaults = planner.DEFAULT_PRESET.settings
    return {
      duration: plan.duration,
      ready: plan.shots[0]?.to ?? plan.duration,
      settings: Object.fromEntries(Object.keys(film.settings ?? {}).map(key => [key, plan.settings[key]])),
      tracks: plan.tracks,
      lands: plan.tracks.map(track => !track.toggle && !track.color && !track.words && track.values[track.values.length - 1] === defaults[track.key])
    }
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

function openingFilm (): Plugin {
  return {
    name: 'opening-film',
    resolveId: id => id === OPENING ? `\0${OPENING}` : null,
    async load (id) {
      if (id !== `\0${OPENING}`) return null
      this.addWatchFile(OPENING_FILM)
      return `export default ${JSON.stringify(await planOpening())}`
    },
    // The opening as it is written is the opening the dev server's page plays
    configureServer (server) {
      server.watcher.on('change', file => {
        if (path.resolve(file) !== OPENING_FILM) return
        const module = server.moduleGraph.getModuleById(`\0${OPENING}`)
        if (module) void server.reloadModule(module)
      })
    }
  }
}

// Text of a shader in a template literal, by a word every one of them has
const SHADER_WORD = /\b(?:float|vec[234]|void|uniform|texture(?:2D)?|gl_\w+)\b/

// One template literal's text between `from` and `to` with the comments and the indents of its lines gone, as cuts
// [from, to). `parts` are its pieces of text; a comment an interpolation stands in is kept whole, as is what follows
// that interpolation on its line
function bareCuts (code: string, parts: { start: number, end: number }[]) {
  const cuts: [number, number][] = []
  let inComment = false
  parts.forEach(({ start, end }, index) => {
    let at = start
    let lineStart = false
    if (inComment) {
      const next = code.indexOf('\n', start)
      if (next < 0 || next >= end) return
      at = next + 1
      lineStart = true
      inComment = false
    }
    while (at < end) {
      const next = code.indexOf('\n', at)
      const whole = next >= 0 && next < end
      const stop = whole ? next : end
      const line = code.slice(at, stop)
      const slashes = line.indexOf('//')
      // The last piece of a line goes on past an interpolation, unless the literal ends here
      const goesOn = !whole && index < parts.length - 1
      if (slashes >= 0 && goesOn) inComment = true
      const text = slashes >= 0 && !goesOn ? line.slice(0, slashes) : line
      // A line a backslash carries on is one with the next, which keeps a space from it
      const carried = lineStart && code[at - 2] === '\\'
      if (lineStart && whole && !carried && text.trim() === '') cuts.push([at, next + 1])
      else {
        const indent = lineStart && !carried ? line.length - line.trimStart().length : 0
        if (indent > 0) cuts.push([at, at + indent])
        const kept = whole ? text.trimEnd().length : text.length
        if (kept < line.length && !(slashes >= 0 && goesOn)) cuts.push([at + Math.max(kept, indent), stop])
      }
      if (!whole) return
      at = next + 1
      lineStart = true
    }
  })
  return cuts
}

// The shaders go to the visitor as the card's compiler reads them: their comments and indents, a third of the first
// script on the wire, stay in the sources. No token of a shader changes
function bareShaders (): Plugin {
  return {
    name: 'bare-shaders',
    apply: 'build',
    enforce: 'post',
    transform (code, id) {
      if (!/\/src\/lib\/.*\.ts(?:\?|$)/.test(id.replace(/\\/g, '/')) || !code.includes('`')) return null
      const cuts: [number, number][] = []
      const walk = (node: unknown) => {
        if (Array.isArray(node)) return node.forEach(walk)
        if (!node || typeof node !== 'object') return
        const { type, quasis } = node as { type?: string, quasis?: { start: number, end: number, value: { raw: string } }[] }
        if (type === 'TemplateLiteral' && quasis && quasis.some(({ value }) => value.raw.includes('\n')) && quasis.some(({ value }) => SHADER_WORD.test(value.raw))) {
          // A piece's place in the code: some parsers count the marks round it, its raw text does not
          cuts.push(...bareCuts(code, quasis.map(({ start, value: { raw } }) => {
            const from = code.startsWith(raw, start) ? start : start + 1
            return { start: from, end: from + raw.length }
          })))
        }
        for (const [key, child] of Object.entries(node)) if (key !== 'parent') walk(child)
      }
      walk(this.parse(code))
      if (cuts.length === 0) return null
      cuts.sort((a, b) => a[0] - b[0])
      let out = ''
      let at = 0
      for (const [from, to] of cuts) {
        out += code.slice(at, from)
        at = to
      }
      return { code: out + code.slice(at), map: null }
    }
  }
}

// What the page's HTML does before the first script has come:
// - it starts the workers that make the tables of the hole's light (tables_aside.ts takes them), a second of work the
//   scene waits for, while that script is still on its way
// - its stylesheet stands after the loading ring, which is drawn without waiting for it; the script, run once the
//   stylesheet is in, never draws the page bare
// - it opens itself again when that script does not come: for a minute and a half of a deploy a server may hand out the
//   new page and another not have its script yet, or the old page whose script is gone
function earlyPage (): Plugin {
  return {
    name: 'early-page',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler (html, { bundle }) {
        const worker = Object.keys(bundle ?? {}).find(name => /table_worker-[\w-]+\.js$/.test(name))
        if (!worker) throw new Error('the build has no table_worker')
        const start = `window.lightTables=Promise.all([0,1,2,3].map(n=>new Promise((ok,no)=>{const w=new Worker('/${worker}',{type:'module',name:n+'/4'});w.onmessage=e=>{e.data?ok(e.data):w.terminate()};w.onerror=no})));lightTables.catch(()=>{})`
        const sheet = /\s*<link rel="stylesheet"[^>]*>/.exec(html)
        if (!sheet) throw new Error('the page has no stylesheet')
        const first = '<script type="module"'
        const again = 'let n=+(sessionStorage.firstTries||0);if(n<5){sessionStorage.firstTries=n+1;setTimeout(()=>location.reload(),1500)}'
        if (!html.includes(first)) throw new Error('the page has no first script')
        return html.replace(first, `${first} onload="sessionStorage.removeItem('firstTries')" onerror="${again}"`).replace(sheet[0], '').replace('</head>', `  <script>${start}</script>\n</head>`).replace(/(\s*)<\/body>/, (end, space: string) => `${space}  ${sheet[0].trim()}${end}`)
      }
    }
  }
}

const ICONS = /\/lucide-react\/dist\/esm\/lucide-react\.js$/
// The icon package is one module that names its 1 600 icons, a module each: a build would read every one, two thirds of
// its modules, to drop all but the few dozen the page draws. Only those the sources import stay named in it
function drawnIcons (): Plugin {
  return {
    name: 'drawn-icons',
    apply: 'build',
    enforce: 'pre',
    transform (code, id) {
      if (!ICONS.test(id)) return null
      const drawn = new Set<string>()
      for (const file of fs.readdirSync(path.resolve(import.meta.dirname, 'src'), { recursive: true, encoding: 'utf8' })) {
        if (!/\.tsx?$/.test(file)) continue
        for (const [, names] of fs.readFileSync(path.resolve(import.meta.dirname, 'src', file), 'utf8').matchAll(/import (?:type )?\{([^}]*)\} from 'lucide-react'/g)) {
          for (const name of names.split(',')) drawn.add(name.trim().replace(/^type /, '').split(' as ')[0])
        }
      }
      return { code: code.split('\n').filter(line => !/from '\.\/icons\//.test(line) && !line.startsWith('export { index') ? true : [...line.matchAll(/default as (\w+)/g)].some(([, name]) => drawn.has(name))).join('\n'), map: null }
    }
  }
}

export default defineConfig({
  plugins: [react(), drawnIcons(), describePage(), filmTimes(), filmLengths(), openingFilm(), bareShaders(), earlyPage()],
  // The tables' worker waits for the browser's store at its top level, which only a module may
  worker: { format: 'es' },
  // The first script has a name of its own: the worker hands it out packed beforehand (worker/site.mjs)
  build: { rollupOptions: { output: { entryFileNames: 'assets/first-[hash].js' } } },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src')
    }
  },
  // A task's scratch/ (CLAUDE.md, "Working here") is no part of the page: bundles, logs and stills the dev
  // server need not watch
  server: { watch: { ignored: ['**/scratch/**'] } }
})
