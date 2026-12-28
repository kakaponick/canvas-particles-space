// A film's "inset": a second camera on the same matter, in a window over the picture. Its reader, for planFilm (film.ts), and
// what a player lays of it at each step (film_play.ts); how the scene draws it is second_view.ts.
//
// The camera's settings alone are its own (INSET_KEYS): those it gives or moves, the film's at that second for the rest. Every
// other setting shows the one matter to both. The film's words, shapes and fade lie over it, as over the picture.
import { asNumber, clamp, fail, parseSettings, type Clamped, type Patch } from './agent_values'
import { createCameraRates } from './camera_motion'
import { applyTracks, filmSpeed, inRange, isObject, readTracks, type Attempt, type FilmLength, type FilmPlan } from './film'
import type { FilmTrack } from './film_track'
import { trailRate } from './particle_renderer'
import { note, type PlanNote } from './plan_notes'
import type { SecondInput } from './scene'
import { SIMULATION_SETTING_SPECS } from './simulation_specs'
import type { SimulationSettings } from './simulation_presets'
import { REFERENCE_FPS } from './units'

/** The settings an inset has of its own: the camera's */
export const INSET_KEYS: readonly string[] = Object.entries(SIMULATION_SETTING_SPECS).filter(([key, spec]) => spec.category === 'camera' && key.startsWith('camera')).map(([key]) => key)
export const INSET_FIELDS = ['at', 'size', 'from', 'to', 'settings', 'tracks']

export interface FilmInset {
  // Its middle and its sides, shares of the frame
  x: number
  y: number
  width: number
  height: number
  // The film's seconds it is seen from and to
  from: number
  to: number
  settings: Partial<SimulationSettings>
  tracks: FilmTrack[]
}

// Where none is given: a third of the frame each way, in its upper right corner
const SIZE = 0.34
const MARGIN = 0.03
const SMALLEST = 0.05

/** Reads "inset"; null where a film has none */
export function readInset (source: unknown, frame: { width: number, height: number }, length: FilmLength, notes: PlanNote[], clamped: Clamped[], attempt: Attempt): FilmInset | null {
  if (source === undefined || source === null) return null
  if (!isObject(source)) fail('inset takes an object: { "at": [0.8, 0.2], "size": 0.34, "settings": { "cameraPitch": 90 } }, a second camera of the same scene')
  for (const key of Object.keys(source)) if (!INSET_FIELDS.includes(key)) attempt(() => fail(`inset has no "${key}"; it takes ${INSET_FIELDS.join(', ')}`), undefined)
  const pair = (key: 'at' | 'size', value: unknown): [number, number] => {
    if (!Array.isArray(value) || value.length !== 2) fail(`inset.${key} takes two shares of the frame, [across, down]${key === 'size' ? ', or one number for both' : ''}`)
    return [asNumber(`inset.${key}[0]`, value[0]), asNumber(`inset.${key}[1]`, value[1])]
  }
  const [width, height] = attempt(() => {
    const size = source.size ?? SIZE
    const [across, down] = typeof size === 'number' ? [size, size] : pair('size', size)
    return [inRange('inset.size[0]', across, SMALLEST, 1, notes), inRange('inset.size[1]', down, SMALLEST, 1, notes)]
  }, [SIZE, SIZE])
  // The margin is a share of the short side, alike above and beside
  const short = Math.min(frame.width, frame.height)
  const [x, y] = attempt(() => {
    if (source.at === undefined) return [1 - width / 2 - MARGIN * short / frame.width, height / 2 + MARGIN * short / frame.height]
    const at = pair('at', source.at)
    return [inRange('inset.at[0]', at[0], 0, 1, notes), inRange('inset.at[1]', at[1], 0, 1, notes)]
  }, [0.5, 0.5])
  const [from, to] = attempt(() => {
    const from = clamp(asNumber('inset.from', source.from ?? 0), 0, length.duration)
    const to = clamp(asNumber('inset.to', source.to ?? length.duration), 0, length.duration)
    if (to <= from) fail(`inset: to (${to}) must be later than from (${from})`)
    return [from, to]
  }, [0, length.duration])
  const ownKeys = (part: 'settings' | 'tracks', given: unknown): given is Patch => {
    if (given === undefined) return false
    if (!isObject(given)) fail(`inset.${part} takes an object of the camera's settings`)
    const other = Object.keys(given).filter(key => !INSET_KEYS.includes(key))
    if (other.length > 0) {
      fail(`inset.${part}.${other[0]}: an inset has a camera of its own and shares every other setting with the film; it takes ${INSET_KEYS.join(', ')}`)
    }
    return true
  }
  const settings = attempt(() => {
    if (!ownKeys('settings', source.settings)) return {}
    const { next, clamped: moved } = parseSettings(source.settings, INSET_KEYS)
    for (const each of moved) {
      clamped.push(each)
      notes.push(note(each.why, each.key, `inset.settings.${each.key} ${each.asked} was moved onto its slider${each.why === 'range' ? '\'s range' : '\'s step'}: ${each.set}`))
    }
    return next as Partial<SimulationSettings>
  }, {})
  const tracks = attempt(() => ownKeys('tracks', source.tracks) ? readTracks(source.tracks, length, notes, attempt, 'inset.tracks') : [], [])
  return { x, y, width, height, from, to, settings, tracks }
}

// The film's tracks with the inset's in the stead of those that move its camera, by the film's
const seenBy = new WeakMap<FilmTrack[], FilmTrack[]>()

/** The film as its inset's camera has it, for whoever asks what a film's frames take; null where it has none */
export function insetFilm (plan: FilmPlan): FilmPlan | null {
  const { inset } = plan
  if (!inset) return null
  let tracks = seenBy.get(plan.tracks)
  if (!tracks) {
    const own = new Set([...Object.keys(inset.settings), ...inset.tracks.map(track => track.key)])
    tracks = [...plan.tracks.filter(track => !own.has(track.key)), ...inset.tracks]
    seenBy.set(plan.tracks, tracks)
  }
  return { ...plan, inset: null, settings: { ...plan.settings, ...inset.settings }, tracks }
}

// The light a trail is left when the inset's are begun: they are laid this long before it is seen, so it opens on whole ones
const TRAIL_LEFT = 1e-3
const LEAD_MOST = 10

/** What the scene is told of the inset, laid at each step by layInset; null where the film has none */
export function insetInput (plan: FilmPlan, tilt: SecondInput['tilt']): SecondInput | null {
  const { inset } = plan
  if (!inset) return null
  return {
    settings: { ...plan.settings, ...inset.settings }, reducedMotion: false, tilt, filmed: true, cameraPace: createCameraRates(), unsettled: !plan.settle,
    x: inset.x, y: inset.y, width: inset.width, height: inset.height, drawn: false, shown: false
  }
}

/** Lays the inset's camera at second `time` of the film, whose own settings stand at that second */
export function layInset (second: SecondInput, plan: FilmPlan, time: number) {
  const { inset } = plan
  if (!inset) return
  Object.assign(second.settings, plan.settings, inset.settings)
  if (inset.tracks.length > 0) applyTracks({ ...plan, tracks: inset.tracks, settings: second.settings, powers: null }, time)
  const rate = trailRate(plan.settings.trailIntensity) * REFERENCE_FPS * filmSpeed(plan, time)
  const lead = Math.min(rate > 0 ? -Math.log(TRAIL_LEFT) / rate : Infinity, LEAD_MOST)
  second.shown = time >= inset.from && time < inset.to
  second.drawn = second.shown || (time >= inset.from - lead && time < inset.to)
}
