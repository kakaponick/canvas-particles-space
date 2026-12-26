#!/usr/bin/env node
// Frame time, measured the way docs/checks.md says, and the bytes of the films for a change that wants
// them compared. Needs Node 22+ and Chrome, Chromium or Edge.
//
//   node scripts/bench.mjs page [<dist> ...] [--against <commit>] [--runs 2] [--set '<json>']
//   node scripts/bench.mjs films [<film> ...] [--against <commit>] [--at 1.5,4,8,12]
//   node scripts/bench.mjs passes [<dist> ...] [--set '<json>' ...] [--ratio 1] [--seconds 5] [--rate 60] [--uniforms] [--readback 8 [--readback-passes composite,...]]
//   node scripts/bench.mjs passes <master's dist> <the change's dist> --keep-base [--runs 3] [--set '<json>' ...]
//   node scripts/bench.mjs advance [<tree or commit> ...] [--set '<json>' ...] [--frames 300-900] [--warm 1000] [--rounds 9] [--runs 3]
//
// --against <commit> measures that commit beside this checkout: it is checked out into a temporary
// worktree (pnpm install --offline there, then pnpm build) and removed afterwards; this checkout is built
// too, so both builds are current. Without it page measures the dist
// folders it is given, or this checkout's dist/ as it was last built, and films prints this build's hashes.
//
// Each command ends in a line that begins VERDICT, and that line is the check's answer. One command runs
// at a time on this machine, in turn with the film server's previews and renders (turn.mjs): a
// measurement taken beside another one measures the other.
//
// page with --against compares the two builds by their ranges. Ranges that touch are "within
// noise". Ranges apart after the first runs get as many runs again, once, since two runs of each of two
// equal builds come out apart one time in three, and four of each one time in thirty-five; the verdict then
// says how far apart the means are.
//
// films draws a preview of each film on both builds and compares the pictures' hashes: the films named,
// or every film of the scene in films/ (not the reels), at the seconds of --at.
// A film whose hashes differ is drawn once more on both builds, which tells three things apart: a first
// draw that was off (the second pair agrees), a film that is not deterministic on the commit before the
// change, and a picture the change moved.
//
// page serves each build in headless Chrome at 1920x1080 with ?agent, skips the page's opening
// (window.space.opening.skip, so the scene measured is the one that stands, not the blast's afterglow), waits
// 7 s and counts rAF ticks over 4 s; main thread a frame is CDP's TaskDuration over that time divided by the
// ticks. The builds take turns run by run, so a busy machine weighs on both alike.
// --set '{"cameraYaw":0,"cameraPitch":-80}' measures another scene than the default (whether a knob drew is read
// in the record, as step_pair.mjs same reads it): the settings go through
// window.space.set a second before the count; against a commit, name only settings both builds have.
// A setting a build refuses stops the run: two scenes are not timed against each other. Every run starts
// from the page's defaults, since the page keeps a --set from one load to the next.
//
// passes tells where a frame's time on the graphics card goes, which a frame rate cannot: it loads each
// build as page does, with pass_timer.js put in before the page's own scripts, lets the scene of --set
// carry its newborn through their past (whose steps are longer than a frame's, so a window that holds some
// times the past and not the scene: a close spinning pair at 200 000 read 4.7 times its step so) and then
// settle for 6 s, prints how long the past took from the settings' call, and then, over --seconds, times every draw with a query of the card's clock and adds them
// up by pass (the field's step, the strokes' stamp, the fade, the ring's light, the composite, ...), in
// microseconds a frame drawn. "2 targets" is a draw into a layer and its layer in front of the holes at
// once; --ratio is the device pixel ratio (2 fills the page's pixel budget); --uniforms lists what the
// dirty-checked setters let through a frame. Without a frame-rate cap the page draws some two thousand
// frames a second: the card runs at full clock and the stamp's and the ring's times repeat within a percent
// (the step's and the composite's within a tenth), but a frame is a thirtieth of one at 60 Hz, so its
// strokes are that much shorter and the fade runs in one frame of thirty. "baseSpeed":1.32 in --set, thirty
// times the default, makes the strokes as long as a 60 Hz frame's while the card stays at full clock, which
// is how the stamp's pixels are measured. With "frameRateCap":60 the frames are a display's, and the card
// clocks down between them, so compare the passes of one run with each other, not with another run's.
// Name a build twice (passes before after before after) to see what repeats: a run the machine was busy in
// shows in the step, at up to twice its time. Each run starts in a fresh profile, where every program is
// compiled cold (seconds on a fast card, half a minute on a slow one): passes waits for the build's first
// frame, and page and passes for every part the scene sets to be drawn (`partsDrawn`), before they count; it
// says so when no frame comes (a scene whose newborn the main thread still places, as the stream's own state
// at 200 000 with no flight, draws its frames 6 s on at 60 a second and reads 0.0: time the step with a
// flight there), and names the card its browser draws on, so a browser
// that started on a software renderer, which has no clock to read, is told from a page that drew nothing.
// A card's clock may answer no query: the integrated AMD Radeon under ANGLE on D3D11 does not, and passes
// then stops at "every pass read 0.0" (it answered once, in frames a
// readback stalled). The RTX 3070's answers while the page draws freely only as long
// as its frames are light: Sheet Line 140 read 1.8 ms at 427 frames a second, and 200 read 0.0 for every pass
// at 246; stepped by --rate 60 it answered for a flow's 267 ms draw. A wide line on it is timed by --rate 60 or
// --readback 8, which agreed with its clock within 0.2 ms at Sheet Line 140 (docs/frame_cost.md, "Where a
// width's frame time ends it, on the RTX 3070"). Chrome's --force_high_performance_gpu finds no other card where
// Windows lists that one alone, and gl.finish does not wait for the card in Chrome, so a timer built on it
// reads ten microseconds for a pass over every pixel. What times a pass there is a readback, --readback 8:
// readPixels of one pixel of the frame buffer bound, the pass drawn once, readPixels, the pass drawn eight
// times more, readPixels again, by performance.now(); the second wait less the first, over seven draws, is
// a draw with the read's own wait taken out (pass_timer.js, readTimed). --readback-passes names the passes
// so timed, the composite unless it names others (sheet,photons). It holds for a pass that does the same
// work each time it is drawn again, one drawn over what is there (the composite, the sheet, the photons),
// and not for the step, which moves the field; every other pass is counted and printed "untimed". The
// waits stall the frame, so the page draws fewer frames a second and the card clocks lower: compare builds
// named in one turn, not a pass with this file's other numbers. A few frames a second are long ones, which
// step the field by frameScale (held at 6, frame_pacing.ts), so the strokes are up to six times a 60 Hz
// frame's already: time the stamp by reading back at the scene's own speed, never with "baseSpeed":1.32,
// which made them 180 times a 60 Hz frame's and their length follow the frame rate they set (Particle Size
// 3 read 6 ms, 12 less than 3). The step on such a card is step_pair.mjs's.
// Several --set give passes several scenes, each build run in each in turn (passes a --set x --set y runs
// a in x, then a in y, each run named by its scene's letter), so two scenes are timed in one turn.
// A frame the page draws lasts as long as the frame before took, and the strokes are as long as the frame:
// a build whose frames are slower lays longer strokes, so its stamp covers more pixels and reads dearer than
// the same strokes cost (F2's stamp read 2.4 to 6 times master's at 24 000 particles, and 1.8 times a stamp
// of master's kind at strokes of one length). --rate 60 steps the paused page at that rate from one seed
// instead (window.space.step, which a build from before F2 does not have): it starts the scene of --set again
// from seed 11, runs four seconds of it, and times --seconds of it a step at a time, each step a frame drawn,
// so every build draws the same strokes; the timer's readback still stalls each step, and only the steps' own
// length is fixed. Then as many steps more go in one call, no draw timed, the card waited for by a fence
// before and after (pass_timer.js, wholeSteps): "a whole step" is that by the page's clock, the card's work
// and the main thread's together, which the verdict adds. It is what the frame's step, stamp and fade cost
// where the passes' reads mislead: a pass drawn again reads what it costs over what its first draw left, so on
// the integrated card a fade over the screen read 160 to 400 us a draw, while a whole step without three fades
// of four was 1.7 to 3.1 ms shorter (docs/frame_cost.md, "The stamp's time, part by part"). space.step shows
// only its last frame, and a frame not shown skips what is drawn only to be seen (the composite, the flows), so
// a whole step leaves those out: a flow of 6 000 at Size 384 read 0.8 ms a whole step and 72 ms a draw by the
// RTX 3070's clock. Time them by their draws.
// Work that goes as the frame's length is timed by --rate 60 too: a piece of the field's step is bounded by a time, so
// a body near a horizon takes its pieces by the frame's length, and the free frames, a tenth of a 60 Hz frame and less,
// hold as few (Spin 0.9 at 200 000 read 781 to 808 us at the free rate and 2 951 to 2 987 a 60 Hz frame, 11.12.2026).
// Variants of one build (a stamp's parts told apart) go into one throwaway build that picks its variant from
// a global set before the page's scripts (Page.addScriptToEvaluateOnNewDocument, the variant in the address),
// all timed in one turn, not a build and a place in the queue each. A change to the composite's arithmetic, a
// gated block's too, is timed against master's build before its knob is kept, five runs of each in turn by
// their medians: ANGLE on D3D11 may run both sides of a branch on a uniform, so a gate in the source is no
// promise about the card (docs/composite_cost.md, "Constants that stay constants").
//
// advance times the main thread's part of a frame, which the page's count cannot tell on a busy machine (it
// read 0.42 to 7.71 ms a frame for one build in one scene): `advance` itself, in Node, on the laws' stand-in
// for the graphics context (sceneOf of scripts/laws/stand_in.mjs), so what the renderer's calls cost the
// browser is not in it. A tree is a checkout's folder (this one when none is named), or a commit, checked out
// beside with its dependencies and no build; each tree's scene is bundled from its src/ as scripts/laws.mjs
// bundles it. A round is a scene of its own made from the page's defaults with --set over them, stepped by
// 60 Hz frames from its first, and the frames of --frames (from-to) timed one by one; a run is the median of
// --rounds rounds, and the trees take turns run by run, after --warm frames of each tree's scene that count
// nothing. Name a window where what is measured runs in every tree (a merger's wave out in both, its
// `gravityWaveAmplitude`): a tree in which it ends sooner reads cheaper for it. Three runs of a tree lie
// within a tenth of their median on a quiet machine, a quarter on a busy one.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { execFileSync, execSync, spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { takeTurn } from './turn.mjs'
import { removeTree } from './worktree.mjs'
import { filmFiles, filmsDir } from './films.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = name => {
  const at = args.indexOf(name)
  if (at < 0) return undefined
  const [, value] = args.splice(at, 2)
  return value
}
const runsAsked = flag('--runs')
const runs = Number(runsAsked ?? 2)
// advance's runs of each tree
const advanceRuns = Number(runsAsked ?? 3)
const against = flag('--against')
// The seconds of a film whose frames are compared; a film that ends sooner gives its last frame
const at = (flag('--at') ?? '1.5,4,8,12').split(',').map(Number)
const taken = name => args.includes(name) ? (args.splice(args.indexOf(name), 1), true) : false
// Settings of the scene to measure, as window.space.set takes them
const scene = flag('--set')
if (scene !== undefined) JSON.parse(scene)
// passes takes several, a scene each
const scenes = scene === undefined ? [undefined] : [scene]
for (let more = flag('--set'); more !== undefined; more = flag('--set')) scenes.push((JSON.parse(more), more))
// passes: the device pixel ratio, the seconds its draws are timed over, whether the uniforms sent are
// listed, and how many times the composite is drawn between two reads of a pixel (0: the card's clock)
const ratio = Number(flag('--ratio') ?? 1)
const seconds = Number(flag('--seconds') ?? 5)
// passes: the frames a second the paused page is stepped at, from one seed (0: the page's own frames)
const fixedRate = Math.max(Number(flag('--rate') ?? 0), 0)
const uniforms = taken('--uniforms')
// passes: the first build is master's, its runs kept, and the change read against the last bench's kept runs too
const keepBase = taken('--keep-base')
const readback = Math.max(Math.round(Number(flag('--readback') ?? 0)), 0)
// and the passes timed so, by the names pass_timer.js gives them
const readbackPasses = (flag('--readback-passes') ?? 'composite').split(',').map(name => name.trim()).filter(Boolean)
if (readback === 1) throw new Error('--readback takes 2 or more: one draw is timed alone to take the read\'s own wait out')
// advance: the frames of a scene timed (from-to: from frame `from` up to `to`), the frames each tree's code
// runs first to warm the JIT, and the scenes a run's median is taken over
const frameWindow = (flag('--frames') ?? '300-900').split('-').map(Number)
const warmFrames = Number(flag('--warm') ?? 1000)
const advanceRounds = Number(flag('--rounds') ?? 9)
const [command, ...rest] = args
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const USAGE = 'node scripts/bench.mjs page [<dist> ...] [--against <commit>] [--runs 2] [--set \'<json>\']\n' +
  'node scripts/bench.mjs films [<film> ...] [--against <commit>] [--at 1.5,4,8,12]\n' +
  'node scripts/bench.mjs passes [<dist> ...] [--set \'<json>\' ...] [--ratio 1] [--seconds 5] [--rate 60] [--uniforms] [--readback 8 [--readback-passes composite,...]]\n' +
  'node scripts/bench.mjs passes <master\'s dist> <the change\'s dist> --keep-base [--runs 3] [--set \'<json>\' ...]\n' +
  'node scripts/bench.mjs advance [<tree or commit> ...] [--set \'<json>\' ...] [--frames 300-900] [--warm 1000] [--rounds 9] [--runs 3]'

