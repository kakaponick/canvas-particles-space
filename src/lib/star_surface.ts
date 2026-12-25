// A neutron star's surface (Neutron Star above 0), in numbers: the heat its crust has under its field, its
// light's climb out of the star's well, how its face darkens toward the limb, and how fast its equator
// moves. The composite pass draws it (neutronStar in composite_bodies.ts; neutronLight there is the GLSL twin
// of surfaceLight here, and the mirror `neutronLight` holds the two together); advance works out the numbers
// it is handed, and its laws are in scripts/laws/bodies.mjs.
//
// - The heat. Heat leaves the core through the crust along the magnetic field far more easily than across
//   it, so where the field stands upright, at the magnetic poles, the surface is hottest (Greenstein and
//   Hartke 1983): T^4 = T_pole^4 (cos^2 Θ + χ sin^2 Θ), Θ the field's angle to the surface's normal and χ
//   the ratio of the conduction across the field to that along it. At the magnetic equator the field lies
//   along the surface, so Cap Contrast, T_pole / T_equator, is χ^(-1/4).
// - The field's angle. A dipole's field leans from the normal by tan Θ = tan θ / 2 in flat space, θ the
//   magnetic colatitude. In the star's own gravity (Wasserman and Shapiro 1983) its radial part is F times
//   flat space's and its part along the meridian G times, so tan Θ = (G / F) tan θ / 2 (dipoleLean). A
//   magnetar's currents twist the field (magnetosphere.ts): its part round the axis leans it further and its
//   flux swells, so the angle is the twisted field's own, read from its solution at the surface. The heat is
//   handed it as the field's lean, L = (tan Θ / (tan θ / 2))^2, at each cosine from the magnetic pole, in a
//   table of LEAN_CELLS cells (fillSurfaceLean in magnetosphere.ts): (G / F)^2 everywhere for the untwisted
//   dipole.
// - The climb. Light leaving the surface at R reaches a far camera with its frequency sqrt(1 - r_s / R) of
//   its own, 1 / (1 + z): a black body at T is seen as one at T sqrt(1 - r_s / R) (black_body.ts).
// - The limb. An atmosphere sends I(mu) = I(1) (1 - u (1 - mu)), mu the cosine of the angle the light
//   leaves the surface at: a grey atmosphere in Eddington's approximation has u = 3/5.
// - The turn. A star of spin a/M (Black Hole Spin) and moment of inertia I = k M R^2 turns at
//   Omega = (a/M) M / (k R^2) (geometric units), k = 0.237 (1 + 2.844 beta + 18.91 beta^4) with beta =
//   GM / (R c^2) the fit Lattimer and Schutz (2005) give for the stars nuclear matter makes. Its equator moves
//   past a static observer at Omega R / sqrt(1 - r_s / R), and a place moving at beta, its light leaving at
//   xi from that motion, is seen shifted by delta = sqrt(1 - beta^2) / (1 - beta cos xi): Schwarzschild's
//   bending and Doppler's shift, the drag of space round the star left out (Poutanen and Gierlinski 2003).
//
// Lengths are in the star's own radius unless a name says otherwise; `depth` is r_s / R.

import { blackBodyLight, lightLuma } from './black_body'
import { shiftedHeat } from './shift_light'
import { createSceneColor, type SceneColor } from './scene_color'
import { surfaceDepth, surfaceEdge } from './ray_image'
import { CRITICAL_IMPACT, DEGREE, holeWell } from './units'
import { FAR_SHADOW, comovingSeen } from './lens_trace'
import type { SimulationSettings } from './simulation_presets'

// Eddington's grey atmosphere: the share of its light the limb loses toward the rim, I(0) = 2/5 of I(1)
export const GREY_LIMB = 0.6
// The fastest an equator is drawn turning, a share of light's speed: a star spun past it would have torn
// itself apart well before (a floor against 1 / sqrt(1 - beta^2) at light's speed)
const FASTEST = 0.99

/** The share of its own frequency light leaving the surface keeps at a far camera: sqrt(1 - r_s / R). */
export function starClimb (depth: number) {
  return Math.sqrt(Math.max(1 - depth, 0))
}

