#!/usr/bin/env node
// Lands a task's branch on master, one landing at a time across the machine (CLAUDE.md, "Working here"):
//
//   node scripts/land.mjs [--drop]        from the task's worktree, its work committed
//   node scripts/land.mjs owes            what the change owes against master, and why: run it any time
//   node scripts/land.mjs judge           what a landing refuses before the queue, landing nothing
//   node scripts/land.mjs who             who holds the landing, and who waits
//   node scripts/land.mjs log [--hours 24]  the landings of the last hours, from the log
//   node scripts/land.mjs limits          each check's limit as the log sets it now, and why
//
// A landing takes a ticket in the queue's folder and waits for every earlier one, as the card's turn does
// (turn.mjs); a ticket whose process is gone is skipped, and the checks it had started are stopped. Its turn
// come, it rebases the branch on master (a conflict gives the ticket back and names the files), works out
// what the change owes by the table of "Checking a change", a long check only where the code it reads is not
// master's (land_owes.mjs), and runs each check once: lint first and on this machine (lint.mjs, some seconds), so a slip
// is told before a pod is raised, then the others on a rented pod, in three lanes side by side: the processor's (the
// build, then the landing's own cases), the laws' and the card's (`lab.mjs shaders`, `mirrors`, `disc`, `system`, which take turns at the pod's card).
//
// Nothing else of a landing is computed on this machine (the operator, 26.12.2026), but an interface task's (CLAUDE.md, "An
// interface task is this machine's"): `SPACE_HERE=operator node scripts/land.mjs` runs each check here and raises
// nothing. A landing that owes lint alone needs no pod either. The pod is the one named `landing`, else
// the shared pods in their queue (pod_queue.mjs). A pod ends minutes after its last command, so a landing raises
// `landing` again, in what is left of the operator's yes to it (pod.mjs up --again), and it stands no longer than
// landings need it. It is sent this worktree's tree, which stands at the rebased commit from before the checks to the
// fast-forward; git, the push and every key stay here. A pod that is not there, ends or is lost in the middle has passed
// nothing, and the landing is refused, as it is where a check ends well without its own line (`own`). The rows of the
// mirrors a pod's driver cannot hold (mirrors/on_linux.mjs) are judged by nobody, and their check's line names them. Each
// check runs against a limit set by its own runs in the log ("A check's limit"): past it, its process tree is stopped and
// it fails as hung. The first check that fails ends the landing: its output is printed and the ticket given back.
// Every check passing, the commit's message is given a paragraph of what each check printed and its seconds
// (an older such paragraph replaced), master is fast-forwarded in the main checkout, and with --drop the worktree is
// dropped (worktree.mjs). The main checkout is not built: a pod builds the page it draws.
//
// Master moves under a landing only by hand, from a checkout older than this script: it is looked for every
// few seconds and before the fast-forward, and the landing then rebases and checks again (three rounds at
// most), never forces. The main checkout's uncommitted files are never touched: a landing whose files the
// main checkout holds changes to is refused, naming them.
//
// What the diff owes but a script cannot judge (a bench for a claim of a cheaper path, the step's text held
// by step_hash or step_pair, gates.mjs for a gate, stills of what a change draws) is named, not run:
// the agent has run those before asking. Before the ticket is taken comes the look for a silent revert
// (land_reverts.mjs): a branch whose text puts back what a landing on master replaced, outside its own commits, is
// refused, naming the files and the landings. Each check's output is kept in the temporary folder (its path is printed); a
// landing is stopped by its process tree (`taskkill /T /F /PID <pid>`, which it prints), never by
// its command's words, which every agent's landing shares.
//
// Each landing writes a line to landings.jsonl of the logs' folder (turn.mjs, LOGS), outside the repository:
// its branch, when it was asked, taken and ended, landed or refused and why, and each check's seconds. A
// landing whose process died is written by the waiter that skips it. SPACE_TURN_DIR gives a test its own
// queue and logs; SPACE_LAND_CHECKS a JSON file of the checks a test runs instead ({ first, processor, laws, card } as
// stages of { name, argv, own?, limit?, queueLimit? }).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { look, runningFrom, shared, standing as podsUp } from './pod_queue.mjs'
import { leftOf, secretOf } from './pod_yes.mjs'
import { LOGS, inQueue, logLine, readLog } from './turn.mjs'
import { codeMoved, esbuildOf, labScripts, programsMoved, scriptsFrom, treeOf } from './land_owes.mjs'
import { revertsSaid, silentReverts } from './land_reverts.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const QUEUE = path.join(process.env.SPACE_TURN_DIR ?? os.tmpdir(), 'space-landing-queue')
const LANDINGS = 'landings.jsonl'
// How often a waiter looks at the queue, and the holder at master
const POLL_MS = 2000
const MASTER_MS = 5000
// A ticket its process has not touched for this long is left behind, its process frozen or its number taken by
// another; a waiter that was asleep itself longer than WOKE_MS judges no ticket by its age that round
const STALE_MS = 10 * 60 * 1000
const WOKE_MS = 30 * 1000
const TOUCH_MS = 15 * 1000
// The rounds a landing rebases and checks again when master is moved under it by hand
const ROUNDS = 3
// What `pnpm build` and `tsc -b` leave in a checkout's root (CLAUDE.md)
const STRAYS = ['vite.config.js', 'vite.config.d.ts']

// What stops each check running now: a signal to the landing stops them all
const STOPS = new Set()

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const git = (args, cwd = root) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const tryGit = (args, cwd = root) => spawnSync('git', args, { cwd, encoding: 'utf8' })
const short = sha => sha.slice(0, 8)
const at = ms => new Date(ms).toISOString()
const seconds = ms => Math.round(ms / 1000)

function alive (pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM'
  }
}

