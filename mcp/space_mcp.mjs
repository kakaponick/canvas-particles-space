#!/usr/bin/env node
// MCP server that turns the scene into short videos. It serves the built page (dist/) from this machine,
// keeps one headless Chrome on it and gives an agent five tools: space_guide (how to write a film),
// space_describe (what can be set), space_check (what a film will be, without drawing it), space_preview
// (a contact sheet of frames, or one clean frame as a still) and space_render (the mp4). A film comes as its JSON or as a script that
// writes it. Four more do the same for a zoom into the Mandelbrot set (space_fractal_guide, _check,
// _preview, _render). What draws is the page's, through window.space.film and window.space.fractal; what only reads
// (the guides, describe, check) is answered from Node by the same modules (film_reader.mjs), with no browser and no
// turn. This file carries text in and files out.
// The protocol is JSON-RPC lines on stdio, the browser is driven over its DevTools socket, neither with a package.
// A preview or a render waits its turn with the measurements of scripts/bench.mjs (scripts/turn.mjs), so a
// film is never drawn while a build is being measured on this machine. The turn is held for the drawing
// alone: the browser is started and the page loaded before it is taken, and the shaders a browser compiled
// are kept for the next one (layShaders), so a call draws a second or two after it is made.
//
//   node mcp/space_mcp.mjs          after `pnpm build`; .mcp.json starts it for Claude Code
//   SPACE_DIST=path                 another build of the page
//   CHROME_PATH=path                another Chrome, Chromium or Edge
//
// On a machine with Electron and an ffmpeg that has h264_nvenc, a render is encoded outside the browser,
// which is faster at 1080p (findLocalEncoder; docs/films.md says where the two are looked for):
//   SPACE_ELECTRON=path             Electron's program
//   SPACE_FFMPEG=path               ffmpeg
//   SPACE_BROWSER_ENCODER=1         Chrome and its own encoder, as on a machine without them
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import crypto from 'node:crypto'
import readline from 'node:readline'
import { spawn, spawnSync } from 'node:child_process'
import { Buffer } from 'node:buffer'
import { fileURLToPath } from 'node:url'
import { getReady, takeTurn } from '../scripts/turn.mjs'
import { describeText } from './describe_text.mjs'
import { createReader } from './film_reader.mjs'

const SERVER = { name: 'space-film', version: '1.0.0' }
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.resolve(process.env.SPACE_DIST ?? path.join(ROOT, 'dist'))
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.flac': 'audio/flac'
}
const PAGE_READY_MS = 30_000
const PROGRESS_EVERY_MS = 1000
// How often the terminal of a client that follows no progress (space.mjs) is told the newborn's past a film's
// field is carried through before its first frame, which can take minutes: the first time it is seen, then
// this often
const PAST_TOLD_EVERY_MS = 10_000
// How long a browser asked to leave is given before it is killed
const BROWSER_LEAVES_MS = 2000
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// Sent to every session that has this server, on every turn: the how lives in the space-scene skill
const INSTRUCTIONS = 'Makes 1-3600 s videos of a black-hole particle scene from a "film" (one JSON object or a short ' +
  'script), and reels of them up to 3600 s. Load the space-scene skill (.claude/skills/space-scene/SKILL.md) before ' +
  'the first call: it finds the law behind an effect and tests it with a one-still tracer before the film is written. ' +
  'space_guide gives the format; the space_fractal_ tools zoom into the Mandelbrot set, space_fractal_guide first.'

// A film comes one of two ways, and every tool that takes a film takes either
const FILM_INPUT = {
  film: { type: 'object', description: 'The film as JSON, as space_guide describes it', additionalProperties: true },
  script: { type: 'string', description: 'The film as a script instead: JavaScript that plays it forward, as space_guide describes it' },
  input: { type: 'object', description: 'What a script reads as "input": one script, several films', additionalProperties: true }
}

// A fractal film comes the same two ways
const FRACTAL_INPUT = {
  film: { type: 'object', description: 'The fractal film as JSON, as space_fractal_guide describes it', additionalProperties: true },
  script: { type: 'string', description: 'The fractal film as a script instead: JavaScript that plays it forward, as space_fractal_guide describes it' },
  input: { type: 'object', description: 'What a script reads as "input"', additionalProperties: true }
}

// For a reel: its dissolves hold two scenes at once unless this asks for one
const ONE_SCENE = { type: 'boolean', description: 'For a reel (a film with "clips"): play every dissolve through black, so two scenes are never drawn at once' }