/** 1 + z of light leaving a surface `depth` deep (r_s / R): 1.2247 at R = 3 r_s. */
export function starRedshift (depth: number) {
  return 1 / starClimb(depth)
}

// The deepest a dipole's field is read at, r_s / r: a floor against the logarithm of nothing at a horizon
const DEEPEST = 0.999

/**
 * A static dipole's radial field at x = r_s / r over flat space's, F(x) = -(3 / x^3) (ln(1 - x) + x + x^2 /
 * 2) (Wasserman and Shapiro 1983): 1 far out, 1.34 at 3 r_s. It is a small difference of near numbers where
 * x is small, so its series is read there, the first three terms, whose next lies under 2e-9 of it.
 */
export function dipoleRadial (x: number) {
  const at = Math.min(Math.max(x, 0), DEEPEST)
  if (at < 0.001) return 1 + 0.75 * at + 0.6 * at * at
  return -3 / (at * at * at) * (Math.log(1 - at) + at + 0.5 * at * at)
}

/**
 * How far the star's own gravity leans a dipole's field at its surface from where flat space has it, G / F
 * (Wasserman and Shapiro 1983): the field's part along the meridian over its radial part, each as a multiple
 * of flat space's, at a surface `depth` deep (r_s / R, below 1). 1 with no depth; 1.10 at R = 3 r_s.
 */
export function dipoleLean (depth: number) {
  const x = Math.min(Math.max(depth, 0), DEEPEST)
  const n = Math.sqrt(1 - x)
  // The meridian's part: (3 N / x^2) ((2 / x) ln(1 - x) + 1 / (1 - x) + 1), and its series where the star is
  // shallow, as the radial part's
  const meridian = x < 0.001 ? n * (1 + 1.5 * x + 1.8 * x * x) : 3 * n / (x * x) * (2 / x * Math.log(1 - x) + 1 / (1 - x) + 1)
  return meridian / dipoleRadial(x)
}

// Halvings that find where a dipole's loop stands at a colatitude: forty leave it within 1e-12 of its reach
const LOOP_HALVINGS = 40

/**
 * Where a dipole's loop stands at the magnetic colatitude whose sine squared is `sin2`: its distance from the
 * star's middle, in the star's radii, for the loop that crosses the magnetic equator `reach` radii out, round
 * a star `depth` deep (r_s / R). A loop is a line of the field's flux, sin^2 theta f(r) = f(reach), f(r) =
 * F(depth / r) / r (dipoleRadial): in flat space r = reach sin^2 theta, and the star's gravity, which
 * strengthens the field near it, draws the loop in toward it. f falls outward, so r is found by halving. The
 * closed form the untwisted loops the scene lays (magnetosphere.ts) are held to; the scene lays none by it.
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
 * The magnetic colatitude, radians, at which the dipole's loop that crosses the magnetic equator `reach` radii
 * out leaves the surface of a star `depth` deep: sin^2 theta = f(reach) / f(1). Its cap is inside it.
 */
export function dipoleFoot (reach: number, depth: number) {
  const top = dipoleRadial(depth / reach) / reach
  return Math.asin(Math.sqrt(Math.min(top / dipoleRadial(depth), 1)))
}

// The electron's cyclotron energy in a field of 10^12 gauss, keV: hbar e B / (m_e c)
const CYCLOTRON_KEV = 11.577
// Boltzmann's constant, keV a kelvin
const KEV_PER_KELVIN = 8.617333e-8
// The energy at which a black body's light per frequency peaks, in k T (Wien's law)
const PHOTON_KT = 2.82

/**
 * How many times the field that resonates with the star's light a dipole of 10^`logGauss` gauss at its pole
 * is: the field whose electrons' cyclotron energy is the energy of the photons of a black body at `kelvin`,
 * both at the surface. Out along its loops the field falls, and the light loses energy as it climbs, as the
 * star's magnetosphere has them (magnetosphere.ts); where the field comes down to the one the light resonates
 * with there, the twisted loops scatter the surface's light (resonant cyclotron scattering, loopLight).
 */
export function resonantField (logGauss: number, kelvin: number) {
  const resonant = PHOTON_KT * KEV_PER_KELVIN * Math.max(kelvin, 1) / CYCLOTRON_KEV * 1e12
  return 10 ** logGauss / resonant
}

