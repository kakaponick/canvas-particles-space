// The moment a scene stands at, as plain JSON a text carries (view_clip.ts): the seed its random numbers come from and all that
// runs up from frame to frame on the main thread and no setting holds, by the names the scene keeps it under. Laid into a
// scene just started again under the same settings, it goes on from there in a window of any size: nothing here is counted in pixels,
// the hole's place in shares of the window. The field's particles are the card's, and are born anew from the same seed; so
// are the lit traces of the stars.
// - A number of 0, a switch that is off and the noughts an array ends in are left out, and read back as such.
// - A number that is none (a camera aimed at no place yet) is null.
// - A clock that a frame adds to and a later one reads is entered in `clocksOf`, or a copied view starts it from nought
//   (scripts/laws/resume.mjs steps two scenes side by side).
import type { Spring2D } from './black_hole_motion'
import type { Pair } from './companion'
import type { FlowSettings } from './flows'
import { MAX_ORBITERS, type Orbiters } from './orbiters'
import type { Random } from './random'
import type { RingEnergy } from './ring_energy'
import { readStarSystem } from './star_system'
import type { StarSystem } from './system_motion'
import { STAR_TABLE } from './tidal_debris'

// The version of this form: a text of another is laid without its moment
export const MOMENT_VERSION = 1

type Told = Record<string, unknown>
export interface SceneMoment {
  version: number
  seed: number
  // The hole's place and its speed a second, then where it heads, shares of the window across and down
  hole: number[]
  // How far into its round each slider's loop is, 0 to 1, by key (knob_loops.ts): the page's to tell and to lay
  loops?: Record<string, number>
  [part: string]: unknown
}

type Held = Record<string, unknown>

/** What of a scene's own objects its moment is told from and laid into (createSceneParts) */
export interface MomentParts {
  own: object
  view: object
  nebulaTurn: Float64Array
  ringEnergy: RingEnergy
  pair: Pair
  system: StarSystem
  orbiters: Orbiters
  streams: { stars: Random, starColours: Random }
  hole: Spring2D
  pointer: { x: number, y: number }
  frame: { fieldSeed: number, flows: FlowSettings[], galaxy: object, cluster: object, meeting: object, system: { sun: object }, earth: object, marks: { turned: Float64Array } }
}

// The objects that are always there, each with the clocks it holds
const clocksOf = (p: MomentParts): readonly [string, object, readonly string[]][] => [
  ['own', p.own, [
    'time', 'shakeLead', 'undertoneLead', 'neutronTurned', 'planetTurned', 'horizonTurned', 'companionTurned', 'kickLaw', 'tearings', 'donorFlown', 'donorSaw', 'donorRun'
  ]],
  ['view', p.view, ['spin', 'swing', 'circle']],
  ['nebula', { turn: p.nebulaTurn }, ['turn']],
  ['ring', p.ringEnergy, ['phase', 'fed', 'bins']],
  ['galaxy', p.frame.galaxy, ['paced']],
  ['cluster', p.frame.cluster, ['paced']],
  ['meeting', p.frame.meeting, ['paced']],
  ['sun', p.frame.system.sun, ['pacedDays', 'pacedLives']],
  ['earth', p.frame.earth, ['run', 'returns', 'aimed']],
  ['marks', p.frame.marks, ['turned']],
  ...p.frame.flows.map((flow, at): [string, object, readonly string[]] => [`flow${at}`, flow, ['phase', 'lives']])
]

// What a frame works out from the rest, or is laid by its own hand
const SYSTEM_LAID = new Set(['written', 'pulls', 'unit'])

// The stars' numbers, by how many each star has
const STAR_NUMBERS: readonly [keyof Orbiters, number][] = [
  ['x', 1], ['y', 1], ['z', 1], ['vx', 1], ['vy', 1], ['vz', 1], ['age', 1], ['color', 1], ['starShare', 1], ['starReach', 1], ['starIndex', 1], ['passing', 1],
  ['lost', 2], ['tearAt', 2], ['ownHole', 1], ['ownKept', 3], ['ownTime', 1], ['clockKept', 1], ['stepAsked', 1]
]
// What the stars were made for, or a frame makes them all again, and what they left the last one with
const STARS_WHOLE = [
  'secondWas', 'secondKnown', 'ownSpeeds', 'size', 'eccentricity', 'sizeSpread', 'eccentricitySpread', 'inclination', 'tiltSky', 'nodeSpread', 'retrograde', 'closest'
] as const

