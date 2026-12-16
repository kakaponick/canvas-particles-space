// How long the light of each image of a point near a black hole takes to reach the camera, along its own ray.
//
// A point at the areal radius r = 1 / u from a hole that does not spin is seen by the rays of Ray Image
// (ray_image.ts): each image a null geodesic of the impact parameter b, the primary sweeping psi round the
// hole to the point and the second 2 pi - psi, on to a camera D from the hole and past it, sweep + leg(b) in
// all (cameraLeg, behind_glsl.ts). Its light left the point the Schwarzschild coordinate time T before it
// arrives, T the integral of dt = dr / ((1 - 1 / r) sqrt(1 - b^2 (1 - 1 / r) / r^2)) along the ray: the
// time of the scene's clock far from the hole, which a camera at rest in the well reads slower by one factor
// for every image, so each image's T against another's is the delay between them. r_s is 1, c is 1.
//
// T to a camera at D is the time from the point out to infinity less the time from the camera out to
// infinity along the same ray, both made finite by taking off R + ln R at the far end R, the time a radial
// ray takes out to R from far down: T = farTime(u, sweep + leg) - farTime(1 / D). The second is the camera's
// own leg, outward all the way (legTime in LIGHT_TIME_GLSL); the first is the time a far camera's ray of that
// sweep takes from the point, which the table holds over a closed form,
//   form = -r c + ln 2 - ln(r (1 + c)) - ln(1 - u),
// c the cosine of the angle the light leaves the point at from its radius as the observer at rest there sees
// it, +-sqrt(1 - b^2 u^2 (1 - u)), above 0 while the light leaves outward (the point before the ray's
// nearest point, seen from the camera) and below it inward: the straight line's time along c, the weak
// field's delay ln(...) and the climb out of the well, exact for a radial ray and, for a far point on any ray,
// the thin lens's. So the table holds what the bend adds: 0 on the radial ray, 0 to 4.0 r_s / c within half a
// turn, and past it the time a ray winds round the photon sphere, b_c a radian there (dt / dphi = 1 / (b
// u^2 (1 - u)) at u = 2 / 3), up to 16 r_s / c at two and a half half turns. It needs no far edge and no
// unit: one table for every hole, each in its own r_s / c.
//
// c itself stands in the table beside it. Worked out from b, c has a square root that vanishes where the
// point is its ray's nearest point, and b the step solves off Ray Image's table, a few ten-thousandths off,
// moves r c there by up to 0.5 r_s / c 20 r_s out; c read between the table's points, off by its curve, moves
// r c by 0.09 r_s / c 200 r_s out. So the card takes c from the table while it is under 0.3, from b over
// 0.6, and between the two goes from one to the other (imageTime): every image a frame shows from the
// default camera within 0.010 r_s / c of the far time with b a ten-thousandth off, 0.015 with b four off. Its
// sign is the table's: no image's caller needs to know which way its light leaves.
//
// The time out to infinity from a point on the ray's way out, F(u), is the integral of (dt / dr - 1 - 1 / r)
// dr from r on, less r + ln r; written with no difference of near numbers its integrand in u is
//   (1 + (1 - u^2)(1 - u) b^2 / (1 + S)) / ((1 - u) S),  S = sqrt(1 - b^2 u^2 (1 - u)),
// finite at u = 0. From a point the light leaves inward it is 2 F(u_p) - F(u), u_p the ray's nearest point.
// S vanishes at u_p as a square root, and nearly twice over where the ray winds by the photon sphere, so the
// sum runs in y, u = u_p - (u3 - u_p) sinh^2 y (u_p <= u3 the cubic's roots), where the integrand is smooth
// all the way; a ray that falls in has no nearest point and is summed in u = p + q sinh y about the cubic's
// complex roots p +- i q, and past u 0.9 in -ln(1 - u), where the climb out of the well is.
//
// Checked against light followed directly from the default camera, 28.9 r_s off (lightTimeTo in
// scripts/laws/direct.mjs): the time to 1e-7 r_s / c at both images of every place of the law, from 2 r_s to
// the field's far end; and the card's reading of the table, with b off Ray Image's table, so near the time
// followed directly that no image of a field particle at Base Speed 0.044 c, falling from rest or on a
// circle, is drawn more than 0.034 px off for it, where half a pixel is the law's (scripts/laws/rays.mjs).
//
// Lengths here are in Schwarzschild radii, times in r_s / c.
import { raySweep, rayImpact } from './ray_image'
import { CRITICAL_IMPACT, THORNE_SPIN } from './units'
import { STEP_ALL, gatedText } from './step_gates'
import { GAUSS_8_AT as GAUSS_AT, GAUSS_8_WEIGHT as GAUSS_WEIGHT } from './quadrature'

// The table's rows, of sqrt(r_s / r) from 0 to 1: the bend's time changes slowly down them, and 32 read as
// 128 do, to 0.0006 r_s / c
export const LIGHT_TIME_ROWS = 32
// Its columns, of the far camera's sweep from 0 to LIGHT_TIME_SWEEP: 64 read the time 0.019 r_s / c off at
// 1000 r_s, 128 0.005
export const LIGHT_TIME_COLUMNS = 128
// Numbers a point: the time over the closed form and the cosine c; in the still hole's rows the radial and the drag
// integrals of the spin's part in the ray's plane (tiltSums), and in the spin's blocks below the ray's lambda times u,
// lambda / r, the sine of the angle the ray leaves the point at in flat space, which goes evenly across the rows of
// sqrt(u) where lambda itself, near r sin(sweep) far off, does not: read between rows 106 and 60 r_s off, lambda put
// a point 25 r_s off 0.16 r_s / c from its time (the blocks' fourth number left empty, a texel holding four)
export const LIGHT_TIME_CHANNELS = 4
// The spins round which the table holds Kerr's time (F45), a block of LIGHT_TIME_ROWS rows each below the still
// hole's: chi cos i of the ray's plane from -THORNE_SPIN to THORNE_SPIN, at THORNE_SPIN sin(pi x / 2) for x evenly
// from -1 to 1, closer toward the ends, where the photon's orbit moves fastest with the spin; the middle one is 0
export const KERR_TIME_SPINS = 9
export const kerrTimeSpin = (block: number) => THORNE_SPIN * Math.sin(0.5 * Math.PI * (2 * block / (KERR_TIME_SPINS - 1) - 1))
// The texture's rows: the still hole's, then a block a spin
export const LIGHT_TIME_HEIGHT = LIGHT_TIME_ROWS * (1 + KERR_TIME_SPINS)
// The farthest sweep the table holds, two and a half half turns: the second image of a point in front of the
// hole from a camera 3 r_s off. Past it a ray winds on the photon sphere, b_c a radian
export const LIGHT_TIME_SWEEP = 2.5 * Math.PI

// The stretches each sum is cut in: eight hold the time to 1e-10 r_s / c, twelve to 1e-13
const PANELS = 12
// Where the sum of a falling ray turns to -ln(1 - u)
const DEEP = 0.9

function summed (f: (x: number) => number, from: number, to: number) {
  if (!(to > from)) return 0
  const width = (to - from) / PANELS
  let sum = 0
  for (let i = 0; i < PANELS; i++) {
    const middle = from + (i + 0.5) * width
    for (let k = 0; k < 8; k++) sum += GAUSS_WEIGHT[k] * f(middle + 0.5 * width * GAUSS_AT[k])
  }
  return 0.5 * width * sum
}

// The roots of u^3 - u^2 + 1 / b^2, into `out`: above b_c three real, u1 < 0 < u2 <= u3 (u2 the ray's
// nearest point), and 1; below it u1, the pair p +- i q, and 0
function lightRoots (b: number, out: Float64Array) {
  if (b > CRITICAL_IMPACT) {
    // As raySweep (ray_image.ts) writes them
    const angle = 2 * Math.asin(CRITICAL_IMPACT / b)
    const sixth = Math.sin(angle / 6)
    out[0] = -4 / 3 * Math.sin(Math.PI / 3 - angle / 6) * sixth
    out[1] = 4 / 3 * Math.sin(Math.PI / 3 + angle / 6) * sixth
    out[2] = 1 - out[0] - out[1]
    out[3] = 1
    return out
  }
  // Cardano's one real root of x^3 - x / 3 + (1 / b^2 - 2 / 27), u = x + 1 / 3, and the quadratic left
  const q = 1 / (b * b) - 2 / 27
  const root = Math.sqrt(Math.max(q * q / 4 - 1 / 729, 0))
  const u1 = Math.cbrt(-q / 2 + root) + Math.cbrt(-q / 2 - root) + 1 / 3
  out[0] = u1
  out[1] = (1 - u1) / 2
  out[2] = Math.sqrt(Math.max(-1 / (b * b * u1) - out[1] * out[1], 0))
  out[3] = 0
  return out
}

