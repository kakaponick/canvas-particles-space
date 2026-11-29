import { memo, useEffect, useId, useRef, useState } from 'react'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { SIMULATION_SHAPE_SPECS, type SimulationShapeKey } from '../../lib/simulation_specs'
import { isShapeText } from '../../lib/shape_spec'

// A row for one shape of the field (shape_spec.ts), bound to its setting as SettingColor is to a colour: the
// text is edited in place and set on Enter or when the focus leaves, so the page draws the shape once and not
// at every keystroke; Shift+Enter starts a new line of words and Escape puts the text back. A text that is no
// shape is marked and not set. Its name and hint come from the settings registry, which the agent API reads too
const SettingShape = memo(function SettingShape ({ field }: { field: SimulationShapeKey }) {
  const value = useParticleStore(state => state[field])
  const [draft, setDraft] = useState(value)
  const descriptionId = useId()
  const rowRef = useRef<HTMLDivElement>(null)
  const { label, hint } = SIMULATION_SHAPE_SPECS[field]
  // An outside change (a preset, a film, the agent API) shows at once
  useEffect(() => setDraft(value), [value])
  const valid = isShapeText(draft)

  const commit = (next: string) => {
    if (!isShapeText(next) || next === useParticleStore.getState()[field]) return
    useParticleStore.setState({ [field]: next } as Partial<ParticleState>)
  }

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    // Reset from the context menu: back to the field
    const handleReset = () => useParticleStore.setState({ [field]: '' } as Partial<ParticleState>)
    row.addEventListener('hint-reset', handleReset)
    return () => row.removeEventListener('hint-reset', handleReset)
  }, [field])

  return (
    <div ref={rowRef} className="min-w-0 flex-1" data-hint={hint} data-hint-label={label} data-hint-reset="EMPTY">
      <label
        className="flex min-h-7 min-w-0 items-start gap-2 bg-text-light/[0.06] px-3 py-1.5 font-mono text-xs
          transition-colors duration-150 hover:bg-neon-cyan/[0.08]
          focus-within:outline focus-within:outline-1 focus-within:outline-neon-cyan"
      >
        <span className="shrink-0 text-text-light/90">{label}</span>
        <textarea
          rows={Math.min(Math.max(draft.split('\n').length, 1), 4)}
          value={draft}
          spellCheck={false}
          placeholder="the field"
          aria-describedby={descriptionId}
          aria-invalid={!valid}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => commit(draft)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              commit(draft)
            } else if (event.key === 'Escape' && draft !== value) {
              // The panel's own Escape closes it; here it first puts the text back
              event.stopPropagation()
              setDraft(value)
            }
          }}
          className={`min-w-0 flex-1 resize-none bg-transparent text-right font-semibold leading-4 outline-none
            placeholder:font-normal placeholder:text-text-light/40 ${valid ? 'text-neon-cyan' : 'text-neon-yellow'}`}
        />
      </label>
      <p id={descriptionId} className="sr-only">{valid ? hint : `${hint}. This text is no shape and is not set`}</p>
    </div>
  )
})

export default SettingShape
