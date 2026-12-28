// What the panel does to a star system's list (star_system.ts), each a new list out of the old: a body added, copied,
// taken away, renamed, sent round another, a field of it moved. Every list it gives reads back as one: names stay each a
// body's own, no body goes round itself, a passage's phase lies where the passage reaches. The numbers a new body comes
// with are chosen here, by where an orbit lasts.
import { NAME_MOST, SYSTEM_FIELDS, SYSTEM_KEYS, SYSTEM_MOST, farthestPhase, type SystemBody, type SystemKey, type SystemStead } from '../lib/star_system'

type Bodies = readonly SystemBody[]

/** What a body is to the eye: a star has a heat of its own; of the rest a moon goes round a dark body, a planet round a star or the centre */
export type BodyKind = 'star' | 'planet' | 'moon'

/**
 * What stands at the centre: whether that is a hole or what stands in its stead (else the list's first body does), its
 * mass in the main hole's, and the nearest an orbit round it lasts, in hole radii, past the orbit of two holes
 */
export interface Centre {
  hole: boolean
  mass: number
  clear: number
}

const number = (key: SystemKey) => SYSTEM_FIELDS[key] as { min: number, max: number, step: number }
// A number of a field, on its slider's step and in its range
function fit (key: SystemKey, value: number) {
  const { min, max, step } = number(key)
  return Number(Math.min(Math.max(Math.round(value / step) * step, min), max).toFixed(4))
}

/** The place in the list of what a body goes round, -1 for what stands at the centre: `held` where a hole does, else the first body */
export function above (bodies: Bodies, index: number, held: boolean) {
  if (!held && index === 0) return -1
  const { round } = bodies[index]
  const up = round === '' ? -1 : bodies.findIndex(body => body.name === round)
  // What goes round one in a hole's stead goes round the center
  if (up < 0 || inStead(bodies, up, held)) return held ? -1 : 0
  return up
}

/** Whether a body stands in the stead of a hole, which has to be there for it: with none it goes on its orbit */
export const inStead = (bodies: Bodies, index: number, held: boolean) => held && bodies[index].stead !== 'orbit'

export function kindOf (bodies: Bodies, index: number, held: boolean): BodyKind {
  if (bodies[index].heat > 0 || bodies[index].face === 'neutron') return 'star'
  const up = above(bodies, index, held)
  return up >= 0 && bodies[up].heat === 0 ? 'moon' : 'planet'
}

const roundOf = (bodies: Bodies, up: number, held: boolean) =>
  bodies.map((_, index) => index).filter(index => above(bodies, index, held) === up && (held || index !== 0) && !inStead(bodies, index, held))

/** The bodies as they stand under what they go round, each with how deep: those in a hole's stead first, then those of one body from the nearest out, what only passes last */
export function treeOf (bodies: Bodies, held: boolean) {
  const rows: { index: number, depth: number }[] = []
  const passes = (index: number) => Number(bodies[index].eccentricity >= 1)
  const lay = (up: number, depth: number) => {
    for (const index of roundOf(bodies, up, held).sort((one, other) => passes(one) - passes(other) || bodies[one].closest - bodies[other].closest)) {
      rows.push({ index, depth })
      lay(index, depth + 1)
    }
  }
  if (!held && bodies.length > 0) {
    rows.push({ index: 0, depth: 0 })
    lay(0, 1)
  } else {
    for (const stead of ['main', 'second']) bodies.forEach((body, index) => { if (body.stead === stead && held) rows.push({ index, depth: 0 }) })
    lay(-1, 1)
  }
  return rows
}

/** The bodies a body may go round, by their places: none that goes round it already, however far up */
export function roundable (bodies: Bodies, index: number) {
  const own = bodies[index].name
  return bodies.map((_, place) => place).filter((place) => {
    let name = bodies[place].name
    for (let steps = 0; name !== '' && steps <= bodies.length; steps++) {
      if (name === own) return false
      name = bodies.find(body => body.name === name)?.round ?? ''
    }
    return true
  })
}

// ---- Where an orbit lasts ----

