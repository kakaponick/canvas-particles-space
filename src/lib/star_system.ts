// A star system as it is written (Star System): its stars, planets and moons, each a body of the list with its mass, its
// size, the orbit it is laid on and its light. What moves them is system_motion.ts's, what draws them system_pass.ts's.
// This module only reads and writes the list, with no canvas and no clock, so the agent API, films, the panel and the
// audit read one table of fields (SYSTEM_FIELDS): what a body holds, its range and its default.
//
// The setting holds the list as one text, JSON of an array of bodies, each with its name and the fields that differ from
// their defaults, in the table's order (writeStarSystem), so two lists that say the same are one text; '' is no system.
// An agent and a film may hand the array itself.
//
//   [{"name":"Sun","mass":1,"radius":1.2,"heat":5800},{"name":"Earth","closest":6,"color":"#4f7fb0"}]
//
// - A body goes round the centre, or round the body its `round` names. The centre is the black hole, a pair's centre of
//   mass; with no hole (Black Hole Size 0) it is the list's first body, whose own orbit is then not read.
// - Those that go round one body are laid from the nearest out, each round the centre of mass of all inside it (Jacobi's
//   coordinates): a planet farther out than two stars goes round both. One that only passes (Eccentricity from 1 up) is
//   laid last, round them all.
// - A body may stand in a hole's stead (Stands) in place of on an orbit: in the main hole's, or in the second's. There it is
//   the hole's mass with a surface in the horizon's place: its place, its mass and its spin are the hole's (Black Hole Size,
//   Companion Size), and of its row its Radius, its face and its Light count. What goes round it goes round the centre.
//   A stead is there while its hole has a size (steadOf): with none the body goes on its orbit as any other does.
// - What its face is (Face): a star or a world, as its Temperature says, or one drawn with a look of its own, whose settings
//   are the scene's, one look of a kind (a neutron star's in the Neutron Star category, a planet's map in the Planet category, a near star's granules, spots and corona in the Sun's). A neighbour star is a star so near what it
//   goes round that it is drawn out into a drop and, where its Radius fills its lobe, feeds it (donor.ts, the Neighbour Star category).

/** The most bodies a system holds: the step's table of them (step_system.ts), read by every particle, and the passes that draw them end here. */
export const SYSTEM_MOST = 16
/** The longest text a list is written in, sixteen bodies with every field written out several times over. */
export const SYSTEM_TEXT_LIMIT = 20_000
export const NAME_MOST = 24

/** What a body's face is: a star or a world by its Temperature, or a look of its own. */
export type SystemFace = 'plain' | 'neutron' | 'planet' | 'donor' | 'sun' | 'earth'
/** Where a body stands: on its orbit, or in the main or the second hole's stead. */
export type SystemStead = 'orbit' | 'main' | 'second'

/** A body of the system, every field told. */
export interface SystemBody {
  name: string
  face: SystemFace
  mass: number
  radius: number
  stead: SystemStead
  round: string
  closest: number
  eccentricity: number
  tilt: number
  node: number
  turn: number
  phase: number
  heat: number
  color: string
  light: number
}

/** What a field's number counts, of SETTING_UNITS' words (simulation_specs.ts). */
export type SystemUnit = 'times' | 'radii' | 'none' | 'deg' | 'kelvin'

/**
 * A field that is a number: its range, the step the panel moves it by, its default and what it counts. What a field means
 * stands with the settings' own texts (SYSTEM_FIELD_DESCRIPTIONS of setting_descriptions.ts), which the page's first
 * script leaves out.
 */
