import './net_ipv4.mjs'
import { Buffer } from 'node:buffer'
import { spawn, spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { get } from './drama3_pod.mjs'
import { findFfmpeg } from './ffmpeg.mjs'
import { billByName, settleYes } from './pod_facts.mjs'
import { PROVIDERS, USUAL, nameOf, webOf } from './pod_providers.mjs'
import { LOGS, alive } from './turn.mjs'
import { DIR, ROOM, TOLD_ROOM, expected, folder, inTurn, isGone, isShared, jobAt, jobEver, jobsAt, keyFile, limitOf, logJob, login, look, marks, quoted, readJson, rootOf, slashes, sshOptions, standing, takePlace, tickets, waits } from './pod_queue.mjs'
import { DISK_GB, GRACE_MS, addPod, allOf, dollarsOf, endPod, giveYes, leftOf, secretOf, yesOf } from './pod_yes.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
// A pod draws half a minute after its packages, which take most of a minute; one not ready by then will not be
const BOOT_LIMIT_MS = 8 * 60e3
// How long it may say nothing: a host that has the image, or brings it well, is heard in a quarter of a minute to two
const SILENT_LIMIT_MS = 4 * 60e3
// When what its host does meanwhile is told, by the host's own log, and how often that is asked after
const SILENT_TOLD_MS = 60e3
const HOST_ASKED_MS = 20e3
// How long a machine just ordered may be unknown to its provider
const KNOWN_MS = 30e3
// How long one just destroyed may still be told of
const LEAVING_MS = 20e3
// What a host says of a container it cannot start: it tries again for ever, and a pod may be billed as it does
const HOST_FAILED = /error creating container|failed to create (task|shim)|failed to mount/i
// How long a pod that is ready waits for its public address, which came in 3 to 11 s to each of 28 pods that got one: a
// host with none to give never gives it
const ADDRESS_LIMIT_MS = 60e3
// How long a lost connection is sought again
const LOST_LIMIT_MS = 10 * 60e3
// How often a push that found no connection is tried, and how long after
const PUSH_TRIES = 3
const PUSH_PAUSE_MS = 5000
// One file brought back; a file past it is named, and stays on the pod while the pod stands
const FILE_LIMIT = 1e9

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const moscow = ms => `${new Date(ms + 3 * 3600e3).toISOString().slice(11, 16)} МСК`
const say = line => console.log(`[${moscow(Date.now()).slice(0, 5)}] ${line}`)
const spent = pod => dollarsOf(pod.name, pod, Date.now() - pod.created)

// Written at once, since a pipe of Windows loses what a process that exits still holds
function help () {
  fs.writeSync(1, fs.readFileSync(path.join(HERE, 'pod_help.txt'), 'utf8').replaceAll('\r\n', '\n'))
}
function options (words, known) {
  const got = {}
  while (words.length > 0 && words[0].startsWith('--') && words[0] !== '--') {
    const name = words.shift().slice(2)
    if (name === 'help') { help(); process.exit(0) }
    if (!(name in known)) throw new Error(`no --${name}: ${Object.keys(known).map(key => `--${key}`).join(', ')}`)
    if (known[name] === Boolean) { got[name] = true; continue }
    const value = words.shift()
    if (value === undefined) throw new Error(`--${name} wants a value`)
    if (known[name] === Array) (got[name] ??= []).push(value)
    else if (known[name] === String) got[name] = value
    else if (Number(value) > 0) got[name] = Number(value)
    else throw new Error(`--${name} is a number above 0`)
  }
  return got
}

// ---- Renting ----

// The key of a provider is asked for before anything is done by it
function withKey (provider, act) {
  const { title, secret, hasKey } = PROVIDERS[provider]
  if (!hasKey()) throw new Error(`${title}'s key is not here: withsecret ${secret} -- node scripts/pod.mjs ${act}`)
  return PROVIDERS[provider]
}

const START = ['bash', '-c', 'echo "$START_B64" | base64 -d | gunzip > /start.sh && exec bash /start.sh']
const packed = name => gzipSync(fs.readFileSync(path.join(HERE, name), 'utf8').replace(/\r\n/g, '\n')).toString('base64')
const script = name => Buffer.from(fs.readFileSync(path.join(HERE, name), 'utf8').replace(/\r\n/g, '\n')).toString('base64')

// What any provider's machine is started with; its own module makes the order of it
const start = (until, idle, publicKey) => ({
  // No host keeps an image, this one neither: each pod brings all of it. So one of our own with the browser, Node and the
  // libraries laid in is no gain: at 923 MB its container began at 99 s, where this one's 413 MB, and all that
  // pod_start.sh adds side by side, were ready at 56 on the same card
  image: 'python:3.12',
  cmd: START,
  env: {
    START_B64: packed('pod_start.sh'),
    // No PUBLIC_KEY: Vast.ai lays the account's own key under that name, or an empty word where it has none
    POD_KEY: publicKey,
    POD_UNTIL: String(Math.round(until / 1000)),
    POD_IDLE: String(Math.round(idle * 60)),
    REPO: spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: HERE, encoding: 'utf8' }).stdout.trim(),
    NODE: 'v24.11.0',
    PNPM: '11.28.8',
    ELECTRON: '45.8.2',
    NVIDIA_DRIVER_CAPABILITIES: 'all'
  }
})

// Causes that are ours or the account's, whatever the host, by what they say: met on two machines alike they stop `up`,
// where a host's own trouble sends it on to the next
const OURS = [/^its own key is refused by its ssh/, /^it ended before it was ready/, /^it cannot end itself/]
const oursOf = message => OURS.find(one => one.test(message))

// Follows a new pod to its ready stage and its addresses, telling each stage; throws what stopped it, with its log's end
async function untilReady (provider, pod, tell, encoder) {
  const { id, created } = pod
  let web = provider.webOf(id)
  let direct = null
  let told = 0
  let openAt = null
  let hostAsked = 0
  let heard = ''
  // An answer that did not come says nothing of the machine: the limits below judge it
  const placeOf = () => provider.find(id).catch(error => { tell(error.message); return { runs: false, dead: false, state: heard, why: '' } })
  const seconds = () => Math.round((Date.now() - created) / 1000)
  // What the host says of it, for a pod that cannot say it itself
  const host = lines => lines.slice(-4).map(({ line }) => `\n  its host: ${line.slice(0, 200)}`).join('') || '; its host\'s log is empty'
  for (;;) {
    const stages = (web && await get(`${web}/stages.txt`))?.trim().split('\n') ?? []
    for (const line of stages.slice(told)) tell(`${line.replace(/^\d+ /, '')} (${seconds()} s)`)
    told = Math.max(told, stages.length)
    const failed = stages.find(line => / failed: /.test(line))
    if (failed) throw new Error(`${failed.replace(/^\d+ failed: /, '')}\n${((await get(`${web}/start.log`)) ?? '').trim().split('the card:\n').at(-1).split('\n').slice(-14).join('\n')}`)
    // It ends by itself, and goes from the account before it is asked why
    if (stages.some(line => / end$/.test(line))) throw new Error(`it ended before it was ready: ${stages.filter(line => !/ (end|destroying itself.*|stopping itself.*)$/.test(line)).at(-1)?.replace(/^\d+ /, '') ?? 'no stage before'} was its last stage`)
    if (encoder && stages.some(line => / no encoder of/.test(line))) throw new Error('its card gives no encoder, and one is asked for')
    const ready = stages.some(line => encoder ? line.endsWith(' the card\'s encoder') : / ready$/.test(line))
    if (ready && direct) return { ...direct, web }
    // Asked only while something of it is not known, or it says nothing
    if (!web || ready || (provider.guarded && stages.length === 0)) {
      const at = await placeOf() ?? { runs: false, dead: Date.now() - created > KNOWN_MS, state: `not known to ${provider.title}`, why: '' }
      if (at.dead) throw new Error(`its host cannot start it: it is ${at.state}${at.why ? `, ${at.why.slice(0, 300)}` : ''}`)
      web ??= at.web
      // Known to its drop too, should it not come to be ready
      pod.web = web
      direct = at.direct ?? null
      if (ready && direct) return { ...direct, web }
      const says = `${at.state}${at.why && !at.runs ? `, ${at.why.slice(0, 160)}` : ''}`
      if (provider.guarded && says !== heard) tell(`${says} (${seconds()} s)`)
      heard = says
      // Its place is told once it runs: a host with none to give never gives it
      if (ready || (at.runs && !(web && direct))) {
        openAt ??= Date.now()
        if (Date.now() - openAt > ADDRESS_LIMIT_MS) throw new Error(`${ready ? 'ready' : 'it runs'}, but no public address for its ssh came in ${ADDRESS_LIMIT_MS / 1000} s: its host has none to give`)
      }
    }
    if (stages.length === 0 && Date.now() - created > SILENT_TOLD_MS && Date.now() - hostAsked > HOST_ASKED_MS) {
      const lines = await provider.log(id)
      if (lines.slice(-4).some(({ line }) => HOST_FAILED.test(line))) throw new Error(`its host cannot start it${host(lines)}`)
      if (hostAsked === 0) tell(`no stage of it yet (${seconds()} s)${host(lines)}`)
      hostAsked = Date.now()
    }
    if (stages.length === 0 && Date.now() - created > SILENT_LIMIT_MS) throw new Error(`no stage was heard from it in ${SILENT_LIMIT_MS / 60e3} min${host(await provider.log(id))}`)
    if (Date.now() - created > BOOT_LIMIT_MS) throw new Error(`not ready in ${BOOT_LIMIT_MS / 60e3} min, last at "${stages.at(-1)?.replace(/^\d+ /, '')}"${host(await provider.log(id))}`)
    await sleep(4000)
  }
}