const TOOLS = [
  {
    name: 'space_guide',
    description: 'How to write a film for the scene. With no topic: one page, enough for a film of one shot, and the topics it goes on in ' +
      '(the timeline, captions, shapes, recipes, a film as a script, a reel). Read the page first and a topic when the film needs it. ' +
      'Which knobs make a physical effect, and the gate that makes it show, are in the file of the effect\'s pane in .claude/skills/space-scene/references/knobs/, which knobs.md beside it names.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: { type: 'string', enum: ['frame', 'tracks', 'captions', 'graphics', 'powers', 'recipes', 'script', 'reel', 'all'], description: 'A part of the guide; "all" is the whole of it, some 13 000 tokens' }
      }
    }
  },
  {
    name: 'space_describe',
    description: 'What a film can set and animate: settings and presets, each with its range, its unit and, where a law gives one, nature\'s value ("real"). ' +
      'Without a filter it lists every key in one line each; a filter word ("lens", "ring", "title", "orbit") gives the full meaning of the matches; ' +
      'a category gives one pane of the Settings panel, a line a key, with what each needs to act. ' +
      'Take the word from the law\'s section in its pane\'s file of .claude/skills/space-scene/references/knobs/.',
    inputSchema: {
      type: 'object',
      properties: {
        filter: { type: 'string', description: 'A word to search keys, names and descriptions for' },
        category: {
          type: 'string',
          description: 'Only the settings of this category of the Settings panel, by its id: playback, camera, particles, shape, lighting, black-hole, ' +
            'neutron-star, planet, companion, photon-ring, lensing, orbiting-stars, flows, supernova, ringdown, title, space-grid, sheet-light, sheet-marks, ' +
            'stars, nebula, web, plasma, bloom, grade, film'
        }
      }
    }
  },
  {
    name: 'space_check',
    description: 'Reads a film without drawing it, in a moment: its length and frame, the timeline it was understood as ' +
      '(one line for each thing, in the order it happens), what was adjusted, what it sets or moves that changes nothing in it ' +
      '(Inert: a setting whose gate stays shut at every second of it), and every mistake at once. ' +
      'Its structured content holds the notes whole, each { code, key, message }, with inert as { key, because } and clamped as { key, asked, set, why }. ' +
      'For a script also the seconds it marked, and the JSON it comes to when "out" names a file for it. ' +
      'space_preview prints the same timeline, so a film about to be previewed needs no check first.',
    inputSchema: {
      type: 'object',
      properties: {
        ...FILM_INPUT,
        out: { type: 'string', description: 'Path of a .json file to write the film a script comes to; relative paths start at the working directory' }
      }
    }
  },
  {
    name: 'space_preview',
    description: 'Draws frames of a film side by side in one picture, each with its second, exactly as the render will make them. ' +
      'A film cut into shots is shown as its storyboard: one frame from the middle of each shot, with its name. ' +
      'It tells each frame in numbers (Picture: how light it is and where, what of it is black, what changed since the frame before, ' +
      'the particles by kind) and prints the timeline the film was understood as. Use it to check a film before rendering. ' +
      'With "variants" it draws the film once for each patch of settings, on one sheet, to choose a value. With "still" it draws one frame as it is: ' +
      'a tracer (a 2 s 720p film that tests one effect, at "at": [1]), a poster or a YouTube thumbnail.',
    inputSchema: {
      type: 'object',
      properties: {
        ...FILM_INPUT,
        at: { type: 'array', items: { type: 'number' }, description: 'Seconds to show; a frame of each shot, or evenly spread, when left out' },
        frames: { type: 'number', description: 'How many frames to spread evenly over the film when "at" is left out (default 9)' },
        variants: {
          type: 'array',
          items: { type: 'object', additionalProperties: true },
          description: 'The settings each variant changes, 2 to 12 of them: [{ "gravityInertia": 0 }, { "gravityInertia": 0.9 }]. Each is grown and drawn on its own ' +
            '(also "preset" and "seed"), a row to a variant where "at" gives several seconds, at the film\'s middle without it'
        },
        still: { type: 'boolean', description: 'One frame, the first second of "at", at the film\'s own size and with no label: a picture to use as it is' },
        stillWidth: { type: 'number', description: 'A still shrunk to this many pixels wide, to judge a poster at the size a feed shows it (168)' },
        out: { type: 'string', description: 'Where to write the picture as a .jpg as well; relative paths start at the working directory' },
        oneScene: ONE_SCENE
      }
    }
  },
  {
    name: 'space_render',
    description: 'Renders a film to an mp4 file (H.264) and reports its length, size, anything it adjusted, and the picture in numbers read off every frame: ' +
      'where it is black, stands still, jumps in light, rushes or stops, and the light and pace of each shot.',
    inputSchema: {
      type: 'object',
      properties: {
        ...FILM_INPUT,
        out: { type: 'string', description: 'Path of the mp4 to write; relative paths start at the working directory' },
        quality: { type: 'string', enum: ['medium', 'high', 'max'], description: 'How fine the picture is encoded; high by default' },
        audio: { type: 'string', description: 'Path of an audio file (mp3, wav, m4a, ogg) laid under the picture from its start' },
        oneScene: ONE_SCENE
      },
      required: ['out']
    }
  },
  {
    name: 'space_fractal_guide',
    description: 'How to write a fractal film: a zoom into the Mandelbrot set, to any depth, as one JSON object. Read it first.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'space_fractal_check',
    description: 'Reads a fractal film without drawing it: the target found and its digits, the precision, the zoom over time, ' +
      'the tracks, captions and shots, the steps a pixel takes, what was adjusted, and every mistake at once. ' +
      'For a script also the seconds it marked, and the JSON it comes to when "out" names a file for it.',
    inputSchema: {
      type: 'object',
      properties: {
        ...FRACTAL_INPUT,
        out: { type: 'string', description: 'Path of a .json file to write the film a script comes to; relative paths start at the working directory' }
      }
    }
  },
  {
    name: 'space_fractal_preview',
    description: 'Draws frames of a fractal film side by side in one picture, each with its second, magnification and steps, ' +
      'exactly as the render will make them, and the milliseconds a frame took.',
    inputSchema: {
      type: 'object',
      properties: {
        ...FRACTAL_INPUT,
        at: { type: 'array', items: { type: 'number' }, description: 'Seconds to show; evenly spread when left out' },
        frames: { type: 'number', description: 'How many frames to spread evenly over the film when "at" is left out (default 9)' }
      }
    }
  },
  {
    name: 'space_fractal_render',
    description: 'Renders a fractal film to an mp4 file (H.264) and reports its length, size, depth and anything it adjusted.',
    inputSchema: {
      type: 'object',
      properties: {
        ...FRACTAL_INPUT,
        out: { type: 'string', description: 'Path of the mp4 to write; relative paths start at the working directory' },
        quality: { type: 'string', enum: ['medium', 'high', 'max'], description: 'How fine the picture is encoded; high by default' },
        audio: { type: 'string', description: 'Path of an audio file (mp3, wav, m4a, ogg) laid under the picture from its start' }
      },
      required: ['out']
    }
  }
]

// ---- The page: a static server for dist/ and one headless Chrome on it ----

