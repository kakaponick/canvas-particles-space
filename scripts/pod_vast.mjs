// Vast.ai for pod.mjs: the offers of its hosts, the order of a machine, what stands on the account, its end, log and bill
// (the interface is pod_providers.mjs's). An offer is one machine of one host, at that host's price for the card, the
// disk and each gigabyte sent either way.
//
// Nothing of Vast's ends a machine at an hour of ours, and one that is stopped bills its disk on. So a machine destroys
// itself from inside, by the key Vast lays in it (pod_vast_end.sh), pod_guard.mjs on this computer destroys one that did
// not, and any later command that holds the account's key looks for such a one first (sweep in pod_client.mjs).
//
// The account's key is SECRET_VAST, which `withsecret VAST --` lays in the environment. It goes to Vast's API and nowhere
// else: a host is another's machine.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { stripVTControlCharacters } from 'node:util'
import { isCard } from './pod_cards.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const API = 'https://console.vast.ai/api'
const PREFIX = 'cps-lab-'
const ANSWER_MS = 10e3
const API_MS = 30e3
// Vast asks for a pause between two requests to one address (429) and names none
const PAUSE_MS = 1500
const TRIES = 6
// A log is laid on a server of files and read from there once it has come
const LOG_TRIES = 12
const LOG_PAUSE_MS = 700

// What an offer has to have. The card: the memory of an RTX 3070, the weakest these pods are timed on (docs/frame_cost.md),
// and Turing or later, since the time limits of commands are such cards'
const RELIABLE = 0.98
const CARD_MB = 8000
const COMPUTE_CAP = 750
// Two places of the queue at 8 GB each (pod_queue.mjs), a host's 16 GB being told as some 15.9
const RAM_MB = 15500
// Megabits a second down: a pod's image, browser, packages and Electron are some 2 GB
const DOWN_MBIT = 200
// The ports a pod is reached by, ssh and the stages'
const PORTS = 2
// Gigabytes a pod is reckoned to take and to send, by which offers are compared and the dollars set aside: some hosts ask
// $0.04 a gigabyte, half an hour of a card. What it sends in truth it counts itself (pod_vast_end.sh)
const TRAFFIC_GB = { down: 3, up: 1 }
// A search gives the account's key the cheapest offers in their order, 512 at most, one of each group of like ones. With no
// key, or by a limit of 64 or less, it draws 64 by chance: the cheapest and a whole kind of card may be missing. Its
// `truncated` is false in either case, so an answer as long as this is what tells of more
const MOST = 512
// Each offer of an answer is a row of the 20 000 the account's key is given a day, whichever program asks, and `up` asks
// each minute while no card is free: so a choice is made of this many, and a named card is asked for by its name
const ENOUGH = 100

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const key = () => process.env.SECRET_VAST
const hidden = text => key() ? String(text).replaceAll(key(), '<the key>') : String(text)
const json = text => { try { return JSON.parse(text) } catch { return null } }

