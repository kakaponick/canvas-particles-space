// The page's own news: what the server says each second, the days opened, and what the reader has open.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { DAY, NIGHT, type Job, type PastDay, type State, type WholeDay, type World, dayOf, worldOf } from './facts'

declare global { interface Window { SNAPSHOT: State | null } }
export const SNAPSHOT = window.SNAPSHOT

const HEAR_MS = 4000
// One look at a time, the next a second after it; a page nobody sees asks seldom, and at once when it is seen again
export function useWorld () {
  const [world, setWorld] = useState<World | null>(null)
  const [lost, setLost] = useState(false)
  useEffect(() => {
    let state: State | null = null
    let past: Job[] = []
    let days: PastDay[] = []
    let parents = new Map<string, string>()
    let born = new Map<string, number>()
    let chats = new Map<string, string>()
    let missed = 0
    let looking = false
    let unheard = 0
    let ended = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const take = (next: State) => {
      past = [...next.fresh ? [] : past, ...next.past].filter(one => one.to! > next.now - DAY)
      if (next.days) { days = next.days; parents = new Map(Object.entries(next.parents ?? {})); born = new Map(Object.entries(next.created ?? {})); chats = new Map(Object.entries(next.chats ?? {})) }
      state = next
      // What stands on a pod is not known before its first answer, a second or so: till then no news is better than wrong
      if (!next.machines.some(one => one.state === 'asking')) unheard = 0
      else if (!SNAPSHOT && Date.now() - (unheard ||= Date.now()) < HEAR_MS) return
      setWorld(worldOf(next, past, days, parents, born, chats))
    }
    async function look () {
      if (looking) return
      looking = true
      clearTimeout(timer)
      try {
        const answer = await fetch(`state?after=${state ? `${state.boot}-${state.seq}-${state.version}` : ''}`, { signal: AbortSignal.timeout(25000) })
        if (!answer.ok) throw new Error(await answer.text())
        const next = await answer.json() as State
        // The page itself was replaced
        if (state && next.page !== state.page) { location.reload(); return }
        missed = 0
        setLost(false)
        take(next)
      } catch (error) {
        // The server starts itself again after a change of its script, a look or two
        if ((missed += (error as Error).name === 'TimeoutError' ? 4 : 1) > 3) setLost(true)
      } finally {
        looking = false
        if (!ended) timer = setTimeout(look, document.hidden ? 30000 : unheard ? 250 : 1000)
      }
    }
    if (SNAPSHOT) { take({ ...SNAPSHOT, fresh: true }); return }
    const seen = () => { if (!document.hidden) void look() }
    document.addEventListener('visibilitychange', seen)
    void look()
    return () => { ended = true; clearTimeout(timer); document.removeEventListener('visibilitychange', seen) }
  }, [])
  return { world, lost }
}

// ---- What the reader opened ----
//
// Rows by their names, how much of a list stands, unfolded lines. Kept with the tab, since
// the page loads itself anew after a landing

// `stretches`: the stretch of a timeline a panel's commands are cut to; no `to` is up to now, a `thread` is the line's
export interface Stretch { machine: string | null, thread: string | null, from: number, to: number | null }
type Kept = { sets: Record<'opened' | 'unfolded', string[]>, shown: Record<string, number>, stretches?: Record<string, Stretch | null>, today: string | null }
const KEY = 'queue-open'
const empty: Kept = { sets: { opened: [], unfolded: [] }, shown: {}, today: null }
const stored = (): Kept => { try { const kept = JSON.parse(sessionStorage.getItem(KEY) ?? ''); return kept?.sets ? kept : empty } catch { return empty } }

