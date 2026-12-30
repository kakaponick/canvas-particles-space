import { memo, useEffect, useId, useRef, useState } from 'react'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { DEFAULT_PRESET } from '../../store/preset_store'
import { useShapeProblemStore } from '../../store/shape_problem_store'
import { SIMULATION_SHAPE_SPECS, SIMULATION_TEXT_SPECS, type SimulationShapeKey, type SimulationTextKey } from '../../lib/simulation_specs'
import { readShapeSpec, shapeOrField } from '../../lib/shape_spec'
import { useInert } from '../../store/setting_inert'
import { resetMarks, useRowBack } from './row_back'
import { RowGrip, RowReset } from './row_parts'

const defaults = DEFAULT_PRESET.settings as Partial<Record<SimulationShapeKey | SimulationTextKey, string>>

// What is wrong with a text as a shape, or null for a shape
function shapeProblem (text: string) {
  try {
    readShapeSpec(text)
    return null
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

// What a text row edits: a shape of the field, or plain words (the title's)
interface TextKind {
  label: string
  hint: string
  // What is wrong with a text, or null; the text as the setting keeps it; what the empty field says
  problemOf: (text: string) => string | null
  settle: (text: string) => string
  empty: string
}

const shapeKind = (field: SimulationShapeKey): TextKind => ({ ...SIMULATION_SHAPE_SPECS[field], problemOf: shapeProblem, settle: shapeOrField, empty: 'no shape' })
const wordsKind = (field: SimulationTextKey): TextKind => {
  const { label, hint, maxLength } = SIMULATION_TEXT_SPECS[field]
  return { label, hint, problemOf: text => text.length > maxLength ? `At most ${maxLength} letters` : null, settle: text => text, empty: 'no words' }
}

// A row for one shape of the field (shape_spec.ts), bound to its setting as SettingColor is to a colour: the
// text is edited in place and set on Enter or when the focus leaves, so the page draws the shape once and not
// at every keystroke; Shift+Enter starts a new line of words and Escape puts the text back. A text that is no
// shape is not set, and the line under it says why, as it says why a shape that was set cannot be drawn; the
// line keeps its place while it has nothing to say, so the rows below never move. Its name and hint come from
// the settings registry, which the agent API reads too
const TextRow = memo(function TextRow ({ field, kind }: { field: SimulationShapeKey | SimulationTextKey, kind: TextKind }) {
  const value = useParticleStore(state => state[field])
  const failed = useShapeProblemStore(state => state.problems[value])
  const [draft, setDraft] = useState(value)
  const descriptionId = useId()
  const problemId = useId()
  const rowRef = useRef<HTMLDivElement>(null)
  const { label, hint, problemOf } = kind
  const inert = useInert(field)
  const way = useRowBack(field)
  const reset = defaults[field] ?? ''
  // An outside change (a preset, a film, the agent API) shows at once
  useEffect(() => setDraft(value), [value])
  const unreadable = problemOf(draft)
  const problem = unreadable ?? (draft === value ? failed ?? null : null)
  const moved = value !== reset

  const commit = (text: string) => {
    if (problemOf(text) !== null) return
    const next = kind.settle(text)
    if (next === useParticleStore.getState()[field]) return
    useParticleStore.setState({ [field]: next } as Partial<ParticleState>)
  }
  // Back to the default, the draft too when the setting already holds it; or to what the row is measured from in its place
  const putBack = () => {
    if (way) {
      setDraft(value)
      way.onReset()
      return
    }
    setDraft(reset)
    if (useParticleStore.getState()[field] !== reset) useParticleStore.setState({ [field]: reset } as Partial<ParticleState>)
  }
  const back = useRef(putBack)
  back.current = putBack

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    // Reset from the context menu
    const handleReset = () => back.current()
    row.addEventListener('hint-reset', handleReset)
    return () => row.removeEventListener('hint-reset', handleReset)
  }, [])

  return (
    <div
      ref={rowRef}
      className="min-w-0"
      data-setting-key={field}
      data-changed={moved ? 'moved' : undefined}
      data-hint={hint}
      data-hint-label={label}
      {...resetMarks(way, reset || kind.empty)}
      data-inert={inert}
    >
      <div className="row">
        <RowGrip settingKey={field} name={label} />
        <label
          // 44 px on the narrow sheet under a finger, as every row there, by its padding, so a field of several lines keeps its
          // top edge
          className="flex min-h-[1.625rem] min-w-0 items-start gap-3 border-b border-border px-0.5 py-[0.3125rem] transition-colors duration-100 hover:bg-foreground/[0.05] max-md:[@media(pointer:coarse)]:min-h-11 max-md:[@media(pointer:coarse)]:py-3.5
            focus-within:bg-muted/50 focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring"
        >
          <span data-row-name="" className="shrink-0 text-label text-foreground">{label}</span>
          <textarea
            rows={Math.min(Math.max(draft.split('\n').length, 1), 4)}
            value={draft}
            spellCheck={false}
            placeholder={kind.empty}
            aria-describedby={`${descriptionId} ${problemId}`}
            aria-invalid={unreadable !== null}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => commit(draft)}
            onKeyDown={(event) => {
              // A key that composes a letter (an IME) is the composition's
              if (event.nativeEvent.isComposing) return
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                commit(draft)
              } else if (event.key === 'Escape') {
                // The panel leaves Escape to a text field: the first puts the text back, the next leaves the
                // field for the panel, where one more closes it
                if (draft !== value) setDraft(value)
                else event.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus()
              }
            }}
            className={`min-w-0 flex-1 resize-none bg-transparent text-right font-mono text-data font-medium [outline:none]
              placeholder:font-normal placeholder:text-subtle-foreground ${unreadable === null ? 'text-foreground' : 'text-destructive'}`}
          />
        </label>
        <RowReset shown={moved} name={label} to={reset || kind.empty} onReset={putBack} back={way && { ...way, onReset: putBack }} />
      </div>
      <p id={descriptionId} hidden>{`${hint}. Enter sets it, Shift+Enter starts a new line, Escape puts it back`}</p>
      {/* Always in its place, a line tall, so a problem that comes and goes moves no row; a screen reader
          hears it when it appears */}
      <p id={problemId} role="status" className="mx-6 min-h-4 truncate px-0.5 text-micro text-destructive" title={problem ?? undefined}>
        {problem}
      </p>
    </div>
  )
})

// A row for one shape of the field. On the Bench its name is its own already, so it takes the same row
const SettingShape = memo(function SettingShape ({ field }: { field: SimulationShapeKey }) {
  return <TextRow field={field} kind={shapeKind(field)} />
})

// A row for a setting that is plain words (the title's), edited the same way
export const SettingText = memo(function SettingText ({ field }: { field: SimulationTextKey }) {
  return <TextRow field={field} kind={wordsKind(field)} />
})

export default SettingShape