export interface SystemNumber {
  readonly kind: 'number'
  readonly label: string
  readonly min: number
  readonly max: number
  readonly step: number
  readonly default: number
  readonly unit: SystemUnit
  readonly digits: number
  // How the panel spreads the range along its track (SimulationSettingSpec's)
  readonly curve?: number
  readonly hint: string
}
export interface SystemWord {
  readonly kind: 'name' | 'body' | 'color'
  readonly label: string
  readonly default: string
  readonly hint: string
}
/** A field that is one of a few words, each with the name the panel shows for it. */
export interface SystemChoice<Value extends string = string> {
  readonly kind: 'choice'
  readonly label: string
  readonly default: Value
  readonly options: Readonly<Record<Value, string>>
  readonly hint: string
}
export type SystemField = SystemNumber | SystemWord | SystemChoice
export type SystemKey = keyof SystemBody
export type SystemNumberKey = { [key in SystemKey]: SystemBody[key] extends number ? key : never }[SystemKey]

const number = (
  label: string, min: number, max: number, step: number, initial: number, unit: SystemUnit, digits: number, hint: string, curve?: number
): SystemNumber => ({ kind: 'number', label, min, max, step, default: initial, unit, digits, hint, curve })

// The fields of a body, in the order they are written and shown. A range ends where nature's does, or where the picture
// stops changing: a star ten times a stellar hole's mass and a body as wide as the frame's reach; an orbit within the
// reach of the frame (the other lengths' own end); a passage at Eccentricity 20 bends by under 6 degrees and one faster is
// a straight line; the hottest white dwarfs' faces
export const SYSTEM_FIELDS = {
  name: { kind: 'name', label: 'Name', default: '', hint: 'Shown in other bodies\' Goes Round list' },
  face: { kind: 'choice', label: 'Face', default: 'plain', options: { plain: 'star or world', neutron: 'neutron star', planet: 'mapped planet', donor: 'neighbour star', sun: 'near star', earth: 'real Earth' }, hint: 'What it is to look at' } as SystemChoice<SystemFace>,
  mass: number('Mass', 0, 100, 0.0001, 0.001, 'times', 4, 'In masses of the main black hole', 6),
  radius: number('Radius', 0, 1000, 0.01, 0.3, 'radii', 2, 'How large it is, in hole radii', 5),
  stead: {
    kind: 'choice', label: 'Stands', default: 'orbit', options: { orbit: 'on its orbit', main: 'in the hole\'s place', second: 'in the second hole\'s' },
    hint: 'On its orbit, or in place of a hole'
  } as SystemChoice<SystemStead>,
  round: { kind: 'body', label: 'Goes Round', default: '', hint: 'What it orbits: a body, or the center' },
  closest: number('Closest', 0.01, 1000, 0.01, 8, 'radii', 2, 'How near it gets to what it orbits, in r', 4),
  eccentricity: number('Eccentricity', 0, 20, 0.01, 0, 'none', 2, '0 = circle; 1 and up = flies by once', 3),
  tilt: number('Tilt', 0, 180, 1, 0, 'deg', 0, 'Front view: 0° = face-on · 90° = edge-on'),
  node: number('Tilt Toward', -180, 180, 1, 0, 'deg', 0, 'Side tipped away: 0° = top · 90° = left'),
  turn: number('Orbit Turn', -180, 180, 1, 0, 'deg', 0, 'Turns the orbit and its nearest point'),
  phase: number('Phase', -180, 180, 1, 0, 'deg', 0, 'Where it starts, from the nearest point'),
  heat: number('Temperature', 0, 100000, 10, 0, 'kelvin', 0, 'Surface heat in K; 0 = not a star', 3),
  color: { kind: 'color', label: 'Color', default: '#c0a890', hint: 'Its color where a star lights it' },
  light: number('Light', 0, 100, 0.01, 1, 'times', 2, 'Its brightness; 1 = real', 4)
} as const satisfies { readonly [key in SystemKey]: SystemField }

export const SYSTEM_KEYS = Object.keys(SYSTEM_FIELDS) as SystemKey[]

const refuse = (message: string): never => { throw new Error(message) }

