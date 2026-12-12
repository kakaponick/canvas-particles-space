// The pair's clock as light keeps it (F27): where the two holes of a pair stand, how they move and how each spins
// at any moment of the pair's time, from the pair as it stands at one moment, by the laws the scene's pair keeps
// from step to step (companion.ts): Peters' closing, a(t)^4 = C (t_c - t), with the phase Kepler's rate turns over
// it, omega = k / max(a, F)^1.5 (closedPhase's law, Orbit Floor F holding the rate); the orbit's plane and the
// spins carried by simple precession (precessionTurn's law, E41): turned at w = P (L m + S) / max(a, F)^3 in the
// frame they stood in at the clock's own moment, L = lean sqrt(max(a, F)) along the plane's normal m and S the
// spins' sum as they then stood, the plane with no turn of its own about its normal, the phase counted in it so
// carried; and one hole from the moment the two merge, the gap's fourth power spent, of the mass and spin the two
// leave, moving at the waves' kick once the scene holds one.
//
// What light needs of a hole is where it stands, its velocity, its acceleration and that one's rate (pair_metric.ts:
// the metric's motion terms), and its spin. The places are the laws' own, and the rest their exact rates: the
// carried frame R turns at w, R' = R [w]x; the line between the two is R turned about m by the phase less the twist,
// and turns at Omega = R (g S_perp + omega m), g = P / max(a, F)^3 and S_perp the spins' sum square to m; its gap
// moves at a'; and each rate is the one before taken on, (R x)' = R (w x x + x'), to the third rates of a and
// omega and the second of w.
//
// Lengths in the units the clock is handed (the echo's: the main hole's r_s), times in the pair's own time of the
// world's light (Orbit Speed in the rates).

import { carry, carryNone, precessionAbove, precessionReach, precessionTurn } from './companion'

// A clock at a moment, its "reference": Kepler's k, signed, about the plane's normal; C, the rate the gap's fourth
// power falls at (0 without Inspiral); the Orbit Floor F; when the two merge, t_c, from the reference (Infinity:
// never; at or below 0: they are one already); the gap at the reference while C is 0; P, the precession's rate
// over |J| / max(a, F)^3 (0 while the plane does not turn); L's lean; S, the spins summed as precessPair sums them;
// the plane's normal m and the line from the main hole to the second in that plane; each hole's spin, chi along its
// axis; and the hole the two leave: its size (0 where they never merge, whatever t_c says), its spin, its place
// from the pair's centre at the reference and its velocity, the kick. S, m, the line and the spins as they stand at
// the clock's own moment, the reference or the merger if that came first, which the clock carries them from
export const PAIR_CLOCK = {
  kepler: 0, closing: 1, floor: 2, merger: 3, gap: 4, precess: 5, lean: 6, total: 7, base: 10, line: 13, spins: 16,
  mergedSize: 22, mergedSpin: 23, mergedAt: 26, kick: 29, length: 32
} as const

// The clock's vectors, which turn with a frame the clock is laid in
export const CLOCK_VECTORS = [
  PAIR_CLOCK.total, PAIR_CLOCK.base, PAIR_CLOCK.line, PAIR_CLOCK.spins, PAIR_CLOCK.spins + 3, PAIR_CLOCK.mergedSpin, PAIR_CLOCK.mergedAt, PAIR_CLOCK.kick
] as const

// What clockHoles hands back: each hole's place, velocity, acceleration, that one's rate and spin, the main hole's
// first, and their sizes (the second's 0 once the two are one)
export const CLOCK_HOLES = { places: 0, speeds: 6, falls: 12, jerks: 18, spins: 24, sizes: 30, length: 32 } as const

/** Whether a clock moves the pair as a circle would not: it closes, it turns its plane or the two merge. */
export const clockOn = (clock: ArrayLike<number>, at: number) =>
  clock[at + PAIR_CLOCK.closing] > 0 || clock[at + PAIR_CLOCK.precess] !== 0 || clock[at + PAIR_CLOCK.mergedSize] > 0

/** When the two merge, from the clock's reference: never where it holds no hole they leave. */
export const clockMerger = (clock: ArrayLike<number>, at: number) =>
  clock[at + PAIR_CLOCK.mergedSize] > 0 ? clock[at + PAIR_CLOCK.merger] : Infinity

// (1 - (1 - x)^p) / (p x), 1 at x 0: the share of a span's start the closed forms keep, written so no digit is lost
// where little of it closes
function kept (x: number, p: number) {
  return x === 0 ? 1 : -Math.expm1(p * Math.log1p(-x)) / (p * x)
}

/**
 * The turn of the orbit between the moments `from` and `to` of a clock, both before the merger: omega integrated
 * over Peters' closing above the floor in closed form, taken from the span's start so a short span loses no digits;
 * at the floor's rate below it.
 */
export function clockPhase (clock: ArrayLike<number>, at: number, from: number, to: number) {
  const C = PAIR_CLOCK
  if (to === from) return 0
  const sign = to > from ? 1 : -1
  const lo = Math.min(from, to)
  const hi = Math.max(from, to)
  const k = clock[at + C.kepler]
  const F = clock[at + C.floor]
  const rate = clock[at + C.closing]
  const held = Math.max(clock[at + C.gap], F)
  if (!(rate > 0)) return sign * k / (held * Math.sqrt(held)) * (hi - lo)
  const merger = clockMerger(clock, at)
  // Above the floor until the gap's fourth power falls to F's
  const floorAt = merger - F * F * F * F / rate
  let swept = 0
  const top = Math.min(hi, floorAt)
  if (lo < top) {
    const start = rate * (merger - lo)
    const span = top - lo
    const x = rate * span / start
    const a = Math.sqrt(Math.sqrt(start))
    swept += k / (a * Math.sqrt(a)) * span * kept(x, 0.625)
  }
  if (hi > floorAt) swept += k / (F * Math.sqrt(F)) * (hi - Math.max(lo, floorAt))
  return sign * swept
}

// The carried turn from a clock's own moment. Below the floor its rate stands still and the turn is closed;
// above it, in the root of the gap s, it is carried from checkpoints CARRY_TURN radians of precessionReach apart,
// laid from where the clock's own moment meets the region above the floor on into the past, and on toward the floor,
// as far as they are asked, each span in CARRY_PIECES pieces: the turn to any moment is its span's checkpoint
// carried on by those pieces, the same however the moments are asked and smooth across a span, and a moment as far
// back as the light asks costs what the turn there does, not its seconds. Past CHECKS a moment is carried on from
// the last in as many pieces as it asks. The clock they were laid for (CHECK_KEY: its P, lean, S, m, C, t_c, gap
// and F)
const CARRY_TURN = 0.1
const CARRY_PIECES = 5
const CHECKS = 4096
const checks = new Float64Array(5 * (2 * CHECKS + 1))
const checkRoots = new Float64Array(2 * CHECKS + 1)
const CHECK_KEY = [5, 6, 7, 8, 9, 10, 11, 12, 1, 3, 4, 2] as const
const checkKey = new Float64Array(CHECK_KEY.length)
let checkUp = -1
let checkDown = 0
// What the checkpoints are laid from: the root of the gap and its reach there, the bound on the root toward the floor,
// and the turn from the clock's own moment back to there (the region below the floor, closed)
let checkRoot = 0
let checkReach = 0
let checkSpins = 0
const checkLead = new Float64Array(5)
// The turn from the clock's own moment to the one last asked (CARRIED: the quaternion and the twist)
const carriedAt = new Float64Array(5)

