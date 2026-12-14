// The pair's clock as light keeps it (F27): where the two holes of a pair stand, how they move and how each spins
// at any moment of the pair's time, from the pair as it stands at one moment, by the laws the scene's pair keeps
// from step to step (companion.ts): Peters' closing held below light, the time from the gap a to the merger
// (a^4 - a_m^4) / C + (a - a_m) / w (closingSpan), with the phase Kepler's rate turns over it, omega = k / max(a, F)^1.5 (closedPhase's law, Orbit Floor F holding the rate); the orbit's plane and each
// hole's spin carried by precession at the second post-Newtonian order (precessionTurn's law, E46): each spin at its
// own rate about the orbit's angular momentum and the other spin, the plane taking what they give, with no turn of
// its own about its normal, the phase counted in it so carried; and one hole from the moment the two merge, where
// their horizons meet at the gap a_m, of the mass and spin the two leave as the spins stand then, moving at the waves' kick
// once the scene holds one.
//
// What light needs of a hole is where it stands, its velocity, its acceleration and that one's rate (pair_metric.ts:
// the metric's motion terms), and its spin. The places are the laws' own, and the rest their exact rates: the line
// between the two is the plane's turn of the line laid in it, turned about the normal m by the phase, and turns at
// Omega = m x dm / dt + omega m; its gap moves at a'; and each rate is the one before taken on, to the third rates of
// a and omega and the second of Omega, whose rates are the precession's own taken on by Taylor's series of its
// equations (precessionJet).
//
// Lengths in the units the clock is handed (the echo's: the main hole's r_s), times in the pair's own time of the
// world's light (Orbit Speed in the rates).

import {
  CARRIED, PRECESSION, carry, carryNone, closedGap, closingFloor, closingSpan, gapBefore, gapRates as closingRates, hofmannSpin, precessionAt, precessionBound,
  precessionPace, precessionReach, precessionSlope, precessionSteps
} from './companion'
import { finalMass } from './merger_fits'
import { GAUSS_5_AT as NODES, GAUSS_5_WEIGHT as WEIGHTS } from './quadrature'
import { MARK_ROWS } from './sheet_marks'

// A clock at a moment, its "reference": first the law precession carries the plane and the spins by, in
// PRECESSION's order: P, the precession's scale (0 while nothing turns); L's lean; the second's mass over the main
// one's; C, the rate the gap's fourth power falls at (0 without Inspiral); when the two merge, t_c, from the reference
// (Infinity: never; at or below 0: they are one already); the gap at the reference while C is 0; the Orbit Floor F;
// the plane's normal m; the holes' spins as precession weighs them, S1 the main hole's chi and S2 the second's
// (m2 / m1)^2 of its chi; the closing's top speed w and the gap a_m the two merge at. Then Kepler's k, signed, about the plane's normal; the line from the main hole to the
// second in that plane; each hole's spin, chi along its axis, as the lens sees it; and the hole the two leave: its
// size (0 where they never merge, whatever t_c says) and its spin, by the spins as they stand at the clock's own
// moment, its place from the pair's centre at the reference and its velocity, the kick; and Merger Spin, the share
// of nature's spin the orbit leaves in it (mergeSpins). m, the spins and the line as they stand at the clock's own
// moment, the reference or the merger if that came first, which the clock carries them from. A number added here is
// laid in each place a clock is laid from a pair: sceneClock (scene.ts), echoMovingFrame's refit (blast_echo_moving.ts),
// clockOf (scripts/mirrors/rows.mjs) and steppedPair (scripts/laws/echo.mjs)
export const PAIR_CLOCK = {
  precess: PRECESSION.rate, lean: PRECESSION.lean, ratio: PRECESSION.ratio, closing: PRECESSION.closing, merger: PRECESSION.merger,
  gap: PRECESSION.gap, floor: PRECESSION.floor, base: PRECESSION.normal, own: PRECESSION.first, top: PRECESSION.top, meet: PRECESSION.meet,
  kepler: 18, line: 19, spins: 22, mergedSize: 28, mergedSpin: 29, mergedAt: 32, kick: 35, share: 38, length: 39
} as const

