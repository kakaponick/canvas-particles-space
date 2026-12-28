// A neutron star's surface in numbers: a body of the list with that face (star_system.ts). The list's own pass draws it
// (neutron_shaders.ts); neutronLight there is the GLSL twin of surfaceLight, held by the mirror `neutronLight`. Laws:
// scripts/laws/bodies.mjs.
//
// - Heat (Greenstein and Hartke 1983): the crust conducts along the field, so the magnetic poles are hottest: T^4 =
//   T_pole^4 (cos^2 Θ + χ sin^2 Θ), Θ the field's angle to the normal, χ the conduction across the field over that
//   along it. At the magnetic equator Cap Contrast, T_pole / T_equator, is χ^(-1/4).
// - Field's angle: a dipole leans by tan Θ = tan θ / 2 in flat space, θ the magnetic colatitude; in the star's gravity
//   (Wasserman and Shapiro 1983) by tan Θ = (G / F) tan θ / 2 (dipoleLean). A magnetar's twist (magnetosphere.ts) leans
//   it further. The heat takes it as the lean L = (tan Θ / (tan θ / 2))^2, tabled in LEAN_CELLS cells over the cosine
//   from the magnetic pole (fillSurfaceLean in magnetosphere.ts): (G / F)^2 everywhere for the untwisted dipole.
// - Climb: a far camera sees light from R at sqrt(1 - r_s / R) of its frequency, so a black body at T as one at T
//   sqrt(1 - r_s / R) (black_body.ts).
// - Limb: I(mu) = I(1) (1 - u (1 - mu)), mu the cosine of the angle of emission; u = 3/5 for a grey atmosphere in
//   Eddington's approximation.
// - Turn: spin a/M (Black Hole Spin) and I = k M R^2 give Omega = (a/M) M / (k R^2) (geometric units), k = 0.237 (1 +
//   2.844 beta + 18.91 beta^4), beta = GM / (R c^2) (Lattimer and Schutz 2005). The equator passes a static observer at
//   Omega R / sqrt(1 - r_s / R); light leaving at xi from a motion beta is shifted by delta = sqrt(1 - beta^2) / (1 -
//   beta cos xi): Schwarzschild's bending with Doppler's shift, frame dragging left out (Poutanen and Gierlinski 2003).
//
// Lengths are in the star's radii unless a name says otherwise; `depth` is r_s / R.

import { blackBodyLight, lightLuma } from './black_body'
import { shiftedHeat } from './shift_light'
import { createSceneColor, type SceneColor } from './scene_color'
import { DEGREE, LIGHT_KM_S, PULSAR_RS_KM, holeWell } from './units'
import { FAR_SHADOW, comovingSeen } from './lens_trace'
import type { SimulationSettings } from './simulation_presets'

// Eddington's grey atmosphere: I(0) = 2/5 of I(1)
export const GREY_LIMB = 0.6
// Share of light's speed; a floor under 1 / sqrt(1 - beta^2): a real star is torn apart well before
const FASTEST = 0.99

export function starClimb (depth: number) {
  return Math.sqrt(Math.max(1 - depth, 0))
}

/** 1 + z: 1.2247 at R = 3 r_s. */
export function starRedshift (depth: number) {
  return 1 / starClimb(depth)
}

// r_s / r: a floor against log(0) at a horizon
const DEEPEST = 0.999

/**
 * A static dipole's radial field at x = r_s / r over flat space's (Wasserman and Shapiro 1983): F(x) = -(3 / x^3) (ln(1
 * - x) + x + x^2 / 2), 1 far out, 1.34 at 3 r_s. At small x it is a difference of near numbers, so three terms of its
 * series stand in, the next under 2e-9 of it.
 */
export function dipoleRadial (x: number) {
  const at = Math.min(Math.max(x, 0), DEEPEST)
  if (at < 0.001) return 1 + 0.75 * at + 0.6 * at * at
  return -3 / (at * at * at) * (Math.log(1 - at) + at + 0.5 * at * at)
}

