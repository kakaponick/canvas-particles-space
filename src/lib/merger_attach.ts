// Each mode's phase at a merger's t_match, read from the tables of SEOBNRv5HM's own run (merger_phases.ts), and
// where the model attaches its ringing (attachModel, attachPlace). With its tables a chunk of its own, 292 KB:
// the page fetches it the first time a second hole is shown, and a film's render before the first frame of a film
// that ever has one, and each hands it to the scene (scene.setMergerPhases, merger_load.ts), as a planet's map is.
// The scene reads no network and its first script carries none of it; fitMerger (merger_fits.ts) reads it through
// what it is handed, and says what a merger rings with before it comes.

import { EARLY_55, MERGER_MODES, MODE_22, MODE_55, amplitudesAt, attachDelay, type MergerFits } from './merger_fits'
import {
  AMPLITUDE_STEP, C_P_STEP, C_R_STEP, CROSSING, G_SCALE, K_FROM, K_STEP, MAIN_CHI1, MAIN_CHI2, MAIN_EXTENDED, MAIN_EXTENSION, MAIN_Q, MAIN_STRIP,
  MAIN_STRIPPED, MAIN_TABLE, NEAR_CHI1, NEAR_CHI2, NEAR_EXTENDED, NEAR_EXTENSION, NEAR_FROM, NEAR_Q, NEAR_STRIP,
  NEAR_STRIPPED, NEAR_TABLE, PLUNGE_STEP, SLOPE_STEP, SPAN, STEP, STRIP, SWITCH, SWITCHED, T_B_STEP
} from './merger_phases'

// The tables of the model's run (merger_phases.ts gives the bytes), the main one below NEAR_FROM and the near one
// from it on: at each point, q slowest, then chi1, then chi2, the phase of each mode but (2,2) where the model
// attaches there, as a signed byte of pi / 128; at the points its EXTENDED names, in its EXTENSION, the plunge D,
// 16 bits of PLUNGE_STEP, then in the near table each mode's phase attached at the end, STEP M earlier and STEP
// later, and in the main one (5,5)'s at the end; at the points its STRIPPED names, in its STRIP, (5,5) in its
// strip; ln q and the spins the coordinates the cubic runs in
const KEPT = MERGER_MODES - 1
const STRIP_BYTES = STRIP.length * 3
const decode = (text: string) => Int8Array.from(atob(text), c => (c.charCodeAt(0) << 24) >> 24)

interface PhaseTable {
  q: readonly number[]
  logQ: number[]
  chi1: readonly number[]
  chi2: readonly number[]
  core: Int8Array
  extension: Int8Array
  // Each point's place in the extension, or -1 where it keeps none
  extended: Int32Array
  // Where each point's (5,5) in its strip stands in `strip`, or -1
  strip: Int8Array
  stripAt: Int32Array
  // Whether the table's points keep their phases at the end, STEP later and STEP earlier (the near one), or
  // (5,5)'s alone (the main one)
  moves: boolean
  // Each point's place in SWITCH, or -1 (the main table's all -1)
  switchAt: Int32Array
}

// Each point's place among the records of `size` bytes kept at the points `bits` sets, or -1
function placesOf (bits: string, count: number, size: number) {
  const set = Uint8Array.from(atob(bits), c => c.charCodeAt(0))
  const at = new Int32Array(count).fill(-1)
  let next = 0
  for (let index = 0; index < count; index++) if (set[index >> 3] & (1 << (index & 7))) at[index] = size * next++
  return at
}