// The cells of the table of the field's lean at the surface, over the cosine from the magnetic pole from 0 at
// the magnetic equator to 1 at the pole: a cell is one texel of the composite's (the merger's texture's last row), and the lean
// between its points is a straight line. At every star's largest twist that holds the lean within 5.3e-5 of
// itself and the heat, (T / T_pole)^4, within 2.1e-5. Its fill is some twenty thousand operations in a frame
// that moves the twist; the composite reads one texel a pixel of the star whatever their number
export const LEAN_CELLS = 128

/** A table of the field's lean at a star's surface (fillSurfaceLean in magnetosphere.ts), with what it is of. */
export interface StarLean {
  // Each cell's lean at its start and its step to the next cell's: (L_k, L_(k+1) - L_k), k = 0 .. LEAN_CELLS - 1
  table: Float64Array
  // The star's depth (r_s / R) and the twist it was filled for, and 1 when it was filled from the
  // magnetosphere's table, 0 for the untwisted dipole's closed form
  depth: number
  twist: number
  tabled: number
  // Counts the changes of the table, so the renderer sends it up only when it changed
  version: number
}

/** A table of the lean of flat space's dipole, 1 everywhere, filled anew before a star is drawn. */
export function createStarLean (): StarLean {
  const table = new Float64Array(2 * LEAN_CELLS)
  for (let k = 0; k < LEAN_CELLS; k++) table[2 * k] = 1
  return { table, depth: Number.NaN, twist: Number.NaN, tabled: 0, version: 0 }
}

/**
 * The field's lean at a place of the surface whose cosine from the magnetic north pole is `c`, read from its
 * table `leans` (StarLean): the cell of |c| and the straight line through its ends. neutronHeat
 * (composite_bodies.ts) reads it from its texel the same way.
 */
export function surfaceLean (leans: ArrayLike<number>, c: number) {
  const x = Math.min(Math.abs(c), 1) * LEAN_CELLS
  const cell = Math.min(Math.floor(x), LEAN_CELLS - 1)
  return leans[2 * cell] + (x - cell) * leans[2 * cell + 1]
}

/**
 * The share of its pole's fourth power of heat a place of the surface has, (T / T_pole)^4, for `c` the
 * cosine of its angle from the magnetic north pole: Greenstein and Hartke's law with the conduction ratio
 * `chi`, the field leaning from the normal as its table `leans` says (surfaceLean), and the hot spot round
 * the north pole, whole out to the cosine `spotInside`, gone past `spotOutside`, at `spotHeat` of the pole's
 * (0: none).
 */
export function surfaceHeat (c: number, chi: number, leans: ArrayLike<number>, spotInside: number, spotOutside: number, spotHeat: number) {
  const c2 = c * c
  const along = 4 * c2 / (4 * c2 + surfaceLean(leans, c) * (1 - c2))
  const heat = along + chi * (1 - along)
  if (!(spotHeat > 0)) return heat
  const t = Math.min(Math.max((c - spotOutside) / (spotInside - spotOutside), 0), 1)
  return heat + (spotHeat - heat) * t * t * (3 - 2 * t)
}

/** The light the face sends at `mu`, the cosine of the angle it leaves the surface at, over its middle's. */
export function limbLight (mu: number, darkening: number) {
  return 1 - darkening * (1 - Math.min(Math.max(mu, 0), 1))
}

/** I / (M R^2) of a neutron star `depth` deep (Lattimer and Schutz 2005). */
export function inertiaShare (depth: number) {
  const beta = 0.5 * depth
  return 0.237 * (1 + 2.844 * beta + 18.91 * beta ** 4)
}

/**
 * How fast the equator of a star of spin `spin` (a/M) moves past a static observer at its surface, a share
 * of light's speed, at a surface `depth` deep: (a/M) (GM / R c^2) / k over sqrt(1 - r_s / R).
 */
export function equatorSpeed (spin: number, depth: number) {
  if (!(depth > 0) || !(spin > 0)) return 0
  return Math.min(spin * 0.5 * depth / inertiaShare(depth) / starClimb(depth), FASTEST)
}