// The clock's vectors, which turn with a frame the clock is laid in
export const CLOCK_VECTORS = [
  PAIR_CLOCK.base, PAIR_CLOCK.own, PAIR_CLOCK.own + 3, PAIR_CLOCK.line, PAIR_CLOCK.spins, PAIR_CLOCK.spins + 3, PAIR_CLOCK.mergedSpin,
  PAIR_CLOCK.mergedAt, PAIR_CLOCK.kick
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

/** The gap of a clock `tau` after its reference, before the merger: the closing's law's, or the gap held. */
export function clockGap (clock: ArrayLike<number>, at: number, tau: number) {
  const C = PAIR_CLOCK
  const rate = clock[at + C.closing]
  return rate > 0 ? gapBefore(clock[at + C.meet], rate, clock[at + C.top], clockMerger(clock, at) - tau) : clock[at + C.gap]
}

/**
 * The turn of the orbit between the moments `from` and `to` of a clock, both before the merger: omega integrated
 * over the closing above the floor in closed form, from the gap closed over the span so a short span loses no
 * digits (closedPhase's law); at the floor's rate below it.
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
  const w = clock[at + C.top]
  const meet = clock[at + C.meet]
  // Above the floor until the gap falls to it
  const floorAt = closingFloor(rate, w, meet, F, merger)
  let swept = 0
  const until = Math.min(hi, floorAt)
  if (lo < until) {
    const a = gapBefore(meet, rate, w, merger - lo)
    const d = closedGap(a, rate, w, until - lo)
    const end = a - d
    const root = Math.sqrt(a)
    swept += 1.6 * k / rate * a * a * root * -Math.expm1(2.5 * Math.log1p(-d / a)) + 2 * k / w * d / (root * Math.sqrt(end) * (root + Math.sqrt(end)))
  }
  if (hi > floorAt) swept += k / (F * Math.sqrt(F)) * (hi - Math.max(lo, floorAt))
  return sign * swept
}

// The carried turn from a clock's own moment. No closed form holds, so it is carried from checkpoints CARRY_TURN
// radians of precessionBound's turn apart, each span stepped in CARRY_PIECES pieces: on two ladders, one above the
// floor in the root of the gap s, one at the floor (or at a gap that stands still) in time, the one the clock's own
// moment is on laid from it and the other from where the floor is reached, each as far either way as it is asked.
// Above the floor the checkpoints are laid by a measure (measureOf): the bound's reach and, where the closing's top
// speed paces the gap (E42), the log of the root, CARRY_LOG apart, where the turn's rate by the root takes a term in
// s^-5. Each checkpoint holds the turn and its first two rates by its ladder's place, the precession's own
// (precessionJet), and the turn between two is Hermite's quintic of them, made a unit: the same however the moments
// are asked, smooth across the checkpoints to the second rate (the clock against the scene's own steps: places within
// 1.8e-8 r_s over Size 0.7 at Inspiral 300, both spinning, scripts/laws/echo.mjs; with checkpoints by the reach alone 1e-5, by the
// moment 1e-3, the turn near a merger the gap's fourth root), and a moment as far back as the light asks costs what the
// turn there does,
// not its seconds; an asked moment a hundred flops, where stepping on from a checkpoint took twenty times the
// equations' rates (the mirrors' rows registered in 15.9 s so, 10.2 on master). Past CHECKS a moment is carried on
// from the last by carryFar. The clock they were laid for: its law's numbers
const CARRY_TURN = 0.1
const CARRY_PIECES = 5
// Over the closing pair of the clock's laws (Size 0.7 at Inspiral 300, both spinning) the clock stood 1.2e-7 r_s off
// the scene's steps at 0.03, 4.2e-8 at 0.02 and 1.8e-8 at 0.015, the 1.6e-8 it stood at before E42
const CARRY_LOG = 0.015
const CHECKS = 4096
const STATE = CARRIED.length
const CHECK = 3 * STATE
const ladderTurns = [new Float64Array(CHECK * (2 * CHECKS + 1)), new Float64Array(CHECK * (2 * CHECKS + 1))]
const ladderPlaces = [new Float64Array(2 * CHECKS + 1), new Float64Array(2 * CHECKS + 1)]
// The root of the gap at each checkpoint above the floor
const ladderRoots = new Float64Array(2 * CHECKS + 1)
const ladderUp = [-1, -1]
const ladderDown = [0, 0]
const ladderReach = [0, 0]
const checkKey = new Float64Array(PRECESSION.length)
let checkLaid = false
// The bound on the turn's rate the checkpoints are laid by (precessionBound), the gap below the floor, the floor's
// root and moment, and the turn where the second ladder starts
const checkBound = new Float64Array(3)
let checkStill = 0
let checkFloorRoot = 0
let checkFloorReach = 0
let checkFloorAt = 0
let checkPace = 0
const checkLead = new Float64Array(STATE)
// The turn from the clock's own moment to the one last asked (CARRIED: the plane's, the main spin's, the second's)
const carriedAt = new Float64Array(STATE)
// The hole the two leave as the clock holds it: worked out for the clock laid, its size and its spin
let mergedLaid = false
const mergedHeld = new Float64Array(4)
const mergedFor = new Float64Array(2)

// The reach on a ladder (0: above the floor, its place; 1: at the floor, by the moment) at its place `x`
function reachOn (ladder: number, x: number) {
  return ladder === 0 ? x : checkPace * x
}

// The measure the checkpoints above the floor are laid by at the root of the gap `s`: the bound's reach, and
// CARRY_TURN / CARRY_LOG a unit of the log of the root weighed by the share of the closing's time the top speed
// takes, (2 s / w) / (8 s^7 / C + 2 s / w), whose integral is ln s - ln(1 + 4 w s^6 / C) / 6: where the top speed
// paces the gap the turn's rate by the root takes a term in s^-5, which Hermite's quintic follows only over spans of
// the root short beside the root (none in the far past, where the share is none); and its rate by the root
function measureOf (clock: ArrayLike<number>, at: number, s: number) {
  const k = 4 * clock[at + PAIR_CLOCK.top] / clock[at + PAIR_CLOCK.closing]
  const s6 = s * s * s * s * s * s
  return precessionReach(clock, at, checkBound, s) + CARRY_TURN / CARRY_LOG * (Math.log(s) - Math.log1p(k * s6) / 6)
}
function measureSlope (clock: ArrayLike<number>, at: number, s: number) {
  const k = 4 * clock[at + PAIR_CLOCK.top] / clock[at + PAIR_CLOCK.closing]
  const s6 = s * s * s * s * s * s
  return precessionSlope(clock, at, checkBound, s) + CARRY_TURN / CARRY_LOG / (s * (1 + k * s6))
}

// The root whose measure is `reach`, by Newton's steps from `s` (the measure climbs with the root)
function rootOfReach (clock: ArrayLike<number>, at: number, reach: number, s: number) {
  for (let step = 0; step < 60; step++) {
    const off = measureOf(clock, at, s) - reach
    const slope = measureSlope(clock, at, s)
    const next = Math.max(s - off / slope, s / 2)
    if (Math.abs(next - s) <= 1e-15 * s) return next
    s = next
  }
  return s
}

// The place on a ladder whose reach is `reach`: above the floor no lower than the floor's, at the floor within its span
function placeOfReach (clock: ArrayLike<number>, at: number, ladder: number, reach: number) {
  if (ladder === 0) return Math.max(reach, checkFloorReach)
  const t = reach / checkPace
  return clock[at + PAIR_CLOCK.closing] > 0 ? Math.min(Math.max(t, checkFloorAt), clockMerger(clock, at)) : t
}

// (0, w) q times `scale`, a pure quaternion of the turn w times the quaternion at `from` of `q`, into `out` at `to`
function turnTimes (wx: number, wy: number, wz: number, q: ArrayLike<number>, from: number, scale: number, out: Float64Array, to: number) {
  const w = q[from]
  const x = q[from + 1]
  const y = q[from + 2]
  const z = q[from + 3]
  out[to] = scale * (-wx * x - wy * y - wz * z)
  out[to + 1] = scale * (wx * w + wy * z - wz * y)
  out[to + 2] = scale * (wy * w + wz * x - wx * z)
  out[to + 3] = scale * (wz * w + wx * y - wy * x)
}

// The first two rates of the turn at the checkpoint `j` of a ladder: q' = 0.5 w q and q'' = 0.5 (w' q + w q') of each
// quaternion by the moment, w and w' the precession's own there (precessionJet), and by the root of the gap s above
// the floor through t'(s) = -(8 s^7 / C + 2 s / w) and t''(s) = -(56 s^6 / C + 2 / w)
function checkRates (clock: ArrayLike<number>, at: number, ladder: number, j: number) {
  const turns = ladderTurns[ladder]
  const base = CHECK * j
  let h0 = checkStill
  let h1 = 0
  let h2 = 0
  let t1 = 1
  let t2 = 0
  if (ladder === 0) {
    const C = clock[at + PAIR_CLOCK.closing]
    const w = clock[at + PAIR_CLOCK.top]
    const x = ladderRoots[j]
    h0 = x * x
    closingRates(h0, C, w, gapRates4)
    h1 = gapRates4[1]
    h2 = gapRates4[2] / 2
    const x6 = h0 * h0 * h0
    t1 = -(8 * x6 * x / C + 2 * x / w)
    t2 = -(56 * x6 / C + 2 / w)
  }
  precessionAt(clock, at, turns, base, h0, now)
  precessionJet(clock, at, now, h0, h1, h2)
  for (let q = 0; q < STATE; q += 4) {
    const w = q === CARRIED.plane ? jPlane : q === CARRIED.first ? jw1 : jw2
    // By the moment: q' into the second block, then q'' = 0.5 w' q + 0.5 w q' into the third
    turnTimes(w[0], w[1], w[2], turns, base + q, 0.5, turns, base + STATE + q)
    turnTimes(w[3], w[4], w[5], turns, base + q, 0.5, rates, 0)
    turnTimes(w[0], w[1], w[2], turns, base + STATE + q, 0.5, rates, 4)
    for (let c = 0; c < 4; c++) {
      const first = turns[base + STATE + q + c]
      turns[base + STATE + q + c] = first * t1
      turns[base + 2 * STATE + q + c] = (rates[c] + rates[4 + c]) * t1 * t1 + first * t2
    }
  }
}
const rates = new Float64Array(8)
const gapRates4 = new Float64Array(4)

// A ladder laid from the place `x` (above the floor, at the root of the gap `root`) with the turn at `from` of `turn`
// there
function ladderFrom (ladder: number, x: number, root: number, turn: Float64Array, from: number, clock: ArrayLike<number>, at: number) {
  ladderPlaces[ladder][CHECKS] = x
  if (ladder === 0) ladderRoots[CHECKS] = root
  ladderReach[ladder] = reachOn(ladder, x)
  for (let c = 0; c < STATE; c++) ladderTurns[ladder][CHECK * CHECKS + c] = turn[from + c]
  checkRates(clock, at, ladder, CHECKS)
  ladderUp[ladder] = 0
  ladderDown[ladder] = 0
}

// The checkpoint `k` (from -CHECKS to CHECKS) of a ladder laid, and those between it and the first
function checkTo (clock: ArrayLike<number>, at: number, ladder: number, k: number) {
  const turns = ladderTurns[ladder]
  const places = ladderPlaces[ladder]
  while (k > ladderUp[ladder] || k < -ladderDown[ladder]) {
    const up = k > ladderUp[ladder]
    const j = up ? CHECKS + ladderUp[ladder] : CHECKS - ladderDown[ladder]
    const to = up ? j + 1 : j - 1
    const reach = ladderReach[ladder] + (up ? ladderUp[ladder] + 1 : -ladderDown[ladder] - 1) * CARRY_TURN
    const next = placeOfReach(clock, at, ladder, reach)
    turns.copyWithin(CHECK * to, CHECK * j, CHECK * j + STATE)
    if (ladder === 0) ladderRoots[to] = next === checkFloorReach ? checkFloorRoot : rootOfReach(clock, at, next, ladderRoots[j])
    const from = ladder === 0 ? ladderRoots[j] : places[j]
    const end = ladder === 0 ? ladderRoots[to] : next
    if (end !== from) precessionSteps(turns, CHECK * to, clock, at, ladder === 0, checkStill, from, end, CARRY_PIECES)
    places[to] = next
    checkRates(clock, at, ladder, to)
    if (up) ladderUp[ladder]++
    else ladderDown[ladder]++
  }
}

// Scratch of the far turn: the vectors at its start
const farHeld = new Float64Array(18)

// A unit quaternion `turn` at `to` turned first by `angle` about the unit (kx, ky, kz) of the scene's frame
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

// The three quaternions of carriedAt turned by `angle` about the unit (kx, ky, kz) of the scene's frame
function turnAll (kx: number, ky: number, kz: number, angle: number) {
  for (let q = 0; q < STATE; q += 4) turnBefore(carriedAt, q, kx, ky, kz, angle)
}


// Past the last checkpoint of a ladder, CHECKS CARRY_TURN radians of turn from where it was laid, the turn the light
// asks of a pair as far back as the march may go (a gap 160 r_s and more round the closest pair, 1e7 r_s / c back and
// on, or a gap that stands still as long ago) is carried on from the last checkpoint at `from` to `to` (the root
// above the floor, the moment at it) by simple precession (Apostolatos et al. 1994): the plane and both spins turned
// as one about J = L m + S1 + S2 at (2 + 1.5 m2 / m1) |J| / h^3; above the floor averaged over a round, J kept, L's
// cone opening as L grows, cos theta = (L + S . m) / |J|, the plane turned about J by the integral of the rate and
// about J x m by theta's change, the twist k (lean s^3 / 3 + S . m s^2 / 2); at a gap that stands still exact.
// A simplification, with its three facts, taken on 12.12.2026 under the operator's standing word (09.12.2026), as
// E41 took the averaged form on the same day: what it leaves out is each spin's own rate and the spins' turn of each
// other (the second spin's rate is (2 + 1.5 m1 / m2) / (2 + 1.5 m2 / m1) of the main one's, 1.8 at Size 0.5, so its
// way about L there is lost within a round), and J's nutation, of order (M / a)^1.5: 3e-4 rad at 160 r_s, 2e-5 at
// 1 000 round the closest equal pair, its spin 0.5 at 70 degrees to the orbit. Where it stops holding: nowhere
// within CHECKS CARRY_TURN (409) radians of the clock's own moment, which every law's pair and a film's light span keep
// to; beyond, light 160 r_s / c and more off a pair as wide stands as far from it, and the holes' spins steer none
// of it. What nature's would cost: the turn's pieces over the whole of the light's way back, 5 a tenth of a radian,
// 2e5 rad at 1e16 r_s / c: without bound
function carryFar (clock: ArrayLike<number>, at: number, ladder: number, from: number, to: number) {
  const C = PAIR_CLOCK
  const P = (2 + 1.5 * clock[at + C.ratio]) * clock[at + C.precess]
  const lean = clock[at + C.lean]
  const h = ladder === 0 ? from * from : checkStill
  precessionAt(clock, at, carriedAt, 0, h, farHeld)
  const mx = farHeld[0]
  const my = farHeld[1]
  const mz = farHeld[2]
  const sx = farHeld[3] + farHeld[6]
  const sy = farHeld[4] + farHeld[7]
  const sz = farHeld[5] + farHeld[8]
  const along = mx * sx + my * sy + mz * sz
  const square = sx * sx + sy * sy + sz * sz
  // The plane's own directions turned back about its normal by the twist, before the turn about J moves the normal
  const twistTurn = (twist: number) => {
    precessionAt(clock, at, carriedAt, 0, h, farHeld)
    turnBefore(carriedAt, CARRIED.plane, farHeld[0], farHeld[1], farHeld[2], -twist)
  }
  if (ladder === 1) {
    // At a gap that stands still: J's way and the rate stand still too
    const L = lean * Math.sqrt(h)
    const scale = P / (h * h * h)
    const jx = L * mx + sx
    const jy = L * my + sy
    const jz = L * mz + sz
    const j = Math.sqrt(jx * jx + jy * jy + jz * jz)
    const span = to - from
    if (j > 0) turnAll(jx / j, jy / j, jz / j, scale * j * span)
    twistTurn(scale * (L + along) * span)
    return
  }
  // dt = -(8 s^7 / C + 2 s / w) ds, so the rate P / h^3 by the root is k s + kw / s^5
  const k = -8 * P / clock[at + C.closing]
  const kw = -2 * P / clock[at + C.top]
  const length = (s: number) => Math.sqrt(Math.max(lean * lean * s * s + 2 * lean * s * along + square, 0))
  const j0 = length(from)
  const jx = (lean * from * mx + sx) / j0
  const jy = (lean * from * my + sy) / j0
  const jz = (lean * from * mz + sz) / j0
  // The cone's opening, from the axis J x m
  let nx = jy * mz - jz * my
  let ny = jz * mx - jx * mz
  let nz = jx * my - jy * mx
  const sine = Math.sqrt(nx * nx + ny * ny + nz * nz)
  const opening = (s: number) => Math.acos(Math.min(1, Math.max(-1, (lean * s + along) / length(s))))
  if (sine > 1e-12) {
    nx /= sine
    ny /= sine
    nz /= sine
    turnAll(nx, ny, nz, opening(to) - opening(from))
  }
  // The turn about J, the integral of k s |J| over the root, in pieces each twice the last
  // (bounded: a root of no number, or none at all, would double for ever)
  let turned = 0
  let lo = from
  for (let piece = 0; piece < 2100 && lo !== to; piece++) {
    const hi = to > lo ? Math.min(to, 2 * lo) : Math.max(to, lo / 2)
    for (let node = 0; node < 5; node++) {
      const s = (lo + hi) / 2 + NODES[node] * (hi - lo) / 2
      const s2 = s * s
      turned += WEIGHTS[node] * (hi - lo) / 2 * (k * s + kw / (s2 * s2 * s)) * length(s)
    }
    lo = hi
  }
  turnAll(jx, jy, jz, turned)
  const to3 = to * to * to
  const from3 = from * from * from
  twistTurn(k * (lean * (to3 - from3) / 3 + along * (to * to - from * from) / 2) -
    kw * (lean * (1 / to3 - 1 / from3) / 3 + along * (1 / (to3 * to) - 1 / (from3 * from)) / 4))
}

// The turn at the place `x` of a ladder (above the floor at the root of the gap `root`), from its checkpoints, into
// carriedAt: Hermite's quintic between the two about it, of their turns and first two rates, each quaternion made a
// unit; past the last, carried on by carryFar
function ladderAt (clock: ArrayLike<number>, at: number, ladder: number, x: number, root: number) {
  const off = (reachOn(ladder, x) - ladderReach[ladder]) / CARRY_TURN
  const turns = ladderTurns[ladder]
  const places = ladderPlaces[ladder]
  if (Math.abs(off) > CHECKS) {
    const k = off > 0 ? CHECKS : -CHECKS
    checkTo(clock, at, ladder, k)
    for (let c = 0; c < STATE; c++) carriedAt[c] = turns[CHECK * (CHECKS + k) + c]
    carryFar(clock, at, ladder, ladder === 0 ? ladderRoots[CHECKS + k] : places[CHECKS + k], ladder === 0 ? root : x)
    return
  }
  const low = Math.floor(off)
  const k = Math.max(-CHECKS, Math.min(CHECKS - 1, low))
  checkTo(clock, at, ladder, k)
  checkTo(clock, at, ladder, k + 1)
  const a = CHECK * (CHECKS + k)
  const b = CHECK * (CHECKS + k + 1)
  // Between the two by the root of the gap above the floor, by the moment at it
  if (ladder === 0) x = root
  const x0 = ladder === 0 ? ladderRoots[CHECKS + k] : places[CHECKS + k]
  const width = (ladder === 0 ? ladderRoots[CHECKS + k + 1] : places[CHECKS + k + 1]) - x0
  if (width === 0) {
    for (let c = 0; c < STATE; c++) carriedAt[c] = turns[(x === x0 ? a : b) + c]
    return
  }
  const f = Math.min(Math.max((x - x0) / width, 0), 1)
  const f2 = f * f
  const f3 = f2 * f
  const f4 = f3 * f
  const f5 = f4 * f
  const q0 = 1 - 10 * f3 + 15 * f4 - 6 * f5
  const q1 = (f - 6 * f3 + 8 * f4 - 3 * f5) * width
  const q2 = 0.5 * (f2 - 3 * f3 + 3 * f4 - f5) * width * width
  const q3 = 0.5 * (f3 - 2 * f4 + f5) * width * width
  const q4 = (-4 * f3 + 7 * f4 - 3 * f5) * width
  const q5 = 10 * f3 - 15 * f4 + 6 * f5
  for (let c = 0; c < STATE; c++) {
    carriedAt[c] = q0 * turns[a + c] + q1 * turns[a + STATE + c] + q2 * turns[a + 2 * STATE + c] +
      q3 * turns[b + 2 * STATE + c] + q4 * turns[b + STATE + c] + q5 * turns[b + c]
  }
  for (let q = 0; q < STATE; q += 4) {
    const n = Math.hypot(carriedAt[q], carriedAt[q + 1], carriedAt[q + 2], carriedAt[q + 3])
    for (let c = 0; c < 4; c++) carriedAt[q + c] /= n
  }
}

// The ladder a moment is on, and its place there: above the floor (0) by the reach at the root of the gap, at it (1)
// by the moment; and that root
const onLadder = (clock: ArrayLike<number>, at: number, t: number) => clock[at + PAIR_CLOCK.closing] > 0 && t < checkFloorAt ? 0 : 1
const rootOn = (clock: ArrayLike<number>, at: number, ladder: number, t: number) => ladder === 0 ? Math.sqrt(clockGap(clock, at, t)) : t
function placeOn (clock: ArrayLike<number>, at: number, ladder: number, t: number) {
  return ladder === 0 ? measureOf(clock, at, rootOn(clock, at, ladder, t)) : t
}

// The turn precession carries a clock's pair by from its own moment to `tau`, into carriedAt
function carriedTo (clock: ArrayLike<number>, at: number, tau: number) {
  const C = PAIR_CLOCK
  carryNone(carriedAt)
  const merger = clockMerger(clock, at)
  const since = Math.min(0, merger)
  tau = Math.min(tau, merger)
  if (clock[at + C.precess] === 0 || tau === since) return carriedAt
  let same = checkLaid
  for (let k = 0; k < PRECESSION.length; k++) {
    if (checkKey[k] !== clock[at + k]) same = false
    checkKey[k] = clock[at + k]
  }
  if (!same) {
    checkLaid = true
    mergedLaid = false
    const rate = clock[at + C.closing]
    const F = clock[at + C.floor]
    precessionBound(clock, at, checkBound)
    checkStill = rate > 0 ? F : Math.max(clock[at + C.gap], F)
    checkFloorAt = closingFloor(rate, clock[at + C.top], clock[at + C.meet], F, merger)
    checkFloorRoot = Math.sqrt(rate > 0 ? Math.max(F, clock[at + C.meet]) : F)
    checkFloorReach = rate > 0 ? measureOf(clock, at, checkFloorRoot) : 0
    checkPace = precessionPace(clock, at, checkBound, checkStill)
    ladderUp[0] = -1
    ladderUp[1] = -1
    // The ladder of the clock's own moment, laid from it with no turn
    const home = onLadder(clock, at, since)
    carryNone(checkLead)
    ladderFrom(home, placeOn(clock, at, home, since), rootOn(clock, at, home, since), checkLead, 0, clock, at)
  }
  const home = onLadder(clock, at, since)
  const where = onLadder(clock, at, tau)
  if (where !== home && ladderUp[where] < 0) {
    // The other ladder, laid from where the floor is reached with the turn there
    ladderAt(clock, at, home, placeOn(clock, at, home, checkFloorAt), rootOn(clock, at, home, checkFloorAt))
    ladderFrom(where, placeOn(clock, at, where, checkFloorAt), rootOn(clock, at, where, checkFloorAt), carriedAt, 0, clock, at)
  }
  ladderAt(clock, at, where, placeOn(clock, at, where, tau), rootOn(clock, at, where, tau))
  return carriedAt
}

// What the clock's vectors are, carried: m, S1 and S2, and how fast each turns, with the turn they were carried by
// in carriedAt
const now = new Float64Array(18)
const hofmann = new Float64Array(4)

// The mass the two leave against the whole of theirs (finalMass) by the spins m, S1 and S2 of `vectors` and the
// clock's ratio and turn
function leftMass (clock: ArrayLike<number>, at: number, vectors: ArrayLike<number>) {
  const q = clock[at + PAIR_CLOCK.ratio]
  const turn = clock[at + PAIR_CLOCK.lean] < 0 ? -1 : 1
  const mainAlong = turn * (vectors[0] * vectors[3] + vectors[1] * vectors[4] + vectors[2] * vectors[5])
  const secondAlong = turn * (vectors[0] * vectors[6] + vectors[1] * vectors[7] + vectors[2] * vectors[8]) / (q * q)
  return q <= 1 ? finalMass(1 / q, mainAlong, secondAlong) : finalMass(q, secondAlong, mainAlong)
}

// The hole the two leave as the clock holds it, into mergedHeld: its size and its spin. Once they are one, or where
// nothing turns, as the clock holds it; before, by the spins as precession has carried them to the merger: the
// closed forms' (mergeSpins and leaveMass before the two are one) of those spins, the mass by its share of what the
// spins at the clock's own moment leave
function mergedHole (clock: ArrayLike<number>, at: number) {
  const C = PAIR_CLOCK
  const merger = clockMerger(clock, at)
  if (!(clock[at + C.precess] !== 0 && merger > 0 && Number.isFinite(merger))) {
    mergedHeld[0] = clock[at + C.mergedSize]
    for (let c = 0; c < 3; c++) mergedHeld[1 + c] = clock[at + C.mergedSpin + c]
    return mergedHeld
  }
  carriedTo(clock, at, merger)
  if (mergedLaid && mergedFor[0] === clock[at + C.mergedSize] && mergedFor[1] === clock[at + C.share]) return mergedHeld
  mergedLaid = true
  mergedFor[0] = clock[at + C.mergedSize]
  mergedFor[1] = clock[at + C.share]
  for (let c = 0; c < 9; c++) now[c] = clock[at + C.base + c]
  const before = leftMass(clock, at, now)
  precessionAt(clock, at, carriedAt, 0, clock[at + C.floor], now)
  mergedHeld[0] = clock[at + C.mergedSize] * leftMass(clock, at, now) / before
  closedSpin(clock, at, now, mergedHeld, 1)
  return mergedHeld
}

// The spin the two leave by the closed form (hofmannSpin, as mergeSpins has it before they are one) of the spins m,
// S1 and S2 of `vectors`, into `out` from `to`
function closedSpin (clock: ArrayLike<number>, at: number, vectors: ArrayLike<number>, out: Float64Array, to = 0) {
  const C = PAIR_CLOCK
  const q = clock[at + C.ratio]
  const sense = clock[at + C.lean] < 0 ? -1 : 1
  const share = 1 / (q * q)
  hofmannSpin(
    q, clock[at + C.share], vectors[3], vectors[4], vectors[5], vectors[6] * share, vectors[7] * share, vectors[8] * share,
    sense * vectors[0], sense * vectors[1], sense * vectors[2], hofmann
  )
  for (let c = 0; c < 3; c++) out[to + c] = hofmann[0] * hofmann[1 + c]
}

// Scratch numbers: a frame allocates none. Vectors of v by their first number: the line before the turn, the line
// and its three rates, the line's turn and its two, two at hand
const v = new Float64Array(48)
const E = 0
const U = 3
const OM = 15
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

// Taylor's series of the precession about a moment, by its orders (precessionJet): m to the third, S1 and S2 to the
// second, the spins' turns and the plane's to the second, each a vector a order; and the series of P / h^3, lean
// sqrt(h) and its inverse to the second
const JET = 4
const jm = new Float64Array(3 * JET)
const j1 = new Float64Array(3 * JET)
const j2 = new Float64Array(3 * JET)
const jw1 = new Float64Array(3 * JET)
const jw2 = new Float64Array(3 * JET)
const jg1 = new Float64Array(3 * JET)
const jg2 = new Float64Array(3 * JET)
const jx1 = new Float64Array(3 * JET)
const jx2 = new Float64Array(3 * JET)
const jd1 = new Float64Array(JET)
const jd2 = new Float64Array(JET)
const jScale = new Float64Array(3)
const jLean = new Float64Array(3)
const jInverse = new Float64Array(3)
const jPlane = new Float64Array(9)

// Taylor's series of y = c h^p to the second order from h's, h0 + h1 t + h2 t^2, into `out`
function powerSeries (c: number, p: number, h0: number, h1: number, h2: number, out: Float64Array) {
  const y0 = c * Math.pow(h0, p)
  const r1 = h1 / h0
  out[0] = y0
  out[1] = p * y0 * r1
  out[2] = y0 * (0.5 * p * (p - 1) * r1 * r1 + p * h2 / h0)
}

// The order `k` of a x b over two series, into `out` at order `k`
function crossSeries (a: Float64Array, b: Float64Array, k: number, out: Float64Array, scale = 1) {
  let x = 0
  let y = 0
  let z = 0
  for (let i = 0; i <= k; i++) {
    const ai = 3 * i
    const bj = 3 * (k - i)
    x += a[ai + 1] * b[bj + 2] - a[ai + 2] * b[bj + 1]
    y += a[ai + 2] * b[bj] - a[ai] * b[bj + 2]
    z += a[ai] * b[bj + 1] - a[ai + 1] * b[bj]
  }
  out[3 * k] = scale * x
  out[3 * k + 1] = scale * y
  out[3 * k + 2] = scale * z
}

/**
 * Taylor's series of a clock's precession about a moment where its vectors stand as `vectors` (m, S1, S2) and the
 * gap goes as h0 + h1 t + h2 t^2: the plane's turn m x dm / dt to the second order, into jPlane (three vectors, the
 * orders' coefficients). Each order of m, S1 and S2 the one before's rate over its order, the rates the law's.
 */
function precessionJet (clock: ArrayLike<number>, at: number, vectors: ArrayLike<number>, h0: number, h1: number, h2: number) {
  const C = PAIR_CLOCK
  const q = clock[at + C.ratio]
  const lean = clock[at + C.lean]
  const c1 = 2 + 1.5 * q
  const c2 = 2 + 1.5 / q
  powerSeries(clock[at + C.precess], -3, h0, h1, h2, jScale)
  powerSeries(lean, 0.5, h0, h1, h2, jLean)
  powerSeries(1 / lean, -0.5, h0, h1, h2, jInverse)
  for (let c = 0; c < 3; c++) {
    jm[c] = vectors[c]
    j1[c] = vectors[3 + c]
    j2[c] = vectors[6 + c]
  }
  for (let k = 0; k < 3; k++) {
    let d1 = 0
    let d2 = 0
    for (let i = 0; i <= k; i++) {
      for (let c = 0; c < 3; c++) {
        d1 += jm[3 * i + c] * j1[3 * (k - i) + c]
        d2 += jm[3 * i + c] * j2[3 * (k - i) + c]
      }
    }
    jd1[k] = d1
    jd2[k] = d2
    // The brackets: c_i L m - 1.5 (along the other + the ratio along its own) m + 0.5 the other spin
    for (let c = 0; c < 3; c++) {
      let x1 = 0.5 * j2[3 * k + c]
      let x2 = 0.5 * j1[3 * k + c]
      for (let i = 0; i <= k; i++) {
        const m = jm[3 * (k - i) + c]
        x1 += (c1 * jLean[i] - 1.5 * (jd2[i] + q * jd1[i])) * m
        x2 += (c2 * jLean[i] - 1.5 * (jd1[i] + jd2[i] / q)) * m
      }
      jx1[3 * k + c] = x1
      jx2[3 * k + c] = x2
      let w1 = 0
      let w2 = 0
      for (let i = 0; i <= k; i++) {
        w1 += jScale[i] * jx1[3 * (k - i) + c]
        w2 += jScale[i] * jx2[3 * (k - i) + c]
      }
      jw1[3 * k + c] = w1
      jw2[3 * k + c] = w2
    }
    // The spins' rates, and the plane's normal's, -(G1 + G2) / L
    crossSeries(jw1, j1, k, jg1)
    crossSeries(jw2, j2, k, jg2)
    for (let c = 0; c < 3; c++) {
      let f = 0
      for (let i = 0; i <= k; i++) f -= jInverse[i] * (jg1[3 * (k - i) + c] + jg2[3 * (k - i) + c])
      jm[3 * (k + 1) + c] = f / (k + 1)
      if (k < 2) {
        j1[3 * (k + 1) + c] = jg1[3 * k + c] / (k + 1)
        j2[3 * (k + 1) + c] = jg2[3 * k + c] / (k + 1)
      }
    }
  }
  // The plane's turn m x m', m' by its orders (k + 1) m_(k + 1)
  for (let k = 0; k < 3; k++) {
    let x = 0
    let y = 0
    let z = 0
    for (let i = 0; i <= k; i++) {
      const a = 3 * i
      const r = k - i + 1
      const b = 3 * r
      x += r * (jm[a + 1] * jm[b + 2] - jm[a + 2] * jm[b + 1])
      y += r * (jm[a + 2] * jm[b] - jm[a] * jm[b + 2])
      z += r * (jm[a] * jm[b + 1] - jm[a + 1] * jm[b])
    }
    jPlane[3 * k] = x
    jPlane[3 * k + 1] = y
    jPlane[3 * k + 2] = z
  }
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
    closingRates(clockGap(clock, at, tau), rate, clock[at + C.top], gapRates4)
    a = gapRates4[0]
    da = gapRates4[1]
    dda = gapRates4[2]
    ddda = gapRates4[3]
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
  // The line's turn, m x m' + omega m, and its two rates: the precession's series about the moment where it turns
  spinRate = 0
  if (clock[at + C.precess] !== 0) {
    precessionAt(clock, at, carriedAt, 0, held, now)
    precessionJet(clock, at, now, held, above ? da : 0, above ? dda / 2 : 0)
    spinRate = Math.max(Math.hypot(now[9], now[10], now[11]), Math.hypot(now[12], now[13], now[14]), Math.hypot(now[15], now[16], now[17]))
    for (let c = 0; c < 3; c++) {
      v[OM + c] = jPlane[c] + omega * jm[c]
      v[OM + 3 + c] = jPlane[3 + c] + omega * jm[3 + c] + dOmega * jm[c]
      v[OM + 6 + c] = 2 * (jPlane[6 + c] + omega * jm[6 + c] + dOmega * jm[3 + c] + 0.5 * ddOmega * jm[c])
    }
  } else {
    for (let c = 0; c < 3; c++) {
      const m = clock[at + C.base + c]
      v[OM + c] = omega * m
      v[OM + 3 + c] = dOmega * m
      v[OM + 6 + c] = ddOmega * m
    }
  }
  // The line: turned about the normal as the clock holds it by the phase, then carried with the plane; its rates
  // u' = Omega x u, u'' = Omega' x u + Omega x u', u''' = Omega'' x u + 2 Omega' x u' + Omega x u''
  turnInto(v, E, clock[at + C.base], clock[at + C.base + 1], clock[at + C.base + 2], phase, clock[at + C.line], clock[at + C.line + 1], clock[at + C.line + 2])
  carry(carriedAt, CARRIED.plane, v[E], v[E + 1], v[E + 2], v, U)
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

// Each hole's spin as the lens sees it, carried by its own turn, into `out` from `to`
function carrySpins (clock: ArrayLike<number>, at: number, out: Float64Array, to: number) {
  const spin = at + PAIR_CLOCK.spins
  carry(carriedAt, CARRIED.first, clock[spin], clock[spin + 1], clock[spin + 2], out, to)
  carry(carriedAt, CARRIED.second, clock[spin + 3], clock[spin + 4], clock[spin + 5], out, to + 3)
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
    const left = mergedHole(clock, at)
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
      out[H.spins + c] = left[1 + c]
      out[H.spins + 3 + c] = 0
    }
    out[H.sizes] = left[0]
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
  }
  carrySpins(clock, at, out, H.spins)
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
  layLine(clock, at, tau)
  for (let k = 0; k < 12; k++) out[CLOCK_LINE.line + k] = v[U + k]
  carrySpins(clock, at, out, CLOCK_LINE.spins)
  return out
}

