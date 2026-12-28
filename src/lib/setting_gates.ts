// What a setting needs to act, read off its spec's gate: the one reading of that field that window.space.set
// and a film's plan tell an agent `inert` from. A gate enters a spec only once the picture holds it
// (scripts/gates.mjs: the setting at both its ends with its gate shut draws the same frame, and with it open
// does not), since an `inert` drawn from a wrong gate tells an agent a knob that acts does nothing
import {
  PLAIN_SETTING_GATES, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS, readGate,
  type GatePart, type SimulationSystemSpec
} from './simulation_specs'
import { SYSTEM_FIELDS, hasFace } from './star_system'

// The specs by any key, straight from their tables: the panel's rows read their gates here too
// (setting_inert.ts), and the agent API's readers (agent_values.ts) stay out of the page's first script
const SPECS: readonly Record<string, { gate?: readonly string[] }>[] =
  [SIMULATION_SETTING_SPECS, SIMULATION_COLOR_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SYSTEM_SPECS as Record<string, SimulationSystemSpec>, SIMULATION_TEXT_SPECS]

// A setting that changes nothing where it was set, and what it waits for: 'needs <key>' ('needs a or b' for
// either, 'needs <key> off' for one that must be off, 'needs <key> below 1' for one that must stand lower)
export interface Inert {
  key: string
  because: string
}

// The spring that carries the page's hole to the cursor and back (stepSpring in black_hole_motion.ts). A film's hole
// stands at its keys, so in a film these change nothing whatever else is set, which no gate can say: its plan tells
// them inert (film.ts), and their rows are dim while the deck stands for it (useIdleInFilm of setting_inert.ts)
export const HOLE_SPRING: readonly string[] = ['followFrequency', 'followDamping']

// The entries a setting needs to act
export const needsOf = (key: string): readonly string[] =>
  SPECS.find(specs => key in specs)?.[key].gate ?? PLAIN_SETTING_GATES[key] ?? []

// On as a gate reads it: true, a number other than 0, text that is not empty
export const isOn = (value: unknown) => value !== 0 && value !== false && value !== '' && value !== undefined && value !== null

type Read = (key: string) => unknown

// Whether a value stands where a part of an entry asks it to
export const partStands = ({ on, below, face }: GatePart, value: unknown) =>
  face !== undefined ? typeof value === 'string' && hasFace(value, face) : below === undefined ? isOn(value) === on : typeof value === 'number' && value < below

// Whether a part opens its entry. A setting held back itself draws the same at every value, so it is as good as off and as
// low: it opens nothing that needs it on (the ring's width, with a ring and no hole to have it), and all that needs it off
// or below a number (Front Depth, whatever Ray Image says with the lens off). `asked`: the settings this is asked for, which
// may take any value, so what waits for one of them is not held back by it (a shape waits for its letters and they for it)
const partOpen = (part: GatePart, read: Read, asked: readonly string[]) => {
  if (asked.includes(part.key)) return true
  const held = shutBy(part.key, read, asked) !== null
  return part.on && part.below === undefined ? !held && partStands(part, read(part.key)) : held || partStands(part, read(part.key))
}

const entryOpen = (entry: string, read: Read, asked: readonly string[]) => readGate(entry).some(part => partOpen(part, read, asked))

export const becauseOf = (entry: string) =>
  `needs ${readGate(entry).map(({ key, on, below, face }) => face !== undefined ? face in SYSTEM_FIELDS.face.options ? `a body of ${key} with "face": "${face}"` : `a ${face} in ${key}` : below !== undefined ? `${key} below ${below}` : on ? key : `${key} off`).join(' or ')}`

// What a shut entry waits for: the entry, and in the place of a setting it needs that is on and held back, what that one
// waits for
function rootOf (entry: string, read: Read, asked: readonly string[]): string {
  const roots = readGate(entry).map(({ key, on, below, face }, index) =>
    (on && below === undefined && face === undefined && isOn(read(key)) ? shutBy(key, read, asked) : null) ?? entry.split('|')[index])
  return [...new Set(roots.flatMap(root => root.split('|')))].join('|')
}

// The entry that holds a setting back where `read` gives the settings, its own or that of a setting it needs; null while it acts
export function shutBy (key: string, read: Read, above: readonly string[] = []): string | null {
  const needs = needsOf(key)
  if (needs.length === 0) return null
  const asked = [...above, key]
  const shut = needs.find(entry => !entryOpen(entry, read, asked))
  return shut === undefined ? null : rootOf(shut, read, asked)
}

// The same over the moments of a film, read at every second its tracks can open a gate at: null where the setting acts at any
// of them, else an entry shut at every moment where one is, else the first moment's
export function shutThroughout (key: string, moments: readonly Read[]) {
  if (moments.some(read => shutBy(key, read) === null)) return null
  const always = needsOf(key).find(entry => moments.every(read => !entryOpen(entry, read, [key])))
  return always === undefined ? shutBy(key, moments[0]) : rootOf(always, moments[0], [key])
}

// Every setting a setting's gate is read on, those its own settings wait for among them
export function gateKeysOf (key: string, found = new Set<string>()) {
  for (const { key: needed } of needsOf(key).flatMap(readGate)) {
    if (found.has(needed)) continue
    found.add(needed)
    gateKeysOf(needed, found)
  }
  return found
}

// The settings of a list that change nothing in one state of the scene
export function inertIn (keys: readonly string[], read: Read): Inert[] {
  const inert: Inert[] = []
  for (const key of keys) {
    const entry = shutBy(key, read)
    if (entry !== null) inert.push({ key, because: becauseOf(entry) })
  }
  return inert
}

// The settings of a list that change nothing at any moment of a film (shutThroughout)
export function inertThroughout (keys: readonly string[], moments: readonly Read[]): Inert[] {
  const inert: Inert[] = []
  for (const key of keys) {
    const entry = shutThroughout(key, moments)
    if (entry !== null) inert.push({ key, because: becauseOf(entry) })
  }
  return inert
}
