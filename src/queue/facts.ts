// What the queue's page knows and what follows from it: the server's state (scripts/queue.mjs), the tasks at work and what
// each asks of the reader, the days, what times of a pod cost. No drawing here: the page is app.tsx.

export interface Life { name: string, from: number, to: number | null, rate: number, reckoned?: boolean }
export interface Job {
  id: string
  machine: string | null
  thread: string | null
  job: string
  from: number
  to: number | null
  code?: string | null
  doing?: string
}
export interface Running extends Omit<Job, 'from' | 'to'> { since: number, usual: number | null, over: boolean, left?: number | null }
export interface Waiting { id: string, machine: string | null, thread: string | null, job: string, asked: number }
export interface Landed { at: number, hash: string, title: string | null, thread: string | null }
export interface Machine {
  name: string
  card: string | null
  rate: number
  until: number
  spent: number | null
  budget: number | null
  lives: Life[]
  idle?: { since: number, ends: number } | null
  state: 'asking' | 'works' | 'idle' | 'silent' | 'raising' | 'ended'
  since: number
}
export interface Agent { ours: boolean, status: string, since: number, wrote: number | null }
export interface PastDay { day: string, landed: Landed[], tasks: [string | null, number][], cost: number }
export interface WholeDay { jobs: Job[], lives: Life[], landed: Landed[] }
export interface State {
  now: number
  page: number
  boot: string
  seq: number
  version: string
  fresh: boolean
  past: Job[]
  days?: PastDay[]
  parents?: Record<string, string>
  agents: Record<string, Agent>
  landed: Landed[]
  commits: string | null
  machines: Machine[]
  running: Running[]
  unfetched?: Job[]
  queue: Waiting[]
}

const MIN = 60e3
const HOUR = 60 * MIN
export const DAY = 24 * HOUR
export const MOSCOW = 3 * HOUR
// A thread no agent of this machine is known for: it is at work until it has sent no command for so long
const PAUSE_MS = 5 * MIN
// An agent in its turn that has neither written nor computed for so long is asked after
const LONG_MS = 20 * MIN
// A command is asked after once it runs so many times its usual length, and so much over it
const STUCK_TIMES = 3
const STUCK_MS = 10 * MIN
// A command with no usual length is feared for on a pod this near its last moment
const ENDING_MS = 20 * MIN

// ---- Words ----