// A process and all it started, stopped
function stopTree (pid) {
  if (!pid || !alive(pid)) return
  if (process.platform === 'win32') spawnSync('taskkill', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore' })
  else {
    try {
      process.kill(-pid, 'SIGKILL')
    } catch {
      try {
        process.kill(pid, 'SIGKILL')
      } catch {
        // Gone already
      }
    }
  }
}

function deleteStrays (checkout) {
  for (const name of fs.readdirSync(checkout)) {
    if (STRAYS.includes(name) || name.endsWith('.tsbuildinfo')) fs.rmSync(path.join(checkout, name), { force: true })
  }
}

// The main checkout: the first of git's worktrees
function mainCheckout () {
  const first = git(['worktree', 'list', '--porcelain']).split('\n').find(line => line.startsWith('worktree '))
  return path.resolve(first.slice('worktree '.length))
}

// --- The queue ---

function readTicket (name) {
  try {
    return JSON.parse(fs.readFileSync(path.join(QUEUE, name), 'utf8'))
  } catch {
    return null
  }
}

// The tickets standing, oldest first; those of processes that are gone, or left untouched for STALE_MS, are
// taken away, their landings logged as died and the checks they started stopped
let lastLook = 0
function standing () {
  let names
  try {
    names = fs.readdirSync(QUEUE).sort()
  } catch {
    return []
  }
  const now = Date.now()
  const judgeAge = lastLook === 0 || now - lastLook < WOKE_MS
  lastLook = now
  const live = []
  for (const name of names) {
    const pid = Number(name.split('-')[1])
    let age = 0
    try {
      age = now - fs.statSync(path.join(QUEUE, name)).mtimeMs
    } catch {
      continue
    }
    const held = readTicket(name)
    if (pid === process.pid || (alive(pid) && !(judgeAge && age > STALE_MS))) {
      live.push({ name, pid, ...held })
      continue
    }
    fs.rmSync(path.join(QUEUE, name), { force: true })
    for (const child of held?.children ?? []) stopTree(child)
    if (held) logLine(LANDINGS, { ...held, children: undefined, pid, ended: at(now), outcome: 'died', why: alive(pid) ? `its ticket untouched for ${seconds(age)} s` : 'its process was gone' })
  }
  return live
}

function takeTicket (record) {
  fs.mkdirSync(QUEUE, { recursive: true })
  const name = `${String(Date.now()).padStart(15, '0')}-${String(process.pid).padStart(8, '0')}`
  const file = path.join(QUEUE, name)
  let held = { ...record }
  const write = () => fs.writeFileSync(file, JSON.stringify(held))
  write()
  const touch = setInterval(() => {
    try {
      const now = new Date()
      fs.utimesSync(file, now, now)
    } catch {
      // Taken away by a waiter that judged it dead: the check of master before the fast-forward still holds
    }
  }, TOUCH_MS)
  touch.unref()
  const drop = () => {
    clearInterval(touch)
    process.off('exit', drop)
    fs.rmSync(file, { force: true })
  }
  process.on('exit', drop)
  return {
    name,
    drop,
    update (more) {
      held = { ...held, ...more }
      try {
        write()
      } catch {
        // As above
      }
    },
    stands: () => fs.existsSync(file)
  }
}

async function waitForTurn (ticket) {
  let said = ''
  for (;;) {
    const first = standing()[0]
    if (!first || first.name === ticket.name) return
    const text = `waiting for the landing of ${first.branch ?? 'a branch'} (process ${first.pid}, ${first.checkout ?? ''}), asked ${first.asked ?? ''}${first.taken ? `, landing since ${first.taken}` : ''}`
    if (text !== said) console.log(text)
    said = text
    await sleep(POLL_MS)
  }
}

// --- What a change owes ---

const SKILL = '.claude/skills/space-scene/'
const isFriction = file => file.startsWith(`${SKILL}references/friction`)
// The files that say what a change owes, held by land_cases.mjs, and those that say what keys a law, by laws_cases.mjs
const RULES = ['scripts/land.mjs', 'scripts/land_owes.mjs', 'scripts/land_cases.mjs', 'scripts/lab/shaders.js', 'scripts/lab/program_key.js']
const KEYS = ['scripts/laws.mjs', 'scripts/laws_kept.mjs', 'scripts/laws_cases.mjs']
// What owes no long check: docs/, films/, and any Markdown but the skill's guides
const isDoc = file => file.startsWith('docs/') || file.startsWith('films/') || (file.endsWith('.md') && (!file.startsWith(SKILL) || isFriction(file)))
// Whether the page's build reads none of the files: docs, skills, the root's Markdown and the scripts, but those
// vite.config.ts imports (the films' lengths) with what they import. dist/ then stands as it is
function unbuilt (files) {
  const built = scriptsFrom(root, ['scripts/film_lengths.mjs'])
  return files.every(file => !built.has(file) && (['docs/', '.claude/', 'scripts/'].some(folder => file.startsWith(folder)) || /^[^/]+\.md$/.test(file)))
}
const base = file => file.split('/').pop()
// What the traced disc's map is drawn from, by file: the composite's TRACED_DISC by any composite file that holds it
const DISC_FILES = ['line_shaders.ts', 'flows.ts', 'disc_trace.ts', 'scene.ts', 'particle_renderer.ts']
// What the step moves matter among a star system's bodies by
const SYSTEM_FILES = ['step_system.ts', 'step_system_rows.ts', 'system_motion.ts', 'step_space.ts', 'step_space_clock.ts', 'field_laws.ts']
// The per-frame path (CLAUDE.md, "Render performance")
const isFramePath = file => /^src\/(components\/particle_canvas\.tsx|lib\/(scene|field_feedback|field_step|step_\w+|particle_renderer|composite_\w+)\.ts)$/.test(file)
const isStepText = file => /^src\/lib\/(field_step|step_\w+)\.ts$/.test(file)

function changedFiles (from, to) {
  const listed = to ? git(['diff', '--name-only', '--no-renames', from, to]) : git(['diff', '--name-only', '--no-renames', from])
  const files = listed.split('\n').filter(Boolean)
  if (!to) files.push(...git(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean))
  return [...new Set(files)].sort()
}

// The modules `pnpm test` bundles, read off scripts/laws.mjs: each under its name, the store beside them
export function lawModules (tree = root) {
  const text = fs.readFileSync(path.join(tree, 'scripts', 'laws.mjs'), 'utf8')
  const list = /const MODULES = \[([\s\S]*?)\]/.exec(text)
  const store = /const STORE = '(\w+)'/.exec(text)
  if (!list || !store) return null
  return { modules: [...list[1].matchAll(/'(\w+)'/g)].map(match => match[1]), store: store[1] }
}

// Those modules of `tree` as one entry; '.' for paths told from the folder it is bundled in
const entryOf = (tree, { modules, store }) => {
  const source = (name, folder = 'lib') => JSON.stringify(tree === '.' ? `./src/${folder}/${name}.ts` : path.join(tree, 'src', folder, `${name}.ts`).replaceAll(path.sep, '/'))
  return [...modules.map(name => `export * as ${name} from ${source(name)}`), `export * as ${store} from ${source(store, 'store')}`].join('\n')
}

// The files of the repository a bundle of `contents` reads, as paths from the root
async function inputsOf (contents) {
  const result = await esbuildOf(root).build({
    stdin: { contents, resolveDir: root, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', write: false, metafile: true, logLevel: 'silent', absWorkingDir: root
  })
  return Object.keys(result.metafile.inputs).map(file => file.replaceAll(path.sep, '/')).filter(file => !file.startsWith('node_modules/') && !file.startsWith('<'))
}

// The scene's modules of `tree` bundled into `folder` and imported, as the laws take them
async function modulesOf (tree, names, folder, label) {
  const outfile = path.join(folder, `${label}.mjs`)
  await esbuildOf(root).build({
    stdin: { contents: entryOf(tree, names), resolveDir: tree, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'silent', nodePaths: [path.join(root, 'node_modules')]
  })
  return import(pathToFileURL(outfile).href)
}

// The rows of the mirrors whose GLSL side, cut out as the card's run cuts it, reads otherwise in the tree `before`
// than in the checkout, and the rows whose TypeScript side's module does, with what it takes of others: each side
// that moved, by its row's name
async function mirrorsMoved (before, folder, names) {
  const { mirrorRows, shaderTexts } = await import(pathToFileURL(path.join(root, 'scripts', 'mirrors', 'rows.mjs')).href)
  const { cutFunction, words } = await import(pathToFileURL(path.join(root, 'scripts', 'mirrors', 'cut.mjs')).href)
  const now = await modulesOf(root, names, folder, 'now')
  let then = null
  try {
    then = await modulesOf(before, names, folder, 'then')
  } catch {
    // A module the laws read was not yet there: every row's GLSL is new
  }
  const rows = mirrorRows(now)
  const textsNow = shaderTexts(now)
  let textsThen = {}
  try {
    textsThen = then ? shaderTexts(then) : {}
  } catch {
    // As above
  }
  const cut = (texts, side) => {
    try {
      return cutFunction(texts[side.of], side.function, words(side.run ?? '')).text
    } catch {
      return null
    }
  }
  const moved = []
  const tsMoved = new Map()
  for (const row of rows) {
    for (const side of row.sides) {
      if (side.glsl) {
        if (cut(textsNow, side) !== cut(textsThen, side)) moved.push({ row: row.name, side: `the GLSL of "${row.name}" (${side.of}, ${side.function})` })
        continue
      }
      if (!tsMoved.has(side.of)) tsMoved.set(side.of, await codeMoved(before, root, `export * from './src/lib/${side.of.endsWith('.ts') ? side.of : `${side.of}.ts`}'`, root))
      if (tsMoved.get(side.of)) moved.push({ row: row.name, side: `the TypeScript of "${row.name}" (${side.of}, ${side.function})` })
    }
  }
  return moved
}

// What the change from `from` to `to` (the checkout's files when `to` is null) owes: the checks this script
// runs, each with why, and those it names
async function owed (from, to) {
  const changed = changedFiles(from, to)
  const run = new Map()
  const named = []
  // The words a check is given to run on what moved alone
  const moved = new Map()
  const owe = (check, why) => run.has(check) || run.set(check, why)
  if (changed.length === 0) return { changed, run, named, moved }
  if (!unbuilt(changed)) owe('pnpm build', 'the page is built from it')
  owe('pnpm lint', 'every change: the audit runs in it')
  // Every check the table of "Checking a change" owes that a script can judge is run
  if (changed.every(isDoc)) return { changed, run, named, moved }
  const rules = changed.filter(file => RULES.includes(file))
  if (rules.length > 0) owe('land_cases.mjs', `${rules.join(', ')}: what a landing owes is told by it`)
  const keys = changed.filter(file => KEYS.includes(file))
  if (keys.length > 0) owe('laws_cases.mjs', `${keys.join(', ')}: what keys a law is told by it`)

  // The long checks are owed by what they would read otherwise than on master (land_owes.mjs), never by a file's name
  // alone: `before` is master's tree beside the checkout, unpacked once a check of src/ is in question
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-land-owes-'))
  try {
    const src = changed.some(file => file.startsWith('src/'))
    const before = src ? treeOf(from, folder, root) : null
    for (const [check, command] of [['lab.mjs shaders', 'shaders'], ['lab.mjs mirrors', 'mirrors'], ['lab.mjs disc', 'disc'], ['lab.mjs system', 'system'], ['lab.mjs gas', 'gas']]) {
      const scripts = labScripts(root, command)
      const own = changed.filter(file => scripts.has(file))
      if (own.length > 0) owe(check, `${own.join(', ')}: the check's own code`)
    }
    const programs = src && !run.has('lab.mjs shaders') ? await programsMoved(before, root, root, folder) : null
    if (programs) {
      owe('lab.mjs shaders', programs)
    }

    const names = lawModules()
    let lawInputs = null
    try {
      if (names) lawInputs = await inputsOf(entryOf(root, names))
    } catch {
      // A module that does not build: the build says so; the laws are owed by any file of src/
    }
    // The runner, the subjects and the scripts and tables they import or read (laws_kept.mjs's header says what keys
    // a law), and the bundle's files where the bundle's code moved
    const bundled = src && (!names || await codeMoved(before, root, entryOf('.', names), root))
    const lawFiles = changed.filter(file => ['scripts/laws.mjs', 'scripts/laws_kept.mjs', 'scripts/lab/mirrors.js'].includes(file) ||
      ['scripts/laws/', 'scripts/mirrors/', 'scripts/ringdown/', 'scripts/magnetosphere/', 'scripts/remnant/'].some(place => file.startsWith(place)) ||
      (bundled && (lawInputs ? lawInputs.includes(file) : file.startsWith('src/'))))
    if (lawFiles.length > 0) owe('pnpm test', `${lawFiles.slice(0, 4).join(', ')}${lawFiles.length > 4 ? ` and ${lawFiles.length - 4} more` : ''}: ${lawFiles.length === 1 ? 'a law\'s or a module the laws bundle' : 'laws\' or modules the laws bundle'}`)

    const mirrorTexts = changed.filter(file => file.startsWith('scripts/mirrors/'))
    if (mirrorTexts.length > 0) owe('lab.mjs mirrors', `${mirrorTexts.join(', ')}: a mirror's text or the model of the card`)
    else if (bundled && !run.has('lab.mjs mirrors')) {
      try {
        // The rows that read as on master stand as the card found them there: the card runs those that moved
        const sides = await mirrorsMoved(before, folder, names)
        const rows = [...new Set(sides.map(one => one.row))]
        if (rows.length > 0) {
          owe('lab.mjs mirrors', `${rows.length} row${rows.length === 1 ? '' : 's'}: ${sides.slice(0, 3).map(one => one.side).join('; ')}${sides.length > 3 ? `; and ${sides.length - 3} more sides` : ''}`)
          moved.set('lab.mjs mirrors', rows)
        }
      } catch (error) {
        owe('lab.mjs mirrors', `the mirrors' texts could not be compared (${String(error.message ?? error).split('\n')[0]}), so they are run`)
      }
    }

    const composites = changed.filter(file => /^src\/lib\/composite_\w+\.ts$/.test(file) && fs.existsSync(path.join(root, file)) &&
      fs.readFileSync(path.join(root, file), 'utf8').includes('TRACED_DISC'))
    const disc = changed.filter(file => file.startsWith('src/') && DISC_FILES.includes(base(file))).concat(composites)
    if (disc.length > 0 && !run.has('lab.mjs disc') && await codeMoved(before, root, 'export * from \'./scripts/lab/disc.js\'', root)) {
      owe('lab.mjs disc', `${disc.join(', ')}: what the traced disc's map is drawn from`)
    }
    const system = changed.filter(file => file.startsWith('src/') && SYSTEM_FILES.includes(base(file)))
    if (system.length > 0 && !run.has('lab.mjs system') && await codeMoved(before, root, system.map(file => `export * from './${file}'`).join('\n'), root)) {
      owe('lab.mjs system', `${system.join(', ')}: how the step moves matter among a star system's bodies`)
    }
    const gas = changed.filter(file => /^src\/lib\/donor(_gas\w*)?\.ts$/.test(file))
    if (gas.length > 0 && !run.has('lab.mjs gas') && await codeMoved(before, root, 'export * from \'./scripts/lab/gas.js\'', root)) {
      owe('lab.mjs gas', `${gas.join(', ')}: what a neighbour star's gas is solved by`)
    }
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }

  const step = changed.filter(isStepText)
  if (step.length > 0) named.push(`the step's text (${step.join(', ')}): \`node scripts/step_hash.mjs\` before and after, the same lines if the text stays; else \`node scripts/step_pair.mjs same <the text before>\``)
  const specs = changed.filter(file => file.startsWith('src/'))
  if (specs.length > 0) {
    const lines = (to ? tryGit(['diff', '-U0', from, to, '--', ...specs]) : tryGit(['diff', '-U0', from, '--', ...specs])).stdout ?? ''
    if (lines.split('\n').some(line => /^[+-](?![+-])/.test(line) && /\bgate\b/.test(line))) {
      named.push('a gate, if one was entered or changed (a changed line names one): `node scripts/gates.mjs --keys <keys>`, no failure')
    }
  }
  const frame = changed.filter(isFramePath)
  if (frame.length > 0) named.push(`a bench, if the change claims a cheaper per-frame path (${frame.slice(0, 3).join(', ')}${frame.length > 3 ? ', ...' : ''}): \`node scripts/bench.mjs passes\` or \`advance\`, its numbers in docs/frame_cost.md`)
  if (changed.some(file => file.startsWith('src/lib/'))) named.push('stills of what it draws, if it changes a picture (the space-scene skill)')
  return { changed, run, named, moved }
}

function printOwed ({ changed, run, named }, against) {
  console.log(`The change against ${against}: ${changed.length} file${changed.length === 1 ? '' : 's'}`)
  for (const file of changed) console.log(`  ${file}`)
  if (changed.length === 0) return
  console.log('Run by land.mjs, each once:')
  const width = Math.max(...[...run.keys()].map(check => check.length))
  for (const [check, why] of run) console.log(`  ${check.padEnd(width)}  ${why}`)
  if (named.length > 0) {
    console.log('Owed and not run by land.mjs, which cannot judge them: yours, before you ask')
    for (const line of named) console.log(`  ${line}`)
  }
}

// --- The checks ---

const lastLine = (output, test) => output.split('\n').map(line => line.trim()).filter(line => line !== '' && test(line)).at(-1)
const verdict = output => lastLine(output, line => line.startsWith('VERDICT'))?.replace(/^VERDICT\s*/, '') ?? 'no VERDICT'

// What a failed check's output is printed as: the laws' broken ones with their numbers and the run's end, any
// other's last lines, its whole output kept in its file
const TAIL = 400
function failure ({ name, output }) {
  const lines = output.split('\n')
  if (name === 'pnpm test') {
    const kept = []
    let broken = false
    for (const line of lines) {
      if (/^(ok|BROKEN|waits for|holds now)\s/.test(line)) broken = line.startsWith('BROKEN')
      else if (line === '') broken = false
      if (broken) kept.push(line)
    }
    const end = lines.findLastIndex(line => /\blaws? holds?\b/.test(line))
    return [...kept, '', ...(end >= 0 ? lines.slice(end) : lines.slice(-TAIL))].join('\n')
  }
  return lines.length > TAIL ? [`(its last ${TAIL} lines)`, ...lines.slice(-TAIL)].join('\n') : output
}

const node = (...words) => [process.execPath, ...words]
// The same on a pod, and the codes by which pod.mjs says that nothing was judged there
let landing = null
const raised = async name => {
  if (!leftOf(name)) return false
  console.log(`the pod ${name} is raised again`)
  const up = spawn('bash', ['-c', `withsecret ${secretOf(name)} -- node scripts/pod.mjs up ${name} --again`], { cwd: root, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true })
  return await new Promise(resolve => { up.once('close', resolve); up.once('error', resolve) }) === 0
}
const answers = async (pod, keep) => await look(pod, { keep }) !== null
const landingPod = () => landing ??= (async () => {
  const own = podsUp().find(pod => pod.name === 'landing')
  if (own && await answers(own, true) || await raised('landing')) return 'landing'
  if (!(await Promise.all(shared().map(pod => answers(pod)))).includes(true)) await raised('shared')
  return 'shared'
})()
// An interface task's checks run where the landing stands. Windows starts pnpm through its shell alone
const HERE = process.env.SPACE_HERE === 'operator'
const here = ([program, ...words]) => program === 'node' ? node(...words) : [...(process.platform === 'win32' ? ['cmd.exe', '/d', '/c'] : []), program, ...words]
const there = async (...words) => HERE ? here(words) : node('scripts/pod.mjs', 'run', '--pod', await landingPod(), '--no-page', '--', ...words)
const script = (...words) => () => there('node', ...words)
const UNJUDGED = [3, 75]
const onPod = output => / on (\S+) ended with 0 /.exec(lastLine(output, line => line.startsWith('pod: ')) ?? '')?.[1]
const byPod = says => output => `${says(output)}${onPod(output) ? `, on the pod ${onPod(output)}` : ''}`
// The checks this script runs: what each runs, the line of its output the commit's message carries (`says`), and what no
// other check's output holds (`own`, an expression read line by line): without it the check was judged by nobody, whatever
// the code it ended with
const CHECKS = {
  'pnpm lint': { own: '^lint: clean', here: true, argv: () => here(['node', 'scripts/lint.mjs']), says: () => 'clean, the types and the audit in it' },
  'land_cases.mjs': { own: '^VERDICT every kind of change owes its own checks', argv: script('scripts/land_cases.mjs'), says: byPod(verdict) },
  'laws_cases.mjs': { own: '^VERDICT every kind of edit runs the laws', argv: script('scripts/laws_cases.mjs'), says: byPod(verdict) },
  'pnpm build': { own: 'built in (?:\\d+m )?[\\d.]+ ?m?s', argv: () => there('pnpm', 'build'), says: byPod(() => 'clean') },
  'pnpm test': { own: '^\\d+ laws? holds?\\b', argv: script('scripts/laws.mjs', '--waits-kept'), says: byPod(output => lastLine(output, line => /\blaws? holds?\b/.test(line)) ?? 'ended') },
  'lab.mjs shaders': { own: '^VERDICT every program builds', argv: words => there('node', 'scripts/lab.mjs', 'shaders', ...words), says: byPod(verdict) },
  'lab.mjs mirrors': { own: '^VERDICT the mirrors hold', argv: words => there('node', 'scripts/lab.mjs', 'mirrors', ...words), says: byPod(verdict) },
  'lab.mjs disc': { own: '^VERDICT the traced disc.s map holds', argv: script('scripts/lab.mjs', 'disc'), says: byPod(verdict) },
  'lab.mjs system': { own: '^VERDICT the step moves matter among the bodies', argv: script('scripts/lab.mjs', 'system'), says: byPod(verdict) },
  'lab.mjs gas': { own: '^VERDICT the gas keeps its mass', argv: script('scripts/lab.mjs', 'gas'), says: byPod(verdict) }
}
// The lanes, each stages of checks run together, side by side; `first` ends before the others begin, and so before a pod
// is sought. A check marked `here` runs on this machine whatever the landing
const LANES = {
  first: [['pnpm lint']],
  processor: [['pnpm build'], ['land_cases.mjs', 'laws_cases.mjs']],
  laws: [['pnpm test']],
  card: [['lab.mjs shaders', 'lab.mjs mirrors', 'lab.mjs disc', 'lab.mjs system', 'lab.mjs gas']]
}

// --- A check's limit ---
//
// A check that hangs holds every landing behind it: on 13.12.2026 a landing's `lab.mjs shaders` waited 2 773 s
// for a turn no live job held (turn.mjs, the beat) while six branches waited, until it was killed by hand. So
// each check runs against a clock, which stands while the check says it waits in the machine's queue for the
// card's turn (turn.mjs's inQueue, from its waiting line to its next line): a check behind a film or a bench is
// queued, not hung, and the queue's wait has a limit of its own. Past either the check's process tree is
// stopped, the check fails, saying `hung past <limit> s` or `waited past <limit> s for the machine's turn`,
// with its output's end, and the landing is refused as on any failure, so the next ticket takes its turn.
//
// The limit is LIMIT_TIMES its longest successful run of its last LIMIT_RUNS in landings.jsonl, LIMIT_FLOOR at
// least: their work alone (`work`, written from 13.12.2026 on) once the log holds LIMIT_HISTORY of them, their
// whole seconds until then, a queue's wait among them, which only widens it; and
// LIMIT_UNKNOWN for a check with under LIMIT_HISTORY runs. A run on this machine (`here` in its record) is judged by
// those made here, and until there are LIMIT_HISTORY of them by the greater of LIMIT_UNKNOWN and the pods': a pod
// builds every program by Vulkan in some 140 s, Direct3D here takes 690 s over the composite's variants alone. The successful runs of 12-13.12.2026 (63 landings),
// whole seconds: lab.mjs shaders 190 to 290 s
// as a rule, 1 119 s at most, most of that a wait behind an 896 s bench (its turn held 414 s at most); pnpm
// test 260 to 420 s, 1 946 s on a loaded machine; mirrors 151 to 295 s; disc
// 52 to 391 s; lint, the audit and the builds 6 to 81 s, under LIMIT_FLOOR. Three times the longest leaves a
// run twice as slow as the slowest yet seen its room; `node scripts/land.mjs limits` prints them as they stand.
// QUEUE_LIMIT is twice the longest turn turns.jsonl had seen held (896 s, `bench.mjs passes` alone): a film
// or a bench ahead holds the turn some minutes, and a job holding it past half an hour is hung itself
const LIMIT_TIMES = 3
const LIMIT_RUNS = 20
const LIMIT_FLOOR = 10 * 60
const LIMIT_UNKNOWN = 30 * 60
const LIMIT_HISTORY = 3
const QUEUE_LIMIT = 30 * 60
// How often a running check's clock is read
const CLOCK_MS = 1000

// A check's limit in seconds and why, from the landings' records; `here`: of a run on this machine
export function limitOf (name, records, here = false) {
  const all = records.flatMap(record => {
    const run = record.checks?.[name]
    return run?.ok && Number.isFinite(run.seconds) && Boolean(run.here) === here ? [run] : []
  })
  if (here && all.length < LIMIT_HISTORY) {
    const { seconds } = limitOf(name, records)
    return { seconds: Math.max(LIMIT_UNKNOWN, seconds), why: `${all.length} successful run${all.length === 1 ? '' : 's'} on this machine, under ${LIMIT_HISTORY}; a pod's limit is ${seconds} s` }
  }
  // Its work alone once the log holds enough of it; until then every run's whole seconds
  const worked = all.filter(run => Number.isFinite(run.work))
  const runs = (worked.length >= LIMIT_HISTORY ? worked.map(run => run.work) : all.map(run => run.seconds)).slice(-LIMIT_RUNS)
  if (runs.length < LIMIT_HISTORY) return { seconds: LIMIT_UNKNOWN, why: `${runs.length} successful run${runs.length === 1 ? '' : 's'} in the log, under ${LIMIT_HISTORY}` }
  const longest = Math.max(...runs)
  const seconds = Math.max(LIMIT_FLOOR, Math.ceil(LIMIT_TIMES * longest))
  const of = worked.length >= LIMIT_HISTORY ? 'work' : 'whole seconds'
  return { seconds, why: `${seconds === LIMIT_FLOOR ? 'the floor; ' : ''}${LIMIT_TIMES} x ${longest} s, the longest ${of} of its last ${runs.length} successful runs` }
}

function testChecks () {
  const file = process.env.SPACE_LAND_CHECKS
  return file ? JSON.parse(fs.readFileSync(file, 'utf8')) : null
}

// Runs one check in `cwd` against its clock (A check's limit); its output kept in `folder` and printed if it
// fails. `children` hears of the process started, so the queue's ticket names it
function runCheck ({ name, argv, says, limit, queueLimit = QUEUE_LIMIT }, folder, children, cwd = root) {
  return new Promise(resolve => {
    const began = Date.now()
    const out = path.join(folder, `${name.replaceAll(/[^\w]+/g, '_')}.txt`)
    const sink = fs.createWriteStream(out)
    let output = ''
    const child = spawn(argv[0], argv.slice(1), { cwd, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32', windowsHide: true, env: { ...process.env, SPACE_HERE: '1' } })
    children.add(child.pid)
    // The clock: the time the check said it waited in the machine's queue, and since when it waits now
    let queued = 0
    let waiting = null
    let partial = ''
    let hung = null
    const heard = line => {
      if (line === '') return
      const now = Date.now()
      if (waiting !== null) queued += now - waiting
      waiting = inQueue(line) ? now : null
    }
    const take = chunk => {
      output += chunk
      sink.write(chunk)
      const lines = (partial + chunk).split(/\r?\n/)
      partial = lines.pop()
      for (const line of lines) heard(line.trim())
    }
    child.stdout.on('data', take)
    child.stderr.on('data', take)
    const work = now => now - began - queued - (waiting === null ? 0 : now - waiting)
    const clock = setInterval(() => {
      const now = Date.now()
      if (waiting !== null && now - waiting > queueLimit * 1000) hung = `waited past ${queueLimit} s for the machine's turn`
      else if (work(now) > limit * 1000) hung = `hung past ${limit} s`
      if (!hung) return
      clearInterval(clock)
      take(`\nland.mjs: ${name} ${hung}; its process tree stopped (taskkill /T /F /PID ${child.pid})\n`)
      stopTree(child.pid)
    }, CLOCK_MS)
    const stopped = () => stopTree(child.pid)
    STOPS.add(stopped)
    child.on('error', error => take(`\n${error.stack}`))
    child.on('close', code => {
      clearInterval(clock)
      STOPS.delete(stopped)
      children.delete(child.pid)
      sink.end()
      const now = Date.now()
      const text = output.replaceAll('\r\n', '\n')
      const ok = code === 0 && !hung
      resolve({ name, ok, hung, code, seconds: (now - began) / 1000, work: work(now) / 1000, file: out, output: text, says: ok ? says(text) : hung ?? `exit ${code}` })
    })
  })
}

// Runs the owed checks, lane by lane; ends at the first that fails or when `halt` says why to stop
async function runChecks ({ run: owes, moved }, folder, ticket, halt) {
  const given = testChecks()
  const lanes = given
    ? { first: given.first ?? [], processor: given.processor ?? [], laws: given.laws ?? [], card: given.card ?? [] }
    : Object.fromEntries(Object.entries(LANES).map(([lane, stages]) => [lane, stages.map(stage => stage.filter(name => owes.has(name)).map(name => ({ name, words: moved.get(name), ...CHECKS[name] }))).filter(stage => stage.length > 0)]))
  // Each check's limit, from the log as it stands when the checks start
  const records = readLog(LANDINGS)
  for (const check of Object.values(lanes).flat(2)) {
    const limit = check.limit ? { seconds: check.limit, why: 'given' } : limitOf(check.name, records, HERE || check.here)
    check.limit = limit.seconds
    console.log(`  ${check.name}: ${limit.seconds} s of its own work at most (${limit.why}), ${check.queueLimit ?? QUEUE_LIMIT} s of one wait for the machine's turn`)
  }
  const children = new Set()
  const results = []
  let failed = null
  let halted = null
  const ended = () => failed || halted
  const watch = setInterval(() => {
    const why = halt()
    if (why && !ended()) {
      halted = why
      for (const stopped of STOPS) stopped()
    }
  }, MASTER_MS)
  const lane = async stages => {
    for (const stage of stages) {
      if (ended()) return
      const started = await Promise.all(stage.map(async check => {
        const argv = typeof check.argv === 'function' ? await check.argv(check.words ?? []) : check.argv
        if (ended()) return null
        const says = check.says ?? (() => 'clean')
        const running = runCheck({ name: check.name, argv, says, limit: check.limit, queueLimit: check.queueLimit }, folder, children)
        ticket.update({ children: [...children] })
        let result = await running
        if (UNJUDGED.includes(result.code) && !ended()) {
          Object.assign(result, { hung: 'was judged by no pod', says: `no pod judged it (${lastLine(result.output, line => line.startsWith('pod: ')) ?? `exit ${result.code}`}): with a pod up (the pod-swarm skill, on the operator's yes), ask for the landing again` })
        }
        if (result.ok && check.own && !new RegExp(check.own, 'm').test(result.output)) {
          Object.assign(result, { ok: false, hung: 'was judged by nobody', says: `its own line (${check.own}) is not in what came back, which ends: ${lastLine(result.output, () => true) ?? 'with nothing'}` })
        }
        ticket.update({ children: [...children] })
        if (!ended()) console.log(`${result.ok ? 'passed' : 'FAILED'}  ${result.name}  ${result.seconds.toFixed(0)} s: ${result.says}`)
        results.push(result)
        if (!result.ok && !ended()) {
          failed = result
          for (const stopped of STOPS) stopped()
        }
        return result
      }))
      deleteStrays(root)
      if (started.includes(null)) return
    }
  }
  try {
    const { first, ...others } = lanes
    await lane(first)
    await Promise.all(Object.values(others).map(lane))
  } finally {
    clearInterval(watch)
    // A check stopped here goes on at its pod, its place taken, until it is stopped there
    if (ended() && !given) for (const id of runningFrom(root)) spawnSync(process.execPath, [path.join(root, 'scripts', 'pod.mjs'), 'stop', id], { cwd: root, timeout: 60e3, windowsHide: true })
  }
  // In the lanes' order, whatever order they ended in
  const order = Object.values(lanes).flat(2).map(check => check.name)
  results.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name))
  return { results, failed, halted }
}

// The commit's message with a paragraph of what each check printed, an older one taken away, before the trailers
const CHECKED = 'Checks run by land.mjs'
function messageWith (message, results, onto) {
  const paragraphs = message.replaceAll('\r\n', '\n').trim().split(/\n{2,}/).filter(paragraph => !paragraph.startsWith(CHECKED))
  const trailers = paragraphs.length > 1 && paragraphs.at(-1).split('\n').every(line => /^[A-Za-z-]+: \S/.test(line)) ? paragraphs.pop() : null
  const lines = results.map(result => `- ${result.name}: ${result.says} (${result.seconds.toFixed(0)} s)`)
  paragraphs.push(`${CHECKED} on ${short(onto)}, each once:\n${lines.join('\n')}`)
  if (trailers) paragraphs.push(trailers)
  return `${paragraphs.join('\n\n')}\n`
}

// --- A landing ---

function judge () {
  const base = git(['merge-base', 'HEAD', 'master'])
  const head = git(['rev-parse', 'HEAD'])
  const reverts = silentReverts(base, head, root)
  if (reverts.length > 0) throw new Error(`Refused before it waits in the queue: ${revertsSaid(reverts, base, head, root)}`)
}

function refuse (record, why, detail = '') {
  console.log(`\nREFUSED: ${why}${detail ? `\n${detail}` : ''}`)
  logLine(LANDINGS, { ...record, ended: at(Date.now()), outcome: 'refused', why })
  process.exitCode = 1
}

async function land ({ drop }) {
  const main = mainCheckout()
  if (path.resolve(root) === main) throw new Error('land.mjs lands a worktree\'s branch: run it from the task\'s worktree, not the main checkout')
  const branch = git(['branch', '--show-current'])
  if (!branch) throw new Error('the worktree stands on no branch')
  const dirty = git(['status', '--porcelain', '--untracked-files=no'])
  if (dirty) throw new Error(`commit the work first; uncommitted:\n${dirty}`)
  if (tryGit(['merge-base', '--is-ancestor', 'HEAD', 'master']).status === 0) throw new Error(`${branch} holds nothing master does not`)
  deleteStrays(root)
  judge()
  const files = changedFiles(git(['merge-base', 'HEAD', 'master']), 'HEAD')
  const lintAlone = files.every(isDoc) && unbuilt(files)
  if (!HERE && !lintAlone && !testChecks() && shared().length === 0 && !podsUp().some(pod => pod.name === 'landing') && !leftOf('landing') && !leftOf('shared')) throw new Error('no pod `landing` or `shared` is up and neither can be raised by a yes that holds, and every check of a landing but lint runs on one: ask the operator for `landing` (the pod-swarm skill, steps 2 and 3)')

  const record = { branch, checkout: root, pid: process.pid, session: process.env.CLAUDE_CODE_SESSION_ID, asked: at(Date.now()) }
  const ticket = takeTicket(record)
  console.log(`land.mjs, process ${process.pid} (stop it with its tree: taskkill /T /F /PID ${process.pid}); the log: ${path.join(LOGS, LANDINGS)}`)
  const stopped = signal => {
    for (const stop of STOPS) stop()
    refuse(record, `stopped by ${signal}`)
    ticket.drop()
    process.exit(130)
  }
  process.on('SIGINT', stopped)
  process.on('SIGTERM', stopped)
  // The pod the laws last ran on, and how long before now they began
  let lawsOn = null
  try {
    await waitForTurn(ticket)
    record.taken = at(Date.now())
    ticket.update({ taken: record.taken })
    console.log(`the landing is ${branch}'s, after ${seconds(Date.parse(record.taken) - Date.parse(record.asked))} s in the queue`)
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), `space-land-${branch.replaceAll(/[^\w-]+/g, '_')}-`))
    console.log(`each check's output: ${folder}`)
    const checks = {}
    for (let round = 1; ; round++) {
      const onto = git(['rev-parse', 'master'])
      const before = git(['rev-parse', 'HEAD'])
      if (tryGit(['merge-base', '--is-ancestor', onto, 'HEAD']).status !== 0) {
        const rebased = tryGit(['rebase', onto])
        if (rebased.status !== 0) {
          const files = git(['diff', '--name-only', '--diff-filter=U'])
          tryGit(['rebase', '--abort'])
          return refuse(record, `the rebase on master (${short(onto)}) stopped on a conflict`, `in:\n${files}\nRebase and resolve them, then ask again.`)
        }
        console.log(`rebased on master ${short(onto)}`)
      }
      if (git(['rev-parse', 'HEAD']) === onto) return refuse(record, 'the branch holds nothing master does not, once rebased')
      if (tryGit(['diff', '--quiet', before, 'HEAD', '--', 'pnpm-lock.yaml']).status !== 0) {
        execFileSync('pnpm install --offline --frozen-lockfile', { cwd: root, stdio: 'inherit', shell: true })
      }
      console.log(git(['diff', '--stat', onto, 'HEAD']))
      const owes = await owed(onto, 'HEAD')
      printOwed(owes, `master ${short(onto)}`)
      record.base = onto
      landing = null
      const halt = () => (git(['rev-parse', 'master']) !== onto ? 'master moved by hand under the landing' : null)
      const { results, failed, halted } = await runChecks(owes, folder, ticket, halt)
      const laws = results.find(result => result.name === 'pnpm test' && result.ok && onPod(result.output))
      if (laws) lawsOn = { pod: onPod(laws.output), since: Math.round(Date.now() / 1000 - laws.seconds) }
      for (const result of results) checks[result.name] = { seconds: Math.round(result.seconds), work: Math.round(result.work), ok: result.ok, round, ...(HERE || CHECKS[result.name]?.here ? { here: true } : {}), ...(result.hung ? { hung: result.hung } : {}) }
      record.checks = checks
      record.rounds = round
      if (failed) {
        console.log(`\n${failed.name} failed; its output (${failed.file}):\n${failure(failed)}`)
        return refuse(record, `${failed.name} ${failed.hung ?? 'failed'}`)
      }
      const moved = halted ?? halt()
      if (moved) {
        console.log(`\n${moved} (now ${short(git(['rev-parse', 'master']))})`)
        if (round === ROUNDS) return refuse(record, `${moved}, ${ROUNDS} rounds running`)
        console.log(`round ${round + 1}: rebasing on it and checking again`)
        continue
      }
      if (!ticket.stands()) return refuse(record, 'the landing\'s ticket was taken away by a waiter that judged it dead')

      // Every check passed: the message carries them, and master moves on
      const messageFile = path.join(folder, 'message.txt')
      fs.writeFileSync(messageFile, messageWith(git(['log', '-1', '--format=%B']), results, onto))
      git(['commit', '--amend', '--quiet', '-F', messageFile])
      const head = git(['rev-parse', 'HEAD'])
      const files = git(['diff', '--name-only', onto, head]).split('\n').filter(Boolean)
      const mainBranch = tryGit(['symbolic-ref', '--short', 'HEAD'], main).stdout.trim()
      if (mainBranch !== 'master') return refuse(record, `the main checkout (${main}) stands on ${mainBranch || 'no branch'}, not master`)
      // Porcelain's lines begin with a space where the index is clean, so its output is not trimmed
      const held = tryGit(['status', '--porcelain'], main).stdout.split('\n').filter(Boolean).map(line => line.slice(3).replace(/^"|"$/g, '').split(' -> ').pop())
      const touched = files.filter(file => held.includes(file))
      if (touched.length > 0) return refuse(record, 'the main checkout holds uncommitted changes to files this landing changes', touched.join('\n'))
      const merged = tryGit(['merge', '--ff-only', head], main)
      if (merged.status !== 0) {
        if (git(['rev-parse', 'master']) !== onto && round < ROUNDS) {
          console.log(`master moved by hand just before the fast-forward; round ${round + 1}`)
          continue
        }
        return refuse(record, 'the fast-forward of the main checkout was refused', `${merged.stdout}${merged.stderr}`)
      }
      record.landed = head
      console.log(`\nLANDED ${short(head)} on master (${main})`)
      break
    }

    if (tryGit(['diff', '--quiet', record.base, record.landed, '--', 'pnpm-lock.yaml'], main).status !== 0) {
      // Master has moved already: a package this machine has not checked yet is asked of the registry, and what fails here
      // is said and keeps no landing out of the log
      const installed = ['--offline --frozen-lockfile', '--frozen-lockfile'].some(how => spawnSync(`pnpm install ${how}`, { cwd: main, stdio: 'inherit', shell: true }).status === 0)
      if (!installed) console.log(`the packages of ${main} are behind its lockfile: run pnpm install --frozen-lockfile there`)
    }
    // A clean landing's outputs are in its commit message and landings.jsonl: its folder goes. A refused or
    // failed one keeps its folder, whose outputs say why (some 400 of them stood in the temporary folder by
    // 14.12.2026)
    fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    logLine(LANDINGS, { ...record, ended: at(Date.now()), outcome: 'landed' })
  } finally {
    ticket.drop()
  }
  // The laws' runs master now stands on come home, for the next new pod: the pod they were made on ends in minutes
  if (record.landed && lawsOn) spawnSync(process.execPath, [path.join(root, 'scripts', 'pod.mjs'), 'kept', lawsOn.pod, String(lawsOn.since)], { cwd: root, stdio: 'inherit', timeout: 5 * 60e3, windowsHide: true })
  if (drop && record.landed) dropTree(main)
}

