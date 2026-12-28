// The days behind today for the queue's page (queue.mjs), from the logs of the pods and of this machine's turns: an index
// of them all, small enough to be held by a page and searched, and one day whole when it is opened.
// A day is Moscow's, from midnight to midnight, and never changes once it is over.
import { podsLog } from './pod_queue.mjs'
import { billNow } from './queue_bill.mjs'
import { DAY_MS, lifeTold, livesNow } from './queue_pods.mjs'
import { readLog } from './turn.mjs'

const MOSCOW_MS = 3 * 3600e3
export const dayOf = ms => new Date(ms + MOSCOW_MS).toISOString().slice(0, 10)
export const startOf = day => Date.parse(`${day}T00:00:00Z`) - MOSCOW_MS

// A command of either log as the page has it (pastSince)
const jobsOf = (from, to, onPod, turn) => [
  ...podsLog(from).filter(one => Date.parse(one.began) < to).map(one => ({ id: `${one.pod} ${one.id}`, machine: one.pod, from: Date.parse(one.began), to: Date.parse(one.ended), code: one.code, ...onPod(one) })),
  ...readLog('turns.jsonl', from).filter(one => one.kind !== 'ready' && Date.parse(one.taken) < to).map(one => ({ id: `${one.pid} ${one.taken}`, machine: null, from: Date.parse(one.taken), to: Date.parse(one.given), code: '0', ...turn(one) }))]

// The time under any of the spans of one place
function covered (spans) {
  let [sum, end] = [0, -Infinity]
  for (const [from, to] of [...spans].sort((a, b) => a[0] - b[0])) { if (to > end) { sum += to - Math.max(from, end); end = to } }
  return sum
}

// What the bill of a day holds past the pods known by their orders and commands (`stood`, their lives cut to the day): the
// first pods stood before and after their commands, and nobody wrote when
function unknownOf (day, stood) {
  const known = new Set(stood.map(life => life.id))
  const more = Object.entries(billNow().days[day] ?? {}).reduce((sum, [id, usd]) => known.has(id) ? sum : sum + usd, 0)
  const guessed = stood.reduce((sum, life) => life.reckoned ? sum + (life.to - life.from) / 3600e3 * life.rate : sum, 0)
  return Math.round(Math.max(0, more - guessed) * 100) / 100
}
export function unknownToday (now) {
  const from = startOf(dayOf(now))
  return unknownOf(dayOf(now), livesNow(now).map(lifeTold).filter(one => (one.to ?? now) > from).map(one => ({ ...one, from: Math.max(from, one.from), to: one.to ?? now })))
}

// Of every day that is over: whose commands ran and when the last ended, how long its pods and this machine's card computed
// (`ms`, the card's part of it `own`), what the pods cost and how much of that they waited (`idle`), and what no pod is known for (`unknown`). It changes with
// the day, with the bill, and as threads get their names (`named`)
let index = { version: null, days: [] }
export function daysNow (now, threadOf, named) {
  const today = dayOf(now)
  const version = `${today.replaceAll('-', '')}.${named}.${billNow().at}`
  if (version === index.version) return index
  const days = new Map()
  const of = ms => { const day = dayOf(ms); if (!days.has(day)) days.set(day, { day, tasks: new Map(), pods: new Map(), spans: new Map(), stood: [] }); return days.get(day) }
  for (const one of [...podsLog(0), ...readLog('turns.jsonl').filter(turn => turn.kind !== 'ready')]) {
    const at = Date.parse(one.ended ?? one.given)
    const thread = threadOf(one.session, one.checkout)
    for (let from = Date.parse(one.began ?? one.taken); ; from = startOf(dayOf(from)) + DAY_MS) {
      const { tasks, spans } = of(Math.min(from, at))
      const ends = Math.min(at, startOf(dayOf(Math.min(from, at))) + DAY_MS)
      tasks.set(thread, Math.max(ends, tasks.get(thread) ?? 0))
      const place = one.pod ?? ''
      spans.set(place, [...spans.get(place) ?? [], [from, ends]])
      if (ends === at) break
    }
  }
  for (const life of livesNow(now).map(lifeTold)) {
    for (let from = life.from; from < (life.to ?? now); from = startOf(dayOf(from)) + DAY_MS) {
      const { pods, stood } = of(from)
      const to = Math.min(life.to ?? now, startOf(dayOf(from)) + DAY_MS)
      pods.set(life.name, (pods.get(life.name) ?? 0) + (to - from) / 3600e3 * life.rate)
      stood.push({ ...life, from, to })
    }
  }
  index = { version, days: [...days.values()].filter(one => one.day !== today).sort((a, b) => b.day.localeCompare(a.day))
    // Each pod in whole cents, as an opened day shows them, so the parts make the sum
    .map(({ pods, spans, stood, ...one }) => {
      const unknown = unknownOf(one.day, stood)
      const cost = ([...pods.values()].reduce((sum, cost) => sum + Math.round(cost * 100), 0) + Math.round(unknown * 100)) / 100
      const busy = stood.reduce((sum, life) => sum + covered((spans.get(life.name) ?? []).map(([from, to]) => [Math.max(from, life.from), Math.min(to, life.to)]).filter(([from, to]) => to > from)) / 3600e3 * life.rate, 0)
      return { ...one, tasks: [...one.tasks], ms: [...spans.values()].reduce((sum, those) => sum + covered(those), 0), own: covered(spans.get('') ?? []), cost, unknown, idle: Math.max(0, cost - unknown - busy) }
    }) }
  return index
}

export function dayWhole (day, now, onPod, turn) {
  const [from, to] = [startOf(day), startOf(day) + DAY_MS]
  return {
    day, jobs: jobsOf(from, to, onPod, turn),
    lives: livesNow(now).map(lifeTold).filter(one => one.from < to && (one.to ?? now) > from)
  }
}