// The day chosen, the order of its tasks and what is looked for stand in the page's address, so a link shows them again and
// Back returns to the day before. A saved copy has no address of its own
const isDay = (text: string, today: string) => /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text)) && text <= today
export function useAddress (name: string) {
  const read = () => SNAPSHOT ? null : new URLSearchParams(location.search).get(name)
  const [value, setValue] = useState(read)
  useEffect(() => {
    const back = () => setValue(read())
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  })
  // `step`: Back undoes it
  const write = useCallback((next: string | null, step = false) => {
    setValue(next)
    if (SNAPSHOT) return
    const url = new URL(location.href)
    if (next) url.searchParams.set(name, next)
    else url.searchParams.delete(name)
    if (url.href !== location.href) history[step ? 'pushState' : 'replaceState'](null, '', url)
  }, [name])
  return [value, write] as const
}

export function useKept (day: string | null, night: boolean) {
  const [kept, setKept] = useState(stored)
  const [named, setNamed] = useAddress('day')
  const [order, setOrder] = useAddress('order')
  // Today is chosen where the address names none, and in the morning the night; another day begins as the page does at first
  const today = day && (night ? `${day} ${NIGHT}` : day)
  if (today && kept.today !== today) setKept(kept.today?.startsWith(day!) ? { ...kept, today } : { ...empty, today })
  const first = night ? NIGHT : day
  const chosen = named && day && (isDay(named, day) || (named === NIGHT && night)) ? named : first
  // A page left open overnight shows the new day, not the one looked at before
  const began = useRef(day)
  useEffect(() => { if (began.current && day && began.current !== day) setNamed(null); began.current = day }, [day, setNamed])
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(kept)) } catch { /* forgotten with the page */ } }, [kept])
  return useMemo(() => ({
    has: (set: keyof Kept['sets'], id: string) => kept.sets[set].includes(id),
    // Whether any of the rows whose names begin so is open
    within: (start: string) => kept.sets.opened.some(one => one.startsWith(start)),
    toggle: (set: keyof Kept['sets'], id: string) => setKept(was => ({ ...was, sets: { ...was.sets, [set]: was.sets[set].includes(id) ? was.sets[set].filter(one => one !== id) : [...was.sets[set], id] } })),
    day: chosen,
    pick: (day: string) => { if (day !== chosen) setNamed(day === first ? null : day, true) },
    order,
    sort: (order: string) => setOrder(order),
    stretch: (id: string) => kept.stretches?.[id] ?? null,
    cut: (id: string, stretch: Stretch | null) => setKept(was => ({ ...was, stretches: { ...was.stretches, [id]: stretch } })),
    shown: (id: string) => kept.shown[id] ?? 0,
    show: (id: string, n: number) => setKept(was => ({ ...was, shown: { ...was.shown, [id]: n } }))
  }), [kept, chosen, first, order, setNamed, setOrder])
}

// A day that is over is asked for once, when it is first opened
export type Whole = WholeDay | 'coming' | 'failed'
export function useDays () {
  const [whole, setWhole] = useState<ReadonlyMap<string, Whole>>(new Map())
  const asked = useRef(new Set<string>())
  return useMemo(() => ({
    whole,
    load: (day: string) => {
      if (asked.current.has(day)) return
      asked.current.add(day)
      const told = (one: Whole) => setWhole(was => new Map(was).set(day, one))
      if (SNAPSHOT) { told('failed'); return }
      told('coming')
      fetch(`day/${day}`, { signal: AbortSignal.timeout(25000) })
        .then(async answer => { if (!answer.ok) throw new Error(await answer.text()); told(await answer.json()) })
        .catch(() => { asked.current.delete(day); told('failed') })
    }
  }), [whole])
}

// `lost`: the server says nothing, so what stands here is of its last word
interface Page { world: World, lost: boolean, kept: ReturnType<typeof useKept>, days: ReturnType<typeof useDays> }
export const PageContext = createContext<Page | null>(null)
export const usePage = () => useContext(PageContext)!
export const todayOf = (world: World | null) => world && dayOf(world.now)

// The period of a day, whole; asks for it when it is not here yet
export function usePeriod (day: string) {
  const { world, days } = usePage()
  const whole = days.whole.get(day)
  const period = world.dayPeriod(day, typeof whole === 'object' ? whole : undefined)
  const missing = !period
  useEffect(() => { if (missing) days.load(day) }, [missing, day, days])
  return { period, failed: whole === 'failed' }
}
