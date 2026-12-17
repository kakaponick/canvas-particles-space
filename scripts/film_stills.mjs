// The still of each film of films/, which the film mode's library shows beside the film's title
// (film_mode.tsx): public/films/<folder>.jpg, 192 x 108, one frame as the render makes it, drawn by the film
// server from the dist/ the checkout last built (pnpm build first). Run it when a film is made, or when what
// a film draws changes:
//
//   node scripts/film_stills.mjs                       every film that has no still yet
//   node scripts/film_stills.mjs --only waltz,breath   these films, drawn again
//   node scripts/film_stills.mjs --all                 every film, drawn again
//   node scripts/film_stills.mjs check                 every film has its still
//
// The frame is the film's second a third of the way in, 12 s in at most, so a still costs a short run of the
// film (under a minute of the machine's turn for most). A frame that says little (a black one, a white one,
// a title alone: its JPEG is under THIN_BYTES) is tried again half-way and three quarters in, 30 and 60 s in
// at most, and the frame with the most in it is kept. A film names its own second as "still" in its
// meta.json (films/README.md). A fractal film is drawn as the one clip of a reel, which is how the server
// draws one clean frame of it
import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import readline from 'node:readline'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { filmLengths } from './film_lengths.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const films = path.join(root, 'films')
const folder = path.join(root, 'public', 'films')
const WIDTH = 192
// Where in a film its still is taken, as a share of its length with the latest second: the first, and those
// tried after it while the frame says little
const TRIES = [[1 / 3, 12], [1 / 2, 30], [3 / 4, 60]]
// A 192-pixel JPEG under this many bytes is a frame with next to nothing in it
const THIN_BYTES = 4000

const names = () => fs.readdirSync(films, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && fs.existsSync(path.join(films, entry.name, 'meta.json')))
  .map(entry => entry.name)
const stillOf = name => path.join(folder, `${name.toLowerCase()}.jpg`)

const args = process.argv.slice(2)
if (args[0] === 'check') {
  const missing = names().filter(name => !fs.existsSync(stillOf(name)))
  if (missing.length > 0) {
    console.log(`film stills: ${missing.length} ${missing.length === 1 ? 'film has' : 'films have'} no still (${missing.join(', ')}): pnpm build, then node scripts/film_stills.mjs`)
    process.exit(1)
  }
  console.log(`film stills: every film has its still (${names().length})`)
  process.exit(0)
}

const option = name => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const only = option('--only')?.split(',')
const wanted = names().filter(name => only ? only.includes(name) : args.includes('--all') || !fs.existsSync(stillOf(name)))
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
if (!fs.existsSync(path.join(root, 'dist', 'index.html'))) {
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
    const film = meta.kind === 'fractal'
      ? { film: { clips: [{ fractal: file }] } }
      : /\.js$/i.test(file) ? { script: text } : { film: JSON.parse(text) }
    const began = Date.now()
    let best = null
    let why = ''
    for (const second of seconds) {
      const reply = await call('tools/call', { name: 'space_preview', arguments: { ...film, at: [second], still: true, stillWidth: WIDTH } })
      const content = reply.result?.content ?? []
      const image = content.find(part => part.type === 'image')
      if (reply.error || reply.result?.isError || !image) {
        why = reply.error?.message ?? content.filter(part => part.type === 'text').map(part => part.text).join(' ').split('\n')[0]
        continue
      }
      const bytes = Buffer.from(image.data, 'base64')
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
