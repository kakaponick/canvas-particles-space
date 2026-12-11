// The hole two leave, where numerical relativity holds it: NRSur7dq4Remnant (Varma et al. 2019, Phys. Rev.
// Research 1 033015, arXiv:1905.09300; evaluated as surfinBH's Fit7dq4 evaluates it). Seven fits, the remnant's
// mass in the pair's, its spin's three parts and its kick's three in c, each a Gaussian process regression over
// the same 1 528 precessing runs of numerical relativity, trained to q = 4 and spins of 0.8 and extrapolating to
// q = 6 and spins of 1. The scene reads all seven for the hole a merger leaves (kickPair in companion.ts).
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
// |h_22|: `leftAsMet` carries that state back to the model's moment by the dynamics of NRSur7dq4, the waveform
// surrogate the frame is defined by (last_stretch.ts), reads the hole there and brings its spin and its kick
// back. Where on the
// model's clock the two meet is named by their orbital frequency, as a binary's epoch is: `meetRate` is the
// orbital frequency at which the (2,2) of the pair with the same spins along the orbit peaks, 0.13 to 0.23 rad a
// M, read off NRSur7dq4's wave and its dynamics on a grid over q 1 to 6 and both spins to 0.998
// (scripts/remnant/turn.py), and the pair meets where its own orbital frequency, by the model's dynamics for its
// own spins, comes up to that (meetMoment; meetsBefore in last_stretch.ts). Past q = 4 all of it extrapolates as
// the remnant's fits do; past spins of 0.8 the fits and the run back do, and the moment is read by meetMoment's
// rule.
//
// Past the model's reach the table holds the kick of a pair with its spins along the orbit, the momentum its wave
// carries off (`waveKick`): NRHybSur3dq8's wave (Varma et al. 2019, arXiv:1812.07865) read by
// scripts/remnant/kick_way.py on a grid over q 4 to 8 and both spins.

import { type Stretch, carryBack, decodeStretch, meetsBefore } from './last_stretch'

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
// The spin the model's runs reach, its remnant's and its dynamics' alike (soft_param_lims again)
export const REMNANT_TRAINED_SPIN = 0.8
// The mass ratio the wave's model is trained to, the last node of the grid its kick is read on (waveKick)
export const WAVE_REACH = 8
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
  // The grid of the orbital frequency two meet at (meetRate): its nodes in ln q, in the heavier's spin along the
  // orbit and in the lighter's, and at each node the frequency in rad a M, q's nodes the slowest
  rateRatios: Float64Array
  rateHeavy: Float64Array
  rateLight: Float64Array
  rates: Float64Array
  // The grid of the kick a wave leaves a pair with its spins along the orbit (waveKick): its nodes in ln q, in
  // the heavier's spin and in the lighter's, and at each node the kick in c along the line the two meet on, then
  // across it, q's nodes the slowest
  kickRatios: Float64Array
  kickHeavy: Float64Array
  kickLight: Float64Array
  kicks: Float64Array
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
  const rateRatios = take(ratios).map(Math.log)
  const rateHeavy = take(heavy)
  const rateLight = take(light)
  const rates = take(ratios * heavy * light)
  const [kicked, kickedHeavy, kickedLight] = take(3)
  const kickRatios = take(kicked).map(Math.log)
  const kickHeavy = take(kickedHeavy)
  const kickLight = take(kickedLight)
  const kicks = take(kicked * kickedHeavy * kickedLight * 2)
  // The dynamics run to the table's end
  const stretch = decodeStretch(table, at)
  return { count, inputs, scales, slopes, offsets, weights, rateRatios, rateHeavy, rateLight, rates, kickRatios, kickHeavy, kickLight, kicks, stretch }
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
 * The orbital frequency a pair meets at, in rad a M: the one at which the (2,2) of the pair with the same spins
 * along the orbit peaks, the scene's moment, for the heavier's mass over the lighter's `q` (to REMNANT_REACH) and
 * their spins along the orbit's angular momentum, the heavier's `heavy` and the lighter's `light` (to Thorne's
 * 0.998 either way, the grid's ends). A cubic through the grid's four nodes about each.
 *
 * A simplification, with its three facts: the frequency a pair with spins in the orbit's plane meets at is that
 * of the pair with the same spins along the orbit and none in the plane, as the merger's own tables read every
 * pair (merger_fits.ts), taken on 11.12.2026 under the operator's standing word (09.12.2026). What it leaves
 * out: what spins in the plane do to the frequency at which the pair's own (2,2), in the frame that follows the
 * plane, peaks. Where it stops holding: spins in the plane, where that curve's top stands 1.5 M from the aligned
 * pair's moment (the median over q to 4 and spins to 0.8; 5.2 nine in ten, either way), 0.26 rad of the line,
 * while the orbit reaches this frequency within 0.34 M of it; the top is flat, the amplitude within a hundredth
 * of it for 6.7 M (scripts/remnant/moment.py). With the spins along the orbit nothing is left out.
 * What nature's would cost: the merger of such a pair, its plunge and its ringing, from a model of its own wave
 * in place of the aligned pair's the merger's tables hold.
 */
