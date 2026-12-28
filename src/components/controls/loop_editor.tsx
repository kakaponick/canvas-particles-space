import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Square } from 'lucide-react'
import { MENU, SEGMENT, SEGMENTS } from '@/components/ui/looks'
import { cn } from '@/lib/utils'
import { LOOP_SECONDS, firstEnd, hasEnd, loopSpec, waysOf, type KnobLoop, type LoopWay } from '../../lib/knob_loops'
import { readRound, roundWords } from '../../lib/loop_words'
import { entryText, typedValue } from '../../lib/setting_entry'
import { settingName } from '../../lib/setting_names'
import type { SimulationSettingSpec } from '../../lib/simulation_specs'
import { changeLoop, closeLoopEditor, stopLoop, useLoop, useLoopEditor } from '../../store/loop_store'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore } from '../../store/particle_store'
import SliderControl from './slider_control'

// The editor of a slider's loop (knob_loops.ts), one for the page, under the row it was opened from: the way it goes, where
// to and how long a round takes. The loop goes on while it is changed, so each change is seen in the scene. Escape or a
// press outside closes it and the loop stays; Stop ends the loop

// Gap to the row, and the margin from the window's edges
const OFFSET = 4
const EDGE = 8

const WAYS: Record<LoopWay, { label: string, title: string }> = {
  swing: { label: 'There and back', title: 'From the slider\'s value to the other end and back, slowing at both' },
  again: { label: 'Over again', title: 'Evenly to the other end, then from the start again' },
  round: { label: 'Circle', title: 'The whole circle without a seam, up the slider' },
  back: { label: 'Circle back', title: 'The whole circle without a seam, down the slider' }
}

// Back to the control of the row it was opened from: its slider, or in the Camera Motion card its switch
const focusRow = (row: HTMLElement) => row.querySelector<HTMLElement>('[role="slider"], [role="switch"]')?.focus({ preventScroll: true })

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

function Editor ({ row, loop, spec }: { row: HTMLElement, loop: KnobLoop, spec: SimulationSettingSpec }) {
  const ref = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ left: number, top: number } | null>(null)
  const name = settingName(loop.key)
  const ways = waysOf(spec)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const { width, height } = element.getBoundingClientRect()
    const at = row.getBoundingClientRect()
    const below = at.bottom + OFFSET + height <= window.innerHeight - EDGE
    setPosition({
      left: Math.max(EDGE, Math.min(at.left, window.innerWidth - width - EDGE)),
      top: below ? at.bottom + OFFSET : Math.max(EDGE, at.top - OFFSET - height)
    })
  }, [row])
  // Hidden until it stands at its place, and a hidden element takes no focus
  useLayoutEffect(() => {
    if (position) ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
  }, [position])

  useEffect(() => {
    const close = (refocus: boolean) => {
      closeLoopEditor()
      if (refocus) focusRow(row)
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) close(false)
    }
    // On the window in the capture phase, ahead of the panel that would close on the same key
    const handleKeyDown = (event: KeyboardEvent) => {
      // A number's open field takes Escape for itself
      if (event.key !== 'Escape' || (event.target instanceof HTMLInputElement && ref.current?.contains(event.target))) return
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }
    const handleResize = () => close(false)
    document.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('resize', handleResize)
    }
  }, [row])

  const take = (way: LoopWay) => {
    if (way === loop.way) return
    const { to, ...rest } = loop
    const from = (useParticleStore.getState() as unknown as Record<string, number>)[loop.key]
    changeLoop(hasEnd(way) ? { ...rest, way, to: to ?? firstEnd(spec, from) } : { ...rest, way })
  }
  const ends = hasEnd(loop.way)

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={`Loop of ${name}`}
      data-loop-editor=""
      className={cn('fixed z-[70] w-[19rem] max-w-[calc(100vw-16px)] outline-none', MENU)}
      style={position ? position : { left: 0, top: 0, visibility: 'hidden' }}
    >
      <div className="flex items-center gap-2 py-1 pl-2 pr-1">
        <p className="min-w-0 flex-1 truncate font-heading text-label font-medium text-foreground">{name}</p>
        <button
          type="button"
          title="End the loop; the slider stays where the loop starts"
          onClick={() => {
            stopLoop(loop.key)
            focusRow(row)
          }}
          className="flex h-6 shrink-0 items-center gap-1.5 px-2 text-label text-muted-foreground transition-colors duration-100 hover:bg-muted hover:text-foreground max-md:h-11"
        >
          <Square aria-hidden="true" className="h-3 w-3" strokeWidth={2} />
          Stop
        </button>
      </div>
      <div
        role="radiogroup"
        aria-label="How it goes"
        className={cn('mx-1 mb-1', SEGMENTS)}
        onKeyDown={(event) => {
          const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
          if (step === 0) return
          event.preventDefault()
          const next = (ways.indexOf(loop.way) + step + ways.length) % ways.length
          take(ways[next])
          event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus()
        }}
      >
        {ways.map(way => (
          <button
            key={way}
            type="button"
            role="radio"
            aria-checked={way === loop.way}
            tabIndex={way === loop.way ? 0 : -1}
            title={WAYS[way].title}
            onClick={() => take(way)}
            className={cn(SEGMENT, 'h-7 flex-auto px-1.5 text-label focus-visible:-outline-offset-2 max-md:h-11')}
          >
            {WAYS[way].label}
          </button>
        ))}
      </div>
      <SliderControl
        id="loop-to"
        part="loopTo"
        label="Goes to"
        ariaLabel={`${name} goes to`}
        idle={ends ? undefined : 'a circle ends where it starts'}
        value={loop.to ?? (useParticleStore.getState() as unknown as Record<string, number>)[loop.key]}
        min={spec.min}
        max={spec.max}
        step={spec.step}
        curve={spec.curve}
        whole={spec.unit === 'count'}
        formatValue={spec.format}
        speakValue={spec.speak}
        readValue={text => typedValue(spec, text)}
        entryText={value => entryText(spec, value)}
        onChange={(to) => { if (ends) changeLoop({ ...loop, to }) }}
      />
      <SliderControl
        id="loop-seconds"
        part="loopSeconds"
        label="One round takes"
        value={loop.seconds}
        min={LOOP_SECONDS.min}
        max={LOOP_SECONDS.max}
        step={0.5}
        curve="log"
        formatValue={roundWords}
        readValue={readRound}
        entryText={roundWords}
        onChange={seconds => changeLoop({ ...loop, seconds })}
      />
    </div>,
    document.body
  )
}

export default LoopEditor
