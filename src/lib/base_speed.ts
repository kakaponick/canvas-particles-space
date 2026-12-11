// Base Speed: the flight's speed in c, u by a particle's own clock (docs/scene.md, "The flight is a particle's
// own speed"), its range, and how scrolling or swiping over the scene turns it like a dial

import { PHOTON_SPHERE, holeWell } from './units'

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
 * place from the hole, `carry` the carry there a unit of time, `lift` the well's (turnaroundLift of units.ts)
 * and `farClock` Far Clock's share; `toStill` into the hole's frame. Writes the speed into `out`.
 */
export function handOver (
  u: ArrayLike<number>, from: ArrayLike<number>, carry: ArrayLike<number>, lift: number, farClock: number, toStill: boolean, out: number[] | Float64Array
) {
  const r = Math.max(Math.hypot(from[0], from[1], from[2]), 1e-6)
  const n = [from[0] / r, from[1] / r, from[2] / r]
  const well = Math.max(holeWell(r, lift), 1e-6)
  const turn = PHOTON_SPHERE + lift
  const top = lift > 0 && r < turn ? lift / turn : 1
  const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  let along = dot(u, n)
  const pace = 1 + farClock * (well / Math.sqrt(along * along / top + well * (1 + dot(u, u) - along * along)) - 1)
  const side = toStill ? 1 : -1
  const move = [u[0] * pace + side * carry[0], u[1] * pace + side * carry[1], u[2] * pace + side * carry[2]]
  along = dot(move, n)
  const square = along * along / top + well * (dot(move, move) - along * along)
  const most = Math.sqrt(well / Math.max(well * well - square, 1e-4 * well * well))
  let k = 1 + farClock * (most - 1)
  for (let round = 0; round < 6; round++) {
    const root = Math.sqrt(k * k * square + well)
    k = Math.min(k - (k * (1 - farClock) + farClock * k * well / root - 1) / (1 - farClock + farClock * well * well / (root * root * root)), most)
  }
  for (let c = 0; c < 3; c++) out[c] = move[c] * k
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
