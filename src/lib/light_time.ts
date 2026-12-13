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
import { CRITICAL_IMPACT } from './units'

// The table's rows, of sqrt(r_s / r) from 0 to 1: the bend's time changes slowly down them, and 32 read as
// 128 do, to 0.0006 r_s / c
export const LIGHT_TIME_ROWS = 32
// Its columns, of the far camera's sweep from 0 to LIGHT_TIME_SWEEP: 64 read the time 0.019 r_s / c off at
// 1000 r_s, 128 0.005
export const LIGHT_TIME_COLUMNS = 128
// Numbers a point: the time over the closed form and the cosine c
export const LIGHT_TIME_CHANNELS = 2
// The farthest sweep the table holds, two and a half half turns: the second image of a point in front of the
// hole from a camera 3 r_s off. Past it a ray winds on the photon sphere, b_c a radian
export const LIGHT_TIME_SWEEP = 2.5 * Math.PI

// Gauss-Legendre's eight points on [-1, 1] and their weights
const GAUSS_AT = [-0.9602898565, -0.7966664774, -0.5255324099, -0.1834346425, 0.1834346425, 0.5255324099, 0.7966664774, 0.9602898565]
const GAUSS_WEIGHT = [0.1012285363, 0.2223810345, 0.3137066459, 0.3626837834, 0.3626837834, 0.3137066459, 0.2223810345, 0.1012285363]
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
 * In r_s / c. Schwarzschild's time at no growth
 */
