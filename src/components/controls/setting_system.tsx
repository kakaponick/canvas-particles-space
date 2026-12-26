import { memo, useEffect, useRef, useState, type ComponentType } from 'react'
import { loadSystemEditor, whenIdle } from '../../lib/mode_chunks'
import { SIMULATION_SYSTEM_SPECS, type SimulationSystemKey } from '../../lib/simulation_specs'
import { SYSTEM_MOST, readStarSystem, starSystemText } from '../../lib/star_system'
import { systemCount, systemNames } from '../../lib/system_words'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { resetRows, shiftOf } from '../../store/setting_changes'
import { useWorkspace } from '../../store/workspace_store'
import { revealSetting } from '../deck/hosts'
import { RowGrip, RowReset } from './row_parts'

// The list's editor (system_editor.tsx) is a chunk of its own, so the page's first script does not carry it: fetched in
// idle time once the page is up and built then into the list's row, so its card opens on it built. A card that shows
// the category sooner brings it at once
function useEditor (wanted: boolean) {
  const [Editor, setEditor] = useState<ComponentType<{ shown: boolean }> | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (Editor) return
    let gone = false
    const bring = () => {
      loadSystemEditor().then(({ default: made }) => { if (!gone) setEditor(() => made) }, () => { if (!gone) setFailed(true) })
    }
    if (wanted) bring()
    const cancel = wanted ? null : whenIdle(bring)
    return () => {
      gone = true
      cancel?.()
    }
  }, [Editor, wanted])
  return { Editor, failed }
}

function SystemEditor ({ category }: { category: string }) {
  const shown = useWorkspace(state => state.peek?.id === category || state.open.includes(category))
  const { Editor, failed } = useEditor(shown)
  if (Editor) return <Editor shown={shown} />
  return (
    <p role="status" className="px-6 py-1.5 text-micro text-ink-3">
      {failed ? 'The list could not be loaded: reload the page to edit it.' : 'Loading the list\u2026'}
    </p>
  )
}

interface SettingSystemProps {
  field: SimulationSystemKey
  // Where the row stands away from its category (setting_slider.tsx): there it is one line, the bodies by their names,
  // and a press shows them in their card
  away?: 'bench' | 'changed'
}

// The row of a star system's list. In its category it says how many bodies the list holds, and under it stands the
// editor; on the Bench and in Changed it is the row alone. Its menu copies the list as the text a film takes, and pastes
// one back
export const SettingSystem = memo(function SettingSystem ({ field, away }: SettingSystemProps) {
  const written = useParticleStore(state => state[field])
  const shift = useParticleStore(state => shiftOf(field, state))
  const rowRef = useRef<HTMLDivElement>(null)
  const { label, spokenName, hint, category } = SIMULATION_SYSTEM_SPECS[field]
  const name = away === 'bench' ? spokenName : label

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const handleReset = () => resetRows({ key: field })
    const handleCopy = (event: Event) => { (event as CustomEvent<{ text: string }>).detail.text = useParticleStore.getState()[field] }
    const handlePaste = (event: Event) => {
      const { detail } = event as CustomEvent<{ text: string, taken?: boolean }>
      try {
        useParticleStore.setState({ [field]: starSystemText(detail.text) } as Partial<ParticleState>)
        detail.taken = true
      } catch {
        // No list of bodies: the menu says so
      }
    }
    row.addEventListener('hint-reset', handleReset)
    row.addEventListener('hint-copy', handleCopy)
    row.addEventListener('hint-paste', handlePaste)
    return () => {
      row.removeEventListener('hint-reset', handleReset)
      row.removeEventListener('hint-copy', handleCopy)
      row.removeEventListener('hint-paste', handlePaste)
    }
  }, [field])

  return (
    <div
      ref={rowRef}
      className="min-w-0"
      data-setting-key={field}
      data-changed={shift ?? undefined}
      data-hint={hint}
      data-hint-label={away ? spokenName : `${spokenName} ${label}`}
      data-hint-reset="none"
      data-hint-value={systemCount(written)}
      data-hint-paste=""
    >
      <div className="row">
        <RowGrip settingKey={field} name={spokenName} />
        <div className="flex h-[1.625rem] min-w-0 items-center justify-between gap-3 border-b border-rule px-0.5 max-md:h-11">
          <span data-row-name="" className="shrink-0 text-label text-ink/90">{name}</span>
          {away
            ? (
              <button
                type="button"
                title={`${systemNames(written)}\nShow them in Star System`}
                aria-label={`${systemNames(written)}: show them in Star System`}
                onClick={event => revealSetting(field, undefined, event.currentTarget)}
                className="row-value flex h-full min-w-0 items-center font-mono text-data font-medium decoration-ink-3 underline-offset-2 hover:underline"
              >
                <span className="truncate">{systemNames(written)}</span>
              </button>
            )
            : <span data-row-value="" className="row-value shrink-0 font-mono text-data font-medium tabular-nums">{`${readStarSystem(written).length} of ${SYSTEM_MOST}`}</span>}
        </div>
        <RowReset shown={shift !== null} name={spokenName} to="none" onReset={() => resetRows({ key: field })} />
      </div>
      {!away && <SystemEditor category={category} />}
    </div>
  )
})
