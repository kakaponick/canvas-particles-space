// One job that draws in Chrome at a time on this machine. Several agents work here at once, and a film
// drawn or a build measured beside another measurement moves its numbers by more than the change under
// test does. So the measurements of bench.mjs and the drawing tools of the film server take turns: each
// holds a file in the temporary folder while it works, and the next waits for it.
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
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'

// The folder the turn is kept in: the temporary folder, another only for a test of this file (SPACE_TURN_DIR)
const DIR = process.env.SPACE_TURN_DIR ?? os.tmpdir()
const HELD = path.join(DIR, 'space-chrome-turn')
// A file for each job that is getting ready, named by its process
const READY = path.join(DIR, 'space-chrome-ready')
// A ticket for each waiter, named by when it asked and its process: `<ms>-<pid>-<kind>`
const QUEUE = path.join(DIR, 'space-chrome-queue')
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

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

function alive (pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // No right to signal it still means it is there
    return error.code === 'EPERM'
  }
}

// Who holds the turn: its process, what it does and whether it wants the machine alone, or null when the
// file was left by a process that is gone. bench.mjs of a checkout from before `alone` is known by its name
function holder () {
  try {
    const [pid, ...words] = fs.readFileSync(HELD, 'utf8').split(' ')
    const named = words.join(' ')
    const alone = named.startsWith(ALONE)
    const what = alone ? named.slice(ALONE.length) : named
    if (Number(pid) > 0) return alive(Number(pid)) ? { pid: Number(pid), what, alone: alone || what.startsWith('bench.mjs') } : null
    return Date.now() - fs.statSync(HELD).mtimeMs < NAMELESS_MS ? { pid: 0, what: 'a job that is starting', alone: false } : null
  } catch {
    return null
  }
}

// The processes that are getting ready now, this one left out; a file left by one that is gone is taken away
function gettingReady () {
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
    if (alive(pid)) others.push(pid)
    else fs.rmSync(path.join(READY, name), { force: true })
  }
  return others
}

// This process's place in the queue, kept from its getReady for the turn it takes next
let place = null

// A ticket in the queue, asked for at `at`, of a kind (alone, turn, ready), saying what its job does. Its name
// sorts by the moment, then by the process
function ticket (kind, what, at = Date.now()) {
  fs.mkdirSync(QUEUE, { recursive: true })
  const name = `${String(at).padStart(15, '0')}-${String(process.pid).padStart(8, '0')}-${kind}`
  const file = path.join(QUEUE, name)
  fs.writeFileSync(file, what)
  const drop = () => {
    process.off('exit', drop)
    fs.rmSync(file, { force: true })
  }
  process.on('exit', drop)
  return { name, kind, at, drop }
}

// The first ticket asked for before `mine` that it waits for, or null; tickets of processes that are gone are
// taken away
function ahead (mine) {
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
      fs.rmSync(path.join(QUEUE, name), { force: true })
      continue
    }
    if (!WAITS_FOR[mine.kind].includes(kind)) continue
    let what = 'a job'
    try {
      what = fs.readFileSync(path.join(QUEUE, name), 'utf8')
    } catch {
      continue
    }
    return { pid: Number(pid), what, kind }
  }
  return null
}

const seconds = since => ((Date.now() - since) / 1000).toFixed(1)

// Waits until no other job holds the turn and no earlier waiter is owed it, takes it and returns what gives it
// back. `say` is told once, when there is a wait, who is being waited for, and once more when the turn has
// come. `alone` is a measurement's turn: it also waits until no job is getting ready
export async function takeTurn (what, say = text => console.error(text), { alone = false } = {}) {
  const asked = Date.now()
  const mine = ticket(alone ? 'alone' : 'turn', what, place ?? asked)
  place = null
  let told = false
  let refused = 0
  try {
    for (;;) {
      const first = ahead(mine)
      if (first) {
        if (!told) say(`waiting for ${first.what} (process ${first.pid}), which asked for the turn first: one check or film at a time on this machine`)
        told = true
        await sleep(POLL_MS)
        continue
      }
      try {
        fs.writeFileSync(HELD, `${process.pid} ${alone ? ALONE : ''}${what}`, { flag: 'wx' })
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
      if (!other) {
        // Left behind by a process that ended without giving it back
        fs.rmSync(HELD, { force: true })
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
  const release = () => {
    if (!held) return
    held = false
    process.off('exit', release)
    fs.rmSync(HELD, { force: true })
  }
  process.on('exit', release)
  if (alone) {
    // The turn is held, so no job starts getting ready from here on; the ones that had started finish
    for (let others = gettingReady(); others.length > 0; others = gettingReady()) {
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
// waits for it, and its place is kept for the turn this process takes next
export async function getReady (work, say = text => console.error(text)) {
  const mine = path.join(READY, String(process.pid))
  const asked = Date.now()
  const queued = ticket('ready', 'a job getting ready', asked)
  let told = false
  const leave = () => fs.rmSync(mine, { force: true })
  try {
    for (;;) {
      const first = ahead(queued)
      if (first) {
        if (!told) say(`waiting for ${first.what} (process ${first.pid}), which asked first: nothing starts beside a measurement`)
        told = true
        await sleep(POLL_MS)
        continue
      }
      fs.mkdirSync(READY, { recursive: true })
      fs.writeFileSync(mine, '')
      const other = holder()
      if (!other?.alone) break
      leave()
      if (!told) say(`waiting for ${other.what} (process ${other.pid}) to finish: nothing starts beside a measurement`)
      told = true
      await sleep(POLL_MS)
    }
    process.on('exit', leave)
    if (told) say(`the measurement ended after ${seconds(asked)} s`)
    place = asked
    return await work()
  } finally {
    process.off('exit', leave)
    leave()
    queued.drop()
  }
}
