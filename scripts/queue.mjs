// The machine's queue for the graphics card (scripts/turn.mjs) as a page: whose job draws now and how long it has left,
// who waits and when each starts, and who held the card over the last hours. The rented cards stand beside it: each pod
// that is up, what runs there, and who waits for a place on the shared ones (pod_queue.mjs).
//
//   node scripts/queue.mjs [--port 4790]     serves the page at http://127.0.0.1:<port>, which follows the queue
//   node scripts/queue.mjs up               serves the page in the background, if it is not served yet, from the main
//                                            checkout, which no task takes away, and prints its address
//   node scripts/queue.mjs print             the queue, once, as text
//   node scripts/queue.mjs snapshot <file>   the page as a file that shows this moment
//
// It only reads: the turn's files, their processes and the log of the turns given back. It takes no turn, draws nothing
// and takes no file away, so a file a killed process left is left to the waiters. A served page starts itself again when
// its own script changes, so a landing shows at once.
//
// The operator knows a job by the thread it was started from, so the page says the thread's name, never a process, a
// branch or a path. The agent that started the job is found up its chain of processes, or by the session the job wrote
// beside its ticket (turn.mjs), and Claude Code keeps each session's name under its home (sessions/<process>.json).
// That file goes with the agent, so the names seen are kept in names.json of the logs' folder, for the turns of the past.
import { execFile, execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { isShared, look, standing, tickets as podTickets } from './pod_queue.mjs'
import { LOGS, WHO, readLog } from './turn.mjs'

const run = promisify(execFile)
const here = path.dirname(fileURLToPath(import.meta.url))
const DIR = process.env.SPACE_TURN_DIR ?? os.tmpdir()
const HOURS = 2
// How many of a job's latest turns its usual length is the median of: few, since a change of the shaders or of the
// machine's load moves them all
const LATEST = 7
// How many of them say how long a job that has run past its usual length is still likely to run
const LONGER = 60
const PROCESSES_MS = 5000
// How often the pods are asked while somebody looks: a question is a connection of its own over the network
const PODS_MS = 10000
const NAMES_FILE = path.join(LOGS, 'names.json')
const NAMES_KEPT_MS = 7 * 24 * 3600 * 1000

const read = file => { try { return fs.readFileSync(file, 'utf8') } catch { return null } }
const list = folder => { try { return fs.readdirSync(path.join(DIR, folder)).sort() } catch { return [] } }
const firstLine = text => text.split('\n')[0]

// ---- the processes ----
let processes = new Map()
let processesAt = 0
// The numbers looked for and not found: a ticket a killed job left would else ask for a new list at every look
let missing = new Set()
let reading = null
// One list at a time, whoever asks: it takes seconds, beside the jobs that are measured
async function freshProcesses (pids) {
  if (reading || Date.now() - processesAt > PROCESSES_MS || pids.some(pid => !processes.has(pid) && !missing.has(pid))) {
    reading ??= readProcesses().finally(() => { reading = null })
    await reading
    missing = new Set(pids.filter(pid => !processes.has(pid)))
  }
}
async function readProcesses () {
  if (process.platform === 'win32') {
    const { stdout } = await run('powershell.exe', ['-NoProfile', '-Command',
      '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,CommandLine | Select-Object ProcessId,ParentProcessId,CommandLine | ConvertTo-Json -Compress'],
    { maxBuffer: 1 << 26, windowsHide: true, timeout: 20000 })
    processes = new Map(JSON.parse(stdout).map(one => [one.ProcessId, { parent: one.ParentProcessId, command: one.CommandLine ?? '' }]))
  } else {
    const { stdout } = await run('ps', ['-eo', 'pid=,ppid=,args='], { maxBuffer: 1 << 26, timeout: 20000 })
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
let main = null
function readCheckouts () {
  if (Date.now() - checkoutsAt < 30000) return
  checkoutsAt = Date.now()
  const told = execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: here, encoding: 'utf8', windowsHide: true, timeout: 20000 })
  checkouts = [...told.matchAll(/^worktree (.*)$/gm)].map(([, folder]) => ({ path: folder.trim() }))
  holding.clear()
  // git names the main one first
  main = checkouts[0]
  checkouts.sort((a, b) => b.path.length - a.path.length)
}
// The checkout a text names; the main one is a part of every other's name, so its path must end there
function checkoutIn (text) {
  const flat = slashes(text)
  return checkouts.find(one => {
    const at = flat.indexOf(slashes(one.path))
    return at >= 0 && !/[\w-]/.test(flat[at + one.path.length] ?? '')
  }) ?? null
}

// The checkout that alone holds the scripts a command names from its own folder: a job of a shell that has ended names no
// checkout and leads to no agent
const holding = new Map()
function checkoutHolding (pid, chain) {
  if (holding.has(pid)) return holding.get(pid)
  const named = [...chain.join(' ').matchAll(/(?<=[\s"'=])(?:[\w.-]+[\\/])+[\w.-]+\.(?:sh|py|[cm]?js|json)\b/g)].map(([file]) => file)
  const found = named.map(file => checkouts.filter(one => fs.existsSync(path.join(one.path, file)))).find(those => those.length === 1)?.[0] ?? null
  holding.set(pid, found)
  return found
}

// ---- the threads ----
// The agents that run now, each by its process: its session's number and its name, from every home of Claude Code here
let sessions = new Map()
function readSessions () {
  sessions = new Map()
  const claims = new Map()
  for (const home of fs.readdirSync(os.homedir()).filter(name => name.startsWith('.claude'))) {
    const folder = path.join(os.homedir(), home, 'sessions')
    let files = []
    try { files = fs.readdirSync(folder).filter(name => /^\d+\.json$/.test(name)) } catch { continue }
    for (const file of files) {
      try {
        const { pid, sessionId, name, cwd } = JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'))
        if (!name || !processes.has(pid)) continue
        sessions.set(pid, { id: sessionId, name })
        keep('sessions', sessionId, name)
        claim(claims, checkouts.find(one => slashes(one.path) === slashes(cwd ?? '')), name)
      } catch { /* a file being written is read at the next look */ }
    }
  }
  return claims
}
// A checkout is a thread's while one thread alone works in it
const claim = (claims, checkout, name) => { const key = keyOf(checkout?.path); if (key) claims.set(key, (claims.get(key) ?? new Set()).add(name)) }

// The names seen, by session and by checkout: a turn of the past names both or the checkout alone
const kept = (() => { try { return { sessions: {}, checkouts: {}, ...JSON.parse(fs.readFileSync(NAMES_FILE, 'utf8')) } } catch { return { sessions: {}, checkouts: {} } } })()
let keptChanged = false
function keep (kind, key, name) {
  if (!key || (kept[kind][key]?.name === name && Date.now() - kept[kind][key].at < 3600 * 1000)) return
  kept[kind][key] = { name, at: Date.now() }
  keptChanged = true
}
function saveKept () {
  if (!keptChanged) return
  keptChanged = false
  for (const names of [kept.sessions, kept.checkouts]) {
    for (const [key, { at }] of Object.entries(names)) if (Date.now() - at > NAMES_KEPT_MS) delete names[key]
  }
  try {
    fs.mkdirSync(LOGS, { recursive: true })
    fs.writeFileSync(NAMES_FILE, JSON.stringify(kept, null, 1))
  } catch { /* unsaved, a name is learnt again from its next job */ }
}
// The main checkout is every thread's, so it names none
const keyOf = folder => { const flat = slashes(folder ?? ''); return flat && flat !== slashes(main?.path ?? '') ? flat : null }
// A turn that names its session is that session's; its checkout may be another's by now
const threadOf = (session, folder) => (session ? kept.sessions[session] : kept.checkouts[keyOf(folder)])?.name ?? null

// ---- what a job is, in words ----
// Each says what it is done for in words its reader has: a name of a script is no answer
const NAMES = [
  [/^the presets' stills|^preset_stills/, 'Картинки для пресетов'], [/^film_stills/, 'Обложки роликов'],
  [/render$/, 'Рендер ролика'], [/preview$|stills?\b/, 'Пробные кадры'],
  [/^gates\.mjs/, 'Проверка действия настроек'], [/^lab\.mjs shaders/, 'Проверка шейдеров'],
  [/^lab\.mjs mirrors/, 'Сверка формул на видеокарте'], [/^lab\.mjs disc/, 'Проверка аккреционного диска'],
  [/^step_pair\.mjs/, 'Сравнение движения частиц до и после правки'], [/^bench\.mjs|passes$/, 'Замер скорости кадра'],
  [/^lab\.mjs (step|seek|units)/, 'Проверка движения частиц'], [/^measure\.mjs/, 'Замер картинки'],
  [/^fuzz\.mjs/, 'Проверка на случайных настройках'], [/^light\.mjs/, 'Замер яркости частиц']
]
const named = key => NAMES.find(([pattern]) => pattern.test(key))?.[1] ?? 'Собственная проверка агента'

// The title of a film, as its folder in the job's checkout gives it
const titleOf = (film, checkout) => {
  for (const folder of [checkout?.path, main?.path]) {
    const text = folder && read(path.join(folder, 'films', film, 'meta.json'))
    if (text) try { return JSON.parse(text).title ?? null } catch { return null }
  }
  return null
}

const SCRIPT = /node(?:\.exe)?["']?\s+\S*scripts[\\/](lab|gates|bench|step_pair|fuzz|film_stills|preset_stills|light|measure)\.mjs["']?\s*(\w*)/
// The job behind a process: `key`, what the log will call its turn, and what it is, in words
function jobOf (what, chain, checkout) {
  // A shell's line may name several scripts, so the turn's own word says which of them draws
  const command = !/^space_|^a job getting ready$/.test(what) ? null : chain.map(one => /space\.mjs["']?\s+(preview|still|render)\s+(.*)/s.exec(one)).find(Boolean)
  if (command) {
    const [, word, rest] = command
    const films = [...new Set([...rest.matchAll(/films[\\/]([\w-]+)[\\/][^\s"']+\.(?:js|json)\b/g)].map(([, film]) => film))]
    const title = films.length === 1 ? titleOf(films[0], checkout) : null
    return { key: word === 'render' ? 'space_render' : 'space_preview', job: `${named(word)}${title ? `${word === 'render' ? '' : ' ролика'} «${title}»` : ''}` }
  }
  const script = chain.map(one => SCRIPT.exec(one)).find(Boolean)
  const key = script && what === READYING ? `${script[1]}.mjs${['lab', 'bench', 'step_pair'].includes(script[1]) ? ' ' + script[2] : ''}` : what
  return { key, job: `${named(key)}${chain.some(one => /^\S*node(?:\.exe)?["']?\s+\S*land\.mjs/i.test(one.replace(/^"[^"]*[\\/](node\.exe)"/i, '$1'))) ? ' перед слиянием с master' : ''}` }
}
const READYING = 'a job getting ready'

// ---- the state ----
const median = values => { const sorted = [...values].sort((a, b) => a - b); return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null }

// The turns of the last days, read again only when the log grew
let turns = { size: -1, log: [] }
function readTurns () {
  let size = 0
  try { size = fs.statSync(path.join(LOGS, 'turns.jsonl')).size } catch { /* no turn yet */ }
  if (size !== turns.size) turns = { size, log: readLog('turns.jsonl', Date.now() - NAMES_KEPT_MS).filter(one => one.kind !== 'ready') }
  return turns.log
}
// The look before this one, and what it says of the holder: one that follows another began after the look that still saw
// the other, so a killed one's minutes are not the next one's
let looked = 0
let held = { pid: null, after: 0 }

// What a pod is given that draws nothing, so the card's queue here never names it
const COUNTS = [[/^node \S*laws\.mjs/, 'Проверка законов'], [/^pnpm test/, 'Проверка законов'], [/^pnpm lint/, 'Проверка кода'], [/^pnpm build/, 'Сборка страницы'], [/^python/, 'Расчёт']]
// What each pod said of itself last, and when they were asked
let pods = { at: 0, told: new Map() }
let askingPods = null
function askPods () {
  if (!askingPods && Date.now() - pods.at > PODS_MS) {
    askingPods = Promise.all(standing().map(async pod => [pod.id, await look(pod)]))
      .then(told => { pods = { at: Date.now(), told: new Map(told) } }).finally(() => { askingPods = null })
  }
  return askingPods
}
// The rented cards as the page shows them. `answers` is null before a pod was heard, false when it did not answer
function podsNow (now) {
  const whose = (session, folder, words) => {
    const line = (words ?? []).join(' ')
    const other = COUNTS.find(([pattern]) => pattern.test(line))?.[1]
    return { thread: threadOf(session, folder), job: other ?? jobOf(READYING, [line], checkoutIn(folder ?? '')).job }
  }
  const cards = standing().map(pod => {
    const told = pods.told.get(pod.id)
    return {
      name: pod.name, shared: isShared(pod.name), card: pod.card.replace(/^NVIDIA (GeForce )?/, ''), rate: pod.rate, until: pod.until, spent: (now - pod.created) / 3600e3 * pod.rate,
      answers: told === undefined ? null : told !== null, places: told?.places ?? null,
      running: (told?.running ?? []).map(({ id, doing, job }) => ({ id, doing, since: job?.began ?? null, ...whose(job?.session, job?.top, job?.line) }))
    }
  }).sort((a, b) => b.shared - a.shared || a.name.localeCompare(b.name))
  return { cards, waiting: podTickets().filter(one => !one.pod).map(one => ({ pid: one.pid, asked: one.asked, ...whose(one.session, one.top, one.line) })) }
}

const files = [fileURLToPath(import.meta.url), path.join(here, 'queue_page.html'), path.join(here, 'turn.mjs'), path.join(here, 'pod_queue.mjs')]
const changed = file => { try { return fs.statSync(file).mtimeMs } catch { return 0 } }

// `whole` waits for the pods' answers, which a page that asks each second gets at a later look
export async function state (whole = false) {
  const asked = askPods()
  if (whole) await asked
  const ask = () => ({
    holder: read(path.join(DIR, 'space-chrome-turn')),
    tickets: list('space-chrome-queue').map(name => {
      const [asked, pid] = name.split('-')
      return { pid: +pid, asked: +asked, what: firstLine(read(path.join(DIR, 'space-chrome-queue', name)) ?? '') }
    }).filter(one => one.what !== '')
  })
  const before = ask()
  await freshProcesses([...before.tickets.map(one => one.pid), ...(before.holder ? [parseInt(before.holder)] : [])])
  // The list took a while, so the moment is read from here on, all at once
  const now = Date.now()
  const { holder, tickets } = ask()
  readCheckouts()
  const claims = readSessions()
  const log = readTurns()
  const lengths = {}
  for (const one of log) (lengths[one.what] ??= []).push((Date.parse(one.given) - Date.parse(one.taken)) / 1000)
  const all = log.slice(-LONGER).map(one => (Date.parse(one.given) - Date.parse(one.taken)) / 1000)
  // A job never seen before is taken to be as long as any
  const usual = key => median((lengths[key] ?? all).slice(-LATEST)) ?? 0

  // A landing (land.mjs) names its checkout in a ticket of its own
  const landings = list('space-landing-queue').flatMap(name => {
    const text = read(path.join(DIR, 'space-landing-queue', name)) ?? ''
    try { return [JSON.parse(text.slice(0, text.lastIndexOf('}') + 1))] } catch { return [] }
  })
  const seen = (pid, what) => {
    const { chain, ids, agent } = chainOf(pid)
    // What the job wrote of itself (turn.mjs): the chain breaks where a shell between it and its agent has ended
    let who = {}
    try { who = JSON.parse(read(path.join(DIR, WHO, String(pid))) ?? '{}') } catch { /* cut while it is written */ }
    const landing = landings.find(one => ids.includes(one.pid))
    const told = checkoutIn(who.checkout ?? '') ?? (landing && checkoutIn(landing.checkout)) ?? chain.map(checkoutIn).find(Boolean) ?? null
    const checkout = told ?? checkoutHolding(pid, chain)
    const session = [...sessions.values()].find(one => one.id === who.session) ?? sessions.get(agent)
    // A guess names this job, never the checkout
    if (session) claim(claims, told, session.name)
    const { key, job } = jobOf(what, chain, checkout)
    return { thread: session?.name ?? threadOf(who.session, checkout?.path), job, key }
  }

  let running = null
  if (holder && processes.has(parseInt(holder))) {
    const [pid, ...words] = firstLine(holder).split(' ')
    // The turn's file is made as the turn is taken, and its beat moves its other times. Windows gives a file made within
    // seconds of another of its name going the birth of that one, so the turn began no earlier than the last was given back
    const given = log.reduce((last, one) => Math.max(last, Date.parse(one.given)), 0)
    let since = now
    try { since = Math.max(given, fs.statSync(path.join(DIR, 'space-chrome-turn')).birthtimeMs) } catch { /* given back this moment */ }
    if (held.pid !== +pid) held = { pid: +pid, after: held.pid === null ? 0 : looked }
    since = Math.max(since, held.after)
    since = Math.min(since, now)
    const { thread, job, key } = seen(+pid, words.join(' ').replace(/^alone: /, ''))
    const runs = (now - since) / 1000
    // Past its usual length it is likely to run as long as those did that ran past where it is now; past them all,
    // nothing says when it ends
    const over = runs > usual(key)
    const left = over ? median((lengths[key] ?? all).slice(-LONGER).filter(length => length > runs).map(length => length - runs)) : usual(key) - runs
    running = { pid: +pid, thread, job, since, left, usual: usual(key), over: over && runs > 1.5 * usual(key) && runs - usual(key) > 60 }
  }
  // Each starts when what is left of the one that draws and the usual length of each before it have passed
  let starts = running?.left ?? 0
  const queue = tickets.filter(one => processes.has(one.pid)).map(one => {
    const { thread, job, key } = seen(one.pid, one.what)
    const takes = usual(key)
    starts += takes
    return { pid: one.pid, thread, job, asked: one.asked, starts: starts - takes, takes }
  })
  const from = now - HOURS * 3600 * 1000
  const past = log.filter(one => Date.parse(one.given) > from).map(one => ({
    thread: threadOf(one.session, one.checkout), pid: one.pid, job: named(one.what), since: Date.parse(one.taken), until: Date.parse(one.given)
  })).sort((a, b) => a.since - b.since)
  for (const [key, names] of claims) if (names.size === 1) keep('checkouts', key, [...names][0])
  const rented = podsNow(now)
  saveKept()
  looked = now

  // Whose the card was over the hours, the longest first, and how long nobody's
  const spent = new Map()
  for (const { thread, since, until = now } of [...past, ...(running ? [running] : [])]) spent.set(thread, (spent.get(thread) ?? 0) + (until - Math.max(from, since)) / 1000)
  const threads = [...spent].map(([thread, seconds]) => ({ thread, seconds })).sort((a, b) => b.seconds - a.seconds)
  const free = Math.max(0, HOURS * 3600 - threads.reduce((sum, one) => sum + one.seconds, 0))
  return { now, page: changed(files[1]), hours: HOURS, running, queue, past, threads, free, rented }
}

// ---- ways to look ----
const page = shot => fs.readFileSync(files[1], 'utf8').replace('/*SNAPSHOT*/null', () => shot ? JSON.stringify(shot).replaceAll('<', '\\u003c') : 'null')

const minutes = seconds => seconds < 60 ? 'меньше минуты' : `${Math.round(seconds / 60)} мин`
const DOING = { draws: 'рисует', waits: 'ждёт карту пода', works: 'готовит или считает' }
function print ({ now, running, queue, rented }) {
  const line = one => [one.thread, one.job].filter(Boolean).join(': ')
  console.log(running ? `Сейчас ${line(running)}; идёт ${minutes((now - running.since) / 1000)}, ${running.left === null ? 'когда закончится, неизвестно' : `осталось ${minutes(running.left)}`}` : 'Видеокарта свободна')
  queue.forEach((one, index) => console.log(`${String(index + 1).padStart(2)}. ${line(one)}; ждёт ${minutes((now - one.asked) / 1000)}, ${one.starts < 60 ? 'начнётся вот-вот' : `начнётся через ${minutes(one.starts)}`}${running?.left === null ? ' или позже' : ''}`))
  for (const pod of rented.cards) {
    console.log(`Под ${pod.name} (${pod.card}): ${pod.answers === false ? 'не отвечает' : `${pod.shared ? `занято мест ${pod.running.length} из ${pod.places}` : `заданий ${pod.running.length}`}`}`)
    for (const one of pod.running) console.log(`    ${line(one)}; ${DOING[one.doing]}${one.since ? `, идёт ${minutes((now - one.since) / 1000)}` : ''}`)
  }
  rented.waiting.forEach((one, index) => console.log(`${String(index + 1).padStart(2)}. Ждёт места на поде: ${line(one)}; ${minutes((now - one.asked) / 1000)}`))
}

function serve (port) {
  let closing = false
  const server = http.createServer(async (request, response) => {
    // A page that asks each second would hold its connection, and the port, for good
    if (closing) response.setHeader('connection', 'close')
    // Only a page of this address may ask: another site's name pointed at this machine is refused
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.host ?? '')) { response.writeHead(403).end(); return }
    const font = /^\/fonts\/([\w-]+\.woff2)$/.exec(request.url)?.[1]
    try {
      if (request.url === '/state') {
        const body = JSON.stringify(await state())
        response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(body)
      } else if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(page(null))
      } else if (font && fs.existsSync(path.join(here, '..', 'public', 'fonts', font))) {
        response.writeHead(200, { 'content-type': 'font/woff2', 'cache-control': 'max-age=86400' }).end(fs.readFileSync(path.join(here, '..', 'public', 'fonts', font)))
      } else response.writeHead(404).end()
    } catch (error) {
      response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(String(error?.message ?? error))
    }
  })
  let tries = 0
  server.on('error', error => {
    // The one this one takes over from is still giving the port back
    if (error.code === 'EADDRINUSE' && process.env.SPACE_QUEUE_AGAIN && tries++ < 20) { setTimeout(() => server.listen(port, '127.0.0.1'), 250); return }
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is taken: the page may be open already at http://127.0.0.1:${port}, or give --port` : error.message)
    process.exit(1)
  })
  server.listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`))

  // Its own text changed (a landing, an edit) and stood through two looks, so no half of it is still to come: once the new
  // one prints the queue, it takes this one's place
  const stamp = () => [files[0], files[2], files[3]].map(changed).join(' ')
  let tried = stamp()
  let seen = tried
  setInterval(async () => {
    const text = stamp()
    const settled = text === seen
    seen = text
    if (text === tried || !settled) return
    tried = text
    try { await run(process.execPath, [files[0], 'print'], { windowsHide: true, timeout: 60000 }) } catch { return }
    closing = true
    server.close(() => {
      spawn(process.execPath, [files[0], '--port', String(port)], { cwd: path.join(here, '..'), detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, SPACE_QUEUE_AGAIN: '1' } }).unref()
      process.exit(0)
    })
    server.closeIdleConnections()
    setTimeout(() => server.closeAllConnections(), 3000)
  }, 5000)
}

// Whether the page is served at the port already
const served = port => fetch(`http://127.0.0.1:${port}/state`, { signal: AbortSignal.timeout(10000) }).then(async answer => answer.ok && 'queue' in await answer.json(), () => false)
async function up (port) {
  if (!await served(port)) {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: here, encoding: 'utf8', windowsHide: true, timeout: 20000 }).trim()
    const script = path.join(path.dirname(common), 'scripts', 'queue.mjs')
    spawn(process.execPath, [fs.existsSync(script) ? script : files[0], '--port', String(port)], { cwd: path.dirname(common), detached: true, stdio: 'ignore', windowsHide: true }).unref()
    for (let tries = 0; !await served(port); tries++) {
      if (tries === 40) throw new Error(`the page did not come up: run node scripts/queue.mjs --port ${port} to read why`)
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
  console.log(`http://127.0.0.1:${port}`)
}

const PORT = 4790
const [word, value] = process.argv.slice(2)
if (word === 'print') print(await state(true))
else if (word === 'up') await up(PORT)
else if (word === 'snapshot' && value) {
  fs.writeFileSync(value, page(await state(true)))
  console.log(`Wrote ${value}`)
} else if (word === undefined || (word === '--port' && Number(value) > 0)) serve(Number(value ?? PORT))
else {
  console.error('node scripts/queue.mjs [--port <port>] | up | print | snapshot <file>')
  process.exit(2)
}
