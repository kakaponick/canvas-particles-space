// What Runpod itself says of a pod, where pod.mjs would else guess: its logs, which tell what the host is doing before the
// pod can speak for itself, and its bill. Both by the account's key, both only read.
import { Buffer } from 'node:buffer'
import { setTimeout as sleep } from 'node:timers/promises'
import { stripVTControlCharacters } from 'node:util'
import { api, keyOf } from './drama3_pod.mjs'
import { lastMoment, rented, settle, yesOf } from './pod_yes.mjs'

// The log is a stream with no end: what it holds already comes at once, and a pause this long ends it
const LOG_PAUSE_MS = 1500
const LOG_LIMIT_MS = 8000
// A bill's hour comes some minutes to an hour after it: a pod is settled by its bill once it has been over for so long
const BILLED_MS = 2 * 3600e3
const PAGE = 100

// The last lines of a pod's log, oldest first: `system` is the host's (the image coming, the container's start and end),
// `container` what the pod's own process printed. None where Runpod gives none: a log never costs its caller the pod
export async function podLog (id, source = 'system', tail = 30) {
  const stop = new AbortController()
  const over = new AbortController()
  // Kept alive by its own clocks: a stream alone does not hold the process
  const pause = ms => sleep(ms, null, { signal: over.signal }).catch(() => null)
  const limit = pause(LOG_LIMIT_MS).then(() => stop.abort())
  let text = ''
  let reader = null
  try {
    const response = await fetch(`https://api.runpod.io/v2/pods/${id}/logs?source=${source}&tail=${tail}`, { headers: { Authorization: `Bearer ${keyOf()}` }, signal: stop.signal })
    if (!response.ok) throw new Error(`${response.status}`)
    reader = response.body.getReader()
    for (;;) {
      const part = await Promise.race([reader.read(), limit, pause(text ? LOG_PAUSE_MS : LOG_LIMIT_MS)])
      if (!part || part.done) break
      text += Buffer.from(part.value).toString('utf8')
    }
  } catch { /* what came before the link was lost is told */ }
  over.abort()
  stop.abort()
  reader?.cancel().catch(() => {})
  return linesOf(text).slice(-tail)
}

// The events of a stream as lines; one cut in the middle is left out, and a line said again and again is said once
export function linesOf (text) {
  const lines = []
  for (const row of text.replaceAll('\r\n', '\n').split('\n')) {
    if (!row.startsWith('data:')) continue
    let told
    try { told = JSON.parse(row.slice(5)) } catch { continue }
    const line = stripVTControlCharacters(String(told.line ?? '')).split('\r').at(-1).trim()
    if (line && line !== lines.at(-1)?.line) lines.push({ ts: told.ts, line })
  }
  return lines
}

// The dollars and the seconds Runpod has billed each pod of the account since a moment, by the pod's id
export async function billed (since) {
  const sums = new Map()
  const query = new URLSearchParams({ startTime: new Date(since).toISOString(), endTime: new Date().toISOString(), bucketSize: 'day', limit: String(PAGE) })
  for (;;) {
    const page = await api('GET', `/v2/billing/pods?${query}`)
    for (const { podId, totalAmount, timeBilledMs } of page.records) {
      const sum = sums.get(podId) ?? { dollars: 0, ms: 0 }
      sums.set(podId, { dollars: sum.dollars + totalAmount, ms: sum.ms + timeBilledMs })
    }
    const next = page.pagination?.nextCursor
    if (!next) return sums
    query.set('cursor', next)
  }
}

// What the bill says of a yes's pods takes the place of what was guessed of them: one that ended by itself told nobody
// when. True where something was settled
export async function settleYes (name, now = Date.now()) {
  const pods = yesOf(name)?.pods.filter(pod => pod.billed === undefined && now - lastMoment(name, pod) > BILLED_MS) ?? []
  if (pods.length === 0) return false
  const sums = await billed(Math.min(...pods.map(pod => pod.created)))
  const known = pods.filter(pod => sums.has(pod.id))
  if (known.length > 0) settle(name, known.map(pod => [pod.id, sums.get(pod.id)]))
  return known.length > 0
}

// The account's bill by the pods' names, beside what pod.mjs reckoned of them, for `pod.mjs bill`
export async function billByName (since) {
  const names = new Map()
  const of = new Map(rented().map(pod => [pod.id, pod.name]))
  for (const [id, { dollars, ms }] of await billed(since)) {
    const name = of.get(id) ?? null
    const row = names.get(name) ?? { name, pods: 0, dollars: 0, ms: 0 }
    names.set(name, { ...row, pods: row.pods + 1, dollars: row.dollars + dollars, ms: row.ms + ms })
  }
  return [...names.values()].sort((a, b) => b.dollars - a.dollars)
}
