import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { type Job, type Life, type Span, type Work, brokenOf, count, dollars, hhmm, lengthOf, long, mendedOf, nameOf, quoted } from './facts'
import { Dot } from './dot'
import { usePage } from './live'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

// A pointer this near a block, pixels, means it: many are a line wide
const NEAR = 4
export interface Segment extends Span { kind: 'busy' | 'now' | 'idle' }

// What the time went to, kind by kind, each with the commands that ran most often. `wide` has the room for three columns
export function Works ({ of, first = 3, wide = false }: { of: Work[], first?: number, wide?: boolean }) {
  const namesOf = ({ kind, names }: Work) => names.length === 1 && names[0][0] === kind ? count(names[0][1], 'раз', 'раза', 'раз')
    : names.slice(0, first).map(([name, n]) => n > 1 ? `${name}\u00a0×\u00a0${n}` : name).join(', ') + (names.length > first ? ` и ещё ${names.length - first}` : '')
  return (
    <dl className="flex flex-col gap-1.5">
      {of.map(one => (
        <div key={one.kind} className={cn('grid grid-cols-[minmax(0,1fr)_auto] gap-x-4', wide && 'sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]')}>
          <dt>{one.kind}</dt>
          <dd className={cn('col-start-1 min-w-0 break-words text-muted-foreground', wide && 'sm:col-start-2 sm:row-start-1')}>{namesOf(one)}</dd>
          <dd className={cn('col-start-2 row-start-1 tabular-nums', wide && 'sm:col-start-3')}>{long(one.ms)}</dd>
        </div>
      ))}
    </dl>
  )
}

const Line = ({ name, children }: { name: ReactNode, children?: ReactNode }) => <p className="flex justify-between gap-4"><span className="min-w-0 break-words">{name}</span><span className="shrink-0 tabular-nums">{children}</span></p>
const few = (names: string[]) => names.slice(0, 2).join(', ') + (names.length > 2 ? ` и ещё ${names.length - 2}` : '')

// What a stretch of a pod's time was: how much of it computed, what for, and what failed. `others`: the commands of other
// tasks there; `all`: those of the period, to tell what passed later; `name`: whose the line is, said already
function About ({ segment, jobs, others, all, lives, name }: { segment: Segment, jobs: Job[], others: Job[], all: Job[], lives: Life[], name: string }) {
  const { world } = usePage()
  const within = (those: Job[]) => those.filter(one => world.knownTo(one) > segment.from && one.from < segment.to)
  const [its, theirs] = [within(jobs), within(others)]
  const lasts = segment.to - segment.from
  const besides = world.spansOf([...its, ...theirs], segment)
  const waited = lasts - lengthOf(besides)
  const cost = world.priceOf([segment], lives) - world.priceOf(besides, lives)
  const price = cost >= 0.005 ? dollars(cost) : ''
  const whose = [...new Set(its.map(nameOf))].filter(one => one !== name)
  const broken = brokenOf(all, world.lately.jobs).filter(one => its.includes(one)).length
  const again = its.filter(mendedOf(all, world.lately.jobs)).length
  // Two or three kinds answer; the rest are a line
  const works = world.worksOf(its, segment)
  const main = works.filter((one, index) => index === 0 || (index < 3 && one.ms >= 60e3))
  const rest = works.slice(main.length)
  const before = its.length || theirs.length ? null : [...jobs, ...others].filter(one => one.to !== null && one.to <= segment.from + 1000).reduce<Job | null>((a, b) => a && a.to! > b.to! ? a : b, null)
  const lines = [
    its.length === 1 && <p key="job" className="break-words">{its[0].job}</p>,
    // Under half a minute between two commands is no wait to tell of
    its.length > 0 && waited > 30e3 && <p key="wait" className="text-muted-foreground">Считал {long(lengthOf(world.spansOf(its, segment)))}, простой {long(waited)}{price && ` (${price})`}</p>,
    whose.length > 0 && <p key="whose" className="break-words text-muted-foreground">{few(whose)}</p>
  ].filter(Boolean)
  return (
    <div className="flex flex-col gap-2">
      <div>
        <Line name={<span className="font-medium tabular-nums">{hhmm(segment.from)}–{segment.kind === 'now' ? 'сейчас' : hhmm(segment.to)}</span>}><span className="font-medium">{long(lasts)}</span></Line>
        {lines}
      </div>
      {its.length > 1 && <div className="flex flex-col gap-1.5 border-t pt-2"><Works of={main} first={2} />{rest.length > 0 && <Line name={<span className="text-muted-foreground">{`Ещё ${count(rest.length, 'вид', 'вида', 'видов')} команд`}</span>}>{long(rest.reduce((sum, one) => sum + one.ms, 0))}</Line>}</div>}
      {!its.length && theirs.length > 0 && <div><Line name="Считал другие задачи">{long(lengthOf(world.spansOf(theirs, segment)))}</Line><p className="break-words text-muted-foreground">{few([...new Set(theirs.map(one => world.rootOf(nameOf(one))))])}</p></div>}
      {!its.length && waited > 1000 && <div><Line name="Простой">{[theirs.length > 0 && long(waited), price].filter(Boolean).join(', ')}</Line>{before && <p className="break-words text-muted-foreground">После команды {quoted(before.job)}{nameOf(before) !== name && <span className="block">{nameOf(before)}</span>}</p>}</div>}
      {broken + again > 0 && (
        <div className={cn(its.length > 1 && 'border-t pt-2')}>
          {broken > 0 && <p className="flex items-center gap-2"><Dot tone="error" />{its.length === 1 ? 'Не прошла' : `Не прошли ${broken}`}</p>}
          {again > 0 && <p className="flex items-center gap-2 text-muted-foreground"><Dot tone="quiet" />{its.length === 1 ? 'Прошла с повтора' : `Прошли с повтора ${again}`}</p>}
        </div>
      )}
    </div>
  )
}

