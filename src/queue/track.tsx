import { Fragment, type KeyboardEvent, type ReactNode, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { type Job, type Landed, SERVICE, type Life, type Span, type Work, briefly, brokenOf, count, dollars, hhmm, lengthOf, long, lower, nameOf, placeOf, quoted } from './facts'
import { Dot } from './dot'
import { usePage } from './live'
import { ChartTooltipContent } from './ui/chart'
import { Tooltip, TooltipTrigger } from './ui/tooltip'

// A pointer this near a block, pixels, means it: many are a line wide
const NEAR = 4
// An edit is on master a moment after its last check
const LANDING_MS = 60e3
// The height of a block, under the dot of a failure
const HIGH = 10
// `share`: how much of a block computed, where pauses too short to draw are in it
export interface Segment extends Span { kind: 'busy' | 'now' | 'idle', share?: number }

// A kind's commands in one line: what each looked at or measured, since the heading says what was done with it
const SAID: Record<string, string> = {
  'Проверка законов': 'законы', 'Проверка шейдеров': 'шейдеры', 'Проверка движения частиц': 'движение частиц', 'Проверка действия настроек': 'действие настроек', 'Проверка самих проверок': 'тесты проверок',
  'Проверка звёздных систем': 'звёздные системы', 'Проверка аккреционного диска': 'аккреционный диск', 'Проверка прерванного рендера': 'прерванный рендер', 'Проверка на случайных настройках': 'случайные настройки', 'Проверка кода': 'код',
  'Сверка формул на видеокарте': 'формулы на видеокарте', 'Сравнение движения частиц до и после правки': 'движение частиц до и после правки', 'Замер яркости': 'яркость', 'Замер скорости кадра': 'скорость кадра', 'Замер картинки': 'картинка'
}
function namesOf ({ kind, names }: Work, first: number) {
  if (names.length === 1 && names[0][0] === kind) return names[0][1] > 1 ? count(names[0][1], 'раз', 'раза', 'раз') : ''
  const told = names.slice(0, first).map(([name, n]) => `${SAID[name] ?? (/^[А-ЯЁ][а-яё]/.test(name) ? lower(name) : name)}${n > 1 ? `\u00a0×\u00a0${n}` : ''}`)
  return told.join(', ') + (names.length > first ? ` и ещё ${names.length - first}` : '')
}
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

const Line = ({ name, quiet = false, children }: { name: ReactNode, quiet?: boolean, children?: ReactNode }) => <p className={cn('flex justify-between gap-4', quiet && 'text-muted-foreground')}><span className="line-clamp-2 min-w-0">{name}</span><span className="shrink-0 tabular-nums">{children}</span></p>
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
  // Whose it was, the most first: tasks where there are several, else the helpers of the one
  const roots = new Set(its.map(one => world.rootOf(nameOf(one))))
  const whose = world.sharesOf(its, segment, one => roots.size > 1 ? world.rootOf(nameOf(one)) : nameOf(one))
  const shared = whose.length > 1
  // Under a minute beside longer ones is no line of its own
  const told = Math.max(1, Math.min(whose.length > 4 ? 3 : 4, whose.filter(([, ms]) => ms >= 60e3).length))
  const less = whose.slice(told)
  const broken = brokenOf(all, world.lately.jobs).filter(one => its.includes(one)).sort((a, b) => b.to! - a.to!)
  const works = world.worksOf(its, segment)
  const heavy = works.length > 3 && works.slice(2).reduce((sum, one) => sum + one.ms, 0) > works[1].ms
  const main = works.length > 3 ? works.slice(0, heavy ? 3 : 2) : works
  const rest = works.slice(main.length)
  // A pause alone: what ended before it while the pod stood, else what it was raised for
  const alone = !its.length && !theirs.length
  const stood = lives.find(one => one.from <= segment.from + 1000 && (one.to ?? Infinity) > segment.from)
  const there = alone && stood ? [...jobs, ...others].filter(one => one.from >= stood.from && one.from < (stood.to ?? Infinity)) : []
  const before = there.filter(one => one.to !== null && one.to <= segment.from + 1000).reduce<Job | null>((a, b) => a && a.to! > b.to! ? a : b, null)
  const first = before ? null : there.reduce<Job | null>((a, b) => a && a.from <= b.from ? a : b, null)
  const near = before ?? first
  // What those who computed here landed meanwhile; a task that computed here itself does so for its helpers' edits too. Else
  // what they landed next, with no command of theirs between, unless they only made the pod ready
  const mine = new Set(its.map(nameOf))
  const edits = landed.filter(one => one.title && one.at >= segment.from && (mine.has(nameOf(one)) || mine.has(world.rootOf(nameOf(one))))).sort((a, b) => a.at - b.at)
  const during = edits.filter(one => one.at <= segment.to + LANDING_MS)
  const next = during.length || works.every(one => one.kind === SERVICE) ? undefined : edits.find(one => mine.has(nameOf(one)))
  const edit = during.length === 1 ? during[0] : next && !all.some(one => mine.has(nameOf(one)) && one.from > segment.to && one.from < next.at) ? next : null
  const shown = (ms: number) => ms >= Math.min(30e3, lasts / 20)
  return (
    <div className="flex flex-col gap-2">
      <div>
        <Line name={<span className="font-medium tabular-nums">{placeOf(jobs[0]?.machine ?? lives[0]?.name ?? null)}, {hhmm(segment.from)}{segment.kind === 'now' ? '–сейчас' : hhmm(segment.from) === hhmm(segment.to) ? '' : `–${hhmm(segment.to)}`}</span>}><span className="font-medium">{lasts < 100e3 ? `${Math.round(lasts / 1000)}\u00a0с` : long(lasts)}</span></Line>
        {whose.length === 1 && whose[0][0] !== name && <p className="line-clamp-2 text-muted-foreground">{whose[0][0]}</p>}
      </div>
      <div className="flex flex-col gap-0.5 border-t pt-2">
        {its.length === 1 && <p className="break-words">{briefly(its[0].job)}</p>}
        {shared && whose.slice(0, whose.length - less.length).map(([one, ms]) => <Line key={one} name={one}>{long(ms)}</Line>)}
        {shared && less.length > 0 && <Line name={`Ещё ${roots.size > 1 ? count(less.length, 'задача', 'задачи', 'задач') : count(less.length, 'помощник', 'помощника', 'помощников')}`}>{long(less.reduce((sum, [, ms]) => sum + ms, 0))}</Line>}
        {!shared && its.length > 1 && main.map(one => <div key={one.kind}><Line name={one.kind}>{long(one.ms)}</Line><p className="line-clamp-2 text-muted-foreground">{namesOf(one, 2)}</p></div>)}
        {!shared && rest.length > 0 && <div><Line name={rest.length === 1 ? rest[0].kind : 'Остальное'}>{long(rest.reduce((sum, one) => sum + one.ms, 0))}</Line><p className="line-clamp-2 text-muted-foreground">{rest.length === 1 ? namesOf(rest[0], 2) : rest.map(one => lower(one.kind)).join(', ')}</p></div>}
        {shown(foreign) && <Line quiet={its.length > 0} name={its.length ? 'Другие задачи' : `Считал: ${few([...new Set(theirs.map(one => world.rootOf(nameOf(one))))])}`}>{long(foreign)}</Line>}
        {shown(waited) && <Line quiet={its.length > 0} name={cost >= 0.005 ? `Простой, ${dollars(cost)}` : 'Простой'}>{its.length || theirs.length ? long(waited) : ''}</Line>}
        {near && <p className="line-clamp-2 text-muted-foreground">{before ? 'После команды' : 'Ждал первой команды:'} {quoted(briefly(near.job))}{nameOf(near) !== name && ` ${world.rootOf(nameOf(near)) === nameOf(near) ? 'задачи' : 'помощника'} ${quoted(nameOf(near))}`}</p>}
      </div>
      {shared && <p className="border-t pt-2 text-muted-foreground">{works.slice(0, 3).map((one, at) => `${at ? lower(one.kind) : one.kind} ${long(one.ms)}`).join(', ')}{works.length > 3 && ` и ещё ${count(works.length - 3, 'вид', 'вида', 'видов')}`}</p>}
      {(during.length > 0 || edit || broken.length > 0) && (
        <div className="border-t pt-2">
          {during.length > 1 && <p>{count(during.length, 'правка', 'правки', 'правок')} за это время<span className="tabular-nums text-muted-foreground">: {during.slice(-5).map(one => hhmm(one.at)).join(', ')}{during.length > 5 && ` и ещё ${during.length - 5}`}</span></p>}
          {edit && <p className="line-clamp-2"><span className="text-muted-foreground">{during.length ? 'Правка' : 'Затем правка'} в {hhmm(edit.at)}:</span> {edit.title}</p>}
          {broken.length > 0 && <p className="flex items-baseline gap-2"><span className="-translate-y-px"><Dot tone="error" /></span><span className="line-clamp-2">{its.length === 1 ? 'Не прошла' : broken.length === 1 ? `Не прошла: ${briefly(broken[0].job)}, ${hhmm(broken[0].from)}–${hhmm(broken[0].to!)}` : `Не прошли ${broken.length}: ${broken.slice(0, 2).map(one => briefly(one.job)).join(', ')}${broken.length > 2 ? ` и ещё ${broken.length - 2}` : ''}`}</span></p>}
        </div>
      )}
      {pick && its.length > 1 && <p className="text-muted-foreground">Нажмите, чтобы увидеть {count(its.length, 'команду', 'команды', 'команд')}</p>}
    </div>
  )
}

