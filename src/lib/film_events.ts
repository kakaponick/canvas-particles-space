// What happens in a film's scene, and the second it comes: a pair's merger, a star torn, a body taken, the closest two bodies
// come, an eclipse. A film hangs its keys on them ({ "event": "merger", "after": 0.5 }, a script's at('merger', 0.5)), and
// planFilm (film.ts) hands every reader plain seconds.
//
// - They are found by running what the main thread moves alone, with no card (createSceneMotion of scene.ts), through the
//   very steps a render takes (createFilmSteps), from the warm-up to the last event asked for or the film's end.
// - An event's second is just past the end of the first step that has it, so a key hung on it moves the step after, never
//   the one it came in: one run forward settles them all. A film's step is a frame, or a 60 Hz one of the scene's in a
//   slower film.
// - A move that ends on a hung key begins before it, and a key hung before its event ("after" below 0) stands before it: the
//   run is made again with the seconds it found, and a film whose key moves its own event is refused.
// - Events are counted from the film's first frame; what came in the warm-up came before it.
//
// Simplifications, taken 28.12.2026 on the operator's standing word of 09.12.2026.
// - An eclipse is told by the bodies' discs as their primary images stand, each middle moved as the holes' rays move it
//   (layBent). Left out: the stretch those rays give a disc, and the second image. Stops holding for a body behind a hole
//   within some two of its Einstein rings, where it is drawn as an arc. Nature's would cost each body's limb followed ray by
//   ray at every step, some thirty rays a body.
// - What two holes leave is kicked by the closed forms' fit, not by the surrogate a render is handed (setRemnant). Left out,
//   over 600 pairs of spins to 0.8 and masses to 4 : 1: 0.0027 c of the kick (median; 0.013 at most) and 0.07% of the mass
//   (0.6%). Stops holding for an event that follows a merger: 100 r_s / c on, the hole stands 0.3 r_s off (1.3 at most).
//   Nature's would cost whoever opens the film mode the surrogate's table, 670 KB, before any film is read.
import { applyTracks, isObject, loopTime, type FilmPlan } from './film'
import { asNumber, fail, unknownKey, type Patch } from './agent_values'
import { createFilmSteps, filmInput, type Stepped } from './film_play'
import { createSceneMotion, type SceneMotion } from './scene'
import { BENT, layBent, shownBeside, type HoleBeside } from './pair_sight'
import { MAX_ORBITERS } from './orbiters'
import { SYSTEM_MOST, readStarSystem } from './star_system'
import { TAKEN_BODY, TAKEN_NONE } from './system_motion'
import { tidalRadius } from './tidal_debris'
import { SHADOW_RADII } from './units'

/** The events a key hangs on, each with what its "of" names. */
export const FILM_EVENTS = {
  merger: 'none',
  torn: 'none',
  taken: 'a body',
  closest: 'two bodies',
  eclipse: 'the body in front and the one behind',
  eclipseEnd: 'the body in front and the one behind'
} as const
export type FilmEventName = keyof typeof FILM_EVENTS
const EVENT_NAMES = Object.keys(FILM_EVENTS) as FilmEventName[]
const HUNG_KEYS = ['event', 'of', 'after']
const LISTED_KEYS = ['event', 'of', 'at']
// What "of" calls the bodies no list names
const MAIN = 'black hole'
const SECOND = 'second black hole'
const STAR = /^star(?: ([1-9]\d*))?$/

/** An event of a film: the second it comes at and what came. */
export interface FilmEvent {
  event: FilmEventName
  of: string[]
  at: number
  told: string
}

/** An event as it is asked for. */
export interface EventAsked { event: FilmEventName, of: string[] }

const nameOf = ({ event, of }: EventAsked) => of.length > 0 ? `${event} of ${of.map(who => `"${who}"`).join(' and ')}` : event
const tidy = (value: number) => Math.round(value * 1e4) / 1e4
const told = (value: number) => String(+value.toFixed(2))
// A second as a film's keys write it, four digits, the first of them past `second`
const justPast = (second: number) => Math.floor((second + 1e-6) * 1e4 + 1) / 1e4

