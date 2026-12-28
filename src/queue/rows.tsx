import { type ReactNode, useEffect, useState } from 'react'
import { Check, ChevronRight, CircleX, Copy, CornerDownRight, GitMerge, Server } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type AtWork, type Group, type Machine, type Need, type Found, type Period, DAY, SEVERAL, alone, brokenOf, by, cents, count, dollars, editsOf, hhmm, long, noTask, quoted, startOf, tied } from './facts'
import { Dot, type Tone } from './dot'
import { usePage } from './live'
import { Broken, Commands, Edits, Marked, Panel, PodPanel, TaskPanel } from './panel'
import { useSome } from './some'
import { Strips } from './strips'
import { Alert, AlertDescription, AlertTitle } from './ui/alert'
import { Button } from './ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible'
import { Item, ItemSeparator, ItemTitle } from './ui/item'
import { Skeleton } from './ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { Tabs, TabsList, TabsTrigger } from './ui/tabs'

// The one row of the page: a name, what is to say of it, its figures. A press opens its details under it. `id` names it for
// good, so it stays open; `inner` stands within another row's details; `heads` is a heading, over rows of its own
export function Row ({ id, name, cells, under, inner = false, helper = false, heads = false, sticks = !inner, starts = false, open: always, children }: { id: string, name: ReactNode, cells: ReactNode, under?: ReactNode, inner?: boolean, helper?: boolean, heads?: boolean, sticks?: boolean, starts?: boolean, open?: ReactNode, children: () => ReactNode }) {
  const { kept } = usePage()
  // One that `starts` open is remembered by its shutting
  const [set, open] = starts ? ['unfolded' as const, !kept.has('unfolded', id)] : ['opened' as const, kept.has('opened', id)]
  const trigger = (
    <Item asChild size="xs" className={cn('grid grid-cols-[minmax(0,1fr)_0.875rem] gap-x-3 px-1.75 gap-y-1 text-left hover:bg-muted/50 aria-expanded:bg-muted sm:grid-cols-[minmax(0,1fr)_auto_0.875rem]', inner && '-mx-2 w-[calc(100%+1rem)]',
      // The row that closes them stays in sight while its details scroll, a helper's in place of its task's
      open && sticks && (inner || !kept.within(`${id} › `)) && 'sticky top-0 z-10')}>
      <CollapsibleTrigger data-row>
        <ItemTitle className="line-clamp-none w-full"><span className="min-w-0 flex-1 break-words">{name}</span></ItemTitle>
        <span className={cn('col-start-1 row-start-2 flex items-center gap-3 text-muted-foreground sm:col-start-2 sm:row-start-1', helper && 'pl-6 sm:pl-0')}>{cells}</span>
        <ChevronRight aria-hidden className="col-start-2 row-start-1 size-3.5 text-muted-foreground transition-transform group-hover/item:text-foreground group-data-[state=open]/item:rotate-90 sm:col-start-3" />
      </CollapsibleTrigger>
    </Item>
  )
  return (
    <Collapsible asChild open={open} onOpenChange={() => kept.toggle(set, id)}>
      <li className="flex flex-col">
        {heads ? <h3>{trigger}</h3> : trigger}
        {under}
        {always}
        <CollapsibleContent className="pb-2 pt-1"><Lazy>{children}</Lazy></CollapsibleContent>
      </li>
    </Collapsible>
  )
}
// Reckoned only once it is opened
const Lazy = ({ children }: { children: () => ReactNode }) => <>{children()}</>
// Figures of one kind stand on one column
const Figure = ({ children, className }: { children?: ReactNode, className?: string }) => <span className={cn('whitespace-nowrap empty:hidden sm:text-right sm:empty:block', className)}>{children}</span>

// What it does now, by a dot and in words. Without word from the server it is what was, and what it foretold is not said
function Told ({ tone: now, text: told }: { tone: Tone, text: string }) {
  const { lost } = usePage()
  const [tone, text] = lost ? ['off' as const, now === 'now' ? 'считает' : told] : [now, told]
  return <span className={cn('flex items-center gap-2 whitespace-nowrap sm:w-54', tone === 'bad' || tone === 'warn' ? 'font-medium text-destructive' : tone === 'note' ? 'font-medium text-foreground' : tone === 'now' && 'text-foreground')}><Dot tone={tone} />{text}</span>
}

