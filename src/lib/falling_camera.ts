// The camera that goes down into the hole: what it sees of the sky on the way straight down, by either of the two ways to
// be there. Here round a hole that does not spin (Schwarzschild); falling_spin.ts has the one that does.
// - Hovering, it is lowered as slowly as one likes, at rest at each distance, its engines or its rope holding it. All light
//   reaches it bluer alike, 1 / sqrt(1 - r_s / r) times, and the dark closes over it: half of all it sees at the photon
//   sphere, and at the horizon the whole sky is a point straight up. Nothing hovers at the horizon or inside, so there its
//   view ends.
// - Falling, let go from rest far away, it is the rain's (Painleve 1921, Gullstrand 1922): space's own fall, v = sqrt(r_s /
//   r) of light's speed, smooth through the horizon, so nothing here has a place where it divides by 0 there. Inside, the
//   dark stays under it: 42 degrees round straight down at the horizon, half the view at the middle.
//
// Lengths are in Schwarzschild radii, u is 1 / the camera's distance from the middle, and psi the angle of a ray from
// straight up, the way out of the hole, as the camera sees it. A photon it sees at psi with an energy of 1 has, far away,
// the energy E and the angular momentum L = sin(psi) / u, both kept all its way, and moves in by P = -dr / dlambda; each
// camera's E and P go straight with cos(psi) (fallFrame): 1 + v cos(psi) and v + cos(psi) falling, s and s cos(psi)
// hovering, s = sqrt(1 - u).
// - Its light is seen 1 / E times bluer (fallDoublings).
// - Its path is Schwarzschild's of b = L / E. Where P is above 0 it comes from the sky past no nearest point, if b is under
//   the photon sphere's or the camera stands outside it; where it moves out it has turned at its nearest point, outside the
//   photon sphere. Every other ray comes from the hole, and is dark (fallEdge).
//
// A simplification (the operator's yes of 23.12.2026: "a first version: the stars and the nebula"): the frame seen so holds
// the sky alone (the stars, the nebula, the web, the plasma, the Lensed Grid). The particles, the discs and flows, the
// orbiting stars, a second hole, the sheet, the blast and the title are not drawn while the camera falls, at any distance.
// Nature's law for them needs each body's rays from the falling camera, a solve a body in the step and in every line
// program.

