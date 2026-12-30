import { useEffect, useId, useRef } from 'react'
import { useInert } from '../../store/setting_inert'
import { resetMarks, useRowBack } from './row_back'
import { RowGrip, RowReset, RowWas, WaitsFor, type RowPart } from './row_parts'

interface ColorPickerInputProps extends RowPart {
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

// A colour as text: six hex digits, or three, each doubled; null for anything else
function readHex (text: string) {
  const digits = text.trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{6}$/.test(digits)) return `#${digits}`
  if (/^[0-9a-f]{3}$/.test(digits)) return `#${[...digits].map(digit => digit + digit).join('')}`
  return null
}

// One row: name, swatch and hex; the whole row opens the browser's color picker. A colour has no order, so
// one off its default is marked as moved, in the ink
function ColorPickerInput ({ value, onChange, label, ariaLabel, description, resetValue, settingKey, part, idle }: ColorPickerInputProps) {
  const descriptionId = useId()
  const rowRef = useRef<HTMLDivElement>(null)
  const inert = useInert(settingKey)
  // The listener is attached once and reads the current props from here
  const back = useRowBack(settingKey)
  const live = useRef({ value, onChange, resetValue, back })
  live.current = { value, onChange, resetValue, back }
  const moved = resetValue !== undefined && resetValue.toLowerCase() !== value.toLowerCase()
  const name = ariaLabel ?? label

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    // Reset from the context menu
    const handleReset = () => {
      const { value: current, onChange: change, resetValue: reset, back: way } = live.current
      if (way) way.onReset()
      else if (reset !== undefined && reset !== current) change(reset)
    }
    // Paste from the context menu: a colour as it is written, #rrggbb or #rgb, with or without the sign
    const handlePaste = (event: Event) => {
      const detail = (event as CustomEvent<{ text: string, taken?: boolean }>).detail
      const hex = readHex(detail.text)
      if (!hex) return
      detail.taken = true
      const { value: current, onChange: change } = live.current
      if (hex !== current.toLowerCase()) change(hex)
    }
    row.addEventListener('hint-reset', handleReset)
    row.addEventListener('hint-paste', handlePaste)
    return () => {
      row.removeEventListener('hint-reset', handleReset)
      row.removeEventListener('hint-paste', handlePaste)
    }
  }, [])

  return (
    <div
      ref={rowRef}
      className="row min-w-0"
      data-setting-key={settingKey}
      data-changed={moved ? 'moved' : undefined}
      data-hint={description}
      data-hint-label={description ? name : undefined}
      {...resetMarks(back, description ? resetValue?.toUpperCase() : undefined)}
      data-hint-value={description ? value.toUpperCase() : undefined}
      data-hint-paste={description ? '' : undefined}
      data-inert={inert}
      data-part={part}
      data-idle={idle}
    >
      <RowGrip settingKey={settingKey} name={name} />
      <label
        title={idle === undefined ? undefined : `Changes nothing now: ${idle}`}
        className="relative flex h-[1.625rem] min-w-0 cursor-pointer items-center gap-2 border-b border-border px-0.5 transition-colors duration-100 hover:bg-foreground/[0.05] max-md:[@media(pointer:coarse)]:h-11
          focus-within:bg-muted/50 focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring"
      >
        <span data-row-name="" className="min-w-0 flex-1 truncate text-label text-foreground">{label}</span>
        {/* Off its default the row shows where it came from, before where it stands */}
        <RowWas shown={moved} value={resetValue?.toUpperCase() ?? ''} now={value.toUpperCase()} back={back} swatch />
        {/* Forced colours keep the swatch's own colour: it is the value, not decoration */}
        <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 border border-foreground/40 forced-colors:[forced-color-adjust:none]" style={{ backgroundColor: value }} />
        <span aria-hidden="true" data-row-value="" className="shrink-0 font-mono text-data font-medium tabular-nums text-foreground">{value.toUpperCase()}</span>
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
        back={back}
      />
      {description && (
        <p id={descriptionId} hidden>
          {description}
          {inert !== undefined && <WaitsFor entry={inert} />}
          {idle !== undefined && `. It changes nothing now: ${idle}`}
          {moved && `. Default ${resetValue.toUpperCase()}`}
        </p>
      )}
    </div>
  )
}

export default ColorPickerInput
