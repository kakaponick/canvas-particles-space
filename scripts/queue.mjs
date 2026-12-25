// The machine's queue for the graphics card (scripts/turn.mjs) as a page: who draws now, who waits in what order and
// for how long, and who held the card over the last hours.
//
//   node scripts/queue.mjs [--port 4790]     serves the page at http://127.0.0.1:<port>, which follows the queue
//   node scripts/queue.mjs up               serves the page in the background, if it is not served yet, from the main
//                                            checkout, which no task takes away, and prints its address
//   node scripts/queue.mjs print             the queue, once, as text
//   node scripts/queue.mjs snapshot <file>   the page as a file that shows this moment
//
// It only reads: the turn's files, their processes and the log of the turns given back. It takes no turn, draws nothing
// and takes no file away, so a file a killed process left is left to the waiters.
// What a job is and whose is told by its process and the ones that started it: the command, the checkout named in any of
// them or in a landing's ticket, else the checkout the same agent was last seen in, else the one the log gives for that process.
import { execFile, execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { readLog } from './turn.mjs'

const run = promisify(execFile)
const here = path.dirname(fileURLToPath(import.meta.url))
const DIR = process.env.SPACE_TURN_DIR ?? os.tmpdir()
const HOURS = 2
// How many of a job's latest turns its usual length is the median of: few, since a change of the shaders or of the
// machine's load moves them all
const LATEST = 7
const PROCESSES_MS = 5000

const read = file => { try { return fs.readFileSync(file, 'utf8') } catch { return null } }
const list = folder => { try { return fs.readdirSync(path.join(DIR, folder)).sort() } catch { return [] } }
const firstLine = text => text.split('\n')[0]

// ---- the processes ----
let processes = new Map()
let processesAt = 0
async function readProcesses () {
  if (process.platform === 'win32') {
    const { stdout } = await run('powershell.exe', ['-NoProfile', '-Command',
      '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,CommandLine | Select-Object ProcessId,ParentProcessId,CommandLine | ConvertTo-Json -Compress'],
    { maxBuffer: 1 << 26, windowsHide: true })
    processes = new Map(JSON.parse(stdout).map(one => [one.ProcessId, { parent: one.ParentProcessId, command: one.CommandLine ?? '' }]))
  } else {
    const { stdout } = await run('ps', ['-eo', 'pid=,ppid=,args='], { maxBuffer: 1 << 26 })
    processes = new Map(stdout.split('\n').filter(Boolean).map(line => {
      const [, pid, parent, command] = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(line)
      return [+pid, { parent: +parent, command }]
    }))
  }
  processesAt = Date.now()
}

// A process and those that started it, up to the agent, whose own command says nothing of the job
function chainOf (pid) {
  const chain = []
  const ids = []
  for (let at = processes.get(pid), id = pid; at && chain.length < 12; id = at.parent, at = processes.get(id)) {
    if (/claude(\.exe)?["']?\s+--|codex/i.test(at.command.slice(0, 200))) return { chain, ids, agent: id }
    chain.push(at.command)
    ids.push(id)
  }
  return { chain, ids, agent: null }
}

// ---- the checkouts ----
const slashes = text => text.replaceAll('\\\\', '/').replaceAll('\\', '/').replace(/(^|[\s"'=(])\/([a-z])\//gi, (_, before, disk) => `${before}${disk.toUpperCase()}:/`).toLowerCase()
let checkouts = []
let checkoutsAt = 0
function readCheckouts () {
  if (Date.now() - checkoutsAt < 30000) return
  checkoutsAt = Date.now()
  const told = execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: here, encoding: 'utf8', windowsHide: true })
  checkouts = told.split(/\r?\n\r?\n/).filter(Boolean).map(block => ({
    path: /^worktree (.*)$/m.exec(block)[1].trim(),
    branch: /^branch refs\/heads\/(.*)$/m.exec(block)?.[1].trim() ?? null
  })).sort((a, b) => b.path.length - a.path.length)
}
// The checkout a text names; the main one is a part of every other's name, so its path must end there
function checkoutIn (text) {
  const flat = slashes(text)
  return checkouts.find(one => {
    const at = flat.indexOf(slashes(one.path))
    return at >= 0 && !/[\w-]/.test(flat[at + one.path.length] ?? '')
  }) ?? null
}
const nameOf = checkout => checkout ? (checkout.branch ?? path.basename(checkout.path).replace(/^canvas-particles-space-/, '')) : null

// ---- what a job is, in words ----
const NAMES = [
  [/^space_preview|preview$/, 'Раскадровка'], [/^space_render|render$/, 'Рендер фильма'], [/still$/, 'Кадр'],
  [/^gates\.mjs/, 'Проверка условий настроек'], [/^lab\.mjs shaders/, 'Сборка всех шейдеров'], [/^lab\.mjs mirrors/, 'Сверка формул с картой'],
  [/^lab\.mjs disc/, 'Проверка диска'], [/^step_pair\.mjs/, 'Сверка шага поля'], [/^bench\.mjs/, 'Замер скорости'],
  [/^fuzz\.mjs/, 'Случайные настройки'], [/^the presets' stills/, 'Кадры пресетов'], [/^film_stills/, 'Кадры для библиотеки']
]
const named = key => NAMES.find(([pattern]) => pattern.test(key))?.[1] ?? key

// The job behind a process: `key`, what the log will call its turn, and the films or words it was given
function jobOf (what, chain) {
  const command = chain.find(one => /space\.mjs["']?\s+(preview|still|render)\b/.test(one))
  if (command) {
    const [, word, rest] = /space\.mjs["']?\s+(preview|still|render)\s+(.*)/s.exec(command)
    const films = [...rest.matchAll(/(?:^|\s)["']?([^\s"']+\.(?:js|json))\b/g)].map(([, file]) => file).filter(file => !/input|lines|variants|_v\.json/.test(file))
    const parts = [...new Set(films.map(file => file.replaceAll('\\', '/').replace(/^films\/([^/]+)\/(?:clips\/)?/, '$1 / ')))]
    return { key: word === 'render' ? 'space_render' : 'space_preview', title: named(word), detail: parts.length > 3 ? `${parts[0]} и ещё ${parts.length - 1}` : parts.join(', ') }
  }
  const script = /scripts[\\/](lab|gates|bench|step_pair|fuzz|film_stills|preset_stills|light|measure)\.mjs["']?\s*(\w*)(.*)/s.exec(chain.find(one => /node(\.exe)?["']?\s+\S*scripts[\\/](lab|gates|bench|step_pair|fuzz|film_stills|preset_stills|light|measure)\.mjs/.test(one)) ?? '')
  if (script) {
    const own = what === 'a job getting ready' ? `${script[1]}.mjs${['lab', 'bench', 'step_pair'].includes(script[1]) ? ' ' + script[2] : ''}` : what
    const keys = /--keys\s+(\S+)/.exec(script[3])?.[1] ?? ''
    return { key: own, title: named(own), detail: [keys, chain.some(one => /land\.mjs/.test(one)) ? 'для слияния в master' : ''].filter(Boolean).join(', ') }
  }
  if (what === 'a job getting ready') {
    const file = /node(?:\.exe)?["']?\s+["']?([^\s"']+)/.exec(chain[1] ?? chain[0] ?? '')?.[1]
    return { key: what, title: 'Своя проба', detail: file ? file.replaceAll('\\', '/').split('/').slice(-2).join('/') : '' }
  }
  return { key: what, title: named(what), detail: '' }
}

// ---- the state ----
const median = values => { const sorted = [...values].sort((a, b) => a - b); return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null }

// The checkout each agent was last seen to work in, kept for its jobs that name none
const agents = {}
export async function state () {
  const now = Date.now()
  const holder = read(path.join(DIR, 'space-chrome-turn'))
  const tickets = list('space-chrome-queue').map(name => {
    const [asked, pid, kind] = name.split('-')
    return { pid: +pid, kind, asked: +asked, what: firstLine(read(path.join(DIR, 'space-chrome-queue', name)) ?? '') }
  }).filter(one => one.what !== '')
  const pids = [...tickets.map(one => one.pid), ...(holder ? [parseInt(holder)] : [])]
  if (now - processesAt > PROCESSES_MS || pids.some(pid => !processes.has(pid))) await readProcesses()
  readCheckouts()

  const log = readLog('turns.jsonl', now - 7 * 24 * 3600 * 1000)
  const lengths = {}
  const logged = {}
  for (const one of log) {
    logged[one.pid] = one
    if (one.kind !== 'ready') (lengths[one.what] ??= []).push((Date.parse(one.given) - Date.parse(one.taken)) / 1000)
  }
  const usual = key => median((lengths[key] ?? []).slice(-LATEST))

  // A landing (land.mjs) names its checkout in a ticket of its own
  const landings = list('space-landing-queue').flatMap(name => {
    const text = read(path.join(DIR, 'space-landing-queue', name)) ?? ''
    try { return [JSON.parse(text.slice(0, text.lastIndexOf('}') + 1))] } catch { return [] }
  })
  const seen = (pid, what) => {
    const { chain, ids, agent } = chainOf(pid)
    const landing = landings.find(one => ids.includes(one.pid))
    const checkout = (landing && checkoutIn(landing.checkout)) ?? chain.map(checkoutIn).find(Boolean) ?? null
    if (agent && checkout) agents[agent] = checkout
    const job = jobOf(what, chain)
    return { pid, agent, checkout, ...job, usual: usual(job.key) }
  }
  const owner = one => {
    const past = logged[one.pid]
    // A number is handed on to another process: the log's is this one's only if it asked within the day
    const checkout = one.checkout ?? agents[one.agent] ?? (past && now - Date.parse(past.asked) < 12 * 3600 * 1000 ? checkoutIn(past.checkout) : null)
    const { pid, title, detail, alone, since, asked, starting } = one
    return { pid, title, detail, alone, since, asked, starting, usual: one.usual, owner: nameOf(checkout) ?? (one.agent ? `агент ${one.agent}` : 'неизвестно чьё') }
  }

  let running = null
  if (holder && processes.has(parseInt(holder))) {
    const [pid, ...words] = firstLine(holder).split(' ')
    const what = words.join(' ')
    // The turn's file is made as the turn is taken, and its beat moves its other times. Windows gives a file made within
    // seconds of another of its name going the birth of that one, so the turn began no earlier than the last was given back
    const given = log.filter(one => one.kind !== 'ready').reduce((last, one) => Math.max(last, Date.parse(one.given)), 0)
    const taken = Math.max(given, fs.statSync(path.join(DIR, 'space-chrome-turn')).birthtimeMs)
    running = { ...seen(+pid, what.replace(/^alone: /, '')), alone: what.startsWith('alone: ') || what.startsWith('bench.mjs'), since: taken }
  }
  const ready = new Set(list('space-chrome-ready').map(Number))
  const waiting = tickets.filter(one => processes.has(one.pid)).map(one => ({ ...seen(one.pid, one.what), alone: one.kind === 'alone', asked: one.asked, starting: ready.has(one.pid) }))
  const past = log.filter(one => one.kind !== 'ready' && Date.parse(one.given) > now - HOURS * 3600 * 1000).map(one => ({
    title: named(one.what), alone: one.kind === 'alone', owner: nameOf(checkoutIn(one.checkout)) ?? path.basename(one.checkout),
    asked: Date.parse(one.asked), since: Date.parse(one.taken), until: Date.parse(one.given)
  })).sort((a, b) => a.since - b.since)

  // When each is likely to start: what is left of the one that draws, then the usual length of each before it. Past its
  // usual length nothing says what is left of it, and the sum is only what follows it
  const left = running ? (running.usual === null ? null : running.usual - (now - running.since) / 1000) : 0
  let sum = left !== null && left > 0 ? left : 0
  let known = true
  const queue = waiting.map(owner).map(one => {
    const start = { after: Math.round(sum), known, open: running !== null && (left === null || left <= 0) }
    if (one.usual === null) known = false
    else sum += one.usual
    return { ...one, start }
  })
  return { now, hours: HOURS, running: running ? owner(running) : null, queue, past }
}

// ---- ways to look ----
const page = shot => fs.readFileSync(path.join(here, 'queue_page.html'), 'utf8').replace('/*SNAPSHOT*/null', () => shot ? JSON.stringify(shot).replaceAll('<', '\\u003c') : 'null')

const minutes = seconds => seconds < 60 ? `${Math.round(seconds)} с` : `${Math.round(seconds / 60)} мин`
function print ({ now, running, queue }) {
  const line = one => `${one.title}${one.detail ? ` (${one.detail})` : ''}, ${one.owner}`
  console.log(running ? `Рисует ${minutes((now - running.since) / 1000)}: ${line(running)}${running.usual ? `, обычно ${minutes(running.usual)}` : ''}` : 'Карта свободна')
  queue.forEach((one, index) => console.log(`${String(index + 1).padStart(2)}. ждёт ${minutes((now - one.asked) / 1000)}: ${line(one)}`))
}

function serve (port) {
  const server = http.createServer(async (request, response) => {
    // Only a page of this address may ask: another site's name pointed at this machine is refused
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.host ?? '')) { response.writeHead(403).end(); return }
    try {
      if (request.url === '/state') {
        const body = JSON.stringify(await state())
        response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(body)
      } else if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(page(null))
      } else response.writeHead(404).end()
    } catch (error) {
      response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(String(error?.message ?? error))
    }
  })
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is taken: the page may be open already at http://127.0.0.1:${port}, or give --port` : error.message)
    process.exit(1)
  })
  server.listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`))
}

// Whether the page is served at the port already
const served = port => fetch(`http://127.0.0.1:${port}/state`, { signal: AbortSignal.timeout(10000) }).then(async answer => answer.ok && 'queue' in await answer.json(), () => false)
async function up (port) {
  if (!await served(port)) {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: here, encoding: 'utf8', windowsHide: true }).trim()
    const main = path.join(path.dirname(common), 'scripts', 'queue.mjs')
    spawn(process.execPath, [fs.existsSync(main) ? main : fileURLToPath(import.meta.url), '--port', String(port)], { cwd: path.dirname(common), detached: true, stdio: 'ignore', windowsHide: true }).unref()
    for (let tries = 0; !await served(port); tries++) {
      if (tries === 40) throw new Error(`the page did not come up: run node scripts/queue.mjs --port ${port} to read why`)
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
  console.log(`http://127.0.0.1:${port}`)
}

const PORT = 4790
const [word, value] = process.argv.slice(2)
if (word === 'print') print(await state())
else if (word === 'up') await up(PORT)
else if (word === 'snapshot' && value) {
  fs.writeFileSync(value, page(await state()))
  console.log(`Wrote ${value}`)
} else if (word === undefined || (word === '--port' && Number(value) > 0)) serve(Number(value ?? PORT))
else {
  console.error('node scripts/queue.mjs [--port <port>] | up | print | snapshot <file>')
  process.exit(2)
}