// The temporary folder by its long name: git records a worktree's path as given, and Windows hands out
// the short form (KAKAPO~1) that git then cannot match
const temp = fs.realpathSync.native(os.tmpdir())

// A commit checked out beside this one, with its own dependencies, for the "before" of a measurement
function checkout (commit) {
  const sha = execFileSync('git', ['rev-parse', '--short', commit], { cwd: root, encoding: 'utf8' }).trim()
  const parent = fs.mkdtempSync(path.join(temp, 'space-bench-'))
  const tree = path.join(parent, sha)
  execFileSync('git', ['worktree', 'add', '--detach', tree, sha], { cwd: root, stdio: 'ignore' })
  const remove = () => {
    removeTree(path.join(tree, 'node_modules'))
    execFileSync('git', ['worktree', 'remove', '--force', tree], { cwd: root, stdio: 'ignore' })
    removeTree(parent)
  }
  try {
    // An older commit may not settle which dependencies run build scripts; that must not stop the install
    const install = 'pnpm install --frozen-lockfile --config.strict-dep-builds=false'
    try {
      execSync(`${install} --offline`, { cwd: tree, stdio: 'ignore' })
    } catch {
      execSync(install, { cwd: tree, stdio: 'ignore' })
    }
  } catch (error) {
    remove()
    throw error
  }
  return { tree, label: sha, remove }
}

