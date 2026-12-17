import { useEffect, useMemo, useRef, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { Slider } from '@/components/ui/slider'
import { shiftBetween } from '../../store/setting_changes'
import { useRowSearch } from './settings_scope'
import { SearchLabel } from './search_label'
import { RowGrip, RowReset } from './row_parts'

interface SliderControlProps {
  id: string
  label: string
  // Name for screen readers when the visible label alone does not say what the slider sets
  ariaLabel?: string
  value: number
  min: number
  max: number
  step: number
  formatValue?: (value: number) => string
  // What a screen reader says for the value, when it differs from what is shown
  speakValue?: (value: number) => string
  onChange: (value: number) => void
  // In the slider's context menu (hint_menu.tsx), and always read by screen readers
  description?: string
  // Tints the range and the needle with this colour, for a row that sets a colour's share
  fillColor?: string
  // The default: the value a double-click returns to, notched on the axis, and what the row marks itself
  // off. A slider whose range crosses zero returns to zero without it, and is never marked
  resetValue?: number
  // The setting the row sets, by its key: it can then be carried by its grip and pinned to the Bench
  settingKey?: string
  // The axis alone, with no cells for a mark and a reset round it, for a row that builds its own (a colour
  // of the palette)
  bare?: boolean
  // How the range spreads along the track: the value at a share p of it is min + (max - min) * p^curve, and
  // a range that crosses zero is spread so from zero each way (SimulationSettingSpec.curve); absent or 1, evenly
  curve?: number
}

// A slider whose range crosses zero holds on to zero: a drag this close to it, as a share of the
// range, lands on it. The mouse wheel still reaches the values in between
const ZERO_SNAP_SHARE = 0.02
// Wheel distance in pixels for one step, so a trackpad swipe moves a few steps rather than to the end
const WHEEL_STEP_PX = 50
// A finger may be scrolling the panel, so a touch moves the value only once it goes sideways this far
const TOUCH_SLOP = 6
// A short tap that stays within the slop sets the value where it lands, so a finger needs no drag (WCAG
// 2.5.7); a tap that lands while the panel is still scrolling only stops the scroll
const TAP_MS = 250
const SCROLL_SETTLE_MS = 150
// A curved slider is driven along its track rather than by its step: the track in this many positions, an
// arrow key or a wheel notch moving one hundredth of it and Page Up, Page Down or Shift with an arrow one
// tenth, at least one step of the value each time
const TRACK_POSITIONS = 1000
const KEY_SHARE = 0.01
const PAGE_SHARE = 0.1

// When anything on the page last scrolled, read by the tap above
let lastScrollAt = -Infinity
if (typeof document !== 'undefined') {
  document.addEventListener('scroll', (event) => { lastScrollAt = event.timeStamp }, { capture: true, passive: true })
}

// Relative luminance under about 0.25: the color shows too little against the near-black track
function isDark (hex: string) {
  const channel = (offset: number) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5) < 0.25
}

const decimalsOf = (step: number) => Math.max(0, Math.min(6, Math.ceil(-Math.log10(step) - 1e-9)))

// Where a value sits along the track, as a share of it, and the value at a share; both even at curve 1. A
// curved range that crosses zero keeps zero where an even track has it and spreads each side from there, so
// either way keeps room for the values near zero
function shareOf (value: number, min: number, max: number, curve: number) {
  const even = Math.min(Math.max((value - min) / (max - min), 0), 1)
  if (curve === 1) return even
  if (min >= 0 || max <= 0) return even ** (1 / curve)
  const zero = -min / (max - min)
  return value >= 0
    ? zero + (1 - zero) * Math.min(value / max, 1) ** (1 / curve)
    : zero - zero * Math.min(value / min, 1) ** (1 / curve)
}
function valueAtShare (share: number, min: number, max: number, curve: number) {
  const along = Math.min(Math.max(share, 0), 1)
  if (curve === 1 || min >= 0 || max <= 0) return min + (max - min) * along ** curve
  const zero = -min / (max - min)
  return along >= zero
    ? max * ((along - zero) / (1 - zero)) ** curve
    : min * ((zero - along) / zero) ** curve
}

// A value moved onto the slider's step, counted from its minimum, and into its range
function onStep (raw: number, min: number, max: number, step: number) {
  const stepped = Math.min(max, Math.max(min, min + Math.round((raw - min) / step) * step))
  return Number(stepped.toFixed(decimalsOf(step)))
}

