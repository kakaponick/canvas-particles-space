// Loops of the sliders: a slider's value led round and round by itself, from where the row stands. A loop never moves the
// setting it leads: the store holds the value it starts from, and the page lays the led one over it as it hands the scene
// a frame's settings (createLoopRunner), so undo, the presets and what the browser keeps see a setting that stands still. All the
// loops are one setting, `loops`, a JSON text of the list ('' for none), so a preset, a link and a film carry them;
// a film turns them into tracks that repeat (loopTracks). The page and a film take a value from the same loopValue
import { easeShare, type Ease, type FilmTrack } from './film_track'
import { formulaOf, readFormula } from './loop_formula'
import { SIMULATION_SETTING_SPECS, type SimulationSettingSpec } from './simulation_specs'
import { shareOf, valueAtShare } from './slider_track'

// swing: from the row's value to `to` and back, resting at both; again: evenly to `to`, then from the start anew; round and
// back: an angle's whole circle, one way and the other, which has no seam; formula: wherever its line of arithmetic says
// (loop_formula.ts)
export const LOOP_WAYS = ['swing', 'again', 'round', 'back', 'formula'] as const
export type LoopWay = typeof LOOP_WAYS[number]

export interface KnobLoop {
  key: string
  way: LoopWay
  // The other end, for swing and again; a circle's may lie past the slider's end, on the way over it (camera_loops.ts)
  to?: number
  // The line of arithmetic, for a formula
  formula?: string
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
export const waysOf = (spec: SimulationSettingSpec): readonly LoopWay[] => isCircle(spec) ? ['swing', 'round', 'back', 'formula'] : ['swing', 'again', 'formula']
export const hasEnd = (way: LoopWay) => way === 'swing' || way === 'again'
/** How far into its round a loop stands at its other end: a hair short of the whole for one that begins again from there */
export const endShare = (way: LoopWay) => way === 'swing' ? 0.5 : 1 - 1e-6

function readLoop (value: unknown, index: number): KnobLoop {
  const where = `loop ${index + 1}`
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${where} is no object: { "key": "cameraPitch", "way": "round", "seconds": 60 }`)
  const { key, to, formula, seconds, ...others } = value as Record<string, unknown>
  // A formula says the way by itself
  const { way = formula === undefined ? undefined : 'formula', ...rest } = others
  const strange = Object.keys(rest)[0]
  if (strange !== undefined) throw new Error(`${where} has an unknown key "${strange}"; it takes key, way, to, formula, seconds`)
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
  if (loop.way === 'formula') {
    if (typeof formula !== 'string') throw new Error(`${where}: "formula" takes a line of arithmetic, "from + 40 * sin(turn)", got ${JSON.stringify(formula)}`)
    try {
      readFormula(formula)
    } catch (error) {
      throw new Error(`${where}: the formula of ${key}: ${error instanceof Error ? error.message : String(error)}`)
    }
    loop.formula = formula.trim()
  } else if (formula !== undefined) throw new Error(`${where}: a formula is a way of its own, and "way" for ${key} says "${loop.way}"; give one of them`)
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
  loops.length === 0 ? '' : JSON.stringify(loops.map(({ key, way, to, formula, seconds }) => ({ key, way, to, formula, seconds })))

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

/** What a slider takes of a number worked out for it: an angle goes round and round, any other stops at its end; its own where it is no number */
export function onSlider (value: number, spec: SimulationSettingSpec, from: number) {
  if (!Number.isFinite(value)) return from
  if (isCircle(spec)) return wrapped(value)
  const held = Math.min(Math.max(value, spec.min), spec.max)
  return spec.unit === 'count' ? Math.round(held) : held
}

/** A loop's value, `from` the setting's own, at a share of its round, 0 to 1 */
export function loopValue (loop: KnobLoop, spec: SimulationSettingSpec, from: number, share: number) {
  if (loop.way === 'round') return wrapped(from + 360 * share)
  if (loop.way === 'back') return wrapped(from - 360 * share)
  if (loop.way === 'formula') return onSlider(formulaOf(loop.formula ?? '')(share, from), spec, from)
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
// A formula turns as sharply as it likes, so a long round has a key for every frame of a film of 60 a second
const KEYS_A_SECOND = 60
// How near its start a round ends for the two to be one, as a share of the slider's track
const CLOSED = 1e-4
// The rounds of halving that close on the moment of a leap, to a millionth of the gap between two keys
const LEAP_ROUNDS = 20

/**
 * The keys a round of any function is drawn through, evenly between each two: [second, value]. A leap, an angle's way over its
 * seam among them, is two keys at one second, so no frame shows the way between
 */
export function roundKeys (valueAt: (share: number) => number, seconds: number, spec?: SimulationSettingSpec): [number, number][] {
  const count = Math.max(DRAWN_KEYS, Math.ceil(seconds * KEYS_A_SECOND))
  const first = valueAt(0)
  const keys: [number, number][] = [[0, first]]
  let before = first
  for (let index = 1; index <= count; index++) {
    let low = (index - 1) / count
    let high = index === count ? endShare('formula') : index / count
    const after = valueAt(high)
    const step = Math.abs(after - before)
    let left = before
    let right = after
    // Halved, a smooth way's step halves with it; a leap's stays
    for (let round = 0; round < LEAP_ROUNDS && Math.abs(right - left) > 0.75 * step; round++) {
      const middle = (low + high) / 2
      const value = valueAt(middle)
      if (Math.abs(value - left) > Math.abs(right - value)) [high, right] = [middle, value]
      else [low, left] = [middle, value]
    }
    if (Math.abs(right - left) > 0.75 * step && step > 0) keys.push([low * seconds, left], [low * seconds, right])
    keys.push([index / count * seconds, after])
    before = after
  }
  // A round that closes ends on the very value it starts with, over an angle's seam if they stand to either side of it
  const near = CLOSED * (spec ? spec.max - spec.min : Math.max(Math.abs(first), 1))
  const last = keys[keys.length - 1]
  if (Math.abs(last[1] - first) < near) last[1] = first
  else if (spec && isCircle(spec) && 360 - Math.abs(last[1] - first) < near) {
    last[1] = last[1] < 0 ? -180 : 180
    keys.push([seconds, first])
  }
  return keys
}

// How many places of a round are looked at for where it goes
const LOOKED_AT = 256

/** The lowest and the highest a loop takes its slider to; null for one that goes over an angle's seam, or all the way round */
export function loopReach (loop: KnobLoop, spec: SimulationSettingSpec, from: number): [number, number] | null {
  if (loop.way === 'round' || loop.way === 'back') return null
  let [low, high, before] = [Infinity, -Infinity, loopValue(loop, spec, from, 0)]
  for (let index = 0; index < LOOKED_AT; index++) {
    const value = loopValue(loop, spec, from, index / LOOKED_AT)
    if (isCircle(spec) && Math.abs(value - before) > 180) return null
    low = Math.min(low, value)
    high = Math.max(high, value)
    before = value
  }
  return [low, high]
}

const shown = (value: number) => String(Number(value.toPrecision(4)))

/** Where a formula gives what its slider cannot take, told to whoever set it; null where it does nowhere */
export function formulaFault (loop: KnobLoop, from: number): string | null {
  const spec = loopSpec(loop.key)
  if (loop.way !== 'formula' || !spec) return null
  const formula = formulaOf(loop.formula ?? '')
  const at = (share: number) => `at u = ${shown(share)}`
  for (let index = 0; index < LOOKED_AT; index++) {
    const share = index / LOOKED_AT
    const value = formula(share, from)
    if (!Number.isFinite(value)) return `its formula gives no number ${at(share)}: ${loop.key} stands at its own ${shown(from)} there`
    const past = value < spec.min ? spec.min : value > spec.max ? spec.max : null
    if (past !== null && !isCircle(spec)) return `its formula comes to ${shown(value)} ${at(share)}, past the slider's ${spec.min} to ${spec.max}: ${loop.key} is held at ${past} there`
  }
  return null
}

