#!/usr/bin/env node
// The shaders from the shell: whether every program builds, whether a law written twice says one thing,
// what the field's step does to a particle, and whether the traced disc's map holds its flow. Each runs the
// source as it stands, in a headless Chrome on the graphics card: no build, no dev server, no page of the
// scene. Needs Node 22+ and Chrome, Chromium or Edge.
//
//   node scripts/lab.mjs shaders
//   node scripts/lab.mjs mirrors [<row> ...] [--widest 5] [--text]
//   node scripts/lab.mjs step [--frames 300] [--every 100] [--set '<json>'] [--records '<json>'] ...
//   node scripts/lab.mjs disc [--frames 60] [--set '<json>']
//
// Each command first names the card its browser draws on and ends in a line that begins VERDICT, which is
// its answer; it exits 1 when the answer is no. The browser takes the machine's turn (turn.mjs), as the
// bench and the film server's previews do, so a slow start is a place in the queue.
//
// shaders builds every program the scene hands the driver: those startRendererPrograms starts and those
// the renderer's prepare starts for an effect's first use, the composite with TRACED_DISC among them. It
// calls the two as the page does and watches what they link (lab/shaders.js), so a new program is built
// here once it joins either. It prints a line a program with the seconds its cold compile took, and all
// the driver said: for a shader that did not compile, its log and the lines of the source the log names
// (a shader's text is joined from parts, so the line is found by its words, not its number). pnpm build
// passes with a shader that does not compile; this does not, and every change owes it (CLAUDE.md,
// "Checking a change"). The programs outside the scene's renderer are not built here: the Mandelbrot
// zoom's and a film's globe say their own driver's log when they fail, and a render's frame packer falls
// back to the browser's encoder without a word.
// A cold compile moves with the card's load more than a change moves it (the composite, its text unchanged,
// read 9 to 22 s over eight runs). A change's compile is read against master's from a second worktree, the
// two run in turn, each variant as a ratio to the TRACED_DISC variant of its own run, which compiles beside
// it (that ratio moved 0.08 at most); a change in every variant has no such control, and the step's program,
// read 10.8 to 32.2 s unchanged, is none either.
//
// mirrors runs each row of scripts/mirrors/rows.mjs (whose header gives a row's shape) on the card: a law
// written in GLSL and again in TypeScript, or in two shaders, which `pnpm test` holds in Node by a model of
// the card. Here the GLSL function is cut out of the program's text by its name with all it reads
// (mirrors/cut.mjs), run on the card itself on the row's inputs (lab/glsl.js), and compared with the other
// side. A line a row: how many inputs, the widest gap between the sides against the row's tolerance, and
// the input and the two numbers it was found at; a row that does not hold lists its five widest gaps. A
// row that `waits` for a package of docs/physics_plan.md is known not to hold until that package lands:
// it is printed with both numbers and does not fail the run, and fails it once it holds, so the package
// that repairs it takes the wait away. --text prints each GLSL side's program as it was built. A card's
// number that leaves the model's of `pnpm test` by more than a float's last digits is a finding about the
// model (mirrors/glsl_run.mjs). A number a doc or a comment says of the card is read off this run in the
// commit that says it; a row whose function inverts a flat stretch of a half-float table is read here, the
// model not doing what a card does to a half float.
//
// step runs the field's own step on made-up records and reads them back (lab/step.js): a ring of matter
// in orbit four radii round a hole the camera at rest sees straight on, told by its edges, its mean radius
// and its angular momentum, and the whole ring's two beside what they were at its birth.
//   --frames, --every       how many steps, and after how many a line is read back (300, 100)
//   --count, --half, --seed the particles, the ring's half width in radii, the seed of their places (24000, 0.15, 7)
//   --shader-birth          the ring is born by the step's own orbitBirth instead
//   --collisions, --pressure, --delay   the gas's two numbers, and the steps it is held off for first (4, 0, 0)
//   --relativity, --far-clock           the step's (1, 0)
//   --push                  a speed given every particle alike at birth, as a share of a circular orbit's
//   --engine                the numbers of the page's own scene at 1600 x 900 (needs --shader-birth)
//   --tick                  the number the steps are counted from, which their random numbers are drawn by (0)
//   --steps <n>             the step of the newborn's past instead, up to n steps a draw, one where the gas is
//                           mapped before each: the records' number after each reading, which every reading
//                           ends in, is the one a draw a step leaves when the two write the same bytes
//   --aim <widths>          the flight instead, 1000 particles (--count) shot through the hole at that many of
//                           its horizon's widths a 60 Hz frame by the speed they keep (Inertia 1), evenly over
//                           the horizon's disc; told by how many the horizon took and how many came out
//   --slide                 aimed by the flight itself toward the camera (Base Speed) at Inertia 0 instead,
//                           born moving with it; --set '{"inertia":0.5}' takes it below 1 elsewhere
//   --sheet                 particles on the sheet aimed across the well's bottom in the hole's equator instead
//                           (Particles on Sheet 1, Well Width 1), Gravity raised till they move at 0.9 of light;
//                           with --records, every particle given lives on the sheet, its place and speed in the
//                           hole's radii, and one whose share is not the sheet's mark (-2) is born there anew;
//                           its segment reads NaN, since no pose of the sheet's camera is sent here
//   --equator '<json>'      with --sheet, the equator in the scene, its two directions and the way it faces row
//                           by row, nine numbers (u_equator); the plane across the line of flight otherwise
//   --set '<json>'          any other step settings by their names: {"frameScale":6,"viscosity":0}
//   --before <flight>       the flight the field last flew at, scene units a frame: the first step is the frame
//                           the flight changes in, from this to the step's own (speed), and pushes every
//                           particle by it (flightKick); the steps after it fly on at the step's own
//   --passes '[<span>,<n>]' the stream's own state instead: 2 000 particles of the flight (--count) with no
//                           flight, each waiting at the far end, carried through n passes of span steps from
//                           the first step on (redrawStands in step_birth.ts); a draw of --steps ends with its
//                           pass. Told by how many wait, go their cycle and stand kept at each reading; with
//                           --frames span times n none waits and none is kept at the last. The far end stands
//                           past the lab's Gravity Reach, 180 px: --set '{"gravityReach":1500,"orbitalStrength":40}'
//   --records '<json>'      steps these particles instead of the ring, each [x, y, z, its share of the
//                           flight, the speed it keeps (x, y, z), alpha, pulse, claim, colour], and prints
//                           each one's record as the step wrote it: place, drift, look, segment, style, deposit
// Reading step: an angle read off a place is the angle modulo a turn, so a rate is read from a line every
// step, or each line's angle unwrapped by the rate the law expects (circleRun in scripts/laws/sheet_matter.mjs).
// A particle the step takes is made anew in its own slot and printed as the same particle: a fall read off
// --records ends at the first record whose alpha (drift.w) is not the one handed. The edge of a ring spread
// by collisions is ragged by a cell or two of the gas's map, the particles' grain, which the shear draws into
// a spiral: compare it by 64ths of a turn with a Node copy of the step before blaming the card (a map turned
// by a whole number of cells draws the same to the pixel, which proves its seam alone).
// --records against the step's model (scripts/laws/step_model.mjs): the model takes the step settings this lab
// lays (lab/step.js, `settings`, with --set over them; orbitShare 0 for the flight's matter, which the ring's 1
// would make anew), a record's first eight floats, and run(records, n, 1, 1, frame) a frame at a time; a
// throwaway law in scripts/laws/ prints its records. Card and model part by a float's digits, 2e-6 of a place or
// a speed over ten frames; more is a function that takes a card's sine or cosine of a small angle, good to an
// absolute 5e-7 only (turnOf in step_stream.ts). A record prints seven digits: a place near z 1 000 reads to
// 1e-3, 1.3e-5 of a distance some 75 from the hole, which is the printout's and not the card's.
//
// disc makes the scene itself, as a film's render does, from the Traced Disc preset (--set over it) on a
// view of 1280 x 720, steps it --frames frames of 60 Hz and reads the traced disc's map back off the unit the
// composite pass reads it from (lab/disc.js): a texture no frame reads back, which from 08.12 to 09.12.2026
// held every stroke on its middle while the disc drew nothing on the page and in films. It
// tells the texels a stroke covers, the share of the light inside the horizon, where no matter of a disc
// lies, the 2nd to the 98th hundredth of the light's radii against the map's reach (the far edge of the
// flows it takes), and the light in each eighth of the turn round the hole, and fails a map that the scene
// never traced, that covers under 1% of its texels, that holds over 2% of its light inside the horizon,
// whose far edge falls short of half its reach, or whose light leaves an eighth of the turn under a quarter
// of its even share. On the RTX 3070, 09.12.2026: master covered 748 884 texels (71.4%), 0.21% inside the
// horizon, light from 1.23 to 5.21 radii of a reach of 5.61, every eighth 12.3% to 12.7%; with seen()'s
// line for focal 0 taken out of line_shaders.ts (the bug) it covered 4 texels, all inside the horizon, its
// far edge at 0.008 radii, and exited 1. About half a minute, most of it the scene's cold compile.
//
// The card. A mirror compares numbers a card worked out, so each command names its card first. The rows'
// tolerances stand several times above the widest gap of the Node model of a card under Direct3D, where
// asin, acos and atan are short polynomials the compiler writes out, the same on every card, and set the
// widest gaps. Every run so far gave the model's numbers on
// "ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001681) Direct3D11 vs_5_0 ps_5_0, D3D11)", the machine's
// integrated card and the only one Windows listed on 08.12.2026 (the RTX 3070 was not among its display
// adapters, so no flag of Chrome's could reach it).
//
// Its first whole run, 08.12.2026 at master 4c78236: `shaders` built all 21 programs (the composite in
// 18.8 s, the step in 15.2 s, the composite with TRACED_DISC in 19.6 s), and with one semicolon taken out
// of step_flat.ts exited 1, naming field.step and the line the driver stopped at; `mirrors` held 7 rows of
// 8, traceSweepFar waiting for B9 at 1.064377 where the model gives 1.063924; `step` printed, to the last
// digit, what step_lab.js, which it replaces, printed on the dev page for the same options. Once B9 took
// the card's arcsine out of the sweep's roots, `mirrors` held all 7 rows (traceSweepFar joined traceSweep):
// the sweep within 0.0000049 rad, the traced disc's crossings within 0.0000011 / r_s.
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { openBrowser } from './chrome.mjs'
import { getReady, takeTurn } from './turn.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const USAGE = 'node scripts/lab.mjs shaders\n' +
  'node scripts/lab.mjs mirrors [<row> ...] [--widest 5] [--text]\n' +
  'node scripts/lab.mjs step [--frames 300] [--every 100] [--set \'<json>\'] [--records \'<json>\'] ...   (the header lists every option)\n' +
  'node scripts/lab.mjs disc [--frames 60] [--set \'<json>\']'

