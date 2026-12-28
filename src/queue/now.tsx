import type { ReactNode } from 'react'
import { Check, MessageCircleQuestion, OctagonAlert, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type AtWork, type Machine, type Need, type Period, DAY, NIGHT, alone, cents, count, dayOf, dollars, hhmm, idleShare, noTask, placeOf, quoted, tied } from './facts'
import { Dot, type Tone } from './dot'
import { usePage } from './live'
import { Figure, Meter } from './meter'
import { PodPanel, TaskPanel } from './panel'
import { CopyButton, Row } from './rows'
import { useSome } from './some'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

// ---- The figures over all ----

// The page of the machine's queue, whose the balance is: it is known only while that one answers
const SPENDING = 'http://127.0.0.1:4788/#/spending'

// One figure: what it is, its value, what to read it beside, and the same drawn at the foot of its cell
function Cell ({ label, mark, value, unit, words, wide = false, children }: { label: string, mark?: Tone, value: string, unit?: string, words: ReactNode, wide?: boolean, children?: ReactNode }) {
  return (
    <div className={cn('flex min-w-0 flex-col bg-card px-3.5 py-3', wide && 'col-span-2')}>
      <dt className="flex items-center gap-1.5 text-muted-foreground">{mark && <Dot tone={mark} />}{label}</dt>
      <dd className="text-2xl/8 font-semibold tracking-tight whitespace-nowrap">{value}{unit && <span className="text-xs font-normal tracking-normal text-muted-foreground">{unit}</span>}</dd>
      <dd className="mb-3 text-muted-foreground">{words}</dd>
      <div className="mt-auto">{children}</div>
    </div>
  )
}

