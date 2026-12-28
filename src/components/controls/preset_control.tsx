import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { BUILT_IN_NAMES, BUILT_IN_PRESETS, DEFAULT_PRESET, isBuiltInPreset, usePresetStore } from '../../store/preset_store'
import { sayWay } from '../../lib/key_ways'
import { freeName } from '../../lib/preset_names'
import type { SimulationPreset, SimulationSettings } from '../../lib/simulation_presets'
import { settingsCategory } from '../../lib/settings_categories'
import { useOneStop } from '../../hooks/use_one_stop'
import { changedFrom } from '../../hooks/use_preset_in_use'
import { VIEW_KEYS, changesOf } from '../../store/setting_changes'
import { backUnderLink, copyPresetSettings, copySetupLink, exportSetup, forgetUnderLink, pickSetupFile, useUnderLink } from '../../store/setup_share'
import { keysOrTouch } from '../../store/undo_words'
import { useWorkspace } from '../../store/workspace_store'
import { applyPresetSaid, deletePresetSaid, renamePresetSaid, savePresetSaid, updatePresetSaid } from '../deck/commands'
import PresetItem, { type PresetActs } from './preset_item'
import PresetSaveForm from './preset_save_form'
import { SettingsGroup } from './settings_section'
import Still from './still'

type Preset = Readonly<SimulationPreset>

const VIEW = [...VIEW_KEYS] as (keyof SimulationSettings)[]
const viewMoved = (state: ParticleState, settings: SimulationSettings) => VIEW.some(key => state[key] !== settings[key])

// The active preset, whether the settings have moved away from it, and whether the camera has. The answer re-renders
// its reader only when it flips, not on every change of a setting
function useActivePreset () {
  const presets = usePresetStore(state => state.presets)
  const activeId = usePresetStore(state => state.activeId)
  const list = [...presets, ...BUILT_IN_PRESETS]
  const active = list.find(preset => preset.id === activeId) ?? DEFAULT_PRESET
  // Where the camera stands apart, as the bar's line of the preset in use has it
  const modified = useParticleStore(state => changedFrom(state, active.settings))
  const reframed = useParticleStore(state => viewMoved(state, active.settings))
  return { presets, active, modified, reframed }
}

// The heading of the presets saved in this browser
const SAVED_GROUP = 'Saved by you'
// The heading of the viewer's own settings a link was laid over, and their row (setup_share.ts)
const UNDER_GROUP = 'Before the link you opened'
const UNDER_ID = 'under-link'
const UNDER_NAME = 'Your settings'

interface PresetRun {
  title: string
  presets: Preset[]
}

// The built-in presets in the order they come, cut into runs under the headings of their groups: by what they
// show, a few to a heading
const BUILT_IN_RUNS = BUILT_IN_PRESETS.reduce<PresetRun[]>((runs, preset) => {
  const title = preset.group ?? ''
  const last = runs[runs.length - 1]
  if (last?.title === title) last.presets.push(preset)
  else runs.push({ title, presets: [preset] })
  return runs
}, [])

// One step, whatever it moves: Ctrl+Z brings back the settings it replaced, and what is said of it says so
const BUILT_IN_ACTS: PresetActs = { apply: ({ id, name }) => applyPresetSaid(id, name) }
const SAVED_ACTS: PresetActs = { ...BUILT_IN_ACTS, copy: copyPresetSettings, update: updatePresetSaid, rename: renamePresetSaid, remove: deletePresetSaid }
const UNDER_ACTS: PresetActs = { apply: backUnderLink, remove: forgetUnderLink }
const actsOf = (id: string) => id === UNDER_ID ? UNDER_ACTS : isBuiltInPreset(id) ? BUILT_IN_ACTS : SAVED_ACTS

// The device's own settings, which no preset holds, on their defaults: a preset is counted over them
const PAGE_DEFAULTS = useParticleStore.getInitialState()
const told = new WeakMap<SimulationSettings, string>()

