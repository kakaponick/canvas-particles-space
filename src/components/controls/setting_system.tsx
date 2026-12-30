import { memo, useEffect, useRef, useState, type ComponentType, type MouseEvent as ReactMouseEvent } from 'react'
import { cn, isTextEntry } from '@/lib/utils'
import { loadSystemEditor, whenIdle } from '../../lib/mode_chunks'
import { SIMULATION_SYSTEM_SPECS, type SimulationSystemKey } from '../../lib/simulation_specs'
import { SYSTEM_MOST, pastedSystem, readStarSystem } from '../../lib/star_system'
import { systemCount, systemNames } from '../../lib/system_words'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { resetRows, shiftOf } from '../../store/setting_changes'
import { useWorkspace } from '../../store/workspace_store'
import { revealSetting } from '../deck/hosts'
import { resetMarks, useRowBack } from './row_back'
import { rowName, type Away } from './row_name'
import { RowGrip, RowReset, RowWas } from './row_parts'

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

// A right click on the editor where no row of it takes one (a body's line, a button, a heading) opens nothing: the menu
// of the list is its first line's, and the browser's is for text
const noMenu = (event: ReactMouseEvent) => { if (!isTextEntry(event.target)) event.preventDefault() }

function SystemEditor ({ category }: { category: string }) {
  const shown = useWorkspace(state => state.peek?.id === category || state.open.includes(category))
  const { Editor, failed } = useEditor(shown)
  if (Editor) return <Editor shown={shown} />
  return (
    <p role="status" className="px-6 py-1.5 text-micro text-subtle-foreground">
      {failed ? 'The list could not be loaded: reload the page to edit it.' : 'Loading the list\u2026'}
    </p>
  )
}

interface SettingSystemProps {
  field: SimulationSystemKey
  // Where the row stands away from its category (setting_slider.tsx): there it is one line, the bodies by their names, or in
  // Changed by their count, which is told beside where it came from, and a press shows them in their card
  away?: Away
}

// The row of a star system's list. In its category it says how many bodies the list holds, and under it stands the
// editor; on the Bench and in Changed it is the row alone. Its menu copies the list as the text a film takes, and pastes
// one back, a film's keyframe of it too
export const SettingSystem = memo(function SettingSystem ({ field, away }: SettingSystemProps) {
  const written = useParticleStore(state => state[field])
  const shift = useParticleStore(state => shiftOf(field, state))
  const rowRef = useRef<HTMLDivElement>(null)
  const { label, spokenName, hint, category } = SIMULATION_SYSTEM_SPECS[field]
  const name = rowName(field, { label, spokenName }, away)
  const names = systemNames(written)
  const count = systemCount(written)
  const back = useRowBack(field)
  // The listeners are attached once and read the way back from here
  const way = useRef(back)
  way.current = back

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const handleReset = () => { if (way.current) way.current.onReset(); else resetRows({ key: field }) }
    const handleCopy = (event: Event) => { (event as CustomEvent<{ text: string }>).detail.text = useParticleStore.getState()[field] || '[]' }
    const handlePaste = (event: Event) => {
      const { detail } = event as CustomEvent<{ text: string, taken?: boolean, why?: string }>
      const { system, why } = pastedSystem(detail.text)
      detail.taken = system !== undefined
      detail.why = why
      if (system !== undefined) useParticleStore.setState({ [field]: system } as Partial<ParticleState>)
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
      {...resetMarks(back, 'none')}
      data-hint-value={count}
      data-hint-paste=""
    >
      <div className="row">
        <RowGrip settingKey={field} name={spokenName} />
        <div className="flex h-[1.625rem] min-w-0 items-center justify-between gap-3 border-b border-border px-0.5 max-md:[@media(pointer:coarse)]:h-11">
          <span data-row-name="" className="shrink-0 text-label text-foreground">{name}</span>
          {/* In Changed a long name of a preset is cut, never the count beside it nor the line */}
          <span className="flex h-full min-w-0 items-center gap-1.5 [&>[data-row-default]]:!flex-nowrap [&>[data-row-default]]:min-w-0">
            <RowWas shown={shift !== null} value="none" now={count} back={back} />
            {away
              ? (
                <button
                  type="button"
                  title={`${names}\nShow them in Star System`}
                  aria-label={`${names}: show them in Star System`}
                  onClick={event => revealSetting(field, undefined, event.currentTarget)}
                  className={cn('row-value flex h-full items-center font-mono text-data font-medium decoration-subtle-foreground underline-offset-2 hover:underline', away === 'changed' ? 'shrink-0 tabular-nums' : 'min-w-0')}
                >
                  <span className="truncate">{away === 'changed' ? count : names}</span>
                </button>
              )
              : <span data-row-value="" className="row-value shrink-0 font-mono text-data font-medium tabular-nums">{`${readStarSystem(written).length} of ${SYSTEM_MOST}`}</span>}
          </span>
        </div>
        <RowReset shown={shift !== null} name={spokenName} to="none" onReset={() => resetRows({ key: field })} back={back} />
      </div>
      {/* An empty hint of its own ends the search for a row's menu here (hint_menu.tsx), short of the list's */}
      {!away && (
        <div data-hint="" onContextMenu={noMenu}>
          <SystemEditor category={category} />
        </div>
      )}
    </div>
  )
})
