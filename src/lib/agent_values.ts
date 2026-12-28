// How the agent API reads the values it is given: one place that checks a setting or a preset name against
// the registry the Settings panel is built from, shared by window.space (scene_api.ts) and
// by films (film.ts). Every check fails with a reason an agent can act on.
import type { ParticleColor, ParticleState } from '../store/particle_store'
import { FILM_SETTING_KEYS, SIMULATION_SETTING_KEYS, isHexColor } from './simulation_presets'
import {
  CURSOR_SETTING_KEYS, DEVICE_SETTING_KEYS, RENDER_SCALE_LEAST, RENDER_SCALE_MOST, RENDER_SCALE_STEP, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SWITCH_KEYS, SIMULATION_TEXT_SPECS,
  SIMULATION_SYSTEM_SPECS, type SimulationColorSpec, type SimulationSettingSpec, type SimulationShapeSpec, type SimulationSwitchKey, type SimulationSystemSpec,
  type SimulationTextSpec
} from './simulation_specs'
import { readShapeSpec, shapeOrField } from './shape_spec'
import { starSystemText } from './star_system'
import { loopsText } from './knob_loops'
import { FRAME_RATE_CAP_MAX, FRAME_RATE_CAP_MIN } from './particle_simulation'

export type Patch = Record<string, unknown>

export const SLIDERS = SIMULATION_SETTING_SPECS as Record<string, SimulationSettingSpec>
// The full name: the panel's short label ("Size", "Brightness") leans on its section, which this API does not show
export const sliderName = (spec: SimulationSettingSpec | SimulationColorSpec) => spec.spokenName ?? spec.label
// The colour settings: each takes '#rrggbb' and moves channel by channel along a film's track
export const COLORS = SIMULATION_COLOR_SPECS as Record<string, SimulationColorSpec>
// The shapes of the field: each takes its shape as written (shape_spec.ts) and switches at a key's second
export const SHAPES = SIMULATION_SHAPE_SPECS as Record<string, SimulationShapeSpec>
// The lists of bodies: each takes the array or its JSON text (star_system.ts) and switches at a key's second
export const SYSTEMS = SIMULATION_SYSTEM_SPECS as Record<string, SimulationSystemSpec>
// The settings that are plain words (the title's): each takes its text and switches at a key's second
export const TEXTS = SIMULATION_TEXT_SPECS as Record<string, SimulationTextSpec>
// The switches, by their keys (SIMULATION_SWITCH_KEYS): what each does is told in setting_descriptions.ts,
// which only the agent API loads
export const TOGGLES = Object.fromEntries(SIMULATION_SWITCH_KEYS.map(key => [key, true])) as Record<SimulationSwitchKey, true>
export const SETTING_KEYS: readonly string[] = SIMULATION_SETTING_KEYS
export const FILMED_KEYS: readonly string[] = FILM_SETTING_KEYS
// The cursor's switches as a film holds them, and what moves the same thing there
export const NO_CURSOR: Readonly<Record<string, boolean>> = Object.fromEntries(CURSOR_SETTING_KEYS.map(key => [key, false]))
const INSTEAD_OF_CURSOR: Record<typeof CURSOR_SETTING_KEYS[number], string> = {
  blackHoleFollowing: 'move the black hole with blackHoleX and blackHoleY'
}
/** Refuses a switch of the cursor's where a film moves things, named as `where`, with what to move instead */
export function refuseCursor (key: string, where = key) {
  if (key in INSTEAD_OF_CURSOR) fail(`${where}: a film has no cursor to follow; ${INSTEAD_OF_CURSOR[key as keyof typeof INSTEAD_OF_CURSOR]}`)
}
// Kept per device, so they are in no preset and no film
export const DEVICE_KEYS: readonly string[] = DEVICE_SETTING_KEYS
export const ALL_SETTING_KEYS = [...SETTING_KEYS, ...DEVICE_KEYS]

export function fail (message: string): never {
  throw new Error(message)
}

function editDistance (a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const above = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1))
      diagonal = above
    }
  }
  return row[b.length]
}