import { CRITICAL_IMPACT, DEGREE, PHOTON_SPHERE, SUN_KELVIN } from './units'
import { carlsonRF } from './quadrature'
import { cameraPose } from './camera_pose'
import { GAS_GLSL, GAS_ROWS, GAS_TAKEN, gasTaken } from './gas_light'
import { blackBodyLight } from './black_body'
import { SCREEN_GAMMA } from './shift_light'
import { BACKGROUND_GAIN, MOST_DOUBLINGS, meanLevel, type FallLight } from './fall_light'
import { type SceneColor, createSceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'
import type { UniformRows } from './uniform_rows'
import { fallSpunAim, fallSpunFrame, fallSpunSky, SPUN_FRAME, SPUN_RAY } from './falling_spin'

// How near the photon sphere's impact parameter a ray is followed: at it the sweep has no end, so this is precision's
const NEAR_CRITICAL = 1e-5

/**
 * Radians a ray that has turned nowhere sweeps round the hole between far away and 1 / u, for k = 1 / b above the photon
 * sphere's 1 / CRITICAL_IMPACT: the integral of du / sqrt(k^2 - u^2 + u^3) from 0. That cubic has one real root -x and
 * two complex, whose product is x (1 + x) and sum 1 + x. Over s = u + x it is Carlson's 2 R_F(U12^2, U13^2, U23^2) (DLMF
 * 19.29.4), U12 and U13 each other's conjugates, which one step of Gauss's transformation (DLMF 19.22) makes real:
 * a = Re U12, z = U23, 2 R_F(a^2, (z a / w)^2, w^2) with w half of |z + U12| + |z - U12|. Each number is written as no
 * difference of two near each other, so it holds in a card's floats from a ray through the middle to the photon sphere's
 */
export function fallPlunge (k: number, u: number) {
  // x^2 (1 + x) = k^2, from above, where Newton's steps come down on it and never pass it
  let x = Math.min(k, Math.cbrt(k * k))
  for (let i = 0; i < 6; i++) x -= (x * x * (1 + x) - k * k) / (x * (2 + 3 * x))
  const near = u + x
  // The quadratic's middle and the square of its roots' length from -x
  const c = 0.5 * (1 + 3 * x)
  const a2 = x * (3 * x + 2)
  const h2 = Math.max(0.25 * (3 * x - 1) * (x + 1), 0)
  const q1 = Math.sqrt((near - c) * (near - c) + h2)
  const q0 = Math.sqrt((x - c) * (x - c) + h2)
  const root1 = Math.sqrt(near)
  const root0 = Math.sqrt(x)
  const product = q1 * q0
  const real = near * x - c * (near + x) + a2
  // The squares of the real and the imaginary part of sqrt(near - z) sqrt(x - conj z)
  const spread = h2 * u * u
  const re2 = real > 0 ? 0.5 * (product + real) : 0.5 * spread / (product - real)
  const im2 = real > 0 ? 0.5 * spread / (product + real) : 0.5 * (product - real)
  const a = (root1 + root0) * Math.sqrt(re2) / u
  const m2 = (root1 - root0) * (root1 - root0) * im2 / (u * u)
  const z = (q1 * root0 + q0 * root1) / u
  const w = 0.5 * (Math.sqrt((z + a) * (z + a) + m2) + Math.sqrt((z - a) * (z - a) + m2))
  const low = z * a / w
  return 2 * carlsonRF(a * a, low * low, w * w)
}

// The nearest the horizon a hovering camera is drawn from, 1 - u: past it the sky is under a pixel of a 4K frame
const HOVERS_LEAST = 1e-8

/**
 * What a camera 1 / u away counts a photon's E and P by, into `into`: E = into[0] + into[1] cos(psi), P = into[2] + into[3]
 * cos(psi). False where a hovering one cannot be
 */
export function fallFrame (into: Float64Array | number[], u: number, falls: boolean) {
  const v = Math.sqrt(u)
  const s = Math.sqrt(Math.max(1 - u, HOVERS_LEAST))
  into[0] = falls ? 1 : s
  into[1] = falls ? v : 0
  into[2] = falls ? v : 0
  into[3] = falls ? 1 : s
  return falls || 1 - u >= HOVERS_LEAST
}

/**
 * How far round the hole, radians from straight up, the ray the camera of `frame` sees at psi (its sine and cosine)
 * comes from: psi itself with no hole, more the nearer it passes. For a ray that comes from the sky (fallEdge)
 */
export function fallSweep (sine: number, cosine: number, u: number, frame: ArrayLike<number>) {
  const energy = frame[0] + frame[1] * cosine
  const b = sine / (u * energy)
  if (b < CRITICAL_IMPACT * (1 - NEAR_CRITICAL) || u > 1 / PHOTON_SPHERE) {
    return fallPlunge(Math.max(energy * u / Math.max(sine, 1e-6), (1 + NEAR_CRITICAL) / CRITICAL_IMPACT), u)
  }
  // Outside the photon sphere past its b: from far away in to the camera, or by the nearest point first (traceSweep of
  // lens_trace.ts, whose roots these are), how far the ray stands from it by the orbit's equation at the camera
  const at = Math.max(b, CRITICAL_IMPACT * (1 + NEAR_CRITICAL))
  const angle = 2 * Math.asin(CRITICAL_IMPACT / at)
  const sixth = Math.sin(angle / 6)
  const u1 = -4 / 3 * Math.sin(Math.PI / 3 - angle / 6) * sixth
  const u2 = 4 / 3 * Math.sin(Math.PI / 3 + angle / 6) * sixth
  const gap = 2 / Math.sqrt(3) * Math.sin(Math.PI / 3 - angle / 3)
  const spread = u2 - u1
  const away = 2 * Math.sqrt(u2) * carlsonRF(-u1 * gap, spread * gap, (gap + u2) * spread)
  const inward = (frame[2] + frame[3] * cosine) * u / sine
  const left = inward * inward / ((u - u1) * (u2 + gap - u))
  const near = 2 * Math.sqrt(left) * carlsonRF((u - u1) * gap, spread * gap, (gap + left) * spread)
  return inward > 0 ? away - near : away + near
}

/** The angle from straight up past which the camera of `frame` sees the hole's dark: where b is the photon sphere's */
export function fallEdge (u: number, frame: ArrayLike<number>) {
  const carried = CRITICAL_IMPACT * frame[1]
  const r = 1 / u
  const across = Math.hypot(r, carried)
  const lean = Math.atan2(carried, r)
  // Rounded, the sine passes 1 at the photon sphere, where the two meet
  const reach = Math.asin(Math.min(CRITICAL_IMPACT * frame[0] / across, 1))
  return r < PHOTON_SPHERE ? lean + reach : lean + Math.PI - reach
}

/** The doublings of its frequency the light seen at psi has come bluer by: -log2 E */
export const fallDoublings = (cosine: number, frame: ArrayLike<number>) => -Math.log2(Math.max(frame[0] + frame[1] * cosine, 1e-6))

// The heats a star's colour is read as: a red dwarf's and the hottest stars'
const COOLEST_STAR = 2000
const HOTTEST_STAR = 40000
const heatScratch = createSceneColor()

/** The heat of the black body whose blue over its red is that of a colour of the screen's numbers, held to the stars' */
export function heatOfColor (color: SceneColor) {
  const asked = (Math.max(color.b, 1e-3) / Math.max(color.r, 1e-3)) ** SCREEN_GAMMA
  let low = COOLEST_STAR
  let high = HOTTEST_STAR
  for (let i = 0; i < 20; i++) {
    const heat = Math.sqrt(low * high)
    blackBodyLight(heat, heatScratch)
    if (heatScratch.b < asked * heatScratch.r) low = heat
    else high = heat
  }
  return Math.sqrt(low * high)
}

// The falling camera's packed uniforms (uniform_rows.ts)
export const FALL_ROWS = {
  // Straight up, the way out of the hole, in the camera's frame (right, down, ahead), and 1 / its distance
  fall: ['up.x', 'up.y', 'up.z', 'u'],
  // The angle from it the dark begins at, Redshift's multiple of the doublings, and the heats of the warmest star's
  // tint and the coolest's
  fallLook: ['edge', 'redshift', 'warm', 'cool'],
  // What the camera counts a photon's energy far away and its way in by (fallFrame): each its part whatever the ray's
  // angle and its part by the cosine
  fallFrame: ['energy', 'energyUp', 'inward', 'inwardUp'],
  // The heat of the starlight the nebula's dust scatters, the exposure in doublings (meanLevel of fall_light.ts), and the
  // cosmic background's heat, 0 for none, and its light over a black body's of the scene
  fallDust: ['kelvin', 'stops', 'background', 'backgroundGain'],
  ...GAS_ROWS
} as const satisfies UniformRows

// What the composite is handed of the falling camera (CompositeSettings of particle_renderer.ts holds it): 1 / its
// distance, 0 while it does not fall
export interface FallView {
  fallU: number
  fallUp: Float64Array
  fallFrame: Float64Array
  fallEdge: number
  // The camera's turn in the scene, its rows right, down and ahead: the composite's own (`turn`) with Look in it
  fallTurn: Float64Array
  // Round a hole that spins (falling_spin.ts): the camera's frame, its spin 0 round one that does not, and its north and
  // east in the camera's own
  fallSpun: Float64Array
  fallNorth: Float64Array
  fallEast: Float64Array
  turn: ArrayLike<number>
}
export interface FallLaid extends FallView {
  fallRedshift: number
  fallWarm: number
  fallCool: number
  fallDust: number
  // The exposure in doublings, the cosmic background's heat and its gain
  fallStops: number
  fallBackground: number
  fallBackgroundGain: number
  // What the nebula's two colours take of its gas's light (gasTaken)
  fallGas: Float64Array
  starWarm: SceneColor
  starCool: SceneColor
  nebulaHydrogen: SceneColor
  nebulaOxygen: SceneColor
  nebulaStarlight: SceneColor
}
export const createFallLaid = () => ({
  fallU: 0, fallUp: new Float64Array(3), fallFrame: new Float64Array(4), fallEdge: 0, fallTurn: new Float64Array(9), fallSpun: new Float64Array(SPUN_FRAME),
  fallNorth: new Float64Array(3), fallEast: new Float64Array(3), fallRedshift: 1, fallWarm: 0, fallCool: 0, fallDust: 0, fallStops: 0, fallBackground: 0, fallBackgroundGain: 0,
  fallGas: new Float64Array(GAS_TAKEN)
})
// The shares of a nebula's light, as bright as the eye finds it, that its hydrogen and its oxygen give, its dust the rest, for
// the exposure: each kind's light alone over the frame of the Inside the Horizon preset's sky with no hole, in its own colour
const NEBULA_HYDROGEN = 0.45
const NEBULA_OXYGEN = 0.3
// at this Star Reach and past it, and less short of it
const NEBULA_LIT_REACH = 0.8
const light: FallLight = { dust: 0, dustShare: 0, warm: 0, cool: 0, starShare: 0, restShare: 0, background: 0, redshift: 1, beam: 4, hydrogenShare: 0, oxygenShare: 0, gas: new Float64Array(GAS_TAKEN) }

const headPose = new Float64Array(12)
const lookPose = new Float64Array(12)
const looked = new Float64Array(9)

// What layFall reads of the camera's record: its roll and its head (radians), and the hole's spin as it sees it before Look
// turns it (seeSpins of companion.ts), along its right, up and back toward it
export interface FallCamera {
  roll: number
  lookYaw: number
  lookPitch: number
  spin: number
  spinRight: number
  spinUp: number
  spinToward: number
}

/**
 * Lays the falling camera of a frame, a stage of advance (scene.ts) calls it after the sky's: Look turns the camera from
 * straight down (0) to straight up (180) and Turn about that line, the sky with the hole, then its head and its roll as
 * the camera's own. The
 * camera's circle stands it over one side of the hole, so Orbit Angle and Elevation choose the sky overhead and, round a
 * hole that spins, how far from the spin's axis it goes down. None where there is no hole (`shadowRadius` 0)
 */
export function layFall (composite: FallLaid, state: SimulationSettings, camera: FallCamera, shadowRadius: number) {
  composite.fallU = state.cameraFall > 0 && shadowRadius > 0 ? 1 / state.cameraFall : 0
  if (composite.fallU === 0) return
  layFallView(composite, state, camera)
  composite.fallRedshift = state.gravityRedshift
  composite.fallWarm = heatOfColor(composite.starWarm)
  composite.fallCool = heatOfColor(composite.starCool)
  composite.fallDust = heatOfColor(composite.nebulaStarlight)
  composite.fallBackground = state.cosmicBackground
  composite.fallBackgroundGain = BACKGROUND_GAIN * state.skyLight ** SCREEN_GAMMA
  // The sky the exposure measures: each light by its strength
  light.dust = composite.fallDust
  // A nebula whose stars light no gas is dust alone
  if (state.nebula > 0) gasTaken(composite.nebulaHydrogen, composite.nebulaOxygen, composite.fallGas)
  const gas = Math.min(state.nebulaReach / NEBULA_LIT_REACH, 1)
  light.gas = composite.fallGas
  light.hydrogenShare = state.nebula * NEBULA_HYDROGEN * gas
  light.oxygenShare = state.nebula * NEBULA_OXYGEN * gas
  light.dustShare = state.nebula - light.hydrogenShare - light.oxygenShare
  light.warm = composite.fallWarm
  light.cool = composite.fallCool
  light.starShare = state.starsBrightness
  light.restShare = state.cosmicWeb + state.plasma + state.gridSky
  light.background = state.cosmicBackground
  light.redshift = state.gravityRedshift
  light.beam = state.particleBeam
  composite.fallStops = state.cameraFallExposure > 0 ? -state.cameraFallExposure * meanLevel(composite, state.cameraFallFree > 0.5, light) : 0
}

/** What of the settings places the falling camera and turns it */
export type FallPlace = Pick<SimulationSettings, 'cameraFall' | 'cameraFallFree' | 'cameraFallLook' | 'cameraFallTurn'>

/** Lays where the falling camera is, how it stands and what it counts light by: all of layFall but the colours */
export function layFallView (composite: FallView, state: FallPlace, camera: FallCamera) {
  const { fallUp, fallNorth, fallEast, fallTurn, turn } = composite
  // Turn, about the way out of the hole, then Look come before the head and the roll: what a direction the camera sees
  // before them is seen as after them
  cameraPose(0, 0, camera.roll, camera.lookYaw, camera.lookPitch, 0, 0, 0, 0, headPose)
  cameraPose(0, 0, 0, 0, state.cameraFallLook * DEGREE, 0, 0, 0, 0, lookPose)
  const aside = Math.sin(state.cameraFallTurn * DEGREE)
  const along = Math.cos(state.cameraFallTurn * DEGREE)
  for (let row = 0; row < 3; row++) {
    const right = lookPose[3 * row]
    const down = lookPose[3 * row + 1]
    lookPose[3 * row] = right * along - down * aside
    lookPose[3 * row + 1] = right * aside + down * along
  }
  for (let row = 0; row < 3; row++) {
    // Straight down is straight ahead before both; the picture's y runs down
    let down = 0
    for (let k = 0; k < 3; k++) down += headPose[3 * row + k] * lookPose[3 * k + 2]
    fallUp[row] = -down
    for (let column = 0; column < 3; column++) {
      let sum = 0
      for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) sum += headPose[3 * row + k] * lookPose[3 * k + j] * headPose[3 * column + j]
      looked[3 * row + column] = sum
    }
  }
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      fallTurn[3 * row + column] = looked[3 * row] * turn[column] + looked[3 * row + 1] * turn[3 + column] + looked[3 * row + 2] * turn[6 + column]
    }
  }
  const falls = state.cameraFallFree > 0.5
  if (camera.spin > 0) {
    // The spin's axis as the camera sees it, and the north and the east the camera's legs are laid by; over a pole any do
    const size = Math.hypot(camera.spinRight, camera.spinUp, camera.spinToward)
    let cosine = 0
    for (let row = 0; row < 3; row++) {
      fallNorth[row] = (looked[3 * row] * camera.spinRight - looked[3 * row + 1] * camera.spinUp - looked[3 * row + 2] * camera.spinToward) / size
      cosine += fallNorth[row] * fallUp[row]
    }
    cosine = Math.min(Math.max(cosine, -1), 1)
    let across = 0
    for (let row = 0; row < 3; row++) {
      fallNorth[row] -= cosine * fallUp[row]
      across += fallNorth[row] * fallNorth[row]
    }
    if (across < 1e-12) {
      const least = Math.abs(fallUp[0]) < 0.6 ? 0 : 1
      for (let row = 0; row < 3; row++) fallNorth[row] = (row === least ? 1 : 0) - fallUp[least] * fallUp[row]
      across = 1 - fallUp[least] * fallUp[least]
    }
    for (let row = 0; row < 3; row++) fallNorth[row] /= Math.sqrt(across)
    for (let row = 0; row < 3; row++) fallEast[row] = fallNorth[(row + 1) % 3] * fallUp[(row + 2) % 3] - fallNorth[(row + 2) % 3] * fallUp[(row + 1) % 3]
    composite.fallEdge = fallSpunFrame(composite.fallSpun, composite.fallU, camera.spin, cosine, falls) ? 1 : -1
  } else {
    composite.fallSpun.fill(0)
    // Where a hovering camera cannot be it sees nothing
    composite.fallEdge = fallFrame(composite.fallFrame, composite.fallU, falls) ? fallEdge(composite.fallU, composite.fallFrame) : -1
  }
}

