#!/usr/bin/env node
// Writes the scene's tables of SEOBNRv5HM at the merger (src/lib/merger_phases.ts) and the points the laws hold
// the merger's ringing against (scripts/ringdown/v5_checks.json) from the tables v5_attach.py writes on a Linux
// machine with pyseobnr (some 100 MB, kept outside the repository), one run or several whose points together make
// both grids (E20's of 10.12.2026 came whole, its dynamics solved to convergence; runs whose dynamics differ are
// not mixed), and prints what the tables leave at the check points, read through the scene's own attachModel:
//
//   node scripts/ringdown/v5_table.mjs <v5hm_attach.json> [<more runs>...]
//   node scripts/ringdown/v5_table.mjs <runs>... --scratch <folder> [--thin <main|near>.<q|chi1|chi2>,...]
//   node scripts/ringdown/v5_table.mjs --read <merger_phases.ts> <v5_checks.json>
//
// --scratch writes both files into a folder of their own instead, for a trial; --thin drops every other node of
// the axes it names (their ends kept) and makes the dropped points the check points, where a step too long shows;
// --read prints what written tables leave at their check points, as the laws read them.
//
// The check points are the first run's. What the scene reads (merger_fits.ts, attachModel), in two tables, the main
// one below NEAR_FROM and the near one from it on, at each point of a grid (q, then the heavier's spin, then the
// lighter's): the phase of (2,1), (3,3), (3,2), (4,4), (4,3) and (5,5) at its t_match in the frame where (2,2) stands
// at pi at the peak, rel, where the model attaches there, as a signed byte of pi / 128 (half a step, 0.012 rad).
// At the points within EXTENSION_REACH steps of one where the model attaches by another branch of its rule, and at
// those whose (5,5) stands in its strip, more (the extension): the plunge D from the remnant's ISCO to the end of the
// dynamics, as a signed 16-bit number of PLUNGE_STEP M; in the near table, each mode's phase attached at the end of
// the dynamics (u = 0, dTpeak), STEP M earlier and STEP M later (2 STEP earlier where it stands less than STEP before
// the end); in the main table, (5,5)'s at the end alone. And (5,5) with its corrections STRIP before the end (its
// strip), at the extended points in it or within reach of a point where the model clips its attachment, where its
// runs there stand within STRIP_TAME of the fits: its phase, and its amplitude and slope against the fits'. Where
// the model clips its attachment, (5,5)'s phase at the point is the one 15 M past the end, its corrections' strip
// left to those bytes. What the laws read: at the check points, each mode's rel and amplitude at its t_match, the
// remnant the model takes, how far before the end it attached, and at the first of them the model's whole modes at
// times from the peak (scripts/laws/merger.mjs).
// A grid's steps are sized before a run, by check points where the table will be read, over the scene's whole
// range: --thin on the last run (minutes, no pod). E12's 0.08 rad was measured at q 1 to 30 alone; past q 100 the
// model attaches by another rule (branch in v5_attach.py), which puts kinks in every phase, and (2,1) missed by
// 0.108. A trial of another reading is a change to attachModel judged by --scratch's or --read's numbers, never by
// a copy of the reading (E19 judged a day of designs on one that weighed the points otherwise); a quantity is
// drawn along a row of the grid before a cubic reads it (the end of the dynamics jumps between its stop conditions
// at small q), and a jump between neighbouring points is run again across 0.001 of the axis, the model's steps
// and the converged ones side by side, before it is taken for the model's (E20: (5,5)'s 0.39 rad were its steps).

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import os from 'node:os'

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, '../..')
// The modes of the table, in merger_fits.ts's order; (2,2) stands at pi and is not kept
const MODES = ['2,2', '2,1', '3,3', '3,2', '4,4', '4,3', '5,5']
const KEPT = MODES.slice(1)
const PHASE_STEP = Math.PI / 128
// The plunge to 0.02 M: 16 bits hold +-655 M, the run of 10.12.2026 found -40 to 420
const PLUNGE_STEP = 0.02
// How many steps of a grid from a point of another branch a point keeps its extension: the cubic reads two points
// either side of the step a query stands in, so a change within three steps reaches every point it reads
const EXTENSION_REACH = 3
// The check points whose whole modes the laws read: the first of them, in the run's fixed order (E12's first, at
// the same places)
const SAMPLED = 40
// Significant digits the checks keep: the laws hold the model to some 1e-4 at most
const DIGITS = 7
// The fine dynamics' span, where the model looks for t_ISCO (step_back 250 M on a grid of 0.1 M)
const SPAN = 249.9
// The most a strip's run may hold (5,5) off the fits, as a share of (2,2)'s fitted amplitude, for the point to keep
// its strip: the run of 10.12.2026 found 0.014 at most where the model itself attaches in the strip, and up to
// 4e5 at points that attach 8 to 19 M before the end, made to solve the corrections in the strip
const STRIP_TAME = 0.02

