import {
  useId, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent
} from 'react'
import { Slider } from '@/components/ui/slider'
import { resetRows, shiftBetween } from '../../store/setting_changes'
import { recordAs } from '../../store/setting_history'
import { useInert } from '../../store/setting_inert'
import { usePending } from '../../store/setting_pending'
import { sayOverScene } from '../../store/scene_pointer_store'
import { bringsBack } from '../../store/undo_words'
import { watchCancel } from '../../lib/drag_cancel'
import { wheelTurn } from '../../lib/scroll_motion'
import { shareOf, valueAtShare } from '../../lib/slider_track'
import { landValue, turnValue } from '../../lib/value_scroll'
import { loopSpec } from '../../lib/knob_loops'
import { loopWords } from '../../lib/loop_words'
import { settingName } from '../../lib/setting_names'
import { useFilmStore } from '../../store/film_store'
import { canLoop, holdLoop, pressLoop, setLoopEnd, useLoop, useLoopEditor } from '../../store/loop_store'
import { LoopNow, LoopStart, LoopTrack } from './loop_parts'
import { resetMarks, useRowBack } from './row_back'
import { RowGrip, RowReset, RowWas, WaitsFor, type RowPart } from './row_parts'

interface SliderControlProps extends RowPart {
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
  // What the value's unit counts, where its sign alone does not say (simulation_specs.ts, unitNote)
  unitNote?: string
  // What the value is in life at the hole's mass, for a row that sets no setting of its own (life_size.ts)
  life?: string
  // Tints the range and the needle with this colour, for a row that sets a colour's share
  fillColor?: string
  // The default: the value Delete returns to, notched on the axis, written beside a value that left it, and
  // what the row marks itself off. A slider whose range crosses zero returns to zero without it, and is
  // never marked
  resetValue?: number
  // The setting the row sets, by its key: it can then be carried by its grip and pinned to the Bench
  settingKey?: string
  // The axis alone, with no cells for a mark and a reset round it, for a row that builds its own (a colour
  // of the palette)
  bare?: boolean
  // It sets no setting of the scene, yet a step of the undo holds it (the hand's own paces)
  undoes?: boolean
  // How the range spreads along the track: the value at a share p of it is min + (max - min) * p^curve, and
  // a range that crosses zero is spread so from zero each way (SimulationSettingSpec.curve); 'log', every power of ten
  // alike; absent or 1, evenly
  curve?: number | 'log'
  // Nothing lies between its steps (a count of things): the wheel sets it at once, with no way in between
  whole?: boolean
  // The value a typed text stands for, null where it is none, and what the number's field starts with: a
  // setting's own reading of its unit (setting_entry.ts). Without them the number is read as it is written
  readValue?: (text: string) => number | null
  entryText?: (value: number) => string
}

// A slider whose range crosses zero holds on to zero: a drag this close to it, as a share of the
// range, lands on it. Shift lets go of it, and so do the keys, the wheel and a typed number
const ZERO_SNAP_SHARE = 0.02
// A drag this near the default's notch, in pixels of the axis, lands on it: a pixel of a long range is more than a step, and
// the hand would pass the default by. Shift lets go of it too
const NOTCH_HOLD_PX = 2
// Wheel distance in pixels for one step, so a trackpad swipe moves a few steps rather than to the end
const WHEEL_STEP_PX = 50
// A press is a drag once it moves this far sideways: a mouse or pen, and a finger, which may be scrolling
// the panel and moves the value only once it goes sideways
const MOUSE_SLOP = 3
const TOUCH_SLOP = 6
// A press that stays within the slop and lifts this soon is a click: on the number, it opens its field. A
// tap that lands while the panel is still scrolling only stops the scroll
const CLICK_MS = 500
const SCROLL_SETTLE_MS = 150
// With Shift a drag moves the value a tenth as far, so a long range is set to a step
const FINE_DRAG = 0.1
// A curved slider is driven along its track rather than by its step: an arrow key or a wheel notch moves one
// hundredth of it and Page Up or Page Down one tenth, at least one step of the value each time. On an even
// track an arrow is one step and a page ten
const KEY_SHARE = 0.01
const PAGE_SHARE = 0.1
const PAGE_STEPS = 10