// What surfaceLight is handed: the numbers the composite pass is handed for the star (its uniforms)
export interface SurfaceNumbers {
  // The pole's heat as a far camera sees it, kelvin; the conduction ratio; the table of the field's lean at
  // the surface (StarLean's); what the light is multiplied by (1 / the luminance of the pole's own black body)
  kelvin: number
  chi: number
  leans: ArrayLike<number>
  scale: number
  // The hot spot: the cosines out to which it is whole and past which it is gone, its share of the pole's
  // fourth power of heat (0: none)
  spotInside: number
  spotOutside: number
  spotHeat: number
  // The equator's speed, the Doppler shift's multiple of nature's, Beaming (shift_light.ts), the limb's
  // darkening
  speed: number
  doppler: number
  beam: number
  darkening: number
  // The doublings all light reaches the camera bluer by for its own climb out of the holes' wells (climbSeen of
  // shift_light.ts), the composite's u_cameraClimb
  seen: number
  // The spin's axis and the magnetic north pole, unit vectors in the camera's right, up and toward it
  spin: readonly number[]
  magnet: readonly number[]
}

/**
 * The light a place of the surface sends the camera, made linear, into `into`: `at` the place (a unit vector
 * from the star's middle, right, up and toward the camera), `mu` the cosine of the angle its light leaves
 * the surface at, `lean` the sine of that angle over the sine of the place's angle from the line to the
 * camera (1 where the star bends no light), and shifted by the camera's own climb (`seen`). The GLSL twin is
 * neutronLight (composite_bodies.ts).
 */
export function surfaceLight (at: readonly number[], mu: number, lean: number, s: SurfaceNumbers, into: SceneColor) {
  const c = at[0] * s.magnet[0] + at[1] * s.magnet[1] + at[2] * s.magnet[2]
  const kelvin = s.kelvin * Math.sqrt(Math.sqrt(surfaceHeat(c, s.chi, s.leans, s.spotInside, s.spotOutside, s.spotHeat)))
  let shift = 1
  if (s.speed > 0) {
    // The place's velocity over light's, spin x place, and its part along the light it sends
    const vx = s.speed * (s.spin[1] * at[2] - s.spin[2] * at[1])
    const vy = s.speed * (s.spin[2] * at[0] - s.spin[0] * at[2])
    const vz = s.speed * (s.spin[0] * at[1] - s.spin[1] * at[0])
    shift = Math.pow(Math.sqrt(Math.max(1 - vx * vx - vy * vy - vz * vz, 0)) / (1 - lean * vz), s.doppler)
  }
  // The limb's darkening goes by the angle in the surface's own frame, which its motion turns (aberration)
  const limb = limbLight(shift * mu, s.darkening)
  shiftedHeat(kelvin, Math.log2(Math.max(shift, 0.000001)) + s.seen, s.beam, into)
  into.r *= limb * s.scale
  into.g *= limb * s.scale
  into.b *= limb * s.scale
  return into
}

const pole = createSceneColor()

/** What the light of the star's face is multiplied by: 1 / the luminance of its pole's own black body. */
export function poleScale (poleKelvin: number) {
  return 1 / Math.max(lightLuma(blackBodyLight(poleKelvin, pole)), 1e-30)
}

/**
 * The star's own frame this frame, written into `out`: its meridian that stood toward `ref` (a direction
 * fixed in the scene, not along the axis), turned `turned` radians about the spin's `axis` the right-handed
 * way, in out[0..2], and the magnetic north pole, `tilt` radians from the axis toward that meridian, in
 * out[3..5]. Every vector is in one frame, whichever the caller's: the camera's for the composite, the
 * scene's for the field's lines.
 */