const sources = []
let scratch = null
const thin = []
let reading = null
for (let i = 2; i < process.argv.length; i++) {
  const word = process.argv[i]
  if (word === '--scratch') scratch = path.resolve(process.argv[++i])
  else if (word === '--thin') thin.push(...process.argv[++i].split(','))
  else if (word === '--read') reading = [process.argv[++i], process.argv[++i]]
  else sources.push(word)
}
if (reading) {
  await readOut(reading[0], JSON.parse(fs.readFileSync(reading[1], 'utf8')).checks)
  process.exit(0)
}
if (!sources.length || thin.some(name => !/^(main|near)\.(q|chi1|chi2)$/.test(name)) || (thin.length && !scratch)) {
  console.error('usage: node scripts/ringdown/v5_table.mjs <v5hm_attach.json> [<more runs>...] [--scratch <folder> [--thin <main|near>.<q|chi1|chi2>,...]]\n' +
    '       node scripts/ringdown/v5_table.mjs --read <merger_phases.ts> <v5_checks.json>')
  process.exit(1)
}
if (scratch) fs.mkdirSync(scratch, { recursive: true })
const MODULE = scratch ? path.join(scratch, 'merger_phases.ts') : path.resolve(ROOT, 'src/lib/merger_phases.ts')
const CHECKS = scratch ? path.join(scratch, 'v5_checks.json') : path.resolve(here, 'v5_checks.json')
const runs = sources.map(source => {
  const run = JSON.parse(fs.readFileSync(source, 'utf8'))
  if (run.part !== 'e19') throw new Error(`${source} is not a run of v5_attach.py with the moved attachments`)
  const failed = [...run.points, ...run.checks].filter(row => !row.ok)
  if (failed.length) throw new Error(`${failed.length} points failed, the first at q ${failed[0].q}, ${failed[0].chi1}, ${failed[0].chi2}`)
  const lost = run.points.flatMap(row => row.moved.filter(entry => !entry.ok))
  if (lost.length) throw new Error(`${lost.length} moved runs failed`)
  return run
})
const [run] = runs
if (!run.near?.q) throw new Error(`${sources[0]} holds no near grid`)
// Every run's dynamics the same: solved to convergence (v5_attach.py's densify), or the model's own (--stock), whose
// steps put up to 0.39 rad of noise into (5,5) between neighbouring spins
const dynamicsOf = each => JSON.stringify(each.dynamics ?? 'stock')
const mixed = runs.find(each => dynamicsOf(each) !== dynamicsOf(run))
if (mixed) throw new Error(`the runs' dynamics differ: ${dynamicsOf(run)} and ${dynamicsOf(mixed)}`)
if (dynamicsOf(run) === '"stock"') console.warn('these runs took the model\'s dynamics as it solves them (--stock), not to convergence')
const key = (q, chi1, chi2) => `${q},${chi1},${chi2}`
const rows = new Map(runs.flatMap(each => each.points.map(row => [key(row.q, row.chi1, row.chi2), row])))
const wrap = x => x - 2 * Math.PI * Math.round(x / (2 * Math.PI))

