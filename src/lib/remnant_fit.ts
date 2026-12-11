// The hole two leave, where numerical relativity holds it: NRSur7dq4Remnant (Varma et al. 2019, Phys. Rev.
// Research 1 033015, arXiv:1905.09300; evaluated as surfinBH's Fit7dq4 evaluates it). Seven fits, the remnant's
// mass in the pair's, its spin's three parts and its kick's three in c, each a Gaussian process regression over
// the same 1 528 precessing runs of numerical relativity, trained to q = 4 and spins of 0.8 and extrapolating to
// q = 6 and spins of 1. The scene's kick reads the kick's three (kickPair in companion.ts).
//
// A fit's value at a pair is
//
//   offset + slope . x + sum over the runs of w_i exp(-sum_j h_j (x_j - X_ij)^2)
//
// x = [ln q, chiAx, chiAy, chiHat, chiBx, chiBy, chi_a] its inputs: q the heavier's mass over the lighter's, A
// the heavier; chiHat = (chi_wt - 38 eta / 113 (chiAz + chiBz)) / (1 - 76 eta / 113) with chi_wt = (q chiAz +
// chiBz) / (1 + q) the spin parameter of the phasing at leading order, and chi_a = (chiAz - chiBz) / 2. X_i are
// the runs' inputs, h_j = 1 / (2 l_j^2) the kernel's lengths, w_i the regression's weights with the kernel's
// constant and the data's scale in them, and the offset and slope the linear fit taken out before the regression
// (scripts/remnant/build.py says how each is read out of the model's data, and holds this sum to surfinBH's own
// evaluation at 400 points, 5e-8 of the fit's error estimate apart at most). The table is doubles: as 32-bit
// floats the sum parts from surfinBH by up to 0.15 of that estimate (0.33 km/s of a kick), the weights running to
// 1.2e4 against one another.
//
// The frame is the model's: the spins are read, and the remnant's spin and kick given, in the coorbital frame
// 100 M before the peak of the pair's wave (of its whole amplitude), its z along the orbit's angular momentum, its
// x from the lighter hole to the heavier, y = z cross x. The scene has a pair as the two meet, at the peak of
// |h_22|: `kickAsMet` carries that state back to the model's moment by the dynamics of NRSur7dq4, the waveform
// surrogate the frame is defined by (last_stretch.ts), reads the kick there and brings it back. `meetsBefore` is
// how long before the whole amplitude's peak the two meet, 0.05 to 2.05 M: both peaks read off NRSur7dq4's wave
// of the pair with the same spins along the orbit and none in its plane, on a grid over q 1 to 6 and both spins
// to 0.998 (scripts/remnant/turn.py). Past q = 4 and spins of 0.8 both extrapolate as the remnant's fits do.

import { type Stretch, carryBack, decodeStretch } from './last_stretch'

// A run's inputs, and the fits: the mass, then the spin's and the kick's three parts
const INPUTS = 7
export const REMNANT_FITS = 7
export const REMNANT_MASS = 0
export const REMNANT_SPIN = 1
export const REMNANT_KICK = 4
// The mass ratio the model is trained to, and the one it extrapolates to (its own limits, surfinBH's
// soft_param_lims and hard_param_lims): its share of the scene's kick falls from whole to none between them
export const REMNANT_TRAINED = 4
export const REMNANT_REACH = 6
// How far from equal masses, in ln q, the holes named the other way round still share the kick (mirrorShare):
// the model's runs begin at q = 1, and its kernel's length in ln q is 0.8, eight times this
export const REMNANT_MIRROR = 0.1

export interface Remnant {
  // The runs of numerical relativity the fits stand on, and each run's inputs, a row of INPUTS
  count: number
  inputs: Float64Array
  // For each fit: h_j of each input, the linear fit's slopes, the offset, and each run's weight
  scales: Float64Array
  slopes: Float64Array
  offsets: Float64Array
  weights: Float64Array
  // The grid of the moment the two meet (meetsBefore): its nodes in ln q, in the heavier's spin along the orbit
  // and in the lighter's, and at each node the M before the peak of the whole amplitude, q's nodes the slowest
  metRatios: Float64Array
  metHeavy: Float64Array
  metLight: Float64Array
  mets: Float64Array
  // The last 100 M of NRSur7dq4's dynamics (last_stretch.ts)
  stretch: Stretch
}