const roots = new Float64Array(4)

/**
 * The time from a point at 1 / `u` out to infinity along the ray of the impact parameter `b`, on its way
 * out all the way, less r + ln r of the far end (F(u) above): Schwarzschild's coordinate time, r_s / c.
 */
export function outTime (u: number, b: number) {
  lightRoots(b, roots)
  const u1 = roots[0]
  const bb = b * b
  const rise = (v: number) => Math.sqrt(Math.max(1 - bb * v * v * (1 - v), 0))
  const lifted = (v: number) => 1 + (1 - v * v) * (1 - v) * bb / (1 + rise(v))
  let sum = 0
  if (roots[3] === 0) {
    const p = roots[1]
    const q = roots[2]
    const yOf = (v: number) => Math.asinh((v - p) / q)
    sum = summed(y => {
      const v = p + q * Math.sinh(y)
      return lifted(v) / ((1 - v) * b * Math.sqrt(v - u1))
    }, yOf(0), yOf(Math.min(u, DEEP)))
    if (u > DEEP) sum += summed(z => { const v = 1 - Math.exp(-z); return lifted(v) / rise(v) }, -Math.log(1 - DEEP), -Math.log(1 - u))
  } else {
    const near = roots[1]
    const gap = roots[2] - near
    const yOf = (v: number) => Math.asinh(Math.sqrt(Math.max(near - v, 0) / gap))
    sum = summed(y => {
      const v = near - gap * Math.sinh(y) ** 2
      return 2 * lifted(v) / ((1 - v) * b * Math.sqrt(v - u1))
    }, yOf(u), yOf(0))
  }
  return -1 / u + Math.log(u) + sum
}

/**
 * The cosine of the angle from its radius at which the light of the ray of the impact parameter `b` leaves
 * the point at 1 / `u`, as the observer at rest there sees it, when a far camera receives it having swept
 * `sweep` round the hole: above 0 outward, before the ray's nearest point as the camera's side sees it (a ray
 * that falls in has none), below 0 inward past it.
 */
export function leavingCosine (u: number, sweep: number, b: number) {
  const size = Math.sqrt(Math.max(1 - b * b * u * u * (1 - u), 0))
  if (b <= CRITICAL_IMPACT) return size
  return sweep <= raySweep(lightRoots(b, roots)[1], b, false) ? size : -size
}

/**
 * The time the light of the ray of the impact parameter `b` takes from the point at 1 / `u` to infinity, less
 * R + ln R at the far end R, leaving the point at the cosine `cosine` from its radius (leavingCosine).
 */
export function farLightTime (u: number, b: number, cosine: number) {
  if (cosine >= 0) return outTime(u, b)
  return 2 * outTime(lightRoots(b, roots)[1], b) - outTime(u, b)
}

/**
 * The closed form the table holds the far camera's time over, for light leaving the point at 1 / `u` at the
 * cosine `cosine` from its radius on the ray of the impact parameter `b`: the straight line's time with the
 * weak field's delay and the climb out of the well, -r c + ln 2 - ln(r (1 + c)) - ln(1 - u). Where c is
 * near -1, 1 + c is written b^2 u^2 (1 - u) / (1 - c), with no difference of near numbers.
 */
export function lightTimeForm (u: number, b: number, cosine: number) {
  const r = 1 / u
  const lifted = cosine > -0.5 ? 1 + cosine : b * b * u * u * (1 - u) / (1 - cosine)
  return -r * cosine + Math.LN2 - Math.log(r * lifted) - Math.log(1 - u)
}

/**
 * The time light takes from a point at 1 / `u` to a camera `camera` from the hole along the ray of a far
 * camera that sweeps `swept` round the hole to the point and on past the camera (the image's sweep and the
 * camera's leg together), in r_s / c: the law the table is made of, which LIGHT_TIME_GLSL reads.
 */
export function imageLightTime (u: number, swept: number, camera: number) {
  const b = rayImpact(u, swept)
  return farLightTime(u, b, leavingCosine(u, swept, b)) - outTime(1 / camera, b)
}

// The camera that moves with the growth (F41 of docs/physics_plan.md; comovingBack of lens_trace.ts): round a
// still hole growing at g = H r_s / c the light of an image runs Schwarzschild's path of b' (Islam 1983), and its
// time by McVittie's clock t, the clock a place carried with the growth carries, is along the light's way
// dt / dR = 1 / (s S (e s +- g R S)), + where it moves out and - where it moves in, s = sqrt(1 - 1 / R), S =
// sqrt(1 - b'^2 u^2 (1 - u)) and e = E / sqrt(E^2 + (g L)^2) = sqrt(1 - (g b')^2) for the light of Kottler's
// energy E above 0, the rays that pass the hole (comovingSeen). Since (e s u - g S)(e s u + g S) = u^2 f, f = s^2 -
// (g / u)^2, the integrand is (e / (u^2 f S) -+ g / (u^3 s f)), Kottler's time less McVittie's shift along the
// radius; and e times it is Schwarzschild's, 1 / (u^2 s^2 S), -+ g / (u^2 s^2 (e s u +- g S)), whose second term
// has no 1 / S where the ray turns and stays finite through the growth's horizon. So the image's time is
//   t = (T - sum over its legs out of K+ + sum over its legs in of K-) / e,  K+- = integral of g du / (u^2 s^2 (e s u +- g S)),
// T Schwarzschild's time along the path (imageTime, the table's), and K in z = ln(u / (1 - u)), where it is g dz
// / (u (e s u +- g S)), smooth from far off to the horizon. Light moves in only within the growth's horizon (f > 0),
// where e s u - g S stays above 0; a path of g b' at or past 1 carries no light of the camera's, and none of its rays
// from a place past that horizon moves in. These sum each leg finely (`summed`), LIGHT_TIME_GLSL at eight points

// K of one leg, from 1 / `low` to 1 / `high` (low below high), `way` 1 out and -1 in; a leg that ends at its
// ray's nearest point (`turning`), where S goes to 0 as a square root, in z = z_high - span w^2
function mcVittieLeg (low: number, high: number, b: number, e: number, g: number, way: number, turning: boolean) {
  const term = (z: number) => {
    const u = 1 / (1 + Math.exp(-z))
    const rise = Math.sqrt(Math.max(1 - b * b * u * u * (1 - u), 0))
    return g / (u * (e * Math.sqrt(1 - u) * u + way * g * rise))
  }
  const zl = Math.log(low / (1 - low))
  const zh = Math.log(high / (1 - high))
  const span = zh - zl
  if (turning) return summed(w => 2 * span * w * term(zh - span * w * w), 0, 1)
  return summed(term, zl, zh)
}

/**
 * The time by McVittie's clock the light of an image takes from a point at 1 / `u` to the camera that moves with
 * the growth `camera` r_s from the hole, round a still hole growing at `g`, along Schwarzschild's path of the impact
 * parameter `b` (b'), the light leaving the point `inward` (it passes the ray's nearest point on its way) or out;
 * NaN where no light of that camera runs so: g b at or past 1, or light moving in from past the growth's horizon.
 * In r_s / c. Schwarzschild's time at no growth. In a shrinking space (g below 0; F41's remainder, 14.12.2026) the same
 * law with time turned: McVittie's metric holds H with its sign, every leg's K changes sign with it, and past the
 * growth's horizon, the past region, light moves only in, so none leaves a place there moving out
 */
export function comovingLightTime (u: number, b: number, camera: number, g: number, inward: boolean) {
  const at = 1 / camera
  const schwarzschild = (inward && b > CRITICAL_IMPACT ? farLightTime(u, b, -1) : outTime(u, b)) - outTime(at, b)
  if (g === 0) return schwarzschild
  if (!(Math.abs(g) * b < 1)) return NaN
  const e = Math.sqrt(1 - g * g * b * b)
  const inside = u * u * (1 - u) > g * g
  if (!inward || b <= CRITICAL_IMPACT) return g < 0 && !inside ? NaN : (schwarzschild - mcVittieLeg(at, u, b, e, g, 1, false)) / e
  if (g > 0 && !inside) return NaN
  const near = lightRoots(b, roots)[1]
  return (schwarzschild + mcVittieLeg(u, near, b, e, g, -1, true) - mcVittieLeg(at, near, b, e, g, 1, true)) / e
}

