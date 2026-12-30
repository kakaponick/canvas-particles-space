// The queue for the rented cards. The pods whose name begins with `shared` (`shared`, `shared-2`, ...; pod.mjs up
// raises them) serve every thread of the project: a command given to them waits in one line on this machine and goes to
// the one of them with the most free places as soon as it is the first, one that draws the page to the one where the
// fewest stand for the card. It is given to a pod only then, so a pod that is slow, or gone, holds nobody. At the pod
// its drawing takes turns at the card with the others' there (turn.mjs, the pod's own).
//
// Next in the line is the checkout that holds the fewest places, and among its commands, or checkouts that hold as many,
// the one that asked first: an agent that sends ten commands at once leaves the next place to one that sends its first.
// Whoever has waited AGED_MS goes by the moment it asked, so nobody waits behind newcomers for long.
//
// A place is what one command may count on: a card draws one job at a time, while the others install, build the page or
// count, so a pod has a place for each 2.5 processors and 8 GB it was given, 2 at least and 12 at most.
//
// A waiter's ticket is a file of the pods' folder, named by the moment it asked and its process, and it beats as the
// turn's files do (turn.mjs), so one a killed process left is taken away. Once a pod is chosen the ticket names it and
// stands until the command runs there: the next in line counts it, and chooses while this one still sends its checkout.
//
// Each command that ends writes a line to pods.jsonl of the logs' folder: what it was, whose, on which pod, and when it
// was asked for, started and ended, how long it took to come to its command and whether a browser it drew by was warm
// (pod_run.sh). `node scripts/pod.mjs waits [--hours 24]` sums them.
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { providerOf } from './pod_providers.mjs'
import { LOGS, alive, beatFor, leftBehind, logLine, readLog, takeAway } from './turn.mjs'

// A folder a pod: its state, its key, its jobs. Another folder (SPACE_POD_DIR) is a rehearsal's, whose pod.json names an
// ssh server, its user and its root
export const DIR = process.env.SPACE_POD_DIR ?? path.join(LOGS, 'pods')
const QUEUE = path.join(DIR, '.queue')
// Beside the pods' folder, so a rehearsal's lines are its own
const PODS_LOG = path.relative(LOGS, path.join(DIR, '..', 'pods.jsonl'))
// A pod nearer its last moment than this takes no new command
const LAST_MS = 3 * 60e3
// A pod that has ended, or was not heard for UNHEARD_MS, is asked again after this long
const SILENT_MS = 5 * 60e3
// How long the first in line looks for a pod while the network lets none be heard
const UNHEARD_MS = 3 * 60e3
const FIRST_POLL_MS = 3000
// A pod answers in two seconds, one that is gone never: the wait for it is every waiter's
const ANSWER_MS = 10e3
const NEXT_POLL_MS = 250
// How long a wait goes by whose turn it is, and not by who asked first
const AGED_MS = 2 * 60e3
// A pod is asked again no sooner than this after it was asked last
const SAID_MS = 5000
// What it said gives places for this long: every command there is started from this machine and its end heard here, so
// what has begun and ended since is known without a question, which takes two to five seconds
const GOOD_MS = 30e3
// How long the others are waited for once a pod that answered has a free place
const LATE_MS = 1000
// A pod this near the end of its idle time starts it anew before a command goes there, so it does not end while the tree is
// on its way
const ENDING_S = 90

export const readJson = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null } }
export const slashes = file => file.replace(/\\/g, '/')
export const quoted = word => `'${word.replaceAll('\'', '\'\\\'\'')}'`
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

export function folder (name) {
  if (!/^[a-z0-9-]{1,24}$/.test(name)) throw new Error(`a pod's name is lowercase letters, digits and dashes: ${name}`)
  return path.join(DIR, name)
}
export const keyFile = name => path.join(folder(name), 'key')
// What is told of one machine by a file: `guard`, the process that watches it (pod_guard.mjs); `gone`, that its provider
// knows it no more; `unwanted`, that it is to be destroyed; `traffic`, the dollars of its network
export const marks = (name, id) => Object.fromEntries(['guard', 'gone', 'unwanted', 'traffic'].map(word => [word, path.join(folder(name), `${word}-${id}`)]))
// The pods whose last moment has not come; one that ended before it (idle, deleted) stands here too, and does not answer
export function standing () {
  try {
    return fs.readdirSync(DIR).map(name => readJson(path.join(DIR, name, 'pod.json'))).filter(pod => pod && Date.now() < pod.until)
  } catch {
    return []
  }
}