/** The table as the scene reads it: remnant_table.ts's text, doubles in base64 in build.py's order. */
export function decodeRemnant (text: string): Remnant {
  // A loop, not Uint8Array.from with a function called for each of 250 000 letters: 1 ms against 14, on the
  // page's main thread while the scene runs
  const letters = atob(text)
  const bytes = new Uint8Array(letters.length)
  for (let at = 0; at < letters.length; at++) bytes[at] = letters.charCodeAt(at)
  const table = new Float64Array(bytes.buffer, 0, bytes.byteLength / 8)
  const count = table[0]
  if (table[1] !== INPUTS || table[2] !== REMNANT_FITS) throw new Error('the remnant\'s table is not seven fits of seven inputs')
  let at = 3
  const take = (length: number) => {
    at += length
    return table.subarray(at - length, at)
  }
  const inputs = take(count * INPUTS)
  const scales = new Float64Array(REMNANT_FITS * INPUTS)
  const slopes = new Float64Array(REMNANT_FITS * INPUTS)
  const offsets = new Float64Array(REMNANT_FITS)
  const weights = new Float64Array(REMNANT_FITS * count)
  for (let fit = 0; fit < REMNANT_FITS; fit++) {
    scales.set(take(INPUTS), fit * INPUTS)
    slopes.set(take(INPUTS), fit * INPUTS)
    offsets[fit] = take(1)[0]
    weights.set(take(count), fit * count)
  }
  const [ratios, heavy, light] = take(3)
  const metRatios = take(ratios).map(Math.log)
  const metHeavy = take(heavy)
  const metLight = take(light)
  const mets = take(ratios * heavy * light)
  // The dynamics run to the table's end
  const stretch = decodeStretch(table, at)
  return { count, inputs, scales, slopes, offsets, weights, metRatios, metHeavy, metLight, mets, stretch }
}

// A pair's inputs, laid by layInputs; and the three kick fits' sums in their exponents
const params = new Float64Array(INPUTS)

function layInputs (q: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  const eta = q / ((1 + q) * (1 + q))
  const weighted = (q * az + bz) / (1 + q)
  params[0] = Math.log(q)
  params[1] = ax
  params[2] = ay
  params[3] = (weighted - 38 * eta / 113 * (az + bz)) / (1 - 76 * eta / 113)
  params[4] = bx
  params[5] = by
  params[6] = (az - bz) / 2
}

/**
 * One fit's value (REMNANT_MASS, REMNANT_SPIN + part, REMNANT_KICK + part) for the heavier's mass over the
 * lighter's `q` and their spins in the model's frame, the heavier's `a` and the lighter's `b`.
 */
export function remnantFit (remnant: Remnant, fit: number, q: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  layInputs(q, ax, ay, az, bx, by, bz)
  const { count, inputs, scales, slopes, weights } = remnant
  const from = fit * INPUTS
  let value = remnant.offsets[fit]
  for (let input = 0; input < INPUTS; input++) value += slopes[from + input] * params[input]
  for (let run = 0; run < count; run++) {
    const row = run * INPUTS
    let apart = 0
    for (let input = 0; input < INPUTS; input++) {
      const off = params[input] - inputs[row + input]
      apart += scales[from + input] * off * off
    }
    value += weights[fit * count + run] * Math.exp(-apart)
  }
  return value
}

/**
 * The kick, in c along the model's x, y and z, into `out` at `offset`: its three fits in one pass over the
 * runs, some 4 600 exponentials (docs/advance_cost.md, "The main thread's part": once a merger).
 */
export function remnantKick (
  remnant: Remnant, q: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Float64Array, offset: number
) {
  layInputs(q, ax, ay, az, bx, by, bz)
  const { count, inputs, scales, slopes, offsets, weights } = remnant
  const fromX = REMNANT_KICK * INPUTS
  const fromY = fromX + INPUTS
  const fromZ = fromY + INPUTS
  const weightX = REMNANT_KICK * count
  const weightY = weightX + count
  const weightZ = weightY + count
  let x = offsets[REMNANT_KICK]
  let y = offsets[REMNANT_KICK + 1]
  let z = offsets[REMNANT_KICK + 2]
  for (let input = 0; input < INPUTS; input++) {
    x += slopes[fromX + input] * params[input]
    y += slopes[fromY + input] * params[input]
    z += slopes[fromZ + input] * params[input]
  }
  for (let run = 0; run < count; run++) {
    const row = run * INPUTS
    let apartX = 0
    let apartY = 0
    let apartZ = 0
    for (let input = 0; input < INPUTS; input++) {
      const off = params[input] - inputs[row + input]
      const square = off * off
      apartX += scales[fromX + input] * square
      apartY += scales[fromY + input] * square
      apartZ += scales[fromZ + input] * square
    }
    x += weights[weightX + run] * Math.exp(-apartX)
    y += weights[weightY + run] * Math.exp(-apartY)
    z += weights[weightZ + run] * Math.exp(-apartZ)
  }
  out[offset] = x
  out[offset + 1] = y
  out[offset + 2] = z
}

// Lagrange's weights of the cubic through the four nodes about a value, each of the turn's three inputs in turn
const shares = new Float64Array(12)