/**
 * G / F (Wasserman and Shapiro 1983): how far the star's gravity leans a dipole's field at a surface `depth` deep, 1
 * with no depth, 1.10 at R = 3 r_s. Each part is a multiple of flat space's.
 */
export function dipoleLean (depth: number) {
  const x = Math.min(Math.max(depth, 0), DEEPEST)
  const n = Math.sqrt(1 - x)
  // G = (3 N / x^2) ((2 / x) ln(1 - x) + 1 / (1 - x) + 1), or its series where the star is shallow
  const meridian = x < 0.001 ? n * (1 + 1.5 * x + 1.8 * x * x) : 3 * n / (x * x) * (2 / x * Math.log(1 - x) + 1 / (1 - x) + 1)
  return meridian / dipoleRadial(x)
}

// Leaves a loop's place within 1e-12 of its reach
const LOOP_HALVINGS = 40

/**
 * Where the dipole's loop that crosses the magnetic equator at `reach` stands at the colatitude whose sine squared is
 * `sin2`, in the star's radii. A loop keeps its flux, sin^2 theta f(r) = f(reach), f(r) = F(depth / r) / r
 * (dipoleRadial): r = reach sin^2 theta in flat space, drawn in by the star's gravity. f falls outward, so r is found
 * by halving. Only the laws use it, as the closed form the scene's untwisted loops (magnetosphere.ts) are held to.
 */
export function dipoleLoop (sin2: number, reach: number, depth: number) {
  const flux = (r: number) => dipoleRadial(depth / r) / r
  const want = flux(reach) / Math.max(sin2, 1e-12)
  let low = Math.max(depth / DEEPEST, 1e-6)
  let high = reach
  for (let i = 0; i < LOOP_HALVINGS; i++) {
    const r = 0.5 * (low + high)
    if (flux(r) > want) low = r
    else high = r
  }
  return 0.5 * (low + high)
}

/**
 * The magnetic colatitude, radians, where the loop of `reach` leaves the surface, sin^2 theta = f(reach) / f(1): the
 * edge of its cap.
 */
export function dipoleFoot (reach: number, depth: number) {
  const top = dipoleRadial(depth / reach) / reach
  return Math.asin(Math.sqrt(Math.min(top / dipoleRadial(depth), 1)))
}

// The electron's cyclotron energy at 10^12 gauss, keV: hbar e B / (m_e c)
const CYCLOTRON_KEV = 11.577
const KEV_PER_KELVIN = 8.617333e-8
// Wien: a black body's light per frequency peaks at this many k T
const PHOTON_KT = 2.82

/**
 * A dipole's polar field of 10^`logGauss` gauss over the field whose electrons' cyclotron energy is that of the photons
 * of a black body at `kelvin`, both at the surface. Where the field, falling outward, comes down to resonance with the
 * light, the twisted loops scatter it (resonant cyclotron scattering, loopLight; magnetosphere.ts).
 */
export function resonantField (logGauss: number, kelvin: number) {
  const resonant = PHOTON_KT * KEV_PER_KELVIN * Math.max(kelvin, 1) / CYCLOTRON_KEV * 1e12
  return 10 ** logGauss / resonant
}

// Over the cosine from the magnetic pole, 0 at the equator to 1 at the pole, straight lines between; a cell is a texel
// of the last row of the merger's texture. At every star's largest twist the lean holds within 5.3e-5 of itself and (T
// / T_pole)^4 within 2.1e-5. A fill is some twenty thousand operations in a frame that moves the twist; the composite
// reads one texel a pixel whatever the count
export const LEAN_CELLS = 128

/** Filled by fillSurfaceLean (magnetosphere.ts) */
export interface StarLean {
  // (L_k, L_(k+1) - L_k) for each cell
  table: Float64Array
  // What it was filled for; `tabled` 1 from the magnetosphere's table, 0 from the untwisted dipole's closed form
  depth: number
  twist: number
  tabled: number
  // Counts the table's changes: the renderer uploads it only on one
  version: number
}

