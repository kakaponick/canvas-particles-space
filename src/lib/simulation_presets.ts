// Named snapshots of the simulation settings. A preset holds what shapes the scene, the black hole's
// resting place and whether it follows the cursor included; runtime state and per-device choices
// (pause, frame rate cap) stay out of it.
import type { ParticleColor, ParticleState } from '../store/particle_store'
import { isShapeKey, isShapeText, shapeOrField } from './shape_spec'
import { loopsText, readLoops } from './knob_loops'
import { isStarSystem, starSystemText } from './star_system'
import {
  CURSOR_SETTING_KEYS, DEVICE_SETTING_KEYS, HORIZON_SCALE_MAX, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SWITCH_KEYS,
  SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS, type SimulationColorKey, type SimulationShapeKey, type SimulationSliderKey, type SimulationSwitchKey,
  type SimulationSystemKey, type SimulationTextKey
} from './simulation_specs'
import { TITLE_TEXT_MAX_LENGTH } from './title_life'

// The settings with no spec: the particles' palette, the background's channels and the loops of the sliders
const PLAIN_KEYS = ['colorPalette', 'backgroundR', 'backgroundG', 'backgroundB', 'loops'] as const
type DeviceKey = typeof DEVICE_SETTING_KEYS[number]
type SimulationSettingKey = SimulationSliderKey | SimulationColorKey | SimulationShapeKey | SimulationSystemKey | SimulationTextKey |
  Exclude<SimulationSwitchKey, DeviceKey> | typeof PLAIN_KEYS[number]

// Every setting a preset and a film hold: each spec's, every switch but those kept per device, and the plain ones
export const SIMULATION_SETTING_KEYS = [
  ...Object.keys(SIMULATION_SETTING_SPECS), ...Object.keys(SIMULATION_COLOR_SPECS), ...Object.keys(SIMULATION_SHAPE_SPECS),
  ...Object.keys(SIMULATION_SYSTEM_SPECS), ...Object.keys(SIMULATION_TEXT_SPECS), ...SIMULATION_SWITCH_KEYS.filter(key => !(DEVICE_SETTING_KEYS as readonly string[]).includes(key)),
  ...PLAIN_KEYS
] as readonly SimulationSettingKey[]

// Those a film sets: all but the switches that hand something to the cursor
export const FILM_SETTING_KEYS = SIMULATION_SETTING_KEYS.filter(key => !(CURSOR_SETTING_KEYS as readonly string[]).includes(key))

export type SimulationSettings = Pick<ParticleState, SimulationSettingKey>

export interface SimulationPreset {
  id: string
  name: string
  // What a built-in preset is, shown on the pointer over its name
  description?: string
  // The heading a built-in preset stands under in the Presets pane (PRESET_GROUPS in preset_scenes.ts); a
  // preset saved in the browser has none
  group?: string
  settings: SimulationSettings
  // What a built-in preset leaves at its default and is tuned by all the same: on its Bench beside what it sets (preset_bench.ts)
  bench?: readonly (keyof SimulationSettings)[]
}

export const PRESET_NAME_MAX_LENGTH = 32

// The settings as they are, sharing the palette, so a subscriber sees a change only when one happened
export function selectSimulationSettings (source: SimulationSettings): SimulationSettings {
  const settings = {} as Record<SimulationSettingKey, unknown>
  for (const key of SIMULATION_SETTING_KEYS) settings[key] = source[key]
  return settings as unknown as SimulationSettings
}

// An independent copy, safe to keep in a preset
export function pickSimulationSettings (source: SimulationSettings): SimulationSettings {
  return { ...selectSimulationSettings(source), colorPalette: source.colorPalette.map(color => ({ ...color })) }
}

function samePalette (a: ParticleColor[], b: ParticleColor[]) {
  return a.length === b.length && a.every((color, index) => {
    const other = b[index]
    return color.r === other.r && color.g === other.g && color.b === other.b &&
      color.enabled === other.enabled && color.percent === other.percent
  })
}

function sameSetting (key: SimulationSettingKey, a: SimulationSettings, b: SimulationSettings) {
  return key === 'colorPalette' ? samePalette(a.colorPalette, b.colorPalette) : a[key] === b[key]
}

/** Whether two setups hold the same but for the keys named: what was changed, apart from where the camera stands */
export function sameSettingsBut (a: SimulationSettings, b: SimulationSettings, but: ReadonlySet<string>) {
  return SIMULATION_SETTING_KEYS.every(key => but.has(key) || sameSetting(key, a, b))
}

// Only the settings that differ from the defaults
export function changedSimulationSettings (current: SimulationSettings, defaults: SimulationSettings) {
  const changed: Record<string, unknown> = {}
  for (const key of SIMULATION_SETTING_KEYS) {
    if (!sameSetting(key, current, defaults)) changed[key] = current[key]
  }
  return changed
}

/** A preset's name as typed, however long, its spaces put right */
export const cleanPresetName = (name: string) => name.trim().replace(/\s+/g, ' ')

/** The same, cut between two letters to what a name may be; a letter is one whatever it takes to store */
export const normalizePresetName = (name: string) => [...cleanPresetName(name)].slice(0, PRESET_NAME_MAX_LENGTH).join('')

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

