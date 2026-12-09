import { useId, type ReactNode } from 'react'
import { useParticleStore } from '../../store/particle_store'
import {
  BUILT_IN_PRESETS,
  DEFAULT_PRESET,
  findPresetByName,
  isBuiltInPreset,
  isReservedPresetName,
  usePresetStore
} from '../../store/preset_store'
import { sameSimulationSettings, type SimulationPreset } from '../../lib/simulation_presets'
import PresetItem, { PresetStorageAlert } from './preset_item'
import PresetSaveForm from './preset_save_form'

// The last answer of the comparison below: the closed header and the list both ask on every store update,
// the measured frame rate's included, and the second one gets it for free
let compared: { state: unknown, settings: unknown, modified: boolean } | null = null
function differsFromPreset (state: Parameters<typeof sameSimulationSettings>[0], settings: Parameters<typeof sameSimulationSettings>[1]) {
  if (compared?.state !== state || compared.settings !== settings) {
    compared = { state, settings, modified: !sameSimulationSettings(state, settings) }
  }
  return compared.modified
}

// The active preset and whether the settings have moved away from it. The answer re-renders its reader only
// when it flips, not on every change of a setting
function useActivePreset () {
  const presets = usePresetStore(state => state.presets)
  const activeId = usePresetStore(state => state.activeId)
  const list = [...BUILT_IN_PRESETS, ...presets]
  const active = list.find(preset => preset.id === activeId) ?? DEFAULT_PRESET
  const modified = useParticleStore(state => differsFromPreset(state, active.settings))
  return { presets, list, active, modified }
}

// The active preset's name, for the closed Presets header, so the panel can open with the section closed
// and still say which setup is on
export function ActivePresetName () {
  const { active, modified } = useActivePreset()

  return (
    <span className="min-w-0 truncate pr-3 font-mono text-xs text-text-light/70">
      <span className="text-neon-cyan">{active.name}</span>
      {modified && ' · modified'}
    </span>
  )
}

// The heading of the presets saved in this browser, which stand after the built-in ones
const SAVED_GROUP = 'Saved'

interface PresetRun {
  title: string
  presets: Readonly<SimulationPreset>[]
}

// The presets in the order they come, cut into runs under the headings of their groups: the built-in ones
// by what they show, a few to a heading, then the saved ones
function presetRuns (list: readonly Readonly<SimulationPreset>[]) {
  const runs: PresetRun[] = []
  for (const preset of list) {
    const title = preset.group ?? SAVED_GROUP
    const last = runs[runs.length - 1]
    if (last?.title === title) last.presets.push(preset)
    else runs.push({ title, presets: [preset] })
  }
  return runs
}

// A run of presets under its heading, a list of its own that the heading names. The heading is set as a
// group's name is in the other categories (SettingsGroup), on the rows' label edge
function PresetGroup ({ title, children }: { title: string, children: ReactNode }) {
  const headingId = useId()
  return (
    <div role="group" aria-labelledby={headingId} data-preset-group="" className="mt-2 flex flex-col gap-1 first:mt-0">
      <h4 id={headingId} className="pl-3 font-mono text-[0.6875rem] font-medium uppercase leading-5 tracking-[1px] text-neon-cyan/90">{title}</h4>
      <ul className="flex flex-col gap-1">{children}</ul>
    </div>
  )
}

// Saves the whole simulation setup under a name and brings it back with one click
function PresetControl () {
  const { presets, list, active, modified } = useActivePreset()
  const storageFailed = usePresetStore(state => state.storageFailed)
  const savePreset = usePresetStore(state => state.savePreset)
  const applyPreset = usePresetStore(state => state.applyPreset)
  const updatePreset = usePresetStore(state => state.updatePreset)
  const deletePreset = usePresetStore(state => state.deletePreset)

  return (
    <div role="group" aria-label="Simulation presets" className="flex flex-col gap-1">
      {/* No scroll box of its own: the section collapses, and a list inside the scrolling panel would trap the wheel */}
      {presetRuns(list).map(run => (
        <PresetGroup key={run.title} title={run.title}>
          {run.presets.map(preset => (
            <PresetItem
              key={preset.id}
              name={preset.name}
              description={preset.description}
              active={preset.id === active.id}
              modified={modified}
              builtIn={isBuiltInPreset(preset.id)}
              subject="the current settings"
              onApply={() => applyPreset(preset.id)}
              onUpdate={() => updatePreset(preset.id)}
              onDelete={() => deletePreset(preset.id)}
              className="shrink-0"
              nameClassName="flex-1"
            />
          ))}
        </PresetGroup>
      ))}

      <PresetSaveForm
        subject="the current settings"
        isReserved={isReservedPresetName}
        isTaken={(name) => findPresetByName(presets, name) !== undefined}
        onSave={savePreset}
        className="w-full justify-center"
      />

      {storageFailed && <PresetStorageAlert />}
    </div>
  )
}

export default PresetControl