function findChrome () {
  const fromEnv = process.env.CHROME_PATH
  if (fromEnv) return fromEnv
  const home = os.homedir()
  const candidates = process.platform === 'win32'
    ? [
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        path.join(process.env.LOCALAPPDATA ?? path.join(home, 'AppData/Local'), 'Google/Chrome/Application/chrome.exe'),
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
        'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
      ]
    : process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
        ]
      : (process.env.PATH ?? '').split(path.delimiter).flatMap(dir =>
          ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].map(name => path.join(dir, name)))
  const found = candidates.find(candidate => fs.existsSync(candidate))
  if (!found) throw new Error('No Chrome, Chromium or Edge found. Set CHROME_PATH to the browser to use.')
  return found
}

// A machine that encodes outside the browser: Electron as the page's browser (local_host.cjs), which lets
// the page write frames into ffmpeg, and an ffmpeg that reaches the graphics card's H.264 encoder. Each is
// named by its variable or stands in ~/.space-film (electron/, ffmpeg); ffmpeg may also be on the PATH.
// Null without either, and where the card's encoder does not answer: the film is then Chrome's to encode
function findLocalEncoder () {
  if (process.env.SPACE_BROWSER_ENCODER === '1') return null
  const home = path.join(os.homedir(), '.space-film')
  const exe = process.platform === 'win32' ? '.exe' : ''
  const electron = process.env.SPACE_ELECTRON ??
    path.join(home, 'electron', process.platform === 'darwin' ? 'Electron.app/Contents/MacOS/Electron' : `electron${exe}`)
  const ffmpeg = process.env.SPACE_FFMPEG ?? [home, ...(process.env.PATH ?? '').split(path.delimiter)]
    .map(dir => path.join(dir, `ffmpeg${exe}`)).find(file => fs.existsSync(file))
  if (!ffmpeg || !fs.existsSync(electron) || !fs.existsSync(ffmpeg)) return null
  // One black frame through the card's encoder: ffmpeg may be built without it, the machine may have no such card
  const tried = spawnSync(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=black:s=256x256:r=30', '-frames:v', '1',
    '-c:v', 'h264_nvenc', '-f', 'null', '-'
  ], { stdio: 'ignore', timeout: 15_000, windowsHide: true })
  return tried.status === 0 ? { electron, ffmpeg } : null
}

// ---- The shaders a browser compiled, kept for the next one ----
// A browser on a new profile compiles the scene's shaders anew: 6.3 s of an 8 s call whose drawing takes
// 0.8 s (RTX 3070, D3D11). What it compiled lies in its profile's GPUCache, so that folder is kept in the
// temporary folder, one for each kind of browser, and laid into the profile of the next browser, which
// then loads the page in half a second. The profile itself is still new for every browser: nothing else
// of one reaches the next. A browser that compiled a program the kept folder lacks leaves another set of
// files, and its folder takes the place of the kept one.
const SHADERS = path.join(os.tmpdir(), 'space-film-shaders')

// The names and sizes of a folder's files, by which a cache that gained a program is told from the one laid in
function filesOf (folder) {
  try {
    return fs.readdirSync(folder).sort().map(name => `${name}:${fs.statSync(path.join(folder, name)).size}`).join(' ')
  } catch {
    return ''
  }
}

function layShaders (kind, into) {
  try {
    fs.mkdirSync(path.dirname(into), { recursive: true })
    fs.cpSync(path.join(SHADERS, kind), into, { recursive: true })
  } catch {
    // None kept yet, or the kept one is being replaced this moment: this browser compiles its own
    fs.rmSync(into, { recursive: true, force: true })
  }
  return filesOf(into)
}

function keepShaders (kind, from, laid) {
  const left = filesOf(from)
  if (left === '' || left === laid) return
  const kept = path.join(SHADERS, kind)
  const fresh = `${kept}-${process.pid}`
  try {
    fs.cpSync(from, fresh, { recursive: true })
    fs.rmSync(kept, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 })
    fs.renameSync(fresh, kept)
  } catch {
    // Another server is keeping its own this moment: one of the two is enough
    fs.rmSync(fresh, { recursive: true, force: true })
  }
}

let studio = null