/** Reads what names an event: its name, or { event, of }. `where` names the place for a mistake. */
export function readEvent (where: string, source: unknown): EventAsked {
  const held: Patch = isObject(source) ? source : { event: source }
  const event = String(held.event)
  if (!(event in FILM_EVENTS)) fail(`${where}: no event is named ${JSON.stringify(held.event)}; the events: ${EVENT_NAMES.join(', ')}`)
  const kind = FILM_EVENTS[event as FilmEventName]
  const of = held.of === undefined ? [] : Array.isArray(held.of) ? held.of : [held.of]
  if (of.some(who => typeof who !== 'string' || who.trim() === '')) fail(`${where}: "of" takes the names of bodies`)
  const many = kind === 'none' ? 0 : event === 'taken' ? 1 : 2
  if (of.length > 0 && of.length !== many) fail(`${where}: ${event} takes ${many === 0 ? 'no "of"' : `"of": ${kind}`}`)
  if (many === 2 && of.length === 2 && of[0] === of[1]) fail(`${where}: "of" takes two different bodies`)
  return { event: event as FilmEventName, of: of.map(who => (who as string).trim()) }
}

// ---- The film's seconds that hang on events

const isHung = (value: unknown): value is Patch => isObject(value) && 'event' in value

// What a film does with a hung second: hands back the second, or null to leave the thing it stands in out; `lasts` where
// that is a key, which may be left standing after everything instead
type Settle = (hung: Patch, where: string) => number | null | 'last'

function settleKeys (keys: unknown, where: string, settle: Settle, end: number): unknown {
  if (isObject(keys)) return Array.isArray(keys.keys) ? { ...keys, keys: settleKeys(keys.keys, `${where}.keys`, settle, end) } : keys
  if (!Array.isArray(keys) || !keys.some(key => Array.isArray(key) && isHung(key[0]))) return keys
  return keys.flatMap((key, index) => {
    if (!Array.isArray(key) || !isHung(key[0])) return [key]
    const second = settle(key[0], `${where}[${index}]`)
    if (second === null) return []
    return [second === 'last' ? [end, key[1], 'hold'] : [second, ...key.slice(1)]]
  })
}

const settleTracks = (tracks: unknown, where: string, settle: Settle, end: number) => isObject(tracks)
  ? Object.fromEntries(Object.entries(tracks).map(([key, keys]) => [key, settleKeys(keys, `${where}.${key}`, settle, end)]))
  : tracks

const STRETCHES = ['captions', 'graphics', 'shots', 'speech']

// The film with every hung second settled: each place a second of the film is written in
function settleFilm (film: Patch, settle: Settle): Patch {
  const end = typeof film.duration === 'number' ? film.duration : 10
  const next: Patch = { ...film }
  for (const key of ['speed', 'fade']) if (key in film) next[key] = settleKeys(film[key], key, settle, end)
  if ('tracks' in film) next.tracks = settleTracks(film.tracks, 'tracks', settle, end)
  if (isObject(film.inset)) {
    const inset: Patch = { ...film.inset, tracks: settleTracks(film.inset.tracks, 'inset.tracks', settle, end) }
    for (const side of ['from', 'to']) {
      const hung = inset[side]
      if (!isHung(hung)) continue
      const second = settle(hung, `inset.${side}`)
      if (typeof second === 'number') inset[side] = second
      else delete inset[side]
    }
    next.inset = inset
  }
  if (isObject(film.powers)) next.powers = { ...film.powers, keys: settleKeys(film.powers.keys, 'powers.keys', settle, end) }
  for (const part of STRETCHES) {
    const list = film[part]
    if (!Array.isArray(list)) continue
    next[part] = list.flatMap((entry, index) => {
      if (!isObject(entry)) return [entry]
      const settled: Patch = { ...entry }
      for (const side of ['from', 'to']) {
        if (!isHung(entry[side])) continue
        const second = settle(entry[side], `${part}[${index}].${side}`)
        if (second === null) return []
        settled[side] = second === 'last' ? end : second
      }
      if ('values' in entry) settled.values = settleTracks(entry.values, `${part}[${index}].values`, settle, end)
      return [settled]
    })
  }
  return next
}

