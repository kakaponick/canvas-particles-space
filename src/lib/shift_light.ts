// One shift of light: how light seen shifted by g, its frequency at the eye over its frequency where it
// left, becomes a brightness and a colour. Every program that draws shifted light reads this text
// (SHIFT_GLSL): the step for the field's and the sheet's particles, their stroke, and the composite for the
// traced disc, the photon rings, the Horizon Grid, a neutron star's surface and the blast's show. A shift is
// handed as its doublings, log2 g, so shifts met one after another (a particle's motion, the climb out of a
// well, growing space) add.
//
// - Brightness: I / nu^3 is the same for every observer (Liouville's theorem), so a surface seen g times
//   bluer sends g^4 times its light, every frequency together (shiftLight). The power is one knob, Beaming
//   (particleBeam), 4 nature's. The composite adds every light it draws in light (F22), so what it shifts takes
//   shiftLight too, on the light its screen's numbers are made (screenLight in composite_shader.ts).
// - Colour of what has a heat: a black body at T is seen as one at g T, Planck's law read at the shifted
//   heat (shiftedHeat, black_body.ts). heatColor is that colour per the body's whole light, (T / 1e6 K)^4,
//   for a caller that has lit its light by the fourth power of its heat and shiftLight already: the step lights
//   a disc's gas so, and its stroke takes the colour.
// - Colour of what has none (a particle of the palette, a ring's or a grid's colour): no law gives one, so it
//   turns toward two colours, a look (shiftTint).
// - The camera's own climb: it stands at rest in the holes' wells, so all it sees comes in bluer by one shift
//   (restWell, climbSeen), which `advance` works out once a frame and every program that shifts light adds.
//
// The TypeScript twins below are what the mirror rows `shiftLight`, `shiftTint` and `heatColor` hold the
// GLSL to.

import { type SceneColor, readSceneColor } from './scene_color'
import { BLACK_BODY_GLSL, LUMA, blackBodyLight } from './black_body'
import { LEAST_CLIMB, holeWell, leastCapture } from './units'
import type { SimulationSettings } from './simulation_presets'

// The heat heatColor counts a body's whole light from: a body this hot has a luminance of 1 (black_body.ts)
export const HEAT_UNIT = 1e6

// The power the screen's numbers are raised to for the light they stand for (the composite's gamma)
export const SCREEN_GAMMA = 2.2

/** The share of its light a source seen shifted by `doublings` (log2 g) sends: g to the power `beam`. */
export const shiftLight = (doublings: number, beam: number) => 2 ** (beam * doublings)

/**
 * The square of the rate a clock at rest `r` Schwarzschild radii from a hole keeps against a far one's, -g_tt:
 * a photon of energy E far away is counted -p.u = E / sqrt(-g_tt) by an observer at rest there, so all light
 * reaches it that root times bluer, whichever way it comes. Round a hole spinning at `spin` (chi), `cosTheta`
 * from its axis as a cosine, Kerr's 1 - r_s r / Sigma with Sigma = r^2 + a^2 cos^2 and a = chi r_s / 2, 0 inside
 * the ergosphere, where nothing stays at rest; round one that does not, holeWell: Kottler's in a growing space
 * whose well stands `lift` past the photon sphere, Schwarzschild's 1 - r_s / r at none.
 */
export function restWell (r: number, cosTheta: number, spin: number, lift: number) {
  if (spin <= 0) return holeWell(r, lift)
  const a = 0.5 * spin
  return Math.max(1 - r / (r * r + a * a * cosTheta * cosTheta), 0)
}

/**
 * The doublings of its frequency all light comes in shifted by to a camera at rest in a hole's well `well`
 * (restWell), to the power of Redshift (`redshift`), as a particle's climb is: -redshift log2(well) / 2, bluer
 * the deeper it stands, held where a horizon leaves LEAST_CLIMB as the step holds a particle's (climbedBy in
 * step_light.ts). A camera round two holes takes the pair's -g_00 where it stands (pairMetric; cameraClimb in
 * scene.ts, F34), as the step's particles take the pair's lapse (pairLapse).
 */
