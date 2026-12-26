// The film mode's timeline (film_timeline.tsx): a film's plan as lanes of keys, and the changes made to them.
// A change is written into the film's JSON, which is then read again as any film is (changeFilm in
// film_session.ts), so the timeline can make no film the planner would refuse: what is wrong with a change is
// the planner's own message, and the film stays as it was.
import { MAX_SPEED, type FilmPlan } from './film'
import { EASES, trackValue, type Ease, type FilmTrack } from './film_track'
import { entryOpen, needsOf, shutBy } from './setting_gates'
import { readGate } from './simulation_specs'
import { COLORS, FILMED_KEYS, SHAPES, SLIDERS, SYSTEMS, TEXTS, TOGGLES, clamp, onSliderGrid, type Patch } from './agent_values'
import { systemCount, systemWords } from './system_words'
import { settingName } from './setting_names'
import { typedValue, type EntrySpec } from './setting_entry'
import { placeAmong, type TimelinePick } from './film_steps'
import { systemInFilm, writtenValue } from './film_written'

export type LaneKind = 'number' | 'switch' | 'color' | 'choice' | 'words' | 'system'

export interface TimelineLane {
  // A setting's key, or "speed" or "fade"
  id: string
  name: string
  kind: LaneKind
  track: FilmTrack
  // A number's range, its step and how it is written, as its setting's row writes it
  spec: EntrySpec
  options?: readonly string[]
  // Whether the film's JSON holds its keys: a track the plan made itself (a journey through the powers of
  // ten) is shown and not changed
  editable: boolean
}

export interface TimelineSpan {
  from: number
  to: number
  label: string
}

export interface Timeline {
  plan: FilmPlan
  lanes: TimelineLane[]
  shots: TimelineSpan[]
  captions: TimelineSpan[]
  speech: TimelineSpan[]
}

// A key as a film's JSON writes it: its second, its value and how the value arrives
type SourceKey = [number, unknown, string?]

const isObject = (value: unknown): value is Patch => typeof value === 'object' && value !== null && !Array.isArray(value)
// The film's own pace and the dark over it, with what each is where the film says nothing of it
const PACE_RESTS: Record<string, number> = { speed: 1, fade: 0 }
const PACE = Object.keys(PACE_RESTS)

// How the numbers that are no setting's are written: the film's pace and dark, and the background's parts, 0 to 255
const OWN_SPECS: Record<string, EntrySpec> = {
  speed: { min: 0, max: MAX_SPEED, step: 0.05, unit: 'times', digits: 2, default: PACE_RESTS.speed, format: value => `${value.toFixed(2)}×` },
  fade: { min: 0, max: 1, step: 0.01, unit: 'share', digits: 0, default: PACE_RESTS.fade, format: value => `${Math.round(value * 100)}%` }
}
const PART_SPEC: EntrySpec = { min: 0, max: 255, step: 1, unit: 'count', digits: 0, default: 0, format: value => String(Math.round(value)) }
const specOf = (id: string): EntrySpec => OWN_SPECS[id] ?? SLIDERS[id] ?? PART_SPEC

// The keys of a lane in the film's JSON, or null when it has none there
function sourceKeys (source: Patch, id: string): SourceKey[] | null {
  const held = PACE.includes(id) ? source[id] : isObject(source.tracks) ? source.tracks[id] : undefined
  if (Array.isArray(held)) return held as SourceKey[]
  if (isObject(held) && Array.isArray(held.keys)) return held.keys as SourceKey[]
  return null
}

/** What a lane is called: its setting's full name, or the film's own pace and dark */
export const laneName = (id: string) => id === 'speed' ? 'Speed of time' : id === 'fade' ? 'Fade to black' : settingName(id)

// Whether a film can move a setting along keys: every one but the palette
const BACKGROUND = ['backgroundR', 'backgroundG', 'backgroundB']
const canMove = (key: string) => key in SLIDERS || key in TOGGLES || key in COLORS || key in SHAPES || key in SYSTEMS || key in TEXTS || BACKGROUND.includes(key)

function laneOf (track: FilmTrack, id: string, source: Patch): TimelineLane {
  // Words, a choice and a list of bodies are switches to the planner too, so they are asked for first
  const kind: LaneKind = id in SYSTEMS ? 'system' : track.choice ? 'choice' : track.words ? 'words' : track.toggle ? 'switch' : track.color ? 'color' : 'number'
  // A pace written as one number is a key the first change writes out
  const editable = sourceKeys(source, id) !== null || (PACE.includes(id) && typeof source[id] === 'number')
  return { id, name: laneName(id), kind, track, spec: specOf(id), options: SLIDERS[id]?.options, editable }
}

