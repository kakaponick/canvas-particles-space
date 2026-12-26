// Base Speed: the flight's speed in c, u by a particle's own clock (docs/scene.md, "The flight is a particle's own
// speed"), its range and its scroll or swipe dial

import { PHOTON_SPHERE, REFERENCE_FPS, holeWell, lightAcross } from './units'
import { blastCrossing, sampleBlast, type BlastFrame } from './blast'
import { pivotOf } from './camera_pose'
import type { SimulationSettings } from './simulation_presets'

// Ends: 0, still; 8.8, where the picture stops: within 0.7% of light's pace, what flies toward the camera is g = 2u
// bluer and (2u)^4 times brighter at Beaming 4, past the knee's white (motionShift in step_light.ts). The default
// flight at Burst Speed's top reaches it
export const BASE_SPEED_MIN = 0
export const BASE_SPEED_MAX = 8.8
export const BASE_SPEED_STEP = 0.001

// The flight's speed toward the camera, in c, held within Base Speed's range either way
export const heldFlight = (flight: number) => Math.max(-BASE_SPEED_MAX, Math.min(flight, BASE_SPEED_MAX))

/**
 * The uz (z away from the camera) of a body at (ux, uy, uz) after the flight changes from `from` to `to`. The flight is
 * the camera's and holes' frame moving through the matter, so its change accelerates every body alike, added as
 * relativity adds speeds: a boost along z by the change of the flight's rapidity. Proper speeds, in any unit `light`,
 * light's speed, is given in; light 0: Newton's sum. Twin of flightKick in step_laws.ts; like it the push moves no
 * place, a simplification whose three facts and yes stand there
 */
export function flightKick (ux: number, uy: number, uz: number, from: number, to: number, light: number) {
  if (!(light > 0)) return uz - (to - from)
  const turn = sinhApart(to / light, from / light)
  const across = Math.sqrt(1 + (ux * ux + uy * uy) / (light * light))
  return light * across * sinhApart(uz / (light * across), turn)
}

/**
 * Hubble's drag, twin of hubbleDrag in step_laws.ts: after space grew by 1 / `fade`, a body's proper speed (ux, uy, uz)
 * beside its flight `flight` along z (Base Speed times its share), in the flight's rest frame, is times `fade`, at any
 * speed (momentum falls as 1 / a). Into `out` from `at`
 */
export function hubbleDrag (ux: number, uy: number, uz: number, flight: number, fade: number, light: number, out: Float64Array, at = 0) {
  const restZ = flightKick(ux, uy, uz, flight, 0, light)
  out[at] = ux * fade
  out[at + 1] = uy * fade
  out[at + 2] = flightKick(ux * fade, uy * fade, restZ * fade, 0, flight, light)
}

/**
 * Hands a kept speed between space's carry and a lone still hole's static frame; twin of handOver of the step's text
 * (step_expansion.ts, which says why). Schwarzschild radii and light's speed.
 * - `u` the speed, `from` the place from the hole, `carry` the carry there a unit of time (McVittie's comoving
 *   observer's speed by its own clock)
 * - `lift` > 0: the well's (turnaroundLift of units.ts)
 * - `farClock`: Far Clock's share, relativity's
 * - `toStill`: into the hole's frame. Writes `out`
 */
export function handOver (
  u: ArrayLike<number>, from: ArrayLike<number>, carry: ArrayLike<number>, lift: number, farClock: number, toStill: boolean, out: number[] | Float64Array
) {
  const r = Math.max(Math.hypot(from[0], from[1], from[2]), 1e-6)
  const n = [from[0] / r, from[1] / r, from[2] / r]
  const stretch = Math.pow(Math.max(holeWell(r, lift), 1e-6) * lift / (PHOTON_SPHERE + lift), 0.5 * farClock)
  const share = farClock * farClock
  const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const flowAlong = (1 / stretch - 1) * dot(carry, n)
  const flow = [carry[0] + flowAlong * n[0], carry[1] + flowAlong * n[1], carry[2] + flowAlong * n[2]]
  const side = toStill ? 1 : -1
  const along = toStill ? 0 : (1 / stretch - 1) * dot(u, n)
  const v = [u[0] + along * n[0], u[1] + along * n[1], u[2] + along * n[2]]
  const boost = side * (Math.sqrt(1 + share * dot(v, v)) + side * share * dot(flow, v) / (1 + Math.sqrt(1 + share * dot(flow, flow))))
  for (let c = 0; c < 3; c++) v[c] += boost * flow[c]
  const back = toStill ? (stretch - 1) * dot(v, n) : 0
  for (let c = 0; c < 3; c++) out[c] = v[c] + back * n[c]
  return out
}