// The fits, from merger_fits.ts bundled with blank tables in place of the ones written here
const esbuild = createRequire(createRequire(path.join(ROOT, 'package.json')).resolve('vite'))('esbuild')
const bundled = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v5-table-')), 'fits.mjs')
const blank = ['MAIN', 'NEAR'].map(name => `export const ${name}_Q = [1, 2]; export const ${name}_CHI1 = [0, 1]; export const ${name}_CHI2 = [0, 1]
export const ${name}_TABLE = '${Buffer.alloc(48).toString('base64')}'; export const ${name}_EXTENDED = 'AA=='; export const ${name}_EXTENSION = ''
export const ${name}_STRIPPED = 'AA=='; export const ${name}_STRIP = ''`).join('\n')
await esbuild.build({
  entryPoints: [path.join(ROOT, 'src/lib/merger_fits.ts')], bundle: true, format: 'esm', platform: 'node', outfile: bundled, logLevel: 'error',
  plugins: [{
    name: 'blank-table',
    setup (build) {
      build.onResolve({ filter: /merger_phases$/ }, () => ({ path: 'merger_phases', namespace: 'blank' }))
      build.onLoad({ filter: /.*/, namespace: 'blank' }, () => ({
        loader: 'ts',
        contents: `${blank}
export const NEAR_FROM = 30; export const PLUNGE_STEP = 1; export const AMPLITUDE_STEP = 0; export const SLOPE_STEP = 0
export const STRIP = [0.5, 5]; export const SPAN = 249.9; export const STEP = 8`
      }))
    }
  }]
})
const { createMergerFits, fitMerger, attachDelay } = await import(pathToFileURL(bundled).href)
const fits = createMergerFits()

const byte = (value, step, what, row) => {
  const at = Math.round(value / step)
  if (at < -128 || at > 127) throw new Error(`${what} at q ${row.q}, ${row.chi1}, ${row.chi2} is ${value}, past a byte of ${step}`)
  return at
}
const phaseByte = value => {
  const at = Math.round(wrap(value) / PHASE_STEP)
  return at === 128 ? -128 : at
}
const stepOf = values => {
  const raw = Math.max(1e-12, ...values) / 127
  const unit = 10 ** (Math.floor(Math.log10(raw)) - 1)
  return Number((Math.ceil(raw / unit) * unit).toPrecision(2))
}

// Each point of a grid: what it keeps, and the branch of the rule it attached by
let worstPi = 0
let worstPredicted = 0
const nodeOf = row => {
  const moved = Object.fromEntries(row.moved.map(entry => [entry.kind, entry]))
  // Where the model's delay is positive it stops the dynamics short of their end; its run with them whole
  // gives where it attached before the end of the whole dynamics, and the plunge to that end
  const whole = moved.whole
  const p = whole ? whole.p : row.branch.t_end - row.branch.t_predicted
  const plunge = whole ? whole.D_ext : row.branch.D_ext
  worstPi = Math.max(worstPi, Math.abs(wrap(row.attach['2,2'].rel - Math.PI)))
  // The rule, again from the plunge and the transcribed delay: the attachment's distance before the end
  const rule = Math.min(Math.max(plunge, 0), SPAN) + attachDelay(row.q, row.chi1, row.chi2)
  worstPredicted = Math.max(worstPredicted, Math.abs(rule - p))
  const deep = moved.deep.modes['5,5']
  fitMerger(row.q, row.chi1, row.chi2, fits)
  const unit = fits.nu * fits.amplitude[0]
  const strip = run.strip.map(b => moved[`strip${b}`].modes['5,5'])
  const clipped = p < 0
  const inStrip = p >= -10 && p < 0
  return {
    row, p, plunge, clipped, inStrip,
    // (5,5) where the model clips its attachment: without its corrections' strip (the run 15 M past the end),
    // which the strip's bytes give where they are kept
    phase: KEPT.map(name => name === '5,5' && clipped ? deep[0] : row.attach[name].rel),
    moved: ['deep', 'up', 'down'].map(kind => KEPT.map(name => moved[kind].modes[name][0])),
    stripPhase: strip.map(s => s[0]),
    amplitude: strip.map(s => (s[1] - deep[1]) / unit),
    slope: strip.map(s => (s[2] - deep[2]) / unit),
    // The branch of the rule it attached by: clipped or not, (5,5) in its strip or not; and its t_ISCO where the ISCO
    // is never reached (the end), reached within the fine dynamics, or held at their start
    branch: [clipped, inStrip, plunge < 0 ? 'a' : plunge <= SPAN ? 'b' : 'c'].join(),
    strips: [clipped, inStrip].join(),
    // Whether its strip's runs hold (5,5) within STRIP_TAME of (2,2) off the fits: past it the model, made to solve
    // (5,5)'s corrections a few M before the end of dynamics that run on past them, solves them wild
    tame: strip.every(s => Math.abs(s[1] - deep[1]) / unit <= STRIP_TAME)
  }
}

