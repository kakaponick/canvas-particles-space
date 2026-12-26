// Rented machines with a card each: the agents write here, and the pods count, compile and draw. The `pod-swarm` skill
// says how a task is cut among them.
//
//   withsecret RUN_POD -- node scripts/pod.mjs up [<pod>...] [--hours 3] [--rate 1] [--budget 2] [--wait 15] [--idle 5] [--card <name>,...] [--cpus 4] [--encoder] [--dry]
//   withsecret RUN_POD -- node scripts/pod.mjs up <pod>... --again        a pod that ended, in what is left of its yes
//   node scripts/pod.mjs run [--pod <pod>] [--detach] [--bare | --no-page] [--with <path>]... [--back <folder>]... -- <command...>
//   node scripts/pod.mjs follow <job>        its output from the start, and what it wrote brought back
//   node scripts/pod.mjs stop <job>...       ends them; nothing they wrote comes back
//   node scripts/pod.mjs status              every pod that is up, its load, its jobs, its dollars, and who waits for a place
//   node scripts/pod.mjs waits [--hours 24]  how long the commands waited for a place, and how long they ran
//   withsecret RUN_POD -- node scripts/pod.mjs down <pod>... | --all    those pods, or every agent's
//   node scripts/pod.mjs --help              this text
//
// up rents the pods named (`main` by default) side by side and exits 3 when one of them got no card. It waits for the
// operator's yes to their number, the hours, the dearest $/h (--rate) and the dollars of all of them together
// (--budget, shared evenly). The first card free is taken, the cheapest first, Secure and Community alike, looked for
// once a minute for --wait minutes; a pod whose Chrome does not see its card is deleted and the next card tried. A pod
// ends by itself: at its last moment (--hours, or sooner where its dollars at its card's price run out), or after
// --idle minutes without a command, twice that before its first one and while a result stands that nobody fetched. The
// next pod is ready in a minute or two, so an idle one is ended rather than kept: --again orders one more by the same
// yes (pod_yes.mjs), to the same last moment and for the dollars left. Runpod deletes a pod as its main process ends,
// and stops it a few minutes past its last moment should that process hang. --dry shows the cards, the limits and the
// request, and rents nothing. --card takes only cards whose names hold one of the words given ("RTX 5090,RTX PRO 6000
// Blackwell"); --cpus takes only machines with so many processors for it; --encoder waits for the card's own encoder
// too, two minutes at most past ready, and drops a pod whose host gives none. Whether a card in stock stands in a
// machine that --cpus or --encoder takes shows only as it is ordered.
//
// `--pod shared`, or no --pod while a shared pod is up, gives the command to the line for all of them (pod_queue.mjs),
// `--pod shared-2` too; `waiting for a place` says it stands there. A pod of another name is its task's own and takes
// whatever it is given at once.
//
// run needs no key. It sends the working tree as it stands, uncommitted edits too, runs the command in it, and brings
// back what the command wrote and either its line names or lies in scratch/:
//   node scripts/pod.mjs run -- node scripts/lab.mjs shaders
//   node scripts/pod.mjs run --detach --bare -- python3 scratch/reference.py scratch/reference.json
// A file the line names goes along though git ignores it; another one (a script's own reading) is named by --with, and a
// folder whose new files are to come back though the line names none of them by --back.
// It ends when the command does, `ended with <code>` or `was killed`, or by one of the two codes below, so it is left
// in the background, several side by side, and its end is the news. --detach is for a job longer than its caller may
// run: it prints the job and returns, the job runs in a folder of its own, beside the checkout's other commands, and
// `follow` alone brings its files back, once, while the pod stands (status names the ended jobs nobody followed). A
// connection that drops ends nothing, `run` finds its job again and `follow` does so by its name. The page is built
// there, once for each state of its sources; --no-page for a command that draws no page (a law, the lab), --bare for
// one that needs no packages of the repository either (Python, with numpy, scipy, numba, sympy and mpmath). Chrome
// draws there by Vulkan, which builds every program of the scene in seconds and draws a full field as fast as OpenGL,
// whose builds take a minute. A film that `space.mjs render` makes comes here while it is encoded, is whole here as its
// render ends, and is laid out with its index at the start; pod_film.mjs renders a reel's parts side by side, on one pod
// or several. It exits with the command's own code, but for two: 3 when nothing came of it on a pod (none is up or
// answers, the tree did not go over, the pod ended in the middle), so it is run again on another, and 75 when the
// connection was lost and the job may still run there: `follow` takes it up. The host is another's machine: a secret
// never goes there.
//
// lab.mjs mirrors judges every row there but the ones the Linux driver cannot hold (scripts/mirrors/on_linux.mjs).
import './net_ipv4.mjs'
import { Buffer } from 'node:buffer'
import { spawn, spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { api, deletePod, get } from './drama3_pod.mjs'
import { findFfmpeg } from './ffmpeg.mjs'
import { alive } from './turn.mjs'
import { ROOM, TOLD_ROOM, folder, isGone, isShared, jobAt, jobEver, keyFile, logJob, login, look, quoted, readJson, rootOf, slashes, sshOptions, standing, takePlace, tickets, waits } from './pod_queue.mjs'
import { addPod, allOf, endPod, giveYes, leftOf } from './pod_yes.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PREFIX = 'cps-lab-'
// A pod draws half a minute after its packages, which take most of a minute; one not ready by then will not be
const BOOT_LIMIT_MS = 8 * 60e3
// How long it may say nothing: a host that has the image, or brings it well, is heard in a quarter of a minute to two
const SILENT_LIMIT_MS = 4 * 60e3
// What Runpod's own stop leaves the pod to end by itself first
const STOP_AFTER_MS = 5 * 60e3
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
const spent = pod => (Date.now() - pod.created) / 3600e3 * pod.rate

// The header is the help; written at once, since a pipe of Windows loses what a process that exits still holds
function help () {
  const lines = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split(/\r?\n/)
  fs.writeSync(1, lines.slice(0, lines.findIndex(line => !line.startsWith('//'))).map(line => `${line.replace(/^\/\/ ?/, '')}\n`).join(''))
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

// Every NVIDIA card either cloud offers at the rate or less, the cheapest first. A slice of a card (MIG) draws nothing
async function offers (rate, names = []) {
  const found = []
  for (const cloud of ['SECURE', 'COMMUNITY']) {
    const key = cloud.toLowerCase()
    for (const card of (await api('GET', `/v2/catalog/gpus?include=AVAILABILITY&product=POD&cloud=${cloud}`)).gpus) {
      const price = Number(card.price?.[key])
      if (card.manufacturer === 'NVIDIA' && card[key] && card.maxCount?.[key] > 0 && !/MIG/.test(card.id) && price > 0 && price <= rate &&
        (names.length === 0 || names.some(name => card.id.toLowerCase().includes(name.toLowerCase())))) {
        found.push({ id: card.id, cloud, price, stock: card.availability ?? '?' })
      }
    }
  }
  return found.sort((a, b) => a.price - b.price)
}

const script = name => Buffer.from(fs.readFileSync(path.join(HERE, name), 'utf8').replace(/\r\n/g, '\n')).toString('base64')

function request (name, offer, until, idle, publicKey, cpus) {
  return {
    name: PREFIX + name,
    image: 'python:3.12',
    cloud: offer.cloud,
    gpu: { id: offer.id, count: 1, minVcpuCountPerGpu: cpus },
    disk: 40,
    ports: ['22/tcp', '8080/http'],
    // The container's end is the pod's deletion, and the stop is Runpod's own clock behind it
    restarts: { policy: 'NEVER', terminateOnExit: true },
    stopAt: new Date(until + STOP_AFTER_MS).toISOString(),
    env: {
      START_B64: script('pod_start.sh'),
      RUN_B64: script('pod_run.sh'),
      PUBLIC_KEY: publicKey,
      POD_UNTIL: String(Math.round(until / 1000)),
      POD_IDLE: String(Math.round(idle * 60)),
      REPO: spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: HERE, encoding: 'utf8' }).stdout.trim(),
      NODE: 'v24.11.0',
      PNPM: '11.28.8',
      ELECTRON: '45.8.2',
      NVIDIA_DRIVER_CAPABILITIES: 'all'
    },
    cmd: ['bash', '-c', 'echo "$START_B64" | base64 -d > /start.sh && exec bash /start.sh']
  }
}

