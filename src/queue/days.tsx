import type { KeyboardEvent, ReactNode } from 'react'
import { ArrowDown, ChevronLeft, ChevronRight, SearchIcon, SearchX, XIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type Period, DAY, NIGHT, SEVERAL, brokenOf, by, cents, count, dayOf, dollars, findIn, hhmm, idleShare, long, longDay, placeOf, quoted, startOf } from './facts'
import { Dot } from './dot'
import { useAddress, usePage, usePeriod } from './live'
import { Broken, Commands, Panel, Stats } from './panel'
import { Figures, FoundDay, PRICE, Row, TIME, TaskRow, Wait } from './rows'
import { useSome } from './some'
import { Strips } from './strips'
import { Button } from './ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from './ui/card'
import { ChartLegendItem, ChartTooltipContent } from './ui/chart'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './ui/empty'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from './ui/input-group'
import { Tabs, TabsList, TabsTrigger } from './ui/tabs'
import { Tooltip, TooltipTrigger } from './ui/tooltip'

const HOUR = 3600e3
// How many days stand side by side, half of them on a phone, and how far a press of an arrow goes
const SHOWN = 14
const STEP = 7
const TOPS = [2, 4, 10, 20, 50, 100, 200, 500]
// The colours of a day's three greatest tasks, on its timeline and in its list
const TASKS = [['fill-task-1', 'bg-task-1'], ['fill-task-2', 'bg-task-2'], ['fill-task-3', 'bg-task-3']]

// What of each day is known without opening it
function useIndex () {
  const { world } = usePage()
  const today = world.tellDay(world.dayPeriod(world.today)!)
  return new Map([{ day: world.today, ...today }, ...world.days.map(one => ({ ...one, tasks: one.tasks.length, pods: 0 }))].map(one => [one.day, one]))
}
type Told = NonNullable<ReturnType<ReturnType<typeof useIndex>['get']>>

// The days as columns: hours of the pods and of this computer, the price over each. A press chooses the day told under them
function Chart ({ index, chosen }: { index: Map<string, Told>, chosen: string }) {
  const { world, kept } = usePage()
  const first = [...index.keys()].sort()[0]
  const back = kept.shown('days back')
  const end = startOf(world.today) - back * DAY
  const days = Array.from({ length: SHOWN }, (_, at) => dayOf(end - (SHOWN - 1 - at) * DAY))
  const most = Math.max(...days.map(day => index.get(day)?.ms ?? 0)) / HOUR
  const top = TOPS.find(one => one >= most) ?? Math.ceil(most / 500) * 500
  const go = (event: KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    const those = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')].filter(one => one.offsetParent)
    those[those.indexOf(document.activeElement as HTMLElement) + (event.key === 'ArrowRight' ? 1 : -1)]?.focus()
  }
  return (
    <div className="px-2">
      <div className="flex min-h-7 items-center justify-between gap-3 text-muted-foreground">
        <div className="flex flex-wrap gap-x-4"><ChartLegendItem mark="bg-busy">часы на подах</ChartLegendItem><ChartLegendItem mark="bg-own">на вашем компьютере</ChartLegendItem></div>
        <div className="flex">
          <Button variant="ghost" size="icon-sm" aria-label="Более ранние дни" disabled={days[0] <= first} onClick={() => kept.show('days back', back + STEP)}><ChevronLeft /></Button>
          <Button variant="ghost" size="icon-sm" aria-label="Более поздние дни" disabled={!back} onClick={() => kept.show('days back', Math.max(0, back - STEP))}><ChevronRight /></Button>
        </div>
      </div>
      <div className="relative flex h-40 pl-8" role="group" aria-label="Дни" onKeyDown={go}>
        <div aria-hidden className="absolute inset-x-0 top-6 bottom-5 text-2xs text-muted-foreground">
          {[top, top / 2, 0].map(one => <span key={one} className="absolute inset-x-0 border-t border-border/60 pt-0.5 leading-none" style={{ bottom: `${one / top * 100}%`, transform: 'translateY(1px)' }}><span className="absolute top-1">{one > 0 && `${one}\u00a0ч`}</span></span>)}
        </div>
        {days.map((day, at) => {
          const one = index.get(day)
          const pods = one ? one.ms - one.own : 0
          const date = `${Number(day.slice(8))}`
          const place = cn('group/day relative flex min-w-0 flex-1 flex-col items-center rounded-md text-2xs text-muted-foreground', at < SHOWN / 2 && 'max-sm:hidden')
          if (!one) return <span key={day} className={place}><span className="flex-1" /><span className="h-5 leading-5 opacity-60">{date}</span></span>
          const words = [pods > 0 && `на подах ${long(pods)}`, one.own > 0 && `на вашем компьютере ${long(one.own)}`, `${dollars(one.cost)}`].filter(Boolean).join(', ')
          return (
            <Tooltip key={day}>
              <TooltipTrigger asChild>
                <button type="button" aria-pressed={day === chosen} aria-label={`${world.dayTitle(day)}: ${words}`} onClick={() => kept.pick(day)}
                  className={cn(place, 'outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-foreground/10 aria-pressed:text-foreground')}>
                  <span className="h-6 text-2xs/6 whitespace-nowrap tabular-nums">{one.cost < 100 ? dollars(one.cost) : `${Math.round(one.cost)}\u00a0$`}</span>
                  <span className="flex w-4.5 flex-1 flex-col justify-end gap-0.5 *:first:rounded-t-[3px]">
                    {one.own > 0 && <span className="min-h-0.5 bg-own" style={{ height: `${one.own / HOUR / top * 100}%` }} />}
                    {pods > 0 && <span className="min-h-0.5 bg-busy" style={{ height: `${pods / HOUR / top * 100}%` }} />}
                  </span>
                  <span className="h-5 leading-5">{date}</span>
                </button>
              </TooltipTrigger>
              <ChartTooltipContent side="bottom" className="gap-0.5">
                <p className="font-medium">{world.dayTitle(day)}</p>
                {pods > 0 && <Line name="Работа всех подов">{long(pods)}</Line>}
                {one.own > 0 && <Line name="Ваш компьютер">{long(one.own)}</Line>}
                <Line name="Потрачено">{dollars(one.cost)}</Line>
                {one.cost > 0 && <Line name="Из них простой">{idleShare(one)}</Line>}
              </ChartTooltipContent>
            </Tooltip>
          )
        })}
      </div>
    </div>
  )
}
const Line = ({ name, children }: { name: string, children: ReactNode }) => <p className="flex justify-between gap-6"><span className="text-muted-foreground">{name}</span><span className="tabular-nums">{children}</span></p>