const build = dir => execSync('pnpm build', { cwd: dir, stdio: 'ignore' })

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

// Serves a build. `pictures` is the folder a film's pictures are read from, as the film server reads them
// from its checkout
function serve (dist, { pictures = null } = {}) {
  const missing = file => !fs.existsSync(file) || fs.statSync(file).isDirectory()
  const server = createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname)
    let file = path.join(dist, name)
    if (name !== '/' && missing(file) && pictures && !missing(path.join(pictures, name))) file = path.join(pictures, name)
    if (name === '/' || missing(file)) file = path.join(dist, 'index.html')
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(response)
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)))
}

const lowest = values => Math.min(...values)
const highest = values => Math.max(...values)
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length

// Measures each build in turn, `runs` times, with `once(index, run)` giving the number of one run, and says
// what two builds' numbers come to. The builds take turns run by run, so a busy machine weighs on both
// alike. Ranges apart after the first runs get as many runs again, once
async function compare (labels, unit, digits, once) {
  const values = labels.map(() => [])
  const round = async from => {
    for (let run = from; run < from + runs; run++) {
      for (const index of labels.keys()) values[index].push(await once(index, run))
    }
  }
  const apart = () => lowest(values[0]) > highest(values[1]) || lowest(values[1]) > highest(values[0])
  await round(1)
  if (labels.length !== 2) return
  if (apart()) {
    console.log(`the two ranges are apart after ${runs} runs of each: ${runs} more of each`)
    await round(runs + 1)
  }
  const told = labels.map((label, index) => `${label} ${lowest(values[index]).toFixed(digits)}-${highest(values[index]).toFixed(digits)}`).join(', ')
  if (!apart()) return console.log(`VERDICT within noise: ${told} ${unit}`)
  const change = (mean(values[1]) / mean(values[0]) - 1) * 100
  console.log(`VERDICT apart: ${labels[1]} is ${Math.abs(change).toFixed(0)}% ${change > 0 ? 'slower' : 'faster'} over ${values[0].length} runs of each (${told} ${unit})`)
}

async function openBrowser () {
  const profile = fs.mkdtempSync(path.join(temp, 'space-browser-'))
  const browser = spawn(findBrowser(), [
    '--headless=new', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit',
    '--window-size=1920,1080', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'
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
  // The profile goes once the browser has let go of its files. Chrome's own children (its crash handler) may
  // hold one past the browser's exit on Windows, which threw away the run's verdict after it was printed: the
  // profile then stays in the temporary folder, named, and the run goes on
  const close = async () => {
    socket.close()
    const exited = new Promise(resolve => browser.once('exit', resolve))
    browser.kill()
    await Promise.race([exited, sleep(5000)])
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 25, retryDelay: 200 })
    } catch (error) {
      console.error(`bench: the browser's profile ${profile} is still held (${error.code}), left in place`)
    }
  }
  return { send, close }
}

