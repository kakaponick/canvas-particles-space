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
export interface Running extends Omit<Job, 'from' | 'to'> { since: number, usual: number | null, most: number | null, over: boolean, left?: number | null }
export interface Waiting { id: string, machine: string | null, thread: string | null, job: string, asked: number }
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
// `ms`: how long its pods and this machine's card computed, `own` the card's part; `idle`: what the pods' waiting cost,
// `unknown`: what Runpod took for a time nobody wrote down, work or not
export interface PastDay { day: string, tasks: [string | null, number][], cost: number, ms: number, own: number, idle: number, unknown?: number }
export interface WholeDay { jobs: Job[], lives: Life[] }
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
  created?: Record<string, number>
  chats?: Record<string, string>
  // Dollars left on the account, where it was heard of lately; `unknown` of today, as in PastDay
  balance?: number | null
  unknown?: number
  agents: Record<string, Agent>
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
// A command is asked after once it runs so many times what nine of ten such took, and so much over it
const STUCK_TIMES = 2
const STUCK_MS = 10 * MIN
// A command with no usual length is feared for on a pod this near its last moment
const ENDING_MS = 20 * MIN
// The money left is spoken of once it ends so soon, and before the pods do; in red once a pod may be cut off within an hour
const MONEY_MS = 3 * HOUR
export const BILLING = 'https://console.runpod.io/user/billing'

// ---- Words ----

export const plural = (n: number, one: string, few: string, many: string) => n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many
export const amount = (n: number) => n.toLocaleString('ru-RU')
export const count = (n: number, one: string, few: string, many: string) => `${amount(n)}\u00a0${plural(n, one, few, many)}`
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
export const dollars = (sum: number) => sum === 0 ? '0\u00a0$' : sum > 0 && sum < 0.005 ? '<\u00a00,01\u00a0$' : `${sum.toFixed(2).replace('.', ',')}\u00a0$`
// A pod's name is not broken over a line's end
export const tied = (text: string) => text.replace(/([a-z])-(\d)/g, '$1\u2011$2')
// Quotes within quotes are the inner ones
export const quoted = (text: string) => `«${text.replace(/«/g, '„').replace(/»/g, '“')}»`
// The head of a long title: «Engine 3.1: the step keeps the matter» is Engine 3.1
export const shortly = (title: string) => { const [head] = title.split(': '); return head.length > 28 ? `${head.slice(0, 27).trimEnd()}…` : head }
// A check of many subjects by its first few
export const briefly = (job: string) => { const [name, subjects] = job.split(': '); const all = subjects?.split(', ') ?? []; return all.length > 4 ? `${name}: ${all.slice(0, 3).join(', ')} и ещё ${all.length - 3}` : job }
export const lower = (text: string) => text[0].toLowerCase() + text.slice(1)
export const NIGHT = 'night'
// Whose commands a pod waited for, where no one task had the most of it
export const SEVERAL = 'нескольких задач'
export const NOBODY = 'Неизвестная задача'

// ---- Pods' names ----

// What the operator reads for a pod. `landing` and `shared` are the agents' own words (the pod-swarm skill), so what such a
// pod is for stands in their place; a pod of a piece keeps the name it was given. `row` names it in a list, `is` and `at` in a sentence
function podOfName (name: string) {
  const [, role, number] = /^(landing|shared)(?:-(\d+))?$/.exec(name) ?? []
  const nth = number ? `\u00a0${number}` : ''
  return role === 'landing' ? { row: `Для проверок${nth}`, is: `под для проверок${nth}`, at: `на поде для проверок${nth}`, own: false }
    : role === 'shared' ? { row: `Общий${nth}`, is: `общий под${nth}`, at: `на общем поде${nth}`, own: false }
      : { row: name, is: `под ${name}`, at: `на поде ${name}`, own: true }
}
export const upper = (text: string) => text[0].toUpperCase() + text.slice(1)
export const podIs = (name: string) => podOfName(name).is
export const podAt = (name: string) => podOfName(name).at
export const placeOf = (machine: string | null) => machine === null ? 'Ваш компьютер' : podOfName(machine).row
// To an agent, who knows it by its own name alone
const podToAgent = (name: string) => podOfName(name).own ? podIs(name) : `${podIs(name)} (${name})`
export const atToAgent = (machine: string | null) => machine === null ? 'на этом компьютере' : podOfName(machine).own ? podAt(machine) : `${podAt(machine)} (${machine})`

// ---- Tasks ----

