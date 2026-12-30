import { createWithEqualityFn } from 'zustand/traditional'
import { ownSettings } from './own_settings'
import { useParticleStore } from './particle_store'
import {
  normalizePresetName,
  parseSimulationPresets,
  pickSimulationSettings,
  sameSettingsBut,
  type SimulationPreset,
  type SimulationSettings
} from '../lib/simulation_presets'
import { freeName, hasName } from '../lib/preset_names'
import { joinPresets } from '../lib/setup_file'
import { isStill } from '../lib/scene_still'
import { SIMULATION_SETTING_SPECS, type SimulationSettingSpec } from '../lib/simulation_specs'
import { SCENE_PRESETS, type PresetGroup } from '../lib/preset_scenes'

const STORAGE_KEY = 'simulation-presets-v2'
// Presets saved before 09.12.2026, whose flight is in scene units (readSimulationSettings): read once, in the
// new units, and saved under STORAGE_KEY
const SAVED_BEFORE_KEY = 'simulation-presets-v1'
// A saved preset's still, by the preset's id after it
const STILL_KEY = 'preset-still-'
// A stored list that could not be read whole, by the moment it was written over
const UNREAD_KEY = 'simulation-presets-unread-'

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
const SCENE_PRESET_LIST: readonly Readonly<SimulationPreset>[] = SCENE_PRESETS.map(({ id, name, group, description, sets, bench }) => ({
  id,
  name,
  group,
  description,
  settings: pickSimulationSettings({ ...defaultSettings, blackHoleFollowing: false, ...sets }),
  ...(bench ? { bench } : {})
}))

// Two setups are the same in every setting, where the camera stands included
const NO_KEYS: ReadonlySet<string> = new Set()

// Presets that come with the page: they can be applied, never changed or deleted
export const BUILT_IN_PRESETS: readonly Readonly<SimulationPreset>[] = [
  DEFAULT_PRESET, NATURE_PRESET, SCHWARZSCHILD_PRESET, KERR_PRESET, WHITE_HOLE_PRESET, ...SCENE_PRESET_LIST
]

export const isBuiltInPreset = (id: string) => BUILT_IN_PRESETS.some(preset => preset.id === id)

// The presets as they are stored now, which another page of this browser may have written; null where the
// browser gives no storage
function loadPresets (): SimulationPreset[] | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored !== null) return parseSimulationPresets(stored, defaultSettings)
    return parseSimulationPresets(window.localStorage.getItem(SAVED_BEFORE_KEY), defaultSettings, true)
  } catch {
    return null
  }
}

function ownTextStands () {
  try {
    return ownText !== null && window.localStorage.getItem(STORAGE_KEY) === ownText
  } catch {
    return false
  }
}

// How many presets a stored text says it holds; -1 where it cannot be read as a list
function entriesOf (text: string) {
  try {
    const list: unknown = JSON.parse(text)
    return Array.isArray(list) ? list.length : -1
  } catch {
    return -1
  }
}

// The stills of the saved presets that have one, by the preset's id, each under a key of its own: a still that
// finds no room is left out and the list of presets is written all the same
function loadStills (presets: readonly SimulationPreset[]) {
  const stills: Record<string, string> = {}
  try {
    for (const { id } of presets) {
      const still = window.localStorage.getItem(STILL_KEY + id)
      if (isStill(still)) stills[id] = still
    }
  } catch {
    // No storage, no stills
  }
  return stills
}

// Keeps a preset's still, or takes it away. One that finds no room leaves none: what stood there shows another setup
function storeStill (id: string, still: string | null | undefined) {
  try {
    window.localStorage.removeItem(STILL_KEY + id)
    if (still) window.localStorage.setItem(STILL_KEY + id, still)
  } catch {
    // The preset stands without a picture
  }
}

// Makes room for the presets by the still of the oldest of them (an id begins with the moment it was made): what
// it took, its key and itself; null where there is none left to take
function dropStill (): [key: string, still: string] | null {
  try {
    const oldest = Object.keys(window.localStorage).filter(key => key.startsWith(STILL_KEY)).sort()[0]
    if (oldest === undefined) return null
    const still = window.localStorage.getItem(oldest) ?? ''
    window.localStorage.removeItem(oldest)
    return [oldest, still]
  } catch {
    return null
  }
}

// A preset as it is stored: the settings it sets apart from the defaults alone, so a setting it left at its
// default follows the default as the scene's laws and looks change, and the saved text reads as the knobs it turns.
// Reading it back puts the defaults under it (readSimulationSettings)
function storedPreset (preset: SimulationPreset) {
  const known = setApart.get(preset.settings)
  if (known) return { ...preset, settings: known }
  const base = defaultSettings as unknown as Record<string, unknown>
  const changes = Object.fromEntries(Object.entries(preset.settings)
    .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(base[key])))
  setApart.set(preset.settings, changes)
  return { ...preset, settings: changes }
}
// What each setup sets apart, worked out once: a save writes the whole list, and a setup is never written in place
const setApart = new WeakMap<SimulationSettings, Record<string, unknown>>()

