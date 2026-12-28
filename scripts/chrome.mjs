// A headless Chrome a script drives over its DevTools socket, on the graphics card (ANGLE on Direct3D 11,
// as the page runs on Windows) and in a profile of its own, which goes with the browser: every program it
// compiles, it compiles cold. Needs Node 22+ (its WebSocket) and Chrome, Chromium or Edge.
//
//   const browser = await openBrowser()
//   try { await browser.evaluate('1 + 1') } finally { await browser.close() }
//
// The page's panels, looked at and pressed: ui_page.mjs, which builds on this and draws no scene.
//
// On the operator's machine it opens for what `draws` nothing alone (lab.mjs hlsl): every program a page links there is
// compiled by Direct3D's compiler on the processor, ten cores for minutes, in each new profile again.
//
// A script that draws with it takes the machine's turn first (turn.mjs). bench.mjs and the film server
// (mcp/space_mcp.mjs) still open their browsers themselves, with the flags their measurements and films need.
//
// `evaluate` gives a value as DevTools sends it, and DevTools sends -0, NaN and the infinities apart from a
// value: they come back undefined. A check that reads a number adds `+ 0` in the page or compares there.
// A new profile each time also means the browser draws each kind of content (a card, the list of a search)
// for the first time in every run, which holds the page's frames up for 0.1 to 0.2 s once: the page's own
// cost is measured after a reload inside one browser. A walk of the page that opens films keeps one browser of its own
// for all its scripts, started with a --user-data-dir in scratch/, each script in a tab of it: a film's programs compile once.
//
// A drag with the browser's own mouse is Input.dispatchMouseEvent: a press, moves and a lift. A move with
// the button held says `button: 'left'` beside `buttons: 1`, or the browser starts no drag from a draggable.
// With Input.setInterceptDrags on it tells what is carried in an Input.dragIntercepted event, which `send`
// does not hear (a script that needs it opens a socket of its own), and the rest of the drag is
// Input.dispatchDragEvent with that data: dragEnter, dragOver, drop.
//
// A press on a row of a card is aimed at its middle once scrollIntoView({ block: 'center' }) has it clear of the card's
// sticky head, which on the narrow sheet covers what is scrolled to the top and takes the press meant for it.
//
// The headless browser refuses the pointer's lock (`pointerlockerror`): a check of a drag under the lock stands
// in for the browser's part (requestPointerLock, document.pointerLockElement, pointerlockchange) and sends the
// locked pointer's moves itself, pointermove with movementX and movementY.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mayDraw } from './turn.mjs'

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

export function findBrowser () {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const home = os.homedir()
  const candidates = process.platform === 'win32'
    ? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      path.join(process.env.LOCALAPPDATA ?? path.join(home, 'AppData/Local'), 'Google/Chrome/Application/chrome.exe'),
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe']
    : process.platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium']
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
  const found = candidates.find(candidate => fs.existsSync(candidate))
  if (!found) throw new Error('No Chrome, Chromium or Edge found. Set CHROME_PATH to the browser to use.')
  return found
}

// What a new profile does beside the page: Windows' search for a proxy alone held the first request for a second
const QUIET = ['--no-proxy-server', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions', '--disable-default-apps', '--no-default-browser-check']

// How the profiles of its browsers are named in the temporary folder
const PROFILE = 'space-browser-'

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.md': 'text/markdown', '.png': 'image/png' }

// Serves a build of the page on a free port of this machine; `server.address().port` is it
export function serve (folder) {
  const missing = file => !fs.existsSync(file) || fs.statSync(file).isDirectory()
  const server = createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname)
    let file = path.join(folder, name)
    if (name === '/' || missing(file)) file = path.join(folder, 'index.html')
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(response)
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)))
}