// A light body keeps what goes round it within some half of its Hill sphere, r_p (m / 3 M)^(1/3) at the closest it comes
// to what it goes round itself (Domingos, Winter and Yokoyama 2006). Nearer than this share of it an orbit lasts for as
// many turns as anyone watches
const HELD_SHARE = 0.36
// The widest orbit round one of two heavy bodies, of the distance between them, by the other's share of their mass (Holman
// and Wiegert 1999), brought in to where a body with a surface to touch lasts
const nearOne = (other: number) => 0.7 * (0.464 - 0.38 * other)
// What a number brought to its slider's step may stand past a limit
const SLACK = 1.05
// The first orbit round a body, in its radii; and round the hole, in the hole's: a star's as far out as it stays in the
// frame at the hole's default size, so that it holds a planet of its own there
const FIRST = 5
const FIRST_ROUND_HOLE: Record<BodyKind, number> = { star: 6, planet: 4, moon: 4 }
// Round two holes a star is laid this much farther than it lasts at: their turning widens the orbit of a planet it is
// given till the planet is lost, here after more than five minutes, at the least distance after two
const ROOM_FOR_PLANETS = 4 / 3
// The nearest a new body is laid: in the two radii together, and in hole radii by what the two weigh, clear of the last
// orbit that closes round so much
const CLEAR = 1.2
const NEAREST = 1.8
// The least one of two orbits is wider than the other, whatever they weigh, so the two bodies never meet
const APART = 1.2
// The farthest past the reach of the others a new body is laid, times: where it could last only beyond, it is laid a
// little past them, in the frame, and the panel says what becomes of it
const FARTHEST = 3.2
const NEXT = 1.5

const farthest = ({ closest, eccentricity }: SystemBody) => eccentricity < 1 ? closest * (1 + eccentricity) / (1 - eccentricity) : closest

// How far a body and all that goes round it reach from its middle
function reach (bodies: Bodies, index: number, held: boolean): number {
  return Math.max(bodies[index].radius, ...roundOf(bodies, index, held).map(one => farthest(bodies[one]) + reach(bodies, one, held)))
}

// The widest orbit round a body that lasts, in hole radii: Infinity round what stands at the centre, whose mass there is `mass`
function holdsTo (bodies: Bodies, index: number, { hole: held, mass }: Centre) {
  if (index < 0 || (!held && index === 0)) return Infinity
  const up = above(bodies, index, held)
  const { closest, mass: own } = bodies[index]
  const inside = roundOf(bodies, up, held).filter(one => one !== index && bodies[one].closest < closest).reduce((sum, one) => sum + bodies[one].mass, up < 0 ? mass : bodies[up].mass)
  return inside > 0 ? closest * Math.min(HELD_SHARE * Math.cbrt(own / (3 * inside)), nearOne(inside / (inside + own))) : Infinity
}

// How many times wider the outer of two orbits round one mass has to be for both to last. Light bodies clear each other
// past 2 sqrt 3 of their mutual Hill radii (Gladman 1993); a heavy one leaves the other the orbits a planet has in a pair
// of stars, near one of them (nearOne) or round both
function leastRatio (inner: number, outer: number, middle: number) {
  const hill = Math.sqrt(3) * Math.cbrt((inner + outer) / (3 * middle))
  const within = inner / (middle + inner)
  return Math.max(APART, Math.min(hill < 1 ? (1 + hill) / (1 - hill) : Infinity, Math.max(1 / nearOne(outer / (middle + outer)), 1.6 + 4.12 * within - 5.09 * within * within)))
}

/**
 * What pulls a body off the orbit it is laid on, by its place: one that goes round the same beside it, what its own
 * centre goes round, or two holes it is laid too near (-1 what stands in the middle). null where the orbit lasts, or is
 * a passage
 */
export function pulledBy (bodies: Bodies, index: number, centre: Centre): number | null {
  const { hole: held, mass, clear } = centre
  const body = bodies[index]
  if (body.eccentricity >= 1 || (!held && index === 0) || inStead(bodies, index, held)) return null
  const up = above(bodies, index, held)
  if (up < 0 && SLACK * body.closest < clear) return up
  if (farthest(body) > SLACK * holdsTo(bodies, up, centre)) return above(bodies, up, held)
  for (const one of roundOf(bodies, up, held)) {
    if (one === index || bodies[one].eccentricity >= 1) continue
    const [inner, outer] = bodies[one].closest < body.closest ? [one, index] : [index, one]
    const ratio = (bodies[outer].closest - reach(bodies, outer, held)) / (farthest(bodies[inner]) + reach(bodies, inner, held))
    if (!(SLACK * ratio >= leastRatio(bodies[inner].mass, bodies[outer].mass, up < 0 ? mass : bodies[up].mass))) return one
  }
  return null
}

const rounded = (closest: number) => fit('closest', Number(closest.toPrecision(2)))