// Copies words for a chat, and says so
export function CopyButton ({ words, label, quiet = false }: { words: string, label: string, quiet?: boolean }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => { if (copied) { const timer = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(timer) } }, [copied])
  const copy = () => { navigator.clipboard.writeText(words).then(() => setCopied(true), () => window.prompt('Скопируйте', words)) }
  const said = copied ? 'Скопировано' : label
  return (
    <Tooltip>
      <TooltipTrigger asChild><Button variant={quiet ? 'ghost' : 'outline'} size={quiet ? 'sm' : 'default'} aria-label={quiet && !copied ? `Скопировать: ${label.toLowerCase()}` : said} onClick={copy}>{copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}{said}</Button></TooltipTrigger>
      <TooltipContent collisionPadding={8}>{words}</TooltipContent>
    </Tooltip>
  )
}
// What a task or a pod asks of the reader, with the message to its agent. `where`: whose chat; `short`: the buttons
// alone, which show their words; `name`: its title
export function Ask ({ need, name, where, short = false, className }: { need: Need, name: string | null, where: string, short?: boolean, className?: string }) {
  const send = need.own ? need.order ?? '' : `${need.fact} ${need.order}`
  if (short) return <div className={cn('flex flex-wrap gap-2', className)}>{need.order && <CopyButton words={send} label="Скопировать сообщение" />}{name && <CopyButton words={name} label="Скопировать название чата" />}</div>
  const fact = need.order && !need.own ? need.more : need.fact
  return (
    <Alert role="group" variant={need.bad || need.soon ? 'destructive' : 'default'} className={className}>
      <AlertTitle>{fact || `Напишите ${where}`}</AlertTitle>
      {need.order && <AlertDescription>{fact && `Напишите ${where}: `}{quoted(tied(send))}</AlertDescription>}
      <div className="flex flex-wrap gap-2 py-1 text-foreground">{need.order && <CopyButton words={send} label="Скопировать сообщение" />}{name && <CopyButton words={name} label="Скопировать название чата" />}</div>
    </Alert>
  )
}

// `lifted`: out of its place under its task, which it names
export function WorkRow ({ name, task, helper: under = false, lifted = false, short = false }: { name: string, task: AtWork | null, helper?: boolean, lifted?: boolean, short?: boolean }) {
  const { world } = usePage()
  const root = world.rootOf(name)
  const helper = under || (lifted && root !== name)
  const { lately, tasksLately } = world
  const id = `now ${name}`
  const need = task?.need
  const told = need ? { tone: need.bad ? 'bad' as const : 'warn' as const, text: need.state } : task ? world.stateOf(task) : { tone: 'off' as const, text: 'ждёт помощников' }
  return (
    <Row id={id} helper={helper && !lifted} under={need && <Ask need={need} name={name} where={helper ? 'в чат этого помощника' : 'в чат этой задачи'} short={short} className={short ? 'px-2 pb-2' : 'mb-2 mt-1'} />}
      name={helper && lifted ? <span className="font-normal">{name}<span className="block truncate text-muted-foreground" title={root}>помощник задачи: {root}</span></span> : helper ? <span className="flex gap-2"><CornerDownRight aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" /><span className="min-w-0 break-words font-normal">{name}</span></span> : name}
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
    <Row id={id} name={<span className="grid grid-cols-[4rem_minmax(0,1fr)] gap-x-2">{pod.name}<span className="truncate font-normal text-muted-foreground" title={world.whoseOf(pod, jobs)}>{world.whoseOf(pod, jobs)}</span></span>} cells={<><Told {...world.tellPod(pod, jobs)} /><Figure className="ml-auto tabular-nums sm:w-20">{pod.state === 'raising' ? '' : `${dollars(pod.rate)}/ч`}</Figure></>}>
      {() => <PodPanel id={id} pod={pod} jobs={jobs} period={world.lately} />}
    </Row>
  )
}

const Told3 = ({ edits, price, time }: { edits: ReactNode, price: ReactNode, time?: ReactNode }) => <><Figure className="tabular-nums sm:w-20">{edits}</Figure><Figure className="tabular-nums sm:w-16">{price}</Figure><Figure className="ml-auto tabular-nums sm:w-16">{time}</Figure></>
// A task of a day: what it brought, what it cost, and when it ended there
export function TaskRow ({ id, group, period, inner, open }: { id: string, group: Group, period: Period, inner?: boolean, open?: ReactNode }) {
  const { world } = usePage()
  const going = period.to === world.now && [group, ...group.helpers].some(one => world.atWork.has(one.name))
  return (
    <Row id={id} inner={inner} sticks={inner} name={<span className="font-normal">{group.name}</span>} open={open} cells={<Told3 edits={going && !group.landed.length ? '' : editsOf(group.landed.length)} price={world.priceOfTask(group, period)} time={going ? 'в работе' : group.last >= period.to && period.to !== world.now ? `до ${hhmm(period.to).replace('00:00', '24:00')}` : `до ${hhmm(group.last)}`} />}>
      {() => <TaskPanel id={id} group={group} period={period} />}
    </Row>
  )
}

const Coming = () => <div className="flex flex-col gap-2 px-2 py-2">{[0, 1, 2].map(one => <Skeleton key={one} className="h-7 w-full" />)}</div>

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
  return failed ? <div className="flex items-center gap-3 px-2 py-2 text-muted-foreground">День не загрузился <Button variant="outline" onClick={() => days.load(day)}>Загрузить ещё раз</Button></div> : <Coming />
}

