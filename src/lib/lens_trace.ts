// The Ray Traced lens: exact paths of light past a hole that does not spin (Schwarzschild).
// - A ray stays in the plane of the camera, the hole and its direction, so only its impact parameter b bends it; its
//   sweep round the hole is an elliptic integral, in Carlson's R_F.
// - Twin: traceSweep in composite_lens.ts (GLSL, every pixel); this copy runs on the main thread, for the ring and the
//   shadow the camera sees.
// - Lengths are in Schwarzschild radii; u = 1 / the camera's distance.
// - The camera is the scene's (cameraAt), the hole as far from it as the frame draws it, the picture its perspective: a
//   direction theta from the hole lies F tan(theta) from it on the plane square to the hole's direction, F the focal
//   length (gnomonic; the screen's own plane for a hole in mid-frame).
import { CRITICAL_IMPACT, PHOTON_SPHERE, SHADOW_RADII, grownHorizon, holeTime, horizonTurnRate, turnaroundLift, type World } from './units'
import { carlsonRF } from './quadrature'
import { FULL_TURN, NEAR_DEPTH, meridianLongitude } from './camera_pose'
import type { StepSettings } from './particle_simulation'
import { grownPerPixel } from './shift_light'
import type { ShadowShape } from './kerr_shadow'
import type { SimulationSettings } from './simulation_presets'

// The nearest the camera may stand, outside the photon sphere at 1.5
export const CLOSEST_CAMERA = 2

// Row middles of the spinning holes' outlines' texture (kerr_shadow.ts): the main hole's outline is row 0 of texels
// (the renderer's texSubImage2D), the second's row 1. Read by the composite (shadowEdgeOf of composite_bodies.ts) and
// by the step and the lines (shadowToward of behind_glsl.ts)
export const OUTLINE_ROWS = [0.25, 0.75] as const

// Radians a ray leaving the camera theta from the hole's direction sweeps round the hole until it is at infinity.
// (du/dphi)^2 = 1/b^2 - u^2 + u^3; the roots u1 < 0 < u2 <= u3 are written so that none is a small difference of two
// large numbers, u2 the ray's nearest approach. A ray aimed inside the photon sphere is taken just outside it: the
// shadow covers it
export function traceSweep (theta: number, u: number) {
  let b = Math.sin(theta) / (u * Math.sqrt(1 - u))
  const inward = theta < 0.5 * Math.PI
  if (inward) b = Math.max(b, CRITICAL_IMPACT * 1.00001)
  if (b > CRITICAL_IMPACT) {
    const angle = 2 * Math.asin(CRITICAL_IMPACT / b)
    const sixth = Math.sin(angle / 6)
    const u1 = -4 / 3 * Math.sin(Math.PI / 3 - angle / 6) * sixth
    const u2 = 4 / 3 * Math.sin(Math.PI / 3 + angle / 6) * sixth
    const gap = 2 / Math.sqrt(3) * Math.sin(Math.PI / 3 - angle / 3)
    const spread = u2 - u1
    const away = 2 * Math.sqrt(u2) * carlsonRF(-u1 * gap, spread * gap, (gap + u2) * spread)
    // u2 - u from the orbit's equation at the camera, (u2 - u)(u - u1)(u3 - u) = u^2 (1 - u) cot^2 theta, not as a
    // difference: a ray leaving square to the hole is at its closest already, where float32 on the GPU loses the
    // difference
    const cotangent = Math.cos(theta) / Math.sin(theta)
    const left = u * u * (1 - u) * cotangent * cotangent / ((u - u1) * (u2 + gap - u))
    const near = 2 * Math.sqrt(left) * carlsonRF((u - u1) * gap, spread * gap, (gap + left) * spread)
    return away + (inward ? near : -near)
  }
  // Facing away with b below the critical: the ray only climbs out, smooth enough for four Gauss-Legendre points
  return 0.5 * u * (0.3478548451 * (climb(b, u * 0.0694318442) + climb(b, u * 0.9305681558)) +
    0.6521451549 * (climb(b, u * 0.3300094782) + climb(b, u * 0.6699905218)))
}

// dphi/du of a ray climbing out through 1 / v
function climb (b: number, v: number) {
  return b / Math.sqrt(1 - b * b * v * v * (1 - v))
}

export function shadowAngle (u: number) {
  return Math.asin(CRITICAL_IMPACT * u * Math.sqrt(1 - u))
}

// The Einstein ring's angular radius: the inward ray that comes out straight behind the hole
function ringAngle (u: number) {
  let lo = shadowAngle(u)
  let hi = 0.5 * Math.PI
  for (let i = 0; i < 40; i++) {
    const mid = 0.5 * (lo + hi)
    if (traceSweep(mid, u) > Math.PI) lo = mid
    else hi = mid
  }
  return 0.5 * (lo + hi)
}

// The Einstein ring's radius on the picture in the shadow's, for a camera at 1 / u
export function ringRatio (u: number) {
  return Math.tan(ringAngle(u)) / Math.tan(shadowAngle(u))
}

// Shadow radius on the picture over the focal length, static camera at 1 / u: where it sees the photon sphere's rays,
// sin(angle) = CRITICAL_IMPACT u sqrt(1 - u). Far off it tends to the projection of CRITICAL_IMPACT r_s,
// CRITICAL_IMPACT u; nearer it is smaller than that: by 1.4% at 28.9 r_s (Size 8% on a 1920 x 1080 frame), 1.7% at 7.7
// r_s (Size 30%)
export function shadowSeen (u: number) {
  return Math.tan(shadowAngle(u))
}

// 1 / the distance in r_s of the scene's camera, the lens's too, from a hole whose r_s the frame draws `rs` pixels long
// at the hole's distance, focal length `focal` pixels. Held outside CLOSEST_CAMERA: a hole as large as the frame would
// put it nearer
export function cameraAt (rs: number, focal: number) {
  return Math.min(rs / Math.max(focal, 1e-9), 1 / CLOSEST_CAMERA)
}

// The camera that moves with the growth, round a lone still hole in a growing space; laws in laws/rays.mjs. GLSL twins:
// the composite's lens takes its sky by comovingSweep (composite_lens.ts), the field's images by comovingSeen
// (comovingTan in behind_glsl.ts).
// - Growth g = H r_s / c, Kottler's f = 1 - u - (g / u)^2 at 1 / u. McVittie's comoving observer D = 1 / u from the
//   hole moves out at dR / dtau = H D, H D / (c s) against the one at rest there, s = sqrt(1 - u); past the growth's
//   horizon (growthHorizon, f < 0) no one stands at rest and it still moves so.
// - A ray it sees theta from the hole's direction has, over its frequency, Kottler's energy E = s + g D cos(theta),
//   angular momentum L = D sin(theta), radial momentum toward the camera g D + s cos(theta). Its path in the hole's
//   measure is Schwarzschild's of b' = L / sqrt(E^2 + (g L)^2) (Islam 1983): that of a static camera's ray of b' with
//   no growth.
// - That static ray leaves at the angle whose sine and cosine go as s sin(theta) and g D + s cos(theta) (the comoving
//   direction carried over by aberration); past the growth's horizon it lies within asin(s / (g D)) of the hole's
//   direction.
// - E < 0 for a ray seen more than acos(-s / (g D)) from the hole: it reaches the growth's horizon from outside and
//   never passes the hole.
// Returns that static direction's sine and cosine, and E
export function comovingRay (sine: number, cosine: number, u: number, g: number) {
  const s = Math.sqrt(1 - u)
  const away = g / u
  const across = s * sine
  const along = away + s * cosine
  const size = Math.hypot(across, along)
  return { sine: across / size, cosine: along / size, energy: s + away * cosine }
}

