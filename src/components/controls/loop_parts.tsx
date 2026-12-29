import { useLayoutEffect, useMemo, useRef } from 'react'
import { ChevronDown, Repeat, Square } from 'lucide-react'
import { hasEnd, loopReach, loopSeen, loopSpec, watchLoops, type KnobLoop } from '../../lib/knob_loops'
import { loopWords } from '../../lib/loop_words'
import { shareOf, valueAtShare } from '../../lib/slider_track'
import { leadsCamera } from '../../lib/camera_loops'
import { pressLoop, stopLoop } from '../../store/loop_store'

// What a slider's row adds for its loop (knob_loops.ts). With none: a button beside the number, there while the pointer is on the row,
// that starts one. While one leads it: on the axis, the stretch it goes over, a mark of where it is now, beside the needle, which
// stands where the loop starts, and a handle on its other end; in the number's place the value the scene has now, a press on
// which opens the loop's editor, so a row never shows two numbers of one kind, with the sign a choice has of a list under it; and before
// it, always in sight, the one press that ends the loop. What runs is written straight to the elements as a frame is drawn, never through React

// The places of the track the longest written value is looked for in: values between a range's ends are written longer than they
const WRITTEN_AT = 200

// The upper box of Stop and of the number stands over the handle of the loop's other end (index.css, .axis-loop-end), which
// keeps the foot of the row
const OVER_HANDLE = <span aria-hidden="true" className="absolute inset-0 z-[3]" />

// What the hand sets of a loop, its start or its other end, is where the loop then stands (holdLoop): told at once, for a paused scene
// draws no frame that would tell it. `tell` is handed the one that moved, and nothing as the row is first drawn
function useSet (start: number, to: number | undefined, tell: (value: number) => void) {
  const last = useRef({ start, to })
  useLayoutEffect(() => {
    const { start: from, to: end } = last.current
    last.current = { start, to }
    if (start !== from) tell(start)
    else if (to !== end && to !== undefined && end !== undefined) tell(to)
  })
}

interface LoopTrackProps {
  loop: KnobLoop
  // The row's own, where the loop starts, and where its needle stands, percent of the axis
  value: number
  position: number
  min: number
  max: number
  curve: number | 'log'
}

export function LoopTrack ({ loop, value: start, position, min, max, curve }: LoopTrackProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const { key } = loop
  const drawn = useRef('')
  const draw = (value: number | undefined) => {
    if (value === undefined || !ref.current) return
    const share = shareOf(value, min, max, curve) * 100
    const left = `calc(${share.toFixed(2)}% - ${(share / 100 * 2).toFixed(2)}px)`
    if (left !== drawn.current) ref.current.style.left = drawn.current = left
  }
  const live = useRef(draw)
  live.current = draw
  useLayoutEffect(() => {
    live.current(loopSeen[key])
    return watchLoops(() => live.current(loopSeen[key]))
  }, [key])
  useSet(start, loop.to, draw)
  const end = hasEnd(loop.way) && loop.to !== undefined ? shareOf(loop.to, min, max, curve) * 100 : null
  // A formula has no other end to drag: its stretch is as far as it goes either way, the whole axis where that is over an angle's seam
  const [low, high] = useMemo(() => {
    const spec = loop.way === 'formula' ? loopSpec(loop.key) : null
    const reach = spec && loopReach(loop, spec, start)
    return reach ? reach.map(each => shareOf(each, min, max, curve) * 100) : [0, 100]
  }, [loop, start, min, max, curve])
  return (
    <>
      <span aria-hidden="true" className="axis-loop" style={end === null ? { left: `${low}%`, width: `${high - low}%` } : { left: `${Math.min(position, end)}%`, width: `${Math.abs(position - end)}%` }} />
      <span ref={ref} aria-hidden="true" className="axis-runner" style={{ left: `${position}%` }} />
      {/* The keyboard and a screen reader have the same in the editor's To (loop_editor.tsx) */}
      {end !== null && <span aria-hidden="true" data-loop-end="" title={`The loop's other end, ${loopSpec(key)?.format(loop.to ?? 0) ?? ''}. Drag to move it`} className="axis-loop-end" style={{ left: `${end}%` }} />}
    </>
  )
}

