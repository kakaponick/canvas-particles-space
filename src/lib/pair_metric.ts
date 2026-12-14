// The field of two holes, still or moving, either or both spinning: pairPull, pairPace and pairAt of step_pair.ts,
// and where a hole spins pairWhirled of step_pair_whirl.ts (below, "Where a hole spins" and pairWhirled), written
// again in TypeScript (pairClosed's round is the model's, scripts/laws/step_model.mjs), which the step moves a
// body by where both pull (its header says what the metric is), the metric itself, for a law that it solves
// Einstein's equations, and the energy and momentum a body has in it. The orbiting stars move by pairMotion
// (orbiters.ts), the field by its twin, and where a hole spins by the same geodesic written for the speed beside
// space's own (pairWhirled, which scripts/laws/pair.mjs holds to pairMotion), so one law moves both;
// scripts/laws/step_model.mjs steps its model by them, and scripts/mirrors/rows.mjs holds them to the shader's text. Lengths and speeds in any one unit, with
// light's speed `light`, and time in that unit's length over that speed; a hole is its place, its size
// (2 G M / c^2), its floor (the nearest a distance from it is taken) and its spin (chi along its axis, as the
// scene's spin is), and when it moves its velocity, acceleration and their rate of change, by the far camera's
// clock.
//
// The main thread steps the stars by it every frame, so what it works with allocates nothing: a pair is one
// row of numbers (PAIR_ROW), a body another, and what a point of the field is lives in this module's arrays.

import { grownRest, kerrLapse } from './kerr_orbit'
import { climbSeen, heldStill, kerrSeen, restWell } from './shift_light'
import { PAIR_FLOOR, SHADOW_RADII, LEAST_CLIMB, holeWell, shellPace } from './units'
import type { StepSettings } from './particle_simulation'

export type Vec3 = [number, number, number]

export interface PairHoles {
  first: Vec3
  second: Vec3
  sizes: [number, number]
  floors: [number, number]
  /** Each hole's spin, chi along its axis; none for holes that do not spin */
  spins?: [Vec3, Vec3]
  /** Each hole's velocity, acceleration and its rate of change; none for a still pair */
  speeds?: [Vec3, Vec3]
  falls?: [Vec3, Vec3]
  jerks?: [Vec3, Vec3]
}

// A pair as one row of numbers: each hole's place, velocity, acceleration and that one's rate, three numbers
// each, the main hole's first; their sizes and floors; light's speed; and the velocity and acceleration of the
// frame a body's place and velocity are counted from (none: the coordinates' own; the orbiting stars count
// theirs from the main hole, which moves); and each hole's spin, chi along its axis. pairRow lays one from
// PairHoles; the stars fill theirs in place. Last, the line from the main hole to the second and its rate where
// the holes' places are not the two ends of it, 0 elsewhere: the blast's light far from a turning pair takes each
// hole's field from where the hole stood at the light's retarded moment, moving on from there (F25,
// blast_echo_moving.ts), and the terms the two share from the line as they stood apart
export const PAIR_ROW = 47
export const PAIR_PLACES = 0
export const PAIR_SPEEDS = 6
export const PAIR_FALLS = 12
export const PAIR_JERKS = 18
export const PAIR_SIZES = 24
export const PAIR_FLOORS = 26
export const PAIR_LIGHT = 28
export const PAIR_FRAME_SPEED = 29
export const PAIR_FRAME_FALL = 32
export const PAIR_SPIN = 35
export const PAIR_APART = 41
export const PAIR_APART_RATE = 44

/**
 * The row of `holes` with light's speed `light`, a body's place and velocity counted from a frame moving at
 * `frameSpeed` with acceleration `frameFall` (none by default)
 */
export function pairRow (holes: PairHoles, light: number, frameSpeed?: ArrayLike<number>, frameFall?: ArrayLike<number>) {
  const row = new Float64Array(PAIR_ROW)
  layTwo(row, PAIR_PLACES, holes.first, holes.second)
  if (holes.speeds) layTwo(row, PAIR_SPEEDS, holes.speeds[0], holes.speeds[1])
  if (holes.falls) layTwo(row, PAIR_FALLS, holes.falls[0], holes.falls[1])
  if (holes.jerks) layTwo(row, PAIR_JERKS, holes.jerks[0], holes.jerks[1])
  row[PAIR_SIZES] = holes.sizes[0]
  row[PAIR_SIZES + 1] = holes.sizes[1]
  row[PAIR_FLOORS] = holes.floors[0]
  row[PAIR_FLOORS + 1] = holes.floors[1]
  row[PAIR_LIGHT] = light
  for (let c = 0; c < 3; c++) {
    if (frameSpeed) row[PAIR_FRAME_SPEED + c] = frameSpeed[c]
    if (frameFall) row[PAIR_FRAME_FALL + c] = frameFall[c]
  }
  if (holes.spins) layTwo(row, PAIR_SPIN, holes.spins[0], holes.spins[1])
  return row
}

// Two vectors into a row, one after the other from `at`. With pairAt and its parts below it is written to make
// nothing but what it hands back: the step's model lays a moving pair twice a piece of a particle's step
function layTwo (row: Float64Array, at: number, one: ArrayLike<number>, two: ArrayLike<number>) {
  for (let c = 0; c < 3; c++) {
    row[at + c] = one[c]
    row[at + 3 + c] = two[c]
  }
}

// What a point of the field is (pointOf): per hole the unit n from it, the distance r (no nearer than its floor),
// the space's stretch along n, A = s / (r - s), and its slope; the lapse squared L = -g_00, its gradient and
// rate; the shift B = c g_0i and its rate
const point = new Float64Array(25)
const N = 0
const R = 6
const A = 8
const SLOPE = 10
const L = 12
const GRAD = 13
const RATE = 16
const SHIFT = 17
const SHIFT_RATE = 20
// The cosine between the two radii, and 1 over the determinant the space is solved with (spaceSolve)
const COSINE = 23
const SOLVE = 24
// The line from the main hole to the second, e, and its rate
const line = new Float64Array(6)
// The vector from the main hole to the second and its rate (apartOf)
const apart = new Float64Array(6)

// The vector from the main hole to the second and its rate, into `apart`: the row's own line where it holds one
// (PAIR_APART), else the places' and the speeds' differences
function apartOf (row: ArrayLike<number>) {
  const held = row[PAIR_APART] || row[PAIR_APART + 1] || row[PAIR_APART + 2]
  for (let c = 0; c < 3; c++) {
    apart[c] = held ? row[PAIR_APART + c] : row[PAIR_PLACES + 3 + c] - row[PAIR_PLACES + c]
    apart[3 + c] = held ? row[PAIR_APART_RATE + c] : row[PAIR_SPEEDS + 3 + c] - row[PAIR_SPEEDS + c]
  }
}

// The point of the field the body `body` (its place, then its velocity) stands at, into `point`. Written with each
// division once, as its inverse: a star's frame works it out some ten thousand times
function pointOf (row: ArrayLike<number>, body: ArrayLike<number>) {
  const inLightSq = 1 / (row[PAIR_LIGHT] * row[PAIR_LIGHT])
  for (let a = 0; a < 2; a++) {
    const dx = body[0] - row[PAIR_PLACES + 3 * a]
    const dy = body[1] - row[PAIR_PLACES + 3 * a + 1]
    const dz = body[2] - row[PAIR_PLACES + 3 * a + 2]
    const length = Math.max(Math.sqrt(dx * dx + dy * dy + dz * dz), 0.000001)
    const inLength = 1 / length
    point[N + 3 * a] = dx * inLength
    point[N + 3 * a + 1] = dy * inLength
    point[N + 3 * a + 2] = dz * inLength
    const r = Math.max(length, row[PAIR_FLOORS + a])
    const s = row[PAIR_SIZES + a]
    const inside = 1 / (r - s)
    point[R + a] = r
    point[A + a] = s * inside
    point[SLOPE + a] = -s * inside * inside
  }
  const s1 = row[PAIR_SIZES]
  const s2 = row[PAIR_SIZES + 1]
  const in1 = 1 / point[R]
  const in2 = 1 / point[R + 1]
  const f1 = 1 - s1 * in1
  const f2 = 1 - s2 * in2
  apartOf(row)
  const ax = apart[0]
  const ay = apart[1]
  const az = apart[2]
  const inGap = 1 / Math.max(Math.sqrt(ax * ax + ay * ay + az * az), 0.000001)
  // The line from the main hole to the second, e, and its rate: the gauge's term is each hole's space laid on the
  // other's potential, less the part of it that would only move the other hole off its place
  const ex = ax * inGap
  const ey = ay * inGap
  const ez = az * inGap
  const rx = apart[3]
  const ry = apart[4]
  const rz = apart[5]
  const along = ex * rx + ey * ry + ez * rz
  line[0] = ex
  line[1] = ey
  line[2] = ez
  line[3] = (rx - ex * along) * inGap
  line[4] = (ry - ey * along) * inGap
  line[5] = (rz - ez * along) * inGap
  // How fast the gap closes, and the terms the two share
  const closing = along
  const shared = 0.5 * s1 * s2 * inGap
  const across = 0.5 * s1 * s2
  const k = point[N] * point[N + 3] + point[N + 1] * point[N + 4] + point[N + 2] * point[N + 5]
  const inverseSq = in1 * in1 + in2 * in2
  point[COSINE] = k
  point[SOLVE] = 1 / ((1 + point[A]) * (1 + point[A + 1]) - point[A] * point[A + 1] * k * k)
  let lapse = f1 * f2 + shared * (in1 + in2) - across * k * inverseSq
  let rate = -shared * closing * inGap * (in1 + in2)
  for (let a = 0; a < 2; a++) {
    const n = N + 3 * a
    const other = N + 3 - 3 * a
    const v = PAIR_SPEEDS + 3 * a
    const w = PAIR_FALLS + 3 * a
    const j = PAIR_JERKS + 3 * a
    const s = row[PAIR_SIZES + a]
    const inR = a === 0 ? in1 : in2
    const inRr = inR * inR
    const sign = a === 0 ? -1 : 1
    const nx = point[n]
    const ny = point[n + 1]
    const nz = point[n + 2]
    const vx = row[v]
    const vy = row[v + 1]
    const vz = row[v + 2]
    const wx = row[w]
    const wy = row[w + 1]
    const wz = row[w + 2]
    const q = nx * vx + ny * vy + nz * vz
    const vSq = vx * vx + vy * vy + vz * vz
    const nw = nx * wx + ny * wy + nz * wz
    const en = ex * nx + ey * ny + ez * nz
    const nRate = nx * line[3] + ny * line[4] + nz * line[5]
    const vw = vx * wx + vy * wy + vz * wz
    const nJerk = nx * row[j] + ny * row[j + 1] + nz * row[j + 2]
    // The static part's gradient through this hole: its lapse, the interaction and the shared cross term; then the
    // motion's, as n, v, w and e times these
    const towardN = ((a === 0 ? f2 : f1) * s - shared) * inRr + across * 2 * k * inRr * inR + across * inverseSq * k * inR -
      3 * sign * across * en * inRr * inR + s * inLightSq * inRr * (vSq + 1.5 * q * q) + 0.5 * s * inLightSq * inR * nw
    const towardOther = -across * inverseSq * inR
    const towardE = sign * across * inRr * inR
    const towardV = -s * inLightSq * inRr * q
    const towardW = -0.5 * s * inLightSq * inR
    lapse += sign * across * en * inRr
    rate += sign * across * nRate * inRr
    // The motion's part of the lapse, -(s / r)(v^2 + q^2 / 2) / c^2 - (s / 2)(n . w) / c^2
    lapse -= s * inR * (vSq + 0.5 * q * q) * inLightSq + 0.5 * s * nw * inLightSq
    const ox = towardN * nx + towardOther * point[other] + towardE * ex + towardV * vx + towardW * wx
    const oy = towardN * ny + towardOther * point[other + 1] + towardE * ey + towardV * vy + towardW * wy
    const oz = towardN * nz + towardOther * point[other + 2] + towardE * ez + towardV * vz + towardW * wz
    if (a === 0) {
      point[GRAD] = ox
      point[GRAD + 1] = oy
      point[GRAD + 2] = oz
    } else {
      point[GRAD] += ox
      point[GRAD + 1] += oy
      point[GRAD + 2] += oz
    }
    // Its rate where the field stands still: the hole carries its part of the field with it, and the speed and
    // acceleration the motion's part is taken with change
    rate -= vx * ox + vy * oy + vz * oz
    rate -= s * inLightSq * inR * (2 * vw + q * nw) + 0.5 * s * inLightSq * nJerk
    // The shift, -(s / r)(v + (n . v) n), and its rate
    const shiftAlong = -s * inR
    const rateN = s * inRr * (vSq - 3 * q * q) - s * inR * nw
    if (a === 0) {
      point[SHIFT] = shiftAlong * (vx + q * nx)
      point[SHIFT + 1] = shiftAlong * (vy + q * ny)
      point[SHIFT + 2] = shiftAlong * (vz + q * nz)
      point[SHIFT_RATE] = rateN * nx + shiftAlong * wx
      point[SHIFT_RATE + 1] = rateN * ny + shiftAlong * wy
      point[SHIFT_RATE + 2] = rateN * nz + shiftAlong * wz
    } else {
      point[SHIFT] += shiftAlong * (vx + q * nx)
      point[SHIFT + 1] += shiftAlong * (vy + q * ny)
      point[SHIFT + 2] += shiftAlong * (vz + q * nz)
      point[SHIFT_RATE] += rateN * nx + shiftAlong * wx
      point[SHIFT_RATE + 1] += rateN * ny + shiftAlong * wy
      point[SHIFT_RATE + 2] += rateN * nz + shiftAlong * wz
    }
  }
  point[L] = lapse
  point[RATE] = rate
}