// Follows a new pod to its ready stage and its address, telling each stage; throws what stopped it, with its log's end
async function untilReady (id, created, tell, encoder) {
  const at = `https://${id}-8080.proxy.runpod.net`
  let told = 0
  for (;;) {
    const stages = (await get(`${at}/stages.txt`))?.trim().split('\n') ?? []
    for (const line of stages.slice(told)) tell(`${line.replace(/^\d+ /, '')} (${Math.round((Date.now() - created) / 1000)} s)`)
    told = Math.max(told, stages.length)
    const failed = stages.find(line => / failed: /.test(line))
    if (failed) throw new Error(`${failed.replace(/^\d+ failed: /, '')}\n${((await get(`${at}/start.log`)) ?? '').trim().split('\n').slice(-6).join('\n')}`)
    if (encoder && stages.some(line => / no encoder of/.test(line))) throw new Error('its card gives no encoder, and one is asked for')
    if (stages.some(line => encoder ? line.endsWith(' the card\'s encoder') : / ready$/.test(line))) {
      const direct = (await api('GET', `/v2/pods/${id}`)).ssh?.direct
      if (direct) return direct
    }
    if (stages.length === 0 && Date.now() - created > SILENT_LIMIT_MS) throw new Error(`no stage was heard from it in ${SILENT_LIMIT_MS / 60e3} min: its host is still bringing the image, or its address does not answer`)
    if (Date.now() - created > BOOT_LIMIT_MS) throw new Error(`not ready in ${BOOT_LIMIT_MS / 60e3} min, last at "${stages.at(-1)?.replace(/^\d+ /, '')}"`)
    await sleep(4000)
  }
}