// What of a film moves its bodies: the rest only shows them
const MOVES = ['duration', 'fps', 'size', 'width', 'height', 'seed', 'preset', 'settings', 'warmup', 'loop', 'speed', 'tracks', 'powers']
const motionOf = (film: Patch): Patch => Object.fromEntries(MOVES.filter(key => film[key] !== undefined).map(key => [key, film[key]]))

/** Whether a film names an event: a second of it hung on one, or its "events". */
export function namesEvents (film: Patch) {
  if (film.events !== undefined) return true
  let named = false
  settleFilm(film, () => {
    named = true
    return null
  })
  return named
}

// ---- What each event is told by

// One event followed step by step. `step` is told the second a step ends at and whether the scene moved in it, and says
// what came with it, null for nothing; `missed` says how near it came
interface Watch {
  step: (second: number, moved: boolean) => string | null
  missed: () => string
}

const place = new Float64Array(3)
const other = new Float64Array(3)

// The list's place of a body by its name, -1 for none
const placeInList = ({ system }: SceneMotion, who: string) => system.count > 0 ? readStarSystem(system.written).findIndex(body => body.name === who) : -1

// Where a body stands from the holes' centre, radii of the main hole before it grew, into `out`: false while it is not there
function standsAt (motion: SceneMotion, who: string, out: Float64Array) {
  const { system, holes, pair, orbiters } = motion
  const listed = placeInList(motion, who)
  if (listed >= 0) {
    if (system.taken[listed] !== TAKEN_NONE) return false
    for (let c = 0; c < 3; c++) out[c] = system.place[3 * listed + c] / SHADOW_RADII
    return true
  }
  if (who === SECOND) {
    out[0] = holes.companionSceneX
    out[1] = holes.companionSceneY
    out[2] = holes.companionSceneZ
    return pair.companion > 0 && pair.since < 0
  }
  out[0] = holes.mainSceneX
  out[1] = holes.mainSceneY
  out[2] = holes.mainSceneZ
  if (who === MAIN) return holes.shadowShare > 0
  const star = STAR.exec(who)
  const at = star ? Number(star[1] ?? 1) - 1 : -1
  // One made this step, in the stead of one torn, taken or gone, comes from nowhere
  if (at < 0 || at >= orbiters.count || orbiters.age[at] === 0) return false
  // The stars count from the main hole, in its Schwarzschild radii as it has grown
  const unit = pair.growth / SHADOW_RADII
  out[0] += orbiters.x[at] * unit
  out[1] += orbiters.y[at] * unit
  out[2] += orbiters.z[at] * unit
  return true
}

// Every body there is, by the name "of" takes it by
function bodiesOf (motion: SceneMotion) {
  const { system, holes, pair, orbiters } = motion
  return [
    ...(holes.shadowShare > 0 ? [MAIN] : []),
    ...(pair.companion > 0 && pair.since < 0 ? [SECOND] : []),
    ...(system.count > 0 ? readStarSystem(system.written).map(body => body.name) : []),
    ...(orbiters.count === 1 ? ['star'] : Array.from({ length: Math.min(orbiters.count, MAX_ORBITERS) }, (_, index) => `star ${index + 1}`))
  ]
}
const theBodies = (motion: SceneMotion) => {
  const names = bodiesOf(motion)
  return names.length > 0 ? `the bodies: ${names.slice(0, 24).join(', ')}${names.length > 24 ? ', ...' : ''}` : 'it has no bodies'
}