// Nine digits, a part in 10^9; a whole number (a seed, a colour) as it is
const short = (value: number) => Number.isInteger(value) ? value : Number.isFinite(value) ? Number(value.toPrecision(9)) : null

function tellList (list: ArrayLike<number>, length = list.length) {
  let end = length
  while (end > 0 && list[end - 1] === 0) end--
  return Array.from({ length: end }, (_, at) => short(list[at]))
}

function tellObject (of: Held, keys: readonly string[]): Told {
  const told: Told = {}
  for (const key of keys) {
    const value = of[key]
    if (typeof value === 'number') {
      if (value !== 0) told[key] = short(value)
    } else if (value === true) told[key] = true
    else if (ArrayBuffer.isView(value)) {
      const list = tellList(value as unknown as ArrayLike<number>)
      if (list.length > 0) told[key] = list
    }
  }
  return told
}

const isRecord = (value: unknown): value is Told => typeof value === 'object' && value !== null && !Array.isArray(value)
const isTold = (value: unknown) => value === null || (typeof value === 'number' && Number.isFinite(value))

/** The moment a text gave, or null where it is none this page reads */
export function readMoment (given: unknown): SceneMoment | null {
  if (!isRecord(given) || given.version !== MOMENT_VERSION || !Number.isInteger(given.seed)) return null
  if (!Array.isArray(given.hole) || given.hole.length !== 6 || !given.hole.every(value => typeof value === 'number' && Number.isFinite(value))) return null
  return given as unknown as SceneMoment
}

/** What stands in the scene now; `width`, `height`: its window, CSS pixels */
export function tellMoment (p: MomentParts, width: number, height: number): SceneMoment {
  const { hole, pointer, pair, system, orbiters, streams } = p
  const across = (value: number) => short(value / Math.max(width, 1)) ?? 0
  const down = (value: number) => short(value / Math.max(height, 1)) ?? 0
  const told: SceneMoment = {
    version: MOMENT_VERSION, seed: p.frame.fieldSeed,
    hole: [across(hole.x), down(hole.y), across(hole.vx), down(hole.vy), across(pointer.x), down(pointer.y)]
  }
  for (const [name, of, keys] of clocksOf(p)) {
    const clocks = tellObject(of as Held, keys)
    if (Object.keys(clocks).length > 0) told[name] = clocks
  }
  // Below 0 there was no step of a pair
  if (pair.asked >= 0) told.pair = tellObject(pair as unknown as Held, Object.keys(pair))
  if (system.count > 0) told.system = tellObject(system as unknown as Held, Object.keys(system).filter(key => !SYSTEM_LAID.has(key)))
  if (orbiters.count > 0) {
    const stars: Told = { count: orbiters.count, draws: [streams.stars.state, streams.starColours.state], ...tellObject(orbiters as unknown as Held, STARS_WHOLE) }
    for (const [key, each] of STAR_NUMBERS) {
      const list = tellList(orbiters[key] as unknown as ArrayLike<number>, each * orbiters.count)
      if (list.length > 0) stars[key] = list
    }
    // The table of mass of a star a pass has taken part of, which no setting gives
    const tables: Told = {}
    for (let i = 0; i < orbiters.count; i++) {
      if (orbiters.starShare[i] !== 1) tables[i] = tellList(orbiters.starTables.subarray(i * STAR_TABLE, (i + 1) * STAR_TABLE))
    }
    if (Object.keys(tables).length > 0) stars.tables = tables
    told.stars = stars
  }
  return told
}

const fits = (list: unknown, length: number): list is (number | null)[] => Array.isArray(list) && list.length <= length && list.every(isTold)