const spunRay = new Float64Array(SPUN_RAY)
const spunSky = new Float64Array(3)

/**
 * The scene's direction the camera `laid` sees at (x, y) of its picture, right and down of its middle over the focal length,
 * into `out`; false where it sees the dark, or stands so near its edge, within `clear` of it, that the sky goes round
 * without end. What the card draws for a pixel, for what reads the picture without one
 */
export function fallSeen (laid: FallView, x: number, y: number, clear: number, out: Float64Array | number[]) {
  const { fallUp, fallNorth, fallEast, fallTurn, fallSpun, fallFrame, fallU } = laid
  if (laid.fallEdge < 0) return false
  const size = 1 / Math.sqrt(x * x + y * y + 1)
  const view = [x * size, y * size, size]
  const cosine = view[0] * fallUp[0] + view[1] * fallUp[1] + view[2] * fallUp[2]
  const seen = [0, 0, 0]
  if (fallSpun[4] > 0) {
    const north = view[0] * fallNorth[0] + view[1] * fallNorth[1] + view[2] * fallNorth[2]
    const east = view[0] * fallEast[0] + view[1] * fallEast[1] + view[2] * fallEast[2]
    if (!fallSpunAim(cosine, north, east, fallSpun, spunRay) || Math.abs(spunRay[0]) < clear) return false
    fallSpunSky(fallSpun, spunRay, spunSky)
    for (let k = 0; k < 3; k++) seen[k] = spunSky[0] * fallUp[k] + spunSky[1] * fallNorth[k] + spunSky[2] * fallEast[k]
  } else {
    const side = view.map((part, k) => part - cosine * fallUp[k])
    const sine = Math.max(Math.hypot(side[0], side[1], side[2]), 1e-9)
    if (Math.atan2(sine, cosine) > laid.fallEdge - clear) return false
    const sweep = fallSweep(sine, cosine, fallU, fallFrame)
    for (let k = 0; k < 3; k++) seen[k] = Math.cos(sweep) * fallUp[k] + Math.sin(sweep) / sine * side[k]
  }
  for (let k = 0; k < 3; k++) out[k] = seen[0] * fallTurn[k] + seen[1] * fallTurn[3 + k] + seen[2] * fallTurn[6 + k]
  return true
}