// The space h = 1 + sum of A n n solved for `from` (three numbers at `at`): h z = y, z = y - alpha n1 - beta n2,
// into `to` at `toAt`
function spaceSolve (from: Float64Array, at: number, to: Float64Array, toAt: number) {
  const a1 = point[A]
  const a2 = point[A + 1]
  const k = point[COSINE]
  let y1 = 0
  let y2 = 0
  for (let c = 0; c < 3; c++) {
    y1 += point[N + c] * from[at + c]
    y2 += point[N + 3 + c] * from[at + c]
  }
  const alpha = (a1 * y1 * (1 + a2) - a1 * k * a2 * y2) * point[SOLVE]
  const beta = (a2 * y2 * (1 + a1) - a2 * k * a1 * y1) * point[SOLVE]
  for (let c = 0; c < 3; c++) to[toAt + c] = from[at + c] - alpha * point[N + c] - beta * point[N + 3 + c]
}

// The body's velocity in the coordinates, U = u + F T, F the frame's, and dt / dtau = T into its fourth place,
// from g U U = -c^2: (L c^2 - 2 B . F - F h F) T^2 - 2 T (B . u + F h u) - (c^2 + u h u) = 0, by the root the
// step's pairTime takes (step_pair.ts says how it is written and held). It holds where L falls below 0 outside a
// moving hole's horizon (along its motion, out to 1.021 r_s at 0.119 c and 1.066 at 0.21 c), as round a boosted
// hole, where nature's lab clock does too; held at L 1e-6 there, the stars and the step's model took a clock the
// card's step does not
const moving = new Float64Array(4)
function timeOf (row: ArrayLike<number>, body: ArrayLike<number>) {
  const lightSq = row[PAIR_LIGHT] * row[PAIR_LIGHT]
  const a1 = point[A]
  const a2 = point[A + 1]
  let nu1 = 0
  let nu2 = 0
  let nf1 = 0
  let nf2 = 0
  let uu = 0
  let ff = 0
  let fu = 0
  let bu = 0
  let bf = 0
  for (let c = 0; c < 3; c++) {
    const u = body[3 + c]
    const f = row[PAIR_FRAME_SPEED + c]
    nu1 += point[N + c] * u
    nu2 += point[N + 3 + c] * u
    nf1 += point[N + c] * f
    nf2 += point[N + 3 + c] * f
    uu += u * u
    ff += f * f
    fu += f * u
    bu += point[SHIFT + c] * u
    bf += point[SHIFT + c] * f
  }
  const stretched = uu + a1 * nu1 * nu1 + a2 * nu2 * nu2
  const lead = (point[L] - (2 * bf + ff + a1 * nf1 * nf1 + a2 * nf2 * nf2) / lightSq) * lightSq
  const along = bu + fu + a1 * nf1 * nu1 + a2 * nf2 * nu2
  const free = lightSq + stretched
  let time
  if (along > 0) {
    const held = Math.max(lead, 0.000001 * lightSq)
    time = (along + Math.sqrt(along * along + held * free)) / held
  } else {
    time = free / Math.max(Math.sqrt(Math.max(along * along + lead * free, 0)) - along, 0.000001 * lightSq)
  }
  for (let c = 0; c < 3; c++) moving[c] = body[3 + c] + row[PAIR_FRAME_SPEED + c] * time
  moving[3] = time
}

// The symbols of the first kind on the four-velocity, Q_l, then c Q_0; h^-1 Q, then b = h^-1 B
const symbols = new Float64Array(4)
const solved = new Float64Array(6)

/**
 * The geodesic's acceleration by the body's own clock, of the body `body` (its place, then its velocity by its own
 * clock, counted from the row's frame), into `out` from 0, in that frame; and the rate of a far camera's clock at
 * which its own runs, into `out[3]`. Where a hole spins or moves, `root` picks the root of its clock as pairClockFrom's
 * does (E49): a path that carries its dt / dtau keeps the root it is on, which pairTimeRate moves on.
 */
export function pairMotion (row: ArrayLike<number>, body: ArrayLike<number>, out: Float64Array | number[], root = 0) {
  if (spins(row) || moves(row)) {
    spunMotion(row, body, out, 0, root)
    return
  }
  pointOf(row, body)
  timeOf(row, body)
  const light = row[PAIR_LIGHT]
  const lightSq = light * light
  const T = moving[3]
  const ux = moving[0]
  const uy = moving[1]
  const uz = moving[2]
  const uSq = ux * ux + uy * uy + uz * uz
  // Q_l = Gamma_l(alpha beta) u u and c Q_0, the Christoffel symbols of the first kind on the four-velocity
  let Q0 = -0.5 * lightSq * T * T * point[RATE] - lightSq * T * (ux * point[GRAD] + uy * point[GRAD + 1] + uz * point[GRAD + 2])
  for (let c = 0; c < 3; c++) symbols[c] = T * T * (point[SHIFT_RATE + c] + 0.5 * lightSq * point[GRAD + c])
  for (let a = 0; a < 2; a++) {
    const n = N + 3 * a
    const v = PAIR_SPEEDS + 3 * a
    const s = row[PAIR_SIZES + a]
    const inR = 1 / point[R + a]
    const stretch = point[A + a]
    const slope = point[SLOPE + a]
    const nu = point[n] * ux + point[n + 1] * uy + point[n + 2] * uz
    const q = point[n] * row[v] + point[n + 1] * row[v + 1] + point[n + 2] * row[v + 2]
    const vu = row[v] * ux + row[v + 1] * uy + row[v + 2] * uz
    // The space's own: Gamma of h on u u
    const space = 0.5 * slope * nu * nu + stretch * (uSq - nu * nu) * inR
    // The rate of the space where it stands, d h / dt u = -(v . grad)(A n n) u
    const rateAlongN = -(slope * q * nu - 2 * stretch * q * nu * inR + stretch * vu * inR)
    const rateAlongV = -stretch * nu * inR
    // The shift's curl, (d_j B_l - d_l B_j) u^j
    const curl = -2 * s * inR * inR
    // Q_l's along n and along v
    const towardN = space + T * rateAlongN + T * curl * vu
    const towardV = T * rateAlongV - T * curl * nu
    for (let c = 0; c < 3; c++) symbols[c] += towardN * point[n + c] + towardV * row[v + c]
    // c Q_0's: u J u, J the shift's gradient, and -u (d h / dt) u / 2
    Q0 += -s * q * inR * inR * (uSq - 3 * nu * nu) + 0.5 * (slope * q * nu * nu + 2 * stretch * nu * (vu - q * nu) * inR)
  }
  symbols[3] = Q0
  spaceSolve(symbols, 0, solved, 0)
  spaceSolve(point, SHIFT, solved, 3)
  let bB = 0
  let bQ = 0
  for (let c = 0; c < 3; c++) {
    bB += solved[3 + c] * point[SHIFT + c]
    bQ += solved[3 + c] * symbols[c]
  }
  const lapseSq = Math.max(point[L] + bB / lightSq, 0.000001)
  // d^2 t / dtau^2, which is dT / dtau: (c Q_0 - b . Q) / (c^2 N^2)
  const mixed = (symbols[3] - bQ) / (lightSq * lapseSq)
  // In a frame moving at F with acceleration G, x = X - X_F(t): its acceleration is the coordinates' less
  // G T^2 and F dT / dtau
  for (let c = 0; c < 3; c++) {
    out[c] = -solved[c] - solved[3 + c] * mixed - row[PAIR_FRAME_FALL + c] * T * T - row[PAIR_FRAME_SPEED + c] * mixed
  }
  out[3] = 1 / T
}

/**
 * What the body `body` (its place, then its velocity by its own clock, counted from the row's frame) has: its
 * energy -p_t / c^2 into `out[0]`, 1 at rest far from both holes, which a static metric keeps; and its momentum
 * p_i (a speed) into `out[1]` to `out[3]`, whose angular momentum about the pair's centre a circular pair's field
 * keeps beside it, E - Omega J.
 */
export function pairMomenta (row: ArrayLike<number>, body: ArrayLike<number>, out: Float64Array | number[]) {
  if (spins(row) || moves(row)) {
    spunMomenta(row, body, out)
    return
  }
  pointOf(row, body)
  timeOf(row, body)
  const light = row[PAIR_LIGHT]
  const T = moving[3]
  let a = 0
  let b = 0
  let bu = 0
  for (let c = 0; c < 3; c++) {
    a += point[N + c] * moving[c]
    b += point[N + 3 + c] * moving[c]
    bu += point[SHIFT + c] * moving[c]
  }
  out[0] = point[L] * T - bu / (light * light)
  for (let c = 0; c < 3; c++) out[c + 1] = point[SHIFT + c] * T + moving[c] + point[A] * a * point[N + c] + point[A + 1] * b * point[N + 3 + c]
}

/**
 * E^2 of the body `body` (its place, then its velocity by its own clock), which a still pair's geodesic keeps; 1 at
 * rest far from both holes.
 */
export function pairEnergySq (row: ArrayLike<number>, body: ArrayLike<number>) {
  const out = [0, 0, 0, 0]
  pairMomenta(row, body, out)
  return out[0] * out[0]
}

/**
 * The metric at `place` in the coordinates (c t, x, y, z): g_00, g_0x, g_0y, g_0z, then g_xx, g_xy, g_xz, g_yy,
 * g_yz, g_zz, into `out`.
 */
export function pairMetric (row: ArrayLike<number>, place: ArrayLike<number>, out: Float64Array | number[]) {
  if (spins(row) || moves(row)) {
    spunMetric(row, place, out)
    return
  }
  pointOf(row, place)
  out[0] = -point[L]
  for (let c = 0; c < 3; c++) out[1 + c] = point[SHIFT + c] / row[PAIR_LIGHT]
  let o = 4
  for (let i = 0; i < 3; i++) {
    for (let j = i; j < 3; j++) {
      out[o++] = (i === j ? 1 : 0) + point[A] * point[N + i] * point[N + j] + point[A + 1] * point[N + 3 + i] * point[N + 3 + j]
    }
  }
}

/**
 * -g_00 of two holes, which light climbs out of (F34): pairLapse of step_light.ts written again (the mirror row
 * `pairLapse`), for the orbiting stars (orbiters.ts). `own` is the product of the holes' own wells as a body's
 * observers take them (1 - r_s / r, holeWell, kerrLapse; round a pair that moves or spins each in that hole's own
 * frame, F47, whose boosts count the holes' velocities, so the metric's terms of them are not taken twice); to it are
 * added the terms the two share, as pointOf lays L: Einstein, Infeld and Hoffmann's interaction, r_s1 r_s2 / (2 d)
 * (1 / r1 + 1 / r2), and the gauge's, -r_s1 r_s2 / 2 ((n1 . n2)(1 / r1^2 + 1 / r2^2) + e . n1 / r1^2 - e . n2 / r2^2);
 * and `carried`, what the holes' accelerations add, -(r_s / 2)(n . w) / c^2 of each (E36), which no boost counts.
 * `from1` and `from2` are the place from each hole, `line` the unit e from the main hole to the second, `gap` long,
 * `sizes` their r_s, all in one unit. Inside a horizon (`own` 0) nothing climbs out: 0. Round a pair one of whose
 * holes spins the cross terms of the two turns of space are left out, the simplification over the step's climb in
 * step_space_light.ts, its three facts dated there
 */
export function pairLapse (own: number, carried: number, from1: ArrayLike<number>, from2: ArrayLike<number>, line: ArrayLike<number>, gap: number, sizes: ArrayLike<number>) {
  if (own <= 0) return 0
  const r1 = Math.max(Math.sqrt(from1[0] * from1[0] + from1[1] * from1[1] + from1[2] * from1[2]), 0.000001)
  const r2 = Math.max(Math.sqrt(from2[0] * from2[0] + from2[1] * from2[1] + from2[2] * from2[2]), 0.000001)
  const across = 0.5 * sizes[0] * sizes[1]
  const inverseSq = 1 / (r1 * r1) + 1 / (r2 * r2)
  const cosine = (from1[0] * from2[0] + from1[1] * from2[1] + from1[2] * from2[2]) / (r1 * r2)
  const along1 = (line[0] * from1[0] + line[1] * from1[1] + line[2] * from1[2]) / (r1 * r1 * r1)
  const along2 = (line[0] * from2[0] + line[1] * from2[1] + line[2] * from2[2]) / (r2 * r2 * r2)
  const shared = across / Math.max(gap, 0.000001) * (1 / r1 + 1 / r2) - across * (cosine * inverseSq + along1 - along2)
  return Math.max(own + shared + carried, 0)
}