// Round a spinning hole (F45 of docs/physics_plan.md) the light of an image runs Kerr's null geodesic, in Mino time
// with E = 1 dt / dgamma = (r^2 + a^2)(r^2 + a^2 - a lambda) / Delta + a (lambda - a sin^2 theta), dr / dgamma =
// +-sqrt(R), R = (r^2 + a^2 - a lambda)^2 - Delta (eta + (lambda - a)^2), Delta = r^2 - r + a^2, in r_s (a = chi / 2).
// The table holds it for the ray in its own plane taken as the equator of the spin chi cos i, i that plane's tilt from
// the hole's equator, the ray's angular momentum toward the spin's pole when chi cos i is above 0: there eta = 0,
// sin theta = 1, and in u = 1 / r, R = r^4 U with
//   U = 1 - (lambda^2 - a^2) u^2 + (lambda - a)^2 u^3,
// a cubic of Schwarzschild's shape: in w = u / beta, beta = (lambda + a) / (lambda - a), it is (lambda - a)^2 beta^3
// (w^3 - w^2 + 1 / b'^2), b'^2 = beta^3 (lambda - a)^2, whose roots lightRoots writes. Then dt / dr = N / sqrt(U),
// N - 1 - u = u^2 (1 - a lambda u) / (1 - u + a^2 u^2), so the time out to infinity, less r + ln r at the far end as
// outTime's, sums
//   ((1 - a lambda u) / (1 - u + a^2 u^2) + (1 + u)((lambda^2 - a^2) - (lambda - a)^2 u) / (1 + sqrt(U))) / sqrt(U) du
// with no difference of near numbers, and the sweep round the hole dphi / du = (lambda (1 - u) + a u) / ((1 - u + a^2
// u^2) sqrt(U)); at a = 0 both are Schwarzschild's. Each is summed in outTime's substitutions about the cubic's roots.
// The ray of a table's point is Kerr's own through the place: of the far camera's sweep the column says, found by
// halving along the ray's family at that radius (kerrThrough); the image's camera leg is Kerr's of that ray too
// (kerrImageTime).
// A simplification, taken by F45 on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a
// decision is taken as recommended), 13.12.2026. What it leaves out: a ray off the hole's equator as Kerr has it,
// its Carter's eta, the a^2 cos^2 theta of dt / dgamma along its swing in theta and its plane's own turn about the
// spin's axis, the ray taken in its plane as in the equator of the spin chi cos i (which keeps a lambda, the
// dragging's first order, whole, and of a^2 only chi^2 cos^2 i), all of which the spin's part in the plane adds back
// at its first order in a^2 sin^2 i since 14.12.2026 (kerrTiltTime below, its own three facts over it); and the ray
// of F40's pixel (kerrLeaving's lambda and eta), which the delay's solve does not have, the image's pixel being drawn
// after it: Kerr's own ray through the place stands in, nature's own image of it in that equator; the spin read
// between nine blocks. Where it stops holding: a place within the table's last rows (1 to 1.07 r_s), where the spin's
// well departs from the form's. Measured (14.12.2026, the law "Round a spinning hole each image's light takes its time
// along Kerr's ray"): in the equator it holds Kerr's time to 1e-6 r_s / c in doubles, the card adding some 0.001;
// off it the blocks alone left a pixel's ray 1.1 shadows out that passes over the pole (its plane tilted 90 degrees,
// chi cos i 0) 0.030 r_s / c off at spin 0.9 and 0.036 at 0.998 where it reaches 3 r_s seen from the equator, 0.045
// from 30 degrees off it, 0.45 and 0.56 px at that image's 12.3 px a r_s / c, and a second image past its ray's nearest
// point 3 r_s out, whose plane the drag turns 54 degrees, 0.20 r_s / c. The far camera's sweep, which F45 took by one
// turn from the still hole's, is solved (a secant after the turn, 14.12.2026): the turn alone left the time up to
// 0.64% off from cameras 12 and 28.9 r_s away, not only nearer than some 3 r_s as written then. What nature's law
// would cost: Kerr's time in lambda and eta, a table of four dimensions with the camera's theta, or the ray's Carlson
// integrals and Jacobi's functions an image a round (kerrRayFrom's, some hundreds of operations) against three reads
// of two blocks and three legs of four points here.

// Gauss's panels of a Kerr ray's sums, at least, and the most of a substitution's variable a panel spans: the
// integrands vary over some 1 in it, and a ray near the photon's orbit spans tens
const KERR_PANELS = 4
const KERR_PANEL_SPAN = 2
// How far toward the photon's orbit a family runs, in e-folds of lambda's distance from it: past 2.5 pi of sweep
const KERR_WINDING = 30
// The substitutions: about the ray's nearest point, about the complex roots of a ray that falls in, plain u where
// U holds above 1, and ln(1 / (1 - u)) past DEEP
const NEAR = 0
const FALLS = 1
const PLAIN = 2
const WELL = 3

// The ray the sums run along: its lambda, the spin a, (lambda - a)^2 and lambda^2 - a^2, and the cubic's roots, as
// lightRoots writes them (u1, u2, u3, 1 for a ray that turns; u1, p, q, 0 for one that falls in) times beta
let rayLambda = 0
let raySpin = 0
let rayCube = 0
let raySquare = 0
const kerrRooted = new Float64Array(4)
// The sums: the far time and the sweep
const kerrSum = new Float64Array(2)

// The substitution a ray's sums take from u = 0: NEAR, FALLS or PLAIN (a ray of |lambda| below |a|, or of lambda a,
// whose U is 1 and up)
function kerrRoots (lambda: number, a: number) {
  rayLambda = lambda
  raySpin = a
  rayCube = (lambda - a) * (lambda - a)
  raySquare = lambda * lambda - a * a
  const beta = (lambda + a) / (lambda - a)
  if (!(rayCube > 1e-18) || !(beta > 0)) return PLAIN
  lightRoots(Math.sqrt(beta * beta * beta * rayCube), kerrRooted)
  for (let i = 0; i < 3; i++) kerrRooted[i] *= beta
  return kerrRooted[3] === 1 ? NEAR : FALLS
}

// Adds `times` the far time's and the sweep's integrals from `from` to `to` of the substitution's variable into
// kerrSum: NEAR u = u2 - (u3 - u2) sinh^2 y, FALLS u = p + q sinh y, PLAIN u itself, WELL u = 1 - e^-z
function kerrStretch (way: number, from: number, to: number, times: number) {
  if (!(to > from)) return
  const panels = Math.max(KERR_PANELS, Math.ceil((to - from) / KERR_PANEL_SPAN))
  const width = (to - from) / panels
  const reach = Math.sqrt(rayCube)
  const aa = raySpin * raySpin
  let time = 0
  let sweep = 0
  for (let i = 0; i < panels; i++) {
    const middle = from + (i + 0.5) * width
    for (let k = 0; k < 8; k++) {
      const y = middle + 0.5 * width * GAUSS_AT[k]
      let u: number
      let measure: number
      if (way === NEAR) {
        const sinh = Math.sinh(y)
        u = kerrRooted[1] - (kerrRooted[2] - kerrRooted[1]) * sinh * sinh
        measure = 2 / (reach * Math.sqrt(u - kerrRooted[0]))
      } else if (way === FALLS) {
        u = kerrRooted[1] + kerrRooted[2] * Math.sinh(y)
        measure = 1 / (reach * Math.sqrt(u - kerrRooted[0]))
      } else {
        u = way === PLAIN ? y : 1 - Math.exp(-y)
        measure = (way === PLAIN ? 1 : 1 - u) / Math.sqrt(Math.max(1 - u * u * (raySquare - rayCube * u), 1e-24))
      }
      const rise = Math.sqrt(Math.max(1 - u * u * (raySquare - rayCube * u), 0))
      const well = 1 - u + aa * u * u
      time += GAUSS_WEIGHT[k] * measure * ((1 - raySpin * rayLambda * u) / well + (1 + u) * (raySquare - rayCube * u) / (1 + rise))
      sweep += GAUSS_WEIGHT[k] * measure * (rayLambda * (1 - u) + raySpin * u) / well
    }
  }
  kerrSum[0] += times * 0.5 * width * time
  kerrSum[1] += times * 0.5 * width * sweep
}

/**
 * The far time and the sweep of Kerr's ray of the angular momentum `lambda` round the spin `a` (r_s; chi / 2), in
 * the equator, from the point at 1 / `u` out to infinity, the light leaving it `inward` (past the ray's nearest
 * point on its way) or out; a point nearer than the ray's nearest point is taken at it. Into kerrSum: the time in
 * r_s / c less r + ln r of the far end (outTime's), and the radians swept. The second's twin at a = 0 is raySweep
 */