// ---- Asking a pod ----

export const sshOptions = pod => ['-p', String(pod.port), '-i', slashes(keyFile(pod.name)), '-o', 'IdentitiesOnly=yes', '-o', 'StrictHostKeyChecking=accept-new', '-o', `UserKnownHostsFile=${slashes(path.join(folder(pod.name), 'known_hosts'))}`, '-o', 'ConnectTimeout=20', '-o', 'ServerAliveInterval=15', '-o', 'ServerAliveCountMax=4', '-o', 'LogLevel=ERROR']
export const login = pod => `${pod.user ?? 'root'}@${pod.host}`
export const rootOf = pod => pod.root ?? '/w'
// The processors and the memory a pod was given, as CPUS and GB: its cgroup's quota, by the second version's files or the
// first's, where nproc and free tell of its whole host. A pod given 12 read as one of 128 and ran 126 processes of laws at
// once: the quota then stops every process of the pod for most of each tenth of a second, its neighbours' drawing too. A
// host of Vast.ai lets a pod burst over its share, whatever its quota says: the share stands in /w/room (pod_vast_end.sh)
export const ROOM = `G=/sys/fs/cgroup
CPUS=$(cut -d' ' -f1 /w/room 2> /dev/null)
CPUS=\${CPUS:-$(awk '$1 != "max" { print int($1 / $2 + 0.5) }' $G/cpu.max 2> /dev/null)}
CPUS=\${CPUS:-$(paste $G/cpu/cpu.cfs_quota_us $G/cpu/cpu.cfs_period_us 2> /dev/null | awk '$1 > 0 { print int($1 / $2 + 0.5) }')}
CPUS=\${CPUS:-$(nproc)}
GB=$(cut -d' ' -f2 /w/room 2> /dev/null)
GB=\${GB:-$(cat $G/memory.max $G/memory/memory.limit_in_bytes 2> /dev/null | awk '$1 != "max" && $1 < 1e15 { print int($1 / 1e9); exit }')}
GB=\${GB:-$(free -g | awk 'NR == 2 { print $2 }')}`
// What tells a job's programs of it: this repository's scripts (threads.mjs), Go's (esbuild) and Python's
export const TOLD_ROOM = `${ROOM}
export SPACE_CPUS=$CPUS GOMAXPROCS=$CPUS OMP_NUM_THREADS=$CPUS NUMBA_NUM_THREADS=$CPUS`

// A job leads a process group (pod.mjs, run), by which the pod's own turn at the card says whose it is
const LOOK = `${ROOM}
echo "room $CPUS $GB"
echo "card $(nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader 2> /dev/null || echo unknown)"
echo "idle $(($(date +%s) - $(stat -c %Y used)))"
echo "traffic $(cat pub/traffic.txt 2> /dev/null)"
echo "disk $(df --output=avail -BG . | tail -1 | tr -dc 0-9)"
group () { ps -o pgid= -p "\${1:-0}" 2> /dev/null | tr -d ' '; }
DRAWS=$(group "$(head -1 /tmp/space-chrome-turn 2> /dev/null | cut -d' ' -f1)")
WAITS=" $(ls /tmp/space-chrome-queue 2> /dev/null | cut -d- -f2 | sed 's/^0*//' | while read -r P; do group "$P"; done | tr '\\n' ' ') "
for J in jobs/*/; do
  J=\${J%/}; I=\${J#jobs/}; P=$(cat "$J/pid" 2> /dev/null)
  if [ "$I" = '*' ]; then continue
  elif [ -f "$J/code" ] || ! kill -0 "\${P:-x}" 2> /dev/null; then echo "ended $I"
  elif [ "$P" = "$DRAWS" ]; then echo "draws $I"
  else case "$WAITS" in *" $P "*) echo "waits $I" ;; *) echo "works $I" ;; esac; fi
done`

