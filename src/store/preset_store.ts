import { createWithEqualityFn } from 'zustand/traditional'
import { ownSettings } from './own_settings'
import { useParticleStore } from './particle_store'
import {
  normalizePresetName,
  parseSimulationPresets,
  pickSimulationSettings,
  type SimulationPreset,
  type SimulationSettings
} from '../lib/simulation_presets'
import { SIMULATION_SETTING_SPECS, type SimulationSettingSpec } from '../lib/simulation_specs'
import { SCENE_PRESETS, type PresetGroup } from '../lib/preset_scenes'

const STORAGE_KEY = 'simulation-presets-v2'
// Presets saved before 09.12.2026, whose flight is in scene units (readSimulationSettings): read once, in the
// new units, and saved under STORAGE_KEY
const SAVED_BEFORE_KEY = 'simulation-presets-v1'

export const DEFAULT_PRESET_ID = 'default'
export const DEFAULT_PRESET_NAME = 'Default'

// The settings the page opens with; captured before anything can change them
const defaultSettings: SimulationSettings = pickSimulationSettings(useParticleStore.getState())

// The heading of the presets a scene is measured against: the page's own look and nature's values
const REFERENCE: PresetGroup = 'Reference'

export const DEFAULT_PRESET: Readonly<SimulationPreset> = { id: DEFAULT_PRESET_ID, name: DEFAULT_PRESET_NAME, group: REFERENCE, settings: defaultSettings }

// Nature's value of every slider whose spec gives one (`real` in simulation_specs.ts)
const natureValues = Object.fromEntries(Object.entries<SimulationSettingSpec>(SIMULATION_SETTING_SPECS)
  .flatMap(([key, spec]) => typeof spec.real === 'number' ? [[key, spec.real]] : [])) as Partial<SimulationSettings>

// The scene at nature's values: every slider whose spec says what nature gives it stands there, and the rest
// as Default has them. It is made from the specs, so a `real` given to a knob moves it here. What it keeps of
// the look is what nature gives no value to: the stand-ins whose `real` is 'none' (audit.mjs --nature lists
// those that still draw) and the picture's own measures
export const NATURE_PRESET: Readonly<SimulationPreset> = {
  id: 'nature',
  name: 'Nature',
  group: REFERENCE,
  description: 'Every knob at nature\'s value where it has one',
  settings: pickSimulationSettings({ ...defaultSettings, ...natureValues })
}

// A black hole as general relativity has it, as far as the scene can show one: Nature, with no spin. The
// lens follows every pixel's exact ray past a hole that does not rotate and sees it from where the camera
// stands, matter keeps the speed gravity gives it with nothing to swirl it, gravity reaches as far as the
// picture can tell, and what reaches the horizon is captured
export const SCHWARZSCHILD_PRESET: Readonly<SimulationPreset> = {
  id: 'schwarzschild',
  name: 'Schwarzschild',
  group: REFERENCE,
  description: 'A real non-rotating black hole: Nature, no spin',
  settings: { ...NATURE_PRESET.settings, blackHoleSpin: 0 }
}

// Nature spinning nearly as fast as a hole can, seen almost side-on: the shadow flattened on the side that
// turns toward the camera and pushed the other way, the lensed sky dragged round with it, the orbiting stars
// swung by it, and the photon ring brightest on the flat side, which Follow Spin takes from the spin
export const KERR_PRESET: Readonly<SimulationPreset> = {
  id: 'kerr',
  name: 'Kerr',
  group: REFERENCE,
  description: 'A real hole spinning fast, seen side-on: Nature',
  settings: { ...NATURE_PRESET.settings, blackHoleSpin: 0.99, spinTilt: 80, spinAxis: 0 }
}

// A white hole: the time-reverse of the hole above, as far as the scene draws one. Its shadow is the lit surface
// of the horizon (whiteHole), the grid on it dark across the light, and the sky behind it is lensed as before. No
// particle falls in: matter leaves the surface (a flow whose radii run out from the shadow's edge), so the particle
// field is off. At Nature's Gravity Pace the outflow is a fall from rest far away run backward: fast off the
// surface, slowing as it climbs. It is a stand-in: the light is drawn flat and the outflow is a flow's, told
// its path, not the field's
export const WHITE_HOLE_PRESET: Readonly<SimulationPreset> = {
  id: 'white-hole',
  name: 'White Hole',
  group: REFERENCE,
  description: 'A white hole: its surface lit in the shadow, its grid across it, matter leaving it',
  settings: {
    ...SCHWARZSCHILD_PRESET.settings,
    fieldEnabled: false,
    whiteHole: 1,
    gridHorizon: 0.8,
    gridHorizonCells: 12,
    gridSky: 0.5,
    flowC: 2,
    flowCCount: 1500,
    flowCFrom: 1.1,
    flowCTo: 14,
    flowCSpread: 0.4,
    flowCSwirl: 0,
    flowCTrail: 0.3,
    flowCSize: 1.4
  }
}

// The scenes of preset_scenes.ts, one to a thing the engine draws: Default with a scene's own settings over
// it and the hole held where the scene puts it, so the cursor does not carry a framed picture away
const SCENE_PRESET_LIST: readonly Readonly<SimulationPreset>[] = SCENE_PRESETS.map(({ id, name, group, description, sets }) => ({
  id,
  name,
  group,
  description,
  settings: pickSimulationSettings({ ...defaultSettings, blackHoleFollowing: false, ...sets })
}))

