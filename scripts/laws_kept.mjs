// The laws' kept runs (scripts/laws.mjs): a law whose inputs are those of a run that held it is printed from that run,
// marked kept, and not run again; and the long work of a law that does run is kept by its numbers.
//
// A law's key is its subject's, shared by every law of the subject:
// - the subject's file and every script it imports, followed file to file (helpers: stand_in.mjs, step_model.mjs, the
//   mirrors' reader of GLSL, ...), comments left out.
// - the scene code those reach: of each bundle module they name (`m.<module>`, any `.<name>` of MODULES) the exports
//   they name and all those read, as esbuild writes them out tree-shaken (reachedCode), so a constant added to
//   units.ts, a knob's hint or an uncalled function moves no key. A module handed on whole, or read by a computed name,
//   is taken whole (exportsNamed); a script reaching the bundle so (`m[...]`, `{ ... } = m`, `Object.keys(m)`) takes
//   every module.
// - what the runner adds to every law: the code of scripts/laws.mjs (less its lists of subjects and modules) and of
//   this file, esbuild's and Node's versions, the platform. A package's code is in what is reached.
// - each file the laws' processes read through fs while the subject's laws were entered and run (readFileSync,
//   readdirSync, existsSync, statSync: the remnant's and the ringing's checks, the card's page of the mirrors): its
//   bytes, a folder's names, or that nothing is there. A file a subject's own code read keys that subject; one read by
//   a script another subject imports too, or by a helper, keys every subject, since another subject's law may take what
//   it read from that script's cache.
// A law's own text is not told from its subject's: a law added to birth.mjs reruns every law of birth.mjs. So a subject
// whose laws take minutes and never make the scene stands in a file that does not import stand_in.mjs (echo_first.mjs),
// and most changes leave it kept.
//
// Kept: a law that held, waits or holds now, never a broken one; a law over cases once every case ended so. The kept
// runs stand outside the repository, a file a law in the temporary folder's KEPT, the newest of each law; those no run
// has read for KEPT_DAYS go.
//
// A law that waits (`waiting`) judges nothing: its last run is kept a second time, by its subject's own text alone
// (waitFile), and a landing prints it from there, told by its day, until that text is edited (laws.mjs --waits-kept).
//
// keptWork: the scene is in the key of nearly every law and most changes move it, but a newborn's past, most of a run,
// is the step's model run on the numbers the scene hands it. So the model keeps a long run of its records by its own
// code and every number it is handed: the law runs, its scene made and its numbers read anew, and a past already run on
// those numbers is read, not run.
import { Buffer } from 'node:buffer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { syncBuiltinESMExports } from 'node:module'
import { fileURLToPath } from 'node:url'

export const KEPT = path.join(fs.realpathSync.native(os.tmpdir()), 'space-law-kept')
const KEPT_DAYS = 14
// How often the folder is looked through for them: it holds a file a law a change, tens of thousands
const SWEEP_MS = 24 * 3600 * 1000

const sha = text => crypto.createHash('sha256').update(text).digest('hex')
// A file's bytes, a text's with its lines ended by \n: a checkout ends them \r\n (core.autocrlf), an edit by a
// script may end them \n, and neither moves what a script, a module or a table of JSON says
const TEXTS = /\.(mjs|js|ts|tsx|json)$/
const bytesOf = file => {
  const bytes = fs.readFileSync(file)
  return TEXTS.test(file) ? bytes.toString('utf8').replaceAll('\r\n', '\n') : bytes
}
const readOr = file => {
  try {
    return bytesOf(file)
  } catch {
    return null
  }
}

// What a path holds now, as a word for the key: a file's hash, a folder's names, or that nothing is there
export function heldAt (file) {
  let stat
  try {
    stat = fs.statSync(file)
  } catch {
    return 'missing'
  }
  if (stat.isDirectory()) return `folder ${sha(fs.readdirSync(file).sort().join('\n'))}`
  return `file ${sha(bytesOf(file))}`
}

