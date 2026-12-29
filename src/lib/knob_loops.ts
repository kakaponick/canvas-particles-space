// Loops of the sliders: a slider's value led round and round by itself, from where the row stands. A loop never moves the
// setting it leads: the store holds the value it starts from, and the page lays the led one over it as it hands the scene
// a frame's settings (createLoopRunner), so undo, the presets and what the browser keeps see a setting that stands still. All the
// loops are one setting, `loops`, a JSON text of the list ('' for none), so a preset, a link and a film carry them;
// a film turns them into tracks that repeat (loopTracks). The page and a film take a value from the same loopValue
import { easeShare, type Ease, type FilmTrack } from './film_track'
import { SIMULATION_SETTING_SPECS, type SimulationSettingSpec } from './simulation_specs'
import { shareOf, valueAtShare } from './slider_track'

// swing: from the row's value to `to` and back, resting at both; again: evenly to `to`, then from the start anew; round and
// back: an angle's whole circle, one way and the other, which has no seam
export const LOOP_WAYS = ['swing', 'again', 'round', 'back'] as const
export type LoopWay = typeof LOOP_WAYS[number]

export interface KnobLoop {
  key: string
  way: LoopWay
  // The other end, for swing and again; a circle's may lie past the slider's end, on the way over it (camera_loops.ts)
  to?: number
  // One round
  seconds: number
}

// A round's length is kept to a hundredth of a second, and one of them is the shortest: no screen under 200 frames a second has two
// frames for it, one for either end, so nothing shorter could be seen. No longer than the longest film
const SECONDS_GRAIN = 100
export const LOOP_SECONDS = { min: 1 / SECONDS_GRAIN, max: 3600, step: 1 / SECONDS_GRAIN } as const

const SLIDERS = SIMULATION_SETTING_SPECS as Record<string, SimulationSettingSpec | undefined>

/** The spec of a setting a loop can lead: a slider with values between its ends, no choice and no switch; null for any other */
export function loopSpec (key: string): SimulationSettingSpec | null {
  const spec = Object.prototype.hasOwnProperty.call(SLIDERS, key) ? SLIDERS[key] : undefined
  return spec && !spec.options && spec.unit !== 'switch' ? spec : null
}

/** Whether a slider's two ends are one direction, so a full circle of it has no seam */
export const isCircle = (spec: SimulationSettingSpec) => spec.unit === 'deg' && spec.min === -180 && spec.max === 180
export const waysOf = (spec: SimulationSettingSpec): readonly LoopWay[] => isCircle(spec) ? ['swing', 'round', 'back'] : ['swing', 'again']
export const hasEnd = (way: LoopWay) => way === 'swing' || way === 'again'
/** How far into its round a loop stands at its other end: a hair short of the whole for one that begins again from there */
export const endShare = (way: LoopWay) => way === 'swing' ? 0.5 : 1 - 1e-6

