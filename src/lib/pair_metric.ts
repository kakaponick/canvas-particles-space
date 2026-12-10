// The field of two holes that do not spin, still or moving: pairPull, pairPace and pairAt of step_pair.ts written
// again in TypeScript (pairClosed's round is the model's, scripts/laws/step_model.mjs), which the step moves a
// body by where both pull (its header says what the metric is), the metric itself, for a law that it solves
// Einstein's equations, and the energy and momentum a body has in it. The orbiting stars move by pairMotion
// (orbiters.ts), the field by its twin, so one law moves both; scripts/laws/step_model.mjs steps its model by
// it, and scripts/mirrors/rows.mjs holds it to the shader's text. Lengths and speeds in any one unit, with
// light's speed `light`, and time in that unit's length over that speed; a hole is its place, its size
// (2 G M / c^2) and its floor (the nearest a distance from it is taken), and when it moves its velocity,
// acceleration and their rate of change, by the far camera's clock.
//
// The main thread steps the stars by it every frame, so what it works with allocates nothing: a pair is one
// row of numbers (PAIR_ROW), a body another, and what a point of the field is lives in this module's arrays.

export type Vec3 = [number, number, number]

export interface PairHoles {
  first: Vec3
  second: Vec3
  sizes: [number, number]
  floors: [number, number]
  /** Each hole's velocity, acceleration and its rate of change; none for a still pair */
  speeds?: [Vec3, Vec3]
  falls?: [Vec3, Vec3]
  jerks?: [Vec3, Vec3]
}

// A pair as one row of numbers: each hole's place, velocity, acceleration and that one's rate, three numbers
// each, the main hole's first; their sizes and floors; light's speed; and the velocity and acceleration of the
// frame a body's place and velocity are counted from (none: the coordinates' own; the orbiting stars count
// theirs from the main hole, which moves). pairRow lays one from PairHoles; the stars fill theirs in place
export const PAIR_ROW = 35
export const PAIR_PLACES = 0
export const PAIR_SPEEDS = 6
export const PAIR_FALLS = 12
export const PAIR_JERKS = 18
export const PAIR_SIZES = 24
export const PAIR_FLOORS = 26
export const PAIR_LIGHT = 28
export const PAIR_FRAME_SPEED = 29
export const PAIR_FRAME_FALL = 32

/**
 * The row of `holes` with light's speed `light`, a body's place and velocity counted from a frame moving at
 * `frameSpeed` with acceleration `frameFall` (none by default)
 */
export function pairRow (holes: PairHoles, light: number, frameSpeed: ArrayLike<number> = [0, 0, 0], frameFall: ArrayLike<number> = [0, 0, 0]) {
  const row = new Float64Array(PAIR_ROW)
  const still: [Vec3, Vec3] = [[0, 0, 0], [0, 0, 0]]
  const lay = (at: number, pair: [Vec3, Vec3]) => { row.set(pair[0], at); row.set(pair[1], at + 3) }
  lay(PAIR_PLACES, [holes.first, holes.second])
  lay(PAIR_SPEEDS, holes.speeds ?? still)
  lay(PAIR_FALLS, holes.falls ?? still)
  lay(PAIR_JERKS, holes.jerks ?? still)
  row.set(holes.sizes, PAIR_SIZES)
  row.set(holes.floors, PAIR_FLOORS)
  row[PAIR_LIGHT] = light
  row.set(Array.from(frameSpeed), PAIR_FRAME_SPEED)
  row.set(Array.from(frameFall), PAIR_FRAME_FALL)
  return row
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
  const ax = row[PAIR_PLACES + 3] - row[PAIR_PLACES]
  const ay = row[PAIR_PLACES + 4] - row[PAIR_PLACES + 1]
  const az = row[PAIR_PLACES + 5] - row[PAIR_PLACES + 2]
  const inGap = 1 / Math.max(Math.sqrt(ax * ax + ay * ay + az * az), 0.000001)
  // The line from the main hole to the second, e, and its rate: the gauge's term is each hole's space laid on the
  // other's potential, less the part of it that would only move the other hole off its place
  const ex = ax * inGap
  const ey = ay * inGap
  const ez = az * inGap
  const rx = row[PAIR_SPEEDS + 3] - row[PAIR_SPEEDS]
  const ry = row[PAIR_SPEEDS + 4] - row[PAIR_SPEEDS + 1]
  const rz = row[PAIR_SPEEDS + 5] - row[PAIR_SPEEDS + 2]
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
// from g U U = -c^2: (L c^2 - 2 B . F - F h F) T^2 - 2 T (B . u + F h u) - (c^2 + u h u) = 0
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
  const lead = Math.max(point[L] - (2 * bf + ff + a1 * nf1 * nf1 + a2 * nf2 * nf2) / lightSq, 0.000001) * lightSq
  const along = bu + fu + a1 * nf1 * nu1 + a2 * nf2 * nu2
  const time = (along + Math.sqrt(along * along + lead * (lightSq + stretched))) / lead
  for (let c = 0; c < 3; c++) moving[c] = body[3 + c] + row[PAIR_FRAME_SPEED + c] * time
  moving[3] = time
}

// The symbols of the first kind on the four-velocity, Q_l, then c Q_0; h^-1 Q, then b = h^-1 B
const symbols = new Float64Array(4)
const solved = new Float64Array(6)

/**
 * The geodesic's acceleration by the body's own clock, of the body `body` (its place, then its velocity by its own
 * clock, counted from the row's frame), into `out` from 0, in that frame; and the rate of a far camera's clock at
 * which its own runs, into `out[3]`.
 */
export function pairMotion (row: ArrayLike<number>, body: ArrayLike<number>, out: Float64Array | number[]) {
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
  const apart = [0, 1, 2].map(c => second[c] - first[c])
  const was = [0, 1, 2].map(c => apart[c] - (secondSpeed[c] - firstSpeed[c]) * frame)
  const normal = cross(was, apart)
  const sine = Math.hypot(normal[0], normal[1], normal[2])
  return [...(sine > 0 ? normal.map(c => c / sine) : [0, 0, 0]), frame > 0 ? Math.atan2(sine, dot(was, apart)) / frame : 0]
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
  const line = [0, 1, 2].map(c => apart[c] * cos + across[c] * sin + axis[c] * along)
  const round = cross(axis, line).map(c => c * rate)
  const fall = cross(axis, round).map(c => c * rate * share)
  const jerk = cross(axis, fall).map(c => c * rate)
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
  const drift = [0, 1, 2].map(c => shares[0] * firstSpeed[c] + shares[1] * secondSpeed[c])
  const apart = [0, 1, 2].map(c => second[c] - first[c])
  const turned = pairTurned(first, second, firstSpeed, secondSpeed, frame)
  const one = new Array(12)
  const two = new Array(12)
  pairHoleAt(first, drift, apart, turned, -shares[1], before, one)
  pairHoleAt(second, drift, apart, turned, shares[0], before, two)
  const part = (of: number[], from: number) => of.slice(from, from + 3) as Vec3
  return {
    first: part(one, 0),
    second: part(two, 0),
    speeds: [part(one, 3), part(two, 3)],
    falls: [part(one, 6), part(two, 6)],
    jerks: [part(one, 9), part(two, 9)]
  }
}
