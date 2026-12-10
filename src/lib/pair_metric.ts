// The field of two holes that do not spin, still or moving, written again in TypeScript for the laws: pairPull,
// pairPace and pairAt of step_pair.ts (pairClosed's round is the model's, scripts/laws/step_model.mjs), which
// the step moves a body by where both pull (its header says what the metric is), the metric itself, for a law
// that it solves Einstein's equations, and the energy and momentum a body has in it. scripts/laws/step_model.mjs
// steps its model by it, and scripts/mirrors/rows.mjs holds it to the shader's text. Lengths and speeds in any
// one unit, with light's speed `light`, and time in that unit's length over that speed; a hole is its place,
// its size (2 G M / c^2) and its floor (the nearest a distance from it is taken), and when it moves its velocity,
// acceleration and their rate of change, by the far camera's clock.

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

const STILL: [Vec3, Vec3] = [[0, 0, 0], [0, 0, 0]]
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

// What a point of the field is: per hole the unit n from it, the distance r (no nearer than its floor), the
// space's stretch along n, A = s / (r - s), and its slope; the lapse squared L = -g_00 and its gradient and
// rate, the shift B = c g_0i and its rate; and what a body moving at u there meets
interface Point {
  n: [number[], number[]]
  r: [number, number]
  A: [number, number]
  slope: [number, number]
  L: number
  gradL: number[]
  rateL: number
  B: number[]
  rateB: number[]
}

function pointOf (holes: PairHoles, x: number, y: number, z: number, light: number): Point {
  const { first, second, sizes, floors } = holes
  const speeds = holes.speeds ?? STILL
  const falls = holes.falls ?? STILL
  const jerks = holes.jerks ?? STILL
  const lightSq = light * light
  const n: [number[], number[]] = [[0, 0, 0], [0, 0, 0]]
  const r: [number, number] = [0, 0]
  const A: [number, number] = [0, 0]
  const slope: [number, number] = [0, 0]
  const f = [0, 0]
  for (let a = 0; a < 2; a++) {
    const at = a === 0 ? first : second
    const d = [x - at[0], y - at[1], z - at[2]]
    const length = Math.max(Math.hypot(d[0], d[1], d[2]), 0.000001)
    n[a] = d.map(c => c / length)
    r[a] = Math.max(length, floors[a])
    A[a] = sizes[a] / (r[a] - sizes[a])
    slope[a] = -A[a] / (r[a] - sizes[a])
    f[a] = 1 - sizes[a] / r[a]
  }
  const apart = [first[0] - second[0], first[1] - second[1], first[2] - second[2]]
  const gap = Math.max(Math.hypot(apart[0], apart[1], apart[2]), 0.000001)
  const closing = (apart[0] * (speeds[0][0] - speeds[1][0]) + apart[1] * (speeds[0][1] - speeds[1][1]) + apart[2] * (speeds[0][2] - speeds[1][2])) / gap
  const shared = sizes[0] * sizes[1] / (2 * gap)
  const across = sizes[0] * sizes[1] / 2
  const k = dot(n[0], n[1])
  const inverseSq = 1 / (r[0] * r[0]) + 1 / (r[1] * r[1])
  // The line from the main hole to the second, e, and its rate: the gauge's term is each hole's space laid on the
  // other's potential, less the part of it that would only move the other hole off its place
  const e = apart.map(c => -c / gap)
  const relative = [0, 1, 2].map(c => speeds[1][c] - speeds[0][c])
  const eRate = [0, 1, 2].map(c => (relative[c] - e[c] * dot(e, relative)) / gap)
  const sign = [-1, 1]
  let L = f[0] * f[1] + shared * (1 / r[0] + 1 / r[1]) - across * k * inverseSq
  const gradL = [0, 0, 0]
  let rateL = -shared * closing / gap * (1 / r[0] + 1 / r[1])
  const B = [0, 0, 0]
  const rateB = [0, 0, 0]
  for (let a = 0; a < 2; a++) {
    const o = 1 - a
    const s = sizes[a]
    const na = n[a]
    const v = speeds[a]
    const w = falls[a]
    const q = dot(na, v)
    const vSq = dot(v, v)
    const nw = dot(na, w)
    const rr = r[a] * r[a]
    // The static part's gradient through this hole: its lapse, the interaction and the shared cross term
    const along = (f[o] * s - shared) / rr + across * (2 * k / (rr * r[a]))
    const ownGrad = [0, 0, 0]
    const en = dot(e, na)
    L += sign[a] * across * en / rr
    rateL += sign[a] * across * dot(na, eRate) / rr
    for (let c = 0; c < 3; c++) {
      ownGrad[c] = along * na[c] - across * inverseSq * (n[o][c] - k * na[c]) / r[a] + sign[a] * across * (e[c] - 3 * en * na[c]) / (rr * r[a])
    }
    // The motion's part of the lapse, -(s / r)(v^2 + q^2 / 2) / c^2 - (s / 2)(n . w) / c^2, and its gradient
    L -= s / r[a] * (vSq + 0.5 * q * q) / lightSq + 0.5 * s * nw / lightSq
    for (let c = 0; c < 3; c++) {
      ownGrad[c] += s / (lightSq * rr) * (na[c] * (vSq + 1.5 * q * q) - q * v[c]) - 0.5 * s / (lightSq * r[a]) * (w[c] - na[c] * nw)
      gradL[c] += ownGrad[c]
    }
    // Its rate where the field stands still: the hole carries its part of the field with it, and the speed and
    // acceleration the motion's part is taken with change
    rateL -= dot(v, ownGrad)
    rateL -= s / (lightSq * r[a]) * (2 * dot(v, w) + q * nw) + 0.5 * s / lightSq * dot(na, jerks[a])
    // The shift, -(s / r)(v + (n . v) n), and its rate
    for (let c = 0; c < 3; c++) {
      B[c] -= s / r[a] * (v[c] + q * na[c])
      rateB[c] += s / rr * na[c] * (vSq - 3 * q * q) - s / r[a] * (w[c] + nw * na[c])
    }
  }
  return { n, r, A, slope, L, gradL, rateL, B, rateB }
}