// Where a hole spins (the field pairWhirled of step_pair_whirl.ts lays): each hole's own field is Kerr's in Boyer and
// Lindquist's coordinates, r the distance from the hole and theta the angle from its axis, as the step's Kerr law
// has it: its space (Sigma / Delta) n n + (Sigma / r^2)(1 - n n) + (Sigma + r_s r) / (Sigma r^4) m m, m = J x r n with
// J Kerr's a along the axis (chi r_s / 2), laid together as Schwarzschild's are above; its lapse squared F = 1 - r_s
// r / Sigma in the product of the lapses; its turn of space, the shift -c phi m, phi = r_s / (Sigma r); and a hole
// that moves carries its field and adds its turn of space boosted, 2 v . B / c^2, to the lapse squared. At no spin
// these are Schwarzschild's, which the path above works out at less cost, so a row whose holes do not spin takes it.
// Each hole's own field where the body stands, OWN numbers a hole: n, r, J, m, F and its gradient, the space's P
// along n n, W everywhere and V along m m, and phi, each with its gradient; all are functions of r and j = J . x,
// whose gradients are n and J
const OWN = 30
const O_N = 0
const O_R = 3
const O_J = 4
const O_M = 7
const O_F = 10
const O_GF = 11
const O_P = 14
const O_GP = 15
const O_W = 18
const O_GW = 19
const O_V = 22
const O_GV = 23
const O_PHI = 26
const O_GPHI = 27
const kerr = new Float64Array(2 * OWN)
// The point of a spinning pair's field: the lapse squared, its gradient and rate, the shift and its rate, and the
// space h by rows
const spun = new Float64Array(20)
const S_L = 0
const S_GRAD = 1
const S_RATE = 4
const S_SHIFT = 5
const S_H = 11

const spins = (row: ArrayLike<number>) => row[PAIR_SPIN] !== 0 || row[PAIR_SPIN + 1] !== 0 || row[PAIR_SPIN + 2] !== 0 ||
  row[PAIR_SPIN + 3] !== 0 || row[PAIR_SPIN + 4] !== 0 || row[PAIR_SPIN + 5] !== 0

// Hole `a`'s own still field where the body stands at (dx, dy, dz) from it in its own frame, into its OWN numbers of
// `kerr`: its floor is read there
function kerrAt (row: ArrayLike<number>, a: number, dx: number, dy: number, dz: number) {
  const o = a * OWN
  const size = row[PAIR_SIZES + a]
  const length = Math.max(Math.sqrt(dx * dx + dy * dy + dz * dz), 0.000001)
  const nx = dx / length
  const ny = dy / length
  const nz = dz / length
  const r = Math.max(length, row[PAIR_FLOORS + a])
  const jx = 0.5 * size * row[PAIR_SPIN + 3 * a]
  const jy = 0.5 * size * row[PAIR_SPIN + 3 * a + 1]
  const jz = 0.5 * size * row[PAIR_SPIN + 3 * a + 2]
  const j = r * (nx * jx + ny * jy + nz * jz)
  const a2 = jx * jx + jy * jy + jz * jz
  const rr = r * r
  const r4 = rr * rr
  const sigma = rr + j * j / rr
  const delta = rr - size * r + a2
  const sigmaR = 2 * r - 2 * j * j / (rr * r)
  const sigmaJ = 2 * j / rr
  const h = size * r / sigma
  const hR = size / sigma - h * sigmaR / sigma
  const hJ = -h * sigmaJ / sigma
  const g = (size * r - a2) / (delta * rr)
  const gR = (size - g * ((2 * r - size) * rr + 2 * r * delta)) / (delta * rr)
  const phi = size / (sigma * r)
  kerr[o + O_N] = nx
  kerr[o + O_N + 1] = ny
  kerr[o + O_N + 2] = nz
  kerr[o + O_R] = r
  kerr[o + O_J] = jx
  kerr[o + O_J + 1] = jy
  kerr[o + O_J + 2] = jz
  kerr[o + O_M] = (jy * nz - jz * ny) * r
  kerr[o + O_M + 1] = (jz * nx - jx * nz) * r
  kerr[o + O_M + 2] = (jx * ny - jy * nx) * r
  kerr[o + O_F] = 1 - h
  kerr[o + O_P] = sigma * g
  kerr[o + O_W] = j * j / r4
  kerr[o + O_V] = (1 + h) / r4
  kerr[o + O_PHI] = phi
  gradOf(o + O_GF, o, -hR, -hJ)
  gradOf(o + O_GP, o, sigmaR * g + sigma * gR, sigmaJ * g)
  gradOf(o + O_GW, o, -4 * j * j / (r4 * r), 2 * j / r4)
  gradOf(o + O_GV, o, hR / r4 - 4 * (1 + h) / (r4 * r), hJ / r4)
  gradOf(o + O_GPHI, o, -phi * (sigma + r * sigmaR) / (sigma * r), -phi * sigmaJ / sigma)
}

// A gradient into `kerr` at `at`: `byR` along the hole's n and `byJ` along its J
function gradOf (at: number, o: number, byR: number, byJ: number) {
  for (let c = 0; c < 3; c++) kerr[at + c] = byR * kerr[o + O_N + c] + byJ * kerr[o + O_J + c]
}

// A hole that moves carries its own field: near it the metric is the hole's own, Kerr's or Schwarzschild's in its
// own frame, Lorentz-boosted to its velocity (E36). The boost Lambda takes the coordinates (c t, x) to the hole's,
// t' = gamma (t - beta . x / c), x' = M (x - X) with M = 1 + kappa beta beta, kappa = gamma^2 / (gamma + 1),
// beta = v / c; the hole's own part of the metric is Lambda H' Lambda, H' its still field where the body stands in its frame
// (kerrAt): H'_00 = 1 - F, H'_0i = -phi m, H'_ij = K = P n n + W + V m m. It is exact for a hole that moves at
// one velocity, and its first order in v is the motion's terms the field took before, -(r_s / r)(v^2 + (n . v)^2 /
// 2) / c^2 in the lapse squared, -(r_s / r)(v + (n . v) n) in the shift and Kerr's 2 v . B / c^2: laid on the hole's
// own space unboosted beside them, the space r_s / (r - r_s) n n parted from the boosted hole's where r_s v / c nears
// r - r_s, and a body moving with the hole had to outrun light out to 1.2 r_s at 0.21 c. Lambda, its rate as the
// hole's velocity changes (per c t: beta' = w / c^2) and M's, so a hole that is accelerated carries its field at the
// velocity it has. What the two share, the product of their own parts of -g_00, A = (Lambda H' Lambda)_00 (each one's
// 1 - F at no speed: ownHeld), Einstein, Infeld and Hoffmann's term, the gauge's and each moving hole's -(r_s / 2)
// (n . w) / c^2, stays first post-Newtonian in the frame of the coordinates, L_I, and the lapse squared is L = 1 -
// sum of A + L_I = (1 - A1)(1 - A2) + the rest: beside the other hole each keeps the zero of its own lapse alone.
const BOOST = 32
const K_GAMMA = 0
const K_BETA = 1
const K_BDOT = 4
const K_M = 7
const K_GDOT = 16
const K_GBDOT = 17
const K_MDOT = 20
const K_X = 29
const boosts = new Float64Array(2 * BOOST)

const moves = (row: ArrayLike<number>) => {
  for (let c = 0; c < 6; c++) if (row[PAIR_SPEEDS + c] !== 0 || row[PAIR_FALLS + c] !== 0) return true
  return false
}

// Hole `a`'s boost where the body stands at `place`, into `boosts` at a * BOOST, and its own still field in its own
// frame into `kerr`
function boostOf (row: ArrayLike<number>, a: number, place: ArrayLike<number>) {
  const b = a * BOOST
  const light = row[PAIR_LIGHT]
  const inLight = 1 / light
  const inLightSq = inLight * inLight
  let bb = 0
  let bd = 0
  for (let c = 0; c < 3; c++) {
    const beta = row[PAIR_SPEEDS + 3 * a + c] * inLight
    const rate = row[PAIR_FALLS + 3 * a + c] * inLightSq
    boosts[b + K_BETA + c] = beta
    boosts[b + K_BDOT + c] = rate
    bb += beta * beta
    bd += beta * rate
    boosts[b + K_X + c] = place[c] - row[PAIR_PLACES + 3 * a + c]
  }
  const gamma = 1 / Math.sqrt(1 - Math.min(bb, 0.999999))
  const kappa = gamma * gamma / (gamma + 1)
  const gammaRate = gamma * gamma * gamma * bd
  const kappaRate = gamma * gamma * gamma * gamma * (gamma + 2) / ((gamma + 1) * (gamma + 1)) * bd
  boosts[b + K_GAMMA] = gamma
  boosts[b + K_GDOT] = gammaRate
  for (let i = 0; i < 3; i++) {
    const bi = boosts[b + K_BETA + i]
    const di = boosts[b + K_BDOT + i]
    boosts[b + K_GBDOT + i] = gamma * di + gammaRate * bi
    for (let j = 0; j < 3; j++) {
      const bj = boosts[b + K_BETA + j]
      const dj = boosts[b + K_BDOT + j]
      boosts[b + K_M + 3 * i + j] = (i === j ? 1 : 0) + kappa * bi * bj
      boosts[b + K_MDOT + 3 * i + j] = kappaRate * bi * bj + kappa * (di * bj + bi * dj)
    }
  }
  let x0 = 0
  let x1 = 0
  let x2 = 0
  for (let j = 0; j < 3; j++) {
    const xj = boosts[b + K_X + j]
    x0 += boosts[b + K_M + j] * xj
    x1 += boosts[b + K_M + 3 + j] * xj
    x2 += boosts[b + K_M + 6 + j] * xj
  }
  kerrAt(row, a, x0, x1, x2)
}

// Lambda y of the boost at `b` of `src` (a 4-vector y at `at`: y^0, then its three), into `out` at `outAt`
function lambdaOf (src: ArrayLike<number>, b: number, y: ArrayLike<number>, at: number, out: Float64Array, outAt: number) {
  const g = src[b + K_GAMMA]
  const y0 = y[at]
  let by = 0
  for (let c = 0; c < 3; c++) by += src[b + K_BETA + c] * y[at + 1 + c]
  out[outAt] = g * (y0 - by)
  for (let i = 0; i < 3; i++) {
    out[outAt + 1 + i] = src[b + K_M + 3 * i] * y[at + 1] + src[b + K_M + 3 * i + 1] * y[at + 2] + src[b + K_M + 3 * i + 2] * y[at + 3] -
      g * src[b + K_BETA + i] * y0
  }
}

// Lambda's rate (per c t) on y, into `out` at `outAt`
function lambdaRate (src: ArrayLike<number>, b: number, y: ArrayLike<number>, at: number, out: Float64Array, outAt: number) {
  const y0 = y[at]
  let gy = 0
  for (let c = 0; c < 3; c++) gy += src[b + K_GBDOT + c] * y[at + 1 + c]
  out[outAt] = src[b + K_GDOT] * y0 - gy
  for (let i = 0; i < 3; i++) {
    out[outAt + 1 + i] = src[b + K_MDOT + 3 * i] * y[at + 1] + src[b + K_MDOT + 3 * i + 1] * y[at + 2] + src[b + K_MDOT + 3 * i + 2] * y[at + 3] -
      src[b + K_GBDOT + i] * y0
  }
}

// H' y of the still field at `o` of `own` (OWN numbers), y a 4-vector at `at`, into `out` at `outAt`
function stillOn (own: ArrayLike<number>, o: number, y: ArrayLike<number>, at: number, out: Float64Array, outAt: number) {
  const y0 = y[at]
  let ny = 0
  let my = 0
  for (let c = 0; c < 3; c++) {
    ny += own[o + O_N + c] * y[at + 1 + c]
    my += own[o + O_M + c] * y[at + 1 + c]
  }
  const phi = own[o + O_PHI]
  out[outAt] = (1 - own[o + O_F]) * y0 - phi * my
  for (let c = 0; c < 3; c++) {
    out[outAt + 1 + c] = -phi * own[o + O_M + c] * y0 + own[o + O_P] * ny * own[o + O_N + c] + own[o + O_W] * y[at + 1 + c] + own[o + O_V] * my * own[o + O_M + c]
  }
}

// G' = grad'(H' U U / 2) of the still field at `o`, U held (a 4-vector at `at`), into `out` at `outAt` (three)
function stillSlope (own: ArrayLike<number>, o: number, U: ArrayLike<number>, at: number, out: Float64Array, outAt: number) {
  const u0 = U[at]
  const ux = U[at + 1]
  const uy = U[at + 2]
  const uz = U[at + 3]
  let nu = 0
  let mu = 0
  for (let c = 0; c < 3; c++) {
    nu += own[o + O_N + c] * U[at + 1 + c]
    mu += own[o + O_M + c] * U[at + 1 + c]
  }
  const uSq = ux * ux + uy * uy + uz * uz
  const r = own[o + O_R]
  const P = own[o + O_P]
  const V = own[o + O_V]
  const phi = own[o + O_PHI]
  const jx = own[o + O_J]
  const jy = own[o + O_J + 1]
  const jz = own[o + O_J + 2]
  // u x J
  const cross0 = uy * jz - uz * jy
  const cross1 = uz * jx - ux * jz
  const cross2 = ux * jy - uy * jx
  for (let c = 0; c < 3; c++) {
    const crossed = c === 0 ? cross0 : c === 1 ? cross1 : cross2
    const space = nu * nu * own[o + O_GP + c] + 2 * P * nu * (U[at + 1 + c] - nu * own[o + O_N + c]) / r + uSq * own[o + O_GW + c] + mu * mu * own[o + O_GV + c] +
      2 * V * mu * crossed
    out[outAt + c] = -0.5 * u0 * u0 * own[o + O_GF + c] - u0 * (own[o + O_GPHI + c] * mu + phi * crossed) + 0.5 * space
  }
}