// A table: its grid, each point's node, and which points keep the extension and (5,5)'s strip
function tableOf (name, Q, C1, C2, kindOf, moves) {
  const at = (i, j, k) => (i * C1.length + j) * C2.length + k
  const nodes = []
  for (const q of Q) {
    for (const chi1 of C1) {
      for (const chi2 of C2) {
        const row = rows.get(key(q, chi1, chi2))
        if (!row) throw new Error(`the ${name} table's point at q ${q}, ${chi1}, ${chi2} is in no run`)
        nodes.push(nodeOf(row))
      }
    }
  }
  const within = (i, j, k, test) => {
    for (let a = Math.max(0, i - EXTENSION_REACH); a <= Math.min(Q.length - 1, i + EXTENSION_REACH); a++) {
      for (let b = Math.max(0, j - EXTENSION_REACH); b <= Math.min(C1.length - 1, j + EXTENSION_REACH); b++) {
        for (let c = Math.max(0, k - EXTENSION_REACH); c <= Math.min(C2.length - 1, k + EXTENSION_REACH); c++) {
          if (test(nodes[at(a, b, c)])) return true
        }
      }
    }
    return false
  }
  const extended = new Uint8Array(nodes.length)
  const stripped = new Uint8Array(nodes.length)
  for (let i = 0; i < Q.length; i++) {
    for (let j = 0; j < C1.length; j++) {
      for (let k = 0; k < C2.length; k++) {
        const index = at(i, j, k)
        const node = nodes[index]
        extended[index] = node.inStrip || within(i, j, k, other => kindOf(other) !== kindOf(node)) ? 1 : 0
        stripped[index] = extended[index] && node.tame && (node.inStrip || within(i, j, k, other => other.clipped)) ? 1 : 0
      }
    }
  }
  return { name, Q, C1, C2, nodes, extended, stripped, moves }
}
const near = run.near
const nearFrom = near.q[0]
// A trial's grids (--thin): every other node of an axis dropped, its ends kept
const thinned = (name, axis, nodes) => thin.includes(`${name}.${axis}`) ? nodes.filter((_, i) => i % 2 === 0 || i === nodes.length - 1) : nodes
const gridOf = (name, grid) => ['q', 'chi1', 'chi2'].map(axis => thinned(name, axis, grid[axis]))
const MAIN = tableOf('main', ...gridOf('main', run.grid), node => node.strips, false)
const NEAR = tableOf('near', ...gridOf('near', near), node => node.branch, true)
if (worstPi > 1e-9) throw new Error(`(2,2) stands ${worstPi} rad from pi`)
// The rule read from the plunge and the transcribed delay gives the model's own prediction (the delay is the
// model's to the last bits; the plunge was read off its dynamics, where the model looks for t_ISCO on a grid of
// 0.001 M)
if (worstPredicted > 0.01) throw new Error(`the rule misses the model's prediction by ${worstPredicted} M`)

