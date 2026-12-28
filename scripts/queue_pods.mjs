// The rented pods for the queue's page (queue.mjs): each with the times it stood, what it does now, when it ends by itself
// and what it cost, and every command that ran there over the last day. Only read: a pod is asked, never kept up.
import fs from 'node:fs'
import path from 'node:path'
import { billedOf } from './queue_bill.mjs'
import { DIR, folder, isGone, isShared, jobsAt, look, podsLog, readJson, standing } from './pod_queue.mjs'
import { hourly, lastMoment, rented, yesOf } from './pod_yes.mjs'
import { LOGS, alive, readLog } from './turn.mjs'

export const DAY_MS = 24 * 3600e3
// How often a pod is asked while somebody looks: a question is a connection of its own over the network
const ASK_MS = 10000
// A command sent this long before a pod was asked may be missing from its answer
const COMING_MS = 15000
// A pod whose yes is forgotten told no idle time: `up` gives this one where none is named
const IDLE_MIN = 5
const LIVES_MS = 10000
// The pods' own small files, read together: a pod raised or ended by hand shows so much later
const FILES_MS = 3000
// A question lost once is the network's; a pod is `silent` after two and so long since the first of them
const SILENT_MS = 30000
// What a pod said so long ago, while nobody looked, says nothing of now
const OLD_MS = 60000
// How long a command that ended on its pod, its result not fetched, is told of
const UNFETCHED_MS = 5 * 60e3
// A life that ended so long ago changes no more
const SETTLED_MS = 3600e3

// A pod with no order in the log stood on between commands no farther apart than this
const UNLOGGED_IDLE_MS = 10 * 60e3

const NAME = /^[a-z0-9-]{1,24}$/
let files = { at: 0, up: [], yes: new Map(), raising: [] }
function filesNow () {
  if (Date.now() - files.at < FILES_MS) return files
  let names = []
  try { names = fs.readdirSync(DIR).filter(name => NAME.test(name)) } catch { /* no pod yet */ }
  const raising = names.filter(name => { const pid = Number(readJson(path.join(folder(name), 'raising'))); return pid > 0 && alive(pid) })
  files = { at: Date.now(), up: standing(), yes: new Map(names.map(name => [name, yesOf(name)]).filter(([, yes]) => yes)), raising }
  return files
}
const upNow = () => filesNow().up.filter(pod => !gone.has(pod.id) && Date.now() < pod.until)

// What each pod said last (`told`, at `at`), when it was asked, and since when it says nothing (`silent`); and those known
// to have ended, which are asked no more: a question to one of them takes ten seconds
const said = new Map()
const gone = new Set()
const asking = new Map()
async function ask (pod) {
  const asked = Date.now()
  const told = await look(pod)
  if (!told && await isGone(pod)) {
    gone.add(pod.id)
    lives.at = 0
    return
  }
  const before = said.get(pod.id)
  said.set(pod.id, told ? { asked, at: asked, told, silent: null, misses: 0 } : { ...before, asked, silent: before?.silent ?? asked, misses: (before?.misses ?? 0) + 1 })
}
// Each on its own, so one that is slow holds up no other's news
export function askPods () {
  for (const pod of upNow()) {
    if (asking.has(pod.id) || Date.now() - (said.get(pod.id)?.asked ?? 0) < ASK_MS) continue
    asking.set(pod.id, ask(pod).catch(() => {}).finally(() => asking.delete(pod.id)))
  }
  return Promise.all(asking.values())
}