// The field's value as it was written, held to its kind and range; `where` names the place for the mistake's message
function readField (key: SystemKey, value: unknown, where: string): string | number {
  const field: SystemField = SYSTEM_FIELDS[key]
  if (field.kind === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < field.min || value > field.max) {
      refuse(`${where}.${key} takes a number from ${field.min} to ${field.max}, got ${JSON.stringify(value)}`)
    }
    return value as number
  }
  if (typeof value !== 'string') return refuse(`${where}.${key} takes text, got ${JSON.stringify(value)}`)
  if (field.kind === 'color') {
    return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : refuse(`${where}.${key} takes a colour as '#rrggbb', got ${JSON.stringify(value)}`)
  }
  const text = value.trim()
  if (field.kind === 'choice') {
    return text in field.options ? text : refuse(`${where}.${key} takes one of ${Object.keys(field.options).map(name => `"${name}"`).join(', ')}, got ${JSON.stringify(value)}`)
  }
  return text.length <= NAME_MOST ? text : refuse(`${where}.${key} holds at most ${NAME_MOST} letters, got ${text.length}`)
}

/** The widest angle from its closest a body on an orbit of this eccentricity reaches, degrees: 180 round an orbit that closes. */
export const farthestPhase = (eccentricity: number) => eccentricity < 1 ? 180 : Math.acos(-1 / eccentricity) * 180 / Math.PI

// A list as it was handed, an array of objects, as bodies with every field told. Throws with what to write instead
function readBodies (list: unknown): SystemBody[] {
  if (!Array.isArray(list)) return refuse(`a star system is a list of bodies, e.g. [{"name":"Sun","heat":5800},{"name":"Earth","closest":6}], got ${JSON.stringify(list)?.slice(0, 80)}`)
  if (list.length > SYSTEM_MOST) refuse(`a star system holds at most ${SYSTEM_MOST} bodies, got ${list.length}`)
  const bodies = list.map((entry: unknown, index) => {
    const where = `body ${index + 1}`
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return refuse(`${where} is not an object of fields: ${SYSTEM_KEYS.join(', ')}`)
    const written = entry as Record<string, unknown>
    for (const key of Object.keys(written)) {
      if (!(key in SYSTEM_FIELDS)) refuse(`${where} has no field "${key}"; a body's fields: ${SYSTEM_KEYS.join(', ')}`)
    }
    const body = Object.fromEntries(SYSTEM_KEYS.map(key => [key, key in written ? readField(key, written[key], where) : SYSTEM_FIELDS[key].default])) as unknown as SystemBody
    // A body with no name takes its place's, so another may name it
    if (body.name === '') body.name = `Body ${index + 1}`
    return body
  })
  const places = new Map<string, number>()
  bodies.forEach((body, index) => {
    if (places.has(body.name)) refuse(`two bodies are named "${body.name}": each needs a name of its own`)
    places.set(body.name, index)
  })
  for (const stead of ['main', 'second'] as const) {
    const there = bodies.filter(body => body.stead === stead)
    if (there.length > 1) refuse(`"${there[0].name}" and "${there[1].name}" both stand in the ${stead} hole's stead: one body stands there`)
  }
  for (const body of bodies) {
    if (body.round !== '' && !places.has(body.round)) refuse(`"${body.name}" goes round "${body.round}", which no body of the list is named; the bodies: ${[...places.keys()].join(', ')}, or '' for the centre`)
    // Up the bodies it goes round: a chain longer than the list comes back on itself
    let above = body
    for (let steps = 0; above.round !== ''; steps++) {
      if (steps >= bodies.length) refuse(`"${body.name}" goes round itself, through "${body.round}"`)
      above = bodies[places.get(above.round)!]
    }
    const widest = farthestPhase(body.eccentricity)
    if (body.eccentricity >= 1 && Math.abs(body.phase) >= widest) {
      refuse(`"${body.name}" passes once (eccentricity ${body.eccentricity}), so its phase lies between ${-Math.floor(widest * 10) / 10} and ${Math.floor(widest * 10) / 10}, got ${body.phase}`)
    }
  }
  return bodies
}