export const climbSeen = (well: number, redshift: number) => -0.5 * redshift * Math.log2(Math.max(well, LEAST_CLIMB))

/**
 * The doublings of its frequency light is stretched by for each CSS pixel of its way to the camera through space
 * growing at `expansion`, a 60 Hz frame's share (the step's s_expansion), light running `light` CSS pixels a 60 Hz
 * frame (the step's s_light): 1 + z = e^(H t), -H t / ln 2 doublings, t the way over the light (stretched of
 * step_light.ts, E9), times Far Redshift (`farRedshift`), the multiple of the doublings, 1 nature's. Bluer alike
 * while space shrinks; 0 with no growth, no Far Redshift or no light. The orbiting stars, the flows drawn as strokes
 * and the traced disc take it over the straight line from where they are drawn to the camera.
 */
export const grownPerPixel = (expansion: number, farRedshift: number, light: number) =>
  expansion !== 0 && farRedshift > 0 && light > 0 ? -farRedshift * expansion / light * Math.LOG2E : 0

/**
 * A body's motion (`into`, three numbers: u in light's speed, its part along a hole's radius dr / dtau in
 * Schwarzschild's r) as the observer at rest beside that hole counts it, the one the climb out of its well is
 * taken by: the part along the radius from the hole to the body (`fromX`, `fromY`, `fromZ`), counted beside
 * the hole moving at (`holeX`, `holeY`, `holeZ`), 1 / sqrt(`well`) times as large, the well held at
 * LEAST_CLIMB. heldStill of step_light.ts, which the step and the flows drawn as strokes run; the orbiting
 * stars' motion is the main thread's, and the mirror row `heldStill` holds this twin to it, as `kerrSeen`
 * holds the twin round a spin below.
 */
export function heldStill (
  into: Float64Array, fromX: number, fromY: number, fromZ: number, well: number, holeX: number, holeY: number, holeZ: number
) {
  const dist = Math.sqrt(fromX * fromX + fromY * fromY + fromZ * fromZ)
  if (!(dist > 0)) return into
  const ox = fromX / dist
  const oy = fromY / dist
  const oz = fromZ / dist
  const along = ((into[0] - holeX) * ox + (into[1] - holeY) * oy + (into[2] - holeZ) * oz) * (1 / Math.sqrt(Math.max(well, LEAST_CLIMB)) - 1)
  into[0] += ox * along
  into[1] += oy * along
  into[2] += oz * along
  return into
}

/**
 * heldStill's twin round a hole that spins (F28, F40): a body's motion (`into`: Kerr's w in light's speed, as
 * kerr_orbit.ts keeps a star's) as the observer who turns with space beside the hole counts it, the one by
 * whose clock the climb is taken (kerrLapse). `fromX`..`fromZ` run from the hole to the body, `schwarzschild`
 * is the hole's r_s in their unit, `axisX`..`axisZ` the spin's unit axis, `spin` chi; the hole moves at
 * `holeX`..`holeZ`, which the parts are counted from. Each part of the motion against the hole is r^2 /
 * sqrt(Sigma Delta) times as large along the radius, r sqrt(Sigma / A) round the axis and r / sqrt(Sigma) along
 * theta, r held no nearer than leastCapture. That observer's own speed round the axis against the far camera's
 * frame, a r sin(theta) / (Sigma sqrt(Delta)), is added to `frame` (framed shifts the light by it). kerrSeen
 * of step_light.ts, which the step runs; the mirror row `kerrSeen` holds this twin to it.
 */