function watchMerger ({ pair }: SceneMotion): Watch {
  let first = true
  let already = false
  let ever = false
  let least = Infinity
  let closes = false
  return {
    step () {
      if (first) already = pair.since >= 0
      first = false
      if (pair.since < 0) already = false
      ever ||= pair.companion > 0
      if (pair.companion > 0 && pair.since < 0) {
        least = Math.min(least, pair.gap)
        closes ||= pair.closing > 0
      }
      return !already && pair.since >= 0 ? 'the two black holes become one' : null
    },
    missed: () => !ever
      ? 'this film has no second black hole (companionSize is 0)'
      : already
        ? 'the two are one from its first frame on: they met in the warm-up, or the Merger Clock (merger) starts past 0'
        : `the two come no nearer than ${told(least)} hole radii of each other, and are one at ${told(pair.meet / SHADOW_RADII)}${closes ? '' : '; nothing closes the gap, companionInspiral is 0'}`
  }
}

function watchTorn (motion: SceneMotion): Watch {
  const { orbiters, orbitTuning, starBodies } = motion
  let ever = false
  let least = Infinity
  let leastAt = 0
  return {
    step (second, moved) {
      if (!moved) return null
      ever ||= orbiters.count > 0
      if (orbiters.torn) {
        const lost = orbiters.tornAt[12]
        return lost >= 1 ? 'the tides tear a star apart' : `the tides take ${told(100 * lost)}% of a star`
      }
      for (let k = 0; k < 2; k++) {
        const body = starBodies[k]
        const reach = tidalRadius(orbitTuning.orbitTidal, orbitTuning.starRadius, orbitTuning.starMass, body.mass)
        if (!(reach > 0)) continue
        for (let i = 0; i < orbiters.count; i++) {
          const away = Math.hypot(orbiters.x[i] - body.x, orbiters.y[i] - body.y, orbiters.z[i] - body.z) / reach
          if (away >= least) continue
          least = away
          leastAt = second
        }
      }
      return null
    },
    missed: () => !ever
      ? 'this film has no orbiting star (orbitCount is 0)'
      : least === Infinity
        ? 'nothing tears its stars: orbitTidal is 0'
        : `the nearest a star comes is ${told(least)} of its tidal radius from a hole, at ${told(leastAt)} s`
  }
}

// What took a body, by its name
const takerOf = (by: number, names: readonly { name: string }[]) => by >= TAKEN_BODY ? names[by - TAKEN_BODY]?.name ?? 'another body' : by === 2 ? SECOND : MAIN

function watchTaken (motion: SceneMotion, of: string[]): Watch {
  const { system, systemHoles } = motion
  const was = new Int8Array(SYSTEM_MOST)
  let first = true
  let laid = -1
  let ever = false
  let least = Infinity
  let leastAt = 0
  let leastWho = ''
  return {
    step (second) {
      if (system.count === 0) return null
      const list = readStarSystem(system.written)
      const named = of.length > 0 ? list.findIndex(body => body.name === of[0]) : -1
      ever ||= of.length === 0 || named >= 0
      // A list laid anew takes nothing, nor does what the warm-up took come now
      if (first || laid !== system.laid) was.set(system.taken)
      first = false
      laid = system.laid
      let came: string | null = null
      for (let i = 0; i < system.count; i++) {
        const mine = of.length === 0 || i === named
        if (system.taken[i] !== TAKEN_NONE) {
          if (mine && was[i] === TAKEN_NONE && came === null) came = `${list[i].name} is taken by ${takerOf(system.taken[i], list)}`
          was[i] = system.taken[i]
          continue
        }
        if (!mine) continue
        // From its surface to what could take it: each hole's surface of no return and every other body's
        const near = (x: number, y: number, z: number, reach: number, who: string) => {
          const gap = Math.hypot(system.place[3 * i] - x, system.place[3 * i + 1] - y, system.place[3 * i + 2] - z) - reach
          if (gap >= least) return
          least = gap
          leastAt = second
          leastWho = `${list[i].name} from ${who}`
        }
        if (system.holes) {
          for (let k = 0; k < 2; k++) {
            if (systemHoles.masses[k] > 0) near(systemHoles.places[3 * k], systemHoles.places[3 * k + 1], systemHoles.places[3 * k + 2], systemHoles.taken[k], k === 0 ? MAIN : SECOND)
          }
        }
        for (let j = 0; j < system.count; j++) {
          if (j !== i && system.taken[j] === TAKEN_NONE) near(system.place[3 * j], system.place[3 * j + 1], system.place[3 * j + 2], system.radius[i] + system.radius[j], list[j].name)
        }
      }
      return came
    },
    missed: () => !ever
      ? of.length > 0 ? `it has no such body in its star system; ${theBodies(motion)}` : 'this film has no star system (starSystem)'
      : `the nearest is ${told(least / SHADOW_RADII)} hole radii short of it, ${leastWho}, at ${told(leastAt)} s`
  }
}