function phaseTable (q: readonly number[], chi1: readonly number[], chi2: readonly number[], table: string, bits: string,
  extension: string, stripped: string, strip: string, moves: boolean): PhaseTable {
  const count = q.length * chi1.length * chi2.length
  return {
    q, logQ: q.map(Math.log), chi1, chi2, core: decode(table), moves,
    extension: decode(extension), extended: placesOf(bits, count, moves ? 2 + 3 * KEPT : 3),
    strip: decode(strip), stripAt: placesOf(stripped, count, STRIP_BYTES),
    switchAt: moves ? placesOf(SWITCHED, count, SWITCH_BYTES) : new Int32Array(count).fill(-1)
  }
}
// The near table's switch, at the points SWITCHED sets: where the model's dynamics would end by each stop that ends
// them there, from the orbital frequency's peak t_omega (merger_phases.ts)
const SWITCH_BYTES = 6
const SWITCHES = decode(SWITCH)
const MAIN = phaseTable(MAIN_Q, MAIN_CHI1, MAIN_CHI2, MAIN_TABLE, MAIN_EXTENDED, MAIN_EXTENSION, MAIN_STRIPPED, MAIN_STRIP, false)
const NEAR = phaseTable(NEAR_Q, NEAR_CHI1, NEAR_CHI2, NEAR_TABLE, NEAR_EXTENDED, NEAR_EXTENSION, NEAR_STRIPPED, NEAR_STRIP, true)
// A point's switch, at its place in SWITCHES, from t_omega in M: dp_r/dt about its most, F ~ g_b - (t - t_b)^2 / K^2,
// its time t_b, its height g_b and its width K, or at a crossing point the least itself; and the least radius's time
const switchCrossing = (at: number) => (SWITCHES[at] & 0xff) === CROSSING
const switchTop = (at: number) => -(SWITCHES[at] & 0xff) * T_B_STEP
const switchHeight = (at: number) => {
  const g = (SWITCHES[at + 1] & 0xff) | (SWITCHES[at + 2] << 8)
  return Math.sign(g) * (g / 32767) ** 2 * G_SCALE
}
const switchWidth = (at: number) => Math.exp(K_FROM + ((SWITCHES[at + 3] & 0xff) | ((SWITCHES[at + 4] & 0xff) << 8)) * K_STEP)
const switchRadius = (at: number) => SWITCHES[at + 5] * C_R_STEP
const switchCrossed = (at: number) => ((SWITCHES[at + 3] & 0xff) | (SWITCHES[at + 4] << 8)) * C_P_STEP
// The radial momentum's least, F's first root, where g_b > 0; where it is not, t_b, where the least first appears
// as g_b passes 0: the end of the dynamics by that stop. The least moves as a root of g_b there (q 46.8, 0.9956,
// -0.227: from 1.7 M before t_omega to 2.8 at q 47.0 and 5.1 at q 49), which no cubic follows, while t_b, g_b and K
// are smooth, so the query's is read from theirs (E20's runs of 10.12.2026: at q 50.3 the end read from the cubic of
// the points' leasts missed the model's by 1.0 M, (4,3)'s phase by 0.19 rad)
const leastOf = (top: number, height: number, width: number) => height > 0 ? top - Math.sqrt(height) * width : top
// Where the least comes in through t_omega instead, dp_r/dt rising on steeply through the peak (q 44.5, 0.471, 0.38:
// no top of it within SWITCH_SPAN, its least after t_omega where the frequency's peak comes first), the least moves
// smoothly itself, and a point there keeps it (CROSSING); a query reads the least by the cubic of the points' leasts
// wherever one of them crosses
const pointLeast = (at: number) => switchCrossing(at) ? switchCrossed(at) : leastOf(switchTop(at), switchHeight(at), switchWidth(at))
// Where the dynamics end, from t_omega: the first of its peak, the radial momentum's least where it comes, and the
// least radius
const endOf = (least: number, radius: number, height: number) => Math.min(0, height > 0 ? least : Infinity, radius)
// From this q on a near point is moved to the query's own u, not to where it would attach by the query's branch:
// there the end of the dynamics is the peak of the orbital frequency, smooth in q and the spins, so u is; below it
// the end jumps between the dynamics' stop conditions as q and the spins change (5.5 M at q 1.43), while the plunge
// from the ISCO and the delay do not, and a point taken to the query's branch with its own plunge lands where the
// model would attach it (the run of 10.12.2026: (4,3) missed by 0.21 rad at q 50 moved to u, 0.05 by the branch,
// and the other way past q 150)
const U_FROM = 150
// A point's phase in u is read through its runs no nearer each other than GAP (but its own and the one at the end),
// the run at the end only where its own stands END_GAP or more before it: the phases are a byte of pi / 128, and a
// polynomial through two runs 0.03 M apart turns its rounding into 0.4 rad a M (E20's tables: (3,3) missed by 0.50
// rad at q 293, where a point weighing 0.57 attaches 0.03 M before the end; 0.059 with END_GAP). It runs through
// the three runs nearest where the point is taken: within a M or two of the end every mode bends fast ((4,4) from
// -0.87 rad a M before it to +1.90 at it, at q 214, 0.625, 0), which a cubic through the run at the end carries 15 M
// away ((4,4) missed by 0.085 rad at q 227; 0.068 through the nearest three)
const GAP = 4
const END_GAP = 1

