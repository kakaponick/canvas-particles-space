import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { type Job, type Landed, type Life, type Span, type Work, briefly, brokenOf, by, count, dollars, hhmm, lengthOf, long, nameOf, placeOf, quoted } from './facts'
import { Dot } from './dot'
import { usePage } from './live'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

// A pointer this near a block, pixels, means it: many are a line wide
const NEAR = 4
export interface Segment extends Span { kind: 'busy' | 'now' | 'idle' }

const namesOf = ({ kind, names }: Work, first: number) => names.length === 1 && names[0][0] === kind ? count(names[0][1], 'раз', 'раза', 'раз')
  : names.slice(0, first).map(([name, n]): [string, number] => [kind === 'Проверки' ? name.replace(/^Проверка /, '') : kind === 'Замеры' ? name.replace(/^Замер /, '') : name, n]).map(([name, n]) => n > 1 ? `${name}\u00a0×\u00a0${n}` : name).join(', ') + (names.length > first ? ` и ещё ${names.length - first}` : '')
// What the time went to, kind by kind, each with the commands that ran most often
export const Works = ({ of }: { of: Work[] }) => (
  <dl className="flex flex-col gap-1.5">
    {of.map(one => (
      <div key={one.kind} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]">
        <dt>{one.kind}</dt>
        <dd className="col-start-1 min-w-0 break-words text-muted-foreground sm:col-start-2 sm:row-start-1">{namesOf(one, 3)}</dd>
        <dd className="col-start-2 row-start-1 tabular-nums sm:col-start-3">{long(one.ms)}</dd>
      </div>
    ))}
  </dl>
)

const Line = ({ name, quiet = false, children }: { name: ReactNode, quiet?: boolean, children?: ReactNode }) => <p className={cn('flex justify-between gap-4', quiet && 'text-muted-foreground')}><span className="min-w-0 truncate">{name}</span><span className="shrink-0 tabular-nums">{children}</span></p>
const few = (names: string[]) => names[0] + (names.length > 1 ? ` и ещё ${names.length - 1}` : '')

// What a stretch of a pod's time was, in a few lines whose times make its length: what it computed, what other tasks did
// there, how long it waited; then what came of it. `others`: the commands of other tasks there; `all`: those of the period,
// to tell what passed later; `landed`: its edits; `name`: whose the line is, said already
function About ({ pick, segment, jobs, others, all, landed, lives, name }: { pick: boolean, segment: Segment, jobs: Job[], others: Job[], all: Job[], landed: Landed[], lives: Life[], name: string }) {
  const { world } = usePage()
  const within = (those: Job[]) => those.filter(one => world.knownTo(one) > segment.from && one.from < segment.to)
  const [its, theirs] = [within(jobs), within(others)]
  const lasts = segment.to - segment.from
  const besides = world.spansOf([...its, ...theirs], segment)
  const waited = lasts - lengthOf(besides)
  const foreign = lengthOf(besides) - lengthOf(world.spansOf(its, segment))
  const cost = world.priceOf([segment], lives) - world.priceOf(besides, lives)
  // Who computed the most of it first
  const whose = [...by(its, nameOf)].map(([one, those]) => ({ one, ms: lengthOf(world.spansOf(those, segment)) })).sort((a, b) => b.ms - a.ms).map(({ one }) => one).filter(one => one !== name)
  const broken = brokenOf(all, world.lately.jobs).filter(one => its.includes(one)).length
  const works = world.worksOf(its, segment)
  const main = works.length > 3 ? works.slice(0, 2) : works
  const rest = works.slice(main.length)
  const before = its.length || theirs.length ? null : [...jobs, ...others].filter(one => one.to !== null && one.to <= segment.from + 1000).reduce<Job | null>((a, b) => a && a.to! > b.to! ? a : b, null)
  // What those who computed here landed meanwhile, else what they landed next, with no command of theirs between
  const mine = new Set(its.map(nameOf))
  const edits = landed.filter(one => one.title && mine.has(nameOf(one)) && one.at >= segment.from).sort((a, b) => a.at - b.at)
  const during = edits.filter(one => one.at <= segment.to)
  const next = during.length ? undefined : edits[0] as Landed | undefined
  const edit = during.length === 1 ? during[0] : next && !all.some(one => mine.has(nameOf(one)) && one.from > segment.to && one.from < next.at) ? next : null
  const shown = (ms: number) => ms >= Math.min(30e3, lasts / 20)
  return (
    <div className="flex flex-col gap-2">
      <div>
        <Line name={<span className="font-medium tabular-nums">{placeOf(jobs[0]?.machine ?? lives[0]?.name ?? null)}, {hhmm(segment.from)}{segment.kind === 'now' ? '–сейчас' : hhmm(segment.from) === hhmm(segment.to) ? '' : `–${hhmm(segment.to)}`}</span>}><span className="font-medium">{lasts < 120e3 ? `${Math.round(lasts / 1000)}\u00a0с` : long(lasts)}</span></Line>
        {whose.length > 0 && <p className="line-clamp-2 text-muted-foreground">{few(whose)}</p>}
      </div>
      <div className="flex flex-col gap-0.5 border-t pt-2">
        {its.length === 1 && <p className="break-words">{briefly(its[0].job)}</p>}
        {its.length > 1 && main.map(one => <div key={one.kind}><Line name={one.kind}>{long(one.ms)}</Line><p className="line-clamp-2 text-muted-foreground">{namesOf(one, 2)}</p></div>)}
        {rest.length > 0 && <Line name="Остальные команды">{long(rest.reduce((sum, one) => sum + one.ms, 0))}</Line>}
        {shown(foreign) && <Line quiet={its.length > 0} name={its.length ? 'Другие задачи' : `Считал: ${few([...new Set(theirs.map(one => world.rootOf(nameOf(one))))])}`}>{long(foreign)}</Line>}
        {shown(waited) && <Line quiet={its.length > 0} name={cost >= 0.005 ? `Простой, ${dollars(cost)}` : 'Простой'}>{its.length || theirs.length ? long(waited) : ''}</Line>}
        {before && <p className="line-clamp-2 text-muted-foreground">После команды {quoted(briefly(before.job))}{nameOf(before) !== name && `, ${nameOf(before)}`}</p>}
      </div>
      {(during.length > 0 || edit || broken > 0) && (
        <div className="border-t pt-2">
          {during.length > 1 && <p>{count(during.length, 'правка', 'правки', 'правок')} за это время</p>}
          {edit && <p className="line-clamp-2"><span className="text-muted-foreground">{during.length ? 'Правка' : 'Затем правка'} в {hhmm(edit.at)}:</span> {edit.title}</p>}
          {broken > 0 && <p className="flex items-center gap-2"><Dot tone="error" />{its.length === 1 ? 'Не прошла' : `Не прошли ${count(broken, 'команда', 'команды', 'команд')}`}</p>}
        </div>
      )}
      {pick && its.length > 1 && <p className="text-muted-foreground">Нажмите, чтобы увидеть {count(its.length, 'команду', 'команды', 'команд')}</p>}
    </div>
  )
}