/** Flat space's dipole, 1 everywhere; filled anew before a star is drawn. */
export function createStarLean (): StarLean {
  const table = new Float64Array(2 * LEAN_CELLS)
  for (let k = 0; k < LEAN_CELLS; k++) table[2 * k] = 1
  return { table, depth: Number.NaN, twist: Number.NaN, tabled: 0, version: 0 }
}

/**
 * The lean at the cosine `c` from the magnetic north pole. neutronHeat (neutron_shaders.ts) reads its texel the same
 * way.
 */
export function surfaceLean (leans: ArrayLike<number>, c: number) {
  const x = Math.min(Math.abs(c), 1) * LEAN_CELLS
  const cell = Math.min(Math.floor(x), LEAN_CELLS - 1)
  return leans[2 * cell] + (x - cell) * leans[2 * cell + 1]
}

/**
 * (T / T_pole)^4 at the cosine `c` from the magnetic north pole: Greenstein and Hartke's law with the conduction ratio
 * `chi`, and the hot spot round the pole, whole out to the cosine `spotInside`, gone past `spotOutside`, at `spotHeat`
 * of the pole's (0: none).
 */
export function surfaceHeat (c: number, chi: number, leans: ArrayLike<number>, spotInside: number, spotOutside: number, spotHeat: number) {
  const c2 = c * c
  const along = 4 * c2 / (4 * c2 + surfaceLean(leans, c) * (1 - c2))
  const heat = along + chi * (1 - along)
  if (!(spotHeat > 0)) return heat
  const t = Math.min(Math.max((c - spotOutside) / (spotInside - spotOutside), 0), 1)
  return heat + (spotHeat - heat) * t * t * (3 - 2 * t)
}

// Places from the magnetic equator to its pole the mean below is summed over, enough for a thousandth of it
const MEAN_PLACES = 32

/** The heat of a black ball that sends as much light as the whole surface, over the pole's: the fourth root of its T^4's mean, with no hot spot. */
export function meanHeat (leans: ArrayLike<number>, chi: number) {
  let sum = 0
  for (let k = 0; k < MEAN_PLACES; k++) sum += surfaceHeat((k + 0.5) / MEAN_PLACES, chi, leans, 1, 0, 0)
  return Math.sqrt(Math.sqrt(sum / MEAN_PLACES))
}

/** Over the light at the face's middle; `mu` the cosine of the angle of emission. */
export function limbLight (mu: number, darkening: number) {
  return 1 - darkening * (1 - Math.min(Math.max(mu, 0), 1))
}

/** k = I / (M R^2) (Lattimer and Schutz 2005). */
export function inertiaShare (depth: number) {
  const beta = 0.5 * depth
  return 0.237 * (1 + 2.844 * beta + 18.91 * beta ** 4)
}

/**
 * Past a static observer at the surface, a share of light's speed, for a `spin` of a/M: (a/M) (GM / R c^2) / k over
 * sqrt(1 - r_s / R).
 */
export function equatorSpeed (spin: number, depth: number) {
  if (!(depth > 0) || !(spin > 0)) return 0
  return Math.min(spin * 0.5 * depth / inertiaShare(depth) / starClimb(depth), FASTEST)
}

// The composite pass's uniforms for the star
export interface SurfaceNumbers {
  // The pole's heat as a far camera sees it, kelvin; the conduction ratio; StarLean's table; 1 / the luminance of the
  // pole's own black body
  kelvin: number
  chi: number
  leans: ArrayLike<number>
  scale: number
  // Cosines the hot spot is whole inside and gone outside, its share of the pole's T^4 (0: none)
  spotInside: number
  spotOutside: number
  spotHeat: number
  // The equator's, over light's; the Doppler shift's multiple of nature's; Beaming (shift_light.ts); the limb's
  speed: number
  doppler: number
  beam: number
  darkening: number
  // Doublings of frequency all light gains by the camera's own climb in the holes' wells (climbSeen of shift_light.ts,
  // the composite's u_cameraClimb)
  seen: number
  // The spin's axis and the magnetic north pole, unit vectors: right, up, toward the camera
  spin: readonly number[]
  magnet: readonly number[]
}

