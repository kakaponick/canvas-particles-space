// The Ray Traced lens: the exact path of light past a black hole that does not spin (Schwarzschild). A ray
// keeps to the plane of the camera, the hole and its own direction, so all that bends it is its impact
// parameter b, and how far round the hole it travels is an elliptic integral, written here in Carlson's
// form R_F. The composite shader carries the same sweep in GLSL (traceSweep in composite_lens.ts) and runs it
// for every pixel; this copy runs on the main thread for the ring and the shadow the camera sees.
//
// Lengths are in Schwarzschild radii and u is 1 / the camera's distance. The camera is the scene's own
// (cameraAt): the hole stands as far from it as the frame draws it, and the picture is its perspective, so
// a direction theta from the hole lies F tan(theta) from it on the plane square to the hole's direction, F
// the camera's focal length (gnomonic: the plane of the screen itself, for a hole in the frame's middle).
import { CRITICAL_IMPACT, PHOTON_SPHERE, SHADOW_RADII, grownHorizon, holeTime, horizonTurnRate, turnaroundLift, type World } from './units'
import { carlsonRF } from './quadrature'
import { FULL_TURN, NEAR_DEPTH, meridianLongitude } from './camera_pose'
import type { StepSettings } from './particle_simulation'
import { grownPerPixel } from './shift_light'
import type { ShadowShape } from './kerr_shadow'
import type { SimulationSettings } from './simulation_presets'

// The nearest the camera may stand, outside the photon sphere at 1.5
export const CLOSEST_CAMERA = 2

// The rows of the spinning holes' outlines' texture (kerr_shadow.ts) a shader reads, between its texels: the main
// hole's outline is its first row of texels (the renderer's texSubImage2D at row 0) and the second hole's its second,
// so each row's middle is 0.25 and 0.75, the composite's (shadowEdgeOf of composite_bodies.ts) and the step's and
// the lines' (shadowToward of behind_glsl.ts)
export const OUTLINE_ROWS = [0.25, 0.75] as const

// Radians a ray travels round the hole from the camera until it is off to infinity, for a ray that leaves the
// camera theta from the direction of the hole. Its orbit obeys (du/dphi)^2 = 1/b^2 - u^2 + u^3, whose roots
// u1 < 0 < u2 <= u3 are written so that none of them is the small difference of two large numbers; u2 is the
// closest the ray comes. A ray aimed at the hole closer than the photon sphere is taken just outside it: the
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
    // How far the ray still has to fall, u2 - u, from the orbit's equation at the camera,
    // (u2 - u)(u - u1)(u3 - u) = u^2 (1 - u) cot^2 theta, rather than as a difference: a ray leaving square
    // to the hole is at its closest already, and in float32 on the GPU the difference is lost there
    const cotangent = Math.cos(theta) / Math.sin(theta)
    const left = u * u * (1 - u) * cotangent * cotangent / ((u - u1) * (u2 + gap - u))
    const near = 2 * Math.sqrt(left) * carlsonRF((u - u1) * gap, spread * gap, (gap + left) * spread)
    return away + (inward ? near : -near)
  }
  // Facing away from the hole with b below the photon sphere's: the ray only climbs out, and the integral is
  // smooth enough for four Gauss-Legendre points
  return 0.5 * u * (0.3478548451 * (climb(b, u * 0.0694318442) + climb(b, u * 0.9305681558)) +
    0.6521451549 * (climb(b, u * 0.3300094782) + climb(b, u * 0.6699905218)))
}

// dphi/du of a ray climbing out through 1 / v
function climb (b: number, v: number) {
  return b / Math.sqrt(1 - b * b * v * v * (1 - v))
}

// The shadow's angular radius seen from the camera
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

// The shadow's radius on the picture over the focal length, for a camera at 1 / u: where a static camera
// there sees the photon sphere's rays, sin(angle) = CRITICAL_IMPACT u sqrt(1 - u). Far away it goes over into
// the projection of CRITICAL_IMPACT r_s at the hole's distance, CRITICAL_IMPACT u, and nearer it is smaller,
// by 1.4% 28.9 r_s out (a hole of Size 8% on a 1920 x 1080 frame) and 1.7% at 7.7 r_s (Size 30%)
export function shadowSeen (u: number) {
  return Math.tan(shadowAngle(u))
}

// 1 / the camera's distance from a hole whose Schwarzschild radius the frame draws `rs` pixels long at the
// hole's distance, seen through a focal length of `focal` pixels: the scene's camera, which the lens's is.
// Held outside CLOSEST_CAMERA, where a hole as large as the frame puts it nearer
export function cameraAt (rs: number, focal: number) {
  return Math.min(rs / Math.max(focal, 1e-9), 1 / CLOSEST_CAMERA)
}

