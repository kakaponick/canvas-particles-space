// The camera from the keyboard: what a key pressed on the focused scene does to the camera's settings, and
// the words a screen reader hears for it. The ranges, the steps and the names are the sliders' own
// (simulation_specs.ts), so the keys and the Settings panel never disagree.
import { SIMULATION_SETTING_SPECS } from './simulation_specs'

const CAMERA_KEYS = ['cameraYaw', 'cameraPitch', 'cameraZoom', 'cameraX', 'cameraY', 'cameraMoveRight', 'cameraMoveUp'] as const
type CameraKey = typeof CAMERA_KEYS[number]
export type CameraSettings = Record<CameraKey, number> & { threeD: boolean }
export type CameraChange = Partial<Record<CameraKey, number>>

// An arrow turns the 3D camera by this many degrees and pans the camera at rest by this many black hole radii;
// with Shift, by the fine step
const TURN_DEGREES = 5
const FINE_TURN_DEGREES = 1
const PAN_RADII = 0.5
const FINE_PAN_RADII = 0.1
// Plus and minus zoom by this share; with Shift, by one step of the Zoom slider
const ZOOM_SHARE = 1.1

// The keys the scene takes, for aria-keyshortcuts
export const CAMERA_KEY_SHORTCUTS = 'ArrowLeft ArrowRight ArrowUp ArrowDown + - Home I J K L W A S D [ ] Enter Space C PageUp PageDown Shift+F10 Escape'
// What they do, for a screen reader (the scene's aria-describedby)
export const CAMERA_KEYS_HELP = 'With 3D View on, the arrow keys circle the camera around the black hole; otherwise they pan a zoomed-in camera. ' +
  'Plus and minus zoom. I, J, K and L slide the view: they move the 3D camera up, left, down and right, and pan a zoomed-in camera otherwise. ' +
  'Home puts the camera back where the preset in use has it. W, A, S and D move the black hole and anchor it; the square brackets make it smaller and larger; Enter or Space ' +
  'switches it between following the cursor and anchored; C anchors it in the middle. Page Up and Page Down change the speed. Shift makes each ' +
  'step finer. Shift+F10 opens the scene\'s menu. Escape puts back a black hole being dragged and a camera being turned or moved.'

// What a key does to the black hole and the flight on the focused scene, the pointer's gestures that are no
// camera's (particle_canvas.tsx): W A S D move the hole, by the key's place on the keyboard whatever its
// letter; Enter and Space switch it as a click does; C sends it to the middle as a double click does; Page
// Up and Page Down change the speed as the wheel does
export type HoleKey = 'up' | 'left' | 'down' | 'right' | 'switch' | 'centre' | 'faster' | 'slower' | 'larger' | 'smaller'
const HOLE_CODES: Record<string, HoleKey> = {
  KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right', KeyC: 'centre', BracketRight: 'larger', BracketLeft: 'smaller'
}
const HOLE_NAMED: Record<string, HoleKey> = { Enter: 'switch', ' ': 'switch', PageUp: 'slower', PageDown: 'faster' }
export const holeKeyOf = (code: string, key: string): HoleKey | null => HOLE_CODES[code] ?? HOLE_NAMED[key] ?? null
// The way each moving key steps the hole on the screen, across and down
export const HOLE_KEY_STEPS: Record<'up' | 'left' | 'down' | 'right', readonly [number, number]> = {
  up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0]
}

// I J K L slide the view, by the keys' places on the keyboard whatever their letters, as W A S D move the hole:
// what a drag with the right or the middle button does (particle_canvas.tsx)
export type Slide = 'up' | 'left' | 'down' | 'right'
const SLIDE_CODES: Record<string, Slide> = { KeyI: 'up', KeyJ: 'left', KeyK: 'down', KeyL: 'right' }
export const slideOf = (code: string): Slide | null => SLIDE_CODES[code] ?? null
// The 3D camera moves by this many black hole radii a press; with Shift, by the fine step
const MOVE_RADII = 0.5
const FINE_MOVE_RADII = 0.1

// A value moved onto its slider's step and held inside its range
function fit (key: CameraKey, value: number): number {
  const { min, max, step } = SIMULATION_SETTING_SPECS[key]
  const stepped = min + Math.round((value - min) / step) * step
  return Math.min(Math.max(Number(stepped.toFixed(6)), min), max)
}

// The camera at rest has somewhere to look only while it is zoomed in (Pan X in simulation_specs.ts)
const canPan = (camera: CameraSettings) => camera.cameraZoom > 1