// precessionTurn of a clock from `start` to `end`, onto `turn` at `to`
function clockTurnOn (clock: ArrayLike<number>, at: number, turn: Float64Array, to: number, start: number, end: number) {
  const C = PAIR_CLOCK
  precessionTurn(
    turn, to, clock[at + C.precess], clock[at + C.lean], clock[at + C.base], clock[at + C.base + 1], clock[at + C.base + 2],
    clock[at + C.total], clock[at + C.total + 1], clock[at + C.total + 2], clock[at + C.closing], clockMerger(clock, at),
    clock[at + C.gap], clock[at + C.floor], start, end
  )
}

// precessionAbove of a clock from the root `s0` to `s1`, onto `turn` at `to`
function clockAboveOn (clock: ArrayLike<number>, at: number, turn: Float64Array, to: number, s0: number, s1: number, pieces: number) {
  const C = PAIR_CLOCK
  precessionAbove(
    turn, to, clock[at + C.precess], clock[at + C.lean], clock[at + C.base], clock[at + C.base + 1], clock[at + C.base + 2],
    clock[at + C.total], clock[at + C.total + 1], clock[at + C.total + 2], clock[at + C.closing], s0, s1, pieces
  )
}

// The root whose reach is `reach`, by Newton's steps from `s` (the reach climbs with the root)
function rootOfReach (clock: ArrayLike<number>, at: number, reach: number, s: number) {
  const C = PAIR_CLOCK
  const P = clock[at + C.precess]
  const lean = clock[at + C.lean]
  const rate = clock[at + C.closing]
  const scale = Math.abs(8 * P / rate)
  for (let step = 0; step < 40; step++) {
    const off = precessionReach(P, lean, checkSpins, rate, s) - reach
    const slope = scale * (Math.abs(lean) * s * s + checkSpins * s)
    const next = Math.max(s - off / slope, s / 2)
    if (Math.abs(next - s) <= 1e-15 * s) return next
    s = next
  }
  return s
}

// Quaternion a x b of `out` at `to` and `b` at `from`, with the twists added, into `out` at `to`
function composeInto (out: Float64Array, to: number, b: Float64Array, from: number) {
  const aw = out[to]
  const ax = out[to + 1]
  const ay = out[to + 2]
  const az = out[to + 3]
  const bw = b[from]
  const bx = b[from + 1]
  const by = b[from + 2]
  const bz = b[from + 3]
  out[to] = aw * bw - ax * bx - ay * by - az * bz
  out[to + 1] = aw * bx + ax * bw + ay * bz - az * by
  out[to + 2] = aw * by - ax * bz + ay * bw + az * bx
  out[to + 3] = aw * bz + ax * by - ay * bx + az * bw
  out[to + 4] += b[from + 4]
}

// The checkpoint `k` (from -CHECKS to CHECKS) laid, and those between it and the first
function checkTo (clock: ArrayLike<number>, at: number, k: number) {
  while (k > checkUp) {
    const from = 5 * (CHECKS + checkUp)
    const s = checkRoots[CHECKS + checkUp]
    const next = rootOfReach(clock, at, checkReach + (checkUp + 1) * CARRY_TURN, s)
    checks.copyWithin(from + 5, from, from + 5)
    clockAboveOn(clock, at, checks, from + 5, s, next, CARRY_PIECES)
    checkRoots[CHECKS + checkUp + 1] = next
    checkUp++
  }
  while (k < -checkDown) {
    const from = 5 * (CHECKS - checkDown)
    const s = checkRoots[CHECKS - checkDown]
    const next = Math.max(rootOfReach(clock, at, checkReach - (checkDown + 1) * CARRY_TURN, s), checkRoot * 1e-3)
    checks.copyWithin(from - 5, from, from + 5)
    clockAboveOn(clock, at, checks, from - 5, s, next, CARRY_PIECES)
    checkRoots[CHECKS - checkDown - 1] = next
    checkDown++
  }
}

// The turn about the unit (kx, ky, kz) by `angle` in the clock's own frame, before the turn at `to` of `turn`
function turnBefore (turn: Float64Array, to: number, kx: number, ky: number, kz: number, angle: number) {
  const half = Math.sin(angle / 2)
  const aw = Math.cos(angle / 2)
  const ax = kx * half
  const ay = ky * half
  const az = kz * half
  const bw = turn[to]
  const bx = turn[to + 1]
  const by = turn[to + 2]
  const bz = turn[to + 3]
  turn[to] = aw * bw - ax * bx - ay * by - az * bz
  turn[to + 1] = aw * bx + ax * bw + ay * bz - az * by
  turn[to + 2] = aw * by - ax * bz + ay * bw + az * bx
  turn[to + 3] = aw * bz + ax * by - ay * bx + az * bw
}

// Gauss and Legendre's five points on -1 to 1 and their weights
const NODES = [-0.906179845938664, -0.5384693101056831, 0, 0.5384693101056831, 0.906179845938664]
const WEIGHTS = [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891]
const farM = new Float64Array(3)
const farS = new Float64Array(3)

// Past the last checkpoint, CHECKS CARRY_TURN radians of turn from the clock's own moment, the turn the light asks
// of a pair as far back as the march may go (a gap 160 r_s and more round the closest pair, 1e7 r_s / c back and
// on) is carried on from the last checkpoint `cap` at the root `from` to the root `to` by simple precession
// averaged over a round: J kept, L's cone opening as L grows, cos theta = (L + S . m) / |J|, the plane turned about J
// by the integral of P |J| / h^3 and about J x m by theta's change, the twist k (lean s^3 / 3 + S . m s^2 / 2).
// A simplification, with its three facts, taken on 12.12.2026 under the operator's standing word (09.12.2026):
// what it leaves out is J's nutation, the wobble of J about its round's mean as the waves take L down along m,
// L' sin theta / (Omega_p |J|), of the order (M / a)^1.5: 3e-4 rad at 160 r_s, 2e-5 at 1 000 round the closest
// equal pair, its spin 0.5 at 70 degrees to the orbit. Where it stops
// holding: nowhere within CHECKS CARRY_TURN (409) radians of the clock's own moment, which every law's pair and
// a film's light span keep to; beyond, off by that nutation. What nature's would cost: the turn's pieces over the
// whole of the light's way back, 5 a tenth of a radian, 2e5 rad at 1e16 r_s / c: without bound
function carryFar (clock: ArrayLike<number>, at: number, from: number, to: number) {
  const C = PAIR_CLOCK
  const P = clock[at + C.precess]
  const lean = clock[at + C.lean]
  const rate = clock[at + C.closing]
  const k = -8 * P / rate
  const along = clock[at + C.base] * clock[at + C.total] + clock[at + C.base + 1] * clock[at + C.total + 1] + clock[at + C.base + 2] * clock[at + C.total + 2]
  carry(carriedAt, 0, clock[at + C.base], clock[at + C.base + 1], clock[at + C.base + 2], farM, 0)
  carry(carriedAt, 0, clock[at + C.total], clock[at + C.total + 1], clock[at + C.total + 2], farS, 0)
  const L0 = lean * from
  let jx = L0 * farM[0] + farS[0]
  let jy = L0 * farM[1] + farS[1]
  let jz = L0 * farM[2] + farS[2]
  const square = checkSpins * checkSpins
  const length = (s: number) => Math.sqrt(Math.max(lean * lean * s * s + 2 * lean * s * along + square, 0))
  const j0 = length(from)
  jx /= j0
  jy /= j0
  jz /= j0
  // The cone's opening, from the axis J x m
  let nx = jy * farM[2] - jz * farM[1]
  let ny = jz * farM[0] - jx * farM[2]
  let nz = jx * farM[1] - jy * farM[0]
  const sine = Math.sqrt(nx * nx + ny * ny + nz * nz)
  const opening = (s: number) => Math.acos(Math.min(1, Math.max(-1, (lean * s + along) / length(s))))
  if (sine > 1e-12) {
    nx /= sine
    ny /= sine
    nz /= sine
    turnBefore(carriedAt, 0, nx, ny, nz, opening(to) - opening(from))
  }
  // The turn about J, the integral of k s |J| over the root, in pieces each twice the last
  let turned = 0
  let lo = from
  while (lo !== to) {
    const hi = to > lo ? Math.min(to, 2 * lo) : Math.max(to, lo / 2)
    for (let node = 0; node < 5; node++) {
      const s = (lo + hi) / 2 + NODES[node] * (hi - lo) / 2
      turned += WEIGHTS[node] * (hi - lo) / 2 * k * s * length(s)
    }
    lo = hi
  }
  turnBefore(carriedAt, 0, jx, jy, jz, turned)
  carriedAt[4] += k * (lean * (to * to * to - from * from * from) / 3 + along * (to * to - from * from) / 2)
}

