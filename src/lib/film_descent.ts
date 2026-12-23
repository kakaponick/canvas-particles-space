// How evenly the picture moves while a film's camera goes down into the hole (Descent, falling_camera.ts). What moves on
// the frame is no one track's: the sky slides by the look's turn less what the bend gives back, so two smooth tracks can
// stop the picture where they cancel, and an even distance rushes it near the horizon, where the dark closes over 45
// degrees between 1.1 and 1. No still shows it, so the plan reads it off the law and tells the film
import { trackValue, type FilmTrack } from './film_track'
import { note, type PlanNote } from './plan_notes'
import { fallEdge, fallFrame, fallSweep } from './falling_camera'

// Seconds between two readings, and the most readings of one stretch: a film may last an hour
const READ_EVERY = 0.1
const MOST_READINGS = 2000
// Points of the frame read along the way to the hole, and the seconds each one's drift is read over
const POINTS = 40
const MOMENT = 1e-3
// The picture stops where it moves slower than this share of its pace on both sides, and that pace is this share of the
// stretch's fastest at least
const STOP_SHARE = 1 / 3
const STOP_COUNTS = 0.15
// It rushes where it moves this many times faster than it does on the average while it moves
const RUSH = 3
// A camera whose every move is slower than this share of its own fastest rests there by its keys: a stop that is meant
const RESTS = 0.05
const DEGREE = Math.PI / 180
const DESCENT_KEYS = ['cameraFall', 'cameraFallLook', 'cameraFallFree']

interface DescentFilm {
  width: number
  height: number
  duration: number
  settings: object
  tracks: FilmTrack[]
}

interface Reading { time: number, pace: number, edge: number, look: number }

/** The picture's drift at every reading of a stretch, in frame's long sides a second; null while there is no descent */
function readStretch (film: DescentFilm, from: number, to: number) {
  const valueOf = (key: string) => {
    const track = film.tracks.find(entry => entry.key === key && entry.target === 'settings')
    const still = Number((film.settings as Record<string, unknown>)[key])
    return (time: number) => track ? trackValue(track, time) : still
  }
  const distance = valueOf('cameraFall')
  const falls = valueOf('cameraFallFree')
  const look = valueOf('cameraFallLook')
  const roll = valueOf('cameraRoll')
  const long = Math.max(film.width, film.height)
  const frame = new Float64Array(4)
  // The sky's angle seen `across` the frame from its middle, away from straight down, by the camera laid in `frame`
  const sky = (across: number, u: number, turned: number) => {
    const up = Math.PI - turned - Math.atan(across)
    return Math.sign(up) * fallSweep(Math.max(Math.abs(Math.sin(up)), 1e-6), Math.cos(up), u, frame)
  }
  const every = Math.max(READ_EVERY, (to - from) / MOST_READINGS)
  const readings: Reading[] = []
  const before = new Float64Array(2 * POINTS)
  for (let time = from + every / 2; time < to - MOMENT; time += every) {
    const u0 = 1 / distance(time - MOMENT)
    const u1 = 1 / distance(time + MOMENT)
    const free = falls(time) > 0.5
    if (!(u0 > 0 && u1 > 0 && Number.isFinite(u0 + u1))) continue
    const turn = roll(time) * DEGREE
    // Half the frame along the way to the hole, in the focal length, half the long side
    const half = Math.min(film.width / Math.max(Math.abs(Math.sin(turn)), 1e-6), film.height / Math.max(Math.abs(Math.cos(turn)), 1e-6)) / long
    const look0 = look(time - MOMENT) * DEGREE
    const look1 = look(time + MOMENT) * DEGREE
    if (!fallFrame(frame, u0, free)) continue
    const edge0 = fallEdge(u0, frame)
    const place = (index: number) => half * ((index + 0.5) / (POINTS / 2) - 1)
    for (let index = 0; index < POINTS; index++) {
      before[2 * index] = sky(place(index) - 1e-4, u0, look0)
      before[2 * index + 1] = sky(place(index) + 1e-4, u0, look0)
    }
    if (!fallFrame(frame, u1, free)) continue
    const edge1 = fallEdge(u1, frame)
    let drift = 0
    let seen = 0
    for (let index = 0; index < POINTS; index++) {
      const up = Math.abs(Math.PI - look0 - Math.atan(place(index)))
      // Off the dark and its edge, where the sky goes round without end, and off straight up, where the angle turns over
      if (up > Math.min(edge0, edge1) - 0.02 || up < 0.01) continue
      const low = sky(place(index) - 1e-4, u1, look1)
      const high = sky(place(index) + 1e-4, u1, look1)
      const across = (high - low + before[2 * index + 1] - before[2 * index]) / 4e-4
      drift += Math.abs((low + high - before[2 * index] - before[2 * index + 1]) / (4 * MOMENT) / across)
      seen++
    }
    readings.push({ time, pace: seen > 0 ? drift / seen / 2 : 0, edge: Math.abs(edge1 - edge0), look: Math.abs(look1 - look0) })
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