// Scratch, laid once: each coordinate's four points and their weights, a point's amplitudes, the sums, the table
// the last query read and whether it reads the rule, and a point's runs in u
const qAt = new Int32Array(4)
const qWeight = new Float64Array(4)
const aAt = new Int32Array(4)
const aWeight = new Float64Array(4)
const bAt = new Int32Array(4)
const bWeight = new Float64Array(4)
const pointAmplitude = new Float64Array(MERGER_MODES)
const sumRe = new Float64Array(MERGER_MODES)
const sumIm = new Float64Array(MERGER_MODES)
// The query's place: its table, its plunge, and where every point the cubic reads keeps its switch, the stop its
// dynamics end by (0 the frequency's peak, 1 the radial momentum's least, 2 the least radius) and that end from t_omega
const placed = { table: MAIN, plunge: 0, switching: false, stop: 0, end: 0 }
const sampleU = new Float64Array(4)
const samplePhase = new Float64Array(4)

// The cubic between the points `nodes` (rising, unevenly spaced) at x, held at the ends: Hermite's, with each
// point's slope from its neighbours (Catmull and Rom's on even spacing), as weights on four points
function cubicWeights (nodes: readonly number[], x: number, at: Int32Array, weight: Float64Array) {
  const last = nodes.length - 1
  const v = Math.min(Math.max(x, nodes[0]), nodes[last])
  let i = 0
  while (i < last - 1 && v > nodes[i + 1]) i++
  const h = nodes[i + 1] - nodes[i]
  const f = (v - nodes[i]) / h
  const f2 = f * f
  const f3 = f2 * f
  const before = Math.max(i - 1, 0)
  const after = Math.min(i + 2, last)
  // The slopes at i and i + 1 as the differences across them, times their Hermite basis
  const s0 = h * (f3 - 2 * f2 + f) / (nodes[i + 1] - nodes[before])
  const s1 = h * (f3 - f2) / (nodes[after] - nodes[i])
  at[0] = before
  at[1] = i
  at[2] = i + 1
  at[3] = after
  weight[0] = -s0
  weight[1] = 2 * f3 - 3 * f2 + 1 - s1
  weight[2] = -2 * f3 + 3 * f2 + s0
  weight[3] = s1
}

const wrapAngle = (angle: number) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI))

// The quadratic through (x0, y0), (x1, y1), (x2, y2) at x
function quadraticAt (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x: number) {
  return y0 * (x - x1) * (x - x2) / ((x0 - x1) * (x0 - x2)) + y1 * (x - x0) * (x - x2) / ((x1 - x0) * (x1 - x2)) +
    y2 * (x - x0) * (x - x1) / ((x2 - x0) * (x2 - x1))
}

// Lagrange's polynomial through the first `count` of sampleU and samplePhase, at u, the three nearest u where there
// are four
function samplesAt (count: number, u: number) {
  if (count > 3) {
    let far = 0
    for (let i = 1; i < count; i++) if (Math.abs(sampleU[i] - u) > Math.abs(sampleU[far] - u)) far = i
    count--
    sampleU[far] = sampleU[count]
    samplePhase[far] = samplePhase[count]
  }
  let total = 0
  for (let i = 0; i < count; i++) {
    let weight = 1
    for (let j = 0; j < count; j++) if (j !== i) weight *= (u - sampleU[j]) / (sampleU[i] - sampleU[j])
    total += weight * samplePhase[i]
  }
  return total
}

// Adds a run at u to the samples unless it stands within GAP of the end or of the point's own attachment `own`
function sample (count: number, u: number, phase: number, own: number) {
  if (Math.abs(u) < GAP || Math.abs(u - own) < GAP) return count
  sampleU[count] = u
  samplePhase[count] = phase
  return count + 1
}

// A point's plunge, in M, at its place in the extension
const plungeAt = (table: PhaseTable, at: number) => ((table.extension[at] & 0xff) | (table.extension[at + 1] << 8)) * PLUNGE_STEP
const byteAngle = (value: number) => value * Math.PI / 128