// One line of the timeline, `failures` when those that never passed ended, in order. The pointer, a finger or the arrows choose a stretch, and it is told of
export function Track ({ failures, onPick, picked, all, landed, segments, lives, jobs, others, name, told, from, to, className }: Span & { failures: number[], onPick?: (segment: Segment) => void, picked: number | null, all: Job[], landed: Landed[], segments: Segment[], lives: Life[], jobs: Job[], others: Job[], name: string, told: string, className?: string }) {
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
      {segment && <span aria-hidden className="absolute -inset-y-0.5 -translate-x-1 rounded-sm bg-muted" style={{ left: `${at(segment.from)}%`, width: `calc(${widthOf(segment)}% + 0.5rem)` }} />}
      <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
        {segments.map(one => {
          const lit = one.kind === 'now' && !lost
          const place = { x: `${at(one.from)}%`, width: `${widthOf(one)}%` }
          const height = one.kind === 'idle' ? 2 : lit ? HIGH : Math.max(3, HIGH * (one.share ?? 1))
          const told = one === segment || (one.kind !== 'idle' && one.from === picked)
          return (
            <Fragment key={`${one.kind} ${one.from}`}>
              <rect {...place} y={14 - height} height={height} rx={one.kind === 'idle' ? 1 : 2} className={lit ? 'fill-now' : told ? 'fill-foreground' : one.kind === 'idle' ? 'fill-chart-2' : 'fill-chart-1'} />
            </Fragment>
          )
        })}
        {failures.filter((ms, index) => index === 0 || at(ms) - at(failures[index - 1]) > 0.8).map(ms => <circle key={ms} cx={`${at(ms)}%`} cy={1.75} r={1.75} className="fill-destructive" />)}
      </svg>
      {segment && (
        <Tooltip key={segment.from} open>
          <TooltipTrigger asChild><span aria-hidden className="pointer-events-none absolute inset-y-0" style={{ left: `${at(segment.from)}%`, width: `${widthOf(segment)}%` }} /></TooltipTrigger>
          <ChartTooltipContent side="bottom" className="w-88 max-w-[calc(100vw-1rem)] grid-cols-[minmax(0,1fr)]"><About pick={Boolean(onPick)} all={all} landed={landed} segment={segment} jobs={jobs} others={others} lives={lives} name={name} /></ChartTooltipContent>
        </Tooltip>
      )}
    </div>
  )
}
