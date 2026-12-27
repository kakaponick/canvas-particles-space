#!/usr/bin/env node
// Runs a step of a computation on a pod once per state of what it reads: put it before each command of a chain, and a
// chain sent again runs only from the step whose code, picture or parameter changed.
//
//   node scripts/kept.mjs -- python3 films/pictures/earth_pieces.py nile ground
//   node scripts/kept.mjs --fresh -- <command>      runs it whatever is kept, and keeps what it made
//
// Nothing is declared. The command runs under strace, which tells every file it read, looked for and wrote; those it
// read are kept as their bytes' hashes, those it wrote whole, with what it printed. Sent again with the same words and
// the same environment while each file it read holds the same bytes, and each it looked for in vain is still not there,
// it does not run: what it wrote is laid in its place and what it printed is printed. A line beginning `kept:` says
// which it was, and, of one that runs again, what changed.
//
// - A parameter goes as a word of the step it is for: one exported to the whole chain is new to every step.
// - One command is one step: a script that makes three maps in one call runs whole for an edit to any. Call it once a
//   map, and put code that changes apart into files of its own.
// - A step that failed is not kept. One that updates a file it read is kept from its second run on, when the file is
//   known to be read before it starts; it says so.
// - A new file in a folder the step reads whole is a change; in the folder of its own code, only one of a kind it opened
//   there. Keep the maps a step gathers by a pattern out of the folder of the scripts.
// - Not seen: the clock, a random seed drawn anew, the network (a step that fetches is taken from its first fetch: --fresh),
//   and the system's own files (OF_THE_SYSTEM), a Python package among them.
// - The picture commands of space.mjs stand beside kept.mjs in a chain, never inside it: they keep their own stills.
// - Steps with nothing between them go side by side in the shell: `(a) & (b) & wait`.
//
// What is kept stands in the pod's folder for that (POD_KEPT, pod_run.sh), shared by every checkout there: a path inside
// the checkout is told from its root. Past LIMIT the bytes used longest ago go. Where strace may not run, the command
// runs plainly every time.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { spawn, spawnSync } from 'node:child_process'

const ROOT = fs.realpathSync(process.cwd())
const STORE = path.join(process.env.POD_KEPT ?? path.join(os.tmpdir(), 'space-kept'), 'steps')
const BLOBS = path.join(STORE, 'bytes')
const LIMIT = 10e9
// A step's runs in other states of what it reads, the newest
const RUNS = 20
// Bytes used this lately are not taken away: another step may be laying them out
const IN_USE_MS = 10 * 60e3
const FREE_LEFT = 6e9
const SAID_LIMIT = 10e6
const OF_THE_SYSTEM = /^\/(proc|sys|dev|usr|lib\w*|etc|bin|sbin|opt|run|var|snap)(\/|$)|\/(node_modules|__pycache__|\.git|\.cache|\.config)(\/|$)/
// What a pod gives each job its own of, or what says nothing of the step
const NOT_THE_STEPS = /^(PWD|OLDPWD|SHLVL|_|TERM|LS_COLORS|MAIL|LOGNAME|HOSTNAME|PUBLIC_KEY|GOMAXPROCS|OMP_NUM_THREADS|NUMBA_NUM_THREADS|LD_LIBRARY_PATH|(POD|SSH|RUNPOD|XDG|DBUS)_\w+|\w+_B64|SPACE_(STREAM|BASE|CPUS|HERE|TRACED))$/

const say = text => console.error(`kept: ${text}`)
const told = file => file === ROOT ? '.' : file.startsWith(`${ROOT}/`) ? `./${file.slice(ROOT.length + 1)}` : file
const placeOf = name => name.startsWith('.') ? path.join(ROOT, name) : name
const statOf = file => { try { return fs.statSync(file) } catch { return null } }

const hashes = new Map()
function hashOf (file) {
  if (hashes.has(file)) return hashes.get(file)
  let hash = null
  try {
    const sum = crypto.createHash('sha256')
    const part = Buffer.allocUnsafe(4 << 20)
    const from = fs.openSync(file, 'r')
    try {
      for (let read; (read = fs.readSync(from, part)) > 0;) sum.update(part.subarray(0, read))
    } finally {
      fs.closeSync(from)
    }
    hash = sum.digest('hex')
  } catch {
    // Not there, or no file
  }
  hashes.set(file, hash)
  return hash
}
// A folder's names but those the step made. One it took code from is listed by every import, so there only names of the
// `kinds` it opened there count: a new script, or another step's map, beside the step's code changes nothing of it
function namesOf (folder, made, kinds) {
  try {
    return crypto.createHash('sha256').update(fs.readdirSync(folder).filter(name => name !== '__pycache__' && (!kinds || kinds.includes(path.extname(name))) && !made.has(told(path.join(folder, name)))).sort().join('\n')).digest('hex')
  } catch {
    return null
  }
}