// The first of the four nodes about `value` (held within the nodes), their weights into `shares` from `at`: the
// two either side of it, or the four at an end. Where the four change, at a node, both cubics pass through it
function cubicAbout (nodes: Float64Array, value: number, at: number) {
  const last = nodes.length - 1
  const held = Math.min(Math.max(value, nodes[0]), nodes[last])
  let cell = 0
  while (cell < last - 1 && nodes[cell + 1] <= held) cell++
  const first = Math.min(Math.max(cell - 1, 0), last - 3)
  for (let node = 0; node < 4; node++) {
    let share = 1
    for (let other = 0; other < 4; other++) {
      if (other !== node) share *= (held - nodes[first + other]) / (nodes[first + node] - nodes[first + other])
    }
    shares[at + node] = share
  }
  return first
}

/**
 * How long before the peak of its wave's whole amplitude a pair meets, in M: the peak of |h_22|, the scene's
 * moment, for the heavier's mass over the lighter's `q` (to REMNANT_REACH) and their spins along the orbit's
 * angular momentum, the heavier's `heavy` and the lighter's `light` (to Thorne's 0.998 either way, the grid's
 * ends). A cubic through the grid's four nodes about each.
 *
 * A simplification, with its three facts: a pair with spins in the orbit's plane is read as the pair with the
 * same spins along the orbit and none in the plane, as the merger's own tables read every pair (merger_fits.ts),
 * taken on 11.12.2026 under the operator's standing word (09.12.2026). What it leaves out: what spins in the
 * plane do to the (2,2) of the frame that follows the plane, which with them peaks elsewhere. Where it stops
 * holding: spins in the plane, where that peak stands 1.7 M from this moment (the median over q to 4 and spins
 * to 0.8; 5.8 nine in ten, either way, scripts/remnant/moment.py), 0.3 rad of the line and so of the phase a
 * superkick goes as; with the spins along the orbit nothing is left out. What nature's would cost: the merger of
 * such a pair read off its own wave, a function of all seven of the pair's numbers, and the ringing attached
 * there too (E34 of docs/physics_plan.md).
 */
export function meetsBefore (remnant: Remnant, q: number, heavy: number, light: number) {
  const { metHeavy, metLight, mets } = remnant
  const ratio = cubicAbout(remnant.metRatios, Math.log(q), 0)
  const heavier = cubicAbout(metHeavy, heavy, 4)
  const lighter = cubicAbout(metLight, light, 8)
  let met = 0
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      const row = ((ratio + a) * metHeavy.length + heavier + b) * metLight.length + lighter
      const share = shares[a] * shares[4 + b]
      for (let c = 0; c < 4; c++) met += share * shares[8 + c] * mets[row + c]
    }
  }
  return met
}

// A pair carried back (carryBack): both spins 100 M before the peak, and that frame's axes in the one they meet in
const carried = new Float64Array(15)

/**
 * The kick of a pair from its state as the two meet, in c along the axes of the frame they meet in, into `out`
 * at `offset`: its x the line from the lighter hole to the heavier, its z the orbit's axis, y = z cross x; `q`
 * the heavier's mass over the lighter's, `a` the heavier's spin and `b` the lighter's in that frame. The state is
 * carried back over the pair's last 100 M to the frame the model reads (carryBack), and the model's kick, given
 * in that frame, is laid along its axes as they stand in this one.
 */
export function kickAsMet (
  remnant: Remnant, q: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Float64Array, offset: number
) {
  carryBack(remnant.stretch, q, meetsBefore(remnant, q, az, bz), ax, ay, az, bx, by, bz, carried)
  remnantKick(remnant, q, carried[0], carried[1], carried[2], carried[3], carried[4], carried[5], out, offset)
  const x = out[offset]
  const y = out[offset + 1]
  const z = out[offset + 2]
  out[offset] = x * carried[6] + y * carried[9] + z * carried[12]
  out[offset + 1] = x * carried[7] + y * carried[10] + z * carried[13]
  out[offset + 2] = x * carried[8] + y * carried[11] + z * carried[14]
}

/**
 * The share of the kick read with the holes named the other way round, the lighter as the heavier at 1 / `q`:
 * two equal holes are the same pair by either name, and neither surrogate was told so. Over spins to 0.8 the two
 * names give kicks 49 km/s apart (rms; 404 at most). So at q = 1 the kick is the mean of the two names, the same
 * whichever hole Size calls the heavier, and the other name's share falls smoothly from that half to none at
 * ln q = REMNANT_MIRROR, as far below q = 1 as the fits and the dynamics are read (the grid of the moment they
 * meet ends at q = 1, and the other name's is read there).
 */
export function mirrorShare (q: number) {
  const past = Math.min(Math.max(Math.log(q) / REMNANT_MIRROR, 0), 1)
  return 0.5 * (1 - past * past * (3 - 2 * past))
}

/**
 * The model's share of the scene's kick at the heavier's mass over the lighter's `q`: whole through the range
 * it is trained in, none past the range it extrapolates to, and between them falling smoothly (3 s^2 - 2 s^3),
 * so the kick moves with q and never jumps.
 */
export function remnantShare (q: number) {
  const past = Math.min(Math.max((q - REMNANT_TRAINED) / (REMNANT_REACH - REMNANT_TRAINED), 0), 1)
  return 1 - past * past * (3 - 2 * past)
}