// Of a profile whose script was killed before it could close its browser (a `timeout` before it, a stopped command), some
// 95 MB each, a few go at every close: 130 of them stood at 12 GB on this machine. One is taken for left only after
// LEFT_AFTER_MS and once no browser holds it: Windows refuses to take the lock file of a running one away, elsewhere the
// lock names its process
const LEFT_AFTER_MS = 6 * 3600e3
const SWEPT_AT_ONCE = 2
function inUse (profile) {
  try {
    if (process.platform === 'win32') fs.rmSync(path.join(profile, 'lockfile'), { force: true })
    else process.kill(Number(fs.readlinkSync(path.join(profile, 'SingletonLock')).split('-').pop()), 0)
    return process.platform !== 'win32'
  } catch {
    return process.platform === 'win32'
  }
}
function sweepProfiles () {
  let swept = 0
  for (const name of fs.readdirSync(os.tmpdir())) {
    if (swept === SWEPT_AT_ONCE) return
    if (!name.startsWith(PROFILE)) continue
    const profile = path.join(os.tmpdir(), name)
    try {
      if (Date.now() - fs.statSync(profile).birthtimeMs < LEFT_AFTER_MS || inUse(profile)) continue
      fs.rmSync(profile, { recursive: true, force: true })
      swept++
    } catch {
      // Another script takes it away at this moment, or a file of it is held: the next close comes back to it
    }
  }
}

// Opens the browser on a blank page. `send` is a DevTools command; `evaluate` runs an expression in the
// page, waits for a promise it gives and returns its value, and throws what the page threw; `close` ends
// the browser and takes its profile away once it has let go of its files
export async function openBrowser ({ flags = [], width = 1280, height = 720, draws = true } = {}) {
  if (draws) mayDraw()
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), PROFILE))
  const browser = spawn(findBrowser(), [
    '--headless=new', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--ignore-gpu-blocklist', ...QUIET, ...flags,
    `--window-size=${width},${height}`, '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'
  ], { stdio: 'ignore' })
  const exited = new Promise(resolve => browser.once('exit', resolve))
  // Asked to leave (`ask`, once its socket is open), the browser ends its own processes, which hold the
  // profile's files; one that does not leave in time is killed. A profile whose files are still held
  // after that stays in the temporary folder: what the browser was opened for is done by then
  const close = async ask => {
    if (ask) await Promise.race([ask().then(() => exited, () => {}), sleep(3000)])
    browser.kill()
    await Promise.race([exited, sleep(5000)])
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 })
    } catch {
      // Held by a process of the browser that has not gone yet
    }
    sweepProfiles()
  }
  try {
    let port
    for (let i = 0; i < 100 && !port; i++) {
      await sleep(100)
      try {
        port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]
      } catch {
        // The browser has not written its port yet
      }
    }
    if (!port) throw new Error('the browser did not open its DevTools port')
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
    const socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true })
      socket.addEventListener('error', () => reject(new Error('could not reach the browser')), { once: true })
    })
    let id = 0
    const pending = new Map()
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data)
      pending.get(message.id)?.(message)
      pending.delete(message.id)
    })
    // A browser that goes while a command waits answers it with nothing, and the caller reads that as its end
    socket.addEventListener('close', () => {
      for (const answer of pending.values()) answer({ error: { message: 'the browser closed' } })
      pending.clear()
    })
    const send = (method, params = {}) => new Promise(resolve => {
      // A browser that went while its script waited (for the machine's turn, say) takes no command: a
      // socket that is not open drops what it is sent without a word, and the command would wait for ever
      if (socket.readyState !== WebSocket.OPEN) {
        resolve({ error: { message: 'the browser closed' } })
        return
      }
      pending.set(++id, resolve)
      socket.send(JSON.stringify({ id, method, params }))
    })
    const evaluate = async expression => {
      const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
      if (reply.error) throw new Error(reply.error.message)
      const thrown = reply.result.exceptionDetails
      if (thrown) throw new Error(thrown.exception?.description ?? thrown.text ?? 'the page threw')
      return reply.result.result.value
    }
    return { send, evaluate, close: () => close(() => send('Browser.close')) }
  } catch (error) {
    await close()
    throw error
  }
}