function watchClosest (motion: SceneMotion, of: string[]): Watch {
  let pairOf: string[] | null = of.length > 0 ? of : null
  let before = NaN
  let falling = false
  let least = Infinity
  let leastAt = 0
  let last = 0
  return {
    step (second) {
      if (!pairOf) {
        const names = bodiesOf(motion)
        if (names.length === 0) return null
        if (names.length !== 2) fail(`closest takes "of": two bodies, for this film has ${names.length === 1 ? 'one' : names.length}; ${theBodies(motion)}`)
        pairOf = names
      }
      if (!standsAt(motion, pairOf[0], place) || !standsAt(motion, pairOf[1], other)) {
        before = NaN
        falling = false
        return null
      }
      const away = Math.hypot(place[0] - other[0], place[1] - other[1], place[2] - other[2])
      last = second
      if (away < least) {
        least = away
        leastAt = second
      }
      const passed = falling && away > before
      const nearest = before
      if (away !== before) falling = away < before
      before = away
      return passed ? `${pairOf[0]} and ${pairOf[1]} pass at ${told(nearest)} hole radii` : null
    },
    missed: () => {
      const missing = pairOf?.filter(who => !bodiesOf(motion).includes(who)) ?? []
      if (least === Infinity) return missing.length > 0 ? `it has no ${missing.map(who => `"${who}"`).join(' and no ')}; ${theBodies(motion)}` : theBodies(motion)
      return `the nearest they come is ${told(least)} hole radii, at ${told(leastAt)} s, ${missing.length > 0 ? `and then ${missing.join(' and ')} is gone` : leastAt === last ? 'and they still draw together as it ends' : 'and they only draw apart'}`
    }
  }
}

// The discs of a system's bodies as the camera sees them: the way to each one's middle, where the holes' rays show it, how
// large it is, radians, and how far away; 0 far for one not seen
function seesBodies (motion: SceneMotion) {
  const ways = new Float64Array(3 * SYSTEM_MOST)
  const wide = new Float64Array(SYSTEM_MOST)
  const far = new Float64Array(SYSTEM_MOST)
  const { step, outlines, bodies } = motion
  const holes: HoleBeside[] = [
    { x: 0, y: 0, depth: 0, size: 0, shape: outlines.main, turn: 0 }, { x: 0, y: 0, depth: 0, size: 0, shape: outlines.second, turn: 0 }
  ]
  const body: HoleBeside = { x: 0, y: 0, depth: 0, size: 0, shape: outlines.main, turn: 0 }
  const bent = new Float64Array(BENT.length)
  const shown = new Float64Array(2)
  const look = (asked: readonly number[] | null) => {
    far.fill(0)
    // The holes in the bodies' measure, as layStarSystem has them
    const [main, second] = holes
    main.x = (step.holeX - step.vanishX) / step.focal
    main.y = (step.holeY - step.vanishY) / step.focal
    main.depth = step.holeFront / bodies.unit
    main.size = step.holeSeen * main.depth / (step.focal * SHADOW_RADII)
    main.turn = outlines.turns.spinAxis
    second.x = (step.companionX - step.vanishX) / step.focal
    second.y = (step.companionY - step.vanishY) / step.focal
    second.depth = step.companionFront / bodies.unit
    second.size = step.companionSeen * second.depth / (step.focal * SHADOW_RADII)
    second.turn = outlines.turns.companionSpinAxis
    const image = bodies.images[0]
    for (let at = 0; at < image.count; at++) {
      const i = image.order[at]
      if (asked && !asked.includes(i)) continue
      const [x, y, z, radius] = image.place[i]
      if (!(z > 0)) continue
      body.x = x / z
      body.y = y / z
      body.depth = z
      body.size = radius / SHADOW_RADII
      let seenX = body.x
      let seenY = body.y
      for (const hole of holes) {
        if (!(step.rayImage > 0) || !(hole.size > 0)) continue
        shownBeside(shown, 0, body, hole, layBent(bent, body, hole, step.rayImage))
        seenX += shown[0] - body.x
        seenY += shown[1] - body.y
      }
      const long = Math.hypot(seenX, seenY, 1)
      ways[3 * i] = seenX / long
      ways[3 * i + 1] = seenY / long
      ways[3 * i + 2] = 1 / long
      far[i] = Math.hypot(x, y, z)
      wide[i] = Math.asin(Math.min(radius / far[i], 1))
    }
  }
  // Radians between the edges of two discs, below 0 where one covers some of the other
  const apart = (i: number, j: number) => {
    const ax = ways[3 * i]
    const ay = ways[3 * i + 1]
    const az = ways[3 * i + 2]
    const bx = ways[3 * j]
    const by = ways[3 * j + 1]
    const bz = ways[3 * j + 2]
    const across = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx)
    return Math.atan2(across, ax * bx + ay * by + az * bz) - wide[i] - wide[j]
  }
  return { look, apart, far, wide }
}