// comovingRay the other way: where the comoving camera sees the ray a static camera there sees at "sine", "cosine" from
// the hole (sin = b' s u), the ray of E above 0, which passes the hole. Null where no comoving ray has that path: past
// asin(s / (g D)) of the hole's direction, the camera past the growth's horizon
export function comovingSeen (sine: number, cosine: number, u: number, g: number) {
  const stretch = comovingStretch(sine, cosine, u, g)
  if (!(stretch > 0)) return null
  const s = Math.sqrt(1 - u)
  return { sine: stretch * sine / s, cosine: (stretch * cosine - g / u) / s }
}

// comovingSeen's stretch: the comoving direction is (stretch sine, stretch cosine - g / u) / s. 0, below or NaN: no
// comoving ray has that path. Allocates nothing: comovingCamera runs comovingShadow some 170 times a frame
function comovingStretch (sine: number, cosine: number, u: number, g: number) {
  const s = Math.sqrt(1 - u)
  const away = g / u
  const root = s * s - away * away * sine * sine
  if (root < 0) return NaN
  return away * cosine + Math.sqrt(root)
}

// 1 / the growth's own horizon round a still hole growing at g: the smaller root of u^2 (1 - u) = g^2, f = 0 farther
// out than the hole's horizon. 0 at no growth; NaN from Nariai's growth, 1 / CRITICAL_IMPACT, where the two meet at the
// photon sphere. g below 0 has it where |g| does: the metric holds g^2
export function growthHorizon (growth: number) {
  const g = Math.abs(growth)
  if (g === 0) return 0
  if (g * CRITICAL_IMPACT >= 1) return NaN
  let u = g
  for (let i = 0; i < 60; i++) {
    const step = (u * u * (1 - u) - g * g) / (u * (2 - 3 * u))
    u -= step
    if (Math.abs(step) < 1e-16 * u) break
  }
  return u
}

// Radians a ray of the path b' sweeps between 1 / "from" and the growth's horizon at 1 / "horizon", "from" no farther
// in: the integral of du / sqrt(1 / b'^2 - u^2 + u^3), under the root written as (E / L)^2 ("rest") + g^2 - u^2 (1 -
// u), which goes to 0 at the horizon as (horizon - u) does. With u = horizon sin(tau) the integrand is horizon cos(tau)
// / sqrt(rest + horizon^2 cos^2(tau) Z), Z = 1 - horizon (1 + sin + sin^2) / (1 + sin), smooth while Z stays above 1 -
// 1.5 horizon. Simpson's rule, halved until settled to 1e-13
function horizonLeg (rest: number, horizon: number, from: number) {
  const at = (tau: number) => {
    const sine = Math.sin(tau)
    const cosine = Math.cos(tau)
    const z = 1 - horizon * (1 + sine + sine * sine) / (1 + sine)
    return horizon * cosine / Math.sqrt(rest + horizon * horizon * cosine * cosine * z)
  }
  const simpson = (a: number, b: number, fa: number, fm: number, fb: number, whole: number, depth: number): number => {
    const m = 0.5 * (a + b)
    const left = 0.5 * (a + m)
    const right = 0.5 * (m + b)
    const fl = at(left)
    const fr = at(right)
    const leftArea = (m - a) / 6 * (fa + 4 * fl + fm)
    const rightArea = (b - m) / 6 * (fm + 4 * fr + fb)
    if (depth > 40 || Math.abs(leftArea + rightArea - whole) < 1.5e-12 * (b - a)) return leftArea + rightArea + (leftArea + rightArea - whole) / 15
    return simpson(a, m, fa, fl, fm, leftArea, depth + 1) + simpson(m, b, fm, fr, fb, rightArea, depth + 1)
  }
  const start = Math.asin(Math.min(from / horizon, 1))
  const end = 0.5 * Math.PI
  if (end - start <= 0) return 0
  const fa = at(start)
  const fm = at(0.5 * (start + end))
  const fb = at(end)
  return simpson(start, end, fa, fm, fb, (end - start) / 6 * (fa + 4 * fm + fb), 0)
}

// Radians the comoving camera's ray at theta from the hole's direction sweeps round the hole from the camera to its
// sky, the growth's horizon: there it leaves for the space carried with the growth and keeps its direction as the
// comoving observers see it; with no hole that is the camera's own, pi - theta round (a comoving observer sees that
// space unbent).
// - E above 0: past the hole, the static sweep of its path (traceSweep) less the part from the horizon on. E below 0:
//   from outside, the sweep between camera and horizon. Infinity: the ray falls in. At no growth, traceSweep.
// - Shrinking space (g below 0): the observer moves in at dR / dtau = H R. McVittie's metric at a steady H below 0 is
//   Kottler's sliced the other way in time, so a ray keeps E, L and path through the turn: within the growth's horizon
//   the same law with g below 0, a boost toward the hole, every ray's E above 0 and its sky at the horizon past the
//   hole.
// - Past that horizon of a shrinking space is the past region, where all, light too, moves in: no light that passed the
//   hole reaches the camera, whose sky is the past's infinity in its own direction, pi - theta round (pastHorizon)
export function comovingSweep (theta: number, u: number, g: number) {
  if (g === 0) return traceSweep(theta, u)
  if (pastHorizon(u, g)) return Math.PI - theta
  const ray = comovingRay(Math.sin(theta), Math.cos(theta), u, g)
  const horizon = growthHorizon(g)
  const rest = ray.energy * ray.energy * u * u / (Math.sin(theta) * Math.sin(theta))
  if (ray.energy <= 0) return horizonLeg(rest, horizon, u)
  if (ray.cosine > 0 && ray.sine / (u * Math.sqrt(1 - u)) <= CRITICAL_IMPACT) return Infinity
  return traceSweep(Math.atan2(ray.sine, ray.cosine), u) - horizonLeg(rest, horizon, 0)
}