// The list as this page last wrote it. While it stands in the storage nobody else has written there, and what the
// page holds is read again by nothing
let ownText: string | null = null

// Returns false when the browser refuses to store them. A stored text that could not be read whole is not lost
// under the new one: it is kept beside it, under a key that names the moment. The stills that made room for a list
// refused all the same are put back
function storePresets (presets: readonly SimulationPreset[]) {
  const text = JSON.stringify(presets.map(storedPreset))
  const unread = UNREAD_KEY + Date.now().toString(36)
  const taken: [key: string, still: string][] = []
  for (;;) {
    try {
      const stood = window.localStorage.getItem(STORAGE_KEY)
      if (stood !== null && stood !== ownText && parseSimulationPresets(stood, defaultSettings).length !== entriesOf(stood)) {
        window.localStorage.setItem(unread, stood)
      }
      window.localStorage.setItem(STORAGE_KEY, text)
      ownText = text
      window.localStorage.removeItem(SAVED_BEFORE_KEY)
      return true
    } catch {
      // Refused, or full of the stills
    }
    const still = dropStill()
    if (!still) break
    taken.push(still)
  }
  try {
    // The text it was a copy of still stands
    window.localStorage.removeItem(unread)
    for (const [key, still] of taken) window.localStorage.setItem(key, still)
  } catch {
    // The rest of the presets stand without a picture
  }
  return false
}

let nextId = 0
const createPresetId = () => `preset-${Date.now().toString(36)}-${(nextId++).toString(36)}`

/** The names of the presets that come with the page, which no saved one takes */
export const BUILT_IN_NAMES: readonly string[] = BUILT_IN_PRESETS.map(preset => preset.name)

const namesOf = (presets: readonly Readonly<SimulationPreset>[]) => presets.map(preset => preset.name)

export const findPresetByName = <Preset extends Readonly<SimulationPreset>>(presets: readonly Preset[], name: string) =>
  presets.find(preset => hasName([preset.name], name))

// One saved preset as it stands, for a step that takes a write to it back (setting_history.ts): with its still
// and its place in the list
export interface KeptPreset {
  preset: SimulationPreset
  still: string | undefined
  at: number
}

interface PresetState {
  // The saved presets in the order they were saved
  presets: SimulationPreset[]
  // Their pictures, by the preset's id: a preset saved before pictures were, or while a film had the scene, has none
  stills: Readonly<Record<string, string>>
  // The preset whose picture is on its way: the first frame drawn whole (sceneHand.takeStill)
  picturing: string | null
  // The field for a new preset's name is open (preset_save_form.tsx)
  naming: boolean
  // What the browser's clipboard refused, shown to be copied by hand (setup_share.ts); null while there is none
  refused: { what: 'link' | 'settings', text: string } | null
  // The preset the current settings started from
  activeId: string
  // The last change could not be written to the browser's storage
  storageFailed: boolean
  // Saves the current settings under this name, replacing a preset that already has it; its id, null for a
  // name no saved preset can have
  savePreset: (name: string) => string | null
  // Replaces a preset's settings with the current ones
  updatePreset: (id: string) => void
  // Gives a saved preset another name, its place, its settings and its picture kept; the caller has asked whether
  // it can have it (nameProblem)
  renamePreset: (id: string, name: string) => void
  // Gives a preset the picture of the settings it was drawn under, or takes away the one it had where there is
  // none; nothing where the preset holds others by now
  setStill: (id: string, settings: SimulationSettings, still: string | null) => void
  applyPreset: (id: string) => void
  deletePreset: (id: string) => void
  // Puts one preset as it stood before a step or after it, null for one that was not there, with the preset in
  // use then; every other preset stays, whoever saved it meanwhile
  putPreset: (id: string, kept: KeptPreset | null, activeId?: string) => void
  // Adds presets read from a file (setup_share.ts): one whose name a preset already has is left out, as is
  // one with a built-in preset's name. Those that came in, and the names of those left out
  addPresets: (presets: readonly { name: string, settings: SimulationSettings, still?: string }[]) => { added: readonly SimulationPreset[], left: readonly string[] }
}

/** A saved preset as it stands, for the step that writes it; null where there is none */
export function keptPreset ({ presets, stills }: Pick<PresetState, 'presets' | 'stills'>, id: string): KeptPreset | null {
  const at = presets.findIndex(preset => preset.id === id)
  return at < 0 ? null : { preset: presets[at], still: stills[id], at }
}

