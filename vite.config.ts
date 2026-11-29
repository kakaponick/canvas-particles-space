import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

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

const FILM_AGES = 'virtual:film-ages'
const FILMS = path.resolve(__dirname, 'films')

// When each film of films/ came to be, for the order of the page's library (film_library.ts), as
// { <name>: [day, born] }: the day is the first line of its meta.json's "made" ("2026-11-25"), the day it was
// made; born is when its folder (a scratch film's file) was created on this disk, in milliseconds, which
// orders the films of one day. A day comes first because the disk's dates are younger than the films: the
// films moved into folders on 2026-11-28 were all created at once then, and a fresh clone (a deploy) creates
// every file at once. Files created within BATCH of one another were created together, by a move or a
// checkout, and share the first one's time, so their order is their titles' and not the order a copy wrote
// them in. A scratch film has no meta.json, and its day is the day its file was created, in Moscow
const BATCH = 60_000
function readFilmAges () {
  const found: { name: string, day: string, born: number }[] = []
  for (const entry of fs.readdirSync(FILMS, { withFileTypes: true })) {
    const where = path.join(FILMS, entry.name)
    const born = fs.statSync(where).birthtimeMs
    if (entry.isDirectory()) {
      let day = ''
      try {
        const at: unknown = JSON.parse(fs.readFileSync(path.join(where, 'meta.json'), 'utf8')).made?.[0]?.at
        if (typeof at === 'string') day = at
      } catch {
        continue
      }
      found.push({ name: entry.name.toLowerCase(), day, born })
    } else if (/\.(js|json)$/i.test(entry.name)) {
      const day = new Date(born + 3 * 3600 * 1000).toISOString().slice(0, 10)
      found.push({ name: entry.name.replace(/\.(js|json)$/i, '').toLowerCase(), day, born })
    }
  }
  const ages: Record<string, [string, number]> = {}
  let batch = -Infinity
  let last = -Infinity
  for (const film of found.sort((a, b) => a.born - b.born)) {
    if (film.born - last >= BATCH) batch = film.born
    last = film.born
    ages[film.name] = [film.day, Math.round(batch)]
  }
  return ages
}

function filmAges (): Plugin {
  return {
    name: 'film-ages',
    resolveId: id => id === FILM_AGES ? `\0${FILM_AGES}` : null,
    load: id => id === `\0${FILM_AGES}` ? `export default ${JSON.stringify(readFilmAges())}` : null,
    // A film made or removed while the dev server runs takes its place in the list at once
    configureServer (server) {
      const refresh = (file: string) => {
        const relative = path.relative(FILMS, file).replace(/\\/g, '/')
        if (!/^[^/]+(?:\/meta\.json|\.(?:js|json))$/i.test(relative)) return
        const module = server.moduleGraph.getModuleById(`\0${FILM_AGES}`)
        if (module) server.reloadModule(module)
      }
      server.watcher.on('add', refresh)
      server.watcher.on('unlink', refresh)
      server.watcher.on('change', file => { if (file.endsWith('meta.json')) refresh(file) })
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), describePage(), filmAges()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  }
})