/**
 * Where SEOBNRv5HM attaches its merger-ringdown, how far before the end of its dynamics (the orbital frequency's
 * peak), in M, for a binary whose plunge from the remnant's ISCO to that end is `plunge` and whose delay fit is
 * `delay` (attachDelay): p = min(D, SPAN) + NR_deltaT, below 0 where its prediction overshoots the end. The rule
 * of SEOBNRv5HM._evaluate_model: it predicts t_ISCO - NR_deltaT, looks for t_ISCO only in its fine dynamics, the
 * last SPAN M (held at their start where the plunge is longer, at the end where the ISCO is never reached), and
 * attaches at the end where the prediction overshoots it, u = max(0, p).
 */
export function attachBefore (plunge: number, delay: number) {
  return Math.min(Math.max(plunge, 0), SPAN) + delay
}

/**
 * How far before the end of its dynamics SEOBNRv5HM attaches at mass ratio `q` and the spins `chi1` and `chi2`
 * along the orbit's axis, in M (attachBefore): the plunge read by the cubic from the table, the delay from the
 * model's fit; NaN where a point the cubic reads keeps no plunge, away from where the rule changes, where the
 * phases are read without it. Leaves the cubic's weights in the scratch, for attachModel.
 */
export function attachPlace (q: number, chi1: number, chi2: number) {
  const table = q < NEAR_FROM ? MAIN : NEAR
  const chi1s = table.chi1.length
  const chi2s = table.chi2.length
  cubicWeights(table.logQ, Math.log(q), qAt, qWeight)
  cubicWeights(table.chi1, chi1, aAt, aWeight)
  cubicWeights(table.chi2, chi2, bAt, bWeight)
  placed.table = table
  // The plunge to each point's own end; where every point keeps its switch, the shift of that end to t_omega, each
  // stop's end from it, by the cubic: dp_r/dt about its most, or the least itself where a point crosses, and the
  // least radius
  let switching = true
  let crossing = false
  let plunge = 0
  let shift = 0
  let least = 0
  let top = 0
  let height = 0
  let width = 0
  let radius = 0
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      for (let z = 0; z < 4; z++) {
        const weight = qWeight[x] * aWeight[y] * bWeight[z]
        if (weight === 0) continue
        const index = (qAt[x] * chi1s + aAt[y]) * chi2s + bAt[z]
        const at = table.extended[index]
        if (at < 0) return NaN
        plunge += weight * plungeAt(table, at)
        const s = table.switchAt[index]
        if (s < 0) {
          switching = false
          continue
        }
        const pointHeight = switchHeight(s)
        const pointRadius = switchRadius(s)
        const point = pointLeast(s)
        crossing ||= switchCrossing(s)
        least += weight * point
        top += weight * switchTop(s)
        height += weight * pointHeight
        width += weight * switchWidth(s)
        radius += weight * pointRadius
        // The point's own end stands -endOf before t_omega
        shift -= weight * endOf(point, pointRadius, pointHeight)
      }
    }
  }
  placed.switching = switching
  if (switching) {
    // The query's end, the first of the stops as the cubic reads them, and its plunge to that end: the plunge to
    // t_omega, smooth where the end jumps, less the end
    if (!crossing) least = leastOf(top, height, width)
    const end = endOf(least, radius, height)
    placed.stop = end === 0 ? 0 : height > 0 && end === least ? 1 : 2
    placed.end = end
    plunge += shift + end
  }
  placed.plunge = plunge
  return attachBefore(plunge, attachDelay(q, chi1, chi2))
}

