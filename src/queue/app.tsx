import { Component, type ReactNode, useEffect, useMemo } from 'react'
import { Days } from './days'
import { NIGHT, type World, hhmm, longDay } from './facts'
import { PageContext, SNAPSHOT, todayOf, useDays, useKept, useWorld } from './live'
import { Figures, Needs, Places } from './now'
import { Alert, AlertDescription, AlertTitle } from './ui/alert'
import { Skeleton } from './ui/skeleton'
import { TooltipProvider } from './ui/tooltip'

// The state on the browser's tab, in the colours of the page's dots (queue.css)
const SIGNS = { works: '#338ced', thinks: '#8a8a8a', needs: '#ff6467', bad: '#ff6467', off: '#525252' }
function useTab (head: string, sign: keyof typeof SIGNS) {
  useEffect(() => { document.title = head }, [head])
  useEffect(() => { document.getElementById('icon')?.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="${SIGNS[sign]}"/></svg>`)}`) }, [sign])
}

// A fault in one card leaves the others at work
class Safe extends Component<{ children: ReactNode, name: string }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError () { return { failed: true } }
  render () {
    return this.state.failed ? <Alert><AlertTitle>Не открылось: {this.props.name.toLowerCase()}</AlertTitle><AlertDescription>Обновите страницу. Если не поможет, напишите об этом любому агенту.</AlertDescription></Alert> : this.props.children
  }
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
  const [title, text] = lost ? [`Нет новых данных с ${hhmm(world.now)}`, 'Ниже то, что было тогда. Задачи и поды работают и без этой страницы. Если через минуту данные не появились, отправьте любому агенту: «Запусти node scripts/queue.mjs up».']
    : SNAPSHOT ? [`Сохранённая копия страницы за ${longDay(world.now)}, ${hhmm(world.now)}`, 'Она не обновляется.'] : [words, '']
  return title ? <Alert><AlertTitle>{title}</AlertTitle>{text && <AlertDescription>{text}</AlertDescription>}</Alert> : null
}

function Page ({ world, lost }: { world: World, lost: boolean }) {
  const { sign, head } = world.verdict()
  const said = lost ? `Нет новых данных с ${hhmm(world.now)}` : head
  useTab(said, lost ? 'off' : sign)
  return (
    <>
      <Told world={world} lost={lost} />
      <Safe name="Сводка"><Figures head={said} /></Safe>
      <Safe name="Просьбы к вам"><Needs /></Safe>
      <Safe name="Таблица подов"><Places /></Safe>
      <Safe name="История"><Days /></Safe>
    </>
  )
}

export function App () {
  const { world, lost } = useWorld()
  const kept = useKept(todayOf(world), Boolean(world?.dayPeriod(NIGHT)))
  const days = useDays()
  const page = useMemo(() => world && { world, lost, kept, days }, [world, lost, kept, days])
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-4 pb-12" onKeyDown={onKey}>
      {page ? <PageContext.Provider value={page}><TooltipProvider delayDuration={150}><Page world={page.world} lost={lost} /></TooltipProvider></PageContext.Provider>
        : lost ? <Alert><AlertTitle>Страница не получает данных</AlertTitle><AlertDescription>Отправьте любому агенту: «Запусти node scripts/queue.mjs up».</AlertDescription></Alert>
          : <><Skeleton className="h-32 w-full" /><Skeleton className="h-40 w-full" /><Skeleton className="h-96 w-full" /></>}
    </main>
  )
}