export function kerrRay (u: number, lambda: number, a: number, inward: boolean) {
  const way = kerrRoots(lambda, a)
  kerrSum[0] = 0
  kerrSum[1] = 0
  let at = u
  if (way === NEAR) {
    const near = kerrRooted[1]
    const gap = Math.max(kerrRooted[2] - near, 1e-15)
    const yOf = (v: number) => Math.asinh(Math.sqrt(Math.max(near - v, 0) / gap))
    at = Math.min(u, near)
    const top = yOf(0)
    if (inward) {
      kerrStretch(NEAR, 0, top, 2)
      kerrSum[0] += 2 * (-1 / near + Math.log(near))
      kerrStretch(NEAR, yOf(at), top, -1)
      kerrSum[0] -= -1 / at + Math.log(at)
      return kerrSum
    }
    kerrStretch(NEAR, yOf(at), top, 1)
  } else {
    const shallow = Math.min(u, DEEP)
    if (way === FALLS) {
      const yOf = (v: number) => Math.asinh((v - kerrRooted[1]) / kerrRooted[2])
      kerrStretch(FALLS, yOf(0), yOf(shallow), 1)
    } else kerrStretch(PLAIN, 0, shallow, 1)
    if (u > DEEP) kerrStretch(WELL, -Math.log(1 - DEEP), -Math.log(1 - u), 1)
  }
  kerrSum[0] += -1 / at + Math.log(at)
  return kerrSum
}

// The angular momentum of the equator's circular photon orbit round the spin chi (r_s; above 0 a ray that turns
// with the hole), (-chi + 6 cos(acos(-chi) / 3)) / 2, Bardeen's; and 1 / r of that orbit, 1 / (1 + cos(2 acos(-chi) / 3))
const photonLambda = (chi: number) => 0.5 * (-chi + 6 * Math.cos(Math.acos(-chi) / 3))
const photonU = (chi: number) => 1 / (1 + Math.cos(2 * Math.acos(-chi) / 3))

// Halving, sped by false position (Illinois): the t in [lo, hi] where the rising or falling `g` crosses 0, the end
// nearer it where it does not
function crossing (g: (t: number) => number, lo: number, hi: number) {
  let gl = g(lo)
  let gh = g(hi)
  if (gl * gh > 0) return Math.abs(gl) < Math.abs(gh) ? lo : hi
  for (let i = 0; i < 80 && gh !== 0; i++) {
    const t = (lo * gh - hi * gl) / (gh - gl)
    const gt = g(t)
    if (Math.abs(gt) < 1e-12 || !(Math.abs(t - hi) > 1e-15)) return t
    if (gt * gh < 0) {
      lo = hi
      gl = gh
    } else gl *= 0.5
    hi = t
    gh = gt
  }
  return hi
}

// What kerrThrough finds: lambda, whether the light leaves the point inward, and the far time
export const kerrFound = { lambda: 0, inward: false, time: 0 }

/**
 * Kerr's ray in the equator of the spin `a` (r_s; chi / 2, above 0 turning the ray's way) through the point at 1 /
 * `u` that a far camera sees having swept `sweep` round the hole: kerrFound. The rays through the point, by their
 * lambda: from one that sweeps the other way (half the critical lambda of a ray against the spin, which falls in)
 * up to the one whose nearest point it is, lambda_max, and back down toward the photon's orbit, past it (inward),
 * which they wind round without end; a point within the photon's orbit is reached only on the way out, up to it
 */
export function kerrThrough (u: number, sweep: number, a: number) {
  const chi = 2 * a
  const critical = photonLambda(chi)
  const least = -0.5 * photonLambda(-chi)
  const sweepOf = (lambda: number, inward: boolean) => kerrRay(u, lambda, a, inward)[1] - sweep
  let lambda = 0
  let inward = false
  if (u < photonU(chi)) {
    // U(u) = 0: u^2 (1 - u) lambda^2 + 2 a u^3 lambda - (1 + a^2 u^2 (1 + u)) = 0, its root above the critical
    const square = u * u * (1 - u)
    const half = a * u * u * u
    const rest = 1 + a * a * u * u * (1 + u)
    const root = Math.sqrt(half * half + square * rest)
    const most = half >= 0 ? rest / (half + root) : (root - half) / square
    if (sweepOf(most, false) >= 0) {
      lambda = most - (most - least) * crossing(t => sweepOf(most - (most - least) * t * t, false), 0, 1) ** 2
    } else {
      inward = true
      lambda = critical + (most - critical) * Math.exp(-crossing(t => sweepOf(critical + (most - critical) * Math.exp(-t), true), 0, KERR_WINDING))
    }
  } else lambda = critical - (critical - least) * Math.exp(-crossing(t => sweepOf(critical - (critical - least) * Math.exp(-t), false), 0, KERR_WINDING))
  kerrFound.lambda = lambda
  kerrFound.inward = inward
  kerrFound.time = kerrRay(u, lambda, a, inward)[0]
  return kerrFound
}

/**
 * The cosine from its radius at which Kerr's ray of `lambda` round the spin `a` leaves the point at 1 / `u`, of the
 * sign `sign` (below 0 inward): sqrt(U), the static observer's in the ray's own equator; 0 where U is below 0
 */
export function kerrCosine (u: number, lambda: number, a: number, sign: number) {
  const across = u * u * ((lambda * lambda - a * a) - (lambda - a) * (lambda - a) * u)
  return (sign < 0 ? -1 : 1) * Math.sqrt(Math.max(1 - across, 0))
}

/**
 * The closed form the spin's blocks hold Kerr's far time over: lightTimeForm's, its climb out of the well Kerr's,
 * -ln(Delta / r^2) = -ln(1 - u + a^2 u^2), finite down to r_s; 1 - c^2 = 1 - U written with no difference
 */
export function kerrTimeForm (u: number, lambda: number, a: number, cosine: number) {
  const r = 1 / u
  const across = u * u * ((lambda * lambda - a * a) - (lambda - a) * (lambda - a) * u)
  const lifted = cosine > -0.5 ? 1 + cosine : across / (1 - cosine)
  return -r * cosine + Math.LN2 - Math.log(r * lifted) - Math.log(1 - u + a * a * u * u)
}

/**
 * How long the light of an image takes from a point at 1 / `u` to a camera `camera` r_s from a hole of the spin
 * `spin` (chi cos i of its ray's plane), in r_s / c, the image's sweep from the camera to the point `sweep` round the
 * hole: Kerr's ray in that plane's equator through the point and the camera, the far camera's sweep to the point
 * the image's and the camera's own leg of the same ray, found by turns; the law the spin's blocks are made of, which
 * LIGHT_TIME_GLSL's kerrImageTime reads
 */
export function kerrImageTime (u: number, sweep: number, spin: number, camera: number) {
  const a = 0.5 * spin
  // The far camera's sweep s where the image's and the camera's leg of its ray make it, sweep + leg(s) - s = 0, by
  // halving between the image's sweep and half a turn more: the leg falls as s grows, so that crossing is the one.
  // Turns of s = sweep + leg(s) swing about it without end where the leg falls faster than s rises, as from a point
  // 100 r_s off seen 135 degrees round from a camera 28.9 r_s off, where they swung between 2.47 and 3.94 radians
  const swept = crossing(s => sweep + kerrRay(1 / camera, kerrThrough(u, s, a).lambda, a, false)[1] - s, sweep, sweep + Math.PI)
  const { lambda, time } = kerrThrough(u, swept, a)
  return time - kerrRay(1 / camera, lambda, a, false)[0]
}

// The spin's part in the ray's own plane (14.12.2026). The blocks hold the ray's plane as the equator of chi cos i;
// the spin's part a_perp in that plane, a_perp^2 = a^2 sin^2 i, adds to the time at its first order what Kerr's ray
// over the pole adds round the hole of no spin. Light's time from the place to the camera is the stationary value
// of Hamilton-Jacobi's function S = lambda phi + integral of sqrt(R) / Delta dr + integral of sqrt(Theta) dtheta
// over the ray's constants (dS / dlambda = dS / deta = 0 are the ray's path), so its derivative in the spin is S's
// own at the still hole's ray (lambda 0, eta = b^2 round a_perp's axis), and at a^2 three terms:
// - the radial one, the integral of d(sqrt(R) / Delta) / da^2 dr = -(S^2 + u^2) / (2 S (1 - u)^2) du along the ray,
//   S = sqrt(1 - b^2 u^2 (1 - u)), whose -u^2 / (1 - u) at the place, the climb out of the well's, is taken whole
//   instead: -ln(1 - u + a^2 u^2) with a^2 = a_par^2 + a_perp^2, the well's Delta having no theta in it;
// - the polar one, a^2 cos^2 theta of Theta, integral of cos^2 theta dpsi / (2 b) with cos theta = cos(psi - beta)
//   along the ray's sweep psi from the camera, beta a_perp's way in the plane: in closed form;
// - the plane's turn: frame dragging by a_perp twists the ray out of its plane, lambda moves by a I / (dS^2 /
//   dlambda^2) to bring it back to the place, I = integral of u / ((1 - u) S) du, and the time by b I^2 sin(beta)
//   sin(beta - sweep) / (2 sin(sweep)), the plane's own stiffness vanishing as the place and the camera stand on a
//   line through the hole.
// Here they are written with the spin's parts along the camera's way from the hole (along) and square to it in the
// plane toward the place the way the image sweeps (across): a_perp cos(psi - beta) = along cos psi + across sin psi.
// The radial and the drag integrals are a far camera's, out to infinity, so the still hole's rows hold them (the
// table's two numbers left of four) and the image's is the place's less the camera's own leg's.

