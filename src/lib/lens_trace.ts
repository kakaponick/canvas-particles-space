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
import { CRITICAL_IMPACT } from './units'

// The nearest the camera may stand, outside the photon sphere at 1.5
export const CLOSEST_CAMERA = 2

export function carlsonRF (x: number, y: number, z: number) {
  for (let i = 0; i < 7; i++) {
    const sx = Math.sqrt(x)
    const sy = Math.sqrt(y)
    const sz = Math.sqrt(z)
    const l = sx * (sy + sz) + sy * sz
    x = 0.25 * (x + l)
    y = 0.25 * (y + l)
    z = 0.25 * (z + l)
  }
  const a = (x + y + z) / 3
  const dx = 1 - x / a
  const dy = 1 - y / a
  const dz = 1 - z / a
  const e2 = dx * dy - dz * dz
  const e3 = dx * dy * dz
  return (1 + (e2 / 24 - 0.1 - 3 * e3 / 44) * e2 + e3 / 14) / Math.sqrt(a)
}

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

// The camera that moves with the growth (F41 of docs/physics_plan.md; its frame waits, these hold its laws in
// laws/rays.mjs). In a space growing at g = H r_s / c round a still hole, Kottler's metric f = 1 - u - (g / u)^2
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
  const s = Math.sqrt(1 - u)
  const away = g / u
  const root = s * s - away * away * sine * sine
  if (root < 0) return null
  const stretch = away * cosine + Math.sqrt(root)
  if (stretch <= 0) return null
  return { sine: stretch * sine / s, cosine: (stretch * cosine - away) / s }
}

// 1 / the growth's own horizon round a still hole growing at g: the smaller root of u^2 (1 - u) = g^2, where
// f = 0 farther out than the hole's horizon; 0 at no growth, and none (NaN) from Nariai's growth, 1 /
// CRITICAL_IMPACT, where the two meet at the photon sphere
export function growthHorizon (g: number) {
  if (g <= 0) return 0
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
// Infinity for a ray that falls in. traceSweep at no growth
export function comovingSweep (theta: number, u: number, g: number) {
  if (g <= 0) return traceSweep(theta, u)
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
// Infinity where it is a hemisphere or more, or there is no hole to stand still in the growth
export function comovingShadow (u: number, g: number) {
  if (g <= 0) return shadowSeen(u)
  if (g * CRITICAL_IMPACT >= 1) return Infinity
  const sine = CRITICAL_IMPACT * u * Math.sqrt(1 - u)
  const seen = comovingSeen(sine, Math.sqrt(1 - sine * sine), u, g)
  if (!seen || seen.cosine <= 0) return Infinity
  return seen.sine / seen.cosine
}

// The comoving camera of a hole whose shadow Black Hole Size draws: the camera at 1 / u0 r_s of the hole with no
// growth (cameraAt) sees the shadow shadowSeen(u0); with the growth g0 its r_s, worked out from that shadow, is
// k of the one Size gives with none, so the camera stands 1 / (k u0) r_s off, as many metres, and the growth is
// k g0 (H D / c, the camera's distance in the growth's light time, stays). Halving k in (0, 1] finds the k at
// which the comoving camera sees the same shadow; a growth past Nariai's sees one larger than the sky, so k
// keeps it under Nariai's, below sin(shadow) / CRITICAL_IMPACT
export function comovingCamera (u0: number, g0: number) {
  if (g0 <= 0) return { u: u0, g: 0 }
  const target = shadowSeen(u0)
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

// The Einstein ring in shadow radii for a camera at 1 / u, as ringRatio, worked out again only when u
// changes: a camera that stands still costs nothing. One for each hole a scene sees, made with it: a second hole that
// moves in depth works its ring out again each frame, some 17 microseconds
export function createRingRatio () {
  let at = NaN
  let ratio = 1
  return (u: number) => {
    if (u !== at) {
      at = u
      ratio = ringRatio(u)
    }
    return ratio
  }
}

// The Einstein ring a frame's lens draws, in its shadow's radii: what a film reads as "einsteinRadius" and
// measure() as lens.einstein. 0 while there is no shadow
export function einsteinRadius (frame: { einstein: number, horizon: number }) {
  return frame.horizon > 0 ? frame.einstein / frame.horizon : 0
}