// Records the files read through fs while `on`, a line of `read` each: the path, the script whose code asked (null:
// Node's own, or a frame it cannot name) and the subject being entered or run (`subject`). Node's loader reads imported
// scripts through fs too; those are left out, the subjects' scripts keying them (scriptsOf)
export function recordReads () {
  const read = new Set()
  const state = { on: false, subject: -1, read }
  const watch = name => {
    const was = fs[name]
    fs[name] = function (file, ...rest) {
      if (state.on && (typeof file === 'string' || file instanceof URL)) {
        const caller = new Error().stack.split('\n')[2] ?? ''
        if (!caller.includes('node:internal/modules/')) {
          const asked = /(file:\/\/\/[^\s()]+?):\d+:\d+\)?$/.exec(caller)
          read.add(JSON.stringify([path.resolve(file instanceof URL ? fileURLToPath(file) : file), asked ? fileURLToPath(asked[1]) : null, state.subject]))
        }
      }
      return was.call(this, file, ...rest)
    }
  }
  for (const name of ['readFileSync', 'readdirSync', 'existsSync', 'statSync']) watch(name)
  syncBuiltinESMExports()
  return state
}

// The scripts a subject's file imports, it among them, followed from file to file: their paths
const IMPORTED = /(?:^|[\s;])(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|(?:^|[\s;])import\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/g
export function scriptsOf (file) {
  const seen = new Set()
  const walk = at => {
    if (seen.has(at)) return
    seen.add(at)
    const text = fs.readFileSync(at, 'utf8')
    for (const match of text.matchAll(IMPORTED)) {
      const named = match[1] ?? match[2] ?? match[3]
      if (named.startsWith('.')) walk(path.resolve(path.dirname(at), named))
    }
  }
  walk(file)
  return [...seen].sort()
}

// A script that reaches the bundle by a name it does not write out
const WALKS = [/\bm\s*\[/, /\{[^{}]*\}\s*=\s*m\b(?!\.)/, /Object\.\w+\(\s*m\s*\)/, /\bin\s+m\b/]

// The bundle's modules the scripts name, each with the exports of it they name: a Map of a module's name to its
// exports'. `exportsOf` gives every module's
export function exportsNamed (scripts, exportsOf) {
  const texts = scripts.map(file => codeOf(fs.readFileSync(file)))
  const all = [...exportsOf.keys()]
  if (texts.some(text => WALKS.some(walks => walks.test(text)))) return new Map(exportsOf)
  const words = new Set(texts.flatMap(text => text.match(/[A-Za-z_$][\w$]*/g) ?? []))
  const named = new Map()
  for (const name of all) {
    if (!texts.some(text => new RegExp(`\\.${name}\\b`).test(text))) continue
    const whole = texts.some(text => handedWhole(text, name))
    named.set(name, whole ? exportsOf.get(name) : exportsOf.get(name).filter(one => words.has(one)))
  }
  return named
}

// Whether a script hands the module `name` on, or reads it by a name it does not write out: `m.units` taken apart
// (`{ ... } = m.units`), read by an export's name or given a name of its own that is only read so is not
function handedWhole (text, name) {
  for (const { index, 0: said } of text.matchAll(new RegExp(`\\bm\\.${name}\\b`, 'g'))) {
    const after = text.slice(index + said.length)
    if (/^\s*\.\s*[A-Za-z_$]/.test(after)) continue
    const before = text.slice(0, index)
    if (/\}\s*=\s*$/.test(before)) continue
    const alias = /\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*$/.exec(before)?.[1]
    if (!alias) return true
    const uses = [...text.matchAll(new RegExp(`(?<![\\w$.])${alias.replaceAll('$', '\\$')}\\b(?!\\s*\\.\\s*[A-Za-z_$])`, 'g'))]
    // (its own declaration, and one of the same name elsewhere in the file)
    if (uses.some(use => !/\b(?:const|let)\s+$/.test(text.slice(0, use.index)) && !/\}\s*=\s*$/.test(text.slice(0, use.index)))) return true
  }
  return false
}

// The code those exports reach, as esbuild writes it out: `fileOf` gives a module's file from the tree's root
async function reachedCode (root, named, fileOf, esbuild) {
  const contents = [...named].filter(([, names]) => names.length > 0)
    .map(([module, names]) => `export { ${names.map(name => `${name} as ${module}$${name}`).join(', ')} } from './${fileOf(module)}'`).join('\n')
  if (contents === '') return ''
  const { outputFiles } = await esbuild.build({
    stdin: { contents, resolveDir: root, loader: 'ts' }, absWorkingDir: root,
    bundle: true, format: 'esm', platform: 'node', write: false, minifyWhitespace: true, legalComments: 'none', logLevel: 'silent'
  })
  return outputFiles[0].text
}

// A script's code, its lines of comment left out: a word about a law moves none of its numbers
const codeOf = text => text.toString().split(/\r?\n/).filter(line => !line.trim().startsWith('//')).join('\n')

