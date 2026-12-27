// A browser that stands on a pod between the stills and previews of space.mjs, so a call pays for its frames and not for
// a browser's start. The film server (space_mcp.mjs) finds it by `standing`, starting it where none stands; this file run
// as a program is the browser's keeper.
//
//   const page = await standing(way)        a studio (studio.mjs) whose browser is not this process's
//   if (await page.lend()) ...              the page is this call's alone, from the card's turn to `back`
//   page.back(true)                         false after an error: the browser then leaves, and the next call starts another
//
// - One stands for a state of the page, a way of drawing and this code (keyOf), so a checkout never draws another's page.
//   MOST stand at once; the one lent longest ago makes room.
// - A call that ends without giving the page back (its job was stopped, its process killed) ends the browser with it: a
//   drawing nobody waits for never runs beside the next.
// - It leaves by itself after IDLE_MS unlent, or once its page is gone from the disk. It is no command of the pod's, so it
//   keeps no pod up.
// - Its records stand in the pod's folder for what outlives a job (POD_KEPT, scripts/pod_run.sh), each with its keeper's log.
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import process from 'node:process'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { DIST, PAGE_READY_MS, localPrograms, openStudio, talkTo } from './studio.mjs'

const SELF = fileURLToPath(import.meta.url)
const HERE = path.dirname(SELF)
const FOLDER = path.join(process.env.POD_KEPT ?? '', 'browsers')
const MOST = 2
const IDLE_MS = 30 * 60e3
const LOOK_MS = 5000
// A browser starts in 20 s at most (studio.mjs)
const START_MS = PAGE_READY_MS + 30e3
const ANSWER_MS = 5000

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const readJson = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null } }
const alive = pid => { try { process.kill(pid, 0); return true } catch { return false } }
const recordAt = key => path.join(FOLDER, `${key}.json`)

// The state of what draws: the built page by its place and its index, which names every script by its content, this code, and
// the browser: a pod lays Electron some seconds after it takes commands, and one opened before that is Chrome
export function keyOf (way) {
  const index = path.join(DIST, 'index.html')
  const sum = crypto.createHash('sha256').update(JSON.stringify([DIST, fs.statSync(index).mtimeMs, way, process.env.CHROME_PATH ?? '', localPrograms()?.electron ?? '']))
  for (const file of [index, ...['studio.mjs', 'warm_browser.mjs', 'local_host.cjs'].map(name => path.join(HERE, name))]) sum.update(fs.readFileSync(file))
  return sum.digest('hex').slice(0, 16)
}

// ---- For a call ----

const post = (record, word, body) => fetch(`${record.origin}/__warm/${word}`, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(ANSWER_MS) })

async function makeRoom (key) {
  const others = fs.readdirSync(FOLDER).filter(name => name.endsWith('.json')).map(name => path.join(FOLDER, name))
    .map(file => ({ file, record: readJson(file), used: fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0 })).filter(({ record }) => record && alive(record.pid))
  // Those another call is starting this moment count too
  let left = others.length + fs.readdirSync(FOLDER).filter(name => name.endsWith('.starting') && name !== `${key}.starting`).length
  for (const { record } of others.sort((a, b) => a.used - b.used)) {
    if (left < MOST) return
    // One that is lent refuses
    if ((await post(record, 'leave').catch(() => null))?.ok) left--
  }
}

async function start (key, way) {
  await makeRoom(key)
  const log = fs.openSync(path.join(FOLDER, `${key}.log`), 'w')
  // What a job alone is told goes no further: the keeper outlives it
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !['POD_JOB', 'SPACE_WARM'].includes(name)))
  // A session of its own: a job is stopped by its process group
  const keeper = spawn(process.execPath, [SELF, key, way], { cwd: '/', env: { ...env, SPACE_DIST: DIST }, detached: true, stdio: ['ignore', log, log] })
  fs.closeSync(log)
  keeper.unref()
  let ended = false
  keeper.once('exit', () => { ended = true })
  for (const until = Date.now() + START_MS; Date.now() < until && !ended; await sleep(100)) {
    const record = readJson(recordAt(key))
    if (record?.pid === keeper.pid) return record
  }
  if (!ended) keeper.kill()
  throw new Error(`the browser that was to stand did not start: ${fs.readFileSync(path.join(FOLDER, `${key}.log`), 'utf8').trim().split('\n').at(-1)}`)
}