// ---- The second hold ----

// Where nothing of the provider's ends a machine at its hour, a process of this computer watches it from its order on
function watch (provider, name, id, until) {
  if (!PROVIDERS[provider].guarded) return
  const guard = spawn(process.execPath, [path.join(HERE, 'pod_guard.mjs'), provider, name, id, String(Math.round(until))], { cwd: os.homedir(), detached: true, stdio: 'ignore', windowsHide: true })
  fs.writeFileSync(marks(name, id).guard, String(guard.pid))
  guard.unref()
}
const isWatched = (name, id) => { const pid = Number(readJson(marks(name, id).guard)); return pid > 0 && alive(pid) }
// Ends a machine, and leaves word for the one that watches it should that fail
async function end (provider, name, id) {
  if (PROVIDERS[provider].guarded) fs.writeFileSync(marks(name, id).unwanted, '')
  await PROVIDERS[provider].drop(id)
}
// The machines of this project on an account, those past their last moment ended first, and those whose watch a restart of
// this computer took away watched again
async function onAccount (provider, name) {
  const all = await PROVIDERS[provider].list()
  const left = []
  for (const pod of all) {
    fs.mkdirSync(folder(pod.name), { recursive: true })
    if (pod.until && Date.now() > pod.until + GRACE_MS) {
      say(`${pod.name} (${pod.id}) stands past its last moment, ${moscow(pod.until)}: destroying it`)
      try { await end(provider, pod.name, pod.id); endPod(pod.name, pod.id); continue } catch (error) { say(error.message); process.exitCode = 4 }
    } else if (pod.until && !isWatched(pod.name, pod.id)) watch(provider, pod.name, pod.id, pod.until)
    left.push(pod)
  }
  return name === undefined ? left : left.filter(pod => pod.name === name)
}

// The dollars and the hours are those of the operator's yes: the dollars are shared evenly among the pods named, so
// however each of them goes, all of them together cost no more
async function up (words) {
  const names = []
  while (words.length > 0 && !words[0].startsWith('--')) names.push(words.shift())
  if (names.length === 0) names.push('main')
  if (new Set(names).size < names.length) throw new Error('two pods of one name')
  names.forEach(folder)
  if (words.includes('--again')) {
    if (words.length > 1) throw new Error('up <pod>... --again takes the hours, the dollars and the cards of the yes the pod was raised by, and no other word')
    for (const name of names) if (yesOf(name)?.until > Date.now()) withKey(nameOf(yesOf(name)), `up ${name} --again`)
    // A bill that cannot be had leaves what was reckoned, which is no less
    await Promise.all(names.map(name => settleYes(name).catch(() => false)))
    return raiseAll(names, names.map(name => {
      const left = leftOf(name)
      if (!left) throw new Error(`${name}: nothing is left of a yes to it, so the operator is asked for one`)
      say(`${name}: at most $${left.spent.toFixed(2)} of its $${left.of.toFixed(2)} spent; it stands until ${moscow(left.until)} at the latest, or ${left.idle} min without a command`)
      return left
    }))
  }
  // Five idle minutes outlast nearly every pause between commands (26 of 1358 were longer): three would save at most 3 % of the
  // pods' minutes, and order a pod again twice as often, its agent waiting for it each time
  const { hours = 3, rate = 1, budget = 2, wait = 15, idle = 5, card = '', cpus = 4, disk = DISK_GB, encoder, dry, runpod } = options(words, { runpod: Boolean, cpus: Number, disk: Number, hours: Number, rate: Number, budget: Number, wait: Number, idle: Number, card: String, encoder: Boolean, dry: Boolean })
  if (!Number.isInteger(disk) || disk < 20) throw new Error('--disk is whole gigabytes, 20 at least')
  const cards = card.split(',').map(name => name.trim()).filter(Boolean)
  const share = budget / names.length
  const provider = runpod ? 'runpod' : USUAL
  const { title, hasKey, offers, request, balance, files } = PROVIDERS[provider]
  if (!dry) withKey(provider, `up ${names.join(' ')} ...`)
  const money = hasKey() ? await balance() : null
  const broke = money !== null && !(money > 0)
  if (broke && !dry) throw new Error(`${title}'s account has no money ($${money.toFixed(2)}): the operator is to put some on it, and nothing was looked for`)
  if (provider === 'runpod') withKey(provider, `up ${names.join(' ')} --runpod ...`)
  const list = await offers({ rate, cards, cpus, disk, hours })
  const inStock = list.filter(offer => offer.stock !== 'NONE')
  const told = inStock.slice(0, 12).map(offer => `${offer.label.replace(/^NVIDIA (GeForce )?/, '')} $${offer.rate}${offer.traffic > 0 ? ` and $${offer.traffic.toFixed(2)} of traffic` : ''}`)
  say(`${title}: ${money === null ? 'its key is not here, so the balance is not told and only 64 offers drawn by chance are seen' : `balance $${money.toFixed(2)}${broke ? ', NO MONEY: nothing can be raised' : ''}`}; ${list.length} offers at $${rate}/h or less, in stock: ${told.join('; ') || 'none'}${inStock.length > told.length ? `; and ${inStock.length - told.length} more` : ''}`)
  say(`${names.join(', ')}: at most ${hours} h and $${share.toFixed(2)} each, $${budget} in all; a pod ends after ${idle} min without a command`)
  if (dry) {
    for (const name of ['pod_start.sh', 'pod_run.sh', ...files]) {
      const checked = spawnSync('bash', ['-n', slashes(path.join(HERE, name))], { encoding: 'utf8' })
      say(`${name}: ${checked.status === 0 ? 'reads as bash' : checked.stderr || checked.error?.message}`)
    }
    const offer = inStock[0] ?? list[0]
    if (!offer) return say('no offer to show an order of')
    const until = Date.now() + Math.min(hours, (share - offer.traffic) / offer.hourly) * 3600e3
    const body = request({ name: names[0], ...start(until, idle, '<the public key>'), offer, until, dollars: share, disk, cpus, token: '<a word of its own>' })
    for (const name of Object.keys(body.env).filter(one => one.endsWith('_B64'))) body.env[name] = `<${body.env[name].length} characters>`
    console.log(JSON.stringify(body, null, 1))
    return
  }
  await raiseAll(names, names.map(() => ({ provider, hours, rate, cards, cpus, disk, encoder, budget: share, wait, idle })))
}

// Two agents may want one pod again at the same moment: the second is told that it is being raised
function claim (name) {
  const file = path.join(folder(name), 'raising')
  fs.mkdirSync(folder(name), { recursive: true })
  const other = Number(readJson(file))
  if (other > 0 && other !== process.pid && alive(other)) throw new Error(`up already: ${name} is being raised by process ${other}`)
  fs.writeFileSync(file, String(process.pid))
  process.on('exit', () => fs.rmSync(file, { force: true }))
}

async function raiseAll (names, yeses) {
  names.forEach(claim)
  const providers = [...new Set(yeses.map(nameOf))]
  for (const provider of providers) {
    const money = await PROVIDERS[provider].balance()
    if (!(money > 0)) throw new Error(`${PROVIDERS[provider].title}'s account has no money ($${money.toFixed(2)}): the operator is to put some on it, and nothing was looked for`)
  }
  const up = (await Promise.all(providers.map(provider => onAccount(provider)))).flat().map(pod => pod.name)
  // One of the same name on the other provider's account is known by its record here
  for (const pod of standing()) if (names.includes(pod.name) && !up.includes(pod.name) && !providers.includes(nameOf(pod)) && !await isGone(pod)) up.push(pod.name)
  const standingThere = [...new Set(up)].filter(name => names.includes(name))
  if (standingThere.length > 0) throw new Error(`up already: ${standingThere.join(', ')} (pod.mjs status, pod.mjs down <pod>)`)
  // An interrupted run leaves no pod half raised
  const drops = new Set()
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void Promise.allSettled([...drops].map(drop => drop())).finally(() => process.exit(1)) })
  const raised = await Promise.allSettled(names.map((name, at) => raise(name, yeses[at], drops)))
  raised.forEach((one, at) => { 
    if (one.status !== 'rejected') return
    say(`${names[at]}: ${one.reason.message}`)
    if (/ NOT de/.test(one.reason.message)) process.exitCode = 4
  })
  const ready = names.filter((_, at) => raised[at].value === true)
  say(`${ready.length} of ${names.length} up${ready.length > 0 ? `: ${ready.join(', ')}` : ''}`)
  if (ready.length < names.length) process.exitCode ??= 3
}