// The camera that moves with the growth (F41 of docs/physics_plan.md): the frame's camera round a lone still hole in
// a growing space, its laws held in laws/rays.mjs; the composite's lens takes its sky by comovingSweep's card text
// (composite_lens.ts) and the field's images by comovingSeen's (comovingTan in behind_glsl.ts). In a space growing at g = H r_s / c round a still hole, Kottler's metric f = 1 - u - (g / u)^2
// at 1 / u, McVittie's comoving observer D = 1 / u from the hole moves out at dR / dtau = H D, against the one
// at rest there at H D / (c s), s = sqrt(1 - u); past the growth's own horizon (growthHorizon), where f < 0,
// no one stands at rest and it still moves so. A ray it sees theta from the hole's direction has, over its
// frequency, Kottler's energy E = s + g D cos(theta), angular momentum L = D sin(theta) and radial momentum
// toward the camera g D + s cos(theta), and its path in the hole's measure is Schwarzschild's of b' = L /
// sqrt(E^2 + (g L)^2) (Islam 1983): the path a static camera's ray of b' takes in a space with no growth. That
// ray leaves at the angle whose sine and cosine go as s sin(theta) and g D + s cos(theta): the comoving
// camera's direction carried to the static camera's as an observer's motion carries it, which lies within
// asin(s / (g D)) of the hole's direction once the camera stands past the growth's horizon. E < 0 there for
// a ray seen more than acos(-s / (g D)) from the hole: it reaches the growth's horizon from outside and
// never passes the hole. Returns that static direction's sine and cosine, and E
export function comovingRay (sine: number, cosine: number, u: number, g: number) {
  const s = Math.sqrt(1 - u)
  const away = g / u
  const across = s * sine
  const along = away + s * cosine
  const size = Math.hypot(across, along)
  return { sine: across / size, cosine: along / size, energy: s + away * cosine }
}

// The other way: where the comoving camera sees the ray a static camera there sees at the direction of sine and
// cosine "sine", "cosine" from the hole (sin = b' s u), the ray of E above 0, which passes the hole; null where
// no ray of the comoving camera has that path, past asin(s / (g D)) of the hole's direction once the camera
// stands past the growth's horizon
export function comovingSeen (sine: number, cosine: number, u: number, g: number) {
  const stretch = comovingStretch(sine, cosine, u, g)
  if (!(stretch > 0)) return null
  const s = Math.sqrt(1 - u)
  return { sine: stretch * sine / s, cosine: (stretch * cosine - g / u) / s }
}

// comovingSeen's stretch: the comoving camera's direction is (stretch sine, stretch cosine - g / u) / s; none (0 or
// below, or NaN) where no ray of the comoving camera has that path. Allocates nothing, for comovingShadow, which
// comovingCamera runs some 170 times a frame
function comovingStretch (sine: number, cosine: number, u: number, g: number) {
  const s = Math.sqrt(1 - u)
  const away = g / u
  const root = s * s - away * away * sine * sine
  if (root < 0) return NaN
  return away * cosine + Math.sqrt(root)
}

// 1 / the growth's own horizon round a still hole growing at g: the smaller root of u^2 (1 - u) = g^2, where
// f = 0 farther out than the hole's horizon; 0 at no growth, and none (NaN) from Nariai's growth, 1 /
// CRITICAL_IMPACT, where the two meet at the photon sphere. A shrinking space (g below 0) has it where a growing one
// of |g| does: the metric holds g^2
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

// Radians a ray of the path b' sweeps between 1 / "from" and the growth's horizon at 1 / "horizon", "from" no
// farther in: the integral of du / sqrt(1 / b'^2 - u^2 + u^3), whose root is written as (E / L)^2 ("rest")
// plus g^2 - u^2 (1 - u), which goes to 0 at the horizon as (horizon - u) does. In u = horizon sin(tau) the
// integrand is horizon cos(tau) / sqrt(rest + horizon^2 cos^2(tau) Z), Z = 1 - horizon (1 + sin + sin^2) / (1 +
// sin), smooth while Z stays above 1 - 1.5 horizon; Simpson's rule, halved where it has not settled to 1e-13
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

