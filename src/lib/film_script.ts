// A film written as a script: JavaScript that plays the film forward. A call puts something at the current
// second and the calls that take time move that second on, so no second is written by hand, a part of a
// film can be a function, and the film is as long as what was played. writeFilm runs a script and returns
// the film (film.ts) it wrote: the JSON stays the one thing the renderer plays, and everything a script can
// say is something that JSON can hold. The words of the language are SCRIPT_WORDS, told in SCRIPT_GUIDE.
import { COLORS, FILMED_KEYS, SETTING_KEYS, SHAPES, SLIDERS, SYSTEMS, TEXTS, asChoice, asShape, asSystem, asText, clamp, fail, refuseCursor, unknownKey, type Patch } from './agent_values'
import { EASES, MAX_DURATION, MAX_SPEED, MIN_DURATION, MIN_FPS, TRACK_SWITCHES, frameTrack, planFilm, startingSetting, trackValue } from './film'
import { FILM_EVENTS, findEvents, readEvent, type FilmEvent } from './film_events'
import { PULSAR_KEYS, readPulsar, type PulsarObserver } from './film_pulsar'
import { LOOP_SECONDS, isCircle, loopSpec, onSlider, roundKeys } from './knob_loops'
import { readFormula, type Formula } from './loop_formula'
import { createRandom, nextRandom } from './random'
import { note, type PlanNote } from './plan_notes'

export const SCRIPT_WORDS = [
  'film', 'shot', 'wait', 'now', 'mark', 'at', 'meanwhile', 'together', 'set', 'to', 'drive', 'slow',
  'blast', 'ringdown', 'title', 'caption', 'draw', 'random', 'pick', 'spring', 'input',
  'breathe', 'powers', 'speak', 'pulsar', 'secondCamera', 'loop'
] as const

// Keys a moving value gets for each second when its path is a function: the rate the scene is stepped at
const BAKE_RATE = 60
// Keys a caption's own number gets for each second when it follows a function: a written number changes
// no faster than it can be read
const VALUE_RATE = 30
// Calls a script may make before it is taken for one that never ends: an hour's film that sets a value
// every second in a few places stays well inside it
const MAX_CALLS = 1_000_000
// How many seconds past the one it asks at a script's event is looked for: the time a script may take holds it, an event
// that never comes costing a run this long
const EVENT_AHEAD = 600
const HEAD_KEYS = ['duration', 'fps', 'size', 'width', 'height', 'scale', 'fitScreen', 'seed', 'preset', 'settings', 'warmup',
  'settle', 'calm']
// A film whose end runs into its start, as the JSON's "loop"
HEAD_KEYS.push('loop')
// How its subtitles look, and the platforms it is made for, as the JSON's
HEAD_KEYS.push('subtitles', 'platforms')
// The mark a clip sets where a line of the narration starts (say() in the clips' kits, read by voice.mjs)
const SAY_MARK = 'say:'
// What title(), blast() and ringdown() take beside their seconds
const TITLE_KEYS = ['entrance', 'exit', 'in', 'out']
const BLAST_KEYS = ['star', 'pace']
const RINGDOWN_KEYS = ['pace']
// Where pulsar() may be told its observer stands
const PULSAR_AT = ['at', 'round', 'away']
const BACKGROUND = ['backgroundR', 'backgroundG', 'backgroundB']
// The four parts of a breath, in the order it takes them
const BREATH_PARTS = ['in', 'hold', 'out', 'rest']
const VALUE_KEYS = ['speed', 'fade', ...new Set([...Object.keys(SLIDERS), ...FILMED_KEYS])]

type Shape = (share: number) => number
type Path = (seconds: number, share: number) => number
type Block = () => void

interface KeyKind {
  // A number moves any way; a colour moves with the film's own eases; a switch flips, and a shape, a list of
  // bodies, a choice and words switch; the rest is set once
  kind: 'number' | 'color' | 'switch' | 'once' | 'shape' | 'system' | 'choice' | 'text'
  home: 'settings' | 'speed' | 'fade'
  min: number
  max: number
}

// One thing a script did to a value, at a second of the film
interface Op {
  at: number
  line: number
  seconds: number
  value?: unknown
  ease?: string | Shape
  path?: Path
  // A breath: the value swings between two ends from this second to the film's end
  breath?: Breath
  // A round of a function's, played over and over: so many times, or to the film's end
  loop?: Round
  // A clock that runs to the film's end, at this many of its seconds a second: its length is known last
  untilEnd?: number
}

// The two ends a breath swings between and the seconds of its four parts: in (to the second end), held,
// out (back to the first) and at rest
interface Breath {
  low: unknown
  high: unknown
  in: number
  hold: number
  out: number
  rest: number
}

interface Round {
  // The value at a share of the round, from where it stood as the loop began
  valueAt: Formula
  seconds: number
  times?: number
}

const isObject = (value: unknown): value is Patch => typeof value === 'object' && value !== null && !Array.isArray(value)
const tidy = (value: number) => Math.round(value * 1e4) / 1e4
const fine = (value: number) => Math.round(value * 1e6) / 1e6

function filmKindOf (key: string): KeyKind {
  if (key === 'speed') return { kind: 'number', home: 'speed', min: 0, max: MAX_SPEED }
  if (key === 'fade') return { kind: 'number', home: 'fade', min: 0, max: 1 }
  const slider = SLIDERS[key]
  if (slider) return { kind: slider.options ? 'choice' : 'number', home: 'settings', min: slider.min, max: slider.max }
  if (TRACK_SWITCHES.includes(key)) return { kind: 'switch', home: 'settings', min: 0, max: 1 }
  if (BACKGROUND.includes(key)) return { kind: 'number', home: 'settings', min: 0, max: 255 }
  if (key in COLORS) return { kind: 'color', home: 'settings', min: 0, max: 0xffffff }
  if (key in SHAPES) return { kind: 'shape', home: 'settings', min: 0, max: 0 }
  if (key in SYSTEMS) return { kind: 'system', home: 'settings', min: 0, max: 0 }
  if (key in TEXTS) return { kind: 'text', home: 'settings', min: 0, max: 0 }
  refuseCursor(key)
  if (SETTING_KEYS.includes(key)) return { kind: 'once', home: 'settings', min: 0, max: 0 }
  return unknownKey(key, VALUE_KEYS)
}

/**
 * A spring's way from 0 to 1 over a share of time: it runs past 1 and settles. `damping` is 0.1 (rings for
 * long) to 1 (no overshoot).
 */
export function spring (share: number, damping = 0.55) {
  const zeta = clamp(damping, 0.1, 1)
  const u = clamp(share, 0, 1)
  if (u >= 1) return 1
  // Within a hundredth of the end when the share reaches 1
  const omega = 4.6 / zeta
  const decay = Math.exp(-zeta * omega * u)
  if (zeta >= 1) return 1 - decay * (1 + omega * u)
  const ring = omega * Math.sqrt(1 - zeta * zeta)
  return 1 - decay * (Math.cos(ring * u) + zeta * omega / ring * Math.sin(ring * u))
}

// The name a script's lines are reported under, and the line its first line is reported as
const SCRIPT_NAME = 'space-film-script.js'
const SCRIPT_FRAME = /space-film-script\.js:(\d+)/
let firstLine = 0

function rawLine (stack: string | undefined) {
  const found = SCRIPT_FRAME.exec(stack ?? '')
  return found ? Number(found[1]) : 0
}

// The script's line that led to this stack; 0 when the stack does not pass through the script
const lineOf = (stack: string | undefined) => {
  const raw = rawLine(stack)
  return raw > 0 ? raw - firstLine + 1 : 0
}