// step's options: those that take a number, those that are said or not, those that take JSON
const STEP_NUMBERS = ['frames', 'every', 'count', 'half', 'seed', 'collisions', 'pressure', 'delay', 'relativity', 'farClock', 'push', 'tick', 'aim', 'before', 'steps']
const STEP_SWITCHES = ['shaderBirth', 'engine', 'slide', 'sheet']
const STEP_JSON = { set: 'settings', records: 'records', equator: 'equator', passes: 'passes' }

function stepOptions (args) {
  const opts = {}
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]
    const name = flag.replace(/^--/, '').replace(/-(\w)/g, (_, letter) => letter.toUpperCase())
    if (!flag.startsWith('--')) throw new Error(`step takes options only, got "${flag}"`)
    if (STEP_SWITCHES.includes(name)) {
      opts[name] = true
    } else if (STEP_NUMBERS.includes(name)) {
      opts[name] = Number(args[++i])
      if (!Number.isFinite(opts[name])) throw new Error(`${flag} takes a number`)
    } else if (name in STEP_JSON) {
      try {
        opts[STEP_JSON[name]] = JSON.parse(args[++i])
      } catch {
        throw new Error(`${flag} takes JSON`)
      }
    } else {
      throw new Error(`step has no option ${flag}`)
    }
  }
  if (opts.records && !(Array.isArray(opts.records) && opts.records.every(Array.isArray))) throw new Error('--records takes a list of particles, each a list of numbers')
  if (opts.equator && !(Array.isArray(opts.equator) && opts.equator.length === 9 && opts.equator.every(Number.isFinite))) throw new Error('--equator takes nine numbers')
  if (opts.passes && !(Array.isArray(opts.passes) && opts.passes.length === 2 && opts.passes.every(n => Number.isInteger(n) && n > 0))) throw new Error('--passes takes a pass\'s steps and the passes, two whole numbers: [450,8]')
  return opts
}