const onAccount = async name => (await api('GET', '/v2/pods')).pods.filter(pod => name === undefined ? pod.name.startsWith(PREFIX) : pod.name === PREFIX + name)
const balance = async () => Number((await api('GET', '/v2/billing/balance')).balanceAmount)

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
    return raiseAll(names, names.map(name => {
      const left = leftOf(name)
      if (!left) throw new Error(`${name}: nothing is left of a yes to it, so the operator is asked for one`)
      say(`${name}: at most $${left.spent.toFixed(2)} of its $${left.of.toFixed(2)} spent; it stands until ${moscow(left.until)} at the latest, or ${left.idle} min without a command`)
      return left
    }))
  }
  const { hours = 3, rate = 1, budget = 2, wait = 15, idle = 5, card = '', cpus = 4, encoder, dry } = options(words, { cpus: Number, hours: Number, rate: Number, budget: Number, wait: Number, idle: Number, card: String, encoder: Boolean, dry: Boolean })
  const cards = card.split(',').map(name => name.trim()).filter(Boolean)
  const share = budget / names.length
  const list = await offers(rate, cards)
  const inStock = list.filter(offer => offer.stock !== 'NONE')
  say(`balance $${(await balance()).toFixed(2)}; ${list.length} cards at $${rate}/h or less, in stock: ${inStock.map(offer => `${offer.id.replace(/^NVIDIA (GeForce )?/, '')} $${offer.price} ${offer.cloud.toLowerCase()}`).join(', ') || 'none'}`)
  say(`${names.join(', ')}: at most ${hours} h and $${share.toFixed(2)} each, $${budget} in all; a pod ends after ${idle} min without a command`)
  if (dry) {
    for (const name of ['pod_start.sh', 'pod_run.sh']) {
      const checked = spawnSync('bash', ['-n', slashes(path.join(HERE, name))], { encoding: 'utf8' })
      say(`${name}: ${checked.status === 0 ? 'reads as bash' : checked.stderr || checked.error?.message}`)
    }
    const offer = inStock[0] ?? list[0]
    const body = request(names[0], offer, Date.now() + Math.min(hours, share / offer.price) * 3600e3, idle, '<the public key>', cpus)
    for (const name of ['START_B64', 'RUN_B64']) body.env[name] = `<${body.env[name].length} characters>`
    console.log(JSON.stringify(body, null, 1))
    return
  }
  await raiseAll(names, names.map(() => ({ hours, rate, cards, cpus, encoder, budget: share, wait, idle })))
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
  const standingThere = (await onAccount()).filter(pod => names.includes(pod.name.slice(PREFIX.length)))
  if (standingThere.length > 0) throw new Error(`up already: ${standingThere.map(pod => pod.name.slice(PREFIX.length)).join(', ')} (pod.mjs status, pod.mjs down <pod>)`)
  // An interrupted run leaves no pod half raised
  const drops = new Set()
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void Promise.allSettled([...drops].map(drop => drop())).finally(() => process.exit(1)) })
  const raised = await Promise.allSettled(names.map((name, at) => raise(name, yeses[at], drops)))
  raised.forEach((one, at) => { if (one.status === 'rejected') say(`${names[at]}: ${one.reason.message}`) })
  const ready = names.filter((_, at) => raised[at].value === true)
  say(`${ready.length} of ${names.length} up${ready.length > 0 ? `: ${ready.join(', ')}` : ''}`)
  if (ready.length < names.length) process.exitCode = 3
}