// D' = (d . grad') H' y of the still field at `o`, d three numbers at `dAt`, y a 4-vector at `yAt`, into `out` at
// `outAt` (four)
function stillCarried (own: ArrayLike<number>, o: number, d: ArrayLike<number>, dAt: number, y: ArrayLike<number>, yAt: number, out: Float64Array, outAt: number) {
  const dx = d[dAt]
  const dy = d[dAt + 1]
  const dz = d[dAt + 2]
  const jx = own[o + O_J]
  const jy = own[o + O_J + 1]
  const jz = own[o + O_J + 2]
  // J x d, the rate of m = J x x
  const tx = jy * dz - jz * dy
  const ty = jz * dx - jx * dz
  const tz = jx * dy - jy * dx
  const y0 = y[yAt]
  let ny = 0
  let my = 0
  let nd = 0
  let dy2 = 0
  let dP = 0
  let dW = 0
  let dV = 0
  let dF = 0
  let dPhi = 0
  for (let c = 0; c < 3; c++) {
    const yc = y[yAt + 1 + c]
    const dc = d[dAt + c]
    ny += own[o + O_N + c] * yc
    my += own[o + O_M + c] * yc
    nd += own[o + O_N + c] * dc
    dy2 += dc * yc
    dP += own[o + O_GP + c] * dc
    dW += own[o + O_GW + c] * dc
    dV += own[o + O_GV + c] * dc
    dF += own[o + O_GF + c] * dc
    dPhi += own[o + O_GPHI + c] * dc
  }
  const ty2 = tx * y[yAt + 1] + ty * y[yAt + 2] + tz * y[yAt + 3]
  const r = own[o + O_R]
  const P = own[o + O_P]
  const V = own[o + O_V]
  const phi = own[o + O_PHI]
  out[outAt] = -dF * y0 - dPhi * my - phi * ty2
  const towardN = dP * ny + P * (dy2 - 2 * nd * ny) / r
  const towardD = P * ny / r
  const towardM = dV * my + V * ty2 - y0 * dPhi
  const towardT = V * my - y0 * phi
  out[outAt + 1] = towardN * own[o + O_N] + towardD * dx + dW * y[yAt + 1] + towardM * own[o + O_M] + towardT * tx
  out[outAt + 2] = towardN * own[o + O_N + 1] + towardD * dy + dW * y[yAt + 2] + towardM * own[o + O_M + 1] + towardT * ty
  out[outAt + 3] = towardN * own[o + O_N + 2] + towardD * dz + dW * y[yAt + 3] + towardM * own[o + O_M + 2] + towardT * tz
}

// Scratch 4-vectors of the boost's arithmetic
const four = new Float64Array(40)

// The 4-vector Lambda H' Lambda y of hole `a`'s own part (its boost at `b` of `src`, its still field at `o` of `own`),
// into `out` at `outAt`
function ownOn (src: ArrayLike<number>, b: number, own: ArrayLike<number>, o: number, y: ArrayLike<number>, at: number, out: Float64Array, outAt: number) {
  lambdaOf(src, b, y, at, four, 0)
  stillOn(own, o, four, 0, four, 4)
  lambdaOf(src, b, four, 4, out, outAt)
}

const UNIT = new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
// Each hole's own part of -g_00, A = (Lambda H' Lambda)_00 = l0 H' l0 with l0 = Lambda e0, its gradient in the
// coordinates, 2 M G'(l0), and its rate per t, 2 c (Lambda' e0) . (H' l0) + 2 (dx' / dt) . G'(l0)
const ownA = new Float64Array(2)
const ownAGrad = new Float64Array(6)
const ownARate = new Float64Array(2)
const E0 = new Float64Array([1, 0, 0, 0])
const column = new Float64Array(4)
// Each hole's unit from it and distance in the coordinates' frame, no nearer than its floor
const labN = new Float64Array(6)
const labR = new Float64Array(2)

// Hole `a`'s ownAGrad and ownARate (ownA is laid as its own part is summed): l0 = Lambda e0 into four at 20, G'(l0)
// at 24, H' l0 at 28 and Lambda' e0 at 32
function ownHeld (row: ArrayLike<number>, a: number) {
  const b = a * BOOST
  const o = a * OWN
  const light = row[PAIR_LIGHT]
  lambdaOf(boosts, b, E0, 0, four, 20)
  stillSlope(kerr, o, four, 20, four, 24)
  stillOn(kerr, o, four, 20, four, 28)
  lambdaRate(boosts, b, E0, 0, four, 32)
  let rate = 0
  for (let mu = 0; mu < 4; mu++) rate += 2 * light * four[32 + mu] * four[28 + mu]
  for (let i = 0; i < 3; i++) {
    let grad = 0
    let moved = 0
    for (let j = 0; j < 3; j++) {
      grad += 2 * boosts[b + K_M + 3 * i + j] * four[24 + j]
      moved += -boosts[b + K_M + 3 * i + j] * row[PAIR_SPEEDS + 3 * a + j] + light * boosts[b + K_MDOT + 3 * i + j] * boosts[b + K_X + j]
    }
    ownAGrad[3 * a + i] = grad
    rate += 2 * moved * four[24 + i]
  }
  ownARate[a] = rate
}

// The point of a pair's field that spins or moves where the body stands, into `spun`: L, its interaction's gradient
// and rate (per c t), the shift B, and the space h by rows; each hole's boost into `boosts` and its still field
// in its own frame into `kerr`
function spunPointOf (row: ArrayLike<number>, body: ArrayLike<number>) {
  boostOf(row, 0, body)
  boostOf(row, 1, body)
  const light = row[PAIR_LIGHT]
  const inLightSq = 1 / (light * light)
  const s1 = row[PAIR_SIZES]
  const s2 = row[PAIR_SIZES + 1]
  for (let c = 0; c < 20; c++) spun[c] = 0
  spun[S_H] = 1
  spun[S_H + 4] = 1
  spun[S_H + 8] = 1
  // Each hole's own part, boosted
  let own = 0
  for (let a = 0; a < 2; a++) {
    const b = a * BOOST
    const o = a * OWN
    for (let j = 0; j < 4; j++) {
      ownOn(boosts, b, kerr, o, UNIT, 4 * j, column, 0)
      if (j === 0) {
        own += column[0]
        ownA[a] = column[0]
        for (let c = 0; c < 3; c++) spun[S_SHIFT + c] += light * column[1 + c]
      } else {
        for (let c = 0; c < 3; c++) spun[S_H + 3 * (j - 1) + c] += column[1 + c]
      }
    }
  }
  // What the two share, in the coordinates' frame: the lab's distances, n and r, each no nearer than its floor
  for (let a = 0; a < 2; a++) {
    const b = a * BOOST
    const length = Math.max(Math.sqrt(boosts[b + K_X] * boosts[b + K_X] + boosts[b + K_X + 1] * boosts[b + K_X + 1] + boosts[b + K_X + 2] * boosts[b + K_X + 2]), 0.000001)
    for (let c = 0; c < 3; c++) labN[3 * a + c] = boosts[b + K_X + c] / length
    labR[a] = Math.max(length, row[PAIR_FLOORS + a])
  }
  const r1 = labR[0]
  const r2 = labR[1]
  apartOf(row)
  const ax = apart[0]
  const ay = apart[1]
  const az = apart[2]
  const inGap = 1 / Math.max(Math.sqrt(ax * ax + ay * ay + az * az), 0.000001)
  const ex = ax * inGap
  const ey = ay * inGap
  const ez = az * inGap
  const rx = apart[3]
  const ry = apart[4]
  const rz = apart[5]
  const closing = ex * rx + ey * ry + ez * rz
  const eRateX = (rx - ex * closing) * inGap
  const eRateY = (ry - ey * closing) * inGap
  const eRateZ = (rz - ez * closing) * inGap
  const sharedPart = 0.5 * s1 * s2 * inGap
  const across = 0.5 * s1 * s2
  let k = 0
  for (let c = 0; c < 3; c++) k += labN[c] * labN[3 + c]
  const inverseSq = 1 / (r1 * r1) + 1 / (r2 * r2)
  for (let a = 0; a < 2; a++) ownHeld(row, a)
  const held1 = ownA[0]
  const held2 = ownA[1]
  let lapse = held1 * held2 + sharedPart * (1 / r1 + 1 / r2) - across * k * inverseSq
  let rate = -sharedPart * closing * inGap * (1 / r1 + 1 / r2)
  for (let a = 0; a < 2; a++) {
    const n = 3 * a
    const other = 3 - 3 * a
    const s = row[PAIR_SIZES + a]
    const r = labR[a]
    const rr = r * r
    const sign = a === 0 ? -1 : 1
    const v = PAIR_SPEEDS + 3 * a
    const w = PAIR_FALLS + 3 * a
    const jerk = PAIR_JERKS + 3 * a
    const heldOther = a === 0 ? held2 : held1
    let en = 0
    let nRate = 0
    let nw = 0
    let nJerk = 0
    for (let c = 0; c < 3; c++) {
      const nc = labN[n + c]
      en += (c === 0 ? ex : c === 1 ? ey : ez) * nc
      nRate += nc * (c === 0 ? eRateX : c === 1 ? eRateY : eRateZ)
      nw += nc * row[w + c]
      nJerk += nc * row[jerk + c]
    }
    lapse += sign * across * en / rr - 0.5 * s * nw * inLightSq
    rate += sign * across * nRate / rr - 0.5 * s * nJerk * inLightSq
    rate += heldOther * ownARate[a]
    let carry = 0
    for (let i = 0; i < 3; i++) {
      // The product's gradient through this hole, A_other grad(A); the shared terms' and the acceleration's
      const ownGrad = ownAGrad[3 * a + i]
      const nc = labN[n + i]
      const e = i === 0 ? ex : i === 1 ? ey : ez
      const sharedGrad = nc * (-sharedPart / rr + across * 2 * k / (rr * r)) - across * inverseSq * (labN[other + i] - k * nc) / r +
        sign * across * (e - 3 * en * nc) / (rr * r) - 0.5 * s * inLightSq / r * (row[w + i] - nc * nw)
      spun[S_GRAD + i] += heldOther * ownGrad + sharedGrad
      carry += row[v + i] * sharedGrad
    }
    rate -= carry
  }
  spun[S_L] = 1 - own + lapse
  spun[S_RATE] = rate / light
}

// h y for three numbers at `at`, its row `i`
function spunStretched (y: ArrayLike<number>, at: number, i: number) {
  return spun[S_H + 3 * i] * y[at] + spun[S_H + 3 * i + 1] * y[at + 1] + spun[S_H + 3 * i + 2] * y[at + 2]
}

// The space solved for three numbers at `at`, h z = y, by the cross products of h's rows, into `to` at `toAt`
function spunSolve (from: ArrayLike<number>, at: number, to: Float64Array, toAt: number) {
  const h = S_H
  const c0x = spun[h + 4] * spun[h + 8] - spun[h + 5] * spun[h + 7]
  const c0y = spun[h + 5] * spun[h + 6] - spun[h + 3] * spun[h + 8]
  const c0z = spun[h + 3] * spun[h + 7] - spun[h + 4] * spun[h + 6]
  const c1x = spun[h + 7] * spun[h + 2] - spun[h + 8] * spun[h + 1]
  const c1y = spun[h + 8] * spun[h] - spun[h + 6] * spun[h + 2]
  const c1z = spun[h + 6] * spun[h + 1] - spun[h + 7] * spun[h]
  const c2x = spun[h + 1] * spun[h + 5] - spun[h + 2] * spun[h + 4]
  const c2y = spun[h + 2] * spun[h + 3] - spun[h] * spun[h + 5]
  const c2z = spun[h] * spun[h + 4] - spun[h + 1] * spun[h + 3]
  const inWhole = 1 / (spun[h] * c0x + spun[h + 1] * c0y + spun[h + 2] * c0z)
  const y0 = from[at]
  const y1 = from[at + 1]
  const y2 = from[at + 2]
  to[toAt] = (c0x * y0 + c1x * y1 + c2x * y2) * inWhole
  to[toAt + 1] = (c0y * y0 + c1y * y1 + c2y * y2) * inWhole
  to[toAt + 2] = (c0z * y0 + c1z * y1 + c2z * y2) * inWhole
}

// Whether spunTime last found no root that runs forward (pairRootless)
const rootless = new Uint8Array(1)

