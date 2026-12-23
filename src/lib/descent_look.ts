// Where a camera going down into the hole looks: what of the sky it sees, as one shape on the sphere round it, and the
// look and turn that keep that shape in its frame. All of it goes by the camera's place and the look a hand left it,
// never by where it looks now: an aim that read the look it moves would send it back and forth for ever
import { createDescentCamera, type DescentSettings } from './descent_camera'
import { fallSeen } from './falling_camera'
import { fallSpunAim, SPUN_RAY } from './falling_spin'
import type { SimulationSettings } from './simulation_presets'
import { DEGREE } from './units'

// Directions are the camera's own as it looks straight down with no turn: right, down the picture, ahead to the hole
type Way = Float64Array
const way = () => new Float64Array(3)

// The rays the sky's edge is followed along round a place in it, the step out along each, degrees, and the halvings of the
// last: a thousandth of the smallest sky a hand leaves
const RAYS = 24
const OUT_STEP = 10
const HALVINGS = 18
// The parts the way from the hand's look to the sky's middle is walked in
const PARTS = 72
// The share of the frame's half height the dark's edge is let over its middle while the hole is small, and goes under it
// as the sky closes
const EDGE_OFF = 0.6
// A sky whose middle is under the first share of the frame's half height off straight up is looked at straight up, where a
// turn after it would only spin the picture, and one past the second at its middle
const UPRIGHT = 0.3
const LEANS = 0.9
// The sine of the look under which Turn is less and less the direction's and more the hand's: at the vertical it has none
const STEEP = 0.1

const camera = createDescentCamera()
const plain = {} as Record<keyof DescentSettings, number>
const ray = new Float64Array(SPUN_RAY)

// Lays the camera where the settings have it, looking straight down: false where it has no view
function stand (state: DescentSettings) {
  for (const key of ['cameraFall', 'cameraFallFree', 'cameraYaw', 'cameraPitch', 'blackHoleSpin', 'spinTilt', 'spinAxis'] as const) plain[key] = state[key]
  for (const key of ['cameraFallLook', 'cameraFallTurn', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch'] as const) plain[key] = 0
  return camera.lay(plain)
}

const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const angleOf = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  const [x, y, z] = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  return Math.atan2(Math.hypot(x, y, z), dot(a, b))
}
function unit (out: Way) {
  const size = Math.max(Math.hypot(out[0], out[1], out[2]), 1e-12)
  for (let k = 0; k < 3; k++) out[k] /= size
  return out
}

function seesSky (at: Way) {
  const { fallUp, fallNorth, fallEast, fallSpun, fallEdge } = camera.laid
  if (fallSpun[4] > 0) return fallSpunAim(dot(at, fallUp), dot(at, fallNorth), dot(at, fallEast), fallSpun, ray)
  return angleOf(at, fallUp) < fallEdge
}

const UP: Way = new Float64Array([0, 0, -1])
const probe = way()
const heart = way()
const first = way()
const second = way()

// `from` turned `angle` toward `toward`, square to it, into `out`
function turned (from: Way, toward: Way, angle: number, out: Way) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  for (let k = 0; k < 3; k++) out[k] = c * from[k] + s * toward[k]
  return out
}

function towardOf (look: number, turn: number, out: Way) {
  const across = Math.sin(look * DEGREE)
  out[0] = across * Math.sin(turn * DEGREE)
  out[1] = -across * Math.cos(turn * DEGREE)
  out[2] = Math.cos(look * DEGREE)
  return out
}

// A place in the sky, into `heart`: where the light comes from that falls in along the hole's own ray, straight up to a
// camera that does not go round with the hole (fallSpunFrame's boost turns it against the turn). The sky closes round it
function findSky () {
  const { fallUp, fallEast, fallSpun } = camera.laid
  for (let k = 0; k < 3; k++) heart[k] = fallUp[k] / fallSpun[1] - fallSpun[2] * fallEast[k]
  unit(heart)
}

/**
 * The sky the camera sees, as `stand` laid it: its middle into `middle`, and the radius, radians, of the round cap as large.
 * Round a spin its edge is followed from a place in it, and the two are integrals over what that edge holds, so both move as
 * smoothly as the camera does
 */
