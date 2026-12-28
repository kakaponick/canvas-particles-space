import { Fragment, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type Group, type Job, type Landed, type Machine, type Period, NOBODY, amount, brokenOf, by, count, dayOf, dollars, failed, failedOf, hhmm, lastOf, lengthOf, long, longDay, lower, mendedOf, nameOf, partsOf, placeOf, quoted } from './facts'
import { Dot } from './dot'
import { usePage } from './live'
import { Ask, CopyButton, Row, TaskRow } from './rows'
import { useSome } from './some'
import { Strips } from './strips'
import { Works } from './track'
import { Button } from './ui/button'
import { Table, TableBody, TableCell, TableRow } from './ui/table'
import { Tabs, TabsList, TabsTrigger } from './ui/tabs'

export const Panel = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-4 rounded-lg border bg-background p-3 text-xs/relaxed">{children}</div>
export function Block ({ title, side, children }: { title: string | null, side?: ReactNode, children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      {(title || side) && <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-4 gap-y-1">{title && <h4 className="font-medium">{title}</h4>}{side}</div>}
      {children}
    </section>
  )
}
export function Stats ({ of }: { of: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-[minmax(12.5rem,1.4fr)_1.4fr_1fr_1fr]">
      {of.map(([name, value]) => <div key={name} className="flex flex-col justify-between gap-0.5"><dt className="text-muted-foreground">{name}</dt><dd className="text-sm font-medium tabular-nums">{value}</dd></div>)}
    </dl>
  )
}

// The words asked for stand out of the line that holds them
export const Marked = ({ text, find }: { text: string, find: string }) => <>{partsOf(text, find).map((one, at) => one.found ? <mark key={at} className="bg-transparent font-medium text-foreground underline decoration-now underline-offset-4">{one.text}</mark> : one.text)}</>
// A thread's title, a helper's with the task that sent it unless the list is of that task
function Whose ({ name, within }: { name: string, within: string | null }) {
  const root = usePage().world.rootOf(name)
  return <>{name}{root !== name && root !== within && <span className="block">помощник задачи: {root}</span>}</>
}
// `whose` adds the task to each
export function Edits ({ id, landed, whose = false, find }: { id: string, landed: Landed[], whose?: boolean, find?: string }) {
  const { world } = usePage()
  const { some, more } = useSome(`${id} edits`, [...landed].sort((a, b) => b.at - a.at), 4, ['правка', 'правки', 'правок'])
  const { commits } = world.state
  return (
    <div className="flex flex-col gap-1">
      <ul className="flex flex-col gap-1.5">
        {some.map(one => (
          <li key={one.hash} className="grid grid-cols-[2.75rem_minmax(0,1fr)]">
            <time className="tabular-nums text-muted-foreground">{hhmm(one.at)}</time>
            <span className="break-words">
              {commits ? <a href={commits + one.hash} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">{find ? <Marked text={one.title ?? 'Правка'} find={find} /> : one.title ?? 'Правка'}</a> : one.title ?? 'Правка'}
              {whose && <span className="block text-muted-foreground"><Whose name={nameOf(one)} within={null} /></span>}
            </span>
          </li>
        ))}
      </ul>
      {more}
    </div>
  )
}

const endOf = (one: Job) => one.to === null ? 'now' : failed(one) ? 'failed' : one.code === 'killed' ? 'killed' : 'done'
// The commands an opened row ends with: all, those that never passed, a line each, or those that failed and passed
// again. The time is when each began, those at work before the rest. Each says the pod where there are several, and whose it was where that is another than `whose`. `day` is the one the list is of
export const Broken = ({ id, all, day }: { id: string, all: Job[], day: number }) => <Commands id={id} all={all} whose={null} day={day} only />
const TABS = ['all', 'broken', 'mended'] as const
function Commands ({ id, all, whose, day: first, only = false, bare = only }: { id: string, all: Job[], whose: string | null, day: number, only?: boolean, bare?: boolean }) {
  const { world, lost, kept } = usePage()
  const wrong = failedOf(all)
  const mended = mendedOf(all, world.lately.jobs)
  const broken = brokenOf(all, world.lately.jobs)
  const again = all.filter(mended)
  const asked = TABS[kept.shown(`${id} tab`)]
  const tab = only ? 'broken' : asked === 'broken' && broken.length ? asked : asked === 'mended' && again.length ? asked : 'all'
  const latest = [...tab === 'all' ? all : tab === 'broken' ? broken : again].sort((a, b) => Number(world.slow.has(b.id)) - Number(world.slow.has(a.id)) || Number(world.isGoing(b)) - Number(world.isGoing(a)) || b.from - a.from)
  // Whose each is stands once over a run of them; those that failed go by whose they are
  const named = tab === 'broken' || all.some(one => nameOf(one) !== whose)
  const listed = named && tab === 'broken' ? [...by(latest, nameOf).values()].flat() : latest
  // Neighbours of one kind, one end and one place are one line
  const lines: Job[][] = []
  for (const one of listed) {
    const last = lastOf(lines)
    if (tab !== 'broken' && last && one.to !== null && last[0].to !== null && last[0].job === one.job && last[0].machine === one.machine && last[0].thread === one.thread && endOf(last[0]) === endOf(one) && mended(last[0]) === mended(one) && dayOf(last[0].from) === dayOf(one.from)) last.push(one)
    else lines.push([one])
  }
  const { some, more } = useSome(`${id} ${tab}`, lines, 5, ['команда', 'команды', 'команд'], one => one.length)
  if (!all.length) return null
  const kinds = tab === 'mended' ? [...by(again, one => one.job)].map(([job, its]) => ({ job, n: its.length })).sort((a, b) => b.n - a.n) : []
  // The column of what became of it stands where there is something to tell
  const told = tab !== 'broken' && (wrong > 0 || all.some(one => one.code === 'killed' || one.to === null))
  const places = new Set(all.map(one => one.machine)).size > 1
  const questionOf = (whose: string) => {
    const its = listed.filter(one => nameOf(one) === whose)
    const told = its.slice(0, 5).map(one => `${quoted(one.job)} ${one.machine ? `на ${one.machine}` : 'на этом компьютере'} ${dayOf(one.from) === world.today ? '' : `${longDay(one.from)} `}в ${hhmm(one.from)}`).join(', ')
    return `${its.length > 1 ? 'Эти команды закончились' : 'Эта команда закончилась'} ошибкой: ${told}${its.length > 5 ? ` и ещё ${its.length - 5}` : ''}. Исправлено ли это?`
  }
  const lengthFor = (one: Job) => (one.to ?? world.now) - one.from
  const line = (key: string, one: Job, ms: number, times?: ReactNode, inner = false) => (
    <TableRow key={key} className="max-sm:grid max-sm:grid-cols-[2.75rem_minmax(0,1fr)_auto]">
      <TableCell className="w-11 px-0 py-1.5 tabular-nums align-top text-muted-foreground">{hhmm(one.from)}</TableCell>
      <TableCell className={cn('py-1.5 pl-0 pr-3 whitespace-normal', inner && 'pl-4 text-muted-foreground')}>
        <span className="break-words">{one.job}</span>{times}
      </TableCell>
      {places && <TableCell className="py-1.5 pl-0 pr-3 align-top text-muted-foreground max-sm:col-start-3 max-sm:row-start-2 max-sm:p-0 max-sm:pb-1.5 max-sm:text-right">{placeOf(one.machine)}</TableCell>}
      {told && (
        <TableCell className="py-1.5 pl-0 pr-3 align-top max-sm:col-start-2 max-sm:row-start-2 max-sm:p-0 max-sm:pb-1.5 max-sm:empty:hidden">
          {one.to === null && world.silentPod(one.machine) && <span className="flex items-center gap-2 whitespace-nowrap"><Dot tone="bad" />нет связи</span>}
          {world.isGoing(one) && !world.slow.has(one.id) && <span className="flex items-center gap-2 whitespace-nowrap"><Dot tone={lost ? 'off' : 'now'} />идёт</span>}
          {one.to === null && world.slow.has(one.id) && <span className="flex items-center gap-2 whitespace-nowrap"><Dot tone="warn" />идёт долго, обычно до {world.slow.get(one.id)}</span>}
          {['failed', 'killed'].includes(endOf(one)) && <span className="flex items-center gap-2 whitespace-nowrap"><Dot tone={endOf(one) === 'killed' ? 'off' : mended(one) ? 'quiet' : 'error'} />{endOf(one) === 'killed' ? 'прервано' : mended(one) ? 'повтор прошёл' : 'ошибка'}</span>}
        </TableCell>
      )}
      <TableCell className="whitespace-nowrap px-0 py-1.5 text-right align-top tabular-nums max-sm:col-start-3 max-sm:row-start-1">
        {one.to === null && world.silentPod(one.machine) ? '' : `${times ? 'всего ' : ''}${long(ms)}`}
      </TableCell>
    </TableRow>
  )
  let day = world.dayWords(dayOf(first))
  let name: string | null = null
  return (
    <Block title={bare ? null : 'Команды'} side={!only && wrong > 0 && wrong < all.length && (
      <Tabs value={tab} onValueChange={next => kept.show(`${id} tab`, TABS.indexOf(next as typeof tab))}>
        <TabsList className="max-sm:h-auto! max-sm:flex-wrap max-sm:justify-start">
          <TabsTrigger value="all">Все {amount(all.length)}</TabsTrigger>
          {broken.length > 0 && <TabsTrigger value="broken">Не прошли {broken.length}</TabsTrigger>}
          {again.length > 0 && <TabsTrigger value="mended"><span><span className="max-sm:hidden">Прошли с</span><span className="sm:hidden">С</span> повтора {amount(again.length)}</span></TabsTrigger>}
        </TabsList>
      </Tabs>
    )}>
      <div className="flex flex-col gap-1">
        {only && again.length > 0 && <p className="text-muted-foreground">Без тех, что прошли с повтора.</p>}
        {kinds.length > 1 && <p className="pb-1 text-muted-foreground">Чаще всего: {kinds.slice(0, 4).map(one => `${one.job} ${one.n}`).join(', ')}{kinds.length > 4 && ` и ещё ${count(kinds.length - 4, 'команда', 'команды', 'команд')}`}</p>}
        <Table>
          <TableBody>
            {some.map(those => {
              const [one] = those
              const key = `${id} ${lastOf(those)!.id}`
              const its = world.isGoing(one) ? day : world.dayWords(dayOf(one.from))
              // A list over midnight says where the day before begins
              const parted = its !== day
              day = its
              const owned = named && (parted || nameOf(one) !== name)
              name = nameOf(one)
              const wide = kept.has('unfolded', key)
              return (
                <Fragment key={key}>
                  {parted && <TableRow className="border-b-0"><TableCell colSpan={5} className="px-0 py-1.5 text-xs text-muted-foreground">{its}</TableCell></TableRow>}
                  {owned && <TableRow className="border-b-0"><TableCell colSpan={5} className="whitespace-normal break-words px-0 pb-0.5 pt-2.5 text-muted-foreground">
                    <span className="flex items-start justify-between gap-3"><span className="min-w-0"><Whose name={name} within={whose} /></span>{tab === 'broken' && name !== NOBODY && <span className="-my-0.5 flex shrink-0"><CopyButton quiet label="Скопировать вопрос" words={questionOf(name)} /><CopyButton quiet label="Название чата" words={name} /></span>}</span>
                  </TableCell></TableRow>}
                  {line(key, one, those.reduce((sum, its) => sum + lengthFor(its), 0), those.length > 1 && <Button variant="ghost" size="sm" className="-my-0.5 ml-1 text-muted-foreground" aria-expanded={wide} onClick={() => kept.toggle('unfolded', key)}>{count(those.length, 'раз', 'раза', 'раз')}<ChevronRight data-icon="inline-end" className={cn('transition-transform', wide && 'rotate-90')} /></Button>)}
                  {wide && those.map(its => line(`${key} ${its.id}`, its, lengthFor(its), undefined, true))}
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
        {more}
      </div>
    </Block>
  )
}

// What it was at work from and to, within the period: what is drawn fills its strip
function useWorked (jobs: Job[], period: Period) {
  const { world } = usePage()
  const spans = world.spansOf(jobs, period)
  if (!spans.length) return null
  const [from, to] = [spans[0].from, lastOf(spans)!.to]
  return jobs.some(one => one.to === null) ? { from: Math.min(from, world.now - 10 * 60e3), to: world.now } : { from, to: Math.max(to, from + 60e3) }
}

// What the time went to; `total` is what it was in all
function Kinds ({ title, jobs, period, total }: { title: string, jobs: Job[], period: Period, total: number }) {
  const works = usePage().world.worksOf(jobs, period)
  return <Block title={title}><Works of={works} wide />{works.reduce((sum, one) => sum + one.ms, 0) > 1.02 * total && <p className="text-muted-foreground">Часть команд шла одновременно, поэтому в сумме больше, чем {long(total)}.</p>}</Block>
}
const othersOf = (all: Job[], machine: string | null, its: Job[]) => { const own = new Set(its); return all.filter(one => one.machine === machine && !own.has(one)) }
export function TaskPanel ({ id, group, period }: { id: string, group: Group, period: Period }) {
  const { world } = usePage()
  const { landed, helpers } = group
  const jobs = group.jobs.filter(one => world.knownTo(one) > period.from)
  const places = world.placesOf(jobs, period)
  const worked = useWorked(jobs, period)
  // Under a row of now those at work have rows of their own
  const those = id.startsWith('now ') ? helpers.filter(one => !world.atWork.has(one.name)) : helpers
  const { some, more } = useSome(`${id} helpers`, those, 8, ['помощник', 'помощника', 'помощников'])
  const broken = helpers.length ? brokenOf(jobs, world.lately.jobs).length : 0
  const again = helpers.length ? jobs.filter(mendedOf(jobs, world.lately.jobs)).length : 0
  const now = id.startsWith('now ') && world.atWork.get(group.name)
  const waits = now ? world.queuedBehind(now) : ''
  const rented = places.some(one => one.machine !== null)
  return (
    <Panel>
      {places.length > 0
        ? <Stats of={[[[`Считала ${period.during}`, places.length > 1 ? `на ${[(n => n ? `${n}\u00a0${n === 1 ? 'поде' : 'подах'}` : '')(places.filter(one => one.machine !== null).length), places.some(one => one.machine === null) ? 'компьютере' : ''].filter(Boolean).join(' и ')}` : ''].filter(Boolean).join(' '), long(places.reduce((sum, one) => sum + one.ms, 0))], [helpers.length ? 'Стоило с помощниками' : 'Стоило', rented ? dollars(world.costOf(group, period)) : 'бесплатно'], ['Команд', amount(jobs.length)], ['Помощников', String(helpers.length)]].slice(0, helpers.length ? 4 : 3) as [string, string][]} />
        : <p className="text-muted-foreground">{period.words} ничего не считала.</p>}
      {waits && <p>{waits}</p>}
      {landed.length > 0 && <Block title="Правки в master"><Edits id={id} landed={landed} /></Block>}
      {worked && <Block title="Когда считала"><Strips all={period.jobs} lines={places.map(one => ({ name: placeOf(one.machine), lives: one.lives, jobs: one.jobs, others: othersOf(period.jobs, one.machine, one.jobs), words: long(one.ms) }))} {...worked} /></Block>}
      {jobs.length > 1 && <Kinds title="Что считала" jobs={jobs} period={period} total={places.reduce((sum, one) => sum + one.ms, 0)} />}
      {/* With helpers there is much of both: each is a row of its own */}
      {!helpers.length ? <Commands id={id} all={jobs} whose={group.name} day={period.to - 1} /> : (
        <ul className="flex flex-col divide-y border-t pt-1">
          <Row id={`${id} · commands`} inner name="Команды" cells={<span>{[amount(jobs.length), broken && `не прошли ${broken}`, again && `с повтора ${again}`].filter(Boolean).join(', ')}</span>}>{() => <Commands id={id} all={jobs} whose={group.name} day={period.to - 1} bare />}</Row>
          {those.length > 0 && (
            <Row id={`${id} · helpers`} inner name={those.length < helpers.length ? 'Помощники, которые закончили' : 'Помощники'} cells={<span>{those.length}</span>}>
              {() => (
                <div className="flex flex-col">
                  <ul className="flex flex-col divide-y">{some.map(one => <TaskRow key={one.name} id={`${id} › ${one.name}`} group={{ ...one, own: one, helpers: [] }} period={period} inner />)}</ul>
                  {more}
                </div>
              )}
            </Row>
          )}
        </ul>
      )}
    </Panel>
  )
}

export function PodPanel ({ id, pod, jobs, period }: { id: string, pod: Machine, jobs: Job[], period: Period }) {
  const { world } = usePage()
  const lives = pod.lives.map(one => ({ ...one, name: pod.name }))
  const queue = world.state.queue.filter(one => one.machine === pod.name)
  const stood = world.spansOf(lives, period)
  const busy = world.spansOf(jobs, period)
  const cost = world.priceOf(stood, lives)
  const ends = pod.state === 'silent' ? `Выключится сам не позже ${world.coming(pod.until)}` : pod.idle ? `Без новых команд выключится в ${world.coming(pod.idle.ends)}` : pod.until ? `Выключится сам не позже ${world.coming(pod.until)}` : ''
  const whose = [...by(jobs, nameOf)].map(([name, its]) => ({ name, jobs: its, lives, ms: lengthOf(world.spansOf(its, period)) })).filter(one => one.ms > 0).sort((a, b) => b.ms - a.ms)
  return (
    <Panel>
      {world.askedAt(pod).map(({ need, name }) => <Ask key={name} need={need} name={name} where={name ? <>в чат <span className="text-foreground">{name}</span></> : 'любому агенту'} />)}
      <Stats of={[[`Считал ${period.during}`, long(lengthOf(busy))], ['Стоил', dollars(cost)], ['Из них простой', dollars(Math.max(0, cost - world.priceOf(busy, lives)))], ['Команд', amount(jobs.length)]]} />
      <p className="text-muted-foreground">{[pod.card?.replace(/-(?:SXM\d+|PCIE)?-?(\d+)GB$/i, ', $1\u00a0ГБ'), ends, pod.spent === null || !pod.budget ? '' : `Эта аренда: потрачено ${dollars(pod.spent)} из разрешённых ${dollars(pod.budget)}`].filter(Boolean).join('. ')}.</p>
      {queue.length > 0 && <p>В очереди: {queue.map(one => `${lower(one.job)} задачи ${quoted(nameOf(one))}`).join('; ')}.</p>}
      {whose.length > 0 && <Block title="Чьи задачи считал"><Strips all={period.jobs} wide lines={whose.map(one => ({ ...one, others: othersOf(jobs, pod.name, one.jobs), words: long(one.ms) }))} from={Math.min(stood[0]?.from ?? Infinity, busy[0].from)} to={period.to} />{whose.reduce((sum, one) => sum + one.ms, 0) > 1.02 * lengthOf(busy) && <p className="text-muted-foreground">Задачи считали и одновременно, поэтому вместе у них больше времени, чем у пода.</p>}</Block>}
      {jobs.length > 1 && <Kinds title="Что считал" jobs={jobs} period={period} total={lengthOf(busy)} />}
      <Commands id={id} all={jobs} whose={null} day={period.to - 1} />
    </Panel>
  )
}