// What a pod says of itself: its places, its card, and each job there with what it does now (`draws`, `waits` for the
// card, `works`); null when it does not answer
// `keep` starts its idle time anew, for a command that is about to come there: a pod only asked, to choose among them,
// goes on counting, or one at work would keep all of them up
export const look = (pod, { keep } = {}) => new Promise(resolve => {
  execFile('ssh', [...sshOptions(pod), login(pod), `cd ${rootOf(pod)} && ${keep ? 'touch used; ' : ''}${LOOK}`], { encoding: 'utf8', timeout: ANSWER_MS, windowsHide: true }, (error, told) => {
    if (error) return resolve(null)
    const lines = told.trim().split('\n').map(line => [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1).trim()])
    const of = word => lines.find(([first]) => first === word)?.[1] ?? ''
    const [cpus, gb] = of('room').split(' ').map(Number)
    resolve({
      cpus,
      places: Math.max(2, Math.min(12, Math.floor(cpus / 2.5), Math.floor(gb / 8))),
      card: of('card'),
      idle: Number(of('idle')),
      disk: Number(of('disk')), // gigabytes free
      traffic: Number(of('traffic')) || 0, // dollars
      running: lines.filter(([word]) => ['draws', 'waits', 'works'].includes(word)).map(([doing, id]) => ({ id, doing, job: jobAt(pod, id) })),
      ended: lines.filter(([word]) => word === 'ended').map(([, id]) => id)
    })
  })
})
// What this machine wrote of a job as it started it (pod.mjs, run)
// A job heard to its end changes no more, so its file is read once: a pod's folder holds hundreds
const heardOnce = new Map()
export function jobsAt (pod) {
  const dir = path.join(folder(pod.name), 'jobs')
  let names = []
  try { names = fs.readdirSync(dir) } catch { return [] }
  return names.map(name => {
    const file = path.join(dir, name)
    if (heardOnce.has(file)) return heardOnce.get(file)
    const job = readJson(file)
    if (job?.followed) heardOnce.set(file, job)
    return job
  }).filter(Boolean)
}
// The jobs this checkout sent in the last hours whose end nobody has heard
export const runningFrom = top => standing().flatMap(jobsAt).filter(job => job.top === top && !job.followed && Date.now() - job.began < 3 * 3600e3).map(job => job.id)
export const jobAt = (pod, id) => readJson(path.join(folder(pod.name), 'jobs', `${id}.json`))
// A job of any pod there ever was, by the pod's name alone
export function jobEver (id) {
  let names = []
  try { names = fs.readdirSync(DIR).filter(name => /^[a-z0-9-]{1,24}$/.test(name)) } catch { return null }
  return names.map(name => ({ pod: { name }, job: jobAt({ name }, id) })).find(({ job }) => job) ?? null
}

// What a pod said of itself, asked at most `within` ago, with the commands sent to it since among those running there and
// those whose end was heard since left out. Null when it was not asked by then
function known (pod, within) {
  const last = readJson(path.join(folder(pod.name), 'said.json'))
  if (!last || last.id !== pod.id || Date.now() - last.at > within) return null
  const jobs = jobsAt(pod)
  const heard = new Set(jobs.filter(job => job.followed).map(job => job.id))
  const there = new Set([...last.told.running.map(one => one.id), ...last.told.ended])
  const since = jobs.filter(job => job.began >= last.at - ANSWER_MS && !job.followed && !there.has(job.id))
  const running = [...last.told.running.filter(one => !heard.has(one.id)), ...since.map(job => ({ id: job.id, doing: 'works', job }))]
  return { ...last.told, running, idle: last.told.idle + (running.length > 0 ? 0 : (Date.now() - last.at) / 1000) }
}
async function lately (pod) {
  const before = known(pod, SAID_MS)
  if (before) return before
  const at = Date.now()
  const told = await look(pod)
  if (told) {
    const file = path.join(folder(pod.name), 'said.json')
    const passing = `${file}.${process.pid}`
    fs.writeFileSync(passing, JSON.stringify({ id: pod.id, at, told }))
    try { fs.renameSync(passing, file) } catch { takeAway(passing) }
  }
  return told
}

