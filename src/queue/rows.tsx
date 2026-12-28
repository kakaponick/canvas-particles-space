import { type ReactNode, useEffect, useState } from 'react'
import { Check, ChevronRight, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type Found, type Group, type Period, alone, hhmm, long, noTask } from './facts'
import { usePage, usePeriod } from './live'
import { Figure } from './meter'
import { Marked, TaskPanel } from './panel'
import { Button } from './ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible'
import { Item, ItemTitle } from './ui/item'
import { Skeleton } from './ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'

// The one row of the page: a name, what is to say of it, its figures. A press opens its details under it. `id` names it for
// good, so it stays open; `inner` stands within another row's details, whose rows' names begin with this one's
export function Row ({ id, name, cells, inner = false, children }: { id: string, name: ReactNode, cells: ReactNode, inner?: boolean, children: () => ReactNode }) {
  const { kept } = usePage()
  const open = kept.has('opened', id)
  return (
    <Collapsible asChild open={open} onOpenChange={() => kept.toggle('opened', id)}>
      <li className="flex flex-col">
        <Item asChild size="xs" className={cn('grid grid-cols-[minmax(0,1fr)_0.875rem] gap-x-3 px-1.75 gap-y-1 text-left hover:bg-muted/50 aria-expanded:bg-muted sm:grid-cols-[minmax(0,1fr)_auto_0.875rem]', inner && '-mx-2 w-[calc(100%+1rem)]',
          // The row that closes them stays in sight while its details scroll, a helper's in place of its task's
          open && !kept.within(`${id} › `) && 'sticky top-0 z-10')}>
          <CollapsibleTrigger data-row>
            <ItemTitle className="line-clamp-none w-full"><span className="min-w-0 flex-1 break-words">{name}</span></ItemTitle>
            <span className="col-start-1 row-start-2 flex items-center gap-3 text-muted-foreground sm:col-start-2 sm:row-start-1">{cells}</span>
            <ChevronRight aria-hidden className="col-start-2 row-start-1 size-3.5 text-muted-foreground transition-transform group-hover/item:text-foreground group-data-[state=open]/item:rotate-90 sm:col-start-3" />
          </CollapsibleTrigger>
        </Item>
        <CollapsibleContent className="pb-2 pt-1"><Lazy>{children}</Lazy></CollapsibleContent>
      </li>
    </Collapsible>
  )
}
// Reckoned only once it is opened
const Lazy = ({ children }: { children: () => ReactNode }) => <>{children()}</>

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

// How long and for how much, on the columns of a day's table; a phone has no heads over them, so the time says what it is
export const TIME = 'sm:w-40'
export const PRICE = 'sm:w-30'
export const Figures = ({ ms, price, share, cost, fill }: { ms: number | null, price: ReactNode, share?: number, cost?: number, fill?: string }) => <><Figure head="считала" className={cn(TIME, 'text-foreground')} width="sm:w-22" share={share} fill={fill}>{ms !== null && <><span aria-hidden className="text-muted-foreground sm:hidden">считали </span>{long(ms)}</>}</Figure><Figure head="стоила" className={cn(PRICE, 'text-foreground')} width="sm:w-14" share={cost} fill={fill}>{price}</Figure></>
// A task of a period. `share` and `cost`: its time and its price beside the greatest of the list; `fill` the colour of both,
// and of the mark by its name, as on the timeline over it
export function TaskRow ({ id, group, period, inner, share, cost, fill }: { id: string, group: Group, period: Period, inner?: boolean, share?: number, cost?: number, fill?: string }) {
  const { world } = usePage()
  const { ms, price, time } = world.tellTask(group, period)
  return (
    <Row id={id} inner={inner} cells={<Figures {...{ ms, price, share, cost, fill }} />}
      name={<span className="flex gap-2 font-normal">{fill && <span aria-hidden className={cn('mt-1 size-2.5 shrink-0 rounded-[3px]', fill)} />}<span className="min-w-0 break-words">{group.name}{time === 'в работе' && <span className="ml-2 whitespace-nowrap text-muted-foreground">в работе</span>}</span></span>}>
      {() => <TaskPanel id={id} group={group} period={period} />}
    </Row>
  )
}

const Coming = () => <div className="flex flex-col gap-2 px-2 py-2">{[0, 1, 2].map(one => <Skeleton key={one} className="h-7 w-full" />)}</div>

export function Wait ({ failed, day }: { failed: boolean, day: string }) {
  const { days } = usePage()
  return failed ? <div className="flex items-center gap-3 px-2 py-2 text-muted-foreground">День не загрузился <Button variant="outline" onClick={() => days.load(day)}>Загрузить ещё раз</Button></div> : <Coming />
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
        {tasks.map(({ name, at }) => {
          // Its own name, apart from the same row of the day
          const id = `found ${day} ${name}`
          const root = world.rootOf(name)
          const group = known && (world.groupsOf(known).find(one => one.name === name) ?? alone(known.get(name) ?? noTask(name)))
          return (
            <Row key={id} id={id} name={<span className="font-normal"><Marked text={name} find={find} />{root !== name && <span className="block text-muted-foreground">помощник задачи: {root}</span>}</span>}
              cells={period && group ? <Figures {...world.tellTask(group, period)} /> : <span>до {hhmm(at).replace('00:00', '24:00')}</span>}>
              {() => <FoundPanel id={id} day={day} name={name} />}
            </Row>
          )
        })}
      </ul>
    </section>
  )
}
