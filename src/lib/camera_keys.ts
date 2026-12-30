// The camera from the keyboard: what a key on the focused scene does to the camera's settings, and what a screen reader
// hears for it. The ranges, the steps and the names are the sliders' own (simulation_specs.ts), so the keys and
// Settings never disagree.
import { SIMULATION_SETTING_SPECS } from './simulation_specs'
import { uprightAt, wrapDegrees } from './camera_hand'
import type { ViewSide } from '../store/scene_pointer_store'

// The camera's settings the keys, Home and the hand's eases move
export const CAMERA_KEYS = ['cameraYaw', 'cameraPitch', 'cameraZoom', 'cameraX', 'cameraY', 'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn', 'cameraRoll',
  'cameraFall', 'cameraFallFree', 'cameraFallLook', 'cameraFallTurn'] as const
// Those of a camera going down into the hole, which no ease goes between: from the scene's own camera to it is a cut
export const DESCENT_KEYS: ReadonlySet<CameraKey> = new Set<CameraKey>(['cameraFall', 'cameraFallFree', 'cameraFallLook', 'cameraFallTurn'])
export type CameraKey = typeof CAMERA_KEYS[number]
export type CameraSettings = Record<CameraKey, number>
export type CameraChange = Partial<Record<CameraKey, number>>

// Over the Earth a key turns and slides the view by so many CSS pixels of the ground, whatever the zoom: as much of the frame, near or far
export const GROUND_KEY_PIXELS = 80
export const FINE_GROUND_KEY_PIXELS = 16
export const TURN_DEGREES = 5
const FINE_TURN_DEGREES = 1
const ZOOM_SHARE = 1.1

// The keys the scene takes, for aria-keyshortcuts
export const CAMERA_KEY_SHORTCUTS = 'ArrowLeft ArrowRight ArrowUp ArrowDown + - Home Backspace Shift+Backspace F 1 3 7 Shift+1 Shift+3 Shift+7 I J K L W A S D [ ] Enter Space C G PageUp PageDown Shift+F10 Escape'
// What they do, for a screen reader (the scene's aria-describedby): `turn` what the arrows do, `name` what stands at the
// hole's place, `framed` whether F has it to frame (stead_words.ts)
export const cameraKeysHelp = (turn: string, name: string, framed: boolean) => `The arrow keys ${turn}. ` +
  'Plus and minus zoom. I, J, K and L slide the view: they move the camera up, left, down and right. ' +
  `${framed ? `F frames the ${name} in the middle of the view. ` : ''}1, 3 and 7 look from the front, the right and the top, with Shift from the back, the left and below. ` +
  `Home puts the camera back where the preset in use has it; Backspace goes back to the view before, and with Shift forward again. W, A, S and D move the ${name} and anchor it; the square brackets make it smaller and larger; Enter or Space ` +
  'switches it between following the cursor and anchored; C anchors it in the middle. Page Up and Page Down change the speed. G takes the camera down into the hole and back: there plus and minus go down and up, Space goes by itself, the arrow keys look round, and 1, 3 and 7 look at the hole, at the edge of its dark and at the sky. Shift makes each ' +
  `step finer. Shift+F10 opens the scene's menu. Escape puts back a ${name} being dragged and a camera being turned or moved. ` +
  'While the start of the particles is being placed, W, A, S and D move it, the square brackets narrow and widen it, and Escape ends it.'

// Keys for the pointer's gestures that are no camera's, on the hole and the flight (particle_canvas.tsx): Enter and
// Space as a click, Page Up and Page Down as the wheel. Letters go by the key's place on the keyboard, whatever it
// types
export type HoleKey = 'up' | 'left' | 'down' | 'right' | 'switch' | 'centre' | 'faster' | 'slower' | 'larger' | 'smaller'
const HOLE_CODES: Record<string, HoleKey> = {
  KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right', KeyC: 'centre', BracketRight: 'larger', BracketLeft: 'smaller'
}
const HOLE_NAMED: Record<string, HoleKey> = { Enter: 'switch', ' ': 'switch', PageUp: 'faster', PageDown: 'slower' }
export const holeKeyOf = (code: string, key: string): HoleKey | null => HOLE_CODES[code] ?? HOLE_NAMED[key] ?? null
// A moving key's step of the hole on the screen, [across, down]
export const HOLE_KEY_STEPS: Record<'up' | 'left' | 'down' | 'right', readonly [number, number]> = {
  up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0]
}

