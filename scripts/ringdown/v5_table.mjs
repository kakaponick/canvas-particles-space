#!/usr/bin/env node
// Writes the scene's tables of SEOBNRv5HM at the merger (src/lib/merger_phases.ts) and the points the laws hold
// the merger's ringing against (scripts/ringdown/v5_checks.json) from the tables v5_attach.py writes on a Linux
// machine with pyseobnr (some 40 MB each, kept outside the repository): the main run's, and the near run's
// (v5_attach.py --near), which the scene reads from its first q on:
//
//   node scripts/ringdown/v5_table.mjs <v5hm_attach.json> <v5hm_near.json> [<v5hm_fill.json>]
//
// The third, a run of v5_attach.py --fill, brings check points to the main table's steps below the near one
// that the main run's leave empty.
//
// What the scene reads: at each point of a grid (q, then the heavier's spin, then the lighter's), the phase of
// (2,1), (3,3), (3,2), (4,4), (4,3) and (5,5) at its t_match in the frame where (2,2) stands at pi at the peak,
// rel, as a signed byte of pi / 128 (half a step, 0.012 rad, against the 0.08 the cubic between the points may
// miss by); and (5,5)'s amplitude and its slope at its t_match against the fits' (the model rings from its
// inspiral's, which its NQC corrections hold to the fits for every mode but (5,5) where it attaches at the end
// of its dynamics), as signed bytes of AMPLITUDE_STEP and SLOPE_STEP of (2,2)'s fitted amplitude. The main
// table keeps its q up to the first past the near table's start, where its cubic reads its last step. What the
// laws read: at the check points of both runs, each mode's rel and amplitude at its t_match, the remnant the
// model takes, and at the first of them the model's whole modes at times from the peak (scripts/laws/merger.mjs).
// A grid's steps are sized before a run, by check points where the table will be read, over the scene's whole
// range: drop every other node of the last run and read the dropped points back by the cubic (minutes, no pod).
// The 0.08 rad above was measured at q 1 to 30 alone; past q 100 the model attaches by another rule (branch in
// v5_attach.py), which puts kinks in every phase, and (2,1) missed by 0.108.

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import os from 'node:os'

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, '../..')
const MODULE = path.resolve(ROOT, 'src/lib/merger_phases.ts')
const CHECKS = path.resolve(here, 'v5_checks.json')
// The modes of the table, in merger_fits.ts's order; (2,2) stands at pi and is not kept
const MODES = ['2,2', '2,1', '3,3', '3,2', '4,4', '4,3', '5,5']
// (5,5)'s amplitude and slope against the fits', a step of a byte, as shares of (2,2)'s fitted amplitude (per M
// for the slope): the run of 10.12.2026 found them from -0.0126 to 0 and from -0.00117 to 0.00037, a byte
// holding +-0.016 and +-0.0016, to 6e-5 and 6e-6
const AMPLITUDE_STEP = 1 / 8000
const SLOPE_STEP = 1 / 80000
// The check points whose whole modes the laws read: the first of them, in the run's fixed order
const SAMPLED = 40
// Significant digits the checks keep: the laws hold the model to some 1e-4 at most
const DIGITS = 7

const [mainSource, nearSource, fillSource] = process.argv.slice(2)
if (!mainSource || !nearSource) {
  console.error('usage: node scripts/ringdown/v5_table.mjs <v5hm_attach.json> <v5hm_near.json>')
  process.exit(1)
}
const main = JSON.parse(fs.readFileSync(mainSource, 'utf8'))
const near = JSON.parse(fs.readFileSync(nearSource, 'utf8'))
if (near.part !== 'near') throw new Error(`${nearSource} is not a near run (v5_attach.py --near)`)
const fill = fillSource ? JSON.parse(fs.readFileSync(fillSource, 'utf8')) : { checks: [], points: [], grid: { q: [], chi1: [], chi2: [] } }
if (fillSource && fill.part !== 'fill') throw new Error(`${fillSource} is not a fill run (v5_attach.py --fill)`)
if (main.grid.chi2.join() !== near.grid.chi2.join()) throw new Error('the two runs stand on different grids of the lighter\'s spin')
const wrap = x => x - 2 * Math.PI * Math.round(x / (2 * Math.PI))
for (const run of [main, near, fill]) {
  const failed = [...run.points, ...run.checks].filter(row => !row.ok)
  if (failed.length) throw new Error(`${failed.length} points failed, the first at q ${failed[0].q}, ${failed[0].chi1}, ${failed[0].chi2}`)
  const { q, chi1, chi2 } = run.grid
  if (run.points.length !== q.length * chi1.length * chi2.length) throw new Error('a grid is not whole')
}

