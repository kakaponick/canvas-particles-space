// Runpod for pod.mjs: its catalogue of cards, the order of a pod, what stands on the account, its end, log and bill (the
// interface is pod_providers.mjs's). An offer is a model of card in one of its two clouds; Runpod picks the host.
//
// A pod ends with its process (terminateOnExit), and Runpod's own clock stops it behind that (stopAt), so nothing on this
// computer has to watch it.
//
// The key is SECRET_RUN_POD, which `withsecret RUN_POD --` lays in the environment; the requests go by drama3_pod.mjs.
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { setTimeout as sleep } from 'node:timers/promises'
import { stripVTControlCharacters } from 'node:util'
import { isCard } from './pod_cards.mjs'

// Loaded as it is needed: it sets how Node connects for the whole process, and the queue's scripts, which import this
// file, run on pods too
const drama = () => import('./drama3_pod.mjs')
const api = async (...words) => (await drama()).api(...words)

const PREFIX = 'cps-lab-'
const ANSWER_MS = 10e3
// What Runpod's own stop leaves the pod to end by itself first
const STOP_AFTER_MS = 5 * 60e3
// The log is a stream with no end: what it holds already comes at once, and a pause this long ends it
const LOG_PAUSE_MS = 1500
const LOG_LIMIT_MS = 8000
const PAGE = 100
// A pod's disk is billed beside its card, at $0.10 a gigabyte a month of thirty days: 4 % on top of the cheapest cards
const DISK_HOURLY = 0.1 / 720

const webOf = id => `https://${id}-8080.proxy.runpod.net`

// Every NVIDIA card either cloud offers at the rate or less, the cheapest first. A slice of a card (MIG) draws nothing
async function offers ({ rate, cards = [], disk }) {
  const found = []
  for (const cloud of ['SECURE', 'COMMUNITY']) {
    const key = cloud.toLowerCase()
    for (const card of (await api('GET', `/v2/catalog/gpus?include=AVAILABILITY&product=POD&cloud=${cloud}`)).gpus) {
      const price = Number(card.price?.[key])
      if (card.manufacturer === 'NVIDIA' && card[key] && card.maxCount?.[key] > 0 && !/MIG/.test(card.id) && price > 0 && price <= rate &&
        (cards.length === 0 || cards.some(name => isCard(card.id, name)))) {
        found.push({ id: card.id, card: card.id, cloud, rate: price, hourly: price + disk * DISK_HOURLY, traffic: 0, stock: card.availability ?? '?', which: `${card.id} ${cloud}`, label: `${card.id} ${cloud}` })
      }
    }
  }
  return found.sort((a, b) => a.rate - b.rate)
}

const request = ({ name, image, env, cmd, offer, until, disk, cpus }) => ({
  name: PREFIX + name,
  image,
  cloud: offer.cloud,
  gpu: { id: offer.id, count: 1, minVcpuCountPerGpu: cpus },
  disk,
  ports: ['22/tcp', '8080/http'],
  // The container's end is the pod's deletion, and the stop is Runpod's own clock behind it
  restarts: { policy: 'NEVER', terminateOnExit: true },
  stopAt: new Date(until + STOP_AFTER_MS).toISOString(),
  env,
  cmd
})

async function order (offer, body) {
  try {
    const { id, cost } = await api('POST', '/v2/pods', body)
    const rate = Number(cost) || offer.rate
    return { id, rate, hourly: rate + body.disk * DISK_HOURLY }
  } catch (error) {
    error.gone = /no longer any instances/.test(error.message)
    // An answer of Runpod's names its code: without one, or with one of its own trouble, the pod may have been made
    error.unheard = !/: [1-4]\d\d /.test(error.message)
    throw error
  }
}

const machine = pod => ({ id: pod.id, name: pod.name.startsWith(PREFIX) ? pod.name.slice(PREFIX.length) : undefined, until: null, web: webOf(pod.id), direct: pod.ssh?.direct ?? null, state: pod.status ?? '', why: '', runs: true, dead: false })
const list = async () => (await api('GET', '/v2/pods')).pods.map(machine).filter(pod => pod.name)
const find = async id => machine(await api('GET', `/v2/pods/${id}`))
const drop = async id => (await drama()).deletePod(id)
const balance = async () => Number((await api('GET', '/v2/billing/balance')).balanceAmount)

// The last lines of a pod's log, oldest first: `system` is the host's (the image coming, the container's start and end),
// `container` what the pod's own process printed. None where Runpod gives none: a log never costs its caller the pod
async function log (id, source = 'system', tail = 30) {
  const { keyOf } = await drama()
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
function linesOf (text) {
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

async function billed (since) {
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

// Runpod knows no such address (404) once the pod has ended, where a network that is down says nothing
const isGone = pod => fetch(`${webOf(pod.id)}/stages.txt`, { signal: AbortSignal.timeout(ANSWER_MS) }).then(answer => answer.status === 404, () => false)

export const runpod = {
  title: 'Runpod', secret: 'RUN_POD', guarded: false, billedAfterMs: 2 * 3600e3, console: 'https://console.runpod.io/pods', files: [],
  hasKey: () => Boolean(process.env.SECRET_RUN_POD || process.env.RUNPOD_KEY_FILE), webOf, isGone, offers, request, order, find, list, drop, log, balance, billed
}