// The clock's table, which the card reads where it would work the clock out (F27): the line from the main hole to
// the second and each hole's spin at moments a step apart over the span the light asks the pair at, each with its
// rates, from which the card lays them at any moment between by Hermite's quintic: the line from its value and its
// first two rates, its rate from its first three, and so to its third from its third, fourth and fifth, each spin
// from its value and two rates. The gap is the closing's own law on the card (clockGap), by Newton's steps. A column a
// moment, each rate times the step to its power: rows 0 to 5 the line and its five rates in xyz, the main hole's
// spin in the w of 0 to 2 and the second's in that of 3 to 5; rows 6 and 7 the main hole's spin's rate and second
// rate, the second's rate in the w of 6 to 8, and its second rate in row 8. A table's moments in two runs, one
// above the Orbit Floor and one below it, where the orbit's rate stops changing and its rates step, each run's ends
// taken on its own side; the hole the two leave in the column after the last, its place from the centre at the
// clock's reference and its size, its kick and the closing's top speed, and its spin. Two tables, the composite's and the sheet's, one above the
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
// The texture the two tables are sent on (TEXTURE_UNITS.clockTable) holds the Sheet Marks' lines below them
// (sheet_marks.ts: MARK_ROWS rows of MARK_POINTS texels, 256 of its 1024 columns, from row CLOCK_MARKS_ROW), which
// their program reads by texelFetch: two tables of one format no pass draws into, read at their texels' middles, on
// one texture, so they take one unit and the echo's coarse grid has its own (G18). The clock's reads divide by its rows
export const CLOCK_MARKS_ROW = CLOCK_TABLE.rows * CLOCK_TABLE.tables
export const CLOCK_TEXTURE_ROWS = CLOCK_MARKS_ROW + MARK_ROWS
const CLOCK_TURN = 0.15
const CLOCK_DELTA = 0.02
// How many moments a run is judged at for its step
const CLOCK_PROBES = 17

