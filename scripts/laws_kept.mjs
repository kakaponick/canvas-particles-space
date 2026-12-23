// The laws' kept runs (scripts/laws.mjs): a law whose inputs are the same as at a run that held it is printed
// from that run, marked as kept, and not run again.
//
// What a law reads, its key, is told for its subject, not for the law alone: every law of a subject shares it.
// - The subject's file and every script it imports, followed from file to file (its helpers: stand_in.mjs,
//   step_model.mjs, the mirrors' reader of GLSL, ...).
// - The bundle's modules those files name (`m.<module>`, any `.<name>` of MODULES), each with every file it
//   imports, as esbuild's own map of the bundle follows them, and each as its code, the comments left out. A script that reaches the bundle by a computed name
//   (`m[...]`), takes it apart (`{ ... } = m`) or walks it (`Object.keys(m)`) keys its subject by the whole bundle.
// - What the runner and the build add to every law: the code of scripts/laws.mjs and of this file (their comments
//   left out), the lockfile, the tsconfigs, esbuild's and Node's versions, the platform.
// - Each file the laws' processes read through fs while the subject's laws were entered and run (readFileSync,
//   readdirSync, existsSync, statSync: the tables of public/jets, the remnant's and the ringing's checks, the card's
//   page of the mirrors): its bytes, a folder's names, or that nothing is there. A file a subject's own code read
//   keys that subject; one a script read that another subject imports too (field.mjs reads public/jets through
//   readTable of jets.mjs), or a helper read, keys every subject, since a law of another subject may take what it
//   read from that script's cache.
// A law's own text is not told from its subject's: one law added to birth.mjs runs every law of birth.mjs again.
//
// Kept: a law that held, waits or holds now, never a broken one, and a law over cases once every case ended so.
// The kept runs stand outside the repository, a file a law in the temporary folder's KEPT, the newest of each
// law; those no run has read for KEPT_DAYS go.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { syncBuiltinESMExports } from 'node:module'
import { fileURLToPath } from 'node:url'

export const KEPT = path.join(fs.realpathSync.native(os.tmpdir()), 'space-law-kept')
const KEPT_DAYS = 14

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

// The files the laws read through fs while `on`, each as its path, the script whose code asked for it (null for
// Node's own or a frame it cannot name) and the subject the process was entering or running (`subject`), a line
// of `read` each. Node's loader reads a script it imports through fs too: that read is the import's, which the
// subjects' scripts key (scriptsOf), and is left out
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

// The bundle's modules the scripts name, or all of them where one walks it
export function modulesNamed (scripts, modules) {
  const named = new Set()
  for (const file of scripts) {
    const text = fs.readFileSync(file, 'utf8')
    if (WALKS.some(walks => walks.test(text))) return new Set(modules)
    for (const match of text.matchAll(/\.([A-Za-z_]\w*)\b/g)) if (modules.includes(match[1])) named.add(match[1])
  }
  return named
}

// A module's files, from esbuild's map of the bundle (`metafile`, its paths from the tree's root) and the module's
// own file: the paths it imports, followed
export function moduleFiles (metafile, entry) {
  const seen = new Set()
  const walk = at => {
    if (seen.has(at) || !metafile.inputs[at]) return
    seen.add(at)
    for (const { path: next, external } of metafile.inputs[at].imports) if (!external) walk(next)
  }
  walk(entry)
  if (seen.size === 0) throw new Error(`the bundle's map holds no ${entry}`)
  return [...seen].sort()
}

// A script's code, its lines of comment left out: a word about a law moves none of its numbers
const codeOf = text => text.toString().split(/\r?\n/).filter(line => !line.trim().startsWith('//')).join('\n')

// The key of every subject (`subjects`, the path of each one's file), from the tree at `root`, the bundle's map and
// its modules (each its name and file from `root`), `runner` the scripts that run the laws: a hash a subject, and
// each subject's scripts
export function subjectKeys (root, subjects, modules, metafile, runner, esbuild) {
  const files = new Map()
  const code = file => {
    const text = readOr(file) ?? 'missing'
    if (/\.tsx?$/.test(file)) return esbuild.transformSync(text, { loader: file.endsWith('x') ? 'tsx' : 'ts', minifyWhitespace: true, legalComments: 'none' }).code
    return /\.m?js$/.test(file) ? codeOf(text) : text
  }
  const hashOf = file => {
    if (!files.has(file)) files.set(file, sha(code(file)))
    return files.get(file)
  }
  const common = [
    `node ${process.version} ${process.platform} ${process.arch}`,
    `esbuild ${esbuild.version}`,
    ...runner.map(file => `${path.basename(file)} ${sha(codeOf(fs.readFileSync(file)))}`),
    ...['pnpm-lock.yaml', ...fs.readdirSync(root).filter(name => /^tsconfig.*\.json$/.test(name)).sort()].map(name => `${name} ${hashOf(path.join(root, name))}`)
  ]
  const names = modules.map(module => module.name)
  const ofModule = new Map()
  const moduleKey = ({ name, file }) => {
    if (!ofModule.has(name)) ofModule.set(name, sha(moduleFiles(metafile, file).map(at => `${at} ${hashOf(path.join(root, at))}`).join('\n')))
    return ofModule.get(name)
  }
  const scripts = subjects.map(file => scriptsOf(file))
  const keys = subjects.map((_, at) => {
    const named = modulesNamed(scripts[at], names)
    return sha([
      ...common,
      ...scripts[at].map(file => `${path.relative(root, file).replaceAll(path.sep, '/')} ${hashOf(file)}`),
      ...modules.filter(module => named.has(module.name)).map(module => `m.${module.name} ${moduleKey(module)}`)
    ].join('\n'))
  })
  return { keys, scripts }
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

// A law's place among the kept runs: its subject's key, its name, and which of the laws of that name it is
export function keptFile (key, name, twin) {
  return path.join(KEPT, `${sha(`${key}\n${name}\n${twin}`).slice(0, 40)}.json`)
}

// A law's kept run, if one stands and every file its run read holds what it held then: a path from the root of
// the run's tree is read in the tree at `root`, so a worktree whose files are another's takes its kept runs
export function keptRun (file, root) {
  const text = readOr(file)
  if (!text) return null
  let kept
  try {
    kept = JSON.parse(text)
  } catch {
    return null
  }
  for (const [at, held] of Object.entries(kept.read)) if (heldAt(path.resolve(root, at)) !== held) return null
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

// Takes away the kept runs no run has read for KEPT_DAYS
export function sweepKept () {
  let names
  try {
    names = fs.readdirSync(KEPT)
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