function skyShape (middle: Way) {
  middle.set(UP)
  if (camera.laid.fallSpun[4] <= 0) return camera.laid.fallEdge
  findSky()
  const least = Math.abs(heart[0]) < 0.6 ? 0 : 1
  for (let k = 0; k < 3; k++) first[k] = (k === least ? 1 : 0) - heart[least] * heart[k]
  unit(first)
  for (let k = 0; k < 3; k++) second[k] = heart[(k + 1) % 3] * first[(k + 2) % 3] - heart[(k + 2) % 3] * first[(k + 1) % 3]
  const out = way()
  middle.fill(0)
  let size = 0
  for (let index = 0; index < RAYS; index++) {
    turned(first, second, 2 * Math.PI * index / RAYS, out)
    let sky = 0
    let dark = Math.PI
    for (let angle = OUT_STEP; angle < 180; angle += OUT_STEP) {
      if (seesSky(turned(heart, out, angle * DEGREE, probe))) sky = angle * DEGREE
      else {
        dark = angle * DEGREE
        break
      }
    }
    for (let k = 0; k < HALVINGS; k++) {
      const half = 0.5 * (sky + dark)
      if (seesSky(turned(heart, out, half, probe))) sky = half
      else dark = half
    }
    const c = Math.cos(sky)
    const s = Math.sin(sky)
    size += 1 - c
    for (let k = 0; k < 3; k++) middle[k] += 0.5 * (sky - s * c) * out[k] + 0.5 * s * s * heart[k]
  }
  unit(middle)
  return Math.acos(Math.min(Math.max(1 - size / RAYS, -1), 1))
}

const middle = way()
const left = way()
const goal = way()
const level = way()
const path = Array.from({ length: PARTS + 1 }, way)
const walked = new Float64Array(PARTS + 1)

// The way from the hand's look to the goal, bent the way Look goes up from there where the two are nearly opposite
function placeOn (share: number, bend: number, out: Way) {
  for (let k = 0; k < 3; k++) out[k] = (1 - share) * left[k] + share * goal[k] + 4 * bend * share * (1 - share) * level[k]
  return unit(out)
}

export interface Aim { look: number, turn: number }

// A direction is two pairs of Look and Turn, the camera upright in one and upside down in the other (Look under 0, `side`
// -1): it keeps the one the hand has
function tell (at: Way, turn: number, side: number, out: Aim) {
  const across = Math.hypot(at[0], at[1])
  out.look = side * Math.atan2(across, at[2]) / DEGREE
  const apart = ((Math.atan2(side * at[0], -side * at[1]) / DEGREE - turn + 180) % 360 + 360) % 360 - 180
  out.turn = turn + apart * Math.min(across / STEEP, 1)
}

/**
 * Look and Turn, degrees, of a camera that keeps the sky in a frame `half` degrees from its middle to its edge, into `out`.
 * - `free`: the look and turn a hand left it, and as the dark comes over them, on toward the sky's middle just as far as
 *   keeps the dark's edge in the frame: at the hole while it stands whole in the frame, on its edge where that is level, at the
 *   sky's middle as it closes.
 * - `edge`: the dark's edge on the side that turn looks to.
 * - `sky`: the sky's middle.
 * Where the camera has no view it is the hand's own
 */