// Radians the comoving camera's ray at theta from the hole's direction sweeps round the hole from the camera to
// the sky, the growth's horizon, where the ray leaves the space round the hole for the space carried with the
// growth: there its direction by the observers that move with the growth is the one it keeps, and with no
// hole it is the camera's own, pi - theta round (a comoving observer sees space carried with it unbent). A ray
// of E above 0 gets there past the hole, the static camera's sweep of its path (traceSweep) less what that
// path sweeps from the horizon on; one below 0 from outside, the sweep between the camera and the horizon.
// Infinity for a ray that falls in. traceSweep at no growth.
// In a shrinking space (g below 0; F41's remainder, 14.12.2026) the observer moves in at dR / dtau = H R, McVittie's
// metric at a steady H below 0 being Kottler's sliced the other way in time: a ray keeps its E, L and path through the
// turn, so within the growth's horizon the same law with g below 0, a boost toward the hole, every ray's E above 0 and
// its sky at the horizon past the hole. Past the growth's horizon a shrinking space is the past region, where all,
// light too, moves in: no light that passed the hole reaches the camera, whose sky is the past's infinity in its own
// direction, pi - theta round (pastHorizon)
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

// The tan of the shadow's angular radius the comoving camera at 1 / u sees round a still hole growing at g: the
// ray of b' = CRITICAL_IMPACT, which a static camera sees at sin = CRITICAL_IMPACT u s (shadowSeen), carried to
// the comoving camera's sky. Far off it tends to sin = CRITICAL_IMPACT g, the whole sky at Nariai's growth;
// Infinity where it is a hemisphere or more, or there is no hole to stand still in the growth. In a shrinking space
// within the growth's horizon the same law, the boost toward the hole showing it smaller; past that horizon none, 0.
// A camera within the photon sphere (u above 2 / 3), where a shrinking space's heavier hole can stand it, sees the
// static shadow's edge past a quarter turn from the hole, its cosine below 0
export function comovingShadow (u: number, g: number) {
  if (g === 0) return shadowSeen(u)
  if (pastHorizon(u, g)) return 0
  if (Math.abs(g) * CRITICAL_IMPACT >= 1) return Infinity
  const sine = Math.min(CRITICAL_IMPACT * u * Math.sqrt(1 - u), 1)
  const cosine = Math.sqrt(1 - sine * sine)
  const edge = 3 * u > 2 ? -cosine : cosine
  const stretch = comovingStretch(sine, edge, u, g)
  // Within a shrinking space's horizon every static direction has its comoving ray (comovingSeen's stretch is above 0
  // while f is): only rounding on the growth's horizon itself, where the boost toward the hole reaches light's speed
  // and the shadow shrinks to nothing, loses it
  if (!(stretch > 0)) return g < 0 ? 0 : Infinity
  // comovingSeen's sine over its cosine, its s cancelled
  const along = stretch * edge - g / u
  if (along <= 0) return Infinity
  return stretch * sine / along
}

// The comoving camera of a hole whose shadow Black Hole Size draws: the camera at 1 / u0 r_s of the hole with no
// growth (cameraAt) sees the shadow shadowSeen(u0); with the growth g0 its r_s, worked out from that shadow, is
// k of the one Size gives with none, so the camera stands 1 / (k u0) r_s off, as many metres, and the growth is
// k g0 (H D / c, the camera's distance in the growth's light time, stays). Halving k in (0, 1] finds the k at
// which the comoving camera sees the same shadow; a growth past Nariai's sees one larger than the sky, so k
// keeps it under Nariai's, below sin(shadow) / CRITICAL_IMPACT.
// In a shrinking space (g0 below 0; F41's remainder, 14.12.2026) the comoving camera sees the shadow smaller, so Size's
// shadow asks a heavier hole, k above 1, whose own growth k g0 moves the camera, 1 / (k u0) of its r_s off, nearer the
// growth's horizon or the hole's at the k that stands it there, u0^2 (1 - k u0) = g0^2 (H D / c stays, so f there is
// 1 - k u0 - (g0 / u0)^2), and no nearer than CLOSEST_CAMERA, as the static camera stands. Along that way the shadow
// grows to a largest: where the way ends at the growth's horizon (H D / c over sqrt(1 / 3)) the shadow shrinks again to
// nothing there, where the camera's boost toward the hole reaches light's speed; where it ends at the hole's, a camera
// that falls in sees a shadow under a hemisphere even at that horizon. The largest is found by
// golden sections of k, and k halved below it for the shadow Size draws. Where even the largest is smaller (round the
// default hole past Expansion -1.01, 14.12.2026), no hole the camera can stand still beside shows Size's shadow, and
// the camera takes the one that shows it largest, the k of that largest: the picture as near Size's as nature lets it
// be, going over into Size's without a jump, as the static camera held outside CLOSEST_CAMERA draws a hole as large as
// the frame smaller. A camera past that horizon already at k 1 sees no hole (pastHorizon): it keeps k 1, its sky the
// past's infinity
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

