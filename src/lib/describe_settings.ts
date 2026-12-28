// What window.space.describe gives: every simulation setting with what the registry knows of it, the whole
// list or the part of it asked for. It reads the settings it is handed and nothing of the page, so the audit
// (.claude/skills/space-scene/scripts/audit.mjs) runs it in Node and holds its answers to their size.
import { ALL_SETTING_KEYS, COLORS, SHAPES, SLIDERS, SYSTEMS, TEXTS, fail, pickKeys, sliderName } from './agent_values'
import {
  SIMULATION_COLOR_DESCRIPTIONS, SIMULATION_PLAIN_DESCRIPTIONS, SIMULATION_SETTING_DESCRIPTIONS, SIMULATION_SHAPE_DESCRIPTIONS,
  SIMULATION_SWITCH_DESCRIPTIONS, SIMULATION_SYSTEM_DESCRIPTIONS, SIMULATION_TEXT_DESCRIPTIONS
} from './setting_descriptions'
import { bodyLife, lifeOf, settingLife } from './life_size'
import type { SimulationSettings } from './simulation_presets'
import {
  PLAIN_SETTING_CATEGORIES, PLAIN_SETTING_GATES, SETTINGS_CATEGORY_IDS, SETTING_UNITS, SIMULATION_PLAIN_KEYS, SIMULATION_SWITCH_KEYS, realAt, type SettingUnit
} from './simulation_specs'
import { readStarSystem } from './star_system'

// What to describe. Each part narrows the answer and they add up; a string is the text alone
export interface DescribeQuery {
  // Only these keys
  keys?: string | readonly string[]
  // Only the settings of one category of the Settings panel, by its id ('black-hole', 'photon-ring')
  category?: string
  // Only what holds this text in its key, its name or its description, in any case
  text?: string
  // Only these fields of each setting, in this order (DESCRIBE_FIELDS); absent, every field it has
  fields?: readonly string[]
}

// The fields a setting is described by. A slider has all but `type`; `real`, `gate` and `options` only where
// its spec has them (simulation_specs.ts says what each means); `life` only where its value is a length, a mass or a speed:
// what it is in kilometres and suns at the hole's mass (life_size.ts)
export const DESCRIBE_FIELDS = [
  'key', 'label', 'value', 'life', 'default', 'min', 'max', 'step', 'unit', 'options', 'real', 'gate', 'category', 'type', 'hint', 'description'
] as const

type Values = Record<string, unknown>
type Entry = Record<string, unknown>

// Defaults of the switches that are kept per device and so are not in the Default preset
const DEVICE_TOGGLE_DEFAULTS: Values = { fpsCounter: false, antialiasing: false, cameraTrails: true, settleField: true }

// What each setting means at length (setting_descriptions.ts), by its key
const settingText = SIMULATION_SETTING_DESCRIPTIONS as Record<string, string>
const colorText = SIMULATION_COLOR_DESCRIPTIONS as Record<string, string>
const shapeText = SIMULATION_SHAPE_DESCRIPTIONS as Record<string, string>
const systemText = SIMULATION_SYSTEM_DESCRIPTIONS as Record<string, string>
const wordsText = SIMULATION_TEXT_DESCRIPTIONS as Record<string, string>

// Each body of a list in kilometres and suns, by its name; undefined for no list
function livesOf (written: string, life: ReturnType<typeof lifeOf>, second: number) {
  const bodies = readStarSystem(written)
  return bodies.length === 0 ? undefined : Object.fromEntries(bodies.map(body => [body.name, bodyLife(body, life, second)]))
}