const wordOf = (pod, now) => { const one = said.get(pod.id); return one?.told && !one.silent && now - one.at > OLD_MS ? {} : one ?? {} }
const seenAt = new Map()
// The commands at work there, and those that ended there a moment ago and are being fetched (`ended`, when they were last
// seen at work). This machine starts each and hears its end, so it knows of both before the pod is asked again
function runningAt (pod, now) {
  // A job whose end nobody fetched stands among this machine's own for ever: without the pod's word only a new one counts
  const { at = now, told } = wordOf(pod, now)
  const there = new Map((told?.running ?? []).map(one => [one.id, one.doing]))
  const over = new Set(told?.ended)
  return jobsAt(pod).filter(job => !job.followed && job.began >= pod.created).flatMap(job => {
    if (over.has(job.id)) return now - (seenAt.get(job.id) ?? 0) < UNFETCHED_MS ? [{ job, ended: seenAt.get(job.id) }] : []
    if (!there.has(job.id) && job.began <= at - COMING_MS) return []
    seenAt.set(job.id, now)
    return [{ job, doing: there.get(job.id) ?? 'works' }]
  })
}

let lives = { at: 0, up: '', all: [] }
const settled = new Map()
// Every pod there ever was: when it stood, and at what rate. One that ended by itself told nobody, so its end is
// reckoned: its idle time after its last command
export function livesNow (now) {
  const ids = upNow().map(pod => pod.id).join(' ')
  if (now - lives.at < LIVES_MS && ids === lives.up) return lives.all
  const orders = rented().map(one => ({ ...one, created: Date.parse(one.asked) }))
  const known = new Map(orders.map(one => [one.id, one]))
  const up = new Set(ids.split(' '))
  const settle = life => { if (life.to !== null && life.to < now - SETTLED_MS) settled.set(life.id, life); return life }
  const all = [...filesNow().yes].flatMap(([name, yes]) => yes.pods.map(pod => {
    const before = settled.get(pod.id)
    if (before) return { ...before, billed: pod.billed }
    const open = up.has(pod.id)
    const last = open ? 0 : Math.max(pod.created, ...jobsAt({ name }).filter(job => job.began >= pod.created && job.began < pod.until).map(job => job.ended ?? job.began))
    return settle({ id: pod.id, name, card: known.get(pod.id)?.card, rate: pod.rate, disk: pod.disk, billed: pod.billed, from: pod.created, to: open ? null : Math.min(now, lastMoment(name, pod), pod.until, Math.max(last + pod.idle * 60e3, said.get(pod.id)?.at ?? 0)) })
  }))
  const kept = new Set([...filesNow().yes.values()].flatMap(yes => yes.pods.map(pod => pod.id)))
  const log = orders.every(one => kept.has(one.id) || settled.has(one.id)) ? [] : podsLog(0)
  for (const one of orders) {
    if (kept.has(one.id)) continue
    if (settled.has(one.id)) { all.push(settled.get(one.id)); continue }
    const next = Math.min(now, ...orders.filter(other => other.name === one.name && other.created > one.created).map(other => other.created))
    const last = Math.max(one.created, ...log.filter(job => job.pod === one.name && Date.parse(job.began) >= one.created && Date.parse(job.began) < next).map(job => Date.parse(job.ended)))
    all.push(settle({ id: one.id, name: one.name, card: one.card, rate: one.rate, disk: one.disk, from: one.created, to: Math.min(next, last + IDLE_MIN * 60e3) }))
  }
  lives = { at: now, up: ids, all: [...all, ...unlogged(now, all)].sort((a, b) => a.from - b.from) }
  return lives.all
}
// One that is over costs what Runpod took for it, which is now and then below its price; one that stands, its price
export function lifeTold ({ id, name, from, to, rate, disk, reckoned }) {
  const usd = to === null ? undefined : billedOf(id)
  return { id, name, from, to, rate: usd !== undefined && to - from > 1000 ? usd / ((to - from) / 3600e3) : hourly(rate, disk), reckoned }
}
// The first pods were raised before their orders were logged: they stood, as far as is known, while their commands ran, no
// longer apart than an idle pod waits, each command naming the rate
let bare = { size: -1, all: [] }
function unlogged (now, all) {
  if (bare.size === all.length) return bare.all
  const found = []
  for (const one of podsLog(0).map(job => ({ name: job.pod, card: job.card, rate: job.rate, from: Date.parse(job.began), to: Date.parse(job.ended) })).sort((a, b) => a.from - b.from)) {
    if (all.some(life => life.name === one.name && life.from <= one.from + 5 * 60e3 && (life.to ?? now) >= one.from)) continue
    const last = found.findLast(life => life.name === one.name)
    if (last && one.from - last.to < UNLOGGED_IDLE_MS && last.rate === one.rate) last.to = Math.max(last.to, one.to)
    else found.push({ id: `${one.name} ${one.from}`, reckoned: true, ...one })
  }
  bare = { size: all.length, all: found }
  return found
}