function readLoop (value: unknown, index: number): KnobLoop {
  const where = `loop ${index + 1}`
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${where} is no object: { "key": "cameraPitch", "way": "round", "seconds": 60 }`)
  const { key, way, to, seconds, ...rest } = value as Record<string, unknown>
  const strange = Object.keys(rest)[0]
  if (strange !== undefined) throw new Error(`${where} has an unknown key "${strange}"; it takes key, way, to, seconds`)
  const spec = typeof key === 'string' ? loopSpec(key) : null
  if (typeof key !== 'string' || !spec) throw new Error(`${where}: ${JSON.stringify(key)} is no slider a loop can lead`)
  const ways = waysOf(spec)
  if (!ways.includes(way as LoopWay)) throw new Error(`${where}: "way" for ${key} is one of ${ways.join(', ')}; got ${JSON.stringify(way)}`)
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) throw new Error(`${where}: "seconds" takes the length of one round, got ${JSON.stringify(seconds)}`)
  const loop: KnobLoop = { key, way: way as LoopWay, seconds: Math.round(Math.min(Math.max(seconds, LOOP_SECONDS.min), LOOP_SECONDS.max) * SECONDS_GRAIN) / SECONDS_GRAIN }
  if (hasEnd(loop.way)) {
    if (typeof to !== 'number' || !Number.isFinite(to)) throw new Error(`${where}: "to" takes the value ${key} goes to, got ${JSON.stringify(to)}`)
    const past = isCircle(spec) ? 360 : 0
    loop.to = Math.min(Math.max(to, spec.min - past), spec.max + past)
  }
  return loop
}

/** The loops as the store keeps them, from their list or its JSON text; throws what is wrong with it */
export function loopsText (value: unknown): string {
  if (value === '') return ''
  let list = value
  if (typeof value === 'string') {
    try {
      list = JSON.parse(value)
    } catch {
      throw new Error('it is not JSON: a list of loops, [{ "key": "cameraPitch", "way": "round", "seconds": 60 }], or \'\' for none')
    }
  }
  if (!Array.isArray(list)) throw new Error('it takes a list of loops, [{ "key": "cameraPitch", "way": "round", "seconds": 60 }], or \'\' for none')
  const loops = list.map(readLoop)
  const twice = loops.find((loop, index) => loops.findIndex(other => other.key === loop.key) !== index)
  if (twice) throw new Error(`${twice.key} has two loops; a setting takes one`)
  return writeLoops(loops)
}

const writeLoops = (loops: readonly KnobLoop[]) =>
  loops.length === 0 ? '' : JSON.stringify(loops.map(({ key, way, to, seconds }) => to === undefined ? { key, way, seconds } : { key, way, to, seconds }))

const NONE: readonly KnobLoop[] = []
// The last text read: every row asks for its loop at each change of the store
let readText = ''
let readList: readonly KnobLoop[] = NONE

/** The loops of a text the store holds; none where it is broken */
export function readLoops (text: string): readonly KnobLoop[] {
  if (text === readText) return readList
  let list = NONE
  try {
    const written = loopsText(text)
    if (written !== '') list = JSON.parse(written) as KnobLoop[]
  } catch {
    // Kept by hand and broken: nothing goes round
  }
  readText = text
  readList = list
  return list
}

export const loopOf = (text: string, key: string) => text === '' ? null : readLoops(text).find(loop => loop.key === key) ?? null

/** The text with this loop in it, in the place of the setting's old one */
export function withLoop (text: string, loop: KnobLoop) {
  const loops = readLoops(text)
  const at = loops.findIndex(other => other.key === loop.key)
  return loopsText(at < 0 ? [...loops, loop] : loops.map((other, index) => index === at ? loop : other))
}

/** The text without the loops of these settings, or with those another text gives them in their place */
export function withoutLoops (text: string, keys: readonly string[], instead = '') {
  if (text === '' && instead === '') return ''
  return writeLoops([...readLoops(text).filter(loop => !keys.includes(loop.key)), ...readLoops(instead).filter(loop => keys.includes(loop.key))])
}

// A range of many powers of ten is gone through power by power, as its slider is, and so is the zoom: as many times closer a
// second all the way, where even steps would rush at its far end
const byFactors = (key: string, spec: SimulationSettingSpec) => spec.curve === 'log' || key === 'cameraZoom'

const wrapped = (degrees: number) => degrees - 360 * Math.ceil((degrees - 180) / 360)

/** A loop's value, `from` the setting's own, at a share of its round, 0 to 1 */
export function loopValue (loop: KnobLoop, spec: SimulationSettingSpec, from: number, share: number) {
  if (loop.way === 'round') return wrapped(from + 360 * share)
  if (loop.way === 'back') return wrapped(from - 360 * share)
  const to = loop.to ?? from
  const along = loop.way === 'again' ? share : easeShare(1 - Math.abs(2 * share - 1), 'ease')
  const value = byFactors(loop.key, spec) ? from * (to / from) ** along : from + (to - from) * along
  if (spec.unit === 'count') return Math.round(value)
  return isCircle(spec) && Math.abs(value) > 180 ? wrapped(value) : value
}

// What the loops had the settings at in the frame last handed to the scene, by key, and who draws it beside the scene
// without a render of React's: a row's mark, the gizmo
export const loopSeen: Record<string, number> = {}
// The loops the hand holds at one place of their round while it sets that place, by key, as a share: the picture then shows
// the very end that is being set, and the loop goes on from there once it is let go (holdLoop of loop_store.ts)
export const loopHeld: Record<string, number> = {}
const watchers = new Set<() => void>()
/** Calls `watch` after every frame the loops lead, and once as the last of them ends; returns what stops it */
export function watchLoops (watch: () => void) {
  watchers.add(watch)
  return () => { watchers.delete(watch) }
}
const tell = () => { for (const watch of watchers) watch() }

/**
 * Leads the loops of the page's own scene: `step` gives the settings of a frame `dt` seconds after the last, the very ones it
 * was given while nothing loops. Each loop has a clock of its own, from 0 as it starts, so a loop just begun moves on from
 * where its row stands and a change of its length never jumps. `shares`: how far into its round each loop is, 0 to 1, by key,
 * which whoever holds it may read and set between two frames
 */
export function createLoopRunner<Settings extends { loops: string }> (shares: Record<string, number> = {}) {
  const shown: Record<string, unknown> = {}
  let source: Settings | null = null
  let text = ''

  function clear () {
    for (const key of Object.keys(shares)) delete shares[key]
    for (const key of Object.keys(loopSeen)) delete loopSeen[key]
    source = null
    text = ''
    tell()
  }

  return (settings: Settings, dt: number): Settings => {
    if (settings.loops === '') {
      if (text !== '') clear()
      return settings
    }
    const loops = readLoops(settings.loops)
    if (settings.loops !== text) {
      text = settings.loops
      const stood = source as unknown as Record<string, number> | null
      for (const key of Object.keys(shares)) {
        // One whose start was set with it, by a view pasted or a flight, begins anew
        if (loops.some(loop => loop.key === key) && stood?.[key] === (settings as unknown as Record<string, number>)[key]) continue
        delete shares[key]
        delete loopSeen[key]
      }
    }
    if (settings !== source) {
      source = settings
      Object.assign(shown, settings)
    }
    const values = settings as unknown as Record<string, number>
    for (let index = 0; index < loops.length; index++) {
      const loop = loops[index]
      const share = loopHeld[loop.key] ?? (loop.key in shares ? (shares[loop.key] + dt / loop.seconds) % 1 : 0)
      shares[loop.key] = share
      const value = loopValue(loop, SLIDERS[loop.key] as SimulationSettingSpec, values[loop.key], share)
      shown[loop.key] = value
      loopSeen[loop.key] = value
    }
    tell()
    return shown as unknown as Settings
  }
}

// The keys a way that is not even is drawn through on a film's track, which goes evenly between two: over ten powers of ten
// there and back it then stays within 1% of the page's
const DRAWN_KEYS = 256

/** The loops as a film's tracks, from its second 0 to its end, but for the settings the film moves itself (`moved`) */
export function loopTracks (text: string, settings: Record<string, unknown>, moved: (key: string) => boolean): FilmTrack[] {
  return readLoops(text).filter(loop => !moved(loop.key)).map((loop) => {
    const spec = SLIDERS[loop.key] as SimulationSettingSpec
    const from = settings[loop.key] as number
    const { seconds, way } = loop
    const keys: [number, number, Ease][] = [[0, from, 'linear']]
    if (way === 'round' || way === 'back') {
      const end = way === 'round' ? 180 : -180
      const seam = Math.abs(end - from) / 360 * seconds
      keys.push([seam, end, 'linear'], [seam, -end, 'linear'], [seconds, from, 'linear'])
    } else if (byFactors(loop.key, spec) || (isCircle(spec) && Math.abs(loop.to ?? 0) > 180)) {
      for (let index = 1; index <= DRAWN_KEYS; index++) {
        const [time, value] = [index / DRAWN_KEYS * seconds, loopValue(loop, spec, from, index / DRAWN_KEYS)]
        const [earlier, before] = keys[keys.length - 1]
        // Over the circle's seam where the way meets it, and not back through the whole of it
        if (isCircle(spec) && Math.abs(value - before) > 180) {
          const end = before < 0 ? -180 : 180
          const seam = earlier + (time - earlier) * (end - before) / (value + 2 * end - before)
          keys.push([seam, end, 'linear'], [seam, -end, 'linear'])
        }
        keys.push([time, value, 'linear'])
      }
    } else if (way === 'swing') keys.push([seconds / 2, loop.to ?? from, 'ease'], [seconds, from, 'ease'])
    else keys.push([seconds, loop.to ?? from, 'linear'])
    return {
      key: loop.key, target: 'settings', color: false, toggle: false, every: seconds,
      times: keys.map(key => key[0]), values: keys.map(key => key[1]), eases: keys.map(key => key[2])
    }
  })
}

// How long a round lasts as a loop starts: a circle, at the pace the operator chose (28.12.2026), and a swing
const CIRCLE_SECONDS = 20
const SWING_SECONDS = 8
// How far along its track a loop that starts on its default swings, and how near the default counts as on it
const SWING_SHARE = 0.25
const NEAR_SHARE = 0.02

/**
 * The loop a row starts with: a circle for an angle that has one; else to the default and back, or, from there, a quarter of
 * the track. `times` as long a round (turnTimes of camera_loops.ts)
 */
export function firstLoop (key: string, spec: SimulationSettingSpec, value: number, times: number): KnobLoop {
  if (isCircle(spec)) return { key, way: 'round', seconds: Math.min(Math.round(CIRCLE_SECONDS * times / 5) * 5, LOOP_SECONDS.max) }
  return { key, way: 'swing', to: firstEnd(spec, value), seconds: Math.min(Math.round(SWING_SECONDS * times), LOOP_SECONDS.max) }
}

/** The other end a swing starts with */
export function firstEnd (spec: SimulationSettingSpec, value: number) {
  const { min, max, step, curve = 1 } = spec
  const here = shareOf(value, min, max, curve)
  if (Math.abs(here - shareOf(spec.default, min, max, curve)) > NEAR_SHARE) return spec.default
  const there = valueAtShare(here + (here <= 0.5 ? SWING_SHARE : -SWING_SHARE), min, max, curve)
  return curve === 'log' ? there : Math.min(max, Math.max(min, Number((min + Math.round((there - min) / step) * step).toFixed(6))))
}