const Parted = () => <ItemSeparator className="mx-2 data-horizontal:w-auto" />

function DayTasks ({ day }: { day: string }) {
  const { world } = usePage()
  const { period, failed } = usePeriod(day)
  const { kept } = usePage()
  const isGoing = (group: Group) => period!.to === world.now && [group, ...group.helpers].some(one => world.atWork.has(one.name))
  const latest = period ? world.groupsOf(world.tasksOf(period)).sort((a, b) => Number(isGoing(b)) - Number(isGoing(a)) || b.last - a.last) : []
  // What a day that is over cost is looked for by its price
  const priced = period && latest.filter(one => world.costOf(one, period) > 0).length > 1
  const dearest = Boolean(priced) && kept.has('failed', 'days by price')
  const groups = dearest ? [...latest].sort((a, b) => world.exactOf(b, period!) - world.exactOf(a, period!)) : latest
  const { some, more } = useSome(`day ${day}`, groups, 8, ['задача', 'задачи', 'задач'])
  if (!period) return <Wait failed={failed} day={day} />
  const pods = world.podsOf(period)
  const several = groups.length > 1
  const idlers = pods.filter(one => one.idle >= 0.005 && one.after)
  const waits = [...by(idlers, one => one.after)].map(([after, those]) => ({ after, those: those.sort((a, b) => b.idle - a.idle), idle: cents(those.reduce((sum, one) => sum + cents(one.idle), 0)) })).sort((a, b) => b.idle - a.idle)
  const ordered = [...waits.flatMap(({ after, those, idle }) => those.map((one, at) => ({ ...one, head: at ? '' : `Ждали команд ${after === SEVERAL ? SEVERAL : `задачи ${quoted(after)}`}: ${dollars(idle)}` }))), ...pods.filter(one => !idlers.includes(one)).map((one, at) => ({ ...one, head: at || !idlers.length ? '' : 'Почти не ждали' }))]
  // What the tasks did not take the pods waited, so the day's figures make its sum
  const cost = cents(pods.reduce((sum, one) => sum + one.cost, 0))
  const idle = cents(cost - groups.reduce((sum, one) => sum + world.costOf(one, period), 0))
  const [edits, its, wrong] = [`${day} · edits`, `${day} · pods`, `${day} · broken`]
  const failures = brokenOf(period.jobs, world.lately.jobs)
  const broken = failures.length
  const open = failures.filter(one => !world.editAfter(one, period.landed)).length
  const all = several && period.landed.length > 0 && <Row id={edits} name={<span className="flex items-center gap-2"><GitMerge aria-hidden className="size-3.5 text-muted-foreground" />Все правки</span>} cells={null}>{() => <Panel><Edits id={edits} landed={period.landed} whose /></Panel>}</Row>
  return (
    <div className="flex flex-col">
      {all && <><ul className="flex flex-col">{all}</ul><Parted /></>}
      {(priced || idle >= 0.01) && <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2 pb-1">
        <p className="tabular-nums text-muted-foreground">{idle >= 0.01 && `Задачи ${dollars(cents(cost - idle))}, простой подов ${dollars(idle)}`}</p>
        {priced && <Tabs value={dearest ? 'price' : 'time'} onValueChange={() => kept.toggle('failed', 'days by price')}>
          <TabsList><TabsTrigger value="time">По времени</TabsTrigger><TabsTrigger value="price">По цене</TabsTrigger></TabsList>
        </Tabs>}
      </div>}
      {groups.length ? <ul className="flex flex-col">{some.map(one => <TaskRow key={one.name} id={`${day} ${one.name}`} group={one} period={period} />)}</ul> : <p className="px-2 py-2 text-muted-foreground">Пока ни одной правки и ни одной команды</p>}
      {more && <div className="px-2 py-1">{more}</div>}
      {(pods.length > 0 || (several && broken > 0)) && (
        <><Parted /><ul className="flex flex-col">
          {several && broken > 0 && <Row id={wrong} name={<span className="flex items-center gap-2"><CircleX aria-hidden className="size-3.5 text-muted-foreground" />Не прошли{open < broken && <span className="font-normal text-muted-foreground">{open ? `${open} без правок после ошибки` : 'после всех были правки'}</span>}</span>} cells={<Told3 edits={count(broken, 'команда', 'команды', 'команд')} price="" />}>{() => <Panel><Broken id={wrong} all={period.jobs} landed={period.landed} day={period.to - 1} /></Panel>}</Row>}
          {pods.length > 0 && (
            <Row id={its} name={<span className="flex items-center gap-2"><Server aria-hidden className="size-3.5 text-muted-foreground" />{idle >= 0.01 ? 'Простой подов' : 'Поды'}</span>} cells={<Told3 edits={count(pods.length, 'под', 'пода', 'подов')} price={idle >= 0.01 ? dollars(idle) : ''} />}>
              {() => (
                <Panel>
                  <Strips id={its} all={period.jobs} landed={period.landed} lines={ordered.map(one => ({ ...one, words: long(one.ms), idle: dollars(one.idle), cost: dollars(one.cost) }))} from={period.from} to={period.to} />
                  {kept.stretch(its) && <Commands id={its} all={period.jobs} landed={period.landed} whose={null} day={period.to - 1} cut />}
                  {pods.some(one => one.lives.some(life => life.reckoned)) && <p className="text-muted-foreground">Когда первые поды включались, не записано: их цена посчитана по времени команд.</p>}
                </Panel>
              )}
            </Row>
          )}
        </ul></>
      )}
    </div>
  )
}

