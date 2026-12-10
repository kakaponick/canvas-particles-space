// Light on the sheet round a spinning hole (docs/scene/space_grid.md, "Light on the sheet round a spinning hole
// runs in Kerr's equator"): the null geodesics of Kerr's equator, which the photons (photons.ts), Light Path
// (sheet_marks.ts) and Light Front's field (light_front.ts) run along while the main hole spins along the sheet's
// normal. Round a spin the hole is no medium of one index: a far camera's clock times light by
// dt = sqrt(gamma_ij dx^i dx^j) + beta_i dx^i (Kerr's optical geometry, a Randers metric), so light runs round the
// hole faster with the spin than against it; inside the ergosphere it cannot run against it at all. Its rays are
// followed here as they are, by their constants.
//
// A ray of the equator keeps its energy, 1, and its angular momentum, its impact parameter b (b > 0 going round
// with the spin). In Mino time (d lambda_M = d lambda / r^2) its radius, turn and clock run at (M = 1, a = chi)
//   dr = p,   dp = R'(r) / 2 = 2 r P - (r - 1) (b - a)^2,   dphi = a P / Delta + b - a,
//   dt = (r^2 + a^2) P / Delta + a (b - a),   with P = r^2 + a^2 - a b, Delta = r^2 - 2 r + a^2,
// and p^2 = R = P^2 - Delta (b - a)^2 (Carter 1968; Bardeen, Press and Teukolsky 1972), which a step holds p to
// away from a turning point. A ray is stepped by the far camera's clock, each rate over dt, which keeps the rates
// smooth through the nearest approach, where p passes through 0. A step goes no farther than STEP_SHARE of the
// ray's height above the horizon in r and STEP_SHARE of a radian in phi, rising to FAR_SHARE far out, as the
// medium's rays of photons.ts are stepped. A ray sets out from a place of the sheet in a direction of a clock
// that does not turn against space there (a ZAMO's frame): the flash shines evenly in its own frame.
//
// Places stand on the sheet by its measure (sheet_kerr.ts): what lies r from the hole is drawn where light
// going round with the spin whose nearest approach is r is seen, so light and matter as far from the hole stand
// at one place, as they do round a hole that does not spin. The sheet's angle is the equator's phi, turning the
// plane's first direction toward its second where the spin along its normal does (`spin` above 0; below, the
// other way round). Light that comes within the circle light runs round with the spin, the throat's rim on the
// sheet, is taken there, as matter is at the well's bottom. Lengths here are in throat radii (the round throat's,
// SHADOW_RADII r_s), and a time is the way light runs in it far from the hole; inside, in M.
import { kerrSheetBottom, kerrSheetNearest, kerrSheetSeen, kerrSheetThroat } from './sheet_kerr'
import { SHADOW_RADII } from './units'

// The round throat's radius in the hole's mass, GM / c^2: the unit of the sheet's places and of its times
const THROAT_M = 2 * SHADOW_RADII

// A step's reach as a share of the ray's height above the horizon and of a radian of its turn: what the
// arithmetic's precision asks for near the hole, rising to FAR_SHARE past some FAR_FROM M, where the hole's
// pull falls as the square of the distance (photons.ts steps the medium's rays alike). A ray from a flash 1 556
// radii out round the hole and out again takes some 600 steps
const STEP_SHARE = 0.02
const FAR_SHARE = 0.05
const FAR_FROM = 50

// The ray being followed: its constants, a = chi and b, the horizon and the circle light runs round with the
// spin (in M), and its place, Mino momentum and the far camera's time, with their rates by that time
let spinA = 0
let rayB = 0
let horizon = 2
let circle = 3
const at = new Float64Array(4)
const rate = new Float64Array(3)
// dt / d lambda_M where the ray stands, the next step's first stage
let rayClock = 1
// One RK4 step's stages: r, p, phi
const k = new Float64Array(12)

