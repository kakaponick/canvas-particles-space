// The traced disc round a hole that spins: where a ray of the Ray Traced lens of a spinning hole (kerr_trace.ts)
// crosses the disc's plane, how far from the hole, and what the photon carries there for the gas's shift. The
// composite shader runs the same steps under the same names (discKerr in DISC_GLSL of disc_glsl.ts) for every
// pixel of the disc while the hole spins; this copy, in double precision, is what the shader is held to.
//
// Round a spinning hole a ray leaves its plane, so the plane of the disc is crossed where the ray's place,
// followed back from the camera, changes side, and no longer every half turn. The ray is followed in Mino time
// tau (d tau = d(affine) / Sigma), in which Kerr's equations part into the radius's and the polar angle's:
// - the radius as u = M / r, whose (du/dtau)^2 is Q(u) = R(r) / r^4 = 1 + square u^2 + cube u^3 + fourth u^4,
//   a polynomial with no end at infinity, taken as u'' = Q'(u) / 2 so a turning point is passed as any other;
// - the polar angle as kerrRoll has it, the point of the unit sphere the ray is over and its velocity, which
//   has no trouble at the poles;
// - the turn the hole drags the ray through, a (2 r - a lambda) / Delta, after the sphere's own.
// All three are stepped together by Runge and Kutta's fourth order, DISC_KERR_STEPS steps of a fixed share of
// a radian of the ray's sweep round the hole (DISC_KERR_STRIDE / sqrt(eta + lambda^2 + a^2)) and of the drag's
// turn, which beside the horizon winds the ray round faster than it sweeps, no longer than
// that share of the horizon's u on a ray that falls nearly straight in, and on a ray that climbs out no longer
// than that share of its distance, so an outgoing ray is followed outward at any distance. A crossing is found where the place's height over the disc's plane changes sign within a step,
// at the root of the cubic through its height and rate at the step's two ends (Hermite's), and the radius,
// the place on the sphere and the drag are taken there by the same cubic.
//
// This is nature's ray, solved: the steps' error is the method's and the float's, held by the laws in
// scripts/laws/rays.mjs (against the closed form of the hole that does not spin, against kerrRayFrom's
// direction at infinity, and against the same steps taken a hundred times finer).
//
// Lengths are in M within; the frame is kerrRoll's: x toward the camera's meridian, y the way the hole turns
// there, z along the spin.
import { kerrAimInto } from './kerr_trace'

// Steps a ray is followed through, and the share of a radian of its sweep each takes: 32 of 0.35, eleven
// radians, carry a ray once and three quarters round, past the third crossing of any plane through the hole
// for a ray that winds onto the photon orbits, and hold its crossings to about a thousandth of a radius there
// (scripts/laws/rays.mjs). Each step is four of the ray's rates: the pass's price is their count
export const DISC_KERR_STEPS = 32
export const DISC_KERR_STRIDE = 0.35
// How many crossings are kept, the disc's direct picture, the one of light that went round under the hole and
// the first of the thin rings, as the traced disc takes them round a hole that does not spin
export const DISC_KERR_CROSSINGS = 3
// The numbers out holds for each crossing: its radius in M (0: none), its place on the unit sphere (three),
// the photon's angular momentum about the disc's axis and its p_r, per unit of its energy at infinity, as it
// travels forward in time, and 1 where it is there; then, after the crossings, the place on the sphere and
// u = M / r the ray was left at
export const DISC_KERR_FLOATS = 7
// Delta / r^2 is held above this in the drag's rate: a ray a step takes through the horizon is no longer
// followed, and its last step's drag is not read
const DELTA_FLOOR = 1e-4

const aim = new Float64Array(5)
const state = new Float64Array(10)
const trial = new Float64Array(10)
const rate = new Float64Array(10)
const sum = new Float64Array(10)
const before = new Float64Array(10)
const beforeRate = new Float64Array(10)
let rollTotal = 0
let rollSpin = 0
let rollLambda = 0
let rollSquare = 0
let rollCube = 0
let rollFourth = 0

// The rates of y = (u, du/dtau, n, w, drag) per unit of Mino time, into rate
function discRates (y: Float64Array) {
  const u = y[0]
  const a2 = rollSpin * rollSpin
  const pull = a2 * y[4]
  const inward = rollTotal + 2 * pull * y[4]
  rate[0] = y[1]
  rate[1] = u * (rollSquare + u * (1.5 * rollCube + 2 * rollFourth * u))
  rate[2] = y[5]
  rate[3] = y[6]
  rate[4] = y[7]
  rate[5] = -inward * y[2]
  rate[6] = -inward * y[3]
  rate[7] = -inward * y[4] + pull
  rate[8] = rollSpin * u * (2 - rollSpin * rollLambda * u) / Math.max(1 - 2 * u + a2 * u * u, DELTA_FLOOR)
  rate[9] = 0
}