export function meetRate (remnant: Remnant, q: number, heavy: number, light: number) {
  const { rateHeavy, rateLight, rates } = remnant
  const ratio = cubicAbout(remnant.rateRatios, Math.log(q), 0)
  const heavier = cubicAbout(rateHeavy, heavy, 4)
  const lighter = cubicAbout(rateLight, light, 8)
  let rate = 0
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      const row = ((ratio + a) * rateHeavy.length + heavier + b) * rateLight.length + lighter
      const share = shares[a] * shares[4 + b]
      for (let c = 0; c < 4; c++) rate += share * shares[8 + c] * rates[row + c]
    }
  }
  return rate
}

/**
 * The kick the wave of a pair with its spins along the orbit leaves the hole they become, in c, into `out`: along
 * the line from the lighter hole to the heavier as the two meet, then across it (the orbit's axis cross the
 * line), for the heavier's mass over the lighter's `q` and their spins along the orbit's angular momentum, the
 * heavier's `heavy` and the lighter's `light`. The momentum the modes of NRHybSur3dq8's wave carry off (Ruiz et
 * al. 2008) over the hole's mass, laid on the wave's own line at the top of |h_22|
 * (scripts/remnant/kick_way.py): 3.6 km/s rms from NRSur7dq4Remnant's kick at pairs of q to 4, that model's own
 * error estimate 3.2, and within 2.5 degrees of it. A cubic through the grid's four nodes about each, as
 * meetRate's; `q` is held to the grid's, REMNANT_TRAINED to WAVE_REACH, and the spins to Thorne's 0.998, past the
 * 0.8 the wave's model is trained to by its own extrapolation, as the remnant's fits are read there.
 */
export function waveKick (remnant: Remnant, q: number, heavy: number, light: number, out: Float64Array) {
  const { kickHeavy, kickLight, kicks } = remnant
  const ratio = cubicAbout(remnant.kickRatios, Math.log(q), 0)
  const heavier = cubicAbout(kickHeavy, heavy, 4)
  const lighter = cubicAbout(kickLight, light, 8)
  let on = 0
  let across = 0
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      const row = 2 * (((ratio + a) * kickHeavy.length + heavier + b) * kickLight.length + lighter)
      const share = shares[a] * shares[4 + b]
      for (let c = 0; c < 4; c++) {
        on += share * shares[8 + c] * kicks[row + 2 * c]
        across += share * shares[8 + c] * kicks[row + 2 * c + 1]
      }
    }
  }
  out[0] = on
  out[1] = across
}

/**
 * How long before the peak of its wave's whole amplitude a pair meets, in M (negative after it), from its state as
 * the two meet: `q` the heavier's mass over the lighter's, `a` the heavier's spin and `b` the lighter's in the
 * frame they meet in. Where its own orbital frequency, by the model's dynamics, comes up to the one it meets at
 * (meetRate, meetsBefore in last_stretch.ts).
 *
 * A simplification past the spins the model is trained on, with its three facts, taken on 11.12.2026 under the
 * operator's standing word (09.12.2026): with a spin over REMNANT_TRAINED_SPIN, what the spins in the plane do to
 * the moment (the moment less that of the pair with the same spins along the orbit alone) is read with each such
 * spin held to that size along its own direction, and grown as each spin's size over it; the aligned pair's moment
 * stays the model's own at the full spins. What it leaves out: the model's own extrapolation of that shift.
 * Where it stops holding: a spin over 0.8 with a part in the plane. There the model's orbital frequency no longer
 * climbs all the way to the merger: from 20 M before the peak on it falls between two nodes for a state in six at
 * spins of 0.8 to 0.9, three in ten at 0.9 to 0.998 and one in two there with q over 4 (4 000 states each, drawn
 * any way; 16 of 4 000 at spins to 0.8), so the moment it names is not one. Where that frequency does climb the
 * two agree, 0.14 M rms at 0.8 to 0.9 and 0.34 at 0.9 to 0.998 of shifts of 2.1 and 2.5 (q to 4), and the same
 * rule a fifth inside the trained range, spins of 0.64 to 0.8 read at 0.64, foretells the model's own shift within
 * 0.19 M rms of its 1.5 (scripts/remnant/past_spins.py), and the moment of 24 pairs the model itself followed,
 * each spin read at four fifths of its size, within 0.11 of 0.70 (the laws). What nature's would cost: a surrogate
 * of precessing pairs trained past spins of 0.8, which no one has built.
 */