// ---- The day chosen ----

const ORDERS = ['cost', 'ms', 'last'] as const
// The heads of a day's list: a press puts it in the order of that column
function Heads ({ order, pick }: { order: typeof ORDERS[number], pick: (order: typeof ORDERS[number]) => void }) {
  const head = (of: typeof ORDERS[number], name: string, hint: string, className: string) => (
    <button type="button" aria-pressed={order === of} title={hint} onClick={() => pick(of)} className={cn('flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:text-foreground', className)}>{name}{order === of && <ArrowDown aria-hidden className="size-3" />}</button>
  )
  return <div className="flex items-center gap-3 px-2 py-1 text-muted-foreground"><span className="flex flex-1">{head('last', 'Задача', 'Сначала те, что считали последними', '')}</span>{head('ms', 'Считала', 'Сначала те, что считали дольше', cn('justify-end', TIME))}{head('cost', 'Стоила', 'Сначала самые дорогие', cn('justify-end', PRICE))}<span className="w-3.5" /></div>
}

// What the pods' waiting cost, by pod and by the task whose commands it waited for
function IdlePanel ({ id, period }: { id: string, period: Period }) {
  const { world } = usePage()
  const pods = world.podsOf(period)
  const idlers = pods.filter(one => one.idle >= 0.005 && one.after)
  const waits = [...by(idlers, one => one.after)].map(([after, those]) => ({ after, those: those.sort((a, b) => b.idle - a.idle), idle: cents(those.reduce((sum, one) => sum + cents(one.idle), 0)) })).sort((a, b) => b.idle - a.idle)
  const lines = [...waits.flatMap(({ after, those, idle }) => those.map((one, at) => ({ ...one, head: at ? '' : `Между командами ${after === SEVERAL ? SEVERAL : `задачи ${quoted(after)}`}: ${dollars(idle)}` }))), ...pods.filter(one => !idlers.includes(one)).map((one, at) => ({ ...one, head: at || !idlers.length ? '' : 'Почти без простоя' }))]
  return (
    <Panel>
      <Strips id={id} all={period.jobs} lines={lines.map(one => ({ ...one, name: placeOf(one.name), words: long(one.ms), idle: dollars(one.idle), cost: dollars(one.cost) }))} from={period.from} to={period.to} />
      <Commands id={id} all={period.jobs} whose={null} day={period.to - 1} cut />
    </Panel>
  )
}