/**
 * The light a place of the surface sends the camera, linear, into `into`: `at` the place (a unit vector from the star's
 * middle: right, up, toward the camera), `mu` the cosine of the angle of emission, `lean` that angle's sine over the
 * sine of the place's angle from the line of sight (1 where the star bends no light). Its GLSL twin is neutronLight
 * (neutron_shaders.ts).
 */
export function surfaceLight (at: readonly number[], mu: number, lean: number, s: SurfaceNumbers, into: SceneColor) {
  const c = at[0] * s.magnet[0] + at[1] * s.magnet[1] + at[2] * s.magnet[2]
  const kelvin = s.kelvin * Math.sqrt(Math.sqrt(surfaceHeat(c, s.chi, s.leans, s.spotInside, s.spotOutside, s.spotHeat)))
  let shift = 1
  if (s.speed > 0) {
    // Velocity over light's, spin x place, and its part along the light sent
    const vx = s.speed * (s.spin[1] * at[2] - s.spin[2] * at[1])
    const vy = s.speed * (s.spin[2] * at[0] - s.spin[0] * at[2])
    const vz = s.speed * (s.spin[0] * at[1] - s.spin[1] * at[0])
    shift = Math.pow(Math.sqrt(Math.max(1 - vx * vx - vy * vy - vz * vz, 0)) / (1 - lean * vz), s.doppler)
  }
  // In the surface's own frame: its motion turns the angle (aberration)
  const limb = limbLight(shift * mu, s.darkening)
  shiftedHeat(kelvin, Math.log2(Math.max(shift, 0.000001)) + s.seen, s.beam, into)
  into.r *= limb * s.scale
  into.g *= limb * s.scale
  into.b *= limb * s.scale
  return into
}

const pole = createSceneColor()

export function poleScale (poleKelvin: number) {
  return 1 / Math.max(lightLuma(blackBodyLight(poleKelvin, pole)), 1e-30)
}

/**
 * The star's own frame into `out`, in whichever frame the vectors come in (the camera's for the composite, the scene's
 * for the field's lines): out[0..2] the meridian that stood toward `ref` (fixed in the scene, not along the axis),
 * turned `turned` radians right-handed about the axis; out[3..5] the magnetic north pole, `tilt` radians from the axis
 * toward that meridian.
 */
export function starFrame (axisX: number, axisY: number, axisZ: number, refX: number, refY: number, refZ: number, turned: number, tilt: number, out: Float64Array) {
  let along = refX * axisX + refY * axisY + refZ * axisZ
  // A reference along the axis gives no meridian: one square to the axis stands in
  if (Math.abs(along) > 0.999) {
    refX = Math.abs(axisX) < 0.9 ? 1 : 0
    refY = Math.abs(axisX) < 0.9 ? 0 : 1
    refZ = 0
    along = refX * axisX + refY * axisY
  }
  let ex = refX - along * axisX
  let ey = refY - along * axisY
  let ez = refZ - along * axisZ
  const length = Math.hypot(ex, ey, ez)
  ex /= length
  ey /= length
  ez /= length
  // A quarter turn on: axis x meridian
  const nx = axisY * ez - axisZ * ey
  const ny = axisZ * ex - axisX * ez
  const nz = axisX * ey - axisY * ex
  const c = Math.cos(turned)
  const s = Math.sin(turned)
  out[0] = c * ex + s * nx
  out[1] = c * ey + s * ny
  out[2] = c * ez + s * nz
  out[3] = Math.cos(tilt) * axisX + Math.sin(tilt) * out[0]
  out[4] = Math.cos(tilt) * axisY + Math.sin(tilt) * out[1]
  out[5] = Math.cos(tilt) * axisZ + Math.sin(tilt) * out[2]
  return out
}

