#!/usr/bin/env node
// Writes the scene's table of SEOBNRv5HM's phases at the merger (src/lib/merger_phases.ts) and the points the
// laws hold the merger's ringing against (scripts/ringdown/v5_checks.json) from the table v5_attach.py writes
// on a Linux machine with pyseobnr (some 6 MB, kept outside the repository):
//
//   node scripts/ringdown/v5_table.mjs <v5hm_attach.json>
//
// What the scene reads: at each point of the grid (q, then the heavier's spin, then the lighter's), the phase
// of (2,1), (3,3), (3,2), (4,4), (4,3) and (5,5) at its t_match in the frame where (2,2) stands at pi at the
// peak, rel, as a signed byte of pi / 128: half a step, 0.012 rad, is a tenth of what the cubic between the
// points misses at most (merger_fits.ts). What the laws read: at the check points between the grid's, each
// mode's rel and amplitude at its t_match, the remnant the model takes, and the model's whole modes at times
// from the peak (scripts/laws/merger.mjs).

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const MODULE = path.resolve(here, '../../src/lib/merger_phases.ts')
const CHECKS = path.resolve(here, 'v5_checks.json')
// The modes of the table, in merger_fits.ts's order; (2,2) stands at pi and is not kept
const MODES = ['2,2', '2,1', '3,3', '3,2', '4,4', '4,3', '5,5']
// The check points whose whole modes the laws read: the first of them, in the run's fixed order
const SAMPLED = 40
// Significant digits the checks keep: the laws hold the model to some 1e-4 at most
const DIGITS = 7

const source = process.argv[2]
if (!source) {
  console.error('usage: node scripts/ringdown/v5_table.mjs <v5hm_attach.json>')
  process.exit(1)
}
const table = JSON.parse(fs.readFileSync(source, 'utf8'))
const { q: Q, chi1: C1, chi2: C2 } = table.grid
if (C1.join() !== C2.join()) throw new Error('the two spins stand on different grids')
const wrap = x => x - 2 * Math.PI * Math.round(x / (2 * Math.PI))
const failed = [...table.points, ...table.checks].filter(row => !row.ok)
if (failed.length) throw new Error(`${failed.length} points failed, the first at q ${failed[0].q}, ${failed[0].chi1}, ${failed[0].chi2}`)
if (table.points.length !== Q.length * C1.length * C2.length) throw new Error('the grid is not whole')

// The phases as signed bytes, q slowest, then chi1, then chi2, six modes a point
const bytes = new Int8Array(table.points.length * (MODES.length - 1))
let worstPi = 0
for (const row of table.points) {
  const at = (Q.indexOf(row.q) * C1.length + C1.indexOf(row.chi1)) * C2.length + C2.indexOf(row.chi2)
  worstPi = Math.max(worstPi, Math.abs(wrap(row.attach['2,2'].rel - Math.PI)))
  MODES.slice(1).forEach((key, n) => {
    const step = Math.round(wrap(row.attach[key].rel) * 128 / Math.PI)
    bytes[at * (MODES.length - 1) + n] = step === 128 ? -128 : step
  })
}
if (worstPi > 1e-9) throw new Error(`(2,2) stands ${worstPi} rad from pi`)
const base64 = Buffer.from(bytes.buffer).toString('base64')
const list = values => values.map(value => String(value)).join(', ')
// Where the grid reaches against what the model's authors checked it to (pyseobnr's sanity checks,
// auxiliary/sanity_checks/battery_of_tests.py: q to 100, spins to 0.998) and against the scene's reach (q to
// 1100, spins to 0.998), which the waiting law of scripts/laws/merger.mjs holds
const TESTED_Q = 100
const topQ = Q[Q.length - 1]
const topSpin = Math.max(-C1[0], C1[C1.length - 1])
const reach = topQ > TESTED_Q
  ? `// Past q ${TESTED_Q} the model runs where its authors' checks do not: pyseobnr's sanity checks run to q ${TESTED_Q} and
// spin 0.998 (auxiliary/sanity_checks/battery_of_tests.py).`
  : `// The grid ends at q ${topQ} and spins of ${topSpin}, short of the scene's q 1100 and spins of 0.998: past its
// ends merger_fits.ts holds its last point, waiting for the run E12 of docs/physics_plan.md names.`
fs.writeFileSync(MODULE, `// SEOBNRv5HM's phase of each mode at its t_match against (2,2)'s, written by scripts/ringdown/v5_table.mjs from
// the table of v5_attach.py's run (${table.model}, pyseobnr ${table.pyseobnr}, Python ${table.python}, made ${table.made}):
// never edited by hand (merger_fits.ts reads it). At each point of the grid, q slowest, then the heavier's spin,
// then the lighter's: the phase of (2,1), (3,3), (3,2), (4,4), (4,3) and (5,5) at its t_match in the frame
// where (2,2) stands at pi at the peak of |h22|, as a signed byte of pi / 128, in base64.
${reach}
export const PHASE_Q = [${list(Q)}] as const
export const PHASE_SPIN = [${list(C1)}] as const
export const PHASE_TABLE = '${base64}'
`)

// The check points
const round = value => Number(value.toPrecision(DIGITS))
// The turn about the orbit's axis from the model's frame to the scene's, in which mode m gains m turn: rel - phase
// for (2,1), the same for every mode
let worstTurn = 0
const checks = table.checks.map((row, index) => {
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
  model: table.model, pyseobnr: table.pyseobnr, made: table.made,
  about: 'Check points between the grid of merger_phases.ts, from v5_attach.py: each mode\'s phase against (2,2) ' +
    '(rel) and |h_lm| (amp) at its t_match, in merger_fits.ts\'s order of modes; the remnant the model takes; and ' +
    'at the first points the model\'s whole modes, [t - t_attach, Re h, Im h] in M and r h / M, in the frame of ' +
    'its own orbit, not turned to the frame where (2,2) stands at pi',
  modes: MODES, checks
}) + '\n')
console.log(`wrote ${path.relative(process.cwd(), MODULE)}: ${table.points.length} points, ${(base64.length / 1024).toFixed(1)} KB of base64; ` +
  `${path.relative(process.cwd(), CHECKS)}: ${checks.length} check points, ${SAMPLED} with the whole modes`)
