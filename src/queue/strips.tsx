import { useEffect, useRef, useState } from 'react'
import { type Job, type Life, MOSCOW, type Span, dayOf, hhmm, lastOf, lengthOf, long } from './facts'
import { usePage } from './live'
import { type Segment, Track } from './track'

const MIN = 60e3
const TICKS = [5, 10, 15, 30, 60, 120, 180, 240, 360]
// The columns of a day's pods
const WIDTHS = ['w-20', 'w-14', 'w-14']
// `others`: what else ran there meanwhile
export interface Line { name: string, lives: Life[], jobs: Job[], others?: Job[], words: string, idle?: string, cost?: string, after?: string }

// When each computed, on one axis of time: a block is a command at work, a thin line a pod that waited. `wide` gives a line's
// name a row of its own, for names that are titles. `all`: every command of the period, to tell what passed later
export function Strips ({ lines, all, from, to, wide = false }: Span & { lines: Line[], all: Job[], wide?: boolean }) {
  const { world, lost } = usePage()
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
  for (let ms = Math.ceil((from + MOSCOW) / step) * step - MOSCOW; ms < end; ms += step) if (at(ms) / 100 * room > 64 && at(ms) / 100 * room < room - 64) ticks.push(ms)
  const grid = wide ? 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-4' : 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[5.5rem_minmax(0,1fr)_auto]'
  // A day's pods tell their money too, each figure on its column
  const money = lines.some(one => one.cost)
  // What the width cannot show: pauses under a pixel and a half are joined, and the key says so
  const least = 1.5 * (end - from) / room
  const joined = lines.some(one => { const busy = world.spansOf(one.jobs, { from, to: end }); return busy.some((its, at) => at > 0 && its.from - busy[at - 1].to < least && its.from - busy[at - 1].to > 1000) })
  const bars = wide ? 'col-span-2' : 'col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-1'
  return (
    <div className="flex flex-col gap-1">
      <div className={grid} aria-hidden>
        {money ? <span className="col-span-2 flex justify-end gap-3 text-muted-foreground sm:col-span-1 sm:col-start-3 sm:row-start-1">{['Считал', 'Простой', 'Стоил'].map((one, at) => <span key={one} className={`text-right ${WIDTHS[at]}`}>{one}</span>)}</span>
          : !wide && <span className="hidden w-20 sm:col-start-3 sm:row-start-1 sm:block" />}
        <div ref={axis} className={`relative h-5 tabular-nums text-muted-foreground ${bars}`}>
          <span className="absolute left-0">{hhmm(from)}</span>
          {ticks.map(ms => <span key={ms} className="absolute -translate-x-1/2" style={{ left: `${at(ms)}%` }}>{hhmm(ms)}</span>)}
          <span className="absolute right-0">{live ? hhmm(world.now) : dayOf(end) !== dayOf(from) && hhmm(end) === '00:00' ? '24:00' : hhmm(end)}</span>
        </div>
      </div>
      {lines.map(({ name, lives, jobs, others = [], words, idle, cost, after }) => {
        const busy = world.spansOf(jobs, { from, to: end })
        const going = lost ? [] : jobs.filter(world.isGoing)
        const start = Math.max(from, Math.min(end - (end - from) / 80, ...going.map(one => one.from)))
        // A pause under a pixel and a half of this width is not cut out
        const blocks: Segment[] = []
        for (const one of busy) { const last = lastOf(blocks); if (last && one.from - last.to < least) last.to = one.to; else blocks.push({ ...one, kind: 'busy' }) }
        const lit: Segment[] = !going.length ? blocks : [...blocks.filter(one => one.from < start).map(one => ({ ...one, to: Math.min(one.to, start) })), { from: start, to: end, kind: 'now' }]
        // The rest of the time it stood
        const rest = world.spansOf(lives, { from, to: end }).flatMap(life => {
          const inside = lit.filter(one => one.to > life.from && one.from < life.to)
          return [life.from, ...inside.map(one => one.to)].map((begins, index): Segment => ({ from: begins, to: inside[index]?.from ?? life.to, kind: 'idle' })).filter(one => one.to - one.from > 1000)
        })
        const segments = [...lit, ...rest].sort((a, b) => a.from - b.from)
        const told = busy.length ? `считал ${long(lengthOf(busy))}, с ${hhmm(busy[0].from)} до ${going.length ? 'сейчас' : hhmm(lastOf(busy)!.to)}` : 'не считал'
        return (
          <div key={name} className={grid}>
            <span className={`min-w-0 break-words ${money ? '' : 'text-muted-foreground'}`}>{name}</span>
            <span className={`flex justify-end gap-3 tabular-nums ${wide ? '' : 'sm:col-start-3'}`}><span className={money ? `text-right text-muted-foreground ${WIDTHS[0]}` : wide ? '' : 'text-right sm:w-20'}>{words}</span>{money && <><span className={`text-right font-medium ${WIDTHS[1]}`}>{idle}</span><span className={`text-right text-muted-foreground ${WIDTHS[2]}`}>{cost}</span></>}</span>
            <Track all={all} segments={segments} lives={lives} jobs={jobs} others={others} name={name} told={told} from={from} to={end} className={bars} />
            {after && <span className="col-span-full truncate pb-1 text-muted-foreground" title={after}>ждал после: {after}</span>}
          </div>
        )
      })}
      <p className="flex flex-wrap gap-x-4 text-muted-foreground" aria-hidden>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-xs bg-foreground/70" />{wide ? 'считал эту задачу' : 'считал'}{joined && `, паузы короче ${long(Math.max(least, MIN))} не видны`}</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full bg-muted-foreground/50" />{money ? 'включён и ждал' : 'под включён'}</span>
        {!lost && lines.some(one => one.jobs.some(world.isGoing)) && <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-xs bg-now" />считает сейчас</span>}
      </p>
    </div>
  )
}
