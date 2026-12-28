// The still of each film of films/, shown beside its title in the film mode's library (film_mode.tsx):
// public/films/<folder>.jpg, 192 x 108, one frame as the render makes it, drawn by the film server on a shared pod
// (pod_first.mjs). Run it when a film is made, or when what a film draws changes:
//
//   node scripts/film_stills.mjs                       every film that has no still yet
//   node scripts/film_stills.mjs --only waltz,breath   these films, drawn again
//   node scripts/film_stills.mjs --all                 every film, drawn again
//   node scripts/film_stills.mjs check                 every film has its still
//
// A reel whose clips stand in its own file has a still of each scene too, which the library lists under it
// (public/films/<folder>_<number>.jpg, drawn at the scene's middle).
//
// The frame is taken a third of the way in, 12 s in at most, so a still costs a short run of the film (under a minute
// of the machine's turn for most). A frame that says little (a black one, a white one, a title alone: its JPEG is under
// THIN_BYTES) is tried again half-way and three quarters in, and the fullest is kept. A film names its own second as
// "still" in its meta.json (films/README.md)
import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import readline from 'node:readline'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { filmLengths } from './film_lengths.mjs'
import { podFirst } from './pod_first.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const films = path.join(root, 'films')
const folder = path.join(root, 'public', 'films')
const WIDTH = 192
// Share of the film's length and the latest second: the first try, then those for a frame that says little
const TRIES = [[1 / 3, 12], [1 / 2, 30], [3 / 4, 60]]
// A 192-pixel JPEG under this many bytes is a frame with next to nothing in it
const THIN_BYTES = 4000

const names = () => fs.readdirSync(films, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && fs.existsSync(path.join(films, entry.name, 'meta.json')))
  .map(entry => entry.name)
const stillOf = name => path.join(folder, `${name.toLowerCase()}.jpg`)

// The middle second of each scene of a reel whose clips are no files of its folder; none for any other film
function sceneSeconds (name) {
  const meta = JSON.parse(fs.readFileSync(path.join(films, name, 'meta.json'), 'utf8'))
  if (meta.kind !== 'reel' || fs.existsSync(path.join(films, name, 'clips'))) return []
  let start = 0
  return JSON.parse(fs.readFileSync(path.join(films, name, meta.film), 'utf8')).clips.map(({ film, from = 0, to = film.duration, transition }, index) => {
    if (index > 0 && transition?.kind === 'dissolve') start -= transition.seconds
    const middle = start + (to - from) / 2
    start += to - from
    return Number(middle.toFixed(2))
  })
}
const sceneStill = (name, index) => path.join(folder, `${name.toLowerCase()}_${index + 1}.jpg`)
const whole = name => fs.existsSync(stillOf(name)) && sceneSeconds(name).every((_, index) => fs.existsSync(sceneStill(name, index)))

const args = process.argv.slice(2)
if (args[0] === 'check') {
  const missing = names().filter(name => !whole(name))
  if (missing.length > 0) {
    console.log(`film stills: ${missing.length} ${missing.length === 1 ? 'film has' : 'films have'} no still (${missing.join(', ')}): pnpm build, then node scripts/film_stills.mjs`)
    process.exit(1)
  }
  console.log(`film stills: every film has its still (${names().length})`)
  process.exit(0)
}

const option = name => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const only = option('--only')?.split(',')
const wanted = names().filter(name => only ? only.includes(name) : args.includes('--all') || !whole(name))
if (only) {
  const unknown = only.filter(name => !names().includes(name))
  if (unknown.length > 0) {
    console.log(`film stills: no film folder named ${unknown.join(', ')}`)
    process.exit(1)
  }
}
if (wanted.length === 0) {
  console.log('film stills: every film has its still; --all or --only <films> draws again')
  process.exit(0)
}
podFirst(import.meta.url, { back: ['public/films'] })
if (!fs.existsSync(path.join(process.env.SPACE_DIST ?? path.join(root, 'dist'), 'index.html'))) {
  console.log('film stills: the film server draws the built page: pnpm build first')
  process.exit(1)
}