/** The leap of a formula whose round ends elsewhere than it starts, told to whoever set it; null where the round closes */
export function formulaLeap (loop: KnobLoop, from: number): string | null {
  const spec = loopSpec(loop.key)
  if (loop.way !== 'formula' || !spec) return null
  const [begins, ends] = [loopValue(loop, spec, from, 0), loopValue(loop, spec, from, endShare('formula'))]
  const gap = isCircle(spec)
    ? Math.abs(wrapped(ends - begins)) / 360
    : Math.abs(shareOf(ends, spec.min, spec.max, spec.curve ?? 1) - shareOf(begins, spec.min, spec.max, spec.curve ?? 1))
  return gap < CLOSED ? null : `its round ends at ${shown(ends)} and starts at ${shown(begins)}: it leaps once a round`
}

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
    } else if (way === 'formula') {
      const drawn = roundKeys(share => loopValue(loop, spec, from, share), seconds, spec)
      keys[0][1] = drawn[0][1]
      for (let index = 1; index < drawn.length; index++) keys.push([...drawn[index], 'linear'])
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

/** The formula that goes as this loop does, for a hand that writes on from there */
export function formulaLike (loop: KnobLoop, spec: SimulationSettingSpec) {
  if (loop.formula !== undefined) return loop.formula
  if (loop.way === 'round') return 'from + 360 * u'
  if (loop.way === 'back') return 'from - 360 * u'
  const along = loop.way === 'again' ? 'u' : 'ease(1 - abs(2 * u - 1))'
  return byFactors(loop.key, spec) ? `from * (${loop.to} / from) ^ ${along}` : `mix(from, ${loop.to}, ${along})`
}

/** The other end a swing starts with */
export function firstEnd (spec: SimulationSettingSpec, value: number) {
  const { min, max, step, curve = 1 } = spec
  const here = shareOf(value, min, max, curve)
  if (Math.abs(here - shareOf(spec.default, min, max, curve)) > NEAR_SHARE) return spec.default
  const there = valueAtShare(here + (here <= 0.5 ? SWING_SHARE : -SWING_SHARE), min, max, curve)
  return curve === 'log' ? there : Math.min(max, Math.max(min, Number((min + Math.round((there - min) / step) * step).toFixed(6))))
}
