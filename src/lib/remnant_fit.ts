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
// x from the lighter hole to the heavier, y = z cross x. `turnBefore` is how far the pair's line turns from that
// moment to the moment the scene's pair meets, the peak of |h_22|: the orbital phase of NRSur7dq4, the waveform
// surrogate that frame is defined by, followed by its own dynamics between the two, on a grid over q 1 to 6 and
// both spins along the orbit to 0.998 (scripts/remnant/turn.py; 6.5 to 13.8 rad over the range). Past q = 4 and
// spins of 0.8 it extrapolates as the remnant's fits do; SEOBNRv5HM's turn, the model the merger's ringing rings
// by, stands 0.06 rad rms from it over the trained range (0.21 at most), and 0.09 (0.31) with spins to 0.998.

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
  // The turn's grid (turnBefore): its nodes in ln q, in the heavier's spin along the orbit and in the lighter's,
  // and the radians at each node, q's nodes the slowest
  turnRatios: Float64Array
  turnHeavy: Float64Array
  turnLight: Float64Array
  turns: Float64Array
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
  const turnRatios = take(ratios).map(Math.log)
  const turnHeavy = take(heavy)
  const turnLight = take(light)
  const turns = take(ratios * heavy * light)
  if (at !== table.length) throw new Error('the remnant\'s table is not as long as it says')
  return { count, inputs, scales, slopes, offsets, weights, turnRatios, turnHeavy, turnLight, turns }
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
 * runs, some 4 600 exponentials (docs/frame_cost.md, "The main thread's part": once a merger).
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
 * The radians a pair's line turns over the last 100 M before the peak of its wave's whole amplitude, up to the
 * peak of |h_22|, where the scene's pair meets: for the heavier's mass over the lighter's `q` (to REMNANT_REACH)
 * and their spins along the orbit's angular momentum, the heavier's `heavy` and the lighter's `light` (to
 * Thorne's 0.998 either way, the grid's ends). A cubic through the grid's four nodes about each.
 */
export function turnBefore (remnant: Remnant, q: number, heavy: number, light: number) {
  const { turnHeavy, turnLight, turns } = remnant
  const ratio = cubicAbout(remnant.turnRatios, Math.log(q), 0)
  const heavier = cubicAbout(turnHeavy, heavy, 4)
  const lighter = cubicAbout(turnLight, light, 8)
  let turn = 0
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      const row = ((ratio + a) * turnHeavy.length + heavier + b) * turnLight.length + lighter
      const share = shares[a] * shares[4 + b]
      for (let c = 0; c < 4; c++) turn += share * shares[8 + c] * turns[row + c]
    }
  }
  return turn
}

/**
 * The share of the kick, and of the turn, read with the holes named the other way round, the lighter as the
 * heavier at 1 / `q`: two equal holes are the same pair by either name, and neither surrogate was told so. Over
 * spins to 0.8 the two names give kicks 49 km/s apart (rms; 404 at most), and turns 0.031 rad apart at most
 * (0.037 with spins to 0.998). So at q = 1 both are the mean of the two names, the same whichever hole Size
 * calls the heavier, and the other name's share falls smoothly from that half to none at ln q = REMNANT_MIRROR,
 * as far below q = 1 as the fits are read (the turn's grid ends at q = 1, and the other name's turn is read
 * there).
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
