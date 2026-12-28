// One job that draws in Chrome at a time on this machine. Several agents work here at once, and a film
// drawn or a build measured beside another measurement moves its numbers by more than the change under
// test does. So the measurements of bench.mjs and the drawing tools of the film server take turns: each
// holds a file in the temporary folder while it works, and the next waits for it.
// A run given a TEMP of its own looks for the turn there, finds it free and draws beside everyone: such a run
// is no measurement, and slows the others.
//
//   const release = await takeTurn('bench page')
//   try { ... } finally { release() }
//
// A turn is held for the drawing alone. What comes before it, a browser started and a page loaded, a job
// does while others draw (getReady), but never beside a measurement: a measurement takes its turn alone
// ({ alone: true }), which also waits for the jobs that are getting ready.
//
// The turn goes in the order it was asked for. Each waiter holds a ticket, a file of the queue's folder named
// by the moment it asked and its process; it takes the turn once no earlier ticket stands that it must wait
// for, and a ticket whose process is gone is taken away. Without it the waiter that looked first took a free
// turn, and a short job waited an hour behind benches that kept taking it (E40's HLSL, 12.12.2026, twice). A
// measurement waits for every earlier ticket; a drawing for the earlier drawings and measurements, not for a
// job getting ready, which draws nothing; a job getting ready for the earlier measurements. A job that got
// ready keeps its place for the turn it takes next (lab.mjs, measure.mjs). A script of an older checkout holds
// no ticket and still takes a free turn when it looks first, until it is rebased.
//
// A file of the turn (the turn's own, a ticket, a job getting ready) names its process, and a process killed
// leaves its files behind, its 'exit' never run. Windows hands that process's number to another within
// seconds, so a number alive is no proof: on 13.12.2026 a landing's `lab.mjs shaders` waited 46 minutes for
// "lab.mjs shaders (process 31396)", another landing's check killed 18 s before, whose number had gone to a
// process of the waiter's own Chrome, started between the two; it ended when that tree was killed by hand. So
// each file beats: its process touches it every BEAT_MS from a thread of its own, which a synchronous build
// or install on the main thread does not stop, and a waiter that has watched a beating file stand untouched
// for STALE_MS of its own waking time takes it away as left behind, saying so. A file written by a script
// from before the beat (no BEATS at its end) is judged by its number alone, as before.
//
// Each turn given writes a line to turns.jsonl of the logs' folder (LOGS), outside the repository, as it is
// given back: what it was for, its kind (alone, turn, or ready for a job that got ready), its process and
// checkout, the agent's session, and when it was asked, taken and given back. A turn whose process was killed writes none. The waits
// are summed by kind over the last hours by
//
//   node scripts/turn.mjs waits [--hours 24]
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'

// The folder the turn is kept in: the temporary folder, another only for a test of this file (SPACE_TURN_DIR)
const DIR = process.env.SPACE_TURN_DIR ?? os.tmpdir()
// The folder of the logs the next audit of the machine reads (the turns', the landings' of land.mjs): the
// home's, which no cleaner of the temporary folder empties; a test's own folder under SPACE_TURN_DIR
export const LOGS = process.env.SPACE_TURN_DIR ? path.join(process.env.SPACE_TURN_DIR, 'logs') : path.join(os.homedir(), '.canvas-particles-space')

// Adds a record as a line of the log `name` (a .jsonl of LOGS). A log that cannot be written costs the job
// nothing
export function logLine (name, record) {
  try {
    fs.mkdirSync(LOGS, { recursive: true })
    fs.appendFileSync(path.join(LOGS, name), `${JSON.stringify(record)}\n`)
  } catch {
    // A full disk or a folder refused: the turn is given all the same
  }
}

// The records of the log `name` given back since `from` (ms)
export function readLog (name, from = 0) {
  let text = ''
  try {
    text = fs.readFileSync(path.join(LOGS, name), 'utf8')
  } catch {
    return []
  }
  return text.split('\n').filter(line => line.trim() !== '').flatMap(line => {
    try {
      return [JSON.parse(line)]
    } catch {
      // A line cut by a write a crash ended
      return []
    }
  }).filter(record => Date.parse(record.given ?? record.ended ?? record.asked) >= from)
}