export async function standing (way, { closed } = {}) {
  const key = keyOf(way)
  fs.mkdirSync(FOLDER, { recursive: true })
  const lock = path.join(FOLDER, `${key}.starting`)
  let word = 'warm'
  for (const until = Date.now() + 2 * START_MS; Date.now() < until; await sleep(200)) {
    let record = readJson(recordAt(key))
    if (!record || !alive(record.pid)) {
      try {
        fs.writeFileSync(lock, String(process.pid), { flag: 'wx' })
      } catch {
        // Another call starts it, or was killed as it did
        const pid = Number(fs.readFileSync(lock, { encoding: 'utf8', flag: 'a+' }))
        if (pid > 0 && !alive(pid)) fs.rmSync(lock, { force: true })
        continue
      }
      try {
        word = 'cold'
        record = await start(key, way)
      } finally {
        fs.rmSync(lock, { force: true })
      }
    }
    try {
      const page = await attach(record, way, closed)
      if (process.env.POD_JOB) fs.writeFileSync(path.join(process.env.POD_JOB, 'browser'), word)
      return page
    } catch {
      // It was leaving as it was found
    }
  }
  throw new Error('no browser came to stand')
}

async function attach (record, way, closed) {
  let lent = null
  const { evaluate, leave } = await talkTo(record.talksAt, () => closed?.())
  return {
    way, origin: record.origin, evaluate, local: record.local, uploads: new Map(),
    hand: async (token, file) => { if (!(await post(record, 'hand', { token, file })).ok) throw new Error('the standing browser took no file') },
    take: token => post(record, 'take', { token }).catch(() => {}),
    // Held open while the page is this call's: its end, however it comes, tells the keeper
    lend: () => new Promise(resolve => {
      lent = http.get(`${record.origin}/__warm/lend`, response => { response.resume(); if (response.statusCode === 200) resolve(true); else { lent = null; resolve(false) } })
      lent.on('error', () => resolve(false))
    }),
    back: async well => {
      if (well) await post(record, 'back').catch(() => {})
      lent?.destroy()
      lent = null
    },
    close: async () => { lent?.destroy(); leave(); closed?.() }
  }
}

// ---- The keeper ----

async function keep (key, way) {
  const file = recordAt(key)
  let page = null
  let lent = null
  let idleSince = Date.now()
  let leaving = false
  const leave = async why => {
    if (leaving) return
    leaving = true
    console.log(`${new Date().toISOString()} leaves: ${why}`)
    if (readJson(file)?.pid === process.pid) fs.rmSync(file, { force: true })
    await page?.close()
    process.exit(0)
  }
  const hear = request => new Promise(resolve => { let text = ''; request.on('data', part => { text += part }); request.on('end', () => resolve(text ? JSON.parse(text) : {})) })
  const also = (area, word, request, response) => {
    if (area !== '__warm') return false
    const answer = code => response.writeHead(code).end()
    if (word === 'lend') {
      if (lent || leaving) { answer(409); return true }
      lent = response
      response.writeHead(200)
      response.write('\n')
      response.on('close', () => { if (lent === response) void leave('a call ended without giving the page back') })
    } else if (word === 'back') {
      const was = lent
      lent = null
      idleSince = Date.now()
      try { fs.utimesSync(file, new Date(), new Date()) } catch {}
      answer(200)
      was?.end()
    } else if (word === 'leave') {
      answer(lent ? 409 : 200)
      if (!lent) void leave('it made room')
    } else if (word === 'hand' || word === 'take') {
      void hear(request).then(({ token, file: handed }) => { if (word === 'hand') page.hand(token, handed); else page.take(token); answer(200) })
    } else answer(404)
    return true
  }
  page = await openStudio(way, { also, closed: () => void leave('its browser closed') })
  fs.writeFileSync(`${file}.${process.pid}`, JSON.stringify({ pid: process.pid, origin: page.origin, talksAt: page.talksAt, local: page.local, way, dist: DIST }))
  fs.renameSync(`${file}.${process.pid}`, file)
  console.log(`${new Date().toISOString()} stands on ${DIST}`)
  setInterval(() => {
    if (lent) return
    if (Date.now() - idleSince > IDLE_MS) void leave('nobody asked for it')
    else if (!fs.existsSync(path.join(DIST, 'index.html'))) void leave('its page is gone')
  }, LOOK_MS)
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => void leave(signal))
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  keep(process.argv[2], process.argv[3] ?? '').catch(error => { console.error(error.message); process.exit(1) })
}