// A place carried with the growth (F43's remainder, which F41's camera takes into the frame): McVittie's comoving
// observer round the still hole, which moves from it at dR / dtau = H R by its own clock. By McVittie's cosmic time t,
// whose clock it carries (dtau = s dt, s = sqrt(1 - 1 / R)), dR / dt = g R s, so artanh(s) moves by g t / 2 along its
// world line, a closed form. Returns the 1 / R it stood at "back" r_s / c of that time before it stood at 1 / "now",
// or 1, the horizon, where its line goes back no farther (McVittie's comoving line leaves the hole's horizon at a
// finite t)
// Whether the comoving camera at 1 / u stands past the growth's horizon of a shrinking space (g below 0), f = 1 - u -
// (g / u)^2 at or below 0: the past region, where no one stands at rest and everything, light too, moves in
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
 * still hole of growth `g` than `camera` r_s from it (F41): the step moves its bodies by the far clock (shellPace of
 * units.ts), Kottler's static time counted at the turnaround radius R_t within it, e t_K with e = sqrt(1 - 3 / (2 R_t))
 * the lapse there, and past it the proper time of the free fall that leaves R_t at rest, of Kottler's energy e,
 * e t_K - the integral of sqrt(e^2 - f) / f dR from R_t. McVittie's t is t_K less the integral of g R / (s f) dR
 * (its metric -f dt^2 - 2 g R / s dt dR + dR^2 / s^2 + R^2 dphi^2 has no cross term in t_K), so the far clock is
 * e t + k(R) and its slice t_far = T stands (k(camera) - k(R)) / e later at R than at the camera: the integral from
 * `far` to `camera` of g R / (s f) within R_t and (s^2 - e^2) / (e s (e g R + s sqrt(e^2 - f))) past it, which meet
 * at R_t and hold no 1 / f at the growth's horizon. Along a comoving line dt_far / dt is s / pace, as shellPace has
 * it. 0 with no growth. Summed finely: within R_t in ln(R - R_h), R_h the hole's horizon in the growth
 * (grownHorizon), where g R / (s f) goes as 1 / (R - R_h); past it in ln R. The step's twin is sliceLead of
 * step_mcvittie.ts, eight points a stretch.
 */