// The rates of r, p and phi by the far camera's clock at (r, p), into k at slot; returns dt / d lambda_M
function rates (r: number, p: number, slot: number) {
  const a = spinA
  const ab = rayB - a
  const big = r * r + a * a - a * rayB
  const delta = r * r - 2 * r + a * a
  const clock = (r * r + a * a) * big / delta + a * ab
  k[slot] = p / clock
  k[slot + 1] = (2 * r * big - (r - 1) * ab * ab) / clock
  k[slot + 2] = (a * big / delta + ab) / clock
  return clock
}

/**
 * Sets out a ray `r` M from a hole spinning at `spin` (chi, 0 to 1) in the equator, at the angle `psi` from
 * straight out in the frame of a clock that does not turn against space there, above 0 toward the spin's
 * turn: its impact parameter b = L / E with L = sqrt(g_phiphi) sin(psi) and E = alpha + omega L. Returns b
 */
export function kerrRayStart (r: number, spin: number, psi: number) {
  const a = Math.min(Math.max(spin, 0), 0.99999)
  spinA = a
  horizon = 1 + Math.sqrt(1 - a * a)
  circle = 2 * kerrSheetBottom(a)
  const delta = r * r - 2 * r + a * a
  const big = (r * r + a * a) * (r * r + a * a) - a * a * delta
  const lapse = Math.sqrt(r * r * delta / big)
  const across = Math.sqrt(big) / r
  const turning = Math.sin(psi) * across
  const energy = lapse + 2 * a * r / big * turning
  rayB = turning / energy
  at[0] = r
  at[1] = r * Math.sqrt(delta) * Math.cos(psi) / energy
  at[2] = 0
  at[3] = 0
  rayClock = rates(r, at[1], 0)
  rate[0] = k[0]
  rate[1] = k[1]
  rate[2] = k[2]
  return rayB
}

/** The ray's place: r (M), p, phi (radians round the hole, with the spin) and the far camera's time (M) */
export const kerrRay = at
/** The ray's rates by the far camera's clock where it stands: dr / dt, dp / dt, dphi / dt */
export const kerrRayRate = rate

/** Whether the ray has come within the circle light runs round with the spin, which takes it */
export function kerrRayTaken () {
  return !(at[0] > circle)
}

/**
 * Moves the ray one step on by the far camera's clock, no longer than `most` M of it: one RK4 step of the
 * rates over dt, p then held to sqrt(R) away from a turning point. Returns the step's length in time
 */
export function kerrRayStep (most: number, coarse = 1) {
  const r = at[0]
  const p = at[1]
  const clock = rayClock
  k[0] = rate[0]
  k[1] = rate[1]
  k[2] = rate[2]
  const share = coarse * (STEP_SHARE + (FAR_SHARE - STEP_SHARE) * r / (r + FAR_FROM))
  const mino = share * Math.min((r - horizon) / Math.max(Math.abs(p), 1e-300), 1 / Math.max(Math.abs(k[2] * clock), 1e-300))
  const h = Math.min(mino * clock, most)
  rates(r + 0.5 * h * k[0], p + 0.5 * h * k[1], 3)
  rates(r + 0.5 * h * k[3], p + 0.5 * h * k[4], 6)
  rates(r + h * k[6], p + h * k[7], 9)
  at[0] = r + h / 6 * (k[0] + 2 * k[3] + 2 * k[6] + k[9])
  let next = p + h / 6 * (k[1] + 2 * k[4] + 2 * k[7] + k[10])
  at[2] += h / 6 * (k[2] + 2 * k[5] + 2 * k[8] + k[11])
  at[3] += h
  const rn = at[0]
  if (rn > horizon) {
    const a = spinA
    const big = rn * rn + a * a - a * rayB
    const square = big * big - (rn * rn - 2 * rn + a * a) * (rayB - a) * (rayB - a)
    if (square > 0 && next * next > 0.25 * square) next = Math.sign(next) * Math.sqrt(square)
    at[1] = next
    rayClock = rates(rn, next, 0)
    rate[0] = k[0]
    rate[1] = k[1]
    rate[2] = k[2]
  } else {
    at[1] = next
  }
  return h
}

