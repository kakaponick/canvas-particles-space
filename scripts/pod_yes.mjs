// The operator's yes to a pod, kept beside its key by `pod.mjs up`: its last moment, its dollars, the cards they may be
// spent on, every pod ordered by it. A pod ends minutes after its last command, so later work orders one more by the
// same yes (`pod.mjs up <pod> --again`), in what is left of it.
import fs from 'node:fs'
import path from 'node:path'
import { folder, jobsAt, readJson } from './pod_queue.mjs'

const file = name => path.join(folder(name), 'yes.json')
const write = (name, yes) => fs.writeFileSync(file(name), JSON.stringify(yes))
// The longest from a pod's order to its first command: BOOT_LIMIT_MS of pod_client.mjs
const BOOT_MS = 8 * 60e3

export const giveYes = (name, yes) => write(name, { ...yes, pods: [] })
export function addPod (name, { id, created, until, rate, idle }) {
  const yes = readJson(file(name))
  // The hours run from the first order
  if (yes.pods.length === 0) yes.until = created + yes.hours * 3600e3
  // One stands at a time, so those before it have ended
  for (const before of yes.pods) before.ended ??= lastMoment(name, before)
  yes.pods.push({ id, created, until, rate, idle })
  write(name, yes)
}
export function endPod (name, id) {
  const yes = readJson(file(name))
  const pod = yes?.pods.find(one => one.id === id)
  if (!pod || pod.ended) return
  pod.ended = Date.now()
  write(name, yes)
}

// When a pod ended at the latest. One that ended by itself told nobody: it stood at most twice its idle time past its
// last command (idle_limit, pod_start.sh). One whose command nobody heard end may stand yet
function lastMoment (name, pod) {
  if (pod.ended) return pod.ended
  const ends = jobsAt({ name }).filter(job => job.began >= pod.created && job.began < pod.until).map(job => job.ended ?? Infinity)
  return Math.min(Date.now(), pod.until, Math.max(pod.created + BOOT_MS, ...ends) + 2 * pod.idle * 60e3)
}

// All the pods of the yes, their dollars the most they can have come to (Runpod's bill comes an hour late); null where
// no yes is kept
export function allOf (name) {
  const yes = readJson(file(name))
  if (!yes) return null
  const hours = yes.pods.map(pod => (lastMoment(name, pod) - pod.created) / 3600e3)
  return { pods: yes.pods.length, minutes: hours.reduce((sum, one) => sum + one * 60, 0), dollars: hours.reduce((sum, one, at) => sum + one * yes.pods[at].rate, 0) }
}
// null where no yes is kept or nothing of it is left
export function leftOf (name) {
  const yes = readJson(file(name))
  if (!yes) return null
  const spent = allOf(name).dollars
  const hours = (yes.until - Date.now()) / 3600e3
  return hours > 0 && spent < yes.budget ? { ...yes, hours, spent, budget: yes.budget - spent, of: yes.budget } : null
}
