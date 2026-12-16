#!/usr/bin/env node
// The scene's state in numbers, from a shell: window.space.measure() of the built page, read as the scene
// runs. For a law whose check is a number of the running scene (a count of the field's kinds, a sum that is
// to hold, the pair's gap) and for a session with no browser tool. Needs Node 22+, Chrome, Chromium or Edge,
// and the page built (pnpm build).
//
//   node scripts/measure.mjs [<dist>] [--set '<json>'] [--born] [--frames 600] [--every 100] [--settle 120]
//                            [--from 1] [--to 10000] [--json <file>] [--then '<json>'] [--wait 0] [--clock <key>]
//
// It serves the build (this checkout's dist/ unless one is named) in headless Chrome at 1920x1080 with
// ?agent, waits for the page's first frames (and says how long they took, its profile new and every program
// compiled cold, to the half second it counts frames by), ends its opening, hands it the settings of --set through
// window.space.set, lets --settle frames pass and then measures: once, and again every --every steps of the
// field until it has made --frames steps more (0: the one measure). A line a measure: the field's steps, the
// scene's seconds, how many particles are of each kind, the angular momentum of matter in orbit, the share
// of the field whose step ran out of pieces with time left (rushed, docs/scene.md), how many hold a place or a
// speed that is no number (`unfinite`, a defect of the step, which no other column reads), how many particles stand
// nearer the main hole than --from Schwarzschild radii, the fastest speed a particle keeps by its own clock,
// in the speed of light (`fastest` of measure(), which says how a far camera sees it), and the mean speed
// toward the camera of the flight's matter in it (`flight`), and a torn star's debris's energy about the main hole
// (`debris`): its mean, standard deviation and half-width in c^2 and the share of it bound. It ends with what
// the kinds add up to beside Particles and how many records were no number (exit 1 when they differ or any was)
// and how far the momentum left its first value. What a horizon takes is made anew in its band with a new orbit's
// angular momentum, so the momentum is a fed disc's sum, held under a drag that takes a ring's: a ring's own loss is
// read off `node scripts/lab.mjs step --engine --shader-birth` (friction/scene.md, 2026-12-13).
// --from and --to are the ends of the distances' bins, in Schwarzschild radii; --json writes every measure
// whole. --then sets these settings in the same breath as the first measure is read, so the next measures
// read the change from the step it happens in (with --every 1, step by step).
// --clock runs a setting as a film's track runs a clock, a second of it a second of the scene from where --set left
// it ("blast": the Blast Clock): the page is paused and stepped a 60 Hz frame at a time (space.step), the clock set
// before each. A line then says what stands within a blast's matter front (`blast` of measure().field): its radius
// in r_s, how many particles, and their mean speed out from the blast in c, 0 in a still field.
// The page's field is born with the page, under its defaults, and --set changes the scene it runs in: a new
// Base Speed is a push the whole field feels at its next step (docs/scene.md, "A change of the flight pushes
// everything at once"), which --then reads from the step it happens in. --born makes the field anew under
// --set first (the opening replayed and ended, which is what the page's own restart is), so they read a
// field born there.
// A field made anew or grown waits for its newborn's past, which the page carries on a slice a frame
// (readout().past, docs/scene.md "The field is born as the stream"): the script waits for it before
// --settle, and says how many steps it was and how long the page took over them. The step of the past is a
// program the page does not wait for, which a fresh profile compiles in half a minute on a slow card, and until
// it comes the past takes a draw a step (docs/scene.md, "The field is born as the stream"): --wait lets the
// page run that many seconds after its first frames before --set, so a past is read as a page that has its
// programs runs it, where none waits is a visitor's first.
//
// A frame is as long as the browser makes it, and a headless one with no display draws at its own pace (166
// frames a second on the machine this was written on): "frameRateCap":60 in --set makes a step a 60 Hz frame,
// so 600 of them are ten seconds of the scene; each line says the scene's seconds. The script takes its turn
// on the machine (turn.mjs), as every script that draws in Chrome does: beside a bench it would move the
// bench's numbers.
//
// Reading it:
// - A wait --born reads gives the main thread's busy seconds and its longest task: main-thread work the past
//   waits for (a placing, a kind worked out) is judged by that task, a frame's jump, never by its seconds.
//   It names no part of the frame: to find one, time the parts (renderFrame, settleSlice, begin, carry, the
//   send) with performance.now() into a global of a scratch build and read it back by an evaluate added here,
//   both undone after; a task that comes in some runs and not others is read over five or more.
// - The fewest frames a second it reads meanwhile are the card's: a slice of the past the card took several
//   frames over shows there and in no task (11 to 19 a second while a past in passes was sliced by the particles
//   it held, 11.12.2026). A past's pacing is judged by both.
// - Each run waits its own turn on the machine, a minute to twenty behind other agents' checks: a ledger's rows
//   are taken in as few runs as tell them apart, the slowest scene last, and a batch of them is started with
//   room for that wait (thirteen runs and a bench outlasted two hours, 11.12.2026).
// - A first field's distances are read at its first measure (--from 1 --to 200 --json) before it is
//   modelled: a field born at one place shows only in bins from 1 r_s.
// - A birth is held to a stream born at the far end alone, over three times the past's span, read past the
//   column (--to 20000) and over the last minute too: within 2 r_s over the first seconds reads neither what
//   leaves the column nor what circles at 10 to 60 r_s.
// - measure() sums the records and names none: which particles a share counts is read by a few throwaway
//   lines in measureField (scene_measure.ts) that push each record's numbers into the object it returns,
//   a build, and --json.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { getReady, takeTurn } from './turn.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = name => {
  const at = args.indexOf(name)
  if (at < 0) return undefined
  const [, value] = args.splice(at, 2)
  return value
}
const scene = flag('--set')
if (scene !== undefined) JSON.parse(scene)
const then = flag('--then')
if (then !== undefined) JSON.parse(then)
const frames = Number(flag('--frames') ?? 600)
const every = Math.max(Number(flag('--every') ?? 100), 1)
const settle = Number(flag('--settle') ?? 120)
const wait = Number(flag('--wait') ?? 0)
const from = flag('--from')
const to = flag('--to')
const written = flag('--json')
const clock = flag('--clock')
const born = args.includes('--born')
if (born) args.splice(args.indexOf('--born'), 1)
const dist = path.resolve(args[0] ?? path.join(root, 'dist'))
const span = JSON.stringify({ ...(from === undefined ? {} : { from: Number(from) }), ...(to === undefined ? {} : { to: Number(to) }) })
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// A fresh profile compiles every program cold, the whole step's in minutes (docs/step_cost.md): the page's first
// frames are waited for this long at most, step_pair.mjs's half hour
const FIRST_FRAME_MS = 1800000