// The turn precession carries a clock's pair by from its own moment to `tau`, into carriedAt
function carriedTo (clock: ArrayLike<number>, at: number, tau: number) {
  const C = PAIR_CLOCK
  carryNone(carriedAt)
  const P = clock[at + C.precess]
  const merger = clockMerger(clock, at)
  const since = Math.min(0, merger)
  const rate = clock[at + C.closing]
  tau = Math.min(tau, merger)
  if (P === 0 || tau === since) return carriedAt
  const F = clock[at + C.floor]
  const floorAt = rate > 0 ? merger - F * F * F * F / rate : -Infinity
  // Wholly below the floor, or a gap that stands still: closed
  if (tau >= floorAt && since >= floorAt) {
    clockTurnOn(clock, at, carriedAt, 0, since, tau)
    return carriedAt
  }
  let same = checkUp >= 0
  for (let k = 0; k < CHECK_KEY.length; k++) {
    if (checkKey[k] !== clock[at + CHECK_KEY[k]]) same = false
    checkKey[k] = clock[at + CHECK_KEY[k]]
  }
  if (!same) {
    // Laid from the clock's own moment, or from the floor if that moment is below it, the turn there closed
    const start = Math.min(since, floorAt)
    carryNone(checkLead)
    if (since > floorAt) clockTurnOn(clock, at, checkLead, 0, since, floorAt)
    checkSpins = Math.hypot(clock[at + C.total], clock[at + C.total + 1], clock[at + C.total + 2])
    checkRoot = Math.sqrt(Math.sqrt(Math.sqrt(rate * (merger - start))))
    checkReach = precessionReach(P, clock[at + C.lean], checkSpins, rate, checkRoot)
    checkUp = 0
    checkDown = 0
    checkRoots[CHECKS] = checkRoot
    carryNone(checks, 5 * CHECKS)
  }
  // Above the floor the root that moment stands at; below it the floor's, and the rest closed
  const s = Math.sqrt(Math.sqrt(Math.sqrt(rate * (merger - Math.min(tau, floorAt)))))
  const off = (precessionReach(P, clock[at + C.lean], checkSpins, rate, s) - checkReach) / CARRY_TURN
  const k = Math.max(-CHECKS, Math.min(CHECKS, Math.trunc(off)))
  const next = off > 0 ? Math.min(k + 1, CHECKS) : Math.max(k - 1, -CHECKS)
  checkTo(clock, at, next)
  for (let c = 0; c < 5; c++) carriedAt[c] = checkLead[c]
  composeInto(carriedAt, 0, checks, 5 * (CHECKS + k))
  if (Math.abs(off) > CHECKS) carryFar(clock, at, checkRoots[CHECKS + k], s)
  else clockAboveOn(clock, at, carriedAt, 0, checkRoots[CHECKS + k], s, next !== k ? CARRY_PIECES : 0)
  if (tau > floorAt) clockTurnOn(clock, at, carriedAt, 0, floorAt, tau)
  const norm = Math.hypot(carriedAt[0], carriedAt[1], carriedAt[2], carriedAt[3])
  for (let c = 0; c < 4; c++) carriedAt[c] /= norm
  return carriedAt
}

// Scratch numbers: a frame allocates none. Vectors of v by their first number: the line before the turn, the line
// and its three rates, Omega and its two, w and its rate, the line's turn in the carried frame and its two, two at
// hand
const v = new Float64Array(48)
const E = 0
const U = 3
const OM = 15
const W = 24
const B = 30
const TMP = 39
const TMP2 = 42

// Rodrigues: `vector` (x, y, z) turned by `angle` about the unit (kx, ky, kz), into `out` at `to`
function turnInto (out: Float64Array, to: number, kx: number, ky: number, kz: number, angle: number, x: number, y: number, z: number) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const along = (kx * x + ky * y + kz * z) * (1 - cos)
  out[to] = x * cos + (ky * z - kz * y) * sin + kx * along
  out[to + 1] = y * cos + (kz * x - kx * z) * sin + ky * along
  out[to + 2] = z * cos + (kx * y - ky * x) * sin + kz * along
}

// a x b into `to`, all of v
function crossInto (to: number, a: number, b: number) {
  const x = v[a + 1] * v[b + 2] - v[a + 2] * v[b + 1]
  const y = v[a + 2] * v[b] - v[a] * v[b + 2]
  const z = v[a] * v[b + 1] - v[a + 1] * v[b]
  v[to] = x
  v[to + 1] = y
  v[to + 2] = z
}

// The spin of the hole the two leave, as the clock holds it, carried as the spins are up to the merger, into `out`
// from `to`
function mergedSpin (clock: ArrayLike<number>, at: number, out: Float64Array, to: number) {
  const C = PAIR_CLOCK
  carriedTo(clock, at, clockMerger(clock, at))
  carry(carriedAt, 0, clock[at + C.mergedSpin], clock[at + C.mergedSpin + 1], clock[at + C.mergedSpin + 2], out, to)
}

// What layLine leaves beside the line: the gap and its three rates, and how fast the plane and the spins turn
const gapRates = new Float64Array(4)
let spinRate = 0