// A period hour by hour, a day with the hours to come: the pods' work, and over it their waiting
function Hours ({ period, slots }: { period: Period, slots: number }) {
  const { world } = usePage()
  const hours = world.hoursOf(period)
  const most = Math.max(...hours.map(one => one.busy + one.idle), 0.01)
  return (
    <div className="flex h-7 items-end gap-px border-b" role="img" aria-label="Расход по часам">
      {Array.from({ length: slots }, (_, at) => {
        const one = hours[at] as typeof hours[number] | undefined
        if (!one || one.busy + one.idle < 0.005) return <span key={at} className="flex-1" />
        return (
          <Tooltip key={at}>
            <TooltipTrigger asChild>
              <span className="flex h-full flex-1 flex-col justify-end hover:bg-foreground/10">
                <span className="bg-idle" style={{ height: `${one.idle / most * 100}%` }} /><span className="bg-busy" style={{ height: `${one.busy / most * 100}%` }} />
              </span>
            </TooltipTrigger>
            <TooltipContent collisionPadding={8}>{hhmm(one.from)}–{hhmm(one.to)}: {dollars(cents(one.busy + one.idle))}, из них простой {dollars(cents(one.idle))}</TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}

export function Figures ({ head }: { head: string }) {
  const { world, lost } = usePage()
  const { works, rate, idle, silent, mute, raising, card, off } = world.tellNow()
  const { balance } = world.state
  const pods = world.up.length
  const today = world.dayPeriod(world.today)!
  const before = world.days.find(one => one.day === dayOf(world.now - DAY))
  // In the morning it is the night that is asked about
  const night = world.dayPeriod(NIGHT)
  const period = night ?? today
  const spent = world.tellDay(period)
  const own = `компьютер ${card ? 'считает' : 'свободен'}`
  const fillOf = (pod: Machine) => pod.state === 'works' ? 'bg-busy' : pod.state === 'idle' ? 'bg-idle' : pod.state === 'silent' ? 'bg-destructive' : 'bg-foreground/15'
  return (
    <Card size="sm" className={cn('py-0!', lost && 'opacity-60')}>
      <h1 className="sr-only" role="status">{head}</h1>
      <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        {pods ? (
          <>
            <Cell label={lost ? 'Считали' : 'Считают сейчас'} value={String(works)} unit={` из ${count(pods, 'пода', 'подов', 'подов')}`} words={silent ? <span className="text-destructive">{silent} не {silent === 1 ? 'отвечает' : 'отвечают'}</span> : raising ? `${raising} ${raising === 1 ? 'включается' : 'включаются'}` : own}>
              <div aria-hidden className="flex gap-0.75">{world.up.map(one => <span key={one.name} className={cn('h-2 flex-1 rounded-[2px]', fillOf(one))} />)}</div>
            </Cell>
            <Cell label={lost ? 'Расход' : 'Расход сейчас'} value={rate ? dollars(rate) : '…'} unit={rate ? '/ч' : ''} words={!rate ? 'цена пока неизвестна' : idle ? `простой ${dollars(idle)}/ч` : 'сейчас без простоя'}>
              <Meter className="h-2" parts={rate ? [{ share: (rate - idle - mute) / rate, fill: 'bg-busy' }, { share: idle / rate, fill: 'bg-idle' }, { share: mute / rate, fill: 'bg-destructive' }] : []} />
            </Cell>
          </>
        ) : <Cell wide label="Сейчас" value={card ? 'Считает ваш компьютер' : 'Поды выключены'} words={card ? <>{world.jobAt(null)}<br />поды выключены, деньги не тратятся</> : <>{off || 'больше суток'}, деньги не тратятся<br />{own}</>} />}
        <Cell label={night ? 'Потрачено за ночь' : 'Потрачено сегодня'} value={dollars(spent.cost)} words={<>{night ? `с полуночи ${dollars(world.tellDay(today).cost)}` : `вчера ${dollars(before?.cost ?? 0)}`}{typeof balance === 'number' && <><br /><a href={SPENDING} target="_blank" rel="noreferrer" title="Все расходы на поды" className="rounded-sm underline decoration-foreground/25 underline-offset-4 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">баланс {dollars(cents(balance))}</a></>}</>}>{spent.cost > 0 && <Hours period={period} slots={night ? 10 : 24} />}</Cell>
        <Cell mark="note" label={night ? 'Простой за ночь' : 'Простой сегодня'} value={spent.cost > 0 ? idleShare(spent) : dollars(0)} words={[spent.cost > 0 && dollars(spent.idle), !night && before && before.cost > 0 && `вчера ${idleShare(before)}`].filter(Boolean).join(', ')}>{spent.cost > 0 && <Meter className="h-2" parts={[{ share: spent.idle / spent.cost, fill: 'bg-idle' }]} />}</Cell>
      </dl>
    </Card>
  )
}

// ---- What is asked of the reader ----

// One thing asked: what is wrong in a line, whose chat and the one fact more under it, and the one press that answers it. Red is
// for money or work being lost; the rest is told apart by its sign
function Asked ({ need, name }: { need: Need, name: string | null }) {
  const { world } = usePage()
  const chat = need.to ?? world.chatOf(name, need.send)
  const Sign = need.bad ? OctagonAlert : need.send || need.to ? TriangleAlert : MessageCircleQuestion
  const press = chat
    ? <Button asChild variant="outline"><a href={chat} {...need.to && { target: '_blank', rel: 'noreferrer' }}>{need.ask}</a></Button>
    : <CopyButton words={need.send ?? name!} label={need.send ? 'Скопировать сообщение' : 'Скопировать название чата'} />
  return (
    <li className="flex items-center gap-3 px-3.5 py-2.5 max-sm:flex-wrap max-sm:*:last:ml-7">
      <Sign aria-hidden className={cn('size-4 shrink-0 self-start mt-0.5', need.bad ? 'text-destructive' : 'text-foreground')} />
      <div className="min-w-0 flex-1 max-sm:basis-[calc(100%-1.75rem)]">
        <p className="font-medium text-balance">{tied(need.head)}</p>
        <p className="flex gap-x-3 text-muted-foreground max-sm:flex-col">{!need.to && <span className="truncate" title={name ?? undefined}>{name ?? 'Ни одна задача на нём не считала'}</span>}{need.note && <span className="shrink-0">{tied(need.note)}</span>}</p>
      </div>
      {chat && need.send ? <Tooltip><TooltipTrigger asChild>{press}</TooltipTrigger><TooltipContent collisionPadding={8} side="bottom" className="block">Откроется чат, в поле уже будет: {quoted(tied(need.send))}</TooltipContent></Tooltip> : press}
    </li>
  )
}
export function Needs () {
  const { world, lost } = usePage()
  const { some, more } = useSome('needs', world.asked, 3, ['просьба', 'просьбы', 'просьб'])
  if (!some.length) return lost ? null : <p className="flex items-center gap-2 px-3.5 text-xs text-muted-foreground"><Check aria-hidden className="-ml-0.5 size-3.5" />От вас ничего не требуется</p>
  return (
    <Card size="sm" className="gap-1 pb-1!">
      <CardHeader><CardTitle><h2>Нужны вы <span className="ml-1 font-normal text-muted-foreground tabular-nums">{world.asked.length}</span></h2></CardTitle></CardHeader>
      <ul className="flex flex-col divide-y divide-border/60">
        {some.map(one => <Asked key={`${one.name} ${one.need.pod} ${one.need.send}`} {...one} />)}
        {more && <li className="px-3.5 py-1">{more}</li>}
      </ul>
    </Card>
  )
}

// ---- The places of work ----

const STATE = 'sm:w-38'
const LOAD = 'sm:w-24'
const RATE = 'sm:w-15'
// A line: the place, the task it works for over the command that runs there; its state, how busy its last hour was, its price
function Place ({ id, place, task, job, told: { tone: now, text, more }, load, fill, rate, children }: { fill?: string, id: string, place: string, task: string, job?: string, told: { tone: Tone, text: string, more?: string }, load?: number, rate?: string, children: () => ReactNode }) {
  const { lost } = usePage()
  // Without word from the server it is what was
  const tone = lost ? 'off' : now
  return (
    <Row id={id}
      name={<span className="grid items-center gap-x-3 sm:grid-cols-[6.75rem_minmax(0,1fr)]"><span className="break-words">{place}</span><span className="min-w-0 font-normal" title={[task, job].filter(Boolean).join('\n')}><span className={job ? 'block truncate' : 'line-clamp-2'}>{task || <span className="text-muted-foreground max-sm:hidden">—</span>}</span>{job && <span className="block truncate text-muted-foreground">{job}</span>}</span></span>}
      cells={<>
        <span className={cn('flex min-w-0 gap-2 sm:whitespace-nowrap', STATE, tone === 'off' || tone === 'quiet' ? '' : 'text-foreground')}><span className="mt-1.5 flex"><Dot tone={tone} /></span><span>{text}{more && !lost && <span className="text-muted-foreground sm:block"><span className="sm:hidden">, </span>{more}</span>}</span></span>
        <Figure head="был занят за час" className={cn(LOAD, 'text-foreground')} width="sm:w-10" share={load} fill={fill}>{load !== undefined && <span className="max-sm:hidden">{Math.round(load * 100)}&nbsp;%</span>}</Figure>
        <Figure head="в час" className={cn(RATE, 'text-foreground max-sm:ml-auto')}>{rate}</Figure>
      </>}>
      {children}
    </Row>
  )
}
function PodPlace ({ pod }: { pod: Machine | null }) {
  const { world } = usePage()
  const machine = pod?.name ?? null
  const id = `pod ${machine ?? 'of this machine'}`
  const jobs = world.lately.jobs.filter(one => one.machine === machine && world.knownTo(one) > world.lately.from)
  return (
    <Place id={id} place={placeOf(machine)} task={world.whoseOf(machine, jobs)} job={world.jobAt(machine)} told={pod ? world.tellPod(pod, jobs) : world.tellCard()} fill={pod ? 'bg-busy' : 'bg-own'} load={pod && ['raising', 'silent', 'asking'].includes(pod.state) ? undefined : world.loadOf(machine)} rate={!pod ? dollars(0) : pod.state === 'raising' ? '' : dollars(pod.rate)}>
      {() => <PodPanel id={id} pod={pod} jobs={jobs} period={world.lately} />}
    </Place>
  )
}
// Who is at work with no pod under them
function LoosePlace ({ task }: { task: AtWork }) {
  const { world } = usePage()
  const { name } = task
  const id = `now ${name}`
  return (
    <Place id={id} place={task.state === 'queued' ? 'В очереди' : 'Без пода'} task={name} told={task.state === 'queued' ? world.stateOf(task) : { tone: 'quiet', text: `агент ${world.stateOf(task).text}`, more: 'пока не считает' }}>
      {() => <TaskPanel id={id} period={world.lately} group={world.groupsOf(world.tasksLately).find(one => one.name === name) ?? alone(world.tasksLately.get(name) ?? noTask(name))} />}
    </Place>
  )
}

export function Places () {
  const { world, lost } = usePage()
  const { card } = world.tellNow()
  if (!world.up.length && !card && !world.loose.length) return null
  return (
    <Card size="sm" className="gap-1 overflow-clip pb-1!">
      <CardHeader><CardTitle><h2>{lost ? 'Было в' : 'Сейчас,'} {hhmm(world.now)}</h2></CardTitle></CardHeader>
      <CardContent className="px-1">
        <div aria-hidden className="hidden items-center gap-3 px-2 pb-1 text-muted-foreground sm:flex">
          <span className="grid flex-1 grid-cols-[6.75rem_minmax(0,1fr)] gap-x-3"><span>Где</span><span>Для какой задачи</span></span>
          <span className={STATE}>Состояние</span><span className={cn(LOAD, 'flex justify-end whitespace-nowrap')}>Был занят за час</span><span className={cn(RATE, 'text-right')}>$ в час</span><span className="w-3.5" />
        </div>
        <ul className="flex flex-col divide-y divide-border/60">
          {world.up.map(one => <PodPlace key={one.name} pod={one} />)}
          <PodPlace pod={null} />
          {world.loose.map(one => <LoosePlace key={one.name} task={one} />)}
        </ul>
      </CardContent>
    </Card>
  )
}