// The space h = 1 + sum of A n n solved for "y": h z = y, z = y - alpha n1 - beta n2
function spaceSolve (p: Point, y: number[]) {
  const [n1, n2] = p.n
  const [a1, a2] = p.A
  const k = dot(n1, n2)
  const y1 = dot(n1, y)
  const y2 = dot(n2, y)
  const whole = (1 + a1) * (1 + a2) - a1 * a2 * k * k
  const alpha = (a1 * y1 * (1 + a2) - a1 * k * a2 * y2) / whole
  const beta = (a2 * y2 * (1 + a1) - a2 * k * a1 * y1) / whole
  return [0, 1, 2].map(c => y[c] - alpha * n1[c] - beta * n2[c])
}

// u h u
function stretchedOf (p: Point, u: number[]) {
  const a = dot(p.n[0], u)
  const b = dot(p.n[1], u)
  return dot(u, u) + p.A[0] * a * a + p.A[1] * b * b
}

// dt / dtau, from g u u = -c^2: L c^2 T^2 - 2 T (B . u) - (c^2 + u h u) = 0
function timeOf (p: Point, u: number[], light: number) {
  const lightSq = light * light
  const Bu = dot(p.B, u)
  return (Bu + Math.sqrt(Bu * Bu + Math.max(p.L, 0.000001) * lightSq * (lightSq + stretchedOf(p, u)))) / (Math.max(p.L, 0.000001) * lightSq)
}

/**
 * The geodesic's acceleration by the body's own clock, at `x`, `y`, `z` moving at `vx`, `vy`, `vz`, into `out`
 * from 0; and the rate of a far camera's clock at which its own runs, into `out[3]`.
 */
