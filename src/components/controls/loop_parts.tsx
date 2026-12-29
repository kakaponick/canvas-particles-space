import { useLayoutEffect, useRef } from 'react'
import { Repeat, Square } from 'lucide-react'
import { hasEnd, loopSeen, loopSpec, watchLoops, type KnobLoop } from '../../lib/knob_loops'
import { loopWords } from '../../lib/loop_words'
import { shareOf } from '../../lib/slider_track'
import { leadsCamera } from '../../lib/camera_loops'
import { pressLoop, stopLoop } from '../../store/loop_store'

// What a slider's row adds for its loop (knob_loops.ts). With none: a button beside the number, there while the pointer is on the row,
// that starts one. While one leads it: on the axis, the stretch it goes over, a mark of where it is now, beside the needle, which
// stands where the loop starts, and a handle on its other end; in the number's place the value the scene has now, a press on
// which opens the loop's editor, so a row never shows two numbers of one kind; and before it, always in sight, the one press that ends
// the loop. What runs is written straight to the elements as a
// frame is drawn, never through React

interface LoopTrackProps {
  loop: KnobLoop
  // Where the needle stands, percent of the axis
  position: number
  min: number
  max: number
  curve: number | 'log'
}

export function LoopTrack ({ loop, position, min, max, curve }: LoopTrackProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const { key } = loop
  useLayoutEffect(() => {
    let drawn = ''
    const draw = () => {
      const value = loopSeen[key]
      if (value === undefined || !ref.current) return
      const share = shareOf(value, min, max, curve) * 100
      const left = `calc(${share.toFixed(2)}% - ${(share / 100 * 2).toFixed(2)}px)`
      if (left !== drawn) ref.current.style.left = drawn = left
    }
    draw()
    return watchLoops(draw)
  }, [key, min, max, curve])
  const end = hasEnd(loop.way) && loop.to !== undefined ? shareOf(loop.to, min, max, curve) * 100 : null
  return (
    <>
      <span aria-hidden="true" className="axis-loop" style={end === null ? { left: 0, width: '100%' } : { left: `${Math.min(position, end)}%`, width: `${Math.abs(position - end)}%` }} />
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
        const row = event.currentTarget.closest<HTMLElement>('[data-setting-key]')
        if (row) onStart(row)
      }}
      // Nothing of it stands over the row: over the first row of a card's column it would fall into the column before
      className="row-loop absolute -bottom-2 right-full top-0 flex w-6 cursor-pointer items-center justify-center pb-2 text-muted-foreground hover:text-foreground"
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
  format: (value: number) => string
  // The editor stands open under this row
  open: boolean
}

export function LoopNow ({ loop, name, value: start, min, max, format, open }: LoopNowProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const { key } = loop
  const row = useRef({ format, start })
  row.current = { format, start }
  useLayoutEffect(() => {
    let written = ''
    const write = () => {
      if (!ref.current) return
      const text = row.current.format(loopSeen[key] ?? row.current.start)
      if (text !== written) ref.current.textContent = written = text
    }
    write()
    return watchLoops(write)
  }, [key])
  // As wide as the longer of the range's ends, so the row holds still as the value goes
  const letters = Math.max(format(min).length, format(max).length)
  return (
    <>
      <button
        type="button"
        data-loop=""
        data-loop-stop=""
        aria-label={`Stop the loop of ${name}`}
        title={leadsCamera(key) ? 'Stop the loop; the camera stays where it is now' : `Stop the loop; back to ${format(start)}, where it starts`}
        onClick={(event) => {
          // The button goes with the loop: the focus passes to the slider
          const slider = event.currentTarget.closest('.row')?.querySelector<HTMLElement>('[role="slider"]')
          stopLoop(key)
          slider?.focus({ preventScroll: true })
        }}
        className="pointer-events-auto relative -mr-1.5 flex w-6 cursor-pointer items-center justify-center self-stretch text-muted-foreground transition-colors duration-100 hover:bg-hover hover:text-foreground focus-visible:-outline-offset-2
        before:absolute before:inset-x-0 before:-bottom-2 before:top-0 before:content-[''] [@media(pointer:coarse)]:w-8 [@media(pointer:coarse)]:before:-inset-y-2 [@media(pointer:coarse)]:before:-left-3"
      >
        <Square aria-hidden="true" className="h-2.5 w-2.5 fill-current" strokeWidth={2} />
      </button>
      <button
        type="button"
        // The keyboard opens it by R on the slider, or from the row's menu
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
      </button>
    </>
  )
}
