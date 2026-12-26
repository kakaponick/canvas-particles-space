// Which settings stand off their defaults, and which way each moved: what a row marks itself by, what a
// category's tab counts and what the Changed view lists. The default is the Default preset's value, the one a
// row's notch marks and its reset returns to
import { CAMERA_KEYS } from '../lib/camera_keys'
import { useParticleStore, type ParticleColor, type ParticleState } from './particle_store'
import { DEFAULT_PRESET } from './preset_store'
import {
  PLAIN_SETTING_CATEGORIES, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SWITCH_KEYS,
  SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS, type SettingsCategoryId
} from '../lib/simulation_specs'

// The way a setting moved from its default: above it, below it, or, for what has no order (a colour, a
// shape, words, the palette), only away
export type Shift = 'up' | 'down' | 'moved'

// What a row of a panel sets, by the control that sets it
export type RowKind = 'slider' | 'color' | 'shape' | 'system' | 'text' | 'switch'

// The settings kept per device have their defaults in the store alone; read before anything can change them
const device = useParticleStore.getState()
const DEFAULTS = {
  ...DEFAULT_PRESET.settings, frameRateCap: device.frameRateCap, fpsCounter: device.fpsCounter, renderScale: device.renderScale, antialiasing: device.antialiasing
} as unknown as Readonly<Record<string, unknown>>

// The background is three channels of the store and one row of the panel
export const BACKGROUND_ROW = 'background'
const BACKGROUND_KEYS = ['backgroundR', 'backgroundG', 'backgroundB'] as const
export const PALETTE_ROW = 'colorPalette'

interface Row {
  key: string
  category: SettingsCategoryId
  kind: RowKind | 'palette' | 'background' | 'frameRate' | 'renderScale'
}

const specRows = (specs: Record<string, { category: SettingsCategoryId }>, kind: RowKind): Row[] =>
  Object.entries(specs).map(([key, spec]) => ({ key, category: spec.category, kind }))

// Every row of the Settings panel that has a default to stand off
const ROWS: readonly Row[] = [
  ...specRows(SIMULATION_SETTING_SPECS, 'slider'),
  ...specRows(SIMULATION_COLOR_SPECS, 'color'),
  ...specRows(SIMULATION_SHAPE_SPECS, 'shape'),
  ...specRows(SIMULATION_SYSTEM_SPECS, 'system'),
  ...specRows(SIMULATION_TEXT_SPECS, 'text'),
  ...SIMULATION_SWITCH_KEYS.map((key): Row => ({ key, category: PLAIN_SETTING_CATEGORIES[key], kind: 'switch' })),
  { key: PALETTE_ROW, category: PLAIN_SETTING_CATEGORIES.colorPalette, kind: 'palette' },
  { key: BACKGROUND_ROW, category: PLAIN_SETTING_CATEGORIES.backgroundR, kind: 'background' },
  { key: 'frameRateCap', category: PLAIN_SETTING_CATEGORIES.frameRateCap, kind: 'frameRate' },
  { key: 'renderScale', category: PLAIN_SETTING_CATEGORIES.renderScale, kind: 'renderScale' }
]
const ROW_BY_KEY = new Map(ROWS.map(row => [row.key, row]))

// The control a setting is set by, for a panel that builds a row from its key alone (the Bench); null for a
// row that is more than one control
export function rowKindOf (key: string): RowKind | null {
  const kind = ROW_BY_KEY.get(key)?.kind
  return kind === 'slider' || kind === 'color' || kind === 'shape' || kind === 'system' || kind === 'text' || kind === 'switch' ? kind : null
}

export const categoryOf = (key: string) => ROW_BY_KEY.get(key)?.category ?? null

const samePalette = (a: readonly ParticleColor[], b: readonly ParticleColor[]) =>
  a.length === b.length && a.every((color, index) => {
    const other = b[index]
    return color.r === other.r && color.g === other.g && color.b === other.b && color.enabled === other.enabled && color.percent === other.percent
  })

// The way one value stands from its default; null on it
export function shiftBetween (value: unknown, initial: unknown): Shift | null {
  if (value === initial) return null
  if (typeof value === 'number' && typeof initial === 'number') return value > initial ? 'up' : 'down'
  if (typeof value === 'boolean') return value ? 'up' : 'down'
  return 'moved'
}