// The page's side with the scene's modules it imports, as one script that leaves `lab` on the page. The
// esbuild vite carries bundles it, as the audit bundles the registries, so the source is run as it stands
async function bundle () {
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
  const built = await esbuild.build({
    entryPoints: [path.join(root, 'scripts', 'lab', 'page.js')],
    bundle: true, format: 'iife', globalName: 'lab', platform: 'browser', write: false, logLevel: 'silent'
  })
  return built.outputFiles[0].text
}

const seconds = value => `${value.toFixed(1).padStart(6)} s`
const indented = (text, by) => text.split('\n').map(line => by + line).join('\n')
// A number as short as it can be said and still be told from its neighbour
const short = value => (Number.isFinite(value) ? String(Number(value.toPrecision(7))) : String(value))

function tellShaders ({ programs, note }) {
  for (const program of programs) {
    console.log(`${program.linked ? '  built ' : '  FAILED'} ${seconds(program.seconds)}  ${program.name}`)
    for (const { stage, compiled, log, lines } of program.said) {
      console.log(`    its ${stage} shader ${compiled ? 'compiled, and the driver said' : 'did not compile'}:`)
      console.log(indented(log, '      '))
      for (const { line, text } of lines) console.log(`      line ${line} is: ${text}`)
    }
    if (program.link && (!program.linked || program.said.length === 0)) console.log(`    the driver said of its link:\n${indented(program.link, '      ')}`)
  }
  const failed = programs.filter(program => !program.linked)
  if (failed.length > 0) {
    console.log(`VERDICT ${failed.length} of ${programs.length} programs did not build: ${failed.map(program => program.name).join(', ')}; ${note}`)
    return false
  }
  if (note) {
    console.log(`VERDICT not every program was built: ${note}`)
    return false
  }
  console.log(`VERDICT every program builds: ${programs.length} of them`)
  return true
}

