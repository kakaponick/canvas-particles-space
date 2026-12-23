// The camera going down into the hole (falling_camera.ts) read off the settings alone, with no scene and no frame: how
// deep its view goes, where the dark begins, and whether anything but the dark stands in its frame. The hand on the scene
// (particle_canvas.tsx), the descent's panel and the film's check of a descent's pace (film_descent.ts) go by it
import { cameraPose, POSE_SLOTS } from './camera_pose'
import { createFallLaid, fallSeen, layFallView, type FallCamera, type FallPlace } from './falling_camera'
import { fallSpunEnd } from './falling_spin'
import type { SimulationSettings } from './simulation_presets'
import { DEGREE } from './units'

/** The settings a descent's view is read off */
export type DescentSettings = FallPlace & Pick<SimulationSettings,
  'cameraYaw' | 'cameraPitch' | 'cameraRoll' | 'cameraLookYaw' | 'cameraLookPitch' | 'blackHoleSpin' | 'spinTilt' | 'spinAxis'>

/** Whether the camera goes down into the hole: what layFall asks of the settings */
export const isDescending = (state: Pick<SimulationSettings, 'cameraFall' | 'blackHoleSize'>) => state.cameraFall > 0 && state.blackHoleSize > 0

/** The falling camera of some settings, laid as the scene lays it (layFall): `lay` is false where it has no view */
export function createDescentCamera () {
  const laid = { ...createFallLaid(), turn: new Float64Array(9) }
  const pose = new Float64Array(POSE_SLOTS)
  const camera: FallCamera = { roll: 0, lookYaw: 0, lookPitch: 0, spin: 0, spinRight: 0, spinUp: 0, spinToward: 0 }
  return {
    laid,
    camera,
    // The turn alone is asked for, so the point the camera circles is none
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
// The settings with another look or distance, for a question asked of them
const asked = {} as { -readonly [Key in keyof DescentSettings]: DescentSettings[Key] }
const ASKED_KEYS = [
  'cameraFall', 'cameraFallFree', 'cameraFallLook', 'cameraFallTurn', 'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch',
  'blackHoleSpin', 'spinTilt', 'spinAxis'
] as const satisfies readonly (keyof DescentSettings)[]
function ask (state: DescentSettings) {
  for (const key of ASKED_KEYS) asked[key] = state[key]
}

/**
 * Where a descent's view ends, in Schwarzschild radii, and nothing but black is drawn from there down: hovering, where
 * nothing stands still; falling, the second horizon, and the middle of a hole that does not spin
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

// The nearest a hand brings the camera to that end: hovering, the sky is 13 degrees across there and still a sky; to
// the middle of a still hole, a hundredth, where the picture stopped changing long before
const HAND_FROM_END = 0.002
const HAND_FROM_MIDDLE = 0.01
export const descentLeast = (end: number) => end + (end > 0 ? HAND_FROM_END : HAND_FROM_MIDDLE)

/**
 * How far down a descent is, on a scale its picture changes evenly along: the logarithm of what is left to the end. Far away
 * the dark grows as 1 / r, and near the horizon the sky over a hovering camera closes as the root of what is left
 */
export const descentDepth = (distance: number, end: number) => Math.log(Math.max(distance - end, 1e-6))
export const distanceAt = (depth: number, end: number) => end + Math.exp(depth)

/** What a descent's frame shows: the sky, or why there is none in it */
export type DescentSight = 'sky' | 'hovers' | 'inner' | 'unlit' | 'dark'

// Points of the frame asked across and down it: a sky of 9 degrees, the least a hand leaves, falls between no two
const SIGHT_ACROSS = 15
const SIGHT_DOWN = 9
const NOWHERE = new Float64Array(3)
const SKY_KEYS = ['starsBrightness', 'nebula', 'cosmicWeb', 'plasma', 'gridSky'] as const

export function descentSight (state: DescentSettings & Pick<SimulationSettings, typeof SKY_KEYS[number] | 'cameraZoom'>, width: number, height: number): DescentSight {
  if (!own.lay(state)) return state.cameraFallFree > 0.5 ? 'inner' : 'hovers'
  if (SKY_KEYS.every(key => state[key] <= 0)) return 'unlit'
  const reach = 1 / Math.max(width, height, 1) / state.cameraZoom
  for (let row = 0; row < SIGHT_DOWN; row++) {
    for (let column = 0; column < SIGHT_ACROSS; column++) {
      const x = (2 * (column + 0.5) / SIGHT_ACROSS - 1) * width * reach
      const y = (2 * (row + 0.5) / SIGHT_DOWN - 1) * height * reach
      if (fallSeen(own.laid, x, y, 0, NOWHERE)) return 'sky'
    }
  }
  return 'dark'
}