// I J K L, by their places on the keyboard, slide the view as a drag with the right or the middle button does
// (particle_canvas.tsx)
export type Slide = 'up' | 'left' | 'down' | 'right'
const SLIDE_CODES: Record<string, Slide> = { KeyI: 'up', KeyJ: 'left', KeyK: 'down', KeyL: 'right' }
export const slideOf = (code: string): Slide | null => SLIDE_CODES[code] ?? null
const MOVE_RADII = 0.5
const FINE_MOVE_RADII = 0.1

// Blender's view digits, by their places on the keyboard and the number pad: [plain, with Shift]
const VIEW_CODES: Record<string, readonly [ViewSide, ViewSide]> = {
  Digit1: ['front', 'back'], Numpad1: ['front', 'back'],
  Digit3: ['right', 'left'], Numpad3: ['right', 'left'],
  Digit7: ['top', 'bottom'], Numpad7: ['top', 'bottom']
}
export const viewOf = (code: string, other: boolean): ViewSide | null => VIEW_CODES[code]?.[other ? 1 : 0] ?? null
export const descends = (code: string) => code === 'KeyG'
export const framesHole = (code: string) => code === 'KeyF'

// Orbit Angle and Elevation, degrees, of each side: the front looks along the flight, the top and the bottom are the
// poles. The camera looks along (cos pitch sin yaw, sin pitch, cos pitch cos yaw) (cameraTurn of camera_pose.ts) and
// stands opposite, so a quarter turn back puts it on the scene's right, +x: the side the gizmo over the scene then
// draws nearest (scene_nav.tsx)
export function viewAngles (side: ViewSide, out: { yaw: number, pitch: number }) {
  out.yaw = side === 'back' ? 180 : side === 'right' ? -90 : side === 'left' ? 90 : 0
  out.pitch = side === 'top' ? 90 : side === 'bottom' ? -90 : 0
}
export const VIEW_NAMES: Record<ViewSide, string> = {
  front: 'From the front', back: 'From the back', left: 'From the left', right: 'From the right', top: 'From above', bottom: 'From below'
}

function fit (key: CameraKey, value: number): number {
  const { min, max, step } = SIMULATION_SETTING_SPECS[key]
  const stepped = min + Math.round((value - min) / step) * step
  return Math.min(Math.max(Number(stepped.toFixed(6)), min), max)
}

// A pan moves the picture only while the camera is zoomed in (Pan X in simulation_specs.ts)
const canPan = (camera: CameraSettings) => camera.cameraZoom > 1

function zoomed (zoom: number, way: 1 | -1, fine: boolean): number {
  const { step } = SIMULATION_SETTING_SPECS.cameraZoom
  if (fine) return fit('cameraZoom', zoom + way * step)
  const next = fit('cameraZoom', way > 0 ? zoom * ZOOM_SHARE : zoom / ZOOM_SHARE)
  // Near the bottom of the range a share is less than a step: every press still moves the zoom
  return next === zoom ? fit('cameraZoom', zoom + way * step) : next
}

/**
 * The settings a key changes, or null when the key is not the camera's. `fine` is Shift; `home` is where
 * Home puts the camera, the camera of the preset the settings started from (cameraHome of preset_store.ts).
 * An arrow that has nowhere left to go returns an empty change: the key is still the camera's.
 */