export function comovingLightTime (u: number, b: number, camera: number, g: number, inward: boolean) {
  const at = 1 / camera
  const schwarzschild = (inward && b > CRITICAL_IMPACT ? farLightTime(u, b, -1) : outTime(u, b)) - outTime(at, b)
  if (!(g > 0)) return schwarzschild
  if (!(g * b < 1)) return NaN
  const e = Math.sqrt(1 - g * g * b * b)
  if (!inward || b <= CRITICAL_IMPACT) return (schwarzschild - mcVittieLeg(at, u, b, e, g, 1, false)) / e
  if (!(u * u * (1 - u) > g * g)) return NaN
  const near = lightRoots(b, roots)[1]
  return (schwarzschild + mcVittieLeg(u, near, b, e, g, -1, true) - mcVittieLeg(at, near, b, e, g, 1, true)) / e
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
 * The table the card reads: LIGHT_TIME_ROWS rows of sqrt(r_s / r) from 0 to 1, each LIGHT_TIME_COLUMNS points
 * of a far camera's sweep from 0 to LIGHT_TIME_SWEEP, two numbers a point (LIGHT_TIME_CHANNELS): the far
 * camera's time from the point less the closed form (lightTimeForm), in r_s / c, and the cosine the light
 * leaves the point at (leavingCosine). Worked out once, the first time it is asked for: 83 ms in Node.
 */
export function lightTimeTable () {
  if (made) return made
  const table = new Float32Array(LIGHT_TIME_ROWS * LIGHT_TIME_COLUMNS * LIGHT_TIME_CHANNELS)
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
    }
  }
  made = table
  return table
}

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
export const LIGHT_TIME_GLSL = `  uniform sampler2D u_lightTime;   // how long a far camera's ray takes from a point to infinity over its closed form, and the cosine its light leaves the point at (light_time.ts): rows of sqrt(r_s / r) from 0 to 1, each of the ray's sweep round the hole from 0 to LIGHT_SWEEP radians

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
  // sphere, b_c a radian
  float imageTime (float far, float swept, float b, float camera) {
    float r = max(far, 1.000001);
    float u = 1.0 / r;
    vec2 at = vec2((min(swept, LIGHT_SWEEP) / LIGHT_SWEEP * LIGHT_LAST_COLUMN + 0.5) / LIGHT_COLUMNS, (sqrt(u) * LIGHT_LAST_ROW + 0.5) / LIGHT_ROWS);
    vec2 held = texture(u_lightTime, at).rg;
    float across = b * b * u * u * (1.0 - u);
    float own = (held.y < 0.0 ? -1.0 : 1.0) * sqrt(max(1.0 - across, 0.0));
    float cosine = mix(held.y, own, smoothstep(0.3, 0.6, abs(held.y)));
    float lifted = cosine > -0.5 ? 1.0 + cosine : across / (1.0 - cosine);
    float form = -r * cosine + 0.69314718 - log(r * lifted) - log(1.0 - u);
    float wound = max(swept - LIGHT_SWEEP, 0.0) * SHADOW_EDGE;
    return form + held.x + wound - legTime(b, camera);
  }

  // The growth's share of an image's light time by McVittie's clock along one leg of its ray (comovingLightTime of
  // light_time.ts says why), from 1 / "low" to 1 / "high" (low below high), "way" 1 for light moving out and -1 in:
  // the integral of g / (u (e s u + way g S)) over z = ln(u / (1 - u)) at Gauss-Legendre's eight points; a leg that
  // ends at its ray's nearest point ("turning"), where S goes to 0 as a square root, in z = z_high - span w^2
  vec4 mcVittieTerm (vec4 z, float b, float e, float way) {
    vec4 u = 1.0 / (1.0 + exp(-z));
    vec4 rise = sqrt(max(1.0 - b * b * u * u * (1.0 - u), vec4(0.0)));
    return imageGrowth / (u * max(e * sqrt(1.0 - u) * u + way * imageGrowth * rise, vec4(0.000001)));
  }

  float mcVittieLeg (float low, float high, float b, float e, float way, bool turning) {
    float zl = log(low / (1.0 - low));
    float zh = log(high / (1.0 - high));
    float span = zh - zl;
    vec4 x = 0.5 + 0.5 * vec4(0.1834346425, 0.5255324099, 0.7966664774, 0.9602898565);
    vec4 y = 1.0 - x;
    vec4 w = vec4(0.3626837834, 0.3137066459, 0.2223810345, 0.1012285363);
    if (turning) return span * (dot(w, x * mcVittieTerm(zh - span * x * x, b, e, way)) + dot(w, y * mcVittieTerm(zh - span * y * y, b, e, way)));
    return 0.5 * span * (dot(w, mcVittieTerm(zl + span * x, b, e, way)) + dot(w, mcVittieTerm(zl + span * y, b, e, way)));
  }

  // The light time of an image by McVittie's clock, the clock a place carried with the growth carries, to the camera
  // that moves with the growth (imageGrowth above 0; F41), from Schwarzschild's along the same path ("time",
  // imageTime's): (T - K+ of its legs out + K- of its legs in) / e, e = sqrt(1 - (g b)^2) (comovingLightTime of
  // light_time.ts). The place "far" from the hole, the camera "camera" from it, "swept" the far camera's sweep the
  // table reads the way the light leaves the place by (out, or in past the ray's nearest point), "traded" a primary
  // image of a place behind the camera, whose light reaches it on its way in. MCVITTIE_LOST r_s / c where no light of
  // the camera's runs so: g b at or past 1, or light moving in from past the growth's horizon, where all light moves
  // out; the past solved through it (retardedDelay) then moves back along the place's line to where its light leaves
  float mcVittieTime (float time, float far, float swept, float b, float camera, bool traded) {
    float g = imageGrowth;
    float gb = g * b;
    if (gb >= 1.0) return MCVITTIE_LOST;
    float e = sqrt(1.0 - gb * gb);
    float place = 1.0 / max(far, 1.000001);
    float at = 1.0 / camera;
    // Within the growth's horizon, f = s^2 - (g / u)^2 above 0
    bool inside = place * place * (1.0 - place) > g * g;
    if (traded) return inside ? (time + mcVittieLeg(place, at, b, e, -1.0, false)) / e : MCVITTIE_LOST;
    vec2 cell = vec2((min(swept, LIGHT_SWEEP) / LIGHT_SWEEP * LIGHT_LAST_COLUMN + 0.5) / LIGHT_COLUMNS, (sqrt(place) * LIGHT_LAST_ROW + 0.5) / LIGHT_ROWS);
    if (texture(u_lightTime, cell).g >= 0.0 || b <= SHADOW_EDGE) return (time - mcVittieLeg(at, place, b, e, 1.0, false)) / e;
    if (!inside) return MCVITTIE_LOST;
    // The ray's nearest point, the middle root of u^3 - u^2 + 1 / b^2 (raySweep's), its angle by angleOf, since a
    // card's asin is 0.00007 off near 0, a share of the angle as small as 1 / b
    float edge = min(SHADOW_EDGE / b, 1.0);
    float angle = 2.0 * angleOf(edge, sqrt(1.0 - edge * edge));
    float near = 4.0 / 3.0 * sin(1.0471976 + angle / 6.0) * sin(angle / 6.0);
    return (time + mcVittieLeg(place, near, b, e, -1.0, true) - mcVittieLeg(at, near, b, e, 1.0, true)) / e;
  }
`.replace(/LIGHT_SWEEP/g, LIGHT_TIME_SWEEP.toFixed(8))
  .replace(/LIGHT_LAST_COLUMN/g, `${LIGHT_TIME_COLUMNS - 1}.0`)
  .replace(/LIGHT_COLUMNS/g, `${LIGHT_TIME_COLUMNS}.0`)
  .replace(/LIGHT_LAST_ROW/g, `${LIGHT_TIME_ROWS - 1}.0`)
  .replace(/LIGHT_ROWS/g, `${LIGHT_TIME_ROWS}.0`)
  .replace(/SHADOW_EDGE/g, CRITICAL_IMPACT.toFixed(8))
  .replace(/MCVITTIE_LOST/g, MCVITTIE_LOST.toFixed(1))
