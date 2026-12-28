// The rented pods for the queue's page (queue.mjs): each with the times it stood, what it does now, when it ends by itself
// and what it cost, and every command that ran there over the last day. Only read: a pod is asked, never kept up.
import fs from 'node:fs'
import path from 'node:path'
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

// What each pod said last (`told` null: it did not answer), and those known to have ended, which are asked no more: a
// question to one of them takes ten seconds
const said = new Map()
const gone = new Set()
const asking = new Map()
async function ask (pod) {
  const at = Date.now()
  const told = await look(pod)
  if (!told && await isGone(pod)) { gone.add(pod.id); return }
  const before = said.get(pod.id)
  said.set(pod.id, { at, told, silent: told ? null : before?.silent ?? at })
}
// Each on its own, so one that is slow holds up no other's news
export function askPods () {
  for (const pod of standing()) {
    if (gone.has(pod.id) || asking.has(pod.id) || Date.now() - (said.get(pod.id)?.at ?? 0) < ASK_MS) continue
    asking.set(pod.id, ask(pod).catch(() => {}).finally(() => asking.delete(pod.id)))
  }
  return Promise.all(asking.values())
}

// The commands at work there. This machine starts each and hears its end, so it knows of both before the pod is asked again
function runningAt (pod) {
  const { at, told } = said.get(pod.id) ?? {}
  const there = new Map((told?.running ?? []).map(one => [one.id, one.doing]))
  const over = new Set(told?.ended)
  return jobsAt(pod).filter(job => !job.followed && job.began >= pod.created && !over.has(job.id) && (there.has(job.id) || !told || job.began > at - COMING_MS))
    .map(job => ({ job, doing: there.get(job.id) ?? 'works' }))
}

let lives = { at: 0, all: [] }
// Every pod that stood within the day: when, and at what rate. One that ended by itself told nobody, so its end is
// reckoned: its idle time after its last command
function livesNow (now, log) {
  if (now - lives.at < LIVES_MS) return lives.all
  let names = []
  try { names = fs.readdirSync(DIR).filter(name => /^[a-z0-9-]{1,24}$/.test(name)) } catch { /* no pod yet */ }
  const orders = rented().map(one => ({ ...one, created: Date.parse(one.asked) }))
  const known = new Map(orders.map(one => [one.id, one]))
  const up = new Set(standing().filter(pod => !gone.has(pod.id)).map(pod => pod.id))
  const all = names.flatMap(name => (yesOf(name)?.pods ?? []).map(pod => {
    const open = up.has(pod.id)
    const last = open ? 0 : Math.max(pod.created, ...jobsAt({ name }).filter(job => job.began >= pod.created && job.began < pod.until).map(job => job.ended ?? 0))
    return { id: pod.id, name, card: known.get(pod.id)?.card, rate: pod.rate, billed: pod.billed, from: pod.created, to: open ? null : Math.min(now, lastMoment(name, pod), pod.until, last + pod.idle * 60e3) }
  }))
  const kept = new Set(all.map(one => one.id))
  for (const one of orders) {
    if (kept.has(one.id) || one.created < now - 2 * DAY_MS) continue
    const next = Math.min(now, ...orders.filter(other => other.name === one.name && other.created > one.created).map(other => other.created))
    const last = Math.max(one.created, ...log.filter(job => job.pod === one.name && Date.parse(job.began) >= one.created && Date.parse(job.began) < next).map(job => Date.parse(job.ended)))
    all.push({ id: one.id, name: one.name, card: one.card, rate: one.rate, from: one.created, to: Math.min(next, last + IDLE_MIN * 60e3) })
  }
  lives = { at: now, all: all.filter(one => (one.to ?? now) > now - DAY_MS).sort((a, b) => a.from - b.from) }
  return lives.all
}

const raising = name => { const pid = Number(readJson(path.join(folder(name), 'raising'))); return pid > 0 && alive(pid) }
const cardOf = card => card?.replace(/^NVIDIA (GeForce )?/, '') ?? null