async function openStudio () {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    throw new Error(`The page is not built: ${DIST} has no index.html. Run "pnpm build" in ${ROOT} first.`)
  }
  if (typeof WebSocket !== 'function') throw new Error('Node 22 or newer is needed (it has WebSocket built in).')

  // Files that go in (audio) and come out (the mp4) pass through this server under one-off tokens
  const uploads = new Map()
  const downloads = new Map()
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost')
    const [, area, kind, token] = url.pathname.split('/')
    if (area === '__film' && kind === 'upload' && request.method === 'POST' && uploads.has(token)) {
      // The page sends the file as it encodes it, a piece at a time with the place the piece belongs at
      // ("at"); the last pieces go back to the start to fill in the index, so pieces are written in place
      const target = uploads.get(token)
      let position = Number(url.searchParams.get('at') ?? 0)
      const refuse = error => {
        target.error ??= error
        if (!response.headersSent) response.writeHead(500).end(String(error))
        request.destroy()
      }
      if (!Number.isSafeInteger(position) || position < 0) return refuse(new Error('at takes a place in the file'))
      try {
        target.file ??= fs.openSync(target.path, 'w+')
      } catch (error) {
        return refuse(error)
      }
      // Each piece is written without holding the server, whose one thread also answers the agent and times
      // the progress; the request waits while a piece is written, so pieces stay in order and memory flat
      let writing = Promise.resolve()
      request.on('data', piece => {
        const at = position
        position += piece.length
        request.pause()
        writing = writing
          .then(() => new Promise((resolve, reject) => fs.write(target.file, piece, 0, piece.length, at, error => error ? reject(error) : resolve())))
          .then(() => request.resume(), refuse)
      })
      request.on('end', () => {
        void writing.then(() => {
          // A piece of this file that failed before, in this request or another, is answered too
          if (target.error) {
            if (!response.headersSent) response.writeHead(500).end(String(target.error))
            return
          }
          target.written = true
          response.writeHead(204).end()
        })
      })
      return
    }
    if (area === '__film' && kind === 'file' && downloads.has(token)) {
      const source = downloads.get(token)
      response.writeHead(200, { 'content-type': MIME[path.extname(source).toLowerCase()] ?? 'application/octet-stream' })
      fs.createReadStream(source).pipe(response)
      return
    }
    let file = path.resolve(DIST, '.' + decodeURIComponent(url.pathname))
    if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
    response.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(response)
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${server.address().port}`

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'space-film-'))
  const flags = [
    '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    // The film is drawn with the graphics card, and nothing may slow the page while no one looks at it
    '--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--autoplay-policy=no-user-gesture-required'
  ]
  const local = findLocalEncoder()
  // Chrome keeps a profile's caches a folder further in than Electron does
  const kind = local ? 'electron' : 'chrome'
  const shaders = path.join(profile, ...(local ? [] : ['Default']), 'GPUCache')
  const laid = layShaders(kind, shaders)
  // Electron started from a program that is itself Electron run as Node would run as Node too
  const { ELECTRON_RUN_AS_NODE: _asNode, ...env } = process.env
  const chrome = local
    ? spawn(local.electron, [path.join(ROOT, 'mcp', 'local_host.cjs'), ...flags], {
        stdio: ['ignore', 'ignore', 'pipe'], env: { ...env, SPACE_FFMPEG: local.ffmpeg }
      })
    : spawn(findChrome(), [
        '--headless=new', ...flags, '--no-first-run', '--no-default-browser-check', '--window-size=1280,720', 'about:blank'
      ], { stdio: ['ignore', 'ignore', 'pipe'] })

  // The profile goes with the browser, all but the shaders it compiled. A browser that is asked to leave
  // (`ask`) writes those down first; one that does not leave in time, or was never reached, is killed. The
  // browser lets go of its files a moment after it is gone, so the removal retries, and all of it is done
  // before this returns: the server exits right after closing, and a timer set here would never fire
  const gone = new Promise(resolve => chrome.once('exit', resolve))
  let closed = false
  const close = async ask => {
    if (closed) return
    closed = true
    studio = null
    if (ask) await Promise.race([ask().then(() => gone, () => {}), sleep(BROWSER_LEAVES_MS)])
    try { chrome.kill() } catch {}
    await Promise.race([gone, sleep(BROWSER_LEAVES_MS)])
    server.close()
    keepShaders(kind, shaders, laid)
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 }) } catch {}
  }

  try {
    const socketUrl = await new Promise((resolve, reject) => {
      let log = ''
      chrome.stderr.on('data', chunk => {
        log += chunk
        const match = log.match(/DevTools listening on (ws:\/\/\S+)/)
        if (match) resolve(match[1])
      })
      chrome.once('error', reject)
      chrome.once('exit', code => reject(new Error(`The browser closed while starting (code ${code})`)))
      setTimeout(() => reject(new Error('The browser did not start in 20 s')), 20_000).unref()
    })
    // Electron opens its window a moment after its socket
    let target
    for (const deadline = Date.now() + 20_000; !target; await new Promise(resolve => setTimeout(resolve, 100))) {
      const targets = await (await fetch(`http://127.0.0.1:${new URL(socketUrl).port}/json`)).json()
      target = targets.find(entry => entry.type === 'page')
      if (!target && Date.now() > deadline) throw new Error('The browser opened no page in 20 s')
    }
    const socket = new WebSocket(target.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true })
      socket.addEventListener('error', () => reject(new Error('Could not reach the browser')), { once: true })
    })

    let nextId = 0
    const pending = new Map()
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data)
      const waiting = pending.get(message.id)
      if (!waiting) return
      pending.delete(message.id)
      waiting.resolve(message)
    })
    const lost = () => {
      for (const waiting of pending.values()) waiting.reject(new Error('The browser closed'))
      pending.clear()
      void close()
    }
    socket.addEventListener('close', lost)
    chrome.once('exit', lost)

    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++nextId
      pending.set(id, { resolve, reject })
      socket.send(JSON.stringify({ id, method, params }))
    })
    // Runs an expression in the page and returns its value; a thrown error arrives with its message
    const evaluate = async (expression) => {
      const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
      const failure = reply.result?.exceptionDetails
      if (failure) {
        const text = failure.exception?.description ?? failure.text ?? 'The page threw an error'
        // The message may run over several lines (a film's problems come as a list); the stack below it goes
        const lines = text.split('\n')
        const stack = lines.findIndex(line => /^\s+at /.test(line))
        throw new Error(lines.slice(0, stack < 0 ? lines.length : Math.max(stack, 1)).join('\n').replace(/^(Uncaught )?(\(in promise\) )?Error: /, ''))
      }
      if (reply.error) throw new Error(reply.error.message)
      return reply.result?.result?.value
    }

    await send('Page.enable')
    await send('Page.navigate', { url: `${origin}/?agent` })
    const deadline = Date.now() + PAGE_READY_MS
    while ((await evaluate('typeof window.space === "object" && typeof window.space.film === "object"').catch(() => false)) !== true) {
      if (Date.now() > deadline) throw new Error('The page did not load window.space.film; rebuild it with "pnpm build".')
      await new Promise(resolve => setTimeout(resolve, 150))
    }
    // The page's own scene is not watched by anyone: it rests, so the machine draws only films
    await evaluate('window.space.pause()')

    studio = { origin, uploads, downloads, evaluate, close: () => close(() => send('Browser.close')), local: local !== null }
    return studio
  } catch (error) {
    await close()
    throw error
  }
}

// The browser with the page loaded in it. It is started while others draw, though not beside a measurement
// (getReady in scripts/turn.mjs), and a wait for one is told to `say`
const getStudio = async say => studio ?? getReady(openStudio, say)
const reader = createReader(ROOT)
const inPage = (call, ...args) => `window.space.${call}(${args.map(arg => JSON.stringify(arg ?? null)).join(', ')})`

// ---- Tools ----

