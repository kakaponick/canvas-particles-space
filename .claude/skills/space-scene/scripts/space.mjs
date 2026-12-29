#!/usr/bin/env node
// The space MCP server's tools from a shell, and the way a film is drawn: on a shared pod. Run it from the checkout's
// root. Needs Node 22+.
//
//   node space.mjs guide [topic]
//   node space.mjs describe [word] [--category <id>]
//   node space.mjs check <film> [out.json]  |  check <film> <film> ...
//   node space.mjs preview <film> <out.jpg> [seconds,seconds,...] [--vary <key>=<value>,<value>,... | --variants <file.json>]
//   node space.mjs still <film> <out.jpg|out.png> <second> [width] [<film> <out> <second> [width]] ...   one frame as the render makes it, with no label,
//                                                          or shrunk to width pixels
//   node space.mjs render <film> <out.mp4> [medium|high|max] [audio file]
//
// - A film: a .json file, a .js script that plays it forward, or a film's folder (films/opening; its meta.json names the
//   file). "--input <file.json>", anywhere on the line, is what a script reads as input.
// - check writes the JSON a script comes to when given a place. A script and one .json film on a line read as `check
//   <film> [out.json]` and write the script's JSON over that file: check them in two calls.
// - Read the output whole or send it to a file: piped into head, a run dies as the pipe closes, before it draws.
// - A line holds one command word, and several of its jobs may follow one another (check a.js b.js, preview a.js a.jpg
//   - b.js b.jpg -, still a.json a.jpg 1 b.json b.jpg 1): one place on a pod and one browser serve them all, where each
//   further call costs its own.
// - Each job takes the card's turn by itself, and other agents' drawing comes between: put the seconds to read into one
//   preview's list; a still only for a frame wanted at full size.
// - A render that was cut off (its job stopped, the browser gone) goes on where the same command is sent again on the same
//   pod, from a copy a minute back at most (docs/film_rules/resume.md); SPACE_KEEP=0 draws it from the first frame.
// - `walk <film> --copies <name> --at <frame>,<frame> [--light]` steps a film's matter alone and leaves a copy of the scene before each frame, and
//   `render ... --part <from>-<to> [--copy <frame> --copies <name>]` draws frames of it from such a copy: scripts/pod_film.mjs's own words, which
//   cuts a film without cuts over pods (docs/film_rules/parts.md).
// - A seconds list of "-" leaves the frames to the film: one a shot, or nine spread over it. A preview prints check's
//   timeline, so no check is needed before it.
// - guide, describe and check read src/ in Node: under a second, no browser, no turn. preview, still and render go to a
//   shared pod (scripts/pod_first.mjs), which builds the page from the working tree.
// - Stills of the page before a change beside the page now are shots.mjs's ("base": true), the commit the branch left
//   master at. Any other commit's page is drawn from a worktree at it, on the same pod: another card draws other bytes.
// - On a pod a preview or a still is drawn by a browser that stands there between calls (mcp/warm_browser.mjs): the first call
//   of a page starts it, the next pays for its frames alone. One drawn before from the same film, pictures and page is
//   given as it was, and says so. SPACE_FRESH=1 before the command draws it again, SPACE_COLD=1 by a new browser, for a
//   compile timed cold.
// - --vary draws the film once for each value of a setting, each grown on its own, on one sheet; --variants takes a
//   file with a list of patches, several settings each.
// - "Picture:" is each frame in numbers, or over a render every frame's.
//
// A preview is a JPEG at 0.86, a still one at 0.9, a render H.264: all smooth away what lies under about two 8-bit levels. A still, not a
// preview, whose <out> ends in .png is exact: a script measures that, and two builds are compared by it, never by JPEGs, whose blocks move whole
// for a level's difference.
// - Judge a dither or a faint grain in a frame of the render (`ffmpeg -ss <second> -i film.mp4 -frames:v 1 frame.png`).
// - A still's part is read by ffmpeg, `crop=w:h:x:y` before `signalstats,metadata=print:key=lavfi.signalstats.YAVG` (a
//   ring's two sides in boxes mirrored about its middle). ffmpeg is the film server's (SPACE_FFMPEG, ~/.space-film, or
//   the PATH), which may be on no PATH.
// - A ring's radius is read off one row of pixels through its middle (`-vf format=rgb24,crop=1920:1:0:540:exact=1 -f
//   rawvideo -pix_fmt rgb24`): without the format a JPEG's halved chroma rounds a one-pixel-high crop to none.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import readline from 'node:readline'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { podFirst } from '../../../../scripts/pod_first.mjs'

