// The traced disc: where a ray of the Ray Traced lens (lens_trace.ts) crosses the main hole's equator, and how far out.
// DISC_GLSL of disc_glsl.ts runs the same steps under the same names for every pixel, checked against this
// double-precision copy.
//
// Past a hole that does not spin a ray stays in the plane of the camera, the hole and its direction. Followed back it
// sweeps phi round the hole, 0 at the camera, with (du/dphi)^2 = 1/b^2 - u^2 + u^3 = (u - u1)(u - u2)(u - u3), u = 1 /
// r in Schwarzschild radii. The equator cuts that plane in a line through the hole, so the ray crosses it at phi0, phi0
// + pi, phi0 + 2 pi and so on until it falls in or goes off to infinity; r there is a closed form in Jacobi's
// functions:
// - a ray that turns (b above the photon sphere's, real roots u1 < 0 < u2 <= u3): u = u1 + (u2 - u1) sn^2(K - gamma
//   (phi - phiClosest)), gamma = sqrt(u3 - u1) / 2, parameter (u2 - u1) / (u3 - u1), K its quarter period; u2, the
//   nearest, at phiClosest, 0 at the sweep's end. Roots and sweep are traceSweep's, none a small difference of two
//   large numbers
// - a ray that falls in, or faces away and only climbs out (b below it: real u1 < 0, complex m +- i n): u = u1 + A (1 -
//   cn(w)) / (1 + cn(w)), A^2 = (m - u1)^2 + n^2, w = wCamera +- sqrt(A) phi, parameter (A + m - u1) / (2A) (Byrd and
//   Friedman 239.00); u runs from u1 at w = 0 to infinity at w = 2K, and falls in at u = 1, the horizon
// Jacobi's functions come from the descending chain of arithmetic and geometric means (Numerical Recipes' sncndn, fixed
// count), which takes the parameter's complement, never written as 1 less something near 1: gap / (u3 - u1) for a ray
// that turns, n^2 / (2 A (A + m - u1)) otherwise, both small by themselves near the photon sphere.
import { carlsonRF } from './quadrature'
import { CRITICAL_IMPACT, LAST_ORBIT, SHADOW_RADII } from './units'
import { holeFrame } from './camera_pose'
import { FLOW_KEYS, type FlowSettings } from './flows'
import { discAxisOfSpin } from './disc_kerr'
import { discHeatPeak, discSpin } from './disc_heat'
import { lastOrbit } from './kerr_orbit'
import { heatScale } from './shift_light'
import type { SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'

// The disc's direct picture, light that went round under the hole, the first of the thin rings
export const DISC_CROSSINGS = 3
// Steps of the chain of means: 6 hold float precision down to a complement of 1e-6, a ray about a millionth of the
// shadow's radius off its edge
export const DISC_MEANS = 6
// Texels per side of the equator's map the flows are drawn into, spanning the traced flows' outer edge each way. 1024
// holds a disc to 5.6 black hole radii at 90 texels a radius, about a texel a screen pixel for a hole 10% of a 1080p
// frame high; the far side's arch magnifies little more. The map is drawn face on, several times the area it covers on
// screen near edge-on, so its fill is the disc's price: 2048 is four times it, 2.2 ms a frame more at 1920x1080 for a
// disc of 30 000 particles, for streaks a little sharper
export const DISC_MAP_SIZE = 1024

// Chain of means for a parameter of this complement: the a's, the square roots of the b's and the last mean; K = PI /
// (2 end)
function means (complement: number, steps: number) {
  const meanA: number[] = []
  const meanB: number[] = []
  let a = 1
  let c = 1
  for (let i = 0; i < steps; i++) {
    meanA.push(a)
    complement = Math.sqrt(complement)
    meanB.push(complement)
    c = 0.5 * (a + complement)
    complement *= a
    a = c
  }
  return { meanA, meanB, end: c }
}

type Means = ReturnType<typeof means>

// sn and cn for an argument within a quarter period of 0, by the chain worked back from its end
function jacobiNear (t: number, chain: Means) {
  const angle = chain.end * t
  const sine = Math.sin(angle)
  const side = sine < 0 ? -1 : 1
  let a = Math.cos(angle) / (side * Math.max(Math.abs(sine), 1e-300))
  let c = chain.end * a
  let dn = 1
  for (let i = chain.meanA.length - 1; i >= 0; i--) {
    const b = chain.meanA[i]
    a *= c
    c *= dn
    dn = (chain.meanB[i] + a) / (b + a)
    a = c / b
  }
  const sn = side / Math.sqrt(c * c + 1)
  return { sn, cn: c * sn }
}

// sn and cn for any argument: whole half periods 2K come off it, each turning the sign of both
function jacobi (t: number, chain: Means) {
  const half = Math.PI / chain.end
  const halves = Math.floor(t / half + 0.5)
  const near = jacobiNear(t - half * halves, chain)
  const sign = halves % 2 === 0 ? 1 : -1
  return { sn: near.sn * sign, cn: near.cn * sign }
}

export interface DiscRay {
  // true: the ray turns round the hole and goes off; false: it falls in, or faces away and climbs out
  turns: boolean
  // Smallest root; the Jacobi function's factor: u2 - u1 for a ray that turns, A otherwise
  u1: number
  scale: number
  chain: Means
  // A ray that turns: gamma, the angle of its closest approach, the angle it is gone at. One that does not: sqrt(A)
  // times +1 inward or -1 outward, w at the camera, 2K
  rate: number
  start: number
  end: number
  inward: boolean
}

/**
 * Orbit of the ray leaving a camera 1 / u Schwarzschild radii out at slope = tan(theta / 2), theta from the hole's
 * direction, as the Ray Traced lens measures a pixel. A turning ray takes traceSweep's roots; one aimed inside the
 * photon sphere is followed in, not taken just outside it
 */
export function discRay (slope: number, u: number, steps = 16): DiscRay {
  const sine = 2 * slope / (1 + slope * slope)
  const inward = slope < 1
  const b = Math.max(sine / (u * Math.sqrt(1 - u)), 1e-4)
  if (b > CRITICAL_IMPACT) {
    const angle = 2 * Math.asin(CRITICAL_IMPACT / b)
    const sixth = Math.sin(angle / 6)
    const u1 = -4 / 3 * Math.sin(Math.PI / 3 - angle / 6) * sixth
    const u2 = 4 / 3 * Math.sin(Math.PI / 3 + angle / 6) * sixth
    const gap = 2 / Math.sqrt(3) * Math.sin(Math.PI / 3 - angle / 3)
    const spread = u2 - u1
    const away = 2 * Math.sqrt(u2) * carlsonRF(-u1 * gap, spread * gap, (gap + u2) * spread)
    const cotangent = (1 - slope * slope) / (2 * slope)
    const left = u * u * (1 - u) * cotangent * cotangent / ((u - u1) * (u2 + gap - u))
    const near = 2 * Math.sqrt(left) * carlsonRF((u - u1) * gap, spread * gap, (gap + left) * spread)
    const closest = inward ? near : -near
    return {
      turns: true, u1, scale: spread, chain: means(gap / (gap + spread), steps),
      rate: 0.5 * Math.sqrt(gap + spread), start: closest, end: closest + away, inward
    }
  }
  // Real root of u^3 - u^2 + 1/b^2 (-1/3 on the photon sphere): 1/3 - cosh(y / 3) 2/3, cosh y = 13.5 / b^2 - 1, the
  // cosh written through the exponential
  const x = 13.5 / (b * b) - 1
  const grown = Math.cbrt(x + Math.sqrt((13.5 / (b * b) - 2) * (x + 1)))
  const u1 = (1 - grown - 1 / grown) / 3
  // The other roots are m +- i n; A^2 = (m - u1)^2 + n^2 = u1 (3 u1 - 2); the parameter's complement, (A - (m - u1)) /
  // 2A, from n^2 = (1 - u1)(-3 u1 - 1) / 4, so it is no difference
  const scale = Math.sqrt(u1 * (3 * u1 - 2))
  const lift = 0.5 * (1 - 3 * u1)
  const n2 = 0.25 * (1 - u1) * (-3 * u1 - 1)
  const complement = n2 / (2 * scale * (scale + lift))
  const chain = means(complement, steps)
  const quarter = 0.5 * Math.PI / chain.end
  // w at the camera: cn(w) = (A - d) / (A + d), d = u - u1, and w = F(am, k), the integral by R_F; past a
  // quarter period it is 2K less the same
  const d = u - u1
  const cosAm = (scale - d) / (scale + d)
  const sinAm = 2 * Math.sqrt(scale * d) / (scale + d)
  const part = sinAm * carlsonRF(cosAm * cosAm, complement + (1 - complement) * cosAm * cosAm, 1)
  const start = cosAm >= 0 ? part : 2 * quarter - part
  return { turns: false, u1, scale, chain, rate: Math.sqrt(scale) * (inward ? 1 : -1), start, end: 2 * quarter, inward }
}

/**
 * The ray's distance, Schwarzschild radii, `phi` radians round from the camera; 0 once gone off to infinity or through
 * the horizon
 */
export function discRadius (ray: DiscRay, phi: number) {
  if (ray.turns) {
    if (phi >= ray.end) return 0
    const t = 0.5 * Math.PI / ray.chain.end - ray.rate * (phi - ray.start)
    const sn = jacobi(t, ray.chain).sn
    const u = ray.u1 + ray.scale * sn * sn
    return u > 0 ? 1 / u : 0
  }
  const w = ray.start + ray.rate * phi
  if (w >= ray.end || w <= 0) return 0
  const cn = jacobi(w, ray.chain).cn
  const u = ray.u1 + ray.scale * (1 - cn) / (1 + cn)
  if (ray.inward ? u > 1 : u <= 0) return 0
  return 1 / u
}

/**
 * Equator crossings, nearest first: radius (0: none) and angle round from the camera. `across`, `ahead`: the parts of
 * the equator's axis along the pixel's direction from the hole on screen and along the line from the hole to the
 * camera; crossed where cos(phi) ahead + sin(phi) across = 0, first in (0, pi]
 */
export function discCrossings (slope: number, u: number, across: number, ahead: number) {
  const ray = discRay(slope, u)
  let first = Math.atan2(ahead, -across)
  if (first <= 0) first += Math.PI
  const crossings: { radius: number, phi: number }[] = []
  for (let i = 0; i < DISC_CROSSINGS; i++) {
    const phi = first + i * Math.PI
    crossings.push({ radius: discRadius(ray, phi), phi })
  }
  return crossings
}

/**
 * 1 if the light crossing the equator `phi` radians round climbs out on its way to the camera, -1 if it falls: the
 * reverse of the ray followed back. A ray that turns, followed back, falls before its closest approach and climbs
 * after; one that does not keeps its way
 */
export function discRising (ray: DiscRay, phi: number) {
  if (ray.turns) return phi < ray.start ? 1 : -1
  return ray.inward ? 1 : -1
}

/**
 * Shift g (above 1 bluer and brighter), seen far away, of light from disc gas `r` M out, for a photon of angular
 * momentum `ell` about the orbit's axis and p_r `pr` (per unit energy at infinity, + climbing out), with the equator's
 * spin `a` along that axis and its last stable orbit at x0^2 M (disc_heat.ts, discSpin).
 * - outside it, a circular orbit: g = r^(3/4) sqrt(r^(3/2) - 3 r^(1/2) + 2 a) / (r^(3/2) + a - ell) (Cunningham 1975)
 * - inside, plunging with that orbit's E and L: g = 1 / (u^t - p_r u^r - ell u^phi), Kerr's equatorial u^t, u^phi, u^r
 *   for E and L (Bardeen, Press and Teukolsky 1972). The two meet at the last orbit, where u^r is 0
 * - 0 where Delta is: the gas there sends nothing out
 */
export function discShift (r: number, ell: number, pr: number, a: number, x0: number) {
  const x = Math.sqrt(r)
  if (x >= x0) return x * Math.sqrt(x * (x * x * x - 3 * x + 2 * a)) / (x * x * x + a - ell)
  const scale = x0 * Math.sqrt(x0 * (x0 * x0 * x0 - 3 * x0 + 2 * a))
  const energy = (x0 * x0 * x0 - 2 * x0 + a) / scale
  const turn = (x0 * x0 * x0 * x0 - 2 * a * x0 + a * a) / scale
  // Delta as (r - r+)(r - r-), which keeps its digits beside the horizon
  const outer = 1 + Math.sqrt(1 - a * a)
  const delta = (r - outer) * (r - a * a / outer)
  if (delta <= 0) return 0
  const time = ((r * r + a * a + 2 * a * a / r) * energy - 2 * a * turn / r) / delta
  const around = ((1 - 2 / r) * turn + 2 * a * energy / r) / delta
  // The plunge's R(r) = [E (r^2 + a^2) - a L]^2 - Delta [r^2 + (L - a E)^2] = r (1 - E^2)(r_ms - r)^3: R, its rate and
  // curvature vanish at the last orbit, where 1 - E^2 = 2 / (3 r_ms). Factored, it is no difference of two large
  // numbers there
  const edge = x0 * x0
  const fall = -Math.sqrt(Math.max(r * 2 / (3 * edge) * (edge - r) ** 3, 0)) / (r * r)
  return Math.max(1 / (time - pr * fall - ell * around), 0)
}

// The composite's fields layTracedDisc writes and reads
export interface TracedDiscLaid {
  traceU: number
  horizon: number
  discTurn: Float32Array
  discSeen: Float32Array
  discCarried: Float32Array
  discBeside: Float32Array
  discShare: number
  discReach: number
  discHide: number
  discDoppler: number
  discTint: number
  discHeat: number
  discHeatScale: number
  discLast: number
  discPeak: number
  discSpin: number
}

const looks = new Float64Array(9)

// `from` (three numbers from `at`, along the camera's right, down and ahead) along the right, down and ahead of the line to
// the hole (`looks`: holeFrame), over `unit`, into `out` from `to`
function alongLine (from: ArrayLike<number>, at: number, unit: number, out: Float32Array, to: number) {
  for (let i = 0; i < 3; i++) {
    const row = i === 0 ? 3 : i === 1 ? 6 : 0
    out[to + i] = (looks[row] * from[at] + looks[row + 1] * from[at + 1] + looks[row + 2] * from[at + 2]) / unit
  }
}

// Lays the traced disc on the composite: which flows, the map's reach and turn, the gas round the spin, all along the line
// to the hole, the plane square to which its rays are measured on. `holeX`, `holeY`: the hole's place from the middle of the
// picture, CSS pixels at the focal length; `spinTilt`, `spinAxis`: its spin as that line sees it (spinsAtHoles).
// discAxis, heatScratch: the scene's scratch for the disc's axis and its black body's colour
export function layTracedDisc (
  composite: TracedDiscLaid, flows: readonly FlowSettings[], state: SimulationSettings, settings: { ride: number, focal: number },
  massShare: number, placeRadius: number, spin: number, spinTilt: number, spinAxis: number, discAxis: Float64Array,
  heatScratch: SceneColor, holeX: number, holeY: number
): void {
  // Takes the flows in the main hole's equator (ride > 0: laid on the sheet). Seen along the lens's light paths, so it
  // needs that lens and a hole in front of the camera. Radii and map are the hole's: round a planet lighter than the
  // hole the flows stay strokes. It turns the way the brightest flow does
  const traceShare = composite.traceU > 0 && composite.horizon > 0 && massShare >= 1 ? state.flowTrace : 0
  let discReach = 0
  let discBrightest = 0
  let discSense = 1
  for (let slot = 0; slot < FLOW_KEYS.length; slot++) {
    const keys = FLOW_KEYS[slot]
    const flow = flows[slot]
    // A flow that turned round the second hole or the centre keeps the plane it lay in once the two are one (layFlows)
    const around = placeRadius > 0 ? state[keys.pair] : -1
    const traced = traceShare > 0 && flow.brightness > 0 && flow.count > 0 && around <= -1 && state[keys.tilt] === 0 && state[keys.face] === 0 && !(settings.ride > 0)
    flow.traced = traced ? traceShare : 0
    if (!traced) continue
    const from = state[keys.from]
    discReach = Math.max(discReach, Math.max(from, state[keys.to]) * (1 + 0.5 * state[keys.spread] / from))
    if (flow.brightness > discBrightest) {
      discBrightest = flow.brightness
      discSense = state[keys.swirl] < 0 ? -1 : 1
      // The equator as the camera sees it is the turn of a flow that does not tilt; the axis the matter
      // turns about anticlockwise is against the way the equator faces for a positive Swirl
      const turn = flow.turn
      const discTurn = composite.discTurn
      for (let i = 0; i < 6; i++) discTurn[i] = turn[i]
      for (let i = 6; i < 9; i++) discTurn[i] = -discSense * turn[i]
      // Along the line to the hole: its first two directions, the gas's axis and the way it faces; and what a pair makes of
      // its light, the hole's motion and the other hole, in the main one's r_s (carryFlow of flows.ts)
      holeFrame(holeX, holeY, settings.focal, looks)
      for (let row = 0; row < 9; row += 3) alongLine(discTurn, row, 1, composite.discSeen, row)
      alongLine(turn, 6, 1, composite.discSeen, 9)
      alongLine(flow.carried, 0, 1, composite.discCarried, 0)
      composite.discCarried[3] = flow.carried[3]
      const unit = flow.hole / SHADOW_RADII
      alongLine(flow.beside, 0, unit, composite.discBeside, 0)
      composite.discBeside[3] = flow.beside[3] / unit
    }
  }
  composite.discShare = discReach > 0 ? traceShare : 0
  // A stroke's width of room past the farthest edge
  composite.discReach = discReach * 1.02
  composite.discHide = state.flowTraceHide
  composite.discDoppler = state.flowTraceDoppler
  composite.discTint = state.flowTraceTint
  composite.discHeat = state.flowTraceHeat
  composite.discHeatScale = heatScale(state.discKelvin, heatScratch)
  // The gas: inner edge at the last stable orbit of the disc's tilt, z of its axis in the spin's frame (discAxisOfSpin)
  // being that tilt's cosine; heat at the equator's spin with that edge (disc_heat.ts)
  if (composite.discShare > 0) {
    const turn = composite.discSeen
    discAxis[0] = turn[6]
    discAxis[1] = turn[7]
    discAxis[2] = turn[8]
    discAxisOfSpin(discAxis, spinTilt, spinAxis, discAxis)
    composite.discLast = spin > 0 ? lastOrbit(spin, discAxis[2]) : LAST_ORBIT
    composite.discPeak = discHeatPeak(composite.discLast)
    composite.discSpin = discSpin(composite.discLast)
  }
}