// One line of the timeline; with `waits` its pauses are the matter, drawn as the blocks they are. The pointer, a finger or the arrows choose a stretch, and it is told of
export function Track ({ waits = false, onPick, picked, all, landed, segments, lives, jobs, others, name, told, from, to, className }: Span & { waits?: boolean, onPick?: (segment: Segment) => void, picked: number | null, all: Job[], landed: Landed[], segments: Segment[], lives: Life[], jobs: Job[], others: Job[], name: string, told: string, className?: string }) {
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
  const pick = () => { if (segment && segment.kind !== 'idle' && onPick) { onPick(segment); setChosen(null) } }
  // A finger's first tap tells, its second on the same stretch shows
  const touched = useRef<number | null>(null)
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && segment) pick()
    if (event.key === 'Escape' && segment) { event.stopPropagation(); setChosen(null) }
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || !segments.length) return
    event.preventDefault()
    const next = event.key === 'ArrowRight' ? index + 1 : (segment ? index : segments.length) - 1
    setChosen(segments[Math.min(segments.length - 1, Math.max(0, next))].from)
  }
  return (
    <div ref={box} role="group" tabIndex={0} aria-label={`${told}. Стрелки влево и вправо ведут по отрезкам`} className={cn('relative h-4 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50', onPick && segment && segment.kind !== 'idle' && 'cursor-pointer', className)}
      onPointerMove={event => point(event.clientX)} onPointerDown={event => { touched.current = event.pointerType === 'mouse' ? null : chosen; point(event.clientX) }} onClick={() => { if (touched.current === null ? matchMedia('(pointer: fine)').matches : touched.current === chosen) pick() }} onPointerLeave={event => { if (event.pointerType === 'mouse') setChosen(null) }} onBlur={() => setChosen(null)} onKeyDown={onKey}>
      <svg aria-hidden className="absolute inset-0 size-full">
        {segments.map(one => {
          const lit = one.kind === 'now' && !lost
          const drawn = one.kind === 'idle' && !waits ? { y: 7, height: 2, rx: 1 } : lit ? { y: 1, height: 14, rx: 2 } : { y: 2, height: 12, rx: 2 }
          const colour = lit ? 'fill-now' : one === segment || (one.kind !== 'idle' && one.from === picked) ? 'fill-foreground' : (one.kind === 'idle') === waits ? 'fill-foreground/70' : waits ? 'fill-muted-foreground/25' : 'fill-muted-foreground/50'
          return <rect key={`${one.kind} ${one.from}`} x={`${at(one.from)}%`} width={`${widthOf(one)}%`} {...drawn} className={colour} />
        })}
      </svg>
      {segment && (
        <Tooltip key={segment.from} open>
          <TooltipTrigger asChild><span aria-hidden className="pointer-events-none absolute inset-y-0" style={{ left: `${at(segment.from)}%`, width: `${widthOf(segment)}%` }} /></TooltipTrigger>
          <TooltipContent side="bottom"><About pick={Boolean(onPick)} all={all} landed={landed} segment={segment} jobs={jobs} others={others} lives={lives} name={name} /></TooltipContent>
        </Tooltip>
      )}
    </div>
  )
}