// tan of the shadow's angular radius the comoving camera at 1 / u sees: the ray of b' = CRITICAL_IMPACT, a static
// camera's sin = CRITICAL_IMPACT u s (shadowSeen), carried to the comoving sky.
// - Far off it tends to sin = CRITICAL_IMPACT g, the whole sky at Nariai's growth. Infinity: a hemisphere or more, or
//   no hole can stand still in the growth.
// - Shrinking space: within the growth's horizon the same law, the boost toward the hole showing it smaller; past that
//   horizon none, 0.
// - Within the photon sphere (u above 2 / 3), where a shrinking space's heavier hole can stand the camera, the static
//   edge lies past a quarter turn from the hole, its cosine below 0
export function comovingShadow (u: number, g: number) {
  if (g === 0) return shadowSeen(u)
  if (pastHorizon(u, g)) return 0
  if (Math.abs(g) * CRITICAL_IMPACT >= 1) return Infinity
  const sine = Math.min(CRITICAL_IMPACT * u * Math.sqrt(1 - u), 1)
  const cosine = Math.sqrt(1 - sine * sine)
  const edge = 3 * u > 2 ? -cosine : cosine
  const stretch = comovingStretch(sine, edge, u, g)
  // Within a shrinking space's horizon comovingSeen's stretch is above 0 while f is: only rounding on that horizon,
  // where the boost toward the hole reaches light's speed and the shadow shrinks to nothing, loses it
  if (!(stretch > 0)) return g < 0 ? 0 : Infinity
  // comovingSeen's sine over its cosine, its s cancelled
  const along = stretch * edge - g / u
  if (along <= 0) return Infinity
  return stretch * sine / along
}

// The comoving camera of the hole whose shadow Black Hole Size draws. With no growth the camera at 1 / u0 (cameraAt)
// sees shadowSeen(u0). With growth g0 the hole's r_s, worked out from that shadow, is k of that one, so the camera
// stands 1 / (k u0) r_s off (as many metres) and the growth is k g0; H D / c, its distance in the growth's light time,
// stays.
// - Growing: k in (0, 1] is halved until the comoving camera sees the same shadow. A growth past Nariai's sees a shadow
//   larger than the sky, so k g0 keeps under it, below sin(shadow) / CRITICAL_IMPACT.
// - Shrinking (g0 below 0): the shadow looks smaller, so Size's asks a heavier hole, k above 1, whose own growth k g0
//   brings the camera nearer the growth's horizon or the hole's, reached at u0^2 (1 - k u0) = g0^2 (f = 1 - k u0 - (g0
//   / u0)^2), and no nearer than CLOSEST_CAMERA, as the static camera stands.
// - Along that way the shadow grows to a largest. Where the way ends at the growth's horizon (H D / c over sqrt(1 / 3))
//   the shadow shrinks again to nothing there, the boost toward the hole reaching light's speed; where it ends at the
//   hole's, a camera that falls in sees a shadow under a hemisphere even at that horizon. Golden sections of k find the
//   largest, and k is halved below it for Size's shadow.
// - Where even the largest is smaller (round the default hole past Expansion -1.01) no hole the camera can stand still
//   beside shows Size's shadow: it takes the largest's k, as near Size's picture as nature allows and going over into
//   it without a jump, as the static camera held outside CLOSEST_CAMERA draws a frame-sized hole smaller.
// - A camera past the growth's horizon already at k 1 sees no hole (pastHorizon): it keeps k 1, its sky the past's
//   infinity
const GOLDEN = 0.5 * (Math.sqrt(5) - 1)

export function comovingCamera (u0: number, g0: number) {
  if (g0 === 0) return { u: u0, g: 0 }
  const target = shadowSeen(u0)
  if (g0 < 0) {
    if (pastHorizon(u0, g0) || comovingShadow(u0, g0) >= target) return { u: u0, g: g0 }
    let a = 1
    let b = Math.min((1 - (g0 * g0) / (u0 * u0)) / u0, 1 / (CLOSEST_CAMERA * u0))
    let c = b - GOLDEN * (b - a)
    let d = a + GOLDEN * (b - a)
    let shadowC = comovingShadow(c * u0, c * g0)
    let shadowD = comovingShadow(d * u0, d * g0)
    for (let i = 0; i < 90; i++) {
      if (shadowC >= shadowD) {
        b = d
        d = c
        shadowD = shadowC
        c = b - GOLDEN * (b - a)
        shadowC = comovingShadow(c * u0, c * g0)
      } else {
        a = c
        c = d
        shadowC = shadowD
        d = a + GOLDEN * (b - a)
        shadowD = comovingShadow(d * u0, d * g0)
      }
    }
    const largest = 0.5 * (a + b)
    if (!(comovingShadow(largest * u0, largest * g0) > target)) return { u: largest * u0, g: largest * g0 }
    let low = 1
    let high = largest
    for (let i = 0; i < 80; i++) {
      const k = 0.5 * (low + high)
      if (comovingShadow(k * u0, k * g0) < target) low = k
      else high = k
    }
    const k = 0.5 * (low + high)
    return { u: k * u0, g: k * g0 }
  }
  if (comovingShadow(u0, g0) <= target) return { u: u0, g: g0 }
  let low = 0
  let high = 1
  for (let i = 0; i < 80; i++) {
    const k = 0.5 * (low + high)
    if (comovingShadow(k * u0, k * g0) > target) high = k
    else low = k
  }
  const k = 0.5 * (low + high)
  return { u: k * u0, g: k * g0 }
}

// pastHorizon: the camera at 1 / u stands past the growth's horizon of a shrinking space (g below 0), f = 1 - u - (g /
// u)^2 at or below 0: the past region, where no one stands at rest and everything, light too, moves in.
// comovingPast (the next one): a place carried with the growth is McVittie's comoving observer round the still hole,
// which moves from it at dR / dtau = H R by its own clock. By McVittie's cosmic time t, whose clock it carries (dtau =
// s dt, s = sqrt(1 - 1 / R)), dR / dt = g R s, so artanh(s) moves by g t / 2 along its world line, a closed form.
// Returns the 1 / R it stood at "back" r_s / c of that time before it stood at 1 / "now", or 1, the horizon, where its
// line goes back no farther (it leaves the hole's horizon at a finite t)
export function pastHorizon (u: number, g: number) {
  return g < 0 && u * u * (1 - u) <= g * g
}

export function comovingPast (now: number, back: number, g: number) {
  const s = Math.tanh(Math.atanh(Math.sqrt(1 - now)) - 0.5 * g * back)
  return s > 0 ? 1 - s * s : 1
}

// Gauss-Legendre's eight points on [-1, 1] and their weights, and the stretches sliceLead's sums are cut in
const SLICE_AT = [-0.9602898565, -0.7966664774, -0.5255324099, -0.1834346425, 0.1834346425, 0.5255324099, 0.7966664774, 0.9602898565]
const SLICE_WEIGHT = [0.1012285363, 0.2223810345, 0.3137066459, 0.3626837834, 0.3626837834, 0.3137066459, 0.2223810345, 0.1012285363]
const SLICE_PANELS = 48