// ---- The line ----

export const isShared = name => /^shared(-|$)/.test(name ?? '')
const silentFile = pod => path.join(folder(pod.name), 'silent')
const silent = pod => { try { return Date.now() - fs.statSync(silentFile(pod)).mtimeMs < SILENT_MS } catch { return false } }
// Whether a pod that does not answer has ended, where a network that is down here says nothing of it
export const isGone = async pod => fs.existsSync(marks(pod.name, pod.id).gone) || await providerOf(pod).isGone(pod)
// The shared pods a command may go to now
export const shared = () => standing().filter(pod => isShared(pod.name) && pod.until - Date.now() > LAST_MS && !silent(pod))

// Who stands in the line, the first to ask first; `pod` names the pod of one whose command is on its way there
export function tickets (say = () => {}) {
  let names = []
  try { names = fs.readdirSync(QUEUE).sort() } catch { return [] }
  return names.flatMap(name => {
    const file = path.join(QUEUE, name)
    const [asked, pid] = name.split('-').map(Number)
    const left = pid !== process.pid && leftBehind(file)
    if (!alive(pid) || left) {
      if (left) say(`the ticket of process ${pid} was left behind: taken away`)
      takeAway(file)
      return []
    }
    // One being written says no pod yet
    return [{ name, asked, pid, ...readJson(file) }]
  })
}

// The places each checkout holds: its commands at work, by what this machine started and has not heard the end of (one sent
// with --detach has no client, and holds its place while its pod names it no ended job), and those on their way
function held (all) {
  const places = new Map()
  const add = top => places.set(top, (places.get(top) ?? 0) + 1)
  for (const pod of standing().filter(one => isShared(one.name))) {
    const ended = new Set(readJson(path.join(folder(pod.name), 'said.json'))?.told.ended)
    for (const job of jobsAt(pod)) if (!job.followed && job.began >= pod.created && !ended.has(job.id)) add(job.top)
  }
  for (const one of all) if (one.pod) add(one.top)
  return places
}
// Those of the tickets that wait, the next one first
export function inTurn (all) {
  const places = held(all)
  const now = Date.now()
  const aged = one => now - one.asked > AGED_MS
  return all.filter(one => !one.pod).sort((a, b) => aged(b) - aged(a) || (aged(a) ? 0 : (places.get(a.top) ?? 0) - (places.get(b.top) ?? 0)) || (a.name < b.name ? -1 : 1))
}

// How long a line like this one runs, seconds: the median of the last day's of its script and the script's word, else of
// its script. Undefined where none was run
let usual = null
const kinds = words => {
  const at = words.findIndex(word => !/^(node|env|bash|-.*|\w+=.*)$/.test(word))
  const script = (words[at] ?? '').split('/').at(-1)
  return [`${script} ${words[at + 1] ?? ''}`, script]
}
function usually (line) {
  if (!usual) {
    usual = new Map()
    for (const one of podsLog(Date.now() - 24 * 3600e3)) {
      for (const kind of kinds(one.what.split(' '))) usual.set(kind, [...usual.get(kind) ?? [], (Date.parse(one.ended) - Date.parse(one.began)) / 1000])
    }
  }
  const those = kinds(line).map(kind => usual.get(kind)).find(Boolean)?.sort((a, b) => a - b)
  return those?.[those.length >> 1]
}
// How long a line like this one may be at work there, seconds, its waits for the card left out (pod_run.sh): LIMIT_TIMES what
// 95 of 100 runs of its script that passed took, LIMIT_LEAST at least; LIMIT_NEW where fewer than LIMIT_RUNS passed. Never by
// its longest: a run that stood behind a hung one would lift the limit of all after it. A hung command holds the card, and every other stands behind it: of 5 500 commands of four days 22 were stopped by hand after
// 15 minutes to 3.4 hours, 19 hours of places in all, while 99.5% of those that passed took under 14 minutes
const LIMIT_TIMES = 4
const LIMIT_LEAST = 15 * 60
const LIMIT_NEW = 20 * 60
const LIMIT_RUNS = 5
export function limitOf (line, log = podsLog(0)) {
  const script = kinds(line)[1]
  const passed = log.filter(one => one.code === '0' && kinds(one.what.split(' '))[1] === script).map(one => (Date.parse(one.ended) - Date.parse(one.began)) / 1000).sort((a, b) => a - b)
  return passed.length < LIMIT_RUNS ? LIMIT_NEW : Math.round(Math.max(LIMIT_LEAST, LIMIT_TIMES * passed[Math.floor(0.95 * (passed.length - 1))]))
}
// When the next place comes, as words: by how long the commands at work usually run. Empty where nothing tells it
export function expected (said) {
  const left = said.filter(one => one.told && isShared(one.pod.name)).flatMap(one => one.told.running)
    .map(({ job }) => job ? (usually(job.line) ?? NaN) - (Date.now() - job.began) / 1000 : NaN).filter(seconds => seconds > 0)
  return left.length > 0 ? `; a place in about ${Math.max(1, Math.round(Math.min(...left)))} s` : ''
}