// One pod from the first card free to its ready stage; true once it takes commands, false when no card came
async function raise (named, yes, drops) {
  const { hours, rate, cards, cpus, disk = DISK_GB, encoder, budget, wait, idle } = yes
  const by = nameOf(yes)
  const provider = PROVIDERS[by]
  const tell = line => say(`${named}: ${line}`)
  const key = keyFile(named)
  fs.mkdirSync(folder(named), { recursive: true })
  for (const old of [key, `${key}.pub`, ...['known_hosts', 'pod.json', 'sent.json', 'silent'].map(file => path.join(folder(named), file))]) fs.rmSync(old, { force: true })
  const made = spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', `cps-lab-${named}`, '-f', key], { encoding: 'utf8' })
  if (made.status !== 0) throw new Error(`ssh-keygen: ${made.error?.message ?? made.stderr}`)
  const publicKey = fs.readFileSync(`${key}.pub`, 'utf8').trim()
  if (!yes.pods) giveYes(named, { ...yes, until: Date.now() + hours * 3600e3 + wait * 60e3 })
  // What the pods dropped on the way cost comes out of the same dollars
  let lost = 0
  const untilOf = offer => Math.min(yes.until ?? Infinity, Date.now() + Math.min(hours, (budget - lost - offer.traffic) / offer.hourly) * 3600e3)
  const refused = new Set()
  const tried = new Set()
  const ours = new Set()
  let pod = null
  let ready = false
  const drop = async () => {
    if (!pod) return
    // One that never was ready took what it counted, not what was set aside for a pod's whole life
    if (provider.guarded) pod.traffic = pod.web ? Number(await get(`${pod.web}/traffic.txt`)) || pod.traffic : 0
    await end(by, named, pod.id)
    endPod(named, pod.id, pod.traffic)
    lost += spent(pod)
    tell(`${pod.id} deleted, about $${spent(pod).toFixed(3)}`)
    pod = null
  }
  drops.add(drop)
  // An order whose answer was lost left a machine nobody here knows by its id: none stood under this name before it
  let unheard = false
  const dropUnknown = async () => {
    for (const { id } of await onAccount(by, named)) if (id !== pod?.id) { await end(by, named, id); tell(`${id} deleted, an order whose answer was lost`) }
  }
  try {
    for (const last = Date.now() + wait * 60e3; Date.now() < last;) {
      for (const offer of await provider.offers({ rate, cards, cpus, disk, hours: Math.min(hours, ((yes.until ?? Infinity) - Date.now()) / 3600e3) })) {
        if (Date.now() >= last) break
        const { which, label } = offer
        if (offer.stock === 'NONE' || refused.has(which)) continue
        const until = untilOf(offer)
        if (until - Date.now() < 10 * 60e3) throw new Error(`$${(budget - lost).toFixed(2)} and ${Math.round(((yes.until ?? Infinity) - Date.now()) / 60e3)} min are left, under ten minutes of ${label}`)
        const token = crypto.randomBytes(12).toString('hex')
        try {
          const answer = await provider.order(offer, provider.request({ name: named, ...start(until, idle, publicKey), offer, until, dollars: budget - lost, disk, cpus, token }))
          pod = { name: named, provider: by, id: answer.id, card: offer.card, cloud: offer.cloud, rate: answer.rate, hourly: answer.hourly, traffic: offer.traffic, disk, created: Date.now(), until, idle, token }
          addPod(named, pod)
          watch(by, named, pod.id, until)
        } catch (error) {
          if (pod) throw error
          if (error.unheard) { unheard = true; await dropUnknown() }
          if (error.fatal) throw new Error(`${error.message}: any other card would be refused too`)
          // Gone between the search and the order; anything else is the request's own fault, told once a card
          if (!error.gone) { tell(`${label}: ${error.message}`); refused.add(which) }
          continue
        }
        tell(`${pod.id} on ${label} at $${pod.rate}/h, until ${moscow(until)}`)
        try {
          Object.assign(pod, await untilReady(provider, pod, tell, encoder))
          fs.rmSync(path.join(folder(named), 'known_hosts'), { force: true })
          const heard = askNew(pod, `${ROOM}; echo "$CPUS processors, $GB GB, $(nvidia-smi --query-gpu=name,memory.total --format=csv,noheader)"`, 60e3)
          pod.head = ask(pod, `git -C ${rootOf(pod)}/repo.git rev-parse HEAD`)
          fs.writeFileSync(path.join(folder(named), 'pod.json'), JSON.stringify(pod, null, 1))
          tell(`ready in ${Math.round((Date.now() - pod.created) / 1000)} s: ${heard}`)
          ready = true
          // It may have come to the account since
          if (unheard) await dropUnknown().catch(error => tell(error.message))
          const warm = warmUp(pod, tell)
          await handWork(pod, tell)
          await warm
          return true
        } catch (error) {
          tell(error.message)
          const cause = oursOf(error.message)
          // The encoder and the address are matters of the host, not of the card: the same card is tried once more on another
          if (offer.sole || !/no encoder|no public address/.test(error.message) || tried.has(which)) refused.add(which)
          tried.add(which)
          await drop()
          if (ours.has(cause)) throw new Error(`the same on two machines, so it is no host's fault and no other card is tried: ${error.message.split('\n')[0]}`)
          if (cause) ours.add(cause)
        }
      }
      tell('no card is free, looking again in a minute')
      await sleep(60e3)
    }
    tell(`no card came free in ${wait} min`)
    return false
  } finally {
    drops.delete(drop)
    if (!ready) {
      await drop()
      await dropUnknown().catch(error => {
        tell(`${error.message}. Whether a machine of this name was left is not known: see ${provider.console}`)
        process.exitCode = 4
      })
    }
  }
}

