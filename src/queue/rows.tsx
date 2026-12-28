import { type ReactNode, useEffect, useState } from 'react'
import { Check, ChevronRight, Copy, CornerDownRight, GitMerge, Server } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type AtWork, type Group, type Machine, type Need, type Found, type Period, alone, cents, dollars, editsOf, hhmm, long, noTask } from './facts'
import { usePage } from './live'
import { Edits, Panel, PodPanel, TaskPanel } from './panel'
import { useSome } from './some'
import { Strips } from './strips'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible'
import { Skeleton } from './ui/skeleton'

// The one row of the page: a name, what is to say of it, its figures. A press opens its details under it. `id` names it for
// good, so it stays open; `inner` stands within another row's details
function Row ({ id, name, cells, under, inner = false, helper = false, open: always, children }: { id: string, name: ReactNode, cells: ReactNode, under?: ReactNode, inner?: boolean, helper?: boolean, open?: ReactNode, children: () => ReactNode }) {
  const { kept } = usePage()
  const open = kept.has('opened', id)
  return (
    <Collapsible asChild open={open} onOpenChange={() => kept.toggle('opened', id)}>
      <li className={cn('flex flex-col', inner ? 'py-0.5' : 'px-2')}>
        <CollapsibleTrigger data-row className={cn('group grid w-full grid-cols-[minmax(0,1fr)_1rem] items-center gap-x-3 gap-y-1 rounded-md px-3 text-left text-sm outline-none transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[minmax(0,1fr)_auto_1rem]', inner ? '-mx-3 w-[calc(100%+1.5rem)] py-2' : 'py-2.5')}>
          <span className="min-w-0 break-words font-medium">{name}</span>
          <span className={cn('col-start-1 row-start-2 flex items-center gap-3 text-muted-foreground sm:col-start-2 sm:row-start-1', helper && 'pl-6 sm:pl-0')}>{cells}</span>
          <ChevronRight aria-hidden className="col-start-2 row-start-1 size-4 text-muted-foreground transition-transform group-hover:text-foreground group-data-[state=open]:rotate-90 sm:col-start-3" />
        </CollapsibleTrigger>
        {under}
        {always}
        <CollapsibleContent className={cn('pb-3 pt-1', !inner && 'px-3')}><Lazy>{children}</Lazy></CollapsibleContent>
      </li>
    </Collapsible>
  )
}
// Reckoned only once it is opened
const Lazy = ({ children }: { children: () => ReactNode }) => <>{children()}</>
// Figures of one kind stand on one column
const Figure = ({ children, className }: { children?: ReactNode, className?: string }) => <span className={cn('whitespace-nowrap empty:hidden sm:text-right sm:empty:block', className)}>{children}</span>

export const Beat = () => <span aria-hidden className="relative flex size-1.5"><span className="absolute inline-flex size-full rounded-full bg-now opacity-75 motion-safe:animate-ping" /><span className="relative inline-flex size-1.5 rounded-full bg-now" /></span>
const TONES = { now: 'now', error: 'failed', bad: 'destructive', warn: 'default', quiet: 'secondary' } as const
const Told = ({ tone, text }: { tone: keyof typeof TONES, text: string }) => <span className="sm:w-48"><Badge variant={TONES[tone]}>{tone === 'now' && <Beat />}{text}</Badge></span>

// What a task asks of the reader, with the message to its agent
function Ask ({ need }: { need: Need }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => { if (copied) { const timer = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(timer) } }, [copied])
  return (
    <div className={cn('mx-3 mb-3 flex flex-col items-start justify-between gap-3 rounded-lg border p-3 text-sm sm:flex-row sm:items-center', need.bad ? 'border-destructive bg-destructive/10' : 'bg-muted/40')}>
      <p>{need.words}</p>
      <Button variant="outline" size="sm" title={need.send} onClick={() => navigator.clipboard.writeText(need.send).then(() => setCopied(true), () => window.prompt('Скопируйте сообщение', need.send))}>
        {copied ? <Check /> : <Copy />}{copied ? 'Скопировано' : need.label ?? 'Скопировать сообщение'}
      </Button>
    </div>
  )
}