// (5,5)'s amplitude and slope in its strip, as shares of (2,2)'s fitted amplitude (per M for the slope): the most
// of them where they are kept over 127, rounded up to two digits
const kept = [MAIN, NEAR].flatMap(table => table.nodes.filter((node, index) => table.stripped[index]))
const AMPLITUDE_STEP = stepOf(kept.flatMap(node => node.amplitude.map(Math.abs)))
const SLOPE_STEP = stepOf(kept.flatMap(node => node.slope.map(Math.abs)))
const inStrip = [MAIN, NEAR].flatMap(table => table.nodes.filter(node => node.inStrip))
const mostInStrip = Math.max(...inStrip.flatMap(node => node.amplitude.map(Math.abs)))
const wild = [MAIN, NEAR].flatMap(table => table.nodes.filter((node, index) => table.extended[index] && !node.tame)).length

// Each table's bytes: the phases at every point; the extension at the extended ones, in order (the plunge and the
// moved phases); (5,5)'s strip at the stripped ones, in order
const STRIP_BYTES = run.strip.length * 3
function bytesOf (table) {
  const record = 2 + (table.moves ? 3 * KEPT.length : 1)
  const count = table.extended.reduce((sum, flag) => sum + flag, 0)
  const stripCount = table.stripped.reduce((sum, flag) => sum + flag, 0)
  const core = new Int8Array(table.nodes.length * KEPT.length)
  const bits = new Uint8Array(Math.ceil(table.nodes.length / 8))
  const stripBits = new Uint8Array(Math.ceil(table.nodes.length / 8))
  const extra = new Int8Array(count * record)
  const strip = new Int8Array(stripCount * STRIP_BYTES)
  let written = 0
  let stripWritten = 0
  const writeStrip = (node, out, to) => {
    node.stripPhase.forEach(value => { out[to++] = phaseByte(value) })
    node.amplitude.forEach(value => { out[to++] = byte(value, AMPLITUDE_STEP, '(5,5)\'s amplitude in its strip', node.row) })
    node.slope.forEach(value => { out[to++] = byte(value, SLOPE_STEP, '(5,5)\'s slope in its strip', node.row) })
  }
  table.nodes.forEach((node, index) => {
    node.phase.forEach((value, n) => { core[index * KEPT.length + n] = phaseByte(value) })
    if (!table.extended[index]) return
    bits[index >> 3] |= 1 << (index & 7)
    let to = written * record
    const plunge = Math.round(node.plunge / PLUNGE_STEP)
    if (plunge < -32768 || plunge > 32767) throw new Error(`the plunge at q ${node.row.q}, ${node.row.chi1}, ${node.row.chi2} is ${node.plunge}, past 16 bits of ${PLUNGE_STEP}`)
    extra[to++] = plunge & 0xff
    extra[to++] = (plunge >> 8) & 0xff
    if (table.moves) for (const phases of node.moved) phases.forEach(value => { extra[to++] = phaseByte(value) })
    else extra[to++] = phaseByte(node.moved[0][KEPT.length - 1])
    if (table.stripped[index]) {
      stripBits[index >> 3] |= 1 << (index & 7)
      writeStrip(node, strip, stripWritten++ * STRIP_BYTES)
    }
    written++
  })
  return { core, bits, extra, stripBits, strip, count, stripCount }
}
const main = bytesOf(MAIN)
const nearBytes = bytesOf(NEAR)
const base64 = bytes => Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64')
const list = values => values.map(value => String(value)).join(', ')
const exported = (name, table, bytes) => `export const ${name}_Q = [${list(table.Q)}] as const
export const ${name}_CHI1 = [${list(table.C1)}] as const
export const ${name}_CHI2 = [${list(table.C2)}] as const
export const ${name}_TABLE = '${base64(bytes.core)}'
export const ${name}_EXTENDED = '${base64(bytes.bits)}'
export const ${name}_EXTENSION = '${base64(bytes.extra)}'
export const ${name}_STRIPPED = '${base64(bytes.stripBits)}'
export const ${name}_STRIP = '${base64(bytes.strip)}'`
fs.writeFileSync(MODULE, `// SEOBNRv5HM at each mode's t_match, written by scripts/ringdown/v5_table.mjs from the tables of v5_attach.py's
// run (${run.model}, pyseobnr ${run.pyseobnr}, Python ${run.python}, made ${run.made}; its dynamics ${run.dynamics && run.dynamics !== 'stock' ? `solved to convergence,
// steps of ${run.dynamics.step} M over the fine dynamics and ${run.dynamics.end_step} M over their last ${run.dynamics.end_span}` : 'as the model solves them'}): never edited by hand
// (merger_fits.ts reads it, attachModel). Two tables, the main one below NEAR_FROM and the near one from it on. At
// each point of a table's grid, q slowest, then the heavier's spin, then the lighter's, its TABLE: the phase of
// (2,1), (3,3), (3,2), (4,4), (4,3) and (5,5) at its t_match where the model attaches there, in the frame where
// (2,2) stands at pi at the peak of |h22|, as a signed byte of pi / 128. At the points whose bits its EXTENDED sets,
// in order, its EXTENSION: the plunge from the remnant's ISCO to the end of the dynamics, a little-endian signed
// 16-bit number of PLUNGE_STEP M; in the near table, each mode's phase with the model's attachment moved to the
// end of its dynamics (u = 0), STEP M earlier and STEP M later (2 STEP earlier where it stands less than STEP before
// the end), as signed bytes of pi / 128; in the main table, (5,5)'s at the end. At the points whose bits its
// STRIPPED sets, in order, its STRIP: (5,5) with its corrections STRIP before the end (its strip), its phase there,
// and its amplitude and slope against the fits', as signed bytes of AMPLITUDE_STEP and SLOPE_STEP of (2,2)'s fitted
// amplitude (per M for the slope). Where the model clips its attachment, (5,5)'s phase in TABLE is the one 15 M
// past the end, its corrections' strip left to STRIP. All in base64. SPAN is the
// stretch of the model's fine dynamics it looks for its t_ISCO in (step_back = 250 M, on a grid of 0.1 M).
// Past q 100 the model runs where its authors' checks do not: pyseobnr's sanity checks run to q 100 and
// spin 0.998 (auxiliary/sanity_checks/battery_of_tests.py).
export const NEAR_FROM = ${nearFrom}
export const SPAN = ${SPAN}
export const STEP = ${run.step}
export const STRIP = [${list(run.strip)}] as const
export const PLUNGE_STEP = ${PLUNGE_STEP}
export const AMPLITUDE_STEP = ${AMPLITUDE_STEP}
export const SLOPE_STEP = ${SLOPE_STEP}
${exported('MAIN', MAIN, main)}
${exported('NEAR', NEAR, nearBytes)}
`)

// The check points: every one of the run's. A law held at a few of them hides what the rest find (the run of
// 10.12.2026: at E12's 324, (4,3) missed by 0.054 rad and the place by 0.062 M; at all 2324, by 0.100 and 0.305)
// A trial's (--thin) are the points its grids dropped, where the table is read back
const droppedOf = (name, grid, read) => {
  const kept = gridOf(name, grid)
  const points = []
  for (const q of grid.q) {
    for (const chi1 of grid.chi1) {
      for (const chi2 of grid.chi2) {
        const at = [q, chi1, chi2]
        if (read(q) && at.some((value, axis) => !kept[axis].includes(value))) points.push(rows.get(key(q, chi1, chi2)))
      }
    }
  }
  return points
}
const chosen = thin.length ? [...droppedOf('main', run.grid, q => q < nearFrom), ...droppedOf('near', near, () => true)] : run.checks
const unchecked = (nodes, values) => nodes.slice(1).map((top, at) => [nodes[at], top]).filter(([low, top]) => !values.some(value => value > low && value < top))
for (const [table, read] of [[MAIN, row => row.q < nearFrom], [NEAR, row => row.q >= nearFrom]]) {
  for (const [axis, nodes] of [['q', table.Q], ['chi1', table.C1], ['chi2', table.C2]]) {
    const empty = unchecked(nodes, chosen.filter(read).map(row => row[axis])).filter(([low]) => axis !== 'q' || table === NEAR || low < nearFrom)
    if (empty.length && !thin.length) throw new Error(`no check point in the ${table.name} table's step of ${axis} from ${empty[0][0]} to ${empty[0][1]}`)
  }
}
const round = value => Number(value.toPrecision(DIGITS))
// The turn about the orbit's axis from the model's frame to the scene's, in which mode m gains m turn: rel - phase
// for (2,1), the same for every mode
let worstTurn = 0
const checks = chosen.map((row, index) => {
  const turn = wrap(row.attach['2,1'].rel - row.attach['2,1'].phase)
  MODES.forEach(name => {
    const m = Number(name.split(',')[1])
    worstTurn = Math.max(worstTurn, Math.abs(wrap(row.attach[name].rel - row.attach[name].phase - m * turn)))
  })
  const point = {
    q: row.q, chi1: row.chi1, chi2: row.chi2, finalMass: round(row.final_mass), finalSpin: round(row.final_spin),
    turn: round(turn), rel: MODES.map(name => round(row.attach[name].rel)), amp: MODES.map(name => round(row.attach[name].amp))
  }
  // How far before the end of its dynamics the model's prediction of the attachment stood, where its delay is
  // negative and its dynamics run whole (where it is positive it stops them short of the end the table counts from)
  if (row.branch.NR_deltaT < 0) point.before = round(row.branch.t_end - row.branch.t_predicted)
  if (index < SAMPLED && row.ringdown) {
    point.ringdown = MODES.map(name => row.ringdown[name].map(sample => sample.map(round)))
  }
  return point
})
// The table keeps ten digits: m times the turn misses by some 1e-9
if (worstTurn > 1e-7) throw new Error(`the modes turn apart from the frame by ${worstTurn} rad`)
fs.writeFileSync(CHECKS, JSON.stringify({
  model: run.model, pyseobnr: run.pyseobnr, made: run.made, dynamics: run.dynamics ?? 'stock',
  about: 'Check points between the grids of merger_phases.ts, from v5_attach.py\'s run: each mode\'s phase against ' +
    '(2,2) (rel) and |h_lm| (amp) at its t_match, in merger_fits.ts\'s order of modes; the remnant the model takes; ' +
    'how far before the end of the dynamics the model predicted the attachment (before), where they run whole; ' +
    'and at the first points the model\'s whole modes, [t - t_attach, Re h, Im h] in M and r h / M, in the frame of ' +
    'its own orbit, not turned to the frame where (2,2) stands at pi',
  modes: MODES, checks
}) + '\n')
const size = bytes => Object.values(bytes).filter(value => ArrayBuffer.isView(value)).reduce((sum, value) => sum + value.byteLength, 0)
const kb = bytes => (bytes / 1024).toFixed(1)
console.log(`wrote ${path.relative(process.cwd(), MODULE)}: the main table ${MAIN.nodes.length} points, ${main.count} extended, ${kb(size(main))} KB; ` +
  `the near one ${NEAR.nodes.length} points, ${nearBytes.count} extended, ${nearBytes.stripCount} with (5,5)'s strip, ${kb(size(nearBytes))} KB; ` +
  `${kb(size(main) + size(nearBytes))} KB in all, ${kb(fs.statSync(MODULE).size)} KB of file`)