function Whole ({ day, period }: { day: string, period: Period }) {
  const { world, kept } = usePage()
  const told = world.tellDay(period)
  const all = world.groupsOf(world.tasksOf(period)).map(group => ({ group, last: group.last, ms: world.tellTask(group, period).ms, cost: world.exactOf(group, period) }))
  const byCost = [...all].sort((a, b) => b.cost - a.cost || b.ms - a.ms)
  const order = ORDERS.find(one => one === kept.order) ?? (told.cost > 0 ? 'cost' : 'ms')
  const colours = new Map(byCost.slice(0, TASKS.length).map((one, at) => [one.group.name, TASKS[at]]))
  const { some, more } = useSome(`day ${day}`, order === 'cost' ? byCost : [...all].sort((a, b) => b[order] - a[order]), 6, ['задача', 'задачи', 'задач'])
  const places = [...world.podsOf(period).map(one => ({ name: placeOf(one.name), lives: one.lives, jobs: one.jobs, words: dollars(one.cost) })), ...world.placesOf(period.jobs, period).filter(one => one.machine === null).map(one => ({ name: placeOf(null), lives: [], jobs: one.jobs, words: dollars(0) }))]
  const lanes = useSome(`lanes ${day}`, places, 8, ['место', 'места', 'мест'])
  if (!all.length) return <p className="px-2 py-2 text-muted-foreground">{day === world.today ? 'Пока ни одной команды' : 'В этот день никто не считал'}</p>
  const [longest, dearest] = [Math.max(...all.map(one => one.ms), 1), Math.max(told.idle, told.unknown ?? 0, ...all.map(one => one.cost), 0.01)]
  // From when the first pod stood or command ran: an empty morning is no part of the picture
  const begins = Math.max(period.from, Math.min(...places.flatMap(one => [...one.lives, ...one.jobs]).map(one => one.from)))
  const [strips, idle, wrong] = [`${day} strips`, `${day} · pods`, `${day} · broken`]
  const broken = brokenOf(period.jobs, world.lately.jobs).length
  return (
    <>
      <div className="flex flex-col gap-2 px-2 pt-1 pb-3">
        <Strips id={strips} all={period.jobs} lines={lanes.some} paint={new Map([...colours].map(([name, [fill]]) => [name, fill]))} from={begins} to={period.to} />
        {lanes.more}
        <Commands id={strips} all={period.jobs} whose={null} day={period.to - 1} cut />
      </div>
      <Heads order={order} pick={kept.sort} />
      <ul className="flex flex-col divide-y divide-border/60 border-t border-border/60">
        {some.map(one => <TaskRow key={one.group.name} id={`${day} ${one.group.name}`} group={one.group} period={period} share={one.ms / longest} cost={told.cost > 0 ? one.cost / dearest : undefined} fill={colours.get(one.group.name)?.[1] ?? 'bg-task-rest'} />)}
        {more && <li className="px-2 py-1">{more}</li>}
        {told.cost > 0 && <Row id={idle} name={<span className="flex items-center gap-2 font-normal"><span className="flex w-2.5 justify-center"><Dot tone="note" /></span>Простой подов</span>} cells={<Figures ms={null} price={dollars(told.idle)} cost={told.idle / dearest} fill="bg-idle" />}>{() => <IdlePanel id={idle} period={period} />}</Row>}
        {told.unknown! >= 0.01 && <Row id={`${day} · unknown`} name={<span className="flex items-center gap-2 font-normal"><span className="flex w-2.5 justify-center"><Dot tone="quiet" /></span>Без записей</span>} cells={<Figures ms={null} price={dollars(told.unknown!)} cost={told.unknown! / dearest} fill="bg-task-rest" />}>{() => <Panel><p className="text-muted-foreground">Runpod списал эти деньги за включённые поды, но что они тогда делали, не записано.</p></Panel>}</Row>}
        {all.length > 1 && broken > 0 && <Row id={wrong} name={<span className="flex items-center gap-2 font-normal"><span className="flex w-2.5 justify-center"><Dot tone="error" /></span>Команды с ошибкой</span>} cells={<span className="tabular-nums text-foreground">{broken}<span className="sr-only"> всего</span></span>}>{() => <Panel><Broken id={wrong} all={period.jobs} day={period.to - 1} /></Panel>}</Row>}
      </ul>
    </>
  )
}