/** Where the sheet draws what lies `r` M from the hole, in throat radii (kerrSheetSeen) */
export function kerrSeenAt (r: number) {
  return kerrSheetSeen(0.5 * r, spinA)
}

/** How fast that place moves out as r grows, throat radii an M */
export function kerrSeenSlope (r: number) {
  const d = 1e-6 * r
  return (kerrSheetSeen(0.5 * (r + d), spinA) - kerrSheetSeen(0.5 * (r - d), spinA)) / (2 * d)
}

/** The distance from the hole in M of what the sheet draws `seen` throat radii out, round a spin (kerrSheetNearest) */
export function kerrRadiusAt (seen: number, spin: number) {
  return 2 * kerrSheetNearest(seen, spin)
}

/**
 * The far camera's time radial light takes between `from` and `far` M from a hole spinning at `spin`, in M:
 * the tortoise radius's difference, r + 2 r+ / (r+ - r-) ln(r - r+) - 2 r- / (r+ - r-) ln(r - r-)
 */
export function kerrRadialTime (from: number, far: number, spin: number) {
  const a = Math.min(Math.abs(spin), 0.99999)
  const outer = 1 + Math.sqrt(1 - a * a)
  const inner = a * a / outer
  const span = outer - inner
  const at = (r: number) => r + 2 * outer / span * Math.log(r - outer) - 2 * inner / span * Math.log(r - inner)
  return at(far) - at(from)
}

// ---------------------------------------------------------------------------------------------------------------
// Light Front's field round a spin. The time of the flash's first light at each place of the sheet is laid from
// its rays themselves: a fan of them sent from the flash, each followed by its constants and its crossings of
// the field's radii taken by a cubic through the step's ends and rates, and between two neighbouring rays the
// light at the places of a radius between their crossings by its delay over the straight way across the sheet,
// which is smooth and small, read along the circle; the earliest of all is the first light. Where two
// neighbours part (by more than a node's angle or a node's time where both cross a radius, or one comes a node
// nearer the hole or goes a node farther than the other, or the hole takes one alone) a ray between them is
// sent, again, until no neighbours part or they are KERR_LEAST_GAP apart: so the rays crowd where the light
// bends, near the circles it runs round, and as finely from a far flash as from a near one. A ray that comes
// near the hole and goes out again crosses a radius once each way: between a ray that crosses it and a
// neighbour that never comes so near, the place where the light only touches the radius lies between its two
// crossings, which bound it. A ray stops where the hole takes it, past the field's reach, or once it has gone
// three turns round the hole. Neighbours are split first where the places between them would go uncovered
// (WIDEST, FOLD_NODES), in the order they were found to part, then, round by round, where the two delays they lay
// a first light between part (DELAY_PART): light that wound round the hole and comes later than another's is
// never split for, though its time grows fast along the circle. So a field sends some 600 to 1 000 rays, from
// a flash 3 radii out or 1 556, round a hole that does not spin or one at 0.998.