console.log(`(5,5) in its strip: AMPLITUDE_STEP ${AMPLITUDE_STEP}, SLOPE_STEP ${SLOPE_STEP}; at most ${mostInStrip.toFixed(4)} of (2,2) off the fits where the model attaches in it, ${wild} extended points past ${STRIP_TAME} keep no strip`)
console.log(`the rule from the plunge and the transcribed delay misses the model's prediction by ${worstPredicted.toExponential(1)} M at most`)
console.log(`${path.relative(process.cwd(), CHECKS)}: ${checks.length} check points, ${SAMPLED} with the whole modes`)

await readOut(MODULE, checks)

// What tables leave at check points, read through the scene's own attachModel and attachPlace (merger_fits.ts bundled
// with them), as scripts/laws/merger.mjs reads them: each mode's largest miss where it holds a tenth of its largest,
// the most strain a miss leaves against (2,2)'s, and the attachment's place against the model's from NEAR_FROM to 150
// and from 150. A trial's tables are judged by these, never by a copy of the reading
async function readOut (module, checks) {
  const nearFrom = Number(/export const NEAR_FROM = ([\d.]+)/.exec(fs.readFileSync(module, 'utf8'))[1])
  const esbuild = createRequire(createRequire(path.join(ROOT, 'package.json')).resolve('vite'))('esbuild')
  const read = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v5-read-')), 'read.mjs')
  await esbuild.build({
    entryPoints: [path.join(ROOT, 'src/lib/merger_fits.ts')], bundle: true, format: 'esm', platform: 'node', outfile: read, logLevel: 'error',
    plugins: [{ name: 'written-table', setup (build) { build.onResolve({ filter: /merger_phases$/ }, () => ({ path: path.resolve(module) })) } }]
  })
  const scene = await import(pathToFileURL(read).href)
  const sceneFits = scene.createMergerFits()
  const wrapped = x => x - 2 * Math.PI * Math.round(x / (2 * Math.PI))
  const names = ['2,2', '2,1', '3,3', '3,2', '4,4', '4,3', '5,5']
  const largest = new Float64Array(names.length)
  for (const point of checks) names.forEach((_, mode) => { largest[mode] = Math.max(largest[mode], point.amp[mode] / point.amp[0]) })
  const misses = names.map(() => ({ miss: 0, missAt: null, strain: 0, strainAt: null }))
  for (const point of checks) {
    scene.fitMerger(point.q, point.chi1, point.chi2, sceneFits)
    for (let mode = 1; mode < names.length; mode++) {
      const off = Math.abs(wrapped(sceneFits.phase[mode] - point.rel[mode]))
      const share = point.amp[mode] / point.amp[0]
      const strain = 2 * share * Math.sin(off / 2)
      const entry = misses[mode]
      if (strain > entry.strain) Object.assign(entry, { strain, strainAt: point })
      if (share >= 0.1 * largest[mode] && off > entry.miss) Object.assign(entry, { miss: off, missAt: point })
    }
  }
  const at = point => point ? `q ${point.q}, ${point.chi1}, ${point.chi2}` : 'nowhere'
  for (let mode = 1; mode < names.length; mode++) {
    const entry = misses[mode]
    console.log(`(${names[mode]}): misses the model by ${entry.miss.toFixed(3)} rad at most where it holds a tenth of its largest (${at(entry.missAt)}); ` +
      `leaves ${entry.strain.toFixed(4)} of (2,2)'s strain at most (${at(entry.strainAt)})`)
  }
  for (const [from, to] of [[nearFrom, 150], [150, Infinity]]) {
    let worst = 0
    let where = null
    let counted = 0
    for (const point of checks) {
      if (point.before === undefined || point.q < from || point.q >= to) continue
      const place = scene.attachPlace(point.q, point.chi1, point.chi2)
      if (Number.isNaN(place)) continue
      counted++
      if (Math.abs(place - point.before) > worst) {
        worst = Math.abs(place - point.before)
        where = point
      }
    }
    console.log(`the place from q ${from} to ${to}: misses the model's by ${worst.toFixed(3)} M at most (${at(where)}), at ${counted} check points where the rule is read`)
  }
}