// ---- What the command did, by strace ----

const CALLS = 'trace=%file,%process,fchdir,ftruncate'
const unescaped = text => {
  const bytes = []
  for (let at = 0; at < text.length; at++) {
    if (text[at] !== '\\') { bytes.push(...Buffer.from(text[at])); continue }
    const octal = /^[0-7]{1,3}/.exec(text.slice(at + 1, at + 4))
    if (octal) { bytes.push(parseInt(octal[0], 8)); at += octal[0].length; continue }
    at++
    bytes.push({ n: 10, t: 9, r: 13, v: 11, f: 12 }[text[at]] ?? text.charCodeAt(at))
  }
  return Buffer.from(bytes).toString('utf8')
}

// Every call of every process, in the order they were made; a process's folder comes from the one that started it
function readTrace (prefix) {
  const dir = path.dirname(prefix)
  const calls = []
  for (const name of fs.readdirSync(dir)) {
    const pid = Number(name.slice(path.basename(prefix).length + 1))
    if (!pid) continue
    for (const line of fs.readFileSync(path.join(dir, name), 'latin1').split('\n')) {
      const [, at, call, words, code, rest] = /^(\d+\.\d+) (\w+)\((.*)\)\s+= (-?\d+|\?)(.*)$/.exec(line) ?? []
      if (at) calls.push({ at: Number(at), pid, call, words, code: Number(code), rest })
    }
  }
  return calls.sort((a, b) => a.at - b.at)
}

// The paths a call names, each with the folder it is told from: `7</tmp/x>, "a"`, `AT_FDCWD</w>, "a"`, or `"a"` alone
const NAMED = /(?:(?:AT_FDCWD|\d+)<((?:[^>\\]|\\.)*)>, )?"((?:[^"\\]|\\.)*)"/g

function readsAndWrites (calls) {
  const cwd = new Map()
  // By path: what it met first and what it did since
  const seen = new Map()
  const of = file => { let one = seen.get(file); if (!one) seen.set(file, one = { first: null, read: false, wrote: false, gone: false, absent: false, folder: false, part: false }); return one }
  const met = (file, what) => { const one = of(file); one.first ??= what; return one }
  const write = (file, whole) => { const one = met(file, 'write'); if (!whole && !one.wrote && !one.absent) one.part = true; one.wrote = true; one.gone = false }
  const made = new Set()
  // Folders it made sure of, there already
  const sure = new Set()
  for (const { pid, call, words, code, rest } of calls) {
    const here = cwd.get(pid) ?? ROOT
    if (/^(clone3?|v?fork)$/.test(call)) { if (code > 0) cwd.set(code, here); continue }
    const names = call === 'execve' ? [...words.matchAll(NAMED)].slice(0, 1) : [...words.matchAll(NAMED)]
    const paths = names.map(([, from, name]) => name === '' ? null : path.resolve(from === undefined ? here : unescaped(from), unescaped(name)))
    if (call === 'chdir') { if (code === 0) cwd.set(pid, paths[0]); continue }
    if (call === 'fchdir') { const to = /^\d+<(.*)>$/.exec(words)?.[1]; if (code === 0 && to) cwd.set(pid, unescaped(to)); continue }
    if (call === 'ftruncate') { const to = /^\d+<(.*)>, /.exec(words)?.[1]; if (code === 0 && to?.startsWith('/')) write(unescaped(to), false); continue }
    if (!paths[0]) continue
    const [file, second] = paths
    if (/^(open|openat|openat2|creat)$/.test(call)) {
      if (code < 0) { if (/ENOENT|ENOTDIR/.test(rest)) met(file, 'absent').absent = true; continue }
      // Told by the file it came to, past every link
      const real = unescaped(/^<(.*?)>/.exec(rest)?.[1] ?? '')
      const at = real.startsWith('/') && !real.endsWith(' (deleted)') ? real : file
      if (/O_TMPFILE/.test(words)) continue
      if (/O_DIRECTORY/.test(words)) { met(at, 'read').folder = true; continue }
      if (call === 'creat' || /O_WRONLY|O_RDWR/.test(words)) write(at, call === 'creat' || /O_TRUNC|O_EXCL/.test(words))
      else met(at, 'read').read = true
    } else if (/^(rename|renameat|renameat2)$/.test(call)) {
      if (code !== 0) continue
      met(file, 'gone').gone = true
      write(second, true)
    } else if (/^(link|linkat|symlink|symlinkat)$/.test(call)) {
      if (code === 0) write(second ?? file, true)
    } else if (/^(unlink|unlinkat|rmdir)$/.test(call)) {
      if (code === 0) met(file, 'gone').gone = true
    } else if (/^mkdir(at)?$/.test(call)) {
      if (code === 0) { made.add(file); met(file, 'write') } else if (/EEXIST/.test(rest)) { sure.add(file); met(file, 'seen') }
    } else if (call === 'truncate') {
      if (code === 0) write(file, false)
    } else if (call === 'execve') {
      if (code === 0) met(file, 'read').read = true
    } else if (/stat|access|readlink/.test(call)) {
      if (code < 0) { if (/ENOENT|ENOTDIR/.test(rest)) met(file, 'absent').absent = true } else met(file, 'seen')
    }
  }
  return { seen, made, sure }
}

