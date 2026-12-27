// What a setting needs to act, read off its spec's gate: the one reading of that field that window.space.set
// and a film's plan tell an agent `inert` from. A gate enters a spec only once the picture holds it
// (scripts/gates.mjs: the setting at both its ends with its gate shut draws the same frame, and with it open
// does not), since an `inert` drawn from a wrong gate tells an agent a knob that acts does nothing
import {
  PLAIN_SETTING_GATES, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS, readGate,
  type SimulationSystemSpec
} from './simulation_specs'

// The specs by any key, straight from their tables: the panel's rows read their gates here too
// (setting_inert.ts), and the agent API's readers (agent_values.ts) stay out of the page's first script
const SPECS: readonly Record<string, { gate?: readonly string[] }>[] =
  [SIMULATION_SETTING_SPECS, SIMULATION_COLOR_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SYSTEM_SPECS as Record<string, SimulationSystemSpec>, SIMULATION_TEXT_SPECS]

// A setting that changes nothing where it was set, and what it waits for: 'needs <key>' ('needs a or b' for
// either, 'needs <key> off' for one that must be off)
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

export const entryOpen = (entry: string, read: (key: string) => unknown) =>
  readGate(entry).some(({ key, on }) => isOn(read(key)) === on)

export const becauseOf = (entry: string) =>
  `needs ${readGate(entry).map(({ key, on }) => on ? key : `${key} off`).join(' or ')}`

// The first entry that holds a setting back where `read` gives the settings, or null while it acts
export function shutBy (key: string, read: (key: string) => unknown) {
  return needsOf(key).find(entry => !entryOpen(entry, read)) ?? null
}

// The settings of a list that change nothing in one state of the scene
export function inertIn (keys: readonly string[], read: (key: string) => unknown): Inert[] {
  const inert: Inert[] = []
  for (const key of keys) {
    const entry = shutBy(key, read)
    if (entry !== null) inert.push({ key, because: becauseOf(entry) })
  }
  return inert
}

// The settings of a list that change nothing at any of the moments given: a film's, read at every second its
// tracks can open a gate at. The reason is an entry shut at every moment where one is, else the first moment's
export function inertThroughout (keys: readonly string[], moments: readonly ((key: string) => unknown)[]): Inert[] {
  const inert: Inert[] = []
  for (const key of keys) {
    const needs = needsOf(key)
    if (needs.length === 0) continue
    if (moments.some(read => needs.every(entry => entryOpen(entry, read)))) continue
    const always = needs.find(entry => moments.every(read => !entryOpen(entry, read)))
    inert.push({ key, because: becauseOf(always ?? shutBy(key, moments[0]) ?? needs[0]) })
  }
  return inert
}