// A pace whose every key is what it is without them, which the planner takes for none (readPace in film.ts): its lane
// stands, or a lane just made would not be there to move
function restingPace (source: Patch, id: string): FilmTrack | null {
  const keys = sourceKeys(source, id)
  if (!keys) return null
  const sorted = [...keys].sort((a, b) => Number(a[0]) - Number(b[0]))
  return {
    key: id,
    target: id as 'speed' | 'fade',
    color: false,
    toggle: false,
    times: sorted.map(key => Number(key[0])),
    values: sorted.map(key => Number(key[1])),
    eases: sorted.map(key => (key[2] ?? 'ease') as Ease)
  }
}

// The film as the dock shows it, from the plan it was read as (LoadedFilm.plan): nothing is planned again
export function readTimeline (source: Patch, plan: FilmPlan): Timeline {
  const lanes: TimelineLane[] = []
  for (const id of PACE) {
    const track = plan[id as 'speed' | 'fade'] ?? restingPace(source, id)
    if (track) lanes.push(laneOf(track, id, source))
  }
  for (const track of plan.tracks) if (track.target === 'settings') lanes.push(laneOf(track, track.key, source))
  return {
    plan,
    lanes,
    shots: plan.shots.map(shot => ({ from: shot.from, to: shot.to, label: shot.name })),
    captions: plan.captions.filter(caption => !caption.subtitle).map(caption => ({ from: caption.from, to: caption.to, label: caption.text.replace(/\s+/g, ' ') })),
    speech: plan.speech.map(line => ({ from: line.from, to: line.to, label: line.text }))
  }
}

/** What a new lane can be made for: the film's own pace and dark, then every setting a film moves, without those that have one */
export function freeLanes (timeline: Timeline): string[] {
  const taken = new Set(timeline.lanes.map(lane => lane.id))
  return [...PACE, ...FILMED_KEYS.filter(canMove)].filter(id => !taken.has(id))
}

/** How a value arrives at its key, after "Arrives"; the film's JSON keeps its own words (EASES) */
export const ARRIVALS: Record<Ease, string> = {
  ease: 'smoothly',
  linear: 'at an even pace',
  in: 'speeding up',
  out: 'slowing down',
  hold: 'in one jump'
}

const hex = (value: number) => '#' + Math.round(value).toString(16).padStart(6, '0')

// A lane's value as its track holds it, in words; `brief` for the lane's own line, where its name has to fit beside it
export function valueWords (lane: TimelineLane, value: number, brief = false) {
  if (lane.kind === 'switch') return value === 1 ? 'on' : 'off'
  if (lane.kind === 'color') return hex(value)
  if (lane.kind === 'words') return JSON.stringify(lane.track.words?.[value] ?? '')
  if (lane.kind === 'system') {
    const written = lane.track.words?.[value] ?? ''
    return brief ? systemCount(written) : systemWords(written)
  }
  if (lane.kind === 'choice') return lane.options?.[value] ?? String(value)
  return lane.spec.format(value)
}

/** The number a text stands for on a lane, read in its setting's unit (setting_entry.ts), and whether it was typed past an end of the range and taken as that end; null where it is none */
export function typedValueOf (lane: TimelineLane, words: string): { value: number, past: boolean } | null {
  const value = typedValue(lane.spec, words)
  if (value === null) return null
  return { value, past: typedValue({ ...lane.spec, min: -Infinity, max: Infinity }, words) !== value }
}

// The same value as a film's JSON writes it
export function valueInFilm (lane: TimelineLane, value: number): unknown {
  if (lane.kind === 'switch') return value === 1
  if (lane.kind === 'color') return hex(value)
  if (lane.kind === 'words') return lane.track.words?.[value] ?? ''
  if (lane.kind === 'system') return systemInFilm(lane.track.words?.[value] ?? '')
  if (lane.kind === 'choice') return lane.options?.[value] ?? value
  return +value.toFixed(6)
}

// A second on the film's frames, within the film
export function onFrame (time: number, plan: FilmPlan) {
  return Math.round(Math.min(Math.max(time, 0), plan.duration) * plan.fps) / plan.fps
}
const tidy = (time: number) => Math.round(time * 1e4) / 1e4

// How many digits after the point tell a frame from the next, three at most
function frameDigits (fps: number) {
  const digits = [0, 1, 2].find(count => Math.abs(10 ** count / fps - Math.round(10 ** count / fps)) < 1e-9)
  return digits ?? 3
}

/** A second as a key's field writes it, m:ss with a frame told from the next: 0:05.017 */
export function secondText (time: number, fps: number) {
  const digits = frameDigits(fps)
  const whole = Math.round(Math.max(time, 0) * 10 ** digits)
  const minute = 60 * 10 ** digits
  return `${Math.floor(whole / minute)}:${(whole % minute / 10 ** digits).toFixed(digits).padStart(digits > 0 ? digits + 3 : 2, '0')}`
}