// Gigabytes free under which a pod's browser fails (pod_run.sh says the same number): such a pod gets a command last
const DISK_LOW = 5
const full = ({ told }) => told.disk < DISK_LOW

// How many on a pod draw, wait for its card or are on their way to: a card draws one at a time, however many places there are
const atCard = ({ told, coming }) => told.running.filter(({ doing, job }) => doing !== 'works' || job?.draws).length + coming.filter(one => one.draws).length

// Waits for a place on a shared pod and answers it: the pod, what it said of itself, and the tickets on their way there.
// `drop` gives the ticket back, once the command runs. Null when no shared pod is up or none answers, those of `but` (by
// name) left out
export async function takePlace (mine, say = text => console.error(text), but = new Set()) {
  const pods = () => shared().filter(pod => !but.has(pod.name))
  if (pods().length === 0) return null
  fs.mkdirSync(QUEUE, { recursive: true })
  const asked = Date.now()
  const name = `${String(asked).padStart(15, '0')}-${String(process.pid).padStart(8, '0')}`
  const file = path.join(QUEUE, name)
  const write = more => fs.writeFileSync(file, JSON.stringify({ ...mine, ...more }))
  const drop = () => {
    process.off('exit', drop)
    beatFor(file, false)
    takeAway(file)
  }
  write()
  beatFor(file, true)
  process.on('exit', drop)
  let told = false
  let heard = null
  for (;;) {
    const all = tickets(say)
    const line = inTurn(all)
    // The place of one whose own ticket is not written yet is its last
    const ahead = line.findIndex(one => one.name === name)
    const first = ahead === 0 || line.length === 0
    let taken = null
    if (first) {
      const up = pods()
      if (up.length === 0) { drop(); return null }
      const freeOf = said => said.filter(one => one.told).map(one => {
        // A command whose process has started there stands among those running, its ticket not yet given back: a job's name
        // ends in the process that sent it (pod.mjs, run)
        const coming = all.filter(other => other.name !== name && other.pod === one.pod.name && !one.told.running.some(({ id }) => id.endsWith(other.pid.toString(36))))
        return { ...one, coming, free: one.told.places - one.told.running.length - coming.length }
      }).filter(one => one.free > 0).sort((a, b) => full(a) - full(b) || (mine.draws ? atCard(a) - atCard(b) : 0) || b.free - a.free || b.pod.until - a.pod.until)
      let said = up.map(pod => ({ pod, told: known(pod, GOOD_MS) }))
      if (freeOf(said).length === 0) {
        said = up.map(pod => ({ pod, told: undefined }))
        await new Promise(resolve => {
          let left = said.length
          for (const one of said) {
            void lately(one.pod).then(told => {
              one.told = told
              if (--left === 0) resolve()
              else if (freeOf(said).length > 0) setTimeout(resolve, LATE_MS)
            })
          }
        })
      }
      // Asked, and silent; one still asked, or not asked, is told of by nobody
      for (const { pod } of said.filter(one => one.told === null && !known(one.pod, GOOD_MS))) {
        if (freeOf(said).length > 0) break
        if (!await isGone(pod)) continue
        say(`${pod.name} has ended: the work goes past it`)
        fs.writeFileSync(silentFile(pod), '')
      }
      if (pods().length === 0) { drop(); return null }
      // None heard and none known to be gone: the network's own trouble, which passes or ends the wait
      heard = said.some(one => one.told) ? Date.now() : heard ?? Date.now()
      if (Date.now() - heard > UNHEARD_MS) {
        say(`no shared pod was heard for ${UNHEARD_MS / 60e3} min`)
        // Those behind in the line leave at once
        for (const { pod } of said) fs.writeFileSync(silentFile(pod), '')
        drop()
        return null
      }
      const free = freeOf(said)
      if (free.length > 0) {
        write({ pod: free[0].pod.name })
        if (free[0].told.running.length + free[0].coming.length === 0 && free[0].told.idle > (free[0].pod.idle ?? 5) * 60 - ENDING_S && !await look(free[0].pod, { keep: true })) {
          // It ended a moment ago: the next round asks them all again
          fs.rmSync(path.join(folder(free[0].pod.name), 'said.json'), { force: true })
          write()
          await sleep(FIRST_POLL_MS)
          continue
        }
        if (told) say(`the place came after ${((Date.now() - asked) / 1000).toFixed(1)} s, on ${free[0].pod.name}`)
        return { ...free[0], asked, drop }
      }
      taken = said.map(one => one.told ? `${one.pod.name} has all ${one.told.places} places taken` : `${one.pod.name} is not heard`).join(', ') + expected(said)
    }
    if (!told) say(`waiting for a place on the shared pods: ${taken || `${ahead < 0 ? line.length : ahead} before this one`}`)
    told = true
    await sleep(first ? FIRST_POLL_MS : NEXT_POLL_MS)
  }
}