// sinh(a - b) of rapidities given as p = sinh a, q = sinh b. With one sign, as (p - q) (p + q) / sinh(a + b): two near
// ones keep their small difference
function sinhApart (p: number, q: number) {
  const pCosh = Math.sqrt(1 + p * p)
  const qCosh = Math.sqrt(1 + q * q)
  return p * q > 0 ? (p - q) * (p + q) / (p * qCosh + pCosh * q) : p * qCosh - pCosh * q
}

const WHEEL_NOTCH_PIXELS = 100

export interface SpeedDial {
  // Unrounded, so a trackpad's small deltas add up between steps of the setting
  position: number
  // Last value returned; any other current value was set elsewhere
  value: number
}

export function createSpeedDial (): SpeedDial {
  return { position: NaN, value: NaN }
}

// The Base Speed after turning the dial; positive `pixels` (scroll down, swipe up) goes faster, `notchStep` a wheel
// notch's worth
export function turnSpeedDial (dial: SpeedDial, current: number, pixels: number, notchStep: number) {
  if (current !== dial.value) dial.position = current
  const position = dial.position + pixels * notchStep / WHEEL_NOTCH_PIXELS
  dial.position = Math.min(Math.max(position, BASE_SPEED_MIN), BASE_SPEED_MAX)
  dial.value = Math.round(dial.position / BASE_SPEED_STEP) / Math.round(1 / BASE_SPEED_STEP)
  return dial.value
}

/** Whether the dial stands between its ends, where a turn either way moves it */
export const dialTurns = (dial: SpeedDial) => dial.position > BASE_SPEED_MIN && dial.position < BASE_SPEED_MAX

// Powers of ten of Frame Size in one step that make it a cut, not a pace (a film starting on the page, looping or
// seeking): Scale Flight flies nothing for it. A dive takes some tenths of a second per power of ten
const METRES_CUT = 1

// A frame's flight, held by Flown of scene.ts: `flightU` in c (u by a particle's own clock), `speed` in scene units a
// 60 Hz frame
export interface FlightLaid {
  flightU: number
  speed: number
}

// Carried between frames (the scene's `own`): Frame Size at the last step, NaN before the first, and that step's flight
export interface FlightHeld {
  metresWas: number
  speed: number
}

/**
 * Steps a frame's flight of `dt` seconds into `laid` and `own`; `speedBoost` is a blast's, `depthLight` lightAtDepth's
 */
export function stepFlight (
  laid: FlightLaid, own: FlightHeld, state: SimulationSettings, dt: number, speedBoost: number, depthLight: number
) {
  // Base Speed the way Direction says, less Scale Flight's pace through the powers of ten (inward while the frame
  // shrinks, back while it grows). In c, u by a particle's own clock; the step keeps it in the field's measure
  // (lightAtDepth). A change of it pushes every particle and star that keeps its speed at once (flightKick in
  // step_laws.ts, kickOrbiters), and the newborn are made at it. The pace is the mean over the step, so a film's second
  // flies the metres its track moved at any frame rate
  const metresMoved = Number.isFinite(own.metresWas) ? state.frameMetres - own.metresWas : 0
  own.metresWas = state.frameMetres
  const metresPace = dt > 0 && Math.abs(metresMoved) < METRES_CUT ? metresMoved / dt : 0
  const flight = state.baseSpeed * state.flightDirection - state.scaleFlight * metresPace
  const flightU = heldFlight(flight) * speedBoost
  const speed = flightU * depthLight
  own.speed = speed
  laid.flightU = flightU
  laid.speed = speed
}

// Light's speed at the hole's depth in the field's measure, scene units a 60 Hz frame (s_light times s_holeDepth /
// s_focal; focal length half the long side): what turns the flight in c into the step's numbers. 0 in a frame of no
// size yet
export const lightAtDepth = (state: SimulationSettings, width: number, height: number) => width > 0 && height > 0
  ? lightAcross(Math.min(width, height)) / REFERENCE_FPS * pivotOf(state) / (Math.max(width, height) / 2)
  : 0
// The flight a new field is made at, scene units a 60 Hz frame. No Scale Flight pace: the step after a new field flies
// none either (advance)
export const restingFlight = (blast: BlastFrame, state: SimulationSettings, width: number, height: number) =>
  heldFlight(state.baseSpeed * state.flightDirection) * sampleBlast(state, blastCrossing(state, width, height), blast).speedBoost *
  lightAtDepth(state, width, height)