// The line from the main hole to the second that a clock holds `tau` after its reference, before the merger, and
// its three rates into v from U, the gap and its rates into gapRates, and the turn that carried them in carriedAt
function layLine (clock: ArrayLike<number>, at: number, tau: number) {
  const C = PAIR_CLOCK
  const merger = clockMerger(clock, at)
  const rate = clock[at + C.closing]
  const F = clock[at + C.floor]
  // The gap and its rates
  let a = clock[at + C.gap]
  let da = 0
  let dda = 0
  let ddda = 0
  if (rate > 0) {
    const left = merger - tau
    a = Math.sqrt(Math.sqrt(rate * left))
    da = -a / (4 * left)
    dda = -3 * a / (16 * left * left)
    ddda = -21 * a / (64 * left * left * left)
  }
  const above = rate > 0 && a > F
  const held = Math.max(a, F)
  // The orbit's rate and its rates
  const k = clock[at + C.kepler]
  const omega = k / (held * Math.sqrt(held))
  const dOmega = above ? -1.5 * omega * da / a : 0
  const ddOmega = above ? -1.5 * (dOmega * da + omega * dda - omega * da * da / a) / a : 0
  // How far the orbit has turned since the clock's own moment, the reference or the merger, and the turn that
  // carried the plane and the spins there
  const since = Math.min(0, merger)
  const phase = clockPhase(clock, at, since, tau)
  carriedTo(clock, at, tau)
  // In the frame of the clock's own moment: w = f m + g S, f = P lean h^-2.5 and g = P h^-3, and its rate; the
  // line's turn there, g S_perp + omega m, and its two rates
  const P = clock[at + C.precess]
  const g = P / (held * held * held)
  const f = g * clock[at + C.lean] * Math.sqrt(held)
  const g1 = above ? -3 * g * da / a : 0
  const f1 = above ? -2.5 * f * da / a : 0
  const g2 = above ? -3 * (g1 * da + g * dda - g * da * da / a) / a : 0
  const mx = clock[at + C.base]
  const my = clock[at + C.base + 1]
  const mz = clock[at + C.base + 2]
  const along = mx * clock[at + C.total] + my * clock[at + C.total + 1] + mz * clock[at + C.total + 2]
  for (let c = 0; c < 3; c++) {
    const m = clock[at + C.base + c]
    const S = clock[at + C.total + c]
    const square = S - along * m
    v[W + c] = f * m + g * S
    v[W + 3 + c] = f1 * m + g1 * S
    v[B + c] = g * square + omega * m
    v[B + 3 + c] = g1 * square + dOmega * m
    v[B + 6 + c] = g2 * square + ddOmega * m
  }
  spinRate = Math.sqrt(v[W] * v[W] + v[W + 1] * v[W + 1] + v[W + 2] * v[W + 2])
  // Its rates as the carried frame sees them: y = w x b + b', and y' + w x y
  crossInto(TMP, W, B)
  for (let c = 0; c < 3; c++) v[TMP + c] += v[B + 3 + c]
  crossInto(TMP2, W + 3, B)
  crossInto(OM, W, B + 3)
  for (let c = 0; c < 3; c++) v[TMP2 + c] += v[OM + c] + v[B + 6 + c]
  crossInto(OM, W, TMP)
  for (let c = 0; c < 3; c++) v[TMP2 + c] += v[OM + c]
  // Omega and its two rates, carried
  carry(carriedAt, 0, v[B], v[B + 1], v[B + 2], v, OM)
  carry(carriedAt, 0, v[TMP], v[TMP + 1], v[TMP + 2], v, OM + 3)
  carry(carriedAt, 0, v[TMP2], v[TMP2 + 1], v[TMP2 + 2], v, OM + 6)
  // The line: turned about m by the phase less the twist from where the clock holds it, then carried; its rates
  // u' = Omega x u, u'' = Omega' x u + Omega x u', u''' = Omega'' x u + 2 Omega' x u' + Omega x u''
  turnInto(v, E, mx, my, mz, phase - carriedAt[4], clock[at + C.line], clock[at + C.line + 1], clock[at + C.line + 2])
  carry(carriedAt, 0, v[E], v[E + 1], v[E + 2], v, U)
  crossInto(U + 3, OM, U)
  crossInto(U + 6, OM + 3, U)
  crossInto(TMP, OM, U + 3)
  for (let c = 0; c < 3; c++) v[U + 6 + c] += v[TMP + c]
  crossInto(U + 9, OM + 6, U)
  crossInto(TMP, OM + 3, U + 3)
  crossInto(TMP2, OM, U + 6)
  for (let c = 0; c < 3; c++) v[U + 9 + c] += 2 * v[TMP + c] + v[TMP2 + c]
  gapRates[0] = a
  gapRates[1] = da
  gapRates[2] = dda
  gapRates[3] = ddda
}

/**
 * The pair a clock (laid in `clock` from `at`, PAIR_CLOCK) holds `tau` after its reference, its centre (cx, cy,
 * cz), the main hole's size `size1` and the second's `size2` before they merge: each hole's place, velocity,
 * acceleration, that one's rate, spin and size, into `out` (CLOCK_HOLES). Allocates nothing.
 */
export function clockHoles (clock: ArrayLike<number>, at: number, cx: number, cy: number, cz: number, size1: number, size2: number, tau: number,
  out: Float64Array) {
  const C = PAIR_CLOCK
  const H = CLOCK_HOLES
  const merger = clockMerger(clock, at)
  if (tau >= merger) {
    // One hole, of the mass and spin the two leave, carried by the kick
    for (let c = 0; c < 3; c++) {
      const kick = clock[at + C.kick + c]
      const place = (c === 0 ? cx : c === 1 ? cy : cz) + clock[at + C.mergedAt + c] + kick * tau
      out[H.places + c] = place
      out[H.places + 3 + c] = place
      out[H.speeds + c] = kick
      out[H.speeds + 3 + c] = kick
      out[H.falls + c] = 0
      out[H.falls + 3 + c] = 0
      out[H.jerks + c] = 0
      out[H.jerks + 3 + c] = 0
      out[H.spins + 3 + c] = 0
    }
    mergedSpin(clock, at, out, H.spins)
    out[H.sizes] = clock[at + C.mergedSize]
    out[H.sizes + 1] = 0
    return out
  }
  layLine(clock, at, tau)
  const a = gapRates[0]
  const da = gapRates[1]
  const dda = gapRates[2]
  const ddda = gapRates[3]
  // Each hole along the line by its share of the mass, the main one back along it
  const mass = size1 + size2
  for (let h = 0; h < 2; h++) {
    const share = h === 0 ? -size2 / mass : size1 / mass
    const d = share * a
    const dd = share * da
    const ddd = share * dda
    const dddd = share * ddda
    out[H.places + 3 * h] = cx + d * v[U]
    out[H.places + 3 * h + 1] = cy + d * v[U + 1]
    out[H.places + 3 * h + 2] = cz + d * v[U + 2]
    for (let c = 0; c < 3; c++) {
      out[H.speeds + 3 * h + c] = dd * v[U + c] + d * v[U + 3 + c]
      out[H.falls + 3 * h + c] = ddd * v[U + c] + 2 * dd * v[U + 3 + c] + d * v[U + 6 + c]
      out[H.jerks + 3 * h + c] = dddd * v[U + c] + 3 * ddd * v[U + 3 + c] + 3 * dd * v[U + 6 + c] + d * v[U + 9 + c]
    }
    const spin = at + C.spins + 3 * h
    carry(carriedAt, 0, clock[spin], clock[spin + 1], clock[spin + 2], out, H.spins + 3 * h)
  }
  out[H.sizes] = size1
  out[H.sizes + 1] = size2
  return out
}

