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

/** The most bodies a system holds: the step's table of them (step_system.ts), read by every particle, and the passes that draw them end here. */
export const SYSTEM_MOST = 16
/** The longest text a list is written in, sixteen bodies with every field written out several times over. */
export const SYSTEM_TEXT_LIMIT = 20_000
export const NAME_MOST = 24

/** A body of the system, every field told. */
export interface SystemBody {
  name: string
  mass: number
  radius: number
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
export type SystemField = SystemNumber | SystemWord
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
  mass: number('Mass', 0, 100, 0.0001, 0.001, 'times', 4, 'In masses of the main black hole', 6),
  radius: number('Radius', 0, 1000, 0.01, 0.3, 'radii', 2, 'How large it is, in hole radii', 5),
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

/** Whether two lists lay the same bodies on the same orbits, whatever their light, their colours and their names. */
export function sameOrbits (one: readonly SystemBody[], other: readonly SystemBody[]) {
  if (one === other) return true
  if (one.length !== other.length) return false
  const place = (list: readonly SystemBody[], name: string) => list.findIndex(body => body.name === name)
  return one.every((body, index) => {
    const beside = other[index]
    return body.mass === beside.mass && body.radius === beside.radius && body.closest === beside.closest && body.eccentricity === beside.eccentricity &&
      body.tilt === beside.tilt && body.node === beside.node && body.turn === beside.turn && body.phase === beside.phase &&
      place(one, body.round) === place(other, beside.round)
  })
}