// When anything on the page last scrolled, read by that tap and by the wheel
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

// A value moved onto the slider's step, counted from its minimum, and into its range
function onStep (raw: number, min: number, max: number, step: number) {
  const stepped = Math.min(max, Math.max(min, min + Math.round((raw - min) / step) * step))
  return Number(stepped.toFixed(decimalsOf(step)))
}

// A curved slider moved by a key or a wheel notch: the share of the track along it, and never less than one
// step of the value, so its low end, where a share holds less than a step, is still crossed step by step
function movedAlong (value: number, direction: number, share: number, min: number, max: number, step: number, curve: number | 'log') {
  const next = onStep(valueAtShare(shareOf(value, min, max, curve) + direction * share, min, max, curve), min, max, step)
  return next !== value ? next : onStep(value + direction * step, min, max, step)
}

// The value a key moves a slider to: a share of its track (KEY_SHARE an arrow, PAGE_SHARE a Page key), on the
// slider's step and never less than one, so a range of many steps is crossed in as many presses as a range of
// few; with Shift, the fine hand, one step an arrow and PAGE_STEPS a Page key
function keyed (value: number, direction: number, page: boolean, fine: boolean, min: number, max: number, step: number, curve: number | 'log') {
  // The finest step of a track of powers of ten is one of the value's third figure
  if (fine && curve === 'log') return onStep(value + direction * (page ? PAGE_STEPS : 1) * Math.max(10 ** (Math.floor(Math.log10(value)) - 2), step), min, max, step)
  if (fine) return onStep(value + direction * step * (page ? PAGE_STEPS : 1), min, max, step)
  if (curve !== 1) return movedAlong(value, direction, page ? PAGE_SHARE : KEY_SHARE, min, max, step, curve)
  const stride = Math.max(step, Math.round((max - min) * (page ? PAGE_SHARE : KEY_SHARE) / step) * step)
  return onStep(value + direction * stride, min, max, step)
}

