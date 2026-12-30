import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { isDragHeld } from '../../lib/drag_cancel'
import { createPortal } from 'react-dom'
import { MENU, SEGMENT, SEGMENTS } from '@/components/ui/looks'
import { cn } from '@/lib/utils'
import { LOOP_SECONDS, firstEnd, formulaLike, hasEnd, isCircle, loopSpec, type KnobLoop, type LoopWay } from '../../lib/knob_loops'
import { FORMULA_LONGEST, readFormula } from '../../lib/loop_formula'
import { readRound, roundWords } from '../../lib/loop_words'
import { entryText, typedValue } from '../../lib/setting_entry'
import { settingName } from '../../lib/setting_names'
import type { SimulationSettingSpec } from '../../lib/simulation_specs'
import { changeLoop, closeLoopEditor, setLoopEnd, setLoopStart, useLoop, useLoopEditor } from '../../store/loop_store'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore } from '../../store/particle_store'
import SliderControl from './slider_control'

// The editor of a slider's loop (knob_loops.ts), one for the page: more lines of the row it was opened from, on that row's own
// columns and as wide. The row above names it, shows the value the scene has now and stays in work; here are the way it goes, where
// from and where to in one line, or which way round where it has no other end, or the formula it goes by in a line of its own, and
// how long a round takes.
// The row and the editor are one raised block over the card (data-loop-open in index.css), so neither reads as the card's own rows.
// The loop goes on while it is changed, and stands at the end the hand is setting. Escape, a press elsewhere or the row
// scrolled out of its card, or wholly under what is stuck at its card's top, closes the editor and the loop stays;
// the row ends it (loop_parts.tsx), in the Camera Motion card by its switch

// How far under the row the editor begins, which leaves the mark on its axis clear, the margin from the window's edges, and the narrowest it reads at
const OFFSET = 2
const EDGE = 8
const LEAST_REM = 17.5

const PLAIN = 'flex h-6 shrink-0 items-center gap-1.5 px-1.5 text-label font-medium text-muted-foreground transition-colors duration-100 hover:bg-hover hover:text-foreground focus-visible:-outline-offset-2 max-md:[@media(pointer:coarse)]:h-11'

interface Choice<Value extends string> {
  value: Value
  label: string
  title: string
}

const SWING: Choice<'swing'> = { value: 'swing', label: 'Back and forth', title: 'Moves between the two values, slowing at each' }
const FORMULA: Choice<'formula'> = { value: 'formula', label: 'Formula', title: 'Goes wherever a line of arithmetic says, from what it does now' }
const LINE_WAYS: readonly Choice<LoopWay>[] = [SWING, { value: 'again', label: 'One way', title: 'Moves evenly to the second value, then jumps back to the first' }, FORMULA]
const ANGLE_WAYS: readonly Choice<'swing' | 'circle' | 'formula'>[] = [SWING, { value: 'circle', label: 'Circle', title: 'Turns all the way round, with no jump' }, FORMULA]
const TURNS: readonly Choice<'round' | 'back'>[] = [
  { value: 'round', label: 'Up', title: 'The angle grows all the way round' },
  { value: 'back', label: 'Down', title: 'The angle falls all the way round' }
]

// Back to the control of the row it was opened from: its slider, or in the Camera Motion card its switch
const focusRow = (row: HTMLElement) => row.querySelector<HTMLElement>('[role="slider"], [role="switch"]')?.focus({ preventScroll: true })

// Wholly under the card's header or the line that sticks over its rows: the card still holds the row, so its
// scroller counts it in sight
function isCovered (row: HTMLElement) {
  const covers = row.closest('[data-card]')?.querySelectorAll(':scope > header, [data-settings-head], [data-changed-head], [data-controls-lead]')
  const { bottom } = row.getBoundingClientRect()
  return [...covers ?? []].some(cover => bottom <= cover.getBoundingClientRect().bottom)
}

const valueOf = (key: string) => (useParticleStore.getState() as unknown as Record<string, number>)[key]

interface ChoicesProps<Value extends string> {
  name: string
  choices: readonly Choice<Value>[]
  value: Value
  onTake: (value: Value) => void
  className: string
}