// The Closest a new body is laid at round the body `up`: the orbit nearest to `start` that lasts beside those there, out
// or in, else the next one out
function freeOrbit (bodies: Bodies, up: number, body: SystemBody, start: number, centre: Centre) {
  const { hole: held, mass, clear } = centre
  const least = Math.max(NEAREST * ((up < 0 ? mass : bodies[up].mass) + body.mass), CLEAR * ((up < 0 ? 0 : bodies[up].radius) + body.radius), up < 0 ? clear : 0)
  const first = Math.max(Math.min(start, holdsTo(bodies, up, centre)), least)
  const lasts = (closest: number) => closest >= least && pulledBy([...bodies, { ...body, closest }], bodies.length, centre) === null
  const past = Math.max(0, ...roundOf(bodies, up, held).filter(one => bodies[one].eccentricity < 1).map(one => farthest(bodies[one]) + reach(bodies, one, held)))
  const widest = Math.max(first, FARTHEST * past)
  for (let ratio = 1; first * ratio <= widest || first / ratio >= least; ratio *= 1.03) {
    if (first * ratio <= widest && lasts(rounded(first * ratio))) return rounded(first * ratio)
    if (lasts(rounded(first / ratio))) return rounded(first / ratio)
  }
  return rounded(Math.max(first, NEXT * past))
}

// ---- What is done to the list ----

// A name no body has. A new body is numbered from 1, "Planet 1", or its name would read as the plain word where it stands
// in a sentence; a copy counts on from the number it was copied with, "Sun" to "Sun 2"
function freeName (bodies: Bodies, name: string, from = 2) {
  const taken = (one: string) => bodies.some(body => body.name === one)
  const plain = name.replace(/ \d+$/, '')
  for (let count = from; ; count++) {
    // Cut to the letters a name holds, its number kept whole
    const next = `${plain.slice(0, NAME_MOST - 4)} ${count}`
    if (!taken(next)) return next
  }
}

const blank = Object.fromEntries(SYSTEM_KEYS.map(key => [key, SYSTEM_FIELDS[key].default])) as unknown as SystemBody

// Looks a new body is given in turn, so those of one system are told apart in the list: a star's heat, a planet's ground
const HEATS = [5800, 3600, 9500, 4600, 14000]
const GROUNDS = ['#5b86b5', '#b5694a', '#d0b083', '#7f9a6b', '#9fc7d6', '#8d7f9f']
const MOON_GROUND = '#a8a49c'
// Each new body starts this far on from the last round the same one: the golden angle, which never lines two up
const APART_DEGREES = 137.5
// The plane the first orbit is laid in, degrees: seen aslant, so that a body passes before and behind what it goes round
const FIRST_TILT = 60
const angle = (degrees: number) => Math.round(((degrees + 180) % 360 + 360) % 360 - 180)

export interface Added {
  bodies: SystemBody[]
  index: number
}

/** The body a new one of a kind goes round, by its place (-1 the centre), beside the body opened: a star the centre, a planet the star it belongs to, a moon its planet; null where there is none */
export function homeOf (bodies: Bodies, kind: BodyKind, opened: number, held: boolean): number | null {
  const centre = held || bodies.length === 0 ? -1 : 0
  if (kind === 'star') return centre
  if (kind === 'moon') {
    if (opened < 0) return null
    const own = kindOf(bodies, opened, held)
    return own === 'planet' ? opened : own === 'moon' ? above(bodies, opened, held) : null
  }
  // Up from the opened body to the first star
  for (let up = opened; up >= 0; up = above(bodies, up, held)) if (kindOf(bodies, up, held) === 'star') return inStead(bodies, up, held) ? centre : up
  return centre
}

/** A list with a new body of a kind in it, round `home` */
export function add (bodies: Bodies, kind: BodyKind, home: number, centre: Centre): Added {
  const { hole: held, mass } = centre
  const beside = roundOf(bodies, home, held)
  const like = bodies[beside[beside.length - 1]] ?? bodies[home]
  const own: Partial<SystemBody> = kind === 'star'
    ? bodies.length === 0 && !held
      ? { mass: 1, radius: 0.8 }
      : { mass: 0.3, radius: 0.35 }
    : kind === 'planet'
      ? { mass: 0.005 * (home < 0 ? mass || 1 : bodies[home].mass), radius: home < 0 ? 0.1 : Math.min(0.3 * bodies[home].radius, 0.1), color: GROUNDS[bodies.filter((_, place) => kindOf(bodies, place, held) === 'planet').length % GROUNDS.length] }
      : { mass: 0, radius: Math.max(0.28 * bodies[home].radius, 0.01), color: MOON_GROUND }
  const body: SystemBody = {
    ...blank,
    ...own,
    name: freeName(bodies, { star: 'Star', planet: 'Planet', moon: 'Moon' }[kind], 1),
    round: home < 0 ? '' : bodies[home].name,
    // In the plane of the last that goes round the same body, else of that body's own orbit
    tilt: like?.tilt ?? FIRST_TILT,
    node: like?.node ?? 0,
    phase: beside.length === 0 ? 0 : angle(bodies[beside[beside.length - 1]].phase + APART_DEGREES),
    heat: kind === 'star' ? HEATS[bodies.filter(one => one.heat > 0).length % HEATS.length] : 0
  }
  body.mass = fit('mass', body.mass)
  body.radius = fit('radius', body.radius)
  const start = home < 0 ? Math.max(FIRST_ROUND_HOLE[kind], kind === 'star' ? ROOM_FOR_PLANETS * centre.clear : 0) : FIRST * bodies[home].radius + body.radius
  body.closest = freeOrbit(bodies, home, body, start, centre)
  return { bodies: [...bodies, body], index: bodies.length }
}

