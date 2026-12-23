// How evenly the picture moves while a film's camera goes down into the hole (Descent, falling_camera.ts). What moves on
// the frame is no one track's: the sky slides by the look's turn less what the bend gives back, so two smooth tracks can
// stop the picture where they cancel, and an even distance rushes it near the horizon, where the dark closes over 45
// degrees between 1.1 and 1. No still shows it, so the plan reads it off the law and tells the film
import { trackValue, type FilmTrack } from './film_track'
import { note, type PlanNote } from './plan_notes'
import { cameraPose } from './camera_pose'
import { createFallLaid, fallEdge, fallFrame, fallSeen, layFallView, type FallCamera } from './falling_camera'
import { DEGREE } from './units'

// Seconds between two readings, and the most readings of one stretch: a film may last an hour
const READ_EVERY = 0.1
const MOST_READINGS = 300
// Points of the frame read across and down it, the seconds each one's drift is read over, the step on the picture (over the
// focal length) that says how far the sky moves with a place on it, and how near the dark's edge none is read
const ACROSS = 9
const DOWN = 5
const MOMENT = 1e-2
const STEP = 1e-3
const CLEAR = 0.03
// The picture stops where it moves slower than this share of its pace on both sides, and that pace is this share of the
// stretch's fastest at least
const STOP_SHARE = 1 / 3
const STOP_COUNTS = 0.15
// It rushes where it moves this many times faster than it does on the average while it moves
const RUSH = 3
// A camera whose every move is slower than this share of its own fastest rests there by its keys: a stop that is meant
const RESTS = 0.05
const DESCENT_KEYS = ['cameraFall', 'cameraFallLook', 'cameraFallFree']

interface DescentFilm {
  width: number
  height: number
  duration: number
  settings: object
  tracks: FilmTrack[]
}

interface Reading { time: number, pace: number, edge: number, look: number }

type Values = (key: string) => (time: number) => number

// The camera of a moment laid as the scene lays it (layFall), from the film's own settings
function createCamera (valueOf: Values) {
  const [distance, falls, look, yaw, pitch, roll, lookYaw, lookPitch, spin, tilt, axis] = [
    'cameraFall', 'cameraFallFree', 'cameraFallLook', 'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch', 'blackHoleSpin', 'spinTilt', 'spinAxis'
  ].map(valueOf)
  const laid = { ...createFallLaid(), turn: new Float64Array(9) }
  const pose = new Float64Array(12)
  const camera: FallCamera = { roll: 0, lookYaw: 0, lookPitch: 0, spin: 0, spinRight: 0, spinUp: 0, spinToward: 0 }
  return {
    laid,
    // The turn alone is asked for, so the point the camera circles is none
    lay (time: number) {
      camera.roll = roll(time) * DEGREE
      camera.lookYaw = lookYaw(time) * DEGREE
      camera.lookPitch = lookPitch(time) * DEGREE
      cameraPose(yaw(time) * DEGREE, pitch(time) * DEGREE, camera.roll, camera.lookYaw, camera.lookPitch, 0, 0, 0, 0, pose)
      for (let k = 0; k < 9; k++) laid.turn[k] = pose[k]
      // Spin Tilt and Spin Axis in the scene (seeSpins of companion.ts), whose y runs down and z away
      camera.spin = spin(time)
      const right = -Math.sin(tilt(time) * DEGREE) * Math.sin(axis(time) * DEGREE)
      const up = Math.sin(tilt(time) * DEGREE) * Math.cos(axis(time) * DEGREE)
      const toward = Math.cos(tilt(time) * DEGREE)
      camera.spinRight = pose[0] * right - pose[1] * up - pose[2] * toward
      camera.spinUp = -(pose[3] * right - pose[4] * up - pose[5] * toward)
      camera.spinToward = -(pose[6] * right - pose[7] * up - pose[8] * toward)
      const far = distance(time)
      laid.fallU = far > 0 ? 1 / far : 0
      if (laid.fallU === 0) return false
      layFallView(laid, { cameraFall: far, cameraFallFree: falls(time), cameraFallLook: look(time) }, camera)
      return laid.fallEdge >= 0
    }
  }
}

const edgeFrame = new Float64Array(4)

// Where the dark's edge stands from straight up, for how fast the camera's way moves it: round a spin too, whose edge moves
// as a still hole's; inside the horizon, where nothing hovers, the falling camera's
function edgeOf (u: number, free: boolean) {
  fallFrame(edgeFrame, u, free || u >= 1)
  return fallEdge(u, edgeFrame)
}