const TURNS_LOG = 'turns.jsonl'
const at = ms => new Date(ms).toISOString()
const logTurn = (what, kind, asked, taken) => logLine(TURNS_LOG, { what, kind, pid: process.pid, checkout: process.cwd(), session: process.env.CLAUDE_CODE_SESSION_ID, asked: at(asked), taken: at(taken), given: at(Date.now()) })
const HELD = path.join(DIR, 'space-chrome-turn')
// A file for each job that is getting ready, named by its process
const READY = path.join(DIR, 'space-chrome-ready')
// A ticket for each waiter, named by when it asked and its process: `<ms>-<pid>-<kind>`
const QUEUE = path.join(DIR, 'space-chrome-queue')
// The folder of what each job's process says of its agent (tellWho)
export const WHO = 'space-chrome-who'
// How often a job that waits looks again. A drawing holds the turn for a second or two, so a longer sleep
// would leave the turn free for a good part of that between two drawings
const POLL_MS = 250
// A holder that has not yet written its name is given this long before its file counts as left behind
const NAMELESS_MS = 5000
// What a measurement's turn is named with, after its process: a job that is getting ready reads it there
const ALONE = 'alone: '
// How many looks in a row the turn's file may be refused (EPERM) while the job before takes it away, ten
// seconds of them, before the refusal counts as the folder's own
const EPERM_TRIES = 40
// The tickets a waiter of each kind waits for, when they were asked for before its own
const WAITS_FOR = { alone: ['alone', 'turn', 'ready'], turn: ['alone', 'turn'], ready: ['alone'] }
// The beat (the header): how often a file is touched, how long a waiter watches one stand untouched before it
// counts as left behind (twelve beats missed), and the most of one gap between a waiter's looks counted to it,
// so a machine asleep or a waiter held up judges nothing by the time it was away
const BEAT_MS = 5000
const STALE_MS = 60 * 1000
const GAP_MS = 5000
// What ends a beating file's text
const BEATS = '\nbeats'

// The thread that touches this process's files, made at its first file; it holds the process open for nothing
let beat = null
const beating = new Set()
export function beatFor (file, on) {
  if (on) beating.add(file)
  else beating.delete(file)
  if (!beat && beating.size === 0) return
  if (!beat) {
    beat = new Worker(`const { parentPort } = require('node:worker_threads')
const fs = require('node:fs')
let files = []
parentPort.on('message', list => { files = list })
setInterval(() => {
  const now = new Date()
  for (const file of files) {
    try { fs.utimesSync(file, now, now) } catch {}
  }
}, ${BEAT_MS})`, { eval: true })
    beat.unref()
  }
  beat.postMessage([...beating])
}

// A file's text and whether it beats
function readBeating (file) {
  const text = fs.readFileSync(file, 'utf8')
  return text.endsWith(BEATS) ? { text: text.slice(0, -BEATS.length), beats: true } : { text, beats: false }
}

// Whether a beating file has stood untouched for STALE_MS of this waiter's looks: each file's last touch as seen,
// and how long it has been watched standing
const watched = new Map()
export function leftBehind (file) {
  let touched
  try {
    touched = fs.statSync(file).mtimeMs
  } catch {
    return false
  }
  const now = Date.now()
  const seen = watched.get(file)
  if (!seen || seen.touched !== touched) {
    watched.set(file, { touched, standing: 0, last: now })
    return false
  }
  seen.standing += Math.min(now - seen.last, GAP_MS)
  seen.last = now
  return seen.standing > STALE_MS
}
// Takes away a file another process left, and says whether it is gone. The waiters see it left at the same moment
// and all take it away, and Windows refuses every one but the first (EPERM, EBUSY) while its name is pending
// deletion: a refusal is no failure of the waiter's job, which looks again at its next look
export function takeAway (file) {
  try {
    fs.rmSync(file, { force: true })
    return true
  } catch (error) {
    if (error.code !== 'EPERM' && error.code !== 'EBUSY') throw error
    return false
  }
}
// Whether a line `say` was told means its job is in the machine's queue: a wait begun (told once, at its start)
// or a file left behind taken away while it still waits. land.mjs holds a check's clock while it waits so
const QUEUED = [/^waiting for .*: (one check or film at a time on this machine|nothing starts beside a measurement)$/, /: taken away$/, /^pod: waiting for a place on the shared pods: /]
export const inQueue = line => QUEUED.some(said => said.test(line))
const LEFT = `untouched for ${STALE_MS / 1000} s while its number runs: a process killed without giving it back, its number since handed by the system to another`

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