// The body's velocity in the coordinates, U = u + F T, and T = dt / dtau into its fourth place, from g U U = -c^2:
// (L c^2 - 2 B . F - F h F) T^2 - 2 T (B . u + F h u) - (c^2 + u h u) = 0. Its root is (c^2 + u h u) / (sqrt(D) -
// B . u - F h u), which holds inside a spin's ergosphere, where L is below 0 (pairTime of step_pair.ts says how it
// is written and held)
function spunTime (row: ArrayLike<number>, body: ArrayLike<number>, root: number) {
  const lightSq = row[PAIR_LIGHT] * row[PAIR_LIGHT]
  let uhu = 0
  let fhf = 0
  let fhu = 0
  let bu = 0
  let bf = 0
  for (let i = 0; i < 3; i++) {
    const hu = spunStretched(body, 3, i)
    const hf = spunStretched(row, PAIR_FRAME_SPEED, i)
    uhu += body[3 + i] * hu
    fhf += row[PAIR_FRAME_SPEED + i] * hf
    fhu += row[PAIR_FRAME_SPEED + i] * hu
    bu += spun[S_SHIFT + i] * body[3 + i]
    bf += spun[S_SHIFT + i] * row[PAIR_FRAME_SPEED + i]
  }
  const lead = spun[S_L] * lightSq - 2 * bf - fhf
  const along = bu + fhu
  const free = lightSq + uhu
  let time
  rootless[0] = along > 0 && lead < 0 ? 1 : 0
  if (along > 0) {
    const held = Math.max(lead, 0.000001 * lightSq)
    time = (along + Math.sqrt(along * along + held * free)) / held
  } else time = rootOf(lead, along, free, lightSq, root)
  for (let c = 0; c < 3; c++) moving[c] = body[3 + c] + row[PAIR_FRAME_SPEED + c] * time
  moving[3] = time
}

// d^2 t / dtau^2 as spunMotion last worked it out (pairMotionTimed's)
const timeRate = new Float64Array(1)

// The geodesic's acceleration where a hole spins or moves (pairMotion's): Q_l = Gamma_l(alpha beta) U U, each hole's
// Lambda Q' with the rate of its boost, and the interaction's from L_I. Its dt / dtau is `time` where that is given
// (above 0), else the root spunTime takes, by `root` (pairClockFrom's)
function spunMotion (row: ArrayLike<number>, body: ArrayLike<number>, out: Float64Array | number[], time = 0, root = 0) {
  spunPointOf(row, body)
  if (time > 0) {
    for (let c = 0; c < 3; c++) moving[c] = body[3 + c] + row[PAIR_FRAME_SPEED + c] * time
    moving[3] = time
  } else spunTime(row, body, root)
  const light = row[PAIR_LIGHT]
  const lightSq = light * light
  const T = moving[3]
  const U0 = light * T
  four[30] = U0
  four[31] = moving[0]
  four[32] = moving[1]
  four[33] = moving[2]
  let uGrad = 0
  for (let c = 0; c < 3; c++) uGrad += moving[c] * spun[S_GRAD + c]
  // Q_0 per c t, and Q's three
  let Q0 = -U0 * uGrad - 0.5 * U0 * U0 * spun[S_RATE]
  for (let c = 0; c < 3; c++) symbols[c] = 0.5 * U0 * U0 * spun[S_GRAD + c]
  for (let a = 0; a < 2; a++) {
    const b = a * BOOST
    const o = a * OWN
    // U' = Lambda U (at 0), G' (at 4, three), H' U' (at 8), Lambda' U (at 12), d (at 16, three)
    lambdaOf(boosts, b, four, 30, four, 0)
    stillSlope(kerr, o, four, 0, four, 4)
    stillOn(kerr, o, four, 0, four, 8)
    lambdaRate(boosts, b, four, 30, four, 12)
    let xg = 0
    let dotRate = 0
    for (let i = 0; i < 3; i++) {
      let mx = 0
      for (let j = 0; j < 3; j++) mx += boosts[b + K_MDOT + 3 * i + j] * boosts[b + K_X + j]
      four[16 + i] = four[1 + i] + U0 * mx
      xg += mx * four[4 + i]
    }
    for (let c = 0; c < 4; c++) {
      dotRate += four[12 + c] * four[8 + c]
      four[24 + c] = U0 * four[12 + c]
    }
    // Z = D'(d, U') - (0, G') + H' (U0 Lambda' U), at 20; H' (U0 Lambda' U) at 34
    stillCarried(kerr, o, four, 16, four, 0, four, 20)
    stillOn(kerr, o, four, 24, four, 34)
    four[20] += four[34]
    for (let c = 1; c < 4; c++) four[20 + c] += four[34 + c] - four[3 + c]
    // Lambda Z at 24, and U0 Lambda' H' U' at 34
    lambdaOf(boosts, b, four, 20, four, 24)
    lambdaRate(boosts, b, four, 8, four, 34)
    Q0 += four[24] + U0 * four[34] - xg - dotRate
    for (let c = 0; c < 3; c++) symbols[c] += four[25 + c] + U0 * four[35 + c]
  }
  symbols[3] = light * Q0
  spunSolve(symbols, 0, solved, 0)
  spunSolve(spun, S_SHIFT, solved, 3)
  let bB = 0
  let bQ = 0
  for (let c = 0; c < 3; c++) {
    bB += solved[3 + c] * spun[S_SHIFT + c]
    bQ += solved[3 + c] * symbols[c]
  }
  const lapseSq = Math.max(spun[S_L] + bB / lightSq, 0.000001)
  const mixed = (symbols[3] - bQ) / (lightSq * lapseSq)
  for (let c = 0; c < 3; c++) {
    out[c] = -solved[c] - solved[3 + c] * mixed - row[PAIR_FRAME_FALL + c] * T * T - row[PAIR_FRAME_SPEED + c] * mixed
  }
  out[3] = 1 / T
  timeRate[0] = mixed
}

/**
 * pairMotion of a body whose dt / dtau is known, `time`, and not read off its velocity, with d^2 t / dtau^2 into
 * `out[4]`: a path followed by its own clock carries dt / dtau along it. Where -g_00 is below 0 (a spin's ergosphere,
 * and beside a hole of a pair moving at 0.21 c along its motion out to 1.066 r_s) g U U = -c^2 has two roots that
 * run forward for one velocity by its own clock, and pairMotion takes the one a body come from outside is on, its
 * energy above 0; a body near a moving hole passes onto the other where the two meet (E43, docs/scene/companion.md), and
 * a law that follows its geodesic keeps the root its path is on.
 */
export function pairMotionTimed (row: ArrayLike<number>, body: ArrayLike<number>, time: number, out: Float64Array | number[]) {
  spunMotion(row, body, out, time)
  out[4] = timeRate[0]
}

/** d^2 t / dtau^2 where pairMotion last worked out the motion of a pair that spins or moves (0 before it ever did) */
export const pairTimeRate = () => timeRate[0]

/**
 * Whether pairMotion last read, round a pair that spins or moves, a velocity whose clock has no root that runs
 * forward: -g_00 below 0 and B . u above 0, where it holds -g_00 at 1e-6 (light heading against a moving hole's shift
 * along its motion, within 1 / (1 - v) r_s of it); a path there carries its clock (pairMotionTimed)
 */
export const pairRootless = () => rootless[0] === 1

/**
 * Whether the row's field is one a path's clock is carried through (pairMotionTimed's): a hole spins or moves. A
 * still pair of holes that do not spin has one root of g U U = -c^2 for any velocity outside both horizons, read
 * off the velocity at no cost to precision
 */
export const pairCarriesClock = (row: ArrayLike<number>) => spins(row) || moves(row)

// pairMomenta where a hole spins
function spunMomenta (row: ArrayLike<number>, body: ArrayLike<number>, out: Float64Array | number[]) {
  spunPointOf(row, body)
  spunTime(row, body, 0)
  const T = moving[3]
  let bu = 0
  for (let c = 0; c < 3; c++) bu += spun[S_SHIFT + c] * moving[c]
  out[0] = spun[S_L] * T - bu / (row[PAIR_LIGHT] * row[PAIR_LIGHT])
  for (let c = 0; c < 3; c++) out[c + 1] = spun[S_SHIFT + c] * T + spunStretched(moving, 0, c)
}

// pairMetric where a hole spins
function spunMetric (row: ArrayLike<number>, place: ArrayLike<number>, out: Float64Array | number[]) {
  spunPointOf(row, place)
  out[0] = -spun[S_L]
  for (let c = 0; c < 3; c++) out[1 + c] = spun[S_SHIFT + c] / row[PAIR_LIGHT]
  let o = 4
  for (let i = 0; i < 3; i++) {
    for (let j = i; j < 3; j++) out[o++] = spun[S_H + 3 * i + j]
  }
}

// The field of a spinning pair where a body stands, as the step's loop keeps it for a round (pairWhirled of
// step_pair_whirl.ts): the lapse squared L and its gradient, the shift B, the space h by rows, b = h^-1 B (space's
// own velocity there is -b), N^2 = L + b . B / c^2, the turn of space, and each hole's own field (OWN numbers)
export const PAIR_FIELD = 23 + 2 * OWN + 2 * BOOST
const F_L = 0
const F_GRAD = 1
const F_SHIFT = 4
const F_H = 7
const F_CARRY = 16
const F_LAPSE = 19
const F_TURN = 20
const F_OWN = 23
const F_BOOST = 23 + 2 * OWN
/** Where a field holds b = h^-1 B and its turn, three numbers each, and N^2 */
export const PAIR_FIELD_CARRY = F_CARRY
export const PAIR_FIELD_TURN = F_TURN
export const PAIR_FIELD_LAPSE = F_LAPSE

/**
 * The field of the spinning pair `row` at `place`, into `field` (PAIR_FIELD numbers; the field pairWhirled of
 * step_pair_whirl.ts lays). Its turn is each hole's own turn of space summed, c phi J / (1 + W + V m^2): Kerr's omega
 * about its axis, at which -b turns about a lone hole.
 */
export function pairField (row: ArrayLike<number>, place: ArrayLike<number>, field: Float64Array) {
  spunPointOf(row, place)
  const light = row[PAIR_LIGHT]
  field[F_L] = spun[S_L]
  for (let c = 0; c < 3; c++) {
    field[F_GRAD + c] = spun[S_GRAD + c]
    field[F_SHIFT + c] = spun[S_SHIFT + c]
    field[F_TURN + c] = 0
  }
  for (let i = 0; i < 9; i++) field[F_H + i] = spun[S_H + i]
  spunSolve(spun, S_SHIFT, field, F_CARRY)
  let carried = 0
  for (let c = 0; c < 3; c++) carried += field[F_CARRY + c] * spun[S_SHIFT + c]
  field[F_LAPSE] = spun[S_L] + carried / (light * light)
  for (let a = 0; a < 2; a++) {
    const o = a * OWN
    const mm = kerr[o + O_M] * kerr[o + O_M] + kerr[o + O_M + 1] * kerr[o + O_M + 1] + kerr[o + O_M + 2] * kerr[o + O_M + 2]
    const omega = light * kerr[o + O_PHI] / (1 + kerr[o + O_W] + kerr[o + O_V] * mm)
    for (let c = 0; c < 3; c++) field[F_TURN + c] += omega * kerr[o + O_J + c]
  }
  field.set(kerr, F_OWN)
  field.set(boosts, F_BOOST)
}

/** h y of the field `field`, y three numbers of `from` at `at`, into `to` at `toAt` */
export function fieldStretch (field: ArrayLike<number>, from: ArrayLike<number>, at: number, to: Float64Array | number[], toAt: number) {
  const y0 = from[at]
  const y1 = from[at + 1]
  const y2 = from[at + 2]
  for (let i = 0; i < 3; i++) to[toAt + i] = field[F_H + 3 * i] * y0 + field[F_H + 3 * i + 1] * y1 + field[F_H + 3 * i + 2] * y2
}

/** h^-1 y of the field `field` (pairSolve of step_pair_kerr.ts), y three numbers of `from` at `at`, into `to` at `toAt` */
export function fieldSolve (field: ArrayLike<number>, from: ArrayLike<number>, at: number, to: Float64Array | number[], toAt: number) {
  const h = F_H
  const c0x = field[h + 4] * field[h + 8] - field[h + 5] * field[h + 7]
  const c0y = field[h + 5] * field[h + 6] - field[h + 3] * field[h + 8]
  const c0z = field[h + 3] * field[h + 7] - field[h + 4] * field[h + 6]
  const c1x = field[h + 7] * field[h + 2] - field[h + 8] * field[h + 1]
  const c1y = field[h + 8] * field[h] - field[h + 6] * field[h + 2]
  const c1z = field[h + 6] * field[h + 1] - field[h + 7] * field[h]
  const c2x = field[h + 1] * field[h + 5] - field[h + 2] * field[h + 4]
  const c2y = field[h + 2] * field[h + 3] - field[h] * field[h + 5]
  const c2z = field[h] * field[h + 4] - field[h + 1] * field[h + 3]
  const inWhole = 1 / (field[h] * c0x + field[h + 1] * c0y + field[h + 2] * c0z)
  const y0 = from[at]
  const y1 = from[at + 1]
  const y2 = from[at + 2]
  to[toAt] = (c0x * y0 + c1x * y1 + c2x * y2) * inWhole
  to[toAt + 1] = (c0y * y0 + c1y * y1 + c2y * y2) * inWhole
  to[toAt + 2] = (c0z * y0 + c1z * y1 + c2z * y2) * inWhole
}

