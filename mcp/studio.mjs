// The browser the page draws in: the built page (dist/, or SPACE_DIST) served from this machine and one headless browser on
// it, driven over its DevTools socket. The film server (space_mcp.mjs) opens one for itself; one that stands on a pod between
// calls is warm_browser.mjs's.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const DIST = path.resolve(process.env.SPACE_DIST ?? path.join(ROOT, 'dist'))
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.flac': 'audio/flac'
}
// A machine that draws by its processor (a rehearsal's pod) names a longer one
export const PAGE_READY_MS = Number(process.env.SPACE_PAGE_MS) || 30_000
// How long a browser asked to leave is given before it is killed
const BROWSER_LEAVES_MS = 2000
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// ---- The page: a static server for dist/ and one headless Chrome on it ----

// Chrome and Electron draw the page fastest of what runs it (RTX 3070, Windows, 30.12.2026; a 720p still, and 1080p frames a second
// handed to an encoder that drops them): 0.4 s and 150 to 171. Firefox 162 by the card's own OpenGL: 0.8 s and 28. Servo 0.9 draws
// by the processor, and the scene's shaders do not build in it. headless-gl 10 rc in Node, ANGLE with no browser: 1.1 to 1.7 s and 92, its frames copied by the
// processor. By Vulkan Chrome gives those numbers only with --in-process-gpu, else 19 to 29, its 2D canvas then being the processor's; by
// Direct3D 11 the flag gains nothing, nor on a pod (scripts/pod_start.sh, `encoder`). A film's mp4 is fastest by Direct3D 11 with Chrome's own encoder: 95 to 113, and 32 in 4K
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
// Where the card gives no encoder (some pods' hosts), the processor's own takes the film on Linux: the browser there has none but its own on the
// processor, a tenth as fast, whose first frames of every film are soft. Elsewhere the film is then Chrome's, as it is without Electron or ffmpeg
export function localPrograms () {
  if (process.env.SPACE_BROWSER_ENCODER === '1') return null
  const home = path.join(os.homedir(), '.space-film')
  const exe = process.platform === 'win32' ? '.exe' : ''
  const electron = process.env.SPACE_ELECTRON ??
    path.join(home, 'electron', process.platform === 'darwin' ? 'Electron.app/Contents/MacOS/Electron' : `electron${exe}`)
  const ffmpeg = process.env.SPACE_FFMPEG ?? [home, ...(process.env.PATH ?? '').split(path.delimiter)]
    .map(dir => path.join(dir, `ffmpeg${exe}`)).find(file => fs.existsSync(file))
  return ffmpeg && fs.existsSync(electron) && fs.existsSync(ffmpeg) ? { electron, ffmpeg } : null
}
// The encoder last found, kept beside the shaders: asking each time held every browser's start for half a second. None found is
// asked anew, and one that has since gone fails the render's ffmpeg, whose film Chrome then encodes
const ENCODER = path.join(os.tmpdir(), 'space-film-encoder.json')
function findLocalEncoder () {
  const { electron, ffmpeg } = localPrograms() ?? {}
  if (!electron) return null
  const asked = `${ffmpeg} ${fs.statSync(ffmpeg).mtimeMs}`
  try {
    const found = JSON.parse(fs.readFileSync(ENCODER, 'utf8'))
    if (found.asked === asked) return { electron, ffmpeg, encoder: found.encoder }
  } catch {
    // None kept yet, or one is being written this moment
  }
  // One black frame through each: ffmpeg may be built without it, the machine may have no such card
  const encoder = ['h264_nvenc', ...(process.platform === 'linux' ? ['libx264'] : [])].find(name => spawnSync(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=black:s=256x256:r=30', '-frames:v', '1',
    '-c:v', name, '-f', 'null', '-'
  ], { stdio: 'ignore', timeout: 15_000, windowsHide: true }).status === 0)
  if (!encoder) return null
  fs.writeFileSync(ENCODER, JSON.stringify({ asked, encoder }))
  return { electron, ffmpeg, encoder }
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

// Speaks to a page by its DevTools socket: `send` is a command, `evaluate` runs an expression in the page, `leave` ends the talk
// and not the browser; `lost` hears of the socket's end
export async function talkTo (address, lost) {
  const socket = new WebSocket(address)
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
  const gone = () => {
    for (const waiting of pending.values()) waiting.reject(new Error('The browser closed'))
    pending.clear()
    lost()
  }
  socket.addEventListener('close', gone)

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
  return { send, evaluate, leave: () => { socket.removeEventListener('close', gone); socket.close() } }
}

