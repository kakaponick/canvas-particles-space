// What a setting needs to act, read off its spec's gate and mode: the one reading of those two fields that
// window.space.set and a film's plan tell an agent `inert` from. A gate enters a spec only once the picture
// holds it (scripts/gates.mjs: the setting at both its ends with its gate shut draws the same frame, and with
// it open does not), since an `inert` drawn from a wrong gate tells an agent a knob that acts does nothing
import {
  PLAIN_SETTING_GATES, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_TEXT_SPECS, readGate,
  type SettingMode
} from './simulation_specs'

// The specs by any key, straight from their tables: the panel's rows read their gates here too
// (setting_inert.ts), and the agent API's readers (agent_values.ts) stay out of the page's first script
const SPECS: readonly Record<string, { gate?: readonly string[], mode?: SettingMode }>[] =
  [SIMULATION_SETTING_SPECS, SIMULATION_COLOR_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_TEXT_SPECS]

// A setting that changes nothing where it was set, and what it waits for: '3D off only', '3D on only', or
// 'needs <key>' ('needs a or b' for either, 'needs <key> off' for one that must be off)
export interface Inert {
  key: string
  because: string
}

// The entries a setting needs to act, its mode among them as the switch it is read on
export function needsOf (key: string): readonly string[] {
  const spec = SPECS.find(specs => key in specs)?.[key]
  const gate = spec?.gate ?? PLAIN_SETTING_GATES[key] ?? []
  const mode = spec?.mode
  return mode === undefined ? gate : [...gate, mode === '3d' ? 'threeD' : '!threeD']
}

// On as a gate reads it: true, a number other than 0, text that is not empty
export const isOn = (value: unknown) => value !== 0 && value !== false && value !== '' && value !== undefined && value !== null

export const entryOpen = (entry: string, read: (key: string) => unknown) =>
  readGate(entry).some(({ key, on }) => isOn(read(key)) === on)

export function becauseOf (entry: string) {
  if (entry === 'threeD') return '3D on only'
  if (entry === '!threeD') return '3D off only'
  return `needs ${readGate(entry).map(({ key, on }) => on ? key : `${key} off`).join(' or ')}`
}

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