/** A list with a copy of a body after it, on the nearest free orbit: two bodies in one place are one at once */
export function duplicate (bodies: Bodies, index: number, centre: Centre): Added {
  const { hole: held } = centre
  const body = bodies[index]
  // The body at the centre has no orbit to stand beside: its copy goes round it
  const middle = !held && index === 0
  const up = middle ? 0 : above(bodies, index, held)
  const copy: SystemBody = {
    ...body,
    // One stands in a hole's place: its copy goes round the center, as heavy as an orbit beside it lasts
    ...(inStead(bodies, index, held) ? { stead: 'orbit', mass: Math.max(body.mass, 0.3), closest: 7, tilt: FIRST_TILT } : {}),
    name: freeName(bodies, body.name),
    round: up < 0 ? '' : bodies[up].name,
    phase: body.eccentricity < 1 ? angle(body.phase + APART_DEGREES) : body.phase
  }
  copy.closest = copy.eccentricity < 1
    ? freeOrbit(bodies, up, copy, middle ? (FIRST + 1) * body.radius : copy.closest, centre)
    : rounded(NEXT * body.closest)
  return { bodies: [...bodies.slice(0, index + 1), copy, ...bodies.slice(index + 1)], index: index + 1 }
}

/**
 * A list without a body. What went round it goes on round what it went round, along the orbit it had and as far out from
 * it as they stood from it: left at their own distance they would fall into the one they now go round.
 */
export function takeAway (bodies: Bodies, index: number, held: boolean): SystemBody[] {
  const gone = bodies[index]
  const centre = !held && index === 0
  return bodies.filter((_, place) => place !== index).map((body) => {
    if (body.round !== gone.name) return body
    if (centre) return { ...body, round: '' }
    const { eccentricity, tilt, node, turn, phase } = gone
    return { ...body, round: gone.round, closest: fit('closest', gone.closest + body.closest), eccentricity, tilt, node, turn, phase }
  })
}

/** A list with a body under another name, which those that go round it follow */
export const rename = (bodies: Bodies, index: number, name: string): SystemBody[] =>
  bodies.map((body, place) => place === index ? { ...body, name } : body.round === bodies[index].name ? { ...body, round: name } : body)

/** The farthest from its closest a passage's phase goes on its slider, degrees; 180 round an orbit that closes */
export const widestPhase = (eccentricity: number) => eccentricity < 1 ? 180 : Math.ceil(farthestPhase(eccentricity) - 1e-6) - 1

/** A list with one field of a body moved; an orbit opened into a passage keeps its phase to where the passage reaches */
export function setField (bodies: Bodies, index: number, key: SystemKey, value: string | number): SystemBody[] {
  return bodies.map((body, place) => {
    if (place !== index) return body
    const next = { ...body, [key]: value } as SystemBody
    const widest = widestPhase(next.eccentricity)
    return Math.abs(next.phase) > widest ? { ...next, phase: Math.sign(next.phase) * widest } : next
  })
}

/** A list with a body in a hole's stead, or back on its orbit; one stands there at a time, so the one it finds there goes to its own */
export const toStead = (bodies: Bodies, index: number, stead: SystemStead): SystemBody[] =>
  bodies.map((body, place) => place === index ? { ...body, stead } : stead !== 'orbit' && body.stead === stead ? { ...body, stead: 'orbit' } : body)

/** A list with a body first in it, which stands at the centre where no hole does */
export const toCentre = (bodies: Bodies, index: number): SystemBody[] => [bodies[index], ...bodies.filter((_, place) => place !== index)]

export const isFull = (bodies: Bodies) => bodies.length >= SYSTEM_MOST
