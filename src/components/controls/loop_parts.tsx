import { useLayoutEffect, useRef } from 'react'
import { Repeat } from 'lucide-react'
import { hasEnd, loopSeen, watchLoops, type KnobLoop } from '../../lib/knob_loops'
import { loopWords } from '../../lib/loop_words'
import { shareOf } from '../../lib/slider_track'
import { openLoop } from '../../store/loop_store'

// What a slider's row adds while a loop leads it (knob_loops.ts): on the axis, the stretch it goes over and a mark of where it
// is now, beside the needle, which stands where the loop starts; before the number, the value it has now, a press on which
// opens the loop's editor. Both are written straight to the elements as a frame is drawn, never through React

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
    </>
  )
}

interface LoopNowProps {
  loop: KnobLoop
  // The row's own, where the loop starts
  value: number
  min: number
  max: number
  format: (value: number) => string
}

export function LoopNow ({ loop, value: start, min, max, format }: LoopNowProps) {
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
    <button
      type="button"
      // The keyboard opens it from the row's menu
      tabIndex={-1}
      data-loop=""
      title={`Loops: ${loopWords(loop)}. Press to change it`}
      onClick={(event) => {
        const row = event.currentTarget.closest<HTMLElement>('[data-setting-key]')
        if (row) openLoop(key, row)
      }}
      className="pointer-events-auto flex cursor-pointer items-center gap-1 self-center px-1 text-micro text-muted-foreground transition-colors duration-100 hover:text-foreground
        [@media(pointer:coarse)]:relative [@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:-inset-y-3 [@media(pointer:coarse)]:before:-inset-x-2 [@media(pointer:coarse)]:before:content-['']"
    >
      <Repeat aria-hidden="true" className="h-3 w-3 shrink-0" strokeWidth={2} />
      <span ref={ref} className="text-right" style={{ minWidth: `${letters}ch` }} />
    </button>
  )
}