// The packages, the page of the checkout this file stands in and a browser on it, ready before the first command asks
// (warm_up.mjs); the pod takes commands all the while, and one that fails here costs them nothing
const warmUp = (pod, tell) => new Promise(resolve => {
  const began = Date.now()
  const packages = pod.name === 'landing'
  const child = spawn(process.execPath, [path.join(HERE, 'pod.mjs'), 'run', '--pod', pod.name, ...(packages ? ['--no-page'] : []), '--', 'node', 'scripts/warm_up.mjs', ...(packages ? ['--packages'] : [])],
    { cwd: path.resolve(HERE, '..'), stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  let said = ''
  for (const from of [child.stdout, child.stderr]) from.on('data', part => { said += part })
  child.once('error', () => resolve())
  child.once('close', code => {
    tell(code === 0 ? `warm in ${Math.round((Date.now() - began) / 1000)} s: the packages${packages ? '' : ', the page and a browser on it'}` : `not warm (${code}), so its first command is: ${said.trim().split('\n').slice(-2).join(' ').slice(0, 300)}`)
    resolve()
  })
})

// The laws' kept runs and the long runs of the step's model they read (laws_kept.mjs) stand on the pod that ran them and go
// with it. So those the last landing's `pnpm test` read or made, master's own, come home once it has landed (`kept`), and a new
// pod is handed them: over the pods' network by one that stands, else from here. The laws run without them, only longer
const KEPT_WORK = '/tmp/space-law-kept'
const KEPT_HOME = path.join(LOGS, 'laws-kept')
// A pod's link home is the operator's phone
const KEPT_LIMIT_MS = 4 * 60e3

async function kept ([name, since]) {
  const pod = standing().find(one => one.name === name) ?? (() => { throw fault(3, `no pod ${name} is up`) })()
  if (!(Number(since) > 0)) throw new Error('pod.mjs kept <pod> <since, in seconds of the epoch>')
  fs.mkdirSync(KEPT_HOME, { recursive: true })
  const here = new Set(fs.readdirSync(KEPT_HOME))
  // Every file of a run is touched by it, read or made
  const theirs = ask(pod, `cd ${KEPT_WORK} && find . -maxdepth 1 -type f -newermt @${Math.floor(Number(since))} \\( -name '*.json' -o -name '*.work' \\) -printf '%f\\n'`).split('\n').filter(Boolean)
  const wanted = theirs.filter(file => !here.has(file))
  const began = Date.now()
  let bytes = 0
  if (wanted.length > 0) {
    const box = fs.mkdtempSync(path.join(LOGS, 'laws-coming-'))
    try {
      const packed = path.join(box, 'kept.tgz')
      const out = fs.openSync(packed, 'w')
      const code = await listen(pod, `cd ${KEPT_WORK} && tar czf - -T -`, part => { bytes += part.length; fs.writeSync(out, part) }, wanted.join('\n'))
      fs.closeSync(out)
      if (code !== 0) throw new Error(`the laws' kept runs did not come from ${name}: ssh ended with ${code}`)
      unpack(packed, box)
      for (const file of wanted) fs.renameSync(path.join(box, file), path.join(KEPT_HOME, file))
    } finally {
      fs.rmSync(box, { recursive: true, force: true })
    }
  }
  const set = new Set(theirs)
  for (const file of here) if (!set.has(file)) fs.rmSync(path.join(KEPT_HOME, file), { force: true })
  say(`${theirs.length} kept runs of the laws are master's, ${wanted.length} of them new here: ${(bytes / 1e6).toFixed(1)} MB packed, ${((Date.now() - began) / 1000).toFixed(0)} s`)
}
// Windows' own tar takes a drive's path, Git's takes it for a host
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'tar.exe') : 'tar'
function unpack (file, into) {
  const { status, stderr, error } = spawnSync(tar, ['-xzf', file, '-C', into], { encoding: 'utf8', windowsHide: true })
  if (status !== 0) throw new Error(`tar: ${error?.message ?? stderr.trim()}`)
}

async function handFromHere (pod, tell) {
  let files = []
  try { files = fs.readdirSync(KEPT_HOME) } catch { return }
  if (files.length === 0) return
  const began = Date.now()
  const box = fs.mkdtempSync(path.join(LOGS, 'laws-going-'))
  try {
    const packed = path.join(box, 'kept.tgz')
    fs.writeFileSync(path.join(box, 'list'), files.join('\n'))
    const { status, stderr } = spawnSync(tar, ['-czf', packed, '-C', KEPT_HOME, '-T', path.join(box, 'list')], { encoding: 'utf8', windowsHide: true })
    if (status !== 0) throw new Error(`tar: ${stderr.trim()}`)
    // A file is laid whole or not at all: a run that begins meanwhile reads no half of one
    const code = await new Promise(resolve => {
      const child = spawn('ssh', [...sshOptions(pod), login(pod), `mkdir -p ${KEPT_WORK}.coming ${KEPT_WORK} && tar xzf - -C ${KEPT_WORK}.coming && find ${KEPT_WORK}.coming -type f -exec mv -n -t ${KEPT_WORK} {} + ; rm -rf ${KEPT_WORK}.coming`], { stdio: ['pipe', 'ignore', 'inherit'], timeout: KEPT_LIMIT_MS, windowsHide: true })
      child.stdin.on('error', () => {})
      fs.createReadStream(packed).pipe(child.stdin)
      child.once('close', resolve)
      child.once('error', () => resolve(1))
    })
    tell(code === 0 ? `${files.length} kept runs of the laws went there from here: ${(fs.statSync(packed).size / 1e6).toFixed(1)} MB packed, ${((Date.now() - began) / 1000).toFixed(0)} s` : `the laws' kept runs did not go there (${code}): its laws run without them`)
  } catch (error) {
    tell(`the laws' kept runs did not go there: ${error.message}`)
  } finally {
    fs.rmSync(box, { recursive: true, force: true })
  }
}
async function handWork (pod, tell) {
  const others = standing().filter(one => one.name !== pod.name).sort((a, b) => Number(isShared(b.name)) - Number(isShared(a.name)))
  for (const from of others) {
    if (await isGone(from)) continue
    const file = `kept-${crypto.randomBytes(8).toString('hex')}.tgz`
    try {
      ask(from, `cd ${KEPT_WORK} && ls | grep -E '[.](work|json)$' > /tmp/${file}.list && tar czf ${rootOf(from)}/pub/${file} -T /tmp/${file}.list`)
      const came = ask(pod, `mkdir -p ${KEPT_WORK} && curl -sfm 60 ${webOf(from)}/${file} | tar xz -C ${KEPT_WORK} && ls ${KEPT_WORK} | wc -l`, 80e3)
      if (Number(came) === 0) continue
      tell(`${came} kept runs of the laws came from ${from.name}`)
      return
    } catch {
      // It keeps none, or does not answer: another is asked
    } finally {
      try { ask(from, `rm -f ${rootOf(from)}/pub/${file} /tmp/${file}.list`, 20e3) } catch {}
    }
  }
  await handFromHere(pod, tell)
}

// Whose account a pod is on: its yes says, or the record of the machine
const accountOf = name => nameOf(yesOf(name) ?? readJson(path.join(folder(name), 'pod.json')))
const withKeys = act => {
  const those = Object.keys(PROVIDERS).filter(provider => PROVIDERS[provider].hasKey())
  if (those.length === 0) withKey(USUAL, act)
  for (const provider of Object.keys(PROVIDERS)) if (!those.includes(provider) && standing().some(pod => nameOf(pod) === provider)) say(`${PROVIDERS[provider].title} is not asked, though a pod may stand there: its key goes by withsecret ${PROVIDERS[provider].secret}`)
  return those
}

async function down (words) {
  const { all } = options(words, { all: Boolean })
  const names = words
  // Several agents share the account: a pod goes by its name, and every one of them only when that is said
  if (!all && names.length === 0) throw new Error(`name the pods to end, or --all; up now: ${(await Promise.all(withKeys('down').map(provider => onAccount(provider)))).flat().map(pod => pod.name).join(', ') || 'none'}`)
  names.forEach(folder)
  const accounts = all ? withKeys('down --all') : [...new Set(names.map(accountOf))]
  for (const provider of accounts) withKey(provider, `down ${names.join(' ')}`)
  const chosen = async () => (await Promise.all(accounts.map(async provider => (await onAccount(provider)).map(pod => ({ ...pod, provider }))))).flat().filter(pod => all || names.includes(pod.name))
  const there = await chosen()
  for (const name of names) {
    if (there.some(pod => pod.name === name)) continue
    const pod = readJson(path.join(folder(name), 'pod.json'))
    if (pod) endPod(name, pod.id)
    if (pod) say(`${name} (${pod.id}) had ended by itself: at most $${Math.min(spent(pod), dollarsOf(name, pod, pod.until - pod.created)).toFixed(2)} on ${pod.card}`)
    fs.rmSync(path.join(folder(name), 'pod.json'), { force: true })
  }
  for (const { id, name, provider } of there) {
    try { await end(provider, name, id) } catch (error) { say(error.message); continue }
    endPod(name, id)
    const state = path.join(folder(name), 'pod.json')
    const pod = readJson(state)
    say(`${name} (${id}) deleted${pod?.id === id ? `, ${((Date.now() - pod.created) / 60e3).toFixed(0)} min on ${pod.card}, about $${spent(pod).toFixed(2)}` : ''}`)
    fs.rmSync(state, { force: true })
  }
  for (const name of new Set([...names, ...there.map(pod => pod.name)])) {
    const sum = allOf(name)
    if (sum?.pods > 1) say(`${name}: ${sum.pods} machines by one yes, ${sum.minutes.toFixed(0)} min and at most $${sum.dollars.toFixed(2)} in all`)
  }
  let left = await chosen()
  for (const from = Date.now(); left.length > 0 && Date.now() - from < LEAVING_MS;) {
    await sleep(3000)
    left = await chosen()
  }
  const money = await Promise.all(accounts.map(async provider => `${PROVIDERS[provider].title} $${(await PROVIDERS[provider].balance()).toFixed(2)}`))
  say(`${there.length === 0 ? 'no pod was up; ' : ''}pods left: ${left.length}${all ? '' : ' of those'}; balance ${money.join(', ')}, counted minutes late`)
  if (left.length > 0) {
    for (const { id, name, provider } of left) say(`${name} (${id}) STILL STANDS and costs money: end it at ${PROVIDERS[provider].console}`)
    process.exitCode = 4
  }
}

// ---- Working on it ----

function ask (pod, command, timeout = 40e3, input = '') {
  const heard = spawnSync('ssh', [...sshOptions(pod), login(pod), command], { encoding: 'utf8', timeout, input })
  if (heard.status !== 0) throw new Error(`the pod does not answer: ${heard.error?.message ?? heard.stderr.trim()}`)
  return heard.stdout.trim()
}

// The first word with a new pod, whose ssh may refuse the key it was given
function askNew (pod, command, timeout) {
  try { return ask(pod, command, timeout) } catch (error) {
    if (/Permission denied/.test(error.message)) throw new Error(`its own key is refused by its ssh: ${error.message}`)
    throw error
  }
}

// The pod a command goes to when it is none of the shared: the one named, or the only one up, or main
function choose (wanted) {
  const all = standing().filter(one => !isShared(one.name))
  const pod = wanted ? all.find(one => one.name === wanted) : all.length === 1 ? all[0] : all.find(one => one.name === 'main')
  if (!pod && all.length > 0) throw new Error(`${wanted ? `no pod ${wanted}` : 'several pods'}: name one of ${all.map(one => one.name).join(', ')} by --pod`)
  return pod
}

function git (args, { cwd, env } = {}) {
  const ran = spawnSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...env }, maxBuffer: 1 << 28 })
  if (ran.status !== 0) throw new Error(`git ${args[0]}: ${(ran.error?.message ?? ran.stderr).trim()}`)
  return ran.stdout.trim()
}

// The working tree as a commit, written beside the checkout's own index, and the push of it: nothing of the checkout's
// branch or index moves. Its parents are commits the pod holds (its clone's, the last sent and the last of this
// checkout), by which git knows what is there already: a commit with none goes over whole, 11 MB in 80 s on a phone
const baseOf = top => git(['merge-base', 'HEAD', 'master'], { cwd: top })
function treeOf (top, extra) {
  // A folder of its own: git leaves the lock of a command that was killed, and a later process may bear the same number
  const own = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-index-'))
  const index = path.join(own, 'index')
  const env = { GIT_INDEX_FILE: index }
  try {
    fs.copyFileSync(path.resolve(top, git(['rev-parse', '--git-path', 'index'], { cwd: top })), index)
    git(['add', '-A'], { cwd: top, env })
    if (extra.length > 0) git(['add', '-f', '--', ...extra], { cwd: top, env })
    return git(['write-tree'], { cwd: top, env })
  } finally {
    fs.rmSync(own, { recursive: true, force: true })
  }
}
async function send (pod, top, { id, folder: name }, tree) {
  const sentFile = path.join(folder(pod.name), 'sent.json')
  const sent = readJson(sentFile) ?? {}
  const checkout = name.split('.')[0]
  // The commit the branch left master at goes along: a check holds the change against it (SPACE_BASE)
  const held = commits => [...new Set(commits)].filter(commit => commit && spawnSync('git', ['cat-file', '-e', `${commit}^{commit}`], { cwd: top }).status === 0)
  const parents = held([baseOf(top), pod.head, sent.last, sent[checkout]])
  const commitOn = these => git(['commit-tree', tree, ...these.flatMap(parent => ['-p', parent]), '-m', `pod: ${name}`], { cwd: top })
  let commit = commitOn(parents)
  let sure = false
  for (let left = PUSH_TRIES; ;) {
    try {
      git(['push', '-q', '--force', `ssh://${login(pod)}:${pod.port}${rootOf(pod)}/repo.git`, `${commit}:refs/pod/${id}`], { cwd: top, env: { GIT_SSH_COMMAND: ['ssh', ...sshOptions(pod)].map(quoted).join(' ') } })
      break
    } catch (error) {
      // A pod that lacks a commit it was sent once takes the tree over what its clone holds
      if (!sure && /unresolved deltas|unpack|missing necessary|revision walk/.test(error.message)) {
        sure = true
        commit = commitOn(held([baseOf(top), pod.head]))
        continue
      }
      // The link drops for a moment, and two trees sent at once that hold one new pack meet as it is put in its place; a pod
      // that refuses the tree itself refuses it again
      if (--left === 0 || (/remote rejected|unpack/.test(error.message) && !/unable to migrate objects/.test(error.message))) throw Object.assign(error, { refused: true })
      await sleep(PUSH_PAUSE_MS)
    }
  }
  fs.writeFileSync(sentFile, JSON.stringify({ ...readJson(sentFile), last: commit, [checkout]: commit }))
  return commit
}