// What the card is sent of a table, five rows of four: the frame it is read in (its three rows, the clock's frame
// turned to the reader's) with the closing's rate C, the merger, and the gap where the pair does not close or the
// gap the two merge at where it does; the run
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
// x by more than the moment's). The clock's merger, closing's rate, top speed and merging gap while a table is laid
let layMerger = 0
let layClosing = 0
let layTop = 0
let layMeet = 0
const runByGap = [false, false]

// The line and the spins at `x` of a run laid by the gap (`byGap`) or by the moment into `out` (CLOCK_LINE), the
// line's rates taken by x: by the gap the moment t_c less the closing's time from -x to the merger, and the rates by
// t's of x, dt/dx = -4 x^3 / C + 1 / w and its two
function lineIn (clock: ArrayLike<number>, at: number, byGap: boolean, x: number, out: Float64Array) {
  if (!byGap) return clockLineAt(clock, at, x, out)
  clockLineAt(clock, at, layMerger - closingSpan(-x, layMeet, layClosing, layTop), out)
  const t1 = -4 * x * x * x / layClosing + 1 / layTop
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
  const pace = byGap ? 4 * Math.abs(x * x * x) / layClosing + 1 / layTop : 1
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
const holdMerged = new Float64Array(4)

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
  span[S.gap] = rate > 0 ? clock[at + C.meet] : clock[at + C.gap]
  span[S.merger] = Number.isFinite(merger) ? merger : 1e30
  layMerger = merger
  layClosing = rate
  layTop = clock[at + C.top]
  layMeet = clock[at + C.meet]
  // The runs: above the floor to where it is reached, below it on to the merger or the span's end
  const end = Math.min(to, merger)
  const floorAt = closingFloor(rate, layTop, layMeet, F, merger)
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
    const gapFrom = -clockGap(clock, at, runFrom[g])
    const gapTo = -clockGap(clock, at, runTo[g])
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
  // The hole the two leave: its place from the centre at the reference and its size, its kick, its spin. The card
  // reads it from the merger on, so a merger past the span (the precession carried to it would lay its checkpoints
  // all the way there, 1.6 ms a frame of a pair at Inspiral 1 thousands of r_s / c from it) has the clock's own
  holdMerged.fill(0)
  holdMerged[0] = clock[at + C.mergedSize]
  for (let c = 0; c < 3; c++) holdMerged[1 + c] = clock[at + C.mergedSpin + c]
  if (merger <= to) holdMerged.set(mergedHole(clock, at))
  for (let c = 0; c < 3; c++) {
    put(data, 0, column, c, clock[at + C.mergedAt + c])
    put(data, 1, column, c, clock[at + C.kick + c])
    put(data, 2, column, c, holdMerged[1 + c])
  }
  put(data, 0, column, 3, holdMerged[0])
  put(data, 1, column, 3, rate > 0 ? layTop : 0)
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

// The clock's vectors precession carries, and by which of its turns
const CARRIED_VECTORS = [PAIR_CLOCK.base, PAIR_CLOCK.own, PAIR_CLOCK.own + 3, PAIR_CLOCK.spins, PAIR_CLOCK.spins + 3] as const
const CARRIED_BY = [CARRIED.plane, CARRIED.first, CARRIED.second, CARRIED.first, CARRIED.second] as const

/**
 * The clock `tau` after the reference of the clock in `clock` from `at`, into `out` from `to` (they may be one):
 * the same pair, held at that moment, its plane, line and spins carried there, and the hole the two leave by the
 * spins as they stand then. Allocates nothing.
 */
export function clockMoved (clock: ArrayLike<number>, at: number, tau: number, out: Float64Array | number[], to: number) {
  const C = PAIR_CLOCK
  const merger = clockMerger(clock, at)
  const since = Math.min(0, merger)
  const until = Math.min(tau, merger)
  const phase = clockPhase(clock, at, since, until)
  // The hole the two leave: at the merger as it stands then; before it, its size as the spins then leave it
  let size = clock[at + C.mergedSize]
  if (until >= merger) {
    mergedHole(clock, at)
    size = mergedHeld[0]
    for (let c = 0; c < 3; c++) moved[c] = mergedHeld[1 + c]
  } else {
    for (let c = 0; c < 3; c++) moved[c] = clock[at + C.mergedSpin + c]
    if (clock[at + C.precess] !== 0 && size > 0) {
      for (let c = 0; c < 9; c++) now[c] = clock[at + C.base + c]
      const before = leftMass(clock, at, now)
      carriedTo(clock, at, until)
      precessionAt(clock, at, carriedAt, 0, clock[at + C.floor], now)
      size *= leftMass(clock, at, now) / before
      closedSpin(clock, at, now, moved)
    }
  }
  carriedTo(clock, at, until)
  turnInto(v, E, clock[at + C.base], clock[at + C.base + 1], clock[at + C.base + 2], phase, clock[at + C.line], clock[at + C.line + 1], clock[at + C.line + 2])
  for (let k = 0; k < CARRIED_VECTORS.length; k++) {
    const vector = CARRIED_VECTORS[k]
    carry(carriedAt, CARRIED_BY[k], clock[at + vector], clock[at + vector + 1], clock[at + vector + 2], movedVectors, 3 * k)
  }
  carry(carriedAt, CARRIED.plane, v[E], v[E + 1], v[E + 2], v, U)
  for (let c = 0; c < C.length; c++) out[to + c] = clock[at + c]
  for (let k = 0; k < CARRIED_VECTORS.length; k++) {
    for (let c = 0; c < 3; c++) out[to + CARRIED_VECTORS[k] + c] = movedVectors[3 * k + c]
  }
  for (let c = 0; c < 3; c++) {
    out[to + C.line + c] = v[U + c]
    out[to + C.mergedSpin + c] = moved[c]
  }
  out[to + C.mergedSize] = size
  out[to + C.merger] = merger - tau
  const rate = clock[at + C.closing]
  if (rate > 0) out[to + C.gap] = clockGap(clock, at, Math.min(tau, merger))
  for (let c = 0; c < 3; c++) out[to + C.mergedAt + c] = clock[at + C.mergedAt + c] + clock[at + C.kick + c] * tau
  return out
}
const moved = new Float64Array(3)
const movedVectors = new Float64Array(15)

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
  const held = Math.max(clockGap(clock, at, 0), clock[at + C.floor])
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
// Newton's steps the card takes to the gap from above: over 1e-8 to 1e16 r_s / c before the merger of pairs from Size
// 0.01 to 1 at Inspiral 1e-7 to 800, spins none to 0.998, a card's floats reach their rounding, 1.2e-7 of the gap,
// in 5 and are 3.5e-5 off in 4 (12.12.2026); one more where a pair asks a step more
const GAP_STEPS = 6
const CLOCK_WIDTH = CLOCK_TABLE.columns.toFixed(1)
const CLOCK_HEIGHT = CLOCK_TEXTURE_ROWS.toFixed(1)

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
    // The gap and its rates: the closing's law (gapBefore, gapRates of companion.ts), or the gap held. The gap the
    // two merge at is sent where the held one would be, the top speed in the merged column
    float a = clockZ.w;
    float da = 0.0;
    float dda = 0.0;
    float ddda = 0.0;
    if (clockX.w > 0.0) {
      float later = merger - tau;
      float rate = clockX.w;
      float meet = clockZ.w;
      float top = clockRead(count, row + 1.0).w;
      // Above the root, and down to it by Newton's steps: each part alone opens the gap more
      float e = min(min(top * later, rate * later / (4.0 * meet * meet * meet)), sqrt(sqrt(rate * later)));
      for (int k = 0; k < ${GAP_STEPS}; k++) {
        a = meet + e;
        e = max(e - (e * ((a + meet) * (a * a + meet * meet) / rate + 1.0 / top) - later) / (4.0 * a * a * a / rate + 1.0 / top), 0.0);
      }
      a = meet + e;
      da = -1.0 / (4.0 * a * a * a / rate + 1.0 / top);
      float g2 = 12.0 * a * a / rate;
      dda = g2 * da * da * da;
      ddda = (24.0 * a / rate + 3.0 * g2 * g2 * da) * da * da * da * da;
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