// ---- What is kept ----

const blobOf = hash => path.join(BLOBS, hash.slice(0, 2), hash)
function keepBytes (file, hash) {
  const blob = blobOf(hash)
  if (fs.existsSync(blob)) return fs.utimesSync(blob, new Date(), new Date())
  fs.mkdirSync(path.dirname(blob), { recursive: true })
  const fresh = `${blob}.${process.pid}`
  fs.copyFileSync(file, fresh, fs.constants.COPYFILE_FICLONE)
  fs.utimesSync(fresh, new Date(), new Date())
  fs.renameSync(fresh, blob)
}
function makeRoom () {
  const all = fs.readdirSync(BLOBS, { recursive: true, withFileTypes: true }).filter(one => one.isFile()).map(one => { const file = path.join(one.parentPath, one.name); return { file, stat: statOf(file) } }).filter(one => one.stat)
  let sum = all.reduce((total, one) => total + one.stat.size, 0)
  for (const { file, stat } of all.sort((a, b) => a.stat.mtimeMs - b.stat.mtimeMs)) {
    if (sum <= LIMIT || Date.now() - stat.mtimeMs < IN_USE_MS) return
    fs.rmSync(file, { force: true })
    sum -= stat.size
  }
}

// What of a kept run's reading is not as it was, in words; an empty list where all of it is
function changesOf (run) {
  const made = new Map(run.wrote.map(one => [one.file, one.hash]))
  const changed = []
  for (const { file, hash } of run.read) {
    const now = hashOf(placeOf(file))
    if (now !== hash) changed.push(`${file} ${now === null ? 'is gone' : 'changed'}`)
  }
  for (const { file, names, kinds } of run.folders) if (namesOf(placeOf(file), new Set(made.keys()), kinds) !== names) changed.push(`${file} holds other files`)
  for (const file of run.there) if (!fs.existsSync(placeOf(file))) changed.push(`${file} is gone`)
  // What it looked for in vain and then made itself stands there now, as it left it
  for (const file of run.absent) if (fs.existsSync(placeOf(file)) && !run.folderMade.includes(file) && !(made.has(file) && hashOf(placeOf(file)) === made.get(file))) changed.push(`${file} is there now`)
  return changed
}

function layOut (run) {
  const now = new Date()
  for (const folder of run.folderMade) fs.mkdirSync(placeOf(folder), { recursive: true })
  for (const { file, hash, mode } of run.wrote) {
    const place = placeOf(file)
    if (hashOf(place) !== hash) {
      fs.mkdirSync(path.dirname(place), { recursive: true })
      const fresh = `${place}.kept-${process.pid}`
      fs.copyFileSync(blobOf(hash), fresh, fs.constants.COPYFILE_FICLONE)
      fs.chmodSync(fresh, mode)
      fs.renameSync(fresh, place)
    }
    // The pod brings home what is newer than the job's start
    fs.utimesSync(place, now, now)
    fs.utimesSync(blobOf(hash), now, now)
  }
  for (const file of run.gone) fs.rmSync(placeOf(file), { recursive: true, force: true })
}