// The page keeps its settings from one load to the next, a --set among them: a run starts from the defaults,
// not from the scene the run before it left, whose field had had its whole run to settle
const forget = (send, server) => send('Storage.clearDataForOrigin', { origin: `http://127.0.0.1:${server.address().port}`, storageTypes: 'local_storage' })

// Waits for the page's agent API (a chunk of its own, which comes a moment after the page) and ends the
// page's opening, so every build is measured on the scene that stands
async function skipOpening (evaluate) {
  for (let i = 0; i < 100 && !(await evaluate('typeof window.space === "object"')); i++) await sleep(100)
  await evaluate('window.space.opening?.skip()')
}

// Gives the page the scene of --set. A refusal stops the run: the scene measured would not be the one asked for
async function setScene (evaluate, label, settings = scene) {
  const told = await evaluate(`(() => { try { return JSON.stringify(window.space.set(${settings}).clamped) } catch (error) { return 'refused: ' + error.message } })()`)
  if (String(told).startsWith('refused')) throw new Error(`${label} took no --set (${told}): name only settings every build measured has`)
  if (told !== '[]' && told !== '{}') console.log(`${label}  set: ${told}`)
}

// builds: [{ label, dist }]
async function page (builds) {
  for (const { dist } of builds) {
    if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`${dist} has no index.html; run pnpm build`)
  }
  const servers = await Promise.all(builds.map(({ dist }) => serve(dist)))
  const { send, close } = await openBrowser()
  await send('Page.enable')
  await send('Performance.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
  const taskDuration = async () => (await send('Performance.getMetrics')).result.metrics.find(metric => metric.name === 'TaskDuration').value
  const evaluate = async expression => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.result.value
  try {
    await compare(builds.map(({ label }) => label), 'ms/frame main thread', 2, async (index, run) => {
      await forget(send, servers[index])
      await send('Page.navigate', { url: `http://127.0.0.1:${servers[index].address().port}/?agent` })
      await sleep(2500)
      await skipOpening(evaluate)
      await sleep(7000)
      if (scene !== undefined) {
        await setScene(evaluate, builds[index].label)
        await sleep(1000)
      }
      await partsDrawn(evaluate, builds[index].label)
      const before = await taskDuration()
      const frames = await evaluate('new Promise(resolve => { let n = 0; const start = performance.now(); const tick = () => { n++; if (performance.now() - start < 4000) requestAnimationFrame(tick); else resolve(n) }; requestAnimationFrame(tick) })')
      const after = await taskDuration()
      const perFrame = (after - before) * 1000 / frames
      console.log(`${builds[index].label}  run ${run}: ${(frames / 4).toFixed(0)} fps, ${perFrame.toFixed(2)} ms/frame main thread`)
      return perFrame
    })
  } finally {
    await close()
    for (const server of servers) server.close()
  }
}

// How long a scene is left to settle before its passes are timed, once its past is done: a field that --set
// made larger has by then flown through its column; and the longest a past is waited for
const SETTLE_MS = 6000
const PAST_MS = 600000

// The page draws nothing until the driver has compiled its programs, and each run starts in a fresh profile,
// where that is a cold compile: the whole step's takes minutes (docs/step_cost.md). The count waits for the
// first frame this long at most, step_pair.mjs's half hour
const FIRST_FRAME_MS = 1800000

// A cold page draws nothing until the driver has compiled the scene's programs, the step's among them, whose
// cold compile takes some 575 to 990 s on the RTX 3070 since F43 (docs/step_cost.md), and then a part it is set
// to (the traced disc, a star, an echo, photons, marks) only once the driver has compiled its program, the
// frames before drawn without it (docs/render.md). The count waits for the page's loop (readout().fps above 0:
// it runs only once the scene's programs are built), then until the last frame left nothing out
// (readout().compiling, absent on a build from before it), this long at most: step_pair.mjs's half hour. Before
// 15.12.2026 it waited for compiling alone, which read 0 while no renderer was made, and page timed the rAF
// ticks of a page that drew nothing (master read 58 to 74% faster than a0d93144 so)
const PARTS_MS = 1800000
async function partsDrawn (evaluate, label) {
  await sleep(200)
  for (let waited = 0; waited < PARTS_MS; waited += 200) {
    if (await evaluate('(() => { const read = window.space.readout(); return read.fps > 0 && !(read.compiling > 0) })()')) return
    await sleep(200)
  }
  throw new Error(`${label} drew nothing, or still left a part out, after ${PARTS_MS / 1000} s: its program did not compile`)
}

async function firstFrame (evaluate, label) {
  for (let waited = 0; waited < FIRST_FRAME_MS; waited += 500) {
    const read = JSON.parse(await evaluate('window.passTimer.read()'))
    if (Object.entries(read.passes).some(([name, pass]) => name.startsWith('composite') && pass.draws > 0)) return
    await sleep(500)
  }
  throw new Error(`${label} drew no frame in ${FIRST_FRAME_MS / 1000} s: its programs did not compile, or the page did not start`)
}

// --rate: the scene started again from this seed, run this many seconds before it is timed, and handed to the
// page so many steps a call while it runs
const STEP_SEED = 11
const STEP_WARM_SECONDS = 4
const STEP_CHUNK = 120