const gapLine = ({ gap, gives, input, values }) =>
  `${short(gap)} in ${gives}: ${short(values[0])} against ${short(values[1])} at ${Object.entries(input).map(([name, value]) => `${name} ${short(value)}`).join(', ')}`

function tellMirrors (rows, { texts, widest }) {
  const broken = []
  const waiting = []
  for (const row of rows) {
    const holds = !row.failed && row.over === 0
    const state = row.failed ? 'FAILED' : holds ? (row.waits ? `HOLDS, yet waits for ${row.waits}` : 'holds') : row.waits ? `waits for ${row.waits}` : 'DOES NOT HOLD'
    console.log(`${row.name}  ${state}  (${row.sides.join(' | ')}): ${row.law}`)
    if (row.failed) {
      console.log(indented(row.failed, '    '))
    } else {
      console.log(`    ${row.inputs} inputs, ${row.numbers} numbers; the widest gap ${short(row.widest[0].gap)} of the ${short(row.tolerance)} it may be${row.over > 0 ? `, and ${row.over} numbers are over it` : ''}`)
      // A row that holds tells its widest gap alone, unless more were asked for
      for (const one of row.widest.slice(0, row.over > 0 || widest !== undefined ? undefined : 1)) console.log(`      ${gapLine(one)}`)
    }
    for (const text of (texts && row.texts) || []) console.log(indented(text, '    | '))
    if (row.failed || (!holds && !row.waits)) broken.push(row.name)
    else if (holds && row.waits) broken.push(`${row.name} (it holds: take its wait for ${row.waits} away)`)
    else if (row.waits) waiting.push(`${row.name} for ${row.waits}`)
  }
  const waits = waiting.length > 0 ? `; ${waiting.length} wait${waiting.length === 1 ? 's' : ''}: ${waiting.join(', ')}` : ''
  if (broken.length > 0) {
    console.log(`VERDICT ${broken.length} of ${rows.length} mirrors ${broken.length === 1 ? 'does' : 'do'} not stand: ${broken.join(', ')}${waits}`)
    return false
  }
  console.log(`VERDICT the mirrors hold: ${rows.length - waiting.length} of ${rows.length}${waits}`)
  return true
}

function discOptions (args) {
  const opts = {}
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--frames') {
      opts.frames = Number(args[++i])
      if (!(Number.isInteger(opts.frames) && opts.frames >= 1)) throw new Error('--frames takes a whole number, 1 or more')
    } else if (args[i] === '--set') {
      try {
        opts.settings = JSON.parse(args[++i])
      } catch {
        throw new Error('--set takes JSON')
      }
    } else {
      throw new Error(`disc has no option ${args[i]}`)
    }
  }
  return opts
}

// What the traced disc's map must hold to hold the flow (disc's thresholds, each said in the header)
const DISC_COVERED = 0.01
const DISC_INSIDE = 0.02
const DISC_FAR = 0.5
const DISC_EIGHTH = 1 / 32

const percent = value => `${(100 * value).toFixed(value < 0.01 ? 2 : 1)}%`