function watchEclipse (motion: SceneMotion, of: string[], ends: boolean): Watch {
  const { system, bodies } = motion
  const { look, apart, far, wide } = seesBodies(motion)
  // For the body in front (its place times SYSTEM_MOST) and the one behind: 0 not known, 1 apart, 2 covering
  const stood = new Uint8Array(SYSTEM_MOST * SYSTEM_MOST)
  let laid = -1
  let ever = false
  let least = Infinity
  let leastAt = 0
  let leastWho = ''
  return {
    step (second) {
      if (bodies.shown === 0) {
        stood.fill(0)
        return null
      }
      const list = readStarSystem(system.written)
      const front = of.length > 0 ? list.findIndex(body => body.name === of[0]) : -1
      const behind = of.length > 0 ? list.findIndex(body => body.name === of[1]) : -1
      if (of.length > 0 && (front < 0 || behind < 0)) return null
      ever = true
      if (laid !== system.laid) stood.fill(0)
      laid = system.laid
      look(of.length > 0 ? [front, behind] : null)
      let came: string | null = null
      for (let i = 0; i < system.count; i++) {
        if (of.length > 0 && i !== front) continue
        for (let j = 0; j < system.count; j++) {
          if (j === i || (of.length > 0 && j !== behind)) continue
          const at = SYSTEM_MOST * i + j
          if (!(far[i] > 0) || !(far[j] > 0)) {
            stood[at] = 0
            continue
          }
          const gap = far[i] < far[j] ? apart(i, j) : Infinity
          const covers = gap < 0
          if (gap / wide[j] < least) {
            least = gap / wide[j]
            leastAt = second
            leastWho = `${list[i].name} before ${list[j].name}`
          }
          if (came === null && ends && stood[at] === 2 && !covers) came = `${list[i].name} has passed before ${list[j].name}`
          if (came === null && !ends && stood[at] === 1 && covers) came = `${list[i].name} comes before ${list[j].name}`
          stood[at] = covers ? 2 : 1
        }
      }
      return came
    },
    missed: () => !ever
      ? of.length > 0 ? `its star system has no such two bodies; ${theBodies(motion)}` : 'this film has no star system (starSystem)'
      : least === Infinity
        ? 'the one never stands before the other'
        : least < 0
          ? ends ? 'it is still on as the film ends' : 'it is on from the first frame'
          : `the nearest their edges come is ${told(least)} radii of the one behind, ${leastWho}, at ${told(leastAt)} s`
  }
}