/** The list's one text: each body's name and what differs from its default, in the fields' order; '' for none. */
export function writeStarSystem (bodies: readonly SystemBody[]) {
  if (bodies.length === 0) return ''
  return JSON.stringify(bodies.map(body => Object.fromEntries(
    SYSTEM_KEYS.filter(key => key === 'name' || body[key] !== SYSTEM_FIELDS[key].default).map(key => [key, body[key]])
  )))
}

// The last lists read, by their text: every frame asks for the one it stands under, and a film's track goes between a few
const read = new Map<string, readonly SystemBody[]>()
const READ_MOST = 8
const NONE: readonly SystemBody[] = []

/** The bodies of the list written as `written`, the same array for the same text. Throws with what to write instead. */
export function readStarSystem (written: string): readonly SystemBody[] {
  if (written === '') return NONE
  const known = read.get(written)
  if (known) return known
  if (written.length > SYSTEM_TEXT_LIMIT) refuse(`a star system is at most ${SYSTEM_TEXT_LIMIT} letters, got ${written.length}`)
  let list: unknown
  try {
    list = JSON.parse(written)
  } catch {
    refuse('a star system is written as JSON, a list of bodies: [{"name":"Sun","heat":5800},{"name":"Earth","closest":6}]')
  }
  const bodies = readBodies(list)
  if (read.size >= READ_MOST) read.delete(read.keys().next().value!)
  read.set(written, bodies)
  return bodies
}

/** A list as its one text, from the text or from the array itself. Throws with what to write instead. */
export const starSystemText = (value: unknown) =>
  writeStarSystem(typeof value === 'string' ? (value.trim() === '' ? NONE : readStarSystem(value.trim())) : readBodies(value))

// Whether a body's Radius moves nothing: in a hole's stead it is the surface alone, and a neighbour star is no larger than its
// lobe, so it may swell until it fills that
const sizeAlone = (body: SystemBody) => body.stead !== 'orbit' || body.face === 'donor'

// What a film eases of a body from one list to the next: its light, its heat and a size that moves nothing. The rest lays its orbit,
// which a change begins anew
const eases = (key: SystemKey, one: SystemBody, other: SystemBody) =>
  key === 'light' || (key === 'heat' && one.heat > 0 && other.heat > 0) || (key === 'radius' && one.face === other.face && sizeAlone(one))

/**
 * The list `share` of the way from one to the next, as a film's track has it between two keys: null where the two are other
 * bodies, or the same on other orbits, which switches at the key's second.
 */
export function betweenSystems (from: string, to: string, share: number): string | null {
  const one = readStarSystem(from)
  const other = readStarSystem(to)
  if (one.length === 0 || one.length !== other.length) return null
  for (let i = 0; i < one.length; i++) for (const key of SYSTEM_KEYS) if (one[i][key] !== other[i][key] && !eases(key, one[i], other[i])) return null
  return writeStarSystem(one.map((body, i) => {
    const next = { ...body }
    for (const key of ['light', 'heat', 'radius'] as const) next[key] = body[key] + (other[i][key] - body[key]) * share
    return next
  }))
}

const NONE_PASTED = 'The clipboard holds no star system. Copy one from the menu of the Bodies row in Star System'

/**
 * The star system a pasted text holds, as its one text: the list, or a film's keyframe of it (clipText in
 * film_timeline.ts), the first of several. For any other text `why` says what is wrong with it, to whoever pasted it
 */
export function pastedSystem (text: string): { system: string, why?: undefined } | { system?: undefined, why: string } {
  let held: unknown
  try {
    held = JSON.parse(text)
  } catch {
    return { why: NONE_PASTED }
  }
  const keys = (held as { keyframes?: { starSystem?: unknown } } | null)?.keyframes?.starSystem
  if (Array.isArray(keys)) held = Array.isArray(keys[0]) ? keys[0][1] : undefined
  if (!Array.isArray(held)) return { why: NONE_PASTED }
  try {
    return { system: starSystemText(held) }
  } catch (error) {
    // What follows the mistake is told to whoever writes the list by its fields
    const [mistake] = (error instanceof Error ? error.message : String(error)).split('; ')
    return { why: `The list of bodies on the clipboard has a mistake: ${mistake}. Correct it, or copy another` }
  }
}