// What clockLineAt hands back: the unit line from the main hole to the second and its three rates, and each hole's
// spin
export const CLOCK_LINE = { line: 0, spins: 12, length: 18 } as const

/**
 * The line a clock holds `tau` after its reference, before the merger: the unit line from the main hole to the
 * second and its three rates, and each hole's spin, into `out` (CLOCK_LINE). Allocates nothing.
 */
export function clockLineAt (clock: ArrayLike<number>, at: number, tau: number, out: Float64Array) {
  const C = PAIR_CLOCK
  layLine(clock, at, tau)
  for (let k = 0; k < 12; k++) out[CLOCK_LINE.line + k] = v[U + k]
  for (let h = 0; h < 2; h++) {
    const spin = at + C.spins + 3 * h
    carry(carriedAt, 0, clock[spin], clock[spin + 1], clock[spin + 2], out, CLOCK_LINE.spins + 3 * h)
  }
  return out
}

// The clock's table, which the card reads where it would work the clock out (F27): the line from the main hole to
// the second and each hole's spin at moments a step apart over the span the light asks the pair at, each with its
// rates, from which the card lays them at any moment between by Hermite's quintic: the line from its value and its
// first two rates, its rate from its first three, and so to its third from its third, fourth and fifth, each spin
// from its value and two rates. The gap is the closed form's own, a(t)^4 = C (t_c - t), on the card. A column a
// moment, each rate times the step to its power: rows 0 to 5 the line and its five rates in xyz, the main hole's
// spin in the w of 0 to 2 and the second's in that of 3 to 5; rows 6 and 7 the main hole's spin's rate and second
// rate, the second's rate in the w of 6 to 8, and its second rate in row 8. A table's moments in two runs, one
// above the Orbit Floor and one below it, where the orbit's rate stops changing and its rates step, each run's ends
// taken on its own side; the hole the two leave in the column after the last, its place from the centre at the
// clock's reference and its size, its kick and its spin. Two tables, the composite's and the sheet's, one above the
// other.
//
// The step: a run's step turns the line or a spin by CLOCK_TURN at most, judged from its rates at CLOCK_PROBES
// moments of the run; the line's fourth and fifth rates and the spins' two are the exact rates' differences over a
// fiftieth of the step, in doubles. Over the scenes the composite is timed in and the stepped pairs of the clock's
// laws (scripts/laws/echo.mjs, 11.12.2026), the table read in doubles held a hole's place, velocity and
// acceleration within one of a float's roundings of themselves, 2^-24, the acceleration's rate within two and the
// spins within 1.6, at 0.15 rad a step (0.25: the rate 8 and the spins 6.6); a card's floats add 1.6 to 144 times
// that reading it, so the table is a float's reach of the clock, no law left out. A table needing more moments than
// its columns takes a longer step, its error growing as the step's sixth power: the longest of those took 59.
export const CLOCK_TABLE = { rows: 9, columns: 1024, tables: 2 } as const
const CLOCK_TURN = 0.15
const CLOCK_DELTA = 0.02
// How many moments a run is judged at for its step
const CLOCK_PROBES = 17

// What the card is sent of a table, five rows of four: the frame it is read in (its three rows, the clock's frame
// turned to the reader's) with the closing's rate C, the merger, and the gap where the pair does not close; the run
// above the floor (where it starts, the steps a unit, below 0 where it is laid by the gap, its moments, and when the
// floor is reached, or +-1e30 where one run holds the span), and the run below (its first moment, the steps a unit
// of time, its moments, and the table's first row)
export const CLOCK_SPAN = {
  closing: 0, merger: 1, gap: 2, start: 3, per: 4, count: 5, split: 6, startBelow: 7, perBelow: 8, countBelow: 9, row: 10, length: 11
} as const

// The rates and spins at the moments a sample's differences are taken at, by their place in the stencil
const stencil = Array.from({ length: 4 }, () => new Float64Array(CLOCK_LINE.length))

// What a run is laid by: the moment; or, above the floor, the gap, as x = -a, which the line and the spins run
// smoothly in however fast the gap closes as the floor nears, and which a run takes where it needs fewer moments
// so (the moment keeps a card's floats where the gap closes little over the run: a float's t_c - t moves the gap's
// x by more than the moment's). The clock's merger and closing's rate while a table is laid
let layMerger = 0
let layClosing = 0
const runByGap = [false, false]

// The line and the spins at `x` of a run laid by the gap (`byGap`) or by the moment into `out` (CLOCK_LINE), the
// line's rates taken by x: by the gap the moment t_c - x^4 / C, and the rates by t's of x, dt/dx = -4 x^3 / C and
// its two
function lineIn (clock: ArrayLike<number>, at: number, byGap: boolean, x: number, out: Float64Array) {
  if (!byGap) return clockLineAt(clock, at, x, out)
  clockLineAt(clock, at, layMerger - x * x * x * x / layClosing, out)
  const t1 = -4 * x * x * x / layClosing
  const t2 = -12 * x * x / layClosing
  const t3 = -24 * x / layClosing
  const L = CLOCK_LINE.line
  for (let c = 0; c < 3; c++) {
    const u1 = out[L + 3 + c]
    const u2 = out[L + 6 + c]
    const u3 = out[L + 9 + c]
    out[L + 3 + c] = u1 * t1
    out[L + 6 + c] = u2 * t1 * t1 + u1 * t2
    out[L + 9 + c] = u3 * t1 * t1 * t1 + 3 * u2 * t1 * t2 + u1 * t3
  }
  return out
}

// How fast the line and the spins turn at `x` of a run laid by the gap or the moment, a unit of x: the line's rate
// and the share each rate gives the next, and the turn of the plane and the spins
function turnRate (clock: ArrayLike<number>, at: number, byGap: boolean, x: number) {
  const out = lineIn(clock, at, byGap, x, stencil[0])
  const L = CLOCK_LINE.line
  const n1 = Math.hypot(out[L + 3], out[L + 4], out[L + 5])
  const n2 = Math.hypot(out[L + 6], out[L + 7], out[L + 8])
  const n3 = Math.hypot(out[L + 9], out[L + 10], out[L + 11])
  const pace = byGap ? 4 * Math.abs(x * x * x) / layClosing : 1
  let rate = Math.max(n1, spinRate * pace)
  if (n1 > 0) rate = Math.max(rate, n2 / n1)
  if (n2 > 0) rate = Math.max(rate, n3 / n2)
  return rate
}

// The number at `k` of the stencil's moments: its first rate by their differences, along the run (`side` 0),
// forward from its first moment (1) or back from its last (-1), the moments `e` apart; and its second
function firstRate (k: number, side: number, e: number) {
  const s0 = stencil[0]
  const s1 = stencil[1]
  const s2 = stencil[2]
  return side === 0 ? (s1[k] - s2[k]) / (2 * e) : side * (-3 * s0[k] + 4 * s1[k] - s2[k]) / (2 * e)
}
function secondRate (k: number, side: number, e: number) {
  const s0 = stencil[0]
  const s1 = stencil[1]
  const s2 = stencil[2]
  const s3 = stencil[3]
  return side === 0 ? (s1[k] - 2 * s0[k] + s2[k]) / (e * e) : (2 * s0[k] - 5 * s1[k] + 4 * s2[k] - s3[k]) / (e * e)
}

