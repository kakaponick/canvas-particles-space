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

// The page's own HTML says what the page is to a reader that runs no script (an agent that fetches the
// address as text, a browser with scripts off): public/index.md is put, as plain markup, where the scene
// will stand, so the description is written once. It is markup and not a <noscript>, because the text
// extractors such agents use throw a <noscript> away
function describePage (): Plugin {
  return {
    name: 'describe-page',
    transformIndexHtml (html) {
      if (!html.includes('<!--page-description-->')) throw new Error('index.html has no place for the page description')
      return html.replace('<!--page-description-->', markdownToHtml(fs.readFileSync(path.resolve(__dirname, 'public/index.md'), 'utf8')))
    }
  }
}

const FILM_TIMES = 'virtual:film-times'
const FILMS = path.resolve(__dirname, 'films')
// What of films/ the times are read from: a film folder's meta.json, a scratch film loose at the top
const TIMED_FILE = /^(?:[^/]+\/meta\.json|[^/]+\.(?:js|json))$/i

// When each film of films/ was created, in milliseconds, for the order of the page's library
// (film_library.ts): a film folder's from its meta.json's "created" (films/README.md), by the folder's name; a
// scratch film's (a draft of the live page, out of git, with no meta.json) from its file's date on disk, by the
// file's name, a date that is its own since a draft lives only on the disk it was written on (a file system
// that keeps no creation date gives the last change). Read here and not imported from each meta.json, so a
// film without "created" goes to the list's end rather than failing the build: films.mjs check, in pnpm lint,
// is what asks for it, and says how to give it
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
    // A film made, changed or removed while the dev server runs takes its place in the library at once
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

// How long each film of films/ runs, seconds by its folder's name, for the library's list (film_mode.tsx):
// planned here by the page's own planners (scripts/film_lengths.mjs), so the list tells a length without the
// page fetching a film. A film that does not plan has none, and the build goes on
function filmLengths (): Plugin {
  // By a process of its own, started with the build: planning every film takes the processor for seconds, in which this
  // one reads the page's modules
  const read = () => new Promise<string>((resolve, reject) => {
    execFile(process.execPath, [path.resolve(__dirname, 'scripts/film_lengths.mjs'), '--json'], { encoding: 'utf8', windowsHide: true }, (error, told) => { if (error) reject(error); else resolve(told) })
  })
  let started: Promise<string> | null = null
  return {
    name: 'film-lengths',
    resolveId: id => id === FILM_LENGTHS ? `\0${FILM_LENGTHS}` : null,
    buildStart () {
      if (this.meta.watchMode) return
      started = read()
      // It is told where the module is loaded
      started.catch(() => {})
    },
    load: async id => id === `\0${FILM_LENGTHS}` ? `export default ${await (started ?? read())}` : null,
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

// The page's opening is a film, films/opening/opening.json, played over the page's own settings
// (src/lib/opening.ts). It is planned here, by the planner films are planned by (planFilm, bundled for Node
// as the audit bundles it), so the page's first script carries its tracks and not the planner: what the film
// sets at its start, its tracks as planned, the second its first shot ends at (the scene is the viewer's
// from then on) and, for each track, whether it comes back to its setting's default
async function planOpening () {
  const esbuild = createRequire(createRequire(import.meta.url).resolve('vite'))('esbuild') as { build: (options: Record<string, unknown>) => Promise<unknown> }
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-opening-')), 'planner.mjs')
  try {
    await esbuild.build({
      stdin: {
        contents: `export { planFilm } from ${JSON.stringify(path.resolve(__dirname, 'src/lib/film.ts').replace(/\\/g, '/'))}
export { DEFAULT_PRESET } from ${JSON.stringify(path.resolve(__dirname, 'src/store/preset_store.ts').replace(/\\/g, '/'))}`,
        resolveDir: __dirname,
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

const ICONS = /\/lucide-react\/dist\/esm\/lucide-react\.js$/
// The icon package is one module that names its 1 600 icons, a module each: a build read every one of them, two thirds of
// all the modules it read, to drop all but the few dozen the page draws. Only those the sources import stay named in it
function drawnIcons (): Plugin {
  return {
    name: 'drawn-icons',
    apply: 'build',
    enforce: 'pre',
    transform (code, id) {
      if (!ICONS.test(id)) return null
      const drawn = new Set<string>()
      for (const file of fs.readdirSync(path.resolve(__dirname, 'src'), { recursive: true, encoding: 'utf8' })) {
        if (!/\.tsx?$/.test(file)) continue
        for (const [, names] of fs.readFileSync(path.resolve(__dirname, 'src', file), 'utf8').matchAll(/import (?:type )?\{([^}]*)\} from 'lucide-react'/g)) {
          for (const name of names.split(',')) drawn.add(name.trim().replace(/^type /, '').split(' as ')[0])
        }
      }
      return { code: code.split('\n').filter(line => !/from '\.\/icons\//.test(line) && !line.startsWith('export { index') ? true : [...line.matchAll(/default as (\w+)/g)].some(([, name]) => drawn.has(name))).join('\n'), map: null }
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), drawnIcons(), describePage(), filmTimes(), filmLengths(), openingFilm()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  // A task's scratch/ (CLAUDE.md, "Working here") is no part of the page: bundles, logs and stills the dev
  // server need not watch
  server: { watch: { ignored: ['**/scratch/**'] } }
})
