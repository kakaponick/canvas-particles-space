// The handles a hand takes the main hole by, where they stand on the screen (docs/ux_scene.md, "The handles on
// the hole"): the tip of the spin's axis, whose way from the hole's middle is Spin Axis and whose length Spin
// Tilt, and a knob on a rail beside the hole for its Depth. The canvas lays them for its pointer and for the
// marks drawn over the scene (particle_canvas.tsx, scene_marks.tsx), so both read one place; the axis's own
// geometry is camera_pose.ts's (axisSeen, axisLaid)
import { axisSeen, type AxisSeen, type HoleOnScreen } from './camera_pose'

// The axis at its whole length, side-on to the camera, reaches this many of the shadow's radii from the hole's
// middle, and this many CSS pixels past the rim at least, so its tip stands clear of the rim, where a drag
// sizes the hole; and never past this share of the frame's short side, so a hole that fills the frame keeps
// its tip inside it
const ARM_SHADOWS = 1.5
const ARM_PAST_RIM = 32
const ARM_MOST = 0.4
// The depth's rail lies along the tangent of a circle this many CSS pixels outside the rim, at the hole's
// lower right, or on the side that has room for it: as long as this many of the shadow's radii, within these
// CSS pixels, so a percent of Field Depth is no less than 0.7 px of the knob's way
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

// Where the handles stand, CSS pixels: the axis's whole length and its tip, whether the tip is the end away
// from the camera, the rail from the field's near end to its far and the knob on it, the way along the rail
// (a unit vector, up the screen), and how far from the hole's middle a resting mouse shows them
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
 * Lays the handles of a hole drawn at `hole` into `out`: `width` and `height` the frame, `turn` the camera's
 * (the pose's first nine), `tilt`, `axis` and `depth` Spin Tilt, Spin Axis and Depth as the settings hold
 * them, `seen` scratch. Allocates nothing
 */
export function layHandles (
  out: HandlesSeen, hole: HoleOnScreen, width: number, height: number, turn: ArrayLike<number>, tilt: number, axis: number, depth: number,
  seen: AxisSeen
) {
  const radius = hole.radius
  const arm = Math.min(Math.max(radius * ARM_SHADOWS, radius + ARM_PAST_RIM), Math.max(ARM_MOST * Math.min(width, height), ARM_PAST_RIM))
  axisSeen(seen, tilt, axis, turn)
  out.x = hole.x
  out.y = hole.y
  out.arm = arm
  out.tipX = hole.x + seen.x * arm
  out.tipY = hole.y + seen.y * arm
  out.far = seen.toward < 0
  // The rail's middle stands on the diagonal from the hole's middle, on the side that has room for it; its
  // way is the tangent there that runs up the screen, so the field's far end is drawn above its near one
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
  out.rail = rail
  out.nearX = middleX - wayX * rail / 2
  out.nearY = middleY - wayY * rail / 2
  out.farX = middleX + wayX * rail / 2
  out.farY = middleY + wayY * rail / 2
  const share = Math.min(Math.max(depth / 100, 0), 1)
  out.knobX = out.nearX + wayX * rail * share
  out.knobY = out.nearY + wayY * rail * share
  out.reach = Math.max(arm, radius + RAIL_PAST_RIM + rail / 2) + REACH_PAST
}

/** The handle a pointer at (`x`, `y`) is on, within `slop` CSS pixels of its knob: the nearer of the two */
export function handleAt (seen: HandlesSeen, x: number, y: number, slop: number): Handle {
  const tip = Math.hypot(x - seen.tipX, y - seen.tipY)
  const knob = Math.hypot(x - seen.knobX, y - seen.knobY)
  if (tip <= slop && tip <= knob) return 'axis'
  return knob <= slop ? 'depth' : ''
}

/** How far along the rail the point (`x`, `y`) lies from its near end, in percent of its length, past either end too */
export const alongRail = (seen: HandlesSeen, x: number, y: number) =>
  ((x - seen.nearX) * seen.wayX + (y - seen.nearY) * seen.wayY) / seen.rail * 100