// `head` is all of it in a line, `note` the one thing more worth knowing; `send` is the message to its agent, none where the
// agent waits for words of the reader's own, and `ask` names it on the button. `to`: a page to go to, where no agent can help.
// `bad`: money or work is being lost; `pod` it is about, `soon` when it is too late
export interface Need { bad?: boolean, ask: string, to?: string, head: string, note?: string, send?: string, pod?: string, soon?: number }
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
// Of a period: a thread's commands, and when the last of them ended
export interface Task { name: string, jobs: Job[], last: number }
// The task the operator knows, with the threads it sent
export interface Group extends Task { own: Task | null, helpers: Task[] }
// `words` begins a sentence, `during` ends one
export interface Period extends WholeDay { from: number, to: number, words: string, during: string, unknown?: number }
export interface Span { from: number, to: number }
export interface Place { machine: string | null, jobs: Job[], lives: Life[], ms: number }

export const failed = (one: Job) => one.to !== null && !['0', null, undefined, 'killed'].includes(one.code)
export const failedOf = (jobs: Job[]) => jobs.filter(failed).length
export function by<T, K> (those: Iterable<T>, keyOf: (one: T) => K) {
  const map = new Map<K, T[]>()
  for (const one of those) { const key = keyOf(one); const had = map.get(key); if (had) had.push(one); else map.set(key, [one]) }
  return map
}
// One that failed and passed later is no trouble any more, be it after the period (`since`, what ran of late)
export function mendedOf (all: Job[], since: Job[]) {
  // «Проверка законов физики: море, воздух» passes for each subject it names, and a check of all of them, which names none, for any
  const partsOf = (job: string) => { const [name, subjects] = job.split(': '); return subjects ? subjects.split(', ').map(one => `${name}: ${one}`) : [name] }
  const passed = new Map<string, number>()
  for (const one of [...all, ...since]) if (one.code === '0') for (const part of partsOf(one.job)) passed.set(`${one.thread} ${part}`, Math.max(one.from, passed.get(`${one.thread} ${part}`) ?? 0))
  return (one: Job) => failed(one) && partsOf(one.job).every(part => [part, part.split(': ')[0]].some(job => (passed.get(`${one.thread} ${job}`) ?? 0) > one.from))
}
// Of the commands that failed and never passed later, the last of each
export function brokenOf (all: Job[], since: Job[]) {
  const mended = mendedOf(all, since)
  return [...by(all.filter(one => failed(one) && !mended(one)), one => `${one.thread} ${one.job}`).values()].map(those => those.reduce((a, b) => a.to! > b.to! ? a : b))
}
export const SERVICE = 'Служебные'
// What the commands are for, by the names the server gives them (NAMES in scripts/queue.mjs)
const KINDS: [string, RegExp][] = [[SERVICE, /^(Подготовка|Файлы на поде|Проверка (видеокарты|связи|пода))/], ['Проверки', /^(Проверка|Тесты|Сверка|Сравнение)/], ['Кадры и ролики', /^(Рендер|Пробные|Кадры|Картинки|Обложки|Ролик|Подгонка)/], ['Замеры', /^Замер/], ['Сборка страницы', /^Сборка/]]
const OTHER = 'Скрипты агентов'
export interface Work { kind: string, ms: number, names: [string, number][] }
export const lastOf = <T, >(those: T[]) => those[those.length - 1] as T | undefined
export const idleShare = (day: Pick<PastDay, 'cost' | 'idle'>) => day.cost > 0 ? `${Math.round(day.idle / day.cost * 100)}\u00a0%` : ''
export const lengthOf = (spans: Span[]) => spans.reduce((sum, one) => sum + one.to - one.from, 0)
export const nameOf = (one: { thread: string | null }) => one.thread ?? NOBODY
export const alone = (task: Task): Group => ({ ...task, own: task, helpers: [] })
export const noTask = (name: string, last = 0): Task => ({ name, jobs: [], last })

