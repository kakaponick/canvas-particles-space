// Which settings stand off their defaults, and which way each moved: what a row marks itself by, what a
// category's tab counts and what the Changed view lists. The default is the Default preset's value, the one a
// row's notch marks and its reset returns to
import { CAMERA_KEYS } from '../lib/camera_keys'
import { withoutLoops } from '../lib/knob_loops'
import { FILM_SETTING_KEYS, type SimulationSettings } from '../lib/simulation_presets'
import type { useFilmStore } from './film_store'
import { useParticleStore, type ParticleColor, type ParticleState } from './particle_store'
import { DEFAULT_PRESET } from './preset_store'
import {
  DEVICE_SETTING_KEYS, PLAIN_SETTING_CATEGORIES, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SWITCH_KEYS,
  SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS, type SettingsCategoryId
} from '../lib/simulation_specs'

// The way a setting moved from its default: above it, below it, or, for what has no order (a colour, a
// shape, words, the palette), only away
export type Shift = 'up' | 'down' | 'moved'

// What a row of a panel sets, by the control that sets it
export type RowKind = 'slider' | 'color' | 'shape' | 'system' | 'text' | 'switch' | 'background' | 'frameRate' | 'renderScale' | 'loops'

// The settings kept per device have their defaults in the store alone; read before anything can change them
const device = useParticleStore.getState()
const DEFAULTS = {
  ...DEFAULT_PRESET.settings, frameRateCap: device.frameRateCap, fpsCounter: device.fpsCounter, renderScale: device.renderScale, antialiasing: device.antialiasing,
  cameraTrails: device.cameraTrails,
  settleField: device.settleField
} as unknown as Readonly<Record<string, unknown>>

// The background is three channels of the store and one row of the panel
export const BACKGROUND_ROW = 'background'
const BACKGROUND_KEYS = ['backgroundR', 'backgroundG', 'backgroundB'] as const
export const PALETTE_ROW = 'colorPalette'
export const LOOPS_ROW = 'loops'

interface Row {
  key: string
  category: SettingsCategoryId
  kind: RowKind | 'palette'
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
  { key: LOOPS_ROW, category: PLAIN_SETTING_CATEGORIES.loops, kind: 'loops' },
  { key: 'frameRateCap', category: PLAIN_SETTING_CATEGORIES.frameRateCap, kind: 'frameRate' },
  { key: 'renderScale', category: PLAIN_SETTING_CATEGORIES.renderScale, kind: 'renderScale' }
]
const ROW_BY_KEY = new Map(ROWS.map(row => [row.key, row]))

