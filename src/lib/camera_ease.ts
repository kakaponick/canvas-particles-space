// How a move of the camera asked for in one go is laid in time: Home, the view before and after, a side, a step of the turn, the hole
// framed. Its length grows as the root of how far the picture goes, so near and far moves start and stop with the same push: at one
// length for all a near one drags and a far one is a jump
import { wrapDegrees } from './camera_hand'
import { CAMERA_KEYS, type CameraKey } from './camera_keys'

export type CameraPlace = Readonly<Record<CameraKey, number>>

// A move that takes the picture a whole measure (moveSize) lasts this long, ms, and any move no less and no more than these: under the
// first it is seen as no move, past the second a hand that goes through views waits for it
const MEASURE_MS = 700
const LEAST_MS = 200
const MOST_MS = 1200
// A measure: the camera turned by so many degrees, the picture so many times larger or smaller, or slid by a frame
const MEASURE_DEGREES = 90
const MEASURE_TIMES = 4
// The depth the camera is taken to stand at where no hole gives one, black hole radii
const PLAIN_DEPTH = 24
// The shares of its time an ease gathers pace over and brakes over; between them it goes evenly, at TOP times the mean. Quick to answer,
// longer to land, and so even that a zoom from end to end of the slider stays under Cut at Zoom's default (simulation_specs.ts) in each
// frame at 60 a second: past it the particles' trails are cut midway
const GATHER = 0.15
const BRAKE = 0.35
const TOP = 1 / (1 - (GATHER + BRAKE) / 2)

/** The depth of the hole's place before the camera, `far` radii at Move In 0; 0 where the camera is past it */
const depthOf = ({ cameraMoveIn }: CameraPlace, far: number) => Math.max((far > 0 ? far : PLAIN_DEPTH) - cameraMoveIn, 0)

// Where the hole's place is seen, across and up, in frames from the middle
const slidOf = (move: number, pan: number, zoom: number, depth: number, far: number) =>
  ((depth > 0 ? move / depth : 0) + pan / (far > 0 ? far : PLAIN_DEPTH)) * zoom / 2

/** How far the picture goes between two places of the camera, in measures: its turn, its growth by the zoom and by the approach, its slide */
export function moveSize (from: CameraPlace, to: CameraPlace, far: number) {
  const near = depthOf(from, far)
  const next = depthOf(to, far)
  const grown = Math.log(to.cameraZoom / from.cameraZoom) / Math.log(MEASURE_TIMES)
  const come = near > 0 && next > 0 ? Math.log(near / next) / Math.log(MEASURE_TIMES) : near === next ? 0 : 1
  return Math.hypot(
    wrapDegrees(to.cameraYaw - from.cameraYaw) / MEASURE_DEGREES, wrapDegrees(to.cameraPitch - from.cameraPitch) / MEASURE_DEGREES,
    wrapDegrees(to.cameraRoll - from.cameraRoll) / MEASURE_DEGREES, grown, come,
    slidOf(to.cameraMoveRight, to.cameraX, to.cameraZoom, next, far) - slidOf(from.cameraMoveRight, from.cameraX, from.cameraZoom, near, far),
    slidOf(to.cameraMoveUp, to.cameraY, to.cameraZoom, next, far) - slidOf(from.cameraMoveUp, from.cameraY, from.cameraZoom, near, far)
  )
}

/** The same of a turn alone, degrees */
export const turnSize = (yaw: number, pitch: number) => Math.hypot(yaw, pitch) / MEASURE_DEGREES

/** How long a move of so many measures lasts, ms, at the user's Move Pace */
export const easeMs = (size: number, pace: number) => Math.min(Math.max(MEASURE_MS * Math.sqrt(size), LEAST_MS), MOST_MS) / pace

/** The share of the way gone at a share of the time, from rest to rest */
export function easeShare (time: number) {
  if (time <= 0) return 0
  if (time >= 1) return 1
  if (time < GATHER) return TOP * time * time / (2 * GATHER)
  if (time > 1 - BRAKE) return 1 - TOP * (1 - time) * (1 - time) / (2 * BRAKE)
  return TOP * (time - GATHER / 2)
}

/**
 * The share of a straight way gone at `part` of an ease while what scales the picture goes `times` as large along it (the depth before
 * the camera, one over the zoom): the picture grows evenly, and the point both ends hold in place stays in it
 */
export const straightShare = (times: number, part: number) => !(times > 0) || Math.abs(times - 1) < 1e-6 ? part : (times ** part - 1) / (times - 1)

/** The camera `part` of the way between two places, into `out`; `cut`: settings no ease goes between, which stand at the end's at once */
export function placeBetween (from: CameraPlace, to: CameraPlace, far: number, part: number, cut: ReadonlySet<CameraKey>, out: Record<CameraKey, number>) {
  const near = depthOf(from, far)
  const next = depthOf(to, far)
  const moved = straightShare(near > 0 && next > 0 ? next / near : 1, part)
  const panned = straightShare(from.cameraZoom / to.cameraZoom, part)
  for (const key of CAMERA_KEYS) {
    const a = from[key]
    const b = to[key]
    if (part >= 1 || cut.has(key)) out[key] = b
    else if (key === 'cameraZoom') out[key] = a * (b / a) ** part
    else if (key === 'cameraYaw' || key === 'cameraPitch' || key === 'cameraRoll') out[key] = wrapDegrees(a + wrapDegrees(b - a) * part)
    else out[key] = a + (b - a) * (key === 'cameraX' || key === 'cameraY' ? panned : moved)
  }
}
