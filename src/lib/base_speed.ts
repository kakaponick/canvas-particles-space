// Base Speed: the flight's speed in c, u by a particle's own clock (docs/scene.md, "The flight is a particle's
// own speed"), its range, and how scrolling or swiping over the scene turns it like a dial

import { PHOTON_SPHERE, REFERENCE_FPS, holeWell, lightAcross } from './units'
import { blastCrossing, sampleBlast, type BlastFrame } from './blast'
import { pivotOf } from './camera_pose'
import type { SimulationSettings } from './simulation_presets'

// Ends: 0, still; 8.8, where the picture stops: the flight is then within 0.7% of light's pace, and what it
// carries toward the camera is seen g = 2u bluer, its light (2u)^4 times its own at Beaming 4, past the knee's
// white (motionShift in step_light.ts). The default flight at Burst Speed's top reaches it
export const BASE_SPEED_MIN = 0
export const BASE_SPEED_MAX = 8.8
export const BASE_SPEED_STEP = 0.001

// The flight's speed toward the camera, in c, held within Base Speed's range either way
export const heldFlight = (flight: number) => Math.max(-BASE_SPEED_MAX, Math.min(flight, BASE_SPEED_MAX))

/**
 * The speed along the line of flight (z, away from the camera) a body moving at (ux, uy, uz) keeps once the
 * flight changes from `from` to `to`: the flight is the motion of the camera's and the holes' frame through
 * the matter, and its change that frame's acceleration, the same push for every body in it, added as
 * relativity adds speeds (a boost along the line of flight by the change of the flight's rapidity). Speeds
 * are as a body's own clock counts them, in any unit `light`, the speed of light, is given in; with none (0)
 * they add as Newton has them. The step's own law is flightKick in step_laws.ts, which this twins, and like
 * it the push moves no place: the comment there gives that simplification's three facts and its yes.
 */
export function flightKick (ux: number, uy: number, uz: number, from: number, to: number, light: number) {
  if (!(light > 0)) return uz - (to - from)
  const turn = sinhApart(to / light, from / light)
  const across = Math.sqrt(1 + (ux * ux + uy * uy) / (light * light))
  return light * across * sinhApart(uz / (light * across), turn)
}

/**
 * Hubble's drag (hubbleDrag in step_laws.ts, which this twins): the speed (ux, uy, uz) a body keeps by its own
 * clock, its own flight `flight` along z (Base Speed times its share), after space grew by 1 / `fade`: its speed
 * beside the flight, in the frame the flight is at rest in, times `fade`, at any speed (its momentum falls as
 * 1 / a). Into `out` from `at`.
 */
export function hubbleDrag (ux: number, uy: number, uz: number, flight: number, fade: number, light: number, out: Float64Array, at = 0) {
  const restZ = flightKick(ux, uy, uz, flight, 0, light)
  out[at] = ux * fade
  out[at + 1] = uy * fade
  out[at + 2] = flightKick(ux * fade, uy * fade, restZ * fade, 0, flight, light)
}