export function WorkRow ({ name, task, helper = false }: { name: string, task: AtWork | null, helper?: boolean }) {
  const { world } = usePage()
  const { lately, tasksLately } = world
  const id = `now ${name}`
  const need = task?.need
  const told = need ? { tone: need.bad ? 'bad' as const : 'warn' as const, text: need.state } : task ? world.stateOf(task) : { tone: 'quiet' as const, text: 'ждёт помощников' }
  return (
    <Row id={id} helper={helper} under={need && <Ask need={need} />}
      name={helper ? <span className="flex gap-2"><CornerDownRight aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><span className="min-w-0 break-words font-normal">{name}</span></span> : name}
      cells={<><Told {...told} /><Figure className="ml-auto sm:w-20">{task && world.podOf(task)}</Figure></>}>
      {() => <TaskPanel id={id} period={lately} group={helper ? alone(tasksLately.get(name) ?? noTask(name)) : world.groupsOf(tasksLately).find(one => one.name === name) ?? alone(noTask(name))} />}
    </Row>
  )
}

export function PodRow ({ pod }: { pod: Machine }) {
  const { world } = usePage()
  const id = `pod ${pod.name}`
  const jobs = world.lately.jobs.filter(one => one.machine === pod.name && world.knownTo(one) > world.lately.from)
  return (
    <Row id={id} name={pod.name} cells={<><Told {...world.tellPod(pod, jobs)} /><Figure className="ml-auto sm:w-20">{pod.state === 'raising' ? '' : `${dollars(pod.rate)}/ч`}</Figure></>}>
      {() => <PodPanel id={id} pod={pod} jobs={jobs} period={world.lately} />}
    </Row>
  )
}

const Told3 = ({ edits, price, time }: { edits: ReactNode, price: ReactNode, time?: ReactNode }) => <><Figure className="sm:w-20">{edits}</Figure><Figure className="sm:w-16">{price}</Figure><Figure className="ml-auto sm:w-16">{time}</Figure></>
// A task of a day: what it brought, what it cost, and when it ended there
export function TaskRow ({ id, group, period, inner, open }: { id: string, group: Group, period: Period, inner?: boolean, open?: ReactNode }) {
  const { world } = usePage()
  const going = period.to === world.now && [group, ...group.helpers].some(one => world.atWork.has(one.name))
  const price = cents(world.placesOf(group.jobs, period).reduce((sum, one) => sum + one.price, 0))
  return (
    <Row id={id} inner={inner} name={<span className="font-normal">{group.name}</span>} open={open} cells={<Told3 edits={going && !group.landed.length ? '' : editsOf(group.landed.length)} price={price >= 0.005 ? dollars(price) : ''} time={going ? 'в работе' : hhmm(Math.min(group.last, period.to))} />}>
      {() => <TaskPanel id={id} group={group} period={period} />}
    </Row>
  )
}

const Coming = () => <div className="flex flex-col gap-2 px-5 py-3">{[0, 1, 2].map(one => <Skeleton key={one} className="h-8 w-full" />)}</div>

// The period of a day, whole; asks for it when it is not here yet
function usePeriod (day: string) {
  const { world, days } = usePage()
  const whole = days.whole.get(day)
  const period = world.dayPeriod(day, typeof whole === 'object' ? whole : undefined)
  const missing = !period
  useEffect(() => { if (missing) days.load(day) }, [missing, day, days])
  return { period, failed: whole === 'failed' }
}
function Wait ({ failed, day }: { failed: boolean, day: string }) {
  const { days } = usePage()
  return failed ? <div className="flex items-center gap-3 px-5 py-3 text-sm text-muted-foreground">День не загрузился <Button variant="outline" size="sm" onClick={() => days.load(day)}>Загрузить ещё раз</Button></div> : <Coming />
}