// One pod from the first card free to its ready stage; true once it takes commands, false when no card came
async function raise (named, yes, drops) {
  const { hours, rate, cards, cpus, encoder, budget, wait, idle } = yes
  const tell = line => say(`${named}: ${line}`)
  const key = keyFile(named)
  fs.mkdirSync(folder(named), { recursive: true })
  for (const old of [key, `${key}.pub`, ...['known_hosts', 'pod.json', 'sent.json', 'silent'].map(file => path.join(folder(named), file))]) fs.rmSync(old, { force: true })
  const made = spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', PREFIX + named, '-f', key], { encoding: 'utf8' })
  if (made.status !== 0) throw new Error(`ssh-keygen: ${made.error?.message ?? made.stderr}`)
  if (!yes.pods) giveYes(named, { ...yes, until: Date.now() + hours * 3600e3 + wait * 60e3 })
  // What the pods dropped on the way cost comes out of the same dollars
  let lost = 0
  const untilOf = offer => Math.min(yes.until ?? Infinity, Date.now() + Math.min(hours, (budget - lost) / offer.price) * 3600e3)
  const refused = new Set()
  const tried = new Set()
  let pod = null
  let ready = false
  const drop = async () => {
    if (!pod) return
    await deletePod(pod.id)
    endPod(named, pod.id)
    lost += spent(pod)
    tell(`${pod.id} deleted, about $${spent(pod).toFixed(3)}`)
    pod = null
  }
  drops.add(drop)
  try {
    for (const end = Date.now() + wait * 60e3; Date.now() < end;) {
      for (const offer of await offers(rate, cards)) {
        const which = `${offer.id} ${offer.cloud}`
        if (offer.stock === 'NONE' || refused.has(which)) continue
        const until = untilOf(offer)
        if (until - Date.now() < 10 * 60e3) throw new Error(`$${(budget - lost).toFixed(2)} and ${Math.round(((yes.until ?? Infinity) - Date.now()) / 60e3)} min are left, under ten minutes of ${which}`)
        try {
          const answer = await api('POST', '/v2/pods', request(named, offer, until, idle, fs.readFileSync(`${key}.pub`, 'utf8').trim(), cpus))
          pod = { name: named, id: answer.id, card: offer.id, cloud: offer.cloud, rate: Number(answer.cost) || offer.price, created: Date.now(), until, idle }
          addPod(named, pod)
        } catch (error) {
          // Gone between the catalogue and the order; anything else is the request's own fault, told once a card
          if (!/no longer any instances/.test(error.message)) { tell(`${which}: ${error.message}`); refused.add(which) }
          continue
        }
        tell(`${pod.id} on ${which} at $${pod.rate}/h, until ${moscow(until)}`)
        try {
          const { host, port } = await untilReady(pod.id, pod.created, tell, encoder)
          Object.assign(pod, { host, port })
          fs.rmSync(path.join(folder(named), 'known_hosts'), { force: true })
          const heard = ask(pod, `${ROOM}; echo "$CPUS processors, $GB GB, $(nvidia-smi --query-gpu=name,memory.total --format=csv,noheader)"`, 60e3)
          pod.head = ask(pod, `git -C ${rootOf(pod)}/repo.git rev-parse HEAD`)
          fs.writeFileSync(path.join(folder(named), 'pod.json'), JSON.stringify(pod, null, 1))
          tell(`ready in ${Math.round((Date.now() - pod.created) / 1000)} s: ${heard}`)
          ready = true
          await handWork(pod, tell)
          return true
        } catch (error) {
          tell(error.message)
          // The encoder is a matter of the host, not of the card: the same card is tried once more on another
          if (!/no encoder/.test(error.message) || tried.has(which)) refused.add(which)
          tried.add(which)
          await drop()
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
      // An order whose answer the link lost left a pod nobody here knows by its id: none stood before this run
      for (const { id } of await onAccount(named)) { await deletePod(id); tell(`${id} deleted, an order whose answer was lost`) }
    }
  }
}

// The long runs of the step's model a law reads its numbers off are kept on the pod that ran them (keptWork of
// laws_kept.mjs), four fifths of a run of every law, and go with it. A new pod takes them from one that stands, over their
// own network: nothing of it passes through here. The laws run without it, only longer
const KEPT_WORK = '/tmp/space-law-kept'
async function handWork (pod, tell) {
  const others = standing().filter(one => one.name !== pod.name).sort((a, b) => Number(isShared(b.name)) - Number(isShared(a.name)))
  for (const from of others) {
    if (await isGone(from)) continue
    const file = `kept-${crypto.randomBytes(8).toString('hex')}.tgz`
    try {
      ask(from, `cd ${KEPT_WORK} && ls | grep 'work$' > /tmp/${file}.list && tar czf ${rootOf(from)}/pub/${file} -T /tmp/${file}.list`)
      const came = ask(pod, `mkdir -p ${KEPT_WORK} && curl -sfm 60 https://${from.id}-8080.proxy.runpod.net/${file} | tar xz -C ${KEPT_WORK} && ls ${KEPT_WORK} | wc -l`, 80e3)
      tell(`${came} kept runs of the step's model came from ${from.name}`)
      return
    } catch {
      // It keeps none, or does not answer: another is asked
    } finally {
      try { ask(from, `rm -f ${rootOf(from)}/pub/${file} /tmp/${file}.list`, 20e3) } catch {}
    }
  }
}

async function down (words) {
  const { all } = options(words, { all: Boolean })
  const names = words
  // Several agents share the account: a pod goes by its name, and every one of them only when that is said
  if (!all && names.length === 0) throw new Error(`name the pods to end, or --all; up now: ${(await onAccount()).map(pod => pod.name.slice(PREFIX.length)).join(', ') || 'none'}`)
  const chosen = async () => (await onAccount()).filter(pod => all || names.includes(pod.name.slice(PREFIX.length)))
  const there = await chosen()
  for (const name of names) {
    if (there.some(pod => pod.name === PREFIX + name)) continue
    const pod = readJson(path.join(folder(name), 'pod.json'))
    if (pod) endPod(name, pod.id)
    if (pod) say(`${PREFIX + name} (${pod.id}) had ended by itself: at most $${Math.min(spent(pod), (pod.until - pod.created) / 3600e3 * pod.rate).toFixed(2)} on ${pod.card}`)
    fs.rmSync(path.join(folder(name), 'pod.json'), { force: true })
  }
  for (const { id, name } of there) {
    await deletePod(id)
    endPod(name.slice(PREFIX.length), id)
    const state = path.join(folder(name.slice(PREFIX.length)), 'pod.json')
    const pod = readJson(state)
    say(`${name} (${id}) deleted${pod?.id === id ? `, ${((Date.now() - pod.created) / 60e3).toFixed(0)} min on ${pod.card}, about $${spent(pod).toFixed(2)}` : ''}`)
    fs.rmSync(state, { force: true })
  }
  for (const name of new Set([...names, ...there.map(pod => pod.name.slice(PREFIX.length))])) {
    const sum = allOf(name)
    if (sum?.pods > 1) say(`${name}: ${sum.pods} machines by one yes, ${sum.minutes.toFixed(0)} min and at most $${sum.dollars.toFixed(2)} in all`)
  }
  const left = await chosen()
  say(`${there.length === 0 ? 'no pod was up; ' : ''}pods left: ${left.length}${all ? '' : ' of those'}; balance $${(await balance()).toFixed(2)}, counted minutes late`)
  if (left.length > 0) process.exitCode = 4
}

// ---- Working on it ----

function ask (pod, command, timeout = 40e3, input = '') {
  const heard = spawnSync('ssh', [...sshOptions(pod), login(pod), command], { encoding: 'utf8', timeout, input })
  if (heard.status !== 0) throw new Error(`the pod does not answer: ${heard.error?.message ?? heard.stderr.trim()}`)
  return heard.stdout.trim()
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
async function send (pod, top, { id, folder: name }, extra) {
  const index = path.join(os.tmpdir(), `pod-index-${process.pid}`)
  const env = { GIT_INDEX_FILE: index }
  const sentFile = path.join(folder(pod.name), 'sent.json')
  const sent = readJson(sentFile) ?? {}
  const checkout = name.split('.')[0]
  // The commit the branch left master at goes along: a check holds the change against it (SPACE_BASE)
  const parents = [...new Set([baseOf(top), pod.head, sent.last, sent[checkout]])].filter(commit => commit && spawnSync('git', ['cat-file', '-e', `${commit}^{commit}`], { cwd: top }).status === 0)
  try {
    fs.copyFileSync(path.resolve(top, git(['rev-parse', '--git-path', 'index'], { cwd: top })), index)
    git(['add', '-A'], { cwd: top, env })
    if (extra.length > 0) git(['add', '-f', '--', ...extra], { cwd: top, env })
    const commit = git(['commit-tree', git(['write-tree'], { cwd: top, env }), ...parents.flatMap(parent => ['-p', parent]), '-m', `pod: ${name}`], { cwd: top })
    for (let left = PUSH_TRIES; ;) {
      try {
        git(['push', '-q', '--force', `ssh://${login(pod)}:${pod.port}${rootOf(pod)}/repo.git`, `${commit}:refs/pod/${id}`], { cwd: top, env: { GIT_SSH_COMMAND: ['ssh', ...sshOptions(pod)].map(quoted).join(' ') } })
        break
      } catch (error) {
        // The link drops for a moment; a pod that refuses the tree itself refuses it again
        if (--left === 0 || /remote rejected|unpack/.test(error.message)) throw Object.assign(error, { refused: true })
        await sleep(PUSH_PAUSE_MS)
      }
    }
    fs.writeFileSync(sentFile, JSON.stringify({ ...readJson(sentFile), last: commit, [checkout]: commit }))
    return commit
  } finally {
    fs.rmSync(index, { force: true })
  }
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
// An error that says by its code what to do with the command (the header)
const fault = (exit, message) => Object.assign(new Error(message), { exit })
const lostLine = (pod, job) => fault(75, `the connection was lost, and ${job.id} may still run: pod.mjs follow ${job.id} takes it up while ${pod.name} stands`)
const RAISE = pod => `raise it in what is left of its yes: withsecret RUN_POD -- node scripts/pod.mjs up ${pod.name} --again`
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
// after `mark` its code, the second it ended and the files it wrote, one after another in the order of their list, and
// `mark` again. A film is not among them: it comes as it is encoded (takeAsWritten)
const endOf = (at, mark, films, taken) => `echo ${mark}
if [ -f ${at}/code ]; then
  cat ${at}/code; stat -c %Y ${at}/code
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
  const got = { whole: false, code: null, since: null, files: [] }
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
    const size = line()
    if (size === null || rest.length < Number(size)) { rest = before; return false }
    got.code = code
    got.since = since
    const listed = wantedOf(pod, job, rest.subarray(0, Number(size)).toString('utf8'))
    rest = rest.subarray(Number(size))
    got.files = listed.filter(one => one.comes)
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
  let heard = 0
  let lostAt = null
  let got
  for (;;) {
    const from = Date.now()
    const mark = crypto.randomBytes(16).toString('hex')
    const end = readEnd(pod, job, mark, names, part => { heard += part.length; process.stdout.write(part) })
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
    if (code === NEVER_BORN) throw fault(3, `${job.id} never started on ${pod.name}: run the command again`)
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
  fs.writeFileSync(path.join(folder(pod.name), 'jobs', `${job.id}.json`), JSON.stringify({ ...job, followed: true, ended: Date.now() }))
  // Fetched, it holds the pod no longer (pod_start.sh, idle_limit), and what was fetched is taken off its disk. Nobody
  // waits for the mark: without it the pod stands some minutes more
  spawn('ssh', [...sshOptions(pod), login(pod), `touch ${at}/taken && rm -rf ${at}/new`], { stdio: 'ignore', detached: true, windowsHide: true }).unref()
  logJob(pod, job, since ? Math.max(job.began, Number(since) * 1000) : Date.now(), code)
  console.error(`pod: ${job.id} on ${pod.name} ${code === 'killed' ? 'was killed' : `ended with ${code}`} after ${((Date.now() - job.began) / 1000).toFixed(1)} s${code === 'killed' ? ': stopped by hand, or its pod ran out of memory; nothing of it comes back' : back.length > 0 ? `, brought back ${back.join(', ')}` : ''}`)
}

async function run (words) {
  const { with: extra = [], back = [], bare, 'no-page': pageless, detach, pod: name = process.env.SPACE_POD } = options(words, { with: Array, back: Array, bare: Boolean, 'no-page': Boolean, detach: Boolean, pod: String })
  if (words[0] === '--') words.shift()
  if (words.length === 0) throw new Error('pod.mjs run [--pod <pod>] [--detach] [--bare | --no-page] [--with <path>]... [--back <folder>]... -- <command...>')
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
  const pooled = name === undefined ? standing().some(one => isShared(one.name)) : isShared(name)
  const jobFor = () => {
    // The process too: a landing starts its checks in one millisecond, and two jobs of one name push one ref
    const id = `${checkout.replace(/^canvas-particles-space-?/, '') || 'main'}-${Date.now().toString(36).slice(-6)}${process.pid.toString(36)}`
    // Beside another command of its checkout it has a folder of its own there; where this machine does not know of the other,
    // pod_run.sh finds the folder taken
    const beside = place && [...place.told.running.map(one => one.job), ...place.coming].some(one => one?.folder === checkout)
    return { id, draws, folder: detach || beside ? `${checkout}.${id}` : checkout, top, line, back: back.map(slashes), session, asked, began: Date.now() }
  }
  // One given no page may draw too (the lab's programs), a second or two at a time
  const draws = !bare && !pageless
  // The shared pods this tree did not go to: the next one gets it
  const refused = new Set()
  let place, pod, job, commit
  while (!commit) {
    place = pooled ? await takePlace({ line, top, session, folder: checkout, draws }, text => console.error(`pod: ${text}`), refused) : null
    pod = place?.pod ?? (isShared(name) ? null : choose(name))
    if (!pod) {
      console.error(`pod: no ${pooled ? `${refused.size > 0 ? 'other ' : ''}shared pod is up and answers` : 'pod is up'}`)
      process.exitCode = 3
      return
    }
    job = jobFor()
    try {
      commit = await send(pod, top, job, ignored)
    } catch (error) {
      place?.drop()
      if (!error.refused) throw error
      if (!pooled) throw fault(3, await isGone(pod) ? `${pod.name} has ended; ${RAISE(pod)}` : `the tree did not go to ${pod.name}: ${error.message}`)
      console.error(`pod: the tree did not go to ${pod.name}, so another is sought: ${error.message.split('\n').slice(-2).join(' ')}`)
      refused.add(pod.name)
    }
  }
  const { id } = job
  try {
    const at = `${rootOf(pod)}/jobs/${id}`
    const env = [`POD_ROOT=${rootOf(pod)}`, `POD_KIN=${standing().filter(one => one.id !== pod.id).map(one => one.id).join(' ')}`, `POD_BACK=${job.back.join(' ')}`, `SPACE_STREAM=${films.length > 0 ? 1 : 0}`, 'SPACE_HERE=1', `SPACE_BASE=${baseOf(top)}`]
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
  console.log(`${id} runs on ${pod.name}: node scripts/pod.mjs follow ${id}`)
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
function stop (ids) {
  if (ids.length === 0) jobOf()
  for (const id of ids) {
    const [pod, job] = jobOf(id)
    const at = `${rootOf(pod)}/jobs/${job.id}`
    // A job leads a process group of its own (setsid), which is gone once it has ended
    const was = ask(pod, `[ ! -f ${at}/code ] && kill -- -$(cat ${at}/pid) 2> /dev/null && echo stopped || echo over`)
    if (was !== 'stopped') { say(`${id} was over before`); continue }
    // Nothing of it comes back, so nobody is to follow it
    fs.writeFileSync(path.join(folder(pod.name), 'jobs', `${id}.json`), JSON.stringify({ ...job, followed: true, ended: Date.now() }))
    logJob(pod, job, Date.now(), 'killed')
    say(`${id} is stopped`)
  }
}

const DOING = { draws: 'draws', waits: 'waits for the card there', works: 'works' }
async function status () {
  const all = standing()
  if (all.length === 0) return say('no pod is up')
  const looks = await Promise.all(all.map(look))
  all.forEach((pod, index) => {
    const sum = allOf(pod.name)
    say(`${pod.name} (${pod.id}): ${pod.card.replace(/^NVIDIA (GeForce )?/, '')}, ${pod.cloud.toLowerCase()}, $${pod.rate}/h, about $${spent(pod).toFixed(2)} so far${sum?.pods > 1 ? `, at most $${sum.dollars.toFixed(2)} with those of its yes before it` : ''}, until ${moscow(pod.until)}${pod.idle ? `, or ${pod.idle} min without a command` : ' (sooner when idle)'}`)
    const told = looks[index]
    if (!told) {
      console.log('the pod does not answer; a pod that was idle has ended by itself')
      process.exitCode = 1
      return
    }
    console.log(`${told.cpus} processors${isShared(pod.name) ? `, ${told.running.length} of ${told.places} places taken` : ''}; the card ${told.card}; ${told.idle} s since the last command`)
    for (const { id, doing, job } of told.running) console.log(`running: ${id}, ${DOING[doing]}${job ? `, ${Math.round((Date.now() - job.began) / 1000)} s: ${job.line.join(' ').slice(0, 100)}` : ''}`)
    // Its files go with the pod until somebody brings them back
    for (const id of told.ended.filter(one => jobAt(pod, one)?.followed !== true)) console.log(`ended, nothing of it brought back yet: pod.mjs follow ${id}`)
  })
  const line = tickets().filter(one => !one.pod)
  if (line.length > 0) say(`waiting for a place on the shared pods: ${line.length}`)
  for (const one of line) console.log(`${Math.round((Date.now() - one.asked) / 1000)} s: ${path.basename(one.top ?? '')}: ${(one.line ?? []).join(' ').slice(0, 100)}`)
}
function told (words) {
  const { hours = 24 } = options(words, { hours: Number })
  waits(hours)
}

const [command, ...words] = process.argv.slice(2)
const commands = { up, run, follow, stop, status, waits: told, down }
if ([command, words[0]].some(word => ['--help', '-h'].includes(word))) {
  help()
  process.exit(0)
}
if (!(command in commands)) {
  console.error('node scripts/pod.mjs up | run | follow | stop | status | waits | down (--help prints how)')
  process.exit(2)
}
try {
  await commands[command](words)
} catch (error) {
  console.error(`pod: ${error.message}`)
  process.exitCode = error.exit ?? 1
}