// Steps the paused page at --rate from STEP_SEED, then times --seconds of it a step a call, each step drawn,
// and as many steps more in one call by the page's clock (pass_timer.js, wholeSteps): the microseconds of a
// whole step
async function stepFixed (evaluate, label) {
  const step = (count, options) => evaluate(`(() => { try { return window.space.step(${count}, ${JSON.stringify(options)}).steps } catch (error) { return 'refused: ' + error.message } })()`)
  const first = await step(1, { rate: fixedRate, seed: STEP_SEED })
  if (!(first > 0)) throw new Error(`${label} cannot step at a fixed rate (${first}): --rate needs a build whose agent API has space.step`)
  const warm = Math.round(STEP_WARM_SECONDS * fixedRate)
  for (let done = 1; done < warm; done += STEP_CHUNK) await step(Math.min(STEP_CHUNK, warm - done), { rate: fixedRate })
  await evaluate('window.passTimer.reset()')
  const timed = Math.max(1, Math.round(seconds * fixedRate))
  for (let done = 0; done < timed; done++) await step(1, { rate: fixedRate })
  return evaluate(`window.passTimer.wholeSteps(${timed}, ${JSON.stringify({ rate: fixedRate })})`)
}

// builds: [{ label, dist }]
// advance: the scene of each tree, bundled from its src/ as scripts/laws.mjs bundles it, on the laws' stand-in
// for the context (scripts/laws/stand_in.mjs), and `advance` timed by the process's clock
async function sceneBundle (tree) {
  const source = (name, folder) => JSON.stringify(path.join(tree, 'src', folder, `${name}.ts`).replaceAll(path.sep, '/'))
  const entry = `export * as scene from ${source('scene', 'lib')}\nexport * as particle_store from ${source('particle_store', 'store')}`
  const esbuild = createRequire(createRequire(path.join(root, 'package.json')).resolve('vite'))('esbuild')
  const folder = fs.mkdtempSync(path.join(temp, 'space-advance-'))
  const out = path.join(folder, 'scene.mjs')
  try {
    await esbuild.build({
      stdin: { contents: entry, resolveDir: tree, loader: 'ts' },
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
    })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
}

const median = values => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

async function advanceTimes (trees) {
  const { sceneOf } = await import(pathToFileURL(path.join(root, 'scripts/laws/stand_in.mjs')).href)
  const bundles = []
  for (const tree of trees) bundles.push(await sceneBundle(tree.tree))
  const [from, to] = frameWindow
  const settingsOf = text => text === undefined ? {} : JSON.parse(text)
  // A list the store keeps as its text (starSystem) is told as the list, as window.space.set takes it
  const asKept = (m, settings) => {
    const kept = m.particle_store.useParticleStore.getState()
    return Object.fromEntries(Object.entries(settings).map(([key, value]) => [key, Array.isArray(value) && typeof kept[key] === 'string' ? JSON.stringify(value) : value]))
  }
  // A round: a scene of its own from the page's defaults with the scene's settings over them, stepped a 60 Hz
  // frame at a time, the frames of the window timed one by one; its microseconds a frame are their mean. A
  // tree before D3 (11.12.2026) takes the frame's 60 Hz frames and its seconds, advance(1, 1 / 60, input)
  const stepOf = made => made.advance.length >= 3 ? input => made.advance(1, 1 / 60, input) : input => made.advance(1 / 60, input)
  const round = (m, settings) => {
    const { scene: made, input } = sceneOf(m, asKept(m, settings))
    const step = stepOf(made)
    let spent = 0n
    for (let frame = 0; frame < to; frame++) {
      const began = process.hrtime.bigint()
      step(input)
      if (frame >= from) spent += process.hrtime.bigint() - began
    }
    return Number(spent) / 1000 / (to - from)
  }
  for (const [letter, text] of scenes.map((text, at) => [String.fromCharCode(97 + at), text])) {
    const settings = settingsOf(text)
    console.log(`${scenes.length > 1 ? `scene ${letter}: ` : ''}${text ?? 'the defaults'}; frames ${from} to ${to}, ${advanceRounds} rounds a run`)
    // The JIT warmed on each tree's code before any run counts
    for (const m of bundles) {
      const { scene: made, input } = sceneOf(m, asKept(m, settings))
      const step = stepOf(made)
      for (let frame = 0; frame < warmFrames; frame++) step(input)
    }
    const found = trees.map(() => [])
    for (let run = 0; run < advanceRuns; run++) {
      for (const [at, m] of bundles.entries()) {
        const rounds = []
        for (let count = 0; count < advanceRounds; count++) rounds.push(round(m, settings))
        found[at].push(median(rounds))
      }
    }
    const first = median(found[0])
    for (const [at, tree] of trees.entries()) {
      const middle = median(found[at])
      const against = at > 0 ? `, ${(middle / first).toFixed(3)} of ${trees[0].label}'s` : ''
      console.log(`  ${tree.label}: ${found[at].map(value => value.toFixed(1)).join(', ')} us a frame; median ${middle.toFixed(1)}${against}`)
    }
    const spread = found.map(values => `${Math.min(...values).toFixed(1)} to ${Math.max(...values).toFixed(1)}`)
    console.log(`VERDICT ${scenes.length > 1 ? `scene ${letter}: ` : ''}${trees.map((tree, at) => `${tree.label} ${median(found[at]).toFixed(1)} us a frame (${spread[at]})`).join('; ')}`)
  }
}

// --keep-base: master's runs kept outside the repository, keyed by what they measured: the base's build (its
// files' hash), the scene, how it was timed, and the card, its driver and the browser. A bench of a change against
// the same base still runs both in turn, and prints beside its reading what the kept runs of the last bench would
// have read, so whether a kept master can stand in for a fresh one is asked again at every such bench. On the RTX
// 3070, 12.12.2026, it could not: the change (F21 against 4ff42ae2) read against the runs kept 40 minutes before
// came to 0.950 of its reading in turn at the defaults, where the base's runs in turn spread 2.7%, and 1.007 at
// 200 000; between two other benches 40 minutes apart the base's step moved from 560 to 403 us. One fresh run of
// the base checked against the kept spread passed the first and refused the second, so it tells neither apart.
// And a bench's runs are not what it costs: its wait for the turn is (25 to 28 minutes that night)
const BASES = path.join(temp, 'space-bench-base')
// The passes a kept base is read by
const CHECKED = ['step', 'the frame']

// The hash of a build: every file of its folder by its path and bytes
function buildHash (dist) {
  const hash = createHash('sha256')
  const walk = folder => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(folder, entry.name)
      if (entry.isDirectory()) walk(file)
      else hash.update(path.relative(dist, file).replaceAll(path.sep, '/')).update('\0').update(fs.readFileSync(file))
    }
  }
  walk(dist)
  return hash.digest('hex')
}