// A few to choose one of, a single Tab stop the arrows walk
function Choices<Value extends string> ({ name, choices, value, onTake, className }: ChoicesProps<Value>) {
  return (
    <div
      role="radiogroup"
      aria-label={name}
      className={SEGMENTS}
      onKeyDown={(event) => {
        const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
        if (step === 0) return
        event.preventDefault()
        const next = (choices.findIndex(choice => choice.value === value) + step + choices.length) % choices.length
        onTake(choices[next].value)
        event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus()
      }}
    >
      {choices.map(choice => (
        <button
          key={choice.value}
          type="button"
          role="radio"
          aria-checked={choice.value === value}
          tabIndex={choice.value === value ? 0 : -1}
          title={choice.title}
          onClick={() => { if (choice.value !== value) onTake(choice.value) }}
          className={cn(SEGMENT, 'whitespace-nowrap text-label focus-visible:-outline-offset-2', className)}
        >
          {choice.label}
        </button>
      ))}
    </div>
  )
}

// What is wrong with a formula, or null
function problemOf (text: string) {
  try {
    readFormula(text)
    return null
  } catch (error) {
    // Said on its own here, and after a colon by the agent's door
    const said = error instanceof Error ? error.message : String(error)
    return said.charAt(0).toUpperCase() + said.slice(1)
  }
}

interface FormulaRowProps {
  name: string
  value: string
  onTake: (formula: string) => void
  // Escape with nothing left to put back
  onLeave: () => void
}

// The formula as a text row of a card has its words (setting_shape.tsx): Enter or leaving the field sets it, Escape puts it back, and one
// that cannot be read is not set. The line under it says why, and else what the formula is written with, since nothing on the screen does
function FormulaRow ({ name, value, onTake, onLeave }: FormulaRowProps) {
  const [draft, setDraft] = useState(value)
  const noteId = useId()
  useEffect(() => setDraft(value), [value])
  const problem = problemOf(draft)
  const commit = () => { if (problem === null && draft.trim() !== value) onTake(draft.trim()) }
  return (
    <>
      <div className="row">
        <span aria-hidden="true" />
        <label
          className="flex min-h-[1.625rem] min-w-0 items-center gap-3 border-b border-border px-0.5 transition-colors duration-100 hover:bg-foreground/[0.05] max-md:[@media(pointer:coarse)]:min-h-11
            focus-within:bg-muted/50 focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring"
        >
          <span className="shrink-0 text-label text-foreground">Formula</span>
          <input
            type="text"
            name="loop-formula"
            autoComplete="off"
            spellCheck={false}
            maxLength={FORMULA_LONGEST}
            value={draft}
            title={draft}
            aria-label={`${name}, the loop's formula`}
            aria-describedby={noteId}
            aria-invalid={problem !== null}
            onChange={event => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return
              if (event.key === 'Enter') {
                event.preventDefault()
                commit()
              } else if (event.key === 'Escape') {
                event.preventDefault()
                if (draft !== value) setDraft(value)
                else onLeave()
              }
            }}
            className={cn('min-w-0 flex-1 text-ellipsis bg-transparent text-right font-mono text-data font-medium leading-4 [outline:none] max-md:text-base', problem === null ? 'text-foreground' : 'text-destructive')}
          />
        </label>
        <span aria-hidden="true" />
      </div>
      <p id={noteId} role="status" title={problem ?? undefined} className={cn('mx-6 line-clamp-2 min-h-8 px-0.5 text-micro leading-4', problem === null ? 'text-muted-foreground' : 'text-destructive')}>
        {problem ?? 'u goes from 0 to 1 over a round, turn is a full circle of it, from is where the slider stands'}
      </p>
    </>
  )
}

function LoopEditor () {
  const open = useLoopEditor(state => state.open)
  const loop = useLoop(open?.key)
  const film = useFilmStore(state => state.open)
  const gone = open !== null && (loop === null || film)
  // The loop ended elsewhere: the hand took the camera, a step was taken back, a film opened
  useEffect(() => { if (gone) closeLoopEditor() }, [gone])
  const spec = open && loopSpec(open.key)
  if (!open || !loop || !spec || film) return null
  return <Editor key={open.key} row={open.row} loop={loop} spec={spec} />
}

