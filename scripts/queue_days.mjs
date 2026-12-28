// The days behind today for the queue's page (queue.mjs), from the logs of the pods, of this machine's turns and of the
// landings: an index of them all, small enough to be held by a page and searched, and one day whole when it is opened.
// A day is Moscow's, from midnight to midnight, and never changes once it is over.
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import { podsLog } from './pod_queue.mjs'
import { DAY_MS, lifeTold, livesNow } from './queue_pods.mjs'
import { LOGS, readLog } from './turn.mjs'

const run = promisify(execFile)
const MOSCOW_MS = 3 * 3600e3
export const dayOf = ms => new Date(ms + MOSCOW_MS).toISOString().slice(0, 10)
export const startOf = day => Date.parse(`${day}T00:00:00Z`) - MOSCOW_MS
const sizeOf = name => { try { return fs.statSync(path.join(LOGS, name)).size } catch { return 0 } }

// What each commit of master says it did, asked of git again when one is met that it did not tell
let titles = new Map()
let askingGit = null
let askedGit = 0
function titleOf (hash, here) {
  if (!titles.has(hash) && !askingGit && Date.now() - askedGit > 5000) {
    askedGit = Date.now()
    askingGit = run('git', ['log', 'master', '--format=%H%x09%s', '-n', '3000'], { cwd: here, windowsHide: true, timeout: 20000, maxBuffer: 1 << 24 })
      .then(({ stdout }) => { titles = new Map(stdout.split('\n').filter(Boolean).map(line => [line.slice(0, 40), line.slice(41)])) }, () => {})
      .finally(() => { askingGit = null })
  }
  return titles.get(hash) ?? null
}

// Whose the landings older than their sessions' names are, read once out of the transcripts: a commit, its session
const OLDER = path.join(LOGS, 'landed_by.json')
// Every landing: when, its commit, and whose. One that names no session is of the last thread that computed from its checkout
let landings = { size: -1, all: [] }
export function landedAll (threadOf, here) {
  const size = sizeOf('landings.jsonl')
  if (size !== landings.size) {
    const sessions = new Map()
    for (const one of [...podsLog(0), ...readLog('turns.jsonl')]) {
      if (one.session && one.checkout) sessions.set(one.checkout, [...sessions.get(one.checkout) ?? [], { at: Date.parse(one.ended ?? one.given), session: one.session }])
    }
    let older = {}
    try { older = JSON.parse(fs.readFileSync(OLDER, 'utf8')) } catch { /* none was read */ }
    landings = { size, all: readLog('landings.jsonl').filter(one => one.outcome === 'landed').map(one => {
      const at = Date.parse(one.ended)
      const before = (sessions.get(one.checkout) ?? []).filter(other => other.at <= at).sort((a, b) => b.at - a.at)[0]
      return { at, hash: one.landed, checkout: one.checkout, session: one.session ?? older[one.landed] ?? before?.session }
    }) }
  }
  return landings.all.map(({ at, hash, checkout, session }) => ({ at, hash, title: titleOf(hash, here), thread: threadOf(null, checkout) ?? (session ? threadOf(session, checkout) : null) }))
}

// A command of either log as the page has it (pastSince)
const jobsOf = (from, to, onPod, turn) => [
  ...podsLog(from).filter(one => Date.parse(one.began) < to).map(one => ({ id: `${one.pod} ${one.id}`, machine: one.pod, from: Date.parse(one.began), to: Date.parse(one.ended), code: one.code, ...onPod(one) })),
  ...readLog('turns.jsonl', from).filter(one => one.kind !== 'ready' && Date.parse(one.taken) < to).map(one => ({ id: `${one.pid} ${one.taken}`, machine: null, from: Date.parse(one.taken), to: Date.parse(one.given), code: '0', ...turn(one) }))]

// Of every day that is over: what landed, whose commands ran and when the last ended, and what its pods cost. `version` changes with the day, and
// as the titles of the commits come
let index = { version: null, days: [] }
export function daysNow (now, threadOf, here) {
  const today = dayOf(now)
  const landed = landedAll(threadOf, here)
  const version = `${today.replaceAll('-', '')}.${landed.filter(one => one.title).length}`
  if (version === index.version) return index
  const days = new Map()
  const of = ms => { const day = dayOf(ms); if (!days.has(day)) days.set(day, { day, landed: [], tasks: new Map(), pods: new Map() }); return days.get(day) }
  for (const one of landed) of(one.at).landed.push(one)
  for (const one of [...podsLog(0), ...readLog('turns.jsonl').filter(turn => turn.kind !== 'ready')]) {
    const at = Date.parse(one.ended ?? one.given)
    const thread = threadOf(one.session, one.checkout)
    for (let from = Date.parse(one.began ?? one.taken); ; from = startOf(dayOf(from)) + DAY_MS) {
      const { tasks } = of(Math.min(from, at))
      const ends = Math.min(at, startOf(dayOf(Math.min(from, at))) + DAY_MS)
      tasks.set(thread, Math.max(ends, tasks.get(thread) ?? 0))
      if (ends === at) break
    }
  }
  for (const life of livesNow(now).map(lifeTold)) {
    for (let from = life.from; from < (life.to ?? now); from = startOf(dayOf(from)) + DAY_MS) {
      const { pods } = of(from)
      pods.set(life.name, (pods.get(life.name) ?? 0) + (Math.min(life.to ?? now, startOf(dayOf(from)) + DAY_MS) - from) / 3600e3 * life.rate)
    }
  }
  index = { version, days: [...days.values()].filter(one => one.day !== today).sort((a, b) => b.day.localeCompare(a.day))
    // Each pod in whole cents, as an opened day shows them, so the parts make the sum
    .map(({ pods, ...one }) => ({ ...one, tasks: [...one.tasks], cost: [...pods.values()].reduce((sum, cost) => sum + Math.round(cost * 100), 0) / 100 })) }
  return index
}

export function dayWhole (day, now, threadOf, onPod, turn, here) {
  const [from, to] = [startOf(day), startOf(day) + DAY_MS]
  return {
    day, landed: landedAll(threadOf, here).filter(one => one.at >= from && one.at < to), jobs: jobsOf(from, to, onPod, turn),
    lives: livesNow(now).map(lifeTold).filter(one => one.from < to && (one.to ?? now) > from)
  }
}