/** The second a text stands for, m:ss or seconds alone; null where it is none */
export function typedSecond (words: string): number | null {
  const read = /^(?:(\d+):)?(\d+[.,]?\d*|[.,]\d+)\s*s?$/i.exec(words.trim())
  if (!read) return null
  const seconds = Number(read[2].replace(',', '.'))
  return read[1] === undefined ? seconds : seconds < 60 ? Number(read[1]) * 60 + seconds : null
}

// ---- Keys moved, several of them by one time

// A lane's keys as the hand made them, those that only carry an angle past the half turn left out, and the places of
// the ones that move among them
interface Moving {
  times: number[]
  moved: Set<number>
}

const placeWithout = (carried: ReadonlySet<number>, index: number) => index - [...carried].filter(at => at < index).length

const movingOf = (times: readonly number[], carried: ReadonlySet<number>, indexes: readonly number[]): Moving => ({
  times: times.filter((_, at) => !carried.has(at)),
  moved: new Set(indexes.map(index => placeWithout(carried, index)))
})

// How far keys go together when asked to go by `by` seconds: each stays a frame clear of the keys beside it that stay,
// and inside the film. With no frame left for one of them they stay where they stand
function clearBy (lanes: readonly Moving[], by: number, plan: FilmPlan) {
  const frame = 1 / plan.fps
  let least = -Infinity
  let most = Infinity
  for (const { times, moved } of lanes) {
    for (const index of moved) {
      if (!moved.has(index - 1)) least = Math.max(least, (index > 0 ? times[index - 1] + frame : 0) - times[index])
      if (!moved.has(index + 1)) most = Math.min(most, (index < times.length - 1 ? times[index + 1] - frame : plan.duration) - times[index])
    }
  }
  return least > most ? 0 : clamp(by, least, most)
}

// The picks by their lanes
function byLane (picks: readonly TimelinePick[]) {
  const lanes = new Map<string, number[]>()
  for (const { lane, index } of picks) lanes.set(lane, [...lanes.get(lane) ?? [], index])
  return lanes
}

/** By how many seconds the picked keys go when `grabbed`, one of them, is asked to stand at second `time`: what a drag shows and moveKeys writes */
export function moveBy (lanes: readonly TimelineLane[], picks: readonly TimelinePick[], grabbed: TimelinePick, time: number, plan: FilmPlan) {
  const laneOf = (id: string) => lanes.find(lane => lane.id === id)
  const stands = laneOf(grabbed.lane)?.track.times[grabbed.index] ?? 0
  const moving = [...byLane(picks)].flatMap(([id, indexes]) => {
    const lane = laneOf(id)
    return lane ? [movingOf(lane.track.times, carriersIn(lane), indexes)] : []
  })
  return clearBy(moving, onFrame(time, plan) - stands, plan)
}

/** Where a key that goes by so many seconds then stands */
export const secondBy = (time: number, by: number) => by === 0 ? time : tidy(time + by)

/** Where key `index` of a lane stands when it is moved to second `time` */
export function keySecond (lane: TimelineLane, index: number, time: number, plan: FilmPlan) {
  const pick = { lane: lane.id, index }
  return secondBy(lane.track.times[index], moveBy([lane], [pick], pick, time, plan))
}

// A copy of the film with the keys of one lane to write into: a pace held as one number becomes its key
function withKeys (source: Patch, id: string): { next: Patch, keys: SourceKey[] } {
  const next = JSON.parse(JSON.stringify(source)) as Patch
  if (PACE.includes(id) && typeof next[id] === 'number') next[id] = [[0, next[id]]]
  const keys = sourceKeys(next, id)
  if (!keys) throw new Error(`${id} has no keys in the film to change`)
  return { next, keys }
}

// The places among a lane's keys, as the JSON holds them, of those that carry an angle past the half turn
const carriedIn = (id: string, keys: readonly SourceKey[]) =>
  ROUND.includes(id) ? carriersOf(keys.map(key => Number(key[0])), keys.map(key => Number(key[1])), keys.map(key => key[2])) : NONE

// Changes the keys of one lane where they stand, those at `indexes` among them. An angle that goes past the half turn is
// changed as the turns it makes: the keys that carry it across are no keys of the hand's, and are laid anew (wind)
function changeKeys (source: Patch, id: string, indexes: readonly number[], change: (keys: SourceKey[], indexes: readonly number[]) => void): Patch {
  const { next, keys } = withKeys(source, id)
  const carried = carriedIn(id, keys)
  if (carried.size === 0) {
    change(keys, indexes)
    return next
  }
  const turns = unwind(keys, 0).turns.map(({ time, value, ease }) => keyOf(time, value, ease))
  change(turns, indexes.map(index => placeWithout(carried, index)))
  keys.splice(0, keys.length, ...(turns.length > 0 ? wind(turns.map(([time, value, ease]) => ({ time, value: Number(value), ease }))) : []))
  return next
}

