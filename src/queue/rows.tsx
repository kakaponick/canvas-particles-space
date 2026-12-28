import { type ReactNode, useEffect, useState } from 'react'
import { Check, ChevronRight, CircleX, Copy, CornerDownRight, GitMerge, Server } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type AtWork, type Group, type Machine, type Need, type Found, type Period, DAY, SEVERAL, alone, brokenOf, by, cents, count, dollars, editsOf, hhmm, long, noTask, quoted, startOf, tied } from './facts'
import { Dot, type Tone } from './dot'
import { usePage } from './live'
import { Broken, Commands, Edits, Marked, Panel, PodPanel, TaskPanel } from './panel'
import { useSome } from './some'
import { Strips } from './strips'
import { Button } from './ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible'
import { Skeleton } from './ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { Tabs, TabsList, TabsTrigger } from './ui/tabs'

// The one row of the page: a name, what is to say of it, its figures. A press opens its details under it. `id` names it for
// good, so it stays open; `inner` stands within another row's details
export function Row ({ id, name, cells, under, inner = false, helper = false, sticks = false, starts = false, open: always, children }: { id: string, name: ReactNode, cells: ReactNode, under?: ReactNode, inner?: boolean, helper?: boolean, sticks?: boolean, starts?: boolean, open?: ReactNode, children: () => ReactNode }) {
  const { kept } = usePage()
  // One that `starts` open is remembered by its shutting
  const [set, open] = starts ? ['unfolded' as const, !kept.has('unfolded', id)] : ['opened' as const, kept.has('opened', id)]
  return (
    <Collapsible asChild open={open} onOpenChange={() => kept.toggle(set, id)}>
      <li className={cn('flex flex-col', inner ? 'py-0.5' : 'px-2')}>
        <CollapsibleTrigger data-row className={cn('group grid w-full grid-cols-[minmax(0,1fr)_0.875rem] items-center gap-x-3 gap-y-1 rounded-md px-2 text-left text-xs/relaxed outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50 sm:grid-cols-[minmax(0,1fr)_auto_0.875rem]', inner ? '-mx-2 w-[calc(100%+1rem)] py-1.5' : 'py-2',
          // The row that closes them stays in sight while its details scroll, a helper's in place of its task's
          open && (inner ? sticks && 'sticky top-0 z-10 rounded-none bg-background hover:bg-muted' : !kept.within(`${id} › `) && 'sticky top-0 z-10 rounded-none bg-card hover:bg-muted'))}>
          <span className="min-w-0 break-words font-medium">{name}</span>
          <span className={cn('col-start-1 row-start-2 flex items-center gap-3 text-muted-foreground sm:col-start-2 sm:row-start-1', helper && 'pl-6 sm:pl-0')}>{cells}</span>
          <ChevronRight aria-hidden className="col-start-2 row-start-1 size-3.5 text-muted-foreground transition-transform group-hover:text-foreground group-data-[state=open]:rotate-90 sm:col-start-3" />
        </CollapsibleTrigger>
        {under}
        {always}
        <CollapsibleContent className={cn('pb-2 pt-1', !inner && 'px-2')}><Lazy>{children}</Lazy></CollapsibleContent>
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
      <TooltipTrigger asChild><Button variant={quiet ? 'ghost' : 'outline'} size={quiet ? 'sm' : 'default'} className={cn(quiet && 'text-muted-foreground')} aria-label={quiet && !copied ? `Скопировать: ${label.toLowerCase()}` : said} onClick={copy}>{copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}{said}</Button></TooltipTrigger>
      <TooltipContent>{words}</TooltipContent>
    </Tooltip>
  )
}
// What a task or a pod asks of the reader, with the message to its agent. `where`: whose chat, `apart` with the words on a line of
// their own; `short`: the buttons alone, which show their words; `name`: its title
export function Ask ({ need, name, where, apart = false, short = false, className }: { need: Need, name: string | null, where: string, apart?: boolean, short?: boolean, className?: string }) {
  const send = need.own ? need.order ?? '' : `${need.fact} ${need.order}`
  if (short) return <div className={cn('flex flex-wrap gap-2', className)}>{need.order && <CopyButton words={send} label="Скопировать сообщение" />}{name && <CopyButton words={name} label="Скопировать название чата" />}</div>
  return (
    <div className={cn('flex flex-col gap-2.5 rounded-lg border p-3 text-xs/relaxed', need.bad || need.soon ? 'border-destructive/60 bg-destructive/10' : 'bg-muted/40', className)}>
      <div className="flex flex-col gap-0.5">
        {(!need.order || need.own || need.more) && <p className={cn(need.order && 'text-muted-foreground')}>{need.order && !need.own ? need.more : need.fact}</p>}
        {need.order && <p><span className="text-muted-foreground">Напишите {where}:</span>{apart ? <span className="block">{quoted(tied(send))}</span> : <> {quoted(tied(send))}</>}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{need.order && <CopyButton words={send} label="Скопировать сообщение" />}{name && <CopyButton words={name} label="Скопировать название чата" />}</div>
    </div>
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
    <Row id={id} helper={helper && !lifted} under={need && <Ask need={need} name={name} where={helper ? 'в чат этого помощника' : 'в чат этой задачи'} short={short} className="mx-2 mb-2" />}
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

const Coming = () => <div className="flex flex-col gap-2 px-4 py-2.5">{[0, 1, 2].map(one => <Skeleton key={one} className="h-7 w-full" />)}</div>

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
  return failed ? <div className="flex items-center gap-3 px-4 py-2.5 text-xs/relaxed text-muted-foreground">День не загрузился <Button variant="outline" onClick={() => days.load(day)}>Загрузить ещё раз</Button></div> : <Coming />
}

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
  const all = several && period.landed.length > 0 && <Row id={edits} name={<span className="flex items-center gap-2"><GitMerge aria-hidden className="size-3.5 text-muted-foreground" />Все правки</span>} cells={<Told3 edits={editsOf(period.landed.length)} price="" />}>{() => <Panel><Edits id={edits} landed={period.landed} whose /></Panel>}</Row>
  return (
    <div className="flex flex-col gap-1 pb-2">
      {all && <ul className="mx-4 flex flex-col border-b pb-1 [&>li]:-mx-4">{all}</ul>}
      {(priced || idle >= 0.01) && <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pb-1">
        <p className="tabular-nums text-muted-foreground">{idle >= 0.01 && `Задачи ${dollars(cents(cost - idle))}, простой подов ${dollars(idle)}`}</p>
        {priced && <Tabs value={dearest ? 'price' : 'time'} onValueChange={() => kept.toggle('failed', 'days by price')}>
          <TabsList><TabsTrigger value="time">По времени</TabsTrigger><TabsTrigger value="price">По цене</TabsTrigger></TabsList>
        </Tabs>}
      </div>}
      {groups.length ? <ul className="flex flex-col">{some.map(one => <TaskRow key={one.name} id={`${day} ${one.name}`} group={one} period={period} />)}</ul> : <p className="px-4 py-2.5 text-xs/relaxed text-muted-foreground">Пока ни одной правки и ни одной команды</p>}
      {more && <div className="px-4">{more}</div>}
      {(pods.length > 0 || (several && broken > 0)) && (
        <ul className="mx-4 flex flex-col border-t pt-1 [&>li]:-mx-4">
          {several && broken > 0 && <Row id={wrong} name={<span className="flex items-center gap-2"><CircleX aria-hidden className="size-3.5 text-muted-foreground" />Не прошли{open < broken && <span className="font-normal text-muted-foreground">{open ? `${open} без правок после ошибки` : 'после всех были правки'}</span>}</span>} cells={<Told3 edits={count(broken, 'команда', 'команды', 'команд')} price="" />}>{() => <Panel><Broken id={wrong} all={period.jobs} landed={period.landed} day={period.to - 1} /></Panel>}</Row>}
          {pods.length > 0 && (
            <Row id={its} name={<span className="flex items-center gap-2"><Server aria-hidden className="size-3.5 text-muted-foreground" />{idle >= 0.01 ? 'Простой подов' : 'Поды'}</span>} cells={<Told3 edits={count(pods.length, 'под', 'пода', 'подов')} price={idle >= 0.01 ? dollars(idle) : ''} />}>
              {() => (
                <Panel>
                  <Strips id={its} all={period.jobs} landed={period.landed} lines={ordered.map(one => ({ ...one, words: long(one.ms), idle: dollars(one.idle), cost: dollars(one.cost) }))} from={period.from} to={period.to} />
                  {kept.stretch(its) && <Commands id={its} all={period.jobs} landed={period.landed} whose={null} day={period.to - 1} cut />}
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

export function DayRow ({ day, title, landed, cost }: { day: string, title?: ReactNode, landed: number, cost: number }) {
  const { world, kept } = usePage()
  const id = `day ${day}`
  return (
    <Collapsible open={kept.has('opened', id)} onOpenChange={() => kept.toggle('opened', id)} className="border-t first:border-t-0">
      <h3>
        <CollapsibleTrigger data-row className="group grid w-full grid-cols-[minmax(0,1fr)_0.875rem] items-center gap-x-3 gap-y-1 px-4 py-2.5 text-left text-xs/relaxed outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50 sm:grid-cols-[minmax(0,1fr)_auto_0.875rem]">
          <span className="font-medium">{title ?? world.dayTitle(day)}</span>
          <span className="col-start-1 row-start-2 flex items-center gap-3 sm:col-start-2 sm:row-start-1"><Told3 edits={editsOf(landed)} price={cost > 0 ? dollars(cost) : ''} /></span>
          <ChevronRight aria-hidden className="col-start-2 row-start-1 size-3.5 text-muted-foreground transition-transform group-data-[state=open]:rotate-90 sm:col-start-3" />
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
export function FoundDay ({ day, tasks, find }: Found & { find: string }) {
  const { world } = usePage()
  // Asked for its prices; what was found stands without them
  const { period } = usePeriod(day)
  const known = period && world.tasksOf(period)
  return (
    <section className="border-t py-2 first:border-t-0">
      <h3 className="px-4 py-1.5 text-xs/relaxed font-medium">{world.dayTitle(day)}</h3>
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