export function kerrSeen (
  into: Float64Array, fromX: number, fromY: number, fromZ: number, schwarzschild: number,
  axisX: number, axisY: number, axisZ: number, spin: number, holeX: number, holeY: number, holeZ: number, frame: Float64Array
) {
  const dist = Math.sqrt(fromX * fromX + fromY * fromY + fromZ * fromZ)
  if (!(dist > 0)) return into
  const a = 0.5 * spin
  const a2 = a * a
  const ox = fromX / dist
  const oy = fromY / dist
  const oz = fromZ / dist
  const r = Math.max(dist / schwarzschild, leastCapture(spin))
  const r2 = r * r
  const cosTheta = ox * axisX + oy * axisY + oz * axisZ
  const sinSq = Math.max(1 - cosTheta * cosTheta, 0)
  const sigma = r2 + a2 * cosTheta * cosTheta
  const delta = r2 - r + a2
  const big = (r2 + a2) * (r2 + a2) - a2 * delta * sinSq
  // round: the way the hole turns, its length sin(theta)
  const roundX = axisY * oz - axisZ * oy
  const roundY = axisZ * ox - axisX * oz
  const roundZ = axisX * oy - axisY * ox
  const ownX = into[0] - holeX
  const ownY = into[1] - holeY
  const ownZ = into[2] - holeZ
  const alongR = ownX * ox + ownY * oy + ownZ * oz
  const alongRound = sinSq > 0.000001 ? (ownX * roundX + ownY * roundY + ownZ * roundZ) / sinSq : 0
  const polarX = ownX - ox * alongR - roundX * alongRound
  const polarY = ownY - oy * alongR - roundY * alongRound
  const polarZ = ownZ - oz * alongR - roundZ * alongRound
  const rootSigma = Math.sqrt(sigma)
  const turn = a * r / (sigma * Math.sqrt(delta))
  frame[0] += roundX * turn
  frame[1] += roundY * turn
  frame[2] += roundZ * turn
  const radial = alongR * (r2 / Math.sqrt(sigma * delta) - 1)
  const round = alongRound * (r * rootSigma / Math.sqrt(big) - 1)
  const polar = r / rootSigma - 1
  into[0] += ox * radial + roundX * round + polarX * polar
  into[1] += oy * radial + roundY * round + polarY * polar
  into[2] += oz * radial + roundZ * round + polarZ * polar
  return into
}

/**
 * The light of a black body at `kelvin` seen shifted by `doublings` (log2 g), into `into`: a black body at
 * g kelvin, and the power of g past nature's 4 that `beam` adds.
 */
export function shiftedHeat (kelvin: number, doublings: number, beam: number, into: SceneColor) {
  blackBodyLight(kelvin * 2 ** doublings, into)
  const past = 2 ** ((beam - 4) * doublings)
  into.r *= past
  into.g *= past
  into.b *= past
  return into
}

/** The light of a black body at `kelvin` per its whole light, (kelvin / HEAT_UNIT)^4, into `into`. */
export function heatColor (kelvin: number, into: SceneColor) {
  blackBodyLight(kelvin, into)
  const per = (HEAT_UNIT / kelvin) ** 4
  into.r *= per
  into.g *= per
  into.b *= per
  return into
}

/**
 * What a stroke's heat colour is multiplied by: (hottest / HEAT_UNIT)^4 over the luminance of a black body
 * at `hottest`, so a body at that heat, unshifted, is as bright to the eye as its light says.
 */
export function heatScale (hottest: number, into: SceneColor) {
  blackBodyLight(hottest, into)
  return (hottest / HEAT_UNIT) ** 4 / (LUMA[0] * into.r + LUMA[1] * into.g + LUMA[2] * into.b)
}

/**
 * A colour with no heat turned by `turn` toward `toward` (above 0) or `away` (below), all the way at 1: the
 * colour turned toward is taken at the brightest of the colour's three, so the turn moves its hue and leaves
 * its light to shiftLight.
 */
export function shiftTint (color: SceneColor, turn: number, toward: SceneColor, away: SceneColor, into: SceneColor) {
  const side = turn > 0 ? toward : away
  const most = Math.max(color.r, color.g, color.b)
  const share = Math.min(Math.abs(turn), 1)
  into.r = color.r + (side.r * most - color.r) * share
  into.g = color.g + (side.g * most - color.g) * share
  into.b = color.b + (side.b * most - color.b) * share
  return into
}