// The film a call names: the JSON object, or a script, whose mistakes of grammar are found here with their line
// (the page's own reading of a script names the mistake but not where it is)
function filmOf (args) {
  const script = typeof args.script === 'string' ? args.script : typeof args.film === 'string' ? args.film : undefined
  if (script === undefined) {
    if (typeof args.film !== 'object' || args.film === null) throw new Error('Give the film: "film" (the JSON object) or "script" (the script as text)')
    return args.film
  }
  try {
    // Only read, never run: the script runs in the page
    void new vm.Script(`(function () {${script}\n})`, { filename: 'film-script.js' })
  } catch (error) {
    const line = /film-script\.js:(\d+)/.exec(String(error.stack))
    throw new Error(`${line ? `line ${line[1]}: ` : ''}the script cannot be read as JavaScript: ${error.message}`)
  }
  return script
}

// The films a reel's clips may be
const CLIP_FILMS = ['film', 'fractal']
// A clip's film given as the name of a file on this machine, and not as a script
const CLIP_FILE = /^[\w ./\\:~-]+\.(json|js)$/i

// A reel (a film with "clips") as the page takes it: a clip's film named by a path is read here, from the
// folder the server runs in, a .json file as its object and a .js file as its script; a clip's script gets
// the same reading of its grammar a film's does. Anything else is the film it was. What cannot be read is
// thrown, or written into `told` when a check wants it beside what the page finds
function reelOf (film, told = null) {
  if (typeof film !== 'object' || film === null || !Array.isArray(film.clips)) return film
  const problems = []
  const clips = film.clips.map((clip, index) => {
    if (typeof clip !== 'object' || clip === null) return clip
    const read = { ...clip }
    for (const kind of CLIP_FILMS) {
      let source = clip[kind]
      if (typeof source !== 'string') continue
      const where = `clips[${index}].${kind}`
      if (CLIP_FILE.test(source.trim())) {
        // From the folder the server runs in
        const file = path.resolve(source.trim())
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
          problems.push({ where, text: `no film at ${file}` })
          continue
        }
        const written = fs.readFileSync(file, 'utf8')
        if (path.extname(file).toLowerCase() === '.json') {
          try {
            read[kind] = JSON.parse(written)
          } catch (error) {
            problems.push({ where, text: `${file} is not JSON: ${error.message}` })
          }
          continue
        }
        source = written
        read[kind] = written
      }
      try {
        void new vm.Script(`(function () {${source}\n})`, { filename: 'film-script.js' })
      } catch (error) {
        const line = /film-script\.js:(\d+)/.exec(String(error.stack))
        problems.push({ where, text: `${line ? `line ${line[1]}: ` : ''}the script cannot be read as JavaScript: ${error.message}` })
      }
    }
    return read
  })
  if (told) told.push(...problems)
  else if (problems.length > 0) throw new Error(problems.map(problem => `${problem.where}: ${problem.text}`).join('\n'))
  return { ...film, clips }
}

// A fractal film comes as a film does: its JSON, or a script read here for its grammar
const fractalOf = args => filmOf(args)

// The problems a message lists, one each: a numbered list under a first line, or the message itself
function listed (message) {
  const lines = message.split('\n')
  if (lines.length < 2 || !lines[0].endsWith(':') || !lines[1].startsWith('1. ')) return [message]
  const problems = []
  for (const line of lines.slice(1)) {
    if (/^\d+\. /.test(line)) problems.push(line.replace(/^\d+\. /, ''))
    else problems[problems.length - 1] += '\n' + line
  }
  return problems
}

// Pictures a film may name by a path on this machine, as the page reads them (picture.ts)
const PICTURES = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg']

// How a film is read on its way to its pictures: by the page that will draw it, which is handed each picture under a
// one-off token, as the audio is (`release` takes them back), or by Node, for a check, which draws none
function filmsOfPage (page) {
  const tokens = []
  return {
    write: (film, input) => page.evaluate(inPage('film.script', film, input)),
    check: film => page.evaluate(inPage('film.check', film)),
    serve: file => {
      const token = crypto.randomUUID()
      page.downloads.set(token, file)
      tokens.push(token)
      return `${page.origin}/__film/file/${token}`
    },
    release: () => tokens.forEach(token => page.downloads.delete(token))
  }
}
const FILMS_OF_NODE = {
  write: (film, input) => reader.ask('writeFilm', film, input),
  check: film => reader.ask('checkFilm', film),
  serve: () => ''
}

// The pictures a film names by a path: where each is read from, and the ones that are not there. A script's paths are
// known only once it has written its JSON, so that comes first
async function filmPictures (films, film, input) {
  // A reel's pictures are those of its clips that are films of the scene, each found as a film's are
  if (typeof film === 'object' && film !== null && Array.isArray(film.clips)) {
    const all = { images: {}, missing: [] }
    for (const [index, clip] of film.clips.entries()) {
      if (typeof clip !== 'object' || clip === null || (typeof clip.film !== 'object' && typeof clip.film !== 'string') || clip.film === null) continue
      const found = await filmPictures(films, clip.film, clip.input).catch(() => null)
      if (!found) continue
      Object.assign(all.images, found.images)
      all.missing.push(...found.missing.map(line => `clips[${index}].film.${line}`))
    }
    return all
  }
  const written = typeof film === 'string' ? (await films.write(film, input)).film : film
  // A journey through the powers of ten and a shape of the field draw pictures the film's plan names (film.check)
  const planned = ((await films.check(written).catch(() => null))?.pictures ?? [])
  const graphics = Array.isArray(written?.graphics) ? written.graphics : []
  const images = {}
  const missing = []
  const named = [
    ...graphics.map((graphic, index) => [`graphics[${index}].src`, ['image', 'globe'].includes(graphic?.kind) && typeof graphic.src === 'string' ? graphic.src.trim() : '']),
    ...planned.map(src => ['a picture the film draws', src])
  ]
  // A picture its graphics name is named by its plan too: it is told once, where it is written
  const seen = new Set()
  for (const [where, src] of named) {
    if (src === '' || seen.has(src) || ['data:', 'blob:', 'http://', 'https://'].some(start => src.toLowerCase().startsWith(start))) continue
    seen.add(src)
    const file = path.resolve(process.cwd(), src)
    if (!PICTURES.includes(path.extname(file).toLowerCase())) {
      missing.push(`${where}: ${src} is not a picture this server hands out (${PICTURES.join(', ')})`)
    } else if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      // A file of the page (its public/ folder) is read at the page's own address
      const ofPage = path.resolve(DIST, src)
      if (!ofPage.startsWith(DIST + path.sep) || !fs.existsSync(ofPage) || !fs.statSync(ofPage).isFile()) {
        missing.push(`${where}: no picture at ${file}, nor among the page's files`)
      }
    } else {
      images[src] = films.serve(file)
    }
  }
  return { images, missing }
}