// The control a setting is set by, for a panel that builds a row from its key alone (the Bench); null for a
// setting that is a block of rows (the palette)
export function rowKindOf (key: string): RowKind | null {
  const kind = ROW_BY_KEY.get(key)?.kind
  return kind === undefined || kind === 'palette' ? null : kind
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

// What rows are measured from and put back to: the defaults, or a preset's values
type Base = Readonly<Record<string, unknown>>

function shiftOfRow (row: Row, state: ParticleState, base: Base = DEFAULTS): Shift | null {
  const values = state as unknown as Record<string, unknown>
  if (row.kind === 'palette') return samePalette(state.colorPalette, base.colorPalette as ParticleColor[]) ? null : 'moved'
  if (row.kind === 'background') return BACKGROUND_KEYS.every(key => values[key] === base[key]) ? null : 'moved'
  return shiftBetween(values[row.key], base[row.key])
}

// A preset's values as a base: a setting kept per device is no preset's, and stays measured from its default
const bases = new WeakMap<SimulationSettings, Base>()
function baseOf (settings: SimulationSettings | undefined): Base {
  if (!settings) return DEFAULTS
  const base = bases.get(settings) ?? { ...DEFAULTS, ...settings }
  bases.set(settings, base)
  return base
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

const DEVICE_KEYS: ReadonlySet<string> = new Set(DEVICE_SETTING_KEYS)
/** Whether a row is kept on this device, in no preset and no film: no change of the setup either, it is listed and put back apart */
export const isOfDevice = (key: string) => DEVICE_KEYS.has(key)

export interface Changes {
  // The rows off their defaults but for where the camera stands, in each category, and in all but for the device's own;
  // over a film, the rows taken over from it (changesTaken)
  total: number
  byCategory: Readonly<Record<string, number>>
  // Those of them that are the device's own, in each category: in no preset, so none is a change from one (setupIn)
  device: Readonly<Record<string, number>>
  // The rows of where the camera stands that are off their defaults
  view: number
}

/** How many rows of a category are changes of the setup, the device's own left out as the total leaves them */
export const setupIn = ({ byCategory, device }: Changes, category: string) => (byCategory[category] ?? 0) - (device[category] ?? 0)

// The last count: every tab and the header ask on each store update, the measured frame rate's included,
// and all but the first get it for free
let counted: { state: ParticleState, changes: Changes } | null = null

function countOff (state: ParticleState, base: Base): Changes {
  const byCategory: Record<string, number> = {}
  const device: Record<string, number> = {}
  let total = 0
  let view = 0
  for (const row of ROWS) {
    if (shiftOfRow(row, state, base) === null) continue
    if (VIEW_KEYS.has(row.key)) view++
    else {
      if (isOfDevice(row.key)) device[row.category] = (device[row.category] ?? 0) + 1
      else total++
      byCategory[row.category] = (byCategory[row.category] ?? 0) + 1
    }
  }
  return { total, byCategory, device, view }
}

// How many rows stand off their defaults, in all and in each category
export function changesOf (state: ParticleState): Changes {
  if (counted?.state !== state) counted = { state, changes: countOff(state, DEFAULTS) }
  return counted.changes
}

// The last count from a preset, kept as the one from the defaults is and for the same reason
let countedFrom: { state: ParticleState, settings: SimulationSettings, changes: Changes } | null = null

/** How many rows differ from a preset's settings, in all and in each category; from the Default preset's it is changesOf's own count */
export function changesFrom (state: ParticleState, settings: SimulationSettings): Changes {
  if (settings === DEFAULT_PRESET.settings) return changesOf(state)
  if (countedFrom?.state !== state || countedFrom.settings !== settings) countedFrom = { state, settings, changes: countOff(state, baseOf(settings)) }
  return countedFrom.changes
}

const ownCounts = new WeakMap<SimulationSettings, Changes>()

/** How many rows a preset itself sets apart from the defaults, in all and in each category */
export function changesIn (settings: SimulationSettings): Changes {
  const known = ownCounts.get(settings) ?? countOff(baseOf(settings) as unknown as ParticleState, DEFAULTS)
  ownCounts.set(settings, known)
  return known
}

/** The rows a preset itself sets apart from the defaults, where the camera stands left out, by their keys, and those of `also` among them */
export const changedIn = (settings: SimulationSettings, also: readonly string[] = []): readonly string[] =>
  ROWS.filter(row => also.includes(row.key) || ( !VIEW_KEYS.has(row.key) && !isOfDevice(row.key) && shiftOfRow(row, baseOf(settings) as unknown as ParticleState, DEFAULTS) !== null)).map(row => row.key)

// ---- While the deck stands for a film, what was changed is what the viewer took over from it (film_session.ts), and
// the film's own values are none of the viewer's changes, however far they stand off the defaults. The camera's rows are
// among the changes there: the hand turns a film's camera by a look of its own, which writes no setting

/** The settings taken over from the film the deck stands for, joined into one text; null while the deck is the scene's own */
export const takenFromFilm = ({ open, changed }: Pick<ReturnType<typeof useFilmStore.getState>, 'open' | 'changed'>) =>
  open ? changed.join() : null

/** The rows a text of taken-over settings stands in, joined into one text as changedKeys joins its own */
export const rowsTaken = (taken: string) =>
  [...new Set(taken.split(',').map(rowOf))].filter(key => ROW_BY_KEY.has(key)).join()

/** The row a setting is set by */
export const rowOf = (key: string) => (BACKGROUND_KEYS as readonly string[]).includes(key) ? BACKGROUND_ROW : key

/** The settings one row sets */
export const settingsOfRow = (key: string): readonly string[] => key === BACKGROUND_ROW ? BACKGROUND_KEYS : [key]

const FILM_KEYS: ReadonlySet<string> = new Set(FILM_SETTING_KEYS)
/** Whether a row is a film's to set: the switches that hand something to the cursor and the device's own are the page's */
export const isOfFilm = (key: string) => settingsOfRow(key).every(setting => FILM_KEYS.has(setting))

let countedTaken: { taken: string, changes: Changes } | null = null

/** How many rows were taken over from the film, in all and in each category */
export function changesTaken (taken: string): Changes {
  if (countedTaken?.taken === taken) return countedTaken.changes
  const byCategory: Record<string, number> = {}
  const rows = rowsTaken(taken).split(',').flatMap(key => ROW_BY_KEY.get(key) ?? [])
  for (const { category } of rows) byCategory[category] = (byCategory[category] ?? 0) + 1
  countedTaken = { taken, changes: { total: rows.length, byCategory, device: {}, view: 0 } }
  return countedTaken.changes
}

function valuesOfRow (row: Row, base: Base): Record<string, unknown> {
  if (row.kind === 'palette') return { colorPalette: (base.colorPalette as ParticleColor[]).map(color => ({ ...color })) }
  if (row.kind === 'background') return Object.fromEntries(BACKGROUND_KEYS.map(key => [key, base[key]]))
  return { [row.key]: base[row.key] }
}

// Puts rows back on their defaults, or on a preset's values where its settings are given: one by its key, those named
// by their keys, a category's, every row, or where the camera stands
export function resetRows (which: { key: string } | { keys: readonly string[] } | { category: SettingsCategoryId } | 'all' | 'view', to?: SimulationSettings) {
  // A reset of a category, or of them all, is the setup's: where the camera stands is its own to put back
  // (Home, the Changed card's own button, or its row's own reset), as the count over the reset leaves it out
  const rows = ROWS.filter((row) => {
    const view = VIEW_KEYS.has(row.key)
    if (which === 'view') return view
    if (which === 'all') return !view
    if ('key' in which) return row.key === which.key
    return 'keys' in which ? which.keys.includes(row.key) : row.category === which.category && !view
  })
  const state = useParticleStore.getState()
  const base = baseOf(to)
  const next: Record<string, unknown> = {}
  for (const row of rows) {
    if (shiftOfRow(row, state, base) !== null) Object.assign(next, valuesOfRow(row, base))
  }
  // A row put back stands still there, or goes round as the preset has it: its loop is a part of how it stands
  if (!(LOOPS_ROW in next)) {
    const loops = withoutLoops(state.loops, rows.map(row => row.key), base.loops as string)
    if (loops !== state.loops) next.loops = loops
  }
  if (Object.keys(next).length > 0) useParticleStore.setState(next as Partial<ParticleState>)
}

// The keys of the rows off their defaults, or off a preset's values, joined into one text: a list of them asks on
// every store update, the measured frame rate's included, and draws again only when the text changes
const listed = new WeakMap<Base, { state: ParticleState, keys: string }>()

export function changedKeys (state: ParticleState, from?: SimulationSettings) {
  const base = baseOf(from)
  const last = listed.get(base)
  if (last?.state === state) return last.keys
  const keys = ROWS.filter(row => !VIEW_KEYS.has(row.key) && shiftOfRow(row, state, base) !== null).map(row => row.key).join(',')
  listed.set(base, { state, keys })
  return keys
}