// A curved slider moved by a key or a wheel notch: the share of the track along it, and never less than one
// step of the value, so its low end, where a share holds less than a step, is still crossed step by step
function movedAlong (value: number, direction: number, share: number, min: number, max: number, step: number, curve: number) {
  const next = onStep(valueAtShare(shareOf(value, min, max, curve) + direction * share, min, max, curve), min, max, step)
  return next !== value ? next : onStep(value + direction * step, min, max, step)
}

// The round values an axis is ticked at, as shares of its length in percent: every step of a range of a
// dozen steps or fewer, else 1, 2 or 5 times a power of ten that puts some eight ticks along it. A curved
// range crowds them as its values crowd, so the ticks say how the track is spread
function tickShares (min: number, max: number, step: number, curve: number) {
  const span = max - min
  const steps = Math.round(span / step)
  const values: number[] = []
  if (steps <= 12) {
    for (let index = 0; index <= steps; index++) values.push(min + index * step)
  } else {
    const rough = span / 8
    const power = 10 ** Math.floor(Math.log10(rough))
    const unit = rough / power
    const round = (unit < 1.5 ? 1 : unit < 3.5 ? 2 : unit < 7.5 ? 5 : 10) * power
    for (let value = Math.ceil(min / round - 1e-9) * round; value <= max + round * 1e-9; value += round) values.push(value)
  }
  return values.map(value => shareOf(value, min, max, curve) * 100)
}

// Where a mark so many pixels wide stands at a share of the axis, kept inside both of its ends
const along = (share: number, width: number) => `calc(${share}% - ${share / 100 * width}px)`