// A colour setting is kept as '#rrggbb'
export const isHexColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

function readPalette (value: unknown): ParticleColor[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const palette: ParticleColor[] = []
  for (const entry of value as Partial<ParticleColor>[]) {
    if (!entry || !isNumber(entry.r) || !isNumber(entry.g) || !isNumber(entry.b) || !isNumber(entry.percent) || typeof entry.enabled !== 'boolean') return null
    palette.push({ r: entry.r, g: entry.g, b: entry.b, enabled: entry.enabled, percent: entry.percent })
  }
  return palette
}

// The settings whose unit changed on 09.12.2026 (D1 of docs/physics_plan.md), each with what a value saved
// before then is multiplied by and the digits it is kept to: the flight's, from scene units a 60 Hz frame into c
// (33.75 of them a c at 16:9 and the default depth); Light Crossing, from seconds for light to run the blast's
// reach into a multiple of light's own time (16:9, the hole in the middle, the default reach of 1.15); Horizon
// Pace, from the hole's M a second into a multiple of its real pace (77.9 M a second round the default hole)
const SAVED_UNITS: Readonly<Record<string, readonly [number, number]>> = {
  baseSpeed: [1 / 33.75, 3],
  scaleFlight: [1 / 33.75, 3],
  scrollSpeedStep: [1 / 33.75, 3],
  flightTintFrom: [1 / 33.75, 3],
  flightTintFull: [1 / 33.75, 3],
  lightCrossTime: [1.2 / (1.15 * Math.hypot(8 / 9, 0.5)), 2],
  gridHorizonPace: [0.08 / (Math.sqrt(27) * 1.2), 3]
}

// A stored value is used only if it has the right type; anything missing or broken falls back to the
// default, so a preset saved by an older version still opens. `savedBefore` says it was saved before the units
// of SAVED_UNITS changed, whose values are then written in the new ones
export function readSimulationSettings (stored: Record<string, unknown>, defaults: SimulationSettings, savedBefore = false): SimulationSettings {
  const settings = pickSimulationSettings(defaults) as unknown as Record<string, unknown>
  for (const key of SIMULATION_SETTING_KEYS) {
    const value = stored[key]
    if (key === 'colorPalette') settings[key] = readPalette(value) ?? settings[key]
    // The strings among the settings are colours, the shapes of the field as written, a system's bodies, the loops and the title's words
    else if (typeof value === 'string') {
      if (isShapeKey(key)) {
        if (isShapeText(value)) settings[key] = shapeOrField(value)
      } else if (key === 'starSystem') {
        if (isStarSystem(value)) settings[key] = starSystemText(value)
      } else if (key === 'loops') {
        settings[key] = readLoops(value).length > 0 ? loopsText(value) : ''
      } else if (key === 'titleText') {
        settings[key] = value.slice(0, TITLE_TEXT_MAX_LENGTH)
      } else if (typeof defaults[key] === 'string' && isHexColor(value)) settings[key] = value.toLowerCase()
    } else if (typeof value === typeof defaults[key] && (typeof value !== 'number' || Number.isFinite(value))) {
      // An old or hand-edited save may hold a fractional count
      settings[key] = key === 'numParticles' ? Math.round(value as number) : value
    }
  }
  // Event Horizon used to be a share of the screen (eventHorizon, in %); it is now a multiple of the black
  // hole's size, on the slider's step and within its range
  if (stored.horizonScale === undefined && isNumber(stored.eventHorizon)) {
    const size = isNumber(stored.blackHoleSize) ? stored.blackHoleSize : defaults.blackHoleSize
    if (size > 0) settings.horizonScale = Math.min(Math.round(stored.eventHorizon / size * 20) / 20, HORIZON_SCALE_MAX)
  }
  if (savedBefore) {
    for (const [key, [times, digits]] of Object.entries(SAVED_UNITS)) {
      const value = stored[key]
      if (isNumber(value)) settings[key] = Number((value * times).toFixed(digits))
    }
  }
  return settings as unknown as SimulationSettings
}

// Reads the saved presets; a corrupt entry is skipped and the rest survive
export function parseSimulationPresets (json: string | null, defaults: SimulationSettings, savedBefore = false): SimulationPreset[] {
  if (!json) return []
  let stored: unknown
  try {
    stored = JSON.parse(json)
  } catch {
    return []
  }
  if (!Array.isArray(stored)) return []

  const presets: SimulationPreset[] = []
  const seen = new Set<string>()
  for (const entry of stored as Partial<SimulationPreset>[]) {
    if (!entry || typeof entry.id !== 'string' || typeof entry.name !== 'string' || typeof entry.settings !== 'object' || entry.settings === null) continue
    const name = normalizePresetName(entry.name)
    const nameKey = name.toLowerCase()
    if (!name || seen.has(nameKey) || seen.has(entry.id)) continue
    seen.add(nameKey)
    seen.add(entry.id)
    presets.push({ id: entry.id, name, settings: readSimulationSettings(entry.settings as unknown as Record<string, unknown>, defaults, savedBefore) })
  }
  return presets
}