// The display drivers Windows lists, name and version, which the card's name in WebGL does not carry
function drivers () {
  try {
    return execFileSync('powershell', ['-NoProfile', '-Command', 'Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name + " " + $_.DriverVersion }'], { encoding: 'utf8' }).trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean).sort().join('; ')
  } catch {
    return 'drivers not listed'
  }
}

// A pass's microseconds in a run, the frame's sum among them
const passOf = (run, name) => name === 'the frame' ? run.sum : (run.passes[name] ?? 0)
const spreadOf = values => (Math.max(...values) - Math.min(...values)) / median(values)

// The base (builds[0]) and the change (builds[1]) in each scene, in turn, --runs times each (3); the base's runs
// kept, and the change read against the last bench's kept runs beside its reading in turn
async function keptBase (builds, once, { send, evaluate, letter }) {
  if (builds.length !== 2) throw new Error('--keep-base takes two builds: master\'s, then the change\'s')
  const [base, change] = builds
  const count = Number(runsAsked ?? 3)
  const card = await evaluate('(() => { const gl = document.createElement("canvas").getContext("webgl2"); const info = gl && gl.getExtension("WEBGL_debug_renderer_info"); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "a card it does not name" })()')
  const browser = (await send('Browser.getVersion')).result?.product ?? 'a browser it does not name'
  const driver = drivers()
  const build = buildHash(base.dist)
  console.log(`the base ${base.label}, build ${build.slice(0, 12)}, on ${card} (${driver}), ${browser}; its kept runs in ${BASES}`)
  const verdicts = []
  for (const [at, settings] of scenes.entries()) {
    const named = label => scenes.length > 1 ? `${label} [${letter(at)}]` : label
    const how = { settings: settings ?? '', ratio, seconds, fixedRate, readback, readbackPasses: readback > 0 ? readbackPasses : [] }
    const key = createHash('sha256').update(JSON.stringify({ build, how, card, driver, browser })).digest('hex').slice(0, 24)
    const file = path.join(BASES, `${key}.json`)
    const kept = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null
    const fresh = []
    const changed = []
    for (let run = 0; run < count; run++) {
      fresh.push(await once({ index: 0, label: named(base.label), settings }))
      changed.push(await once({ index: 1, label: named(change.label), settings }))
    }
    fs.mkdirSync(BASES, { recursive: true })
    fs.writeFileSync(file, JSON.stringify({ base: base.label, build, how, card, driver, browser, runs: fresh }, null, 1))
    const told = []
    const names = [...new Set([...fresh, ...changed].flatMap(run => Object.keys(run.passes)))]
    for (const name of ['the frame', ...names]) {
      const was = fresh.map(run => passOf(run, name))
      const now = changed.map(run => passOf(run, name))
      if (median(was) < 1 && median(now) < 1) continue
      const range = values => `${Math.min(...values).toFixed(1)} to ${Math.max(...values).toFixed(1)}`
      const line = `${name}: ${median(now).toFixed(1)} (${range(now)}) against ${median(was).toFixed(1)} (${range(was)}), ${(median(now) / median(was)).toFixed(3)} of it`
      console.log(`  ${line}`)
      if (CHECKED.includes(name)) told.push(line)
    }
    if (kept) {
      console.log(`  read against the ${kept.runs.length} runs of the base kept ${kept.runs[0].at}:`)
      for (const name of CHECKED) {
        const now = median(changed.map(run => passOf(run, name)))
        const turn = now / median(fresh.map(run => passOf(run, name)))
        const held = now / median(kept.runs.map(run => passOf(run, name)))
        console.log(`    ${name}: ${held.toFixed(3)} of the kept base against ${turn.toFixed(3)} in turn, ${(held / turn).toFixed(3)} of it; the runs in turn spread ${(100 * spreadOf(fresh.map(run => passOf(run, name)))).toFixed(1)}% (the base) and ${(100 * spreadOf(changed.map(run => passOf(run, name)))).toFixed(1)}% (the change)`)
      }
    }
    verdicts.push(`${scenes.length > 1 ? `[${letter(at)}] ` : ''}${change.label} against ${base.label}, ${count} runs each in turn: ${told.join('; ')}`)
  }
  console.log(`VERDICT ${verdicts.join(' | ')}`)
}