// An unknown key names the closest known ones, so a typo is fixed in one round trip
export function unknownKey (key: string, known: readonly string[]): never {
  const lower = key.toLowerCase()
  const close = known
    .map(name => ({ name, score: name.toLowerCase().includes(lower) ? 0 : editDistance(lower, name.toLowerCase()) }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 4)
    .map(entry => entry.name)
  fail(`Unknown key "${key}". Closest: ${close.join(', ')}`)
}

export function asNumber (key: string, value: unknown) {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  if (typeof number !== 'number' || !Number.isFinite(number)) fail(`${key} takes a number, got ${JSON.stringify(value)}`)
  return number
}

export function asBoolean (key: string, value: unknown) {
  if (typeof value === 'boolean') return value
  if (value === 'true' || value === 1) return true
  if (value === 'false' || value === 0) return false
  return fail(`${key} takes true or false, got ${JSON.stringify(value)}`)
}

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

// The nearest value a slider can show: inside its range and on its step, without float noise
export function onSliderGrid (value: number, min: number, max: number, step: number) {
  const snapped = min + Math.round((clamp(value, min, max) - min) / step) * step
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)))
  return clamp(Number(snapped.toFixed(decimals)), min, max)
}

// A colour as the store keeps it, '#rrggbb' in lower case; 0xRRGGBB as a number is taken too
export function asColor (key: string, value: unknown) {
  if (isHexColor(value)) return value.toLowerCase()
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 0xffffff) return '#' + value.toString(16).padStart(6, '0')
  return fail(`${key} takes a colour as '#rrggbb', got ${JSON.stringify(value)}`)
}

// A shape as written: words, 'path:' and an SVG path's data, 'image:' and a picture's address, 'points:' and a file of
// places', or '' for the field
export function asShape (key: string, value: unknown) {
  if (typeof value !== 'string') fail(`${key} takes a shape as text: words, 'path:' and an SVG path's data, 'image:' and a picture's address, 'points:' and the address of a .f32 file of places (#ordered after it keeps their order), or '' for none; got ${JSON.stringify(value)}`)
  try {
    readShapeSpec(value)
  } catch (error) {
    fail(`${key}: ${error instanceof Error ? error.message : String(error)}`)
  }
  return shapeOrField(value)
}