// Words the frames drew crowded, by other words, a shape's stroke or a platform's interface, or faint over a
// bright picture, one to a line: each is a defect a
// viewer sees, for the film's maker to move before the review
function crowdedLines (crowded) {
  return Array.isArray(crowded) && crowded.length > 0 ? `\nCrowded:\n${crowded.map(line => '  ' + line).join('\n')}` : ''
}

// The numbers a preview reads off each of its frames and a render off all of them (picture_numbers.ts), a line each
function pictureLines (picture) {
  return Array.isArray(picture) && picture.length > 0 ? `\nPicture:\n${picture.map(line => '  ' + line).join('\n')}` : ''
}

// A drawing is dist/'s, built when it was built: one older than a source of the page is told, since what was just
// changed is not in it. A build named by SPACE_DIST is asked for as it is
function oldBuild () {
  if (process.env.SPACE_DIST) return ''
  const built = fs.statSync(path.join(DIST, 'index.html')).mtimeMs
  const newer = fs.readdirSync(path.join(ROOT, 'src'), { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && fs.statSync(path.join(entry.parentPath, entry.name)).mtimeMs > built).map(entry => entry.name)
  if (newer.length === 0) return ''
  return `\nOld build: dist/ was built before ${newer.slice(0, 3).join(', ')}${newer.length > 3 ? ` and ${newer.length - 3} more` : ''} changed, so this is not drawn from src/ as it stands. Run "pnpm build".`
}

async function runTool (name, args, report) {
  const text = value => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 1) }] })
  // A plan's notes as the lines an agent reads (what changes nothing, then what was adjusted), and whole, each
  // { code, key, message }, with the settings that change nothing and those moved onto their sliders, as the
  // answer's structured content
  const toldLines = notes => {
    const inert = notes.filter(told => told.code === 'inert')
    const rest = notes.filter(told => told.code !== 'inert')
    return [
      ...(inert.length > 0 ? [`Inert: ${inert.map(told => told.message).join('; ')}`] : []),
      ...(rest.length > 0 ? [`Adjusted: ${rest.map(told => told.message).join('; ')}`] : [])
    ]
  }
  const whole = (answer, told) => ({ ...answer, structuredContent: { notes: told.notes, ...(told.inert ? { inert: told.inert } : {}), ...(told.clamped ? { clamped: told.clamped } : {}) } })

  if (name === 'space_guide') return text(await reader.ask('filmGuide', args.topic))

  if (name === 'space_describe') {
    const filter = typeof args.filter === 'string' && args.filter.trim() !== '' ? args.filter.trim() : undefined
    const category = typeof args.category === 'string' && args.category.trim() !== '' ? args.category.trim() : undefined
    // The two are taken as one query, and a call with neither as a call for every setting
    const query = { ...(filter ? { text: filter } : {}), ...(category ? { category } : {}) }
    const [settings, presets] = await Promise.all([reader.ask('describeDefaults', query), reader.ask('listPresets')])
    return text(describeText(settings, presets, filter, category))
  }

  if (name === 'space_check') {
    // What this machine cannot read of a reel's clips is told together with what the planner finds wrong
    const unreadClips = []
    const film = reelOf(filmOf(args), unreadClips)
    // A picture named by a path is looked for here, and told with whatever else was found wrong; a script that
    // could not be read names none
    let unread = null
    const checked = await reader.ask('checkFilm', film, args.input).catch(error => { unread = error })
    const lost = unread && typeof film === 'string' ? [] : (await filmPictures(FILMS_OF_NODE, film, args.input).catch(() => null))?.missing ?? []
    if (unreadClips.length > 0) {
      // The planner told those clips too, without the file or the line: its telling of them gives way to this one
      const found = unread ? listed(unread.message).filter(line => !unreadClips.some(problem => line.startsWith(problem.where + ':'))) : []
      const all = [...found, ...unreadClips.map(problem => `${problem.where}: ${problem.text}`), ...lost]
      throw new Error(all.length === 1 ? all[0] : `${all.length} things in this reel cannot be read:\n${all.map((line, index) => `${index + 1}. ${line}`).join('\n')}`)
    }
    if (unread) throw lost.length > 0 ? new Error(`${unread.message}\nAnd on this machine:\n${lost.join('\n')}`) : unread
    if (lost.length > 0) throw new Error(lost.join('\n'))
    const lines = [
      `The film: ${+checked.duration.toFixed(2)} s, ${checked.fps} fps, ${checked.width}x${checked.height}, ${checked.frames} frames.`,
      ...toldLines(checked.notes),
      'Timeline:',
      ...checked.timeline.map(line => '  ' + line)
    ]
    if (typeof film === 'string') {
      const written = await reader.ask('writeFilm', film, args.input)
      const marks = Object.entries(written.marks).map(([mark, second]) => `${mark} ${second} s`)
      if (marks.length > 0) lines.push(`Marks: ${marks.join(', ')}`)
      if (typeof args.out === 'string' && args.out.trim() !== '') {
        const out = path.resolve(process.cwd(), args.out)
        fs.mkdirSync(path.dirname(out), { recursive: true })
        fs.writeFileSync(out, JSON.stringify(written.film, null, 1) + '\n')
        lines.push(`Wrote ${out}`)
      }
    }
    return whole(text(lines.join('\n')), checked)
  }

  const page = DRAWS.test(name) ? await getStudio() : null

  if (name === 'space_preview') {
    const film = reelOf(filmOf(args))
    const options = {}
    if (args.oneScene === true) options.oneScene = true
    if (Array.isArray(args.at)) options.at = args.at
    if (typeof args.frames === 'number') options.frames = args.frames
    if (args.still === true) options.still = true
    if (typeof args.stillWidth === 'number') options.stillWidth = args.stillWidth
    if (Array.isArray(args.variants)) options.variants = args.variants
    if (args.input !== undefined) options.input = args.input
    const films = filmsOfPage(page)
    const sheet = await filmPictures(films, film, args.input).then(pictures => {
      if (pictures.missing.length > 0) throw new Error(pictures.missing.join('\n'))
      options.images = pictures.images
      return withProgress(page, report, () => page.evaluate(inPage('film.preview', film, options)))
    }).finally(films.release)
    const note = oldBuild() + toldLines(sheet.notes).map(line => `\n${line}`).join('') + crowdedLines(sheet.crowded) + pictureLines(sheet.picture)
    // The film as it was understood, so what was meant can be checked against it before a render
    const timeline = `\nTimeline:\n${sheet.timeline.map(line => '  ' + line).join('\n')}`
    let written = ''
    if (typeof args.out === 'string' && args.out.trim() !== '') {
      const out = path.resolve(process.cwd(), args.out)
      fs.mkdirSync(path.dirname(out), { recursive: true })
      fs.writeFileSync(out, Buffer.from(sheet.image, 'base64'))
      written = ` Written to ${out}.`
    }
    return {
      content: [
        { type: 'image', data: sheet.image, mimeType: sheet.mimeType },
        {
          type: 'text',
          text: (options.still ? `A still of ${sheet.width}x${sheet.height} at ${sheet.times[0]} s.${written} ` : `${sheet.variants ? `${sheet.variants.length} variants (${sheet.variants.join(' | ')}), frames` : 'Frames'} at ${sheet.times.join(', ')} s, left to right, top to bottom.${written} `) +
            `The film: ${sheet.film.duration} s, ${sheet.film.fps} fps, ${sheet.film.width}x${sheet.film.height}.${note}${timeline}`
        }
      ],
      structuredContent: { notes: sheet.notes, tiles: sheet.tiles }
    }
  }

  if (name === 'space_fractal_guide') return text(await reader.ask('fractalGuide'))

  if (name === 'space_fractal_check') {
    const film = fractalOf(args)
    const checked = await reader.ask('checkFractal', film, args.input)
    const lines = [
      `The film: ${+checked.duration.toFixed(2)} s, ${checked.fps} fps, ${checked.width}x${checked.height}, ${checked.frames} frames.`,
      ...toldLines(checked.notes),
      ...checked.timeline
    ]
    if (typeof film === 'string') {
      const written = await reader.ask('writeFractal', film, args.input)
      const marks = Object.entries(written.marks).map(([mark, second]) => `${mark} ${second} s`)
      if (marks.length > 0) lines.push(`Marks: ${marks.join(', ')}`)
      if (typeof args.out === 'string' && args.out.trim() !== '') {
        const out = path.resolve(process.cwd(), args.out)
        fs.mkdirSync(path.dirname(out), { recursive: true })
        fs.writeFileSync(out, JSON.stringify(written.film, null, 1) + '\n')
        lines.push(`Wrote ${out}`)
      }
    }
    return text(lines.join('\n'))
  }

  if (name === 'space_fractal_preview') {
    const options = {}
    if (Array.isArray(args.at)) options.at = args.at
    if (typeof args.frames === 'number') options.frames = args.frames
    if (args.input !== undefined) options.input = args.input
    const sheet = await withProgress(page, report, () => page.evaluate(inPage('fractal.preview', fractalOf(args), options)))
    const note = oldBuild() + toldLines(sheet.notes).map(line => `\n${line}`).join('') + pictureLines(sheet.picture)
    return {
      content: [
        { type: 'image', data: sheet.image, mimeType: sheet.mimeType },
        {
          type: 'text',
          text: `Frames at ${sheet.times.join(', ')} s, left to right, top to bottom, ${sheet.msPerTile} ms each at this size. ` +
            `The film: ${sheet.film.duration} s, ${sheet.film.fps} fps, ${sheet.film.width}x${sheet.film.height}.${note}\n${sheet.timeline.join('\n')}`
        }
      ]
    }
  }

  if (name === 'space_render' || name === 'space_fractal_render') {
    if (typeof args.out !== 'string' || args.out.trim() === '') throw new Error('out takes the path of the mp4 to write')
    const fractal = name === 'space_fractal_render'
    const film = fractal ? fractalOf(args) : reelOf(filmOf(args))
    let out = path.resolve(process.cwd(), args.out)
    if (path.extname(out).toLowerCase() !== '.mp4') out += '.mp4'
    fs.mkdirSync(path.dirname(out), { recursive: true })

    const options = { upload: '' }
    if (args.oneScene === true) options.oneScene = true
    if (args.quality !== undefined) options.quality = args.quality
    if (args.input !== undefined) options.input = args.input
    const tokens = []
    if (args.audio !== undefined) {
      const audio = path.resolve(process.cwd(), String(args.audio))
      if (!fs.existsSync(audio)) throw new Error(`No audio file at ${audio}`)
      const token = crypto.randomUUID()
      page.downloads.set(token, audio)
      tokens.push(() => page.downloads.delete(token))
      options.audio = `${page.origin}/__film/file/${token}`
    }
    const films = filmsOfPage(page)
    const pictures = fractal ? { images: {}, missing: [] } : await filmPictures(films, film, args.input)
    tokens.push(films.release)
    if (pictures.missing.length > 0) {
      films.release()
      throw new Error(pictures.missing.join('\n'))
    }
    options.images = pictures.images
    // The file is written beside its place and moved there whole, so a failed render leaves nothing half done
    const token = crypto.randomUUID()
    const target = { path: `${out}.part`, file: undefined, written: false, error: null }
    const closeFile = () => {
      if (target.file === undefined) return
      fs.closeSync(target.file)
      target.file = undefined
    }
    page.uploads.set(token, target)
    tokens.push(() => page.uploads.delete(token))
    options.upload = `${page.origin}/__film/upload/${token}`
    // Where this machine encodes outside the browser, the page's encoder writes the file itself; a frame
    // that encoder cannot take is still sent the other way
    if (page.local) options.local = target.path

    try {
      const draw = () => withProgress(page, report, () => page.evaluate(inPage(fractal ? 'fractal.render' : 'film.render', film, options)))
      // An encoder outside the browser is another program, and it may be stopped under the film. The film
      // is then drawn again for the browser's own encoder, and the answer says so
      let stopped = ''
      const summary = await draw().catch(error => {
        if (!options.local || !String(error.message).startsWith('ffmpeg stopped')) throw error
        stopped = `\nThe encoder outside the browser failed (${error.message}); the browser encoded this film.`
        delete options.local
        fs.rmSync(target.path, { force: true })
        return draw()
      })
      const arrived = target.written || (summary.encoder.startsWith('ffmpeg') && fs.existsSync(target.path))
      if (target.error || !arrived) throw target.error ?? new Error('The file did not arrive from the page')
      closeFile()
      fs.renameSync(target.path, out)
      const { notes, crowded, picture, ...facts } = summary
      const note = oldBuild() + toldLines(notes).map(line => `\n${line}`).join('') + crowdedLines(crowded) + pictureLines(picture) + stopped
      return whole(text(`Wrote ${out}\n${Object.entries(facts).filter(([, value]) => value !== null).map(([key, value]) => `${key}: ${value}`).join(', ')}${note}`), { notes })
    } finally {
      for (const release of tokens) release()
      closeFile()
      fs.rmSync(target.path, { force: true })
    }
  }

  throw new Error(`Unknown tool "${name}". Tools: ${TOOLS.map(tool => tool.name).join(', ')}`)
}