/**
 * How much later by McVittie's time t, in r_s / c, the step's far clock's slice of one moment stands `far` r_s from a
 * still hole of growth `g` than `camera` r_s from it. The step's twin is sliceLead of step_mcvittie.ts, eight points a
 * stretch.
 * - The step moves bodies by the far clock (shellPace of units.ts): within the turnaround radius R_t Kottler's static
 *   time counted at R_t, e t_K with e = sqrt(1 - 3 / (2 R_t)) the lapse there; past it the proper time of the free fall
 *   that leaves R_t at rest, of Kottler's energy e, e t_K - the integral of sqrt(e^2 - f) / f dR from R_t.
 * - McVittie's t is t_K less the integral of g R / (s f) dR (its metric -f dt^2 - 2 g R / s dt dR + dR^2 / s^2 + R^2
 *   dphi^2 has no cross term in t_K), so the far clock is e t + k(R) and its slice t_far = T stands (k(camera) - k(R))
 *   / e later at R than at the camera: the integral from `far` to `camera` of g R / (s f) within R_t and (s^2 - e^2) /
 *   (e s (e g R + s sqrt(e^2 - f))) past it, which meet at R_t and hold no 1 / f at the growth's horizon.
 * - Along a comoving line dt_far / dt is s / pace, as shellPace has it. 0 with no growth.
 * - Summed finely: within R_t in ln(R - R_h), R_h the hole's horizon in the growth (grownHorizon), where g R / (s f)
 *   goes as 1 / (R - R_h); past it in ln R.
 */
export function sliceLead (far: number, camera: number, g: number): number {
  // Shrinking space: the step's far clock is the growing one's with time turned (comoving of step_expansion.ts: its
  // observer comes in to the turnaround radius and rests there), so the slice leads by as much the other way
  if (g < 0) return -sliceLead(far, camera, -g)
  if (!(g > 0)) return 0
  const lift = turnaroundLift(g)
  if (!(lift > 0)) return 0
  const turn = PHOTON_SPHERE + lift
  const e2 = lift / turn
  const e = Math.sqrt(e2)
  const horizon = grownHorizon(g)
  const term = (r: number, within: boolean) => {
    const s2 = 1 - 1 / r
    const s = Math.sqrt(s2)
    const gr = g * r
    const f = s2 - gr * gr
    return within ? gr / (s * f) : (s2 - e2) / (e * s * (e * gr + s * Math.sqrt(Math.max(e2 - f, 0))))
  }
  const summed = (from: number, to: number, at: (z: number) => number, within: boolean) => {
    const width = (to - from) / SLICE_PANELS
    let sum = 0
    for (let i = 0; i < SLICE_PANELS; i++) {
      for (let k = 0; k < 8; k++) {
        const z = from + (i + 0.5) * width + 0.5 * width * SLICE_AT[k]
        const r = at(z)
        sum += SLICE_WEIGHT[k] * term(r, within) * (within ? r - horizon : r)
      }
    }
    return 0.5 * width * sum
  }
  const low = Math.max(Math.min(far, camera), horizon * (1 + 1e-9))
  const high = Math.max(far, camera, low)
  let lead = 0
  if (low < turn) lead += summed(Math.log(low - horizon), Math.log(Math.min(high, turn) - horizon), z => horizon + Math.exp(z), true)
  if (high > turn) lead += summed(Math.log(Math.max(low, turn)), Math.log(high), z => Math.exp(z), false)
  return far < camera ? lead : -lead
}

// The comoving camera's ray at theta from the hole's direction (camera at 1 / u, growth g above 0) followed back
// "sweep" radians round the hole: the 1 / R there and how long before reaching the camera its light passed there, by
// McVittie's time t.
// - Path: Schwarzschild's of b' (comovingRay), u'' = 1.5 u^2 - u in the swept-back angle sigma, from the static
//   direction's sine and cosine at the camera, u' = cosine / b'.
// - Time: in McVittie's coordinates (t, R), Kottler's metric is -f dt^2 - 2 g R / s dt dR + dR^2 / s^2 + R^2 dphi^2 (∂t
//   its Killing vector, so E and L are Kottler's), dt / dlambda = L^2 / (b'^2 s (E s + g R dR / dlambda)), so dt /
//   dsigma = 1 / (u^2 b'^2 s (e s + g u' / u)), e = E / L: finite through the growth's horizon on a ray that crosses it
//   outward, without end where the ray's past meets that horizon from the other side, its sky (comovingSweep).
// - RK4 in sigma, no step over 0.002 radians, a fiftieth's change of the distance, or a twentieth of what is left to
//   the sky.
// - Null where the sky comes first (within 1e-12 of a radian); { fell: true } for a ray that falls in; "turned" where
//   the light passed its ray's nearest point between the place and the camera, so it left the place moving in
//   (comovingLightTime of light_time.ts takes its time so, in closed legs)
export function comovingBack (theta: number, u: number, g: number, sweep: number) {
  const sky = comovingSweep(theta, u, g)
  if (!(sweep < sky)) return null
  const s = Math.sqrt(1 - u)
  const e = (s + g * Math.cos(theta) / u) * u / Math.sin(theta)
  const bb = 1 / (e * e + g * g)
  const ray = comovingRay(Math.sin(theta), Math.cos(theta), u, g)
  const rate = (v: number, dv: number) => {
    const q = Math.sqrt(1 - v)
    return 1 / (v * v * bb * q * (e * q + g * dv / v))
  }
  let v = ray.cosine / Math.sqrt(bb)
  let at = u
  let time = 0
  let swept = 0
  while (swept < sweep) {
    if (at >= 1) return { fell: true, at: 1, back: Infinity, turned: false }
    // At its sky to a float's last digits: a sweep that close to it is the sky's
    if (!(sky - swept > 1e-12)) return null
    const h = Math.min(0.002, 0.02 * at / Math.max(Math.abs(v), 1e-12), 0.05 * (sky - swept), sweep - swept)
    const a1 = 1.5 * at * at - at
    const r1 = rate(at, v)
    const at2 = at + 0.5 * h * v
    const v2 = v + 0.5 * h * a1
    const a2 = 1.5 * at2 * at2 - at2
    const r2 = rate(at2, v2)
    const at3 = at + 0.5 * h * v2
    const v3 = v + 0.5 * h * a2
    const a3 = 1.5 * at3 * at3 - at3
    const r3 = rate(at3, v3)
    const at4 = at + h * v3
    const v4 = v + h * a3
    const a4 = 1.5 * at4 * at4 - at4
    const r4 = rate(at4, v4)
    at += h / 6 * (v + 2 * v2 + 2 * v3 + v4)
    v += h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
    time += h / 6 * (r1 + 2 * r2 + 2 * r3 + r4)
    swept += h
    if (!(at < 1 && time < Infinity)) return { fell: true, at: 1, back: Infinity, turned: false }
  }
  return { fell: false, at, back: time, turned: v < 0 }
}

