// When a pulsar's radio beam passes an observer, for a script to draw the telescope's record from and lay its knocks
// by: the script's word pulsar() (film_script.ts). The scene turns the star frame by frame, so the turn is added up
// here over the film's own frames as its player steps them, and the beam's light at the observer is the law the scene
// draws it by (beamShare in pulsar_beam.ts), from the same axes and camera: `measure().pulsar` of a scene stepped as
// far says the same (scripts/laws/bodies.mjs).
import { applyTracks, filmSpeed, type FilmPlan } from './film'
import { cameraPose, holeFrame, pivotOf, POSE_SLOTS, seenAtHole } from './camera_pose'
import { starRim } from './hole_stead'
import { cameraAt, shadowSeen } from './lens_trace'
import { beamShare, beamTurn, createBeamShape, layBeamShape } from './pulsar_beam'
import { surfaceDepth } from './ray_image'
import { starFrame } from './star_surface'
import { CRITICAL_IMPACT, DEGREE, REFERENCE_FPS } from './units'

// The settings a beam's place hangs on: a script that moves one after pulsar() has read past that second is told so
export const PULSAR_KEYS = [
  'speed', 'neutronStar', 'neutronSurface', 'neutronBend', 'neutronTilt', 'neutronTurn', 'neutronPhase', 'neutronField', 'neutronPeriod',
  'neutronBeamHeight', 'spinTilt', 'spinAxis', 'blackHoleSize', 'blackHoleFormed', 'blackHoleX', 'blackHoleY', 'blackHoleDepth', 'farZ',
  'threeDNearest', 'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch', 'cameraSpin', 'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn'
] as const

// A pass counts from this share of the beam's middle's light at the observer
const LEAST_PASS = 0.01

// Where an observer stands: at the camera, at a place round the star in black hole radii (right, up and toward a camera
// at rest), or `away` radii out where the north beam's middle comes by at `round` degrees about the star's axis (0
// where the star's own turn begins, the scene's right)
export type PulsarObserver = { at: 'camera' } | { at: readonly [number, number, number] } | { round: number, away: number }

export interface PulsarReading {
  // The share of its middle's light the nearer beam sends the observer at a second of the film, 0 to 1
  flux: (second: number) => number
  // The seconds between two of the film at which a beam's middle comes nearest the observer, those that light it
  passes: (from: number, to: number) => number[]
  // The observer's place on the picture at a second, in the hole's radii, as { hole: [x, y] } takes it
  place: (second: number) => [number, number]
}

/**
 * Reads the beams of the star of `planOf()`'s film (the film as far as the script has written it: asked again when it
 * may have changed) at `observer`.
 */