// A run's record, or why there is none
function recordOf ({ seen, made, sure }, began, before) {
  const run = { read: [], folders: [], there: [], absent: [], wrote: [], gone: [], folderMade: [] }
  const learnt = []
  const files = [...seen].filter(([file]) => !OF_THE_SYSTEM.test(file) && !file.startsWith(STORE) && file !== '/' && !/[^\x20-\x7e\u00a0-\uffff]/.test(file))
  const codeFrom = new Set(files.filter(([file, one]) => one.read && file.endsWith('.py')).map(([file]) => path.dirname(file)))
  const outputs = []
  for (const [file, one] of files) {
    let link = null
    try { link = fs.lstatSync(file) } catch {}
    const stat = link && statOf(file)
    if (one.absent) run.absent.push(told(file))
    const wrote = one.wrote && stat && (stat.isDirectory() || stat.mtimeMs >= began || stat.ctimeMs >= began)
    if (one.wrote && stat && !wrote) one.read = true
    if (wrote) {
      if (link.isSymbolicLink()) return { why: `it makes a link, ${told(file)}` }
      const intoIt = one.first === 'read' || (one.part && stat.birthtimeMs < began)
      if (intoIt && !stat.isDirectory()) {
        if (!before.has(file)) learnt.push(file)
        else run.read.push({ file: told(file), hash: before.get(file) })
      }
      if (stat.isDirectory()) outputs.push(...fs.readdirSync(file, { recursive: true, withFileTypes: true }).filter(each => each.isFile()).map(each => path.join(each.parentPath, each.name)))
      else if (stat.isFile()) outputs.push(file)
      continue
    }
    if (one.gone && !link) {
      if (one.first === 'read') { if (before.get(file)) run.read.push({ file: told(file), hash: before.get(file) }); else learnt.push(file) }
      if (one.first !== 'write' && !one.absent) run.gone.push(told(file))
      continue
    }
    if (!stat) { if (one.read) return { why: `${told(file)}, which it read, was taken away meanwhile` }; continue }
    if (one.folder || (one.read && stat.isDirectory())) continue
    if (one.read) {
      if (!stat.isFile()) continue
      if (stat.mtimeMs >= began) return { why: `${told(file)}, which it read, was written meanwhile by another` }
      run.read.push({ file: told(file), hash: hashOf(file) })
    } else if (stat.isFile()) {
      // Looked at and not opened counts as read: Python looks at a module and reads its compiled copy
      if (one.first !== 'write') run.read.push({ file: told(file), hash: hashOf(file) })
    } else if (one.first === 'seen' && !made.has(file) && !sure.has(file)) run.there.push(told(file))
  }
  if (learnt.length > 0) return { learnt }
  for (const file of new Set(outputs)) {
    const stat = fs.statSync(file)
    run.wrote.push({ file: told(file), hash: hashOf(file), mode: stat.mode & 0o777, size: stat.size })
  }
  run.folderMade = [...made, ...sure].filter(folder => !OF_THE_SYSTEM.test(folder) && statOf(folder)?.isDirectory()).map(told)
  const own = new Set([...run.wrote.map(one => one.file), ...run.folderMade])
  for (const [file, one] of files) {
    if (!one.folder || made.has(file) || !statOf(file)?.isDirectory()) continue
    const kinds = codeFrom.has(file) ? [...new Set(files.filter(([each, { read }]) => read && path.dirname(each) === file && !each.endsWith('.py')).map(([each]) => path.extname(each)))] : null
    run.folders.push({ file: told(file), kinds, names: namesOf(file, own, kinds) })
  }
  return { run }
}

// ---- The step ----

const run = (program, words, env, hear) => new Promise(resolve => {
  const child = spawn(program, words, { stdio: ['inherit', 'pipe', 'pipe'], env })
  for (const [from, to] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) from.on('data', part => { to.write(part); hear?.(part) })
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal))
  child.once('error', error => { console.error(error.message); resolve(127) })
  child.once('close', (code, signal) => resolve(code ?? 128 + (os.constants.signals[signal] ?? 0)))
})
const mb = bytes => bytes < 1e6 ? `${Math.ceil(bytes / 1e3)} kB` : `${(bytes / 1e6).toFixed(0)} MB`
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