function watch (asked: EventAsked, motion: SceneMotion): Watch {
  if (asked.event === 'merger') return watchMerger(motion)
  if (asked.event === 'torn') return watchTorn(motion)
  if (asked.event === 'taken') return watchTaken(motion, asked.of)
  if (asked.event === 'closest') return watchClosest(motion, asked.of)
  return watchEclipse(motion, asked.of, asked.event === 'eclipseEnd')
}

// ---- The run

type Found = Map<string, FilmEvent>
type ReadPlan = (film: Patch) => FilmPlan

// The runs made last, by the motion they were of and what was asked of it: a film is planned again for its check, its
// stills and its render
const kept = new Map<string, Found>()
const KEPT_MOST = 8

// Runs the motion of `film` until every event asked for has come, each hung key standing after everything until its own
// has. Throws for the first that never comes
function runOver (film: Patch, asked: readonly EventAsked[], read: ReadPlan): Found {
  const own = motionOf(film)
  const key = JSON.stringify([own, asked])
  const ready = kept.get(key)
  if (ready) return ready
  const found: Found = new Map()
  const planNow = () => read(settleFilm(own, (hung, where) => {
    const event = found.get(nameOf(readEvent(where, hung)))
    return event ? tidy(event.at + afterOf(hung, where)) : 'last'
  }))
  let hangs = false
  settleFilm(own, () => {
    hangs = true
    return null
  })

  const plan = planNow()
  const input = filmInput(plan)
  // Its field moves none of them
  const track = (time: number) => {
    applyTracks(plan, loopTime(plan, time))
    plan.settings.fieldEnabled = false
  }
  track(0)
  const listed = readStarSystem(plan.settings.starSystem).map(body => body.name)
  // Whether a passage asks for one of the orbiting stars, or for a name no list opens with, which may be one written wrong
  const ofStar = ({ event, of }: EventAsked) => event === 'closest' && (of.length === 0 || of.some(who => who !== MAIN && who !== SECOND && !listed.includes(who)))
  const motion = createSceneMotion(plan.seed, input, plan.width, plan.height, {
    // Stars cost the most of a run, so they fly only for what asks them: a tear, or a passage of one
    stars: asked.some(each => each.event === 'torn' || ofStar(each)),
    seen: asked.some(({ event }) => event === 'eclipse' || event === 'eclipseEnd')
  })
  const watches = asked.map(each => ({ each, watch: watch(each, motion) }))
  const steps = createFilmSteps(plan, input, track)
  let second = 0
  const look = (moved: boolean) => {
    let came = false
    for (const { each, watch } of watches) {
      if (found.has(nameOf(each))) continue
      const what = watch.step(second, moved)
      if (what === null) continue
      found.set(nameOf(each), { ...each, at: justPast(second), told: what })
      came = true
    }
    if (!came || !hangs) return
    const next = planNow()
    plan.tracks = next.tracks
    plan.speed = next.speed
    plan.powers = next.powers
  }
  steps.start(motion)
  for (let step = 0; step < steps.warmSteps; step++) steps.warmStep(motion, step)
  for (let index = -steps.lead; index < 0; index++) {
    track(index / plan.fps)
    steps.frame(motion, index, false)
  }
  // The scene as the film's frames step it, each of its steps looked at as it ends; one that holds no time ends its frame
  let frameEnds = 0
  const watched: Stepped = {
    time: 0,
    reseed: motion.reseed,
    restart: motion.restart,
    advance (dt, from, present, filmSeconds = dt) {
      motion.advance(dt, from, present, filmSeconds)
      second = dt > 0 ? second + filmSeconds : frameEnds
      look(dt > 0)
    }
  }
  for (let index = 0; index < plan.frames && found.size < asked.length; index++) {
    // Each frame ends at its own second, whatever the sum of its steps rounds to
    second = (index - 1) / plan.fps
    frameEnds = index / plan.fps
    track(index / plan.fps)
    steps.frame(watched, index, false)
  }
  for (const { each, watch } of watches) {
    if (!found.has(nameOf(each))) fail(`${nameOf(each)} never comes in this film's ${told(plan.duration)} s: ${watch.missed()}`)
  }
  if (kept.size >= KEPT_MOST) kept.delete(kept.keys().next().value!)
  kept.set(key, found)
  return found
}