interface Place {
  left: number
  width: number
  // From the window's top, or from its foot where it stands over the row
  top?: number
  bottom?: number
}

function Editor ({ row, loop, spec }: { row: HTMLElement, loop: KnobLoop, spec: SimulationSettingSpec }) {
  const ref = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<Place | null>(null)
  const paused = useParticleStore(state => state.isPaused)
  const name = settingName(loop.key)
  const from = useParticleStore(state => (state as unknown as Record<string, number>)[loop.key])
  const ends = hasEnd(loop.way)
  // What each way was last set to, so a look at the other way loses nothing
  const kept = useRef<{ to?: number, turn: 'round' | 'back', formula?: string }>({ turn: 'round' })
  if (ends) kept.current.to = loop.to
  else if (loop.way === 'formula') kept.current.formula = loop.formula
  else kept.current.turn = loop.way === 'back' ? 'back' : 'round'

  // Under the row, or over it where the window ends, and with it as its card scrolls or the window changes
  useLayoutEffect(() => {
    const stand = () => {
      const element = ref.current
      if (!element) return
      if (isCovered(row)) {
        const held = element.contains(document.activeElement)
        closeLoopEditor()
        if (held) focusRow(row)
        return
      }
      const at = row.getBoundingClientRect()
      const least = LEAST_REM * parseFloat(getComputedStyle(document.documentElement).fontSize)
      // Its edge stands outside the row's, so what it holds is on the row's columns
      const width = Math.min(Math.max(at.width, least) + 2, window.innerWidth)
      const left = Math.max(Math.min(at.left - 1, window.innerWidth - width), Math.min(at.left - 1, 0))
      const under = at.bottom + OFFSET + element.offsetHeight <= window.innerHeight - EDGE
      setPlace(under ? { left, width, top: at.bottom + OFFSET } : { left, width, bottom: window.innerHeight - at.top })
      row.dataset.loopOpen = under ? 'under' : 'over'
    }
    stand()
    window.addEventListener('scroll', stand, { capture: true, passive: true })
    window.addEventListener('resize', stand)
    return () => {
      window.removeEventListener('scroll', stand, { capture: true })
      window.removeEventListener('resize', stand)
      delete row.dataset.loopOpen
    }
  }, [row, paused, loop.way])
  // Hidden until it stands at its place, and a hidden element takes no focus
  const placed = place !== null
  useLayoutEffect(() => {
    if (placed) ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
  }, [placed])

  useEffect(() => {
    const close = (refocus: boolean) => {
      closeLoopEditor()
      if (refocus) focusRow(row)
    }
    const holds = (target: EventTarget | null) => target instanceof Node && Boolean(ref.current?.contains(target))
    const handlePointerDown = (event: PointerEvent) => {
      // The row's axis sets both ends of the loop, beside the rest; its menu takes the editor's place
      if (holds(event.target) || (row.contains(event.target as Node) && event.button !== 2)) return
      close(false)
    }
    // On the window in the capture phase, ahead of the panel that would close on the same key
    const handleKeyDown = (event: KeyboardEvent) => {
      const inside = holds(event.target)
      // The key that opened it closes it
      if (event.code === 'KeyR' && inside && !(event.target instanceof HTMLInputElement) && !event.ctrlKey && !event.altKey && !event.metaKey) {
        event.preventDefault()
        event.stopPropagation()
        if (!event.repeat) close(true)
        return
      }
      if (event.key === 'Tab' && inside && ref.current) {
        // Past its last control or before its first one the way leads back to the row
        const stops = [...ref.current.querySelectorAll<HTMLElement>('button:not([tabindex="-1"]), [role="slider"], input')]
        if (event.target !== (event.shiftKey ? stops[0] : stops[stops.length - 1])) return
        event.preventDefault()
        close(true)
        return
      }
      // A number's open field takes Escape for itself, and so do a menu over the row and a drag, which it takes back
      if (event.key !== 'Escape' || event.target instanceof HTMLInputElement || isDragHeld()) return
      if (!inside && !row.contains(event.target as Node) && event.target !== document.body) return
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }
    // The row scrolled out of its card, folded away or gone with it
    const seen = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) close(holds(document.activeElement))
    })
    seen.observe(row)
    document.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown, true)
    return () => {
      seen.disconnect()
      document.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [row])

  // The two ends share one line, each an axis of its own as the row's is
  const axis = {
    min: spec.min,
    max: spec.max,
    step: spec.step,
    curve: spec.curve,
    whole: spec.unit === 'count',
    formatValue: spec.format,
    speakValue: spec.speak,
    readValue: (text: string) => typedValue(spec, text),
    entryText: (value: number) => entryText(spec, value),
    bare: true
  }
  const take = (way: LoopWay) => {
    const { key, seconds } = loop
    if (way === 'formula') changeLoop({ key, way, formula: kept.current.formula ?? formulaLike(loop, spec), seconds })
    else changeLoop(hasEnd(way) ? { key, way, to: kept.current.to ?? firstEnd(spec, valueOf(key)), seconds } : { key, way, seconds })
  }

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={`Loop of ${name}`}
      data-loop-editor=""
      className={cn('fixed z-[70]', MENU, 'px-0 py-1.5', place?.top === undefined ? 'border-b-0' : 'border-t-0')}
      style={place ?? { left: 0, top: 0, visibility: 'hidden' }}
    >
      <div className="flex pb-1 pl-6">
        {isCircle(spec)
          ? <Choices name="How it goes" choices={ANGLE_WAYS} value={ends ? 'swing' : loop.way === 'formula' ? 'formula' : 'circle'} onTake={way => take(way === 'circle' ? kept.current.turn : way)} className="h-6 px-1.5 max-md:[@media(pointer:coarse)]:h-[2.625rem]" />
          : <Choices name="How it goes" choices={LINE_WAYS} value={loop.way} onTake={take} className="h-6 px-1.5 max-md:[@media(pointer:coarse)]:h-[2.625rem]" />}
      </div>
      <div className="row">
        <span aria-hidden="true" />
        <div className="flex min-w-0 items-center gap-3">
          <SliderControl {...axis} id="loop-from" part="loopFrom" label="From" ariaLabel={`${name}, the loop goes from`} value={from} onChange={value => setLoopStart(loop, value)} />
          {ends
            ? <SliderControl {...axis} id="loop-to" part="loopTo" label="To" ariaLabel={`${name}, the loop goes to`} value={loop.to ?? from} onChange={to => setLoopEnd(loop, to)} />
            : loop.way !== 'formula' && <Choices name="Which way the angle goes" choices={TURNS} value={kept.current.turn} onTake={take} className="h-6 min-w-12 px-1.5 max-md:[@media(pointer:coarse)]:h-[2.625rem]" />}
        </div>
        <span aria-hidden="true" />
      </div>
      {loop.way === 'formula' && (
        <FormulaRow
          name={name}
          value={loop.formula ?? ''}
          onTake={formula => changeLoop({ ...loop, formula })}
          onLeave={() => {
            closeLoopEditor()
            focusRow(row)
          }}
        />
      )}
      <SliderControl
        id="loop-seconds"
        part="loopSeconds"
        label="One round"
        ariaLabel={`${name}, one round`}
        value={loop.seconds}
        min={LOOP_SECONDS.min}
        max={LOOP_SECONDS.max}
        step={LOOP_SECONDS.step}
        curve="log"
        formatValue={roundWords}
        readValue={readRound}
        entryText={roundWords}
        onChange={seconds => changeLoop({ ...loop, seconds })}
      />
      {paused && (
        <div role="status" className="flex items-center justify-between gap-2 pl-[1.625rem] pr-1 pt-1 text-micro text-muted-foreground">
          The scene is paused, so nothing moves
          <button type="button" onClick={() => { useParticleStore.setState({ isPaused: false }); ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true }) }} className={PLAIN}>Play</button>
        </div>
      )}
    </div>,
    document.body
  )
}

export default LoopEditor