// A list of bodies as the store keeps it, its one text, from the array or that text
export function asSystem (key: string, value: unknown) {
  try {
    return starSystemText(value)
  } catch (error) {
    return fail(`${key}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

// The loops of the sliders as the store keeps them, their one text, from the list or that text
export function asLoops (key: string, value: unknown) {
  try {
    return loopsText(value)
  } catch (error) {
    return fail(`${key}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

// Plain words as written, up to the most the setting holds; `where` names the place for a mistake's message
export function asText (key: string, value: unknown, where = key) {
  if (typeof value !== 'string') fail(`${where} takes text, got ${JSON.stringify(value)}`)
  const most = TEXTS[key].maxLength
  if (value.length > most) fail(`${where} holds at most ${most} letters, got ${value.length}`)
  return value
}

// A choice's place in its list: the place itself, or the option's name in any case
export function asChoice (key: string, value: unknown, options: readonly string[]) {
  if (typeof value === 'string') {
    const named = options.findIndex(option => option.toLowerCase() === value.trim().toLowerCase())
    if (named >= 0) return named
  }
  const place = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  if (typeof place !== 'number' || !Number.isInteger(place) || place < 0 || place >= options.length) {
    fail(`${key} takes one of: ${options.map((option, index) => `${index} "${option}"`).join(', ')}; got ${JSON.stringify(value)}`)
  }
  return place
}

export function asChannel (key: string, value: unknown) {
  return Math.round(clamp(asNumber(key, value), 0, 255))
}

export function asPalette (value: unknown): ParticleColor[] {
  if (!Array.isArray(value) || value.length === 0) fail('colorPalette takes a non-empty array of { r, g, b, enabled, percent }')
  return value.map((entry, index) => {
    if (typeof entry !== 'object' || entry === null) fail(`colorPalette[${index}] is not an object`)
    const color = entry as Record<string, unknown>
    return {
      r: asChannel(`colorPalette[${index}].r`, color.r),
      g: asChannel(`colorPalette[${index}].g`, color.g),
      b: asChannel(`colorPalette[${index}].b`, color.b),
      enabled: color.enabled === undefined ? true : asBoolean(`colorPalette[${index}].enabled`, color.enabled),
      percent: clamp(asNumber(`colorPalette[${index}].percent`, color.percent ?? 20), 0, 100)
    }
  })
}

export function pickKeys (keys: string | string[] | undefined, known: readonly string[]) {
  if (keys === undefined) return known
  const list = Array.isArray(keys) ? keys : [keys]
  for (const key of list) if (!known.includes(key)) unknownKey(key, known)
  return list
}

// A slider's value moved onto the slider: past an end ('range'), or between two steps ('step')
export interface Clamped {
  key: string
  asked: number
  set: number
  why: 'range' | 'step'
}

// Checks a patch of simulation settings: sliders land on their step within range, switches become
// booleans, an unknown key fails. `known` is what the caller accepts besides the sliders
export function parseSettings (patch: unknown, known: readonly string[]) {
  if (typeof patch !== 'object' || patch === null || Array.isArray(patch)) fail('settings take an object, e.g. { blackHoleSize: 12 }')
  const next: Partial<ParticleState> & Patch = {}
  const clamped: Clamped[] = []
  for (const [key, value] of Object.entries(patch)) {
    const slider = SLIDERS[key]
    if (!known.includes(key)) {
      unknownKey(key, known)
    } else if (slider) {
      const number = slider.options ? asChoice(key, value, slider.options) : asNumber(key, value)
      const set = onSliderGrid(number, slider.min, slider.max, slider.step)
      next[key] = set
      if (set !== number) clamped.push({ key, asked: number, set, why: number < slider.min || number > slider.max ? 'range' : 'step' })
    } else if (key in TOGGLES) {
      next[key] = asBoolean(key, value)
    } else if (key in COLORS) {
      next[key] = asColor(key, value)
    } else if (key in SHAPES) {
      next[key] = asShape(key, value)
    } else if (key in SYSTEMS) {
      next[key] = asSystem(key, value)
    } else if (key in TEXTS) {
      next[key] = asText(key, value)
    } else if (key === 'loops') {
      next.loops = asLoops(key, value)
    } else if (key === 'colorPalette') {
      next.colorPalette = asPalette(value)
    } else if (key === 'backgroundR' || key === 'backgroundG' || key === 'backgroundB') {
      next[key] = asChannel(key, value)
    } else if (key === 'renderScale') {
      const asked = asNumber(key, value)
      const set = onSliderGrid(asked, RENDER_SCALE_LEAST, RENDER_SCALE_MOST, RENDER_SCALE_STEP)
      next.renderScale = set
      if (set !== asked) clamped.push({ key, asked, set, why: asked < RENDER_SCALE_LEAST || asked > RENDER_SCALE_MOST ? 'range' : 'step' })
    } else if (key === 'frameRateCap') {
      const fps = Math.round(asNumber(key, value))
      next.frameRateCap = fps <= 0 ? 0 : clamp(fps, FRAME_RATE_CAP_MIN, FRAME_RATE_CAP_MAX)
    } else {
      unknownKey(key, known)
    }
  }
  // Placing the black hole anchors it, as the Position sliders do
  if (('blackHoleX' in next || 'blackHoleY' in next) && !('blackHoleFollowing' in next)) next.blackHoleFollowing = false
  return { next, clamped }
}

export function findPreset<T extends { id: string, name: string }> (list: readonly T[], name: string): T {
  const wanted = String(name).trim().toLowerCase()
  return list.find(preset => preset.id === name || preset.name.toLowerCase() === wanted) ??
    fail(`No preset "${name}". Presets: ${list.map(preset => preset.name).join(', ')}`)
}