// How a function made from text numbers its lines differs between engines, so it is asked once
function findFirstLine () {
  if (firstLine > 0) return
  // new Function: a script is text by nature; this one is the engine's own line count
  const probe = new Function('seen', `seen(new Error().stack)\n//# sourceURL=${SCRIPT_NAME}`) as (seen: (stack?: string) => void) => void
  probe(stack => { firstLine = rawLine(stack) })
  if (firstLine === 0) firstLine = 1
}

// The keys a value's operations come to, in the order of the film. `start` is the value before the first;
// `first` comes back as the value at second 0, which the script may have set
function writeKeys (key: string, kind: KeyKind, ops: Op[], start: unknown, notes: PlanNote[]) {
  const keys: unknown[][] = []
  let value = start
  let first = start
  let changed = false
  let last = -1
  let busyUntil = 0
  let busyLine = 0
  let every: number | undefined
  // A key holding the present value at this second, so what follows starts from here and not from the last key
  const anchor = (time: number) => {
    if (keys.length > 0 && last >= time) return
    keys.push([time, value])
    last = time
  }
  const push = (time: number, next: unknown, ease: string) => {
    keys.push(ease === 'ease' ? [time, next] : [time, next, ease])
    last = time
    value = next
  }
  const held = (next: number, op: Op, state: { told: boolean }) => {
    if (!Number.isFinite(next)) fail(`line ${op.line}: ${key} came out as ${String(next)}, which is not a number`)
    const kept = clamp(next, kind.min, kind.max)
    if (kept !== next && !state.told) {
      state.told = true
      notes.push(note('script', key, `line ${op.line}: ${key} runs outside ${kind.min}..${kind.max} on its way and is held at the edge`))
    }
    return fine(kept)
  }

  for (const op of [...ops].sort((a, b) => a.at - b.at)) {
    if (every !== undefined) {
      fail(`line ${op.line}: ${key} goes round and round from ${busyUntil} s to the film's end (line ${busyLine}); a breath, or a loop with no count of rounds, is a value's last move, so write this one before it`)
    }
    if (op.at < busyUntil - 1e-6) {
      fail(`line ${op.line}: ${key} is still moving until ${busyUntil} s (line ${busyLine}); two moves of one value cannot overlap, start this one at that second or later`)
    }
    const state = { told: false }
    if (op.breath) {
      // One round from where the value stands; when it does not stand at the first end, the first round is a
      // lead-in from there and a second, from the first end, is the round that repeats
      const breath = op.breath
      const number = kind.kind === 'number'
      const end = (target: unknown) => number ? held(target as number, op, state) : target
      const low = end(breath.low)
      const high = end(breath.high)
      const same = number ? value === low : String(value).toLowerCase() === String(low).toLowerCase()
      anchor(op.at)
      const parts: [number, unknown, string][] = [[breath.in, high, 'ease'], [breath.hold, high, 'linear'], [breath.out, low, 'ease'], [breath.rest, low, 'linear']]
      let offset = 0
      let roundStarts = op.at
      for (let round = 0; round < (same ? 1 : 2); round++) {
        roundStarts = tidy(op.at + offset)
        for (const [seconds, target, ease] of parts) {
          if (seconds <= 0) continue
          offset += seconds
          push(tidy(op.at + offset), target, ease)
        }
      }
      every = fine(last - roundStarts)
      busyUntil = op.at
      busyLine = op.line
      continue
    }
    if (op.loop) {
      const { valueAt, seconds, times } = op.loop
      const from = value as number
      const spec = loopSpec(key) ?? undefined
      const at = (share: number) => {
        const next = valueAt(share, from)
        // An angle goes on over its seam; any other value is held at its ends, and the script told
        return spec && isCircle(spec) && Number.isFinite(next) ? onSlider(next, spec, from) : held(next, op, state)
      }
      const round = roundKeys(at, seconds, spec)
      const begins = fine(round[0][1])
      if (keys.length === 0 && op.at === 0) {
        changed = true
        value = first = begins
        anchor(0)
      } else {
        anchor(op.at)
        if (begins !== value) push(op.at, begins, 'hold')
      }
      // Said of a loop alone: its first value and its last come out of arithmetic, where no one reads them off
      const away = (one: unknown, other: number) => Math.abs((one as number) - other) > 1e-3 * Math.max(1, Math.abs(other))
      if (away(from, begins) && op.at > 0) notes.push(note('script', key, `line ${op.line}: ${key} stands at ${tidy(from)} and its loop starts at ${tidy(begins)}: it leaps there at ${op.at} s; write a formula that is "from" at u = 0, or bring the value there first with to()`))
      const ends = fine(round[round.length - 1][1])
      if (times !== undefined && times > 1 && away(ends, begins)) notes.push(note('script', key, `line ${op.line}: ${key}'s round ends at ${tidy(ends)} and starts at ${tidy(begins)}: it leaps once a round`))
      for (let turn = 0; turn < (times ?? 1); turn++) {
        // A round that ends elsewhere than it starts leaps there, at one second
        if (turn > 0 && begins !== value) push(fine(op.at + turn * seconds), begins, 'hold')
        for (let index = 1; index < round.length; index++) push(fine(op.at + turn * seconds + round[index][0]), fine(round[index][1]), 'linear')
      }
      if (times === undefined) every = seconds
      busyUntil = times === undefined ? op.at : tidy(op.at + times * seconds)
      busyLine = op.line
      continue
    }
    if (op.path) {
      const begins = held(op.path(0, 0), op, state)
      if (keys.length === 0 && op.at === 0) {
        changed = true
        value = first = begins
        anchor(0)
      } else {
        anchor(op.at)
        if (begins !== value) push(op.at, begins, 'hold')
      }
      const count = Math.max(1, Math.ceil(op.seconds * BAKE_RATE - 1e-9))
      for (let step = 1; step <= count; step++) {
        const share = step / count
        push(tidy(op.at + op.seconds * share), held(op.path(op.seconds * share, share), op, state), 'linear')
      }
    } else if (op.seconds === 0) {
      if (keys.length === 0 && op.at === 0) {
        changed = true
        value = first = op.value
      } else {
        anchor(0)
        push(op.at, op.value, 'hold')
      }
    } else if (typeof op.ease === 'string' && op.ease !== 'spring') {
      anchor(op.at)
      push(tidy(op.at + op.seconds), op.value, op.ease)
    } else {
      anchor(op.at)
      const shape = typeof op.ease === 'function' ? op.ease : spring
      const from = value as number
      const target = op.value as number
      const count = Math.max(1, Math.ceil(op.seconds * BAKE_RATE - 1e-9))
      for (let step = 1; step < count; step++) {
        const share = step / count
        push(tidy(op.at + op.seconds * share), held(from + (target - from) * shape(share), op, state), 'linear')
      }
      push(tidy(op.at + op.seconds), target, 'linear')
    }
    busyUntil = tidy(op.at + op.seconds)
    busyLine = op.line
  }
  return { keys, changed, first, every }
}

// A value's keys as a film takes them: a list, or a list that repeats
const keysOf = (written: { keys: unknown[][], every?: number }) => written.every === undefined ? written.keys : { keys: written.keys, every: written.every }