/** Whether a text is a star system as written ('' included: none). */
export function isStarSystem (value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    readStarSystem(value)
    return true
  } catch {
    return false
  }
}

/** The body that stands in a hole's stead by the list written as `written`, whether or not the hole is there; null where none does. */
export function bodyInStead (written: string, stead: SystemStead) {
  if (written === '') return null
  const bodies = readStarSystem(written)
  for (let i = 0; i < bodies.length; i++) if (bodies[i].stead === stead) return bodies[i]
  return null
}

/** Whether a body gives no light of its own: a planet or a moon, whatever face it wears. */
export const isWorld = (body: SystemBody) => body.face === 'planet' || body.face === 'earth' || (body.face !== 'neutron' && body.face !== 'sun' && body.heat === 0)

/** What a gate asks of a list whose worlds of a face a sun of their own lights, a mapped planet's (planet_turn.ts) or the real
 *  Earth's (earth.ts), which lights the list before a planet's: a body of that face, and no star. */
const SUNLESS = / without a star$/

/** Whether a body of the list written as `written` has a face of the kind `face`. */
export function hasFace (written: string, face: string) {
  if (written === '') return false
  const bodies = readStarSystem(written)
  if (SUNLESS.test(face)) {
    const world = face.replace(SUNLESS, '')
    return bodies.some(body => body.face === world) && bodies.every(isWorld) && (world === 'earth' || !bodies.some(body => body.face === 'earth'))
  }
  for (let i = 0; i < bodies.length; i++) if (bodies[i].face === face) return true
  return false
}

/**
 * The row of the list that is the real Earth, painted by its own painter and flown round: the first of that face that stands in the
 * stead of no hole there is; -1 where none does. One in a hole's stead has the hole's mass, whose bend of light the painter does not
 * know: it wears a planet's map.
 */
export function flownEarth (state: { readonly starSystem: string, readonly blackHoleSize: number, readonly companionSize: number }) {
  if (state.starSystem === '') return -1
  const bodies = readStarSystem(state.starSystem)
  for (let i = 0; i < bodies.length; i++) {
    const { face, stead } = bodies[i]
    if (face === 'earth' && !(state.blackHoleSize > 0 && (stead === 'main' || (stead === 'second' && state.companionSize > 0)))) return i
  }
  return -1
}

/** Whether the list's first body is a globe with a map that stands at the centre with no hole: the camera circles it */
export const globeAlone = (state: { blackHoleSize: number, starSystem: string }) =>
  state.blackHoleSize <= 0 && state.starSystem !== '' && readStarSystem(state.starSystem)[0]?.face === 'planet'

/** Whether a body of the list may wear a planet's map: a mapped planet, a second real Earth, or one beside a hole, in its stead or behind it. */
export function wearsMap (written: string, holed: boolean) {
  if (written === '') return false
  let earths = holed ? 1 : 0
  for (const { face } of readStarSystem(written)) if (face === 'planet' || (face === 'earth' && ++earths > 1)) return true
  return false
}

/** Whether two lists lay the same bodies on the same orbits, whatever their light, their colours and their names, and a size that moves nothing. */
export function sameOrbits (one: readonly SystemBody[], other: readonly SystemBody[]) {
  if (one === other) return true
  if (one.length !== other.length) return false
  const place = (list: readonly SystemBody[], name: string) => list.findIndex(body => body.name === name)
  return one.every((body, index) => {
    const beside = other[index]
    return body.stead === beside.stead && body.mass === beside.mass && (body.radius === beside.radius || (sizeAlone(body) && sizeAlone(beside))) && body.closest === beside.closest && body.eccentricity === beside.eccentricity &&
      body.tilt === beside.tilt && body.node === beside.node && body.turn === beside.turn && body.phase === beside.phase &&
      place(one, body.round) === place(other, beside.round)
  })
}