// The rays sent at first, evenly round the flash, and the most a field sends
const FIRST_RAYS = 256
export const KERR_FIELD_RAYS = 4096
// The least gap between two rays' directions at the flash, radians: past it neighbours are no longer split
const KERR_LEAST_GAP = 1e-9
// How far round the hole a ray is followed, radians: deep in the ergosphere of a fast spin, where all light is
// swept round with the spin, light reaches the radii next to the rim only after winding (at 0.998, past a turn
// and a half to the field's innermost radius, a third of its places unreached at that), so the field is
// followed three turns, past which the light at every place had come sooner another way
const MOST_TURN = 6 * Math.PI
// The innermost radius of the field, as a share of the rim's past it: precision's, the light within it coming
// from ever more turns; 0.0005 radii at 0.9, a 2 000th of the throat, which no frame shows
const RIM_ROOM = 0.001
// The field's radii are even in the logarithm of the distance from KERR_FIELD_FROM of the rim's radius: they
// crowd next to the rim, where the light's time climbs as the logarithm of the distance from it (it winds
// ever longer before it gets there), and spread out far off, where the delay is smooth. Even in the
// logarithm of the radius itself, the time between the two nodes nearest the rim round 0.998 rose by 2
// radii, and a place between them read 7% late
export const KERR_FIELD_FROM = 0.99
// The most steps a ray takes
const MOST_STEPS = 20000
// How far two neighbours' crossings of a radius may stand apart before a ray is sent between them: in angle,
// in nodes' angles (the light between them is read along the circle by its delay, which is smooth), and, where
// they lay the first light, in the delay, throat radii; and how many nodes nearer the hole or farther out one
// may come than the other
const WIDEST = 12
const DELAY_PART = 0.1
const FOLD_NODES = 6
// The rounds of rays sent where the first light's delay parts
const REFINE_ROUNDS = 2
// The field's rays step COARSE times as far as the photons': their crossings are read by a cubic through each
// step's ends and rates
const COARSE = 2.5

// The field's rays: each one's direction at the flash, its neighbour on the side its angle grows, and where it
// crosses each radius going in and going out (phi, the far camera's time in M), with the nodes it crossed so:
// in, from the flash's radius down to inLow; out, from outLow up to outHigh (outLow -1: none); and how it
// ended (rayGone): 0 past the field's reach, 1 taken, 2 stopped for the way it had gone round
let fieldRadii = 0
let crossIn = new Float32Array(0)
let timeIn = new Float32Array(0)
let crossOut = new Float32Array(0)
let timeOut = new Float32Array(0)
const rayPsi = new Float64Array(KERR_FIELD_RAYS)
const rayNext = new Int32Array(KERR_FIELD_RAYS)
const inLow = new Int32Array(KERR_FIELD_RAYS)
const outLow = new Int32Array(KERR_FIELD_RAYS)
const outHigh = new Int32Array(KERR_FIELD_RAYS)
const rayGone = new Uint8Array(KERR_FIELD_RAYS)
// The pairs waiting to be looked at, by their first ray, in the order they were found
const splits = new Int32Array(KERR_FIELD_RAYS * 2)
// The field's radii, in M and on the sheet, and the node within the flash's radius
let nodeR = new Float64Array(0)
let nodeSeen = new Float64Array(0)
let flashNode = 0
let flashR = 0
let flashSeen = 0

// The far camera's time and phi where a step from (r0, phi0, t0) with rates (dr0, dphi0) to (r1, phi1, t0 + h)
// with (dr1, dphi1) crosses r = target, by the cubic through its ends: into cut
const cut = new Float64Array(2)
function crossing (target: number, r0: number, r1: number, dr0: number, dr1: number, phi0: number, phi1: number, dphi0: number, dphi1: number, t0: number, h: number) {
  const m0 = h * dr0
  const m1 = h * dr1
  let s = Math.min(Math.max((target - r0) / (r1 - r0), 0), 1)
  for (let i = 0; i < 4; i++) {
    const s2 = s * s
    const s3 = s2 * s
    const value = (2 * s3 - 3 * s2 + 1) * r0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * r1 + (s3 - s2) * m1 - target
    const slope = (6 * s2 - 6 * s) * r0 + (3 * s2 - 4 * s + 1) * m0 + (-6 * s2 + 6 * s) * r1 + (3 * s2 - 2 * s) * m1
    if (!(Math.abs(slope) > 1e-300)) break
    s = Math.min(Math.max(s - value / slope, 0), 1)
  }
  const s2 = s * s
  const s3 = s2 * s
  cut[0] = (2 * s3 - 3 * s2 + 1) * phi0 + (s3 - 2 * s2 + s) * h * dphi0 + (-2 * s3 + 3 * s2) * phi1 + (s3 - s2) * h * dphi1
  cut[1] = t0 + s * h
}

