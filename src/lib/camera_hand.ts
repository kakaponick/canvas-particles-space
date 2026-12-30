// The camera under the viewer's hand: what a wheel, a drag or two fingers on the scene do to the camera's settings
// (keys: camera_keys.ts). The page's pointer (particle_canvas.tsx) calls these between frames, with where the last
// frame laid its zoom (scene.seeZoom).
//
// The zoom's law is layZoom's (camera_pose.ts): a point p of the picture stands on the screen at z + (p - z) Z, z the
// zoom's fixed point, which the camera's look L moves from the centre c: z = c + L / (1 - 1 / Z), kept inside the
// frame. So the look that holds p under a screen point s at zoom Z is L = (p Z - s - c (Z - 1)) / Z, with no pole at Z
// = 1: there it is clamped to nothing, the whole picture having nowhere to look.
import { SIMULATION_SETTING_SPECS } from './simulation_specs'
import { scrollShare } from './scroll_motion'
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

// Finer than the sliders' steps, so a drag and a tween move the picture evenly; the sliders show it rounded
const ZOOM_GRAIN = 1000
// The Earth's radius is a thousand pixels and more before the zoom: a step of it stays under one at the closest zoom
const PAN_GRAIN = 100000
const TURN_GRAIN = 10
// A turn over the Earth through a long lens, where a tenth of a degree is a tenth of the frame
export const FINE_TURN_GRAIN = 10000
// Mouse Look: degrees a CSS pixel of the mouse's way turns the camera at its pace of 1 (750 px a quarter turn), and the
// finer grain so slow a turn is written on
const LOOK_DEGREES_PER_PIXEL = 0.12
const LOOK_GRAIN = 10000
// A move over the Earth is one of its radius, a hundred thousand pixels of near ground through a long lens
const MOVE_GRAIN = 1000000

const held = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high)

export function fitZoom (zoom: number) {
  const { min, max } = SIMULATION_SETTING_SPECS.cameraZoom
  return Math.round(held(zoom, min, max) * ZOOM_GRAIN) / ZOOM_GRAIN
}

const fitPan = (radii: number) => {
  const { min, max } = SIMULATION_SETTING_SPECS.cameraX
  return Math.round(held(radii, min, max) * PAN_GRAIN) / PAN_GRAIN
}

/** An angle brought round into -180 to 180 degrees: the short way round */
export const wrapDegrees = (degrees: number) => ((degrees + 180) % 360 + 360) % 360 - 180

export function fitTurn (yaw: number, pitch: number, out: { cameraYaw: number, cameraPitch: number }, grain = TURN_GRAIN) {
  out.cameraYaw = Math.round(wrapDegrees(yaw) * grain) / grain
  out.cameraPitch = Math.round(wrapDegrees(pitch) * grain) / grain
}

/**
 * -1 where an Elevation past a pole stands the camera upside down, else 1: a turn round the hole times this carries the picture
 * the way the hand goes. Read as a gesture begins, so a drag over a pole does not turn back on itself
 */
export const uprightAt = (pitch: number) => Math.abs(wrapDegrees(pitch)) > 90 ? -1 : 1

/**
 * Mouse Look: Orbit Angle and Elevation (`at`, degrees) turned by the mouse's way of `x`, `y` CSS pixels, right and down.
 * The camera looks the way the mouse goes, upside down too, round and over the poles with no end
 */
export function lookTurn (at: { cameraYaw: number, cameraPitch: number }, x: number, y: number) {
  at.cameraYaw = wrapDegrees(at.cameraYaw + x * LOOK_DEGREES_PER_PIXEL * uprightAt(at.cameraPitch))
  at.cameraPitch = wrapDegrees(at.cameraPitch + y * LOOK_DEGREES_PER_PIXEL)
}

export const fitLook = (at: { cameraYaw: number, cameraPitch: number }, out: { cameraYaw: number, cameraPitch: number }) => fitTurn(at.cameraYaw, at.cameraPitch, out, LOOK_GRAIN)

/** A move of the camera across its own axes, radii, inside its slider's range */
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

// The wheel's zoom goes to its goal as every scroll does (scroll_motion.ts), and by no more than this ratio a tick,
// under Cut at Zoom's default (simulation_specs.ts) so the trails streak and are not cut
const ZOOM_TICK_MOST = Math.log(1.06)
const ZOOM_THERE = 0.002

/** The next zoom of a tween from `zoom` toward `goal` after `seconds`; the goal itself once it is there */
export function zoomToward (zoom: number, goal: number, seconds: number) {
  const left = Math.log(goal / zoom)
  if (Math.abs(left) < ZOOM_THERE) return goal
  return zoom * Math.exp(held(left * scrollShare(seconds), -ZOOM_TICK_MOST, ZOOM_TICK_MOST))
}