export function cameraKeyChange (key: string, fine: boolean, camera: CameraSettings, home: Partial<Record<CameraKey, number>>): CameraChange | null {
  let change: CameraChange
  switch (key) {
  case 'ArrowLeft':
  case 'ArrowRight': {
    const way = (key === 'ArrowRight' ? 1 : -1) * uprightAt(camera.cameraPitch)
    change = { cameraYaw: wrapDegrees(camera.cameraYaw + way * (fine ? FINE_TURN_DEGREES : TURN_DEGREES)) }
    break
  }
  case 'ArrowUp':
  case 'ArrowDown': {
    const way = key === 'ArrowUp' ? 1 : -1
    change = { cameraPitch: wrapDegrees(camera.cameraPitch + way * (fine ? FINE_TURN_DEGREES : TURN_DEGREES)) }
    break
  }
  case '+':
  case '=':
    change = { cameraZoom: zoomed(camera.cameraZoom, 1, fine) }
    break
  case '-':
  case '_':
    change = { cameraZoom: zoomed(camera.cameraZoom, -1, fine) }
    break
  case 'Home':
    change = {}
    for (const name of CAMERA_KEYS) {
      const value = home[name]
      if (value !== undefined) change[name] = value
    }
    break
  default:
    return null
  }
  for (const name of CAMERA_KEYS) {
    if (change[name] === camera[name]) delete change[name]
  }
  return change
}

/** The settings a slide of the view changes: the camera moves across its own axes. Empty at a move's end */
export function slideChange (way: Slide, fine: boolean, camera: CameraSettings): CameraChange {
  const across = way === 'left' ? -1 : way === 'right' ? 1 : 0
  const up = way === 'up' ? 1 : way === 'down' ? -1 : 0
  const change: CameraChange = {}
  const step = fine ? FINE_MOVE_RADII : MOVE_RADII
  if (across !== 0) change.cameraMoveRight = fit('cameraMoveRight', camera.cameraMoveRight + across * step)
  if (up !== 0) change.cameraMoveUp = fit('cameraMoveUp', camera.cameraMoveUp + up * step)
  for (const name of CAMERA_KEYS) {
    if (change[name] === camera[name]) delete change[name]
  }
  return change
}

/** An arrow's or a slide key's way over the ground: 1 right or up, -1 left or down */
export const groundStep = (way: Slide, fine: boolean) => {
  const step = fine ? FINE_GROUND_KEY_PIXELS : GROUND_KEY_PIXELS
  return { across: way === 'left' ? -step : way === 'right' ? step : 0, up: way === 'up' ? step : way === 'down' ? -step : 0 }
}

/** Where the camera is after a slide, in the sliders' words */
export const describeSlide = (camera: CameraSettings) =>
  `${named('cameraMoveRight', camera.cameraMoveRight)}, ${named('cameraMoveUp', camera.cameraMoveUp)}`

export function cameraAtHome (camera: CameraSettings, home: Partial<Record<CameraKey, number>>) {
  for (const name of CAMERA_KEYS) {
    if ((name === 'cameraX' || name === 'cameraY') && !canPan(camera)) continue
    // With no descent, how one goes moves nothing
    if (DESCENT_KEYS.has(name) && name !== 'cameraFall' && camera.cameraFall === 0) continue
    if (home[name] !== undefined && home[name] !== camera[name]) return false
  }
  return true
}

export function homeChange (camera: CameraSettings, home: Partial<Record<CameraKey, number>>): CameraChange {
  const change: CameraChange = {}
  for (const name of CAMERA_KEYS) {
    const value = home[name]
    if (value !== undefined && value !== camera[name]) change[name] = value
  }
  return change
}

const named = (key: CameraKey, value: number) => `${SIMULATION_SETTING_SPECS[key].label} ${SIMULATION_SETTING_SPECS[key].format(value)}`

/** Where the camera is after a key, in the sliders' words */
export function describeCamera (key: string, camera: CameraSettings): string {
  if (key === 'Home') return 'Camera reset'
  if (key.startsWith('Arrow')) return `${named('cameraYaw', camera.cameraYaw)}, ${named('cameraPitch', camera.cameraPitch)}`
  return named('cameraZoom', camera.cameraZoom)
}