export function alive (pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // No right to signal it still means it is there
    return error.code === 'EPERM'
  }
}

// Who holds the turn: its process, what it does and whether it wants the machine alone, or null when the
// file was left by a process that is gone; `left` says why a file whose number runs is left behind all the
// same (the header, the beat). bench.mjs of a checkout from before `alone` is known by its name
function holder () {
  try {
    const { text, beats } = readBeating(HELD)
    const [pid, ...words] = text.split(' ')
    const named = words.join(' ')
    const alone = named.startsWith(ALONE)
    const what = alone ? named.slice(ALONE.length) : named
    if (Number(pid) > 0) {
      if (!alive(Number(pid))) return null
      return { pid: Number(pid), what, alone: alone || what.startsWith('bench.mjs'), left: beats && leftBehind(HELD) ? LEFT : null }
    }
    return Date.now() - fs.statSync(HELD).mtimeMs < NAMELESS_MS ? { pid: 0, what: 'a job that is starting', alone: false } : null
  } catch {
    return null
  }
}

// The processes that are getting ready now, this one left out; a file left by one that is gone, or left behind
// (the beat), is taken away, the latter told to `say`
function gettingReady (say) {
  let names
  try {
    names = fs.readdirSync(READY)
  } catch {
    return []
  }
  const others = []
  for (const name of names) {
    const pid = Number(name)
    if (pid === process.pid) continue
    const file = path.join(READY, name)
    let beats = false
    try {
      beats = readBeating(file).beats
    } catch {
      continue
    }
    if (alive(pid) && !(beats && leftBehind(file))) {
      others.push(pid)
      continue
    }
    if (alive(pid)) say(`the file of a job getting ready, process ${pid}, ${LEFT}: taken away`)
    takeAway(file)
  }
  return others
}

// Whose this process's jobs are, for the page of the machine's queue (`q`): its checkout and its agent's session, in a file
// named by the process, which stands until it ends. Nothing here waits on it
let whoTold = false
function tellWho () {
  if (whoTold) return
  whoTold = true
  const file = path.join(DIR, WHO, String(process.pid))
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, JSON.stringify({ checkout: process.cwd(), session: process.env.CLAUDE_CODE_SESSION_ID }))
    process.on('exit', () => {
      // A throw here would keep the listeners after it, which give the turn back, from running, so any is swallowed
      try {
        takeAway(file)
      } catch {
        // It names a process that is gone, and the next job to tell takes it away
      }
    })
    // A killed process leaves its own behind, and its number may come back to a job that writes none
    for (const name of fs.readdirSync(path.dirname(file))) if (!alive(Number(name))) takeAway(path.join(path.dirname(file), name))
  } catch {
    // The page then finds the agent up the chain of processes
  }
}

// This process's place in the queue, kept from its getReady for the turn it takes next
let place = null

// A ticket in the queue, asked for at `at`, of a kind (alone, turn, ready), saying what its job does. Its name
// sorts by the moment, then by the process
function ticket (kind, what, at = Date.now()) {
  fs.mkdirSync(QUEUE, { recursive: true })
  tellWho()
  const name = `${String(at).padStart(15, '0')}-${String(process.pid).padStart(8, '0')}-${kind}`
  const file = path.join(QUEUE, name)
  fs.writeFileSync(file, `${what}${BEATS}`)
  beatFor(file, true)
  const drop = () => {
    process.off('exit', drop)
    beatFor(file, false)
    fs.rmSync(file, { force: true })
  }
  process.on('exit', drop)
  return { name, kind, at, drop }
}