/**
 * Light's speed (PAIR_CLOCK_LIGHT) and a body's dt / dtau (PAIR_CLOCK_TIME) as pairClockOf and pairClockFrom read and
 * write them: a number handed to or returned by a function V8 does not fold into its caller is boxed, and the stars
 * work these out some two thousand times a frame (docs/render.md, "The per-frame path allocates nothing")
 */
export const pairClock = new Float64Array(2)
export const PAIR_CLOCK_LIGHT = 0
export const PAIR_CLOCK_TIME = 1

/**
 * dt / dtau of a body in the field `field` whose speed beside space's own, w = u + b T = h^-1 p, is the three
 * numbers of `speed` at `at` (pairOwnTime of step_pair_whirl.ts), light's speed pairClock's: sqrt(c^2 + w h w) / (c N),
 * which holds inside a spin's ergosphere as it stands, N^2 being above 0 down to the horizon; into pairClock
 */
export function pairClockOf (field: ArrayLike<number>, speed: ArrayLike<number>, at: number) {
  const light = pairClock[PAIR_CLOCK_LIGHT]
  let whw = 0
  for (let i = 0; i < 3; i++) {
    whw += speed[at + i] * (field[F_H + 3 * i] * speed[at] + field[F_H + 3 * i + 1] * speed[at + 1] + field[F_H + 3 * i + 2] * speed[at + 2])
  }
  pairClock[PAIR_CLOCK_TIME] = Math.sqrt(light * light + whw) / (light * Math.sqrt(Math.max(field[F_LAPSE], 0.000001)))
}

/** pairClockOf's dt / dtau, light's speed `light` */
export function pairOwnTime (field: ArrayLike<number>, light: number, speed: ArrayLike<number>, at: number) {
  pairClock[PAIR_CLOCK_LIGHT] = light
  pairClockOf(field, speed, at)
  return pairClock[PAIR_CLOCK_TIME]
}

/**
 * dt / dtau of a body in the field `field` moving at the three numbers of `u` at `at` by its own clock (pairTime of
 * step_pair.ts), light's speed pairClock's; into pairClock. With `root` below 0 the other root that runs forward
 * (pairRoot of step_pair.ts, E49), and above 0 the root nearest it, a dt / dtau the body's path carries; where there is
 * no other, pairTime's
 */
export function pairClockFrom (field: ArrayLike<number>, u: ArrayLike<number>, at: number, root = 0) {
  const light = pairClock[PAIR_CLOCK_LIGHT]
  const lightSq = light * light
  let uhu = 0
  let along = 0
  for (let i = 0; i < 3; i++) {
    uhu += u[at + i] * (field[F_H + 3 * i] * u[at] + field[F_H + 3 * i + 1] * u[at + 1] + field[F_H + 3 * i + 2] * u[at + 2])
    along += field[F_SHIFT + i] * u[at + i]
  }
  const free = lightSq + uhu
  if (along > 0) {
    const held = Math.max(field[F_L], 0.000001)
    pairClock[PAIR_CLOCK_TIME] = (along + Math.sqrt(along * along + held * lightSq * free)) / (held * lightSq)
    return
  }
  pairClock[PAIR_CLOCK_TIME] = rootOf(field[F_L] * lightSq, along, free, lightSq, root)
}

/**
 * The root of L c^2 T^2 - 2 T a - f = 0 that runs forward, `lead` L c^2, `along` a (B . u and what a frame adds, not
 * above 0 here), `free` f: pairTime's, (c^2 + u h u) / (sqrt(D) - a), or by `root` the other, (a - sqrt(D)) / (L c^2),
 * which runs forward where L is below 0 too (pairRoot of step_pair.ts, E49): `root` below 0 that one, above 0 the one
 * nearer it
 */
function rootOf (lead: number, along: number, free: number, lightSq: number, root: number) {
  const D = Math.sqrt(Math.max(along * along + lead * free, 0))
  const time = free / Math.max(D - along, 0.000001 * lightSq)
  if (root === 0 || !(lead < 0) || !(along < 0)) return time
  const other = (along - D) / Math.min(lead, -0.000001 * lightSq)
  return root < 0 || Math.abs(other - root) < Math.abs(time - root) ? other : time
}

/**
 * Whether a body keeping `w` (three numbers at `at`) in the field `field`, its dt / dtau `time`, light's speed `light`, has
 * its clock on the other root of the coordinates' (pairRootOther of step_pair_whirl.ts, E49): -c U_0 = c^2 N^2 T - B . w
 * below 0
 */
export function pairRootOther (field: ArrayLike<number>, light: number, w: ArrayLike<number>, at: number, time: number) {
  let along = 0
  for (let i = 0; i < 3; i++) along += field[F_SHIFT + i] * w[at + i]
  return light * light * field[F_LAPSE] * time < along
}

/**
 * The same of a body leaving a moving hole's floor (ownRootOther of step_pair_whirl.ts, which says the law and the
 * simplification): at `at` from the hole, keeping `w` there (u' round a hole that does not spin), its energy `energy`,
 * the hole spinning at `spin`, r_s `rs`, its boost `boost`
 */
export function ownRootOther (at: ArrayLike<number>, w: ArrayLike<number>, energy: number, spin: number, rs: number, boost: ArrayLike<number>, light: number) {
  const placed = Math.max(Math.hypot(at[0], at[1], at[2]), 0.000001)
  const r = placed / rs
  const a = 0.5 * spin
  const radial = (at[0] * w[0] + at[1] * w[1] + at[2] * w[2]) / placed * (r * r / Math.max(r * r - r + a * a, 0.000001) - 1) / placed
  let sum = light * energy
  for (let c = 0; c < 3; c++) sum += boost[c] * (w[c] + at[c] * radial)
  return sum < 0
}

/** pairClockFrom's dt / dtau, light's speed `light` */
export function pairFieldTime (field: ArrayLike<number>, light: number, u: ArrayLike<number>, at: number) {
  pairClock[PAIR_CLOCK_LIGHT] = light
  pairClockFrom(field, u, at)
  return pairClock[PAIR_CLOCK_TIME]
}

/**
 * The rate of a body's momentum p_i = h u + B T by its own clock in the field `field` of the pair `row`, the body
 * moving at the three numbers of `u` at `at` with pairClock's dt / dtau, into `out` (pairHoleWhirl of step_pair_boost.ts):
 * the Lagrangian's slope where the body stands, g U U / 2's gradient with U = (c T, u) held. Each hole's own part is
 * its still field's G' = grad'(H' U' U' / 2) in its own frame, U' = Lambda U, carried back by M; what the two share
 * gives -c^2 T^2 grad(L_I) / 2. A moving pair's field changes under the body and asks no more of it here: its rate
 * is the energy's.
 */
export function pairPush (row: ArrayLike<number>, field: ArrayLike<number>, u: ArrayLike<number>, at: number, out: Float64Array | number[]) {
  const light = row[PAIR_LIGHT]
  const time = pairClock[PAIR_CLOCK_TIME]
  const U0 = light * time
  four[30] = U0
  for (let c = 0; c < 3; c++) {
    four[31 + c] = u[at + c]
    out[c] = -0.5 * U0 * U0 * field[F_GRAD + c]
  }
  for (let a = 0; a < 2; a++) {
    const b = F_BOOST + a * BOOST
    lambdaOf(field, b, four, 30, four, 0)
    stillSlope(field, F_OWN + a * OWN, four, 0, four, 4)
    for (let i = 0; i < 3; i++) out[i] += field[b + K_M + 3 * i] * four[4] + field[b + K_M + 3 * i + 1] * four[5] + field[b + K_M + 3 * i + 2] * four[6]
  }
}

/**
 * The rate of the space h on `w` (three numbers at `wAt`) as a body moving at `u` (at `uAt`) with pairClock's dt / dtau
 * meets it in the field `field` of the pair `row`, into `out`: (d h / dtau) w, each hole's (U . grad)(Lambda H' Lambda)
 * on (0, w): its still field's (d . grad') H' in its own frame, d the body's velocity there, and the rate of its
 * boost as the hole's velocity changes (pairStillMoved of step_pair_boost.ts).
 */
export function pairSlid (row: ArrayLike<number>, field: ArrayLike<number>, u: ArrayLike<number>, uAt: number, w: ArrayLike<number>, wAt: number, out: Float64Array | number[]) {
  const U0 = row[PAIR_LIGHT] * pairClock[PAIR_CLOCK_TIME]
  four[30] = U0
  four[34] = 0
  for (let c = 0; c < 3; c++) {
    four[31 + c] = u[uAt + c]
    four[35 + c] = w[wAt + c]
    out[c] = 0
  }
  for (let a = 0; a < 2; a++) {
    const b = F_BOOST + a * BOOST
    const o = F_OWN + a * OWN
    // U' (at 0), d (at 16), Lambda y (at 4), Lambda' y U0 (at 8), H' Lambda y (at 12)
    lambdaOf(field, b, four, 30, four, 0)
    for (let i = 0; i < 3; i++) {
      let mx = 0
      for (let j = 0; j < 3; j++) mx += field[b + K_MDOT + 3 * i + j] * field[b + K_X + j]
      four[16 + i] = four[1 + i] + U0 * mx
    }
    lambdaOf(field, b, four, 34, four, 4)
    lambdaRate(field, b, four, 34, four, 8)
    for (let c = 0; c < 4; c++) four[8 + c] *= U0
    stillOn(field, o, four, 4, four, 12)
    // D'(d, Lambda y) + H' (U0 Lambda' y), at 20
    stillCarried(field, o, four, 16, four, 4, four, 20)
    stillOn(field, o, four, 8, four, 24)
    for (let c = 0; c < 4; c++) four[20 + c] += four[24 + c]
    lambdaOf(field, b, four, 20, four, 24)
    lambdaRate(field, b, four, 12, four, 20)
    for (let c = 0; c < 3; c++) out[c] += four[25 + c] + U0 * four[21 + c]
  }
}

/**
 * The momentum p = h u, into `out`, of a body at the three numbers of `at` moving at those of `u` by its own clock
 * where the pair `row` stands still at its places and spins neither hole (pairStillMomentum of step_pair_whirl.ts):
 * the static space, the identity stretched by A = r_s / (r - r_s) along each hole's radius, r read no nearer than
 * the hole's floor (E53)
 */
export function pairStillMomentum (row: ArrayLike<number>, at: ArrayLike<number>, u: ArrayLike<number>, out: Float64Array | number[]) {
  for (let c = 0; c < 3; c++) out[c] = u[c]
  for (let k = 0; k < 2; k++) {
    const dx = at[0] - row[PAIR_PLACES + 3 * k]
    const dy = at[1] - row[PAIR_PLACES + 3 * k + 1]
    const dz = at[2] - row[PAIR_PLACES + 3 * k + 2]
    const length = Math.hypot(dx, dy, dz)
    const r = Math.max(length, row[PAIR_FLOORS + k])
    const size = row[PAIR_SIZES + k]
    const stretch = size / (r - size) * (dx * u[0] + dy * u[1] + dz * u[2]) / Math.max(length * length, 1e-12)
    out[0] += dx * stretch
    out[1] += dy * stretch
    out[2] += dz * stretch
  }
}

const whirlSpeed = new Float64Array(3)
const whirlOwn = new Float64Array(3)
const whirlPush = new Float64Array(3)
const whirlSlid = new Float64Array(3)
// The pair as it stood still, and its field, for a fresh body's momentum where a hole spins (E54)
const stillRow = new Float64Array(PAIR_ROW)
const stillField = new Float64Array(PAIR_FIELD)

/**
 * The field of the spinning pair `row` at `at`, into `field`, and the rate of the speed a body keeps beside space's
 * own there, w = u + b T, less the turn `turned` its piece's ride gives it, into `out` (pairWhirled of
 * step_pair_whirl.ts): h^-1 (F - (dh / dtau) w) - T turned x w, at the speed the closing kick leaves, `rounds` of it
 * from `kept` carried by the shares `closing` with the flight `flow` and the rest of the push `rest`; 0 rounds for
 * the field alone. `own` says that `kept` comes as the body's own speed u, which is made w in place; with `fresh`
 * a newborn's, made where the pair stood still, which keeps its momentum as the pair sets off: w = h^-1 p, p = h u
 * where neither hole spins (pairStillMomentum, E53), and where one does p = h u + B T of the still pair's field,
 * T by its root, the row's speeds, falls and jerks 0 (E54). `root` picks the root of u's clock as pairClockFrom's
 * does (E49).
 */