// Runs a script and gathers what it played: the head, every value's moves, the captions,
// shots and marks, and the film's length. writeFilm makes the film of them
function playScript (source: unknown, input: unknown) {
  if (typeof source !== 'string' || source.trim() === '') fail('A film script is JavaScript text. See film.guide()')
  findFirstLine()

  let time = 0
  let end = 0
  let calls = 0
  let started = false
  let head: Patch = {}
  const ops = new Map<string, Op[]>()
  const captions: Patch[] = []
  const graphics: Patch[] = []
  let inset: Patch | null = null
  const shots: Patch[] = []
  const speech: Patch[] = []
  const marks: Record<string, number> = {}
  // The events the script asked the seconds of, which its film is held to
  const events: Patch[] = []
  const notes: PlanNote[] = []
  // Captions waiting for the shot they are in to end; the first list waits for the film's end
  const open: Patch[][] = [[]]
  let random: ReturnType<typeof createRandom> | null = null

  const here = () => lineOf(new Error().stack)
  const begin = () => {
    started = true
    if (++calls > MAX_CALLS) fail(`The script made more than ${MAX_CALLS} calls and was stopped; a loop in it does not end`)
  }
  const span = (what: string, value: unknown) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) fail(`${what} takes seconds, 0 or more`)
    return value
  }
  const move = (seconds: number) => {
    time = tidy(time + seconds)
    if (time > MAX_DURATION) fail(`The film runs past ${MAX_DURATION} s, the longest a film can be`)
    end = Math.max(end, time)
  }
  const block = (what: string, value: unknown): Block => {
    if (typeof value !== 'function') fail(`${what} takes a function with what is played: () => { ... }`)
    return value as Block
  }
  const branch = (second: number, play: Block) => {
    const kept = time
    time = tidy(second)
    play()
    const reached = time
    time = kept
    return reached
  }
  // The last second pulsar() has read the star's turn up to, and the line that asked
  let pulsarRead = -1
  let pulsarLine = 0
  let pulsarOps = 0
  const record = (key: string, op: Op) => {
    if ((PULSAR_KEYS as readonly string[]).includes(key)) {
      pulsarOps++
      if (op.at < pulsarRead) {
        fail(`line ${op.line}: ${key} changes at ${op.at} s, but line ${pulsarLine} asked pulsar() up to ${tidy(pulsarRead)} s before it was written; write the star's turn and the camera's moves first`)
      }
    }
    const list = ops.get(key)
    if (list) list.push(op)
    else ops.set(key, [op])
  }
  const values = (what: string, source: unknown) => {
    if (!isObject(source) || Object.keys(source).length === 0) fail(`${what} takes an object of values: { cameraZoom: 3 }`)
    return Object.entries(source)
  }
  const known = (what: string, source: Patch, keys: readonly string[]) => {
    for (const key of Object.keys(source)) {
      if (!keys.includes(key)) unknownKey(`${what}: ${key}`, keys)
    }
  }
  const generator = () => {
    random ??= createRandom(head.seed === undefined ? 1 : Math.round(Number(head.seed)))
    return random
  }
  const words = {
    powers (options: unknown) {
      begin()
      if (head.powers !== undefined) fail('powers() is called once: one journey through the powers of ten a film')
      if (!isObject(options)) fail('powers() takes an object: { keys: [[seconds, log10 of metres], ...], at, bodies, ruler, flows }, as "powers" in the JSON')
      head = { ...head, powers: options }
      return scaleOf(head)
    },

    film (options: unknown) {
      if (started) fail('film() comes first, before anything is played, and once')
      if (!isObject(options)) fail('film() takes an object: { size, fps, seed, preset, settings }')
      known('film()', options, HEAD_KEYS)
      head = { ...options }
      started = true
    },

    shot (name: unknown, play: unknown) {
      begin()
      if (typeof name !== 'string' || name.trim() === '') fail('shot() takes a name and a function: shot("approach", () => { ... })')
      const run = block(`shot("${name}")`, play)
      const from = time
      open.push([])
      run()
      const waiting = open.pop() ?? []
      if (time <= from) fail(`shot("${name}") has no length: play or wait inside it`)
      for (const caption of waiting) caption.to = time
      shots.push({ name: name.trim(), from, to: time })
      marks[name.trim()] = from
    },

    wait (seconds: unknown, after?: unknown) {
      begin()
      if (typeof seconds === 'number' || seconds === undefined) {
        move(span('wait()', seconds))
        return
      }
      // On to an event of the scene
      const { event, at } = eventAt('wait()', seconds, after)
      if (at < time) fail(`wait(): ${event} comes at ${at} s, and the film has played to ${time} s already; ask for it before that, or play beside it with at()`)
      move(at - time)
    },

    now: () => time,

    mark (name: unknown) {
      begin()
      if (typeof name !== 'string' || name.trim() === '') fail('mark() takes a name for this second')
      marks[name.trim()] = time
      // A line of the narration starts here: what the voice said in it, word by word, when the caller gave it
      if (name.trim().startsWith(SAY_MARK)) heardLine(name.trim().slice(SAY_MARK.length))
      return time
    },

    speak (text: unknown, seconds: unknown, said?: unknown) {
      begin()
      if (typeof text !== 'string' || text.trim() === '') fail('speak() takes the words said and the seconds they take, and when each word is said if that is known: speak("Look closer", 1.4, [0, 0.6])')
      const length = span('speak()', seconds)
      if (length === 0) fail('speak() takes the seconds the line is said over, more than 0')
      const line: Patch = { text, from: time, to: tidy(time + length) }
      if (said !== undefined) line.words = said
      speech.push(line)
      end = Math.max(end, line.to as number)
      return length
    },

    // A second, a second the script marked, or one that hangs on an event of the scene: what is played there, or with
    // nothing to play the second itself
    at (when: unknown, after?: unknown, play?: unknown) {
      begin()
      if (typeof after === 'function') [after, play] = [undefined, after]
      const marked = typeof when === 'string' && after === undefined && when in marks
      if (typeof when === 'string' && !marked && !(when in FILM_EVENTS)) {
        fail(`at(): no second is marked "${when}" yet, and no event is named so. Marked: ${Object.keys(marks).join(', ') || 'none'}; the events: ${Object.keys(FILM_EVENTS).join(', ')}`)
      }
      if (typeof when === 'number' && after !== undefined) fail('at() takes a second and what is played there; the seconds after are an event\'s: at("merger", 0.5, () => { ... })')
      const second = marked ? marks[when] : typeof when === 'number' ? span('at()', when) : eventAt('at()', when, after).at
      return play === undefined ? second : branch(second, block('at()', play))
    },

    meanwhile (play: unknown) {
      begin()
      return branch(time, block('meanwhile()', play))
    },

    together (...plays: unknown[]) {
      begin()
      if (plays.length === 0) fail('together() takes functions that start at the same second')
      const start = time
      let latest = start
      plays.forEach(play => { latest = Math.max(latest, branch(start, block('together()', play))) })
      time = latest
    },

    set (source: unknown) {
      begin()
      const line = here()
      for (const [key, value] of values('set()', source)) {
        const kind = filmKindOf(key)
        if (kind.kind === 'once' && time > 0) fail(`${key} is set once, at second 0: it cannot change along a film`)
        if (kind.kind === 'number' && (typeof value !== 'number' || !Number.isFinite(value))) fail(`${key} takes a number`)
        if (kind.kind === 'switch' && typeof value !== 'boolean') fail(`${key} takes true or false`)
        if (kind.kind === 'shape') asShape(key, value)
        if (kind.kind === 'text') asText(key, value)
        // A choice is written by its option's name, or its place in the list; a list of bodies as its one text
        const written = kind.kind === 'choice' ? asChoice(key, value, SLIDERS[key].options ?? []) : kind.kind === 'system' ? asSystem(key, value) : value
        record(key, { at: time, line, seconds: 0, value: written })
      }
    },

    to (source: unknown, seconds: unknown, ease: unknown = 'ease') {
      begin()
      const line = here()
      const length = span('to()', seconds)
      const named = typeof ease === 'string'
      if (named ? ease !== 'spring' && !(EASES as readonly string[]).includes(ease) : typeof ease !== 'function') {
        fail(`to(): the third word is how the value arrives: ${EASES.join(', ')}, spring, or a function of the share of the way (0 to 1)`)
      }
      for (const [key, value] of values('to()', source)) {
        const kind = filmKindOf(key)
        if (kind.kind === 'switch') fail(`${key} is a switch: it flips at once, with set()`)
        if (kind.kind === 'shape') fail(`${key} is a shape: it switches at once, with set(); to() shapeMorph carries the particles between shapeA and shapeB`)
        if (kind.kind === 'choice' || kind.kind === 'text') fail(`${key} switches at once, with set()`)
        if (kind.kind === 'system' && !(named && ease !== 'spring')) fail(`${key} is a list of bodies: it moves with ${EASES.join(', ')}`)
        if (kind.kind === 'once') fail(`${key} cannot move along a film: it is set once, with set() at second 0`)
        if (kind.kind === 'number' && (typeof value !== 'number' || !Number.isFinite(value))) fail(`${key} takes a number`)
        if (kind.kind === 'color' && !(named && ease !== 'spring')) fail(`${key} is a colour: it moves with ${EASES.join(', ')}`)
        record(key, { at: time, line, seconds: length, value: kind.kind === 'system' ? asSystem(key, value) : value, ease: ease as string | Shape })
      }
      move(length)
    },

    drive (source: unknown, seconds: unknown) {
      begin()
      const line = here()
      const length = span('drive()', seconds)
      if (length === 0) fail('drive() takes the seconds its functions are followed for')
      for (const [key, path] of values('drive()', source)) {
        const kind = filmKindOf(key)
        if (kind.kind !== 'number') fail(`${key} cannot follow a function: only a number can`)
        if (typeof path !== 'function') fail(`drive(): ${key} takes a function of the seconds since it began: s => 0.5 + 0.2 * Math.sin(s)`)
        record(key, { at: time, line, seconds: length, path: path as Path })
      }
      move(length)
    },

    breathe (source: unknown, parts: unknown) {
      begin()
      const line = here()
      if (!isObject(parts)) fail('breathe() takes the values and the seconds of a breath: breathe({ particleSize: [1, 1.8] }, { in: 4, hold: 7, out: 8, rest: 0 })')
      known('breathe()', parts, BREATH_PARTS)
      const seconds = (part: string, least: number) => {
        const value = parts[part] ?? 0
        if (typeof value !== 'number' || !Number.isFinite(value) || value < least) fail(`breathe(): ${part} takes seconds, ${least > 0 ? 'more than 0' : '0 or more'}`)
        return value
      }
      const breath = { in: seconds('in', 1e-3), hold: seconds('hold', 0), out: seconds('out', 1e-3), rest: seconds('rest', 0) }
      for (const [key, ends] of values('breathe()', source)) {
        const kind = filmKindOf(key)
        if (kind.kind === 'switch') fail(`${key} is a switch: it flips, and cannot breathe`)
        if (kind.kind === 'shape') fail(`${key} is a shape: it switches with set(), and cannot breathe; breathe shapeMorph`)
        if (kind.kind === 'choice' || kind.kind === 'text' || kind.kind === 'system') fail(`${key} switches with set(), and cannot breathe`)
        if (kind.kind === 'once') fail(`${key} cannot move along a film: it is set once, with set() at second 0`)
        if (!Array.isArray(ends) || ends.length !== 2) fail(`breathe(): ${key} takes its two ends, [out, in]: ${kind.kind === 'color' ? '["#203040", "#ffd27a"]' : '[1, 1.8]'}`)
        for (const one of ends) {
          if (kind.kind === 'number' && (typeof one !== 'number' || !Number.isFinite(one))) fail(`breathe(): ${key} takes two numbers`)
          if (kind.kind === 'color' && (typeof one !== 'string' || !/^#[0-9a-f]{6}$/i.test(one))) fail(`breathe(): ${key} is a colour and takes two '#rrggbb'`)
        }
        record(key, { at: time, line, seconds: 0, breath: { low: ends[0], high: ends[1], ...breath } })
      }
      end = Math.max(end, time)
      return breath.in + breath.hold + breath.out + breath.rest
    },

    loop (source: unknown, seconds: unknown, rounds?: unknown) {
      begin()
      const line = here()
      const length = span('loop()', seconds)
      if (length < LOOP_SECONDS.min) fail(`loop() takes the seconds of one round, ${LOOP_SECONDS.min} or more: loop({ cameraRoll: 'from + 30 * sin(turn)' }, 8)`)
      if (rounds !== undefined && !(Number.isInteger(rounds) && (rounds as number) > 0)) fail('loop(): the third word is how many rounds it goes, a whole number; leave it out for a loop to the film\'s end')
      const times = rounds as number | undefined
      const whole = length * (times ?? 1)
      if (times !== undefined && time + whole > MAX_DURATION) fail(`loop(): ${times} rounds of ${length} s run past ${MAX_DURATION} s, the longest a film can be`)
      for (const [key, way] of values('loop()', source)) {
        if (filmKindOf(key).kind !== 'number') fail(`${key} cannot go round in a loop: only a number can`)
        let valueAt: Formula
        if (typeof way === 'function') valueAt = way as Formula
        else if (typeof way === 'string') {
          try {
            valueAt = readFormula(way)
          } catch (error) {
            fail(`loop(): the formula of ${key}: ${error instanceof Error ? error.message : String(error)}`)
          }
        } else fail(`loop(): ${key} takes a formula, 'from + 30 * sin(turn)', or a function of the share of the round and of the value it starts from: (u, from) => from + 360 * u`)
        record(key, { at: time, line, seconds: times === undefined ? 0 : whole, loop: { valueAt, seconds: length, times } })
      }
      end = Math.max(end, times === undefined ? time : tidy(time + whole))
      return whole
    },

    slow (rate: unknown, play: unknown, ramp: unknown = 0.5) {
      begin()
      const line = here()
      if (typeof rate !== 'number' || !(rate >= 0 && rate <= MAX_SPEED)) fail(`slow() takes the pace of the scene's time, 0 (a still frame) to ${MAX_SPEED}; 1 is real time`)
      const run = block('slow()', play)
      const from = time
      run()
      if (time <= from) fail('slow() takes a function that plays or waits: the pace is changed for as long as it lasts')
      const edge = Math.min(span('slow()', ramp), (time - from) / 2)
      record('speed', { at: from, line, seconds: edge, value: rate, ease: 'ease' })
      record('speed', { at: tidy(time - edge), line, seconds: edge, value: 1, ease: 'ease' })
    },

    // A clock of the scene run from this second: the Blast Clock, or the Ringdown Clock
    blast (seconds: unknown, options: unknown = {}) {
      begin()
      const line = here()
      // With no seconds the clock runs to the film's end, and the options may come first
      if (isObject(seconds)) [seconds, options] = [undefined, seconds]
      const length = seconds === undefined ? null : span('blast()', seconds)
      if (length === 0) fail('blast() takes the seconds the Blast Clock runs for, or none to run it to the film\'s end: blast(30)')
      if (!isObject(options)) fail('blast() takes its options as an object: { star, pace }')
      known('blast()', options, BLAST_KEYS)
      const star = options.star === undefined ? 0 : span('blast(): star', options.star)
      // The star brightens first, and is gone the moment it explodes
      const from = tidy(time + star)
      if (star > 0) {
        record('star', { at: time, line, seconds: 0, value: 0 })
        record('star', { at: time, line, seconds: star, value: 1, ease: 'linear' })
        record('star', { at: from, line, seconds: 0, value: 0 })
      }
      runClock('blast', 'blast()', from, length, options.pace, line)
      return { start: from, end: length === null ? null : tidy(from + length) }
    },

    ringdown (seconds: unknown, options: unknown = {}) {
      begin()
      const line = here()
      if (isObject(seconds)) [seconds, options] = [undefined, seconds]
      const length = seconds === undefined ? null : span('ringdown()', seconds)
      if (length === 0) fail('ringdown() takes the seconds the Ringdown Clock runs for, or none to run it to the film\'s end: ringdown(10)')
      if (!isObject(options)) fail('ringdown() takes its options as an object: { pace }')
      known('ringdown()', options, RINGDOWN_KEYS)
      runClock('ringing', 'ringdown()', time, length, options.pace, line)
      return { start: time, end: length === null ? null : tidy(time + length) }
    },

    title (text: unknown, seconds: unknown, options: unknown = {}) {
      begin()
      const line = here()
      if (typeof text !== 'string' || text.trim() === '') fail('title() takes the words and their seconds: title("ACT TWO", 3)')
      const length = span('title()', seconds)
      if (length === 0) fail('title() takes the seconds the title is there for: title("ACT TWO", 3)')
      if (!isObject(options)) fail('title() takes its options as an object: { entrance, exit, in, out }')
      known('title()', options, TITLE_KEYS)
      // A card unless told otherwise: it fades in where it stands, stays and fades out, all within its seconds
      const edge = Math.min(1, length / 3)
      const arrives = options.in === undefined ? edge : Math.min(span('title(): in', options.in), length)
      const leaves = options.out === undefined ? Math.min(edge, length - arrives) : Math.min(span('title(): out', options.out), length - arrives)
      const until = tidy(time + length)
      record('titleEntrance', { at: time, line, seconds: 0, value: asChoice('title(): entrance', options.entrance ?? 'Fades in', SLIDERS.titleEntrance.options ?? []) })
      record('titleExit', { at: time, line, seconds: 0, value: asChoice('title(): exit', options.exit ?? 'Fades out', SLIDERS.titleExit.options ?? []) })
      record('titleText', { at: time, line, seconds: 0, value: asText('titleText', text) })
      record('titleLeave', { at: time, line, seconds: 0, value: 0 })
      record('title', { at: time, line, seconds: 0, value: 0 })
      record('title', { at: time, line, seconds: arrives, value: 1, ease: 'linear' })
      record('titleLeave', { at: tidy(until - leaves), line, seconds: leaves, value: 1, ease: 'linear' })
      // Gone, it is no title: the next one arrives from nothing
      record('title', { at: until, line, seconds: 0, value: 0 })
      end = Math.max(end, until)
      return { start: time, end: until }
    },

    caption (text: unknown, second?: unknown, third?: unknown) {
      begin()
      if (typeof text !== 'string' || text.trim() === '') fail('caption() takes the words to show')
      const options = isObject(second) ? second : third ?? {}
      if (!isObject(options)) fail('caption() takes its options as an object: { at, angle, size, color, font, fade }')
      const caption: Patch = { ...options, text, from: time }
      captions.push(caption)
      if (typeof second === 'number') {
        caption.to = tidy(time + span('caption()', second))
        end = Math.max(end, caption.to as number)
      } else if (typeof second === 'function') {
        (second as Block)()
        caption.to = time
      } else {
        open[open.length - 1].push(caption)
      }
    },

    draw (shape: unknown, second?: unknown) {
      begin()
      if (!isObject(shape) || typeof shape.kind !== 'string') {
        fail('draw() takes a shape as "graphics" takes it: draw({ kind: "circle", center: { hole: [0, 0] }, radius: 3 }, 4)')
      }
      const graphic: Patch = { ...shape, from: time }
      graphics.push(graphic)
      if (typeof second === 'number') {
        graphic.to = tidy(time + span('draw()', second))
        end = Math.max(end, graphic.to as number)
      } else if (typeof second === 'function') {
        (second as Block)()
        graphic.to = time
      } else if (second !== undefined) {
        fail('draw() takes the shape and then its seconds, or a function it lasts as long as')
      } else {
        // As a caption: for as long as the shot it is in
        open[open.length - 1].push(graphic)
      }
    },

    secondCamera (window: unknown, second?: unknown) {
      begin()
      if (inset !== null) fail('secondCamera() is called once: a film has one second camera; its "tracks" move it')
      if (!isObject(window)) fail('secondCamera() takes a window as "inset" takes it: secondCamera({ at: [0.8, 0.2], size: 0.34, settings: { cameraPitch: 90 } }, 6)')
      inset = { ...window, from: time }
      if (typeof second === 'number') {
        inset.to = tidy(time + span('secondCamera()', second))
        end = Math.max(end, inset.to as number)
      } else if (typeof second === 'function') {
        (second as Block)()
        inset.to = time
      } else if (second !== undefined) fail('secondCamera() takes the window and then its seconds, or a function it lasts as long as')
    },

    random (first?: unknown, second?: unknown) {
      begin()
      const share = nextRandom(generator())
      if (first === undefined) return share
      const low = second === undefined ? 0 : Number(first)
      const high = Number(second === undefined ? first : second)
      return low + (high - low) * share
    },

    pick (list: unknown) {
      begin()
      if (!Array.isArray(list) || list.length === 0) fail('pick() takes a list to choose from')
      return list[Math.floor(nextRandom(generator()) * list.length)] as unknown
    },

    pulsar (options: unknown = {}) {
      begin()
      const line = here()
      if (!isObject(options)) fail('pulsar() takes who hears it: { at: [right, up, toward] } in the hole\'s radii, { round, away }, or nothing for the camera')
      known('pulsar()', options, PULSAR_AT)
      const { at, round, away } = options
      let observer: PulsarObserver = { at: 'camera' }
      if (round !== undefined || away !== undefined) {
        if (at !== undefined) fail('pulsar() takes one observer: at, or round and away')
        if (typeof away !== 'number' || !(away > 0) || (round !== undefined && typeof round !== 'number')) fail('pulsar(): round takes degrees about the star\'s axis from the scene\'s right, and away how far out it stands, in the hole\'s radii')
        observer = { round: round ?? 0, away }
      } else if (at !== undefined && at !== 'camera') {
        if (!Array.isArray(at) || at.length < 2 || at.length > 3 || at.some(one => typeof one !== 'number' || !Number.isFinite(one))) {
          fail('pulsar(): at takes "camera" or a place round the star in the hole\'s radii: [right, up, toward the camera]')
        }
        observer = { at: [at[0], at[1], at[2] ?? 0] as [number, number, number] }
      }
      // The film as far as it is written, planned again when the star or the camera was moved since
      let plan: ReturnType<typeof planFilm> | null = null
      let planned = -1
      const reading = readPulsar(() => {
        if (!plan || planned !== pulsarOps) {
          planned = pulsarOps
          plan = planFilm(pulsarFilm())
        }
        return plan
      }, observer)
      const readTo = (what: string, second: unknown) => {
        if (typeof second !== 'number' || !Number.isFinite(second)) fail(`${what} takes a second of the film`)
        // Once the script has played, nothing more is written
        if (!played && second > pulsarRead) {
          pulsarRead = second
          pulsarLine = line
        }
        return second
      }
      return {
        flux: (second: unknown) => fine(reading.flux(readTo('pulsar().flux()', second))),
        passes: (from: unknown, to: unknown) => reading.passes(readTo('pulsar().passes()', from), readTo('pulsar().passes()', to)),
        place: (second: unknown = time) => reading.place(readTo('pulsar().place()', second)).map(tidy)
      }
    },

    spring,
    input: input ?? {}
  }

  // The film the script has written so far, all that moves in it, to the second `until`
  function filmSoFar (until: number): Patch {
    let last = until
    const list = [...ops].map(([key, own]) => [key, own.map(op => {
      // A clock that runs to the film's end runs on here
      const seconds = op.untilEnd === undefined ? op.seconds : tidy(Math.min(until - op.at, filmKindOf(key).max / op.untilEnd))
      last = Math.max(last, op.at + seconds)
      return op.untilEnd === undefined ? op : { ...op, seconds, value: fine(seconds * op.untilEnd) }
    })] as const)
    const bare: Patch = { ...head, subtitles: undefined, platforms: undefined, duration: clamp(tidy(last), MIN_DURATION, MAX_DURATION) }
    return { ...bare, ...writeValues(list, bare, planFilm(bare).settings, []) }
  }

  // The second an event of the scene comes at in the film written so far, `after` it
  function eventAt (what: string, source: unknown, after: unknown) {
    const asked = readEvent(what, source)
    if (after !== undefined && (typeof after !== 'number' || !Number.isFinite(after))) fail(`${what} takes the seconds after ${asked.event}, below 0 for before it`)
    const until = typeof head.duration === 'number' ? head.duration : Math.min(time + EVENT_AHEAD, MAX_DURATION)
    let found: FilmEvent
    try {
      [found] = findEvents(filmSoFar(until), [asked], film => planFilm(film))
    } catch (error) {
      return fail(`${what}: ${error instanceof Error ? error.message : String(error)}`)
    }
    const told: Patch = { event: found.event, ...(found.of.length > 0 ? { of: found.of } : {}), at: found.at }
    const before = events.find(each => each.event === told.event && JSON.stringify(each.of) === JSON.stringify(told.of))
    if (!before) events.push(told)
    else if (before.at !== told.at) fail(`${what}: ${asked.event} came at ${String(before.at)} s when it was asked for before, and what was written since moves it to ${found.at} s; write that first`)
    const at = tidy(found.at + (after ?? 0))
    if (at < 0) fail(`${what}: ${asked.event} comes at ${found.at} s, and ${-Number(after)} s before it the film has not begun`)
    return { event: asked.event, at }
  }

  // The film the script has written so far, its star's and its camera's values alone
  function pulsarFilm () {
    let last = 0
    for (const key of PULSAR_KEYS) for (const op of ops.get(key) ?? []) last = Math.max(last, op.at + op.seconds)
    const bare: Patch = { ...head, powers: undefined, subtitles: undefined, platforms: undefined, duration: clamp(Math.max(last, Number(head.loop ?? 0) * 2, 1), MIN_DURATION, MAX_DURATION) }
    return { ...bare, ...writeValues(PULSAR_KEYS.flatMap(key => ops.has(key) ? [[key, ops.get(key) as Op[]] as const] : []), bare, planFilm(bare).settings, []) }
  }

  // The words of a line of the narration as the voice said them, which voice.mjs hands a clip as
  // input.words: { line: [[word, second], ...] }, each second after the line's start, and input.lines its length
  function heardLine (name: string) {
    // The very object the script reads as input
    const given = isObject(words.input) ? words.input : {}
    const said = isObject(given.words) ? given.words[name] : undefined
    if (said === undefined) return
    const list = Array.isArray(said) ? said : []
    const read = list.filter(word => Array.isArray(word) && typeof word[0] === 'string' && typeof word[1] === 'number') as [string, number, number?][]
    if (read.length === 0 || read.length !== list.length) fail(`input.words.${name} takes [word, second] for each word of the line, as voice.mjs writes it`)
    const length = isObject(given.lines) ? given.lines[name] : undefined
    const line: Patch = {
      text: read.map(word => word[0]).join(' '),
      from: time,
      words: read.map(word => typeof word[2] === 'number' ? [word[1], word[2]] : word[1])
    }
    if (typeof length === 'number' && length > 0) line.to = tidy(time + length)
    speech.push(line)
  }

  // Runs a clock of the scene (the Blast Clock, the Ringdown Clock) from 0 at `from`, for `length` film
  // seconds at `pace` seconds of the clock a second; it stands where it ends, where its light has faded.
  // With no length it runs to the film's end, which is known once the script has played
  function runClock (key: string, what: string, from: number, length: number | null, pace: unknown, line: number) {
    const rate = pace === undefined ? 1 : pace
    if (typeof rate !== 'number' || !(rate > 0)) fail(`${what}: pace takes how fast the clock runs, more than 0; 1 is a second a second`)
    record(key, { at: from, line, seconds: 0, value: 0 })
    if (length === null) {
      record(key, { at: from, line, seconds: 0, value: 0, ease: 'linear', untilEnd: rate })
      return
    }
    record(key, { at: from, line, seconds: length, value: fine(length * rate), ease: 'linear' })
    end = Math.max(end, tidy(from + length))
  }

  let played = false
  // The same script is the same film: its chance comes from the film's seed, Math.random included
  const math = Object.create(Math) as Math
  math.random = () => nextRandom(generator())

  try {
    // new Function: a film script is text an agent wrote, and running it is the point
    const run = new Function(...SCRIPT_WORDS, 'Math', `"use strict";${source}\n//# sourceURL=${SCRIPT_NAME}`) as (...given: unknown[]) => void
    run(...SCRIPT_WORDS.map(word => words[word]), math)
    played = true
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (error instanceof SyntaxError) fail(`The script cannot be read as JavaScript: ${message}`)
    const line = lineOf(error instanceof Error ? error.stack : undefined)
    const unknown = error instanceof ReferenceError ? `. The words of a script: ${SCRIPT_WORDS.join(', ')}` : ''
    fail(`${line > 0 ? `line ${line}: ` : ''}${message}${unknown}`)
  }

  const named = head.duration
  const length = Math.max(end, time)
  if (typeof named === 'number' && length > named) {
    fail(`The script plays ${length} s, more than the duration of ${named} s it names; leave duration out of film() and the film is as long as what is played`)
  }
  const duration = typeof named === 'number' ? named : length
  if (duration < MIN_DURATION) fail('The script plays nothing: wait(), to() and drive() are what give a film its length')
  for (const caption of open[0]) caption.to = duration
  // A clock told to run to the film's end takes its length now
  for (const [key, list] of ops) {
    for (const op of list) {
      if (op.untilEnd === undefined) continue
      // No further than the clock's own range, past which nothing of it is left to show
      op.seconds = tidy(Math.min(duration - op.at, filmKindOf(key).max / op.untilEnd))
      if (!(op.seconds > 0)) fail(`line ${op.line}: a clock started where the film ends has no seconds to run; give it seconds of its own, or start it sooner`)
      op.value = fine(op.seconds * op.untilEnd)
    }
  }
  // Numbers given the short way: two ends to run between over a life, or a function of the seconds since it began
  const shortly = (values: Patch, from: number, to: number, rate: number) => {
    const life = to - from
    return Object.fromEntries(Object.entries(values).map(([key, value]) => {
      if (typeof value === 'function') {
        const path = value as Path
        const count = Math.max(1, Math.ceil(life * rate))
        const keys: unknown[][] = [[from, fine(path(0, 0))]]
        for (let step = 1; step <= count; step++) keys.push([tidy(from + life * step / count), fine(path(life * step / count, step / count)), 'linear'])
        return [key, keys]
      }
      if (Array.isArray(value) && value.length === 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
        return [key, [[from, value[0]], [from + life, value[1], 'linear']]]
      }
      return [key, value]
    }))
  }
  for (const caption of [...captions, ...graphics]) {
    // A shape moves as smoothly as the scene does; a written number changes no faster than it is read
    if (isObject(caption.values)) caption.values = shortly(caption.values, caption.from as number, caption.to as number, 'kind' in caption ? BAKE_RATE : VALUE_RATE)
  }
  const second = inset as Patch | null
  if (second && isObject(second.tracks)) second.tracks = shortly(second.tracks, second.from as number, (second.to ?? duration) as number, BAKE_RATE)

  return { head, duration, ops, captions, graphics, inset: second, shots, speech, events, marks, notes }
}

// What a script's keys lie within while it plays, before its film has an end: the longest a film can be
const UNENDED = { duration: MAX_DURATION, fps: MIN_FPS }

// The frame's size along a film as powers({ keys }) will play it, the same glide through the keys the plan
// makes of them, so a script times its words and moves by what the frame will show: its log in metres at a
// second, a length as a share of the short side then, and the first second a length is a share of it
// The frame's size in metres along the film a script is writing, as its plan will read it: the keys of its
// "powers" or its track of frameMetres, else the size its settings start at
function scaleOf (film: Patch) {
  const { min, max } = SLIDERS.frameMetres
  const notes: PlanNote[] = []
  const keys = isObject(film.powers) ? film.powers.keys : undefined
  const tracked = isObject(film.tracks) ? film.tracks.frameMetres : undefined
  const track = keys !== undefined
    ? frameTrack('powers.keys', keys, UNENDED, notes)
    : tracked !== undefined ? frameTrack('tracks.frameMetres', tracked, UNENDED, notes) : null
  const rest = Number(startingSetting(film, 'frameMetres'))
  const at = (time: number) => track ? trackValue(track, time) : clamp(Number.isFinite(rest) ? rest : 0, min, max)
  const share = (metres: number, time: number) => metres / Math.pow(10, at(time))
  // The frame stands still after its last key, so a length is a share there or never
  const last = track ? track.times[track.times.length - 1] : 0
  const when = (metres: number, size: number, after = 0) => {
    const target = Math.log10(metres / size)
    const side = (time: number) => Math.sign(at(time) - target)
    const step = 1 / 240
    let before = Math.max(after, 0)
    if (side(before) === 0) return before
    for (let time = before + step; time <= last + step; time += step) {
      if (side(time) !== side(before)) {
        let low = before
        let high = time
        for (let pass = 0; pass < 40; pass++) {
          const middle = (low + high) / 2
          if (side(middle) === side(low)) low = middle
          else high = middle
        }
        return tidy((low + high) / 2)
      }
      before = time
    }
    return null
  }
  return { L: at, share, when }
}

// The settings, the tracks, the speed and the fade the operations on `ops` come to, over a film whose own are `head`'s
// and whose settings start at `start`
function writeValues (ops: Iterable<readonly [string, Op[]]>, head: Patch, start: object, notes: PlanNote[]): Patch {
  const film: Patch = {}
  const settings: Patch = isObject(head.settings) ? { ...head.settings } : {}
  const tracks: Patch = {}
  for (const [key, list] of ops) {
    const kind = filmKindOf(key)
    const before = kind.home === 'speed' ? 1 : kind.home === 'fade' ? 0 : (start as Patch)[key]
    const written = writeKeys(key, kind, list, before, notes)
    if (kind.home === 'speed' || kind.home === 'fade') {
      if (written.keys.length > 0) film[kind.home] = keysOf(written)
      else if (written.changed) film[kind.home] = written.first
      continue
    }
    if (written.keys.length > 0) tracks[key] = keysOf(written)
    // What was set at second 0 is the film's own start, said where a film says it
    if (written.changed) settings[key] = written.first
  }
  if (Object.keys(settings).length > 0) film.settings = settings
  if (Object.keys(tracks).length > 0) film.tracks = tracks
  return film
}

/**
 * Runs a film script and returns the film it wrote, the seconds it marked and what it had to adjust.
 * `input` is what the script reads as `input`: one script, several films.
 */
export function writeFilm (source: unknown, input: unknown = {}): { film: Patch, marks: Record<string, number>, notes: PlanNote[] } {
  const { head, duration, ops, captions, graphics, inset, shots, speech, events, marks, notes } = playScript(source, input)
  // What every value is before the script touches it: the film's head, as the plan reads it
  const start = planFilm({ ...head, duration })
  const film: Patch = { ...head, duration, ...writeValues(ops, head, start.settings, notes) }
  if (captions.length > 0) film.captions = captions
  if (graphics.length > 0) film.graphics = graphics
  if (inset) film.inset = inset
  if (shots.length > 0) film.shots = shots
  if (speech.length > 0) film.speech = speech
  if (events.length > 0) film.events = events
  return { film, marks, notes }
}

export const SCRIPT_GUIDE = `A film as a script
A film can be written as JavaScript instead of JSON: a script plays the film forward. A call puts something
at the current second, and the calls that take time move that second on. So no second is written by hand,
a part of a film is a function that can be called again, and the film is as long as what was played. Give
the script as a string wherever a film is taken; film.script(source, input) returns the JSON it writes, which
is the film above. It is plain JavaScript: functions, loops, Math. The same script is the same film.

  film({ size: 'vertical', fps: 60, seed: 8, preset: 'Schwarzschild', settings: { gridSheet: 0.5 } })
                             first and once, all optional: size, width, height, scale, fitScreen, fps, seed,
                             preset, settings, warmup, settle, calm as in the JSON. No duration: the film ends where the script does
                             loop as in the JSON: a script whose end runs into its start
                             subtitles and platforms as in the JSON: how the narration's subtitles look, and
                             the vertical platforms whose interface the words keep out of
  shot('approach', () => {   a named stretch of the film. A preview shows a frame of each shot: a storyboard
    caption('The camera moves in')         a caption with no seconds lasts as long as the shot it is in
    to({ cameraZoom: 3 }, 5)               values move from where they are over 5 s, and time moves on 5 s
  })
  wait(2)                    the scene runs for 2 s
  wait('torn')               it runs on to an event of the scene ("events" above), here a star's tear;
                             wait('merger', 0.5) to half a second after it
  set({ gridSky: 0.5, ringEnabled: false })   values change at once; at second 0 they are the film's settings
  set({ starSystem: [sun, ...worlds] })       a star system is a list of bodies, each an object, so a loop can make them;
                             a later set() switches to another list, and a to() moves the light, the heat and
                             the size of one in a hole's place, where the rest of the list stays as it is
  to({ cameraZoom: 1, blackHoleX: 0.3 }, 2, 'spring')
                             the third word is how the value arrives: ${EASES.join(' | ')} | spring, or
                             a function of the share of the way, 0 to 1: u => u * u * u
  drive({ blackHoleX: s => 0.5 - 0.2 * Math.cos(s), blackHoleY: s => 0.5 + 0.2 * Math.sin(s) }, 8)
                             a value follows a function of the seconds since the call (and the share, 0 to 1,
                             as the second argument): circles, pulses, a list of numbers from input. It goes to
                             the function's first value at once, so begin at the value it has
  const round = breathe({ particleSize: [1, 1.8] }, { in: 4, hold: 7, out: 8, rest: 0 })
                             each value swings between its two ends (two numbers, or two colours) as a breath
                             goes in to the second end, is held, goes out and rests, from now to the film's
                             end: one track that repeats, worked out as the film plays. It takes no time and
                             returns the seconds of a round, so wait(10 * round) is ten breaths; hold and rest
                             0 make a plain sway. A value away from its first end breathes in from where it
                             stands for the first round. Moves of the value written before it are its lead-in;
                             a move of it after it is refused
  const lap = loop({ cameraYaw: 'from + 360 * u', cameraRoll: 'from + 25 * sin(2 * turn)', cameraPitch: (u, from) => from + 20 * Math.sin(4 * Math.PI * u) }, 12)
                             values go round and round from now to the film's end, each round 12 s: by a formula,
                             the language of the setting "loops" (its description tells it: u the share of the
                             round, turn a whole circle of it, from the value it stands at, noise() a trembling
                             hand, path() a curve through places), or by a function of u and from. An angle goes on over
                             its seam, so 360 * u is a circle and 1080 * u three in a round. A round ends where it
                             starts, or leaps. It takes no time and returns its seconds. A third word is how
                             many rounds: loop({ ... }, 12, 2) ends after them, the film is at least that long, and the
                             value moves on from there; with none it is the value's last move, as a breath is
  const scale = powers({ keys: [[0, 27.3], [8, 21], [16, 7.4], [26, -10]] })
                             the journey through the powers of ten, as "powers" takes it, once. It returns the
                             frame's size as the film will play it: scale.L(t) the log of the short side in
                             metres at second t, scale.share(R, t) R metres as a share of the short side then,
                             scale.when(R, s, after) the first second (after "after") R metres is s of it, null
                             if never, so words and moves are timed by what the frame shows
  caption('Event horizon', 4, { at: 'hole', angle: 35 })   for 4 s from now; options as in "captions"
  caption('Slow motion', () => { ... })                    for as long as what the function plays
  caption('*{#{years:1}} billion years', 8, { at: 'top', values: { years: [0, 13.8] } })
                             a number of the caption's own, the short way: two ends to run between over its
                             life, or a function of its seconds, s => 13.8 * (1 - Math.exp(-s))
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: 'einsteinRadius', dash: true }, 6)
                             a shape over the picture, as "graphics" takes it, for 6 s from now; with no
                             seconds it lasts as long as the shot it is in, with a function as long as that plays
  draw({ kind: 'line', arrow: 'end', points: [{ hole: ['r', 0] }, { hole: [1, 0] }], values: { r: [9, 4] } }, 5)
                             its own numbers the short way a caption's are: two ends, or a function of its
                             seconds, s => 4 + 2 * Math.cos(s). A plot's points are a list the script works out
  secondCamera({ at: [0.81, 0.22], size: 0.34, settings: { cameraPitch: 90 }, tracks: { cameraYaw: [0, 40] } }, 6)
                             a second camera in a window over the picture, as "inset" takes it, for 6 s from now; with
                             no seconds it stays to the film's end, with a function as long as that plays. Its tracks
                             the short way too: two ends, or a function of its seconds
  caption('это входит в мою новую реальность?', 3, { reveal: 'words', revealAt: [0, 0.3, 0.5, 0.8, 1.2, 1.6] })
                             each word (or line) arrives at its own second after the caption's start, a
                             second the voice gives: cues[line][word] less the second the caption starts at
  speak('Look closer at the ring', 2.1, [0, 0.4, 0.8, 1.1, 1.5])
                             a line of the narration said from now over 2.1 s, each word at its second
                             (spread by its letters when left out): the "speech" of the JSON, drawn as
                             subtitles. It takes no time and returns its seconds. mark('say:<line>') does it
                             by itself when input.words holds that line, as scripts/voice.mjs writes it: a
                             voiced film's subtitles follow its voice with no word of the script
  title('ACT TWO', 3)        the scene's own title for 3 s, lensed by the hole: its words (titleText) set, Title
                             run from 0 to 1 and Leaving from 0 to 1 inside those seconds. It fades in and
                             out unless told otherwise: { entrance: 'Gathers from dust', exit: 'Falls into the
                             black hole', in: 1, out: 2.4 } (the names of titleEntrance and titleExit, and the
                             seconds each takes). Its look is the title's settings, set() before it
  blast(30)                  a supernova at the black hole: the Blast Clock runs 30 s from this second, one
                             second a second, and the film is at least that long; blast() with no seconds
                             runs it to the film's end, whatever is played after. { star: 0.5 } brightens
                             the star for half a second first and the blast follows it; { pace: 0.2 } runs
                             the clock at a fifth, slow motion. Its parts are the settings' (glarePeak,
                             lightPower, echoPower, waveRefraction, matterPush, burstPeak, shakeAmount; 0
                             leaves one out). Give it the seconds its light lasts: about 25 at the defaults
  ringdown(10)               the horizon struck: the Ringdown Clock runs 10 s, the shadow wobbles and the
                             gravitational wave leaves it; ringdown() runs it to the film's end; { pace } as
                             blast
  slow(0.1, () => { wait(3) })             the scene's time at 0.1 for 3 film seconds, eased in and out over
                             0.5 s (a third argument); 0 is a still frame. The seconds stay film seconds
  set({ fade: 1 }); to({ fade: 0 }, 1.5)   "fade" and "speed" are values like any other

Captions, speech, shapes, titles, blasts, rings, switches, breaths and loops take no time: they are laid at the current second. What takes time
is wait, to, drive and what is played inside shot and slow. Inside at, shot and slow a to moves that
function's own second on too, so what is written after it starts when the move ends: put a move that should run
beside the rest in meanwhile. The seconds of a caption's or a shape's own numbers (values, a function of its
seconds) count from its own start, not from the film's.

  meanwhile(() => { to({ cameraYaw: 70 }, 30) })   starts now and does not hold what follows: a slow move
                             under the whole film
  together(() => { to({ cameraZoom: 4 }, 6) }, () => { wait(2); to({ blackHoleSize: 3 }, 3) })
                             several lines of play from the same second; time moves to the end of the longest
  mark('merger'); at('merger', () => { ... }); at(12.5, () => { ... })
                             a second remembered by name, and a function played from a second already past
                             or still to come. now() is the current second; a shot's name marks its start
  at('merger', 0.5, () => { ... })
                             what is played half a second after an event of the scene; at('merger') alone is its
                             second, a number. An event with "of" is written { event: 'closest', of: ['Comet', 'Sun'] },
                             in wait() too. A mark of an event's name comes first where no seconds are given. An
                             event is found in the film written so far, so write what moves the bodies, the
                             camera and the pace before it: a film that ends up with it elsewhere is refused
  random() | random(max) | random(min, max) | pick(list)   chance from the film's seed
  input                      what the caller gave beside the script: one script, several films
  spring(u, damping)         the spring's curve itself, for a function of your own
  const radio = pulsar({ round: 0, away: 13 })
                             when a pulsar's radio beam (neutronBeam) passes an observer. { round, away }: one
                             that many black hole radii away, where the north beam's middle comes by that many
                             degrees round the star's axis (0 the scene's right); { at: [right, up, toward] }: a
                             place in black hole radii; nothing: the camera. radio.flux(s) is the light it gets at
                             second s of the film, 0 to 1 at the beam's middle: the telescope's record;
                             radio.passes(from, to) the seconds of the passes, to mark a knock at; radio.place(s)
                             its [x, y] for { hole: [x, y] }. Write the moves of the star and the camera before
                             it: it reads the film written so far, and a later one at a second it read is refused

One value cannot be moved by two calls at once; the error names both lines. Every error names its line.

Example
  film({ seed: 4, settings: { gridSheet: 0.5, cameraYaw: 0, cameraPitch: -50 } })
  set({ fade: 1 })
  breathe({ gridSheet: [0.5, 0.65] }, { in: 4, hold: 2, out: 6 })
  meanwhile(() => { to({ cameraPitch: -68 }, 20) })
  shot('arrival', () => {
    to({ fade: 0 }, 2)
    caption('A black hole, seen from a distance')
    wait(3)
  })
  shot('approach', () => {
    caption('The shadow', { at: 'hole' })
    draw({ kind: 'circle', center: { hole: [0, 0] }, radius: 'einsteinRadius', dash: true, draw: 1.5 })
    to({ cameraZoom: 3 }, 5, 'spring')
    slow(0.15, () => { wait(3) })
  })
  shot('wave', () => {
    title('RINGDOWN', 3)
    ringdown(8)
    to({ cameraZoom: 1 }, 4)
  })
  to({ fade: 1 }, 1.5)`