// The runner's own code, its lists of subjects and modules left out: a subject's modules are in its key by name
const runnerCode = text => codeOf(text).replace(/const (?:SUBJECTS|MODULES) = \[[^\]]*\]/g, '')

// The key of every subject (`subjects`, the path of each one's file) and of each script whose work is kept
// (`workers`, name to path), from the tree at `root`; `modules` the bundle's (each its name, its file from `root` and
// its exports), `runner` the scripts that run the laws. Hands back a hash a subject, each subject's scripts, and for
// each worker its hash and the words of its code (keptWork)
export async function subjectKeys (root, subjects, workers, modules, runner, esbuild) {
  const machine = [`node ${process.version} ${process.platform} ${process.arch}`, `esbuild ${esbuild.version}`]
  const common = [...machine, ...runner.map(file => `${path.basename(file)} ${sha(runnerCode(fs.readFileSync(file)))}`)]
  const exportsOf = new Map(modules.map(module => [module.name, module.exports]))
  const files = new Map(modules.map(module => [module.name, module.file]))
  const slashed = file => path.relative(root, file).replaceAll(path.sep, '/')
  const codeAt = file => (/\.m?js$/.test(file) ? codeOf(fs.readFileSync(file)) : readOr(file) ?? 'missing')
  const keyOf = async (file, about) => {
    const scripts = scriptsOf(file)
    const reached = await reachedCode(root, exportsNamed(scripts, exportsOf), name => files.get(name), esbuild)
    return { scripts, reached, key: sha([...about, ...scripts.map(at => `${slashed(at)} ${sha(codeAt(at))}`), sha(reached)].join('\n')) }
  }
  const told = await Promise.all(subjects.map(file => keyOf(file, common)))
  const work = {}
  await Promise.all(Object.entries(workers).map(async ([name, file]) => {
    const { scripts, reached, key } = await keyOf(file, machine)
    work[name] = { key, words: [...new Set([reached, ...scripts.map(codeAt)].flatMap(text => text.match(/[A-Za-z_$][\w$]*/g) ?? []))] }
  }))
  return { keys: told.map(one => one.key), scripts: told.map(one => one.scripts), work }
}

// The files that key each subject, from the lines recordReads wrote: those its own file asked for while it was
// entered or its laws ran, where no other subject imports that file, and every other file read
export function readsOf (lines, subjects, scripts) {
  const own = subjects.map((file, at) => scripts.every((among, other) => other === at || !among.includes(file)) ? path.resolve(file).toLowerCase() : null)
  const every = new Set()
  const of = subjects.map(() => new Set())
  for (const line of lines) {
    const [file, caller, subject] = JSON.parse(line)
    if (subject >= 0 && caller && own[subject] === path.resolve(caller).toLowerCase()) of[subject].add(file)
    else every.add(file)
  }
  return of.map(files => [...new Set([...files, ...every])].sort())
}

// `twin`: which of the laws of that name it is
export function keptFile (key, name, twin) {
  return path.join(KEPT, `${sha(`${key}\n${name}\n${twin}`).slice(0, 40)}.json`)
}

// Where the last run of a law that waits is kept for a landing: by the text of its subject's file and the machine
export function waitFile (subject, name, twin) {
  return path.join(KEPT, `${sha(`waits\n${process.version} ${process.platform} ${process.arch}\n${path.basename(subject)}\n${codeOf(fs.readFileSync(subject))}\n${name}\n${twin}`).slice(0, 40)}.json`)
}

// A law's kept run, if every file its run read still holds what it held: a path from that run's tree root is read under
// `root`, so a worktree with another's files takes its kept runs. `held` caches what each path holds from one law to
// the next (every law asked for the same fifteen files, 27 MB)
export function keptRun (file, root, held) {
  const text = readOr(file)
  if (!text) return null
  let kept
  try {
    kept = JSON.parse(text)
  } catch {
    return null
  }
  for (const [at, was] of Object.entries(kept.read)) {
    if (!held.has(at)) held.set(at, heldAt(path.resolve(root, at)))
    if (held.get(at) !== was) return null
  }
  const now = new Date()
  try {
    fs.utimesSync(file, now, now)
  } catch {
    // Another run took it away
  }
  return kept
}