// What a saved preset is, told by what it sets: how many settings, and the category that holds the most of them
function whatItChanges (settings: SimulationSettings) {
  const known = told.get(settings)
  if (known !== undefined) return known
  const { total, byCategory, view } = changesOf({ ...PAGE_DEFAULTS, ...settings })
  const held = Object.entries(byCategory).sort((a, b) => b[1] - a[1])
  const text = total === 0
    ? view > 0 ? 'The scene as it opens, seen from elsewhere' : 'The scene as it opens'
    : `${total} ${total === 1 ? 'setting' : 'settings'} off default, ${held.length > 1 ? 'most ' : ''}in ${settingsCategory(held[0][0]).title}`
  told.set(settings, text)
  return text
}

const describe = (preset: Preset) => preset.description ?? (isBuiltInPreset(preset.id) ? 'The scene as it opens' : whatItChanges(preset.settings))

const SHARE_BUTTON = 'flex h-7 min-w-0 flex-1 items-center justify-center gap-1.5 border border-rule-strong px-1.5 text-micro font-medium text-ink-2 transition-colors duration-100 hover:border-ink-2 hover:text-ink max-md:h-11'

// What is done with the setup as a whole: passed on as a link, written to a file, read from one. A text the browser
// kept from its clipboard stands in their place, picked, until it is copied by hand
function ShareRow () {
  const refused = usePresetStore(state => state.refused)
  const first = useRef<HTMLButtonElement>(null)
  const giveBack = useRef(false)
  useEffect(() => {
    if (!refused && giveBack.current) first.current?.focus()
    giveBack.current = false
  }, [refused])
  const close = () => {
    giveBack.current = true
    usePresetStore.setState({ refused: null })
  }

  if (refused) {
    return (
      <div
        className="my-2 ml-[1.625rem] mr-6 flex gap-1"
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          close()
        }}
      >
        <input
          type="text"
          readOnly
          data-refused=""
          value={refused.text}
          onFocus={event => event.target.select()}
          // Once the browser has taken it
          onCopy={() => window.setTimeout(close, 0)}
          aria-label={`${refused.what === 'link' ? 'The link' : 'The settings as text'}: ${keysOrTouch(`${sayWay(['Ctrl', 'C'])} copies`, 'press and hold to copy')} ${refused.what === 'link' ? 'it' : 'them'}`}
          className="h-7 min-w-0 flex-1 border border-rule-strong bg-carbon px-2 text-micro text-ink focus-visible:border-ink focus-visible:outline-offset-0 max-md:h-11"
        />
        <button type="button" aria-label="Close the text to copy" title="Close (Esc)" onClick={close} className={cn(SHARE_BUTTON, 'w-7 flex-none px-0 max-md:w-11')}>
          <X aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </div>
    )
  }
  return (
    <div role="group" aria-label="Share the settings" className="my-2 ml-[1.625rem] mr-6 flex gap-1">
      <button ref={first} type="button" title="Copy a link that opens the scene with these settings" onClick={copySetupLink} className={SHARE_BUTTON}>
        <span className="truncate">Copy link</span>
      </button>
      <button type="button" title="Save these settings and your presets to a file" onClick={exportSetup} className={SHARE_BUTTON}>
        <span className="truncate">Save file</span>
      </button>
      <button type="button" title="Load settings and presets from a file" onClick={pickSetupFile} className={SHARE_BUTTON}>
        <span className="truncate">Load file</span>
      </button>
    </div>
  )
}

// The list is one Tab stop: the arrows go along the headings, which fold, and the rows, and into a row's acts
const ONE_STOP = { stops: '[data-group-head] > button, [data-preset-apply]', row: '[data-preset-id]', acts: '[data-preset-acts] button' }