export function readPulsar (planOf: () => FilmPlan, observer: PulsarObserver): PulsarReading {
  let plan: FilmPlan | null = null
  // The star's turn and the camera's own circling at each frame of the film, radians, added up as far as was asked
  let turns: number[] = []
  let circles: number[] = []
  const shape = createBeamShape()
  const pose = new Float64Array(POSE_SLOTS)
  const looks = new Float64Array(9)
  const frame = new Float64Array(6)
  const spin = new Float64Array(3)
  const magnet = new Float64Array(3)
  const from = new Float64Array(3)
  const out = { share: 0, ahead: 0, x: 0, y: 0 }

  const film = () => {
    const now = planOf()
    if (now !== plan) {
      plan = now
      turns = []
      circles = []
    }
    return now
  }

  // Adds the turn up to a frame, as the film's player steps it (stepScene in film_render.ts)
  const reachFrame = (own: FilmPlan, index: number) => {
    if (turns.length === 0) {
      applyTracks(own, 0)
      // The warm-up, and a looping film's lead-in, at the turn the film starts with
      const lead = own.loop > 0 ? Math.max(1, Math.min(own.frames - 1, Math.round(own.loop * own.fps))) + 1 : 0
      const before = Math.round(own.warmup * REFERENCE_FPS) / REFERENCE_FPS + lead / own.fps
      turns.push(before * own.settings.neutronTurn * 2 * Math.PI)
      circles.push(before * own.settings.cameraSpin * DEGREE)
    }
    const steps = Math.max(1, Math.round(REFERENCE_FPS / own.fps))
    while (turns.length <= index) {
      const at = turns.length
      const pace = own.speed ? filmSpeed(own, at / own.fps) / own.fps : 1 / own.fps
      const count = own.speed ? Math.max(1, Math.round(pace * REFERENCE_FPS)) : steps
      let turned = turns[at - 1]
      let circled = circles[at - 1]
      for (let step = 1; step <= count && pace > 0; step++) {
        applyTracks(own, (at - 1 + step / count) / own.fps)
        turned += pace / count * own.settings.neutronTurn * 2 * Math.PI
        circled += pace / count * own.settings.cameraSpin * DEGREE
      }
      turns.push(turned)
      circles.push(circled)
    }
  }

  // The beam at the observer at a second: its share of light, how far its azimuth runs ahead of the observer's
  // (radians, unwrapped with the star's turn) and the observer's place on the picture
  const read = (second: number) => {
    const own = film()
    const at = Math.max(second, 0) * own.fps
    const index = Math.floor(at + 1e-9)
    reachFrame(own, index + 1)
    const part = Math.max(at - index, 0)
    const turned = turns[index] + (turns[index + 1] - turns[index]) * part
    const circled = circles[index] + (circles[index + 1] - circles[index]) * part
    applyTracks(own, Math.max(second, 0))
    const state = own.settings
    const { width, height } = own
    const focal = Math.max(width, height) / 2
    const shadow = state.blackHoleSize / 100 * Math.min(width, height) * state.blackHoleFormed
    const rim = starRim(state.neutronSurface, state.neutronStar)
    out.share = 0
    out.ahead = 0
    if (!(shadow > 0) || !(rim > 0)) return out
    const well = surfaceDepth(rim)
    layBeamShape(state.neutronPeriod, state.neutronField, state.neutronBeamHeight, well, state.neutronTurn, shape)
    // The hole through the camera, in units of the pivot's depth over the focal length: CSS pixels there
    const pivot = pivotOf(state)
    const unit = pivot / focal
    const move = state.blackHoleSize / 100 * Math.min(width, height) * unit
    // Its lean into its own swing (Camera Bank) and its float in the hand are left to the scene: neither moves the light,
    // and they turn a place by a few degrees
    cameraPose(
      state.cameraYaw * DEGREE + circled, state.cameraPitch * DEGREE, state.cameraRoll * DEGREE, state.cameraLookYaw * DEGREE, state.cameraLookPitch * DEGREE,
      state.cameraMoveRight * move, state.cameraMoveUp * move, state.cameraMoveIn * move, pivot, pose
    )
    const holeX = (state.blackHoleX - 0.5) * width * unit
    const holeY = (state.blackHoleY - 0.5) * height * unit
    const seen = (x: number, y: number, z: number, row: number) => pose[3 * row] * x + pose[3 * row + 1] * y + pose[3 * row + 2] * z + pose[9 + row]
    const hx = seen(holeX, holeY, 0, 0)
    const hy = seen(holeX, holeY, 0, 1)
    const hz = Math.max(seen(holeX, holeY, 0, 2), 1)
    holeFrame(hx / hz * focal, hy / hz * focal, focal, looks)
    const depth = state.neutronBend * well
    const radius = rim * Math.sqrt(1 - depth)
    const u = cameraAt(shadow * pivot / hz / CRITICAL_IMPACT / Math.sqrt(1 + (hx / hz) ** 2 + (hy / hz) ** 2), focal)
    const camera = 1 / (u * CRITICAL_IMPACT * radius)
    // The star's frame in the scene: right, up and toward a camera at rest
    const tilt = state.spinTilt * DEGREE
    const lean = state.spinAxis * DEGREE
    const axis = [-Math.sin(tilt) * Math.sin(lean), Math.sin(tilt) * Math.cos(lean), Math.cos(tilt)]
    const phase = turned + state.neutronPhase * DEGREE
    // A direction of the scene as the camera looks at the star
    const looked = (x: number, y: number, z: number, into: Float64Array) => {
      from[0] = pose[0] * x - pose[1] * y - pose[2] * z
      from[1] = -(pose[3] * x - pose[4] * y - pose[5] * z)
      from[2] = -(pose[6] * x - pose[7] * y - pose[8] * z)
      seenAtHole(looks, from, into)
    }
    starFrame(axis[0], axis[1], axis[2], 1, 0, 0, phase, state.neutronTilt * DEGREE, frame)
    looked(axis[0], axis[1], axis[2], spin)
    looked(frame[3], frame[4], frame[5], magnet)
    // The observer: the way it lies from the star and how far, and where the picture shows it
    let r = camera
    let x = 0
    let y = 0
    let z = 1
    out.x = 0
    out.y = 0
    if (!('at' in observer && observer.at === 'camera')) {
      let place: readonly number[]
      if ('round' in observer) {
        const beside = starFrame(axis[0], axis[1], axis[2], 1, 0, 0, observer.round * DEGREE, state.neutronTilt * DEGREE, new Float64Array(6))
        place = [beside[3] * observer.away, beside[4] * observer.away, beside[5] * observer.away]
      } else place = observer.at as readonly [number, number, number]
      const length = Math.max(Math.hypot(place[0], place[1], place[2]), 1e-9)
      const way = new Float64Array(3)
      looked(place[0] / length, place[1] / length, place[2] / length, way)
      x = way[0]
      y = way[1]
      z = way[2]
      r = Math.max(length / radius, 1)
      const size = shadow * unit
      const depthAt = Math.max(seen(holeX + place[0] * size, holeY - place[1] * size, -place[2] * size, 2), 1)
      const edge = shadowSeen(u)
      out.x = (seen(holeX + place[0] * size, holeY - place[1] * size, -place[2] * size, 0) / depthAt - hx / hz) / edge
      out.y = -(seen(holeX + place[0] * size, holeY - place[1] * size, -place[2] * size, 1) / depthAt - hy / hz) / edge
    }
    out.share = Math.abs(beamShare(x, y, z, r, camera, spin, magnet, shape))
    // The observer's azimuth about the axis from the meridian the star turns from, less the beam's
    starFrame(axis[0], axis[1], axis[2], 1, 0, 0, 0, 0, frame)
    const zero = new Float64Array(3)
    looked(frame[0], frame[1], frame[2], zero)
    const alongZero = x * zero[0] + y * zero[1] + z * zero[2]
    const besideZero = x * (spin[1] * zero[2] - spin[2] * zero[1]) + y * (spin[2] * zero[0] - spin[0] * zero[2]) + z * (spin[0] * zero[1] - spin[1] * zero[0])
    out.ahead = phase + beamTurn(r, z, camera, shape) - Math.atan2(besideZero, alongZero)
    return out
  }

  return {
    flux: second => read(second).share,
    place: second => {
      const { x, y } = read(second)
      return [x, y]
    },
    // The north beam's middle comes by where it runs whole turns ahead, the south's half a turn on: each half turn it
    // goes through between two frames is one pass, found by halving
    passes: (start, end) => {
      const found: number[] = []
      const step = 1 / film().fps
      const half = (second: number) => read(second).ahead / Math.PI
      let before = half(start)
      for (let second = start; second < end - 1e-9; second += step) {
        const next = Math.min(second + step, end)
        const after = half(next)
        // The observer's own azimuth comes round from 180 to -180 degrees: no turn of the star's
        if (Math.abs(after - before) < 1.5) {
          const way = Math.sign(after - before)
          const first = way > 0 ? Math.floor(before) + 1 : Math.ceil(before) - 1
          for (let turn = first; way !== 0 && way * turn <= way * after; turn += way) {
            let low = second
            let high = next
            for (let i = 0; i < 30; i++) {
              const middle = 0.5 * (low + high)
              if (way * half(middle) < way * turn) low = middle
              else high = middle
            }
            if (read(high).share >= LEAST_PASS) found.push(Math.round(high * 1e4) / 1e4)
          }
        }
        before = after
      }
      return found
    }
  }
}