export const SHIFT_GLSL = `${BLACK_BODY_GLSL}

  // The share of each primary in the light the eye calls bright (sRGB's luminance, black_body.ts)
  const vec3 LUMA = vec3(${LUMA.join(', ')});
  // The power the screen's numbers are raised to for the light they stand for
  const float SCREEN_GAMMA = ${SCREEN_GAMMA.toFixed(1)};

  // One shift of light (shift_light.ts). The share of its light a source seen shifted by "doublings" (log2 g)
  // sends: g to the power beam, Beaming, 4 nature's (I / nu^3 is the same for every observer)
  float shiftLight (float doublings, float beam) {
    return exp2(beam * doublings);
  }

  // A black body at kelvin seen shifted by "doublings" is one at g kelvin: its light then, and the power of g
  // past nature's 4 that Beaming adds
  vec3 shiftedHeat (float kelvin, float doublings, float beam) {
    return blackBodyLight(kelvin * exp2(doublings)) * exp2((beam - 4.0) * doublings);
  }

  // The light of a black body at kelvin per its whole light, (kelvin / HEAT_UNIT)^4: the colour of what has a
  // heat, for a caller that lit it by its heat's fourth power and shiftLight already
  vec3 heatColor (float kelvin) {
    float per = ${HEAT_UNIT.toFixed(1)} / max(kelvin, 1.0);
    per *= per;
    return blackBodyLight(kelvin) * (per * per);
  }

  // A colour with no heat turned by "turn" toward "toward" (above 0) or "away" (below), all the way at 1, a
  // look: the colour turned toward is taken at the brightest of the three, so the turn leaves the light to
  // shiftLight
  vec3 shiftTint (vec3 color, float turn, vec3 toward, vec3 away) {
    if (turn == 0.0) return color;
    float most = max(color.r, max(color.g, color.b));
    return mix(color, (turn > 0.0 ? toward : away) * most, min(abs(turn), 1.0));
  }`

// The flight's tint grows over at least this span of Flight Tint From to Full, in c, so it never divides by 0
const MIN_TINT_SPAN = 1e-6

// What the particles' tint hands the renderer (FrameInput of particle_renderer.ts holds it)
export interface TintLaid {
  doppler: number
  tintAhead: SceneColor
  tintEdge: SceneColor
  tintBehind: SceneColor
  shiftToward: SceneColor
  shiftAway: SceneColor
}

/**
 * Lays a frame's tint of the particles, a stage of advance (scene.ts) calls it: how far a fast flight tints them,
 * `flightU` the flight in c, and the colours it and a particle's own shift turn toward. `reducedMotion` is the
 * page's.
 */
export function layFlightTint (frame: TintLaid, state: SimulationSettings, flightU: number, reducedMotion: boolean) {
  // A fast flight tints the particles: from Flight Tint From, growing evenly to its fullest at Flight Tint Full,
  // both in c as the flight is
  const tintSpan = Math.max(state.flightTintFull - state.flightTintFrom, MIN_TINT_SPAN)
  // Halved under the page's reduced motion, which is the reader's, not the picture's: a film's render runs
  // without it, so no knob of a film reaches it (G9)
  frame.doppler = Math.min(Math.max((flightU - state.flightTintFrom) / tintSpan, 0), 1) * (reducedMotion ? 0.5 : 1)
  readSceneColor(frame.tintAhead, state.flightTintAhead)
  readSceneColor(frame.tintEdge, state.flightTintEdge)
  readSceneColor(frame.tintBehind, state.flightTintBehind)
  // A particle's light shifted by its own motion turns toward the photon ring's two colours
  readSceneColor(frame.shiftToward, state.ringColorApproaching)
  readSceneColor(frame.shiftAway, state.ringColorReceding)
}