// Presets that come with the page: they can be applied, never changed or deleted
export const BUILT_IN_PRESETS: readonly Readonly<SimulationPreset>[] = [
  DEFAULT_PRESET, NATURE_PRESET, SCHWARZSCHILD_PRESET, KERR_PRESET, WHITE_HOLE_PRESET, ...SCENE_PRESET_LIST
]

export const isBuiltInPreset = (id: string) => BUILT_IN_PRESETS.some(preset => preset.id === id)

function loadPresets (): SimulationPreset[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored !== null) return parseSimulationPresets(stored, defaultSettings)
    return parseSimulationPresets(window.localStorage.getItem(SAVED_BEFORE_KEY), defaultSettings, true)
  } catch {
    return []
  }
}

// A preset as it is stored: the settings it sets apart from the defaults alone, so a setting it left at its
// default follows the default as the scene's laws and looks change, and the saved text reads as the knobs it turns.
// Reading it back puts the defaults under it (readSimulationSettings)
function storedPreset (preset: SimulationPreset) {
  const base = defaultSettings as unknown as Record<string, unknown>
  const changes = Object.fromEntries(Object.entries(preset.settings)
    .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(base[key])))
  return { ...preset, settings: changes }
}

// Returns false when the browser refuses to store them
function storePresets (presets: SimulationPreset[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(presets.map(storedPreset)))
    window.localStorage.removeItem(SAVED_BEFORE_KEY)
    return true
  } catch {
    return false
  }
}

let nextId = 0
const createPresetId = () => `preset-${Date.now().toString(36)}-${(nextId++).toString(36)}`

export function isReservedPresetName (name: string) {
  const key = normalizePresetName(name).toLowerCase()
  return BUILT_IN_PRESETS.some(preset => preset.name.toLowerCase() === key)
}

export function findPresetByName (presets: SimulationPreset[], name: string) {
  const key = normalizePresetName(name).toLowerCase()
  return presets.find(preset => preset.name.toLowerCase() === key)
}

interface PresetState {
  presets: SimulationPreset[]
  // The preset the current settings started from
  activeId: string
  // The last change could not be written to the browser's storage
  storageFailed: boolean
  // Saves the current settings under this name, replacing a preset that already has it
  savePreset: (name: string) => void
  // Replaces a preset's settings with the current ones
  updatePreset: (id: string) => void
  applyPreset: (id: string) => void
  deletePreset: (id: string) => void
  // Adds presets read from a file (setup_share.ts): one whose name a preset already has is left out, as is
  // one with a built-in preset's name. How many came in
  addPresets: (presets: readonly { name: string, settings: SimulationSettings }[]) => number
}

// The preset the settings started from, as its entry: the Default one where a saved preset has since gone
export const activePresetOf = (state: Pick<PresetState, 'presets' | 'activeId'>): Readonly<SimulationPreset> =>
  BUILT_IN_PRESETS.find(preset => preset.id === state.activeId) ?? state.presets.find(preset => preset.id === state.activeId) ?? DEFAULT_PRESET

export const usePresetStore = createWithEqualityFn<PresetState>((set, get) => {
  const commit = (presets: SimulationPreset[], activeId: string) => {
    set({ presets, activeId, storageFailed: !storePresets(presets) })
  }
  // The viewer's own, where a comparison had put the preset's in the store
  const currentSettings = () => {
    ownSettings()
    return pickSimulationSettings(useParticleStore.getState())
  }

  return {
    presets: typeof window === 'undefined' ? [] : loadPresets(),
    activeId: DEFAULT_PRESET_ID,
    storageFailed: false,

    savePreset: (rawName) => {
      const name = normalizePresetName(rawName)
      if (!name || isReservedPresetName(name)) return
      const { presets } = get()
      const existing = findPresetByName(presets, name)
      if (existing) {
        commit(presets.map(preset => preset.id === existing.id ? { ...preset, name, settings: currentSettings() } : preset), existing.id)
        return
      }
      const preset = { id: createPresetId(), name, settings: currentSettings() }
      commit([...presets, preset], preset.id)
    },

    updatePreset: (id) => {
      const { presets } = get()
      if (!presets.some(preset => preset.id === id)) return
      commit(presets.map(preset => preset.id === id ? { ...preset, settings: currentSettings() } : preset), id)
    },

    applyPreset: (id) => {
      const preset = BUILT_IN_PRESETS.find(entry => entry.id === id) ?? get().presets.find(entry => entry.id === id)
      if (!preset) return
      useParticleStore.setState(pickSimulationSettings(preset.settings))
      set({ activeId: preset.id })
    },

    deletePreset: (id) => {
      const { presets, activeId } = get()
      if (!presets.some(preset => preset.id === id)) return
      commit(presets.filter(preset => preset.id !== id), activeId === id ? DEFAULT_PRESET_ID : activeId)
    },

    addPresets: (incoming) => {
      const { presets, activeId } = get()
      const next = [...presets]
      for (const entry of incoming) {
        const name = normalizePresetName(entry.name)
        if (!name || isReservedPresetName(name) || findPresetByName(next, name)) continue
        next.push({ id: createPresetId(), name, settings: pickSimulationSettings(entry.settings) })
      }
      const added = next.length - presets.length
      if (added > 0) commit(next, activeId)
      return added
    }
  }
})

// Where Home puts the camera (camera_keys.ts): the camera of the preset the settings started from, so the
// view a scene of the presets was made with is the one a reset comes back to, and not the Default preset's
export const cameraHome = () => activePresetOf(usePresetStore.getState()).settings