// A command's output, its bytes handed on as they come; answers ssh's code. `input` is what the command reads
const listen = (pod, command, take, input = '') => new Promise(resolve => {
  const child = spawn('ssh', [...sshOptions(pod), login(pod), command], { stdio: ['pipe', 'pipe', 'inherit'] })
  // A connection refused closes its input before it is written
  child.stdin.on('error', () => {})
  child.stdin.end(input)
  child.stdout.on('data', take)
  child.once('close', code => resolve(code ?? 1))
})
// An error that says by its code what to do with the command
const fault = (exit, message) => Object.assign(new Error(message), { exit })
const lostLine = (pod, job) => fault(75, `the connection was lost, and ${job.id} may still run: pod.mjs wait ${job.id} takes it up while ${pod.name} stands`)
const RAISE = pod => `raise it in what is left of its yes: withsecret ${secretOf(pod.name)} -- node scripts/pod.mjs up ${pod.name} --again`
const ended = (pod, job) => fault(3, `${pod.name} has ended, and ${job.id} with it: run the command again (${RAISE(pod)})`)
async function read (pod, job, command) {
  for (const from = Date.now(); ;) {
    const parts = []
    if (await listen(pod, command, part => parts.push(part)) === 0) return Buffer.concat(parts)
    if (await isGone(pod)) throw ended(pod, job)
    if (Date.now() - from > LOST_LIMIT_MS) throw lostLine(pod, job)
    await sleep(5000)
  }
}

// What a job wrote there, of it the files its line names and those of scratch/ and --back: no other path is written here,
// and no code of this checkout is written over, since the machine that sends them is another's
const CODE = /\.([cm]?[jt]sx?|sh|py|ps1)$/
function mayCome (job, file) {
  if (!file || path.posix.normalize(file) !== file || /^\/|^\.\.\/|\\|:|(^|\/)\.git(\/|$)/.test(file)) return false
  if (CODE.test(file) && fs.existsSync(path.join(job.top, file))) return false
  return job.line.includes(file) || ['scratch', ...job.back ?? []].some(one => file.startsWith(`${one}/`))
}
// Which of the files a job wrote come here, by its list of them (`size path` a line), telling those that do not
function wantedOf (pod, job, list) {
  return list.split('\n').filter(Boolean).map(line => {
    const [, size, file] = /^(\d+) (.+)$/.exec(line) ?? []
    const large = Number(size) > FILE_LIMIT
    const comes = mayCome(job, file)
    if (!comes) console.error(`pod: ${file ?? line} is not taken: it is code of this checkout, or a path the command had no word of`)
    else if (large) console.error(`pod: ${file} is ${Math.round(size / 1e6)} MB and stays there, at ${rootOf(pod)}/jobs/${job.id}/new/${file}`)
    return { file, size: Number(size), comes: comes && !large, large }
  })
}

// Every connection to a pod takes some two seconds to open from here, so a job's end comes by the one its output came by:
// after `mark` its code, the second it ended, what it says of its start (pod_run.sh) and the files it wrote, one after another in the order of their list, and
// `mark` again. A film is not among them: it comes as it is encoded (takeAsWritten)
const endOf = (at, mark, films, taken) => `echo ${mark}
if [ -f ${at}/code ]; then
  cat ${at}/code; stat -c %Y ${at}/code
  echo "$(cat ${at}/ready 2> /dev/null) $(cat ${at}/browser 2> /dev/null)"
  L=${taken ? '/dev/null' : `${at}/new.txt`}
  wc -c < $L; cat $L
  while read -r S F; do
    [ "$S" -le ${FILE_LIMIT} ] || continue
    case "$F" in ${films.map(quoted).join('|') || '\'\''}) continue ;; esac
    cat "${at}/new/$F"
  done < $L
else echo killed; fi
echo ${mark}`

// Reads such a connection: the output handed to `say` as it comes, each file written beside its place, which it takes once
// whole. `got.whole` once the second mark has come; what a dropped connection left out comes with the next one's end
function readEnd (pod, job, mark, films, say) {
  const got = { whole: false, code: null, since: null, start: {}, files: [], stays: false }
  let rest = Buffer.alloc(0)
  let ended = false
  let coming = null
  let writing = null
  const line = () => {
    const at = rest.indexOf(10)
    if (at < 0) return null
    const text = rest.subarray(0, at).toString('utf8')
    rest = rest.subarray(at + 1)
    return text
  }
  // Each answers whether it took a step, and is asked again until it did not
  const output = () => {
    const at = rest.indexOf(mark)
    // The output's last bytes may be the first of the mark
    let held = 0
    if (at < 0) for (let length = Math.min(mark.length - 1, rest.length); length > 0 && held === 0; length--) if (rest.subarray(rest.length - length).toString('latin1') === mark.slice(0, length)) held = length
    const said = rest.subarray(0, at < 0 ? rest.length - held : at)
    if (said.length > 0) say(said)
    rest = rest.subarray(at < 0 ? rest.length - held : at + mark.length + 1)
    ended = at >= 0
    return ended
  }
  const head = () => {
    if (rest.indexOf(10) < 0) return false
    const before = rest
    const code = line()
    if (code === 'killed') { got.code = code; coming = []; return true }
    const since = line()
    const start = line()
    const size = line()
    if (size === null || rest.length < Number(size)) { rest = before; return false }
    got.code = code
    got.since = since
    // A job an older run.sh ran says neither
    const [ready, browser] = start.split(' ')
    got.start = { ...(ready ? { ready: Number(ready) } : {}), ...(browser ? { browser } : {}) }
    const listed = wantedOf(pod, job, rest.subarray(0, Number(size)).toString('utf8'))
    rest = rest.subarray(Number(size))
    got.files = listed.filter(one => one.comes)
    got.stays = listed.some(one => one.large)
    coming = listed.filter(one => !one.large && !films.includes(one.file))
    return true
  }
  const file = () => {
    writing ??= { ...coming[0], left: coming[0].size, out: null, into: path.join(job.top, coming[0].file) }
    if (writing.comes && writing.out === null) {
      fs.mkdirSync(path.dirname(writing.into), { recursive: true })
      writing.out = fs.openSync(`${writing.into}.part`, 'w')
    }
    const part = rest.subarray(0, writing.left)
    if (writing.out !== null && part.length > 0) fs.writeSync(writing.out, part)
    rest = rest.subarray(part.length)
    writing.left -= part.length
    if (writing.left > 0) return false
    if (writing.out !== null) {
      fs.closeSync(writing.out)
      fs.renameSync(`${writing.into}.part`, writing.into)
    }
    writing = null
    coming.shift()
    return true
  }
  return {
    got,
    take (part) {
      rest = rest.length > 0 ? Buffer.concat([rest, part]) : part
      while (!got.whole) {
        if (!ended) { if (!output()) return; continue }
        if (coming === null) { if (!head()) return; continue }
        if (coming.length > 0) { if (!file()) return; continue }
        const last = line()
        if (last === null) return
        if (last !== mark) return
        got.whole = true
      }
    },
    // What a connection that dropped left half written
    drop () {
      if (writing?.out == null) return
      fs.closeSync(writing.out)
      fs.rmSync(`${writing.into}.part`, { force: true })
    }
  }
}

// A film in its place: as it came while it was encoded, or, where that is not the pod's to the byte, fetched whole
async function placeFilm (pod, job, { file, size }, film) {
  const at = `${rootOf(pod)}/jobs/${job.id}/new/${file}`
  const into = path.join(job.top, file)
  if ((await read(pod, job, `sha1sum < ${quoted(at)}`)).toString('utf8').startsWith(film.sha)) return settle(film.into, into)
  // Written as it comes: a film in 4K is hundreds of megabytes
  const half = `${into}.part`
  const out = fs.openSync(half, 'w')
  let come = 0
  const code = await listen(pod, `cat ${quoted(at)}`, part => { come += part.length; fs.writeSync(out, part) })
  fs.closeSync(out)
  if (code !== 0 || come !== size) {
    fs.rmSync(half, { force: true })
    if (await isGone(pod)) throw ended(pod, job)
    throw lostLine(pod, job)
  }
  settle(half, into)
}