// Follows the field's ray `slot` from the flash at `psi`, recording its crossings
function traceFieldRay (slot: number, psi: number) {
  const radii = fieldRadii
  const row = slot * radii
  kerrRayStart(flashR, spinA, psi)
  rayPsi[slot] = psi
  let going = at[1] < 0 ? -1 : 1
  let nextIn = flashNode
  let nextOut = flashNode + 1
  inLow[slot] = flashNode + 1
  outLow[slot] = -1
  outHigh[slot] = -2
  rayGone[slot] = 0
  for (let step = 0; step < MOST_STEPS; step++) {
    const r0 = at[0]
    const phi0 = at[2]
    const t0 = at[3]
    const dr0 = rate[0]
    const dphi0 = rate[2]
    const h = kerrRayStep(1e30, COARSE)
    // The radii the step crossed before the hole took it are crossed all the same: next to the rim they stand
    // closer than a step
    const taken = kerrRayTaken()
    const r1 = at[0]
    if (going < 0) {
      while (nextIn >= 0 && r1 <= nodeR[nextIn]) {
        crossing(nodeR[nextIn], r0, r1, dr0, rate[0], phi0, at[2], dphi0, rate[2], t0, h)
        crossIn[row + nextIn] = cut[0]
        timeIn[row + nextIn] = cut[1]
        inLow[slot] = nextIn
        nextIn--
      }
      if (at[1] >= 0 && !taken) {
        going = 1
        nextOut = nextIn + 1
      }
    } else {
      while (nextOut < radii && r1 >= nodeR[nextOut]) {
        crossing(nodeR[nextOut], r0, r1, dr0, rate[0], phi0, at[2], dphi0, rate[2], t0, h)
        crossOut[row + nextOut] = cut[0]
        timeOut[row + nextOut] = cut[1]
        if (outLow[slot] < 0) outLow[slot] = nextOut
        outHigh[slot] = nextOut
        nextOut++
      }
      if (nextOut >= radii) return
    }
    if (taken) {
      rayGone[slot] = 1
      return
    }
    if (Math.abs(at[2]) > MOST_TURN) {
      rayGone[slot] = 2
      return
    }
  }
}

// The straight way across the sheet from the flash to the place of radius `node` at `phi` round the hole from it
function wayAt (node: number, phi: number) {
  const seen = nodeSeen[node]
  return Math.sqrt(Math.max(seen * seen + flashSeen * flashSeen - 2 * seen * flashSeen * Math.cos(phi), 0))
}

// Whether rays k and l part so that the places between them are not covered: where both cross a radius, their
// crossings more than WIDEST nodes' angles apart; or one comes more than FOLD_NODES nodes nearer the hole or
// goes as much farther out, or is taken alone. Two rays both stopped for the way they had gone round end where
// they end: what lies past it is no first light
function parted (k: number, l: number, widest: number) {
  if (Math.abs(inLow[k] - inLow[l]) > FOLD_NODES || rayGone[k] !== rayGone[l]) return true
  if ((outLow[k] < 0) !== (outLow[l] < 0)) return true
  if (outLow[k] >= 0 && Math.abs(outLow[k] - outLow[l]) > FOLD_NODES) return true
  if (outLow[k] >= 0 && rayGone[k] !== 2 && Math.abs(outHigh[k] - outHigh[l]) > FOLD_NODES) return true
  const rk = k * fieldRadii
  const rl = l * fieldRadii
  for (let i = Math.max(inLow[k], inLow[l]); i <= flashNode; i++) {
    if (Math.abs(crossIn[rk + i] - crossIn[rl + i]) > widest) return true
  }
  if (outLow[k] >= 0) {
    const top = Math.min(outHigh[k], outHigh[l])
    for (let i = Math.max(outLow[k], outLow[l]); i <= top; i++) {
      if (Math.abs(crossOut[rk + i] - crossOut[rl + i]) > widest) return true
    }
  }
  return false
}