function shiftOfRow (row: Row, state: ParticleState): Shift | null {
  const values = state as unknown as Record<string, unknown>
  if (row.kind === 'palette') return samePalette(state.colorPalette, DEFAULTS.colorPalette as ParticleColor[]) ? null : 'moved'
  if (row.kind === 'background') return BACKGROUND_KEYS.every(key => values[key] === DEFAULTS[key]) ? null : 'moved'
  return shiftBetween(values[row.key], DEFAULTS[row.key])
}

// The way a row's setting moved from its default, by the row's key; null on its default
export function shiftOf (key: string, state: ParticleState): Shift | null {
  const row = ROW_BY_KEY.get(key)
  return row ? shiftOfRow(row, state) : null
}

export const defaultOf = (key: string) => DEFAULTS[key]

// Where the camera stands: the settings a hand on the scene moves as it looks round (the keys Home puts
// back, and Auto Orbit, which a turn of the hand stops). Looking round is no change of the setup: these rows
// carry their marks in their cards, and are counted apart from what was changed
export const VIEW_KEYS: ReadonlySet<string> = new Set([...CAMERA_KEYS, 'cameraSpin'])

interface Changes {
  // The rows off their defaults but for where the camera stands, in all and in each category
  total: number
  byCategory: Readonly<Record<string, number>>
  // The rows of where the camera stands that are off their defaults
  view: number
}

// The last count: every tab and the header ask on each store update, the measured frame rate's included,
// and all but the first get it for free
let counted: { state: ParticleState, changes: Changes } | null = null

// How many rows stand off their defaults, in all and in each category
export function changesOf (state: ParticleState): Changes {
  if (counted?.state === state) return counted.changes
  const byCategory: Record<string, number> = {}
  let total = 0
  let view = 0
  for (const row of ROWS) {
    if (shiftOfRow(row, state) === null) continue
    if (VIEW_KEYS.has(row.key)) view++
    else {
      total++
      byCategory[row.category] = (byCategory[row.category] ?? 0) + 1
    }
  }
  counted = { state, changes: { total, byCategory, view } }
  return counted.changes
}

function defaultsOfRow (row: Row): Record<string, unknown> {
  if (row.kind === 'palette') return { colorPalette: (DEFAULTS.colorPalette as ParticleColor[]).map(color => ({ ...color })) }
  if (row.kind === 'background') return Object.fromEntries(BACKGROUND_KEYS.map(key => [key, DEFAULTS[key]]))
  return { [row.key]: DEFAULTS[row.key] }
}

// Puts rows back on their defaults: one by its key, a category's, or every row
export function resetRows (which: { key: string } | { category: SettingsCategoryId } | 'all') {
  // A reset of a category, or of them all, is the setup's: where the camera stands is its own to put back
  // (Home, or its row's own reset), as the count over the reset leaves it out
  const rows = which === 'all'
    ? ROWS.filter(row => !VIEW_KEYS.has(row.key))
    : 'key' in which ? ROWS.filter(row => row.key === which.key) : ROWS.filter(row => row.category === which.category && !VIEW_KEYS.has(row.key))
  const state = useParticleStore.getState()
  const next: Record<string, unknown> = {}
  for (const row of rows) {
    if (shiftOfRow(row, state) !== null) Object.assign(next, defaultsOfRow(row))
  }
  if (Object.keys(next).length > 0) useParticleStore.setState(next as Partial<ParticleState>)
}

// The keys of the rows off their defaults, joined into one text: a list of them asks on every store update,
// the measured frame rate's included, and draws again only when the text changes
let listed: { state: ParticleState, keys: string } | null = null

export function changedKeys (state: ParticleState) {
  if (listed?.state === state) return listed.keys
  const keys = ROWS.filter(row => !VIEW_KEYS.has(row.key) && shiftOfRow(row, state) !== null).map(row => row.key).join(',')
  listed = { state, keys }
  return keys
}

// Where a row stands among them all, for a list in the categories' own order
const ROW_ORDER = new Map(ROWS.map((row, index) => [row.key, index]))
export const rowOrder = (key: string) => ROW_ORDER.get(key) ?? ROWS.length
