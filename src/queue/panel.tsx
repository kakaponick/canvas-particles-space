import { Fragment, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { type Group, type Job, type Landed, type Machine, type Period, by, cents, count, dayOf, dollars, failed, failedOf, hhmm, lastOf, lengthOf, long, nameOf, placeOf } from './facts'
import { Dot } from './dot'
import { usePage } from './live'
import { TaskRow } from './rows'
import { useSome } from './some'
import { Strips } from './strips'
import { Button } from './ui/button'
import { Table, TableBody, TableCell, TableRow } from './ui/table'
import { Tabs, TabsList, TabsTrigger } from './ui/tabs'

export const Panel = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-5 rounded-lg border bg-background p-4">{children}</div>
export function Block ({ title, side, children }: { title: string, side?: ReactNode, children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex min-h-8 items-center justify-between gap-4"><h4 className="text-sm font-medium">{title}</h4>{side}</div>
      {children}
    </section>
  )
}
export function Stats ({ of }: { of: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {of.map(([name, value]) => <div key={name} className="flex flex-col gap-0.5"><dt className="text-xs text-muted-foreground">{name}</dt><dd className="text-base font-semibold">{value}</dd></div>)}
    </dl>
  )
}

export function Edits ({ id, landed }: { id: string, landed: Landed[] }) {
  const { world } = usePage()
  const { some, more } = useSome(`${id} edits`, [...landed].sort((a, b) => b.at - a.at), 4, ['правка', 'правки', 'правок'])
  const { commits } = world.state
  return (
    <div className="flex flex-col gap-1">
      <ul className="flex flex-col gap-2 text-sm">
        {some.map(one => (
          <li key={one.hash} className="grid grid-cols-[3rem_minmax(0,1fr)]">
            <time className="text-muted-foreground">{hhmm(one.at)}</time>
            {commits ? <a href={commits + one.hash} target="_blank" rel="noreferrer" className="break-words underline-offset-4 hover:underline">{one.title ?? 'Правка'}</a> : <span className="break-words">{one.title ?? 'Правка'}</span>}
          </li>
        ))}
      </ul>
      {more}
    </div>
  )
}

const endOf = (one: Job) => one.to === null ? 'now' : failed(one) ? 'failed' : one.code === 'killed' ? 'killed' : 'done'
// The commands an opened row ends with: its own, or of all it stands for only those that failed. `whose` says beside a
// failed one which helper sent it
function Commands ({ id, own, all, whose }: { id: string, own: Job[], all: Job[], whose?: string }) {
  const { world, kept } = usePage()
  const wrong = failedOf(all)
  const only = kept.has('failed', id) && wrong > 0
  const latest = (only ? all.filter(failed) : own.length ? own : all).sort((a, b) => (b.to ?? Infinity) - (a.to ?? Infinity) || b.from - a.from)
  // Neighbours of one kind, one end and one place are one line
  const lines: Job[][] = []
  for (const one of latest) {
    const last = lastOf(lines)
    if (last && one.to !== null && last[0].to !== null && last[0].job === one.job && last[0].machine === one.machine && last[0].thread === one.thread && endOf(last[0]) === endOf(one) && dayOf(last[0].to) === dayOf(one.to)) last.push(one)
    else lines.push([one])
  }
  const { some, more } = useSome(`${id} ${only ? 'failed' : 'commands'}`, lines, 5)
  if (!all.length) return null
  const lengthFor = (one: Job) => (one.to ?? world.now) - one.from
  const line = (key: string, one: Job, ms: number, times?: ReactNode, inner = false) => (
    <TableRow key={key}>
      <TableCell className="w-12 px-0 py-1.5 align-top text-muted-foreground">{one.to === null ? 'идёт' : hhmm(one.to)}</TableCell>
      <TableCell className={cn('py-1.5 pl-0 pr-3', inner && 'pl-4 text-muted-foreground')}>
        <span className="break-words">{one.job}</span>{times}
        {whose && nameOf(one) !== whose && <span className="block text-xs text-muted-foreground">{nameOf(one)}</span>}
      </TableCell>
      <TableCell className="hidden py-1.5 pl-0 pr-3 align-top text-muted-foreground sm:table-cell">{placeOf(one.machine)}</TableCell>
      <TableCell className="whitespace-nowrap px-0 py-1.5 text-right align-top">
        {endOf(one) === 'failed' ? <span className="inline-flex items-center gap-2"><Dot tone="error" />ошибка</span> : endOf(one) === 'killed' ? <span className="inline-flex items-center gap-2 text-muted-foreground"><Dot tone="off" />прервана</span> : null}
        <span className="ml-3 inline-block min-w-12">{one.to === null && world.silentPod(one.machine) ? 'неизвестно' : long(ms)}</span>
      </TableCell>
    </TableRow>
  )
  let day = world.dayWords(dayOf(latest[0].to ?? world.now))
  return (
    <Block title={whose && !only && own.length && own.length < all.length ? 'Команды самой задачи' : 'Команды'} side={wrong > 0 && (
      <Tabs value={only ? 'failed' : 'all'} onValueChange={() => kept.toggle('failed', id)}>
        <TabsList className="h-8"><TabsTrigger value="all" className="px-2.5 py-1 text-xs">Все</TabsTrigger><TabsTrigger value="failed" className="px-2.5 py-1 text-xs">С ошибкой {wrong}</TabsTrigger></TabsList>
      </Tabs>
    )}>
      <div className="flex flex-col gap-1">
        <Table>
          <TableBody>
            {some.map(those => {
              const [one] = those
              const key = `${id} ${lastOf(those)!.id}`
              const its = world.dayWords(dayOf(one.to ?? world.now))
              // A list over midnight says where the day before begins
              const parted = its !== day
              day = its
              const all = kept.has('unfolded', key)
              return (
                <Fragment key={key}>
                  {parted && <TableRow><TableCell colSpan={4} className="px-0 py-1.5 text-xs text-muted-foreground">{its}</TableCell></TableRow>}
                  {line(key, one, those.reduce((sum, its) => sum + lengthFor(its), 0), those.length > 1 && <Button variant="ghost" className="ml-1 h-5 px-1.5 text-xs text-muted-foreground" aria-expanded={all} onClick={() => kept.toggle('unfolded', key)}>{count(those.length, 'раз', 'раза', 'раз')}</Button>)}
                  {all && those.map(its => line(`${key} ${its.id}`, its, lengthFor(its), undefined, true))}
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

export function TaskPanel ({ id, group, period }: { id: string, group: Group, period: Period }) {
  const { world } = usePage()
  const { landed, own, helpers } = group
  const jobs = group.jobs.filter(one => world.knownTo(one) > period.from)
  const places = world.placesOf(jobs, period)
  const worked = useWorked(jobs, period)
  // Under a row of now those at work have rows of their own
  const those = id.startsWith('now ') ? helpers.filter(one => !world.atWork.has(one.name)) : helpers
  const { some, more } = useSome(`${id} helpers`, those, 8, ['помощник', 'помощника', 'помощников'])
  const rented = places.some(one => one.machine !== null)
  return (
    <Panel>
      {places.length > 0
        ? <Stats of={[[[id.startsWith('now ') ? period.words : 'Считала', places.length > 1 ? `на ${places.length}\u00a0подах` : ''].filter(Boolean).join(' '), long(places.reduce((sum, one) => sum + one.ms, 0))], ['Стоило', rented ? dollars(cents(places.reduce((sum, one) => sum + one.price, 0))) : 'бесплатно'], ['Команд', String(jobs.length)], ['Помощников', String(helpers.length)]].slice(0, helpers.length ? 4 : 3) as [string, string][]} />
        : <p className="text-sm text-muted-foreground">{period.words} ничего не считала.</p>}
      {landed.length > 0 && <Block title="Правки в master"><Edits id={id} landed={landed} /></Block>}
      {worked && <Block title="Когда считала"><Strips lines={places.map(one => ({ name: placeOf(one.machine), lives: one.lives, jobs: one.jobs, words: long(one.ms) }))} {...worked} /></Block>}
      <Commands id={id} own={own?.jobs.filter(one => world.knownTo(one) > period.from) ?? []} all={jobs} whose={group.name} />
      {those.length > 0 && (
        <Block title={those.length < helpers.length ? 'Помощники, которые закончили' : 'Помощники'}>
          <div className="flex flex-col">
            <ul className="flex flex-col divide-y">{some.map(one => <TaskRow key={one.name} id={`${id} › ${one.name}`} group={{ ...one, own: one, helpers: [] }} period={period} inner />)}</ul>
            {more}
          </div>
        </Block>
      )}
    </Panel>
  )
}

export function PodPanel ({ id, pod, jobs, period }: { id: string, pod: Machine, jobs: Job[], period: Period }) {
  const { world } = usePage()
  const lives = pod.lives.map(one => ({ ...one, name: pod.name }))
  const stood = world.spansOf(lives, period)
  const busy = world.spansOf(jobs, period)
  const cost = world.priceOf(stood, lives)
  const ends = pod.state === 'silent' ? `Аренда кончится не позже ${world.coming(pod.until)}` : pod.idle ? `Без новых команд выключится в ${world.coming(pod.idle.ends)}` : pod.until ? `Выключится сам не позже ${world.coming(pod.until)}` : ''
  const whose = [...by(jobs, nameOf)].map(([name, its]) => ({ name, jobs: its, lives, ms: lengthOf(world.spansOf(its, period)) })).filter(one => one.ms > 0).sort((a, b) => b.ms - a.ms)
  return (
    <Panel>
      <Stats of={[[`${period.words} считал`, long(lengthOf(busy))], ['Стоил', dollars(cost)], ['Из них простой', dollars(Math.max(0, cost - world.priceOf(busy, lives)))], ['Команд', String(jobs.length)]]} />
      <p className="text-sm text-muted-foreground">{[pod.card, ends, pod.spent === null || !pod.budget ? '' : `Из разрешённых ${dollars(pod.budget)} потрачено ${dollars(pod.spent)}`].filter(Boolean).join('. ')}.</p>
      {whose.length > 0 && <Block title="Чьи задачи считал"><Strips wide lines={whose.map(one => ({ ...one, words: long(one.ms) }))} from={Math.min(stood[0]?.from ?? Infinity, busy[0].from)} to={period.to} /></Block>}
      <Commands id={id} own={jobs} all={jobs} />
    </Panel>
  )
}