// The first light's delay along radius `node` between two crossings of the pair whose first ray is `pair`,
// (phi, time in M) a and b: the nodes of the rows between them take the delay over the straight way read
// between theirs, where it is earlier, and keep which pair laid it and how far its two delays stand apart
let laying: Float32Array = new Float32Array(0)
let layRows = 0
let layPair = new Int32Array(0)
let laySpread = new Float32Array(0)
function layBetween (node: number, phiA: number, timeA: number, phiB: number, timeB: number, widest: number, pair: number) {
  if (!(Math.abs(phiB - phiA) <= widest)) return
  const delayA = timeA / THROAT_M - wayAt(node, phiA)
  const delayB = timeB / THROAT_M - wayAt(node, phiB)
  const spread = Math.abs(delayB - delayA)
  const low = Math.min(phiA, phiB)
  const high = Math.max(phiA, phiB)
  const turn = layRows - 1
  const step = 2 * Math.PI / turn
  const first = Math.ceil((low + Math.PI) / step)
  const last = Math.floor((high + Math.PI) / step)
  for (let n = first; n <= last; n++) {
    const phi = -Math.PI + n * step
    const delay = high > low ? delayA + (phi - phiA) / (phiB - phiA) * (delayB - delayA) : Math.min(delayA, delayB)
    const row = ((n % turn) + turn) % turn
    for (let twice = 0; twice < (row === 0 ? 2 : 1); twice++) {
      const at = (twice === 0 ? row : turn) * fieldRadii + node
      if (delay < laying[at]) {
        laying[at] = delay
        layPair[at] = pair
        laySpread[at] = spread
      }
    }
  }
}

// Lays the first light at each node from every pair of neighbours among the `count` rays
function layField (count: number, widest: number) {
  const radii = fieldRadii
  for (let k = 0; k < count; k++) {
    const l = rayNext[k]
    const rk = k * radii
    const rl = l * radii
    for (let i = Math.max(inLow[k], inLow[l]); i <= flashNode; i++) layBetween(i, crossIn[rk + i], timeIn[rk + i], crossIn[rl + i], timeIn[rl + i], widest, k)
    if (outLow[k] >= 0 && outLow[l] >= 0) {
      const top = Math.min(outHigh[k], outHigh[l])
      for (let i = Math.max(outLow[k], outLow[l]); i <= top; i++) layBetween(i, crossOut[rk + i], timeOut[rk + i], crossOut[rl + i], timeOut[rl + i], widest, k)
    }
    // Where one turns back short of a radius the other crosses both ways, the light that only touches it lies
    // between that one's two crossings
    for (let side = 0; side < 2; side++) {
      const one = side === 0 ? k : l
      const other = side === 0 ? l : k
      if (outLow[one] < 0) continue
      const ro = one * radii
      const top = Math.min(outHigh[one], flashNode)
      for (let i = Math.max(inLow[one], outLow[one]); i <= top; i++) {
        const otherIn = i >= inLow[other] && i <= flashNode
        const otherOut = outLow[other] >= 0 && i >= outLow[other] && i <= outHigh[other]
        if (!otherIn && !otherOut) layBetween(i, crossIn[ro + i], timeIn[ro + i], crossOut[ro + i], timeOut[ro + i], Math.PI, k)
      }
    }
  }
}

/**
 * Light Front's field round a hole spinning at `spin` (chi, its size) along the sheet's normal, for a flash
 * `flash` throat radii from the hole on the sheet, out to `reach`: into `delay`, `radii` a row and `rows` rows
 * of angle from -pi to pi round the hole from the flash's side (above 0 with the spin), the first light's time
 * less the straight way across the sheet, in throat radii (`unreached` where none comes). The radii are even in
 * the logarithm of the distance from KERR_FIELD_FROM of the throat's rim; their ends go into `ends` (ln of
 * each), and that shift of the radius after them. Returns the rays sent, 0 for a flash at the throat or within
 * it
 */