export function pairMotion (holes: PairHoles, x: number, y: number, z: number, vx: number, vy: number, vz: number, light: number, out: Float64Array | number[]) {
  const p = pointOf(holes, x, y, z, light)
  const speeds = holes.speeds ?? STILL
  const u = [vx, vy, vz]
  const lightSq = light * light
  const T = timeOf(p, u, light)
  const uSq = dot(u, u)
  // Q_l = Gamma_l(alpha beta) u u and c Q_0, the Christoffel symbols of the first kind on the four-velocity
  const Q = [0, 0, 0]
  let Q0 = -0.5 * lightSq * T * T * p.rateL - lightSq * T * dot(u, p.gradL)
  for (let c = 0; c < 3; c++) Q[c] = T * T * (p.rateB[c] + 0.5 * lightSq * p.gradL[c])
  for (let a = 0; a < 2; a++) {
    const na = p.n[a]
    const v = speeds[a]
    const s = holes.sizes[a]
    const r = p.r[a]
    const nu = dot(na, u)
    const q = dot(na, v)
    const vu = dot(v, u)
    // The space's own: Gamma of h on u u
    const space = 0.5 * p.slope[a] * nu * nu + p.A[a] * (uSq - nu * nu) / r
    // The rate of the space where it stands, d h / dt u = -(v . grad)(A n n) u
    const rateAlongN = -(p.slope[a] * q * nu - 2 * p.A[a] * q * nu / r + p.A[a] * vu / r)
    const rateAlongV = -p.A[a] * nu / r
    // The shift's curl, (d_j B_l - d_l B_j) u^j
    const curl = -2 * s / (r * r)
    for (let c = 0; c < 3; c++) {
      Q[c] += space * na[c] + T * (rateAlongN * na[c] + rateAlongV * v[c]) + T * curl * (na[c] * vu - v[c] * nu)
    }
    // c Q_0's: u J u, J the shift's gradient, and -u (d h / dt) u / 2
    Q0 += -s * q / (r * r) * (uSq - 3 * nu * nu) + 0.5 * (p.slope[a] * q * nu * nu + 2 * p.A[a] * nu * (vu - q * nu) / r)
  }
  const held = spaceSolve(p, Q)
  const b = spaceSolve(p, p.B)
  const lapseSq = Math.max(p.L + dot(b, p.B) / lightSq, 0.000001)
  const mixed = (Q0 - dot(b, Q)) / (lightSq * lapseSq)
  for (let c = 0; c < 3; c++) out[c] = -held[c] - b[c] * mixed
  out[3] = 1 / T
}

/**
 * What a body at `x`, `y`, `z` moving at `vx`, `vy`, `vz` by its own clock has: its energy -p_t / c^2 into `out[0]`,
 * 1 at rest far from both holes, which a static metric keeps; and its momentum p_i (a speed) into `out[1]` to
 * `out[3]`, whose angular momentum about the pair's centre a circular pair's field keeps beside it, E - Omega J.
 */
export function pairMomenta (holes: PairHoles, x: number, y: number, z: number, vx: number, vy: number, vz: number, light: number, out: Float64Array | number[]) {
  const p = pointOf(holes, x, y, z, light)
  const u = [vx, vy, vz]
  const T = timeOf(p, u, light)
  out[0] = p.L * T - dot(p.B, u) / (light * light)
  const a = dot(p.n[0], u)
  const b = dot(p.n[1], u)
  for (let c = 0; c < 3; c++) out[c + 1] = p.B[c] * T + u[c] + p.A[0] * a * p.n[0][c] + p.A[1] * b * p.n[1][c]
}

/**
 * E^2 of a body at `x`, `y`, `z` moving at `vx`, `vy`, `vz` by its own clock, which a still pair's geodesic keeps;
 * 1 at rest far from both holes.
 */
export function pairEnergySq (holes: PairHoles, x: number, y: number, z: number, vx: number, vy: number, vz: number, light: number) {
  const out = [0, 0, 0, 0]
  pairMomenta(holes, x, y, z, vx, vy, vz, light, out)
  return out[0] * out[0]
}

/**
 * The metric at `x`, `y`, `z` in the coordinates (c t, x, y, z): g_00, g_0x, g_0y, g_0z, then g_xx, g_xy, g_xz,
 * g_yy, g_yz, g_zz, into `out`.
 */
export function pairMetric (holes: PairHoles, x: number, y: number, z: number, light: number, out: Float64Array | number[]) {
  const p = pointOf(holes, x, y, z, light)
  out[0] = -p.L
  for (let c = 0; c < 3; c++) out[1 + c] = p.B[c] / light
  let o = 4
  for (let i = 0; i < 3; i++) {
    for (let j = i; j < 3; j++) {
      out[o++] = (i === j ? 1 : 0) + p.A[0] * p.n[0][i] * p.n[0][j] + p.A[1] * p.n[1][i] * p.n[1][j]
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

export interface PairMoving {
  first: Vec3
  second: Vec3
  speeds: [Vec3, Vec3]
  falls: [Vec3, Vec3]
  jerks: [Vec3, Vec3]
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