function afterOf (hung: Patch, where: string) {
  for (const key of Object.keys(hung)) if (!HUNG_KEYS.includes(key)) unknownKey(`${where}: ${key}`, HUNG_KEYS)
  return hung.after === undefined ? 0 : asNumber(`${where}: after`, hung.after)
}

/** When the events `asked` come in `film`, whose own keys may hang on them: in the order asked. `read` plans a film. */
export function findEvents (film: Patch, asked: readonly EventAsked[], read: ReadPlan): FilmEvent[] {
  const found = runOver(film, asked, read)
  return asked.map(each => found.get(nameOf(each)) as FilmEvent)
}

/** A film that names events as one of plain seconds, by the `events` its plan found. */
export function plainFilm (film: Patch, events: readonly FilmEvent[]): Patch {
  const plain = settleFilm(film, (hung, where) => {
    const name = nameOf(readEvent(where, hung))
    return tidy((events.find(event => nameOf(event) === name) as FilmEvent).at + afterOf(hung, where))
  })
  delete plain.events
  return plain
}

/** The film with each hung second left out with what stands at it: what else of it can be read. */
export const withoutHung = (film: Patch): Patch => {
  const next = settleFilm(film, () => null)
  delete next.events
  // A track of hung keys alone has none left
  if (isObject(next.tracks)) next.tracks = Object.fromEntries(Object.entries(next.tracks).filter(([, keys]) => !Array.isArray(keys) || keys.length > 0))
  for (const key of ['speed', 'fade']) if (Array.isArray(next[key]) && (next[key] as unknown[]).length === 0) delete next[key]
  return next
}

/**
 * A film that names events as one of plain seconds, and the events with theirs. What a film lists under "events" is told
 * with the rest; one listed with the second it was written for ("at", which a script writes) is held to it.
 */
export function settleEvents (film: Patch, read: ReadPlan): { film: Patch, events: FilmEvent[] } {
  const asked = new Map<string, EventAsked>()
  const written: { where: string, name: string, at: number }[] = []
  if (film.events !== undefined) {
    if (!Array.isArray(film.events)) fail('events take a list: [{ "event": "merger" }], each told with its second')
    film.events.forEach((entry, index) => {
      const where = `events[${index}]`
      if (isObject(entry)) for (const key of Object.keys(entry)) if (!LISTED_KEYS.includes(key)) unknownKey(`${where}: ${key}`, LISTED_KEYS)
      const event = readEvent(where, entry)
      asked.set(nameOf(event), event)
      if (isObject(entry) && entry.at !== undefined) written.push({ where, name: nameOf(event), at: asNumber(`${where}.at`, entry.at) })
    })
  }
  settleFilm(film, (hung, where) => {
    const event = readEvent(where, hung)
    afterOf(hung, where)
    asked.set(nameOf(event), event)
    return null
  })
  const all = [...asked.values()]
  const found = runOver(film, all, read)
  const plain = plainFilm(film, [...found.values()])
  // A key that stands or a move that begins before its event may move it: run with the seconds found, it comes there again
  const again = runOver(plain, all, read)
  for (const [name, event] of found) {
    const moved = again.get(name) as FilmEvent
    if (moved.at !== event.at) {
      fail(`${name} moves by the very keys hung on it: at ${told(event.at)} s without them, at ${told(moved.at)} s with them. A key takes its value along the way from the key before; ` +
        'put a key at the event on the value held till then, or arrive with "hold"')
    }
  }
  for (const { where, name, at } of written) {
    const event = found.get(name) as FilmEvent
    if (event.at !== at) {
      fail(`${where}: this film was written for ${name} at ${told(at)} s, and it comes at ${told(event.at)} s. A script asks for an event of the film written so far: ` +
        'write what moves the bodies, the camera and the pace of time before the at() or the wait() that asks')
    }
  }
  return { film: plain, events: all.map(each => found.get(nameOf(each)) as FilmEvent).sort((a, b) => a.at - b.at) }
}
