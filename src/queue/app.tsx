import { Component, Fragment, type ReactNode, useEffect, useMemo, useState } from 'react'
import { ChevronRight, SearchIcon, SearchX, XIcon } from 'lucide-react'
import { Dot } from './dot'
import { DAY, NIGHT, type World, cents, count, dayOf, dollars, findIn, hhmm, longDay, plural, startOf, tied } from './facts'
import { PageContext, SNAPSHOT, todayOf, useDays, useKept, usePage, useWorld } from './live'
import { DayRow, FoundDay, PodRow, WorkRow } from './rows'
import { useSome } from './some'
import { Alert, AlertDescription, AlertTitle } from './ui/alert'
import { Button } from './ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './ui/empty'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from './ui/input-group'
import { Skeleton } from './ui/skeleton'
import { TooltipProvider } from './ui/tooltip'

// The dot the heading stands by, and its colour on the browser's tab
const SIGNS = { works: ['now', '#f1c15b'], thinks: ['quiet', '#8a8a8a'], needs: ['warn', '#ff7a7a'], bad: ['bad', '#ff7a7a'], off: ['off', '#525252'] } as const
function Sign ({ sign }: { sign: keyof typeof SIGNS }) {
  const [tone, tab] = SIGNS[sign]
  useEffect(() => { document.getElementById('icon')?.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="${tab}"/></svg>`)}`) }, [tab])
  return <Dot tone={tone} large />
}

function Work ({ lost }: { lost: boolean }) {
  const { world } = usePage()
  const verdict = world.verdict()
  const { sign, head, sum } = lost ? { sign: 'off' as const, head: `Нет данных с ${hhmm(world.now)}`, sum: 'Страница обновится сама, как только они появятся' } : verdict
  useEffect(() => { document.title = head }, [head])
  return (
    <Card className="gap-0 overflow-clip py-0">
      <CardHeader className="items-center border-b py-3 [.border-b]:pb-3" role="status">
        <CardTitle className="text-base"><h1 className="flex items-center gap-2.5 text-balance"><Sign sign={sign} />{tied(head)}</h1></CardTitle>
        {sum && <CardAction className="row-span-1 self-center max-sm:col-start-1 max-sm:row-start-2 max-sm:justify-self-start"><CardDescription>{sum}</CardDescription></CardAction>}
      </CardHeader>
      {world.workGroups.length > 0 && (
        <CardContent className="px-0 py-1.5">
          <ul className="flex flex-col">
            {world.needy.map((one, at) => <WorkRow key={one.name} name={one.name} task={one} lifted short={at > 0} />)}
            {world.workGroups.flatMap(one => [!one.own?.need && <WorkRow key={one.name} name={one.name} task={one.own} />, ...one.helpers.filter(its => !its.need).map(its => <WorkRow key={its.name} name={its.name} task={its} helper />)])}
          </ul>
        </CardContent>
      )}
    </Card>
  )
}

function Pods () {
  const { world, kept } = usePage()
  const rate = cents(world.paid.reduce((sum, one) => sum + cents(one.rate), 0))
  if (!world.up.length) return null
  const idle = cents(world.paid.filter(one => one.state === 'idle').reduce((sum, one) => sum + cents(one.rate), 0))
  const silent = world.up.filter(one => one.state === 'silent').length
  const coming = world.up.filter(one => one.state === 'raising').length
  const heard = world.up.length - silent - coming
  // Shut, its heading tells the money; a pod in trouble opens it
  const need = world.up.some(one => ['bad', 'warn', 'note'].includes(world.tellPod(one, world.lately.jobs.filter(job => job.machine === one.name)).tone))
  const id = need ? 'pods in need' : 'pods'
  const open = need !== kept.has('unfolded', id)
  return (
    <Collapsible asChild open={open} onOpenChange={() => kept.toggle('unfolded', id)}><Card className="gap-0 overflow-clip py-0">
      <CollapsibleTrigger data-row className="group flex w-full items-center gap-3 px-4 py-3 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50 data-[state=open]:border-b">
        <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1"><CardTitle><h2>{coming + silent === 0 ? count(heard, 'под включён', 'пода включены', 'подов включено') : `${count(world.up.length, 'под', 'пода', 'подов')}: ${[heard && `${heard} ${plural(heard, 'включён', 'включены', 'включено')}`, coming && `${coming} ${plural(coming, 'включается', 'включаются', 'включаются')}`, silent && `${silent} не ${plural(silent, 'отвечает', 'отвечают', 'отвечают')}`].filter(Boolean).join(', ')}`}</h2></CardTitle>
          {!rate && coming > 0 && <CardDescription>цена пока неизвестна</CardDescription>}{rate > 0 && <CardDescription className="tabular-nums">{silent > 0 && 'до '}<span className="font-medium text-foreground">{dollars(rate)}</span> в час{idle > 0 && (idle === rate ? `, ${plural(world.paid.length, 'простаивает', 'все простаивают', 'все простаивают')}` : `, из них простой ${dollars(idle)}`)}</CardDescription>}</span>
        <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-90" />
      </CollapsibleTrigger>
      <CollapsibleContent><CardContent className="px-0 py-1.5"><ul className="flex flex-col">{world.up.map(one => <PodRow key={one.name} pod={one} />)}</ul></CardContent></CollapsibleContent>
    </Card></Collapsible>
  )
}