// `state` is the settings as they stand, `defaults` the Default preset's
export function describeSettings (query: string | DescribeQuery | undefined, state: Values, defaults: Values) {
  const asked: DescribeQuery = typeof query === 'string' ? { text: query } : query ?? {}
  if (typeof asked !== 'object' || Array.isArray(asked)) fail('describe takes a word, or { keys, category, text, fields }')
  for (const part of Object.keys(asked)) {
    if (!['keys', 'category', 'text', 'fields'].includes(part)) fail(`describe takes { keys, category, text, fields }, not "${part}"`)
  }
  const { category, fields } = asked
  if (category !== undefined && !(SETTINGS_CATEGORY_IDS as readonly string[]).includes(category)) {
    fail(`No category "${category}". Categories: ${SETTINGS_CATEGORY_IDS.join(', ')}`)
  }
  if (fields !== undefined) {
    if (!Array.isArray(fields)) fail(`fields takes a list of ${DESCRIBE_FIELDS.join(', ')}`)
    for (const field of fields) {
      if (!(DESCRIBE_FIELDS as readonly string[]).includes(field)) fail(`No field "${field}". Fields: ${DESCRIBE_FIELDS.join(', ')}`)
    }
  }
  const keys = asked.keys === undefined ? undefined : pickKeys(typeof asked.keys === 'string' ? asked.keys : [...asked.keys], ALL_SETTING_KEYS)
  const text = asked.text?.toLowerCase()
  const wanted = (key: string, home: string, ...texts: (string | undefined)[]) =>
    (keys === undefined || keys.includes(key)) &&
    (category === undefined || home === category) &&
    (text === undefined || [key, ...texts].some(part => part?.toLowerCase().includes(text)))
  // The fields asked for, in their order, and none a setting does not have
  const only = (entry: Entry): Entry =>
    Object.fromEntries((fields ?? Object.keys(entry)).filter(field => entry[field] !== undefined).map(field => [field, entry[field]]))

  // What the scene's units are in life as it stands, and nature's values with them
  const life = lifeOf(state as unknown as SimulationSettings)

  const sliders = Object.entries(SLIDERS)
    .filter(([key, spec]) => wanted(key, spec.category, sliderName(spec), settingText[key]))
    .map(([key, spec]) => only({
      key,
      label: sliderName(spec),
      value: state[key],
      life: settingLife(key, spec.unit, state[key] as number, life),
      default: defaults[key],
      min: spec.min,
      max: spec.max,
      step: spec.step,
      unit: spec.unit,
      options: spec.options,
      real: realAt(spec, life.suns),
      gate: spec.gate,
      category: spec.category,
      hint: spec.hint,
      description: settingText[key]
    }))
  const toggles = SIMULATION_SWITCH_KEYS
    .filter(key => wanted(key, PLAIN_SETTING_CATEGORIES[key], SIMULATION_SWITCH_DESCRIPTIONS[key]))
    .map(key => only({ key, value: state[key], default: defaults[key] ?? DEVICE_TOGGLE_DEFAULTS[key], gate: PLAIN_SETTING_GATES[key], category: PLAIN_SETTING_CATEGORIES[key], description: SIMULATION_SWITCH_DESCRIPTIONS[key] }))
  const colors = Object.entries(COLORS)
    .filter(([key, spec]) => wanted(key, spec.category, sliderName(spec), colorText[key]))
    .map(([key, spec]) => only({ key, label: sliderName(spec), value: state[key], default: defaults[key], gate: spec.gate, category: spec.category, type: 'colour', hint: spec.hint, description: colorText[key] }))
  const shapes = Object.entries(SHAPES)
    .filter(([key, spec]) => wanted(key, spec.category, spec.label, shapeText[key]))
    .map(([key, spec]) => only({ key, label: spec.label, value: state[key], default: defaults[key], gate: spec.gate, category: spec.category, type: 'shape', hint: spec.hint, description: shapeText[key] }))
  const systems = Object.entries(SYSTEMS)
    .filter(([key, spec]) => wanted(key, spec.category, spec.spokenName ?? spec.label, systemText[key]))
    .map(([key, spec]) => only({ key, label: spec.spokenName ?? spec.label, value: state[key], life: livesOf(state[key] as string, life, state.companionSize as number), default: defaults[key], gate: spec.gate, category: spec.category, type: 'bodies', hint: spec.hint, description: systemText[key] }))
  const texts = Object.entries(TEXTS)
    .filter(([key, spec]) => wanted(key, spec.category, spec.label, wordsText[key]))
    .map(([key, spec]) => only({ key, label: spec.label, value: state[key], default: defaults[key], gate: spec.gate, category: spec.category, type: 'text', hint: spec.hint, description: wordsText[key] }))
  const other = SIMULATION_PLAIN_KEYS
    .filter(key => wanted(key, PLAIN_SETTING_CATEGORIES[key], SIMULATION_PLAIN_DESCRIPTIONS[key]))
    .map(key => only({ key, value: state[key], category: PLAIN_SETTING_CATEGORIES[key], description: SIMULATION_PLAIN_DESCRIPTIONS[key] }))

  const described = { sliders, toggles, colors, shapes, texts: [...texts, ...systems], other }
  if (fields !== undefined && !fields.includes('unit')) return described
  // What each unit among the answer's sliders counts
  const units: Partial<Record<SettingUnit, string>> = {}
  for (const [key, spec] of Object.entries(SLIDERS)) {
    if (wanted(key, spec.category, sliderName(spec), settingText[key])) units[spec.unit] = SETTING_UNITS[spec.unit]
  }
  return { ...described, units }
}