// Starts a loop from the number it stands beside: seen under the pointer alone (index.css), and a name with no room
// to spare gives way to it then. A finger has Loop in the row's menu, and the keyboard R
export function LoopStart ({ name, onStart }: { name: string, onStart: (row: HTMLElement) => void }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      data-loop=""
      aria-label={`Loop ${name}`}
      title="Loop: the slider moves by itself, over and over (R)"
      onClick={(event) => {
        // Stop takes this place: the second click of a double click would be its
        if (event.detail > 1) return
        const row = event.currentTarget.closest<HTMLElement>('[data-setting-key]')
        if (row) onStart(row)
      }}
      // Nothing of it stands over the row: over the first row of a card's column it would fall into the column before
      // It leaves a number narrower than its press area that area (index.css, .row-value)
      className="row-loop absolute -bottom-2 right-[max(100%,1.5rem)] top-0 flex w-6 cursor-pointer items-center justify-center pb-2 text-muted-foreground hover:text-foreground"
    >
      <Repeat aria-hidden="true" className="h-3 w-3 shrink-0" strokeWidth={2} />
    </button>
  )
}

interface LoopNowProps {
  loop: KnobLoop
  // The setting's, for the button that ends the loop
  name: string
  // The row's own, where the loop starts
  value: number
  min: number
  max: number
  curve: number | 'log'
  format: (value: number) => string
  // The editor stands open under this row
  open: boolean
}

export function LoopNow ({ loop, name, value: start, min, max, curve, format, open }: LoopNowProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const { key } = loop
  const written = useRef('')
  const write = (value: number) => {
    const text = format(value)
    if (ref.current && text !== written.current) ref.current.textContent = written.current = text
  }
  const live = useRef({ write, start })
  live.current = { write, start }
  useLayoutEffect(() => {
    const tell = () => live.current.write(loopSeen[key] ?? live.current.start)
    tell()
    return watchLoops(tell)
  }, [key])
  useSet(start, loop.to, write)
  // As wide as the longest value of the range, so the row holds still as the value goes
  const letters = useMemo(
    () => Math.max(...Array.from({ length: WRITTEN_AT + 1 }, (_, at) => format(valueAtShare(at / WRITTEN_AT, min, max, curve)).length)),
    [format, min, max, curve]
  )
  return (
    <>
      <button
        type="button"
        data-loop=""
        data-loop-stop=""
        aria-label={`Stop the loop of ${name}`}
        title={leadsCamera(key) ? 'Stop the loop; the camera stays where it is now' : `Stop the loop; back to ${format(start)}, where it starts`}
        onClick={(event) => {
          // The sign takes this place: the second click of a double click would start the loop again
          if (event.detail > 1) return
          // The button goes with the loop: the focus passes to the slider
          const slider = event.currentTarget.closest('.row')?.querySelector<HTMLElement>('[role="slider"]')
          stopLoop(key)
          slider?.focus({ preventScroll: true })
        }}
        className="pointer-events-auto relative -mr-1.5 flex w-6 cursor-pointer items-center justify-center self-stretch text-muted-foreground transition-colors duration-100 hover:bg-hover hover:text-foreground focus-visible:-outline-offset-2
        before:absolute before:inset-x-0 before:-bottom-2 before:top-0 before:content-[''] [@media(pointer:coarse)]:w-8 [@media(pointer:coarse)]:before:-inset-y-2 [@media(pointer:coarse)]:before:-left-3"
      >
        <Square aria-hidden="true" className="h-2.5 w-2.5 fill-current" strokeWidth={2} />
        {OVER_HANDLE}
      </button>
      <button
        type="button"
        // The keyboard opens it by R on the slider
        tabIndex={-1}
        data-loop=""
        aria-haspopup="dialog"
        aria-expanded={open}
        title={`Loops ${loopWords(loop)}. Press to change it (R)`}
        onClick={(event) => {
          const row = event.currentTarget.closest<HTMLElement>('[data-setting-key]')
          if (row) pressLoop(key, row)
        }}
        className="pointer-events-auto flex cursor-pointer items-center gap-1 self-center px-1 font-medium text-foreground transition-colors duration-100 hover:bg-hover aria-expanded:bg-muted
        relative before:absolute before:inset-x-0 before:-bottom-2 before:top-0 before:content-[''] [@media(pointer:coarse)]:before:-inset-y-2 [@media(pointer:coarse)]:before:-inset-x-2"
      >
        <span ref={ref} className="text-right" style={{ minWidth: `${letters}ch` }} />
        <ChevronDown aria-hidden="true" className="h-3 w-3 shrink-0 text-subtle-foreground" />
        {OVER_HANDLE}
      </button>
    </>
  )
}