// Days of nothing between two are said, or they would read as lost
function Gap ({ from, to }: { from: string, to: string }) {
  const [first, last] = [startOf(from) + DAY, startOf(to) - DAY]
  if (first > last) return null
  const words = first === last ? longDay(first) : dayOf(first).slice(0, 7) === dayOf(last).slice(0, 7) ? `${Number(dayOf(first).slice(8))}–${longDay(last)}` : `${longDay(first)} – ${longDay(last)}`
  return <p className="border-t px-4 py-2 text-muted-foreground">{words}: ни правок, ни команд</p>
}

// A fault in one card leaves the others at work
class Safe extends Component<{ children: ReactNode, name: string }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError () { return { failed: true } }
  render () {
    return this.state.failed ? <Alert><AlertTitle>{this.props.name} не открылась</AlertTitle><AlertDescription>Обновите страницу. Если не поможет, напишите об этом любому агенту.</AlertDescription></Alert> : this.props.children
  }
}

function History () {
  const { world, kept } = usePage()
  const [text, setText] = useState('')
  const find = text.trim()
  const period = world.dayPeriod(world.today)!
  const all = [{ day: world.today, landed: period.landed, cost: cents(world.podsOf(period).reduce((sum, one) => sum + one.cost, 0)) }, ...world.days]
  const night = world.dayPeriod(NIGHT)
  // Since when the pods' money is known
  const first = all.filter(one => one.cost > 0).map(one => one.day).sort()[0] ?? world.today
  const begins = all[all.length - 1].day
  const { some, more } = useSome('days', all, 7, ['день', 'дня', 'дней'])
  const matches = find ? findIn([{ day: world.today, landed: period.landed, tasks: [...world.tasksOf(period).values()].map(one => [one.name, one.last]) }, ...world.days], find, world.rootOf) : []
  const edits = matches.reduce((sum, one) => sum + one.tasks.reduce((all, its) => all + its.edits.length, 0), 0)
  const names = [...new Set(matches.flatMap(one => one.tasks.map(its => its.name)))]
  const helpers = names.filter(one => world.rootOf(one) !== one).length
  const tasks = names.length - helpers
  const found = useSome('found', matches, 5, ['день', 'дня', 'дней'])
  return (
    <Card className="gap-0 overflow-clip py-0">
      <CardHeader className="items-center border-b py-3 [.border-b]:pb-3">
        <CardTitle><h2>История</h2></CardTitle>
        <CardAction className="row-span-1 flex items-center gap-2 self-center tabular-nums">{kept.wide && !find && <Button variant="ghost" className="text-muted-foreground" onClick={kept.shut}>Свернуть всё</Button>}<InputGroup className="w-40 sm:w-64">
          <InputGroupAddon><SearchIcon /></InputGroupAddon>
          <InputGroupInput type="search" name="find" className="text-xs/relaxed" placeholder="Задача или правка" aria-label="Найти задачу или правку" autoComplete="off" spellCheck={false} value={text} onChange={event => setText(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setText('') } }} />
          {text && <InputGroupAddon align="inline-end"><InputGroupButton size="icon-xs" aria-label="Очистить" onClick={() => setText('')}><XIcon /></InputGroupButton></InputGroupAddon>}
        </InputGroup></CardAction>
      </CardHeader>
      <CardContent className="p-0">
        {!find ? <>{night && <DayRow day={NIGHT} title={<>Ночь, 22:00–{hhmm(night.to)}<span className="ml-3 inline-block font-normal text-muted-foreground">входит в {Number(dayOf(night.from).slice(8))} и {longDay(night.to)}</span></>} landed={night.landed.length} cost={cents(world.podsOf(night).reduce((sum, one) => sum + one.cost, 0))} />}{some.map((one, at) => <Fragment key={one.day}><DayRow day={one.day} landed={one.landed.length} cost={one.cost} />{at < some.length - 1 && <><Gap from={some[at + 1].day} to={one.day} />{one.day === first && <p className="border-t px-4 py-2 text-muted-foreground">Цены подов записываются с {longDay(startOf(first))}, с тех пор {dollars(cents(all.reduce((sum, its) => sum + its.cost, 0)))}</p>}</>}</Fragment>)}{more && <div className="border-t px-4 py-2">{more}</div>}{some.length === all.length && <p className="border-t px-4 py-2 text-muted-foreground">История ведётся с {longDay(startOf(begins))}</p>}</>
          : found.some.length ? <><p className="px-4 py-2 text-muted-foreground">{[tasks && count(tasks, 'задача', 'задачи', 'задач'), helpers && count(helpers, 'помощник', 'помощника', 'помощников'), edits && count(edits, 'правка', 'правки', 'правок')].filter(Boolean).join(', ')} за {count(matches.length, 'день', 'дня', 'дней')}</p>{found.some.map(one => <FoundDay key={one.day} {...one} find={find} />)}{found.more && <div className="border-t px-4 py-2">{found.more}</div>}</>
            : <Empty className="border-t"><EmptyHeader><EmptyMedia variant="icon"><SearchX /></EmptyMedia><EmptyTitle>Ничего не нашлось</EmptyTitle><EmptyDescription>{/[а-яё]/i.test(find) && 'Многие правки и задачи названы по-английски: попробуйте английское слово. '}Поиск идёт по названиям задач и правок с {longDay(startOf(begins))}.</EmptyDescription></EmptyHeader></Empty>}
      </CardContent>
    </Card>
  )
}