// The first ticket asked for before `mine` that it waits for, or null; tickets of processes that are gone, or
// left behind (the beat), are taken away, the latter told to `say`
function ahead (mine, say) {
  let names
  try {
    names = fs.readdirSync(QUEUE).sort()
  } catch {
    return null
  }
  for (const name of names) {
    if (name >= mine.name) break
    const [, pid, kind] = name.split('-')
    if (!alive(Number(pid))) {
      takeAway(path.join(QUEUE, name))
      continue
    }
    if (!WAITS_FOR[mine.kind].includes(kind)) continue
    const file = path.join(QUEUE, name)
    let read
    try {
      read = readBeating(file)
    } catch {
      continue
    }
    if (read.beats && leftBehind(file)) {
      say(`the ticket of ${read.text} (process ${pid}), ${LEFT}: taken away`)
      takeAway(file)
      continue
    }
    return { pid: Number(pid), what: read.text, kind }
  }
  return null
}

const seconds = since => ((Date.now() - since) / 1000).toFixed(1)

// Waits until no other job holds the turn and no earlier waiter is owed it, takes it and returns what gives it
// back. `say` is told once, when there is a wait, who is being waited for, and once more when the turn has
// come. `alone` is a measurement's turn: it also waits until no job is getting ready
// Nothing is drawn on this machine's card (CLAUDE.md), but under SPACE_HERE, which the operator sets and no command of an
// agent does (.claude/hooks/waiting.mjs). A pod, which is Linux, draws whatever is run there
export function mayDraw () {
  if (process.env.SPACE_HERE || process.platform === 'linux') return
  const why = 'nothing drawn: rendering on the card of this machine is forbidden. Run it on a pod: node scripts/pod.mjs run --pod shared -- <command>'
  // The film server outlives a refusal
  if (/space_mcp\.mjs$/.test(process.argv[1] ?? '')) throw new Error(why)
  console.error(why)
  process.exit(3)
}

export async function takeTurn (what, say = text => console.error(text), { alone = false } = {}) {
  mayDraw()
  const asked = Date.now()
  const mine = ticket(alone ? 'alone' : 'turn', what, place ?? asked)
  place = null
  let told = false
  let refused = 0
  let kept = 0
  try {
    for (;;) {
      const first = ahead(mine, say)
      if (first) {
        if (!told) say(`waiting for ${first.what} (process ${first.pid}), which asked for the turn first: one check or film at a time on this machine`)
        told = true
        await sleep(POLL_MS)
        continue
      }
      try {
        fs.writeFileSync(HELD, `${process.pid} ${alone ? ALONE : ''}${what}${BEATS}`, { flag: 'wx' })
        beatFor(HELD, true)
        break
      } catch (error) {
        // Windows refuses to make the file while the job before is still taking it away (its name pending
        // deletion): the turn is being given back, so it is looked for again in a moment. A refusal that
        // lasts is the folder's own, and is said
        if (error.code === 'EPERM' && ++refused < EPERM_TRIES) {
          await sleep(POLL_MS)
          continue
        }
        if (error.code !== 'EEXIST') throw error
      }
      refused = 0
      const other = holder()
      if (!other || other.left) {
        // Left behind by a process that ended without giving it back
        if (other) say(`the turn's file, of ${other.what} (process ${other.pid}), ${other.left}: taken away`)
        if (takeAway(HELD)) kept = 0
        else if (++kept < EPERM_TRIES) await sleep(POLL_MS)
        else throw new Error(`${HELD} was left behind and cannot be taken away`)
        continue
      }
      if (!told) say(`waiting for ${other.what} (process ${other.pid}) to finish: one check or film at a time on this machine`)
      told = true
      await sleep(POLL_MS)
    }
  } finally {
    mine.drop()
  }
  let held = true
  const taken = Date.now()
  const release = () => {
    if (!held) return
    held = false
    process.off('exit', release)
    beatFor(HELD, false)
    fs.rmSync(HELD, { force: true })
    logTurn(what, alone ? 'alone' : 'turn', asked, taken)
  }
  process.on('exit', release)
  if (alone) {
    // The turn is held, so no job starts getting ready from here on; the ones that had started finish
    for (let others = gettingReady(say); others.length > 0; others = gettingReady(say)) {
      if (!told) say(`waiting for ${others.length === 1 ? `a job that is starting its browser (process ${others[0]})` : `${others.length} jobs that are starting their browsers`}: nothing starts beside a measurement`)
      told = true
      await sleep(POLL_MS)
    }
  }
  if (told) say(`the turn came after ${seconds(asked)} s`)
  return release
}