/** Moves the picked keys by so many seconds, together, as far as the first of them to meet a key that stays */
export function moveKeys (source: Patch, picks: readonly TimelinePick[], by: number, plan: FilmPlan): Patch {
  const lanes = [...byLane(picks)]
  const goes = clearBy(lanes.map(([id, indexes]) => {
    const { keys } = withKeys(source, id)
    return movingOf(keys.map(key => Number(key[0])), carriedIn(id, keys), indexes)
  }), by, plan)
  return lanes.reduce((next, [id, indexes]) => changeKeys(next, id, indexes, (keys, places) => {
    for (const at of places) keys[at][0] = secondBy(Number(keys[at][0]), goes)
  }), source)
}

// Moves a key to another second, between its neighbours
export function moveKey (source: Patch, id: string, index: number, time: number, plan: FilmPlan): Patch {
  const stands = Number(withKeys(source, id).keys[index][0])
  return moveKeys(source, [{ lane: id, index }], onFrame(time, plan) - stands, plan)
}

// Gives a key another value, a number past an end of its range as the end, or another way of arriving
export function changeKey (source: Patch, id: string, index: number, change: { value?: unknown, ease?: Ease }): Patch {
  return changeKeys(source, id, [index], (keys, [at]) => {
    const key = keys[at]
    if (change.value !== undefined) {
      const { min, max } = specOf(id)
      const value = typeof change.value === 'number' ? clamp(change.value, min, max) : change.value
      // An angle past the half turn takes the number typed the short way from where it stood
      const stood = Number(key[1])
      key[1] = ROUND.includes(id) && Math.abs(stood) > HALF ? Number(value) + TURN * Math.round((stood - Number(value)) / TURN) : value
    }
    if (change.ease !== undefined) {
      if (change.ease === 'ease') key.length = 2
      else key[2] = change.ease
    }
  })
}

/** The place of a lane's key once `next` was made of `source`: an angle's keys are laid anew where its way goes past the half turn */
export function keyAfter (source: Patch, next: Patch, id: string, index: number) {
  const secondsIn = (film: Patch) => sourceKeys(film, id)?.map(key => Number(key[0]))
  const before = secondsIn(source)
  return before ? placeAmong(before, secondsIn(next), index) ?? index : index
}

/** The key of the hand's that stands on the frame of a second, by its place among its lane's; null with none there */
export function keyStanding (lane: TimelineLane, time: number, plan: FilmPlan) {
  const carried = carriersIn(lane)
  const at = lane.track.times.findIndex((second, index) => !carried.has(index) && Math.abs(second - onFrame(time, plan)) < 0.5 / plan.fps)
  return at < 0 ? null : at
}

// A new key at a second, holding the value the lane has there; null where a key already stands
export function addKey (source: Patch, lane: TimelineLane, time: number, value: number, plan: FilmPlan): { next: Patch, index: number } | null {
  const { next, keys } = withKeys(source, lane.id)
  const at = tidy(onFrame(time, plan))
  if (keys.some(key => Math.abs(Number(key[0]) - at) < 0.5 / plan.fps)) return null
  if (ROUND.includes(lane.id)) {
    keys.splice(0, keys.length, ...withAngle(keys, at, value, plan.fps))
  } else {
    const index = keys.findIndex(key => Number(key[0]) > at)
    keys.splice(index < 0 ? keys.length : index, 0, [at, valueInFilm(lane, value)])
  }
  return { next, index: keys.findIndex(key => key[0] === at) }
}

// Takes a lane out of a film that is a copy already
function dropLane (film: Patch, id: string) {
  if (PACE.includes(id)) delete film[id]
  else if (isObject(film.tracks)) delete film.tracks[id]
}

/** Takes the picked keys out; a lane goes with its last key, and its setting stays at the film's own value */
export function removeKeys (source: Patch, picks: readonly TimelinePick[]): Patch {
  return [...byLane(picks)].reduce((film, [id, indexes]) => {
    const next = changeKeys(film, id, indexes, (keys, places) => {
      const gone = new Set(places)
      keys.splice(0, keys.length, ...keys.filter((_, at) => !gone.has(at)))
    })
    if (sourceKeys(next, id)?.length === 0) dropLane(next, id)
    return next
  }, source)
}
export const removeKey = (source: Patch, id: string, index: number): Patch => removeKeys(source, [{ lane: id, index }])

/** Takes a lane out with every key it has */
export function removeLane (source: Patch, id: string): Patch {
  const { next } = withKeys(source, id)
  dropLane(next, id)
  return next
}

// ---- Keys copied

/** Keys on the clipboard: each lane's by its id, their seconds counted from the first of them all */
export type KeyClip = Record<string, SourceKey[]>

