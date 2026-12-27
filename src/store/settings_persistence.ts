// Keeps the current settings in this browser across reloads. Only what differs from the defaults is
// stored, so a setting the visitor never touched keeps following the defaults of the page.
import { useFilmStore } from './film_store'
import { useParticleStore, type ParticleState } from './particle_store'
import { DEFAULT_PRESET, DEFAULT_PRESET_ID, isBuiltInPreset, usePresetStore } from './preset_store'
import {
  SIMULATION_SETTING_KEYS,
  changedSimulationSettings,
  readSimulationSettings
} from '../lib/simulation_presets'
import { DEVICE_SETTING_KEYS, RENDER_SCALE_LEAST, RENDER_SCALE_MOST } from '../lib/simulation_specs'

const STORAGE_KEY = 'simulation-settings-v1'
// A slider drag or a scroll writes once, after it settles
const SAVE_DELAY_MS = 250
// The write waits for an idle moment between frames, but no longer than this
const SAVE_IDLE_TIMEOUT_MS = 1000

interface StoredSettings {
  settings?: Record<string, unknown>
  // 'c' once the settings are saved in the units of 09.12.2026 on, the flight in c (readSimulationSettings)
  units?: unknown
  frameRateCap?: unknown
  fpsCounter?: unknown
  renderScale?: unknown
  antialiasing?: unknown
  cameraTrails?: unknown
  settleField?: unknown
  activePresetId?: unknown
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

// Captured before the stored values are applied
const {
  frameRateCap: defaultFrameRateCap,
  fpsCounter: defaultFpsCounter,
  renderScale: defaultRenderScale,
  antialiasing: defaultAntialiasing,
  cameraTrails: defaultCameraTrails,
  settleField: defaultSettleField
} = useParticleStore.getState()

function readStoredSettings (): StoredSettings | null {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')
    return isRecord(stored) ? stored : null
  } catch {
    return null
  }
}

function restoreSettings () {
  const stored = readStoredSettings()
  if (!stored) return

  const { frameRateCap, fpsCounter, renderScale, antialiasing, cameraTrails, settleField, activePresetId } = stored
  useParticleStore.setState({
    ...readSimulationSettings(isRecord(stored.settings) ? stored.settings : {}, DEFAULT_PRESET.settings, stored.units !== 'c'),
    frameRateCap: typeof frameRateCap === 'number' && Number.isFinite(frameRateCap) && frameRateCap >= 0 ? frameRateCap : defaultFrameRateCap,
    fpsCounter: typeof fpsCounter === 'boolean' ? fpsCounter : defaultFpsCounter,
    renderScale: typeof renderScale === 'number' && renderScale >= RENDER_SCALE_LEAST && renderScale <= RENDER_SCALE_MOST ? renderScale : defaultRenderScale,
    antialiasing: typeof antialiasing === 'boolean' ? antialiasing : defaultAntialiasing,
    cameraTrails: typeof cameraTrails === 'boolean' ? cameraTrails : defaultCameraTrails,
    settleField: typeof settleField === 'boolean' ? settleField : defaultSettleField
  })
  if (typeof activePresetId === 'string' &&
    (isBuiltInPreset(activePresetId) || usePresetStore.getState().presets.some(preset => preset.id === activePresetId))) {
    usePresetStore.setState({ activeId: activePresetId })
  }
}

function saveSettings () {
  const state = useParticleStore.getState()
  const { activeId } = usePresetStore.getState()
  const settings = changedSimulationSettings(state, DEFAULT_PRESET.settings)

  const stored: StoredSettings = {}
  if (Object.keys(settings).length > 0) {
    stored.settings = settings
    stored.units = 'c'
  }
  if (state.frameRateCap !== defaultFrameRateCap) stored.frameRateCap = state.frameRateCap
  if (state.fpsCounter !== defaultFpsCounter) stored.fpsCounter = state.fpsCounter
  if (state.renderScale !== defaultRenderScale) stored.renderScale = state.renderScale
  if (state.antialiasing !== defaultAntialiasing) stored.antialiasing = state.antialiasing
  if (state.cameraTrails !== defaultCameraTrails) stored.cameraTrails = state.cameraTrails
  if (state.settleField !== defaultSettleField) stored.settleField = state.settleField
  if (activeId !== DEFAULT_PRESET_ID) stored.activePresetId = activeId

  try {
    if (Object.keys(stored).length === 0) window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
  } catch {
    // Storage blocked: the settings still apply until the page reloads
  }
}

/** Whether a write of the store moved a setting. Runs on every one, the frame rate readout included, so it only compares values */
export function settingsChanged (state: ParticleState, previous: ParticleState) {
  for (const key of DEVICE_SETTING_KEYS) {
    if (state[key] !== previous[key]) return true
  }
  for (const key of SIMULATION_SETTING_KEYS) {
    if (state[key] !== previous[key]) return true
  }
  return false
}

// While the film mode lends the Settings panel to a film (film_session.ts), the page's own settings stand
// in the store for the film's and are not written down; the mode puts the page's back before it lets go
let held = false
export function holdSettingsPersistence (hold: boolean) {
  held = hold
}
// Whether a film has the store now: what is written to it then is the film's, and no step of the viewer's
// (setting_history.ts)
export const settingsHeld = () => held

// While the scene shows a preset beside the viewer's settings (compare of setting_history.ts) the store holds
// the preset's, which are not the viewer's to keep: nothing is written down until the comparison ends
let compared = false
export function holdForComparison (hold: boolean) {
  compared = hold
}

// A link opened as the page came lays its settings over the viewer's own (setup_share.ts), which stay written down
// until the viewer changes something; what the link brought is written down from then on
let linked = false
let release = () => {}
export function holdForLink (hold: boolean) {
  linked = hold
  if (!hold) release()
}

// Whether what stands in the store is another's and not the viewer's: the film mode's, a comparison's, a link's not
// touched yet, or that of a film played in the page's own scene (film_in_scene.ts), which writes it every frame and
// puts the viewer's back when it stops. A page closed or reloaded under such a film opens with the viewer's own
const lent = () => held || compared || linked || useFilmStore.getState().inScene

// Applies the stored settings and keeps them up to date; call before the first render
export function startSettingsPersistence () {
  restoreSettings()

  let saveTimer = 0
  let unsaved = false
  const saveIfNeeded = () => {
    if (!unsaved || lent()) return
    unsaved = false
    saveSettings()
  }
  const scheduleSave = () => {
    unsaved = true
    window.clearTimeout(saveTimer)
    saveTimer = window.setTimeout(() => {
      // Safari has no idle callback
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(saveIfNeeded, { timeout: SAVE_IDLE_TIMEOUT_MS })
      } else {
        saveIfNeeded()
      }
    }, SAVE_DELAY_MS)
  }
  release = scheduleSave
  // A change made right before leaving the page must not wait for the delay
  const saveNow = () => {
    window.clearTimeout(saveTimer)
    saveIfNeeded()
  }

  useParticleStore.subscribe((state, previous) => {
    if (!lent() && settingsChanged(state, previous)) scheduleSave()
  })
  usePresetStore.subscribe((state, previous) => {
    if (state.activeId !== previous.activeId) scheduleSave()
  })
  // The film in the scene over: what it leaves, the viewer's put back or its own kept, is the viewer's now
  useFilmStore.subscribe((state, previous) => {
    if (previous.inScene && !state.inScene) scheduleSave()
  })
  window.addEventListener('pagehide', saveNow)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveNow()
  })
}