// Does what a job needs before its turn (`work`: a browser started, a page loaded) while others draw, but
// not while a measurement holds the turn, nor before a measurement that asked first. The job says it is getting
// ready before it looks who holds the turn, and a measurement looks for such jobs after it has taken the turn,
// so one of the two sees the other. Its ticket stands while it works, so a measurement that asks meanwhile
// waits for it, and its place is kept for the turn this process takes next. `draws` false is for a browser that never
// draws nor links: `lab.mjs hlsl` alone, which runs on this machine since Direct3D's compiler is Windows' own (docs/checks.md)
export async function getReady (work, say = text => console.error(text), { draws = true } = {}) {
  if (draws) mayDraw()
  const mine = path.join(READY, String(process.pid))
  const asked = Date.now()
  const queued = ticket('ready', 'a job getting ready', asked)
  let told = false
  let taken = 0
  const leave = () => {
    beatFor(mine, false)
    fs.rmSync(mine, { force: true })
  }
  try {
    for (;;) {
      const first = ahead(queued, say)
      if (first) {
        if (!told) say(`waiting for ${first.what} (process ${first.pid}), which asked first: nothing starts beside a measurement`)
        told = true
        await sleep(POLL_MS)
        continue
      }
      fs.mkdirSync(READY, { recursive: true })
      fs.writeFileSync(mine, BEATS)
      beatFor(mine, true)
      const other = holder()
      if (!other || other.left || !other.alone) break
      leave()
      if (!told) say(`waiting for ${other.what} (process ${other.pid}) to finish: nothing starts beside a measurement`)
      told = true
      await sleep(POLL_MS)
    }
    process.on('exit', leave)
    if (told) say(`the measurement ended after ${seconds(asked)} s`)
    place = asked
    taken = Date.now()
    return await work()
  } finally {
    process.off('exit', leave)
    leave()
    queued.drop()
    if (taken) logTurn('a job getting ready', 'ready', asked, taken)
  }
}

// The waits of the turns given back over the last `hours`, by kind: how many, their waits summed, the median
// and the longest, and how long they held the turn
function waits (hours) {
  const records = readLog(TURNS_LOG, Date.now() - hours * 3600 * 1000)
  const kinds = {}
  for (const record of records) {
    const kind = (kinds[record.kind] ??= { waits: [], held: 0, longest: null })
    const wait = (Date.parse(record.taken) - Date.parse(record.asked)) / 1000
    kind.waits.push(wait)
    kind.held += (Date.parse(record.given) - Date.parse(record.taken)) / 1000
    if (!kind.longest || wait > kind.longest.wait) kind.longest = { wait, what: record.what, asked: record.asked }
  }
  console.log(`${records.length} turns given back over the last ${hours} h (${path.join(LOGS, TURNS_LOG)})`)
  const minutes = s => `${(s / 60).toFixed(1)} min`
  for (const [kind, { waits: list, held, longest }] of Object.entries(kinds)) {
    const sorted = [...list].sort((a, b) => a - b)
    const summed = list.reduce((sum, wait) => sum + wait, 0)
    console.log(`${kind.padEnd(6)} ${String(list.length).padStart(5)} turns, waited ${minutes(summed)} in all, median ${sorted[Math.floor(sorted.length / 2)].toFixed(1)} s, ` +
      `longest ${minutes(longest.wait)} (${longest.what}, asked ${longest.asked}), held ${minutes(held)}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [word, flag, value] = process.argv.slice(2)
  const hours = flag === '--hours' ? Number(value) : 24
  if (word !== 'waits' || (flag && flag !== '--hours') || !(hours > 0)) {
    console.error('node scripts/turn.mjs waits [--hours 24]')
    process.exit(2)
  }
  waits(hours)
}
