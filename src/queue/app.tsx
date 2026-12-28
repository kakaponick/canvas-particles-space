import { useEffect, useMemo, useState } from 'react'
import { SearchIcon, SearchX, XIcon } from 'lucide-react'
import { Dot } from './dot'
import { type World, cents, count, dollars, findIn, hhmm, longDay } from './facts'
import { PageContext, SNAPSHOT, todayOf, useDays, useKept, usePage, useWorld } from './live'
import { DayRow, FoundDay, PodRow, WorkRow } from './rows'
import { useSome } from './some'
import { Alert, AlertDescription, AlertTitle } from './ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './ui/empty'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from './ui/input-group'
import { Skeleton } from './ui/skeleton'

// The dot the heading stands by, and its colour on the browser's tab
const SIGNS = { works: ['now', '#f1c15b'], thinks: ['quiet', '#8a8a8a'], needs: ['warn', '#fafafa'], bad: ['bad', '#ff7a7a'], off: ['off', '#525252'] } as const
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
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-x-4 gap-y-1 space-y-0 px-5 py-4" role="status">
        <CardTitle className="min-w-0"><h1 className="flex items-center gap-3 text-balance"><Sign sign={sign} />{head}</h1></CardTitle>
        {sum && <CardDescription>{sum}</CardDescription>}
      </CardHeader>
      {world.workGroups.length > 0 && (
        <CardContent className="border-t px-0 py-2">
          <ul className="flex flex-col">
            {world.workGroups.flatMap(one => [<WorkRow key={one.name} name={one.name} task={one.own} />, ...one.helpers.map(its => <WorkRow key={its.name} name={its.name} task={its} helper />)])}
          </ul>
        </CardContent>
      )}
    </Card>
  )
}

const HEAD = 'flex-row flex-wrap items-center justify-between gap-x-4 gap-y-3 space-y-0 px-5 py-4'
function Pods () {
  const { world } = usePage()
  const rate = cents(world.paid.reduce((sum, one) => sum + cents(one.rate), 0))
  if (!world.up.length) return null
  return (
    <Card>
      <CardHeader className={HEAD}>
        <CardTitle className="text-base"><h2>{count(world.up.length, 'под включён', 'пода включены', 'подов включено')}</h2></CardTitle>
        {rate > 0 && <CardDescription><span className="font-medium text-foreground">{dollars(rate)}</span> в час</CardDescription>}
      </CardHeader>
      <CardContent className="border-t px-0 py-2"><ul className="flex flex-col">{world.up.map(one => <PodRow key={one.name} pod={one} />)}</ul></CardContent>
    </Card>
  )
}

function History () {
  const { world } = usePage()
  const [text, setText] = useState('')
  const find = text.trim().toLowerCase()
  const period = world.dayPeriod(world.today)!
  const all = [{ day: world.today, landed: period.landed, cost: cents(world.podsOf(period).reduce((sum, one) => sum + one.cost, 0)) }, ...world.days]
  const { some, more } = useSome('days', all, 7, ['день', 'дня', 'дней'])
  const found = find ? findIn([{ day: world.today, landed: period.landed, tasks: [...world.tasksOf(period).values()].map(one => [one.name, one.last]) }, ...world.days], find, world.rootOf) : null
  return (
    <Card className="overflow-hidden">
      <CardHeader className={HEAD}>
        <CardTitle className="text-base"><h2>История</h2></CardTitle>
        <InputGroup className="w-full sm:w-72">
          <InputGroupAddon><SearchIcon /></InputGroupAddon>
          <InputGroupInput type="search" name="find" className="text-sm" placeholder="Найти задачу или правку" aria-label="Найти задачу или правку" autoComplete="off" spellCheck={false} value={text} onChange={event => setText(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setText('') } }} />
          {text && <InputGroupAddon align="inline-end"><InputGroupButton size="icon-xs" aria-label="Очистить" onClick={() => setText('')}><XIcon /></InputGroupButton></InputGroupAddon>}
        </InputGroup>
      </CardHeader>
      <CardContent className="p-0">
        {!found ? <>{some.map(one => <DayRow key={one.day} day={one.day} landed={one.landed.length} cost={one.cost} />)}{more && <div className="border-t px-5 py-2">{more}</div>}</>
          : found.length ? found.map(one => <FoundDay key={one.day} {...one} />)
            : <Empty className="border-t"><EmptyHeader><EmptyMedia variant="icon"><SearchX /></EmptyMedia><EmptyTitle>Ничего не нашлось</EmptyTitle><EmptyDescription>Поиск идёт по названиям задач и правок за все дни.</EmptyDescription></EmptyHeader></Empty>}
      </CardContent>
    </Card>
  )
}

// Escape closes the innermost opened row about the focus; the arrows walk the rows
function onKey (event: React.KeyboardEvent) {
  const at = document.activeElement
  if (event.key === 'Escape') {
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
  return title ? <Alert><AlertTitle className={text ? '' : 'mb-0'}>{title}</AlertTitle>{text && <AlertDescription>{text}</AlertDescription>}</Alert> : null
}

export function App () {
  const { world, lost } = useWorld()
  const kept = useKept(todayOf(world))
  const days = useDays()
  const page = useMemo(() => world && { world, kept, days }, [world, kept, days])
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4 pb-12" onKeyDown={onKey}>
      {page ? <PageContext.Provider value={page}><Told world={page.world} lost={lost} /><Work lost={lost} /><Pods /><History /></PageContext.Provider>
        : lost ? <Alert><AlertTitle>Страница не получает данных</AlertTitle><AlertDescription>Напишите любому агенту: «Запусти node scripts/queue.mjs up».</AlertDescription></Alert>
          : <><Skeleton className="h-64 w-full" /><Skeleton className="h-40 w-full" /><Skeleton className="h-96 w-full" /></>}
    </main>
  )
}