// Saves the whole simulation setup under a name and brings it back with one click. Over the list, in place however far
// it scrolls, stand a strip and the save button. The strip shows what the preset under the pointer or the focus draws,
// the one in use while neither is on one: its still (a built-in one's of public/presets, drawn by
// scripts/preset_stills.mjs, a saved one's taken as it was saved) and what it is in words. Then the setup is passed on
// as a link, written to a file and read from one; then the presets, the viewer's own first
function PresetControl () {
  const { presets, active, modified, reframed } = useActivePreset()
  const stills = usePresetStore(state => state.stills)
  const picturing = usePresetStore(state => state.picturing)
  const naming = usePresetStore(state => state.naming)
  const storageFailed = usePresetStore(state => state.storageFailed)
  const under = useUnderLink(state => state.under)
  const benches = useWorkspace(state => state.benches)
  const onShow = useFilmStore(state => state.open)
  // A film stands in front of the scene, whose picture is then another setup's
  const filmed = useFilmStore(state => state.open || state.inScene)
  // The preset the pointer or the focus is on, and whether the keys brought it there
  const [pointed, setPointed] = useState<string | null>(null)
  const [keyed, setKeyed] = useState(false)
  const oneStop = useOneStop({ ...ONE_STOP, current: active.id })
  const own = [...presets].reverse()
  const underSettings = under && !under.back ? under.own.settings : null
  // The same object while it stands, so its row is not drawn again
  const underPreset = useMemo<Preset | null>(() => underSettings && { id: UNDER_ID, name: UNDER_NAME, settings: underSettings }, [underSettings])
  const about = [...(underPreset ? [underPreset] : []), ...own, ...BUILT_IN_PRESETS].find(preset => preset.id === pointed) ?? active
  const point = (target: EventTarget, byKey: boolean) => {
    setPointed((target as Element).closest<HTMLElement>('[data-preset-id]')?.dataset.presetId ?? null)
    setKeyed(byKey)
  }
  const stillOf = (id: string) => isBuiltInPreset(id) ? `${import.meta.env.BASE_URL}presets/${id}.webp` : stills[id]
  const runs = [...(underPreset ? [{ title: UNDER_GROUP, presets: [underPreset] }] : []), ...(own.length > 0 ? [{ title: SAVED_GROUP, presets: own }] : []), ...BUILT_IN_RUNS]
  const names = presets.map(preset => preset.name)
  const { rename, remove } = actsOf(about.id)

  return (
    <div
      role="group"
      aria-label="Simulation presets"
      onPointerOver={event => point(event.target, false)}
      onPointerLeave={() => setPointed(null)}
      onFocusCapture={event => point(event.target, event.target.matches(':focus-visible'))}
      onBlurCapture={() => setPointed(null)}
    >
      <div data-preset-top="" className="sticky top-[var(--settings-head)] z-[4] border-b border-rule-strong bg-surface">
        {/* Read with each preset's name by a screen reader (its aria-description), so this one is the eye's */}
        <div aria-hidden="true" data-preset-about="" className="flex h-[4.125rem] items-center gap-2.5 pl-[1.625rem] pr-2">
          <Still address={stillOf(about.id)} width={96} height={54} loading="eager">{picturing === about.id ? '' : 'no picture'}</Still>
          <p className="line-clamp-4 min-w-0 text-micro text-ink-2">
            <span className="font-medium text-ink">{about.name}</span>
            {` · ${describe(about)}`}
            {keyed && pointed !== null && remove && ` · ${rename ? 'F2 renames it, → goes to its buttons' : '→ goes to Delete'}`}
          </p>
        </div>
        <PresetSaveForm
          subject="the current settings"
          open={naming}
          onOpenChange={open => usePresetStore.setState({ naming: open })}
          suggest={() => freeName([...BUILT_IN_NAMES, ...names], active.name)}
          reserved={BUILT_IN_NAMES}
          taken={names}
          onSave={savePresetSaid}
          problem={storageFailed ? 'Presets end on reload: Save file keeps them' : ''}
        />
      </div>
      <ShareRow />
      {/* No scroll box of its own: the section collapses, and a list inside the scrolling panel would trap the wheel */}
      <div {...oneStop}>
        {runs.map(run => (
          <SettingsGroup key={run.title} label={run.title}>
            <ul>
              {run.presets.map((preset) => {
                const inUse = preset.id === active.id
                return (
                  <PresetItem
                    key={preset.id}
                    preset={preset}
                    acts={actsOf(preset.id)}
                    description={describe(preset)}
                    still={stillOf(preset.id)}
                    active={inUse}
                    changed={inUse && modified}
                    picturable={inUse && (reframed || !stills[preset.id]) && picturing !== preset.id && !filmed}
                    filmed={inUse && filmed}
                    overFilm={onShow && preset.id !== UNDER_ID}
                    benched={isBuiltInPreset(preset.id) ? 0 : benches[preset.id]?.length ?? 0}
                  />
                )
              })}
            </ul>
          </SettingsGroup>
        ))}
      </div>
    </div>
  )
}

export default PresetControl