// An error's `status` is the code Vast answered with; `unheard` says that a request may have done its work all the same
async function api (method, route, body, { keyless } = {}) {
  const what = `${method} ${route.split('?')[0]}`
  for (let attempt = 1; ; attempt++) {
    let response, text
    try {
      response = await fetch(API + route, {
        method, headers: { ...key() && !keyless ? { Authorization: `Bearer ${key()}` } : {}, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(API_MS)
      })
      text = await response.text()
    } catch (error) {
      throw Object.assign(new Error(hidden(`${what}: ${error.cause?.message ?? error.message}`)), { unheard: true })
    }
    const said = json(text)
    // A day's searches spent come back at midnight, not after a pause
    if (response.status === 429 && attempt < TRIES && said?.error !== 'search_quota_exceeded') { await sleep(PAUSE_MS * attempt); continue }
    if (response.ok && said && said.success !== false) return said
    throw Object.assign(new Error(hidden(`${what}: ${response.status} ${said?.msg ?? said?.error ?? text}`).slice(0, 400)), { status: response.status, word: said?.error, unheard: response.status >= 500 || (response.ok && !said) })
  }
}
// A key Vast does not know is answered 404 as well as a machine it does not know (`auth_error`): only the second is gone
const noSuch = error => error.status === 404 && error.word !== 'auth_error' && !/user key|authoriz/i.test(error.message)
const refusedKey = error => [401, 402, 403].includes(error.status) || (error.status === 404 && !noSuch(error))
const query = words => new URLSearchParams(Object.entries(words).map(([name, value]) => [name, typeof value === 'string' ? value : JSON.stringify(value)]))

// ---- Offers ----

// The dollars of a gigabyte each way, by the reckoned traffic
const trafficOf = offer => TRAFFIC_GB.down * offer.inet_down_cost + TRAFFIC_GB.up * offer.inet_up_cost
// Asked of the search, and read again in its answer: a filter a search does not know it may leave out unsaid
const fits = (offer, { rate, cpus, disk, hours }) => offer.verification === 'verified' && offer.rentable === true && offer.is_bid !== true && offer.num_gpus === 1 &&
  offer.gpu_arch === 'nvidia' && offer.cpu_arch === 'amd64' && offer.reliability2 >= RELIABLE && offer.direct_port_count >= PORTS && offer.cpu_cores_effective >= cpus &&
  offer.cpu_ram >= RAM_MB && offer.gpu_ram >= CARD_MB && offer.compute_cap >= COMPUTE_CAP && offer.disk_space >= disk && offer.inet_down >= DOWN_MBIT &&
  offer.duration >= hours * 3600 && offer.dph_total > 0 && offer.dph_total <= rate && offer.inet_down_cost >= 0 && offer.inet_up_cost >= 0

// A card as Vast.ai writes it: 3070 is RTX 3070, `2060 super` RTX 2060S, a4000 RTX A4000. null where that is not known
function exactName (card) {
  const [, number, kind = ''] = /^(?:nvidia )?(?:geforce )?(?:rtx )?([2-5]0[5-9]0|a\d{4})( ?super| ?s| ?ti| laptop)?$/i.exec(card.replaceAll('_', ' ').trim()) ?? []
  const word = kind.trim().toLowerCase()
  return number ? `RTX ${number.toUpperCase()}${{ super: 'S', s: 'S', ti: ' Ti', laptop: ' laptop' }[word] ?? ''}` : null
}

async function offers ({ rate, cards = [], cpus, disk, hours }) {
  const wants = { rate, cpus, disk, hours }
  const names = cards.map(exactName)
  const byName = cards.length > 0 && !names.includes(null)
  const found = new Map()
  const search = async (from, more, how) => {
    const { offers: some = [] } = await api('POST', '/v0/bundles/', {
      type: 'ondemand', limit: cards.length === 0 ? ENOUGH : MOST, order: [['dph_total', 'asc']], allocated_storage: disk,
      verified: { eq: true }, rentable: { eq: true }, rented: { eq: false }, external: { eq: false }, num_gpus: { eq: 1 }, gpu_arch: { eq: 'nvidia' }, cpu_arch: { eq: 'amd64' },
      reliability2: { gte: RELIABLE }, direct_port_count: { gte: PORTS }, cpu_cores_effective: { gte: cpus }, cpu_ram: { gte: RAM_MB }, gpu_ram: { gte: CARD_MB }, compute_cap: { gte: COMPUTE_CAP },
      disk_space: { gte: disk }, inet_down: { gte: DOWN_MBIT }, duration: { gte: Math.ceil(hours * 3600) }, dph_total: { gte: from, lte: rate }, ...more
    }, how)
    for (const offer of some) found.set(offer.id, offer)
    return some
  }
  try {
    for (let from = 0; ;) {
      const before = found.size
      const some = await search(from, byName ? { gpu_name: { in: names } } : {})
      // The dearer ones are asked for only where cards are named
      if (cards.length === 0 || some.length < MOST || found.size === before) break
      // The search holds its price to the bounds without the disk of ours
      from = some.at(-1).dph_base
    }
  } catch (error) {
    if (error.word !== 'search_quota_exceeded') throw error
    // The day's rows are spent, until 03:00 МСК: without the key a search still answers, a card's offers whole where it is alone
    for (const name of byName ? names : [null]) await search(0, name ? { gpu_name: { in: [name] } } : {}, { keyless: true })
  }
  return [...found.values()]
    .filter(offer => fits(offer, wants) && (cards.length === 0 || cards.some(name => isCard(offer.gpu_name, name))))
    .map(offer => ({
      id: offer.id, card: offer.gpu_name, cloud: 'VAST', stock: 'one', hourly: offer.dph_total, rate: Number(offer.dph_total.toFixed(4)), traffic: trafficOf(offer),
      down: offer.inet_down_cost, up: offer.inet_up_cost, cpus: Math.floor(offer.cpu_cores_effective), gb: Math.floor(offer.cpu_ram / 1000),
      // A host's machine is refused once, whichever of its cards is offered next
      which: `machine ${offer.machine_id}`, sole: true, label: `${offer.gpu_name}, ${offer.geolocation ?? 'somewhere'}`
    }))
    .sort((a, b) => a.hourly + a.traffic - b.hourly - b.traffic)
}

// ---- A machine ----

const bash = name => gzipSync(fs.readFileSync(path.join(HERE, name), 'utf8').replace(/\r\n/g, '\n')).toString('base64')
// `cps-lab-<pod>@<its last moment>`: whoever holds the key sees by it what should stand no longer
const labelOf = (name, until) => `${PREFIX}${name}@${Math.round(until / 1000).toString(36)}`
function ofLabel (label) {
  const [, name, until] = /^cps-lab-([a-z0-9-]+)(?:@([0-9a-z]+))?$/.exec(label ?? '') ?? []
  return name ? { name, until: until ? parseInt(until, 36) * 1000 : null } : null
}

function request ({ name, image, env, cmd, offer, until, dollars, disk, token }) {
  return {
    client_id: 'me',
    image,
    label: labelOf(name, until),
    disk,
    // The image as it is with the command of ours: by the kinds with ssh Vast lets in every key of the account, and any
    // machine's own key may add one there
    runtype: 'args',
    args: cmd,
    // A machine that cannot start now is refused, not left on the account stopped
    cancel_unavail: true,
    env: {
      ...env,
      END_B64: bash('pod_vast_end.sh'),
      POD_FROM: String(Math.round(Date.now() / 1000)),
      POD_DOLLARS: dollars.toFixed(4),
      POD_HOURLY: offer.hourly.toFixed(5),
      POD_DOWN: offer.down.toFixed(6),
      POD_UP: offer.up.toFixed(6),
      POD_CPUS: String(offer.cpus),
      POD_GB: String(offer.gb),
      POD_TOKEN: token,
      POD_LABEL: labelOf(name, until),
      '-p 22:22': '1',
      '-p 8080:8080': '1'
    }
  }
}

// `gone`: another took the offer first. `fatal`: the account's own trouble, which every other offer would meet too
async function order (offer, body) {
  try {
    const { new_contract: id } = await api('PUT', `/v0/asks/${offer.id}/`, body)
    if (!Number.isInteger(id)) throw Object.assign(new Error('the order was taken and no machine named'), { unheard: true })
    return { id: String(id), rate: offer.rate, hourly: offer.hourly }
  } catch (error) {
    error.gone = noSuch(error) || error.status === 410 || /no_such_ask|no longer available/.test(error.message)
    error.fatal = !error.gone && (refusedKey(error) || /credit|balance|billing|payment/i.test(error.message))
    throw error
  }
}

// These will not come to run any more, by Vast's own word
const DEAD = ['exited', 'unknown', 'offline', 'stopped']
const FAILED = /error response from daemon|error creating container|failed to create (task|shim)|failed to mount|no space left|manifest unknown|pull access denied/i
const address = (one, port) => {
  const host = String(one.public_ipaddr ?? '').trim()
  const at = Number(one.ports?.[`${port}/tcp`]?.[0]?.HostPort)
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host) && Number.isInteger(at) && at > 0 && at < 65536 ? { host, port: at } : null
}
function machine (one) {
  // The image's coming is told in lines, the last of them the newest
  const why = String(one.status_msg ?? '').trim().split('\n').at(-1)
  const state = one.actual_status ?? 'none yet'
  const web = address(one, 8080)
  return {
    id: String(one.id), ...ofLabel(one.label), state, why, runs: state === 'running', dead: DEAD.includes(state) || one.intended_status === 'stopped' || FAILED.test(why),
    web: web && `http://${web.host}:${web.port}`, direct: address(one, 22)
  }
}
async function list () {
  const all = []
  for (let after; ;) {
    const page = await api('GET', `/v1/instances/?${query({ limit: 25, order_by: [{ col: 'id', dir: 'asc' }], ...after ? { after_token: after } : {} })}`)
    if (!Array.isArray(page.instances)) throw new Error('GET /v1/instances/: an answer with no list of machines')
    all.push(...page.instances)
    after = page.next_token
    if (!after) return all.filter(one => ofLabel(one.label)).map(machine)
  }
}
// null where the account knows no such machine
async function find (id) {
  try {
    const said = await api('GET', `/v0/instances/${id}/?owner=me`)
    if (!('instances' in said)) throw new Error('GET /v0/instances/: an answer with no machine in it')
    return said.instances ? machine(said.instances) : null
  } catch (error) {
    if (noSuch(error)) return null
    throw error
  }
}

