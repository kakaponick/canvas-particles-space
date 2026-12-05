import { memo, useEffect, useId, useRef, useState } from 'react'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { DEFAULT_PRESET } from '../../store/preset_store'
import { useShapeProblemStore } from '../../store/shape_problem_store'
import { SIMULATION_SHAPE_SPECS, SIMULATION_TEXT_SPECS, type SimulationShapeKey, type SimulationTextKey } from '../../lib/simulation_specs'
import { readShapeSpec, shapeOrField } from '../../lib/shape_spec'
import { useRowSearch } from './settings_scope'
import { SearchLabel } from './search_label'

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

const shapeKind = (field: SimulationShapeKey): TextKind => ({ ...SIMULATION_SHAPE_SPECS[field], problemOf: shapeProblem, settle: shapeOrField, empty: 'the field' })
const wordsKind = (field: SimulationTextKey): TextKind => {
  const { label, hint, maxLength } = SIMULATION_TEXT_SPECS[field]
  return { label, hint, problemOf: text => text.length > maxLength ? `At most ${maxLength} letters` : null, settle: text => text, empty: 'no words' }
}

// A row for one shape of the field (shape_spec.ts), bound to its setting as SettingColor is to a colour: the
// text is edited in place and set on Enter or when the focus leaves, so the page draws the shape once and not
// at every keystroke; Shift+Enter starts a new line of words and Escape puts the text back. A text that is no
// shape is not set, and the line under it says why, as it says why a shape that was set cannot be drawn. Its
// name and hint come from the settings registry, which the agent API reads too
const TextRow = memo(function TextRow ({ field, kind }: { field: SimulationShapeKey | SimulationTextKey, kind: TextKind }) {
  const value = useParticleStore(state => state[field])
  const failed = useShapeProblemStore(state => state.problems[value])
  const [draft, setDraft] = useState(value)
  const descriptionId = useId()
  const problemId = useId()
  const rowRef = useRef<HTMLDivElement>(null)
  const { label, hint, problemOf } = kind
  const search = useRowSearch(label, hint)
  const reset = defaults[field] ?? ''
  // An outside change (a preset, a film, the agent API) shows at once
  useEffect(() => setDraft(value), [value])
  const unreadable = problemOf(draft)
  const problem = unreadable ?? (draft === value ? failed ?? null : null)

  const commit = (text: string) => {
    if (problemOf(text) !== null) return
    const next = kind.settle(text)
    if (next === useParticleStore.getState()[field]) return
    useParticleStore.setState({ [field]: next } as Partial<ParticleState>)
  }

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    // Reset from the context menu: back to the default, the draft too when the setting already holds it
    const handleReset = () => {
      setDraft(reset)
      if (useParticleStore.getState()[field] !== reset) useParticleStore.setState({ [field]: reset } as Partial<ParticleState>)
    }
    row.addEventListener('hint-reset', handleReset)
    return () => row.removeEventListener('hint-reset', handleReset)
  }, [field, reset])

  return (
    <div ref={rowRef} className="min-w-0 flex-1" data-hint={hint} data-hint-label={label} data-hint-reset={reset || kind.empty} {...search}>
      <label
        // 44 px on the narrow sheet, as every row there, by its padding, so a field of several lines keeps its
        // top edge
        className="flex min-h-7 min-w-0 items-start gap-2 bg-text-light/[0.06] px-3 py-1.5 font-mono text-xs max-md:min-h-11 max-md:py-3.5
          transition-colors duration-150 hover:bg-neon-cyan/[0.08]
          focus-within:outline focus-within:outline-1 focus-within:outline-neon-cyan"
      >
        <span className="shrink-0 text-text-light/90"><SearchLabel text={label} hint={hint} /></span>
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
          className={`min-w-0 flex-1 resize-none bg-transparent text-right font-semibold leading-4 [outline:none]
            placeholder:font-normal placeholder:text-text-light/40 ${unreadable === null ? 'text-neon-cyan' : 'text-neon-yellow'}`}
        />
      </label>
      <p id={descriptionId} className="sr-only">{`${hint}. Enter sets it, Shift+Enter starts a new line, Escape puts it back`}</p>
      {/* Always in the accessibility tree, out of the layout while empty, so a screen reader announces the
          problem when it appears */}
      <p id={problemId} role="status" className="px-3 pt-0.5 font-mono text-[0.6875rem] leading-4 text-neon-yellow/90 empty:sr-only">
        {problem}
      </p>
    </div>
  )
})

// A row for one shape of the field
const SettingShape = memo(function SettingShape ({ field }: { field: SimulationShapeKey }) {
  return <TextRow field={field} kind={shapeKind(field)} />
})

// A row for a setting that is plain words (the title's), edited the same way
export const SettingText = memo(function SettingText ({ field }: { field: SimulationTextKey }) {
  return <TextRow field={field} kind={wordsKind(field)} />
})

export default SettingShape