// ---- The log ----

const at = ms => new Date(ms).toISOString()
export const logJob = (pod, job, ended, code, start = {}) => logLine(PODS_LOG, {
  what: job.line.join(' ').slice(0, 300), id: job.id, pod: pod.name, card: pod.card, rate: pod.rate, checkout: job.top, session: job.session,
  asked: at(job.asked ?? job.began), began: at(job.began), ended: at(ended), code, ...start
})
// A line a job, the first written: everyone who hears a job's end writes one
export const podsLog = from => [...new Map(readLog(PODS_LOG, from).reverse().map(one => [`${one.pod} ${one.id}`, one])).values()].reverse()

// The waits of the commands that ended over the last hours, a pod a line: how many, how long they waited for a place in
// all, the median and the longest, how long they ran there, and how much of that they took to come to their commands
export function waits (hours) {
  const log = podsLog(Date.now() - hours * 3600e3)
  console.log(`${log.length} commands ended on the pods over the last ${hours} h (${path.join(LOGS, PODS_LOG)})`)
  const minutes = seconds => `${(seconds / 60).toFixed(1)} min`
  for (const pod of [...new Set(log.map(one => one.pod))].sort()) {
    const those = log.filter(one => one.pod === pod)
    const waited = those.map(one => (Date.parse(one.began) - Date.parse(one.asked)) / 1000).sort((a, b) => a - b)
    const ran = those.reduce((sum, one) => sum + (Date.parse(one.ended) - Date.parse(one.began)) / 1000, 0)
    const told = those.filter(one => Number.isFinite(one.ready))
    const warm = those.filter(one => one.browser === 'warm').length
    const drew = those.filter(one => one.browser).length
    console.log(`${pod.padEnd(12)} ${String(those.length).padStart(4)} commands, waited ${minutes(waited.reduce((sum, one) => sum + one, 0))} in all, median ${waited[waited.length >> 1].toFixed(1)} s, longest ${minutes(waited.at(-1))}, ran ${minutes(ran)}` +
      `${told.length > 0 ? `, ${minutes(told.reduce((sum, one) => sum + one.ready, 0))} of it before their commands` : ''}${drew > 0 ? `; ${warm} of ${drew} browsers warm` : ''}`)
  }
}