export function pairWhirled (row: ArrayLike<number>, at: ArrayLike<number>, kept: number[] | Float64Array, own: boolean, closing: ArrayLike<number>, flow: ArrayLike<number>,
  rest: ArrayLike<number>, turned: ArrayLike<number>, rounds: number, field: Float64Array, out: Float64Array | number[], fresh = false, root = 0) {
  // (the still field first: pairField lays the field's own and boosted parts in this module's numbers)
  const still = own && fresh && spins(row) && moves(row)
  if (still) {
    stillRow.set(row)
    stillRow.fill(0, PAIR_SPEEDS, PAIR_SIZES)
    pairField(stillRow, at, stillField)
    pairClock[PAIR_CLOCK_LIGHT] = row[PAIR_LIGHT]
    pairClockFrom(stillField, kept, 0)
    fieldStretch(stillField, kept, 0, whirlSpeed, 0)
    for (let c = 0; c < 3; c++) whirlSpeed[c] += stillField[F_SHIFT + c] * pairClock[PAIR_CLOCK_TIME]
  }
  pairField(row, at, field)
  pairClock[PAIR_CLOCK_LIGHT] = row[PAIR_LIGHT]
  if (own && fresh && !spins(row)) {
    pairStillMomentum(row, at, kept, whirlSpeed)
    fieldSolve(field, whirlSpeed, 0, kept, 0)
  } else if (still) {
    fieldSolve(field, whirlSpeed, 0, kept, 0)
  } else if (own) {
    pairClockFrom(field, kept, 0, root)
    for (let c = 0; c < 3; c++) kept[c] += field[F_CARRY + c] * pairClock[PAIR_CLOCK_TIME]
  }
  out[0] = 0
  out[1] = 0
  out[2] = 0
  for (let pass = 0; pass < rounds; pass++) {
    for (let c = 0; c < 3; c++) whirlSpeed[c] = pass === 0 ? kept[c] : kept[c] * closing[0] + flow[c] * closing[1] + (rest[c] + out[c]) * closing[2]
    pairClockOf(field, whirlSpeed, 0)
    const time = pairClock[PAIR_CLOCK_TIME]
    for (let c = 0; c < 3; c++) whirlOwn[c] = whirlSpeed[c] - field[F_CARRY + c] * time
    pairPush(row, field, whirlOwn, 0, whirlPush)
    pairSlid(row, field, whirlOwn, 0, whirlSpeed, 0, whirlSlid)
    for (let c = 0; c < 3; c++) whirlPush[c] -= whirlSlid[c]
    fieldSolve(field, whirlPush, 0, out, 0)
    out[0] -= time * (turned[1] * whirlSpeed[2] - turned[2] * whirlSpeed[1])
    out[1] -= time * (turned[2] * whirlSpeed[0] - turned[0] * whirlSpeed[2])
    out[2] -= time * (turned[0] * whirlSpeed[1] - turned[1] * whirlSpeed[0])
  }
}

export interface PairMoving {
  first: Vec3
  second: Vec3
  speeds: [Vec3, Vec3]
  falls: [Vec3, Vec3]
  jerks: [Vec3, Vec3]
}

const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: ArrayLike<number>, b: ArrayLike<number>): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/**
 * The axis and the rate, in `[3]`, at which the line from `first` to `second` turned over the frame's `frame`, the
 * holes having moved at `firstSpeed` and `secondSpeed` on the average over it (pairTurned of step_pair.ts).
 */
export function pairTurned (first: ArrayLike<number>, second: ArrayLike<number>, firstSpeed: ArrayLike<number>, secondSpeed: ArrayLike<number>, frame: number) {
  const apart = [second[0] - first[0], second[1] - first[1], second[2] - first[2]]
  const moved = [(secondSpeed[0] - firstSpeed[0]) * frame, (secondSpeed[1] - firstSpeed[1]) * frame, (secondSpeed[2] - firstSpeed[2]) * frame]
  // The line where it stood crossed with the line now, which is the line crossed with its move
  const normal = cross(apart, moved)
  const sine = Math.hypot(normal[0], normal[1], normal[2])
  const rate = frame > 0 ? Math.atan2(sine, dot([apart[0] - moved[0], apart[1] - moved[1], apart[2] - moved[2]], apart)) / frame : 0
  return sine > 0 ? [normal[0] / sine, normal[1] / sine, normal[2] / sine, rate] : [0, 0, 0, rate]
}

/**
 * A hole of the pair `before` the frame's end, standing at `own` now (pairHoleAt of step_pair.ts): its place, then
 * its speed, its acceleration and that one's rate, into `out` (12 numbers). `drift` is the centre's, `apart` the line
 * from the main hole to the second now, `turned` its axis and rate, `share` the hole's share of the mass signed
 * toward the end of the line it stands at.
 */
export function pairHoleAt (own: ArrayLike<number>, drift: ArrayLike<number>, apart: ArrayLike<number>, turned: ArrayLike<number>, share: number, before: number, out: number[] | Float64Array) {
  const axis = [turned[0], turned[1], turned[2]]
  const rate = turned[3]
  // The line turned back by rate * before about the axis (turnAbout of step_laws.ts)
  const angle = -rate * before
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const across = cross(axis, apart)
  const along = dot(axis, apart) * (1 - cos)
  const line = [apart[0] * cos + across[0] * sin + axis[0] * along, apart[1] * cos + across[1] * sin + axis[1] * along, apart[2] * cos + across[2] * sin + axis[2] * along]
  const round = cross(axis, line)
  for (let c = 0; c < 3; c++) round[c] = round[c] * rate
  const fall = cross(axis, round)
  for (let c = 0; c < 3; c++) fall[c] = fall[c] * rate * share
  const jerk = cross(axis, fall)
  for (let c = 0; c < 3; c++) jerk[c] = jerk[c] * rate
  for (let c = 0; c < 3; c++) {
    out[c] = own[c] - drift[c] * before + share * (line[c] - apart[c])
    out[3 + c] = drift[c] + share * round[c]
    out[6 + c] = fall[c]
    out[9 + c] = jerk[c]
  }
}

/**
 * Where a pair stands `before` the frame's end, by the far camera's clock, and how it moves there (pairTurn and
 * pairAt of step_pair.ts): it stands at `first` and `second` now, having moved at `firstSpeed` and `secondSpeed` on
 * the average over the frame's `frame`, its masses as `masses`. Its centre drifts at what their momenta give and
 * the two turn about it at the angle the line between them turned over the frame, a circle's motion, so a
 * circular pair stands where it stood at every moment of the frame and a still one stands exactly still.
 */
export function pairAt (first: Vec3, second: Vec3, firstSpeed: Vec3, secondSpeed: Vec3, masses: [number, number], frame: number, before: number): PairMoving {
  const mass = Math.max(masses[0] + masses[1], 0.000001)
  const shares = [masses[0] / mass, masses[1] / mass]
  const drift = [shares[0] * firstSpeed[0] + shares[1] * secondSpeed[0], shares[0] * firstSpeed[1] + shares[1] * secondSpeed[1], shares[0] * firstSpeed[2] + shares[1] * secondSpeed[2]]
  const apart = [second[0] - first[0], second[1] - first[1], second[2] - first[2]]
  const turned = pairTurned(first, second, firstSpeed, secondSpeed, frame)
  const one = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  const two = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  pairHoleAt(first, drift, apart, turned, -shares[1], before, one)
  pairHoleAt(second, drift, apart, turned, shares[0], before, two)
  const part = (of: number[], from: number): Vec3 => [of[from], of[from + 1], of[from + 2]]
  return {
    first: part(one, 0),
    second: part(two, 0),
    speeds: [part(one, 3), part(two, 3)],
    falls: [part(one, 6), part(two, 6)],
    jerks: [part(one, 9), part(two, 9)]
  }
}

// A moving hole's own frame, inside whose floor a body moves by the hole's own law (E67; step_space_pair.ts says the
// law, its functions of the same names are the step's, and scripts/mirrors/rows.mjs holds the two together): the
// hole's boost at the velocity `v`, beta = v / c and gamma; a place `from` the hole at one time of the coordinates
// in its frame, x' = from + kappa (beta . from) beta, kappa = gamma^2 / (gamma + 1), and back; a 4-velocity
// (c T, u) in its frame, u' and dt' / dtau (ownTimeOf, F47), and u' with its own dt' / dtau `own` back in the
// coordinates; and the pace of the far
// camera's clock at which a body's own runs, its clock `clock` there (dtau / dt') moving at `u` there, dt = gamma
// (dt' + beta . dx' / c). Each writes into `out`, which may be its input
// (beta^2 held at 0.999999, as the step's float holds it)
export function pairBoostBy (v: ArrayLike<number>, light: number, out: number[] | Float64Array) {
  for (let c = 0; c < 3; c++) out[c] = v[c] / light
  out[3] = 1 / Math.sqrt(1 - Math.min(out[0] * out[0] + out[1] * out[1] + out[2] * out[2], 0.999999))
  return out
}
export function ownPlace (from: ArrayLike<number>, boost: ArrayLike<number>, out: number[] | Float64Array) {
  const along = boost[3] * boost[3] / (boost[3] + 1) * (boost[0] * from[0] + boost[1] * from[1] + boost[2] * from[2])
  for (let c = 0; c < 3; c++) out[c] = from[c] + boost[c] * along
  return out
}
export function labPlace (own: ArrayLike<number>, boost: ArrayLike<number>, out: number[] | Float64Array) {
  const along = boost[3] / (boost[3] + 1) * (boost[0] * own[0] + boost[1] * own[1] + boost[2] * own[2])
  for (let c = 0; c < 3; c++) out[c] = own[c] - boost[c] * along
  return out
}
export function ownSpeedOf (u: ArrayLike<number>, time: number, boost: ArrayLike<number>, light: number, out: number[] | Float64Array) {
  const along = boost[3] * boost[3] / (boost[3] + 1) * (boost[0] * u[0] + boost[1] * u[1] + boost[2] * u[2]) - boost[3] * light * time
  for (let c = 0; c < 3; c++) out[c] = u[c] + boost[c] * along
  return out
}
export function labSpeedOf (u: ArrayLike<number>, own: number, boost: ArrayLike<number>, light: number, out: number[] | Float64Array) {
  const along = boost[3] * boost[3] / (boost[3] + 1) * (boost[0] * u[0] + boost[1] * u[1] + boost[2] * u[2]) + boost[3] * light * own
  for (let c = 0; c < 3; c++) out[c] = u[c] + boost[c] * along
  return out
}
export function ownTimeOf (u: ArrayLike<number>, time: number, boost: ArrayLike<number>, light: number) {
  return boost[3] * (time - (boost[0] * u[0] + boost[1] * u[1] + boost[2] * u[2]) / light)
}
export function ownPace (clock: number, u: ArrayLike<number>, boost: ArrayLike<number>, light: number) {
  return clock / (boost[3] * (1 + clock * (boost[0] * u[0] + boost[1] * u[1] + boost[2] * u[2]) / light))
}

// Inside a spinning hole's floor (E66) a body keeps the w of the step's Kerr law (kerrHeld's), Kerr's metric in Boyer
// and Lindquist's r laid out flat: a body `at` from a hole spinning at `spin` about the unit `axis`, `rs` its
// Schwarzschild radius, light's speed `light`. Its w from its u = dx / dtau and dt / dtau `time`, and its u from its w
// and its energy `energy` (kerrHeld's x); step_space_pair.ts says the law, its functions of the same names are the
// step's, and scripts/mirrors/rows.mjs holds the two together. Each writes into `out`, which may be its input.
// kerrFrame lays r, a, r^2, Sigma, Delta and the way round the axis m into kerrFramed: the stars run these for every
// star a frame round a spinning pair (pairSeen, ownStar), and the per-frame path allocates nothing
const kerrFramed = new Float64Array(8)
const KF_R = 0
const KF_A = 1
const KF_RR = 2
const KF_SIGMA = 3
const KF_DELTA = 4
const KF_M = 5
function kerrFrame (at: ArrayLike<number>, axis: ArrayLike<number>, spin: number, rs: number) {
  const placed = Math.max(Math.hypot(at[0], at[1], at[2]), 1e-6)
  const nx = at[0] / placed
  const ny = at[1] / placed
  const nz = at[2] / placed
  const r = placed / rs
  const a = 0.5 * spin
  const up = nx * axis[0] + ny * axis[1] + nz * axis[2]
  const rr = r * r
  kerrFramed[KF_R] = r
  kerrFramed[KF_A] = a
  kerrFramed[KF_RR] = rr
  kerrFramed[KF_SIGMA] = rr + a * a * up * up
  kerrFramed[KF_DELTA] = rr - r + a * a
  kerrFramed[KF_M] = axis[1] * nz - axis[2] * ny
  kerrFramed[KF_M + 1] = axis[2] * nx - axis[0] * nz
  kerrFramed[KF_M + 2] = axis[0] * ny - axis[1] * nx
}
export function kerrBeside (at: ArrayLike<number>, u: ArrayLike<number>, time: number, axis: ArrayLike<number>, spin: number, rs: number, light: number,
  out: number[] | Float64Array) {
  kerrFrame(at, axis, spin, rs)
  const r = kerrFramed[KF_R]
  const a = kerrFramed[KF_A]
  const rr = kerrFramed[KF_RR]
  const sigma = kerrFramed[KF_SIGMA]
  const along = a * a * (sigma + r) / (sigma * rr) * (kerrFramed[KF_M] * u[0] + kerrFramed[KF_M + 1] * u[1] + kerrFramed[KF_M + 2] * u[2]) - a * light * time / sigma
  for (let c = 0; c < 3; c++) out[c] = u[c] * (sigma / rr) + kerrFramed[KF_M + c] * along
  return out
}
export function kerrMotion (at: ArrayLike<number>, w: ArrayLike<number>, energy: number, axis: ArrayLike<number>, spin: number, rs: number, light: number,
  out: number[] | Float64Array) {
  kerrFrame(at, axis, spin, rs)
  const a = kerrFramed[KF_A]
  const rr = kerrFramed[KF_RR]
  const sigma = kerrFramed[KF_SIGMA]
  const delta = kerrFramed[KF_DELTA]
  const along = a * (energy * light - a * (kerrFramed[KF_M] * w[0] + kerrFramed[KF_M + 1] * w[1] + kerrFramed[KF_M + 2] * w[2])) / delta
  for (let c = 0; c < 3; c++) out[c] = (rr / sigma) * (w[c] + kerrFramed[KF_M + c] * along)
  return out
}