// What the sky's texts read of the falling camera (composite_sky.ts), before them in the pass
export const FALL_GLOBALS = `  // The shifted colours of the nebula's three lights
  vec3 fallHydrogen;
  vec3 fallOxygen;
  vec3 fallStarlight;
  // Toward where the ray comes from in the camera's frame, and the way it moves there as it is seen farther from
  // straight up and farther round it; what a step each way there is on the picture, CSS pixels; the light a point's
  // image is brighter by (its image's size over its own); the doublings its light is seen bluer by
  vec3 fallAlong;
  vec3 fallRound;
  vec2 fallAlongPx;
  vec2 fallRoundPx;
  float fallGain;
  float fallShift;
  // Round a hole that does not spin: how far from straight up the pixel looks and how far round the hole its ray comes
  // from, radians, how fast the second grows with the first, 0 round one that spins, the way the pixel lies from
  // straight up, and its place on the picture off where the camera looks, CSS pixels. And the most the sky is squeezed
  // there: the narrowest a patch of it is seen over what it is far away, 1 at most
  float fallPsi;
  float fallSweeps;
  float fallSlope;
  vec3 fallSide;
  vec2 fallAt;
  float fallNarrow;
  // What of the sky the pixel takes in, for its maps (fallRead): how far it lies from the dark's edge, pixels, the ray itself
  // no nearer than FALL_NEAREST; the way the sky it comes from goes by toward the dark, and how fast there, radians a pixel;
  // and how it goes by along the edge, a pixel
  float fallOff;
  vec3 fallDown;
  float fallPace;
  vec3 fallAside;
  // No ray is followed nearer the dark's edge, pixels: at it it goes round the hole without end
  const float FALL_NEAREST = 0.1;

  // The light of a source seen shifted, to a power of the shift, through the exposure; held where a card's floats end, far
  // past the screen's white
  float fallTimes (float power) {
    return exp2(min(power * fallShift + u_fallDust_stops, ${MOST_DOUBLINGS.toFixed(1)}));
  }

  // A black body's light seen shifted, through the exposure: another's, and the power of the shift past nature's 4 that
  // Beaming adds (shiftedHeat)
  vec3 fallHeat (float kelvin) {
    return blackBodyLight(kelvin * exp2(fallShift)) * fallTimes(u_particleBeam - 4.0);
  }

  // The narrower of the two ways a patch of sky is seen on the picture, over its width far away
  float fallSqueezed () {
    float both = dot(fallAlongPx, fallAlongPx) + dot(fallRoundPx, fallRoundPx);
    float area = fallAlongPx.x * fallRoundPx.y - fallAlongPx.y * fallRoundPx.x;
    // The larger root first: the smaller is the area over it, which a difference of near numbers would lose
    float larger = 0.5 * (both + sqrt(max(both * both - 4.0 * area * area, 0.0)));
    return clamp(abs(area) / (sqrt(max(larger, 1e-12)) * u_skyLens_focal), 0.0001, 1.0);
  }

  // How far the pixel is from where a star that stands along "star" (length 1) is seen, CSS pixels before the zoom, and
  // the light of its image over the pixel's own (fallGain). Round a hole that does not spin every ray keeps to a plane
  // through straight up, so the star is seen on its own side of it or right across, as far out as the sweep has it: told
  // off the pixel's by the slope there. The way round is taken whole: by the ring, where the sky from under the hole goes
  // all the way round, a straight line's pinches a star's glow. Round a hole that spins it is a straight line's both ways, a
  // simplification: it leaves out how the sky's way over the picture bends across a glow, and stops holding by the ring,
  // where a glow is pinched. The law costs three more rays a pixel, for the bend, beside the three it follows (the
  // operator's standing word, 09.12.2026, taken 26.12.2026)
  vec2 fallFrom (vec3 star, out float gain) {
    gain = 1.0;
    if (fallSlope <= 0.0) return -(dot(star, fallAlong) * fallAlongPx + dot(star, fallRound) * fallRoundPx);
    vec2 way = vec2(dot(star, fallSide), dot(star, fallRound));
    float sine = max(length(way), 0.00001);
    float across = way.x < 0.0 ? -1.0 : 1.0;
    float turns = across * atan(sine, dot(star, u_fall_up)) - fallSweeps;
    turns -= 6.2831853 * floor(turns / 6.2831853 + 0.5);
    float psi = fallPsi + turns / fallSlope;
    way *= across / sine;
    vec3 seen = cos(psi) * u_fall_up + sin(psi) * (way.x * fallSide + way.y * fallRound);
    if (seen.z < 0.01) return vec2(100000.0);
    gain = min(abs(sin(psi)) / (sine * fallSlope * fallGain), 1000.0);
    return fallAt - u_skyLens_focal * seen.xy / seen.z;
  }

  // A star's light seen from the falling camera, its tint "warmth" of the way from the warmest to the coolest: a black
  // body's of its tint's heat, so another's once shifted, beside its own
  vec3 fallStar (float warmth) {
    float kelvin = mix(u_fallLook_warm, u_fallLook_cool, warmth);
    return fallGain * fallHeat(kelvin) / blackBodyLight(kelvin);
  }`