// A pod's Electron draws a film's 2D canvas by GL over Vulkan, and smooths its shapes by four samples a pixel where it may
// (Skia's dynamic MSAA). As those are gathered into the canvas one of the four is missing along the ends of all that was drawn since
// the picture: lines a pixel wide and a quarter darker, seen beside a glow or a globe on a bright frame. Chrome has the same
// defect on its list for ARM's cards (gpu_driver_bug_list.json, 440), and this switch is its cure: a shape's edge is then
// smoothed by the share of a pixel it covers. The canvas drawn by Vulkan itself (--enable-features=Vulkan) leaves no line
// either, and carries each frame through the processor's memory on its way from the scene and to the encoder
const SMOOTHED_BY_SHARE = '--msaa_is_slow'

// `also` answers a request of its own before the page's files (warm_browser.mjs), `closed` hears of the browser's end
export async function openStudio (way, { also, closed: ended } = {}) {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    throw new Error(`The page is not built: ${DIST} has no index.html. Run "pnpm build" in ${ROOT} first.`)
  }
  if (typeof WebSocket !== 'function') throw new Error('Node 22 or newer is needed (it has WebSocket built in).')

  // Files that go in (audio) and come out (the mp4) pass through this server under one-off tokens
  const uploads = new Map()
  const downloads = new Map()
  // The copies a render leaves of itself (render_keep.mjs), by token: what takes each
  const copies = new Map()
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost')
    const [, area, kind, token] = url.pathname.split('/')
    if (also?.(area, kind, request, response, url)) return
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
    if (area === '__film' && kind === 'copy' && request.method === 'POST' && copies.has(token)) {
      const keep = copies.get(token)
      const into = keep.incoming()
      const file = fs.createWriteStream(into)
      const refuse = error => { if (!response.headersSent) response.writeHead(500).end(String(error.message ?? error)) }
      file.once('error', refuse)
      request.once('error', refuse)
      file.once('close', () => {
        try {
          // One cut on its way is no copy
          if (!request.complete || response.headersSent) throw new Error('the copy did not come whole')
          keep.keep(into, Number(url.searchParams.get('frame')))
          response.writeHead(204).end()
        } catch (error) {
          refuse(error)
        }
      })
      request.pipe(file)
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
  const local = findLocalEncoder()
  const flags = [
    '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    // The film is drawn with the graphics card, and nothing may slow the page while no one looks at it
    '--ignore-gpu-blocklist', '--enable-gpu', ...(way ? [`--use-angle=${way}`] : []),
    ...(local && process.platform === 'linux' ? [SMOOTHED_BY_SHARE] : []),
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--autoplay-policy=no-user-gesture-required'
  ]
  // Chrome keeps a profile's caches a folder further in than Electron does
  const kind = `${local ? 'electron' : 'chrome'}${way === 'vulkan' ? '-vulkan' : ''}`
  const shaders = path.join(profile, ...(local ? [] : ['Default']), 'GPUCache')
  const laid = layShaders(kind, shaders)
  // The pods' log tells a job whose browser had to start from one that found it warm (scripts/pod_run.sh)
  if (process.env.POD_JOB) fs.writeFileSync(path.join(process.env.POD_JOB, 'browser'), 'cold')
  // Electron started from a program that is itself Electron run as Node would run as Node too
  const { ELECTRON_RUN_AS_NODE: _asNode, ...env } = process.env
  const chrome = local
    ? spawn(local.electron, [path.join(ROOT, 'mcp', 'local_host.cjs'), ...flags], {
        stdio: ['ignore', 'ignore', 'pipe'], env: { ...env, SPACE_FFMPEG: local.ffmpeg, SPACE_ENCODER: local.encoder }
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
    ended?.()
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
    const { send, evaluate } = await talkTo(target.webSocketDebuggerUrl, () => void close())
    chrome.once('exit', () => void close())

    await send('Page.enable')
    await send('Page.navigate', { url: `${origin}/?agent` })
    const deadline = Date.now() + PAGE_READY_MS
    while ((await evaluate('typeof window.space === "object" && typeof window.space.film === "object"').catch(() => false)) !== true) {
      if (Date.now() > deadline) throw new Error('The page did not load window.space.film; rebuild it with "pnpm build".')
      await new Promise(resolve => setTimeout(resolve, 150))
    }
    // The page's own scene is not watched by anyone: it rests, so the machine draws only films
    await evaluate('window.space.pause()')

    return {
      way, origin, uploads, copies, evaluate, talksAt: target.webSocketDebuggerUrl, local,
      hand: (token, file) => { downloads.set(token, file) }, take: token => { downloads.delete(token) },
      close: () => close(() => send('Browser.close'))
    }
  } catch (error) {
    await close()
    throw error
  }
}