// Hermite's cubic through y0 and y1 with rates d0 and d1 over a step h, at the share s of it
function hermite (y0: number, d0: number, y1: number, d1: number, h: number, s: number) {
  const s2 = s * s
  const s3 = s2 * s
  return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * h * d0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * h * d1
}

// The same cubic's rate per unit of the step's share
function hermiteRate (y0: number, d0: number, y1: number, d1: number, h: number, s: number) {
  const s2 = s * s
  return (6 * s2 - 6 * s) * y0 + (3 * s2 - 4 * s + 1) * h * d0 + (-6 * s2 + 6 * s) * y1 + (3 * s2 - 2 * s) * h * d1
}

/**
 * The crossings of the plane square to `normal` (a unit vector in kerrRoll's frame) by the ray of the pixel
 * (psi, chi), as sines and cosines, of a camera `incl` from the axis of a hole spinning at `spin`, 1 / u
 * Schwarzschild radii from it, nearest the camera first, into `out` (DISC_KERR_FLOATS a crossing, then the
 * place and u the ray was left at). `steps` and `stride` are the shader's unless a law asks finer
 */
export function kerrDiscCrossings (
  sinPsi: number, cosPsi: number, sinChi: number, cosChi: number, spin: number, cosIncl: number, sinIncl: number,
  u: number, normal: ArrayLike<number>, out: Float64Array, steps = DISC_KERR_STEPS, stride = DISC_KERR_STRIDE
) {
  const a = spin
  const a2 = a * a
  kerrAimInto(sinPsi, cosPsi, sinChi, cosChi, a, cosIncl, sinIncl, u, aim)
  const lambda = aim[0]
  const eta = aim[1]
  const ell = aim[2]
  const polar = aim[3]
  const radial = aim[4]
  const si = Math.max(sinIncl, 1e-5)
  const ci = cosIncl
  rollTotal = eta + lambda * lambda
  rollSpin = a
  rollLambda = lambda
  rollSquare = a2 - lambda * lambda - eta
  rollCube = 2 * (eta + (lambda - a) * (lambda - a))
  rollFourth = -a2 * eta
  const reach = 1 / (1 + Math.sqrt(1 - a2))
  // The camera: u in M, and its rate from R there, toward the hole for a ray that leaves toward it
  const near = 0.5 * u
  state[0] = near
  state[1] = (cosPsi < 0 ? -1 : 1) * Math.sqrt(radial) * near * near
  state[2] = si
  state[3] = 0
  state[4] = ci
  state[5] = -polar * ci
  state[6] = -ell
  state[7] = polar * si
  state[8] = 0
  state[9] = 0
  out.fill(0)
  let found = 0
  let alive = true
  for (let i = 0; i < steps && alive; i++) {
    for (let j = 0; j < 10; j++) before[j] = state[j]
    discRates(state)
    for (let j = 0; j < 10; j++) beforeRate[j] = rate[j]
    // A share of a radian of the sweep and of the drag's turn, which winds a ray round without end at the
    // horizon; of the horizon's u on the way in, for a ray aimed nearly at the hole, which sweeps nothing; and
    // of the distance on the way out
    const fall = state[1] * state[1] / (reach * reach)
    const out2 = state[1] < 0 ? state[1] * state[1] / (state[0] * state[0]) : 0
    const h = stride / Math.sqrt(rollTotal + a2 + rate[8] * rate[8] + fall + out2)
    for (let j = 0; j < 10; j++) {
      sum[j] = rate[j]
      trial[j] = state[j] + 0.5 * h * rate[j]
    }
    discRates(trial)
    for (let j = 0; j < 10; j++) {
      sum[j] += 2 * rate[j]
      trial[j] = state[j] + 0.5 * h * rate[j]
    }
    discRates(trial)
    for (let j = 0; j < 10; j++) {
      sum[j] += 2 * rate[j]
      trial[j] = state[j] + h * rate[j]
    }
    discRates(trial)
    for (let j = 0; j < 10; j++) state[j] += h / 6 * (sum[j] + rate[j])
    discRates(state)
    // The disc's axis turned with the drag, so the height is the point's own: (n . N(drag))
    const c0 = Math.cos(before[8])
    const s0 = Math.sin(before[8])
    const c1 = Math.cos(state[8])
    const s1 = Math.sin(state[8])
    const n0x = normal[0] * c0 - normal[1] * s0
    const n0y = normal[0] * s0 + normal[1] * c0
    const n1x = normal[0] * c1 - normal[1] * s1
    const n1y = normal[0] * s1 + normal[1] * c1
    const h0 = before[2] * n0x + before[3] * n0y + before[4] * normal[2]
    const h1 = state[2] * n1x + state[3] * n1y + state[4] * normal[2]
    const d0 = beforeRate[2] * n0x + beforeRate[3] * n0y + beforeRate[4] * normal[2] + beforeRate[8] * (before[3] * n0x - before[2] * n0y)
    const d1 = rate[2] * n1x + rate[3] * n1y + rate[4] * normal[2] + rate[8] * (state[3] * n1x - state[2] * n1y)
    if (found < DISC_KERR_CROSSINGS && h0 * h1 < 0) {
      // The cubic's root by Newton's method from the straight line's, kept within the step
      let s = h0 / (h0 - h1)
      for (let k = 0; k < 3; k++) {
        const slope = hermiteRate(h0, d0, h1, d1, h, s)
        if (slope !== 0) s = Math.min(Math.max(s - hermite(h0, d0, h1, d1, h, s) / slope, 0), 1)
      }
      const uc = hermite(before[0], beforeRate[0], state[0], rate[0], h, s)
      // du/dtau from Q(u) there, its sign the cubic's: the cubic's own rate is a step's order worse
      const vc = (hermiteRate(before[0], beforeRate[0], state[0], rate[0], h, s) < 0 ? -1 : 1) *
        Math.sqrt(Math.max(1 + uc * uc * (rollSquare + uc * (rollCube + uc * rollFourth)), 0))
      const drag = hermite(before[8], beforeRate[8], state[8], rate[8], h, s)
      let px = hermite(before[2], beforeRate[2], state[2], rate[2], h, s)
      let py = hermite(before[3], beforeRate[3], state[3], rate[3], h, s)
      let pz = hermite(before[4], beforeRate[4], state[4], rate[4], h, s)
      const length = Math.sqrt(px * px + py * py + pz * pz)
      px /= length
      py /= length
      pz /= length
      // The photon's angular momentum, n x w followed back, turned forward and about the disc's axis; the
      // drag turns the point and the momentum alike, so the axis is turned the other way instead
      const lx0 = before[3] * before[7] - before[4] * before[6]
      const ly0 = before[4] * before[5] - before[2] * before[7]
      const lz0 = before[2] * before[6] - before[3] * before[5]
      const lx1 = state[3] * state[7] - state[4] * state[6]
      const ly1 = state[4] * state[5] - state[2] * state[7]
      const lz1 = state[2] * state[6] - state[3] * state[5]
      const cd = Math.cos(drag)
      const sd = Math.sin(drag)
      const ax = normal[0] * cd - normal[1] * sd
      const ay = normal[0] * sd + normal[1] * cd
      const momentum = -((lx0 + s * (lx1 - lx0)) * ax + (ly0 + s * (ly1 - ly0)) * ay + (lz0 + s * (lz1 - lz0)) * normal[2])
      const at = found * DISC_KERR_FLOATS
      const there = uc > 0 && uc < reach
      out[at] = there ? 1 / uc : 0
      // The place, turned back by the drag the ray was dragged through on its way there
      out[at + 1] = px * cd + py * sd
      out[at + 2] = -px * sd + py * cd
      out[at + 3] = pz
      out[at + 4] = momentum
      // p_r = sqrt(R) / Delta, + where the light climbs out on its way to the camera, which is where the ray
      // followed back falls in
      out[at + 5] = vc / Math.max(1 - 2 * uc + a2 * uc * uc, DELTA_FLOOR)
      out[at + 6] = there ? 1 : 0
      found++
    }
    if (state[0] >= reach || state[0] <= 0 || found >= DISC_KERR_CROSSINGS) alive = false
  }
  // Where the ray was left, for the laws: the point on the sphere turned back by the drag, and u
  const end = DISC_KERR_CROSSINGS * DISC_KERR_FLOATS
  const length = Math.sqrt(state[2] * state[2] + state[3] * state[3] + state[4] * state[4])
  const cd = Math.cos(state[8])
  const sd = Math.sin(state[8])
  out[end] = (state[2] * cd + state[3] * sd) / length
  out[end + 1] = (-state[2] * sd + state[3] * cd) / length
  out[end + 2] = state[4] / length
  out[end + 3] = state[0]
  return found
}

/**
 * The disc's axis `axis`, in the camera's right, down and ahead, in kerrRoll's frame for a spin seen `tilt`
 * from the line to the camera and turned `turn` on the screen (the lens's u_spin), into `out`: its z is the
 * cosine of the disc's tilt from the spin's equator, 1 for a disc going round with the spin in it
 */
export function discAxisOfSpin (axis: ArrayLike<number>, tilt: number, turn: number, out: Float64Array | number[]) {
  const ci = Math.cos(tilt)
  const si = Math.sin(tilt)
  const ax = Math.cos(turn)
  const ay = Math.sin(turn)
  // The screen's right and down back to the lens's right and up (the turn and the flip of y are their own
  // inverse), then to the frame: x = -cos(incl) up - sin(incl) forward, y = right, z = sin(incl) up - cos(incl)
  // forward
  const right = ax * axis[0] - ay * axis[1]
  const up = -ay * axis[0] - ax * axis[1]
  const forward = axis[2]
  out[0] = -ci * up - si * forward
  out[1] = right
  out[2] = si * up - ci * forward
  return out
}