function Chosen ({ day, told: known }: { day: string, told?: Told }) {
  const { world, kept } = usePage()
  const { period, failed } = usePeriod(day)
  const night = world.dayPeriod(NIGHT)
  const told = period ? world.tellDay(period) : known
  const stats = !told ? [] : [
    ['Потрачено', dollars(told.cost)], ...told.cost > 0 ? [['Из них простой', dollars(period ? told.idle : cents(told.idle))]] : [],
    ...told.ms > told.own ? [['Работа всех подов', long(told.ms - told.own)]] : [], ...told.own > 0 ? [['Ваш компьютер', long(told.own)]] : []
  ] as [string, string][]
  return (
    <section className="flex flex-col gap-3 border-t pt-3">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2">
        <h3 className="text-sm font-medium">{day === NIGHT ? `Ночь, 22:00–${hhmm(night!.to)}` : world.dayTitle(day)}</h3>
        {night && [NIGHT, world.today].includes(day) && <Tabs value={day} onValueChange={kept.pick}><TabsList><TabsTrigger value={NIGHT}>Ночь</TabsTrigger><TabsTrigger value={world.today}>Сегодня</TabsTrigger></TabsList></Tabs>}
      </div>
      <div className="px-2"><Stats even of={stats} /></div>
      <div>{period ? <Whole key={day} day={day} period={period} /> : <Wait failed={failed} day={day} />}</div>
    </section>
  )
}

// ---- The card ----

function Found ({ find, index }: { find: string, index: Map<string, Told> }) {
  const { world } = usePage()
  const matches = findIn([{ day: world.today, tasks: [...world.tasksOf(world.dayPeriod(world.today)!).values()].map((one): [string, number] => [one.name, one.last]) }, ...world.days], find)
  const names = [...new Set(matches.flatMap(one => one.tasks.map(its => its.name)))]
  const helpers = names.filter(one => world.rootOf(one) !== one).length
  const tasks = names.length - helpers
  const { some, more } = useSome('found', matches, 5, ['день', 'дня', 'дней'])
  if (!some.length) return <Empty><EmptyHeader><EmptyMedia variant="icon"><SearchX /></EmptyMedia><EmptyTitle>Ничего не нашлось</EmptyTitle><EmptyDescription>{/[а-яё]/i.test(find) && 'Многие задачи названы по-английски: попробуйте английское слово. '}Поиск идёт по названиям задач с {longDay(startOf([...index.keys()].sort()[0]))}.</EmptyDescription></EmptyHeader></Empty>
  return (
    <>
      <p className="px-2 pb-2 text-muted-foreground">{[tasks && count(tasks, 'задача', 'задачи', 'задач'), helpers && count(helpers, 'помощник', 'помощника', 'помощников')].filter(Boolean).join(', ')} за {count(matches.length, 'день', 'дня', 'дней')}</p>
      {some.map(one => <FoundDay key={one.day} {...one} find={find} />)}
      {more && <div className="px-2 py-1">{more}</div>}
    </>
  )
}

export function Days () {
  const { kept } = usePage()
  const [found, setText] = useAddress('find')
  const text = found ?? ''
  const index = useIndex()
  const find = text.trim()
  const chosen = kept.day!
  return (
    <Card size="sm" className="gap-1 overflow-clip pb-1!">
      <CardHeader className="items-center">
        <CardTitle><h2>По дням</h2></CardTitle>
        <CardAction className="row-span-1"><InputGroup className="w-44 sm:w-56">
          <InputGroupAddon><SearchIcon /></InputGroupAddon>
          <InputGroupInput type="search" name="find" placeholder="Найти задачу" aria-label="Найти задачу" autoComplete="off" spellCheck={false} value={text} className="max-sm:text-base" onChange={event => setText(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setText('') } }} />
          {text && <InputGroupAddon align="inline-end"><InputGroupButton size="icon-xs" aria-label="Очистить" onClick={() => setText('')}><XIcon /></InputGroupButton></InputGroupAddon>}
        </InputGroup></CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 px-1">
        {find ? <div className="pt-2"><Found find={find} index={index} /></div> : <><Chart index={index} chosen={chosen} /><Chosen day={chosen} told={index.get(chosen)} /></>}
      </CardContent>
    </Card>
  )
}