export function aimOnSky (state: DescentSettings, kind: 'free' | 'edge' | 'sky', look: number, turn: number, half: number, out: Aim) {
  out.look = look
  out.turn = turn
  if (!stand(state)) return
  const radius = skyShape(middle)
  const lean = angleOf(middle, UP) / DEGREE / half
  const share = Math.min(Math.max((lean - UPRIGHT) / (LEANS - UPRIGHT), 0), 1)
  const leans = share * share * (3 - 2 * share)
  for (let k = 0; k < 3; k++) goal[k] = (1 - leans) * UP[k] + leans * middle[k]
  unit(goal)
  if (kind === 'sky') {
    tell(goal, turn, 1, out)
    return
  }
  const from = kind === 'edge' ? 0 : look
  const side = from < 0 ? -1 : 1
  towardOf(from, turn, left)
  towardOf(from + 90 * side, turn, level)
  const bend = 0.25 * (1 - dot(left, goal)) ** 2
  path[0].set(left)
  for (let index = 1; index <= PARTS; index++) {
    placeOn(index / PARTS, bend, path[index])
    walked[index] = walked[index - 1] + angleOf(path[index - 1], path[index])
  }
  // How far along the way the sky begins: behind the hand's look where that is in it already
  let begins = walked[PARTS]
  if (seesSky(left)) {
    // The way's own heading at the hand's look, and back along it to the dark
    for (let k = 0; k < 3; k++) first[k] = left[k] - goal[k] - 4 * bend * level[k]
    const along = dot(first, left)
    for (let k = 0; k < 3; k++) first[k] -= along * left[k]
    // Looking at the sky's middle there is no way to go
    if (Math.hypot(first[0], first[1], first[2]) < 1e-6) return
    unit(first)
    let sky = 0
    let dark = Math.PI
    for (let angle = OUT_STEP; angle < 180; angle += OUT_STEP) {
      if (seesSky(turned(left, first, angle * DEGREE, probe))) sky = angle * DEGREE
      else {
        dark = angle * DEGREE
        break
      }
    }
    for (let k = 0; k < HALVINGS; k++) {
      const between = 0.5 * (sky + dark)
      if (seesSky(turned(left, first, between, probe))) sky = between
      else dark = between
    }
    begins = -sky
  } else {
    for (let index = 1; index <= PARTS; index++) {
      if (!seesSky(path[index])) continue
      let dark = (index - 1) / PARTS
      let sky = index / PARTS
      for (let k = 0; k < HALVINGS; k++) {
        const between = 0.5 * (sky + dark)
        if (seesSky(placeOn(between, bend, probe))) sky = between
        else dark = between
      }
      begins = walked[index - 1] + angleOf(path[index - 1], placeOn(sky, bend, probe))
      break
    }
  }
  const to = kind === 'edge' ? begins : begins + EDGE_OFF * half * DEGREE * Math.cos(radius)
  if (to <= 0) return
  let index = 1
  while (index < PARTS && walked[index] < to) index++
  const part = Math.min((to - walked[index - 1]) / Math.max(walked[index] - walked[index - 1], 1e-9), 1)
  for (let k = 0; k < 3; k++) probe[k] = path[index - 1][k] + part * (path[index][k] - path[index - 1][k])
  tell(unit(probe), turn, side, out)
}

/** What a descent's frame shows: the sky, or why there is none in it */
export type DescentSight = 'sky' | 'hovers' | 'inner' | 'unlit' | 'dark'

// Points of the frame asked across and down it: a sky too small to stand on one is looked for by its middle
const SIGHT_ACROSS = 15
const SIGHT_DOWN = 9
const SKY_KEYS = ['starsBrightness', 'nebula', 'cosmicWeb', 'plasma', 'gridSky'] as const
const shown = createDescentCamera()

export function descentSight (state: DescentSettings & Pick<SimulationSettings, typeof SKY_KEYS[number] | 'cameraZoom'>, width: number, height: number): DescentSight {
  if (!shown.lay(state)) return state.cameraFallFree > 0.5 ? 'inner' : 'hovers'
  if (SKY_KEYS.every(key => state[key] <= 0)) return 'unlit'
  const reach = 1 / Math.max(width, height, 1) / state.cameraZoom
  for (let row = 0; row < SIGHT_DOWN; row++) {
    for (let column = 0; column < SIGHT_ACROSS; column++) {
      const x = (2 * (column + 0.5) / SIGHT_ACROSS - 1) * width * reach
      const y = (2 * (row + 0.5) / SIGHT_DOWN - 1) * height * reach
      if (fallSeen(shown.laid, x, y, 0, probe)) return 'sky'
    }
  }
  // The sky's middle, by the camera's legs, as the frame sees it
  stand(state)
  skyShape(middle)
  const { fallUp, fallNorth, fallEast } = camera.laid
  const { laid } = shown
  const [up, north, east] = [dot(middle, fallUp), dot(middle, fallNorth), dot(middle, fallEast)]
  for (let k = 0; k < 3; k++) probe[k] = up * laid.fallUp[k] + north * laid.fallNorth[k] + east * laid.fallEast[k]
  return probe[2] > 0 && Math.abs(probe[0]) < width * reach * probe[2] && Math.abs(probe[1]) < height * reach * probe[2] ? 'sky' : 'dark'
}
