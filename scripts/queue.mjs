// Who of the threads computes now, and on what: the rented pods (queue_pods.mjs), and this machine's own graphics card
// (turn.mjs), as a page. It tells what each does, who waits and when each starts, what the pods cost, and day by day
// whose commands ran, when and for how much (queue_days.mjs).
//
//   node scripts/queue.mjs [--port 4790]     serves the page at http://127.0.0.1:<port>, which follows the queue
//   node scripts/queue.mjs up               serves the page in the background, if it is not served yet, from the main
//                                            checkout, which no task takes away, and prints its address
//   node scripts/queue.mjs print             the queue, once, as text
//   node scripts/queue.mjs snapshot <file>   the page as a file that shows this moment
//
// - It only reads the pods' files and answers, the turn's files, their processes and the log of turns given back: a file a killed process left is
//   left to the waiters.
// - A served page restarts itself when its own script changes, so a landing shows at once.
// - The page names a job by its thread, as the operator knows it: never a process, branch or path.
// - A job's agent is found up its chain of processes, or by the session the job wrote beside its ticket (turn.mjs).
//   Claude Code keeps each session's name under its home (sessions/<process>.json), a file that goes with the agent:
//   names seen are kept in names.json of the logs' folder, for past turns.
import { execFile, execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { inTurn, tickets as podTickets } from './pod_queue.mjs'
import { page, pageStamp } from './queue_build.mjs'
import { dayWhole, daysNow, unknownToday } from './queue_days.mjs'
import { billNow } from './queue_bill.mjs'
import { DAY_MS, askPods, boot, pastSince, podsNow } from './queue_pods.mjs'
import { threadsNow } from './queue_threads.mjs'
import { LOGS, WHO, alive, readLog } from './turn.mjs'

const run = promisify(execFile)
const here = path.dirname(fileURLToPath(import.meta.url))
const DIR = process.env.SPACE_TURN_DIR ?? os.tmpdir()
// A job's usual length is the median of this many latest turns: few, since a change of the shaders or of the machine's
// load moves them all
const LATEST = 7
// Latest turns that say how long a job past its usual length is still likely to run
const LONGER = 60
// The list of processes and git's of worktrees are programs started for it, beside jobs being measured: read again only
// when a job's process is not in the list or the list is this old, and after a failure no sooner than so
const PROCESSES_MS = 60000
const CHECKOUTS_MS = 30000
const AGAIN_MS = 15000
// Pages that ask within this time get one look
const LOOK_MS = 900
const NAMES_FILE = path.join(LOGS, 'names.json')
const NAMES_KEPT_MS = 90 * 24 * 3600 * 1000
const TURNS_MS = 7 * 24 * 3600 * 1000
// How often it is seen when an agent last wrote
const WROTE_MS = 5000

const read = file => { try { return fs.readFileSync(file, 'utf8') } catch { return null } }
const list = folder => { try { return fs.readdirSync(path.join(DIR, folder)).sort() } catch { return [] } }
const firstLine = text => text.split('\n')[0]

let processes = new Map()
let processesAt = 0
let missing = new Set()
let reading = null
// The list with the live processes `pids` in it. One read at a time, whoever asks; one that fails leaves the last list
async function freshProcesses (pids) {
  const old = Date.now() - processesAt
  const unknown = pids.filter(pid => !processes.has(pid))
  if (!reading && (pids.length === 0 || (unknown.length === 0 && old < PROCESSES_MS) || (unknown.length > 0 && unknown.every(pid => missing.has(pid)) && old < AGAIN_MS))) return
  reading ??= readProcesses().catch(() => { processesAt = Date.now() }).finally(() => { reading = null })
  await reading
  missing = new Set(pids.filter(pid => !processes.has(pid)))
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

// Up to the agent, whose own command says nothing of the job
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

const slashes = text => text.replaceAll('\\\\', '/').replaceAll('\\', '/').replace(/(^|[\s"'=(])\/([a-z])\//gi, (_, before, disk) => `${before}${disk.toUpperCase()}:/`).toLowerCase()
let checkouts = []
let checkoutsAt = 0
let main = null
let readingCheckouts = null
// Waited for once: from then on the last list serves while git is asked
function readCheckouts () {
  if (Date.now() - checkoutsAt > CHECKOUTS_MS) {
    checkoutsAt = Date.now()
    readingCheckouts = run('git', ['worktree', 'list', '--porcelain'], { cwd: here, windowsHide: true, timeout: 20000 }).then(({ stdout }) => {
      checkouts = [...stdout.matchAll(/^worktree (.*)$/gm)].map(([, folder]) => ({ path: folder.trim() }))
      holding.clear()
      // git names the main one first
      main = checkouts[0]
      checkouts.sort((a, b) => b.path.length - a.path.length)
    }).catch(() => { checkoutsAt = Date.now() - CHECKOUTS_MS + AGAIN_MS })
  }
  return main ? null : readingCheckouts
}
// The main checkout's path begins every other's, so a match must end where the name in the text does
function checkoutIn (text) {
  const flat = slashes(text)
  return checkouts.find(one => {
    const at = flat.indexOf(slashes(one.path))
    return at >= 0 && !/[\w-]/.test(flat[at + one.path.length] ?? '')
  }) ?? null
}

// The one checkout that holds the scripts a command names by relative path: a job of a shell that has ended names no
// checkout and leads to no agent
const holding = new Map()
function checkoutHolding (pid, chain) {
  if (holding.has(pid)) return holding.get(pid)
  const named = [...chain.join(' ').matchAll(/(?<=[\s"'=])(?:[\w.-]+[\\/])+[\w.-]+\.(?:sh|py|[cm]?js|json)\b/g)].map(([file]) => file)
  const found = named.map(file => checkouts.filter(one => fs.existsSync(path.join(one.path, file)))).find(those => those.length === 1)?.[0] ?? null
  holding.set(pid, found)
  return found
}

// The agents running now, by process, from every home of Claude Code here
let sessions = new Map()
// When an agent last wrote to its thread, its own delegates of the same process included: one in its turn that writes
// nothing for long is stuck, or waits for a command of its own
const wrote = new Map()
function wroteAt (home, cwd, id) {
  const before = wrote.get(id)
  if (before && Date.now() - before.looked < WROTE_MS) return before.at
  const folder = path.join(home, 'projects', (cwd ?? '').replace(/[^a-zA-Z0-9]/g, '-'))
  const timeOf = file => { try { return fs.statSync(file).mtimeMs } catch { return 0 } }
  let helpers = []
  try { helpers = fs.readdirSync(path.join(folder, id, 'subagents')).filter(name => name.endsWith('.jsonl')) } catch { /* it has none */ }
  const at = Math.max(timeOf(path.join(folder, `${id}.jsonl`)), ...helpers.map(name => timeOf(path.join(folder, id, 'subagents', name)))) || null
  wrote.set(id, { looked: Date.now(), at })
  return at
}
function readSessions () {
  sessions = new Map()
  const claims = new Map()
  for (const home of fs.readdirSync(os.homedir()).filter(name => name.startsWith('.claude'))) {
    const folder = path.join(os.homedir(), home, 'sessions')
    let files = []
    try { files = fs.readdirSync(folder).filter(name => /^\d+\.json$/.test(name)) } catch { continue }
    for (const file of files) {
      try {
        const { pid, sessionId, name, cwd, status, statusUpdatedAt, entrypoint } = JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'))
        // An agent a script started (the review of an instruction, a critic) is no thread of the operator's
        const { titles, sessions: threads } = threadsNow(main?.path ?? '')
        if (titles.size && !threads.has(sessionId) && entrypoint !== 'cli') continue
        const ours = Boolean(checkoutIn(cwd ?? ''))
        if (!name || (!alive(pid) && !(ours && status === 'busy' && Date.now() - statusUpdatedAt < DAY_MS))) continue
        // One whose process is no more, and whose last word was that it is at work, was cut off
        if (!alive(pid)) { sessions.set(pid, { id: sessionId, name, ours, status: 'cut', since: statusUpdatedAt }); continue }
        sessions.set(pid, { id: sessionId, name, ours, status, since: statusUpdatedAt, wrote: ours && status === 'busy' ? wroteAt(path.join(os.homedir(), home), cwd, sessionId) : null })
        keep('sessions', sessionId, name)
        claim(claims, checkouts.find(one => slashes(one.path) === slashes(cwd ?? '')), name)
      } catch { /* a file being written is read at the next look */ }
    }
  }
  return claims
}
// A checkout is a thread's while one thread alone works in it
const claim = (claims, checkout, name) => { const key = keyOf(checkout?.path); if (key) claims.set(key, (claims.get(key) ?? new Set()).add(name)) }

// Names seen: a turn of the past names its session and checkout, or the checkout alone
const keptThere = () => { try { return { sessions: {}, checkouts: {}, ...JSON.parse(fs.readFileSync(NAMES_FILE, 'utf8')) } } catch { return { sessions: {}, checkouts: {} } } }
const kept = keptThere()
let keptChanged = false
function keep (kind, key, name) {
  if (!key || (kept[kind][key]?.name === name && Date.now() - kept[kind][key].at < 3600 * 1000)) return
  kept[kind][key] = { name, at: Date.now() }
  keptChanged = true
}
function saveKept () {
  if (!keptChanged) return
  // Another server or a `print` keeps names there too: the later of each stays
  const there = keptThere()
  for (const kind of ['sessions', 'checkouts']) {
    for (const [key, one] of Object.entries(there[kind])) if (!(kept[kind][key]?.at >= one.at)) kept[kind][key] = one
    for (const [key, { at }] of Object.entries(kept[kind])) if (Date.now() - at > NAMES_KEPT_MS) delete kept[kind][key]
  }
  const passing = `${NAMES_FILE}.${process.pid}`
  try {
    fs.mkdirSync(LOGS, { recursive: true })
    fs.writeFileSync(passing, JSON.stringify(kept, null, 1))
    fs.renameSync(passing, NAMES_FILE)
    keptChanged = false
  } catch {
    // Read by another at this moment: saved at the next look
    fs.rmSync(passing, { force: true })
  }
}
// The main checkout is every thread's, so it names none, and until git has told which it is, no checkout does
const keyOf = folder => { if (!main) return null; const flat = slashes(folder ?? ''); return flat && flat !== slashes(main.path) ? flat : null }
// A turn that names its session is that session's; its checkout may be another's by now
// The name T3 gives a thread is the one the operator sees, and is known of the days before this server too
function threadOf (session, folder) {
  const threads = threadsNow(main?.path ?? '', Boolean(session) && !kept.sessions[session])
  if (session) return threads.sessions.get(session) ?? kept.sessions[session]?.name ?? null
  // A name kept from before may be a script's agent's
  const name = threads.folders.get(keyOf(folder)) ?? kept.checkouts[keyOf(folder)]?.name ?? null
  return threads.titles.size && !threads.titles.has(name) ? null : name
}

// What a job is done for, in its reader's words: a script's name is no answer
const LAWS = 'Проверка законов физики'
// The subjects of scripts/laws/ in the operator's words; one that is not here is told by its file
const SUBJECTS = {
  stars: 'звёзды', system: 'звёздная система', planet: 'планета', pair: 'пара чёрных дыр', pair_sight: 'вид пары чёрных дыр', pair_direct: 'свет у пары чёрных дыр', ringing: 'звон чёрной дыры', merger: 'слияние',
  rays: 'лучи у чёрной дыры', kerr: 'свет у вращающейся дыры', kerr_matter: 'вещество у вращающейся дыры', light_front: 'свет на сетке', sheet_measure: 'сетка пространства', sheet_matter: 'вещество на сетке', sheet_light: 'свет на сетке у вращающейся дыры',
  measure: 'числа сцены', mirrors: 'двойные записи формул', bodies: 'тела вместо чёрной дыры', heat: 'тепловой свет', field: 'магнитное поле', gates: 'варианты расчёта', birth: 'рождение частиц', flight: 'полёт', blast: 'взрыв', supernova: 'сверхновая',
  donor: 'звезда-сосед', sun: 'Солнце', earth: 'Земля', centre: 'центр сцены', light: 'свет частиц', motion: 'камера в движении', ends: 'пределы настроек', world: 'единицы сцены', waves: 'гравитационные волны', flows: 'потоки вещества',
  echo: 'световое эхо взрыва', echo_first: 'первый свет взрыва', finish: 'обработка кадра', sky: 'небо', nebula: 'туманность', galaxy: 'галактика', star_cluster: 'звёздное скопление', galaxies_meet: 'встреча галактик', fall: 'падающая камера', picture: 'числа кадра',
  air: 'воздух Земли', sea: 'море', clouds: 'облака', photo: 'фотография на глобусе', film: 'фильм', film_events: 'события фильма', film_edit: 'правка фильма', film_programs: 'шейдеры фильма', film_parts: 'фильм по частям', resume: 'рендер после обрыва',
  second_view: 'вторая камера', setup: 'сохранённые настройки', deck: 'панели'
}
const NAMES = [
  [/^the presets' stills|preset_stills/, 'Картинки для пресетов'], [/film_stills/, 'Обложки роликов'],
  [/^pnpm test|\blaws\.mjs/, LAWS], [/_cases\.mjs/, 'Тесты самих проверок'],
  [/^pnpm lint|\btsc\b|\blint\b|audit\.mjs/, 'Проверка кода'], [/^pnpm build|vite build/, 'Сборка страницы'],
  [/shots\.mjs/, 'Кадры для сравнения'], [/photo_match\.mjs/, 'Подгонка сцены под фотографию'],
  [/pod_film\.mjs|parts_check\.mjs/, 'Ролик по частям'], [/resume_check\.mjs/, 'Проверка рендера после обрыва'],
  [/(^|\s)render($|\s)/, 'Рендер ролика'], [/preview($|\s)|stills?\b/, 'Пробные кадры'],
  [/gates\.mjs/, 'Проверка действия настроек'], [/lab\.mjs shaders/, 'Проверка шейдеров'],
  [/lab\.mjs mirrors/, 'Сверка формул на видеокарте'], [/lab\.mjs disc/, 'Проверка аккреционного диска'],
  [/lab\.mjs system/, 'Проверка звёздных систем'],
  [/step_pair\.mjs/, 'Сравнение движения частиц до и после правки'], [/bench\.\w+|globe_cost\.mjs|passes$/, 'Замер скорости кадра'],
  [/lab\.mjs/, 'Проверка движения частиц'], [/measure\.mjs/, 'Замер чисел сцены'],
  [/fuzz\.mjs/, 'Проверка на случайных настройках'], [/light\.mjs/, 'Замер яркости'],
  [/warm_up\.mjs/, 'Подготовка пода'], [/^nvidia-smi\b/, 'Проверка видеокарты'], [/^(sed|patch)\b/, 'Изменение файла'], [/^(e?grep|rg)\b/, 'Поиск по файлам'], [/^(nproc|uname|hostname|node -v)\b/, 'Проверка пода'],
  [/^(true|sleep|echo)\b/, 'Проверка связи с подом'], [/^(ls|cat|mkdir|rm|df|free|ps|find|head|tail|du)\b/, 'Файлы на поде']
]
const OWN = 'Скрипт агента'
// An agent's own script is told by its file, or a day's third would read alike
const named = key => {
  const subject = /\blaws\.mjs\b.*\s--subject\s+([\w,-]+)/.exec(key)?.[1]
  return subject ? `${LAWS}: ${subject.split(',').map(one => SUBJECTS[one] ?? one).join(', ')}` : NAMES.find(([pattern]) => pattern.test(key))?.[1] ?? (file => file ? `${/^python/.test(key) ? 'Расчёт' : OWN} ${file}` : OWN)(/([\w.-]+\.(?:[cm]?js|sh|py))\b/.exec(key)?.[1])
}

const titleOf = (film, checkout) => {
  for (const folder of [checkout?.path, main?.path]) {
    const text = folder && read(path.join(folder, 'films', film, 'meta.json'))
    if (text) try { return JSON.parse(text).title ?? null } catch { return null }
  }
  return null
}

const SCRIPT = /node(?:\.exe)?["']?\s+\S*scripts[\\/](lab|gates|bench|step_pair|fuzz|film_stills|preset_stills|light|measure)\.mjs["']?\s*(\w*)/
// `key`: what the log will call its turn; `job`: what it is, in words
function jobOf (what, chain, checkout) {
  // A shell's line may name several scripts: the turn's own word says which of them draws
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

const median = values => { const sorted = [...values].sort((a, b) => a - b); return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null }

// Read again only when the log grew
let turns = { size: -1, log: [] }
function readTurns () {
  let size = 0
  try { size = fs.statSync(path.join(LOGS, 'turns.jsonl')).size } catch { /* no turn yet */ }
  if (size !== turns.size) turns = { size, log: readLog('turns.jsonl', Date.now() - TURNS_MS).filter(one => one.kind !== 'ready') }
  return turns.log
}
// `looked`: the last look. `held.after`: the last look that still saw the previous holder; this one began after it, so
// a killed one's minutes are not counted to this one
let looked = 0
let held = { pid: null, after: 0 }

// A command of a pod: its thread, and what it does
// One with no file to name it is named by its own first words, what a shell does before its work aside
function wordsOf (line) {
  const first = line.replace(/^(ba|z)?sh -\w*c /, '').split(/\s*(?:[|;\n]|&&)\s*/).find(part => part && !/^(cd|export|set)\b/.test(part))
  if (!first) return OWN
  return named(first) !== OWN ? named(first) : `Команда ${first.length > 32 ? `${first.slice(0, 32).trimEnd()}…` : first}`
}
const onPod = (session, folder, words) => {
  const line = (words ?? []).join(' ')
  const { job } = jobOf(READYING, [line], checkoutIn(folder ?? ''))
  return { thread: threadOf(session, folder), job: job !== OWN ? job : named(line) !== OWN ? named(line) : wordsOf(line) }
}

const onTurn = one => ({ thread: threadOf(one.session, one.checkout), job: named(one.what) })
// A day that is over, whole, as the page asks for it on opening
export async function wholeDay (day) {
  await readCheckouts()
  return dayWhole(day, Date.now(), one => onPod(one.session, one.checkout, one.what.split(' ')), onTurn)
}

const files = [fileURLToPath(import.meta.url), path.join(here, 'queue_build.mjs'), path.join(here, 'turn.mjs'), path.join(here, 'pod_queue.mjs'), path.join(here, 'queue_pods.mjs'), path.join(here, 'queue_days.mjs'), path.join(here, 'queue_bill.mjs'), path.join(here, 'queue_threads.mjs'), path.join(here, 'pod_yes.mjs')]
const changed = file => { try { return fs.statSync(file).mtimeMs } catch { return 0 } }

// A checkout one thread alone works in is that thread's
const keepClaims = claims => {
  for (const [key, names] of claims) if (names.size === 1) keep('checkouts', key, [...names][0])
  saveKept()
}

// `whole` waits for the pods' answers; a page that asks each second gets them at a later look. `after` is what the page has
// of the past already, as this said it: only what ended since is told
let shared = { at: 0, look: null }
export async function state ({ whole = false, after = '' } = {}) {
  if (whole || Date.now() - shared.at > LOOK_MS) {
    const mine = { at: Infinity, look: lookNow(whole) }
    // Counted from its end, and one that failed serves nobody
    mine.look.then(() => { mine.at = Date.now() }, () => { mine.at = 0 })
    shared = mine
  }
  const told = await shared.look
  const [from, seq, known] = after.split('-')
  const past = pastSince(told.now, from === boot ? Number(seq) || 0 : 0, onPod, onTurn)
  // The days behind are told once, and again when they change
  const { days, parents, created, chats, ...rest } = told
  const version = `${days.version}.${Object.keys(created).length}`
  return { ...rest, version, ...known === version ? {} : { days: days.all, parents, created, chats }, seq: past.seq, fresh: from !== boot, past: past.past }
}
async function lookNow (whole) {
  await readCheckouts()
  const asked = askPods()
  if (whole) await asked
  // The tickets first: one that takes the turn between the two reads stands in both, and is the holder's
  const ask = () => {
    const tickets = list('space-chrome-queue').map(name => {
      const [asked, pid] = name.split('-')
      return { pid: +pid, asked: +asked, what: firstLine(read(path.join(DIR, 'space-chrome-queue', name)) ?? '') }
    }).filter(one => one.what !== '')
    const holder = read(path.join(DIR, 'space-chrome-turn'))
    return { holder, tickets: tickets.filter(one => one.pid !== parseInt(holder ?? '')) }
  }
  const pidsOf = ({ holder, tickets }) => [...tickets.map(one => one.pid), ...(holder ? [parseInt(holder)] : [])].filter(alive)
  await freshProcesses(pidsOf(ask()))
  // The list may have taken seconds: the moment is read from here on, all at once. A job that came meanwhile is told of
  // without its thread, which the next look knows
  const now = Date.now()
  const { holder, tickets } = ask()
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
  if (holder && alive(parseInt(holder))) {
    const [pid, ...words] = firstLine(holder).split(' ')
    // The turn's file is made as the turn is taken; its beat moves the file's other times. NTFS tunneling gives a file
    // made seconds after one of its name went that one's birth time, so the turn began no earlier than the last was
    // given back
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
    running = { id: `${pid} turn`, machine: null, doing: 'draws', thread, job, since, left, usual: usual(key), most: (lengths[key]?.length ?? 0) > 2 ? [...lengths[key]].sort((a, b) => a - b)[Math.floor(lengths[key].length * 0.9)] : null, over: over && runs > 1.5 * usual(key) && runs - usual(key) > 60 }
  }
  // Behind one whose end nothing tells, no start is told
  let starts = running ? running.left : 0
  const queue = tickets.filter(one => alive(one.pid)).map(one => {
    const { thread, job, key } = seen(one.pid, one.what)
    const takes = usual(key)
    const mine = { id: `ticket ${one.pid}`, machine: null, thread, job, asked: one.asked, starts, takes }
    if (starts !== null) starts += takes
    return mine
  })
  keepClaims(claims)
  const { machines, running: onPods, unfetched } = podsNow(now, onPod)
  // Next in the line for a shared pod is not who asked first (inTurn)
  const waiting = podTickets()
  const line = (waiting.length ? inTurn(waiting) : []).map(one => ({ id: `pod ticket ${one.pid}`, machine: 'shared', asked: one.asked, ...onPod(one.session, one.top, one.line) }))
  looked = now
  // What the agent of each thread does itself: `busy` in its turn, `idle` once it has answered; one that is not here has ended.
  // A thread moved to a new process has two for a moment
  const agents = {}
  for (const { id, name, ours, status, since, wrote } of sessions.values()) {
    const thread = threadOf(id) ?? name
    if (agents[thread]?.status !== 'busy') agents[thread] = { ours, status, since, wrote }
  }
  const { parents, created, chats } = threadsNow(main?.path ?? '')
  const { version, days } = daysNow(now, threadOf, [...created].length)
  return { now, page: pageStamp(), boot, balance: billNow().balance, unknown: unknownToday(now), agents, days: { version, all: days }, parents: Object.fromEntries(parents), created: Object.fromEntries(created), chats: Object.fromEntries(chats), machines, running: [...running ? [running] : [], ...onPods], unfetched, queue: [...queue, ...line] }
}

const minutes = seconds => seconds < 60 ? 'меньше минуты' : `${Math.round(seconds / 60)} мин`
const DOING = { draws: 'рисует', waits: 'ждёт карту пода', works: 'готовит или считает' }
const POD = { asking: 'не опрошен', works: 'работает', idle: 'без работы', silent: 'не отвечает', raising: 'поднимается' }
function print ({ now, machines, running, queue }) {
  const line = one => [one.thread, one.job].filter(Boolean).join(': ')
  const at = machine => {
    for (const one of running.filter(other => other.machine === machine)) console.log(`    ${line(one)}; ${DOING[one.doing]}, идёт ${minutes((now - one.since) / 1000)}${machine !== null ? '' : one.left === null ? ', когда закончится, неизвестно' : `, осталось ${minutes(one.left)}`}`)
  }
  const ours = running.some(one => one.machine === null)
  console.log(`Видеокарта компьютера ${ours ? 'занята' : 'свободна'}`)
  at(null)
  for (const pod of machines.filter(one => one.state !== 'ended')) {
    console.log(`Под ${pod.name} (${pod.card ?? 'карта ещё не выбрана'}): ${POD[pod.state]}${pod.shared && pod.places ? `, занято мест ${running.filter(one => one.machine === pod.name).length} из ${pod.places}` : ''}`)
    at(pod.name)
  }
  queue.forEach(one => console.log(`Ждёт ${one.machine === null ? 'карту компьютера' : 'места на поде'}: ${line(one)}; ${minutes((now - one.asked) / 1000)}${one.starts === undefined ? '' : one.starts === null ? ', когда начнётся, неизвестно' : `, начнётся через ${minutes(one.starts)}`}`))
}

// Where a server nobody watches says why it ended: a file to a port, begun anew once it is long
function said (port) {
  fs.mkdirSync(LOGS, { recursive: true })
  const file = path.join(LOGS, `queue_page_${port}.log`)
  let long = false
  try { long = fs.statSync(file).size > 1 << 20 } catch { /* the first */ }
  const log = fs.openSync(file, long ? 'w' : 'a')
  return [log, log]
}
const say = (...words) => console.error(new Date().toISOString(), process.pid, ...words)

async function serve (port) {
  // One look that failed is no end of the page
  process.on('unhandledRejection', error => say('a promise failed:', error?.stack ?? error))
  process.on('exit', code => say('ends, code', code))
  if (process.env.SPACE_QUEUE_AGAIN && process.send) {
    try { await Promise.all([state(), page()]) } catch (error) { say('cannot take over:', error?.stack ?? error); process.exit(1) }
    process.send('ready')
  } else page().catch(() => {})
  let closing = false
  const server = http.createServer(async (request, response) => {
    // A page that asks each second would hold its connection, and the port, for good
    if (closing) response.setHeader('connection', 'close')
    // Refuses DNS rebinding: only a page of this address may ask
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.host ?? '')) { response.writeHead(403).end(); return }
    const font = /^\/fonts\/([\w-]+\.woff2)$/.exec(request.url)?.[1]
    try {
      const { pathname, searchParams } = new URL(request.url, 'http://127.0.0.1')
      const day = /^\/day\/(\d{4}-\d\d-\d\d)$/.exec(pathname)?.[1]
      if (day) {
        response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(await wholeDay(day)))
      } else if (pathname === '/state') {
        const body = JSON.stringify(await state({ after: searchParams.get('after') ?? '' }))
        response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(body)
      } else if (pathname === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(await page())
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
    if (error.code === 'EADDRINUSE' && process.env.SPACE_QUEUE_AGAIN && tries++ < 40) { setTimeout(() => server.listen(port, '127.0.0.1'), 250); return }
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is taken: the page may be open already at http://127.0.0.1:${port}, or give --port` : error.message)
    process.exit(1)
  })
  server.listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`))

  // A thread that starts and ends while nobody looks has a name all the same
  setInterval(async () => {
    try {
      await readCheckouts()
      keepClaims(readSessions())
    } catch (error) { say('the names were not read:', error?.message) }
  }, 60000)

  // A changed script (a landing, an edit) must stand through two looks, so no half of it is still to come. The next server
  // then tells the queue and builds the page before this one gives it the port; one that cannot leaves this one at work
  const stamp = () => files.map(changed).join(' ')
  let tried = stamp()
  let again = Infinity
  let seen = tried
  setInterval(() => {
    const text = stamp()
    const settled = text === seen
    seen = text
    if ((text === tried && Date.now() < again) || !settled) return
    tried = text
    again = Infinity
    const next = spawn(process.execPath, [files[0], '--port', String(port)], { cwd: path.join(here, '..'), detached: true, stdio: ['ignore', ...said(port), 'ipc'], windowsHide: true, env: { ...process.env, SPACE_QUEUE_AGAIN: '1' } })
    // A landing's new packages come after its scripts: one that could not start is tried again
    next.once('exit', () => { if (!closing) again = Date.now() + 20000 })
    next.once('message', () => {
      closing = true
      server.close(() => {
        next.disconnect()
        next.unref()
        process.exit(0)
      })
      server.closeIdleConnections()
      setTimeout(() => server.closeAllConnections(), 1000)
    })
  }, 5000)
}

const served = port => fetch(`http://127.0.0.1:${port}/state`, { signal: AbortSignal.timeout(10000) }).then(async answer => answer.ok && 'queue' in await answer.json(), () => false)
async function up (port) {
  if (!await served(port)) {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: here, encoding: 'utf8', windowsHide: true, timeout: 20000 }).trim()
    const script = path.join(path.dirname(common), 'scripts', 'queue.mjs')
    spawn(process.execPath, [fs.existsSync(script) ? script : files[0], '--port', String(port)], { cwd: path.dirname(common), detached: true, stdio: ['ignore', ...said(port)], windowsHide: true }).unref()
    for (let tries = 0; !await served(port); tries++) {
      if (tries === 40) throw new Error(`the page did not come up: run node scripts/queue.mjs --port ${port} to read why`)
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
  console.log(`http://127.0.0.1:${port}`)
}

const PORT = 4790
const [word, value] = process.argv.slice(2)
if (word === 'print') print(await state({ whole: true }))
else if (word === 'up') await up(PORT)
else if (word === 'snapshot' && value) {
  fs.writeFileSync(value, await page(await state({ whole: true })))
  console.log(`Wrote ${value}`)
} else if (word === undefined || (word === '--port' && Number(value) > 0)) await serve(Number(value ?? PORT))
else {
  console.error('node scripts/queue.mjs [--port <port>] | up | print | snapshot <file>')
  process.exit(2)
}
