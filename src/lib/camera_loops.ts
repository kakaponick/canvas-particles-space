// The camera led round by loops (knob_loops.ts): which of its settings a loop leads, a flight there and back between two
// views, and the length of all of its rounds as one number
import { LOOP_SECONDS, isCircle, loopSpec, readLoops, withoutLoops, type KnobLoop } from './knob_loops'
import type { SimulationSettings } from './simulation_presets'

/** The camera's settings a loop leads, as the Camera Motion card lists them: its turns, its reach, its moves, its pans */
export const CAMERA_LOOP_KEYS = [
  'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraZoom', 'cameraLookYaw', 'cameraLookPitch', 'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn', 'cameraX', 'cameraY'
] as const
export type CameraLoopKey = typeof CAMERA_LOOP_KEYS[number]
export type CameraStand = Record<CameraLoopKey, number>

const LED: ReadonlySet<string> = new Set(CAMERA_LOOP_KEYS)

/** Whether a loop of this setting leads the camera */
export const leadsCamera = (key: string) => LED.has(key)
/** The loops of the camera alone, in the order they were begun */
export const cameraLoops = (text: string) => text === '' ? [] : readLoops(text).filter(loop => LED.has(loop.key))
/** The text without the camera's loops, or with another text's in their place */
export const withCameraLoops = (text: string, instead = '') => withoutLoops(text, CAMERA_LOOP_KEYS, instead)

// The turns round what stands in the middle, and those of the camera's own head
const CIRCLES: readonly string[] = ['cameraYaw', 'cameraPitch']
const HEAD: readonly string[] = ['cameraLookYaw', 'cameraLookPitch']
type Subject = Pick<SimulationSettings, 'cameraZoom' | 'cluster' | 'clusterSize' | 'blackHoleSize' | 'starSystem'>
// A list of bodies with no hole, as a share of the frame: how large they are drawn is worked out in the scene alone
const BODIES_SHARE = 0.1

/**
 * How many times longer a turn of the camera takes to go by at the pace it has over the whole picture. The sky, and all that a
 * turn of the head passes, goes by as many times faster as the zoom is closer; round a body in the middle its own edge
 * does, by as much of the frame as it fills. 1 for what is no turn
 */
export function turnTimes (key: string, state: Subject) {
  if (HEAD.includes(key)) return Math.max(state.cameraZoom, 1)
  if (!CIRCLES.includes(key)) return 1
  const share = state.cluster > 0 ? state.clusterSize / 100 : state.blackHoleSize > 0 ? state.blackHoleSize / 100 : state.starSystem !== '' ? BODIES_SHARE : 1
  return Math.max(state.cameraZoom * share, 1)
}

// A flight takes this long at least there and back, and as long as keeps its turns as slow as a circle's
const FLIGHT_LEAST = 8
const TURN_A_SECOND = 18
// Two stands closer than this are one: under a slider's finest grain
const SAME = 1e-3

// The other end of a circle's slider on the short way round: past the slider's end where the way goes over it
const shortWay = (from: number, to: number) => from + ((to - from) % 360 + 540) % 360 - 180

/** What leads the camera from one stand to another and back, all of it in one round; none where the two are one */
export function flightLoops (from: CameraStand & Subject, to: CameraStand): KnobLoop[] {
  const ends = CAMERA_LOOP_KEYS.flatMap((key) => {
    const spec = loopSpec(key)
    const end = spec && isCircle(spec) ? shortWay(from[key], to[key]) : to[key]
    return Math.abs(end - from[key]) > SAME ? [{ key, end }] : []
  })
  const middle = { ...from, cameraZoom: Math.sqrt(from.cameraZoom * to.cameraZoom) }
  const turned = Math.max(0, ...ends.filter(({ key }) => CIRCLES.includes(key) || HEAD.includes(key)).map(({ key, end }) => Math.abs(end - from[key]) * turnTimes(key, middle)))
  const seconds = Math.max(FLIGHT_LEAST, 2 * turned / TURN_A_SECOND)
  const round = Math.min(Math.round(seconds), LOOP_SECONDS.max)
  return ends.map(({ key, end }) => ({ key, way: 'swing', to: Number(end.toFixed(4)), seconds: round }))
}

/** The longest round of these loops */
export const longestRound = (loops: readonly KnobLoop[]) => Math.max(0, ...loops.map(loop => loop.seconds))

/** The same loops at another pace, the longest round as long as asked and the others in proportion, so what went together still does */
export function pacedLoops (loops: readonly KnobLoop[], longest: number): KnobLoop[] {
  const by = longest / longestRound(loops)
  return loops.map(loop => ({ ...loop, seconds: loop.seconds * by }))
}