const USAGE = [
  'node space.mjs guide [topic]',
  'node space.mjs describe [word] [--category <id>]',
  'node space.mjs check <film.json|film.js> [out.json]  |  check <film> <film> ...',
  'node space.mjs preview <film.json|film.js> <out.jpg> [seconds,seconds,...] [--vary <key>=<value>,<value>,... | --variants <file.json>]',
  'node space.mjs still <film.json|film.js> <out.jpg|out.png> <second> [width] [<film> <out.jpg> <second> [width]] ...',
  'node space.mjs render <film.json|film.js> <out.mp4> [medium|high|max] [audio file]',
  'and --input <file.json> for what a script reads as input'
].join('\n')

function findRoot () {
  for (const start of [process.cwd(), path.dirname(fileURLToPath(import.meta.url))]) {
    for (let dir = start; ; dir = path.dirname(dir)) {
      if (fs.existsSync(path.join(dir, 'mcp', 'space_mcp.mjs'))) return dir
      if (dir === path.dirname(dir)) break
    }
  }
  throw new Error('Run this inside the canvas-particles-space repository')
}

const isScript = file => /\.[cm]?js$/i.test(file)
const isFilm = file => isScript(file) || file.toLowerCase().endsWith('.json')

function filmFileOf (given) {
  const meta = path.join(given, 'meta.json')
  if (!fs.existsSync(given) || !fs.statSync(given).isDirectory() || !fs.existsSync(meta)) return given
  return path.join(given, JSON.parse(fs.readFileSync(meta, 'utf8')).film)
}

function readFilm (given, input) {
  const file = filmFileOf(given)
  try {
    const text = fs.readFileSync(file, 'utf8')
    if (!isScript(file)) return { film: JSON.parse(text) }
    return input === undefined ? { script: text } : { script: text, input }
  } catch (error) {
    throw new Error(`${file}: ${error.message}`)
  }
}

function readVariants (words) {
  const varied = words.indexOf('--vary')
  if (varied >= 0) {
    const [, sweep] = words.splice(varied, 2)
    const [, key, values] = /^([A-Za-z]\w*)=(.+)$/.exec(sweep ?? '') ?? []
    if (!key) throw new Error('--vary takes a setting and its values, e.g. gravityInertia=0,0.5,0.9')
    return values.split(',').map(value => {
      const word = value.trim()
      return { [key]: word === 'true' || word === 'false' ? word === 'true' : Number.isNaN(Number(word)) ? word : Number(word) }
    })
  }
  const listed = words.indexOf('--variants')
  if (listed < 0) return null
  const [, file] = words.splice(listed, 2)
  if (!file) throw new Error('--variants takes a JSON file: a list of objects, each the settings one variant changes')
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`${file}: ${error.message}`)
  }
}

// What scripts/pod_film.mjs says of a walk and of a part of a film: { at, light, copies } or { part: { from, to, copy }, copies }
function readPart (words) {
  const take = flag => {
    const at = words.indexOf(flag)
    return at < 0 ? undefined : words.splice(at, 2)[1] ?? ''
  }
  const [at, part, copy, copies] = ['--at', '--part', '--copy', '--copies'].map(take)
  const light = words.indexOf('--light')
  if (light >= 0) words.splice(light, 1)
  const [, from, to] = /^(\d+)-(\d+)$/.exec(part ?? '') ?? []
  if (part !== undefined && !(Number(to) > Number(from))) throw new Error('--part takes the frames of the part, <from>-<to>, the last not among them')
  return {
    ...(copies ? { copies } : {}), ...(at ? { at: at.split(',').map(Number), light: light >= 0 } : {}),
    ...(part ? { part: { from: Number(from), to: Number(to), copy: Number(copy ?? 0) } } : {})
  }
}

