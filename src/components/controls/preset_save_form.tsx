import { useEffect, useId, useRef, useState, type FocusEvent, type FormEvent } from 'react'
import { Plus, Save, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { hasName, nameProblem } from '../../lib/preset_names'
import { cleanPresetName } from '../../lib/simulation_presets'
import ToggleButton from './toggle_button'

interface PresetSaveFormProps {
  // What is saved, for the field: "the current settings"
  subject: string
  // The name field is open; whoever holds the form opens it from elsewhere too (the palette)
  open: boolean
  onOpenChange: (open: boolean) => void
  // The name the field opens with, one no preset has: Enter keeps it, typing replaces it
  suggest: () => string
  // The built-in presets' names, which no saved one takes
  reserved: readonly string[]
  // The saved presets' names: saving under one of them replaces it
  taken: readonly string[]
  onSave: (name: string) => void
  // What went wrong with the last write, which the line under the field says while the name has nothing wrong with it
  problem?: string
}

// The button and the form grow to 44 px on the narrow sheet, where a finger works them
const TOUCH = 'h-7 max-md:h-11'

// Saving is rare, so the panel shows one Save as button; it opens the name field in its place and at its
// height, and Escape or leaving the field as it opened closes it again. The line under it is always there, so
// nothing below moves as the field opens or a name is refused
function PresetSaveForm ({ subject, open, onOpenChange, suggest, reserved, taken, onSave, problem = '' }: PresetSaveFormProps) {
  const [name, setName] = useState('')
  const [suggested, setSuggested] = useState('')
  // Save was pressed with no name in the field
  const [asked, setAsked] = useState(false)
  // Every opening starts with a name of its own, whatever opened it
  const [stood, setStood] = useState(false)
  if (open !== stood) {
    const start = open ? suggest() : ''
    setStood(open)
    setName(start)
    setSuggested(start)
    setAsked(false)
  }
  const empty = name.trim() === ''
  const replaces = !empty && hasName(taken, name)
  const lineId = useId()
  // Why Save cannot run now; the line says a name still missing only once Save was pressed without it
  const reason = nameProblem(name, reserved, [])
  const refused = open && (!empty || asked) ? reason : ''
  const wrong = refused || problem
  // After Save, Cancel or Escape the focus goes back to Save as instead of falling to the page
  const openButton = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const refocus = useRef(false)

  useEffect(() => {
    if (open || !refocus.current) return
    refocus.current = false
    openButton.current?.focus()
  }, [open])

  const close = (returnFocus = true) => {
    refocus.current = returnFocus
    onOpenChange(false)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (reason) {
      setAsked(true)
      field.current?.focus()
      return
    }
    onSave(cleanPresetName(name))
    close()
  }

  const handleBlur = (event: FocusEvent<HTMLFormElement>) => {
    // Leaving a field nothing was typed in for somewhere else closes it and keeps the focus where it went
    if ((empty || name === suggested) && !event.currentTarget.contains(event.relatedTarget as Node | null)) close(false)
  }

  return (
    <div className="pl-[1.625rem] pr-6 pt-0.5">
      {open
        ? (
          <form
            onSubmit={handleSubmit}
            onBlur={handleBlur}
            // Escape cancels the save wherever in the form the focus is, before it is the card's
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return
              event.preventDefault()
              close()
            }}
            className="flex min-w-0 gap-1"
          >
            <input
              ref={field}
              type="text"
              autoFocus
              data-preset-name=""
              value={name}
              onChange={(event) => setName(event.target.value)}
              // The name it opened with is picked whole, for typing over
              onFocus={(event) => { if (name === suggested) event.target.select() }}
              placeholder="Preset name"
              aria-label={`Preset name for ${subject}`}
              aria-invalid={refused !== ''}
              aria-describedby={lineId}
              className={cn('min-w-0 flex-1 rounded-sm border bg-carbon px-2 text-label text-ink transition-colors duration-100 placeholder:text-ink-3 focus-visible:outline-offset-0',
                refused ? 'border-danger' : 'border-rule-strong focus-visible:border-ink', TOUCH)}
            />
            <ToggleButton
              type="submit"
              aria-pressed={undefined}
              active={reason === ''}
              aria-disabled={reason !== '' || undefined}
              aria-describedby={lineId}
              title={reason || undefined}
              className={cn('w-[5.25rem] shrink-0 px-0 aria-disabled:opacity-50', TOUCH)}
            >
              <Save aria-hidden="true" className="h-3.5 w-3.5" />
              {replaces ? 'Replace' : 'Save'}
            </ToggleButton>
            <ToggleButton onClick={() => close()} aria-label="Cancel saving" title="Cancel (Esc)" className={cn('w-7 shrink-0 px-0 max-md:w-11', TOUCH)}>
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </ToggleButton>
          </form>
        )
        : (
          <ToggleButton ref={openButton} onClick={() => onOpenChange(true)} className={cn('w-full px-2', TOUCH)}>
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Save as
          </ToggleButton>
        )}
      <p id={lineId} role="status" title={wrong || undefined} className="min-h-4 truncate text-micro text-danger">{wrong}</p>
    </div>
  )
}

export default PresetSaveForm
