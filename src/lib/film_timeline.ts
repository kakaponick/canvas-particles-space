// The film mode's timeline (film_timeline.tsx): a film's plan as lanes of keys, and the changes made to them.
// A change is written into the film's JSON, which is then read again as any film is (editFilm in
// film_session.ts), so the timeline can make no film the planner would refuse: what is wrong with a change is
// the planner's own message, and the film stays as it was.
import { MAX_SPEED, type FilmPlan } from './film'
import { type Ease, type FilmTrack } from './film_track'
import { COLORS, FILMED_KEYS, SHAPES, SLIDERS, SYSTEMS, TEXTS, TOGGLES, sliderName, type Patch } from './agent_values'
import { systemCount, systemWords } from './system_words'

export type LaneKind = 'number' | 'switch' | 'color' | 'choice' | 'words' | 'system'

export interface TimelineLane {
  // A setting's key, or "speed" or "fade"
  id: string
  name: string
  kind: LaneKind
  track: FilmTrack
  // A number's range and step
  min: number
  max: number
  step: number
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
const PACE = ['speed', 'fade']

// The keys of a lane in the film's JSON, or null when it has none there
function sourceKeys (source: Patch, id: string): SourceKey[] | null {
  const held = PACE.includes(id) ? source[id] : isObject(source.tracks) ? source.tracks[id] : undefined
  if (Array.isArray(held)) return held as SourceKey[]
  if (isObject(held) && Array.isArray(held.keys)) return held.keys as SourceKey[]
  return null
}

function laneOf (track: FilmTrack, id: string, source: Patch): TimelineLane {
  const slider = SLIDERS[id]
  // Words and a list switch at a key's second as a switch does, so their track is a toggle too: they are told first
  const kind: LaneKind = id in SYSTEMS ? 'system' : track.words ? 'words' : track.toggle ? 'switch' : track.color ? 'color' : track.choice ? 'choice' : 'number'
  const name = id === 'speed' ? 'Speed of time' : id === 'fade' ? 'Fade to black' : slider ? sliderName(slider) : id in COLORS ? sliderName(COLORS[id]) : SYSTEMS[id]?.spokenName ?? (SHAPES[id] ?? TEXTS[id])?.label ?? id
  const [min, max, step] = id === 'speed' ? [0, MAX_SPEED, 0.05] : id === 'fade' ? [0, 1, 0.01] : slider ? [slider.min, slider.max, slider.step] : [0, 255, 1]
  // A pace written as one number is a key the first change writes out
  const editable = sourceKeys(source, id) !== null || (PACE.includes(id) && typeof source[id] === 'number')
  return { id, name, kind, track, min, max, step, options: slider?.options, editable }
}

// The film as the dock shows it, from the plan it was read as (LoadedFilm.plan): nothing is planned again
export function readTimeline (source: Patch, plan: FilmPlan): Timeline {
  const lanes: TimelineLane[] = []
  if (plan.speed) lanes.push(laneOf(plan.speed, 'speed', source))
  if (plan.fade) lanes.push(laneOf(plan.fade, 'fade', source))
  for (const track of plan.tracks) if (track.target === 'settings') lanes.push(laneOf(track, track.key, source))
  return {
    plan,
    lanes,
    shots: plan.shots.map(shot => ({ from: shot.from, to: shot.to, label: shot.name })),
    captions: plan.captions.filter(caption => !caption.subtitle).map(caption => ({ from: caption.from, to: caption.to, label: caption.text.replace(/\s+/g, ' ') })),
    speech: plan.speech.map(line => ({ from: line.from, to: line.to, label: line.text }))
  }
}

// The settings a new lane can be made for: every one a film moves that has no lane yet
export function freeKeys (timeline: Timeline) {
  const taken = new Set(timeline.lanes.map(lane => lane.id))
  return FILMED_KEYS.filter(key => !taken.has(key) && (key in SLIDERS || key in TOGGLES || key in COLORS || key in SHAPES || key in SYSTEMS || key in TEXTS))
    .map(key => ({ key, name: SLIDERS[key] ? sliderName(SLIDERS[key]) : key in COLORS ? sliderName(COLORS[key]) : SYSTEMS[key]?.spokenName ?? (SHAPES[key] ?? TEXTS[key])?.label ?? key }))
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
  return SLIDERS[lane.id] ? SLIDERS[lane.id].format(value) : String(+value.toFixed(3))
}

// The same value as a film's JSON writes it
export function valueInFilm (lane: TimelineLane, value: number): unknown {
  if (lane.kind === 'switch') return value === 1
  if (lane.kind === 'color') return hex(value)
  if (lane.kind === 'words') return lane.track.words?.[value] ?? ''
  // The list itself, as a film's author writes it
  if (lane.kind === 'system') return JSON.parse(lane.track.words?.[value] || '[]')
  if (lane.kind === 'choice') return lane.options?.[value] ?? value
  return +value.toFixed(6)
}

// A second on the film's frames, within the film
export function onFrame (time: number, plan: FilmPlan) {
  return Math.round(Math.min(Math.max(time, 0), plan.duration) * plan.fps) / plan.fps
}
const tidy = (time: number) => Math.round(time * 1e4) / 1e4

// A copy of the film with the keys of one lane to write into: a pace held as one number becomes its key
function withKeys (source: Patch, id: string): { next: Patch, keys: SourceKey[] } {
  const next = JSON.parse(JSON.stringify(source)) as Patch
  if (PACE.includes(id) && typeof next[id] === 'number') next[id] = [[0, next[id]]]
  const keys = sourceKeys(next, id)
  if (!keys) throw new Error(`${id} has no keys in the film to change`)
  return { next, keys }
}

// Moves a key to another second, between its neighbours
export function moveKey (source: Patch, id: string, index: number, time: number, plan: FilmPlan): Patch {
  const { next, keys } = withKeys(source, id)
  const frame = 1 / plan.fps
  const least = index > 0 ? Number(keys[index - 1][0]) + frame : 0
  const most = index < keys.length - 1 ? Number(keys[index + 1][0]) - frame : plan.duration
  keys[index][0] = tidy(Math.min(Math.max(onFrame(time, plan), least), most))
  return next
}

// Gives a key another value, or another way of arriving
export function changeKey (source: Patch, id: string, index: number, change: { value?: unknown, ease?: Ease }): Patch {
  const { next, keys } = withKeys(source, id)
  const key = keys[index]
  if (change.value !== undefined) key[1] = change.value
  if (change.ease !== undefined) {
    if (change.ease === 'ease') key.length = 2
    else key[2] = change.ease
  }
  return next
}

// A new key at a second, holding the value the lane has there; null where a key already stands
export function addKey (source: Patch, lane: TimelineLane, time: number, value: number, plan: FilmPlan): { next: Patch, index: number } | null {
  const { next, keys } = withKeys(source, lane.id)
  const at = tidy(onFrame(time, plan))
  if (keys.some(key => Math.abs(Number(key[0]) - at) < 0.5 / plan.fps)) return null
  const index = keys.findIndex(key => Number(key[0]) > at)
  const place = index < 0 ? keys.length : index
  keys.splice(place, 0, [at, valueInFilm(lane, value)])
  return { next, index: place }
}

// Takes a key out; the lane goes with its last key, and the setting stays at the film's own value
export function removeKey (source: Patch, id: string, index: number): Patch {
  const { next, keys } = withKeys(source, id)
  keys.splice(index, 1)
  if (keys.length === 0) {
    if (PACE.includes(id)) delete next[id]
    else if (isObject(next.tracks)) delete next.tracks[id]
  }
  return next
}

// A lane for a setting the film does not move yet: one key at this second with the value the film gives it
export function addLane (source: Patch, key: string, time: number, plan: FilmPlan): Patch {
  const next = JSON.parse(JSON.stringify(source)) as Patch
  const tracks = isObject(next.tracks) ? next.tracks : (next.tracks = {})
  tracks[key] = [[tidy(onFrame(time, plan)), (plan.settings as unknown as Patch)[key]]]
  return next
}

// The seconds a ruler marks along a film: a round step that gives at most `most` marks
export function rulerMarks (duration: number, most = 12) {
  const step = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800].find(step => duration / step <= most) ?? 3600
  const marks: number[] = []
  for (let second = 0; second <= duration + 1e-9; second += step) marks.push(+second.toFixed(2))
  return marks
}