// The fits, from merger_fits.ts bundled with a blank table in place of the one written here
const esbuild = createRequire(createRequire(path.join(ROOT, 'package.json')).resolve('vite'))('esbuild')
const bundled = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v5-table-')), 'fits.mjs')
await esbuild.build({
  entryPoints: [path.join(ROOT, 'src/lib/merger_fits.ts')], bundle: true, format: 'esm', platform: 'node', outfile: bundled, logLevel: 'error',
  plugins: [{
    name: 'blank-table',
    setup (build) {
      build.onResolve({ filter: /merger_phases$/ }, () => ({ path: 'merger_phases', namespace: 'blank' }))
      build.onLoad({ filter: /.*/, namespace: 'blank' }, () => ({
        loader: 'ts',
        contents: `export const PHASE_Q = [1, 2]; export const PHASE_CHI1 = [0, 1]; export const PHASE_CHI2 = [0, 1]
export const NEAR_Q = [1, 2]; export const NEAR_CHI1 = [0, 1]; export const AMPLITUDE_STEP = 0; export const SLOPE_STEP = 0
export const PHASE_TABLE = '${Buffer.alloc(8 * 8).toString('base64')}'; export const NEAR_TABLE = PHASE_TABLE`
      }))
    }
  }]
})
const { createMergerFits, fitMerger } = await import(pathToFileURL(bundled).href)
const fits = createMergerFits()

// A grid as signed bytes, q slowest, then chi1, then chi2, eight a point, its q cut to `qs`
const BYTES = MODES.length - 1 + 2
let worstPi = 0
const steps = (value, step, what, row) => {
  const at = Math.round(value / step)
  if (at < -128 || at > 127) throw new Error(`${what} at q ${row.q}, ${row.chi1}, ${row.chi2} is ${value}, past a byte of ${step}`)
  return at
}
function tableOf (run, qs) {
  const { chi1: C1, chi2: C2 } = run.grid
  const bytes = new Int8Array(qs.length * C1.length * C2.length * BYTES)
  for (const row of run.points) {
    const x = qs.indexOf(row.q)
    if (x < 0) continue
    const at = ((x * C1.length + C1.indexOf(row.chi1)) * C2.length + C2.indexOf(row.chi2)) * BYTES
    worstPi = Math.max(worstPi, Math.abs(wrap(row.attach['2,2'].rel - Math.PI)))
    MODES.slice(1).forEach((key, n) => {
      const step = Math.round(wrap(row.attach[key].rel) * 128 / Math.PI)
      bytes[at + n] = step === 128 ? -128 : step
    })
    fitMerger(row.q, row.chi1, row.chi2, fits)
    const unit = fits.amplitude[0]
    bytes[at + MODES.length - 1] = steps((row.attach['5,5'].amp / fits.nu - fits.amplitude[6]) / unit, AMPLITUDE_STEP, '(5,5)\'s amplitude against the fit', row)
    bytes[at + MODES.length] = steps((row.attach['5,5'].damp / fits.nu - fits.slope[6]) / unit, SLOPE_STEP, '(5,5)\'s slope against the fit', row)
  }
  return Buffer.from(bytes.buffer).toString('base64')
}
const nearQ = near.grid.q
const keep = main.grid.q.findIndex(q => q > nearQ[0])
const mainQ = main.grid.q.slice(0, keep + 1)
const mainBase64 = tableOf(main, mainQ)
const nearBase64 = tableOf(near, nearQ)
if (worstPi > 1e-9) throw new Error(`(2,2) stands ${worstPi} rad from pi`)
const list = values => values.map(value => String(value)).join(', ')
const made = run => `${run.model}, pyseobnr ${run.pyseobnr}, Python ${run.python}, made ${run.made}`
fs.writeFileSync(MODULE, `// SEOBNRv5HM at each mode's t_match, written by scripts/ringdown/v5_table.mjs from the tables of v5_attach.py's
// runs (the main one: ${made(main)}; the near one:
// ${made(near)}): never edited by hand (merger_fits.ts reads it). At each point of a
// grid, q slowest, then the heavier's spin, then the lighter's: the phase of (2,1), (3,3), (3,2), (4,4), (4,3)
// and (5,5) at its t_match in the frame where (2,2) stands at pi at the peak of |h22|, as a signed byte of
// pi / 128; then (5,5)'s amplitude and slope at its t_match against the fits', as signed bytes of
// AMPLITUDE_STEP and SLOPE_STEP of (2,2)'s fitted amplitude (per M for the slope); in base64. The main table is
// read below NEAR_Q[0], the near one, finer, from it on; both on the lighter's spins PHASE_CHI2.
// Past q 100 the model runs where its authors' checks do not: pyseobnr's sanity checks run to q 100 and
// spin 0.998 (auxiliary/sanity_checks/battery_of_tests.py).
export const AMPLITUDE_STEP = ${AMPLITUDE_STEP}
export const SLOPE_STEP = ${SLOPE_STEP}
export const PHASE_Q = [${list(mainQ)}] as const
export const PHASE_CHI1 = [${list(main.grid.chi1)}] as const
export const PHASE_CHI2 = [${list(main.grid.chi2)}] as const
export const PHASE_TABLE = '${mainBase64}'
export const NEAR_Q = [${list(nearQ)}] as const
export const NEAR_CHI1 = [${list(near.grid.chi1)}] as const
export const NEAR_TABLE = '${nearBase64}'
`)