export function DayRow ({ day, title, landed, cost }: { day: string, title?: ReactNode, landed: number, cost: number }) {
  const { world } = usePage()
  return <Row id={`day ${day}`} heads sticks={false} name={title ?? world.dayTitle(day)} cells={<Told3 edits={editsOf(landed)} price={cost > 0 ? dollars(cost) : ''} />}>{() => <DayTasks day={day} />}</Row>
}

// ---- What is found ----

function FoundPanel ({ id, day, name }: { id: string, day: string, name: string }) {
  const { world } = usePage()
  const { period, failed } = usePeriod(day)
  if (!period) return <Wait failed={failed} day={day} />
  const tasks = world.tasksOf(period)
  return <TaskPanel id={id} period={period} group={world.groupsOf(tasks).find(one => one.name === name) ?? alone(tasks.get(name) ?? noTask(name))} />
}
export function FoundDay ({ day, tasks, find }: Found & { find: string }) {
  const { world } = usePage()
  // Asked for its prices; what was found stands without them
  const { period } = usePeriod(day)
  const known = period && world.tasksOf(period)
  return (
    <section className="pb-2">
      <h3 className="px-2 py-2 font-medium">{world.dayTitle(day)}</h3>
      <ul className="flex flex-col">
        {tasks.map(({ name, at, edits, landed }) => {
          // Its own name, apart from the same row of the day
          const id = `found ${day} ${name}`
          const root = world.rootOf(name)
          const group = known && (world.groupsOf(known).find(one => one.name === name) ?? alone(known.get(name) ?? noTask(name)))
          return (
            <Row key={id} id={id} name={<span className="font-normal"><Marked text={name} find={find} />{root !== name && <span className="block text-muted-foreground">помощник задачи: {root}</span>}</span>} cells={<Told3 edits={editsOf(landed.length)} price={group ? world.priceOfTask(group, period) : ''} time={day === world.today && world.atWork.has(name) ? 'в работе' : (group?.last ?? at) >= startOf(day) + DAY ? 'до 24:00' : `до ${hhmm(group?.last || at)}`} />}
              open={edits.length > 0 && <div className="px-2 pb-2 text-muted-foreground"><Edits id={id} landed={edits} find={find} /></div>}>
              {() => <FoundPanel id={id} day={day} name={name} />}
            </Row>
          )
        })}
      </ul>
    </section>
  )
}