// A number into a table's `data` (rows of CLOCK_TABLE.columns columns of four)
function put (data: Float32Array, row: number, column: number, part: number, value: number) {
  data[(row * CLOCK_TABLE.columns + column) * 4 + part] = value
}

// One column of the table: `x` of a run laid by the gap or the moment, its step `h`, the differences taken along
// the run (`side` 0), forward from its first moment (1) or back from its last (-1); into `data` at `column`
function clockSample (clock: ArrayLike<number>, at: number, byGap: boolean, x: number, h: number, side: number, data: Float32Array, column: number) {
  const e = CLOCK_DELTA * h
  const L = CLOCK_LINE
  lineIn(clock, at, byGap, x, stencil[0])
  if (side === 0) {
    lineIn(clock, at, byGap, x + e, stencil[1])
    lineIn(clock, at, byGap, x - e, stencil[2])
  } else {
    for (let k = 1; k < 4; k++) lineIn(clock, at, byGap, x + k * side * e, stencil[k])
  }
  const s0 = stencil[0]
  for (let c = 0; c < 3; c++) {
    let scale = 1
    for (let r = 0; r < 4; r++) {
      put(data, r, column, c, s0[L.line + 3 * r + c] * scale)
      scale *= h
    }
    put(data, 4, column, c, firstRate(L.line + 9 + c, side, e) * scale)
    put(data, 5, column, c, secondRate(L.line + 9 + c, side, e) * scale * h)
    const one = L.spins + c
    const two = L.spins + 3 + c
    put(data, c, column, 3, s0[one])
    put(data, 3 + c, column, 3, s0[two])
    put(data, 6, column, c, firstRate(one, side, e) * h)
    put(data, 7, column, c, secondRate(one, side, e) * h * h)
    put(data, 6 + c, column, 3, firstRate(two, side, e) * h)
    put(data, 8, column, c, secondRate(two, side, e) * h * h)
  }
}

// How many moments a run of x from `from` to `to` laid by the gap or the moment takes: as many as turn the line
// and the spins CLOCK_TURN a step at most, judged at CLOCK_PROBES moments of it
function runMoments (clock: ArrayLike<number>, at: number, byGap: boolean, from: number, to: number) {
  let fastest = 0
  const inset = 1e-9 * Math.max(Math.abs(from), Math.abs(to), 1)
  for (let k = 0; k < CLOCK_PROBES; k++) {
    const x = Math.min(Math.max(from + (to - from) * k / (CLOCK_PROBES - 1), from + inset), to - inset)
    fastest = Math.max(fastest, turnRate(clock, at, byGap, x))
  }
  return Math.max(2, Math.ceil((to - from) * fastest / CLOCK_TURN) + 1)
}

// The table's two runs, above the floor and below it: their ends, whether each is laid, and their moments
const runFrom = new Float64Array(2)
const runTo = new Float64Array(2)
const runOn = [false, false]
const runCount = new Float64Array(2)
const holdMerged = new Float64Array(3)

/**
 * The table of the clock in `clock` from `at` over the moments `from` to `to` of its time, its first row `row`,
 * into `data` (CLOCK_TABLE.rows rows of CLOCK_TABLE.columns columns of four, the clock's own frame) and what the
 * card is sent of it into `span` (CLOCK_SPAN): the columns it fills, 0 where the clock is off. Allocates nothing.
 */
export function clockTable (clock: ArrayLike<number>, at: number, from: number, to: number, row: number, data: Float32Array, span: Float64Array) {
  const C = PAIR_CLOCK
  const S = CLOCK_SPAN
  span.fill(0)
  span[S.row] = row
  span[S.merger] = 1e30
  if (!clockOn(clock, at) || !(to > from)) return 0
  const merger = clockMerger(clock, at)
  const rate = clock[at + C.closing]
  const F = clock[at + C.floor]
  span[S.closing] = rate > 0 ? rate : 0
  span[S.gap] = clock[at + C.gap]
  span[S.merger] = Number.isFinite(merger) ? merger : 1e30
  layMerger = merger
  layClosing = rate
  // The runs: above the floor to where it is reached, below it on to the merger or the span's end
  const end = Math.min(to, merger)
  const floorAt = rate > 0 ? merger - F * F * F * F / rate : -Infinity
  runOn[0] = from < Math.min(floorAt, end)
  runOn[1] = Math.max(floorAt, from) < end
  runFrom[0] = from
  runTo[0] = Math.min(floorAt, end)
  runFrom[1] = Math.max(floorAt, from)
  runTo[1] = end
  span[S.split] = runOn[0] && runOn[1] ? floorAt : runOn[0] ? 1e30 : -1e30
  // Each run's moments, from how fast the line and the spins turn over it; above the floor by the gap where that
  // needs fewer
  for (let g = 0; g < 2; g++) {
    runCount[g] = 0
    runByGap[g] = false
    if (!runOn[g]) continue
    runCount[g] = runMoments(clock, at, false, runFrom[g], runTo[g])
    if (g === 1) continue
    const gapFrom = -Math.sqrt(Math.sqrt(rate * (merger - runFrom[g])))
    const gapTo = -Math.sqrt(Math.sqrt(rate * (merger - runTo[g])))
    const byGap = runMoments(clock, at, true, gapFrom, gapTo)
    if (byGap < runCount[g]) {
      runCount[g] = byGap
      runByGap[g] = true
      runFrom[g] = gapFrom
      runTo[g] = gapTo
    }
  }
  // A span longer than the columns: longer steps
  const room = CLOCK_TABLE.columns - 1
  if (runCount[0] + runCount[1] > room) {
    const share = (room - 4) / (runCount[0] + runCount[1])
    for (let g = 0; g < 2; g++) if (runOn[g]) runCount[g] = Math.max(2, Math.floor(runCount[g] * share))
  }
  let column = 0
  for (let g = 0; g < 2; g++) {
    if (!runOn[g]) continue
    const n = runCount[g]
    const h = (runTo[g] - runFrom[g]) / (n - 1)
    const inset = 1e-9 * Math.max(Math.abs(runFrom[g]), Math.abs(runTo[g]), 1)
    span[g === 0 ? S.start : S.startBelow] = runFrom[g]
    span[g === 0 ? S.per : S.perBelow] = (runByGap[g] ? -1 : 1) / h
    span[g === 0 ? S.count : S.countBelow] = n
    for (let i = 0; i < n; i++) {
      const side = i === 0 ? 1 : i === n - 1 ? -1 : 0
      clockSample(clock, at, runByGap[g], runFrom[g] + i * h + side * inset, h, side, data, column + i)
    }
    column += n
  }
  // The hole the two leave: its place from the centre at the reference and its size, its kick, its spin
  holdMerged.fill(0)
  if (Number.isFinite(merger)) mergedSpin(clock, at, holdMerged, 0)
  for (let c = 0; c < 3; c++) {
    put(data, 0, column, c, clock[at + C.mergedAt + c])
    put(data, 1, column, c, clock[at + C.kick + c])
    put(data, 2, column, c, holdMerged[c])
  }
  put(data, 0, column, 3, clock[at + C.mergedSize])
  put(data, 1, column, 3, 0)
  put(data, 2, column, 3, 0)
  return column + 1
}

/**
 * The five rows of four the card is sent of a table (CLOCK_SPAN), its frame the clock's own, into `out`.
 */