function dropTree (main) {
  process.chdir(main)
  const dropped = spawnSync(process.execPath, [path.join(main, 'scripts', 'worktree.mjs'), 'drop', root], { cwd: main, encoding: 'utf8' })
  process.stdout.write(`${dropped.stdout}${dropped.stderr}`)
  if (dropped.status !== 0) console.log(`the worktree was not dropped: drop it from the main checkout with node scripts/worktree.mjs drop ${root}`)
}

// --- The words that read ---

function who () {
  const tickets = standing()
  if (tickets.length === 0) return console.log('No landing is asked for.')
  tickets.forEach((ticket, place) => {
    const state = place === 0 ? `LANDING since ${ticket.taken ?? '(taking it)'}` : `waits, ${place} ahead`
    console.log(`${state}: ${ticket.branch} (process ${ticket.pid}, ${ticket.checkout}), asked ${ticket.asked}`)
  })
}

function limits () {
  const records = readLog(LANDINGS)
  console.log(`Each check's limit from ${records.length} landings of ${path.join(LOGS, LANDINGS)}; one wait for the machine's turn ${QUEUE_LIMIT} s at most`)
  for (const [name, check] of Object.entries(CHECKS)) {
    const { seconds: limit, why } = limitOf(name, records, HERE || check.here)
    console.log(`  ${name.padEnd(16)} ${String(limit).padStart(5)} s  ${why}`)
  }
}