/**
 * Each mode's phase at its t_match, into `fits.phase`, and (5,5)'s amplitude and slope there, into its fits:
 * SEOBNRv5HM's own, in the frame where (2,2) stands at pi at the peak of |h22| and whose x runs from the
 * lighter hole to the heavier, the end of (2,2)'s axis that was the heavier body's while the orbit led the wave
 * (the (2,2) at pi is the quadrupole of two holes on a line, which the scene's pair drew until then). The one
 * place the merger's ringing takes its phases from.
 *
 * The model starts each mode's ringing at the phase its inspiral has at t_match, which no paper gives in closed
 * form, and from its inspiral's amplitude and slope there, which its NQC corrections hold to the fits wherever
 * they are solved where the mode is matched. scripts/ringdown/v5_attach.py ran pyseobnr 0.3.7 over the scene's
 * whole range, q 1 to 1100 and both spins along the orbit's axis from -0.998 to 0.998 (10.12.2026), its dynamics
 * solved to convergence (as the model solves them, its integrator's steps put up to 0.39 rad of noise into (5,5)
 * between spins 0.001 apart, through its NQC corrections, E20), following
 * (2,2)'s phase from the inspiral's start to the peak, where it has fallen up to 15 rad behind the orbit's (so
 * the end of its axis is told by following it, not by the orbit there), and v5_table.mjs keeps each mode's
 * phase against (2,2)'s (merger_phases.ts).
 *
 * Where the model attaches follows its own rule (attachBefore), which changes along q and the spins: past q 100
 * with the heavier spinning against the orbit, and in corners at small q, its t_ISCO is held at the start of its
 * fine dynamics, and its attachment at the end of its dynamics. The phases are smooth in q, the spins and the
 * attachment's distance u before the end, but u has a kink at each change, which a cubic in q and the spins alone
 * rounds. So where every point the cubic reads stands within its reach of such a change (attachPlace), the
 * attachment is read by the rule, the plunge D by the cubic and the delay from the model's fit, and each point of
 * the near table is moved in u to where the model would attach it by the query's branch of the rule (from U_FROM
 * on, to the query's u), by Lagrange's polynomial through the three nearest of the model's runs at its own
 * attachment, at the end, STEP M earlier and STEP later (GAP and END_GAP say which).
 *
 * The end of the model's dynamics is the first of its stops: the orbital frequency's peak t_omega, the radial
 * momentum's least and the least radius. Where the ISCO is never reached or the model clips its attachment, it
 * attaches from that end, so every phase jumps or bends where the first stop changes (q some 47 with the heavier
 * near 0.998, some 32 to 45 at moderate spins), and the plunge D to the end bends wherever it does. Near such a change
 * each point of the near table keeps where its dynamics would end by each stop (its switch, from runs of the model
 * with the other stops held off): the query's end is the first of its stops as the cubic reads them, its plunge the
 * cubic's to t_omega less that end, and each point is moved to where the model would attach it from the query's end
 * (to the query's own time before t_omega where it attaches from the end, which the phases follow smoothly: at q
 * 50.3, 0.9956, -0.227, (4,3) 0.671 rad against the model's 0.681). (5,5) is matched 10 M before the end where the
 * model clips its attachment, and its NQC
 * corrections are solved at the prediction less 10 M, held to 10 M before the end: where the prediction overshoots
 * the end by less than 10 M (its strip) they stand b = p + 10 before the end while the mode is matched 10 M before
 * it, which moves its phase by up to 0.75 rad and its amplitude and slope off the fits; there each point that
 * keeps it gives (5,5) by its quadratic in b, through the model's runs with its corrections 0.5, 5 and 10 M before
 * the end. At the run's 2324 check points, q 1 to 1100, every mode's phase holds the model's within the bounds
 * scripts/laws/merger.mjs gives ((4,3) 0.076 rad at most) and the attachment's place from q 30 within 0.06 M. Between the points each mode is read as its phasor, its amplitude from the fits
 * (amplitudeFits) times e^{i phase}, by the cubic in ln q and the spins, which passes through a mode's zero where
 * its phase turns half a turn.
 */