// The preset the settings started from, as its entry: the Default one where a saved preset has since gone
export const activePresetOf = (state: Pick<PresetState, 'presets' | 'activeId'>): Readonly<SimulationPreset> =>
  BUILT_IN_PRESETS.find(preset => preset.id === state.activeId) ?? state.presets.find(preset => preset.id === state.activeId) ?? DEFAULT_PRESET

export const usePresetStore = createWithEqualityFn<PresetState>((set, get) => {
  // The saved presets as they stand in this browser now: a write starts from them and never from what this page
  // read as it loaded, so what another page saved since stays. An entry this page already holds is the same
  // object still. While this page's own writes are refused, what it holds alone is among them
  const standing = () => {
    const { presets, storageFailed } = get()
    if (ownTextStands()) return presets
    const stored = loadPresets()
    if (!stored) return presets
    const list = stored.map(preset => presets.find(own => own.id === preset.id && own.name === preset.name && sameSettingsBut(own.settings, preset.settings, NO_KEYS)) ?? preset)
    return storageFailed ? [...list, ...presets.filter(own => !list.some(preset => preset.id === own.id))] : list
  }
  const tell = (presets: SimulationPreset[], activeId: string, storageFailed: boolean) => {
    const known = isBuiltInPreset(activeId) || presets.some(preset => preset.id === activeId)
    set({ presets, activeId: known ? activeId : DEFAULT_PRESET_ID, stills: loadStills(presets), storageFailed })
  }
  const commit = (presets: SimulationPreset[], activeId: string) => tell(presets, activeId, !storePresets(presets))
  // The viewer's own, where a comparison had put the preset's in the store
  const currentSettings = () => {
    ownSettings()
    return pickSimulationSettings(useParticleStore.getState())
  }
  const presets = typeof window === 'undefined' ? [] : loadPresets() ?? []

  // Another page of this browser wrote the presets or a still of theirs
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', ({ key }) => {
      if (key === null || key === STORAGE_KEY || key.startsWith(STILL_KEY)) tell(standing(), get().activeId, get().storageFailed)
    })
  }

  return {
    presets,
    stills: loadStills(presets),
    picturing: null,
    naming: false,
    refused: null,
    activeId: DEFAULT_PRESET_ID,
    storageFailed: false,

    savePreset: (rawName) => {
      const name = normalizePresetName(rawName)
      if (!name || hasName(BUILT_IN_NAMES, name)) return null
      const presets = standing()
      const existing = findPresetByName(presets, name)
      const saved = { id: existing?.id ?? createPresetId(), name, settings: currentSettings() }
      commit(existing ? presets.map(preset => preset === existing ? saved : preset) : [...presets, saved], saved.id)
      return saved.id
    },

    updatePreset: (id) => {
      const presets = standing()
      if (!presets.some(preset => preset.id === id)) return
      commit(presets.map(preset => preset.id === id ? { ...preset, settings: currentSettings() } : preset), id)
    },

    renamePreset: (id, name) => {
      commit(standing().map(preset => preset.id === id ? { ...preset, name: normalizePresetName(name) } : preset), get().activeId)
    },

    setStill: (id, settings, still) => {
      const { presets, picturing } = get()
      const preset = presets.find(entry => entry.id === id)
      if (preset && sameSettingsBut(preset.settings, settings, NO_KEYS)) storeStill(id, still)
      set({ stills: loadStills(presets), picturing: picturing === id ? null : picturing })
    },

    applyPreset: (id) => {
      const preset = BUILT_IN_PRESETS.find(entry => entry.id === id) ?? get().presets.find(entry => entry.id === id)
      if (!preset) return
      useParticleStore.setState(pickSimulationSettings(preset.settings))
      set({ activeId: preset.id })
    },

    deletePreset: (id) => {
      storeStill(id, null)
      commit(standing().filter(preset => preset.id !== id), get().activeId)
    },

    putPreset: (id, kept, activeId = get().activeId) => {
      const presets = standing().filter(preset => preset.id !== id)
      // Another page may have given its name to a preset of its own since
      if (kept) presets.splice(kept.at, 0, findPresetByName(presets, kept.preset.name) ? { ...kept.preset, name: freeName(namesOf(presets), kept.preset.name) } : kept.preset)
      storeStill(id, kept?.still)
      commit(presets, activeId)
    },

    addPresets: (incoming) => {
      const presets = standing()
      const { joined, left } = joinPresets([...BUILT_IN_NAMES, ...namesOf(presets)], incoming)
      const added = joined.map(({ name, settings, still }) => {
        const id = createPresetId()
        storeStill(id, still)
        return { id, name, settings: pickSimulationSettings(settings) }
      })
      if (added.length > 0) commit([...presets, ...added], get().activeId)
      return { added, left }
    }
  }
})

// Where Home puts the camera (camera_keys.ts): the camera of the preset the settings started from, so the
// view a scene of the presets was made with is the one a reset comes back to, and not the Default preset's
export const cameraHome = () => activePresetOf(usePresetStore.getState()).settings