// The law's text on the card, twins of fallPlunge, and fallSweep above
export const FALL_GLSL = `${GAS_GLSL}

  // Radians a ray that has turned nowhere sweeps between far away and 1 / u, k = 1 / b above the photon sphere's
  // (fallPlunge of falling_camera.ts says how)
  float fallPlunge (float k, float u) {
    float x = min(k, pow(k, 2.0 / 3.0));
    for (int i = 0; i < 6; i++) x -= (x * x * (1.0 + x) - k * k) / (x * (2.0 + 3.0 * x));
    float near = u + x;
    float c = 0.5 * (1.0 + 3.0 * x);
    float a2 = x * (3.0 * x + 2.0);
    float h2 = max(0.25 * (3.0 * x - 1.0) * (x + 1.0), 0.0);
    float q1 = sqrt((near - c) * (near - c) + h2);
    float q0 = sqrt((x - c) * (x - c) + h2);
    float root1 = sqrt(near);
    float root0 = sqrt(x);
    float product = q1 * q0;
    float real = near * x - c * (near + x) + a2;
    float spread = h2 * u * u;
    float larger = 0.5 * (product + abs(real));
    float smaller = 0.25 * spread / larger;
    float a = (root1 + root0) * sqrt(real > 0.0 ? larger : smaller) / u;
    float m = sqrt(real > 0.0 ? smaller : larger) / (root1 + root0);
    float z = (q1 * root0 + q0 * root1) / u;
    float w = 0.5 * (length(vec2(z + a, m)) + length(vec2(z - a, m)));
    float low = z * a / w;
    return 2.0 * carlsonRF(vec3(a * a, low * low, w * w));
  }

  // How far round the hole the ray the falling camera sees at psi (its sine and cosine from straight up) comes from
  float fallSweep (vec2 psi, float u) {
    float energy = u_fallFrame_energy + u_fallFrame_energyUp * psi.y;
    float b = psi.x / (u * energy);
    if (b < CRITICAL_IMPACT * ${(1 - NEAR_CRITICAL).toFixed(6)} || u > ${(1 / PHOTON_SPHERE).toFixed(8)}) {
      return fallPlunge(max(energy * u / max(psi.x, 0.000001), ${(1 + NEAR_CRITICAL).toFixed(6)} / CRITICAL_IMPACT), u);
    }
    float u1;
    float u2;
    float gap;
    traceRoots(max(b, CRITICAL_IMPACT * ${(1 + NEAR_CRITICAL).toFixed(6)}), u1, u2, gap);
    float spread = u2 - u1;
    float away = 2.0 * sqrt(u2) * carlsonRF(vec3(-u1 * gap, spread * gap, (gap + u2) * spread));
    float inward = (u_fallFrame_inward + u_fallFrame_inwardUp * psi.y) * u / psi.x;
    float left = inward * inward / ((u - u1) * (u2 + gap - u));
    float near = 2.0 * sqrt(left) * carlsonRF(vec3((u - u1) * gap, spread * gap, (gap + left) * spread));
    return inward > 0.0 ? away - near : away + near;
  }

  // A step over the logarithm of what it comes to, both shares of where it starts: 1 for a small one
  float logStep (float share) {
    return share < 0.01 ? 1.0 + 0.5 * share : share / log(1.0 + share);
  }

  // The sky through a pixel round a hole that does not spin: how much of the pixel it fills, its light's energy far away,
  // and where its light comes from and how that moves with the pixel in the globals
  float fallRoundSeen (vec2 frag, float px, out float energy) {
    energy = 1.0;
    // The ray's angle from straight up and the way it leaves it toward, from lengths
    vec3 view = normalize(cameraRay(frag));
    float cosine = dot(view, u_fall_up);
    vec3 side = view - cosine * u_fall_up;
    float sine = max(length(side), 0.000001);
    side /= sine;
    float psi = atan(sine, cosine);
    // The dark's edge across a pixel of the screen
    float pixelAngle = px * view.z / (u_skyLens_focal * u_pixelRatio);
    fallOff = (u_fallLook_edge - psi) / pixelAngle;
    float seen = clamp(0.5 + fallOff, 0.0, 1.0);
    if (seen <= 0.0) return 0.0;
    psi = min(psi, u_fallLook_edge - FALL_NEAREST * pixelAngle);
    vec2 at = vec2(sin(psi), cos(psi));
    float sweep = fallSweep(at, u_fall_u);
    // How fast the sweep grows with the angle, over a small step of it toward straight up
    float stepBack = min(0.002, 0.25 * psi);
    float slope = max((sweep - fallSweep(vec2(sin(psi - stepBack), cos(psi - stepBack)), u_fall_u)) / stepBack, 0.0001);
    float round = sin(sweep);
    vec3 turned = cross(u_fall_up, side);
    lensLook = cos(sweep) * u_fall_up + round * side;
    lensBehind = 1.0;
    fallAlong = cos(sweep) * side - round * u_fall_up;
    fallRound = turned;
    // A step of the angle seen, on the picture (a perspective's), over what it is where the ray comes from
    float widened = sine / (abs(round) < 0.0001 ? 0.0001 : round);
    vec3 alongSeen = cosine * side - sine * u_fall_up;
    fallAlongPx = u_skyLens_focal * (alongSeen.xy * view.z - view.xy * alongSeen.z) / (view.z * view.z * slope);
    fallRoundPx = u_skyLens_focal * (turned.xy * view.z - view.xy * turned.z) / (view.z * view.z) * widened;
    fallGain = abs(widened) / slope;
    fallPsi = psi;
    fallSweeps = sweep;
    fallSlope = slope;
    fallSide = side;
    // Where the ray is seen that is followed, which by the dark's edge is held off it
    vec3 held = cos(psi) * u_fall_up + sin(psi) * side;
    fallAt = u_skyLens_focal * held.xy / held.z;
    fallNarrow = fallSqueezed();
    // Beside the edge the sweep grows as the logarithm of what is left to it, over the step too
    float off = max(fallOff, FALL_NEAREST);
    fallDown = fallAlong;
    fallPace = slope * pixelAngle * logStep(stepBack / (pixelAngle * off));
    fallAside = turned * (pixelAngle * abs(round) / sine);
    energy = u_fallFrame_energy + u_fallFrame_energyUp * at.y;
    return seen;
  }`