async function drop (id) {
  for (let attempt = 1; ; attempt++) {
    try {
      await api('DELETE', `/v0/instances/${id}/`, {})
      return
    } catch (error) {
      if (noSuch(error) || (!refusedKey(error) && await find(id).catch(() => undefined) === null)) return
      if (attempt >= 5 || refusedKey(error)) throw new Error(`machine ${id} was NOT destroyed: ${error.message}. Destroy it by hand at https://cloud.vast.ai/instances/ if it still stands`)
      await sleep(3000 * attempt)
    }
  }
}

// ---- What Vast tells of it ----

// `system` is the host's own log (the image, the container's start), `container` what the pod's process printed. None where
// Vast gives none: a log never costs its caller the pod
async function log (id, source = 'system', tail = 30) {
  try {
    const { result_url: at } = await api('PUT', `/v0/instances/request_logs/${id}/`, { tail: String(tail), ...source === 'system' ? { daemon_logs: 'true' } : {} })
    if (!/^https:\/\//.test(at ?? '')) return []
    for (let attempt = 0; attempt < LOG_TRIES; attempt++) {
      await sleep(LOG_PAUSE_MS)
      const answer = await fetch(at, { signal: AbortSignal.timeout(ANSWER_MS) }).catch(() => null)
      if (!answer?.ok) continue
      const lines = (await answer.text()).split(/\r?\n/).map(line => stripVTControlCharacters(line).split('\r').at(-1).trim()).filter(Boolean)
      return lines.filter((line, index) => line !== lines[index - 1]).slice(-tail).map(line => ({ ts: null, line }))
    }
  } catch { /* told as an empty log */ }
  return []
}

async function balance () {
  const { credit, balance: owed } = await api('GET', '/v0/users/current/')
  return Number(credit ?? 0) + Number(owed ?? 0)
}

// The dollars and the milliseconds billed to each machine since a moment, by its id: the card, the disk and the traffic
async function billed (since) {
  const sums = new Map()
  for (let after; ;) {
    const page = await api('GET', `/v0/charges/?${query({
      select_filters: { day: { gte: Math.floor(since / 1000), lte: Math.ceil(Date.now() / 1000) }, type: { in: ['instance'] } }, latest_first: false, limit: 100, format: 'table', ...after ? { after_token: after } : {}
    })}`)
    for (const { source, amount, items } of page.results ?? []) {
      const id = /^instance-(\d+)$/.exec(source ?? '')?.[1]
      if (!id) continue
      const sum = sums.get(id) ?? { dollars: 0, ms: 0 }
      // A row's own start and end are whole days: its hours stand in the words of its lines, the disk's the longest
      const hours = Math.max(0, ...(items ?? []).map(({ description }) => Number(/^([\d.]+) hours/.exec(description ?? '')?.[1]) || 0))
      sums.set(id, { dollars: sum.dollars + Math.abs(Number(amount) || 0), ms: sum.ms + hours * 3600e3 })
    }
    after = page.next_token
    if (!after) return sums
  }
}

// ---- Without the key ----

// Its ports are the host's, and go to another's machine once ours is gone: the pod says a word of its own there. A door that
// refuses is closed; one that says nothing may be the network's silence here, and pod_guard.mjs, which asks Vast, tells
const isGone = pod => fetch(`${pod.web}/token.txt`, { signal: AbortSignal.timeout(ANSWER_MS) }).then(
  async answer => !answer.ok || (await answer.text()).trim() !== pod.token,
  error => error.cause?.code === 'ECONNREFUSED')

export const vast = {
  title: 'Vast.ai', secret: 'VAST', guarded: true, billedAfterMs: 10 * 60e3, console: 'https://cloud.vast.ai/instances/', files: ['pod_vast_end.sh'],
  hasKey: () => Boolean(key()), webOf: () => null, isGone, offers, request, order, find, list, drop, log, balance, billed
}
