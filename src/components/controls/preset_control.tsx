import { useId, useState, type ReactNode } from 'react'
import { useParticleStore } from '../../store/particle_store'
import {
  BUILT_IN_PRESETS,
  DEFAULT_PRESET,
  findPresetByName,
  isBuiltInPreset,
  isReservedPresetName,
  usePresetStore
} from '../../store/preset_store'
import type { SimulationPreset } from '../../lib/simulation_presets'
import { changedFrom } from '../../hooks/use_preset_in_use'
import { copyPresetSettings, copySetupLink, exportSetup, pickSetupFile } from '../../store/setup_share'
import { applyPresetSaid } from '../deck/commands'
import PresetItem, { PresetStorageAlert } from './preset_item'
import PresetSaveForm from './preset_save_form'


// The active preset and whether the settings have moved away from it. The answer re-renders its reader only
// when it flips, not on every change of a setting
function useActivePreset () {
  const presets = usePresetStore(state => state.presets)
  const activeId = usePresetStore(state => state.activeId)
  const list = [...BUILT_IN_PRESETS, ...presets]
  const active = list.find(preset => preset.id === activeId) ?? DEFAULT_PRESET
  // Where the camera stands apart, as the bar's line of the preset in use has it
  const modified = useParticleStore(state => changedFrom(state, active.settings))
  return { presets, list, active, modified }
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
// group's name is in the other categories (SettingsGroup): under a rule, on the rows' name edge
function PresetGroup ({ title, children }: { title: string, children: ReactNode }) {
  const headingId = useId()
  return (
    <div role="group" aria-labelledby={headingId} data-preset-group="" className="mt-4 border-t border-rule-strong first:mt-0">
      <h3 id={headingId} className="flex h-7 items-center pl-[1.625rem] text-label font-semibold text-ink">{title}</h3>
      <ul>{children}</ul>
    </div>
  )
}

const SHARE_BUTTON = 'flex h-7 min-w-0 flex-1 items-center justify-center gap-1.5 border border-rule-strong px-1.5 text-micro font-medium text-ink-2 transition-colors duration-100 hover:border-ink-2 hover:text-ink max-md:h-11'

// Saves the whole simulation setup under a name and brings it back with one click. Over the list one strip
// shows what the preset under the pointer or the focus draws, the one in use while neither is on one: its
// still (public/presets, drawn by scripts/preset_stills.mjs) and what it is in words. Its place is kept, so
// the list never moves. Under the list a setup is saved under a name, passed on as
// a link, written to a file and read from one
function PresetControl () {
  const { presets, list, active, modified } = useActivePreset()
  const storageFailed = usePresetStore(state => state.storageFailed)
  const savePreset = usePresetStore(state => state.savePreset)
  const updatePreset = usePresetStore(state => state.updatePreset)
  const deletePreset = usePresetStore(state => state.deletePreset)
  const [pointed, setPointed] = useState<string | null>(null)
  const about = list.find(preset => preset.id === pointed) ?? active
  const point = (target: EventTarget) => setPointed((target as Element).closest<HTMLElement>('[data-preset-id]')?.dataset.presetId ?? null)

  return (
    <div
      role="group"
      aria-label="Simulation presets"
      className="pr-6"
      onPointerOver={event => point(event.target)}
      onPointerLeave={() => setPointed(null)}
      onFocusCapture={event => point(event.target)}
      onBlurCapture={() => setPointed(null)}
    >
      {/* Read with each preset's name by a screen reader (its aria-description), so this one is the eye's */}
      <div aria-hidden="true" data-preset-about="" className="sticky top-[var(--settings-head)] z-[4] -mr-6 flex h-[4.125rem] items-center gap-2.5 border-b border-rule-strong bg-surface pl-[1.625rem] pr-2">
        {/* The picture a built-in preset draws; a saved one has none, and its plate says so */}
        <span className="relative flex h-[3.375rem] w-24 shrink-0 items-center justify-center overflow-hidden border border-rule bg-carbon text-micro text-ink-3">
          {isBuiltInPreset(about.id)
            ? <img key={about.id} src={`${import.meta.env.BASE_URL}presets/${about.id}.webp`} alt="" width={96} height={54} decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.style.visibility = 'hidden' }} />
            : 'saved'}
        </span>
        <p className="line-clamp-3 min-w-0 text-micro text-ink-2">
          <span className="font-medium text-ink">{about.name}</span>
          {` · ${about.description ?? (isBuiltInPreset(about.id) ? 'The scene as it opens' : 'Saved in this browser')}`}
        </p>
      </div>
      {/* What is done with the setup as a whole stands before the list, in reach however long the list is: it
          is saved under a name, passed on as a link, written to a file and read from one */}
      <PresetSaveForm
        subject="the current settings"
        isReserved={isReservedPresetName}
        isTaken={(name) => findPresetByName(presets, name) !== undefined}
        onSave={savePreset}
        className="ml-6 mt-2 w-[calc(100%-1.5rem)] justify-center"
      />
      <div role="group" aria-label="Pass the settings on" className="mb-3 ml-6 mt-1 flex gap-1">
        <button type="button" title="Copy a link that opens the scene with these settings" onClick={copySetupLink} className={SHARE_BUTTON}>
          <span className="truncate">Copy link</span>
        </button>
        <button type="button" title="Save these settings and your presets to a file" onClick={exportSetup} className={SHARE_BUTTON}>
          <span className="truncate">Save file</span>
        </button>
        <button type="button" title="Load settings and presets from a file" onClick={pickSetupFile} className={SHARE_BUTTON}>
          <span className="truncate">Load file</span>
        </button>
      </div>
      {storageFailed && <PresetStorageAlert className="mb-2 ml-6" />}
      {/* No scroll box of its own: the section collapses, and a list inside the scrolling panel would trap the wheel */}
      {presetRuns(list).map(run => (
        <PresetGroup key={run.title} title={run.title}>
          {run.presets.map(preset => (
            <PresetItem
              key={preset.id}
              id={preset.id}
              name={preset.name}
              description={preset.description}
              active={preset.id === active.id}
              modified={modified}
              builtIn={isBuiltInPreset(preset.id)}
              subject="the current settings"
              // One step, whatever it moves: Ctrl+Z brings back the settings it replaced, and the line over the
              // scene says so
              onApply={() => applyPresetSaid(preset.id, preset.name, modified)}
              onCopy={() => copyPresetSettings(preset)}
              onUpdate={() => updatePreset(preset.id)}
              onDelete={() => deletePreset(preset.id)}
              className="shrink-0"
              nameClassName="flex-1"
            />
          ))}
        </PresetGroup>
      ))}
    </div>
  )
}

export default PresetControl