// main, in the falling camera's variant of the pass: the sky alone, seen along the rays the camera's fall lets in. "sky"
// the text of the lights that have a heat or a line of their own, "rest" of those whose colour has none, which are seen as
// starlight of the Sun's heat: the galaxies of the web are, and the grid keeps beside them
export const fallMain = (sky: string, rest: string) => `    float energy = 1.0;
    float seen = 0.0;
    if (u_fallHole_spin > 0.0) {
      if (u_fallLook_edge >= 0.0) seen = fallSpunSeen(frag, px, energy);
    } else {
      seen = fallRoundSeen(frag, px, energy);
    }
    vec3 color = vec3(0.0);
    if (seen > 0.0) {
      fallShift = min(-u_fallLook_redshift * log2(max(energy, 0.000001)), ${MOST_DOUBLINGS.toFixed(1)});
      gasSeen(fallShift, fallHydrogen, fallOxygen);
      float gained = fallTimes(u_particleBeam);
      fallHydrogen *= gained;
      fallOxygen *= gained;
      fallStarlight = u_nebulaStarlight * fallHeat(u_fallDust_kelvin) / blackBodyLight(u_fallDust_kelvin);
      vec2 cssPx = lookPoint(lensLook) / u_pixelRatio;
      vec2 samplePx = cssPx * u_pixelRatio;
      // No blast's front crosses the sky a falling camera sees
      float lit = -1.0;
      vec3 emitted = vec3(0.0);
${sky}
      color = emitted;
      emitted = vec3(0.0);
${rest}
      color += emitted * fallHeat(${SUN_KELVIN.toFixed(1)}) / blackBodyLight(${SUN_KELVIN.toFixed(1)});
      // The cosmic background, from behind all the sky and through its dust
      if (u_fallDust_background > 0.0) color += u_fallDust_backgroundGain * fallHeat(u_fallDust_background);
      color *= u_exposure * seen;
    }`