// The round values an axis is ticked at, as shares of its length in percent: every step of a range of a
// dozen steps or fewer, else 1, 2 or 5 times a power of ten that puts some eight ticks along it. A curved
// range crowds them as its values crowd, so the ticks say how the track is spread
function tickShares (min: number, max: number, step: number, curve: number | 'log') {
  if (curve === 'log') {
    const decades: number[] = []
    for (let power = Math.ceil(Math.log10(min) - 1e-9); power <= Math.log10(max) + 1e-9; power++) decades.push(shareOf(10 ** power, min, max, curve) * 100)
    return decades
  }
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

// A number as it is written, for a slider with no unit of its own to read
const plainNumber = (text: string) => {
  const value = Number(text.trim().replace(',', '.').replace(/[^\d.eE+-]+$/, ''))
  return text.trim() !== '' && Number.isFinite(value) ? value : null
}

// A press on the axis, from its landing to its lift
interface Press {
  id: number
  touch: boolean
  x: number
  y: number
  // When it landed, for the click; never for a tap that only stopped a scroll
  at: number
  // On the number itself: a click there opens its field
  onValue: boolean
  // On the handle of its loop's other end: the drag carries that end, and not the value
  onEnd: boolean
  // On a button of its loop: no drag while a release would still press it
  button: Element | null
  dragging: boolean
  // The pointer's last place and where the value stands along the track, as the drag carries it
  lastX: number
  share: number
  width: number
}

// One row, an axis: the name on the left and the value on the right over the range's quiet tint, and at the
// row's foot the ticks, the default's notch, the value's needle and the residual between them, in the colour
// of the way the value moved. No mark crosses the text, so it reads the same at any value. A drag anywhere on
// the row carries the value from where it stands, never to where the press landed, and a tenth as fast with
// Shift; a click on the number, Enter or a digit opens the number's field; off its default the row writes
// the default before the value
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
  onChange: given,
  description,
  unitNote,
  fillColor,
  resetValue,
  curve = 1,
  whole = false,
  settingKey,
  part,
  idle,
  life,
  bare = false,
  undoes = false,
  readValue,
  entryText
}: SliderControlProps) {
  const descriptionId = description ? `${id}-description` : undefined
  const name = ariaLabel ?? label
  const rowRef = useRef<HTMLDivElement>(null)
  const inert = useInert(settingKey)
  const pending = usePending(settingKey)
  // What leads the value round, where a loop does: the row's own value is where it starts
  const loop = useLoop(settingKey)
  const loopOpen = useLoopEditor(state => state.open !== null && state.open.row === rowRef.current)
  // Whether one can: a film moves its settings by its own timeline
  const film = useFilmStore(state => state.open)
  const loops = !film && settingKey !== undefined && loopSpec(settingKey) !== null
  // The picture stands at the loop's start while the hand sets it
  const onChange = loop
    ? (next: number) => {
      holdLoop(loop, 'start')
      given(next)
    }
    : given
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const crossesZero = min < 0 && max > 0
  const markValue = resetValue ?? (crossesZero ? 0 : undefined)
  const markPosition = markValue === undefined ? 0 : shareOf(markValue, min, max, curve) * 100
  const position = shareOf(value, min, max, curve) * 100
  // Off its default, and which way; a row with no default of its own is never marked
  const shift = resetValue === undefined ? null : shiftBetween(value, resetValue)
  // Its way back where that is not to the default: to the preset in use, in Changed, or to the film
  const back = useRowBack(settingKey)
  // The ticks as one path, a stroke down at each share of the axis (index.css, .axis-ticks). Not as
  // backgrounds of a gradient each: the browser builds what it draws a gradient with the first time a card
  // shows one and again the first time a row changes, 0.15 s each in its graphics process, which the scene's
  // frames wait for (a trace of the page; CompileShaderFXC under LinearGradient4)
  const ticks = useMemo(() => tickShares(min, max, step, curve).map(share => `M${share.toFixed(2)} 0V1`).join(''), [min, max, step, curve])
  // Measured along the track, so a curved range holds on to zero over the same width of it as an even one
  const snapToZero = (next: number) =>
    crossesZero && Math.abs(shareOf(next, min, max, curve) - shareOf(0, min, max, curve)) <= ZERO_SNAP_SHARE ? 0 : next
  const curved = curve !== 1

  // The number's field: the text in it while it stands open, and whether that text is no value
  const [editing, setEditing] = useState<string | null>(null)
  const [refused, setRefused] = useState(false)
  const refusedId = useId()
  // The field was opened by a typed digit, which it holds already; and it is being closed here, so the blur
  // that follows is no leaving of the user's
  const seeded = useRef(false)
  const closing = useRef(false)
  const read = (text: string) => {
    const typed = readValue ? readValue(text) : plainNumber(text)
    return typed === null ? null : Math.min(Math.max(typed, min), max)
  }
  const fieldText = (next: number) => entryText ? entryText(next) : String(next)

  // A row a loop leads is put back to stand there, its loop ended by the same step: a reset the value went on from would be none
  const toDefault = (to: number) => {
    if (loop) recordAs(`the reset of ${settingName(loop.key)}`, () => resetRows({ key: loop.key }))
    else onChange(to)
  }

  // The listeners are attached once and read the current props from here
  const live = useRef({ value, min, max, step, onChange, toDefault, crossesZero, markValue, curve, whole, read, back })
  live.current = { value, min, max, step, onChange, toDefault, crossesZero, markValue, curve, whole, read, back }
  const press = useRef<Press | null>(null)
  // Whether the press before the last one, and the last, became a drag: two presses with a drag in either are no double click
  const drags = useRef([false, false])

  const thumb = () => containerRef.current?.querySelector<HTMLElement>('[role="slider"]') ?? null

  useEffect(() => {
    const container = containerRef.current
    const row = rowRef.current
    if (!container || !row) return
    let travel = 0
    let blocking = false

    const readValueNow = () => live.current
    // The value a notch on from another
    const notched = (from: number, direction: number) => {
      const { min: low, max: high, step: size, crossesZero: zero, curve: bend } = live.current
      if (bend !== 1) return movedAlong(from, direction, KEY_SHARE, low, high, size, bend)
      const stepped = Math.min(high, Math.max(low, from + direction * size))
      // Steps added one by one drift off the grid; the step that should land on zero does land on it
      return zero && Math.abs(stepped) < size / 2 ? 0 : Number(stepped.toFixed(decimalsOf(size)))
    }

    const holdsFocus = () => container.querySelector('[role="slider"]')?.matches(':focus') ?? false

    // The wheel over the slider in focus, whether a click, a drag or a key put it there, turns its value; with
    // Shift or Alt it turns any slider's. Elsewhere it scrolls the panel, and a scroll that brings the focused
    // slider under the pointer goes on as a scroll until it has settled
    const handleWheel = (event: WheelEvent) => {
      if (!event.shiftKey && !event.altKey && (!holdsFocus() || event.timeStamp - lastScrollAt < SCROLL_SETTLE_MS)) return
      // Only a focused slider holds the wheel back from the panel; Shift and Alt have no scroll to stop
      if (blocking) event.preventDefault()
      event.stopPropagation()
      // Shift turns the wheel sideways in some browsers
      const { x, y } = wheelTurn(event)
      travel += y || x
      if (Math.abs(travel) < WHEEL_STEP_PX) return
      const direction = travel < 0 ? 1 : -1
      travel = 0
      if (!live.current.whole) {
        turnValue(readValueNow, from => notched(from, direction), event.timeStamp)
        return
      }
      const { value: current, onChange: change } = live.current
      const next = notched(current, direction)
      if (next !== current) change(next)
    }

    // Passive while the slider has no focus, so scrolling past it never waits for the main thread
    const listen = (block: boolean) => {
      container.removeEventListener('wheel', handleWheel)
      blocking = block
      container.addEventListener('wheel', handleWheel, { passive: !block })
    }
    const handleFocusIn = () => { if (holdsFocus()) listen(true) }
    const handleFocusOut = () => listen(false)
    // Reset and Paste from the context menu
    const handleReset = () => {
      const { value: current, toDefault: home, markValue: mark, back: way } = live.current
      if (way) way.onReset()
      else if (mark !== undefined && mark !== current) home(mark)
    }
    const handlePaste = (event: Event) => {
      const { value: current, onChange: change, read: reads } = live.current
      const detail = (event as CustomEvent<{ text: string, taken?: boolean }>).detail
      const next = reads(detail.text)
      if (next === null) return
      detail.taken = true
      if (next !== current) change(next)
    }
    listen(false)
    container.addEventListener('focusin', handleFocusIn)
    container.addEventListener('focusout', handleFocusOut)
    row.addEventListener('hint-reset', handleReset)
    row.addEventListener('hint-paste', handlePaste)
    return () => {
      landValue(readValueNow)
      row.removeEventListener('hint-reset', handleReset)
      row.removeEventListener('hint-paste', handlePaste)
      container.removeEventListener('wheel', handleWheel)
      container.removeEventListener('focusin', handleFocusIn)
      container.removeEventListener('focusout', handleFocusOut)
    }
  }, [])

  // The field takes the focus as it opens, its text picked whole, so typing replaces it
  useLayoutEffect(() => {
    if (editing === null) return
    const input = inputRef.current
    if (!input || document.activeElement === input) return
    input.focus({ preventScroll: true })
    // Opened by a typed digit, the field holds it already and the next goes after it; opened on the value, the
    // value is picked whole, so typing replaces it
    if (seeded.current) input.setSelectionRange(input.value.length, input.value.length)
    else input.select()
  }, [editing])

  const openField = (seed?: string) => {
    seeded.current = seed !== undefined
    closing.current = false
    setRefused(false)
    setEditing(seed ?? fieldText(value))
  }
  // The field's text taken as the value; text that is no value keeps the field open and says so
  const closeField = (take: boolean, refocus: boolean) => {
    if (take && editing !== null) {
      const next = read(editing)
      if (next === null && editing.trim() !== '') {
        setRefused(true)
        return false
      }
      if (next !== null && next !== value) onChange(next)
      // A number past an end is taken as the end, and the row says so: what was typed is not what stands.
      // Told by the numbers as the field writes them (a share's field holds a percentage), the one typed
      // past the one the end is written as; a word or a number inside the range says nothing. A row's own reading that
      // keeps a number past its ends ("5 ms" of a round) tells it by itself
      const typed = plainNumber(editing)
      const end = next === max || next === min ? plainNumber(fieldText(next)) : null
      const meant = readValue?.(editing) ?? null
      const past = meant !== null && (meant > max || meant < min)
      if (next !== null && (past || (typed !== null && end !== null && (next === max ? typed > end : typed < end)))) {
        sayOverScene(`${name} set to ${formatValue(next)}`, 'the end of its range')
      }
    }
    closing.current = true
    setEditing(null)
    setRefused(false)
    if (refocus) thumb()?.focus({ preventScroll: true })
    return true
  }

  // Every press on the axis is handled here, ahead of the slider, which would send the value to wherever a
  // press landed
  const pointerHandlers = {
    onPointerDownCapture: (event: ReactPointerEvent<HTMLDivElement>) => {
      // The number's field is its own. A press on the loop's button that becomes a drag, which it does once it has left the
      // button, carries the value as any other does, and its click goes to the axis then, which holds the pointer
      if ((event.target as Element).closest('input')) return
      event.stopPropagation()
      const touch = event.pointerType === 'touch'
      // A right-click opens the hint menu and moves nothing
      if (!touch && event.button !== 0) return
      // A finger that lands while the panel scrolls is stopping the scroll, and taps nothing
      const at = !touch || event.timeStamp - lastScrollAt > SCROLL_SETTLE_MS ? event.timeStamp : -Infinity
      drags.current = [drags.current[1], false]
      press.current = {
        id: event.pointerId,
        touch,
        x: event.clientX,
        y: event.clientY,
        at,
        onValue: (event.target as Element).closest('[data-row-value]') !== null,
        onEnd: loop?.to !== undefined && (event.target as Element).closest('[data-loop-end]') !== null,
        button: (event.target as Element).closest('button[data-loop]'),
        dragging: false,
        lastX: event.clientX,
        share: shareOf(value, min, max, curve),
        width: 1
      }
      // A press beside the open field takes what the field holds
      if (editing !== null && !closeField(true, false)) closeField(false, false)
      if (!touch) {
        // The keys follow the hand: the arrows move the slider just pressed. No other focus moves, and no text
        // is picked by the drag
        event.preventDefault()
        thumb()?.focus({ preventScroll: true })
      }
    },
    onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => {
      const held = press.current
      if (!held || held.id !== event.pointerId) return
      // Lifted off the row before it became a drag, where the axis heard nothing of it: a press taken back
      if ((event.buttons & 1) === 0) {
        press.current = null
        return
      }
      if (!held.dragging) {
        const dx = Math.abs(event.clientX - held.x)
        const dy = Math.abs(event.clientY - held.y)
        // The finger scrolls the panel
        if (held.touch && dy > TOUCH_SLOP && dy >= dx) {
          press.current = null
          return
        }
        if (dx <= (held.touch ? TOUCH_SLOP : MOUSE_SLOP)) return
        if (held.button?.contains(document.elementFromPoint(event.clientX, event.clientY))) return
        held.dragging = true
        drags.current[1] = true
        // Measured once for the whole drag, and counted from here, so the slop moves nothing
        held.width = Math.max(event.currentTarget.getBoundingClientRect().width, 1)
        held.lastX = event.clientX
        held.share = shareOf(held.onEnd ? loop?.to ?? value : value, min, max, curve)
        event.currentTarget.setPointerCapture(event.pointerId)
        const { value: from, back: way } = live.current
        const end = held.onEnd ? loop?.to : undefined
        watchCancel(() => {
          press.current = null
          const { back: now, onChange: change } = live.current
          if (loop && end !== undefined) {
            setLoopEnd(loop, end)
            return
          }
          change(from)
          // Over a film the row was the film's own before the drag took it over, and is again
          if (film && now?.shown && !way?.shown) now.onReset()
        })
      }
      const fine = event.shiftKey
      held.share = Math.min(Math.max(held.share + (event.clientX - held.lastX) / held.width * (fine ? FINE_DRAG : 1), 0), 1)
      held.lastX = event.clientX
      const carried = onStep(valueAtShare(held.share, min, max, curve), min, max, step)
      const onNotch = !held.onEnd && markValue !== undefined && Math.abs(held.share - markPosition / 100) * held.width <= NOTCH_HOLD_PX
      const next = fine ? carried : onNotch ? markValue : snapToZero(carried)
      if (held.onEnd) {
        if (loop && next !== loop.to) setLoopEnd(loop, next)
      } else if (next !== value) onChange(next)
    },
    onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => {
      const held = press.current
      if (held?.id !== event.pointerId) return
      press.current = null
      if (!held.dragging && held.onValue && event.timeStamp - held.at < CLICK_MS) openField()
    },
    onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => {
      if (press.current?.id === event.pointerId) press.current = null
    }
  }

  // The row put back where its reset puts it, by a key or a double click: said, with the way back, since either may be a
  // slip. What no step of a history holds is promised none
  const putBack = () => {
    const to = back ? back.to : markValue === undefined ? '' : formatValue(markValue)
    if (back ? !back.shown : markValue === undefined || value === markValue) return
    if (back) back.onReset()
    else if (markValue !== undefined) toDefault(markValue)
    sayOverScene(`${name} back to ${to}`, settingKey === undefined && part === undefined && (!undoes || film) ? '' : bringsBack())
  }

  // The keys of the focused slider, taken ahead of the slider's own: an arrow one step (a hundredth of a
  // curved track), Page Up and Page Down ten, Home and End the ends, Delete or Backspace the row's way back; Shift
  // makes an arrow the finest step there is; Enter, F2 or a typed digit opens the number's field
  const handleKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (editing !== null || event.ctrlKey || event.metaKey || event.altKey) return
    const { key } = event
    // Enter on a button of the axis, the loop's Stop, presses it; every other key there is still the row's
    if (key === 'Enter' && (event.target as Element).closest('button')) return
    if (key === 'Enter' || key === 'F2') {
      event.preventDefault()
      openField()
      return
    }
    if (/^[0-9.,-]$/.test(key)) {
      event.preventDefault()
      openField(key)
      return
    }
    // The loop's editor, its loop started where there is none
    if (event.code === 'KeyR' && !event.shiftKey && !event.repeat && rowRef.current && canLoop(settingKey)) {
      event.preventDefault()
      event.stopPropagation()
      pressLoop(settingKey, rowRef.current)
      return
    }
    if (key === 'Delete' || key === 'Backspace') {
      if (!back && markValue === undefined) return
      event.preventDefault()
      event.stopPropagation()
      putBack()
      return
    }
    let next: number
    if (key === 'Home') next = min
    else if (key === 'End') next = max
    else {
      const ahead = key === 'ArrowRight' || key === 'ArrowUp' || key === 'PageUp'
      const back = key === 'ArrowLeft' || key === 'ArrowDown' || key === 'PageDown'
      if (!ahead && !back) return
      next = keyed(value, ahead ? 1 : -1, key.startsWith('Page'), event.shiftKey, min, max, step, curve)
    }
    event.preventDefault()
    event.stopPropagation()
    if (next !== value) onChange(next)
  }

  const handleFieldKeys = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation()
    if (event.key === 'Enter') {
      event.preventDefault()
      closeField(true, true)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closeField(false, true)
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'PageUp' || event.key === 'PageDown') {
      // The arrows step the value in the field as they step the slider, and the scene follows
      event.preventDefault()
      const from = read(editing ?? '') ?? value
      const next = keyed(from, event.key.endsWith('Up') ? 1 : -1, event.key.startsWith('Page'), event.shiftKey, min, max, step, curve)
      setRefused(false)
      setEditing(fieldText(next))
      if (next !== value) onChange(next)
    }
  }

  // A dark colour's own needle would vanish on the dark row, so it is drawn in the ink
  const tinted = fillColor
    ? { range: { backgroundColor: `color-mix(in srgb, ${fillColor} 16%, transparent)` }, needle: isDark(fillColor) ? undefined : fillColor }
    : null
  const defaultText = markValue === undefined ? undefined : formatValue(markValue)

  return (
    <div
      ref={rowRef}
      className={bare ? 'min-w-0 flex-1' : 'row min-w-0'}
      data-setting-key={settingKey}
      data-changed={shift ?? undefined}
      data-hint={description}
      data-hint-label={description ? name : undefined}
      {...resetMarks(back, description ? defaultText : undefined)}
      data-hint-value={description ? formatValue(value) : undefined}
      data-hint-paste={description ? '' : undefined}
      data-hint-unit={description ? unitNote : undefined}
      data-hint-life={life}
      data-inert={inert}
      data-part={part}
      data-idle={idle}
      data-pending={pending}
    >
      {!bare && <RowGrip settingKey={settingKey} name={name} menu={description !== undefined} />}
      <div
        ref={containerRef}
        className="axis h-[1.625rem] touch-pan-y transition-colors duration-100 hover:bg-foreground/[0.05] max-md:[@media(pointer:coarse)]:h-11
          has-[:focus]:bg-muted/50 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-ring"
        title={`${description ?? ''}${defaultText === undefined ? '' : `${description ? '\n' : ''}Default ${defaultText}`}${unitNote === undefined ? '' : `\n${unitNote}`}${idle === undefined ? '' : `\nChanges nothing now: ${idle}`}${pending === undefined ? '' : '\nThe scene is still preparing this: the picture shows it once it is ready'}` || undefined}
        onKeyDownCapture={handleKeys}
        // A double click on the row puts it back, as the faders of most tools do; on the number it is the field's own,
        // which a click has opened, and on the loop's buttons and handle theirs
        onDoubleClick={(event) => {
          if (resetValue !== undefined && !drags.current.includes(true) && !(event.target as Element).closest('[data-row-value], [data-loop], [data-loop-end], input')) putBack()
        }}
        {...pointerHandlers}
      >
        <Slider
          id={id}
          // A curved slider hands the slider its place along the track; the value itself is set here, by the
          // drag and the keys above, so the slider only shows it and says it
          min={curved ? 0 : min}
          max={curved ? 1000 : max}
          step={curved ? 1 : step}
          value={[curved ? shareOf(value, min, max, curve) * 1000 : value]}
          // A finger gets taller rows on a narrow screen
          trackHeight="h-[1.625rem] rounded-none bg-transparent max-md:[@media(pointer:coarse)]:h-11"
          // The needle shows the value; the thumb stays invisible but takes the focus and the keys
          thumbSize="h-[1.625rem] w-px opacity-0 max-md:[@media(pointer:coarse)]:h-11"
          thumbLabel={name}
          thumbDescribedBy={descriptionId}
          thumbValueText={(speakValue ?? formatValue)(value)}
          thumbKeyShortcuts={`Enter${markValue === undefined ? '' : ' Delete'}${loops ? ' R' : ''}`}
          rangeClassName={tinted ? '' : 'bg-muted/50'}
          rangeStyle={tinted?.range}
          className="w-full touch-pan-y"
        />
        <svg aria-hidden="true" className="axis-ticks" viewBox="0 0 100 1" preserveAspectRatio="none"><path d={ticks} /></svg>
        {markValue !== undefined && <span aria-hidden="true" className="axis-notch" style={{ left: along(markPosition, 1) }} />}
        {shift && (
          <span
            aria-hidden="true"
            className="axis-residual"
            style={{ left: `${Math.min(position, markPosition)}%`, width: `${Math.abs(position - markPosition)}%` }}
          />
        )}
        {loop && <LoopTrack loop={loop} value={value} position={position} min={min} max={max} curve={curve} />}
        <span aria-hidden="true" className="axis-needle" style={{ left: along(position, 2), background: tinted?.needle }} />
        {/* The slider itself carries the name and the value for screen readers. A loop's Stop keeps the name off by the room round its sign */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 flex items-center justify-between px-0.5 pb-[0.4375rem] ${loop ? '' : 'gap-3'}`}>
          <span data-row-name="" className={`min-w-0 truncate text-label text-foreground ${editing !== null && refused && !bare ? 'invisible' : ''}`}>{label}</span>
          <span className={`relative flex shrink-0 items-baseline gap-1.5 whitespace-nowrap font-mono text-data tabular-nums ${editing !== null ? 'invisible' : ''}`}>
            {/* Led by a loop the row has one number, what the scene stands at; where the loop starts is the needle, and From in its editor */}
            {loop
              ? <LoopNow loop={loop} name={name} value={value} min={min} max={max} curve={curve} format={formatValue} open={loopOpen} />
              : (
                <>
                  {loops && <LoopStart name={name} onStart={row => pressLoop(settingKey as string, row)} />}
                  {/* Off its default the row writes where it came from, before where it stands */}
                  <RowWas shown={shift !== null} value={defaultText ?? ''} now={formatValue(value)} back={back} />
                  {/* A click on the number opens its field */}
                  <span data-row-value="" className="row-value pointer-events-auto cursor-text font-medium decoration-subtle-foreground underline-offset-2 hover:underline">{formatValue(value)}</span>
                </>
              )}
          </span>
        </div>
        {/* What was typed is no value: said where the name stands, in the row's own words for its range */}
        {editing !== null && refused && (
          <span
            id={refusedId}
            role="alert"
            // Half a line, in a loop's editor, has no room beside the field: it is said under it
            className={`absolute left-0 z-[3] flex items-center truncate bg-card px-0.5 text-micro text-destructive-text ${bare ? 'top-full h-5' : 'top-0 h-[calc(100%-0.4375rem)] max-w-[calc(100%-7.75rem)]'}`}
          >
            {`Type ${formatValue(min)} to ${formatValue(max)}`}
          </span>
        )}
        {editing !== null && (
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            spellCheck={false}
            aria-label={loop ? `${name}: type where the loop starts` : `${name}: type a value`}
            aria-invalid={refused || undefined}
            aria-describedby={refused ? refusedId : undefined}
            value={editing}
            onChange={(event) => { setEditing(event.target.value); setRefused(false) }}
            onKeyDown={handleFieldKeys}
            // Leaving the field takes what it holds, where that is a value, and drops it otherwise
            onBlur={() => { if (!closing.current && !closeField(true, false)) closeField(false, false) }}
            className={`absolute right-0 top-0 z-[2] h-[calc(100%-0.4375rem)] w-[7.5rem] max-w-[65%] bg-background px-1 text-right font-mono text-data font-medium tabular-nums text-foreground
              outline outline-1 -outline-offset-1 focus-visible:outline-1 focus-visible:-outline-offset-1 ${refused ? 'outline-destructive focus-visible:outline-destructive' : 'outline-ring focus-visible:outline-ring'}`}
          />
        )}
      </div>
      {!bare && (
        <RowReset
          shown={shift !== null}
          name={name}
          to={resetValue === undefined ? '' : formatValue(resetValue)}
          onReset={() => { if (resetValue !== undefined) toDefault(resetValue) }}
          back={back}
        />
      )}
      {description && (
        <p id={descriptionId} hidden>
          {description}
          {inert !== undefined && <WaitsFor entry={inert} />}
          {idle !== undefined && `. It changes nothing now: ${idle}`}
          {shift !== null && `. Default ${defaultText}`}
          {loop && `. It loops: ${loopWords(loop)}`}
        </p>
      )}
    </div>
  )
}

export default SliderControl
