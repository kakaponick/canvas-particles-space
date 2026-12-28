import { Fragment, type ReactNode } from 'react'
import { ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type Group, type Job, type Landed, type Machine, type Period, NOBODY, amount, briefly, brokenOf, by, count, dayOf, dollars, failed, failedOf, hhmm, lastOf, lengthOf, long, longDay, lower, mendedOf, nameOf, partsOf, placeOf, quoted } from './facts'
import { Dot } from './dot'
import { usePage } from './live'
import { Ask, CopyButton, Row, TaskRow } from './rows'
import { useSome } from './some'
import { Strips } from './strips'
import { Works } from './track'
import { Button } from './ui/button'
import { Card, CardContent } from './ui/card'
import { Separator } from './ui/separator'
import { Table, TableBody, TableCell, TableRow } from './ui/table'
import { Tabs, TabsList, TabsTrigger } from './ui/tabs'

export const Panel = ({ children }: { children: ReactNode }) => <Card size="sm" className="overflow-clip bg-background"><CardContent className="flex flex-col gap-4">{children}</CardContent></Card>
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
export const Marked = ({ text, find }: { text: string, find: string }) => <>{partsOf(text, find).map((one, at) => one.found ? <mark key={at} className="rounded-sm bg-foreground/15 text-foreground">{one.text}</mark> : one.text)}</>
// `whose` says the task over a run of its edits, and under each the helper it is of; `of` is the task
// all are of
export function Edits ({ id, landed, whose = false, of, find }: { id: string, landed: Landed[], whose?: boolean, of?: string, find?: string }) {
  const { world } = usePage()
  const { some, more } = useSome(`${id} edits`, [...landed].sort((a, b) => b.at - a.at), 4, ['правка', 'правки', 'правок'])
  const { commits } = world.state
  return (
    <div className="flex flex-col gap-1">
      <ul className="flex flex-col gap-1.5">
        {some.map((one, at) => (
          <li key={one.hash} className="grid grid-cols-[2.75rem_minmax(0,1fr)]">
            {whose && (at === 0 || world.rootOf(nameOf(some[at - 1])) !== world.rootOf(nameOf(one))) && <span className={cn('col-span-2 pb-1 text-muted-foreground', at > 0 && 'pt-2')}>{world.rootOf(nameOf(one))}</span>}
            <time className="tabular-nums text-muted-foreground">{hhmm(one.at)}</time>
            <span className="break-words">
              {commits ? <a href={commits + one.hash} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">{find ? <Marked text={one.title ?? 'Правка'} find={find} /> : one.title ?? 'Правка'}</a> : one.title ?? 'Правка'}
              {(whose ? world.rootOf(nameOf(one)) !== nameOf(one) : of && of !== nameOf(one)) && <span className="block text-muted-foreground">{nameOf(one)}</span>}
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
export const Broken = ({ id, all, landed, day }: { id: string, all: Job[], landed: Landed[], day: number }) => <Commands id={id} all={all} landed={landed} whose={null} day={day} only />
const TABS = ['all', 'broken', 'mended'] as const
// `cut`: those of the stretch pressed on the panel's timeline
export function Commands ({ id: panel, all: every, landed, whose, day: first, only = false, cut = false }: { id: string, all: Job[], landed: Landed[], whose: string | null, day: number, only?: boolean, cut?: boolean }) {
  const { world, lost, kept } = usePage()
  const stretch = cut ? kept.stretch(panel) : null
  const id = cut ? `${panel} cut` : panel
  const all = stretch ? every.filter(one => one.machine === stretch.machine && (stretch.thread === null || nameOf(one) === stretch.thread) && world.knownTo(one) > stretch.from && one.from < (stretch.to ?? Infinity)) : every
  const wrong = failedOf(all)
  const mended = mendedOf(every, world.lately.jobs)
  const broken = brokenOf(every, world.lately.jobs).filter(one => all.includes(one))
  const again = all.filter(mended)
  const asked = TABS[kept.shown(`${id} tab`)]
  const tab = only ? 'broken' : asked === 'broken' && broken.length ? asked : asked === 'mended' && again.length ? asked : 'all'
  const latest = [...tab === 'all' ? all : tab === 'broken' ? broken : again].sort((a, b) => Number(world.slow.has(b.id)) - Number(world.slow.has(a.id)) || Number(world.isGoing(b)) - Number(world.isGoing(a)) || b.from - a.from)
  // Whose each is stands once over a run of them; those that failed go by whose they are
  const named = tab === 'broken' || all.some(one => nameOf(one) !== whose)
  const byWhose = (those: Job[]) => [...by(those, one => world.rootOf(nameOf(one))).values()].flatMap(its => [...by(its, nameOf).values()].flat())
  // An edit after a failure tells it is likely over: those without one come first
  const after = new Map(tab === 'broken' ? latest.map(one => [one, world.editAfter(one, landed)]) : [])
  const parts = tab === 'broken' ? [latest.filter(one => !after.get(one)), latest.filter(one => after.get(one))] : []
  const listed = tab === 'broken' ? parts.flatMap(byWhose) : stretch && named ? byWhose(latest) : latest
  // Neighbours of one kind, one end and one place are one line
  const lines: Job[][] = []
  for (const one of listed) {
    const last = lastOf(lines)
    if (tab !== 'broken' && last && one.to !== null && last[0].to !== null && last[0].job === one.job && last[0].machine === one.machine && last[0].thread === one.thread && endOf(last[0]) === endOf(one) && mended(last[0]) === mended(one) && dayOf(last[0].from) === dayOf(one.from)) last.push(one)
    else lines.push([one])
  }
  const { some, more } = useSome(`${id} ${tab}`, lines, stretch ? 12 : 5, ['команда', 'команды', 'команд'], one => one.length)
  if (!every.length) return null
  const kinds = tab === 'mended' ? [...by(again, one => one.job)].map(([job, its]) => ({ job, n: its.length })).sort((a, b) => b.n - a.n) : []
  // The column of what became of it stands where there is something to tell
  const told = tab !== 'broken' && (wrong > 0 || all.some(one => one.code === 'killed' || one.to === null))
  const places = new Set(all.map(one => one.machine)).size > 1
  const questionOf = (whose: string) => {
    const its = parts[0].filter(one => nameOf(one) === whose)
    const told = its.slice(0, 5).map(one => `${quoted(briefly(one.job))} ${one.machine ? `на ${one.machine}` : 'на этом компьютере'} ${dayOf(one.from) === world.today ? '' : `${longDay(one.from)} `}в ${hhmm(one.from)}`).join(', ')
    return `${its.length > 1 ? 'Эти команды закончились' : 'Эта команда закончилась'} ошибкой: ${told}${its.length > 5 ? ` и ещё ${its.length - 5}` : ''}. Исправлено ли это?`
  }
  const lengthFor = (one: Job) => (one.to ?? world.now) - one.from
  const line = (key: string, one: Job, ms: number, times?: ReactNode, inner = false) => (
    <TableRow key={key} className={cn('max-sm:grid', tab === 'broken' ? 'max-sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]' : 'max-sm:grid-cols-[3.75rem_minmax(0,1fr)_auto]')}>
      <TableCell className={cn('align-top tabular-nums text-muted-foreground', tab === 'broken' ? 'w-26' : 'w-15')}>{hhmm(one.from)}{tab === 'broken' && hhmm(one.from) !== hhmm(one.to!) && `–${hhmm(one.to!)}`}</TableCell>
      <TableCell className={cn('whitespace-normal', inner && 'pl-6 text-muted-foreground')}>
        <span className="break-words" title={one.job}>{briefly(one.job)}</span>{times}
      </TableCell>
      {places && <TableCell className="align-top text-muted-foreground max-sm:col-start-3 max-sm:row-start-2 max-sm:pt-0 max-sm:text-right sm:w-24">{placeOf(one.machine)}</TableCell>}
      {told && (
        <TableCell className="align-top max-sm:col-start-2 max-sm:row-start-2 max-sm:pt-0 max-sm:empty:hidden">
          {one.to === null && world.silentPod(one.machine) && <span className="flex items-center gap-2 whitespace-nowrap"><Dot tone="bad" />нет связи</span>}
          {world.isGoing(one) && !world.slow.has(one.id) && <span className="flex items-center gap-2 whitespace-nowrap"><Dot tone={lost ? 'off' : 'now'} />идёт</span>}
          {one.to === null && world.slow.has(one.id) && <span className="flex items-center gap-2 whitespace-nowrap"><Dot tone="warn" />идёт долго, обычно до {world.slow.get(one.id)}</span>}
          {['failed', 'killed'].includes(endOf(one)) && <span className={cn('flex items-center gap-2 whitespace-nowrap', mended(one) && 'text-muted-foreground')}><Dot tone={endOf(one) === 'killed' ? 'off' : mended(one) ? 'quiet' : 'error'} />{endOf(one) === 'killed' ? 'прервано' : mended(one) ? 'ошибка, повтор прошёл' : 'ошибка'}</span>}
        </TableCell>
      )}
      <TableCell className="text-right align-top tabular-nums max-sm:col-start-3 max-sm:row-start-1">
        {one.to === null && world.silentPod(one.machine) ? '' : `${times ? 'всего ' : ''}${long(ms)}`}
      </TableCell>
    </TableRow>
  )
  let day = world.dayWords(dayOf(first))
  let name: string | null = null
  let root = whose
  let part = -1
  return (
    <Block title={null} side={!only && ((wrong > 0 && wrong < all.length && (
      <Tabs value={tab} onValueChange={next => kept.show(`${id} tab`, TABS.indexOf(next as typeof tab))}>
        <TabsList className="max-sm:h-auto! max-sm:flex-wrap max-sm:justify-start">
          <TabsTrigger value="all">Все {amount(all.length)}</TabsTrigger>
          {broken.length > 0 && <TabsTrigger value="broken">Не прошли {broken.length}</TabsTrigger>}
          {again.length > 0 && <TabsTrigger value="mended"><span><span className="max-sm:hidden">Прошли с</span><span className="sm:hidden">С</span> повтора {amount(again.length)}</span></TabsTrigger>}
        </TabsList>
      </Tabs>
    )))}>
      <div className="flex flex-col gap-1">
        {stretch && <Button variant="outline" className="self-start tabular-nums" data-stretch aria-label="Убрать отрезок" onClick={() => kept.cut(panel, null)}>{placeOf(stretch.machine)}, {hhmm(stretch.from)}{!stretch.to ? '–сейчас' : hhmm(stretch.to) === hhmm(stretch.from) ? '' : `–${hhmm(stretch.to)}`}<X data-icon="inline-end" /></Button>}
        {only && again.length > 0 && <p className="text-muted-foreground">Команды, которые прошли с повтора, сюда не входят.</p>}
        {kinds.length > 1 && <p className="pb-1 text-muted-foreground">Чаще всего: {kinds.slice(0, 4).map(one => `${one.job} ${one.n}`).join(', ')}{kinds.length > 4 && ` и ещё ${count(kinds.length - 4, 'команда', 'команды', 'команд')}`}</p>}
        <div className="-mx-2"><Table>
          <TableBody>
            {some.map(those => {
              const [one] = those
              const key = `${id} ${lastOf(those)!.id}`
              const its = world.isGoing(one) ? day : world.dayWords(dayOf(one.from))
              // A list over midnight says where the day before begins
              const parted = its !== day
              day = its
              // The part of the failures that begins here
              const edit = after.get(one)
              const begins = tab === 'broken' && part !== Number(Boolean(edit))
              if (begins) { part = Number(Boolean(edit)); root = whose }
              const owned = named && (parted || begins || nameOf(one) !== name)
              name = nameOf(one)
              // Over a helper's run stands its task, once
              const above = owned && world.rootOf(name) !== name && world.rootOf(name) !== root ? world.rootOf(name) : null
              if (owned) root = world.rootOf(name) === whose ? whose : world.rootOf(name)
              const wide = kept.has('unfolded', key)
              return (
                <Fragment key={key}>
                  {parted && <TableRow className="border-b-0"><TableCell colSpan={5} className="text-muted-foreground">{its}</TableCell></TableRow>}
                  {begins && <TableRow className="border-b-0"><TableCell colSpan={5} className="pb-0 pt-3 font-medium">{edit ? 'После ошибки были правки' : 'После ошибки правок не было'}: {parts[part].length}</TableCell></TableRow>}
                  {above && <TableRow className="border-b-0"><TableCell colSpan={5} className="whitespace-normal break-words pb-0">{above}</TableCell></TableRow>}
                  {owned && <TableRow className="border-b-0"><TableCell colSpan={5} className="max-w-0 pb-0 text-muted-foreground">
                    <span className="flex items-center justify-between gap-x-3 gap-y-1 max-sm:flex-col max-sm:items-start"><span className="min-w-0 max-w-full truncate" title={name}>{name}</span>{edit ? <span className="shrink-0 tabular-nums">правка в {hhmm(edit.at)}</span> : tab === 'broken' && name !== NOBODY && <span className="-my-0.5 flex shrink-0 max-sm:-ml-2 max-sm:flex-wrap"><CopyButton quiet label="Скопировать сообщение" words={questionOf(name)} /><CopyButton quiet label="Скопировать название чата" words={name} /></span>}</span>
                  </TableCell></TableRow>}
                  {line(key, one, those.reduce((sum, its) => sum + lengthFor(its), 0), those.length > 1 && <Button variant="ghost" size="sm" className="-my-1 ml-1 max-sm:-ml-2" aria-expanded={wide} onClick={() => kept.toggle('unfolded', key)}>{count(those.length, 'раз', 'раза', 'раз')}<ChevronRight data-icon="inline-end" className={cn('transition-transform', wide && 'rotate-90')} /></Button>)}
                  {wide && those.map(its => line(`${key} ${its.id}`, its, lengthFor(its), undefined, true))}
                </Fragment>
              )
            })}
          </TableBody>
        </Table></div>
        {more}
      </div>
    </Block>
  )
}

// The commands as a row of a panel, which says their number and how many never passed
function CommandsRow ({ starts, ...of }: { id: string, all: Job[], landed: Landed[], whose: string | null, day: number, starts: boolean }) {
  const { world } = usePage()
  if (!of.all.length) return null
  const broken = brokenOf(of.all, world.lately.jobs).length
  return <Row id={`${of.id} · commands`} inner starts={starts} name="Команды" cells={<span className="tabular-nums">{[amount(of.all.length), broken && `не прошли ${broken}`].filter(Boolean).join(', ')}</span>}>{() => <Commands {...of} />}</Row>
}

// What it was at work from and to, within the period: what is drawn fills its strip
function useWorked (jobs: Job[], period: Period) {
  const { world } = usePage()
  const spans = world.spansOf(jobs, period)
  if (!spans.length) return null
  const [from, to] = [spans[0].from, lastOf(spans)!.to]
  return jobs.some(one => one.to === null) ? { from: Math.min(from, world.now - 10 * 60e3), to: world.now } : { from, to: Math.max(to, from + 60e3) }
}

// What the time went to: a row that says the most of it, and all of it under the row
function Kinds ({ id, title, jobs, period }: { id: string, title: string, jobs: Job[], period: Period }) {
  const works = usePage().world.worksOf(jobs, period)
  if (jobs.length < 2 || !works.length) return null
  const rest = works.length - 2
  return (
    <Row id={`${id} · kinds`} inner name={title} cells={<span className="tabular-nums">{works.slice(0, 2).map(one => `${lower(one.kind)} ${long(one.ms)}`).join(', ')}{rest > 0 && ` и ещё ${count(rest, 'вид', 'вида', 'видов')}`}</span>}>
      {() => <Works of={works} />}
    </Row>
  )
}
const othersOf = (all: Job[], machine: string | null, its: Job[]) => { const own = new Set(its); return all.filter(one => one.machine === machine && !own.has(one)) }
export function TaskPanel ({ id, group, period }: { id: string, group: Group, period: Period }) {
  const { world, kept } = usePage()
  const { landed, helpers } = group
  const jobs = group.jobs.filter(one => world.knownTo(one) > period.from)
  const places = world.placesOf(jobs, period)
  const worked = useWorked(jobs, period)
  // Under a row of now those at work have rows of their own
  const those = id.startsWith('now ') ? helpers.filter(one => !world.atWork.has(one.name)) : helpers
  const { some, more } = useSome(`${id} helpers`, those, 8, ['помощник', 'помощника', 'помощников'])
  const now = id.startsWith('now ') && world.atWork.get(group.name)
  // A helper is a he in Russian, a task a she
  const its = (word: string) => world.rootOf(group.name) === group.name ? word : word.slice(0, -1)
  const kinds = <Kinds id={id} title={`Что ${its('считала')}`} jobs={jobs} period={period} />
  const waits = now ? world.queuedBehind(now) : ''
  const error = now ? world.mendingOf(now) : null
  return (
    <Panel>
      {places.length > 0
        ? <Stats of={[[[helpers.length ? 'Считала с помощниками' : `${its('Считала')} ${period.during}`, !helpers.length && places.length > 1 ? `на ${[(n => n ? `${n}\u00a0${n === 1 ? 'поде' : 'подах'}` : '')(places.filter(one => one.machine !== null).length), places.some(one => one.machine === null) ? 'компьютере' : ''].filter(Boolean).join(' и ')}` : ''].filter(Boolean).join(' '), long(places.reduce((sum, one) => sum + one.ms, 0))], places.some(one => one.machine !== null) ? [`${its('Стоило')} без простоя`, world.priceOfTask(group, period) || 'цены нет'] : [its('Стоило'), '0\u00a0$, на компьютере'], ['Правок', landed.length ? amount(landed.length) : 'нет']] as [string, string][]} />
        : <p className="text-muted-foreground">{period.words} ничего не {its('считала')}.</p>}
      {waits && <p>{waits}</p>}
      {error && <p className="flex items-baseline gap-2"><span className="-translate-y-px"><Dot tone="error" /></span><span>Ошибка: <span className="font-medium">{briefly(error.job)}</span>, {placeOf(error.machine)}, {hhmm(error.from)}–{hhmm(error.to!)}</span></p>}
      {landed.length > 0 && <Block title="Правки в master"><Edits id={id} landed={landed} of={group.name} /></Block>}
      {worked && <Block title={`Когда ${its('считала')}`}><Strips id={id} all={period.jobs} landed={period.landed} lines={places.map(one => ({ name: placeOf(one.machine), lives: one.lives, jobs: one.jobs, others: othersOf(period.jobs, one.machine, one.jobs), words: long(one.ms) }))} {...worked} />{kept.stretch(id) && <Commands id={id} all={jobs} landed={period.landed} whose={group.name} day={period.to - 1} cut />}</Block>}
      {(kinds || jobs.length > 0 || those.length > 0) && <Separator />}
      <ul className="-my-2 flex flex-col empty:hidden">
        {kinds}
        <CommandsRow id={id} all={jobs} landed={period.landed} whose={group.name} day={period.to - 1} starts={!helpers.length} />
        {those.length > 0 && (
          <Row id={`${id} · helpers`} inner name={those.length < helpers.length ? 'Помощники, которые закончили' : 'Помощники'} cells={<span>{those.length}</span>}>
            {() => (
              <div className="flex flex-col">
                <ul className="flex flex-col">{some.map(one => <TaskRow key={one.name} id={`${id} › ${one.name}`} group={{ ...one, own: one, helpers: [] }} period={period} inner />)}</ul>
                {more}
              </div>
            )}
          </Row>
        )}
      </ul>
    </Panel>
  )
}

export function PodPanel ({ id, pod, jobs, period }: { id: string, pod: Machine, jobs: Job[], period: Period }) {
  const { world, kept } = usePage()
  const lives = pod.lives.map(one => ({ ...one, name: pod.name }))
  const queue = world.state.queue.filter(one => one.machine === pod.name)
  const stood = world.spansOf(lives, period)
  const busy = world.spansOf(jobs, period)
  const cost = world.priceOf(stood, lives)
  const ends = pod.state === 'silent' ? `Выключится сам не позже ${world.coming(pod.until)}` : pod.idle ? `Без новых команд выключится в ${world.coming(pod.idle.ends)}` : pod.until ? `Выключится сам не позже ${world.coming(pod.until)}` : ''
  const whose = [...by(jobs, nameOf)].map(([name, its]) => ({ name, jobs: its, lives, ms: lengthOf(world.spansOf(its, period)) })).filter(one => one.ms > 0).sort((a, b) => b.ms - a.ms)
  return (
    <Panel>
      {world.askedAt(pod).map(({ need, name }) => <Ask key={name} need={need} name={name} where={name ? `${world.rootOf(name) === name ? 'в чат задачи' : 'в чат помощника'} ${quoted(name)}` : 'любому агенту'} />)}
      <Stats of={[[`Считал ${period.during}`, long(lengthOf(busy))], ['Стоил', dollars(cost)], ['Из них простой', dollars(Math.max(0, cost - world.priceOf(busy, lives)))], ['Команд', amount(jobs.length)]]} />
      <p className="text-muted-foreground">{[pod.card?.replace(/-(?:SXM\d+|PCIE)?-?(\d+)GB$/i, ', $1\u00a0ГБ'), ends, pod.spent === null || !pod.budget ? '' : `Эта аренда: потрачено ${dollars(pod.spent)} из разрешённых ${dollars(pod.budget)}`].filter(Boolean).join('. ')}.</p>
      {queue.length > 0 && <p>В очереди: {queue.map(one => `${lower(one.job)} задачи ${quoted(nameOf(one))}`).join('; ')}.</p>}
      {whose.length > 0 && <Block title="Чьи задачи считал"><Strips id={id} all={period.jobs} landed={period.landed} wide lines={[...whose.length > 1 ? [{ name: 'Все задачи', whole: true, lives, jobs, words: long(lengthOf(busy)) }] : [], ...whose.map(one => ({ ...one, note: whose.some(other => other.name !== one.name && world.rootOf(other.name) === one.name) ? 'без помощников' : '', bare: whose.length > 1, others: othersOf(jobs, pod.name, one.jobs), words: long(one.ms) }))]} from={Math.min(stood[0]?.from ?? Infinity, busy[0].from)} to={period.to} />{whose.reduce((sum, one) => sum + one.ms, 0) > 1.02 * lengthOf(busy) && <p className="text-muted-foreground">Задачи считали и одновременно, поэтому вместе у них больше времени, чем у пода.</p>}{kept.stretch(id) && <Commands id={id} all={jobs} landed={period.landed} whose={null} day={period.to - 1} cut />}</Block>}
      {jobs.length > 0 && <Separator />}
      <ul className="-my-2 flex flex-col empty:hidden">
        <Kinds id={id} title="Что считал" jobs={jobs} period={period} />
        <CommandsRow id={id} all={jobs} landed={period.landed} whose={null} day={period.to - 1} starts />
      </ul>
    </Panel>
  )
}