/** The picked keys as they stand in the film; a lane the film makes by itself has none there to copy. An angle is copied as the way it goes, past the half turn too */
export function copyKeys (source: Patch, picks: readonly TimelinePick[]): KeyClip {
  const lanes = [...byLane(picks)].flatMap(([id, indexes]): [string, SourceKey[]][] => {
    if (!sourceKeys(source, id) && !(PACE.includes(id) && typeof source[id] === 'number')) return []
    const { keys } = withKeys(source, id)
    const carried = carriedIn(id, keys)
    const own = carried.size > 0 ? unwind(keys, 0).turns.map(({ time, value, ease }) => keyOf(time, value, ease)) : keys
    const places = indexes.map(index => placeWithout(carried, index)).sort((a, b) => a - b)
    const round = ROUND.includes(id) ? roundOf(Number(own[places[0]]?.[1])) : 0
    return [[id, places.map(at => {
      const [time, value, ease] = own[at]
      return keyOf(Number(time), round === 0 ? value : Number(value) - round, ease)
    })]]
  })
  const first = Math.min(...lanes.map(([, keys]) => keys[0][0]))
  return Object.fromEntries(lanes.map(([id, keys]) => [id, keys.map(([time, value, ease]) => keyOf(tidy(time - first), value, ease))]))
}

/** Copied keys as the clipboard's text, and read back from it; null for a text that holds none */
export const clipText = (clip: KeyClip) => JSON.stringify({ keyframes: clip })
export function readClip (text: string): KeyClip | null {
  let read: unknown
  try {
    read = JSON.parse(text)
  } catch {
    return null
  }
  if (!isObject(read) || !isObject(read.keyframes)) return null
  const lanes = Object.entries(read.keyframes)
  const isKey = (key: unknown) => Array.isArray(key) && typeof key[0] === 'number' && key[0] >= 0 && key.length > 1 && (key[2] === undefined || EASES.includes(key[2] as Ease))
  const holds = lanes.length > 0 && lanes.every(([id, keys]) => (PACE.includes(id) || canMove(id)) && Array.isArray(keys) && keys.length > 0 && keys.every(isKey))
  return holds ? read.keyframes as KeyClip : null
}

/**
 * Copied keys put with the first of them at second `time`, each on the lane it came from, which is made again where the
 * film has none. One that stands on a frame takes its place. `late` counts those left out past the film's end, `made` are
 * the lanes that take none, which the film makes by itself
 */
export function pasteKeys (source: Patch, clip: KeyClip, time: number, plan: FilmPlan): { next: Patch, picks: TimelinePick[], late: number, made: string[] } {
  const next = JSON.parse(JSON.stringify(source)) as Patch
  const start = tidy(onFrame(time, plan))
  const near = (a: unknown, b: number) => Math.abs(Number(a) - b) < 0.5 / plan.fps
  const picks: TimelinePick[] = []
  const made: string[] = []
  let late = 0
  for (const [id, copied] of Object.entries(clip)) {
    if (PACE.includes(id) && typeof next[id] === 'number') next[id] = [[0, next[id]]]
    const stands = sourceKeys(next, id)
    if (!stands && plan.tracks.some(track => track.target === 'settings' && track.key === id)) {
      made.push(id)
      continue
    }
    const fit = copied.filter(([at]) => start + at < plan.duration + 0.5 / plan.fps).map(([at, value, ease]) => keyOf(tidy(onFrame(start + at, plan)), value, ease))
    late += copied.length - fit.length
    if (fit.length === 0) continue
    const keys: SourceKey[] = stands ?? []
    const { turns, roundAt } = ROUND.includes(id) ? unwind(keys, start) : { turns: null, roundAt: 0 }
    const own = turns ? turns.map(turn => keyOf(turn.time, turn.value, turn.ease)) : keys
    const put = fit.map(([at, value, ease]) => keyOf(at, turns ? Number(value) + roundAt : value, ease))
    const whole = [...own.filter(key => !put.some(([at]) => near(key[0], at))), ...put].sort((a, b) => Number(a[0]) - Number(b[0]))
    keys.splice(0, keys.length, ...(turns ? wind(whole.map(([at, value, ease]) => ({ time: at, value: Number(value), ease }))) : whole))
    if (!stands) {
      if (PACE.includes(id)) next[id] = keys
      else (isObject(next.tracks) ? next.tracks : (next.tracks = {}))[id] = keys
    }
    const carried = carriedIn(id, keys)
    keys.forEach((key, index) => { if (!carried.has(index) && put.some(([at]) => near(key[0], at))) picks.push({ lane: id, index }) })
  }
  if (picks.length === 0) throw new Error(`Nothing pasted: the film moves ${made.map(laneName).join(', ')} by itself, and only its file can change that`)
  return { next, picks, late, made }
}

// A lane for a setting the film does not move yet: one key at this second with the value the film gives it
export function addLane (source: Patch, key: string, time: number, plan: FilmPlan): Patch {
  const next = JSON.parse(JSON.stringify(source)) as Patch
  const at = tidy(onFrame(time, plan))
  if (key in PACE_RESTS) {
    next[key] = [[at, PACE_RESTS[key]]]
    return next
  }
  const tracks = isObject(next.tracks) ? next.tracks : (next.tracks = {})
  tracks[key] = [[at, writtenValue(key, (plan.settings as unknown as Patch)[key])]]
  return next
}