// While the page draws, tells the client how far it is, when the client asked to be told. The newborn's past
// a film's field is carried through before its first frame (film.progress().past) is told too, and on the
// terminal of a client that asked for nothing (space.mjs), as a wait in the queue is, so a render or a still
// that waits minutes for it never looks like one that hangs
async function withProgress (page, report, work) {
  let pastTold = -Infinity
  const timer = setInterval(async () => {
    try {
      const state = await page.evaluate('window.space.film.progress()')
      const past = state.past > 0 ? `${state.pastWords} (${state.past} of ${state.pastSteps} steps)` : ''
      if (report) {
        if (past) report(state.frame, Math.max(state.frames, 1), past)
        else if (state.frames > 0) report(state.frame, state.frames, `${state.phase} ${state.frame}/${state.frames}`)
      } else if (past && Date.now() - pastTold >= PAST_TOLD_EVERY_MS) {
        pastTold = Date.now()
        console.error(past)
      }
    } catch {}
  }, PROGRESS_EVERY_MS)
  try {
    return await work()
  } finally {
    clearInterval(timer)
  }
}

// ---- MCP over stdio: one JSON-RPC message per line ----

const write = message => process.stdout.write(JSON.stringify(message) + '\n')
// The page draws one film at a time, so calls wait their turn
let queue = Promise.resolve()
const DRAWS = /_(preview|render)$/

