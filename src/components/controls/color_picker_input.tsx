import { useEffect, useId, useRef } from 'react'
import { useRowSearch } from './settings_scope'
import { SearchLabel } from './search_label'
import { RowGrip, RowReset } from './row_parts'

interface ColorPickerInputProps {
  value: string
  onChange: (color: string) => void
  label: string
  // Name for screen readers when the visible label alone does not say what the color is for
  ariaLabel?: string
  // In the row's context menu (hint_menu.tsx), and always read by screen readers
  description?: string
  // The default: the colour the row's reset returns to and what it marks itself off; a row without one
  // offers no reset
  resetValue?: string
  // The setting the row sets, by its key: it can then be carried by its grip and pinned to the Bench
  settingKey?: string
}

// One row: name, swatch and hex; the whole row opens the browser's color picker. A colour has no order, so
// one off its default is marked as moved, in the ink
function ColorPickerInput ({ value, onChange, label, ariaLabel, description, resetValue, settingKey }: ColorPickerInputProps) {
  const descriptionId = useId()
  const rowRef = useRef<HTMLDivElement>(null)
  const search = useRowSearch(ariaLabel ? `${label} ${ariaLabel}` : label, description)
  // The listener is attached once and reads the current props from here
  const live = useRef({ value, onChange, resetValue })
  live.current = { value, onChange, resetValue }
  const moved = resetValue !== undefined && resetValue.toLowerCase() !== value.toLowerCase()
  const name = ariaLabel ?? label

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    // Reset from the context menu
    const handleReset = () => {
      const { value: current, onChange: change, resetValue: reset } = live.current
      if (reset !== undefined && reset !== current) change(reset)
    }
    row.addEventListener('hint-reset', handleReset)
    return () => row.removeEventListener('hint-reset', handleReset)
  }, [])

  return (
    <div
      ref={rowRef}
      className="row min-w-0"
      data-setting-key={settingKey}
      data-changed={moved ? 'moved' : undefined}
      data-hint={description}
      data-hint-label={description ? name : undefined}
      data-hint-reset={description && resetValue !== undefined ? resetValue.toUpperCase() : undefined}
      {...search}
    >
      <RowGrip settingKey={settingKey} name={name} />
      <label
        className="relative flex h-[1.625rem] min-w-0 cursor-pointer items-center gap-2 border-b border-rule px-0.5 transition-colors duration-100 hover:bg-ink/[0.05] max-md:h-11
          focus-within:bg-ink/[0.07] focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink"
      >
        <span className="min-w-0 flex-1 truncate text-label text-ink/90"><SearchLabel text={label} hint={description} /></span>
        {/* Forced colours keep the swatch's own colour: it is the value, not decoration */}
        <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 border border-ink/40 forced-colors:[forced-color-adjust:none]" style={{ backgroundColor: value }} />
        <span aria-hidden="true" className="shrink-0 font-mono text-data font-medium tabular-nums text-ink">{value.toUpperCase()}</span>
        <input
          type="color"
          value={value}
          aria-label={name}
          aria-describedby={description ? descriptionId : undefined}
          onChange={(event) => onChange(event.target.value)}
          className="pointer-events-none absolute h-0 w-0 opacity-0"
        />
      </label>
      <RowReset
        shown={moved}
        name={name}
        to={resetValue?.toUpperCase() ?? ''}
        onReset={() => { if (resetValue !== undefined) onChange(resetValue) }}
      />
      {description && <p id={descriptionId} className="sr-only">{description}</p>}
    </div>
  )
}

export default ColorPickerInput