export function clockTableRows (span: ArrayLike<number>, out: Float64Array | number[]) {
  const S = CLOCK_SPAN
  for (let k = 0; k < 12; k++) out[k] = k % 5 === 0 ? 1 : 0
  out[3] = span[S.closing]
  out[7] = span[S.merger]
  out[11] = span[S.gap]
  out[12] = span[S.start]
  out[13] = span[S.per]
  out[14] = span[S.count]
  out[15] = span[S.split]
  out[16] = span[S.startBelow]
  out[17] = span[S.perBelow]
  out[18] = span[S.countBelow]
  out[19] = span[S.row]
  return out
}

// The clock's vectors precession carries
const CARRIED_VECTORS = [PAIR_CLOCK.total, PAIR_CLOCK.base, PAIR_CLOCK.spins, PAIR_CLOCK.spins + 3, PAIR_CLOCK.mergedSpin] as const

/**
 * The clock `tau` after the reference of the clock in `clock` from `at`, into `out` from `to` (they may be one):
 * the same pair, held at that moment, its plane, line and spins carried there. Allocates nothing.
 */
export function clockMoved (clock: ArrayLike<number>, at: number, tau: number, out: Float64Array | number[], to: number) {
  const C = PAIR_CLOCK
  const merger = clockMerger(clock, at)
  const since = Math.min(0, merger)
  const until = Math.min(tau, merger)
  const phase = clockPhase(clock, at, since, until)
  carriedTo(clock, at, until)
  const bx = clock[at + C.base]
  const by = clock[at + C.base + 1]
  const bz = clock[at + C.base + 2]
  turnInto(v, E, bx, by, bz, phase - carriedAt[4], clock[at + C.line], clock[at + C.line + 1], clock[at + C.line + 2])
  for (let c = 0; c < C.length; c++) out[to + c] = clock[at + c]
  for (const vector of CARRIED_VECTORS) {
    carry(carriedAt, 0, clock[at + vector], clock[at + vector + 1], clock[at + vector + 2], v, TMP)
    for (let c = 0; c < 3; c++) out[to + vector + c] = v[TMP + c]
  }
  carry(carriedAt, 0, v[E], v[E + 1], v[E + 2], v, TMP)
  for (let c = 0; c < 3; c++) out[to + C.line + c] = v[TMP + c]
  out[to + C.merger] = merger - tau
  const rate = clock[at + C.closing]
  if (rate > 0) out[to + C.gap] = Math.sqrt(Math.sqrt(rate * Math.max(merger - tau, 0)))
  for (let c = 0; c < 3; c++) out[to + C.mergedAt + c] = clock[at + C.mergedAt + c] + clock[at + C.kick + c] * tau
  return out
}

/**
 * The turn of the pair a clock holds at its reference, Kepler's rate about the plane's normal as it then faces,
 * into `out` from `to`: none once the two are one.
 */
export function clockTurn (clock: ArrayLike<number>, at: number, out: Float64Array | number[], to: number) {
  const C = PAIR_CLOCK
  const merger = clockMerger(clock, at)
  out[to] = 0
  out[to + 1] = 0
  out[to + 2] = 0
  if (merger <= 0) return out
  const rate = clock[at + C.closing]
  const a = rate > 0 ? Math.sqrt(Math.sqrt(rate * merger)) : clock[at + C.gap]
  const held = Math.max(a, clock[at + C.floor])
  const omega = clock[at + C.kepler] / (held * Math.sqrt(held))
  for (let c = 0; c < 3; c++) out[to + c] = omega * clock[at + C.base + c]
  return out
}

/**
 * The clock in `clock` from `at` laid in another frame, its vectors along the unit rows (ax, ay, az), (bx, by,
 * bz) and (fx, fy, fz) of that frame, into `out` from `to`. Allocates nothing.
 */
export function clockTurned (clock: ArrayLike<number>, at: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number,
  fx: number, fy: number, fz: number, out: Float64Array | number[], to: number) {
  for (let c = 0; c < PAIR_CLOCK.length; c++) out[to + c] = clock[at + c]
  for (const vector of CLOCK_VECTORS) {
    const x = clock[at + vector]
    const y = clock[at + vector + 1]
    const z = clock[at + vector + 2]
    out[to + vector] = x * ax + y * ay + z * az
    out[to + vector + 1] = x * bx + y * by + z * bz
    out[to + vector + 2] = x * fx + y * fy + z * fz
  }
  return out
}

// The clock as the card's functions take it, five rows of four (clockTableRows; CLOCK_SPAN): the rows of the turn from
// the table's frame to the reader's, with C, the merger and the gap; the run above the floor and the run below.
// Plain vectors and no struct, which the laws' reader of GLSL does not read (glsl_run.mjs)
export const CLOCK_NAMES = ['X', 'Y', 'Z', 'A', 'B'] as const
/** The clock's five parameters of a GLSL function, by `prefix`, and the same names as its arguments. */
export const clockParams = (prefix = 'clock', out = '') => CLOCK_NAMES.map(name => `${out}vec4 ${prefix}${name}`).join(', ')
export const clockArgs = (prefix = 'clock') => CLOCK_NAMES.map(name => `${prefix}${name}`).join(', ')
const CLOCK_PARAMS = clockParams()
const CLOCK_WIDTH = CLOCK_TABLE.columns.toFixed(1)
const CLOCK_HEIGHT = (CLOCK_TABLE.rows * CLOCK_TABLE.tables).toFixed(1)

/** Whether a clock the card is sent moves the pair as a circle would not (clockOn): it has a table or a merger. */
export const CLOCK_ON_GLSL = (prefix = 'clock') => `(${prefix}A.z + ${prefix}B.z > 0.0 || ${prefix}Y.w < 1.0e29)`