function DayTasks ({ day }: { day: string }) {
  const { world } = usePage()
  const { period, failed } = usePeriod(day)
  const groups = period ? world.groupsOf(world.tasksOf(period)) : []
  const { some, more } = useSome(`day ${day}`, groups, 8, ['задача', 'задачи', 'задач'])
  if (!period) return <Wait failed={failed} day={day} />
  const pods = world.podsOf(period)
  const [cost, idle] = [cents(pods.reduce((sum, one) => sum + one.cost, 0)), cents(pods.reduce((sum, one) => sum + one.idle, 0))]
  const [edits, its] = [`${day} · edits`, `${day} · pods`]
  return (
    <div className="flex flex-col gap-1 pb-3">
      {groups.length ? <ul className="flex flex-col">{some.map(one => <TaskRow key={one.name} id={`${day} ${one.name}`} group={one} period={period} />)}</ul> : <p className="px-5 py-3 text-sm text-muted-foreground">Пока ни одной правки и ни одной команды</p>}
      {more && <div className="px-5">{more}</div>}
      {groups.length > 1 && (
        <ul className="mx-5 flex flex-col border-t pt-1 [&>li]:-mx-5">
          {period.landed.length > 0 && <Row id={edits} name={<span className="flex items-center gap-2"><GitMerge aria-hidden className="size-4 text-muted-foreground" />Все правки</span>} cells={<Told3 edits={editsOf(period.landed.length)} price="" />}>{() => <Panel><Edits id={edits} landed={period.landed} /></Panel>}</Row>}
          {pods.length > 0 && (
            <Row id={its} name={<span className="flex items-center gap-2"><Server aria-hidden className="size-4 text-muted-foreground" />Поды</span>} cells={<><Figure>{idle >= 0.01 && `простой ${dollars(idle)}`}</Figure><Figure className="sm:w-16">{dollars(cost)}</Figure><Figure className="sm:w-16" /></>}>
              {() => (
                <Panel>
                  <Strips lines={pods.map(one => ({ ...one, words: `${long(one.ms)}, ${dollars(one.cost)}` }))} from={period.from} to={period.to} />
                  {pods.some(one => one.lives.some(life => life.reckoned)) && <p className="text-xs text-muted-foreground">Когда первые поды включались, не записано: их цена посчитана по времени команд.</p>}
                </Panel>
              )}
            </Row>
          )}
        </ul>
      )}
    </div>
  )
}

export function DayRow ({ day, landed, cost }: { day: string, landed: number, cost: number }) {
  const { world, kept } = usePage()
  const id = `day ${day}`
  return (
    <Collapsible open={kept.has('opened', id)} onOpenChange={() => kept.toggle('opened', id)} className="border-t">
      <h3>
        <CollapsibleTrigger data-row className="group grid w-full grid-cols-[minmax(0,1fr)_1rem] items-center gap-x-3 gap-y-1 px-5 py-3 text-left text-sm outline-none transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:grid-cols-[minmax(0,1fr)_auto_1rem]">
          <span className="font-semibold">{world.dayTitle(day)}</span>
          <span className="col-start-1 row-start-2 flex items-center gap-3 sm:col-start-2 sm:row-start-1"><Told3 edits={editsOf(landed)} price={cost >= 0.005 ? dollars(cost) : ''} /></span>
          <ChevronRight aria-hidden className="col-start-2 row-start-1 size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-90 sm:col-start-3" />
        </CollapsibleTrigger>
      </h3>
      <CollapsibleContent><DayTasks day={day} /></CollapsibleContent>
    </Collapsible>
  )
}

// ---- What is found ----

function FoundPanel ({ id, day, name }: { id: string, day: string, name: string }) {
  const { world } = usePage()
  const { period, failed } = usePeriod(day)
  if (!period) return <Wait failed={failed} day={day} />
  const tasks = world.tasksOf(period)
  return <TaskPanel id={id} period={period} group={world.groupsOf(tasks).find(one => one.name === name) ?? alone(tasks.get(name) ?? noTask(name))} />
}
export function FoundDay ({ day, tasks }: Found) {
  const { world } = usePage()
  return (
    <section className="border-t py-2">
      <h3 className="px-5 py-1.5 text-sm font-semibold">{world.dayTitle(day)}</h3>
      <ul className="flex flex-col">
        {tasks.map(({ name, at, edits, landed }) => {
          // Its own name, apart from the same row of the day
          const id = `found ${day} ${name}`
          return (
            <Row key={id} id={id} name={<span className="font-normal">{name}</span>} cells={<Told3 edits={editsOf(landed.length)} price="" time={hhmm(at)} />}
              open={edits.length > 0 && <div className="px-3 pb-3 text-muted-foreground"><Edits id={id} landed={edits} /></div>}>
              {() => <FoundPanel id={id} day={day} name={name} />}
            </Row>
          )
        })}
      </ul>
    </section>
  )
}