async function passes (builds) {
  for (const { dist } of builds) {
    if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`${dist} has no index.html; run pnpm build`)
  }
  const servers = await Promise.all(builds.map(({ dist }) => serve(dist)))
  const { send, close } = await openBrowser()
  const evaluate = async expression => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.result.value
  try {
    await send('Page.enable')
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: ratio, mobile: false })
    const timer = fs.readFileSync(path.join(root, 'scripts', 'pass_timer.js'), 'utf8')
    await send('Page.addScriptToEvaluateOnNewDocument', { source: readback > 0 ? `window.passTimerReadback = ${readback};\nwindow.passTimerReadbackPasses = ${JSON.stringify(readbackPasses)};\n${timer}` : timer })
    const sums = []
    const wholes = []
    const letter = at => String.fromCharCode(97 + at)
    if (scenes.length > 1) scenes.forEach((settings, at) => console.log(`[${letter(at)}] ${settings ?? 'the defaults'}`))
    // One run of a build in a scene: what it printed, and its passes' microseconds a frame
    const once = async ({ index, label, settings }) => {
      await forget(send, servers[index])
      await send('Page.navigate', { url: `http://127.0.0.1:${servers[index].address().port}/?agent` })
      await sleep(2500)
      await firstFrame(evaluate, label)
      await skipOpening(evaluate)
      // The card this browser draws on: one that started on a software renderer has no clock to read
      const card = await evaluate('(() => { const gl = document.createElement("canvas").getContext("webgl2"); const info = gl && gl.getExtension("WEBGL_debug_renderer_info"); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "a card it does not name" })()')
      await sleep(7000)
      const called = Date.now()
      if (settings !== undefined) await setScene(evaluate, label, settings)
      while (Date.now() - called < PAST_MS && await evaluate('window.space.readout().past') > 0) await sleep(100)
      const pastSeconds = (Date.now() - called) / 1000
      await partsDrawn(evaluate, label)
      await sleep(SETTLE_MS)
      let whole = 0
      if (fixedRate > 0) whole = await stepFixed(evaluate, label)
      else {
        await evaluate('window.passTimer.reset()')
        await sleep(seconds * 1000)
      }
      const read = JSON.parse(await evaluate('window.passTimer.read()'))
      if (!read.timer) throw new Error(`this browser, on ${card}, gives no EXT_disjoint_timer_query_webgl2: the card's clock cannot be read`)
      const canvas = await evaluate('(() => { const canvas = document.querySelector("canvas"); return canvas.width + "x" + canvas.height })()')
      const rows = Object.entries(read.passes)
      // A frame drawn is a composite pass: under a frame-rate cap the page draws less often than rAF ticks
      const frames = rows.filter(([name]) => name.startsWith('composite')).reduce((sum, [, pass]) => sum + pass.draws, 0) || read.ticks
      // The mean of the draws whose answers have come, times the draws of a frame
      const perFrame = pass => pass.answered > 0 ? pass.nanoseconds / pass.answered * pass.draws / frames / 1000 : 0
      const sum = rows.reduce((total, [, pass]) => total + perFrame(pass), 0)
      sums.push(`${label} ${sum.toFixed(1)}`)
      if (whole > 0) wholes.push(`${label} ${whole.toFixed(0)}`)
      const how = read.readback > 0 ? `${readbackPasses.join(', ')} alone timed by reading back, ${read.readback} draws after one` : `${sum.toFixed(1)} us a frame in draws`
      const pace = fixedRate > 0 ? `${frames} steps of 1/${fixedRate} s from seed ${STEP_SEED}, a whole step ${whole.toFixed(0)} us by the page's clock` : `${(frames / seconds).toFixed(0)} frames drawn a second`
      console.log(`${label}  ${canvas} on ${card}, its past done ${pastSeconds.toFixed(1)} s after the call, ${pace}, ${how}${read.jumps > 0 ? `; the card's clock jumped ${read.jumps} times, run again` : ''}`)
      for (const [name, pass] of rows.sort((a, b) => perFrame(b[1]) - perFrame(a[1]))) {
        const time = read.readback > 0 && pass.answered === 0 ? 'untimed'.padStart(11) : `${perFrame(pass).toFixed(1).padStart(8)} us`
        console.log(`  ${time}  ${name}  (${(pass.draws / frames).toFixed(2)} a frame, ${(pass.size / pass.draws).toFixed(0)} each)`)
      }
      // A card whose clock answers no query reads 0.0 for every pass, which is no timing: the draws above
      // are counted, not timed
      if (sum === 0 && read.readback > 0) throw new Error(`${label}: none of ${readbackPasses.join(', ')} was drawn to read back`)
      if (sum === 0) throw new Error(`${label}: every pass read 0.0 on ${card}: its clock answers no query, so nothing was timed; --readback 8 times the composite there`)
      if (uniforms) {
        const sent = Object.entries(read.uniforms).map(([name, count]) => [name, count / frames]).filter(([, rate]) => rate >= 0.05).sort((a, b) => b[1] - a[1])
        console.log(`  ${sent.reduce((total, [, rate]) => total + rate, 0).toFixed(1)} uniforms sent a frame:`)
        for (const [name, rate] of sent) console.log(`  ${rate.toFixed(2).padStart(8)}  ${name}`)
      }
      return { at: new Date().toISOString(), card, sum, whole, passes: Object.fromEntries(rows.map(([name, pass]) => [name, perFrame(pass)])) }
    }
    if (keepBase) {
      await keptBase(builds, once, { send, evaluate, letter })
      return
    }
    const runs = builds.flatMap((build, index) => scenes.map((settings, at) => ({ index, settings, label: scenes.length > 1 ? `${build.label} [${letter(at)}]` : build.label })))
    for (const run of runs) await once(run)
    console.log(`VERDICT timed: ${sums.join(', ')} us a frame on the graphics card${wholes.length > 0 ? `; a whole step by the page's clock: ${wholes.join(', ')} us` : ''}`)
  } finally {
    await close()
    for (const server of servers) server.close()
  }
}

// The films compared when none is named: every film of the scene in films/ and every part of one (a clip, a
// poster, a take: films.mjs, filmFiles) but the reels, told by their clips: a reel's clips are compared as the films they are
const isReel = film => typeof film === 'object' && Array.isArray(film.clips)
function readFilms (files) {
  const read = file => {
    const text = fs.readFileSync(file, 'utf8')
    return { name: path.relative(root, file).replaceAll(path.sep, '/'), film: file.endsWith('.json') ? JSON.parse(text) : text }
  }
  if (files.length > 0) return files.map(file => read(path.resolve(file)))
  return filmFiles()
    .map(file => read(path.join(filmsDir, file)))
    .filter(({ film }) => !isReel(film))
}

