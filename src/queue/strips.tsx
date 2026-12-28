import { useEffect, useRef, useState } from 'react'
import { type Job, type Life, MOSCOW, type Span, dayOf, hhmm, lastOf, lengthOf, long } from './facts'
import { SNAPSHOT, usePage } from './live'

const MIN = 60e3
const TICKS = [5, 10, 15, 30, 60, 120, 180, 240, 360]
export interface Line { name: string, lives: Life[], jobs: Job[], words: string }

// When each computed, on one axis of time: a block is a command at work, a thin line a pod that waited. `wide` gives a line's
// name a row of its own, for names that are titles
export function Strips ({ lines, from, to, wide = false }: Span & { lines: Line[], wide?: boolean }) {
  const { world } = usePage()
  const axis = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(300)
  useEffect(() => {
    const watch = new ResizeObserver(([one]) => setRoom(Math.max(120, one.contentRect.width)))
    if (axis.current) watch.observe(axis.current)
    return () => watch.disconnect()
  }, [])
  const live = to >= world.now - 1000
  // Moves by steps, so what is read is not written anew each second
  const end = live ? Math.ceil(to / 30e3) * 30e3 : to
  const at = (ms: number) => (Math.min(Math.max(ms, from), end) - from) / (end - from) * 100
  const step = (TICKS.find(minutes => minutes * MIN / (end - from) * room > 66) ?? 480) * MIN
  const ticks: number[] = []
  for (let ms = Math.ceil((from + MOSCOW) / step) * step - MOSCOW; ms < end; ms += step) if (at(ms) / 100 * room > 60 && at(ms) / 100 * room < room - 70) ticks.push(ms)
  const bar = (start: number, stop: number) => ({ x: `${at(start)}%`, width: `${Math.max(0.4, at(stop) - at(start))}%` })
  const grid = wide ? 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-4' : 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[5.5rem_minmax(0,1fr)_7rem]'
  const bars = wide ? 'col-span-2' : 'col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-1'
  return (
    <div className="flex flex-col gap-1">
      <div className={grid} aria-hidden>
        <div ref={axis} className={`relative h-5 tabular-nums text-muted-foreground ${bars}`}>
          <span className="absolute left-0">{hhmm(from)}</span>
          {ticks.map(ms => <span key={ms} className="absolute -translate-x-1/2" style={{ left: `${at(ms)}%` }}>{hhmm(ms)}</span>)}
          <span className="absolute right-0">{live && !SNAPSHOT ? 'сейчас' : dayOf(end) !== dayOf(from) && hhmm(end) === '00:00' ? '24:00' : hhmm(end)}</span>
        </div>
      </div>
      {lines.map(({ name, lives, jobs, words }) => {
        const busy = world.spansOf(jobs, { from, to: end })
        // A pause too short to be seen at this width is not cut out
        const drawn: Span[] = []
        for (const one of busy) { const last = lastOf(drawn); if (last && one.from - last.to < (end - from) / 200) last.to = one.to; else drawn.push({ ...one }) }
        const going = jobs.filter(world.isGoing)
        const start = Math.min(...going.map(one => one.from), end - (end - from) / 80)
        const told = busy.length ? `считал ${long(lengthOf(busy))}, с ${hhmm(busy[0].from)} до ${going.length ? 'сейчас' : hhmm(lastOf(busy)!.to)}` : 'не считал'
        return (
          <div key={name} className={grid}>
            <span className="min-w-0 break-words text-muted-foreground">{name}</span>
            <span className={`text-right tabular-nums ${wide ? '' : 'sm:col-start-3'}`}>{words}</span>
            <svg role="img" aria-label={told} className={`h-4 w-full ${bars}`}>
              {lives.map(one => at(one.to ?? end) > at(one.from) && <rect key={one.from} {...bar(one.from, one.to ?? end)} y={7} height={2} rx={1} className="fill-muted-foreground/50"><title>{`Включён с ${hhmm(one.from)}${one.to ? ` до ${hhmm(one.to)}` : ''}`}</title></rect>)}
              {drawn.map(one => <rect key={one.from} {...bar(one.from, one.to)} y={2} height={12} rx={2} className="fill-foreground/70"><title>{`Считал с ${hhmm(one.from)} до ${hhmm(one.to)}, ${long(one.to - one.from)}`}</title></rect>)}
              {going.length > 0 && <rect {...bar(start, end)} y={1} height={14} rx={2} className="fill-now"><title>{`Считает с ${hhmm(start)}`}</title></rect>}
            </svg>
          </div>
        )
      })}
    </div>
  )
}