export type World = ReturnType<typeof worldOf>
// Everything that follows from one state. `born`, when each thread began, holds the order of the tasks
export function worldOf (state: State, past: Job[], days: PastDay[], parents: Map<string, string>, born: Map<string, number>, chats = new Map<string, string>()) {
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
  // A span's time by a key of its commands, the most first. Those that ran on one pod at once share that while, so together
  // they make the time it computed
  function sharesOf (jobs: Job[], span: Span, keyOf: (one: Job) => string) {
    const told = new Map<string, number>()
    for (const those of by(jobs, one => one.machine).values()) {
      const turns = [...by(those, keyOf)].flatMap(([key, its]) => spansOf(its, span).flatMap(({ from, to }) => [{ at: from, key, begins: true }, { at: to, key, begins: false }])).sort((a, b) => a.at - b.at)
      const here = new Set<string>()
      turns.forEach((turn, at) => {
        if (turn.begins) here.add(turn.key)
        else here.delete(turn.key)
        const next = turns[at + 1]
        if (next) for (const key of here) told.set(key, (told.get(key) ?? 0) + (next.at - turn.at) / here.size)
      })
    }
    return [...told].filter(([, ms]) => ms > 0).sort((a, b) => b[1] - a[1])
  }
  // What it went to, by kinds of command, each with its names by their number
  function worksOf (jobs: Job[], span: Span): Work[] {
    const kindOf = (one: Job) => KINDS.find(([, names]) => names.test(one.job))?.[0] ?? OTHER
    const kinds = by(jobs, kindOf)
    return sharesOf(jobs, span, kindOf).map(([kind, ms]) => ({ kind, ms, names: [...by(kinds.get(kind)!, one => one.job.split(': ')[0].replace(/^(Скрипт агента|Расчёт|Команда) /, ''))].map(([name, those]): [string, number] => [name, those.length]).sort((a, b) => b[1] - a[1]) }))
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
  const exactOf = (group: Group, period: Period) => [...new Set([group.name, ...group.helpers.map(one => one.name)])].reduce((sum, name) => sum + (pricesOf(period).get(name) ?? 0), 0)
  // How long it computed there, for how much, and up to when; one the period cut short went on
  const tellTask = (group: Group, period: Period) => ({
    ms: placesOf(group.jobs, period).reduce((sum, one) => sum + one.ms, 0), price: priceOfTask(group, period),
    time: period.to === now ? [group, ...group.helpers].some(one => atWork.has(one.name)) ? 'в работе' : `до ${hhmm(group.last)}` : group.jobs.some(one => knownTo(one) > period.to) ? 'и дальше' : `до ${hhmm(group.last).replace('00:00', '24:00')}`
  })
  const costOf = (group: Group, period: Period) => cents(exactOf(group, period))

  // Its price in words: what the computer itself did is free
  const priceOfTask = (group: Group, period: Period) => { const cost = costOf(group, period); return cost > 0 ? dollars(cost) : group.jobs.some(one => one.machine !== null) ? period.lives.length ? dollars(0.001) : '' : period.lives.length ? '0\u00a0$' : '' }

  // ---- Periods ----

  const allJobs = [...past, ...state.unfetched ?? [], ...state.running.map(one => ({ ...one, from: one.since, to: null }))]
  const allLives = state.machines.flatMap(one => one.lives.map(life => ({ ...life, name: one.name })))
  const lately: Period = { from: now - DAY, to: now, words: 'За 24 часа', during: 'за 24 часа', jobs: allJobs, lives: allLives }
  const cutOf = (from: number, to: number) => ({ from, to, lives: allLives, jobs: allJobs.filter(one => knownTo(one) > from && one.from < to) })
  // The same one each time it is asked for, so what follows from it is reckoned once
  const known = new Map<string, Period>()
  // In the morning the night is a period too, over the midnight that parts it into two days
  const midnight = startOf(dayOf(now))
  if (now >= midnight + 5 * HOUR && now < midnight + 12 * HOUR) {
    const night = cutOf(midnight - 2 * HOUR, Math.min(now, midnight + 8 * HOUR))
    if (night.jobs.length > 0) known.set(NIGHT, { ...night, words: 'За ночь', during: 'за ночь' })
  }
  function dayPeriod (day: string, whole?: WholeDay): Period | null {
    const from = startOf(day)
    if (!known.has(day)) {
      if (day === dayOf(now)) known.set(day, { ...cutOf(from, now), words: 'Сегодня', during: 'за день', unknown: state.unknown })
      else if (whole) known.set(day, { ...whole, from, to: from + DAY, words: dayWords(day), during: 'за день', unknown: days.find(one => one.day === day)?.unknown })
    }
    return known.get(day) ?? null
  }
  function tasksOf ({ from, to, jobs }: Period) {
    const tasks = new Map<string, Task>()
    const of = (name: string) => { let task = tasks.get(name); if (!task) tasks.set(name, task = noTask(name)); return task }
    for (const one of jobs) {
      if (knownTo(one) <= from || one.from >= to) continue
      const task = of(nameOf(one))
      task.jobs.push(one)
      task.last = Math.max(task.last, one.to ?? now)
    }
    return tasks
  }
  const groupsOf = (tasks: Map<string, Task>): Group[] => [...by(tasks.values(), one => rootOf(one.name))].map(([name, those]) => ({
    name, own: those.find(one => one.name === name) ?? null, helpers: those.filter(one => one.name !== name).sort((a, b) => b.last - a.last),
    jobs: those.flatMap(one => one.jobs), last: Math.max(...those.map(one => one.last))
  })).sort((a, b) => b.last - a.last)
  // Each pod of a period: how long it computed, what it cost and how much of that it waited
  const podsOf = (period: Period) => [...by(period.lives, one => one.name)].map(([name, lives]) => {
    const jobs = period.jobs.filter(one => one.machine === name)
    const busy = spansOf(jobs, period)
    const cost = cents(priceOf(spansOf(lives, period), lives))
    // Whose commands it stood idle for, by the time: of the one before the pause, else of the first to come
    const waits = new Map<string, number>()
    const wait = (one: Job | undefined, ms: number) => { if (one && ms > 0) waits.set(rootOf(nameOf(one)), (waits.get(rootOf(nameOf(one))) ?? 0) + ms) }
    const ends = jobs.filter(one => one.to !== null).sort((a, b) => b.to! - a.to!)
    for (const life of spansOf(lives, period)) {
      const inside = busy.filter(one => one.to > life.from && one.from < life.to)
      const pauses = inside.map((one, at) => ({ from: one.to, to: inside[at + 1]?.from ?? life.to }))
      for (const { from, to } of pauses) wait(ends.find(one => one.to! <= from), to - from)
      if (inside.length) wait(jobs.reduce<Job | undefined>((a, b) => b.from < life.from || (a && a.from <= b.from) ? a : b, undefined), inside[0].from - life.from)
    }
    const [most] = [...waits].sort((a, b) => b[1] - a[1])
    const after = !most ? '' : most[1] >= 0.6 * [...waits.values()].reduce((sum, ms) => sum + ms, 0) ? most[0] : SEVERAL
    return { name, lives, jobs, after, ms: lengthOf(busy), cost, idle: Math.max(0, cost - priceOf(busy, lives)) }
  }).filter(one => one.cost > 0 || one.ms > 0).sort((a, b) => b.cost - a.cost)

  // A day in figures, by the same sums as its rows: what the tasks did not take the pods waited
  type DayTold = Omit<PastDay, 'day' | 'tasks'> & { tasks: number, pods: number }
  const tolds = new Map<Period, DayTold>()
  const tellDay = (period: Period) => { const told = tolds.get(period) ?? reckonDay(period); tolds.set(period, told); return told }
  function reckonDay (period: Period): DayTold {
    const places = placesOf(period.jobs, period)
    const pods = podsOf(period)
    const groups = groupsOf(tasksOf(period))
    const cost = cents(pods.reduce((sum, one) => sum + one.cost, period.unknown ?? 0))
    const lasts = (those: Place[]) => those.reduce((sum, one) => sum + one.ms, 0)
    return { ms: lasts(places), own: lasts(places.filter(one => one.machine === null)), cost, unknown: period.unknown ?? 0, idle: Math.max(0, cents(cost - (period.unknown ?? 0) - groups.reduce((sum, one) => sum + costOf(one, period), 0))), tasks: groups.length, pods: pods.length }
  }
  // Hour by hour, what the pods' work and their waiting cost
  function hoursOf (period: Period) {
    const names = [...by(period.lives, one => one.name)].map(([name, lives]) => ({ lives, stood: spansOf(lives, period), busy: spansOf(period.jobs.filter(one => one.machine === name), period) }))
    return Array.from({ length: Math.ceil((period.to - period.from) / HOUR) }, (_, index) => {
      const hour = { from: period.from + index * HOUR, to: Math.min(period.to, period.from + (index + 1) * HOUR) }
      const within = (spans: Span[]) => spans.map(one => ({ from: Math.max(one.from, hour.from), to: Math.min(one.to, hour.to) })).filter(one => one.to > one.from)
      const cost = names.reduce((sum, one) => sum + priceOf(within(one.stood), one.lives), 0)
      const busy = names.reduce((sum, one) => sum + priceOf(within(one.busy), one.lives), 0)
      return { ...hour, busy, idle: Math.max(0, cost - busy) }
    })
  }

  // ---- Now ----

  // How long a command still needs, by how long such ones take; null where nothing tells it, or it is past that already
  const leftOf = (one: Running) => one.machine === null ? (typeof one.left === 'number' ? one.left * 1000 : null) : one.usual === null || now - one.since >= one.usual * 1000 ? null : one.usual * 1000 - (now - one.since)
  const isStuck = (one: Running) => one.over && one.most !== null && now - one.since > STUCK_TIMES * one.most * 1000 && now - one.since - one.most * 1000 > STUCK_MS
  const stuckOf = (one: Running) => `считает ${long(now - one.since)}, обычно до ${long(one.most! * 1000)}`
  // The command that has the longest to go stands for those beside it
  const byLeft = (a: Running, b: Running) => (leftOf(b) ?? Number.MAX_VALUE) - (leftOf(a) ?? Number.MAX_VALUE) || a.since - b.since
  // Since when it has sent no command, nor begun its turn
  const quietFrom = (task: AtWork) => Math.max(task.last?.to ?? 0, task.agent?.since ?? 0)

  // Whether its pod goes out before the command is through
  const isCut = (one: Running, pod: Machine) => { const left = leftOf(one); return left === null ? pod.until - now <= ENDING_MS : left >= pod.until - now }
  const silence = (pod: Machine): Need => ({
    bad: true, ask: 'Попросить проверить', pod: pod.name, head: `${upper(podIs(pod.name))} не отвечает ${long(now - pod.since)}`, note: `сам выключится в ${coming(pod.until)}`,
    send: `${upper(podToAgent(pod.name))} не отвечает ${since(pod.since)}. Проверь его и выключи, если он завис.`
  })
  // What a task asks of the reader
  function needOf (task: AtWork): Need | null {
    if (task.state === 'trouble') return silence(silentPod(task.running[0].machine)!)
    if (task.state === 'asks') return { ask: 'Ответить', head: 'Агент ждёт вашего ответа', note: long(now - task.agent!.since) }
    if (task.state === 'cut') return { ask: 'Попросить продолжить', head: 'Агент остановился посреди работы', note: `${sameDay(task.agent!.since) ? '' : 'вчера '}в\u00a0${hhmm(task.agent!.since)}`, send: 'Продолжай с того же места.' }
    // A command its pod will not wait for
    for (const one of [...task.heard].sort(byLeft)) {
      const pod = state.machines.find(its => its.name === one.machine && its.state === 'works')
      const left = leftOf(one)
      if (!pod || !isCut(one, pod)) continue
      return {
        bad: true, ask: 'Попросить перенести', pod: pod.name, soon: pod.until, head: `${upper(podIs(pod.name))} выключится через ${long(pod.until - now)}, работа ${left === null ? 'может не успеть' : 'не успеет'}`, note: left === null ? undefined : `нужно ещё ${long(left)}`,
        send: `${upper(podToAgent(pod.name))} выключится в ${coming(pod.until)}, а ${lower(briefly(one.job))} ${left === null ? 'может не успеть' : `не успеет, нужно ещё около ${long(left)}`}. Перенеси работу на другой под.`
      }
    }
    const stuck = task.heard.find(isStuck)
    if (stuck) return { ask: 'Попросить проверить', pod: stuck.machine ?? undefined, head: `${briefly(stuck.job)}: ${long(now - stuck.since)} вместо ${long(stuck.most! * 1000)}`, note: stuck.machine ? podIs(stuck.machine) : 'ваш компьютер', send: `${briefly(stuck.job)}: ${stuckOf(stuck)}. Проверь, не зависло ли.` }
    const wrote = Math.max(quietFrom(task), task.agent?.wrote ?? now)
    if (task.state === 'thinks' && now - wrote > LONG_MS) return { ask: 'Спросить, что мешает', head: `Агент молчит ${long(now - wrote)}`, send: 'Что делаешь и что мешает?' }
    return null
  }

  // Where it computes, or the pod kept for it
  function placesNow (task: AtWork) {
    const kept = task.last && state.machines.some(one => one.name === task.last!.machine && one.state !== 'ended') ? [task.last] : []
    return new Set([task.heard, task.running, task.waiting, kept].find(those => those.length)?.map(one => one.machine))
  }

  const tasksLately = tasksOf(lately)
  // Whoever is at work, whatever it computed and when; `atWork` are those whose work is on a pod or on this machine's card
  const active = new Map<string, AtWork>()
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
    active.set(name, task)
    if (!born.has(name)) born.set(name, now)
  }
  const near = [...active.values()].filter(one => placesNow(one).size > 0 || now - (one.last?.to ?? 0) < PAUSE_MS)
  // One whose helpers compute is on the page with them
  const roots = new Set(near.map(one => rootOf(one.name)))
  const atWork = new Map([...active].filter(([name, one]) => near.includes(one) || roots.has(name)))
  const rank = (task: AtWork) => task.need?.soon ? 0 : task.need?.bad ? 1 : task.need ? 2 : 3
  const workGroups = [...by(atWork.values(), one => rootOf(one.name))].map(([name, those]) => ({
    name, own: those.find(one => one.name === name) ?? null, first: born.get(name) ?? now, rank: Math.min(...those.map(rank)),
    helpers: those.filter(one => one.name !== name).sort((a, b) => rank(a) - rank(b) || born.get(a.name)! - born.get(b.name)!)
    // Whoever needs the reader stands first, else as they came
  })).sort((a, b) => a.rank - b.rank || a.first - b.first)

  // Whoever needs the reader, by how soon it is too late, then by what it costs
  const needy = [...atWork.values()].filter(one => one.need).sort((a, b) => (a.need!.soon ?? Infinity) - (b.need!.soon ?? Infinity) || rank(a) - rank(b) || born.get(a.name)! - born.get(b.name)!)

  // Its last command failed, and in this very turn: that is what it is at
  const mendingOf = (task: AtWork) => task.state === 'thinks' && task.last && task.last.to! >= (task.agent?.since ?? 0) && failed(task.last) && !mendedOf(tasksLately.get(task.name)?.jobs ?? [], [])(task.last) ? task.last : null
  function stateOf (task: AtWork): { tone: 'now' | 'quiet' | 'off', text: string } {
    if (task.state === 'works') {
      const vague = task.heard.filter(one => leftOf(one) === null).sort((a, b) => a.since - b.since)[0] as Running | undefined
      if (vague) {
        const [runs, most] = [now - vague.since, (vague.most ?? Infinity) * 1000]
        return { tone: 'now', text: `считает уже ${long(runs)}${runs > 1.25 * most && runs - most > MIN ? `, обычно до ${long(most)}` : ''}` }
      }
      const left = Math.max(...task.heard.map(one => leftOf(one)!))
      return { tone: 'now', text: left < MIN ? 'считает, осталось меньше минуты' : `считает, осталось ${long(left)}` }
    }
    if (task.state === 'queued') {
      const first = task.waiting[0] as Waiting | undefined
      const ahead = first ? state.queue.filter(one => one.machine === first.machine).indexOf(first) : 0
      return { tone: 'off', text: !first ? 'ждёт видеокарту' : ahead ? `в очереди, перед ней ${ahead}` : 'следующая в очереди' }
    }
    const word = mendingOf(task) ? 'разбирает ошибку' : 'работает'
    const quiet = now - quietFrom(task)
    return { tone: 'quiet', text: quiet < MIN ? word : `${word} ${long(quiet)}` }
  }

  const paid = state.machines.filter(one => !['ended', 'raising'].includes(one.state))
  const jobAt = (machine: string | null) => {
    const its = state.running.filter(one => one.machine === machine).sort(byLeft)
    return its.length ? `${briefly(its[0].job)}${its.length > 1 ? ` и ещё ${its.length - 1}` : ''}` : ''
  }
  // `text` is the state, `more` when it ends
  function tellPod (pod: Machine, jobs: Job[]): { tone: 'now' | 'bad' | 'warn' | 'note' | 'quiet' | 'off', text: string, more?: string } {
    if (pod.state === 'raising') return { tone: 'quiet', text: 'включается' }
    if (pod.state === 'asking') return { tone: 'quiet', text: 'подключается' }
    if (pod.state === 'silent') return { tone: 'bad', text: 'не отвечает', more: since(pod.since) }
    const stuck = state.running.find(one => one.machine === pod.name && isStuck(one))
    if (pod.state === 'works') return state.running.some(one => one.machine === pod.name && isCut(one, pod)) ? { tone: 'warn', text: `выключится в ${coming(pod.until)}`, more: 'раньше, чем закончит' }
      : stuck ? { tone: 'warn', text: `считает ${long(now - stuck.since)}`, more: `обычно до ${long(stuck.most! * 1000)}` } : { tone: 'now', text: 'считает' }
    if (!pod.idle) return { tone: 'note', text: 'простой' }
    // None of those at work sent its last command
    const last = jobs.filter(one => one.to !== null).reduce<Job | null>((a, b) => a && a.to! > b.to! ? a : b, null)
    if (pod.idle.ends <= now) return { tone: 'note', text: 'выключается' }
    return { tone: 'note', text: last && active.has(nameOf(last)) ? 'простой' : 'простой, без задачи', more: `выключится в ${coming(pod.idle.ends)}` }
  }

  // This machine's own graphics card: a place among the pods that costs nothing and never ends
  function tellCard (): { tone: 'own' | 'off', text: string } {
    return state.running.some(one => one.machine === null) ? { tone: 'own', text: 'считает' } : { tone: 'off', text: 'свободен' }
  }

  // Those that need the reader first, then by name, so that a row stays where it was
  const lastOn = (pod: Machine) => allJobs.filter(one => one.machine === pod.name)
  const TONES = ['bad', 'warn']
  const placeAt = new Map(state.machines.map(one => [one, TONES.indexOf(tellPod(one, lastOn(one)).tone) + 1 || 9]))
  const up = state.machines.filter(one => one.state !== 'ended').sort((a, b) => placeAt.get(a)! - placeAt.get(b)! || a.name.localeCompare(b.name))

  // Whose a pod is, by the same reckoning as the rows of the tasks, else of the one at work that sent its last command
  function whoseOf (machine: string | null, jobs: Job[]) {
    // A pod that waits is paid for and waits for somebody; this computer is simply free
    if (machine === null && !state.running.some(one => one.machine === null)) return ''
    const its = [...atWork.values()].filter(one => placesNow(one).has(machine)).map(one => one.name)
    if (its.length) return its.length > 1 ? its.map(shortly).join(', ') : its[0]
    const last = jobs.filter(one => one.to !== null).reduce<Job | null>((a, b) => a && a.to! > b.to! ? a : b, null)
    return last && active.has(nameOf(last)) ? nameOf(last) : ''
  }

  // What stands before one that waits for a place
  function queuedBehind (task: AtWork) {
    if (task.state !== 'queued' || !task.waiting.length) return ''
    const { machine } = task.waiting[0]
    const first = state.running.filter(one => one.machine === machine).sort((a, b) => a.since - b.since)[0] as Running | undefined
    return `${machine ? `Ждёт места ${podAt(machine)}` : 'Ждёт видеокарту вашего компьютера'}.${first ? ` Сейчас там ${lower(first.job)}, уже ${long(now - first.since)}.` : ''}`
  }
  // Where a press writes to its agent: T3 opens the chat with the words in its field and sends nothing. With no chat, a new one
  const chatOf = (name: string | null, words = '') => {
    const chat = name === null ? 't3code://new' : chats.get(name)
    return chat && `${chat}${words && `?prompt=${encodeURIComponent(words)}`}`
  }
  // All that is asked of the reader, the most pressing first. A pod that does not answer is asked after once, of any one of
  // those who compute there, or of any agent where nobody does (`name` null)
  const silentPods = paid.filter(one => one.state === 'silent')
  // Without money Runpod turns every pod off, whatever it computes
  function moneyNeed (): Need | null {
    if (typeof state.balance !== 'number') return null
    // The pods go out one after another, and the money lasts the longer for it
    let [money, at, left] = [Math.max(0, state.balance), now, Infinity]
    const ends = paid.map(one => ({ rate: one.rate, to: Math.max(now, Math.min(one.until, one.idle?.ends ?? Infinity)) })).sort((a, b) => a.to - b.to)
    for (const [index, { to }] of ends.entries()) {
      const rate = ends.slice(index).reduce((sum, one) => sum + one.rate, 0)
      const spent = rate * (to - at) / HOUR
      if (spent >= money && rate) { left = at + money / rate * HOUR - now; break }
      money -= spent
      at = to
    }
    if (left > MONEY_MS) return null
    return { bad: left < HOUR, ask: 'Пополнить баланс', to: BILLING, soon: now + left, head: left < MIN ? 'Деньги на Runpod кончились' : `Денег на Runpod хватит на ${long(left)}`, note: `на балансе ${dollars(cents(state.balance))}, потом поды выключатся` }
  }
  const money = moneyNeed()
  const asked: { need: Need, name: string | null }[] = [
    ...needy.filter((one, at) => !silentPod(one.need!.pod ?? null) || needy.findIndex(other => other.need!.pod === one.need!.pod) === at).map(one => ({ need: one.need!, name: one.name })),
    ...silentPods.filter(pod => !needy.some(one => one.need!.pod === pod.name)).map(pod => ({ need: silence(pod), name: null }))
  ]
  // Before all that costs less than it, or later
  const after = asked.reduce((last, { need }, at) => need.bad && (need.soon ?? 0) < (money?.soon ?? 0) ? at : last, -1)
  if (money) asked.splice(after + 1, 0, { need: money, name: null })
  // Those at work with no pod under them: they wait for a place, or think; whoever needs the reader is told of already
  const loose = [...atWork.values()].filter(one => !one.need && (one.state === 'queued' || ![...placesNow(one)].some(machine => machine === null ? one.running.length > 0 : up.some(pod => pod.name === machine)))).sort((a, b) => born.get(a.name)! - born.get(b.name)!)
  // How much of the last hour it computed, of the time it stood
  function loadOf (machine: string | null) {
    const from = Math.max(now - HOUR, machine === null ? 0 : lastOf(state.machines.find(one => one.name === machine)!.lives)?.from ?? now)
    return from < now ? Math.min(1, lengthOf(spansOf(allJobs.filter(one => one.machine === machine), { from, to: now })) / (now - from)) : 0
  }
  // The pods in figures: how many compute, what an hour of them costs, when the last was turned off
  function tellNow () {
    const sum = (those: Machine[]) => cents(those.reduce((all, one) => all + cents(one.rate), 0))
    const ends = state.machines.flatMap(one => one.lives.map(life => life.to ?? 0))
    return { works: up.filter(one => one.state === 'works').length, rate: sum(paid), idle: sum(paid.filter(one => one.state === 'idle')), silent: silentPods.length, mute: sum(silentPods), raising: up.filter(one => one.state === 'raising').length, card: state.running.some(one => one.machine === null), off: ends.length ? since(Math.max(...ends)) : '' }
  }

  // The heading: a fact, and the sign it stands by
  function verdict (): { sign: 'works' | 'thinks' | 'needs' | 'bad' | 'off', head: string, words: string } {
    const silent = paid.filter(one => one.state === 'silent')
    const needs = [...atWork.values()].flatMap(one => one.need ?? [])
    const works = [...atWork.values()].filter(one => one.state === 'works').length
    const first = Math.min(...needs.map(one => one.soon ?? Infinity))
    // One that waits for its helpers has a row too
    const rows = workGroups.reduce((sum, one) => sum + 1 + one.helpers.length, 0)
    // A thread that another sent is its helper, no task of its own
    const sent = rows - workGroups.length
    const inWork = `${count(workGroups.length, 'задача', 'задачи', 'задач')}${sent ? ` и ${count(sent, 'помощник', 'помощника', 'помощников')}` : ''} в работе`
    // One that no task is at work on has no row to tell of it
    const orphan = silent.find(pod => !state.running.some(one => one.machine === pod.name))
    const lost = silent.length > 1 && silent.length === paid.length
    const head = lost ? 'Поды не отвечают' : needs.length > 1 ? `Вас ${plural(needs.length, 'ждёт', 'ждут', 'ждут')} ${count(needs.length, 'чат', 'чата', 'чатов')}${first < Infinity ? `, первым ${shortly([...atWork.values()].find(one => one.need?.soon === first)!.name)}: под выключится в ${coming(first)}` : ''}` : needs.length ? needs[0].head : orphan ? `${upper(podIs(orphan.name))} не отвечает`
      : atWork.size ? inWork : paid.length ? 'Поды включены, но на них никто не считает' : 'Сейчас никто не считает'
    return {
      sign: silent.length ? 'bad' : needs.length ? 'needs' : works ? 'works' : atWork.size ? 'thinks' : 'off', head,
      words: lost ? 'Не отвечают сразу все поды: возможно, на вашем компьютере пропал интернет.' : orphan ? 'Ни одна задача на нём не считала. Попросите любого агента проверить под и выключить, если он завис.' : ''
    }
  }

  // How long nine of ten such commands take, of one at work far beyond it
  const slow = new Map(state.running.filter(isStuck).map(one => [one.id, long(one.most! * 1000)]))
  return { state, now, slow, days, today: dayOf(now), lately, tasksLately, atWork, up, isGoing, silentPod, knownTo, rootOf, coming, dayWords, dayTitle, spansOf, sharesOf, worksOf, priceOf, placesOf, exactOf, priceOfTask, tellDay, hoursOf, dayPeriod, tasksOf, groupsOf, podsOf, mendingOf, stateOf, tellTask, tellPod, tellCard, jobAt, whoseOf, asked, chatOf, loose, loadOf, tellNow, queuedBehind, verdict }
}