function findBrowser () {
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

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.md': 'text/markdown', '.png': 'image/png' }

function serve (folder) {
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

// Headless Chrome with a profile of its own and its DevTools socket: `evaluate` runs an expression in the page
// and gives its value, or throws what the page threw
async function openBrowser () {
  const profile = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), 'space-measure-'))
  const browser = spawn(findBrowser(), [
    '--headless=new', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--window-size=1920,1080', '--remote-debugging-port=0',
    `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'
  ], { stdio: 'ignore' })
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
  await new Promise(resolve => socket.addEventListener('open', resolve))
  let id = 0
  const pending = new Map()
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data)
    pending.get(message.id)?.(message)
    pending.delete(message.id)
  })
  const send = (method, params = {}) => new Promise(resolve => {
    pending.set(++id, resolve)
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async expression => {
    const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (reply.result?.exceptionDetails) throw new Error(reply.result.exceptionDetails.exception?.description ?? 'the page threw')
    return reply.result?.result?.value
  }
  // The profile goes once the browser has let go of its files; one a process of the browser still holds
  // stays in the temporary folder, as scripts/chrome.mjs leaves it: the measures are printed by then
  const close = async () => {
    socket.close()
    const exited = new Promise(resolve => browser.once('exit', resolve))
    browser.kill()
    await Promise.race([exited, sleep(5000)])
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
    } catch {
      // Held by a process of the browser that has not gone yet
    }
  }
  return { send, evaluate, close }
}

const KINDS = ['flight', 'orbit', 'debris', 'sheet', 'line', 'shape']
// How many particles of every kind stand nearer the main hole than the distances' first end (--from)
const nearer = measure => measure.field.distances === null ? 'no hole' : String(KINDS.reduce((total, kind) => total + measure.field.distances.nearer[kind], 0))
const line = measure => [
  String(measure.field.steps).padStart(7), measure.time.toFixed(2).padStart(8),
  ...KINDS.map(kind => String(measure.field.kinds[kind]).padStart(7)),
  (measure.field.momentum === null ? 'no hole' : measure.field.momentum.toFixed(3)).padStart(16),
  `${(measure.field.rushed * 100).toFixed(3)}%`.padStart(9),
  String(measure.field.unfinite).padStart(8),
  nearer(measure).padStart(9),
  (measure.field.fastest === null ? 'no hole' : measure.field.fastest < 1e4 ? measure.field.fastest.toFixed(3) : measure.field.fastest.toExponential(2)).padStart(9),
  (measure.field.flight == null ? 'none' : measure.field.flight.toFixed(4)).padStart(9),
  ...(measure.field.blast == null ? [] : [`blast: front ${measure.field.blast.front.toFixed(1)} r_s, ${measure.field.blast.within} within, out ${measure.field.blast.outward == null ? 'none' : measure.field.blast.outward.toFixed(4)} c;`]),
  measure.field.debris == null
    ? 'none'
    : `${measure.field.debris.mean.toExponential(3)} ${measure.field.debris.deviation.toExponential(3)} ${measure.field.debris.halfWidth.toExponential(3)} ${(measure.field.debris.bound * 100).toFixed(1)}%`
].join(' ')

async function run () {
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`${dist} has no index.html; run pnpm build`)
  const server = await serve(dist)
  const { send, evaluate, close } = await getReady(openBrowser)
  const release = await takeTurn('measure.mjs')
  try {
    await send('Page.enable')
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
    const asked = performance.now()
    await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?agent` })
    // The agent API is a chunk of its own, and the page's loop starts once its programs are compiled
    let drawing = false
    for (let waited = 0; waited < FIRST_FRAME_MS && !drawing; waited += 250) {
      await sleep(250)
      drawing = await evaluate('typeof window.space === "object" && window.space.readout().fps > 0').catch(() => false)
    }
    if (!drawing) throw new Error(`the page drew no frame in ${FIRST_FRAME_MS / 1000} s: its programs did not compile (readout() says compiling 0 then: a still of the build, space.mjs still, names a step that did not build), or it did not start`)
    // The frames are counted every half second, so this is the first frames' time to that
    console.log(`page: drawing ${((performance.now() - asked) / 1000).toFixed(1)} s after it was asked for, every program compiled cold`)
    await evaluate('window.space.opening.skip()')
    if (wait > 0) await sleep(wait * 1000)
    if (scene !== undefined) {
      const clamped = await evaluate(`JSON.stringify(window.space.set(${scene}).clamped)`)
      if (clamped !== '[]' && clamped !== '{}') console.log(`set: ${clamped}`)
    }
    // The field made anew under the settings just set, as the page's own restart makes it
    await send('Performance.enable')
    const busy = async () => Object.fromEntries((await send('Performance.getMetrics')).result.metrics.map(({ name, value }) => [name, value]))
    const busyFrom = await busy()
    // The longest task of the page's main thread from here on (Chrome tells a task of 50 ms or more), which a
    // frame of the past waits for
    await evaluate('(window.longestTask = 0, new PerformanceObserver(list => { for (const task of list.getEntries()) window.longestTask = Math.max(window.longestTask, task.duration) }).observe({ type: "longtask" }), 0)')
    const pastFrom = performance.now()
    if (born) await evaluate('(window.space.opening.replay(), window.space.opening.skip(), 0)')
    // and carried through its past, which the field waits for before it moves: how long the page took, and how
    // much of that its main thread was busy (its tasks, and the scripts among them)
    const pastSteps = await evaluate('window.space.readout().past')
    const pastAsked = performance.now()
    // The page's frames a second meanwhile, as it counts them every half second. Asked ten times a second, so
    // the asks take little of the main thread they measure
    const rates = []
    for (let left = pastSteps, asked = 0; left > 0; asked++) {
      await sleep(100)
      const readout = await evaluate('(({ past, fps }) => ({ past, fps }))(window.space.readout())')
      left = readout.past
      if (asked % 5 === 4) rates.push(readout.fps)
    }
    if (pastSteps > 0) {
      const busyTo = await busy()
      const rate = rates.length > 0 ? `; ${Math.min(...rates)} to ${Math.max(...rates)} frames a second meanwhile` : ''
      const longest = await evaluate('window.longestTask')
      const task = longest > 0 ? `; its longest task ${Math.round(longest)} ms` : '; no task of 50 ms or more'
      console.log(`past: carried on in ${((performance.now() - pastFrom) / 1000).toFixed(2)} s, ${pastSteps} of its steps still to run when first asked, ${((pastAsked - pastFrom) / 1000).toFixed(2)} s in, and run in ${((performance.now() - pastAsked) / 1000).toFixed(2)} s after; ` +
        `the main thread busy ${(busyTo.TaskDuration - busyFrom.TaskDuration).toFixed(2)} s of it, ${(busyTo.ScriptDuration - busyFrom.ScriptDuration).toFixed(2)} s in scripts${rate}${task}`)
    }
    if (settle > 0) await evaluate(`window.space.frames(${settle})`)
    const card = await evaluate('(() => { const gl = document.createElement("canvas").getContext("webgl2"); const info = gl && gl.getExtension("WEBGL_debug_renderer_info"); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "a card it does not name" })()')
    const particles = await evaluate('window.space.readout().particles')
    const read = async () => JSON.parse(await evaluate(`JSON.stringify(window.space.measure(${span}))`))
    // The first measure, and --then's change set before the page draws another frame
    const measures = [then === undefined
      ? await read()
      : JSON.parse(await evaluate(`(() => { const first = JSON.stringify(window.space.measure(${span})); window.space.set(${then}); return first })()`))]
    const first = measures[0]
    console.log(`${path.relative(root, dist) || dist} at 1920x1080 on ${card}${scene === undefined ? '' : `, set ${scene}`}`)
    console.log(`world: the shadow's radius ${first.world.shadow.toFixed(2)} px, r_s ${first.world.rs.toFixed(2)} px, light ${first.world.light.toFixed(1)} px a second`)
    console.log(`pair: ${JSON.stringify(first.pair)}; stars: ${first.stars.length}`)
    const near = `< ${first.field.distances?.from ?? 1} r_s`
    console.log(`${'steps'.padStart(7)} ${'seconds'.padStart(8)} ${KINDS.map(kind => kind.padStart(7)).join(' ')} ${'momentum, r_s c'.padStart(16)} ${'rushed'.padStart(9)} ${'unfinite'.padStart(8)} ${near.padStart(9)} ${'fastest c'.padStart(9)} ${'flight c'.padStart(9)} debris: mean, deviation, half-width c^2, bound`)
    console.log(line(first))
    if (then !== undefined) console.log(`then set ${then}`)
    // The page's frames are waited for, and under a frame-rate cap not every one steps the field: `pace` is
    // the frames a step took over the last wait
    let pace = 1
    let stood = 0
    let clockAt = clock === undefined ? 0 : JSON.parse(await evaluate(`JSON.stringify(window.space.get([${JSON.stringify(clock)}]))`))[clock]
    while (measures.at(-1).field.steps - first.field.steps < frames) {
      const before = measures.at(-1).field.steps
      const waited = Math.max(Math.round(Math.min(every, frames - (before - first.field.steps)) * pace), 1)
      if (clock === undefined) await evaluate(`window.space.frames(${waited})`)
      else {
        for (let k = 0; k < Math.min(every, frames - (before - first.field.steps)); k++) {
          clockAt += 1 / 60
          await evaluate(`(window.space.set({ ${JSON.stringify(clock)}: ${clockAt} }), window.space.step(1), 0)`)
        }
      }
      const next = await read()
      if (next.field.steps > before) pace = waited / (next.field.steps - before)
      else if (++stood > 2) throw new Error('the field does not step: the scene is paused, or it has no particles')
      measures.push(next)
      console.log(line(next))
    }
    const last = measures.at(-1)
    const sum = KINDS.reduce((total, kind) => total + last.field.kinds[kind], 0)
    console.log(`kinds: ${sum} particles in all, Particles is ${particles}${sum === particles ? '' : ': they differ'}`)
    const unfinite = Math.max(...measures.map(measure => measure.field.unfinite))
    if (unfinite > 0) console.log(`records that are no number: ${unfinite} at most, a defect of the step`)
    if (measures.length > 1 && first.field.momentum !== null && first.field.momentum !== 0) {
      const most = Math.max(...measures.map(measure => Math.abs(measure.field.momentum / first.field.momentum - 1)))
      console.log(`momentum: ${first.field.momentum.toFixed(3)} at first, within ${(most * 100).toFixed(4)}% of it over ${last.field.steps - first.field.steps} steps (${(last.time - first.time).toFixed(2)} s of the scene)`)
    }
    if (written) fs.writeFileSync(written, JSON.stringify(measures, null, 2))
    if (sum !== particles || unfinite > 0) process.exitCode = 1
  } finally {
    release()
    await close()
    server.close()
  }
}

await run()