export const plural = (n: number, one: string, few: string, many: string) => n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many
export const count = (n: number, one: string, few: string, many: string) => `${n}\u00a0${plural(n, one, few, many)}`
export const long = (ms: number) => {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds}\u00a0с`
  const minutes = Math.round(seconds / 60)
  return minutes < 60 ? `${minutes}\u00a0мин` : [`${Math.floor(minutes / 60)}\u00a0ч`, minutes % 60 ? `${minutes % 60}\u00a0мин` : ''].filter(Boolean).join('\u00a0')
}
const inMoscow = (options: Intl.DateTimeFormatOptions) => { const format = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', ...options }); return (ms: number) => format.format(ms) }
export const hhmm = inMoscow({ hour: '2-digit', minute: '2-digit' })
export const longDay = inMoscow({ day: 'numeric', month: 'long' })
const weekday = inMoscow({ weekday: 'long' })
export const dayOf = (ms: number) => new Date(ms + MOSCOW).toISOString().slice(0, 10)
export const startOf = (day: string) => Date.parse(`${day}T00:00:00Z`) - MOSCOW
// Cents are summed as they are shown, so the parts make the whole
export const cents = (sum: number) => Math.round(sum * 100) / 100
export const dollars = (sum: number) => `${sum.toFixed(2).replace('.', ',')}\u00a0$`
const lower = (text: string) => text[0].toLowerCase() + text.slice(1)
export const NOBODY = 'Задача неизвестна'
export const editsOf = (n: number) => n ? count(n, 'правка', 'правки', 'правок') : 'без правок'
export const placeOf = (machine: string | null) => machine ?? 'этот компьютер'

// ---- Tasks ----

// `fact` and `order` make the message to its agent, `order` alone where the fact is of the agent itself (`own`); `more` is for
// the reader
export interface Need { bad?: boolean, head: string, state: string, fact: string, more?: string, order?: string, own?: boolean }
// What a thread does now: `works` computes, `queued` waits for a place or a card, `thinks` its agent is in its turn, `asks`
// it waits for a word of the reader, `cut` its process is gone in the middle of a turn, `trouble` its pod does not answer
export interface AtWork {
  name: string
  agent?: Agent
  running: Running[]
  heard: Running[]
  waiting: Waiting[]
  last: Job | null
  state: 'works' | 'queued' | 'thinks' | 'asks' | 'cut' | 'trouble'
  need: Need | null
}
// Of a period: a thread's commands and what it landed there
export interface Task { name: string, jobs: Job[], landed: Landed[], last: number }
// The task the operator knows, with the threads it sent
export interface Group extends Task { own: Task | null, helpers: Task[] }
export interface Period extends WholeDay { from: number, to: number, words: string }
export interface Span { from: number, to: number }
export interface Place { machine: string | null, jobs: Job[], lives: Life[], ms: number }

export const failed = (one: Job) => one.to !== null && !['0', null, undefined, 'killed'].includes(one.code)
export const failedOf = (jobs: Job[]) => jobs.filter(failed).length
export function by<T, K> (those: Iterable<T>, keyOf: (one: T) => K) {
  const map = new Map<K, T[]>()
  for (const one of those) { const key = keyOf(one); const had = map.get(key); if (had) had.push(one); else map.set(key, [one]) }
  return map
}
export const lastOf = <T, >(those: T[]) => those[those.length - 1] as T | undefined
export const lengthOf = (spans: Span[]) => spans.reduce((sum, one) => sum + one.to - one.from, 0)
export const nameOf = (one: { thread: string | null }) => one.thread ?? NOBODY
export const alone = (task: Task): Group => ({ ...task, own: task, helpers: [] })
export const noTask = (name: string, last = 0): Task => ({ name, jobs: [], landed: [], last })

export type World = ReturnType<typeof worldOf>
// Everything that follows from one state. `born` keeps the order the tasks came in
export function worldOf (state: State, past: Job[], days: PastDay[], parents: Map<string, string>, born: Map<string, number>) {
  const { now } = state
  const silentPod = (name: string | null) => state.machines.find(one => one.name === name && one.state === 'silent')
  // Up to when a command is known to have been at work: on a pod that does not answer, to its last word
  const knownTo = (one: Job | Life) => one.to ?? ('machine' in one ? Math.max(one.from, silentPod(one.machine)?.since ?? now) : now)
  const isGoing = (one: Job) => one.to === null && one.doing !== 'waits' && !silentPod(one.machine)
  const sameDay = (ms: number) => dayOf(ms) === dayOf(now)
  const since = (ms: number) => sameDay(ms) ? `с\u00a0${hhmm(ms)}` : `со\u00a0вчерашних\u00a0${hhmm(ms)}`
  const coming = (ms: number) => `${ms - now < 12 * HOUR || sameDay(ms) ? '' : dayOf(ms) === dayOf(now + DAY) ? 'завтра ' : `${longDay(ms)}, `}${hhmm(ms)}`
  const dayWords = (day: string) => day === dayOf(now) ? 'Сегодня' : day === dayOf(now - DAY) ? 'Вчера' : longDay(startOf(day))
  const dayTitle = (day: string) => { const from = startOf(day); return dayWords(day) === longDay(from) ? `${longDay(from)}, ${weekday(from)}` : `${dayWords(day)}, ${longDay(from)}` }
  // The task the operator knows: the thread that sent the one that sent this one
  const rootOf = (name: string) => {
    for (let steps = 0; parents.has(name) && steps < 8; steps++) name = parents.get(name)!
    return name
  }

  // The times of a period under any of the commands or lives
  function spansOf (those: (Job | Life)[], { from, to }: Span): Span[] {
    const spans: Span[] = []
    for (const one of [...those].sort((a, b) => a.from - b.from)) {
      const start = Math.max(from, one.from)
      const stop = Math.min(knownTo(one), to)
      if (stop <= start) continue
      const last = lastOf(spans)
      if (last && start <= last.to) last.to = Math.max(last.to, stop)
      else spans.push({ from: start, to: stop })
    }
    return spans
  }
  // What times of a pod cost: each at the rate of the machine that stood then, since a name is raised many times
  const priceOf = (spans: Span[], lives: Life[]) => spans.reduce((sum, span) => sum + lives.reduce((all, life) => all + Math.max(0, Math.min(span.to, life.to ?? now) - Math.max(span.from, life.from)) / HOUR * life.rate, 0), 0)
  // Where the commands ran, and how long
  const placesOf = (jobs: Job[], period: Period): Place[] => [...by(jobs, one => one.machine)].map(([machine, its]) => ({ machine, jobs: its, lives: period.lives.filter(one => one.name === machine), ms: lengthOf(spansOf(its, period)) }))
    .filter(one => one.ms > 0).sort((a, b) => b.ms - a.ms)
  // What each thread's time cost over a period. Those who computed on one pod at once share its price for that while, so
  // the tasks and the time it waited make what it cost
  const prices = new Map<Period, Map<string, number>>()
  function pricesOf (period: Period) {
    const known = prices.get(period)
    if (known) return known
    const told = new Map<string, number>()
    for (const [machine, jobs] of by(period.jobs, one => one.machine)) {
      if (machine === null) continue
      const lives = period.lives.filter(one => one.name === machine)
      const turns = [...by(jobs, nameOf)].flatMap(([name, its]) => spansOf(its, period).flatMap(({ from, to }) => [{ at: from, name, by: 1 }, { at: to, name, by: -1 }])).sort((a, b) => a.at - b.at)
      const here = new Set<string>()
      turns.forEach((turn, at) => {
        if (turn.by > 0) here.add(turn.name)
        else here.delete(turn.name)
        const next = turns[at + 1]
        if (!next || next.at === turn.at || !here.size) return
        const price = priceOf([{ from: turn.at, to: next.at }], lives) / here.size
        for (const name of here) told.set(name, (told.get(name) ?? 0) + price)
      })
    }
    prices.set(period, told)
    return told
  }
  const costOf = (group: Group, period: Period) => cents([...new Set([group.name, ...group.helpers.map(one => one.name)])].reduce((sum, name) => sum + (pricesOf(period).get(name) ?? 0), 0))

  // ---- Periods ----

  const allJobs = [...past, ...state.unfetched ?? [], ...state.running.map(one => ({ ...one, from: one.since, to: null }))]
  const allLives = state.machines.flatMap(one => one.lives.map(life => ({ ...life, name: one.name })))
  const lately: Period = { from: now - DAY, to: now, words: 'За 24 часа', jobs: allJobs, lives: allLives, landed: state.landed }
  // The same one each time it is asked for, so what follows from it is reckoned once
  const known = new Map<string, Period>()
  function dayPeriod (day: string, whole?: WholeDay): Period | null {
    const from = startOf(day)
    if (!known.has(day)) {
      if (day === dayOf(now)) known.set(day, { ...lately, from, words: 'Сегодня', landed: state.landed.filter(one => one.at >= from) })
      else if (whole) known.set(day, { ...whole, from, to: from + DAY, words: dayWords(day) })
    }
    return known.get(day) ?? null
  }
  function tasksOf ({ from, to, jobs, landed }: Period) {
    const tasks = new Map<string, Task>()
    const of = (name: string) => { let task = tasks.get(name); if (!task) tasks.set(name, task = noTask(name)); return task }
    for (const one of jobs) {
      if (knownTo(one) <= from || one.from >= to) continue
      const task = of(nameOf(one))
      task.jobs.push(one)
      task.last = Math.max(task.last, one.to ?? now)
    }
    for (const one of landed) { const task = of(nameOf(one)); task.landed.push(one); task.last = Math.max(task.last, one.at) }
    return tasks
  }
  const groupsOf = (tasks: Map<string, Task>): Group[] => [...by(tasks.values(), one => rootOf(one.name))].map(([name, those]) => ({
    name, own: those.find(one => one.name === name) ?? null, helpers: those.filter(one => one.name !== name).sort((a, b) => b.last - a.last),
    jobs: those.flatMap(one => one.jobs), landed: those.flatMap(one => one.landed), last: Math.max(...those.map(one => one.last))
  })).sort((a, b) => b.last - a.last)
  // Each pod of a period: how long it computed, what it cost and how much of that it waited
  const podsOf = (period: Period) => [...by(period.lives, one => one.name)].map(([name, lives]) => {
    const jobs = period.jobs.filter(one => one.machine === name)
    const busy = spansOf(jobs, period)
    const cost = cents(priceOf(spansOf(lives, period), lives))
    return { name, lives, jobs, ms: lengthOf(busy), cost, idle: Math.max(0, cost - priceOf(busy, lives)) }
  }).filter(one => one.cost > 0 || one.ms > 0).sort((a, b) => b.cost - a.cost)

  // ---- Now ----

  // How long a command still needs, by how long such ones take; null where nothing tells it
  const leftOf = (one: Running) => one.machine === null ? (typeof one.left === 'number' ? one.left * 1000 : null) : one.usual === null || one.over ? null : Math.max(0, one.usual * 1000 - (now - one.since))
  const isStuck = (one: Running) => one.over && one.usual !== null && now - one.since > STUCK_TIMES * one.usual * 1000 && now - one.since - one.usual * 1000 > STUCK_MS
  // Since when it has sent no command, nor begun its turn
  const quietFrom = (task: AtWork) => Math.max(task.last?.to ?? 0, task.agent?.since ?? 0)

  // What a task asks of the reader: `state` in its row, `words` under it, `send` what to write to its agent
  function needOf (task: AtWork): Need | null {
    if (task.state === 'trouble') {
      const pod = silentPod(task.running[0].machine)!
      return { bad: true, head: `Под ${pod.name} не отвечает`, state: 'нет связи', fact: `Под ${pod.name} не отвечает ${since(pod.since)}.`, more: `Если он ещё включён, до ${coming(pod.until)} уйдёт не больше ${dollars((pod.until - now) / HOUR * pod.rate)}.`, order: 'Проверь его и выключи, если он завис.' }
    }
    if (task.state === 'asks') return { head: 'Агент ждёт ответа', state: `ждёт вас ${long(now - task.agent!.since)}`, fact: 'Агент задал вопрос. Ответьте в его чате.' }
    if (task.state === 'cut') return { head: 'Агент закрылся посреди работы', state: 'агент пропал', own: true, fact: `Агент остановился ${sameDay(task.agent!.since) ? '' : 'вчера '}в\u00a0${hhmm(task.agent!.since)}.`, order: 'Продолжай с того же места.' }
    // A command its pod will not wait for
    for (const one of task.heard) {
      const pod = state.machines.find(its => its.name === one.machine && its.state === 'works')
      const left = leftOf(one)
      if (!pod || (left === null ? pod.until - now > ENDING_MS : left < pod.until - now)) continue
      const enough = left === null ? 'может не успеть' : `не успеет, нужно ещё около ${long(left)}`
      return { head: `Под ${pod.name} ${left === null ? 'может выключиться' : 'выключится'} раньше времени`, state: left === null ? 'может не успеть' : 'не успеет', fact: `Под ${pod.name} выключится в ${coming(pod.until)}, а ${lower(one.job)} ${enough}.`, order: 'Перенеси на другой под.' }
    }
    const stuck = task.heard.find(isStuck)
    if (stuck) {
      const [runs, usual] = [long(now - stuck.since), long(stuck.usual! * 1000)]
      return { head: `Команда идёт ${runs} вместо ${usual}`, state: 'считает долго', fact: `${stuck.job}: идёт ${runs}, обычно ${usual}.`, order: 'Проверь, не зависло ли.' }
    }
    const wrote = Math.max(quietFrom(task), task.agent?.wrote ?? now)
    if (task.state === 'thinks' && now - wrote > LONG_MS) return { head: `Агент молчит ${long(now - wrote)}`, state: `молчит ${long(now - wrote)}`, own: true, fact: `Агент ${long(now - wrote)} ничего не пишет и не считает.`, order: 'Что делаешь и что мешает?' }
    return null
  }

  const tasksLately = tasksOf(lately)
  // Whoever is at work, whatever it computed and when
  const atWork = new Map<string, AtWork>()
  const names = new Set([...state.running, ...state.queue].map(nameOf))
  for (const [name, one] of Object.entries(state.agents)) if (one.ours && one.status !== 'idle') names.add(name)
  if (now - (tasksLately.get(NOBODY)?.last ?? 0) < PAUSE_MS) names.add(NOBODY)
  for (const name of names) {
    const agent = state.agents[name] as Agent | undefined
    const running = state.running.filter(one => nameOf(one) === name)
    const heard = running.filter(one => !silentPod(one.machine))
    const waiting = state.queue.filter(one => nameOf(one) === name)
    const last = (tasksLately.get(name)?.jobs ?? []).filter(one => one.to !== null).reduce<Job | null>((a, b) => a && a.to! > b.to! ? a : b, null)
    const task: AtWork = {
      name, agent, running, heard, waiting, last, need: null,
      state: heard.some(one => one.doing !== 'waits') ? 'works' : heard.length || (waiting.length && !running.length) ? 'queued'
        : running.length ? 'trouble' : agent?.status === 'waiting' ? 'asks' : agent?.status === 'cut' ? 'cut' : 'thinks'
    }
    task.need = needOf(task)
    atWork.set(name, task)
    if (!born.has(name)) born.set(name, born.size)
  }
  const rank = (task: AtWork) => task.need?.bad ? 0 : task.need ? 1 : 2
  const workGroups = [...by(atWork.values(), one => rootOf(one.name))].map(([name, those]) => ({
    name, own: those.find(one => one.name === name) ?? null, first: Math.min(...those.map(one => born.get(one.name)!)), rank: Math.min(...those.map(rank)),
    helpers: those.filter(one => one.name !== name).sort((a, b) => rank(a) - rank(b) || born.get(a.name)! - born.get(b.name)!)
    // Whoever needs the reader stands first, else as they came
  })).sort((a, b) => a.rank - b.rank || a.first - b.first)

  function stateOf (task: AtWork): { tone: 'now' | 'error' | 'quiet', text: string } {
    if (task.state === 'works') {
      const lefts = task.heard.map(leftOf)
      const left = lefts.includes(null) ? null : Math.max(...lefts as number[])
      return { tone: 'now', text: left === null ? `считает ${long(now - Math.min(...task.heard.map(one => one.since)))}` : left < MIN ? 'считает, почти всё' : `считает, ещё ${long(left)}` }
    }
    if (task.state === 'queued') {
      const first = task.waiting[0] as Waiting | undefined
      return { tone: 'quiet', text: first ? `в очереди ${state.queue.filter(one => one.machine === first.machine).indexOf(first) + 1}-я` : 'ждёт видеокарту' }
    }
    // One that has computed nothing since its turn began is at something else
    const quiet = long(now - quietFrom(task))
    if (!task.last || task.last.to! < (task.agent?.since ?? 0)) return { tone: 'quiet', text: `работает ${quiet}` }
    return failed(task.last) ? { tone: 'error', text: `разбирает ошибку ${quiet}` } : { tone: 'quiet', text: `думает ${quiet}` }
  }
  // Where it computes, or the pod kept for it
  function podOf (task: AtWork) {
    const kept = task.last && state.machines.some(one => one.name === task.last!.machine && one.state !== 'ended') ? [task.last] : []
    const its = new Set([task.heard, task.running, task.waiting, kept].find(those => those.length)?.map(one => one.machine))
    return its.size > 1 ? count(its.size, 'под', 'пода', 'подов') : its.size ? [...its][0] ?? 'компьютер' : ''
  }

  const paid = state.machines.filter(one => !['ended', 'raising'].includes(one.state))
  const up = state.machines.filter(one => one.state !== 'ended').sort((a, b) => Number(b.state === 'silent') - Number(a.state === 'silent') || a.name.localeCompare(b.name))
  function tellPod (pod: Machine, jobs: Job[]): { tone: 'now' | 'bad' | 'warn' | 'quiet', text: string } {
    if (pod.state === 'raising') return { tone: 'quiet', text: 'включается' }
    if (pod.state === 'asking') return { tone: 'quiet', text: 'спрашиваю' }
    if (pod.state === 'silent') return { tone: 'bad', text: 'не отвечает' }
    if (pod.state === 'works') return { tone: 'now', text: 'считает' }
    if (!pod.idle) return { tone: 'quiet', text: 'простаивает' }
    // None of those at work sent its last command
    const last = jobs.filter(one => one.to !== null).reduce<Job | null>((a, b) => a && a.to! > b.to! ? a : b, null)
    if (!last || !atWork.has(nameOf(last))) return { tone: 'warn', text: `без задачи ${long(now - pod.idle.since)}` }
    return { tone: 'quiet', text: pod.idle.ends <= now ? 'выключается' : `выключится в ${coming(pod.idle.ends)}` }
  }

  // The heading: a fact, and the sign it stands by
  function verdict (): { sign: 'works' | 'thinks' | 'needs' | 'bad' | 'off', head: string, sum: string, words: string } {
    const silent = paid.filter(one => one.state === 'silent')
    const needs = [...atWork.values()].flatMap(one => one.need ?? [])
    const works = [...atWork.values()].filter(one => one.state === 'works').length
    // A thread that another sent is its helper, no task of its own
    const inWork = `${count(workGroups.length, 'задача', 'задачи', 'задач')} в работе`
    const helpers = workGroups.reduce((sum, one) => sum + one.helpers.length, 0)
    // One that no task is at work on has no row to tell of it
    const orphan = silent.find(pod => !state.running.some(one => one.machine === pod.name))
    const lost = silent.length > 1 && silent.length === paid.length
    const head = lost ? 'Поды не отвечают' : needs.length > 1 ? `Проверьте ${count(needs.length, 'агента', 'агентов', 'агентов')}` : needs.length ? needs[0].head : orphan ? `Под ${orphan.name} не отвечает`
      : atWork.size ? inWork : paid.length ? 'Задач нет, а поды включены' : 'Ничего не запущено'
    return {
      sign: silent.length ? 'bad' : needs.length ? 'needs' : works ? 'works' : atWork.size ? 'thinks' : 'off', head,
      sum: [head === inWork || !atWork.size ? '' : inWork, helpers ? count(helpers, 'помощник', 'помощника', 'помощников') : '', works ? `${works} ${plural(works, 'считает', 'считают', 'считают')}` : atWork.size ? 'никто не считает' : ''].filter(Boolean).join(', '),
      words: lost ? 'Молчат сразу все: возможно, на этом компьютере пропал интернет.' : orphan ? 'Напишите любому агенту, чтобы проверил его и выключил, если он завис.' : ''
    }
  }

  return { state, now, days, today: dayOf(now), lately, tasksLately, atWork, workGroups, up, paid, isGoing, silentPod, knownTo, rootOf, coming, dayWords, dayTitle, spansOf, priceOf, placesOf, costOf, dayPeriod, tasksOf, groupsOf, podsOf, stateOf, podOf, tellPod, verdict }
}

// ---- What is found ----

// Day by day, the tasks whose name holds the words, and those with an edit that does
export interface Found { day: string, tasks: { name: string, at: number, edits: Landed[], landed: Landed[] }[] }
// Every word asked for, in any order and by its stem: «звезда» finds «звёзды», "camera speed" finds "the camera's own speed"
const ENDING = /(иями|ями|ами|ого|его|ому|ему|ыми|ими|ией|иях|ах|ях|ов|ев|ей|ой|ый|ий|ая|яя|ое|ее|ые|ие|ам|ям|ом|ем|ую|юю|ия|ию|ии|[аяоеыиуюьй])$/
const flat = (words: string) => words.toLowerCase().replace(/ё/g, 'е')
const stem = (word: string) => { const cut = word.replace(ENDING, ''); return cut.length > 2 ? cut : word }
export function findIn (days: Pick<PastDay, 'day' | 'landed' | 'tasks'>[], text: string, rootOf: (name: string) => string): Found[] {
  const asked = flat(text).split(/[^\p{L}\p{N}.]+/u).filter(Boolean).map(stem)
  const holds = (words: string | null) => { const all = flat(words ?? ''); return asked.length > 0 && asked.every(word => all.includes(word)) }
  return days.map(({ day, landed, tasks }) => {
    const edits = by(landed.filter(one => holds(one.title)), nameOf)
    const last = new Map<string, number>()
    for (const [name, at] of [...tasks, ...landed.map(one => [one.thread, one.at] as [string | null, number])]) last.set(name ?? NOBODY, Math.max(at, last.get(name ?? NOBODY) ?? 0))
    return { day, tasks: [...last].filter(([name]) => holds(name) || edits.has(name)).sort((a, b) => b[1] - a[1]).map(([name, at]) => ({ name, at, edits: edits.get(name) ?? [], landed: landed.filter(one => nameOf(one) === name || rootOf(nameOf(one)) === name) })) }
  }).filter(one => one.tasks.length)
}