// Where the comoving camera (at 1 / u) sees a place carried with the growth: the image of the light that left it where
// it then stood, primary ("other" false: the ray sweeping psi round the hole from the camera to it) or second (2 pi -
// psi, the other way round, seen across the hole's centre). The place stands at 1 / "now" on McVittie's slice of the
// camera's moment (same t), psi round the hole from the camera's direction, on its comoving line (comovingPast);
// "still" holds it at rest at 1 / now.
// - The image is the ray of the camera's sky, theta from the hole, whose light passed where the place's line stood when
//   it left: comovingBack's 1 / R at that sweep is comovingPast's at its time. 64 rays are read for where the two
//   cross, halved 50 times there, and kept where the crossing is a root, not the edge of the rays that fall in (one in
//   every place of the laws).
// - Returns theta, drawn F tan(theta) from the hole's centre (the primary on the place's side, the second across the
//   centre; past a quarter turn, behind the camera), the 1 / R its light left at, and the delay by McVittie's time (the
//   camera's own clock reads s of it).
// - Null where no light of the place reaches the camera: none at all where its line, taken back, leaves the hole's
//   horizon later than the light would have had to leave (round the default hole at Expansion 128 every place 26 r_s
//   off or nearer). Null at no growth too: the static camera's is step_retarded.ts.
// - Shrinking space (g below 0): the same law; the line taken back moves out and leaves no horizon. A camera past the
//   growth's horizon there sees no place through the hole's rays (pastHorizon): null
export function comovingImage (u: number, g: number, now: number, psi: number, other: boolean, still = false) {
  if (g === 0 || pastHorizon(u, g)) return null
  const sweep = other ? 2 * Math.PI - psi : psi
  const edge = Math.atan(comovingShadow(u, g))
  if (!(edge < 0.5 * Math.PI)) return null
  // The ray's 1 / R over the line's at the ray's time, in its log: above 0 where the ray passes nearer the hole than
  // the line then stood. A ray that falls in first counts as above; one whose sky comes first, or that left before the
  // line began, as below; a crossing at any of them is no image
  const miss = (theta: number) => {
    const ray = comovingBack(theta, u, g, sweep)
    if (!ray) return { miss: -1, ray }
    if (ray.fell) return { miss: 1, ray: null }
    const line = still ? now : comovingPast(now, ray.back, g)
    if (line >= 1) return { miss: -1, ray: null }
    return { miss: Math.log(ray.at / line), ray }
  }
  // 16 rays inside the shadow, whose light passes what stands in front of the hole before it falls in, and 48 from its
  // edge to straight behind the camera, closer together near the edge, where the second images stand
  const rays = (i: number) => i <= 16 ? edge * i / 16.5 : edge + (Math.PI * (1 - 1e-9) - edge) * ((i - 16) / 48) ** 2
  let low = rays(1)
  let lowMiss = miss(low).miss
  for (let i = 2; i <= 64; i++) {
    const high = rays(i)
    const highMiss = miss(high).miss
    if (lowMiss > 0 !== highMiss > 0) {
      let a = low
      let b = high
      for (let k = 0; k < 50; k++) {
        const middle = 0.5 * (a + b)
        if (miss(middle).miss > 0 === lowMiss > 0) a = middle
        else b = middle
      }
      const theta = 0.5 * (a + b)
      const found = miss(theta)
      if (found.ray && Math.abs(found.miss) < 1e-6) return { theta, at: found.ray.at, delay: found.ray.back }
    }
    low = high
    lowMiss = highMiss
  }
  return null
}

// The Einstein ring of the camera that moves with the growth, in its own shadow's radii (comovingShadow): the ray whose
// sky lies straight behind the hole (comovingSweep = pi), bisected as ringAngle does. ringRatio at no growth
export function comovingRing (u: number, g: number) {
  if (g === 0) return ringRatio(u)
  if (pastHorizon(u, g)) return 0
  const shadow = comovingShadow(u, g)
  if (!(shadow < Infinity)) return 1
  let lo = Math.atan(shadow)
  let hi = 0.5 * Math.PI
  for (let i = 0; i < 40; i++) {
    const mid = 0.5 * (lo + hi)
    if (comovingSweep(mid, u, g) > Math.PI) lo = mid
    else hi = mid
  }
  return Math.tan(0.5 * (lo + hi)) / shadow
}

// comovingRing (ringRatio at no growth), worked out again only when u or g changes: a camera that stands still costs
// nothing. One for each hole a scene sees, made with it: a second hole that moves in depth works its ring out again
// each frame, some 17 microseconds
export function createRingRatio () {
  let at = NaN
  let growth = 0
  let ratio = 1
  return (u: number, g = 0) => {
    if (u !== at || g !== growth) {
      at = u
      growth = g
      ratio = comovingRing(u, g)
    }
    return ratio
  }
}

// The ring in the shadow's radii: a film's "einsteinRadius", measure()'s lens.einstein. 0 with no shadow
export function einsteinRadius (frame: { einstein: number, horizon: number }) {
  return frame.horizon > 0 ? frame.einstein / frame.horizon : 0
}

// 1 / the camera's distance in Schwarzschild radii with no lens to place it: far enough to be at infinity
export const FAR_CAMERA = 1e-3
// Cap on the drawn tan of the comoving shadow (comovingShadow is Infinity for a hemisphere or more, a camera nearer the
// hole than Size's): 10 000 focal lengths, off any picture
export const FAR_SHADOW = 1e4

// What the lens reads of the step's settings (StepSettings of particle_simulation.ts)
export interface LensPlaced {
  focal: number
  vanishX: number
  vanishY: number
  companionX: number
  companionY: number
}

// Where the lens's camera stands from each hole, 1 / u, as the scene's own numbers hand it on (0: no hole seen)
export interface LensCamera {
  lensCamera: number
  lensSecondCamera: number
}

// The composite's share of each hole's lens in the other's light, and which is nearer (CompositeSettings of
// particle_renderer.ts)
export interface PairLensed {
  pairLensMain: number
  pairLensCompanion: number
  pairNearer: number
}

// Where each hole shows on the screen and how much larger than at the pivot's distance (HolesSeen of camera_pose.ts)
export interface HolesShown {
  holeX: number
  holeY: number
  holeScale: number
  companionScale: number
}

// The lens of each hole as the camera sees it from where it stands
export interface LensSeen {
  holeSeen: boolean
  slantX: number
  slantY: number
  cameraU: number
  seenU: number
  einsteinRatio: number
  shadowSeenPx: number
  companionHere: boolean
  companionSlant: number
  companionU: number
  companionShadowPx: number
  companionRingPx: number
}

type RingRatioAt = ReturnType<typeof createRingRatio>