async function handle (message) {
  const { id, method, params } = message
  if (id === undefined) return
  const reply = result => write({ jsonrpc: '2.0', id, result })
  const refuse = (code, text) => write({ jsonrpc: '2.0', id, error: { code, message: text } })

  if (method === 'initialize') {
    const asked = params?.protocolVersion
    return reply({
      protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
      capabilities: { tools: {} },
      serverInfo: SERVER,
      instructions: INSTRUCTIONS
    })
  }
  if (method === 'ping') return reply({})
  if (method === 'tools/list') return reply({ tools: TOOLS })
  if (method === 'tools/call') {
    const progressToken = params?._meta?.progressToken
    const report = progressToken === undefined
      ? null
      : (progress, total, text) => write({ jsonrpc: '2.0', method: 'notifications/progress', params: { progressToken, progress, total, message: text } })
    queue = queue.then(async () => {
      // A wait is told to a client that follows the call's progress, and on the terminal of one that does
      // not (space.mjs), so a call that stands in the queue never looks like one that hangs
      const say = text => report ? report(0, 1, text) : console.error(text)
      let release = null
      try {
        // The browser is at hand before the turn is taken, so the turn is held for the drawing alone. The
        // tools that only read a film start no browser and take no turn
        // A client that holds the turn itself for a run of drawings (SPACE_TURN_HELD, gates.mjs) is drawn for at once:
        // a wait for the turn it holds would never end
        const draws = DRAWS.test(params?.name ?? '')
        if (draws && process.env.SPACE_TURN_HELD) studio ?? await openStudio()
        else if (draws) await getStudio(say)
        if (draws && !process.env.SPACE_TURN_HELD) release = await takeTurn(params.name, say)
        reply(await runTool(params?.name, params?.arguments ?? {}, report))
      } catch (error) {
        reply({ content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }], isError: true })
      } finally {
        release?.()
      }
    })
    return
  }
  // For a client that holds the turn itself over many drawings (gates.mjs, fuzz.mjs): the browser started and the page
  // loaded before it asks for the turn
  if (method === 'space/open') {
    queue = queue.then(() => getStudio()).then(() => reply({}), error => refuse(-32000, String(error.message ?? error)))
    return
  }
  refuse(-32601, `Method not found: ${method}`)
}

const lines = readline.createInterface({ input: process.stdin })
lines.on('line', line => {
  if (line.trim() === '') return
  let message
  try {
    message = JSON.parse(line)
  } catch {
    return write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })
  }
  void handle(message)
})

const shutdown = async () => {
  reader.close()
  await studio?.close()
  process.exit(0)
}
// The client closing its end is the signal to leave, once the calls already taken are answered
lines.on('close', () => { void queue.then(shutdown) })
process.on('SIGINT', () => { void shutdown() })
process.on('SIGTERM', () => { void shutdown() })