// The angle around the black hole goes round: past 180 it comes back at -180
const wrapYaw = (degrees: number) => ((degrees + 180) % 360 + 360) % 360 - 180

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
    const way = key === 'ArrowRight' ? 1 : -1
    if (camera.threeD) change = { cameraYaw: wrapYaw(camera.cameraYaw + way * (fine ? FINE_TURN_DEGREES : TURN_DEGREES)) }
    else if (canPan(camera)) change = { cameraX: fit('cameraX', camera.cameraX + way * (fine ? FINE_PAN_RADII : PAN_RADII)) }
    else change = {}
    break
  }
  case 'ArrowUp':
  case 'ArrowDown': {
    const way = key === 'ArrowUp' ? 1 : -1
    if (camera.threeD) change = { cameraPitch: fit('cameraPitch', camera.cameraPitch + way * (fine ? FINE_TURN_DEGREES : TURN_DEGREES)) }
    else if (canPan(camera)) change = { cameraY: fit('cameraY', camera.cameraY + way * (fine ? FINE_PAN_RADII : PAN_RADII)) }
    else change = {}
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

/**
 * The settings a slide of the view changes: the 3D camera moves across its own axes, the camera at rest pans
 * while it is zoomed in. Empty where it has nowhere to go
 */
export function slideChange (way: Slide, fine: boolean, camera: CameraSettings): CameraChange {
  const across = way === 'left' ? -1 : way === 'right' ? 1 : 0
  const up = way === 'up' ? 1 : way === 'down' ? -1 : 0
  const change: CameraChange = {}
  if (camera.threeD) {
    const step = fine ? FINE_MOVE_RADII : MOVE_RADII
    if (across !== 0) change.cameraMoveRight = fit('cameraMoveRight', camera.cameraMoveRight + across * step)
    if (up !== 0) change.cameraMoveUp = fit('cameraMoveUp', camera.cameraMoveUp + up * step)
  } else if (canPan(camera)) {
    const step = fine ? FINE_PAN_RADII : PAN_RADII
    if (across !== 0) change.cameraX = fit('cameraX', camera.cameraX + across * step)
    if (up !== 0) change.cameraY = fit('cameraY', camera.cameraY + up * step)
  }
  for (const name of CAMERA_KEYS) {
    if (change[name] === camera[name]) delete change[name]
  }
  return change
}

/** Where the camera is after a slide, in the sliders' words */
export function describeSlide (camera: CameraSettings): string {
  if (camera.threeD) return `${named('cameraMoveRight', camera.cameraMoveRight)}, ${named('cameraMoveUp', camera.cameraMoveUp)}`
  return canPan(camera) ? `${named('cameraX', camera.cameraX)}, ${named('cameraY', camera.cameraY)}` : 'Zoom in to slide the view'
}

/** Whether the camera stands where Home puts it */
export function cameraAtHome (camera: CameraSettings, home: Partial<Record<CameraKey, number>>) {
  for (const name of CAMERA_KEYS) {
    // The 3D camera's settings move nothing with 3D off, and a pan nothing while the whole picture shows
    if (!camera.threeD && (name === 'cameraYaw' || name === 'cameraPitch' || name === 'cameraMoveRight' || name === 'cameraMoveUp')) continue
    if ((name === 'cameraX' || name === 'cameraY') && !canPan(camera)) continue
    if (home[name] !== undefined && home[name] !== camera[name]) return false
  }
  return true
}

/** The settings Home puts back, those that stand elsewhere */
export function homeChange (camera: CameraSettings, home: Partial<Record<CameraKey, number>>): CameraChange {
  const change: CameraChange = {}
  for (const name of CAMERA_KEYS) {
    const value = home[name]
    if (value !== undefined && value !== camera[name]) change[name] = value
  }
  return change
}

const named = (key: CameraKey, value: number) => `${SIMULATION_SETTING_SPECS[key].label} ${SIMULATION_SETTING_SPECS[key].format(value)}`

/** Where the camera is after a key, in the sliders' words: the pair the key belongs to */
export function describeCamera (key: string, camera: CameraSettings): string {
  if (key === 'Home') return 'Camera reset'
  if (key.startsWith('Arrow')) {
    return camera.threeD
      ? `${named('cameraYaw', camera.cameraYaw)}, ${named('cameraPitch', camera.cameraPitch)}`
      : canPan(camera)
        ? `${named('cameraX', camera.cameraX)}, ${named('cameraY', camera.cameraY)}`
        : 'Zoom in to pan the camera'
  }
  return named('cameraZoom', camera.cameraZoom)
}