async function step (command, fresh) {
  const env = Object.entries(process.env).filter(([name]) => !NOT_THE_STEPS.test(name)).sort(([a], [b]) => a < b ? -1 : 1)
  const at = path.join(STORE, 'runs', crypto.createHash('sha256').update(JSON.stringify([command, env])).digest('hex').slice(0, 32))
  const files = (() => { try { return fs.readdirSync(at).filter(name => /^\d+\.json$/.test(name)).sort().reverse() } catch { return [] } })()
  let nearest = null
  for (const name of fresh ? [] : files) {
    let kept
    try { kept = JSON.parse(fs.readFileSync(path.join(at, name), 'utf8')) } catch { continue }
    const changed = changesOf(kept)
    if (changed.length > 0) { if (!nearest || changed.length < nearest.length) nearest = changed; continue }
    if (kept.wrote.some(one => !fs.existsSync(blobOf(one.hash)))) { nearest ??= ['the bytes it wrote went to make room']; continue }
    layOut(kept)
    process.stdout.write(Buffer.from(kept.said, 'base64'))
    say(`taken from its run of ${new Date(Number(name.slice(0, -5))).toISOString().slice(0, 16).replace('T', ' ')} UTC, ${kept.seconds.toFixed(1)} s spared, ${count(kept.wrote.length, 'file')} laid out: ${command.join(' ').slice(0, 120)}`)
    return 0
  }
  if (nearest) say(`runs again, since ${nearest.slice(0, 3).join(', ')}${nearest.length > 3 ? ` and ${nearest.length - 3} more` : ''}`)

  const strace = spawnSync('strace', ['-f', '--seccomp-bpf', '-o', '/dev/null', 'true'], { encoding: 'utf8' })
  if (strace.status !== 0) {
    say(`strace may not run here (${strace.error?.code ?? strace.stderr.trim().split('\n')[0]}), so the step runs plainly and nothing of it is kept`)
    return await run(command[0], command.slice(1), { ...process.env, SPACE_TRACED: '1' })
  }
  // What an earlier run was seen to read and then write is read before this one
  const learntFile = path.join(at, 'updates.json')
  const learnt = (() => { try { return JSON.parse(fs.readFileSync(learntFile, 'utf8')) } catch { return [] } })()
  const before = new Map(learnt.map(file => [placeOf(file), hashOf(placeOf(file))]))
  hashes.clear()
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-trace-'))
  const said = []
  let length = 0
  try {
    const began = Date.now()
    const code = await run('strace', ['-ff', '-qq', '--seccomp-bpf', '-y', '-ttt', '-s', '4096', '-e', CALLS, '-e', 'signal=none', '-o', path.join(folder, 't'), '--', ...command], { ...process.env, SPACE_TRACED: '1' }, part => { length += part.length; if (length <= SAID_LIMIT) said.push(part) })
    const seconds = (Date.now() - began) / 1000
    if (code !== 0) { say(`ended with ${code} after ${seconds.toFixed(1)} s, so nothing of it is kept`); return code }
    // A file's clock may stand a moment behind this one
    const { run: made, learnt: updates, why } = recordOf(readsAndWrites(readTrace(path.join(folder, 't'))), began - 20, before)
    fs.mkdirSync(at, { recursive: true })
    if (updates) {
      fs.writeFileSync(learntFile, JSON.stringify([...new Set([...learnt, ...updates.map(told)])]))
      say(`${seconds.toFixed(1)} s, not kept this time: it updates ${updates.slice(0, 3).map(told).join(', ')}${updates.length > 3 ? ` and ${updates.length - 3} more` : ''}, whose bytes before it were not read; from its next run on it is`)
      return 0
    }
    const size = made?.wrote.reduce((sum, one) => sum + one.size, 0)
    const free = made && (() => { fs.mkdirSync(BLOBS, { recursive: true }); const disk = fs.statfsSync(BLOBS); return disk.bavail * disk.bsize })()
    const no = why ?? (length > SAID_LIMIT ? 'it printed too much' : size > LIMIT / 2 ? `it wrote ${mb(size)}` : free - size < FREE_LEFT ? `the disk has ${mb(free)} left` : null)
    if (no) { say(`${seconds.toFixed(1)} s, not kept: ${no}`); return 0 }
    for (const one of made.wrote) keepBytes(placeOf(one.file), one.hash)
    fs.writeFileSync(path.join(at, `${Date.now()}.json`), JSON.stringify({ command, seconds, said: Buffer.concat(said).toString('base64'), ...made }))
    for (const old of files.slice(RUNS - 1)) fs.rmSync(path.join(at, old), { force: true })
    makeRoom()
    say(`ran, ${seconds.toFixed(1)} s, and is kept: it read ${count(made.read.length, 'file')} and wrote ${made.wrote.length}, ${mb(size)}`)
    return 0
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
}

const words = process.argv.slice(2)
const cut = words.indexOf('--')
const options = cut < 0 ? words : words.slice(0, cut)
const command = cut < 0 ? [] : words.slice(cut + 1)
if (command.length === 0 || options.some(word => word !== '--fresh')) {
  console.error('node scripts/kept.mjs [--fresh] -- <command...>')
  process.exit(2)
}
if (process.platform !== 'linux') {
  console.error('kept.mjs runs a step on a pod, inside the command sent there: node scripts/pod.mjs run --pod <pod> --bare -- bash scratch/<chain>.sh')
  process.exit(2)
}
if (process.env.SPACE_TRACED) {
  console.error('kept.mjs stands inside another step of kept.mjs: keep the inner steps alone')
  process.exit(2)
}
process.exitCode = await step(command, options.includes('--fresh'))