// ---- What is found ----

// Day by day, the tasks whose name holds the words
export interface Found { day: string, tasks: { name: string, at: number }[] }
// Every word asked for, in any order and by its stem: «звезда» finds «звёзды», "camera speed" finds "the camera's own speed"
const ENDING = /(иями|ями|ами|ого|его|ому|ему|ыми|ими|ией|иях|ах|ях|ов|ев|ей|ой|ый|ий|ая|яя|ое|ее|ые|ие|ам|ям|ом|ем|ую|юю|ия|ию|ии|[аяоеыиуюьй])$/
const flat = (words: string) => words.toLowerCase().replace(/ё/g, 'е')
// A name with a number in it, «eng-4» or «3.1», is looked for from its beginning on, not within another
const askedOf = (text: string) => (flat(text).match(/[\p{L}\p{N}](?:[\p{L}\p{N}.-]*[\p{L}\p{N}])?/gu) ?? []).map(word => new RegExp(`${/\d/.test(word) ? '(?<![\\p{L}\\p{N}])' : ''}${stem(word).replace(/\./g, '\\.')}`, 'u'))
const stem = (word: string) => { const cut = word.replace(ENDING, ''); return cut.length > 2 ? cut : word }
// The words of a title that hold what was asked, for the eye to find them
export function partsOf (words: string, text: string): { text: string, found: boolean }[] {
  const asked = askedOf(text)
  return words.split(/([\p{L}\p{N}][\p{L}\p{N}.-]*)/u).filter(Boolean).map(text => ({ text, found: asked.some(one => one.test(flat(text))) }))
}
export function findIn (days: Pick<PastDay, 'day' | 'tasks'>[], text: string): Found[] {
  const asked = askedOf(text)
  const holds = (words: string) => { const all = flat(words); return asked.length > 0 && asked.every(one => one.test(all)) }
  return days.map(({ day, tasks }) => ({ day, tasks: tasks.map(([name, at]) => ({ name: name ?? NOBODY, at })).filter(one => holds(one.name)).sort((a, b) => b.at - a.at) })).filter(one => one.tasks.length)
}