export function attachModel (fits: MergerFits) {
  const before = attachPlace(fits.q, fits.chi1, fits.chi2)
  const table = placed.table
  const chi1s = table.chi1.length
  const chi2s = table.chi2.length
  const rule = !Number.isNaN(before)
  const plunge = placed.plunge
  // The branch of the rule the query attaches by: clipped to the end, or counted from its t_ISCO, which is the
  // end where the ISCO is never reached, the ISCO, or the fine dynamics' start where the plunge is longer
  const clipped = before < 0
  const branch = plunge < 0 ? 0 : plunge <= SPAN ? 1 : 2
  const strip = before >= -EARLY_55 && before < 0
  const b = before + EARLY_55
  const toU = fits.q >= U_FROM
  const u = Math.max(0, before)
  const switching = rule && placed.switching
  const stop = placed.stop
  sumRe.fill(0)
  sumIm.fill(0)
  let amplitude = 0
  let slope = 0
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      for (let z = 0; z < 4; z++) {
        const weight = qWeight[x] * aWeight[y] * bWeight[z]
        if (weight === 0) continue
        const q = table.q[qAt[x]]
        const chi1 = table.chi1[aAt[y]]
        const chi2 = table.chi2[bAt[z]]
        const index = (qAt[x] * chi1s + aAt[y]) * chi2s + bAt[z]
        amplitudesAt(q, chi1, chi2, pointAmplitude)
        const at = index * KEPT
        // Where the point attaches by its own branch (u before the end of its dynamics), and where it would by the
        // query's: a point of the query's branch keeps its own phases
        let own = 0
        let target = 0
        const extra = rule ? table.extended[index] : -1
        if (extra >= 0 && table.moves) {
          const pointPlunge = plungeAt(table, extra)
          const delay = attachDelay(q, chi1, chi2)
          own = Math.max(0, attachBefore(pointPlunge, delay))
          if (switching) {
            // The point's dynamics ended by the query's stop: its end from t_omega there, and from its own end; its
            // plunge to it; where it would attach before it by the query's branch, and so before its own end. Where
            // the query attaches from its end (from U_FROM on, clipped, or the ISCO never reached), at the query's own
            // time before t_omega: there the attachment moves with the end, and the phases follow it smoothly
            const s = table.switchAt[index]
            const pointHeight = switchHeight(s)
            const point = pointLeast(s)
            const pointRadius = switchRadius(s)
            const ownEnd = endOf(point, pointRadius, pointHeight)
            const end = stop === 0 ? 0 : stop === 1 ? point : pointRadius
            const fromEnd = toU || clipped || branch === 0
            const there = fromEnd ? u : Math.max(0, (branch === 1 ? pointPlunge - ownEnd + end : SPAN) + delay)
            target = Math.max(0, there + ownEnd - (fromEnd ? placed.end : end))
          } else {
            target = toU ? u : clipped ? 0 : Math.max(0, (branch === 0 ? 0 : branch === 1 ? pointPlunge : SPAN) + delay)
          }
        }
        const moved = Math.abs(target - own) > 1e-9
        const down = own >= STEP ? own - STEP : own + 2 * STEP
        const s = rule ? table.stripAt[index] : -1
        for (let mode = 1; mode < MERGER_MODES; mode++) {
          let phase = byteAngle(table.core[at + mode - 1])
          if (mode === MODE_55 && strip && s >= 0) {
            // (5,5) in its strip: its corrections b = p + 10 before the end, matched 10 M before it, by the quadratic
            // through its phases there and 10 M before the end, each in the turn nearest the last
            const deep = byteAngle(table.extension[extra + (table.moves ? 2 + MODE_55 - 1 : 2)])
            const first = deep + wrapAngle(byteAngle(table.strip[s]) - deep)
            const second = deep + wrapAngle(byteAngle(table.strip[s + 1]) - deep)
            phase = quadraticAt(STRIP[0], first, STRIP[1], second, EARLY_55, deep, b)
            amplitude += weight * quadraticAt(STRIP[0], table.strip[s + 2] * AMPLITUDE_STEP, STRIP[1], table.strip[s + 3] * AMPLITUDE_STEP, EARLY_55, 0, b)
            slope += weight * quadraticAt(STRIP[0], table.strip[s + 4] * SLOPE_STEP, STRIP[1], table.strip[s + 5] * SLOPE_STEP, EARLY_55, 0, b)
          } else if (moved) {
            // The point's phase moved to `target` through its runs at its own attachment, at the end (u = 0), STEP
            // M earlier and STEP later (2 STEP earlier where it stands less than STEP before the end), each in the
            // turn nearest its own
            sampleU[0] = own
            samplePhase[0] = phase
            let count = 1
            if (own >= END_GAP) {
              sampleU[1] = 0
              samplePhase[1] = phase + wrapAngle(byteAngle(table.extension[extra + 2 + mode - 1]) - phase)
              count = 2
            }
            count = sample(count, own + STEP, phase + wrapAngle(byteAngle(table.extension[extra + 2 + KEPT + mode - 1]) - phase), own)
            count = sample(count, down, phase + wrapAngle(byteAngle(table.extension[extra + 2 + 2 * KEPT + mode - 1]) - phase), own)
            phase = samplesAt(count, target)
          }
          const size = weight * pointAmplitude[mode]
          sumRe[mode] += size * Math.cos(phase)
          sumIm[mode] += size * Math.sin(phase)
        }
      }
    }
  }
  fits.phase[MODE_22] = Math.PI
  for (let mode = 1; mode < MERGER_MODES; mode++) fits.phase[mode] = Math.atan2(sumIm[mode], sumRe[mode])
  fits.amplitude[MODE_55] += amplitude * fits.amplitude[MODE_22]
  fits.slope[MODE_55] += slope * fits.amplitude[MODE_22]
  return fits
}