const tilted = new Float64Array(2)

/**
 * The integrals the spin's part in the ray's plane needs (kerrTiltTime), along the still hole's ray of the impact
 * parameter `b` from the point at 1 / `u` out to infinity, the light leaving it `inward` (past the ray's nearest
 * point on its way) or out, summed in outTime's substitutions: the radial one with the climb's u^2 / (1 - u) at the
 * point added (finite to the horizon), and the drag's I
 */
export function tiltSums (u: number, b: number, inward: boolean) {
  lightRoots(b, roots)
  const u1 = roots[0]
  const bb = b * b
  // Each times dv / S: the radial -(S^2 + v^2) / (2 (1 - v)^2) and the drag's v / (1 - v)
  const radial = (v: number) => -(1 - bb * v * v * (1 - v) + v * v) / (2 * (1 - v) * (1 - v))
  const dragged = (v: number) => v / (1 - v)
  let radius = 0
  let drag = 0
  if (roots[3] === 0) {
    // A ray that falls in: u = p + q sinh y, dv / S = dy / (b sqrt(v - u1)), and past DEEP the radial with the climb's
    // own slope (2v - v^2) / (1 - v)^2 in z = -ln(1 - v), where both are finite
    const p = roots[1]
    const q = roots[2]
    const yOf = (v: number) => Math.asinh((v - p) / q)
    const shallow = Math.min(u, DEEP)
    radius = summed(y => { const v = p + q * Math.sinh(y); return radial(v) / (b * Math.sqrt(v - u1)) }, yOf(0), yOf(shallow)) + shallow * shallow / (1 - shallow)
    drag = summed(y => { const v = p + q * Math.sinh(y); return dragged(v) / (b * Math.sqrt(v - u1)) }, yOf(0), yOf(shallow))
    if (u > DEEP) {
      const rise = (v: number) => Math.sqrt(Math.max(1 - bb * v * v * (1 - v), 0))
      radius += summed(z => {
        const v = 1 - Math.exp(-z)
        const S = rise(v)
        return (2 * v - v * v - (S * S + v * v) / (2 * S)) / (1 - v)
      }, -Math.log(1 - DEEP), -Math.log(1 - u))
      drag += summed(z => { const v = 1 - Math.exp(-z); return v / rise(v) }, -Math.log(1 - DEEP), -Math.log(1 - u))
    }
  } else {
    // A ray that turns at its nearest point u2: u = u2 - (u3 - u2) sinh^2 y, dv / S = 2 dy / (b sqrt(v - u1)); from a
    // point the light leaves inward, out of the point to u2 and from u2 out to infinity
    const near = roots[1]
    const gap = roots[2] - near
    const yOf = (v: number) => Math.asinh(Math.sqrt(Math.max(near - v, 0) / gap))
    const at = Math.min(u, near)
    const sums = (from: number, to: number, f: (v: number) => number) => summed(y => {
      const v = near - gap * Math.sinh(y) ** 2
      return 2 * f(v) / (b * Math.sqrt(v - u1))
    }, from, to)
    const top = yOf(0)
    radius = (inward ? 2 * sums(0, top, radial) - sums(yOf(at), top, radial) : sums(yOf(at), top, radial)) + at * at / (1 - at)
    drag = inward ? 2 * sums(0, top, dragged) - sums(yOf(at), top, dragged) : sums(yOf(at), top, dragged)
  }
  tilted[0] = radius
  tilted[1] = drag
  return tilted
}

/**
 * The closed forms of the spin's part in the ray's plane (kerrTiltTime), handed the ray's radial and drag
 * integrals from the place at 1 / `u` to the camera (`radius` with the climb's linear part at the place in it, which
 * the well's log takes whole): the image's `sweep` from the camera to the place, the still hole's `b`, a_perp's
 * parts `along` the camera's way from the hole and `across` it toward the way the image sweeps, and `spin`, chi cos
 * i of the ray's plane, in r_s / c. Near a half turn and a whole one, where the plane's stiffness vanishes, its turn
 * is let go by its twist (the three facts over kerrTiltTime's code)
 */
export function tiltLaw (u: number, sweep: number, b: number, along: number, across: number, spin: number, radius: number, drag: number) {
  const tilt = along * along + across * across
  const sn = Math.sin(sweep)
  const cs = Math.cos(sweep)
  const swing = (along * along * (sweep + sn * cs) + across * across * (sweep - sn * cs) + 2 * along * across * sn * sn) / (4 * Math.max(b, 1e-6))
  const twist = TILT_LET_GO * Math.sqrt(tilt) * Math.abs(drag) * Math.min(sweep / (0.5 * Math.PI), 1)
  const turn = 0.5 * drag * drag * across * (across * cs - along * sn) * b * sn / (sn * sn + twist * twist + 1e-12)
  const held = 0.25 * spin * spin * u * u
  const well = Math.log((1 - u + held) / (1 - u + held + tilt * u * u))
  return well + tilt * radius + swing + turn
}

// How far the plane's turn is let go near a half turn and a whole one: by sin^2 / (sin^2 + (TILT_LET_GO a_perp I)^2),
// a_perp I the angle the drag twists the ray by. A stand-in for the orders past the first, which bound the turn
// where its stiffness vanishes; a quarter of the twist held Kerr's rays best from cameras 5, 12 and 28.9 r_s off
// (the three facts over kerrTiltTime's code)
export const TILT_LET_GO = 0.25

/**
 * What the spin's part in the ray's plane adds to the time of an image (the spin's blocks hold its part square to the
 * plane, chi cos i, whole), at its first order in a_perp^2: from the point at 1 / `u` to a camera `camera` r_s from
 * the hole, along the still hole's ray of the impact parameter `b` that a far camera sees having swept `swept` round
 * the hole (the image's `sweep` and the camera's leg), a_perp's parts `along` the camera's way from the hole and
 * `across` it toward the way the image sweeps (r_s, of a = chi / 2), `spin` chi cos i. In r_s / c; the law the still
 * hole's rows' last two numbers are made of, which LIGHT_TIME_GLSL's tiltTime reads.
 * A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
 * taken as recommended), 14.12.2026. What it leaves out: the orders past a_perp^2 (a_perp^4, a_par^2 a_perp^2 and
 * on: a spin's ray is followed as the still hole's ray with Kerr's terms added at their first order), and near a
 * half turn and a whole one, where the plane's stiffness vanishes and the first order's turn grows without bound, the
 * turn let go by its twist (TILT_LET_GO), a stand-in for those orders. Where it stops holding: from the default
 * camera (28.9 r_s off), places 2 to 12 r_s from the hole by both images, at spins 0.5, 0.9 and 0.998 in the spin's
 * equator and 30 degrees off it, it leaves Kerr's ray followed directly (kerrTimeReach) 0.035 r_s / c off at most,
 * 0.09 px, where the spin's blocks alone left 0.20 r_s / c, 0.55 px; nearer cameras put rays that skim the photon's
 * orbit within a few r_s of the hole, where the orders past the first grow: from 12 r_s it leaves 0.55 r_s / c at
 * most where the blocks left 1.19, from 5 r_s 0.67 where they left 1.31, 18 places of 444 and 23 of 420 left worse
 * than the blocks did (spins 0.9 and 0.998, places 1.3 to 4 r_s, pixels 0.5 to 2 shadows out), most of them a ray
 * near a half turn or one that skims the orbit; a place within the table's last rows (1 to 1.07 r_s), where the
 * integrals grow as the climb's log. What nature's law would cost: Kerr's ray through the place and the camera
 * solved in lambda and eta, its Carlson integrals and Jacobi's functions an image a round (kerrRayFrom's, some
 * hundreds of operations, a secant of two constants), against here a read the still hole's time already makes,
 * four points of the camera's leg and some fifty operations
 */