const cardOf = card => card?.replace(/^NVIDIA (GeForce )?/, '') ?? null

// `whose` names a job's thread and what it does, of its session, checkout and line. A pod's `state`: `asking` (not heard
// yet), `works`, `idle`, `silent` (up, and does not answer), `raising`, `ended`
export function podsNow (now, whose) {
  readDay(now)
  const { yes: yeses, raising } = filesNow()
  const up = new Map(upNow().map(pod => [pod.name, pod]))
  const names = new Map()
  for (const life of livesNow(now)) if ((life.to ?? now) > now - DAY_MS) names.set(life.name, [...names.get(life.name) ?? [], life])
  for (const name of [...up.keys(), ...raising]) if (!names.has(name)) names.set(name, [])
  const running = []
  const unfetched = []
  const machines = [...names].map(([name, stood]) => {
    const pod = up.get(name)
    const yes = yeses.get(name)
    const ids = new Set(yes?.pods.map(one => one.id))
    const of = stood.filter(one => ids.has(one.id))
    const machine = {
      name, shared: isShared(name), card: cardOf(pod?.card ?? stood.at(-1)?.card), rate: hourly(pod?.rate ?? stood.at(-1)?.rate ?? 0, (pod ?? stood.at(-1))?.disk), until: pod?.until ?? null,
      // Of the yes it stands by, every pod of it counted; null where one of them is older than the day shown
      spent: yes && of.length === yes.pods.length ? of.reduce((sum, one) => sum + (one.billed?.dollars ?? ((one.to ?? now) - one.from) / 3600e3 * hourly(one.rate, one.disk)), 0) : null,
      budget: yes?.budget ?? null,
      lives: stood.map(lifeTold).map(({ from, to, rate }) => ({ from, to, rate }))
    }
    if (!pod) return { ...machine, state: raising.includes(name) ? 'raising' : 'ended', since: stood.at(-1)?.to ?? null }
    if (machine.lives.at(-1)?.to !== null) machine.lives.push({ from: pod.created, to: null, rate: hourly(pod.rate, pod.disk) })
    const { at, told, silent, misses } = wordOf(pod, now)
    const known = runningAt(pod, now)
    const jobs = known.filter(one => one.doing)
    // By the name its line of the log will have (pastSince)
    const named = job => ({ id: `${name} ${job.id}`, machine: name, what: job.line.join(' ').slice(0, 160), ...whose(job.session, job.top, job.line) })
    for (const { job, ended } of known) if (ended) unfetched.push({ ...named(job), from: job.began, to: ended, code: null })
    for (const { job, doing } of jobs) running.push({ ...named(job), doing, since: job.began, ...usually(job.line.join(' '), (now - job.began) / 1000) })
    // It counts its idle time from its last command, twice as long before the first one and while a result waits (idle_limit, pod_start.sh)
    // A job this machine did not send is the pod's own (warm_up.mjs)
    const ended = told ? jobsAt(pod).filter(job => told.ended.includes(job.id)) : []
    const waits = told && (told.running.length + ended.length === 0 || ended.some(job => !job.followed))
    const idle = told && Number.isFinite(told.idle) ? { since: at - told.idle * 1000, ends: Math.min(pod.until, at - told.idle * 1000 + (pod.idle ?? IDLE_MIN) * 60e3 * (waits ? 2 : 1)) } : null
    return {
      ...machine, places: told?.places ?? null, idle: jobs.length === 0 ? idle : null,
      state: misses > 1 && now - silent > SILENT_MS ? 'silent' : told === undefined ? 'asking' : jobs.length > 0 ? 'works' : 'idle', since: silent ?? null
    }
  })
  return { machines, running, unfetched }
}
// ---- The day's commands ----