function readJobs (command, given) {
  const words = [...given]
  const parted = command === 'walk' || command === 'render' ? readPart(words) : {}
  let input
  const flag = words.indexOf('--input')
  if (flag >= 0) {
    const [, file] = words.splice(flag, 2)
    if (!file) throw new Error('--input takes a JSON file')
    try {
      input = JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch (error) {
      throw new Error(`${file}: ${error.message}`)
    }
  }
  if (command === 'guide') return [{ tool: 'space_guide', args: words[0] ? { topic: words[0] } : {} }]
  const variants = readVariants(words)
  if (variants && command !== 'preview') throw new Error('--vary and --variants are a preview\'s')
  if (command === 'describe') {
    const at = words.indexOf('--category')
    const category = at >= 0 ? words.splice(at, 2)[1] : undefined
    if (at >= 0 && !category) throw new Error('--category takes the id of a category, e.g. black-hole')
    return [{ tool: 'space_describe', args: { ...(words[0] ? { filter: words[0] } : {}), ...(category ? { category } : {}) } }]
  }
  const jobs = []
  if (command === 'check') {
    if (words.length === 0) throw new Error('check takes <film.json|film.js> [out.json], or several films')
    // In a list of films a .json word is a film, never a file to write over
    const [film, out] = words
    if (words.length === 2 && isScript(film) && out.toLowerCase().endsWith('.json')) {
      jobs.push({ tool: 'space_check', args: { ...readFilm(film, input), out: path.resolve(out) }, name: path.basename(film) })
    } else {
      for (const each of words) jobs.push({ tool: 'space_check', args: readFilm(each, input), name: path.basename(each) })
    }
  } else if (command === 'preview') {
    for (let at = 0; at < words.length;) {
      const [film, out, third] = words.slice(at, at + 3)
      if (!film || !out) throw new Error('preview takes <film> <out.jpg> [seconds,seconds,...]')
      // The third word is this job's seconds unless it is the next job's film
      const isTimes = third !== undefined && (third === '-' || /^[\d.,\s]+$/.test(third))
      const args = readFilm(film, input)
      if (isTimes && third !== '-') args.at = third.split(',').map(Number)
      if (variants) args.variants = variants
      jobs.push({ tool: 'space_preview', args, out: path.resolve(out), name: path.basename(film) })
      at += isTimes ? 3 : 2
    }
  } else if (command === 'still') {
    for (let at = 0; at < words.length;) {
      const [film, out, second, width] = words.slice(at, at + 4)
      if (!film || !out || !/^\d+(\.\d+)?$/.test(second ?? '')) throw new Error('still takes <film> <out.jpg|out.png> <second> [width]')
      const args = { ...readFilm(film, input), at: [Number(second)], still: true }
      // A whole number after the second is the width; the next job starts with a film's path
      const shrunk = width !== undefined && /^\d+$/.test(width)
      if (shrunk) args.stillWidth = Number(width)
      if (/\.png$/i.test(out)) args.exact = true
      jobs.push({ tool: 'space_preview', args, out: path.resolve(out), name: path.basename(film) })
      at += shrunk ? 4 : 3
    }
  } else if (command === 'walk') {
    const [film] = words
    if (!film || !parted.at || !parted.copies) throw new Error('walk takes <film> --copies <name> --at <frame>,<frame> [--light]')
    jobs.push({ tool: 'space_walk', args: { ...readFilm(film, input), ...parted }, name: path.basename(film) })
  } else if (command === 'render') {
    const qualities = ['medium', 'high', 'max']
    for (let at = 0; at < words.length;) {
      const [film, out] = words.slice(at, at + 2)
      if (!film || !out) throw new Error('render takes <film> <out.mp4> [medium|high|max] [audio file]')
      at += 2
      const args = { ...readFilm(film, input), ...parted, out: path.resolve(out) }
      if (qualities.includes(words[at])) args.quality = words[at++]
      if (words[at] !== undefined && !isFilm(words[at])) args.audio = path.resolve(words[at++])
      jobs.push({ tool: 'space_render', args, name: path.basename(film) })
    }
  }
  if (jobs.length === 0) throw new Error(USAGE)
  return jobs
}

const [command, ...words] = process.argv.slice(2)
let jobs
let root
try {
  root = findRoot()
  jobs = readJobs(command, words)
} catch (error) {
  console.error(error.message)
  process.exit(2)
}
if (['preview', 'still', 'render', 'walk'].includes(command)) podFirst(import.meta.url)

const server = spawn(process.execPath, [path.join(root, 'mcp', 'space_mcp.mjs')], { cwd: root, stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, ...(process.env.SPACE_COLD ? {} : { SPACE_WARM: '1' }) } })
const waiting = new Map()
let nextId = 1
readline.createInterface({ input: server.stdout }).on('line', line => {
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

try {
  await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'space-scene-skill', version: '1' } })
  for (const job of jobs) {
    const reply = await call('tools/call', { name: job.tool, arguments: job.args })
    if (reply.error) throw new Error(reply.error.message)
    const { content, isError } = reply.result
    const text = content.filter(part => part.type === 'text' && part.text !== '').map(part => part.text).join('\n')
    const label = jobs.length > 1 ? `${job.name}: ` : ''
    if (isError) {
      console.log(`${label}FAILED: ${text}`)
      process.exitCode = 1
      continue
    }
    const image = content.find(part => part.type === 'image')
    if (image) {
      fs.mkdirSync(path.dirname(job.out), { recursive: true })
      fs.writeFileSync(job.out, Buffer.from(image.data, 'base64'))
      console.log(`${label}Wrote ${job.out}\n${text}`)
    } else {
      console.log(label + text)
    }
  }
} catch (error) {
  console.error('FAILED:', error.message)
  process.exitCode = 1
} finally {
  // Tells the server to leave: it then closes its browser and removes the profile
  server.stdin.end()
  // A pending timer would hold this process for its ten seconds
  let timer
  await Promise.race([
    new Promise(resolve => server.once('exit', resolve)),
    new Promise(resolve => { timer = setTimeout(resolve, 10_000) })
  ])
  clearTimeout(timer)
  server.kill()
}
