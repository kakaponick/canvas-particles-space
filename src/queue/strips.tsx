import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { type Job, type Life, MOSCOW, type Span, brokenOf, by, dayOf, hhmm, lastOf, lengthOf, long, nameOf } from './facts'
import { usePage } from './live'
import { type Segment, Track } from './track'
import { ChartLegendContent, ChartLegendItem } from './ui/chart'

const MIN = 60e3
const REST = 'fill-task-rest'
const TICKS = [5, 10, 15, 30, 60, 120, 180, 240, 360]
// The columns of a day's pods
const WIDTHS = ['w-24', 'w-15', 'w-15']
// `others`: what else ran there meanwhile; `head`: what the lines from this one on have in common;
// `whole`: the pod's own line over those of its tasks, `bare`: one of those, with no word of when the pod stood
export interface Line { name: string, lives: Life[], jobs: Job[], others?: Job[], words: string, idle?: string, cost?: string, head?: string, whole?: boolean, bare?: boolean, note?: string }

// When each computed, on one axis of time: a block is a command at work, a thin line a pod that waited. `wide` gives a line's
// name a row of its own, for names that are titles. `all`: every command of the period, to tell what passed later.
// `id`: the panel whose commands a press on a stretch shows; `paint`: the day's tasks from the greatest down with their
// colours, each stretch in that of the greatest at work in it, and their failures are told elsewhere
export function Strips ({ id, lines, all, from, to, wide = false, paint }: Span & { id?: string, lines: Line[], all: Job[], wide?: boolean, paint?: Map<string, string> }) {
  const { world, lost, kept } = usePage()
  const cut = id ? kept.stretch(id) : null
  const axis = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(300)
  // Measured before it is drawn, and anew once a change of width has settled
  useLayoutEffect(() => {
    const one = axis.current
    if (!one) return
    const measure = () => { const { width } = one.getBoundingClientRect(); if (width > 0) setRoom(Math.max(120, width)) }
    measure()
    let timer: ReturnType<typeof setTimeout> | undefined
    const watch = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(measure, 250) })
    watch.observe(one)
    return () => { clearTimeout(timer); watch.disconnect() }
  }, [])
  const live = to >= world.now - 1000
  // Moves by steps, so what is read is not written anew each second
  const end = live ? Math.ceil(to / 30e3) * 30e3 : to
  const at = (ms: number) => (Math.min(Math.max(ms, from), end) - from) / (end - from) * 100
  const step = (TICKS.find(minutes => minutes * MIN / (end - from) * room > 66) ?? 480) * MIN
  const ticks: number[] = []
  for (let ms = Math.ceil((from + MOSCOW) / step) * step - MOSCOW; ms < end; ms += step) if (at(ms) / 100 * room > (dayOf(from) === dayOf(end - 1) ? 64 : 100) && at(ms) / 100 * room < room - 64) ticks.push(ms)
  const grid = wide ? 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-4' : 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]'
  // A day's pods tell their money too, each figure on its column
  const money = lines.some(one => one.cost)
  // What the width cannot show: pauses under a pixel and a half are joined, and the block is the lower for them
  const least = 1.5 * (end - from) / room
  const joined = lines.some(one => { const busy = world.spansOf(one.jobs, { from, to: end }); return busy.some((its, at) => at > 0 && its.from - busy[at - 1].to < least && its.from - busy[at - 1].to > 1000) })
  const broken = new Set(paint ? [] : brokenOf(all, world.lately.jobs))
  // The stretches of a line where another task comes to the fore, parted there
  const painted = (jobs: Job[]): Segment[] => {
    const tasks = [...by(jobs, one => world.rootOf(nameOf(one)))].map(([name, its]) => ({ fill: paint!.get(name) ?? REST, spans: world.spansOf(its, { from, to: end }) }))
    const order = [...new Set([...paint!.values(), REST])]
    tasks.sort((a, b) => order.indexOf(a.fill) - order.indexOf(b.fill))
    const edges = [...new Set(tasks.flatMap(one => one.spans.flatMap(span => [span.from, span.to])))].sort((a, b) => a - b)
    const segments: Segment[] = []
    edges.slice(1).forEach((to, at) => {
      const from = edges[at]
      const fill = tasks.find(one => one.spans.some(span => span.from <= from && span.to >= to))?.fill
      const last = lastOf(segments)
      if (last && from - last.to < least && (!fill || fill === last.fill || to - from < least)) { if (fill) last.to = to } else if (fill) segments.push({ from, to, kind: 'busy', fill })
    })
    return segments
  }
  const bars = wide ? 'col-span-2' : 'col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-1'
  return (
    <div className="flex flex-col gap-1">
      <div className={grid} aria-hidden>
        {money ? <span className="col-span-2 flex justify-end gap-3 text-muted-foreground sm:col-span-1 sm:col-start-3 sm:row-start-1">{['Считал', 'Простой', 'Стоил'].map((one, at) => <span key={one} className={`text-right ${WIDTHS[at]}`}>{one}</span>)}</span>
          : !wide && <span className={`hidden sm:col-start-3 sm:row-start-1 sm:block ${paint ? 'w-14' : 'w-20'}`} />}
        <div ref={axis} className={`relative h-5 text-2xs/5 tabular-nums text-muted-foreground ${bars}`}>
          <span className="absolute left-0">{dayOf(from) === dayOf(end - 1) ? '' : 'вчера '}{hhmm(from)}</span>
          {ticks.map(ms => <span key={ms} className="absolute -translate-x-1/2" style={{ left: `${at(ms)}%` }}>{hhmm(ms)}</span>)}
          <span className="absolute right-0">{live ? 'сейчас' : dayOf(end) !== dayOf(from) && hhmm(end) === '00:00' ? '24:00' : hhmm(end)}</span>
        </div>
      </div>
      {lines.map(({ name, lives, jobs, others = [], words, idle, cost, head, whole = false, bare = false, note }) => {
        const busy = world.spansOf(jobs, { from, to: end })
        const going = lost ? [] : jobs.filter(world.isGoing)
        const start = Math.max(from, Math.min(end - (end - from) / 80, ...going.map(one => one.from)))
        // A pause under a pixel and a half of this width is not cut out
        const blocks: Segment[] = []
        for (const one of busy) { const last = lastOf(blocks); if (last && one.from - last.to < least) last.to = one.to; else blocks.push({ ...one, kind: 'busy' }) }
        for (const one of blocks) one.share = lengthOf(world.spansOf(jobs, one)) / (one.to - one.from)
        const lit: Segment[] = paint ? painted(jobs) : !going.length ? blocks : [...blocks.filter(one => one.from < start).map(one => ({ ...one, to: Math.min(one.to, start) })), { from: start, to: end, kind: 'now' }]
        // The rest of the time it stood
        const rest = bare ? [] : world.spansOf(lives, { from, to: end }).flatMap(life => {
          const inside = lit.filter(one => one.to > life.from && one.from < life.to)
          return [life.from, ...inside.map(one => one.to)].map((begins, index): Segment => ({ from: begins, to: inside[index]?.from ?? life.to, kind: 'idle' })).filter(one => one.to - one.from > 1000)
        })
        const segments = [...lit, ...rest].sort((a, b) => a.from - b.from)
        const told = busy.length ? `считал ${long(lengthOf(busy))}, с ${hhmm(busy[0].from)} ${going.length ? 'по сейчас' : `до ${hhmm(lastOf(busy)!.to)}`}` : 'не считал'
        return (
          <Fragment key={name}>
            {head && <p className="break-words pt-2 text-muted-foreground">{head}</p>}
            <div className={grid}>
              <span className={`min-w-0 break-words ${money || paint ? '' : 'text-muted-foreground'}`}>{name}{note && `, ${note}`}</span>
              <span className={`flex justify-end gap-3 tabular-nums ${wide ? '' : 'sm:col-start-3'}`}><span className={money ? `text-right text-muted-foreground ${WIDTHS[0]}` : wide ? '' : paint ? 'text-right sm:w-14' : 'text-right sm:w-20'}>{words}</span>{money && <><span className={`text-right font-medium ${WIDTHS[1]}`}>{idle}</span><span className={`text-right text-muted-foreground ${WIDTHS[2]}`}>{cost}</span></>}</span>
              <Track failures={jobs.filter(one => broken.has(one)).map(one => one.to!).sort((a, b) => a - b)} picked={cut && cut.machine === (jobs[0]?.machine ?? null) && cut.thread === (wide && !whole ? name : null) ? cut.from : null} onPick={id ? one => kept.cut(id, { machine: jobs[0].machine, thread: wide && !whole ? name : null, from: one.from, to: one.kind === 'now' ? null : one.to }) : undefined} all={all} segments={segments} lives={lives} jobs={jobs} others={others} name={name} told={told} from={from} to={end} high={paint ? 16 : undefined} className={bars} />
            </div>
          </Fragment>
        )
      })}
      <ChartLegendContent aria-hidden className="flex-wrap justify-start gap-y-1 text-muted-foreground">
        {!paint && <ChartLegendItem mark="bg-busy">считал</ChartLegendItem>}
        {joined && !paint && <ChartLegendItem mark="mt-1 h-1 rounded-full bg-busy">считал с паузами</ChartLegendItem>}
        {paint && <span className="flex items-center gap-1.5"><span className="flex gap-0.5">{[...paint.values()].map(one => <svg key={one} aria-hidden className="size-2"><rect width="8" height="8" rx="2" className={one} /></svg>)}</span>{paint.size > 1 ? 'цвета задач, как в списке ниже' : 'цвет задачи, как в списке ниже'}</span>}
        {lines.some(one => one.lives.length) && <ChartLegendItem mark="h-0.5 rounded-full bg-idle">простой: под включён, команд нет</ChartLegendItem>}
        {!lost && !paint && lines.some(one => one.jobs.some(world.isGoing)) && <ChartLegendItem mark="bg-now">считает сейчас</ChartLegendItem>}
        {lines.some(one => one.jobs.some(its => broken.has(its))) && <ChartLegendItem mark="size-1 rounded-full bg-destructive">команда с ошибкой</ChartLegendItem>}
      </ChartLegendContent>
    </div>
  )
}