export function kerrTiltTime (u: number, sweep: number, swept: number, b: number, camera: number, along: number, across: number, spin: number) {
  const [radius, drag] = tiltSums(u, b, leavingCosine(u, swept, b) < 0)
  const at = 1 / camera
  const [legRadius, legDrag] = tiltSums(at, b, false)
  return tiltLaw(u, sweep, b, along, across, spin, radius - (legRadius - at * at / (1 - at)), drag - legDrag)
}

// Where the table's edges are worked out, a hair inside them: 10^8 r_s for the row infinitely far, 1 + 10^-6
// r_s for the horizon's, and a ten-thousandth of a radian for the radial ray's column
const TABLE_FAR = 1e-8
const TABLE_DEEP = 1 - 1e-6
const TABLE_FRONT = 1e-4

// What mcVittieTime gives, in r_s / c, for a path no light of the comoving camera's runs: a time far past any a
// frame's place sends, so the past solved through it moves back along the place's line
export const MCVITTIE_LOST = 1e4

let made: Float32Array | null = null

/**
 * The table the card reads, LIGHT_TIME_COLUMNS points a row of a far camera's sweep from 0 to LIGHT_TIME_SWEEP,
 * LIGHT_TIME_CHANNELS numbers a point. First LIGHT_TIME_ROWS rows of sqrt(r_s / r) from 0 to 1 round a hole that
 * does not spin: the far camera's time from the point less the closed form (lightTimeForm), in r_s / c, the
 * cosine the light leaves the point at (leavingCosine), and the integrals of the spin's part in the ray's plane
 * (tiltSums); 83 ms in Node before the last two. Then a block of as many rows for each spin
 * of kerrTimeSpin (F45): Kerr's far time from the point along its own ray in the equator of that spin (kerrThrough)
 * less kerrTimeForm, the cosine its light leaves the point at (kerrCosine), and its lambda times u; the middle block,
 * spin 0, the still hole's own with its b times u. Worked out once, the first time it is asked for
 */
export function lightTimeTable () {
  if (made) return made
  const table = new Float32Array(LIGHT_TIME_HEIGHT * LIGHT_TIME_COLUMNS * LIGHT_TIME_CHANNELS)
  const still = (KERR_TIME_SPINS - 1) / 2
  for (let row = 0; row < LIGHT_TIME_ROWS; row++) {
    const root = row / (LIGHT_TIME_ROWS - 1)
    const u = Math.min(Math.max(root * root, TABLE_FAR), TABLE_DEEP)
    for (let column = 0; column < LIGHT_TIME_COLUMNS; column++) {
      const sweep = Math.max(LIGHT_TIME_SWEEP * column / (LIGHT_TIME_COLUMNS - 1), TABLE_FRONT)
      const b = rayImpact(u, sweep)
      const cosine = leavingCosine(u, sweep, b)
      const at = (row * LIGHT_TIME_COLUMNS + column) * LIGHT_TIME_CHANNELS
      table[at] = farLightTime(u, b, cosine) - lightTimeForm(u, b, cosine)
      table[at + 1] = cosine
      const [radius, drag] = tiltSums(u, b, cosine < 0)
      table[at + 2] = radius
      table[at + 3] = drag
      const spun = ((1 + still) * LIGHT_TIME_ROWS * LIGHT_TIME_COLUMNS) * LIGHT_TIME_CHANNELS + at
      table[spun] = table[at]
      table[spun + 1] = cosine
      table[spun + 2] = b * u
      for (let block = 0; block < KERR_TIME_SPINS; block++) {
        if (block === still) continue
        const a = 0.5 * kerrTimeSpin(block)
        const { lambda, inward, time } = kerrThrough(u, sweep, a)
        const kerrCos = kerrCosine(u, lambda, a, inward ? -1 : 1)
        const into = ((1 + block) * LIGHT_TIME_ROWS * LIGHT_TIME_COLUMNS) * LIGHT_TIME_CHANNELS + at
        table[into] = time - kerrTimeForm(u, lambda, a, kerrCos)
        table[into + 1] = kerrCos
        table[into + 2] = lambda * u
      }
    }
  }
  made = table
  return table
}

// The growth's share of a light's time by McVittie's clock along one leg of its ray, the card's text of mcVittieLeg
// above: LIGHT_TIME_GLSL's mcVittieTime takes it for a field's image, and the blast's echo (ECHO_GLSL of
// blast_echo.ts) for the camera's ray to a grain of the dust and the blast's own light, which runs along the radius
export const MCVITTIE_LEG_GLSL = `  // The growth's share of a light's time by McVittie's clock along one leg of its ray (comovingLightTime of
  // light_time.ts says why), round a still hole growing at g = H r_s / c, from 1 / "low" to 1 / "high" (low below
  // high), "way" 1 for light moving out and -1 in: the integral of g / (u (e s u + way g S)) over z = ln(u / (1 - u))
  // at Gauss-Legendre's eight points; a leg that ends at its ray's nearest point ("turning"), where S goes to 0 as a
  // square root, in z = z_high - span w^2
  vec4 mcVittieTerm (vec4 z, float b, float e, float way, float g) {
    vec4 u = 1.0 / (1.0 + exp(-z));
    vec4 rise = sqrt(max(1.0 - b * b * u * u * (1.0 - u), vec4(0.0)));
    return g / (u * max(e * sqrt(1.0 - u) * u + way * g * rise, vec4(0.000001)));
  }

  float mcVittieLeg (float low, float high, float b, float e, float way, bool turning, float g) {
    float zl = log(low / (1.0 - low));
    float zh = log(high / (1.0 - high));
    float span = zh - zl;
    vec4 x = 0.5 + 0.5 * vec4(0.1834346425, 0.5255324099, 0.7966664774, 0.9602898565);
    vec4 y = 1.0 - x;
    vec4 w = vec4(0.3626837834, 0.3137066459, 0.2223810345, 0.1012285363);
    if (turning) return span * (dot(w, x * mcVittieTerm(zh - span * x * x, b, e, way, g)) + dot(w, y * mcVittieTerm(zh - span * y * y, b, e, way, g)));
    return 0.5 * span * (dot(w, mcVittieTerm(zl + span * x, b, e, way, g)) + dot(w, mcVittieTerm(zl + span * y, b, e, way, g)));
  }
`

