import { sameSettingsBut, type SimulationSettings } from '../lib/simulation_presets'
import { useParticleStore } from '../store/particle_store'
import { BUILT_IN_PRESETS, DEFAULT_PRESET, usePresetStore } from '../store/preset_store'
import { VIEW_KEYS } from '../store/setting_changes'

// Changed from a preset's settings, the camera aside: looking round changes no setup. The last answer is kept: the
// store reports every update, the measured frame rate's too
let last: { state: unknown, settings: unknown, changed: boolean } | null = null
export function changedFrom (state: SimulationSettings, settings: SimulationSettings) {
  if (last?.state !== state || last.settings !== settings) last = { state, settings, changed: !sameSettingsBut(state, settings, VIEW_KEYS) }
  return last.changed
}

export function usePresetInUse () {
  const presets = usePresetStore(state => state.presets)
  const activeId = usePresetStore(state => state.activeId)
  const active = [...BUILT_IN_PRESETS, ...presets].find(preset => preset.id === activeId) ?? DEFAULT_PRESET
  const changed = useParticleStore(state => changedFrom(state, active.settings))
  return { name: active.name, changed }
}