function putList (into: { [at: number]: number }, told: unknown, length: number) {
  const list = told as (number | null)[] | undefined
  for (let at = 0; at < length; at++) into[at] = list && at < list.length ? list[at] ?? NaN : 0
}

const objectFits = (of: Held, keys: readonly string[], told: unknown) => told === undefined || (isRecord(told) && keys.every((key) => {
  const value = told[key]
  if (value === undefined) return true
  if (typeof of[key] === 'number') return isTold(value)
  return typeof of[key] === 'boolean' ? typeof value === 'boolean' : fits(value, (of[key] as ArrayLike<number>).length)
}))

function putObject (of: Held, keys: readonly string[], told: unknown) {
  const from = (told ?? {}) as Told
  for (const key of keys) {
    const held = of[key]
    if (typeof held === 'number') of[key] = from[key] === undefined ? 0 : from[key] ?? NaN
    else if (typeof held === 'boolean') of[key] = from[key] === true
    else putList(held as Float64Array, from[key], (held as Float64Array).length)
  }
}

const wholeUnder = (value: unknown, most: number): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) <= most

/**
 * Lays a moment into a scene just started again under the settings it was told with (`starSystem`, their list of bodies), before
 * its first step. False, with nothing laid, where what it holds is not of this scene's shape.
 */
export function layMoment (p: MomentParts, moment: SceneMoment, starSystem: string, following: boolean, width: number, height: number): boolean {
  const { pair, system, orbiters, streams, hole, pointer } = p
  const clocks = clocksOf(p)
  const pairKeys = Object.keys(pair)
  const systemKeys = Object.keys(system).filter(key => !SYSTEM_LAID.has(key))
  const stars = moment.stars as Told | undefined
  if (!clocks.every(([name, of, keys]) => objectFits(of as Held, keys, moment[name]))) return false
  if (!objectFits(pair as unknown as Held, pairKeys, moment.pair) || !objectFits(system as unknown as Held, systemKeys, moment.system)) return false
  if (moment.system !== undefined && (starSystem === '' || (moment.system as Told).count !== readStarSystem(starSystem).length)) return false
  if (stars !== undefined) {
    if (!isRecord(stars) || !wholeUnder(stars.count, MAX_ORBITERS) || !fits(stars.draws, 2) || !objectFits(orbiters as unknown as Held, STARS_WHOLE, stars)) return false
    const count = stars.count
    if (!STAR_NUMBERS.every(([key, each]) => stars[key] === undefined || fits(stars[key], each * count))) return false
    if (stars.tables !== undefined && !(isRecord(stars.tables) && Object.values(stars.tables).every(table => fits(table, STAR_TABLE)))) return false
  }

  for (const [name, of, keys] of clocks) putObject(of as Held, keys, moment[name])
  const [x, y, vx, vy, toX, toY] = moment.hole
  hole.x = x * width
  hole.y = y * height
  hole.vx = vx * width
  hole.vy = vy * height
  // An anchored one heads for its own place, where the start put it
  if (following) {
    pointer.x = toX * width
    pointer.y = toY * height
  }
  if (moment.pair !== undefined) putObject(pair as unknown as Held, pairKeys, moment.pair)
  if (moment.system !== undefined) {
    putObject(system as unknown as Held, systemKeys, moment.system)
    system.written = starSystem
  }
  if (stars !== undefined) {
    const count = stars.count as number
    const [draws, colours] = stars.draws as number[]
    streams.stars.state = draws | 0
    streams.starColours.state = colours | 0
    putObject(orbiters as unknown as Held, STARS_WHOLE, stars)
    orbiters.count = count
    for (const [key, each] of STAR_NUMBERS) putList(orbiters[key] as Float64Array, stars[key], each * count)
    for (const drawn of [orbiters.drawnX, orbiters.drawnY, orbiters.drawnZ]) drawn.fill(NaN, 0, count)
    for (const [at, table] of Object.entries((stars.tables ?? {}) as Told)) {
      if (Number(at) < count) putList(orbiters.starTables.subarray(Number(at) * STAR_TABLE, (Number(at) + 1) * STAR_TABLE), table, STAR_TABLE)
    }
  }
  return true
}