export function meetMoment (remnant: Remnant, q: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  const { stretch } = remnant
  const heavy = Math.min(1, REMNANT_TRAINED_SPIN / Math.hypot(ax, ay, az))
  const light = Math.min(1, REMNANT_TRAINED_SPIN / Math.hypot(bx, by, bz))
  if (heavy === 1 && light === 1) return meetsBefore(stretch, q, meetRate(remnant, q, az, bz), ax, ay, az, bx, by, bz)
  const rate = meetRate(remnant, q, heavy * az, light * bz)
  const held = meetsBefore(stretch, q, rate, heavy * ax, heavy * ay, heavy * az, light * bx, light * by, light * bz)
  const shift = held - meetsBefore(stretch, q, rate, 0, 0, heavy * az, 0, 0, light * bz)
  return meetsBefore(stretch, q, meetRate(remnant, q, az, bz), 0, 0, az, 0, 0, bz) + shift / (heavy * light)
}

// A pair carried back (carryBack): both spins 100 M before the peak, and that frame's axes in the one they meet
// in; and the model's seven fits there
const carried = new Float64Array(15)
const fitted = new Float64Array(REMNANT_FITS)

/**
 * The hole a pair leaves, from its state as the two meet, into `out` from `offset` in the fits' order: its mass
 * in the pair's whole, then its spin (a/M) and its kick in c, both along the axes of the frame they meet in: its
 * x the line from the lighter hole to the heavier, its z the orbit's axis, y = z cross x; `q` the heavier's mass
 * over the lighter's, `a` the heavier's spin and `b` the lighter's in that frame. The state is carried back over
 * the pair's last 100 M to the frame the model reads (carryBack), and the model's spin and kick, given in that
 * frame, are laid along its axes as they stand in this one. Seven sums over the model's 1 528 runs, some 10 700
 * exponentials (docs/advance_cost.md, "The main thread's part": once a merger).
 */
export function leftAsMet (
  remnant: Remnant, q: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Float64Array, offset: number
) {
  const met = meetMoment(remnant, q, ax, ay, az, bx, by, bz)
  carryBack(remnant.stretch, q, met, ax, ay, az, bx, by, bz, carried)
  for (let fit = 0; fit < REMNANT_FITS; fit++) {
    fitted[fit] = remnantFit(remnant, fit, q, carried[0], carried[1], carried[2], carried[3], carried[4], carried[5])
  }
  out[offset + REMNANT_MASS] = fitted[REMNANT_MASS]
  for (let vector = REMNANT_SPIN; vector < REMNANT_FITS; vector += 3) {
    const x = fitted[vector]
    const y = fitted[vector + 1]
    const z = fitted[vector + 2]
    out[offset + vector] = x * carried[6] + y * carried[9] + z * carried[12]
    out[offset + vector + 1] = x * carried[7] + y * carried[10] + z * carried[13]
    out[offset + vector + 2] = x * carried[8] + y * carried[11] + z * carried[14]
  }
}

/**
 * The share of the kick read with the holes named the other way round, the lighter as the heavier at 1 / `q`:
 * two equal holes are the same pair by either name, and neither surrogate was told so. Over spins to 0.8 the two
 * names give kicks 49 km/s apart (rms; 404 at most). So at q = 1 the kick is the mean of the two names, the same
 * whichever hole Size calls the heavier, and the other name's share falls smoothly from that half to none at
 * ln q = REMNANT_MIRROR, as far below q = 1 as the fits and the dynamics are read (the grid of the frequency
 * they meet at ends at q = 1, and the other name's is read there).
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