const { lengths } = await filmLengths(root)
const server = spawn(process.execPath, [path.join(root, 'mcp', 'space_mcp.mjs')], { cwd: root, stdio: ['pipe', 'pipe', 'inherit'] })
const waiting = new Map()
let nextId = 1
readline.createInterface({ input: server.stdout }).on('line', (line) => {
  const message = JSON.parse(line)
  if (message.id === undefined) return
  waiting.get(message.id)?.resolve(message)
  waiting.delete(message.id)
})
server.once('exit', () => {
  for (const pending of waiting.values()) pending.reject(new Error('The server stopped before it answered'))
  waiting.clear()
})
const call = (method, params) => new Promise((resolve, reject) => {
  const id = nextId++
  waiting.set(id, { resolve, reject })
  server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
})
// Ctrl+C ends the server with this script, so no browser of it is left
process.on('SIGINT', () => {
  server.kill()
  process.exit(130)
})

let failed = 0
try {
  await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'film-stills', version: '1' } })
  fs.mkdirSync(folder, { recursive: true })
  for (const name of wanted) {
    const meta = JSON.parse(fs.readFileSync(path.join(films, name, 'meta.json'), 'utf8'))
    const length = lengths[name.toLowerCase()]
    const seconds = typeof meta.still === 'number'
      ? [meta.still]
      : length === undefined ? [1] : [...new Set(TRIES.map(([share, latest]) => Number(Math.min(length * share, latest).toFixed(2))))]
    const file = `films/${name}/${meta.film}`
    const text = fs.readFileSync(path.join(root, file), 'utf8')
    const film = /\.js$/i.test(file) ? { script: text } : { film: JSON.parse(text) }
    const began = Date.now()
    let best = null
    let why = ''
    const drawn = async (second) => {
      const reply = await call('tools/call', { name: 'space_preview', arguments: { ...film, at: [second], still: true, stillWidth: WIDTH } })
      const content = reply.result?.content ?? []
      const image = content.find(part => part.type === 'image')
      if (!reply.error && !reply.result?.isError && image) return Buffer.from(image.data, 'base64')
      why = reply.error?.message ?? content.filter(part => part.type === 'text').map(part => part.text).join(' ').split('\n')[0]
      return null
    }
    for (const [index, second] of sceneSeconds(name).entries()) {
      const bytes = await drawn(second)
      if (bytes) fs.writeFileSync(sceneStill(name, index), bytes)
      else {
        failed++
        console.log(`FAILED scene ${index + 1} of ${name}: ${why}`)
      }
    }
    for (const second of seconds) {
      const bytes = await drawn(second)
      if (!bytes) continue
      if (!best || bytes.length > best.bytes.length) best = { bytes, second }
      if (bytes.length >= THIN_BYTES) break
    }
    if (!best) {
      failed++
      console.log(`FAILED ${name} at ${seconds.join(', ')} s: ${why}`)
      continue
    }
    fs.writeFileSync(stillOf(name), best.bytes)
    console.log(`${name}: ${best.second} s of ${length ?? '?'} s, ${best.bytes.length} bytes, ${((Date.now() - began) / 1000).toFixed(0)} s`)
  }
} finally {
  // Closing its input is how the server is told to leave; it then closes its browser and removes the profile
  server.stdin.end()
  let timer
  await Promise.race([
    new Promise(resolve => server.once('exit', resolve)),
    new Promise((resolve) => { timer = setTimeout(resolve, 10_000) })
  ])
  clearTimeout(timer)
  server.kill()
}
console.log(failed === 0 ? `film stills: ${wanted.length} drawn into public/films/` : `film stills: ${failed} of ${wanted.length} failed`)
process.exit(failed === 0 ? 0 : 1)