// `whose` names a job's thread and what it does, of its session, checkout and line. A pod's `state`: `asking` (not heard
// yet), `works`, `idle`, `silent` (up, and does not answer), `raising`, `ended`
export function podsNow (now, whose) {
  const log = readDay(now)
  const up = new Map(standing().filter(pod => !gone.has(pod.id)).map(pod => [pod.name, pod]))
  const names = new Map()
  for (const life of livesNow(now, log)) names.set(life.name, [...names.get(life.name) ?? [], life])
  for (const name of [...up.keys(), ...raisedNames()]) if (!names.has(name)) names.set(name, [])
  const running = []
  const machines = [...names].map(([name, stood]) => {
    const pod = up.get(name)
    const yes = yesOf(name)
    const ids = new Set(yes?.pods.map(one => one.id))
    const of = stood.filter(one => ids.has(one.id))
    const machine = {
      name, shared: isShared(name), card: cardOf(pod?.card ?? stood.at(-1)?.card), rate: hourly(pod?.rate ?? stood.at(-1)?.rate ?? 0), until: pod?.until ?? null,
      // Of the yes it stands by, every pod of it counted; null where that yes is older than the day shown
      spent: yes && of.length === yes.pods.length ? of.reduce((sum, one) => sum + (one.billed?.dollars ?? ((one.to ?? now) - one.from) / 3600e3 * hourly(one.rate)), 0) : null,
      budget: yes?.budget ?? null,
      lives: stood.map(({ from, to, rate }) => ({ from, to, rate: hourly(rate) }))
    }
    if (!pod) return { ...machine, state: raising(name) ? 'raising' : 'ended', since: stood.at(-1)?.to ?? null }
    if (machine.lives.at(-1)?.to !== null) machine.lives.push({ from: pod.created, to: null, rate: hourly(pod.rate) })
    const { at, told, silent } = said.get(pod.id) ?? {}
    const jobs = runningAt(pod)
    for (const { job, doing } of jobs) running.push({ id: job.id, machine: name, doing, since: job.began, what: job.line.join(' ').slice(0, 160), ...usually(job.line.join(' '), (now - job.began) / 1000), ...whose(job.session, job.top, job.line) })
    // It counts its idle time from its last command, twice as long before the first one and while a result waits (idle_limit, pod_start.sh)
    // A job this machine did not send is the pod's own (warm_up.mjs)
    const ended = told ? jobsAt(pod).filter(job => told.ended.includes(job.id)) : []
    const waits = told && (told.running.length + ended.length === 0 || ended.some(job => !job.followed))
    const idle = told && Number.isFinite(told.idle) ? { since: at - told.idle * 1000, ends: Math.min(pod.until, at - told.idle * 1000 + (pod.idle ?? IDLE_MIN) * 60e3 * (waits ? 2 : 1)) } : null
    return {
      ...machine, places: told?.places ?? null, idle: jobs.length === 0 ? idle : null,
      state: silent ? 'silent' : told === undefined ? 'asking' : jobs.length > 0 ? 'works' : 'idle', since: silent ?? null
    }
  })
  return { machines, running }
}
function raisedNames () {
  try { return fs.readdirSync(DIR).filter(name => /^[a-z0-9-]{1,24}$/.test(name) && raising(name)) } catch { return [] }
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

// How long commands like this one ran: by their script and its first word, else by the script
let lengths = null
const LEAST = 3
function kindsOf (line) {
  const words = line.split(' ')
  const at = words.findIndex(word => !/^(node|env|bash|sh|python3?|pnpm|npx|exec|-.*|\w+=.*)$/.test(word))
  const script = (words[at] ?? '').split('/').at(-1)
  return [`${script} ${words[at + 1] ?? ''}`, script]
}
// `usual`, seconds, where enough of them ran; `over`: longer by half than nine of ten of them did
function usually (line, runs) {
  if (!lengths) {
    lengths = new Map()
    for (const one of day.log) if (one.code === '0') for (const kind of kindsOf(one.what)) lengths.set(kind, [...lengths.get(kind) ?? [], (Date.parse(one.ended) - Date.parse(one.began)) / 1000])
    for (const those of lengths.values()) those.sort((a, b) => a - b)
  }
  const those = kindsOf(line).map(kind => lengths.get(kind)).find(some => some?.length >= LEAST)
  if (!those) return { usual: null, over: false }
  return { usual: those[those.length >> 1], over: runs > 120 && runs > 1.5 * those[Math.floor(those.length * 0.9)] }
}

// Each command that ended, numbered as it was first seen, so a page asks for what it has not got (`after`)
const past = []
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
      add(`${one.pod} ${one.id}`, () => ({ machine: one.pod, from: Date.parse(one.began), to: Date.parse(one.ended), code: one.code, what: one.what.slice(0, 160), ...whose(one.session, one.checkout, one.what.split(' ')) }))
    }
    for (const one of readLog('turns.jsonl', now - DAY_MS)) {
      if (one.kind !== 'ready') add(`${one.pid} ${one.taken}`, () => ({ machine: null, from: Date.parse(one.taken), to: Date.parse(one.given), code: '0', what: one.what, ...turn(one) }))
    }
  }
  return { seq: past.length, past: past.slice(after).filter(one => one.to > now - DAY_MS) }
}