// One row, an axis: the name on the left and the value on the right over the range's quiet tint, and at the
// row's foot the ticks, the default's notch, the value's needle and the residual between them, in the colour
// of the way the value moved. No mark crosses the text, so it reads the same at any value
function SliderControl ({
  id,
  label,
  ariaLabel,
  value,
  min,
  max,
  step,
  formatValue = (val) => String(val),
  speakValue,
  onChange,
  description,
  fillColor,
  resetValue,
  curve = 1,
  settingKey,
  bare = false
}: SliderControlProps) {
  const descriptionId = description ? `${id}-description` : undefined
  const rowRef = useRef<HTMLDivElement>(null)
  // Found by its full name too (Planet Spin, Flow A Swirl), which its short label leaves to its group
  const search = useRowSearch(ariaLabel ? `${label} ${ariaLabel}` : label, description)
  const containerRef = useRef<HTMLDivElement>(null)
  const crossesZero = min < 0 && max > 0
  const markValue = resetValue ?? (crossesZero ? 0 : undefined)
  const markPosition = markValue === undefined ? 0 : shareOf(markValue, min, max, curve) * 100
  const position = shareOf(value, min, max, curve) * 100
  // Off its default, and which way; a row with no default of its own is never marked
  const shift = resetValue === undefined ? null : shiftBetween(value, resetValue)
  const ticks = useMemo(() => tickShares(min, max, step, curve)
    .map(share => `linear-gradient(var(--tick), var(--tick)) ${share.toFixed(2)}% 0 / 1px 100% no-repeat`).join(', '), [min, max, step, curve])
  // Measured along the track, so a curved range holds on to zero over the same width of it as an even one
  const snapToZero = (next: number) =>
    crossesZero && Math.abs(shareOf(next, min, max, curve) - shareOf(0, min, max, curve)) <= ZERO_SNAP_SHARE ? 0 : next
  const curved = curve !== 1

  // The listeners are attached once and read the current props from here
  const live = useRef({ value, min, max, step, onChange, crossesZero, markValue, curve })
  live.current = { value, min, max, step, onChange, crossesZero, markValue, curve }
  // A finger on the slider: where and when it landed, whether it drags, and the slider's box for the drag
  const touch = useRef<{ id: number, x: number, y: number, at: number, dragging: boolean, rect: DOMRect | null } | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const row = rowRef.current
    if (!container || !row) return
    let travel = 0
    let blocking = false

    // The wheel scrolls the panel; it changes the value only while the slider has the keyboard focus or
    // with Shift or Alt held, so scrolling past a slider, or on after dragging one, never changes it
    const handleWheel = (event: WheelEvent) => {
      const focused = container.querySelector('[role="slider"]')?.matches(':focus-visible') ?? false
      if (!focused && !event.shiftKey && !event.altKey) return
      // Only a focused slider holds the wheel back from the panel; Shift and Alt have no scroll to stop
      if (blocking) event.preventDefault()
      event.stopPropagation()
      // Shift turns the wheel sideways in some browsers
      const delta = event.deltaY || event.deltaX
      if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL) {
        travel += delta
        if (Math.abs(travel) < WHEEL_STEP_PX) return
      }
      travel = 0
      const { value: current, min: low, max: high, step: size, onChange: change, crossesZero: zero, curve: bend } = live.current
      const direction = delta < 0 ? 1 : -1
      if (bend !== 1) {
        const next = movedAlong(current, direction, KEY_SHARE, low, high, size, bend)
        if (next !== current) change(next)
        return
      }
      const stepped = Math.min(high, Math.max(low, current + direction * size))
      // Steps added one by one drift off the grid; the step that should land on zero does land on it
      const next = zero && Math.abs(stepped) < size / 2 ? 0 : Number(stepped.toFixed(decimalsOf(size)))
      if (next !== current) change(next)
    }

    // Passive while the slider has no focus, so scrolling past it never waits for the main thread
    const listen = (block: boolean) => {
      container.removeEventListener('wheel', handleWheel)
      blocking = block
      container.addEventListener('wheel', handleWheel, { passive: !block })
    }
    // A slider focused by a click or a drag keeps the wheel passive; only keyboard focus takes it
    const handleFocusIn = () => {
      if (container.querySelector('[role="slider"]')?.matches(':focus-visible')) listen(true)
    }
    const handleFocusOut = () => listen(false)
    // Reset from the context menu
    const handleReset = () => {
      const { value: current, onChange: change, markValue: mark } = live.current
      if (mark !== undefined && mark !== current) change(mark)
    }
    listen(false)
    container.addEventListener('focusin', handleFocusIn)
    container.addEventListener('focusout', handleFocusOut)
    row.addEventListener('hint-reset', handleReset)
    return () => {
      row.removeEventListener('hint-reset', handleReset)
      container.removeEventListener('wheel', handleWheel)
      container.removeEventListener('focusin', handleFocusIn)
      container.removeEventListener('focusout', handleFocusOut)
    }
  }, [])

  const valueAt = (clientX: number, measured?: DOMRect | null) => {
    const rect = measured ?? containerRef.current!.getBoundingClientRect()
    const share = Math.min(Math.max((clientX - rect.left) / Math.max(rect.width, 1), 0), 1)
    return snapToZero(onStep(valueAtShare(share, min, max, curve), min, max, step))
  }
  const touchTo = (clientX: number, rect?: DOMRect | null) => {
    const next = valueAt(clientX, rect)
    if (next !== value) onChange(next)
  }

  // Touch is handled here instead of by the slider, which would take every finger that lands on it
  const touchHandlers = {
    onPointerDownCapture: (event: ReactPointerEvent<HTMLDivElement>) => {
      // The slider would take any button; a right-click opens the hint menu and must not move the value
      if (event.pointerType !== 'touch' && event.button !== 0) {
        event.stopPropagation()
        return
      }
      if (event.pointerType !== 'touch') return
      event.stopPropagation()
      // A finger that lands while the panel scrolls is stopping the scroll, and taps nothing
      const tapAt = event.timeStamp - lastScrollAt > SCROLL_SETTLE_MS ? event.timeStamp : -Infinity
      touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY, at: tapAt, dragging: false, rect: null }
    },
    onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => {
      const pending = touch.current
      if (!pending || pending.id !== event.pointerId) return
      if (!pending.dragging) {
        const dx = Math.abs(event.clientX - pending.x)
        const dy = Math.abs(event.clientY - pending.y)
        if (dy > TOUCH_SLOP && dy >= dx) {
          touch.current = null
          return
        }
        if (dx <= TOUCH_SLOP) return
        pending.dragging = true
        // Measured once for the whole drag, not on every move right after the fill has changed
        pending.rect = event.currentTarget.getBoundingClientRect()
        event.currentTarget.setPointerCapture(event.pointerId)
      }
      touchTo(event.clientX, pending.rect)
    },
    onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => {
      const pending = touch.current
      if (pending?.id !== event.pointerId) return
      touch.current = null
      if (!pending.dragging && event.timeStamp - pending.at < TAP_MS) touchTo(event.clientX)
    },
    onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => {
      if (touch.current?.id === event.pointerId) touch.current = null
    }
  }

  // A curved slider's keys move it along the track (movedAlong), ahead of the slider's own, which would move
  // it by one of its positions
  const handleCurvedKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const next = event.key === 'Home' ? min : max
      if (next !== value) onChange(next)
      return
    }
    const ahead = ['ArrowRight', 'ArrowUp', 'PageUp'].includes(event.key)
    const back = ['ArrowLeft', 'ArrowDown', 'PageDown'].includes(event.key)
    if (!ahead && !back) return
    event.preventDefault()
    const share = event.key.startsWith('Page') || event.shiftKey ? PAGE_SHARE : KEY_SHARE
    const next = movedAlong(value, ahead ? 1 : -1, share, min, max, step, curve)
    if (next !== value) onChange(next)
  }

  // A dark colour's own needle would vanish on the dark row, so it is drawn in the ink
  const tinted = fillColor
    ? { range: { backgroundColor: `color-mix(in srgb, ${fillColor} 16%, transparent)` }, needle: isDark(fillColor) ? undefined : fillColor }
    : null
  const name = ariaLabel ?? label

  return (
    <div
      ref={rowRef}
      className={bare ? 'min-w-0 flex-1' : 'row min-w-0'}
      data-setting-key={settingKey}
      data-changed={shift ?? undefined}
      data-hint={description}
      data-hint-label={description ? name : undefined}
      data-hint-reset={description && markValue !== undefined ? formatValue(markValue) : undefined}
      {...search}
    >
      {!bare && <RowGrip settingKey={settingKey} name={name} />}
      <div
        ref={containerRef}
        className="axis h-[1.625rem] touch-pan-y transition-colors duration-100 hover:bg-ink/[0.05] max-md:h-11
          has-[:focus-visible]:bg-ink/[0.07] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-ink"
        onDoubleClick={markValue === undefined ? undefined : () => onChange(markValue)}
        // Delete or Backspace on the focused slider is the keyboard's double-click
        onKeyDown={markValue === undefined
          ? undefined
          : (event) => {
            if (event.key !== 'Delete' && event.key !== 'Backspace') return
            event.preventDefault()
            if (markValue !== value) onChange(markValue)
          }}
        title={markValue === undefined
          ? (description ? 'Right-click: what it does' : undefined)
          : `Double-click or Delete: back to ${formatValue(markValue)}${description ? ' · Right-click: what it does' : ''}`}
        onKeyDownCapture={curved ? handleCurvedKeys : undefined}
        {...touchHandlers}
      >
        <Slider
          id={id}
          // A curved slider hands the slider its place along the track, and takes the value back from it
          min={curved ? 0 : min}
          max={curved ? TRACK_POSITIONS : max}
          step={curved ? 1 : step}
          value={[curved ? shareOf(value, min, max, curve) * TRACK_POSITIONS : value]}
          onValueChange={(values) => {
            const next = curved
              ? snapToZero(onStep(valueAtShare(values[0] / TRACK_POSITIONS, min, max, curve), min, max, step))
              : snapToZero(values[0])
            if (next !== value) onChange(next)
          }}
          // A finger gets taller rows on a narrow screen
          trackHeight="h-[1.625rem] rounded-none bg-transparent max-md:h-11"
          // The needle shows the value; the thumb stays invisible but takes the focus and the arrow keys
          thumbSize="h-[1.625rem] w-px opacity-0 max-md:h-11"
          thumbLabel={name}
          thumbDescribedBy={descriptionId}
          thumbValueText={(speakValue ?? formatValue)(value)}
          thumbKeyShortcuts={markValue === undefined ? undefined : 'Delete'}
          rangeClassName={tinted ? '' : 'bg-ink/[0.06]'}
          rangeStyle={tinted?.range}
          className="w-full touch-pan-y"
        />
        <span aria-hidden="true" className="axis-ticks" style={{ background: ticks }} />
        {markValue !== undefined && <span aria-hidden="true" className="axis-notch" style={{ left: along(markPosition, 1) }} />}
        {shift && (
          <span
            aria-hidden="true"
            className="axis-residual"
            style={{ left: `${Math.min(position, markPosition)}%`, width: `${Math.abs(position - markPosition)}%` }}
          />
        )}
        <span aria-hidden="true" className="axis-needle" style={{ left: along(position, 2), background: tinted?.needle }} />
        {/* The slider itself carries the name and the value for screen readers */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-between gap-3 px-0.5 pb-[0.4375rem]">
          <span className="min-w-0 truncate text-label text-ink/90"><SearchLabel text={label} hint={description} /></span>
          <span className="row-value shrink-0 whitespace-nowrap font-mono text-data font-medium tabular-nums">{formatValue(value)}</span>
        </div>
      </div>
      {!bare && (
        <RowReset
          shown={shift !== null}
          name={name}
          to={resetValue === undefined ? '' : formatValue(resetValue)}
          onReset={() => { if (resetValue !== undefined) onChange(resetValue) }}
        />
      )}
      {description && <p id={descriptionId} className="sr-only">{description}</p>}
    </div>
  )
}

export default SliderControl