const sizeOf = name => { try { return fs.statSync(path.join(LOGS, name)).size } catch { return 0 } }
let day = { size: -1, log: [] }
function readDay (now) {
  const size = sizeOf('pods.jsonl')
  if (size !== day.size) {
    day = { size, log: podsLog(now - DAY_MS) }
    lengths = null
  }
  return day.log
}

// How long commands like this one ran: the same line, else its script with the same first word. A script's other lines
// tell nothing of it: the laws of one subject take seconds, all of them a quarter of an hour
let lengths = null
const LEAST = 3
function kindsOf (line) {
  const words = line.split(' ')
  const at = words.findIndex(word => !/^(node|env|bash|sh|python3?|pnpm|npx|exec|-.*|\w+=.*)$/.test(word))
  const script = (words[at] ?? '').split('/').at(-1)
  const [first] = words.slice(at + 1)
  return [`= ${[script, ...words.slice(at + 1)].join(' ')}`, ...first && !first.startsWith('-') ? [`${script} ${first}`] : []]
}
// Seconds, where enough of them ran: `usual`, what half of them took, `most`, what nine of ten did; `over`: longer by half than that
function usually (line, runs) {
  if (!lengths) {
    lengths = new Map()
    for (const one of podsLog(0)) if (one.code === '0') for (const kind of kindsOf(one.what)) lengths.set(kind, [...lengths.get(kind) ?? [], (Date.parse(one.ended) - Date.parse(one.began)) / 1000])
    for (const those of lengths.values()) those.sort((a, b) => a - b)
  }
  const those = kindsOf(line).map(kind => lengths.get(kind)).find(some => some?.length >= LEAST)
  if (!those) return { usual: null, most: null, over: false }
  const most = those[Math.floor(those.length * 0.9)]
  return { usual: those[those.length >> 1], most, over: runs > 120 && runs > 1.5 * most }
}

// Each command that ended, numbered as it was first seen, so a page asks for what it has not got (`after`)
const past = []
const again = tell => ({ ...tell(), again: tell })
const seen = new Set()
let pastSizes = ''
export const boot = Date.now().toString(36)
export function pastSince (now, after, whose, turn) {
  const sizes = `${sizeOf('pods.jsonl')} ${sizeOf('turns.jsonl')}`
  if (sizes !== pastSizes) {
    pastSizes = sizes
    const add = (id, tell) => {
      if (seen.has(id)) return
      seen.add(id)
      past.push({ id, ...tell() })
    }
    for (const one of readDay(now)) {
      add(`${one.pod} ${one.id}`, () => ({ machine: one.pod, from: Date.parse(one.began), to: Date.parse(one.ended), code: one.code, what: one.what.slice(0, 160), ...again(() => whose(one.session, one.checkout, one.what.split(' '))) }))
    }
    for (const one of readLog('turns.jsonl', now - DAY_MS)) {
      if (one.kind !== 'ready') add(`${one.pid} ${one.taken}`, () => ({ machine: null, from: Date.parse(one.taken), to: Date.parse(one.given), code: '0', what: one.what, ...again(() => turn(one)) }))
    }
  }
  const told = past.slice(after).filter(one => one.to > now - DAY_MS)
  // A name may be learnt after its command was
  for (const one of told) if (one.thread === null) Object.assign(one, one.again())
  return { seq: past.length, past: told }
}