export const PAIR_CLOCK_GLSL = `  uniform sampler2D u_clockTable;

  // A texel of the clock's table, by its column and its row
  vec4 clockRead (float column, float row) {
    return texture2D(u_clockTable, vec2((column + 0.5) / ${CLOCK_WIDTH}, (row + 0.5) / ${CLOCK_HEIGHT}));
  }

  // A vector of the table's frame in the reader's
  vec3 clockFrame (${CLOCK_PARAMS}, vec3 x) {
    return vec3(dot(clockX.xyz, x), dot(clockY.xyz, x), dot(clockZ.xyz, x));
  }

  // clockHoles of pair_clock.ts read from the clock's table (clockTable): the pair the clock holds "tau" after its
  // reference, its centre "centre" and the holes' sizes before they merge "masses": each hole's place, velocity,
  // acceleration, that one's rate and spin, and their sizes (the second's 0 once the two are one). The line and
  // the spins by Hermite's quintic between the two moments of the run "tau" falls in, held at a run's ends outside
  // it; the gap the closed form's
  void clockHoles (${CLOCK_PARAMS}, vec3 centre, vec2 masses, float tau, out vec3 p1, out vec3 p2, out vec3 v1, out vec3 v2, out vec3 w1,
    out vec3 w2, out vec3 j1, out vec3 j2, out vec3 s1, out vec3 s2, out vec2 sizes) {
    float merger = clockY.w;
    float count = clockA.z + clockB.z;
    float row = clockB.w;
    if (tau >= merger || count < 2.0) {
      // One hole, of the mass and spin the two leave, carried by the kick
      vec4 left = clockRead(count, row);
      vec3 kick = clockRead(count, row + 1.0).xyz;
      p1 = centre + clockFrame(${clockArgs()}, left.xyz + kick * tau);
      p2 = p1;
      v1 = clockFrame(${clockArgs()}, kick);
      v2 = v1;
      w1 = vec3(0.0);
      w2 = vec3(0.0);
      j1 = vec3(0.0);
      j2 = vec3(0.0);
      s1 = clockFrame(${clockArgs()}, clockRead(count, row + 2.0).xyz);
      s2 = vec3(0.0);
      sizes = vec2(left.w, 0.0);
      return;
    }
    // The gap and its rates: Peters' closing, or the gap held
    float a = clockZ.w;
    float da = 0.0;
    float dda = 0.0;
    float ddda = 0.0;
    if (clockX.w > 0.0) {
      float later = merger - tau;
      a = sqrt(sqrt(clockX.w * later));
      da = -a / (4.0 * later);
      dda = -3.0 * a / (16.0 * later * later);
      ddda = -21.0 * a / (64.0 * later * later * later);
    }
    // The run and the two columns round "tau", and where between them it falls: by the moment, or above the floor
    // by -a where its steps are sent below 0
    bool above = tau < clockA.w;
    bool byGap = above && clockA.y < 0.0;
    float start = above ? clockA.x : clockB.x;
    float per = abs(above ? clockA.y : clockB.y);
    float n = above ? clockA.z : clockB.z;
    float x = clamp(((byGap ? -a : tau) - start) * per, 0.0, n - 1.0);
    float i = min(floor(x), n - 2.0);
    float f = x - i;
    float c0 = (above ? 0.0 : clockA.z) + i;
    float c1 = c0 + 1.0;
    // Hermite's quintic on 0 to 1: the weights of the first moment's value, rate and second rate, the second's
    // second rate, rate and value
    float f2 = f * f;
    float f3 = f2 * f;
    float f4 = f3 * f;
    float f5 = f4 * f;
    float q0 = 1.0 - 10.0 * f3 + 15.0 * f4 - 6.0 * f5;
    float q1 = f - 6.0 * f3 + 8.0 * f4 - 3.0 * f5;
    float q2 = 0.5 * (f2 - 3.0 * f3 + 3.0 * f4 - f5);
    float q3 = 0.5 * (f3 - 2.0 * f4 + f5);
    float q4 = -4.0 * f3 + 7.0 * f4 - 3.0 * f5;
    float q5 = 10.0 * f3 - 15.0 * f4 + 6.0 * f5;
    vec4 a0 = clockRead(c0, row);
    vec4 a1 = clockRead(c0, row + 1.0);
    vec4 a2 = clockRead(c0, row + 2.0);
    vec4 a3 = clockRead(c0, row + 3.0);
    vec4 a4 = clockRead(c0, row + 4.0);
    vec4 a5 = clockRead(c0, row + 5.0);
    vec4 a6 = clockRead(c0, row + 6.0);
    vec4 a7 = clockRead(c0, row + 7.0);
    vec4 a8 = clockRead(c0, row + 8.0);
    vec4 b0 = clockRead(c1, row);
    vec4 b1 = clockRead(c1, row + 1.0);
    vec4 b2 = clockRead(c1, row + 2.0);
    vec4 b3 = clockRead(c1, row + 3.0);
    vec4 b4 = clockRead(c1, row + 4.0);
    vec4 b5 = clockRead(c1, row + 5.0);
    vec4 b6 = clockRead(c1, row + 6.0);
    vec4 b7 = clockRead(c1, row + 7.0);
    vec4 b8 = clockRead(c1, row + 8.0);
    // The line and its three rates, each from itself and its next two, the step taken out
    vec3 u0 = q0 * a0.xyz + q1 * a1.xyz + q2 * a2.xyz + q3 * b2.xyz + q4 * b1.xyz + q5 * b0.xyz;
    vec3 u1 = (q0 * a1.xyz + q1 * a2.xyz + q2 * a3.xyz + q3 * b3.xyz + q4 * b2.xyz + q5 * b1.xyz) * per;
    vec3 u2 = (q0 * a2.xyz + q1 * a3.xyz + q2 * a4.xyz + q3 * b4.xyz + q4 * b3.xyz + q5 * b2.xyz) * (per * per);
    vec3 u3 = (q0 * a3.xyz + q1 * a4.xyz + q2 * a5.xyz + q3 * b5.xyz + q4 * b4.xyz + q5 * b3.xyz) * (per * per * per);
    // Each spin from itself and its two rates
    vec3 one = q0 * vec3(a0.w, a1.w, a2.w) + q1 * a6.xyz + q2 * a7.xyz + q3 * b7.xyz + q4 * b6.xyz + q5 * vec3(b0.w, b1.w, b2.w);
    vec3 two = q0 * vec3(a3.w, a4.w, a5.w) + q1 * vec3(a6.w, a7.w, a8.w) + q2 * a8.xyz + q3 * b8.xyz + q4 * vec3(b6.w, b7.w, b8.w) +
      q5 * vec3(b3.w, b4.w, b5.w);
    // The line's rates by the moment from those by its run's x, -a or the moment itself: x's rates, and the chain
    // rule. Written with no branch: a branch rewriting the rates compiled the sheet table's program 7 times as long
    // (11.12.2026)
    float x1 = byGap ? -da : 1.0;
    float x2 = byGap ? -dda : 0.0;
    float x3 = byGap ? -ddda : 0.0;
    vec3 r1 = u1;
    vec3 r2 = u2;
    u1 = x1 * r1;
    u2 = x1 * x1 * r2 + x2 * r1;
    u3 = x1 * x1 * x1 * u3 + 3.0 * x1 * x2 * r2 + x3 * r1;
    vec3 d0 = clockFrame(${clockArgs()}, a * u0);
    vec3 d1 = clockFrame(${clockArgs()}, da * u0 + a * u1);
    vec3 d2 = clockFrame(${clockArgs()}, dda * u0 + 2.0 * da * u1 + a * u2);
    vec3 d3 = clockFrame(${clockArgs()}, ddda * u0 + 3.0 * dda * u1 + 3.0 * da * u2 + a * u3);
    // Each hole along it by its share of the mass
    float share1 = -masses.y / (masses.x + masses.y);
    float share2 = masses.x / (masses.x + masses.y);
    p1 = centre + share1 * d0;
    p2 = centre + share2 * d0;
    v1 = share1 * d1;
    v2 = share2 * d1;
    w1 = share1 * d2;
    w2 = share2 * d2;
    j1 = share1 * d3;
    j2 = share2 * d3;
    s1 = clockFrame(${clockArgs()}, one);
    s2 = clockFrame(${clockArgs()}, two);
    sizes = masses;
  }`

/**
 * Sets the line of the clock in `clock` from `at` so that the pair it holds at its reference lies along the unit
 * (ux, uy, uz) from the main hole to the second.
 */
export function clockLine (clock: Float64Array, at: number, ux: number, uy: number, uz: number) {
  clock[at + PAIR_CLOCK.line] = ux
  clock[at + PAIR_CLOCK.line + 1] = uy
  clock[at + PAIR_CLOCK.line + 2] = uz
}