export function solveKerrField (delay: Float32Array, radii: number, rows: number, flash: number, reach: number, spin: number, unreached: number, ends: Float64Array) {
  const a = Math.min(Math.abs(spin), 0.99999)
  const rim = kerrSheetThroat(a)
  if (!(flash > rim * 1.0001)) return 0
  if (fieldRadii !== radii) {
    fieldRadii = radii
    crossIn = new Float32Array(KERR_FIELD_RAYS * radii)
    timeIn = new Float32Array(KERR_FIELD_RAYS * radii)
    crossOut = new Float32Array(KERR_FIELD_RAYS * radii)
    timeOut = new Float32Array(KERR_FIELD_RAYS * radii)
    nodeR = new Float64Array(radii)
    nodeSeen = new Float64Array(radii)
  }
  spinA = a
  const shift = KERR_FIELD_FROM * rim
  const inner = Math.log(rim * (1 + RIM_ROOM) - shift)
  const outer = Math.log(Math.max(reach, flash * 1.25, rim * 2) - shift)
  const logStep = (outer - inner) / (radii - 1)
  flashR = kerrRadiusAt(flash, a)
  flashNode = -1
  for (let i = 0; i < radii; i++) {
    nodeSeen[i] = shift + Math.exp(inner + i * logStep)
    nodeR[i] = kerrRadiusAt(nodeSeen[i], a)
    if (nodeR[i] < flashR) flashNode = i
  }
  ends[0] = inner
  ends[1] = outer
  ends[2] = shift
  // The fan; the rays between neighbours that part; then, round by round, between the neighbours that laid a
  // node's first light with delays more than DELAY_PART apart, and again between any of theirs that part
  let count = FIRST_RAYS
  const angle = 2 * Math.PI / (rows - 1)
  const widest = WIDEST * angle
  flashSeen = flash
  laying = delay
  layRows = rows
  if (layPair.length < radii * rows) {
    layPair = new Int32Array(radii * rows)
    laySpread = new Float32Array(radii * rows)
  }
  const queue = splits.length
  let head = 0
  let tail = 0
  for (let ray = 0; ray < FIRST_RAYS; ray++) {
    traceFieldRay(ray, -Math.PI + (ray + 0.5) * 2 * Math.PI / FIRST_RAYS)
    rayNext[ray] = (ray + 1) % FIRST_RAYS
    splits[tail++ % queue] = ray
  }
  // Sends a ray between k and its neighbour; false once the field sends no more
  const split = (k: number) => {
    const l = rayNext[k]
    let gap = rayPsi[l] - rayPsi[k]
    if (gap <= 0) gap += 2 * Math.PI
    if (count >= KERR_FIELD_RAYS || gap < KERR_LEAST_GAP) return false
    const m = count++
    let psi = rayPsi[k] + 0.5 * gap
    if (psi > Math.PI) psi -= 2 * Math.PI
    traceFieldRay(m, psi)
    rayNext[m] = l
    rayNext[k] = m
    splits[tail++ % queue] = k
    splits[tail++ % queue] = m
    return true
  }
  for (let round = 0; round <= REFINE_ROUNDS; round++) {
    while (head < tail) {
      const k = splits[head++ % queue]
      if (parted(k, rayNext[k], widest)) split(k)
    }
    delay.fill(unreached, 0, radii * rows)
    layField(count, widest)
    if (round === REFINE_ROUNDS) break
    // Each pair that laid a first light whose delays part, split once this round
    const marked = rayGone
    let any = false
    for (let at = 0; at < radii * rows; at++) {
      if (laying[at] < unreached && laySpread[at] > DELAY_PART && (marked[layPair[at]] & 4) === 0) {
        marked[layPair[at]] |= 4
        splits[tail++ % queue] = layPair[at]
        any = true
      }
    }
    if (!any) break
    const from = head
    const to = tail
    for (let n = from; n < to; n++) {
      const k = splits[n % queue]
      marked[k] &= 3
      split(k)
    }
    head = to
  }
  return count
}

export { THROAT_M as KERR_THROAT_M, kerrSheetThroat }
