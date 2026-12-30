// The operator's yes to a pod, kept beside its key by `pod.mjs up`: its last moment, its dollars, the cards they may be
// spent on, every pod ordered by it. A pod ends minutes after its last command, so later work orders one more by the
// same yes (`pod.mjs up <pod> --again`), in what is left of it. The yes names who rents the pod out (`provider`), so every
// later command finds the account and its key by it.
import fs from 'node:fs'
import path from 'node:path'
import { providerOf, nameOf } from './pod_providers.mjs'
import { DIR, folder, jobsAt, marks, readJson } from './pod_queue.mjs'
import { LOGS, logLine, readLog } from './turn.mjs'

const file = name => path.join(folder(name), 'yes.json')
const write = (name, yes) => fs.writeFileSync(file(name), JSON.stringify(yes))
// The longest from a pod's order to its first command: BOOT_LIMIT_MS of pod_client.mjs
const BOOT_MS = 8 * 60e3
// The disk of a pod whose yes names no other (`up --disk`)
export const DISK_GB = 40
// What a machine is given to end by itself at its last moment, before it is ended from here
export const GRACE_MS = 3 * 60e3
// The dollars of an hour, the disk's among them. A record that names none is a Runpod pod's of before: its disk is billed
// at $0.10 a gigabyte a month
const hourlyOf = ({ hourly, rate, disk = DISK_GB }) => hourly ?? rate + disk * 0.1 / 720
// The dollars of its network, where the provider bills it: what the pod counted (pod_guard.mjs), or what was set aside
const trafficOf = (name, { id, traffic = 0 }) => Math.max(traffic, Number(readJson(marks(name, id).traffic)) || 0)
/** What a pod can have come to at most in so many milliseconds. */
export const dollarsOf = (name, pod, ms) => ms / 3600e3 * hourlyOf(pod) + trafficOf(name, pod)
// Every pod ordered, a line each, since a new yes forgets the pods of the one before and a bill names a pod by its id
const RENTED_LOG = path.relative(LOGS, path.join(DIR, '..', 'rented.jsonl'))

export const giveYes = (name, yes) => write(name, { ...yes, pods: [] })
export function addPod (name, { id, created, until, rate, hourly, traffic, disk, idle, card, cloud }) {
  const yes = readJson(file(name))
  // The hours run from the first order
  if (yes.pods.length === 0) yes.until = created + yes.hours * 3600e3
  // One stands at a time, so those before it have ended
  for (const before of yes.pods) before.ended ??= lastMoment(name, before)
  yes.pods.push({ id, created, until, rate, hourly, traffic, disk, idle })
  write(name, yes)
  logLine(RENTED_LOG, { id, name, provider: nameOf(yes), card, cloud, rate, disk, asked: new Date(created).toISOString() })
}
export const yesOf = name => readJson(file(name))
// The word `withsecret` takes for the account a pod is raised on: its yes's while something of it is left, else the usual
export const secretOf = name => providerOf(leftOf(name)).secret
export const rented = () => readLog(RENTED_LOG)
// What was billed for the pods named, [id, { dollars, ms }] each (pod_facts.mjs), in place of what was reckoned of them
export function settle (name, bills) {
  const yes = readJson(file(name))
  for (const [id, bill] of bills) Object.assign(yes.pods.find(pod => pod.id === id) ?? {}, { billed: bill })
  write(name, yes)
}
export function endPod (name, id, traffic) {
  const yes = readJson(file(name))
  const pod = yes?.pods.find(one => one.id === id)
  if (!pod || pod.ended) return
  pod.ended = Date.now()
  if (traffic !== undefined) pod.traffic = traffic
  write(name, yes)
}

// When a pod ended at the latest. One that ended by itself told nobody: it stood at most twice its idle time past its
// last command (idle_limit, pod_start.sh). One whose command nobody heard end may stand yet
export function lastMoment (name, pod) {
  if (pod.ended) return pod.ended
  const ends = jobsAt({ name }).filter(job => job.began >= pod.created && job.began < pod.until).map(job => job.ended ?? Infinity)
  return Math.min(Date.now(), pod.until, Math.max(pod.created + BOOT_MS, ...ends) + 2 * pod.idle * 60e3)
}

// All the pods of the yes, their dollars the most they can have come to, or what they were billed where that is known
// (a bill may come an hour late: settleYes, pod_facts.mjs); null where no yes is kept
export function allOf (name) {
  const yes = readJson(file(name))
  if (!yes) return null
  const each = yes.pods.map(pod => pod.billed ?? { ms: lastMoment(name, pod) - pod.created, dollars: dollarsOf(name, pod, lastMoment(name, pod) - pod.created) })
  return { pods: yes.pods.length, minutes: each.reduce((sum, one) => sum + one.ms / 60e3, 0), dollars: each.reduce((sum, one) => sum + one.dollars, 0) }
}
// null where no yes is kept or nothing of it is left
export function leftOf (name) {
  const yes = readJson(file(name))
  if (!yes) return null
  const spent = allOf(name).dollars
  const hours = (yes.until - Date.now()) / 3600e3
  return hours > 0 && spent < yes.budget ? { ...yes, hours, spent, budget: yes.budget - spent, of: yes.budget } : null
}