// One line of the timeline. The pointer, a finger or the arrows choose a stretch, and it is told of
export function Track ({ all, segments, lives, jobs, others, name, told, from, to, className }: Span & { all: Job[], segments: Segment[], lives: Life[], jobs: Job[], others: Job[], name: string, told: string, className?: string }) {
  const { lost } = usePage()
  const box = useRef<HTMLDivElement>(null)
  // By its beginning, which stays as the others grow
  const [chosen, setChosen] = useState<number | null>(null)
  const at = (ms: number) => (Math.min(Math.max(ms, from), to) - from) / (to - from) * 100
  const widthOf = (one: Span) => Math.max(0.4, at(one.to) - at(one.from))
  const point = (x: number) => {
    const { left, width } = box.current!.getBoundingClientRect()
    const near = segments.map(one => {
      const begins = left + at(one.from) / 100 * width
      const ends = begins + widthOf(one) / 100 * width
      return { one, px: Math.max(0, begins - x, x - ends), idle: one.kind === 'idle' }
      // A block goes before the line it stands on
    }).filter(({ px, idle }) => px <= (idle ? 0 : NEAR)).sort((a, b) => Number(a.idle) - Number(b.idle) || a.px - b.px)
    setChosen(near.length ? near[0].one.from : null)
  }
  const index = segments.findIndex(one => one.from === chosen)
  const segment = segments[index] as Segment | undefined
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && segment) { event.stopPropagation(); setChosen(null) }
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || !segments.length) return
    event.preventDefault()
    const next = event.key === 'ArrowRight' ? index + 1 : (segment ? index : segments.length) - 1
    setChosen(segments[Math.min(segments.length - 1, Math.max(0, next))].from)
  }
  return (
    <div ref={box} role="group" tabIndex={0} aria-label={`${told}. Стрелки влево и вправо ведут по отрезкам`} className={cn('relative h-4 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50', className)}
      onPointerMove={event => point(event.clientX)} onPointerDown={event => point(event.clientX)} onPointerLeave={event => { if (event.pointerType === 'mouse') setChosen(null) }} onBlur={() => setChosen(null)} onKeyDown={onKey}>
      <svg aria-hidden className="absolute inset-0 size-full">
        {segments.map(one => {
          const lit = one.kind === 'now' && !lost
          const drawn = one.kind === 'idle' ? { y: 7, height: 2, rx: 1 } : lit ? { y: 1, height: 14, rx: 2 } : { y: 2, height: 12, rx: 2 }
          const colour = lit ? 'fill-now' : one === segment ? 'fill-foreground' : one.kind === 'idle' ? 'fill-muted-foreground/50' : 'fill-foreground/70'
          return <rect key={`${one.kind} ${one.from}`} x={`${at(one.from)}%`} width={`${widthOf(one)}%`} {...drawn} className={colour} />
        })}
      </svg>
      {segment && (
        <Tooltip key={segment.from} open>
          <TooltipTrigger asChild><span aria-hidden className="pointer-events-none absolute inset-y-0" style={{ left: `${at(segment.from)}%`, width: `${widthOf(segment)}%` }} /></TooltipTrigger>
          <TooltipContent><About all={all} segment={segment} jobs={jobs} others={others} lives={lives} name={name} /></TooltipContent>
        </Tooltip>
      )}
    </div>
  )
}