// Writes into `out` where the camera stands from each hole and the shadow and Einstein ring it sees there. `horizon`,
// `companionRadius`: each shadow's radius in pixels at the pivot's depth, CRITICAL_IMPACT r_s. `lighter`: a lone hole's
// r_s in a growing space (`lensGrowth`) over its static camera's (comovingCamera's k), which its camera's u is
// multiplied by
export function layLensSeen (
  out: LensSeen, settings: LensPlaced, own: LensCamera, composite: PairLensed, holes: HolesShown,
  einsteinRatioAt: RingRatioAt, companionRatioAt: RingRatioAt, horizon: number, companionRadius: number, lighter: number,
  lensGrowth: number, skyOnly: boolean
) {
  const { holeX, holeY, holeScale, companionScale } = holes
  composite.pairLensMain = 0
  composite.pairLensCompanion = 0
  composite.pairNearer = 0
  // The scene's own camera, which the lens, the shadow's outline and the horizon's grid see the hole from. The hole's
  // r_s is drawn horizon / CRITICAL_IMPACT * holeScale pixels long, so the hole is focal over that many r_s along the
  // camera's axis, farther by the slant of its direction off the axis. A hole still growing, or grown by a merger, is a
  // lighter or heavier one seen from the same place; a camera that moves nearer sees it from nearer. No hole is seen
  // past the growth's horizon of a shrinking space, where the comoving camera sees the sky alone (skyOnly)
  const holeSeen = horizon > 0 && holeScale > 0 && !skyOnly
  const slantX = (holeX - settings.vanishX) / settings.focal
  const slantY = (holeY - settings.vanishY) / settings.focal
  own.lensCamera = 0
  const cameraU = holeSeen ? cameraAt(horizon * holeScale / CRITICAL_IMPACT / Math.sqrt(1 + slantX * slantX + slantY * slantY), settings.focal) : FAR_CAMERA
  // The ring and the shadow seen from there. In a growing space round a lone still hole the camera moves with the
  // growth: it works the r_s of a lighter hole out from Size's shadow (lighter, above), stands as many metres off, so
  // as many more of those r_s, and sees the shadow and the ring its own rays draw (comovingShadow, comovingRing),
  // Size's shadow from the pivot's distance
  const seenU = cameraU * lighter
  const einsteinRatio = holeSeen ? einsteinRatioAt(seenU, lensGrowth) : 0
  if (holeSeen) own.lensCamera = 1 / seenU
  const shadowSeenPx = holeSeen ? settings.focal * (lensGrowth !== 0 ? Math.min(comovingShadow(seenU, lensGrowth), FAR_SHADOW) : shadowSeen(cameraU)) : 0
  // The second hole is seen from where it stands, as the main one is: its r_s, drawn companionRadius / CRITICAL_IMPACT
  // * companionScale pixels long, puts a hole of its own mass at its own distance, farther than its depth by its slant
  // off the camera's axis. Its outline and Einstein ring are the rays' from there. Near a hole a ring is no point
  // mass's: from 28.9 r_s a hole a quarter as heavy beside the default one has a ring 0.468 of the first, not the far
  // field's 0.5. Shadow and ring, F tan(angle), lie on the plane square to its direction, where the composite measures
  // them (seenFromCompanion), so off the camera's axis it is drawn as a perspective camera draws a sphere there
  const companionHere = companionRadius > 0 && companionScale > 0
  const companionSlantX = (settings.companionX - settings.vanishX) / settings.focal
  const companionSlantY = (settings.companionY - settings.vanishY) / settings.focal
  const companionSlant = Math.sqrt(1 + companionSlantX * companionSlantX + companionSlantY * companionSlantY)
  const companionU = companionHere ? cameraAt(companionRadius * companionScale / CRITICAL_IMPACT / companionSlant, settings.focal) : FAR_CAMERA
  const companionShadowPx = companionHere ? settings.focal * shadowSeen(companionU) : 0
  const companionRingPx = companionHere ? companionShadowPx * companionRatioAt(companionU) : 0
  own.lensSecondCamera = companionHere ? 1 / companionU : 0
  out.holeSeen = holeSeen
  out.slantX = slantX
  out.slantY = slantY
  out.cameraU = cameraU
  out.seenU = seenU
  out.einsteinRatio = einsteinRatio
  out.shadowSeenPx = shadowSeenPx
  out.companionHere = companionHere
  out.companionSlant = companionSlant
  out.companionU = companionU
  out.companionShadowPx = companionShadowPx
  out.companionRingPx = companionRingPx
}

// What that which stands in front of the holes is measured by (Sights of scene.ts)
export interface FrontsSeen {
  holeScale: number
  companionScale: number
  holeAway: number
  companionAway: number
  einsteinRatio: number
  bodyRatio: number
  companionShadowPx: number
  companionRingPx: number
  holeSeen: boolean
}