// The motion a body of a pair that moves or spins is seen at (F47): pairSeen of step_light.ts, whose comment says the
// law and the simplification it takes, the step's model's (scripts/laws/step_model.mjs) and an orbiting star's on the
// pair's metric (stepOrbiters of orbiters.ts, its time reversed where the stars' runs backwards), and the mirror row
// `pairSeen` holds the two together. Its 4-velocity (c T, u) in the pair's coordinates (`u`, `time`), its place from
// each hole in that hole's own frame (`froms`, two rows of three; ownPlace), the holes' boosts (`boosts`, two rows of
// four; pairBoostBy), shadows and lifts (the step's wellOf of each: holeWell at SHADOW_RADII times the distance over
// the shadow), spins (`spins`, chi) and unit axes (`axes`, two rows of three), light's speed; into `out`, in light's
// speed in the camera's frame, or `otherwise` where no well counts, and the turn of the observers who turn with
// space round a spinning hole into `frame` (kerrSeen's, framed's), which is left as it was where no well counts
const seenNear = new Float64Array(3)
const seenOwn = [0, 0, 0]
const seenTurn = new Float64Array(3)
export function pairSeen (
  u: ArrayLike<number>, time: number, froms: ArrayLike<ArrayLike<number>>, boosts: ArrayLike<ArrayLike<number>>, shadows: ArrayLike<number>,
  lifts: ArrayLike<number>, spins: ArrayLike<number>, axes: ArrayLike<ArrayLike<number>>, light: number, otherwise: ArrayLike<number>,
  out: number[] | Float64Array, frame: number[] | Float64Array
) {
  let sx = 0
  let sy = 0
  let sz = 0
  let fx = 0
  let fy = 0
  let fz = 0
  let weights = 0
  for (let k = 0; k < 2; k++) {
    const o = 1 - k
    const from = froms[k]
    const other = froms[o]
    const dist = Math.max(Math.hypot(from[0], from[1], from[2]), 1e-6)
    const rs = shadows[k] / SHADOW_RADII
    ownSpeedOf(u, time, boosts[k], light, seenOwn)
    seenTurn.fill(0)
    let well
    if (spins[k] > 0) {
      const axis = axes[k]
      well = Math.max(kerrLapse(dist / rs, (from[0] * axis[0] + from[1] * axis[1] + from[2] * axis[2]) / dist, spins[k]), LEAST_CLIMB)
      kerrBeside(from, seenOwn, ownTimeOf(u, time, boosts[k], light), axis, spins[k], rs, light, seenOwn)
      for (let c = 0; c < 3; c++) seenNear[c] = seenOwn[c] / light
      kerrSeen(seenNear, from[0], from[1], from[2], rs, axis[0], axis[1], axis[2], spins[k], 0, 0, 0, seenTurn)
    } else {
      well = Math.max(holeWell(SHADOW_RADII * dist / shadows[k], lifts[k]), LEAST_CLIMB)
      for (let c = 0; c < 3; c++) seenNear[c] = seenOwn[c] / light
      heldStill(seenNear, from[0], from[1], from[2], well, 0, 0, 0)
    }
    labSpeedOf(seenNear, Math.sqrt(1 + seenNear[0] * seenNear[0] + seenNear[1] * seenNear[1] + seenNear[2] * seenNear[2]), boosts[k], 1, seenNear)
    if (spins[o] > 0) {
      const axis = axes[o]
      kerrSeen(seenNear, other[0], other[1], other[2], shadows[o] / SHADOW_RADII, axis[0], axis[1], axis[2], spins[o], boosts[o][0], boosts[o][1], boosts[o][2], seenTurn)
    } else {
      const otherWell = holeWell(SHADOW_RADII * Math.max(Math.hypot(other[0], other[1], other[2]), 1e-6) / shadows[o], lifts[o])
      heldStill(seenNear, other[0], other[1], other[2], otherWell, boosts[o][0], boosts[o][1], boosts[o][2])
    }
    let deep = 1 / well - 1
    deep *= deep
    deep *= deep
    sx += seenNear[0] * deep
    sy += seenNear[1] * deep
    sz += seenNear[2] * deep
    fx += seenTurn[0] * deep
    fy += seenTurn[1] * deep
    fz += seenTurn[2] * deep
    weights += deep
  }
  if (!(weights > 0)) {
    for (let c = 0; c < 3; c++) out[c] = otherwise[c]
    return out
  }
  out[0] = sx / weights
  out[1] = sy / weights
  out[2] = sz / weights
  frame[0] = fx / weights
  frame[1] = fy / weights
  frame[2] = fz / weights
  return out
}

// The camera's climb out of the holes' wells, as a frame lays it into the step's settings (cameraClimb): the camera
// at pose's c - A^T b, the pivot at the black hole's depth; climbPair, climbPlace and climbMetric are scratch (the
// pair's row, the camera's place and the metric there), made once with the scene
export function layCameraClimb (
  settings: StepSettings, pose: ArrayLike<number>, pivot: number, climbPair: Float64Array, climbPlace: Float64Array,
  climbMetric: Float64Array
) {
  // The camera's own climb: it stands at rest in the holes' wells, where its clock runs slower than a far one's,
  // so all it sees comes in bluer by the root of -g_00 there, 1.018 times 28.9 r_s from the default hole at
  // Redshift 1 (restWell, climbSeen), to the power of Redshift as a particle's climb is; the step, the lines and
  // the composite take it. It stands at c - A^T b in the scene (cameraPose), by its true distance from each hole,
  // the step's r_s of each, and round a spin by its angle from the axis as the step has it. Round two holes it is
  // the pair's metric's (F34 of docs/physics_plan.md, 13.12.2026, where F29's product of the two wells stood):
  // -g_00 where the camera stands (pairMetric of pair_metric.ts), the product of the holes' own with the terms the
  // two share, Einstein, Infeld and Hoffmann's interaction and the gauge's, and where the holes move or spin the
  // terms of their motion and Kerr's, at their speeds this frame (above) and the accelerations of their circle
  // about their centre of mass, as the step's pairAt carries them. The camera stands at rest in the coordinates,
  // so its clock runs sqrt(-g_00) of theirs, exactly, and a body at rest beside it, whose light the step climbs out
  // of the same metric (pairLapse of step_light.ts), is seen unshifted
  let cameraClimb = 0
  if (settings.holeRadius > 0 && settings.gravityRedshift > 0 && settings.holeWorldX === settings.holeWorldX) {
    const perPixel = pivot / settings.focal / SHADOW_RADII
    const atX = -(pose[0] * pose[9] + pose[3] * pose[10] + pose[6] * pose[11])
    const atY = -(pose[1] * pose[9] + pose[4] * pose[10] + pose[7] * pose[11])
    const atZ = pivot - (pose[2] * pose[9] + pose[5] * pose[10] + pose[8] * pose[11])
    const turns = settings.gravityStrength > 0 && settings.light > 0
    const pairLight = settings.light * pivot / settings.focal
    if (settings.companionRadius > 0 && pairLight > 0) {
      const firstRs = settings.holeRadius * settings.holeMass * perPixel
      const secondRs = settings.companionRadius * perPixel
      const dx = settings.companionWorldX - settings.holeWorldX
      const dy = settings.companionWorldY - settings.holeWorldY
      const dz = settings.companionWorldZ - settings.holeWorldZ
      const vx = settings.companionVelX - settings.holeVelX
      const vy = settings.companionVelY - settings.holeVelY
      const vz = settings.companionVelZ - settings.holeVelZ
      // The circle's rate squared, |d x v|^2 / d^4, and each hole's acceleration toward the centre at its share
      const tx = dy * vz - dz * vy
      const ty = dz * vx - dx * vz
      const tz = dx * vy - dy * vx
      const gapSq = dx * dx + dy * dy + dz * dz
      const rateSq = gapSq > 0 ? (tx * tx + ty * ty + tz * tz) / (gapSq * gapSq) : 0
      const firstShare = firstRs / Math.max(firstRs + secondRs, 1e-12)
      const secondShare = 1 - firstShare
      climbPair[PAIR_PLACES] = settings.holeWorldX
      climbPair[PAIR_PLACES + 1] = settings.holeWorldY
      climbPair[PAIR_PLACES + 2] = settings.holeWorldZ
      climbPair[PAIR_PLACES + 3] = settings.companionWorldX
      climbPair[PAIR_PLACES + 4] = settings.companionWorldY
      climbPair[PAIR_PLACES + 5] = settings.companionWorldZ
      climbPair[PAIR_SPEEDS] = settings.holeVelX
      climbPair[PAIR_SPEEDS + 1] = settings.holeVelY
      climbPair[PAIR_SPEEDS + 2] = settings.holeVelZ
      climbPair[PAIR_SPEEDS + 3] = settings.companionVelX
      climbPair[PAIR_SPEEDS + 4] = settings.companionVelY
      climbPair[PAIR_SPEEDS + 5] = settings.companionVelZ
      climbPair[PAIR_FALLS] = secondShare * rateSq * dx
      climbPair[PAIR_FALLS + 1] = secondShare * rateSq * dy
      climbPair[PAIR_FALLS + 2] = secondShare * rateSq * dz
      climbPair[PAIR_FALLS + 3] = -firstShare * rateSq * dx
      climbPair[PAIR_FALLS + 4] = -firstShare * rateSq * dy
      climbPair[PAIR_FALLS + 5] = -firstShare * rateSq * dz
      climbPair[PAIR_SIZES] = firstRs
      climbPair[PAIR_SIZES + 1] = secondRs
      // (no camera stands within a floor: there it would be inside a horizon)
      climbPair[PAIR_FLOORS] = PAIR_FLOOR * firstRs
      climbPair[PAIR_FLOORS + 1] = PAIR_FLOOR * secondRs
      climbPair[PAIR_LIGHT] = pairLight
      climbPair[PAIR_SPIN] = turns ? settings.spinRight : 0
      climbPair[PAIR_SPIN + 1] = turns ? -settings.spinUp : 0
      climbPair[PAIR_SPIN + 2] = turns ? -settings.spinToward : 0
      climbPair[PAIR_SPIN + 3] = turns ? settings.companionSpinRight : 0
      climbPair[PAIR_SPIN + 4] = turns ? -settings.companionSpinUp : 0
      climbPair[PAIR_SPIN + 5] = turns ? -settings.companionSpinToward : 0
      climbPlace[0] = atX
      climbPlace[1] = atY
      climbPlace[2] = atZ
      pairMetric(climbPair, climbPlace, climbMetric)
      cameraClimb = climbSeen(-climbMetric[0], settings.gravityRedshift)
    } else {
      for (let k = 0; k < 2; k++) {
        const rs = (k === 0 ? settings.holeRadius * settings.holeMass : settings.companionRadius) * perPixel
        if (rs <= 0) continue
        const fromX = atX - (k === 0 ? settings.holeWorldX : settings.companionWorldX)
        const fromY = atY - (k === 0 ? settings.holeWorldY : settings.companionWorldY)
        const fromZ = atZ - (k === 0 ? settings.holeWorldZ : settings.companionWorldZ)
        const dist = Math.sqrt(fromX * fromX + fromY * fromY + fromZ * fromZ)
        const axisX = k === 0 ? settings.spinRight : settings.companionSpinRight
        const axisY = -(k === 0 ? settings.spinUp : settings.companionSpinUp)
        const axisZ = -(k === 0 ? settings.spinToward : settings.companionSpinToward)
        const spin = turns ? Math.sqrt(axisX * axisX + axisY * axisY + axisZ * axisZ) : 0
        const up = spin > 0 && dist > 0 ? (fromX * axisX + fromY * axisY + fromZ * axisZ) / (spin * dist) : 0
        // The camera that moves with the growth (F41) keeps no clock at rest: its own runs shellPace of the step's far
        // clock (McVittie's comoving observer, F / sqrt(F + (H D / c)^2 / g_0) within the turnaround radius, the
        // free fall's count past it), which every particle's climb is counted against (wellOf of step_laws.ts), so all
        // it sees comes in 1 / pace bluer, whichever way it comes; its well for climbSeen is pace^2. The light's
        // stretch over its way (E9, stretched of step_light.ts, by McVittie's clock while this camera stands) carries
        // the Doppler of the camera's carry against the static frame, so no term of its direction joins it
        const comovingClimb = k === 0 && settings.lensGrowth !== 0 && settings.holeLift > 0
        const pace = comovingClimb ? shellPace(dist / rs, settings.holeLift) : 0
        const well = comovingClimb ? pace * pace : k === 0 && spin > 0 && settings.spinGrowth > 0 ?
          grownRest(dist / rs, up, spin, settings.spinGrowth, settings.spinReach, settings.spinTop) : restWell(dist / rs, up, spin, k === 0 ? settings.holeLift : 0)
        cameraClimb += climbSeen(well, settings.gravityRedshift)
      }
    }
  }
  settings.cameraClimb = cameraClimb
}