// The camera's own leg is the time from the camera out along the ray, outTime(1 / D, b), written as the
// integral over the angle s, u = sin(s) / beta with beta = b sqrt(1 - 1 / D): from 0 to the camera's own
// angle to the ray, asin(beta / D), below a quarter turn for every ray through the camera, of
//   (1 + (1 - u^2)(1 - u) b^2 / (1 + g cos s)) / ((1 - u) g beta),  g = sqrt(1 - b^2 u^2 (1 / D - u) / cos^2 s),
// S = g cos s, smooth to its end even where the camera stands at the ray's nearest point, where S and cos s
// vanish together; at Gauss-Legendre's four points, as cameraLeg writes the sweep since F40's landing (u = sin(s)
// / b has no end for a ray of b past D, which a camera nearer than 5 r_s sees.) Its end is taken by angleOf
// (BEHIND_GLSL, which the text joins after), since a card's asin is 0.00007 off near 0, a share of the sum
// as small as b. Then the image's time is the table's numbers between its points with the closed form, less
// the leg
// The text with the lines of the step's gates (step_gates.ts), which the step resolves for its variant; every other
// program reads LIGHT_TIME_GLSL, the whole of it
export const LIGHT_TIME_GATED = `  uniform sampler2D u_lightTime;   // how long a far camera's ray takes from a point to infinity over its closed form, and the cosine its light leaves the point at (light_time.ts): rows of sqrt(r_s / r) from 0 to 1, each of the ray's sweep round the hole from 0 to LIGHT_SWEEP radians, round a still hole with the integrals of a spin's part in the ray's plane, and below them a block for each spin of Kerr's ray (F45), with its lambda

  // The still hole's radial and drag integrals of a spin's part in the ray's plane at the image imageTime last read,
  // from its own read of the table (tiltSums of light_time.ts), which tiltTime takes
  vec2 imageTilt = vec2(0.0);

  // The time from a camera "camera" from the hole out to infinity along the ray of the impact parameter b,
  // less R + ln R at the far end R (outTime of light_time.ts)
  float legTime (float b, float camera) {
    float bent = max(b, 0.000001);
    float beta = bent * sqrt(1.0 - 1.0 / camera);
    float sine = min(beta / camera, 1.0);
    float middle = 0.5 * angleOf(sine, sqrt(1.0 - sine * sine));
    vec4 s = middle * (1.0 + vec4(-0.8611363116, -0.3399810436, 0.3399810436, 0.8611363116));
    vec4 u = sin(s) / beta;
    vec4 c = cos(s);
    vec4 g = sqrt(max(1.0 - bent * bent * u * u * (1.0 / camera - u) / max(c * c, vec4(0.000001)), vec4(0.000001)));
    vec4 f = (1.0 + (1.0 - u * u) * (1.0 - u) * bent * bent / (1.0 + g * c)) / ((1.0 - u) * g * beta);
    return middle * dot(f, vec4(0.3478548451, 0.6521451549, 0.6521451549, 0.3478548451)) - camera - log(camera);
  }

  // How long the light of an image takes from a point "far" from the hole to a camera "camera" from it, in
  // r_s / c: its ray the far camera's of the impact parameter b that sweeps "swept" round the hole to the point
  // and on past the camera (the image's sweep and cameraLeg(b, camera) together; imageImpact's b). The
  // table's two numbers between its points: the time over the closed form, and the cosine c the light leaves
  // the point at, which is taken while it is under 0.3 and goes over to b's own, of the table's sign, by 0.6
  // (b's has a square root where c is 0, the table's its curve between points, which r c makes much of far
  // away). The closed form, less the camera's leg; past the table's last sweep the ray winds on the photon
  // sphere, b_c a radian. The same read hands imageTilt the point's integrals of a spin's part in the ray's plane
  float imageTime (float far, float swept, float b, float camera) {
    float r = max(far, 1.000001);
    float u = 1.0 / r;
    vec2 at = vec2((min(swept, LIGHT_SWEEP) / LIGHT_SWEEP * LIGHT_LAST_COLUMN + 0.5) / LIGHT_COLUMNS, (sqrt(u) * LIGHT_LAST_ROW + 0.5) / LIGHT_HEIGHT);
    vec4 held = texture(u_lightTime, at);
    imageTilt = held.ba;
    float across = b * b * u * u * (1.0 - u);
    float own = (held.y < 0.0 ? -1.0 : 1.0) * sqrt(max(1.0 - across, 0.0));
    float cosine = mix(held.y, own, smoothstep(0.3, 0.6, abs(held.y)));
    float lifted = cosine > -0.5 ? 1.0 + cosine : across / (1.0 - cosine);
    float form = -r * cosine + 0.69314718 - log(r * lifted) - log(1.0 - u);
    float wound = max(swept - LIGHT_SWEEP, 0.0) * SHADOW_EDGE;
    return form + held.x + wound - legTime(b, camera);
  }

  // Round a spinning hole (F45; kerrImageTime of light_time.ts says how): the spin's blocks of the table below the
  // still hole's rows, at "spin", chi cos i of the ray's plane, between the two blocks it falls between (THORNE_SPIN
  // sin(pi x / 2), x evenly from -1 to 1): Kerr's far time of the point "far" from the hole over its closed form, the
  // cosine its light leaves the point at, and its ray's lambda in r_s (the table's lambda / r times far), at the far
  // camera's sweep "swept"
  vec3 kerrHeld (float far, float swept, float spin) {
    float u = 1.0 / max(far, 1.000001);
    float x = (asin(clamp(spin / KERR_TOP, -1.0, 1.0)) / 1.57079633 + 1.0) * KERR_MIDDLE;
    float block = clamp(floor(x), 0.0, 2.0 * KERR_MIDDLE - 1.0);
    float column = (min(swept, LIGHT_SWEEP) / LIGHT_SWEEP * LIGHT_LAST_COLUMN + 0.5) / LIGHT_COLUMNS;
    float row = sqrt(u) * LIGHT_LAST_ROW + 0.5 + LIGHT_ROWS * (1.0 + block);
    vec3 lower = texture(u_lightTime, vec2(column, row / LIGHT_HEIGHT)).rgb;
    vec3 upper = texture(u_lightTime, vec2(column, (row + LIGHT_ROWS) / LIGHT_HEIGHT)).rgb;
    vec3 held = mix(lower, upper, x - block);
    return vec3(held.xy, held.z / u);
  }

  // The camera's own leg of Kerr's ray of "lambda" round the spin "a" (r_s, half of chi cos i) in its plane's
  // equator, from a camera "camera" from the hole out to infinity: the radians it sweeps (x) and its time less R +
  // ln R at the far end (y), kerrRay of light_time.ts at the camera's u. As legTime sums it: in u = sin(s) / beta,
  // beta^2 = lambda^2 - a^2 - (lambda - a)^2 / camera, where U = cos^2 s g^2, g = sqrt(1 - (lambda - a)^2 u^2 (1 /
  // camera - u) / cos^2 s), smooth to the camera even where it stands at the ray's nearest point; a ray of beta^2 at
  // or below 0, whose U stays above 1 short of the camera, in u itself. At Gauss-Legendre's four points
  vec2 kerrLeg (float lambda, float a, float camera) {
    float at = 1.0 / camera;
    float square = lambda * lambda - a * a;
    float cube = (lambda - a) * (lambda - a);
    float rest = square - cube * at;
    vec4 nodes = vec4(-0.8611363116, -0.3399810436, 0.3399810436, 0.8611363116);
    float middle;
    vec4 u;
    vec4 measure;
    if (rest > 0.000001) {
      float beta = sqrt(rest);
      float sine = min(beta * at, 1.0);
      middle = 0.5 * angleOf(sine, sqrt(1.0 - sine * sine));
      vec4 s = middle * (1.0 + nodes);
      u = sin(s) / beta;
      vec4 c = cos(s);
      measure = inversesqrt(max(1.0 - cube * u * u * (at - u) / max(c * c, vec4(0.000001)), vec4(0.000001))) / beta;
    } else {
      middle = 0.5 * at;
      u = middle * (1.0 + nodes);
      measure = inversesqrt(max(1.0 - u * u * (square - cube * u), vec4(0.000001)));
    }
    vec4 rise = sqrt(max(1.0 - u * u * (square - cube * u), vec4(0.0)));
    vec4 well = 1.0 - u + a * a * u * u;
    vec4 time = ((1.0 - a * lambda * u) / well + (1.0 + u) * (square - cube * u) / (1.0 + rise)) * measure;
    vec4 sweep = (lambda * (1.0 - u) + a * u) / well * measure;
    vec4 weights = vec4(0.3478548451, 0.6521451549, 0.6521451549, 0.3478548451);
    return vec2(middle * dot(sweep, weights), middle * dot(time, weights) - camera - log(camera));
  }

  // Kerr's far time of the point "far" from the hole along the ray of the numbers "held" (kerrHeld) round the spin
  // "a", "swept" the far camera's sweep to it: the closed form (kerrTimeForm of light_time.ts) with the held cosine,
  // which goes over to lambda's own, of its sign, by 0.6 as imageTime's does, and what the table holds over it; past
  // the table's last sweep the ray winds on the photon's orbit, whose dt / dphi is its lambda
  float kerrFar (float far, float swept, vec3 held, float a) {
    float r = max(far, 1.000001);
    float u = 1.0 / r;
    float lambda = held.z;
    float across = u * u * ((lambda * lambda - a * a) - (lambda - a) * (lambda - a) * u);
    float own = (held.y < 0.0 ? -1.0 : 1.0) * sqrt(max(1.0 - across, 0.0));
    float cosine = mix(held.y, own, smoothstep(0.3, 0.6, abs(held.y)));
    float lifted = cosine > -0.5 ? 1.0 + cosine : across / (1.0 - cosine);
    float form = -r * cosine + 0.69314718 - log(r * lifted) - log(1.0 - u + a * a * u * u);
    return form + held.x + max(swept - LIGHT_SWEEP, 0.0) * lambda;
  }

  // How long the light of an image takes to the camera round a spinning hole (F45), in r_s / c: along Kerr's ray in
  // its plane's equator of the spin "spin" (chi cos i, above 0 the ray turning with the hole) through the point "far"
  // from the hole and the camera "camera" from it, "sweep" the image's sweep from the camera to the point. The far
  // camera's sweep to the point s is the image's and Kerr's camera leg of that ray, sweep + leg(s) - s = 0, solved
  // from the still hole's ("swept", imageTime's) by one turn and a secant through the two, where kerrImageTime of
  // light_time.ts halves until it holds; less that leg's time. The turn alone left the time up to 0.64% off from
  // cameras 12 and 28.9 r_s away (the mirror's points, 6.6 r_s / c of a point 1000 r_s off), the secant 0.012%
  float kerrImageTime (float far, float sweep, float swept, float camera, float spin) {
    float a = 0.5 * spin;
    vec3 held = kerrHeld(far, swept, spin);
    float turned = sweep + kerrLeg(held.z, a, camera).x;
    float first = turned - swept;
    held = kerrHeld(far, turned, spin);
    float second = sweep + kerrLeg(held.z, a, camera).x - turned;
    float fall = second - first;
    float solved = turned - (abs(fall) > 0.000001 ? second * first / fall : -second);
    held = kerrHeld(far, solved, spin);
    return kerrFar(far, solved, held, a) - kerrLeg(held.z, a, camera).y;
  }

  // The camera's own leg of the integrals of a spin's part in the ray's plane (tiltSums of light_time.ts, from the
  // camera "camera" from the hole out to infinity along the still hole's ray of b), the radial one (x, its climb's
  // linear part not added) and the drag's (y): legTime's four points of its angle, where dv / S = ds / (beta g)
  vec2 tiltLeg (float b, float camera) {
    float bent = max(b, 0.000001);
    float beta = bent * sqrt(1.0 - 1.0 / camera);
    float sine = min(beta / camera, 1.0);
    float middle = 0.5 * angleOf(sine, sqrt(1.0 - sine * sine));
    vec4 s = middle * (1.0 + vec4(-0.8611363116, -0.3399810436, 0.3399810436, 0.8611363116));
    vec4 u = sin(s) / beta;
    vec4 c = cos(s);
    vec4 g = sqrt(max(1.0 - bent * bent * u * u * (1.0 / camera - u) / max(c * c, vec4(0.000001)), vec4(0.000001)));
    vec4 measure = 1.0 / ((1.0 - u) * g * beta);
    vec4 rise = g * c;
    vec4 weights = vec4(0.3478548451, 0.6521451549, 0.6521451549, 0.3478548451);
    return middle * vec2(dot(-0.5 * (rise * rise + u * u) / (1.0 - u) * measure, weights), dot(u * measure, weights));
  }

  // What the spin's part in the ray's plane adds to an image's time round a spinning hole, at its first order in
  // a_perp^2 (kerrTiltTime of light_time.ts says how, and its simplification's three facts): the place "far" from the
  // hole, the image's sweep from the camera "camera" from the hole "sweep", the still hole's b, a_perp's parts "along"
  // the camera's way from the hole and "across" it toward the way the image sweeps (r_s, of a = chi / 2), "spin" chi
  // cos i of the ray's plane, and "held" the place's far integrals, imageTilt as imageTime read them: the well's climb
  // with the whole spin, the radial and the polar terms, and the plane's turn, let go by its twist near a half turn
  // and a whole one
  float tiltTime (float far, float sweep, float b, float camera, float along, float across, float spin, vec2 held) {
    float tilt = along * along + across * across;
    vec2 leg = tiltLeg(b, camera);
    float radius = held.x - leg.x;
    float drag = held.y - leg.y;
    float sn = sin(sweep);
    float cs = cos(sweep);
    float swing = (along * along * (sweep + sn * cs) + across * across * (sweep - sn * cs) + 2.0 * along * across * sn * sn) / (4.0 * max(b, 0.000001));
    float twist = TILT_LET_GO * sqrt(tilt) * abs(drag) * min(sweep / 1.5707963, 1.0);
    float turn = 0.5 * drag * drag * across * (across * cs - along * sn) * b * sn / (sn * sn + twist * twist + 0.000000000001);
    float u = 1.0 / max(far, 1.000001);
    float well = 0.25 * spin * spin * u * u + 1.0 - u;
    return log(well / (well + tilt * u * u)) + tilt * radius + swing + turn;
  }

  // tiltTime of an image whose place stands "toPlace" from the hole and whose camera "toCamera" from it, round the spin
  // "kerr" (its unit axis and chi, imageKerr's), "spin" chi cos i of the ray's plane as the caller takes it, "other" the
  // second image, which sweeps the other way round: a_perp's parts from the axis's along the camera's way and square
  // to it toward the place; a place on the sight itself, whose plane the caller takes through the axis (spin 0), in
  // that plane
  float kerrTilt (vec3 toCamera, vec3 toPlace, vec4 kerr, float spin, bool other, float far, float sweep, float b, float camera) {
    vec3 ahead = normalize(toCamera);
    vec3 side = toPlace - dot(toPlace, ahead) * ahead;
    if (length(side) <= 0.000001 * length(toPlace)) side = kerr.xyz - dot(kerr.xyz, ahead) * ahead;
    float wide = length(side);
    float a = 0.5 * kerr.w;
    float across = wide > 0.0 ? (other ? -a : a) * dot(kerr.xyz, side) / wide : 0.0;
    return tiltTime(far, sweep, b, camera, a * dot(kerr.xyz, ahead), across, spin, imageTilt);
  }

${MCVITTIE_LEG_GLSL}
  // The light time of an image by McVittie's clock, the clock a place carried with the growth carries, to the camera
  // that moves with the growth (imageGrowth above 0; F41), from Schwarzschild's along the same path ("time",
  // imageTime's): (T - K+ of its legs out + K- of its legs in) / e, e = sqrt(1 - (g b)^2) (comovingLightTime of
  // light_time.ts). The place "far" from the hole, the camera "camera" from it, "swept" the far camera's sweep the
  // table reads the way the light leaves the place by (out, or in past the ray's nearest point), "traded" a primary
  // image of a place behind the camera, whose light reaches it on its way in. MCVITTIE_LOST r_s / c where no light of
  // the camera's runs so: g b at or past 1, or light moving in from past the growth's horizon, where all light moves
  // out; the past solved through it (retardedDelay) then moves back along the place's line to where its light leaves.
  // In a shrinking space (imageGrowth below 0; F41's remainder) the same law with time turned, each K of its sign, and
  // past the growth's horizon light moves only in: none leaves a place there moving out
  float mcVittieTime (float time, float far, float swept, float b, float camera, bool traded) {
#if STEP_GROW
    float g = imageGrowth;
    float gb = abs(g) * b;
    if (gb >= 1.0) return MCVITTIE_LOST;
    float e = sqrt(1.0 - gb * gb);
    float place = 1.0 / max(far, 1.000001);
    float at = 1.0 / camera;
    // Within the growth's horizon, f = s^2 - (g / u)^2 above 0; past it light moves only out while space grows, only
    // in while it shrinks
    bool inside = place * place * (1.0 - place) > g * g;
    bool inLost = g > 0.0 && !inside;
    if (traded) return inLost ? MCVITTIE_LOST : (time + mcVittieLeg(place, at, b, e, -1.0, false, g)) / e;
    vec2 cell = vec2((min(swept, LIGHT_SWEEP) / LIGHT_SWEEP * LIGHT_LAST_COLUMN + 0.5) / LIGHT_COLUMNS, (sqrt(place) * LIGHT_LAST_ROW + 0.5) / LIGHT_HEIGHT);
    if (texture(u_lightTime, cell).g >= 0.0 || b <= SHADOW_EDGE) return g < 0.0 && !inside ? MCVITTIE_LOST : (time - mcVittieLeg(at, place, b, e, 1.0, false, g)) / e;
    if (inLost) return MCVITTIE_LOST;
    // The ray's nearest point, the middle root of u^3 - u^2 + 1 / b^2 (raySweep's), its angle by angleOf, since a
    // card's asin is 0.00007 off near 0, a share of the angle as small as 1 / b
    float edge = min(SHADOW_EDGE / b, 1.0);
    float angle = 2.0 * angleOf(edge, sqrt(1.0 - edge * edge));
    float near = 4.0 / 3.0 * sin(1.0471976 + angle / 6.0) * sin(angle / 6.0);
    return (time + mcVittieLeg(place, near, b, e, -1.0, true, g) - mcVittieLeg(at, near, b, e, 1.0, true, g)) / e;
#else
    return time;
#endif
  }
`.replace(/LIGHT_SWEEP/g, LIGHT_TIME_SWEEP.toFixed(8))
  .replace(/LIGHT_LAST_COLUMN/g, `${LIGHT_TIME_COLUMNS - 1}.0`)
  .replace(/LIGHT_COLUMNS/g, `${LIGHT_TIME_COLUMNS}.0`)
  .replace(/LIGHT_LAST_ROW/g, `${LIGHT_TIME_ROWS - 1}.0`)
  .replace(/LIGHT_ROWS/g, `${LIGHT_TIME_ROWS}.0`)
  .replace(/LIGHT_HEIGHT/g, `${LIGHT_TIME_HEIGHT}.0`)
  .replace(/KERR_MIDDLE/g, `${(KERR_TIME_SPINS - 1) / 2}.0`)
  .replace(/KERR_TOP/g, THORNE_SPIN.toFixed(8))
  .replace(/SHADOW_EDGE/g, CRITICAL_IMPACT.toFixed(8))
  .replace(/TILT_LET_GO/g, TILT_LET_GO.toFixed(8))
  .replace(/MCVITTIE_LOST/g, MCVITTIE_LOST.toFixed(1))

export const LIGHT_TIME_GLSL = gatedText(LIGHT_TIME_GATED, STEP_ALL)