// builds: [{ label, dist }], the commit before the change first when there are two
async function films (builds, files) {
  for (const { dist } of builds) {
    if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`${dist} has no index.html; run pnpm build`)
  }
  const list = readFilms(files)
  const servers = await Promise.all(builds.map(({ dist }) => serve(dist, { pictures: root })))
  const { send, close } = await openBrowser()
  const evaluate = async expression => {
    const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (reply.result?.exceptionDetails) throw new Error(reply.result.exceptionDetails.exception?.description ?? 'the page threw')
    return reply.result?.result?.value
  }
  // The hash of each film's preview on one build, or the first line of why it could not be drawn
  const draw = async (index, wanted) => {
    await send('Page.navigate', { url: `http://127.0.0.1:${servers[index].address().port}/?agent` })
    for (let i = 0; i < 300 && !(await evaluate('typeof window.space === "object"').catch(() => false)); i++) await sleep(100)
    await evaluate('document.fonts.ready.then(() => true)')
    const drawn = new Map()
    for (const { name, film } of wanted) {
      try {
        const image = await evaluate(`window.space.film.preview(${JSON.stringify(film)}, ${JSON.stringify({ at })}).then(sheet => sheet.image)`)
        drawn.set(name, { hash: createHash('sha256').update(image).digest('hex').slice(0, 16) })
      } catch (error) {
        drawn.set(name, { error: String(error.message ?? error).split('\n')[0].slice(0, 160) })
      }
    }
    return drawn
  }
  try {
    await send('Page.enable')
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
    if (builds.length === 1) {
      const drawn = await draw(0, list)
      for (const [name, { hash, error }] of drawn) console.log(`${name}  ${hash ?? 'cannot be drawn: ' + error}`)
      const failed = [...drawn.values()].filter(entry => entry.error).length
      if (failed > 0) process.exitCode = 1
      return console.log(`VERDICT ${failed > 0 ? `${failed} of ${list.length} cannot be drawn` : `hashed: ${list.length} films, nothing to compare them with (--against <commit>)`}`)
    }
    const [base, here] = builds.map(({ label }) => label)
    const before = await draw(0, list)
    const after = await draw(1, list)
    const same = name => before.get(name).hash !== undefined && before.get(name).hash === after.get(name).hash
    // A film the commit before cannot play uses what the change brings: there is nothing to compare it with
    const fresh = list.filter(({ name }) => before.get(name).error && !after.get(name).error)
    const broken = list.filter(({ name }) => after.get(name).error)
    const doubted = list.filter(({ name }) => !same(name) && !before.get(name).error && !after.get(name).error)
    const again = doubted.length > 0 ? [await draw(0, doubted), await draw(1, doubted)] : null
    const moved = []
    const unstable = []
    for (const { name } of list) {
      const [first, second] = [before.get(name), after.get(name)]
      if (same(name)) {
        console.log(`${name}  same ${first.hash}`)
      } else if (second.error) {
        console.log(`${name}  cannot be drawn on ${here}: ${second.error}`)
      } else if (first.error) {
        console.log(`${name}  new: ${base} cannot play it (${first.error})`)
      } else {
        const [baseAgain, hereAgain] = again.map(drawn => drawn.get(name).hash)
        if (baseAgain === hereAgain) {
          console.log(`${name}  same ${baseAgain} (a first draw was off: ${first.hash} and ${second.hash})`)
        } else if (baseAgain !== first.hash) {
          unstable.push(name)
          console.log(`${name}  not deterministic on ${base}: it drew ${first.hash}, then ${baseAgain}`)
        } else if (hereAgain !== second.hash) {
          moved.push(name)
          console.log(`${name}  DIFFERS, and ${here} draws it two ways: ${second.hash}, then ${hereAgain} (${base} ${first.hash} both times)`)
        } else {
          moved.push(name)
          console.log(`${name}  DIFFERS: ${base} ${first.hash}, ${here} ${second.hash}, both twice`)
        }
      }
    }
    const kept = list.length - moved.length - unstable.length - fresh.length - broken.length
    const also = [
      unstable.length > 0 ? `${unstable.length} not deterministic before the change, so no finding of it (${unstable.join(', ')})` : '',
      fresh.length > 0 ? `${fresh.length} new` : '',
      broken.length > 0 ? `${broken.length} cannot be drawn (${broken.map(({ name }) => name).join(', ')})` : ''
    ].filter(Boolean).join('; ')
    if (moved.length > 0 || broken.length > 0) process.exitCode = 1
    console.log(`VERDICT ${moved.length > 0 ? `the change moved ${moved.length} of ${list.length}: ${moved.join(', ')}` : `same bytes: ${kept} of ${list.length}`}${also ? '; ' + also : ''}`)
  } finally {
    await close()
    for (const server of servers) server.close()
  }
}

// A pod's page stands where pod.mjs run built it, SPACE_DIST, and its checkout has no dist/
const here = { label: 'this checkout', dist: process.env.SPACE_DIST ?? path.join(root, 'dist') }
if (command === 'page' || command === 'films') {
  // A measurement has the machine alone: no film is drawn beside it and no browser started
  const release = await takeTurn(`bench.mjs ${command}`, undefined, { alone: true })
  let base = null
  try {
    base = against ? checkout(against) : null
    if (base) {
      build(base.tree)
      build(root)
    }
    const both = base ? [{ label: base.label, dist: path.join(base.tree, 'dist') }, here] : null
    if (command === 'films') await films(both ?? [here], rest)
    else await page(both ?? (rest.length > 0 ? rest.map(dist => ({ label: dist, dist })) : [here]))
  } finally {
    base?.remove()
    release()
  }
} else if (command === 'advance') {
  const release = await takeTurn('bench.mjs advance', undefined, { alone: true })
  const made = []
  try {
    const trees = rest.length === 0
      ? [{ label: 'this checkout', tree: root }]
      : rest.map(name => {
        if (fs.existsSync(name) && fs.statSync(name).isDirectory()) return { label: name, tree: path.resolve(name) }
        const base = checkout(name)
        made.push(base)
        return { label: base.label, tree: base.tree }
      })
    await advanceTimes(trees)
  } finally {
    for (const base of made) base.remove()
    release()
  }
} else if (command === 'passes') {
  const release = await takeTurn('bench.mjs passes', undefined, { alone: true })
  try {
    await passes(rest.length > 0 ? rest.map(dist => ({ label: dist, dist })) : [here])
  } finally {
    release()
  }
} else {
  console.log(USAGE)
  process.exitCode = command ? 1 : 0
}