// Escape lets go the stretch chosen on a timeline, then closes the innermost opened row about the focus; the arrows walk the rows
function onKey (event: React.KeyboardEvent) {
  const at = document.activeElement
  if (event.key === 'Escape') {
    const stretch = at?.closest('li[data-state=open]')?.querySelector<HTMLElement>('[data-stretch]')
    if (stretch) { stretch.click(); return }
    for (let one = at?.closest('[data-state=open]'); one; one = one.parentElement?.closest('[data-state=open]')) {
      const row = one.matches('[data-row]') ? one : one.querySelector(':scope > [data-row], :scope > h3 > [data-row]')
      if (row instanceof HTMLElement) { row.click(); row.focus(); return }
    }
  }
  if (['ArrowDown', 'ArrowUp'].includes(event.key) && at?.matches('[data-row]')) {
    const rows = [...document.querySelectorAll<HTMLElement>('[data-row]')]
    rows[rows.indexOf(at as HTMLElement) + (event.key === 'ArrowDown' ? 1 : -1)]?.focus()
    event.preventDefault()
  }
}

function Told ({ world, lost }: { world: World, lost: boolean }) {
  const { words } = world.verdict()
  const [title, text] = lost ? ['Связь с сервером страницы потеряна', 'Если через минуту она не вернулась, напишите любому агенту: «Запусти node scripts/queue.mjs up».']
    : SNAPSHOT ? [`Снимок за ${longDay(world.now)}, ${hhmm(world.now)}`, 'Сам он не обновляется.'] : [words, '']
  return title ? <Alert><AlertTitle>{title}</AlertTitle>{text && <AlertDescription>{text}</AlertDescription>}</Alert> : null
}

export function App () {
  const { world, lost } = useWorld()
  const kept = useKept(todayOf(world), Boolean(world?.dayPeriod(NIGHT)))
  const days = useDays()
  const page = useMemo(() => world && { world, lost, kept, days }, [world, lost, kept, days])
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-4 pb-12" onKeyDown={onKey}>
      {page ? <PageContext.Provider value={page}><TooltipProvider><Told world={page.world} lost={lost} /><Safe name="Карточка задач"><Work lost={lost} /></Safe><Safe name="Карточка подов"><Pods /></Safe><Safe name="История"><History /></Safe></TooltipProvider></PageContext.Provider>
        : lost ? <Alert><AlertTitle>Страница не получает данных</AlertTitle><AlertDescription>Напишите любому агенту: «Запусти node scripts/queue.mjs up».</AlertDescription></Alert>
          : <><Skeleton className="h-64 w-full" /><Skeleton className="h-40 w-full" /><Skeleton className="h-96 w-full" /></>}
    </main>
  )
}