/**
 * One neutron star's face as a frame's image of it is drawn (neutron_shaders.ts), a star of the list (star_system.ts); the vectors
 * lie along the camera's right, down and ahead.
 */
export interface NeutronLaid {
  // r_s over its radius as Surface Bend draws it, and in truth, which its heat's field, its turn and its beams take
  neutronDepth: number
  neutronWell: number
  // The camera it is seen from: the rim's impact parameter over the camera's distance, the sine a static camera there sees the
  // rim at, tan of the angle this one does, and while it moves with the growth its g D / s
  neutronReach: number
  neutronSine: number
  neutronRim: number
  neutronCarry: number
  // The axis it turns about, its meridian and its magnetic north pole (starFrame's six numbers)
  neutronSpin: Float64Array
  neutronTurn: Float64Array
  // Its pole's heat as a far camera sees it, kelvin, 1 / the luminance of its pole's own black body, the conduction ratio, how far
  // its field leans, and in a growing space (H R / c)^2 at the surface
  neutronKelvin: number
  neutronScale: number
  neutronChi: number
  neutronLean: StarLean
  neutronGrowth: number
  // Growing space's stretch of the light of its middle, doublings, and its radius over the camera's distance
  neutronStretch: number
  neutronNear: number
  // Its hot spot, its equator's speed over light's, the Doppler shift's multiple of nature's and its limb's darkening
  neutronSpotInside: number
  neutronSpotOutside: number
  neutronSpotHeat: number
  neutronSpeed: number
  neutronDoppler: number
  neutronDarkening: number
}

export const createNeutronLaid = (lean: StarLean): NeutronLaid => ({
  neutronDepth: 0, neutronWell: 0, neutronReach: 0, neutronSine: 0, neutronRim: 0, neutronCarry: 0, neutronSpin: new Float64Array([0, -1, 0]),
  neutronTurn: new Float64Array(6), neutronKelvin: 0, neutronScale: 1, neutronChi: 1, neutronLean: lean, neutronGrowth: 0, neutronStretch: 0, neutronNear: 0, neutronSpotInside: 1,
  neutronSpotOutside: 0, neutronSpotHeat: 0, neutronSpeed: 0, neutronDoppler: 0, neutronDarkening: 0
})

/** The equator's speed of a star `depth` deep that turns once in `period` seconds, past a static observer at its surface, a share of light's. */
export function periodSpeed (period: number, depth: number) {
  if (!(depth > 0) || !(period > 0)) return 0
  return Math.min(2 * Math.PI * PULSAR_RS_KM / (depth * LIGHT_KM_S * period) / starClimb(depth), FASTEST)
}

/**
 * Lays the face of a neutron star whose surface lies `depth` deep (r_s over its radius), the camera 1 / `seenU` of its r_s off, into
 * `laid`, whose axis (neutronSpin) stands: turned `turned` radians from the meridian toward (`refX`, `refY`, `refZ`), its equator at
 * `speed` of light's. `growth` is the camera's while it moves with the growth and `lift` that well's (StepSettings), 0 else.
 */