// ---- What the hand did, kept at a second

// The camera's angles, which go round: ±180° is one place. A key holds a number inside the slider alone, so a turn
// past the half turn is written as two keys at the second it gets there, the one end of the slider and the other,
// and the camera, which reads both as one angle, goes on through them (wind)
const ROUND = ['cameraYaw', 'cameraPitch']
const HALF = 180
const TURN = 2 * HALF

// A key of an angle followed past the slider's ends: its value goes on past 180
interface Turn {
  time: number
  value: number
  ease?: string
}

// The places among an angle's keys of those that carry it across the half turn. Of two at a second, one at each end
// of the slider, the second always does; the first too between two other keys, where the way arrives at it as wind
// lays it, while a key that stands on the half turn itself is a pose of its own
function carriersOf (times: readonly number[], values: readonly number[], eases: readonly (string | undefined)[]): Set<number> {
  const carried = new Set<number>()
  for (let index = 1; index < times.length; index++) {
    if (times[index] !== times[index - 1] || Math.abs(values[index - 1]) !== HALF || values[index] !== -values[index - 1]) continue
    carried.add(index)
    if (index > 1 && index < times.length - 1 && (eases[index - 1] === 'in' || eases[index - 1] === 'linear')) carried.add(index - 1)
  }
  return carried
}

const NONE: ReadonlySet<number> = new Set<number>()

/** The keys of a lane that are no keys of the hand's: those that carry a camera's angle past the half turn */
export const carriersIn = (lane: TimelineLane): ReadonlySet<number> => ROUND.includes(lane.id) ? carriersOf(lane.track.times, lane.track.values, lane.track.eases) : NONE

// The keys of an angle with their ways across the half turn taken out, and the whole turns the film's number stands
// from the angle followed so at second `time`
function unwind (keys: SourceKey[], time: number) {
  const carried = carriersOf(keys.map(key => Number(key[0])), keys.map(key => Number(key[1])), keys.map(key => key[2]))
  const turns: Turn[] = []
  let round = 0
  let roundAt = 0
  keys.forEach((key, index) => {
    const value = Number(key[1])
    // The first of the two has carried nothing across yet: the second is the other end of the slider
    if (carried.has(index) && value === -Number(keys[index - 1]?.[1]) && key[0] === keys[index - 1][0]) {
      round -= 2 * value
      if (key[0] < time) roundAt = round
    } else if (!carried.has(index)) {
      const crossed = carried.has(index - 1) && carried.has(index - 2)
      turns.push({ time: Number(key[0]), value: value + round, ease: crossed && key[2] !== 'linear' ? undefined : key[2] })
    }
  })
  return { turns, roundAt }
}

// An angle's keys with it at `value` at second `at`: the film's own number there and the hand's turn from it, past the
// slider's end where the turn goes on so. A key that stands on that frame takes it
function withAngle (keys: SourceKey[], at: number, value: number, fps: number): SourceKey[] {
  const { turns, roundAt } = unwind(keys, at)
  const angle = value + roundAt
  const there = turns.find(turn => Math.abs(turn.time - at) < 0.5 / fps)
  if (there) there.value = angle
  else {
    const after = turns.findIndex(turn => turn.time > at)
    turns.splice(after < 0 ? turns.length : after, 0, { time: at, value: angle })
  }
  return wind(turns)
}

const keyOf = (time: number, value: unknown, ease?: string): SourceKey => ease === undefined ? [time, value] : [time, value, ease]

// The whole turns that bring an angle inside the slider
const roundOf = (angle: number) => Math.abs(angle) <= HALF ? 0 : TURN * Math.ceil((angle - HALF) / TURN)