// The check points
const round = value => Number(value.toPrecision(DIGITS))
// The turn about the orbit's axis from the model's frame to the scene's, in which mode m gains m turn: rel - phase
// for (2,1), the same for every mode
let worstTurn = 0
const checks = [...main.checks, ...near.checks, ...fill.checks].map((row, index) => {
  const turn = wrap(row.attach['2,1'].rel - row.attach['2,1'].phase)
  MODES.forEach(key => {
    const m = Number(key.split(',')[1])
    worstTurn = Math.max(worstTurn, Math.abs(wrap(row.attach[key].rel - row.attach[key].phase - m * turn)))
  })
  const point = {
    q: row.q, chi1: row.chi1, chi2: row.chi2, finalMass: round(row.final_mass), finalSpin: round(row.final_spin),
    turn: round(turn), rel: MODES.map(key => round(row.attach[key].rel)), amp: MODES.map(key => round(row.attach[key].amp))
  }
  if (index < SAMPLED) {
    point.ringdown = MODES.map(key => row.ringdown[key].map(sample => sample.map(round)))
  }
  return point
})
// The table keeps ten digits: m times the turn misses by some 1e-9
if (worstTurn > 1e-7) throw new Error(`the modes turn apart from the frame by ${worstTurn} rad`)
fs.writeFileSync(CHECKS, JSON.stringify({
  model: main.model, pyseobnr: main.pyseobnr, made: main.made, near: near.made,
  about: 'Check points between the grids of merger_phases.ts, from v5_attach.py\'s main run and its near run: each ' +
    'mode\'s phase against (2,2) (rel) and |h_lm| (amp) at its t_match, in merger_fits.ts\'s order of modes; the ' +
    'remnant the model takes; and at the first points the model\'s whole modes, [t - t_attach, Re h, Im h] in M and ' +
    'r h / M, in the frame of its own orbit, not turned to the frame where (2,2) stands at pi',
  modes: MODES, checks
}) + '\n')
const kb = text => (text.length / 1024).toFixed(1)
console.log(`wrote ${path.relative(process.cwd(), MODULE)}: the main table ${mainQ.length * main.grid.chi1.length * main.grid.chi2.length} points, ` +
  `${kb(mainBase64)} KB of base64, the near one ${near.points.length} points, ${kb(nearBase64)} KB; ` +
  `${path.relative(process.cwd(), CHECKS)}: ${checks.length} check points, ${SAMPLED} with the whole modes`)