export function layNeutronFace (
  laid: NeutronLaid, state: SimulationSettings, depth: number, seenU: number, refX: number, refY: number, refZ: number, turned: number, speed: number,
  growth: number, lift: number
) {
  // Surface Bend of nature's bending
  const bend = state.neutronBend * depth
  laid.neutronDepth = bend
  laid.neutronWell = depth
  // A static camera 1 / seenU of its r_s off gets the rim's ray at the sine b sqrt(1 - r_s / D) / D: the rim is drawn at that angle's
  // tan, as a shadow is (shadowSeen), and the nearer the camera, the less of the face it sees. One that moves with the
  // growth sees the rim where comovingSeen carries that sine (comovingShadow's law); FAR_SHADOW stands in for Infinity at
  // a hemisphere or more, or past the camera's cone. The face reads each pixel's path back by the camera's g D / s
  // (neutronCarry) and over the rim's static sine (neutronSine)
  const rimImpact = 1 / (depth * Math.sqrt(1 - depth))
  const rimSine = Math.min(rimImpact * seenU * Math.sqrt(1 - seenU), 0.999)
  laid.neutronReach = rimImpact * seenU
  laid.neutronSine = rimSine
  if (growth !== 0) {
    const rimSeen = comovingSeen(rimSine, Math.sqrt(1 - rimSine * rimSine), seenU, growth)
    laid.neutronRim = rimSeen && rimSeen.cosine > 0 ? Math.min(rimSeen.sine / rimSeen.cosine, FAR_SHADOW) : FAR_SHADOW
    laid.neutronCarry = growth / (seenU * Math.sqrt(1 - seenU))
  } else {
    laid.neutronRim = rimSine / Math.sqrt(1 - rimSine * rimSine)
    laid.neutronCarry = 0
  }
  // Turned about its axis as far as it has turned; the magnetic north pole stands Magnetic Tilt from the axis toward the
  // meridian
  const { neutronSpin: spin } = laid
  starFrame(spin[0], spin[1], spin[2], refX, refY, refZ, turned, state.neutronTilt * DEGREE, laid.neutronTurn)
  // The pole's heat seen from afar, redder by the climb as far as Surface Bend draws gravity on its light, and what
  // else the heat's law takes. In a growing space, the camera moving with the growth, the surface stands at rest in
  // Kottler's well: its clock is sqrt(holeWell) of the step's far clock, which cameraClimb is counted against, and
  // its light leaves at the angle the face works out with (H R / c)^2 there (neutronGrowth).
  // A simplification (the operator's standing word of 09.12.2026). Leaves out: past the growth's horizon nothing
  // stands at rest, so no star has its surface there; the frame draws that face dark (holeWell 0, light leaving at
  // sine 0) and the step still takes matter at it. Stops holding: a Radius past the growth's horizon of the
  // lighter hole, past 29 r_s while space grows (the comoving camera keeps g at 0.0337 or under), nearer while it
  // shrinks (g up to 0.3849, the horizon down to 1.5 r_s). Nature's law would cost: a star carried with the flow, its
  // surface moving, its own Doppler and clock, no static solution: a model of its own
  const poleKelvin = state.neutronHeat
  const grown = growth !== 0 && bend > 0
  laid.neutronKelvin = poleKelvin * (grown ? Math.sqrt(holeWell(1 / bend, lift)) : starClimb(bend))
  laid.neutronGrowth = grown ? (growth / bend) ** 2 : 0
  laid.neutronScale = poleScale(poleKelvin)
  laid.neutronChi = state.neutronCaps ** -4
  // The hot spot, whole to half its size
  const spot = state.neutronSpotSize * DEGREE
  laid.neutronSpotInside = Math.cos(0.5 * spot)
  laid.neutronSpotOutside = Math.cos(spot)
  laid.neutronSpotHeat = state.neutronSpot > 0 && poleKelvin > 0 ? (state.neutronSpot / poleKelvin) ** 4 : 0
  laid.neutronSpeed = state.neutronDoppler > 0 ? speed : 0
  laid.neutronDoppler = state.neutronDoppler
  laid.neutronDarkening = state.neutronShade
}

// Radians, kept by the scene between frames (its `own`); Star Phase is added where it is read
export interface NeutronTurn {
  neutronTurned: number
}

/** Turns the neutron stars up by `dt` seconds at Star Turn */
export function turnNeutron (own: NeutronTurn, state: SimulationSettings, dt: number) {
  own.neutronTurned = (own.neutronTurned + dt * state.neutronTurn * 2 * Math.PI) % (2 * Math.PI)
}