// The other way: the keys of an angle as the film's JSON holds them. A way that leaves the slider arrives at its end
// gaining speed and goes on from the other end losing it, as fast on both sides of the crossing, so the camera
// never rests there; a linear one keeps its one pace
function wind (turns: Turn[]): SourceKey[] {
  const keys: SourceKey[] = []
  let round = roundOf(turns[0].value)
  turns.forEach((turn, index) => {
    const before = turns[index - 1]
    const write = (ease?: string) => keys.push(keyOf(turn.time, +(turn.value - round).toFixed(6), ease))
    if (!before || Math.abs(turn.value - round) <= HALF) return write(turn.ease)
    if (turn.ease === 'hold') {
      round = roundOf(turn.value)
      return write('hold')
    }
    const way = Math.sign(turn.value - before.value)
    // The angles on its way it crosses the slider's end at, and the stretches between them
    const ends: number[] = []
    for (let end = round + way * HALF; (turn.value - end) * way > 0; end += way * TURN) ends.push(end)
    const places = [before.value, ...ends, turn.value]
    const stretches = places.slice(1).map((place, at) => Math.abs(place - places[at]))
    const first = stretches.findIndex(stretch => stretch > 0)
    const last = stretches.length - 1
    const linear = turn.ease === 'linear'
    const easeOf = (at: number) => linear ? 'linear' : first === last ? turn.ease : at === first ? 'in' : at === last ? 'out' : 'linear'
    // A stretch that gains or loses its speed takes twice the time of one at that speed throughout
    const shares = stretches.map((stretch, at) => stretch * (linear || (at !== first && at !== last) ? 1 : 2))
    const whole = shares.reduce((sum, share) => sum + share, 0)
    let gone = 0
    ends.forEach((end, at) => {
      gone += shares[at]
      const time = tidy(before.time + (turn.time - before.time) * gone / whole)
      // One that starts on the slider's end crosses it at its own key
      if (stretches[at] > 0) keys.push([time, end - round, easeOf(at)])
      keys.push([time, round - end, 'hold'])
      round += way * TURN
    })
    write(easeOf(last))
  })
  return keys
}

/** What keepAt made of the values it was given */
export interface Kept {
  next: Patch
  kept: string[]
  // What it left as it was: a lane the film makes by itself, one that repeats, a setting that cannot change
  // during a film
  left: { key: string, why: 'made' | 'repeats' | 'still' }[]
}

/**
 * The film with these values of its settings at second `time`. Where a lane stands, a key of it; where none does, a
 * lane from the film's own value at 0 to this one, so the setting moves between them, and at 0 the film's own
 * start. An angle of the camera is given as the film's number at that second and the hand's turn added, past the
 * slider's end too, and goes the way the turn went. `source` is left as it is
 */
export function keepAt (source: Patch, values: Patch, time: number, plan: FilmPlan): Kept {
  const next = JSON.parse(JSON.stringify(source)) as Patch
  const at = tidy(onFrame(time, plan))
  const start = plan.settings as unknown as Patch
  const kept: string[] = []
  const left: Kept['left'] = []
  for (const [key, value] of Object.entries(values)) {
    const lane = plan.tracks.some(track => track.target === 'settings' && track.key === key)
    const held = isObject(next.tracks) ? next.tracks[key] : undefined
    if (lane && isObject(held)) left.push({ key, why: 'repeats' })
    else if (lane && !Array.isArray(held)) left.push({ key, why: 'made' })
    else if (!lane && at > 0 && !canMove(key)) left.push({ key, why: 'still' })
    else {
      kept.push(key)
      const round = ROUND.includes(key)
      if (!lane && at === 0) {
        const slider = SLIDERS[key]
        const inside = round ? Number(value) - roundOf(Number(value)) : value
        const settings = isObject(next.settings) ? next.settings : (next.settings = {})
        // The film's start is read onto the slider's steps, where a key is not (parseSettings)
        settings[key] = slider && !slider.options ? onSliderGrid(Number(inside), slider.min, slider.max, slider.step) : writtenValue(key, inside)
        continue
      }
      // A hand that brought a setting back where the film has it moves nothing
      if (!lane && JSON.stringify(writtenValue(key, value)) === JSON.stringify(writtenValue(key, start[key]))) continue
      const tracks = isObject(next.tracks) ? next.tracks : (next.tracks = {})
      const keys = (lane ? held as SourceKey[] : [[0, writtenValue(key, start[key])] as SourceKey]).slice().sort((a, b) => Number(a[0]) - Number(b[0]))
      if (round) {
        tracks[key] = withAngle(keys, at, Number(value), plan.fps)
        continue
      }
      const there = keys.find(entry => Math.abs(Number(entry[0]) - at) < 0.5 / plan.fps)
      const after = keys.findIndex(entry => Number(entry[0]) > at)
      if (there) there[1] = writtenValue(key, value)
      else keys.splice(after < 0 ? keys.length : after, 0, [at, writtenValue(key, value)])
      tracks[key] = keys
    }
  }
  return { next, kept, left }
}

// A letter of a ruler's second at the larger of its two sizes, its mark with the room up to it, and the room to the
// next one, CSS pixels
const RULER_LETTER = 8.5
const RULER_MARK = 5
const RULER_GAP = 9
// What the lanes keep clear at the dock's edge (TIME in film_timeline.tsx), CSS pixels
const RULER_EDGE = 12

// How wide the longest second of a film is with its mark: m:ss, or m:ss.t
const secondWide = (duration: number, tenths: boolean) => (`${Math.floor(duration / 60)}`.length + 3 + (tenths ? 2 : 0)) * RULER_LETTER + RULER_MARK

/** How many seconds a ruler this many pixels wide has room for along a film, or the `span` seconds of it in sight, each written whole beside the next */
export function rulerMost (width: number, duration: number, span = duration) {
  // With tenths where a stretch this short can be marked in them
  return Math.min(RULER_MOST, Math.max(1, Math.floor(width / (secondWide(duration, span < RULER_MOST) + RULER_GAP))))
}