/** The picture's drift at every reading of a stretch, in frame's long sides a second; none while there is no descent */
function readStretch (film: DescentFilm, from: number, to: number) {
  const valueOf: Values = key => {
    const track = film.tracks.find(entry => entry.key === key && entry.target === 'settings')
    const still = Number((film.settings as Record<string, unknown>)[key])
    return time => track ? trackValue(track, time) : still
  }
  const falls = valueOf('cameraFallFree')
  const look = valueOf('cameraFallLook')
  const { laid, lay } = createCamera(valueOf)
  const long = Math.max(film.width, film.height)
  const every = Math.max(READ_EVERY, (to - from) / MOST_READINGS)
  const readings: Reading[] = []
  const points = ACROSS * DOWN
  // The scene's direction at each point, a step right of it and a step down, and whether it is the sky's
  const before = new Float64Array(9 * points)
  const seen = new Uint8Array(points)
  const after = new Float64Array(3)
  for (let time = from + every / 2; time < to - MOMENT; time += every) {
    if (!lay(time - MOMENT)) continue
    const u0 = laid.fallU
    const placeX = (index: number) => film.width / long * (2 * (index % ACROSS + 0.5) / ACROSS - 1)
    const placeY = (index: number) => film.height / long * (2 * (Math.floor(index / ACROSS) + 0.5) / DOWN - 1)
    for (let index = 0; index < points; index++) {
      const x = placeX(index)
      const y = placeY(index)
      seen[index] = 1
      for (let k = 0; k < 3 && seen[index] === 1; k++) {
        if (fallSeen(laid, x + (k === 1 ? STEP : 0), y + (k === 2 ? STEP : 0), CLEAR, after)) before.set(after, 9 * index + 3 * k)
        else seen[index] = 0
      }
    }
    if (!lay(time + MOMENT)) continue
    const drifts: number[] = []
    for (let index = 0; index < points; index++) {
      if (seen[index] === 0 || !fallSeen(laid, placeX(index), placeY(index), CLEAR, after)) continue
      // The step on the picture that would show the sky's turn there: least squares over the direction's three parts
      let [xx, xy, yy, xt, yt] = [0, 0, 0, 0, 0]
      for (let k = 0; k < 3; k++) {
        const here = before[9 * index + k]
        const x = (before[9 * index + 3 + k] - here) / STEP
        const y = (before[9 * index + 6 + k] - here) / STEP
        const t = (after[k] - here) / (2 * MOMENT)
        xx += x * x
        xy += x * y
        yy += y * y
        xt += x * t
        yt += y * t
      }
      const whole = Math.max(xx * yy - xy * xy, 1e-18)
      drifts.push(Math.hypot(yy * xt - xy * yt, xx * yt - xy * xt) / whole)
    }
    // Their mean, but for a point where the sky winds up so that a hair of the way is all of its drift
    const middle = drifts.sort((a, b) => a - b)[drifts.length >> 1] ?? 0
    const plain = drifts.filter(drift => drift <= 3 * middle)
    const free = falls(time) > 0.5
    readings.push({
      time, pace: plain.length > 0 ? plain.reduce((sum, drift) => sum + drift, 0) / plain.length / 2 : 0, edge: Math.abs(edgeOf(laid.fallU, free) - edgeOf(u0, free)), look: Math.abs(look(time + MOMENT) - look(time - MOMENT))
    })
  }
  return readings
}

/** The seconds a film's descent stops at between two moves, and those it rushes at */
export function descentBeats (film: DescentFilm) {
  const stops: number[] = []
  const rushes: number[] = []
  const tracks = film.tracks.filter(track => track.target === 'settings' && DESCENT_KEYS.includes(track.key))
  // A repeating move is a swing, which stops and turns back
  if (!tracks.some(track => track.key !== 'cameraFallFree') || tracks.some(track => track.every !== undefined)) return { stops, rushes }
  // A held key and a change of motion cut the picture: what stands on each side of a cut is judged apart
  const cuts = new Set([0, film.duration])
  for (const track of tracks) track.times.forEach((time, k) => {
    if (k > 0 && time < film.duration && track.values[k] !== track.values[k - 1] && (track.toggle || track.eases[k] === 'hold')) cuts.add(time)
  })
  const seconds = [...cuts].sort((a, b) => a - b)
  for (let part = 1; part < seconds.length; part++) {
    const readings = readStretch(film, seconds[part - 1], seconds[part])
    let fastest = 0
    let edge = 0
    let look = 0
    for (const reading of readings) {
      fastest = Math.max(fastest, reading.pace)
      edge = Math.max(edge, reading.edge)
      look = Math.max(look, reading.look)
    }
    if (!(fastest > 0)) continue
    const moving = readings.filter(reading => reading.pace > 0.02 * fastest)
    const mean = moving.reduce((sum, reading) => sum + reading.pace, 0) / moving.length
    if (fastest > RUSH * mean) rushes.push(readings.find(reading => reading.pace === fastest)!.time)
    const after = new Float64Array(readings.length + 1)
    for (let k = readings.length - 1; k >= 0; k--) after[k] = Math.max(after[k + 1], readings[k].pace)
    let before = 0
    let lowest: Reading | null = null
    readings.forEach((reading, k) => {
      const around = Math.min(before, after[k])
      const stopped = around > STOP_COUNTS * fastest && reading.pace < STOP_SHARE * around
      if (stopped && (!lowest || reading.pace < lowest.pace)) lowest = reading
      if (!stopped && lowest) {
        if (lowest.edge > RESTS * edge || lowest.look > RESTS * look) stops.push(lowest.time)
        lowest = null
      }
      before = Math.max(before, reading.pace)
    })
  }
  return { stops, rushes }
}

/** Tells a film whose descent jerks: where its picture stops between two moves, and where it rushes */
export function noteDescent (film: DescentFilm, notes: PlanNote[]) {
  const { stops, rushes } = descentBeats(film)
  if (stops.length + rushes.length === 0) return
  const at = (times: number[]) => times.map(time => `${+time.toFixed(1)} s`).join(', ')
  const said = [
    ...(stops.length > 0 ? [`all but stops at ${at(stops)} and goes on, where cameraFall and cameraFallLook cancel each other`] : []),
    ...(rushes.length > 0 ? [`rushes at ${at(rushes)}, over ${RUSH} times its mean pace`] : [])
  ]
  notes.push(note('descent', 'cameraFall', `the descent jerks: the picture ${said.join(', and ')}; key both tracks at the same seconds by the dark's edge, ` +
    'as the descent of the space-scene skill\'s references/knobs/camera.md does'))
}