// The films a line makes, which come here as they are encoded: what `space.mjs render` writes. Another .mp4 of a line is
// read by it, and goes over
function filmsOf (line) {
  const at = line.findIndex((word, index) => word === 'render' && /(^|\/)space\.mjs$/.test(line[index - 1] ?? ''))
  return at < 0 ? [] : line.slice(at + 1).filter(word => word.endsWith('.mp4'))
}
// The box that says a film is in fragments stands in its first bytes
const FRAGMENTED = 'mvex'
const HEAD_BYTES = 4096
// A film in its place: one that came in fragments is laid out with one index at its start, its picture and sound as they
// were encoded, since a player finds its length and its moments by that index
function settle (come, into) {
  const head = Buffer.alloc(HEAD_BYTES)
  const file = fs.openSync(come, 'r')
  fs.readSync(file, head, 0, HEAD_BYTES, 0)
  fs.closeSync(file)
  if (!head.includes(FRAGMENTED)) return fs.renameSync(come, into)
  const ffmpeg = findFfmpeg()
  const whole = `${into}.whole`
  const laid = ffmpeg ? spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', come, '-map', '0', '-c', 'copy', '-movflags', '+faststart', '-f', 'mp4', whole], { encoding: 'utf8' }) : null
  if (laid?.status === 0) {
    fs.renameSync(whole, into)
    fs.rmSync(come)
    return
  }
  fs.rmSync(whole, { force: true })
  fs.renameSync(come, into)
  console.error(`pod: ${path.basename(into)} is left in fragments, ${ffmpeg ? `since ffmpeg could not lay it out: ${(laid.stderr || laid.error?.message || '').trim().slice(0, 300)}` : 'since no ffmpeg is here to lay it out (SPACE_FFMPEG, ~/.space-film or the PATH)'}`)
}

// A film taken as it is encoded, into `<film>.part` beside its place: on a card's encoder its file only grows
// (SPACE_STREAM in mcp/local_encoder.cjs), so by the last frame all but the last fragment is here. Answers the hash of
// what came: with another than the pod's, the film is fetched whole. So is one that is not in fragments, of which nothing
// is taken before its end (Chrome moves what it wrote to lay the index at the start)
async function takeAsWritten (pod, job, file) {
  const at = quoted(`${rootOf(pod)}/at/${job.folder}/${file}`)
  const pid = `${rootOf(pod)}/jobs/${job.id}/pid`
  const into = path.join(job.top, `${file}.part`)
  fs.mkdirSync(path.dirname(into), { recursive: true })
  const out = fs.openSync(into, 'w')
  const hash = crypto.createHash('sha1')
  let come = 0
  let lostAt = null
  for (;;) {
    const code = await listen(pod, `P=$(cat ${pid}); while :; do F=${at}; [ -e $F.part ] && F=$F.part; [ $F -nt ${pid} ] && head -c ${HEAD_BYTES} $F | grep -q ${FRAGMENTED} && break; kill -0 $P 2> /dev/null || exit 0; sleep 0.3; done; exec tail -s 0.2 --pid=$P -c +${come + 1} -f $F`, part => {
      come += part.length
      lostAt = null
      hash.update(part)
      fs.writeSync(out, part)
    })
    if (code === 0) break
    lostAt ??= Date.now()
    if (Date.now() - lostAt > LOST_LIMIT_MS || Date.now() > pod.until) break
    await sleep(5000)
  }
  fs.closeSync(out)
  return { file, into, sha: hash.digest('hex') }
}

// What a job said, kept here for `wait` and for whoever lost the terminal it was told in
const outFile = (pod, id) => path.join(folder(pod.name), 'outs', `${id}.txt`)
const overAt = job => job.ended ? `, ${moscow(job.ended)}` : ''
// A job's output to its end, whatever the connection does: the job is the pod's own process, and a line that dropped is
// taken up at the byte it stopped at. `start` is the script that starts it (startOf), read by the first connection, and
// `begun` is called once its process is born
const NEVER_BORN = 44
async function attend (pod, job, start = '', begun = () => {}) {
  const at = `${rootOf(pod)}/jobs/${job.id}`
  const names = filmsOf(job.line)
  let films = null
  // What a job wrote comes here once: at its first end heard it leaves the pod's disk
  const born = () => {
    if (films) return
    begun()
    films = job.followed ? [] : names.map(file => takeAsWritten(pod, job, file))
  }
  if (!start) born()
  const out = outFile(pod, job.id)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, '')
  // Whoever waits for the job knows by this process that its end is being heard
  if (!start && !job.followed) fs.writeFileSync(path.join(folder(pod.name), 'jobs', `${job.id}.json`), JSON.stringify({ ...job, client: process.pid }))
  let heard = 0
  let lostAt = null
  let got
  for (;;) {
    const from = Date.now()
    const mark = crypto.randomBytes(16).toString('hex')
    const end = readEnd(pod, job, mark, names, part => {
      heard += part.length
      fs.appendFileSync(out, part)
      process.stdout.write(part)
    })
    got = end.got
    // The job started, its process is told by a byte of its own before the output
    let first = Boolean(start)
    const code = await listen(pod, 'bash -s', part => {
      lostAt = null
      if (first) {
        first = false
        born()
        part = part.subarray(1)
      }
      if (part.length > 0) end.take(part)
    }, `${start}[ -s ${at}/pid ] || exit ${NEVER_BORN}
${start ? 'echo -n +' : ''}
tail -s 0.2 --pid=$(cat ${at}/pid) -c +${heard + 1} -f ${at}/out || exit 1
${endOf(at, mark, names, job.followed)}
`)
    if (code === 0 && got.whole) break
    end.drop()
    if (!first) start = ''
    if (code === NEVER_BORN) {
      // Its record goes, or the same command run again takes this dead one up for ever (sentBefore)
      fs.rmSync(path.join(folder(pod.name), 'jobs', `${job.id}.json`), { force: true })
      throw fault(3, `${job.id} never started on ${pod.name}: run the command again`)
    }
    // A line that held for a while was there, though a quiet job said nothing over it
    if (Date.now() - from > 60e3) lostAt = null
    lostAt ??= Date.now()
    if (await isGone(pod)) throw ended(pod, job)
    if (Date.now() - lostAt > LOST_LIMIT_MS) throw lostLine(pod, job)
    console.error('pod: the connection dropped, taking it up again')
    await sleep(5000)
  }
  // A job killed from outside (the pod's memory ran out, pod.mjs stop) left no code
  const { code, since } = got
  process.exitCode = code === 'killed' ? 137 : Number(code)
  if (job.followed) {
    console.error(`pod: ${job.id} on ${pod.name} ${code === 'killed' ? 'was killed' : `ended with ${code}, and what it wrote came here when that was first heard`}${overAt(job)}`)
    return
  }
  for (const film of await Promise.all(films)) {
    const written = got.files.find(one => one.file === film.file)
    if (written) await placeFilm(pod, job, written, film)
    fs.rmSync(film.into, { force: true })
  }
  const back = got.files.map(({ file }) => file)
  fs.writeFileSync(path.join(folder(pod.name), 'jobs', `${job.id}.json`), JSON.stringify({ ...job, followed: true, ended: Date.now(), code, back }))
  // Fetched, it holds the pod no longer (pod_start.sh, idle_limit), and what was fetched is taken off its disk. Nobody
  // waits for the mark: without it the pod stands some minutes more
  spawn('ssh', [...sshOptions(pod), login(pod), `touch ${at}/taken${got.stays ? '' : ` && rm -rf ${at}/new`}`], { stdio: 'ignore', detached: true, windowsHide: true }).unref()
  logJob(pod, job, since ? Math.max(job.began, Number(since) * 1000) : Date.now(), code, got.start)
  console.error(`pod: ${job.id} on ${pod.name} ${code === 'killed' ? 'was killed' : `ended with ${code}`} after ${((Date.now() - job.began) / 1000).toFixed(1)} s${code === 'killed' ? ': stopped by hand, or its pod ran out of memory; nothing of it comes back' : back.length > 0 ? `, brought back ${back.join(', ')}` : ''}: ${job.line.join(' ').slice(0, 120)}`)
}

// The same command of this checkout sent before, whose client was cut and whose end nobody hears: of the same tree it is
// answered, to be heard to its end; of a tree that has moved on it is ended, since it holds a place and the card
async function sentBefore (top, line, extra) {
  for (const pod of standing()) {
    for (const job of jobsAt(pod)) {
      if (job.began < pod.created || job.top !== top || job.followed || !job.client || alive(job.client) || job.line.join('\n') !== line.join('\n') || await isGone(pod)) continue
      if (job.tree && job.tree === treeOf(top, extra)) return { pod, job }
      try {
        if (endJob(pod, job)) console.error(`pod: ${job.id} on ${pod.name}, this command sent before from a tree that has moved on and heard by nobody, is stopped`)
      } catch {
        // Its pod does not answer: it ends with it
      }
    }
  }
  return null
}

