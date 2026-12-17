// The camera under the viewer's hand: what a wheel, a drag or two fingers on the scene do to the camera's
// settings, as camera_keys.ts says what a key does. The page's pointer (particle_canvas.tsx) calls these
// between frames, with where the last frame laid its zoom (scene.seeZoom).
//
// The zoom's law is layZoom's (camera_pose.ts): a point p of the picture stands on the screen at
// z + (p - z) Z, where z is the zoom's fixed point, which the camera's look L moves from the centre c:
// z = c + L / (1 - 1 / Z), kept inside the frame. So the look that holds a point p of the picture under a
// point s of the screen at a zoom Z is L = (p Z - s - c (Z - 1)) / Z, which has no pole at Z = 1: there it
// is clamped to nothing, as the whole picture has nowhere to look.
import { SIMULATION_SETTING_SPECS } from './simulation_specs'
import type { ZoomSeen } from './scene'

/** A look, or a point, in CSS pixels */
export interface Across {
  x: number
  y: number
}

export interface Pan {
  cameraX: number
  cameraY: number
}

// What the hand writes is finer than a slider's step, so a drag and a tween move the picture evenly; the
// sliders show it rounded as they show any value
const ZOOM_GRAIN = 1000
const PAN_GRAIN = 1000
const TURN_GRAIN = 10
const MOVE_GRAIN = 100

const held = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high)

/** A zoom inside the Zoom slider's range, on the hand's grain */
export function fitZoom (zoom: number) {
  const { min, max } = SIMULATION_SETTING_SPECS.cameraZoom
  return Math.round(held(zoom, min, max) * ZOOM_GRAIN) / ZOOM_GRAIN
}

const fitPan = (radii: number) => {
  const { min, max } = SIMULATION_SETTING_SPECS.cameraX
  return Math.round(held(radii, min, max) * PAN_GRAIN) / PAN_GRAIN
}

/** The orbit's angle, which goes round, and the elevation inside its slider's range, on the hand's grain */
export function fitTurn (yaw: number, pitch: number, out: { cameraYaw: number, cameraPitch: number }) {
  const { min, max } = SIMULATION_SETTING_SPECS.cameraPitch
  const wrapped = ((yaw + 180) % 360 + 360) % 360 - 180
  out.cameraYaw = Math.round(wrapped * TURN_GRAIN) / TURN_GRAIN
  out.cameraPitch = Math.round(held(pitch, min, max) * TURN_GRAIN) / TURN_GRAIN
}

/** A move of the 3D camera across its own axes, radii, inside its slider's range */
export function fitMove (radii: number) {
  const { min, max } = SIMULATION_SETTING_SPECS.cameraMoveRight
  return Math.round(held(radii, min, max) * MOVE_GRAIN) / MOVE_GRAIN
}

/** The point of the picture that the frame drew under a point of the screen */
export function pictureAt (seen: ZoomSeen, x: number, y: number, out: Across) {
  out.x = seen.x + (x - seen.x) / seen.zoom
  out.y = seen.y + (y - seen.y) / seen.zoom
}

/** The look the frame drew with: the camera's own pan and a pair's part of it together */
export function lookSeen (seen: ZoomSeen, out: Across) {
  const zoomed = 1 - 1 / seen.zoom
  out.x = (seen.x - seen.centreX) * zoomed
  out.y = (seen.y - seen.centreY) * zoomed
}

// A look as far as the frame lets the fixed point go: the camera never looks past the picture
const heldLook = (look: number, centre: number, size: number, zoomed: number) =>
  held(look, -centre * zoomed, (size - centre) * zoomed)

/** The look that holds the picture's point (`px`, `py`) under the screen's (`x`, `y`) at a zoom, as far as the frame lets it */
export function lookHolding (seen: ZoomSeen, px: number, py: number, x: number, y: number, zoom: number, out: Across) {
  const zoomed = 1 - 1 / zoom
  out.x = heldLook((px * zoom - x - seen.centreX * (zoom - 1)) / zoom, seen.centreX, seen.width, zoomed)
  out.y = heldLook((py * zoom - y - seen.centreY * (zoom - 1)) / zoom, seen.centreY, seen.height, zoomed)
}

/** A look moved by a drag of the picture across the screen at a zoom, as far as the frame lets it */
export function lookDragged (seen: ZoomSeen, from: Across, dx: number, dy: number, zoom: number, out: Across) {
  const zoomed = 1 - 1 / zoom
  out.x = heldLook(from.x - dx / zoom, seen.centreX, seen.width, zoomed)
  out.y = heldLook(from.y - dy / zoom, seen.centreY, seen.height, zoomed)
}

/**
 * Pan X and Pan Y that give a look, into `out`; `pair` is the part of the look a pair's camera adds (Pan in
 * Pair), which the pan leaves as it is. False where no hole gives the pan its length
 */
export function panFor (look: Across, seen: ZoomSeen, pair: Across, out: Pan) {
  if (!(seen.radius > 0)) return false
  out.cameraX = fitPan((look.x - pair.x) / seen.radius)
  // Pan Y counts up, the screen down
  out.cameraY = fitPan(-(look.y - pair.y) / seen.radius)
  return true
}

/** The pair's part of the look the frame drew with, what its own pan leaves of it */
export function pairLook (seen: ZoomSeen, pan: Pan, out: Across) {
  lookSeen(seen, out)
  out.x -= pan.cameraX * seen.radius
  out.y += pan.cameraY * seen.radius
}

// A wheel's pixels move the zoom toward its goal at this rate, the share of the way left that a second
// closes e times over, and by no more than this ratio a tick, under Cut at Zoom's default (simulation_specs.ts)
// so the trails streak and are not cut
const ZOOM_EASE_SECONDS = 0.07
const ZOOM_TICK_MOST = Math.log(1.06)
const ZOOM_THERE = 0.002

/** The next zoom of a tween from `zoom` toward `goal` after `seconds`; the goal itself once it is there */
export function zoomToward (zoom: number, goal: number, seconds: number) {
  const left = Math.log(goal / zoom)
  if (Math.abs(left) < ZOOM_THERE) return goal
  const step = left * (1 - Math.exp(-seconds / ZOOM_EASE_SECONDS))
  return zoom * Math.exp(held(step, -ZOOM_TICK_MOST, ZOOM_TICK_MOST))
}
