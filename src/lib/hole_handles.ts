// The main hole's drag handles on screen (docs/ux_scene.md, "The handles on the hole"): the tip of the spin's axis (its
// way from the hole's middle is Spin Axis, its length Spin Tilt), or of the axis of a planet in its stead, and a knob on
// a rail beside the hole for Depth. The canvas lays them for its pointer and for the scene's marks (particle_canvas.tsx,
// scene_marks.tsx), so both read one place. The axis's geometry is camera_pose.ts's (axisSeen, axisLaid)
import { axisSeen, type AxisSeen, type HoleOnScreen } from './camera_pose'
import type { SimulationSettings } from './simulation_presets'

// The whole axis, side-on: ARM_SHADOWS shadow radii from the middle, at least ARM_PAST_RIM CSS pixels past the rim (a
// drag at the rim sizes the hole), at most ARM_MOST of the frame's short side (a frame-filling hole keeps its tip
// inside)
const ARM_SHADOWS = 1.5
const ARM_PAST_RIM = 32
const ARM_MOST = 0.4
// Depth's rail: tangent to a circle RAIL_PAST_RIM CSS pixels outside the rim, at the lower right or the side with room;
// RAIL_SHADOWS shadow radii long, within RAIL_LEAST to RAIL_MOST, so a percent of Field Depth is at least 0.7 px of
// knob travel
const RAIL_PAST_RIM = 30
const RAIL_SHADOWS = 1.1
const RAIL_LEAST = 72
const RAIL_MOST = 132
// A resting mouse shows the handles this many CSS pixels past the farthest of them
const REACH_PAST = 28
// A press takes a handle this near its knob, CSS pixels: a mouse or pen, and a finger, whose target is 44 px
export const HANDLE_SLOP = 10
export const HANDLE_SLOP_TOUCH = 22
// A tip this near the hole's middle, CSS pixels, is the axis along the line to the camera
export const AXIS_AT_CAMERA = 5
const DIAGONAL = Math.SQRT1_2

export type Handle = '' | 'axis' | 'depth'

// The settings the axis's tip lays: its way on the screen, from up round to the left, and its lean. A planet does not
// turn by the hole's spin: its own axis is Roll and Facing Latitude
export interface AxisKeys {
  way: 'spinAxis' | 'planetRoll'
  lean: 'spinTilt' | 'planetLatitude'
}
const SPIN_AXIS: AxisKeys = { way: 'spinAxis', lean: 'spinTilt' }
const PLANET_AXIS: AxisKeys = { way: 'planetRoll', lean: 'planetLatitude' }
export const axisKeys = (state: Pick<SimulationSettings, 'planet'>) => state.planet > 0 ? PLANET_AXIS : SPIN_AXIS

/**
 * The lean of an axis from the line to the camera, degrees, by the setting that holds it, and that setting by the lean:
 * a planet's north stands its Facing Latitude over the picture's plane, so the one is 90 less the other
 */
export const leanBy = (key: AxisKeys['lean'], degrees: number) => key === 'planetLatitude' ? 90 - degrees : degrees

// CSS pixels. arm: the whole axis's length; far: the tip is the end away from the camera; near, far X and Y: the rail's
// ends at the field's near and far; way: unit vector along the rail, up the screen; rail: its length; reach: from the
// hole's middle, where a resting mouse shows them. The arm and the rail are 0 where that handle is not there
export interface HandlesSeen {
  x: number
  y: number
  arm: number
  tipX: number
  tipY: number
  far: boolean
  nearX: number
  nearY: number
  farX: number
  farY: number
  knobX: number
  knobY: number
  wayX: number
  wayY: number
  rail: number
  reach: number
}

export const createHandles = (): HandlesSeen => ({
  x: 0, y: 0, arm: 0, tipX: 0, tipY: 0, far: false, nearX: 0, nearY: 0, farX: 0, farY: 0, knobX: 0, knobY: 0, wayX: DIAGONAL, wayY: -DIAGONAL, rail: 0, reach: 0
})

/**
 * Lays the handles of `hole` into `out`. `width`, `height`: the frame; `turn`: the camera's (the pose's first nine);
 * `aims`, `rides`: whether the axis's settings and Depth change the picture now (the gates of their specs), as a handle
 * that moves nothing is not there; `seen`: scratch. False with neither. Allocates nothing
 */
export function layHandles (
  out: HandlesSeen, hole: HoleOnScreen, width: number, height: number, turn: ArrayLike<number>,
  state: Pick<SimulationSettings, 'planet' | 'spinTilt' | 'spinAxis' | 'planetLatitude' | 'planetRoll' | 'blackHoleDepth'>, aims: boolean, rides: boolean, seen: AxisSeen
) {
  const keys = axisKeys(state)
  const radius = hole.radius
  const arm = Math.min(Math.max(radius * ARM_SHADOWS, radius + ARM_PAST_RIM), Math.max(ARM_MOST * Math.min(width, height), ARM_PAST_RIM))
  axisSeen(seen, leanBy(keys.lean, state[keys.lean]), state[keys.way], turn)
  out.x = hole.x
  out.y = hole.y
  out.arm = aims ? arm : 0
  out.tipX = hole.x + seen.x * arm
  out.tipY = hole.y + seen.y * arm
  out.far = seen.toward < 0
  // Rail's middle on the diagonal, on the side with room; its way is the tangent running up the screen, so the field's
  // far end is above its near one
  const rail = Math.min(Math.max(radius * RAIL_SHADOWS, RAIL_LEAST), RAIL_MOST)
  const off = (radius + RAIL_PAST_RIM) * DIAGONAL
  const room = off + rail / 2 * DIAGONAL
  const sideX = hole.x + room > width && hole.x - room >= 0 ? -1 : 1
  const sideY = hole.y + room > height && hole.y - room >= 0 ? -1 : 1
  const wayX = sideX * sideY * DIAGONAL
  const wayY = -DIAGONAL
  const middleX = hole.x + sideX * off
  const middleY = hole.y + sideY * off
  out.wayX = wayX
  out.wayY = wayY
  out.rail = rides ? rail : 0
  out.nearX = middleX - wayX * rail / 2
  out.nearY = middleY - wayY * rail / 2
  out.farX = middleX + wayX * rail / 2
  out.farY = middleY + wayY * rail / 2
  const share = Math.min(Math.max(state.blackHoleDepth / 100, 0), 1)
  out.knobX = out.nearX + wayX * rail * share
  out.knobY = out.nearY + wayY * rail * share
  out.reach = Math.max(aims ? arm : 0, rides ? radius + RAIL_PAST_RIM + rail / 2 : 0) + REACH_PAST
  return aims || rides
}

/** The handle a pointer at (`x`, `y`) is on, within `slop` CSS pixels of its knob: the nearer of the two */
export function handleAt (seen: HandlesSeen, x: number, y: number, slop: number): Handle {
  const tip = seen.arm > 0 ? Math.hypot(x - seen.tipX, y - seen.tipY) : Infinity
  const knob = seen.rail > 0 ? Math.hypot(x - seen.knobX, y - seen.knobY) : Infinity
  if (tip <= slop && tip <= knob) return 'axis'
  return knob <= slop ? 'depth' : ''
}

/** (`x`, `y`) along the rail from its near end, percent of its length, unclamped */
export const alongRail = (seen: HandlesSeen, x: number, y: number) =>
  ((x - seen.nearX) * seen.wayX + (y - seen.nearY) * seen.wayY) / seen.rail * 100