/**
 * A kept speed handed over between space's carry and a lone still hole's static frame (handOver of the step's
 * text, step_expansion.ts, which says why), in Schwarzschild radii and light's speed: `u` the speed, `from` the
 * place from the hole, `carry` the carry there a unit of time (McVittie's comoving observer's speed by its own
 * clock), `lift` the well's (turnaroundLift of units.ts), above 0, and `farClock` Far Clock's share, relativity's;
 * `toStill` into the hole's frame. Writes the speed into `out`.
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

// sinh(p - q) of two rapidities given by their sinh, p and q: as (p - q) (p + q) / sinh(p + q) where they
// have one sign, so two near ones give their small difference and not that of two near large numbers
function sinhApart (p: number, q: number) {
  const pCosh = Math.sqrt(1 + p * p)
  const qCosh = Math.sqrt(1 + q * q)
  return p * q > 0 ? (p - q) * (p + q) / (p * qCosh + pCosh * q) : p * qCosh - pCosh * q
}

// One notch of a mouse wheel is about 100 pixels
const WHEEL_NOTCH_PIXELS = 100
// A finger travels less than a wheel, so a swipe counts double
export const SWIPE_GAIN = 2
const WHEEL_LINE_PIXELS = 33

const DOM_DELTA_LINE = 1
const DOM_DELTA_PAGE = 2

export function wheelPixels (deltaY: number, deltaMode: number, pageHeight: number) {
  if (deltaMode === DOM_DELTA_LINE) return deltaY * WHEEL_LINE_PIXELS
  if (deltaMode === DOM_DELTA_PAGE) return deltaY * pageHeight
  return deltaY
}

export interface SpeedDial {
  // Exact position, so the small deltas of a trackpad add up between steps of the setting
  position: number
  // The value last handed out; any other current value means the setting was changed elsewhere
  value: number
}

export function createSpeedDial (): SpeedDial {
  return { position: NaN, value: NaN }
}

// Returns the Base Speed after turning the dial; scrolling down or swiping up goes faster.
// `notchStep` is the speed one wheel notch adds
export function turnSpeedDial (dial: SpeedDial, current: number, pixels: number, notchStep: number) {
  if (current !== dial.value) dial.position = current
  const position = dial.position + pixels * notchStep / WHEEL_NOTCH_PIXELS
  dial.position = Math.min(Math.max(position, BASE_SPEED_MIN), BASE_SPEED_MAX)
  dial.value = Math.round(dial.position / BASE_SPEED_STEP) / Math.round(1 / BASE_SPEED_STEP)
  return dial.value
}

// A step in which Frame Size moves by this many powers of ten or more is a cut, not a pace (a film starting on
// the page, looping or seeking): Scale Flight flies nothing for it. A dive crosses a power of ten in some tenths
// of a second, a few steps
const METRES_CUT = 1

// What a frame's flight lays (Flown of scene.ts holds it): its speed in c, u by a particle's own clock, and in
// the field's own measure, scene units a 60 Hz frame
export interface FlightLaid {
  flightU: number
  speed: number
}

// The flight's numbers the scene carries from one frame to the next (its `own`): Frame Size at the last step,
// NaN before the first, and the flight that step worked out
export interface FlightHeld {
  metresWas: number
  speed: number
}

/**
 * Steps a frame's flight, `dt` seconds long, into `laid` and `own`: `speedBoost` a blast's boost of it, and
 * `depthLight` the world's light in the field's own measure at the hole's depth (lightAtDepth, below).
 */
export function stepFlight (
  laid: FlightLaid, own: FlightHeld, state: SimulationSettings, dt: number, speedBoost: number, depthLight: number
) {
  // The flight: Base Speed the way Direction says, and with Scale Flight the frame's own pace through the
  // powers of ten, in while it shrinks and back while it grows; within Base Speed's range either way. A step
  // with no time in it, or one the frame jumps in, flies nothing, and the next is measured from where it
  // left. It is the motion of the camera's and the holes' frame through the matter: a change of it pushes
  // every particle and star that keeps its speed at once (flightKick in step_laws.ts, kickOrbiters), and
  // the newborn are made at it. It is a speed in c, u by a particle's own clock, and the step keeps it in
  // the field's own measure (lightAtDepth). Scale Flight's pace is the mean over the step, so the flight
  // over a film's second is the metres its track moved, at any frame rate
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

// The world's light in the field's own measure, scene units a 60 Hz frame at the hole's depth, in a frame
// `width` by `height` whose focal length is half its long side: what a speed in c, the flight's, is in the
// numbers the step keeps (s_light times s_holeDepth / s_focal). None in a frame of no size yet
export const lightAtDepth = (state: SimulationSettings, width: number, height: number) => width > 0 && height > 0
  ? lightAcross(Math.min(width, height)) / REFERENCE_FPS * pivotOf(state) / (Math.max(width, height) / 2)
  : 0
// The flight a field made anew is made at, scene units a 60 Hz frame: Base Speed, in c, the way Direction
// says, with a blast's boost and no pace of the frame through the powers of ten, which the step after a field
// is made anew does not fly either (advance)
export const restingFlight = (blast: BlastFrame, state: SimulationSettings, width: number, height: number) =>
  heldFlight(state.baseSpeed * state.flightDirection) * sampleBlast(state, blastCrossing(state, width, height), blast).speedBoost *
  lightAtDepth(state, width, height)