function log (hours) {
  const records = readLog(LANDINGS, Date.now() - hours * 3600 * 1000)
  console.log(`${records.length} landings over the last ${hours} h (${path.join(LOGS, LANDINGS)})`)
  const minutes = (from, to) => (from && to ? `${((Date.parse(to) - Date.parse(from)) / 60000).toFixed(1)} min` : '-')
  for (const record of records) {
    const checks = Object.entries(record.checks ?? {}).map(([name, check]) => `${name} ${check.seconds} s${check.ok ? '' : ' FAILED'}`).join(', ')
    console.log(`${record.ended}  ${record.outcome.padEnd(7)} ${record.branch}: waited ${minutes(record.asked, record.taken)}, held ${minutes(record.taken, record.ended)}` +
      `${record.why ? `; ${record.why}` : ''}${checks ? `; ${checks}` : ''}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [word, ...rest] = process.argv.slice(2)
  try {
    if (word === undefined || word === '--drop') await land({ drop: word === '--drop' })
    else if (word === 'owes') {
      const from = git(['merge-base', 'master', 'HEAD'])
      printOwed(await owed(from, null), `master's merge base ${short(from)}, the uncommitted files with it`)
    } else if (word === 'judge') {
      judge()
      console.log('nothing refuses the branch before the queue: it undoes no landing')
    } else if (word === 'who') who()
    else if (word === 'limits') limits()
    else if (word === 'log' && (rest.length === 0 || (rest[0] === '--hours' && Number(rest[1]) > 0))) log(rest.length ? Number(rest[1]) : 24)
    else {
      console.error('node scripts/land.mjs [--drop] | owes | judge | who | log [--hours 24] | limits')
      process.exitCode = 2
    }
  } catch (error) {
    console.error(error.message ?? error)
    process.exitCode = 2
  }
}