// Lays what stands in front of the holes into the step's settings, and the nearer lens's bend of the farther's light
// into the composite's pair lens. `horizon`, `companionRadius`: the shadows' radii in pixels at the pivot's depth;
// `massShare`: the planet's share of the mass; `spinAxis`, `companionSpinAxis`: each axis's turn on the picture
export function layLensFronts (
  settings: StepSettings, composite: PairLensed, state: SimulationSettings, sights: FrontsSeen, horizon: number,
  companionRadius: number, massShare: number, pivot: number, spin: number, spinAxis: number, companionSpin: number,
  companionSpinAxis: number
) {
  const {
    holeScale, companionScale, holeAway, companionAway, einsteinRatio, bodyRatio, companionShadowPx, companionRingPx,
    holeSeen
  } = sights
  // Holes at different depths: the nearer's lens bends the farther's light by the share of the way from the camera to
  // the farther that lies behind the nearer (a thin lens's share of what it does to the sky) times Lens Through, and
  // the nearer's shadow covers the farther's ring, wholly once their depths are Hide Depth times their two radii apart
  if (companionRadius > 0 && holeAway > NEAR_DEPTH && companionAway > NEAR_DEPTH) {
    const behind = companionAway - holeAway
    const through = state.companionLensDepth
    composite.pairLensCompanion = behind > 0 ? Math.min(behind / companionAway * through, 1) : 0
    composite.pairLensMain = behind < 0 ? Math.min(-behind / holeAway * through, 1) : 0
    const apart = (horizon + companionRadius) * pivot / settings.focal * state.companionHideDepth
    composite.pairNearer = apart > 0 ? Math.min(Math.max(-behind / apart, -1), 1) : 0
  }
  // What stands nearer the camera than the nearer black hole is in front of the holes: its light comes straight,
  // neither bent nor covered, and the renderer draws it into layers of its own. What is between two holes is behind the
  // nearer alone. A hole not there or behind the camera has no front
  let frontAway = 0
  if (horizon > 0 && holeAway > NEAR_DEPTH) {
    const nearest = companionRadius > 0 && companionAway > NEAR_DEPTH ? Math.min(holeAway, companionAway) : holeAway
    frontAway = nearest * settings.focal / pivot
  }
  settings.frontAway = frontAway
  // Behind that plane the share seen through the lens grows over Front Depth, in hole radii; what is seen within a
  // shadow is wholly the lens's
  settings.frontDepth = frontAway > 0 ? state.threeDFrontDepth * horizon : 0
  settings.holeSeen = frontAway > 0 && holeSeen ? horizon * holeScale : 0
  const secondBefore = frontAway > 0 && companionRadius > 0 && companionAway > NEAR_DEPTH
  settings.companionSeen = secondBefore ? companionRadius * companionScale : 0
  settings.holeFront = frontAway > 0 ? holeAway * settings.focal / pivot : 0
  settings.companionFront = secondBefore ? companionAway * settings.focal / pivot : 0
  // What stands between the two is the nearer hole's alone to bend, as far over the picture as its lens moves things:
  // Front Reach of its Einstein rings or, if wider, Bare Reach of its shadow's radii (that alone with no lens), letting
  // go by Front Let Go times that. The step takes the reach in the nearer hole's shadow's radii, so it is counted by
  // that hole's own ring
  const lensOn = state.lensingEnabled && einsteinRatio > 0
  const bareReach = Math.max(state.threeDFrontReachBare, 0.01)
  const nearerRing = secondBefore && companionAway < holeAway && companionShadowPx > 0 ? companionRingPx / companionShadowPx : bodyRatio
  settings.frontReach = lensOn ? Math.max(state.threeDFrontReach * nearerRing, bareReach) : bareReach
  settings.frontLetGo = state.threeDFrontLetGo
  // Front Curve bends the thin lens's share across Front Depth
  settings.frontPower = state.threeDFrontCurve
  // Ray Image: matter at any distance from a hole is drawn where the hole's rays show it, so it comes, goes and grows
  // in with the lens (Lens Formed). A planet lighter than the hole moves the image by its share of the mass, the weak
  // field's law beside it, where a planet's matter is seen. One share serves both holes, so beside a second hole, whose
  // image is its own mass's, it stays whole
  const imageShare = companionRadius > 0 ? 1 : massShare
  settings.rayImage = frontAway > 0 && lensOn ? state.threeDImage * state.lensingFormed * imageShare : 0
  // Each hole's outline, which its matter's images read and which hides the band behind a spinning hole (shadowToward
  // of behind_glsl.ts): its row of the outlines' texture while it spins, 0 for a round shadow, and its axis's turn on
  // the picture
  settings.spinShape = frontAway > 0 && spin > 0 ? OUTLINE_ROWS[0] : 0
  settings.spinTurn = spinAxis
  settings.companionSpinShape = secondBefore && companionSpin > 0 ? OUTLINE_ROWS[1] : 0
  settings.companionSpinTurn = companionSpinAxis
}

// The composite's fields layLensTrace writes
export interface LensLaid {
  time: number
  holeX: number
  holeY: number
  horizon: number
  holeProjected: number
  einstein: number
  traceU: number
  traceScale: number
  traceGrowth: number
  traceHorizon: number
}

// What layLensTrace reads of where the frame sees the main hole
export interface LensSeen {
  holeX: number
  holeY: number
  holeScale: number
  holeSeen: boolean
  shadowSeenPx: number
  lensU: number
  bodyRatio: number
}

// The main hole's lens a frame draws, laid on the composite; hands back Lens Formed's share of the rings
export function layLensTrace (
  composite: LensLaid, state: SimulationSettings, settings: { focal: number, lensGrowth: number }, sights: LensSeen,
  animationTime: number, horizon: number, lighter: number, lensHorizon: number
): number {
  const { holeX, holeY, holeScale, holeSeen, shadowSeenPx, lensU, bodyRatio } = sights
  composite.time = animationTime
  composite.holeX = holeX
  composite.holeY = holeY
  composite.horizon = shadowSeenPx
  composite.holeProjected = holeSeen ? horizon * holeScale * lighter : 0
  // Lens Formed grows in both holes' rings
  const lensShare = state.lensingEnabled ? state.lensingFormed : 0
  // The main ring is by its own mass where a planet lighter than the hole stands there
  composite.einstein = lensShare * shadowSeenPx * bodyRatio
  if (composite.einstein > 0) {
    // The rays are the scene camera's, for a planet's own mass (lensU)
    composite.traceU = lensU
    composite.traceScale = settings.focal
    // While the camera moves with the growth their sky is the growth's horizon (comovingSweep)
    composite.traceGrowth = settings.lensGrowth
    composite.traceHorizon = settings.lensGrowth !== 0 ? lensHorizon : 0
  } else {
    composite.traceU = 0
    composite.traceGrowth = 0
    composite.traceHorizon = 0
  }
  return lensShare
}

/**
 * Whether a scene of these settings is drawn by Kerr's rays (kerr_glsl.ts, the composite's SPUN_VARIANT): a hole spins,
 * or shows its horizon's grid, which is read back along them. From the settings alone, so every frame of a scene takes
 * one text: a second hole brings its own spin and that of what the two leave, as it does the step's (STEP_SPIN)
 */
export const drawsKerrRays = (state: Pick<SimulationSettings, 'blackHoleSize' | 'blackHoleSpin' | 'companionSize' | 'gridHorizon'>) =>
  state.blackHoleSize > 0 && (state.blackHoleSpin > 0 || state.companionSize > 0 || state.gridHorizon > 0)

// The composite's fields layStretch writes and reads
export interface StretchLaid {
  kerrRays: number
  traceU: number
  discShare: number
  discGrowth: number
  stretchMain: number
  stretchCompanion: number
  stretchStar: number
  stretchPlanet: number
  spin: number
  spinTilt: number
  spinAxis: number
  shadowShape: ShadowShape
  horizonGrid: number
}

// What layStretch reads of where the frame sees the holes
export interface StretchSeen {
  holeScale: number
  companionScale: number
  holeSeen: boolean
  slantX: number
  slantY: number
  seenU: number
  companionHere: boolean
  companionSlant: number
}