export function starFrame (axisX: number, axisY: number, axisZ: number, refX: number, refY: number, refZ: number, turned: number, tilt: number, out: Float64Array) {
  let along = refX * axisX + refY * axisY + refZ * axisZ
  // A reference along the axis gives no meridian: the one square to both it and the axis's own first
  // direction stands in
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
  // The meridian a quarter turn on, axis x meridian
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


// What a neutron star's face hands the composite (CompositeSettings of particle_renderer.ts holds it)
export interface NeutronLaid {
  neutronDepth: number
  neutronEdge: number
  neutronReach: number
  neutronSine: number
  neutronRim: number
  neutronCarry: number
  neutronRadius: number
  neutronSpin: Float64Array
  neutronMagnet: Float64Array
  neutronKelvin: number
  neutronGrowth: number
  neutronScale: number
  neutronChi: number
  neutronSpotInside: number
  neutronSpotOutside: number
  neutronSpotHeat: number
  neutronSpeed: number
  neutronDoppler: number
  neutronDarkening: number
}

// How far the neutron star has turned, kept by the scene from one frame to the next (its `own`), in radians; Star
// Phase is added to it where it is read
export interface NeutronTurn {
  neutronTurned: number
}

// The step's numbers the neutron star's face reads (StepSettings of particle_simulation.ts holds them)
export interface NeutronSettings {
  lensGrowth: number
  focal: number
  holeLift: number
}

/**
 * Lays a frame's neutron star in the hole's stead, a stage of advance (scene.ts) calls it: its turn run up by `dt`
 * seconds, and while it shows its face as its gravity bends it and the camera at `seenU` (the lens's camera in the
 * star's own r_s) sees it, its frame (`pose` the camera's, `axisRight`, `axisUp`, `axisToward` its spin's axis,
 * `starTurn` written) and its surface's heat. `starSeen` is the star's r_s over its radius as the lens takes it.
 * Returns how deep in its well the surface lies (surfaceDepth), 0 while it does not show; the stage hands that to
 * its magnetosphere (updateStarLean) and then to layNeutronSpot.
 */
export function layNeutronFace (
  composite: NeutronLaid, own: NeutronTurn, starTurn: Float64Array, settings: NeutronSettings, state: SimulationSettings,
  pose: ArrayLike<number>, dt: number, starSeen: number, seenU: number, axisRight: number, axisUp: number, axisToward: number
) {
  // The neutron star in the hole's stead, as its surface stands and its turn has run up
  own.neutronTurned = (own.neutronTurned + dt * state.neutronTurn * 2 * Math.PI) % (2 * Math.PI)
  if (state.neutronStar > 0) {
    // Its face as its own gravity bends it (Surface Bend of nature's): how deep in its well the surface
    // lies, and how far round the star the rim's ray reaches it, which is all of it seen
    const depth = surfaceDepth(starSeen)
    const bend = state.neutronBend * depth
    if (bend !== composite.neutronDepth) {
      composite.neutronDepth = bend
      composite.neutronEdge = bend > 0 ? surfaceEdge(bend) : 0
    }
    // and the camera it is seen from, where the lens's stands (seenU, the lens's camera in the star's own r_s):
    // the rim's ray, its impact parameter starSeen shadows', reaches a static camera there at the sine b sqrt(1 -
    // r_s / D) / D, so the rim is drawn at tan of that angle, as the shadow is (shadowSeen), and the face as that
    // camera sees it, less of it the nearer it is.
    // While the camera moves with the growth (F41) it sees the rim's path, Schwarzschild's of that b', where
    // comovingSeen carries the static camera's sine (the shadow's own law, comovingShadow), Infinity's stand-in
    // FAR_SHADOW where that is a hemisphere or more or past the camera's cone; the composite reads each pixel's
    // path back by the camera's g D / s (neutronCarry) and over the static sine of the rim's (neutronSine)
    const rimImpact = starSeen * CRITICAL_IMPACT
    const rimSine = Math.min(rimImpact * seenU * Math.sqrt(1 - seenU), 0.999)
    composite.neutronReach = rimImpact * seenU
    composite.neutronSine = rimSine
    if (settings.lensGrowth !== 0) {
      const rimSeen = comovingSeen(rimSine, Math.sqrt(1 - rimSine * rimSine), seenU, settings.lensGrowth)
      composite.neutronRim = rimSeen && rimSeen.cosine > 0 ? Math.min(rimSeen.sine / rimSeen.cosine, FAR_SHADOW) : FAR_SHADOW
      composite.neutronCarry = settings.lensGrowth / (seenU * Math.sqrt(1 - seenU))
    } else {
      composite.neutronRim = rimSine / Math.sqrt(1 - rimSine * rimSine)
      composite.neutronCarry = 0
    }
    composite.neutronRadius = settings.focal * composite.neutronRim
    // Its own frame as the camera sees it (star_surface.ts): the spin's axis, the one the Horizon Grid and
    // Sheet Marks stand about, and the magnetic north pole Magnetic Tilt from the axis toward a meridian that
    // stood toward the scene's right, turned about the axis as far as the star has turned
    composite.neutronSpin[0] = axisRight
    composite.neutronSpin[1] = axisUp
    composite.neutronSpin[2] = axisToward
    starFrame(axisRight, axisUp, axisToward, pose[0], -pose[3], -pose[6], own.neutronTurned + state.neutronPhase * DEGREE, state.neutronTilt * DEGREE, starTurn)
    composite.neutronMagnet[0] = starTurn[3]
    composite.neutronMagnet[1] = starTurn[4]
    composite.neutronMagnet[2] = starTurn[5]
    // Its surface's heat: the pole's own, seen from afar redder by the climb out of the well as far as Surface
    // Bend draws its gravity on its light; the crust's conduction across the field, which sets the poles'
    // contrast; how far the field leans from the normal, at the surface's true depth, the dipole's in the
    // star's gravity and, with Field Twist, its magnetosphere's twisted field's once its table is handed
    // over; the hot spot round the magnetic north pole, whole to half its size
    // In a growing space, while the camera moves with the growth (F41), the surface stands at rest in Kottler's
    // well, its clock sqrt(holeWell) of the step's far clock, which the camera's own climb is counted against
    // (cameraClimb), and its light leaves at the angle the composite works out with (H R / c)^2 there
    // (neutronGrowth); a surface past the growth's horizon, where nothing stands at rest, has no clock (holeWell 0).
    // A simplification, taken by the coordinator's decision of 14.12.2026 closing F41, on the operator's standing word
    // of 09.12.2026 (CLAUDE.md, "Working here": a decision is taken as recommended). What it leaves out: a star whose
    // surface lies past the growth's horizon is no body nature has, since nothing stands at rest there; the frame draws
    // that face dark (holeWell 0) and its light leaving at sine 0 (w at or below 0 where the composite bends it), the step
    // still takes matter at that surface. Where it stops holding: Star Surface past the growth's horizon of the lighter
    // hole, past 29 r_s while space grows (the comoving camera keeps g at 0.0337 or under), nearer while it shrinks (g
    // up to 0.3849, its horizon down to 1.5 r_s). What nature's law would cost: a star carried with the flow there, its
    // surface moving, its own Doppler and clock, no static solution to stand in: a model of its own
    const poleKelvin = state.neutronHeat
    const surfaceGrown = settings.lensGrowth !== 0 && bend > 0
    composite.neutronKelvin = poleKelvin * (surfaceGrown ? Math.sqrt(holeWell(1 / bend, settings.holeLift)) : starClimb(bend))
    composite.neutronGrowth = surfaceGrown ? (settings.lensGrowth / bend) ** 2 : 0
    composite.neutronScale = poleScale(poleKelvin)
    composite.neutronChi = state.neutronCaps ** -4
    return depth
  }
  return 0
}

/**
 * Lays the rest of a frame's neutron star while it shows, after its magnetosphere's lean (updateStarLean): the
 * hot spot round the magnetic north pole and its face's turn, `spin` the star's spin and `depth` what
 * layNeutronFace returned.
 */
export function layNeutronSpot (composite: NeutronLaid, state: SimulationSettings, spin: number, depth: number) {
  const poleKelvin = state.neutronHeat
  const spot = state.neutronSpotSize * DEGREE
  composite.neutronSpotInside = Math.cos(0.5 * spot)
  composite.neutronSpotOutside = Math.cos(spot)
  composite.neutronSpotHeat = state.neutronSpot > 0 && poleKelvin > 0 ? (state.neutronSpot / poleKelvin) ** 4 : 0
  // Its face: the equator's speed the spin gives a star that deep, the turn's Doppler shift as a multiple of
  // nature's, the limb's darkening
  composite.neutronSpeed = state.neutronDoppler > 0 ? equatorSpeed(spin, depth) : 0
  composite.neutronDoppler = state.neutronDoppler
  composite.neutronDarkening = state.neutronShade
}
