// The descent camera (falling_camera.ts) read off the settings alone, with no scene or frame: how deep its view goes,
// where the dark begins, whether anything but dark is in frame. Used by the hand on the scene (particle_canvas.tsx),
// the descent's panel and the film's check of a descent's pace (film_descent.ts)
import { cameraPose, POSE_SLOTS } from './camera_pose'
import { createFallLaid, layFallView, type FallCamera, type FallPlace } from './falling_camera'
import { fallSpunEnd } from './falling_spin'
import type { SimulationSettings } from './simulation_presets'
import { DEGREE } from './units'

export type DescentSettings = FallPlace & Pick<SimulationSettings,
  'cameraYaw' | 'cameraPitch' | 'cameraRoll' | 'cameraLookYaw' | 'cameraLookPitch' | 'blackHoleSpin' | 'spinTilt' | 'spinAxis'>

/** The same test as layFall's */
export const isDescending = (state: Pick<SimulationSettings, 'cameraFall' | 'blackHoleSize'>) => state.cameraFall > 0 && state.blackHoleSize > 0

/** Laid as the scene lays it (layFall). lay: false where there is no view */
export function createDescentCamera () {
  const laid = { ...createFallLaid(), turn: new Float64Array(9) }
  const pose = new Float64Array(POSE_SLOTS)
  const camera: FallCamera = { roll: 0, lookYaw: 0, lookPitch: 0, spin: 0, spinRight: 0, spinUp: 0, spinToward: 0 }
  return {
    laid,
    camera,
    // Only the turn is wanted, so no point is circled
    lay (state: DescentSettings) {
      camera.roll = state.cameraRoll * DEGREE
      camera.lookYaw = state.cameraLookYaw * DEGREE
      camera.lookPitch = state.cameraLookPitch * DEGREE
      cameraPose(state.cameraYaw * DEGREE, state.cameraPitch * DEGREE, camera.roll, camera.lookYaw, camera.lookPitch, 0, 0, 0, 0, pose)
      for (let k = 0; k < 9; k++) laid.turn[k] = pose[k]
      // Spin Tilt and Spin Axis in the scene (seeSpins of companion.ts), whose y runs down and z away
      camera.spin = state.blackHoleSpin
      const right = -Math.sin(state.spinTilt * DEGREE) * Math.sin(state.spinAxis * DEGREE)
      const up = Math.sin(state.spinTilt * DEGREE) * Math.cos(state.spinAxis * DEGREE)
      const toward = Math.cos(state.spinTilt * DEGREE)
      camera.spinRight = pose[0] * right - pose[1] * up - pose[2] * toward
      camera.spinUp = -(pose[3] * right - pose[4] * up - pose[5] * toward)
      camera.spinToward = -(pose[6] * right - pose[7] * up - pose[8] * toward)
      laid.fallU = state.cameraFall > 0 ? 1 / state.cameraFall : 0
      if (laid.fallU === 0) return false
      layFallView(laid, state, camera)
      return laid.fallEdge >= 0
    }
  }
}

const own = createDescentCamera()
// Scratch copy of the settings, with another look or distance
const asked = {} as { -readonly [Key in keyof DescentSettings]: DescentSettings[Key] }
const ASKED_KEYS = [
  'cameraFall', 'cameraFallFree', 'cameraFallLook', 'cameraFallTurn', 'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch',
  'blackHoleSpin', 'spinTilt', 'spinAxis'
] as const satisfies readonly (keyof DescentSettings)[]
function ask (state: DescentSettings) {
  for (const key of ASKED_KEYS) asked[key] = state[key]
}

/**
 * In r_s, nothing but black is drawn from there down: hovering, where nothing stands still; falling, the second
 * horizon, or the middle of a still hole
 */
export function descentEnd (state: DescentSettings, free = state.cameraFallFree > 0.5) {
  if (state.blackHoleSpin <= 0) return free ? 0 : 1
  ask(state)
  asked.cameraRoll = 0
  asked.cameraLookYaw = 0
  asked.cameraLookPitch = 0
  asked.cameraFall = 10
  own.lay(asked)
  // Straight up is back toward the camera, before its head and Look turn it
  const { camera } = own
  return fallSpunEnd(state.blackHoleSpin, camera.spinToward / Math.hypot(camera.spinRight, camera.spinUp, camera.spinToward), free)
}

// Nearest a hand comes to that end, r_s. Hovering, the sky there is 0.1 degree across, a pixel or two; falling to the
// second horizon, a card's floats hold its light no nearer; to a still hole's middle, the picture stopped changing long
// before
const HOVERS_FROM_END = 1e-7
const FALLS_FROM_END = 0.002
const FALLS_FROM_MIDDLE = 0.01
export const descentLeast = (end: number, free: boolean) => end + (!free ? HOVERS_FROM_END : end > 0 ? FALLS_FROM_END : FALLS_FROM_MIDDLE)

// r_s left to the end from which a hovering camera's sky, 13 degrees across there, closes to its point
const CLOSES_FROM = 0.002

/**
 * Depth on a scale the picture changes evenly along: ln of what is left to the end (far away the dark grows as 1 / r).
 * Near the horizon a hovering camera's sky closes as sqrt(left), which ln would follow for ever, so from CLOSES_FROM it
 * goes by that root, at the same pace, to nothing
 */
export function descentDepth (distance: number, end: number) {
  const left = Math.max(distance - end, 0)
  return Math.log(Math.max(left, CLOSES_FROM)) - 2 * (1 - Math.sqrt(Math.min(left / CLOSES_FROM, 1)))
}
export function distanceAt (depth: number, end: number) {
  const past = Math.min(depth - Math.log(CLOSES_FROM), 0)
  return end + (past < 0 ? CLOSES_FROM * Math.max(1 + 0.5 * past, 0) ** 2 : Math.exp(depth))
}