// A pod that is being raised takes the command once it is ready: `name`, or any of the shared where none is named
const RAISING_MS = 1000
async function untilRaised (name) {
  const raising = () => {
    let names = []
    try { names = name === undefined ? fs.readdirSync(DIR).filter(isShared) : [name] } catch { return undefined }
    return names.find(one => { const pid = Number(readJson(path.join(folder(one), 'raising'))); return pid > 0 && alive(pid) })
  }
  const stands = () => standing().some(pod => name === undefined ? isShared(pod.name) : pod.name === name)
  if (stands() || !raising()) return
  console.error(`pod: ${raising()} is being raised: waiting for it`)
  while (!stands() && raising()) await sleep(RAISING_MS)
}

async function run (words) {
  const { with: extra = [], back = [], bare, 'no-page': pageless, 'base-page': based, detach, limit = Number(process.env.SPACE_POD_LIMIT), pod: name = process.env.SPACE_POD } = options(words, { with: Array, back: Array, bare: Boolean, 'no-page': Boolean, 'base-page': Boolean, detach: Boolean, limit: Number, pod: String })
  if (words[0] === '--') words.shift()
  if (words.length === 0) throw new Error('pod.mjs run [--pod <pod>] [--detach] [--limit <minutes>] [--bare | --no-page | --base-page] [--with <path>]... [--back <folder>]... -- <command...>')
  const top = path.resolve(git(['rev-parse', '--show-toplevel'], { cwd: process.cwd() }))
  if (path.resolve(process.cwd()).toLowerCase() !== top.toLowerCase()) throw new Error(`run it from the checkout's root, ${top}`)
  // A path is told as git and the pod tell it; a word of JSON is no path
  const line = words.map(word => /[\\/]/.test(word) && !/\s|^[{["]/.test(word) ? slashes(word).replace(/^(\.\/)+(?=.)/, '') : word)
  const isHere = word => { try { return fs.statSync(path.join(top, word)).isFile() } catch { return false } }
  // A film being made is not sent, though its last render lies in its place
  const films = filmsOf(line)
  const files = line.filter(word => !word.startsWith('-') && !path.isAbsolute(word) && !films.includes(word) && isHere(word))
  const ignored = [...new Set([...files, ...extra.map(slashes)])].filter(file => spawnSync('git', ['check-ignore', '-q', '--', file], { cwd: top }).status === 0)
  const checkout = path.basename(top).replace(/[^\w.-]/g, '-')
  const asked = Date.now()
  const session = process.env.CLAUDE_CODE_SESSION_ID
  if (name === undefined && standing().length === 0) await untilRaised()
  const pooled = name === undefined ? standing().some(one => isShared(one.name)) : isShared(name)
  const jobFor = () => {
    // The process too: a landing starts its checks in one millisecond, and two jobs of one name push one ref
    const id = `${checkout.replace(/^canvas-particles-space-?/, '') || 'main'}-${Date.now().toString(36).slice(-6)}${process.pid.toString(36)}`
    // Beside another command of its checkout it has a folder of its own there; where this machine does not know of the other,
    // pod_run.sh finds the folder taken
    const beside = place && [...place.told.running.map(one => one.job), ...place.coming].some(one => one?.folder === checkout)
    return { id, draws, folder: detach || beside ? `${checkout}.${id}` : checkout, top, line, back: back.map(slashes), session, asked, began: Date.now(), client: detach ? 0 : process.pid }
  }
  // One given no page may draw too (the lab's programs), a second or two at a time
  const draws = !bare && !pageless
  const before = await sentBefore(top, line, ignored)
  if (before) {
    console.error(`pod: ${before.job.id} on ${before.pod.name}, this command sent before from this same tree, is taken up`)
    return attend(before.pod, before.job)
  }
  // The shared pods this tree did not go to: the next one gets it
  const refused = new Set()
  let place, pod, job, commit
  while (!commit) {
    await untilRaised(pooled ? undefined : name)
    place = pooled ? await takePlace({ line, top, session, folder: checkout, draws }, text => console.error(`pod: ${text}`), refused) : null
    pod = place?.pod ?? (isShared(name) ? null : choose(name))
    if (!pod) {
      console.error(`pod: no ${pooled ? `${refused.size > 0 ? 'other ' : ''}shared pod is up and answers` : 'pod is up'}`)
      process.exitCode = 3
      return
    }
    job = jobFor()
    try {
      job.tree = treeOf(top, ignored)
      commit = await send(pod, top, job, job.tree)
    } catch (error) {
      place?.drop()
      if (!error.refused) throw error
      if (!pooled) throw fault(3, await isGone(pod) ? `${pod.name} has ended; ${RAISE(pod)}` : `the tree did not go to ${pod.name}: ${error.message}`)
      console.error(`pod: the tree did not go to ${pod.name}, so another is sought: ${error.message.split('\n').slice(-2).join(' ')}`)
      refused.add(pod.name)
      // What it said a moment ago gives nobody else a place there
      fs.rmSync(path.join(folder(pod.name), 'said.json'), { force: true })
    }
  }
  const { id } = job
  try {
    const at = `${rootOf(pod)}/jobs/${id}`
    const env = [`POD_ROOT=${rootOf(pod)}`, `POD_KIN=${standing().filter(one => one.id !== pod.id).map(webOf).join(' ')}`, `POD_BACK=${job.back.join(' ')}`, `POD_BASE_PAGE=${based ? 1 : ''}`, `POD_LIMIT=${limit > 0 ? Math.ceil(limit * 60) : limitOf(line)}`, `SPACE_STREAM=${films.length > 0 ? 1 : 0}`, 'SPACE_HERE=1', `SPACE_BASE=${baseOf(top)}`]
    const inner = ['env', ...env, 'bash', `${at}/run.sh`, job.folder, commit, bare ? 'bare' : pageless ? 'packages' : 'page', ...line].map(quoted).join(' ')
    // Written before it runs: whoever looks at the pod reads there whose job it is. What runs it goes along, so a pod raised
    // from another checkout runs it as this one says
    const jobs = path.join(folder(pod.name), 'jobs')
    fs.mkdirSync(jobs, { recursive: true })
    fs.writeFileSync(path.join(jobs, `${id}.json`), JSON.stringify(job))
    const start = Buffer.from(`${TOLD_ROOM}\n${inner}\necho $? > ${at}/code\n`).toString('base64')
    // By the standard input, both as base64: the ssh of Git for Windows cuts a command line past some 8 kB (a check of 145
    // mirrors, each named) and ends well, with nothing started
    const born = `mkdir -p ${at} && cd ${at} || exit 1
if [ ! -s pid ]; then
base64 -d > run.sh <<< ${script('pod_run.sh')}
base64 -d > start.sh <<< ${start}
setsid nohup bash start.sh > out 2>&1 < /dev/null &
echo $! > pid
fi
`
    if (!detach) return await attend(pod, job, born, () => place?.drop())
    try {
      if (!/^\d+$/.test(ask(pod, 'bash -s', 40e3, `${born}cat pid\n`))) throw new Error('no process of the job was born')
    } catch {
      throw await isGone(pod) ? ended(pod, job) : lostLine(pod, job)
    }
  } finally {
    place?.drop()
  }
  console.log(`${id} runs on ${pod.name}: node scripts/pod.mjs wait ${id}`)
}

// A job by its name, with the pod that holds it. The folder of a pod raised again still names the jobs of the machine
// before, which went with it
function jobOf (id) {
  if (!id) throw new Error('name a job: pod.mjs status lists them')
  for (const pod of standing()) {
    const job = jobAt(pod, id)
    if (job && job.began >= pod.created) return [pod, job]
  }
  const { pod, job } = jobEver(id) ?? {}
  if (!job) throw new Error(`no job ${id} was sent from this machine`)
  if (job.followed) throw new Error(`${id} was heard to its end${overAt(job)}, and whatever it brought back came then; its pod, ${pod.name}, has ended`)
  throw ended(pod, job)
}
const follow = ([id]) => attend(...jobOf(id))
// Ends a job at work; false where it was over
function endJob (pod, job) {
  const at = `${rootOf(pod)}/jobs/${job.id}`
  // A job leads a process group of its own (setsid), which is gone once it has ended
  if (ask(pod, `[ ! -f ${at}/code ] && kill -- -$(cat ${at}/pid) 2> /dev/null && echo stopped || echo over`) !== 'stopped') return false
  // Nothing of it comes back, so nobody is to follow it
  fs.writeFileSync(path.join(folder(pod.name), 'jobs', `${job.id}.json`), JSON.stringify({ ...job, followed: true, ended: Date.now(), code: 'killed' }))
  logJob(pod, job, Date.now(), 'killed')
  return true
}
function stop (ids) {
  if (ids.length === 0) jobOf()
  for (const id of ids) say(endJob(...jobOf(id)) ? `${id} is stopped` : `${id} was over before`)
}

// How often `wait` looks at what this machine knows of the jobs, how long it gives a command sent a moment ago to come
// into the line, and how much of an output it tells
const WAIT_MS = 300
const COMING_MS = 3000
const LAST_LINES = 6
const LOST = 75
const NOTHING = 3
// How long ago a job may have ended, unheard by `wait`, to be named by the next one
const BEFORE_MS = 10 * 60e3
const markTold = (pod, job) => fs.writeFileSync(path.join(folder(pod.name), 'jobs', `${job.id}.json`), JSON.stringify({ ...job, told: true }))
function tellEnd (pod, job) {
  markTold(pod, job)
  const out = outFile(pod, job.id)
  let said = []
  try { said = fs.readFileSync(out, 'utf8').trimEnd().split('\n').slice(-LAST_LINES) } catch { /* it said nothing here */ }
  console.log(`${job.id} ${job.code === 'killed' ? 'was killed' : `ended with ${job.code ?? '?'}`} after ${((job.ended - job.began) / 1000).toFixed(1)} s${job.back?.length > 0 ? `, brought back ${job.back.join(', ')}` : ''}: ${job.line.join(' ').slice(0, 160)}`)
  for (const line of said.filter(Boolean)) console.log(`  ${line.slice(0, 300)}`)
  if (said.length === LAST_LINES) console.log(`  the whole: ${slashes(out)}`)
}
async function wait (words) {
  const { any, most = 9 } = options(words, { any: Boolean, most: Number })
  const top = path.resolve(git(['rev-parse', '--show-toplevel'], { cwd: process.cwd() }))
  for (const id of words) if (!jobEver(id)) throw new Error(`no job ${id} was sent from this machine`)
  const from = Date.now()
  // The jobs seen at work, each with its pod, and those whose end was told
  const seen = new Map(words.map(id => [id, jobEver(id).pod]))
  const over = new Set()
  const taken = new Map()
  let bad = false
  // What ended since the last `wait`: a command in the background may have failed before this one was asked
  const before = (words.length > 0 ? [] : standing()).flatMap(pod => jobsAt(pod).map(job => ({ pod, job }))).filter(({ job }) => job.top === top && job.ended && !job.told && from - job.ended < BEFORE_MS && job.code !== undefined)
  for (const { pod, job } of before) markTold(pod, job)
  for (const { job } of before.filter(({ job }) => job.code !== '0')) console.log(`${job.id} had ended ${Math.round((from - job.ended) / 1000)} s before, ${job.code === 'killed' ? 'killed' : `with ${job.code}`}: ${job.line.join(' ').slice(0, 160)}`)
  const well = before.filter(({ job }) => job.code === '0').length
  if (well > 0) console.log(`${well} had ended before with 0`)
  for (;;) {
    const jobs = standing().flatMap(pod => jobsAt(pod).filter(job => job.began >= pod.created && !job.followed && (words.length > 0 ? words.includes(job.id) : job.top === top)).map(job => ({ pod, job })))
    const line = words.length > 0 ? [] : tickets().filter(one => one.top === top)
    for (const { pod, job } of jobs) {
      seen.set(job.id, pod)
      if ((job.client && alive(job.client)) || taken.get(job.id)?.exitCode === null) continue
      if (taken.get(job.id)?.exitCode === NOTHING) {
        // Told once, and no later `wait` stands at it
        fs.writeFileSync(path.join(folder(pod.name), 'jobs', `${job.id}.json`), JSON.stringify({ ...job, followed: true, told: true, ended: Date.now(), code: 'lost' }))
        console.log(`${job.id}: nothing came of it on ${pod.name}, which has ended or never started it: send it again: ${job.line.join(' ').slice(0, 160)}`)
        over.add(job.id)
        bad = true
        continue
      }
      // Its client hears it no more, or never did
      if (taken.has(job.id)) throw lostLine(pod, job)
      taken.set(job.id, spawn(process.execPath, [path.join(HERE, 'pod_client.mjs'), 'follow', job.id], { stdio: 'ignore', cwd: top, windowsHide: true }))
    }
    for (const [id, pod] of seen) {
      if (over.has(id) || jobs.some(({ job }) => job.id === id)) continue
      const job = jobAt(pod, id)
      over.add(id)
      if (job?.followed) tellEnd(pod, job)
      else console.log(`${id}: ${pod.name} has ended, and it with it: send it again`)
      bad ||= job?.code !== '0'
    }
    if (any && over.size > 0) break
    if (jobs.length + line.length === 0 && (seen.size > 0 || Date.now() - from > COMING_MS)) break
    if (Date.now() - from > most * 60e3) {
      console.log(`still at work after ${most} min: ${[...jobs.map(({ pod, job }) => `${job.id} on ${pod.name}, ${Math.round((Date.now() - job.began) / 1000)} s`), ...line.map(one => `in the line for ${Math.round((Date.now() - one.asked) / 1000)} s: ${(one.line ?? []).join(' ').slice(0, 80)}`)].join('; ')}. Call wait again`)
      process.exitCode = LOST
      break
    }
    await sleep(WAIT_MS)
  }
  if (seen.size === 0 && process.exitCode === undefined) console.log('nothing this checkout sent is at work')
  if (bad && process.exitCode === undefined) process.exitCode = 1
  // A follower started here goes on by itself when `wait` ends before it
  for (const one of taken.values()) one.unref()
}

const DOING = { draws: 'draws', waits: 'waits for the card there', works: 'works' }
async function status () {
  const all = standing()
  if (all.length === 0) return say('no pod is up')
  const looks = await Promise.all(all.map(look))
  all.forEach((pod, index) => {
    const sum = allOf(pod.name)
    // What the pod says of its network now, for the reckoning of its dollars
    if (looks[index]?.traffic > 0) fs.writeFileSync(marks(pod.name, pod.id).traffic, String(looks[index].traffic))
    say(`${pod.name} (${pod.id}): ${pod.card.replace(/^NVIDIA (GeForce )?/, '')}, ${pod.cloud.toLowerCase()}, $${pod.rate}/h, about $${spent(pod).toFixed(2)} so far${sum?.pods > 1 ? `, at most $${sum.dollars.toFixed(2)} with those of its yes before it` : ''}, until ${moscow(pod.until)}${pod.idle ? `, or ${pod.idle} min without a command` : ' (sooner when idle)'}`)
    const told = looks[index]
    if (!told) {
      console.log('the pod does not answer; a pod that was idle has ended by itself')
      process.exitCode = 1
      return
    }
    console.log(`${told.cpus} processors${isShared(pod.name) ? `, ${told.running.length} of ${told.places} places taken` : ''}; the card ${told.card}; ${told.disk} of its disk's ${pod.disk ?? DISK_GB} GB free; ${told.idle} s since the last command`)
    for (const { id, doing, job } of told.running) console.log(`running: ${id}, ${DOING[doing]}${job ? `, ${Math.round((Date.now() - job.began) / 1000)} s: ${job.line.join(' ').slice(0, 100)}` : ''}`)
    // Its files go with the pod until somebody brings them back
    for (const id of told.ended.filter(one => jobAt(pod, one)?.followed !== true)) console.log(`ended, nothing of it brought back yet: pod.mjs wait ${id}`)
  })
  const line = inTurn(tickets())
  if (line.length > 0) say(`waiting for a place on the shared pods, the next one first: ${line.length}${expected(all.map((pod, index) => ({ pod, told: looks[index] })))}`)
  for (const one of line) console.log(`${Math.round((Date.now() - one.asked) / 1000)} s: ${path.basename(one.top ?? '')}: ${(one.line ?? []).join(' ').slice(0, 100)}`)
}
function told (words) {
  const { hours = 24 } = options(words, { hours: Number })
  waits(hours)
}


// The bill of every account whose key is here, by the pods' names
async function bill (words) {
  const { days = 2 } = options(words, { days: Number })
  for (const provider of withKeys('bill')) {
    // Whoever holds the key looks for a machine that should stand no longer
    await onAccount(provider)
    const rows = await billByName(provider, Date.now() - days * 864e5)
    const line = ({ name, pods, ms, dollars }) => console.log(`${(name ?? 'not in rented.jsonl').padEnd(20)} ${String(pods).padStart(3)} machines  ${(ms / 60e3).toFixed(0).padStart(5)} min  $${dollars.toFixed(2)}`)
    say(`billed by ${PROVIDERS[provider].title} for the pods of the last ${days} days, whole days by UTC; an hour may come to the bill up to an hour late`)
    rows.forEach(line)
    if (rows.length > 1) line({ name: 'in all', pods: rows.reduce((sum, row) => sum + row.pods, 0), ms: rows.reduce((sum, row) => sum + row.ms, 0), dollars: rows.reduce((sum, row) => sum + row.dollars, 0) })
  }
}
// The provider's own record of a pod that stands, for one that does not answer
async function log ([name]) {
  if (!name) throw new Error('name the pod: pod.mjs log <pod>')
  folder(name)
  const provider = withKey(accountOf(name), `log ${name}`)
  const pod = (await onAccount(accountOf(name), name))[0] ?? (() => { throw fault(3, `no pod ${name} is on ${provider.title}'s account, which keeps no log of one that has ended`) })()
  for (const source of ['system', 'container']) {
    say(`${name}: ${source === 'system' ? 'its host' : 'its own process'}`)
    for (const { ts, line } of await provider.log(pod.id, source)) console.log(`${ts ? `${moscow(Date.parse(ts))}  ` : ''}${line}`)
  }
}

const [command, ...words] = process.argv.slice(2)
const commands = { up, run, wait, follow, stop, status, waits: told, kept, down, bill, log }
if ([command, words[0]].some(word => ['--help', '-h'].includes(word))) {
  help()
  process.exit(0)
}
if (!(command in commands)) {
  console.error('node scripts/pod.mjs up | run | wait | follow | stop | status | waits | kept | down | bill | log (--help prints how)')
  process.exit(2)
}
try {
  await commands[command](words)
} catch (error) {
  console.error(`pod: ${error.message}`)
  process.exitCode = error.exit ?? 1
}