/** Whether a ruler's marks stand closer than a second, so each is written with its tenth */
export const inTenths = (marks: readonly number[]) => marks[1] - marks[0] < 1

/** The side of its mark each second of a ruler is written on: after it, before it where the ruler ends, and on none where neither has the room. `width` is the whole film's */
export function rulerSides (marks: readonly number[], duration: number, width: number): ('after' | 'before' | null)[] {
  const wide = secondWide(duration, inTenths(marks))
  return marks.map((mark, index) => {
    const at = mark / duration * width
    if (at + wide <= width + RULER_EDGE) return 'after'
    return index > 0 && marks[index - 1] / duration * width + wide + RULER_GAP <= at - wide ? 'before' : null
  })
}
const RULER_MOST = 12

/** The seconds a ruler marks along a film, or along the stretch of it from `from` to `to`: a round step that gives at most `most` marks a stretch */
export function rulerMarks (duration: number, most = RULER_MOST, from = 0, to = duration) {
  const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800].find(step => (to - from) / step <= most) ?? 3600
  const marks: number[] = []
  for (let mark = Math.max(0, Math.ceil(from / step - 1e-9)); mark * step <= Math.min(to, duration) + 1e-9; mark++) marks.push(+(mark * step).toFixed(2))
  return marks
}

// ---- The lanes' time in sight

/** The lanes' time as it stands on the screen: how wide what is in sight of it is, CSS pixels, how many times that the whole film takes, and how far along it is scrolled */
export interface TimeView {
  width: number
  zoom: number
  scroll: number
}

// How far apart two keyframes a frame apart stand at the closest: a key's mark, a square of 12 px on its corner, clear of
// the next one
const FRAME_WIDE = 18
// Where the playhead comes in the next stretch as the film plays out of the one in sight
const NEXT_STRETCH = 0.1

/** How many times the width in sight the film can be drawn at most: once at least, the whole of it in sight */
export const closestZoom = ({ duration, fps }: Pick<FilmPlan, 'duration' | 'fps'>, width: number) =>
  Math.max(1, duration * fps * FRAME_WIDE / Math.max(width, 1))

const scrolled = (scroll: number, width: number, zoom: number) => clamp(scroll, 0, width * (zoom - 1))

/** Where the lanes' time is scrolled to as it zooms to `to`: the playhead, at `share` of the film, keeps its place on the screen, or comes to the middle where it was out of sight */
export function zoomScroll ({ width, zoom, scroll }: TimeView, to: number, share: number) {
  const at = share * width * zoom - scroll
  return scrolled(share * width * to - (at >= -1 && at <= width + 1 ? at : width / 2), width, to)
}

/** Where the lanes' time is scrolled to for the playhead to be in sight; null where it is. A film that plays goes on to its next stretch, one that stands has the second gone to in the middle */
export function playheadScroll ({ width, zoom, scroll }: TimeView, share: number, playing: boolean) {
  const at = share * width * zoom - scroll
  if (at >= -1 && at <= width + (playing ? 0 : 1)) return null
  const next = scrolled(share * width * zoom - width * (playing ? NEXT_STRETCH : 0.5), width, zoom)
  return Math.abs(next - scroll) < 1 ? null : next
}

// ---- What a lane waits for

/**
 * What holds a setting back in the film as it stands, the entry of its gate that is shut at every second (setting_gates.ts);
 * null for one that acts at some second. `hand` are the settings moved in Simulation, which stand for the whole film. A
 * journey through the powers of ten sets its own as it goes, so nothing is said of a film that has one
 */
export function waitsIn ({ plan }: Timeline, hand: Record<string, unknown>) {
  const tracks = new Map(plan.tracks.filter(track => track.target === 'settings').map(track => [track.key, track]))
  const settings = plan.settings as unknown as Record<string, unknown>
  const readAt = (time: number) => (key: string) => {
    if (key in hand) return hand[key]
    const track = tracks.get(key)
    if (!track) return settings[key]
    const value = trackValue(track, time)
    return track.words ? track.words[value] : value
  }
  return (id: string): string | null => {
    const needs = needsOf(id)
    if (needs.length === 0 || plan.powers) return null
    // A gate opens or shuts at a key, or on the way between two
    const times = [0, ...needs.flatMap(readGate).flatMap(({ key }) => tracks.get(key)?.times ?? [])].sort((a, b) => a - b)
    const moments = times.flatMap((time, index) => index > 0 ? [readAt((time + times[index - 1]) / 2), readAt(time)] : [readAt(time)])
    if (moments.some(read => needs.every(entry => entryOpen(entry, read)))) return null
    return needs.find(entry => moments.every(read => !entryOpen(entry, read))) ?? shutBy(id, moments[0]) ?? needs[0]
  }
}