// Growing space's stretch of the light at the holes, the spin's bend and the Horizon Grid's share, laid on the
// composite
export function layStretch (
  composite: StretchLaid, state: SimulationSettings,
  settings: { expansion: number, expansionRedshift: number, light: number, focal: number }, sights: StretchSeen,
  shadowShape: ShadowShape, horizon: number, starAt: number, planetAt: number, spin: number, spinTilt: number, spinAxis: number
): void {
  const { holeScale, companionScale, holeSeen, slantX, slantY, seenU, companionHere, companionSlant } = sights
  // Growing space stretches the holes' light as the stars': grownPerPixel's doublings a CSS pixel of the way, here per
  // r_s of the lens's hole, by the camera's distance in CSS pixels (on the hole's slant, focal lengths over its scale,
  // the field's measure) over that distance in r_s
  const grown = grownPerPixel(settings.expansion, settings.expansionRedshift, settings.light)
  const holeLine = holeScale > 0 ? settings.focal * Math.sqrt(1 + slantX * slantX + slantY * slantY) / holeScale : 0
  composite.discGrowth = composite.discShare > 0 && composite.traceU > 0 ? grown * composite.traceU * holeLine : 0
  // Rings, Horizon Grids, a white hole, a neutron star's surface and a planet, which the composite draws at the holes:
  // the straight line from each hole to the camera (the second's on its own slant) times grownPerPixel's doublings a
  // CSS pixel. For the face of a star or a planet in the main hole's stead, its radius over that line, both in r_s, by
  // which each place of the face stands nearer or farther than its middle. The line there is 1 / seenU: for a neutron
  // star while the camera moves with the growth the comoving camera's lighter hole's, else cameraU, as a planet's
  // always
  composite.stretchMain = grown !== 0 && holeSeen ? grown * holeLine : 0
  composite.stretchCompanion = grown !== 0 && companionHere ? grown * settings.focal * companionSlant / companionScale : 0
  composite.stretchStar = composite.stretchMain !== 0 ? starAt * SHADOW_RADII * seenU : 0
  composite.stretchPlanet = composite.stretchMain !== 0 ? planetAt * SHADOW_RADII * seenU : 0
  // Spin bends the outline of the shadow and the photon ring, and the light itself round the hole
  composite.kerrRays = Number(drawsKerrRays(state))
  composite.spin = spin
  composite.spinTilt = spinTilt
  composite.spinAxis = spinAxis
  composite.shadowShape = shadowShape
  // Horizon Grid: the lens's camera and scale, with the lens off too. The horizon's generators turn at Omega_H = a / (2
  // r+) per M (radii in M), the hole's time by the world's light (holeTime), Horizon Pace times (1: the real thing)
  composite.horizonGrid = horizon > 0 ? state.gridHorizon : 0
}


// The composite's fields layHorizonGrids writes and reads
export interface HorizonGridsLaid {
  horizonGrid: number
  horizonGrowth: number
  horizonGridU: number
  horizonGridScale: number
  horizonTilt: number
  horizonAxis: number
  horizonTurn: number
  horizonRate: number
  companionX: number
  companionY: number
  companionRadius: number
  companionProjected: number
  companionGridScale: number
  companionGridU: number
  companionGridRate: number
  companionGridSpin: number
  companionGridTilt: number
  companionGridAxis: number
  companionGridTurn: number
  companionEinstein: number
  companionSpin: number
  companionSpinAxis: number
  companionSpinTilt: number
  companionTraceU: number
  companionTraceScale: number
  companionTraceShare: number
  pairPitch: number
}

// Radians each horizon has turned round its axis; a frame steps them on
export interface HorizonTurns {
  horizonTurned: number
  companionTurned: number
}

// What layHorizonGrids reads of how the camera sees the holes' spins
export interface HorizonCamera {
  spin: number
  seenRight: number
  seenUp: number
  seenToward: number
  companionSpin: number
  companionSpinTilt: number
  companionSpinAxis: number
  axisRight: number
  axisUp: number
  axisToward: number
  horizonAxis: number
  cameraLongitude: number
}

// What layHorizonGrids reads of where the frame sees the holes
export interface HorizonSeen {
  cameraU: number
  seenU: number
  companionScale: number
  companionHere: boolean
  companionU: number
  companionShadowPx: number
  companionRingPx: number
}

// Lays both Horizon Grids and the second hole's lens; turns the horizons in `own` on by dt
export function layHorizonGrids (
  composite: HorizonGridsLaid, own: HorizonTurns, state: SimulationSettings,
  settings: { focal: number, lensGrowth: number, companionX: number, companionY: number }, camera: HorizonCamera,
  sights: HorizonSeen, world: World, pose: ArrayLike<number>, dt: number, reducedMotion: boolean, horizon: number,
  companionRadius: number, lensShare: number, pairOmega: number
): void {
  const {
    spin, seenRight, seenUp, seenToward, companionSpin, companionSpinTilt, companionSpinAxis, axisRight, axisUp, axisToward,
    horizonAxis, cameraLongitude
  } = camera
  const { cameraU, seenU, companionScale, companionHere, companionU, companionShadowPx, companionRingPx } = sights
  const horizonRate = horizonTurnRate(spin)
  const horizonPace = reducedMotion ? 0 : state.gridHorizonPace
  own.horizonTurned = (own.horizonTurned + horizonRate * holeTime(world, horizon) * horizonPace * dt) % (2 * Math.PI)
  // While the camera moves with the growth the grid is seen from it, as the lens is, each pixel's path the static
  // camera's in the direction comovingStill gives
  composite.horizonGrowth = composite.horizonGrid > 0 ? settings.lensGrowth : 0
  if (composite.horizonGrid > 0) {
    composite.horizonGridU = settings.lensGrowth !== 0 ? seenU : cameraU
    composite.horizonGridScale = settings.focal
    composite.horizonTilt = Math.atan2(Math.sqrt(axisRight * axisRight + axisUp * axisUp), axisToward)
    composite.horizonAxis = horizonAxis
    composite.horizonTurn = cameraLongitude - own.horizonTurned
    composite.horizonRate = horizonRate
  }
  composite.companionX = settings.companionX
  composite.companionY = settings.companionY
  composite.companionRadius = companionShadowPx
  composite.companionProjected = companionHere ? companionRadius * companionScale : 0
  // The second hole's grid: seen from where it stands (companionU above), about its own spin's axis (the main grid's
  // while it does not spin), turning at its own rate by its own time
  const companionRate = horizonTurnRate(companionSpin)
  own.companionTurned = (own.companionTurned + companionRate * holeTime(world, companionRadius) * horizonPace * dt) % FULL_TURN
  if (composite.horizonGrid > 0 && composite.companionRadius > 0) {
    composite.companionGridScale = settings.focal
    composite.companionGridU = companionU
    composite.companionGridRate = companionRate
    composite.companionGridSpin = companionSpin
    if (companionSpin > 0) {
      const length = Math.sqrt(seenRight * seenRight + seenUp * seenUp + seenToward * seenToward)
      composite.companionGridTilt = companionSpinTilt
      composite.companionGridAxis = companionSpinAxis
      composite.companionGridTurn = meridianLongitude(pose, seenRight / length, seenUp / length, seenToward / length, companionSpinAxis) - own.companionTurned
    } else {
      composite.companionGridTilt = composite.horizonTilt
      composite.companionGridAxis = horizonAxis
      composite.companionGridTurn = cameraLongitude
    }
  }
  composite.companionEinstein = lensShare * companionRingPx
  composite.companionSpin = companionSpin
  composite.companionSpinAxis = companionSpinAxis
  composite.companionSpinTilt = companionSpinTilt
  // The second hole's lens is traced as the main one's: rays from the scene's camera, 1 / companionU of its r_s away,
  // through the frame's focal length, Lens Formed's share of the bend shown
  composite.companionTraceU = composite.companionEinstein > 0 ? companionU : 0
  composite.companionTraceScale = settings.focal
  composite.companionTraceShare = lensShare
  composite.pairPitch = pairOmega / world.light
}
