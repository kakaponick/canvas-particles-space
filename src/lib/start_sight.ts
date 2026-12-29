// Where the flight begins, as the camera sees it: the birth disc (Spawn X, Spawn Y, Spawn Radius) standing across the
// line of flight at the field's far end, Field Depth away (docs/scene/birth.md, "The flight begins in a disc off the
// line of flight"), and the place on that plane a point of the screen shows. The scene's marks draw it and the hand
// drags it (docs/ux_scene.md, "The start of the flight"). It is drawn where it stands: the bend of light by a hole on
// the way is the picture's, not the mark's. Allocates nothing
import { NEAR_DEPTH, type HoleSight, type ZoomDrawn } from './camera_pose'

/** The settings that say where the flight begins, scene units: right and up of the line of flight, wide, away */
export interface StartSettings {
  spawnX: number
  spawnY: number
  spawnRadius: number
  farZ: number
}

// CSS pixels. x, y: the disc's middle; the rim is the ellipse the unit circle goes to by (u, v) -> (rimX + a u, rimY +
// b u + c v); seen: the middle stands before the camera; whole: so does all of the rim, which is then an ellipse
export interface StartSeen {
  x: number
  y: number
  rimX: number
  rimY: number
  a: number
  b: number
  c: number
  seen: boolean
  whole: boolean
}

export const createStartSeen = (): StartSeen => ({ x: 0, y: 0, rimX: 0, rimY: 0, a: 1, b: 0, c: 1, seen: false, whole: false })

// The least half width the rim is drawn with, CSS pixels: seen edge on it is a line, which no ellipse is
const RIM_LEAST = 0.5
// Below this sine of its angle to the disc's plane a ray has no place on it: edge on
const PLANE_EDGE_ON = 1e-3

/**
 * Lays into `out` where the frame that laid `drawn` (its zoom and shake), `sight` and `pose` (its camera) shows the
 * disc of `start`. A plane goes to the screen by a homography H, whose columns are the disc's two radii and its middle
 * in the camera's frame; the circle's dual conic diag(1, 1, -1) goes by it to M = H diag(1, 1, -1) H^T, the dual of the
 * ellipse seen: its middle is M's last column over its last number, and M less that middle is the ellipse's square.
 */
export function layStart (out: StartSeen, start: StartSettings, drawn: ZoomDrawn, sight: HoleSight, pose: ArrayLike<number>) {
  const { focal, vanishX, vanishY, holeDepth } = sight
  const x = start.spawnX
  const y = -start.spawnY
  const away = start.farZ - holeDepth
  const depth = pose[6] * x + pose[7] * y + pose[8] * away + pose[11]
  out.seen = depth > NEAR_DEPTH
  out.whole = false
  if (!out.seen) return
  const across = pose[0] * x + pose[1] * y + pose[2] * away + pose[9]
  const down = pose[3] * x + pose[4] * y + pose[5] * away + pose[10]
  // From the camera's picture to the screen: the zoom about its fixed point, the shake
  const zoom = drawn.cameraZoom
  const scale = focal * zoom
  const fromX = drawn.zoomX + (vanishX - drawn.shakeX - drawn.zoomX) * zoom
  const fromY = drawn.zoomY + (vanishY - drawn.shakeY - drawn.zoomY) * zoom
  out.x = fromX + scale * across / depth
  out.y = fromY + scale * down / depth
  const radius = start.spawnRadius
  const ax = pose[0] * radius
  const ay = pose[3] * radius
  const az = pose[6] * radius
  const bx = pose[1] * radius
  const by = pose[4] * radius
  const bz = pose[7] * radius
  // Above 0 while the whole disc stands before the camera's plane
  const ahead = depth * depth - az * az - bz * bz
  if (!(ahead > 0) || !(depth - Math.sqrt(az * az + bz * bz) > NEAR_DEPTH)) return
  const middleX = (across * depth - ax * az - bx * bz) / ahead
  const middleY = (down * depth - ay * az - by * bz) / ahead
  const xx = (ax * ax + bx * bx - across * across) / ahead + middleX * middleX
  const xy = (ax * ay + bx * by - across * down) / ahead + middleX * middleY
  const yy = (ay * ay + by * by - down * down) / ahead + middleY * middleY
  out.rimX = fromX + scale * middleX
  out.rimY = fromY + scale * middleY
  out.a = Math.max(scale * Math.sqrt(Math.max(xx, 0)), RIM_LEAST)
  out.b = scale * scale * xy / out.a
  out.c = Math.max(Math.sqrt(Math.max(scale * scale * yy - out.b * out.b, 0)), RIM_LEAST)
  out.whole = true
}

/** How far (`x`, `y`) stands from the rim along the line to its middle, CSS pixels: 0 on it; Infinity with no rim */
export function offRim (seen: StartSeen, x: number, y: number) {
  if (!seen.seen || !seen.whole) return Infinity
  const fromX = x - seen.rimX
  const fromY = y - seen.rimY
  const u = fromX / seen.a
  const v = (fromY - seen.b * u) / seen.c
  const share = Math.sqrt(u * u + v * v)
  return share > 0 ? Math.abs(share - 1) * Math.sqrt(fromX * fromX + fromY * fromY) / share : Infinity
}

/**
 * Into `out`, the Spawn X and Spawn Y (scene units, up) of the place the screen's (`x`, `y`) shows on the plane the
 * flight begins in, `farZ` away, through the camera of the frame (layStart). False where that plane is edge on to the
 * pointer or behind the camera.
 */
export function startPlaceFor (
  out: { x: number, y: number }, x: number, y: number, farZ: number, drawn: ZoomDrawn, sight: HoleSight, pose: ArrayLike<number>
) {
  const { focal, vanishX, vanishY, holeDepth } = sight
  const zoom = drawn.cameraZoom
  const rayX = (drawn.zoomX + (x - drawn.zoomX) / zoom + drawn.shakeX - vanishX) / focal
  const rayY = (drawn.zoomY + (y - drawn.zoomY) / zoom + drawn.shakeY - vanishY) / focal
  const wayX = pose[0] * rayX + pose[3] * rayY + pose[6]
  const wayY = pose[1] * rayX + pose[4] * rayY + pose[7]
  const wayZ = pose[2] * rayX + pose[5] * rayY + pose[8]
  if (Math.abs(wayZ) < PLANE_EDGE_ON * Math.sqrt(wayX * wayX + wayY * wayY + wayZ * wayZ)) return false
  const eyeX = -(pose[0] * pose[9] + pose[3] * pose[10] + pose[6] * pose[11])
  const eyeY = -(pose[1] * pose[9] + pose[4] * pose[10] + pose[7] * pose[11])
  const eyeZ = -(pose[2] * pose[9] + pose[5] * pose[10] + pose[8] * pose[11])
  const ahead = (farZ - holeDepth - eyeZ) / wayZ
  if (!(ahead > NEAR_DEPTH)) return false
  out.x = eyeX + ahead * wayX
  out.y = -(eyeY + ahead * wayY)
  return true
}