function tellDisc (disc) {
  const looked = `the Traced Disc preset${disc.settings ? ` with ${disc.settings} over it` : ''}, ${disc.frames} frames at 60 Hz`
  console.log(`${looked}: the disc traced in ${disc.traced} of them`)
  const wrong = []
  if (disc.error !== 0) wrong.push(`the context said error ${disc.error}`)
  if (disc.traced === 0) {
    wrong.push('the scene traced no disc, so drew no map')
  } else if (disc.covered === undefined) {
    wrong.push('its map could not be read off its unit')
  } else {
    const texels = disc.size * disc.size
    console.log(`its map, ${disc.size} texels across ${short(2 * disc.reach)} radii: ${disc.covered} texels covered (${percent(disc.covered / texels)}, ${percent(DISC_COVERED)} at least), light ${Math.round(disc.light)}`)
    console.log(`  inside the horizon: ${percent(disc.inside)} of the light (${percent(DISC_INSIDE)} at most)`)
    console.log(`  its radii, the 2nd to the 98th hundredth of the light: ${disc.inner.toFixed(2)} to ${disc.outer.toFixed(2)} radii, the far edge ${(disc.outer / disc.reach).toFixed(2)} of the map's reach (${DISC_FAR} at least)`)
    const least = Math.min(...disc.eighths)
    console.log(`  by eighths of the turn: ${disc.eighths.map(percent).join(' ')} (${percent(DISC_EIGHTH)} each at least)`)
    if (disc.covered < DISC_COVERED * texels) wrong.push(`the map is empty: ${disc.covered} texels covered`)
    if (disc.inside > DISC_INSIDE) wrong.push(`its light is gathered in its middle: ${percent(disc.inside)} inside the horizon`)
    if (disc.outer < DISC_FAR * disc.reach) wrong.push(`its light falls short of the flow: its far edge at ${disc.outer.toFixed(3)} radii of the ${disc.reach.toFixed(2)} the map reaches`)
    if (least < DISC_EIGHTH) wrong.push(`its light is lopsided: an eighth of the turn holds ${percent(least)}`)
  }
  if (wrong.length > 0) {
    console.log(`VERDICT the traced disc's map does not hold the flow: ${wrong.join('; ')}`)
    return false
  }
  console.log('VERDICT the traced disc\'s map holds the flow: round the hole, outside the horizon, out to its reach')
  return true
}

function tellStep (lines) {
  for (const line of lines) console.log(line)
  console.log(`VERDICT stepped: ${lines.length} lines read back`)
  return true
}

const [command, ...rest] = process.argv.slice(2)
if (!['shaders', 'mirrors', 'step', 'disc'].includes(command)) {
  console.log(USAGE)
  process.exit(command ? 1 : 0)
}

let ok = false
try {
  if (command === 'shaders' && rest.length > 0) throw new Error('shaders takes no options')
  // mirrors: the rows named, how many of each row's widest gaps are told, whether its programs are printed
  const names = command === 'mirrors' ? [...rest] : []
  const texts = names.includes('--text') ? (names.splice(names.indexOf('--text'), 1), true) : false
  const widest = names.includes('--widest') ? Number(names.splice(names.indexOf('--widest'), 2)[1]) : undefined
  if (widest !== undefined && !(widest >= 1)) throw new Error('--widest takes how many gaps to tell, 1 or more')
  if (names.some(name => name.startsWith('--'))) throw new Error(`mirrors has no option ${names.find(name => name.startsWith('--'))}`)
  const opts = command === 'step' ? stepOptions(rest) : command === 'disc' ? discOptions(rest) : null
  const script = await bundle()
  const browser = await getReady(() => openBrowser())
  let release = null
  try {
    release = await takeTurn(`lab.mjs ${command}`)
    await browser.evaluate(script)
    console.log(`on ${await browser.evaluate('lab.card()')}`)
    if (command === 'shaders') {
      console.log('building every program cold: the composite pass takes the longest, half a minute and more on a slow or a busy card')
      ok = tellShaders(JSON.parse(await browser.evaluate('lab.run.shaders()')))
    } else if (command === 'mirrors') {
      ok = tellMirrors(JSON.parse(await browser.evaluate(`lab.run.mirrors(${JSON.stringify(names)}, ${JSON.stringify({ texts, widest })})`)), { texts, widest })
    } else if (command === 'disc') {
      ok = tellDisc({ ...JSON.parse(await browser.evaluate(`lab.run.disc(${JSON.stringify(opts)})`)), settings: opts.settings && JSON.stringify(opts.settings) })
    } else {
      ok = tellStep(JSON.parse(await browser.evaluate(`lab.run.step(${JSON.stringify(opts)})`)))
    }
  } finally {
    release?.()
    await browser.close()
  }
} catch (error) {
  // esbuild's own errors say which file and line would not bundle
  for (const one of error.errors ?? []) console.error(`${one.location ? `${one.location.file}:${one.location.line}: ` : ''}${one.text}`)
  console.error(error.errors ? 'the page\'s side did not bundle' : String(error.message ?? error))
  console.log(`VERDICT lab.mjs ${command} did not run`)
}
process.exit(ok ? 0 : 1)