export function sliceLead (far: number, camera: number, g: number): number {
  // In a shrinking space the step's far clock is the growing one's with time turned (comoving of step_expansion.ts: its
  // observer comes in to the turnaround radius and rests there), so its slice leads by as much the other way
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

// The comoving camera's ray at theta from the hole's direction (at 1 / u, the growth g above 0) followed back from
// the camera "sweep" radians round the hole: the 1 / R it stands at there and how long before reaching the camera
// its light passed there, by McVittie's time t. Its path is Schwarzschild's of b' (comovingRay), u'' = 1.5 u^2 - u
// in the angle sigma swept back, from the static direction's sine and cosine at the camera, u' = cosine / b'. Its
// time: in McVittie's coordinates (t, R), where Kottler's metric is -f dt^2 - 2 g R / s dt dR + dR^2 / s^2 + R^2
// dphi^2 (∂t its Killing vector, so E and L are Kottler's), dt / dlambda = L^2 / (b'^2 s (E s + g R dR / dlambda)),
// so dt / dsigma = 1 / (u^2 b'^2 s (e s + g u' / u)), e = E / L: finite through the growth's horizon on a ray that
// crosses it outward, and without end where the ray's past meets that horizon from the other side, its sky
// (comovingSweep). RK4 in sigma, no step over 0.002 radians, a fiftieth of the distance's change and a twentieth of
// what is left to the sky. Null for a ray whose sky comes first (within 1e-12 of a radian), { fell: true } for one that
// falls in; "turned" where the light passed its ray's nearest point between the place and the camera, so it left the
// place moving in (comovingLightTime of light_time.ts takes its time so, in closed legs)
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

// Where the camera that moves with the growth (at 1 / u, the growth g above 0) sees a place carried with the growth:
// the image of its light that left it where it stood then, the primary ("other" false: the ray that sweeps psi round
// the hole from the camera to it) or the second (2 pi - psi, the other way round, seen across the hole's centre).
// The place stands at 1 / "now" on McVittie's slice of the camera's own moment (t the same), psi round the hole from
// the camera's direction, on its comoving line (comovingPast); "still" holds it there instead, a place at rest at
// 1 / now. The image is the ray of the camera's sky, theta from the hole, whose light passed where the place's line
// stood when it left: comovingBack's 1 / R at that sweep is comovingPast's at its time. Found on 64 rays of the sky
// read for where the two cross, halved 50 times there and taken where the crossing is a root, not the edge of the
// rays that fall in (one in every place of the laws). Returns theta, which the picture draws F tan(theta) from the
// hole's centre (on the place's side for the primary, across the centre for the second; past a quarter turn behind
// the camera), the 1 / R its light left at and the delay by McVittie's time (the camera's own clock reads s of it),
// or null where no light of the place reaches the camera: none at all where its line, taken back, leaves the hole's
// horizon later than the light would have had to leave (round the default hole at Expansion 128 every place 26 r_s
// off or nearer). No growth: null, the static camera's (step_retarded.ts). In a shrinking space (F41's remainder,
// 14.12.2026) the same law with g below 0: the line taken back moves out, and leaves no horizon; a camera past the
// growth's horizon there sees no place through the hole's rays (pastHorizon): null
export function comovingImage (u: number, g: number, now: number, psi: number, other: boolean, still = false) {
  if (g === 0 || pastHorizon(u, g)) return null
  const sweep = other ? 2 * Math.PI - psi : psi
  const edge = Math.atan(comovingShadow(u, g))
  if (!(edge < 0.5 * Math.PI)) return null
  // The ray's 1 / R over the line's at the ray's time, in its log: above 0 where the ray passes nearer the hole than
  // the line then stood; a ray that falls in first is taken above, one whose past ends first or that left before
  // the place's line began below, and a crossing at any of them is no image
  const miss = (theta: number) => {
    const ray = comovingBack(theta, u, g, sweep)
    if (!ray) return { miss: -1, ray }
    if (ray.fell) return { miss: 1, ray: null }
    const line = still ? now : comovingPast(now, ray.back, g)
    if (line >= 1) return { miss: -1, ray: null }
    return { miss: Math.log(ray.at / line), ray }
  }
  // The rays read: 16 inside the shadow, whose light passes what stands in front of the hole before it falls in, and
  // 48 from its edge to the camera's back, closer together near the edge, where the second images stand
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

// The Einstein ring the camera that moves with the growth sees (at 1 / u, the growth g above 0), in the shadow's
// radii it sees (comovingShadow): the ray whose sky lies straight behind the hole, comovingSweep pi, halved between
// the shadow's edge and a quarter turn as ringAngle halves it. ringRatio at no growth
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

// The Einstein ring in shadow radii for a camera at 1 / u, as ringRatio (comovingRing in a space growing at g),
// worked out again only when u or g changes: a camera that stands still costs nothing. One for each hole a scene
// sees, made with it: a second hole that moves in depth works its ring out again each frame, some 17 microseconds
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

// The Einstein ring a frame's lens draws, in its shadow's radii: what a film reads as "einsteinRadius" and
// measure() as lens.einstein. 0 while there is no shadow
export function einsteinRadius (frame: { einstein: number, horizon: number }) {
  return frame.horizon > 0 ? frame.einstein / frame.horizon : 0
}

// 1 / the camera's distance in Schwarzschild radii with no lens to place it: far enough to be at infinity
export const FAR_CAMERA = 1e-3
// The most a shadow's tan the comoving camera sees is drawn at (comovingShadow: Infinity where it would be a hemisphere
// or more, a camera nearer the hole than Size's): 10 000 focal lengths, off any picture
export const FAR_SHADOW = 1e4

// What the lens from where the camera stands reads of the step's settings (StepSettings of particle_simulation.ts):
// the focal length, the vanishing point and where the second hole shows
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

// The Einstein ring a camera sees, in shadow radii (createRingRatio)
type RingRatioAt = ReturnType<typeof createRingRatio>

// Where the camera stands from each hole and the shadow and the Einstein ring it sees from there, into `out`: the
// main hole's r_s `horizon` / CRITICAL_IMPACT pixels long at the pivot's depth, the second's `companionRadius`, a
// lone hole's camera `lighter` times farther in a growing space (`lensGrowth`)
export function layLensSeen (
  out: LensSeen, settings: LensPlaced, own: LensCamera, composite: PairLensed, holes: HolesShown,
  einsteinRatioAt: RingRatioAt, companionRatioAt: RingRatioAt, horizon: number, companionRadius: number, lighter: number,
  lensGrowth: number, skyOnly: boolean
) {
  const { holeX, holeY, holeScale, companionScale } = holes
  composite.pairLensMain = 0
  composite.pairLensCompanion = 0
  composite.pairNearer = 0
  // Where the camera stands, which the lens, the shadow's outline and the horizon's grid see the hole from:
  // the scene's own (D2 of docs/physics_plan.md, 09.12.2026). The frame draws the field's r_s
  // horizon / CRITICAL_IMPACT pixels long at the pivot's depth and holeScale of that where the hole stands,
  // so the hole is that many focal lengths of r_s away along the camera's axis, and farther by the slant of
  // its direction off the axis. A hole still growing, or grown by a merger, is a lighter or heavier one seen
  // from the same place, and a 3D camera that moves nearer sees it from nearer
  // (none past the growth's horizon of a shrinking space, where the comoving camera sees the sky alone: skyOnly)
  const holeSeen = horizon > 0 && holeScale > 0 && !skyOnly
  const slantX = (holeX - settings.vanishX) / settings.focal
  const slantY = (holeY - settings.vanishY) / settings.focal
  own.lensCamera = 0
  const cameraU = holeSeen ? cameraAt(horizon * holeScale / CRITICAL_IMPACT / Math.sqrt(1 + slantX * slantX + slantY * slantY), settings.focal) : FAR_CAMERA
  // The Einstein ring a camera there sees, in the shadow's radii, and the shadow itself: where a static camera
  // there sees the photon sphere's rays, F tan(asin(CRITICAL_IMPACT u sqrt(1 - u))) on the plane square to the
  // hole's direction, smaller than the projection of CRITICAL_IMPACT r_s by 1.4% at the default hole
  // In a growing space round a lone still hole the camera moves with the growth (F41): it stands as many metres off
  // from the lighter hole whose r_s it works out from Size's shadow (lighter, above), so as many more of its r_s,
  // and sees the shadow and the ring its rays draw (comovingShadow, comovingRing), the shadow Size draws from the
  // pivot's distance
  const seenU = cameraU * lighter
  const einsteinRatio = holeSeen ? einsteinRatioAt(seenU, lensGrowth) : 0
  if (holeSeen) own.lensCamera = 1 / seenU
  const shadowSeenPx = holeSeen ? settings.focal * (lensGrowth !== 0 ? Math.min(comovingShadow(seenU, lensGrowth), FAR_SHADOW) : shadowSeen(cameraU)) : 0
  // The second hole is seen from where it stands, as the main one is: the frame draws its r_s
  // companionRadius / CRITICAL_IMPACT pixels long at the pivot's depth and companionScale of that where it
  // stands, a hole of its own mass at its own distance, the slant of its direction off the camera's axis
  // making it farther than its depth (B1, 10.12.2026). Its outline and its Einstein ring are the rays' from
  // there, as the main hole's are. A ring is no point mass's near a hole: from 28.9 r_s a hole a quarter as
  // heavy beside the default one has a ring 0.468 of the first, not the far field's 0.5. Its shadow is where a
  // static camera there sees it and its ring the ray's, F tan(angle), each on the plane square to its
  // direction, where the composite measures them (seenFromCompanion), so one off the camera's axis is drawn
  // as a perspective camera draws a sphere there (D6, 10.12.2026)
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

// What the frame has seen of each hole that what stands in front of them is measured by (Sights of scene.ts)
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

// What stands in front of the holes and how the nearer one's lens bends the farther's light, as a frame lays it
// into the step's settings and the composite's pair lens: the main hole's shadow `horizon` pixels at the pivot's
// depth, the second's `companionRadius`, the planet's share of the mass `massShare`, each hole's spin and its axis's
// turn on the picture (`spin`, `spinAxis`; `companionSpin`, `companionSpinAxis`)
export function layLensFronts (
  settings: StepSettings, composite: PairLensed, state: SimulationSettings, sights: FrontsSeen, horizon: number,
  companionRadius: number, massShare: number, pivot: number, spin: number, spinAxis: number, companionSpin: number,
  companionSpinAxis: number
) {
  const {
    holeScale, companionScale, holeAway, companionAway, einsteinRatio, bodyRatio, companionShadowPx, companionRingPx,
    holeSeen
  } = sights
  // Two holes at different depths: the nearer one's lens bends the light of the farther, by the share
  // of the way from the camera to the farther that lies behind the nearer (a thin lens's share of what
  // it does to the sky) times Lens Through, and the nearer one's shadow covers the farther one's ring,
  // wholly once they are Hide Depth times their two radii apart in depth
  if (companionRadius > 0 && holeAway > NEAR_DEPTH && companionAway > NEAR_DEPTH) {
    const behind = companionAway - holeAway
    const through = state.companionLensDepth
    composite.pairLensCompanion = behind > 0 ? Math.min(behind / companionAway * through, 1) : 0
    composite.pairLensMain = behind < 0 ? Math.min(-behind / holeAway * through, 1) : 0
    const apart = (horizon + companionRadius) * pivot / settings.focal * state.companionHideDepth
    composite.pairNearer = apart > 0 ? Math.min(Math.max(-behind / apart, -1), 1) : 0
  }
  // What stands nearer the camera than the nearer black hole is in front of the holes: its light comes
  // straight to the camera, neither bent by the lens nor covered by a shadow, and the renderer draws it
  // into layers of its own. Something between two holes is behind the nearer alone. A hole not there or
  // behind the camera has no front
  let frontAway = 0
  if (horizon > 0 && holeAway > NEAR_DEPTH) {
    const nearest = companionRadius > 0 && companionAway > NEAR_DEPTH ? Math.min(holeAway, companionAway) : holeAway
    frontAway = nearest * settings.focal / pivot
  }
  settings.frontAway = frontAway
  // Behind that plane the share seen through the lens grows over Front Depth, in radii of the hole, but
  // what is seen within a shadow is the lens's whole
  settings.frontDepth = frontAway > 0 ? state.threeDFrontDepth * horizon : 0
  settings.holeSeen = frontAway > 0 && holeSeen ? horizon * holeScale : 0
  const secondBefore = frontAway > 0 && companionRadius > 0 && companionAway > NEAR_DEPTH
  settings.companionSeen = secondBefore ? companionRadius * companionScale : 0
  settings.holeFront = frontAway > 0 ? holeAway * settings.focal / pivot : 0
  settings.companionFront = secondBefore ? companionAway * settings.focal / pivot : 0
  // What stands between the two is the nearer hole's alone to bend, as far over the picture as its lens
  // moves things: Front Reach of its Einstein rings, or Bare Reach of its shadow's radii while there is no
  // lens, whichever is wider, and it lets go by Front Let Go times that. The step takes the reach in the
  // nearer hole's shadow's radii, so it is counted by that hole's own ring
  const lensOn = state.lensingEnabled && einsteinRatio > 0
  const bareReach = Math.max(state.threeDFrontReachBare, 0.01)
  const nearerRing = secondBefore && companionAway < holeAway && companionShadowPx > 0 ? companionRingPx / companionShadowPx : bodyRatio
  settings.frontReach = lensOn ? Math.max(state.threeDFrontReach * nearerRing, bareReach) : bareReach
  settings.frontLetGo = state.threeDFrontLetGo
  // Front Curve bends the thin lens's share across Front Depth; a spinning hole's outline is what hides
  // the band behind it
  settings.frontPower = state.threeDFrontCurve
  // Ray Image: matter at any distance from a hole is drawn where the hole's rays show it. It is light bent
  // by the hole, so it comes and goes with the lens, and grows in with it (Lens Formed)
  // A planet lighter than the hole moves the image by its share of the mass, which is the weak field's law
  // beside it, where a planet's matter is seen. The share is one number for both holes, so beside a second
  // hole, whose image is its own mass's, it stays whole
  const imageShare = companionRadius > 0 ? 1 : massShare
  settings.rayImage = frontAway > 0 && lensOn ? state.threeDImage * state.lensingFormed * imageShare : 0
  // Each hole's outline as its matter's images and the band read it (shadowToward of behind_glsl.ts): the row of the
  // outlines' texture it lies in while the hole spins, 0 for a round shadow, and its axis's turn on the picture
  settings.spinShape = frontAway > 0 && spin > 0 ? OUTLINE_ROWS[0] : 0
  settings.spinTurn = spinAxis
  settings.companionSpinShape = secondBefore && companionSpin > 0 ? OUTLINE_ROWS[1] : 0
  settings.companionSpinTurn = companionSpinAxis
}

// The composite's numbers of the main hole's lens a frame lays (layLensTrace): the fields of them it writes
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
  // The shadow where the camera sees it (shadowSeenPx above), on the plane square to the hole's direction
  composite.horizon = shadowSeenPx
  composite.holeProjected = holeSeen ? horizon * holeScale * lighter : 0
  // Both holes' rings, the rays' from where each stands (einsteinRatio and companionRingPx above), grown in by
  // Lens Formed
  const lensShare = state.lensingEnabled ? state.lensingFormed : 0
  // and the main one's by its own mass where a planet lighter than the hole stands there
  composite.einstein = lensShare * shadowSeenPx * bodyRatio
  // The lens follows the rays from the scene's camera (cameraU above), through its focal length: a direction
  // theta from the hole lies F tan(theta) from it on the plane square to the hole's direction
  if (composite.einstein > 0) {
    // The rays are a planet's own mass's (lensU), through the same camera
    composite.traceU = lensU
    composite.traceScale = settings.focal
    // and its sky the growth's horizon, while the camera moves with the growth (comovingSweep, F41)
    composite.traceGrowth = settings.lensGrowth
    composite.traceHorizon = settings.lensGrowth !== 0 ? lensHorizon : 0
  } else {
    composite.traceU = 0
    composite.traceGrowth = 0
    composite.traceHorizon = 0
  }
  return lensShare
}

// The composite's numbers of growing space's stretch of the light at the holes, the spin's bend and the
// Horizon Grid's share a frame lays (layStretch): the fields of them it writes and reads
export interface StretchLaid {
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
  // Growing space stretches its light as the stars' (E9): grownPerPixel's doublings a CSS pixel of the way, here a
  // Schwarzschild radius of the lens's hole, the camera's distance from the hole in CSS pixels (as far as the hole
  // stands on its slant, focal lengths over its scale, the field's measure) over that distance in those radii
  const grown = grownPerPixel(settings.expansion, settings.expansionRedshift, settings.light)
  const holeLine = holeScale > 0 ? settings.focal * Math.sqrt(1 + slantX * slantX + slantY * slantY) / holeScale : 0
  composite.discGrowth = composite.discShare > 0 && composite.traceU > 0 ? grown * composite.traceU * holeLine : 0
  // And the rings, the Horizon Grids, a white hole, a neutron star's surface and a planet, which the composite draws
  // at the holes: the straight line from each hole to the camera, the main one's as above and the second's on its
  // own slant, times grownPerPixel's doublings a CSS pixel; and for the face of a star or a planet in the main
  // hole's stead its radius over that line, both in the hole's Schwarzschild radii (seenU, the neutron star's
  // camera, the comoving camera's lighter hole's while the camera moves with the growth; cameraU else, as a
  // planet's always), by which each place of its face stands nearer or farther than its middle
  composite.stretchMain = grown !== 0 && holeSeen ? grown * holeLine : 0
  composite.stretchCompanion = grown !== 0 && companionHere ? grown * settings.focal * companionSlant / companionScale : 0
  composite.stretchStar = composite.stretchMain !== 0 ? starAt * SHADOW_RADII * seenU : 0
  composite.stretchPlanet = composite.stretchMain !== 0 ? planetAt * SHADOW_RADII * seenU : 0
  // Spin bends the outline of the shadow and the photon ring, and the light itself round the hole
  composite.spin = spin
  composite.spinTilt = spinTilt
  composite.spinAxis = spinAxis
  composite.shadowShape = shadowShape
  // The grid on the horizon: the same camera and scale as the lens, with the lens off too. The horizon's
  // generators turn at Omega_H = a / (2 r+) per M (radii in M), the hole's time running by the world's light
  // (holeTime), Horizon Pace times: 1 the real thing
  composite.horizonGrid = horizon > 0 ? state.gridHorizon : 0
}


// The composite's numbers of the two holes' Horizon Grids and the second hole's lens a frame lays
// (layHorizonGrids): the fields of them it writes and reads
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

// The turns of the two horizons a frame steps on: radians round each one's axis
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

// The two holes' Horizon Grids, their horizons turned on by this frame's dt, and the second hole's lens, laid
// on the composite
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
  // While the camera moves with the growth (F41) the grid is seen from it, as the lens is, each pixel's path the
  // static camera's of the direction comovingStill gives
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
  // The second hole's horizon grid: seen from where it stands (companionU above), about its own spin's
  // axis, or the main grid's while it does not spin, its horizon turning at its own rate by its own time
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
  // Its lens is traced as the main one's (G2): the rays from the scene's camera, which stands 1 / companionU of its
  // r_s away, through the frame's focal length, Lens Formed's share of the bend shown
  composite.companionTraceU = composite.companionEinstein > 0 ? companionU : 0
  composite.companionTraceScale = settings.focal
  composite.companionTraceShare = lensShare
  composite.pairPitch = pairOmega / world.light
}