// Keeps a law's run, beside the files that keyed it and what they held
export function keep (file, result, read) {
  fs.mkdirSync(KEPT, { recursive: true })
  const passing = `${file}.${process.pid}`
  fs.writeFileSync(passing, JSON.stringify({ ...result, read, at: new Date().toISOString() }))
  fs.renameSync(passing, file)
}

export function sweepKept () {
  const swept = path.join(KEPT, 'swept')
  try {
    if (Date.now() - fs.statSync(swept).mtimeMs < SWEEP_MS) return
  } catch {
    // Never yet
  }
  let names
  try {
    names = fs.readdirSync(KEPT)
    fs.writeFileSync(swept, '')
  } catch {
    return
  }
  for (const name of names) {
    const file = path.join(KEPT, name)
    try {
      if (Date.now() - fs.statSync(file).mtimeMs > KEPT_DAYS * 24 * 3600 * 1000) fs.rmSync(file, { force: true })
    } catch {
      // Another run took it away first
    }
  }
}

// --- Work kept by its numbers

// The file of a run's folder that tells its processes the workers' keys, and what this process knows of them: null
// outside a run of the laws, where nothing is kept
const WORK = 'work.json'
let known = null
const tally = { read: 0, seconds: 0 }

/** Tells the processes of the run in `folder` the workers' keys (subjectKeys's `work`) */
export function tellWork (folder, work, fresh) {
  fs.writeFileSync(path.join(folder, WORK), JSON.stringify({ work, fresh }))
}

/** Reads them, in a process that is to run laws; until then its work is run and not kept */
export function openWork (folder) {
  const { work, fresh } = JSON.parse(fs.readFileSync(path.join(folder, WORK), 'utf8'))
  known = { fresh, work: new Map(Object.entries(work).map(([name, { key, words }]) => [name, { key, words: new Set(words) }])) }
}

/** What this process has read of kept work since it was last asked: how many runs, and the seconds they took */
export function workRead () {
  const told = { ...tally }
  tally.read = 0
  tally.seconds = 0
  return told
}

function bitsOf (value) {
  if (typeof value === 'number') return Object.is(value, -0) ? '-0' : String(value)
  if (ArrayBuffer.isView(value)) return `${value.constructor.name} ${sha(Buffer.from(value.buffer, value.byteOffset, value.byteLength))}`
  if (Array.isArray(value)) return `[${value.map(bitsOf).join()}]`
  if (typeof value === 'function') throw new Error('kept work is handed a function, which has no bits to be kept by')
  if (value !== null && typeof value === 'object') return `{${Object.keys(value).sort().map(name => `${name}:${bitsOf(value[name])}`).join()}}`
  return typeof value === 'string' ? JSON.stringify(value) : String(value)
}

/** The fields of `settings` the worker's code names: another's cannot move what it works out */
export function fieldsNamed (worker, settings) {
  const words = known?.work.get(worker)?.words
  return words ? Object.fromEntries(Object.entries(settings).filter(([name]) => words.has(name))) : settings
}

/**
 * Leaves the typed arrays `into` as `run` would, from a kept run or by running and keeping it: `numbers` and the arrays
 * as they stand must hold all that `run` reads (keyed with the code of `worker`)
 */
export function keptWork (worker, numbers, into, run) {
  const about = known?.work.get(worker)
  if (!about) return run()
  const file = path.join(KEPT, `${sha(`${about.key}\n${bitsOf(numbers)}\n${bitsOf(into)}`).slice(0, 40)}.work`)
  const parts = into.map(one => Buffer.from(one.buffer, one.byteOffset, one.byteLength))
  const kept = known.fresh ? null : readBytes(file)
  if (kept && kept.length === parts.reduce((sum, part) => sum + part.length, 8)) {
    let at = 8
    for (const part of parts) at += kept.copy(part, 0, at, at + part.length)
    tally.read++
    tally.seconds += kept.readDoubleLE(0)
    const now = new Date()
    try {
      fs.utimesSync(file, now, now)
    } catch {
      // Another run took it away
    }
    return
  }
  const began = performance.now()
  run()
  const seconds = Buffer.alloc(8)
  seconds.writeDoubleLE((performance.now() - began) / 1000)
  fs.mkdirSync(KEPT, { recursive: true })
  const passing = `${file}.${process.pid}`
  fs.writeFileSync(passing, Buffer.concat([seconds, ...parts]))
  fs.renameSync(passing, file)
}

function readBytes (file) {
  try {
    return fs.readFileSync(file)
  } catch {
    return null
  }
}
