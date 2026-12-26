#!/usr/bin/env node
// Keeps what an agent reads from filling with history. `pnpm lint` runs it, and land.mjs before a landing waits.
//
//   node scripts/doc_rot.mjs            the checks; exits 1 with what to do under each one that fails
//   node scripts/doc_rot.mjs --counts   each counter's sum now and at the base, failing nothing
//
// A doc says what holds now; how it got there is the commit's. Each check holds one way the docs took history in:
// - A counter is a sum over the docs that may not rise above the base's, the commit this branch left master at
//   (`git merge-base HEAD master`; a pod, which has no master of ours, is told it by SPACE_BASE): the dates and the package ids in the rule docs, the paragraphs of docs/scene/
//   over 600 characters, the lines of prose in a ledger's **Now**. A sum, so text moved between docs counts as
//   before, and nobody is asked to cut another's text: only what the change itself adds is refused.
// - A word of the operator that was lifted is named nowhere (LIFTED): its traces in the docs and the code are
//   listed until they are gone.
// - A path a doc names exists, and an id a law or a lab scene waits for has its line in docs/physics_plan.md.
// - CLAUDE.md states no duration: how long the machine takes is what a command prints.
//
// A check is added here with what to do in its own message, a counter where the docs do not hold the rule yet.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { paragraphsOf } from './sentences.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// A word of the operator that no longer stands: the phrase its traces carry, and what a trace becomes. The change
// that lifts a word enters it here, and lint then names every trace for that change to take out
const LIFTED = [
  { word: /word of 13\.12\.2026/, was: 'no tests', now: 'say only what is owed ("not run", "not measured"), with no date and no word' }
]
// A trace inside a shader's text, where taking it out sends every driver the text to compile anew: it leaves with
// the next change to that text, and this fails once it has, so the list holds only what is still there
const IN_SHADER_TEXT = ['src/lib/line_shaders.ts', 'src/lib/step_kerr.ts']
const PARAGRAPH = 600

const markdown = dir => {
  const at = path.join(root, dir)
  if (!fs.existsSync(at)) return []
  return fs.readdirSync(at, { recursive: true })
    .map(file => path.join(dir, String(file)).replaceAll(path.sep, '/'))
    .filter(file => file.endsWith('.md'))
}
// What an agent is pointed at: doc_sizes.mjs holds the same files to their sizes
export const isAgentDoc = file => file.endsWith('.md') && (file === 'CLAUDE.md' || file === 'films/README.md' || file === 'public/index.md' ||
  file.startsWith('docs/') || /^\.claude\/skills\/[^/]+\//.test(file))
export const agentDocs = () => [...new Set([
  'CLAUDE.md', 'films/README.md', 'public/index.md',
  ...markdown('docs'),
  ...fs.readdirSync(path.join(root, '.claude', 'skills')).flatMap(skill => markdown(path.join('.claude', 'skills', skill)))
])].filter(file => fs.existsSync(path.join(root, file))).sort()

const isLedger = file => /^docs\/\w+_cost\.md$/.test(file)
const isFriction = file => file.includes('/references/friction')
// The rule docs: CLAUDE.md is the home of the operator's dated words, the plan of the ids, a ledger's row of the
// day it was measured, and a friction entry's heading carries its day another way
const isRuleDoc = file => isAgentDoc(file) && file !== 'CLAUDE.md' && file !== 'docs/physics_plan.md' && !isLedger(file)

const found = (text, pattern) => text.match(pattern) ?? []
// A ledger's prose under **Now**, down to **What sets it** or the next heading: its rows of a table are free
function nowProse (text) {
  const lines = []
  let open = false
  for (const line of text.split('\n')) {
    if (/^\*\*Now\b/.test(line)) open = true
    else if (/^\*\*(What sets it|Open)\b/.test(line) || /^#{1,6}\s/.test(line)) open = false
    if (open && line.trim() && !line.startsWith('|') && !line.startsWith('```')) lines.push(line.trim())
  }
  return lines
}

const COUNTERS = [
  {
    name: 'dates',
    of: file => isRuleDoc(file),
    items: text => found(text, /\b\d{2}\.\d{2}\.\d{4}\b/g),
    todo: 'Say what holds now, without the day it came: the date goes into the commit message. A dated word of the operator stands in CLAUDE.md alone; a simplification\'s dated yes over its code.'
  },
  {
    name: 'package ids',
    of: file => isRuleDoc(file) && !isFriction(file),
    items: text => found(text, /\b[C-GQ]\d{1,2}[a-z]?\b/g),
    todo: 'Name the law, the function or the file, which a reader can find: a package\'s id goes into the commit message (`git log --grep <id>` finds it), a law that waits into "Laws waiting" of docs/physics_plan.md.'
  },
  {
    name: `paragraphs over ${PARAGRAPH} characters in docs/scene/`,
    of: file => file.startsWith('docs/scene/') && file.endsWith('.md'),
    items: text => paragraphsOf(text).filter(paragraph => [...paragraph.text].length > PARAGRAPH).map(paragraph => `${paragraph.text.slice(0, 60)}...`),
    todo: `Cut the paragraph at its subjects, an item to each (docs/scene.md gives a law's shape); \`node scripts/sentences.mjs --longest <file> ${PARAGRAPH}\` lists a file's.`
  },
  {
    name: 'lines of prose in a ledger\'s **Now**',
    of: isLedger,
    items: nowProse,
    todo: 'A change\'s numbers replace the scene\'s row or lines in **Now**, never stand beside them: the numbers before go into the commit message (`git log -p <ledger>` keeps them). A new scene is a row of the table.'
  }
]

function tryGit (args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 })
  } catch {
    return null
  }
}
const read = file => (fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n') : '')

// What a change gained over the base, by counter: only the files it touched are read at both
function counters () {
  const base = process.env.SPACE_BASE ?? tryGit(['merge-base', 'HEAD', 'master'])?.trim()
  if (!base) return { base: null, results: [] }
  const lines = args => (tryGit(args) ?? '').split('\n').map(line => line.trim()).filter(Boolean)
  const touched = [...new Set([...lines(['diff', '--name-only', base]), ...lines(['ls-files', '--others', '--exclude-standard'])])].filter(isAgentDoc)
  const before = Object.fromEntries(touched.map(file => [file, (tryGit(['show', `${base}:${file}`]) ?? '').replace(/\r\n/g, '\n')]))
  const results = COUNTERS.map(counter => {
    let gained = 0
    const where = []
    for (const file of touched.filter(counter.of)) {
      const was = counter.items(before[file])
      const is = counter.items(read(file))
      gained += is.length - was.length
      if (is.length <= was.length) continue
      // What this file holds more of than it did: each item less the times the base had it
      const left = new Map()
      for (const item of was) left.set(item, (left.get(item) ?? 0) + 1)
      const fresh = is.filter(item => {
        const had = left.get(item) ?? 0
        if (had > 0) left.set(item, had - 1)
        return had === 0
      })
      where.push(`  ${file}: ${was.length} -> ${is.length}${fresh.length > 0 ? `, new: ${[...new Set(fresh)].slice(0, 8).join(', ')}` : ''}`)
    }
    return { counter, gained, where }
  })
  return { base, results }
}

function sums () {
  const docs = agentDocs()
  const base = process.env.SPACE_BASE ?? tryGit(['merge-base', 'HEAD', 'master'])?.trim()
  const atBase = base ? (tryGit(['ls-tree', '-r', '--name-only', base]) ?? '').split('\n').map(line => line.trim()).filter(isAgentDoc) : []
  for (const counter of COUNTERS) {
    const now = docs.filter(counter.of).reduce((sum, file) => sum + counter.items(read(file)).length, 0)
    const was = atBase.filter(counter.of).reduce((sum, file) => sum + counter.items((tryGit(['show', `${base}:${file}`]) ?? '').replace(/\r\n/g, '\n')).length, 0)
    console.log(`doc rot: ${counter.name}: ${now}${base ? ` (the base ${base.slice(0, 8)}: ${was})` : ''}`)
  }
}

// Where the lifted words still stand: the docs and the code an agent reads
function lifted () {
  const files = [
    ...agentDocs(),
    ...['src', 'scripts', 'mcp', '.claude/hooks', '.claude/agents'].flatMap(dir => {
      const at = path.join(root, dir)
      if (!fs.existsSync(at)) return []
      return fs.readdirSync(at, { recursive: true }).map(file => path.join(dir, String(file)).replaceAll(path.sep, '/')).filter(file => /\.(ts|tsx|mjs|cjs|js|md)$/.test(file))
    })
  ].filter(file => file !== 'scripts/doc_rot.mjs')
  const traces = []
  for (const file of IN_SHADER_TEXT) {
    if (!LIFTED.some(({ word }) => word.test(read(file)))) traces.push({ file, line: 0, was: 'its trace is gone: take the file out of IN_SHADER_TEXT in scripts/doc_rot.mjs', now: LIFTED[0].now })
  }
  for (const file of files.filter(file => !IN_SHADER_TEXT.includes(file))) {
    const text = read(file)
    for (const { word, was, now } of LIFTED) {
      if (!word.test(text)) continue
      text.split('\n').forEach((line, index) => {
        if (word.test(line)) traces.push({ file, line: index + 1, was, now })
      })
    }
  }
  return traces
}

// A path a doc names in backticks, from the repository's root or, in a skill, from the skill's own folder: a
// pattern, a placeholder or a folder is let through
const PATH = /`((?:docs|scripts|src|mcp|films|public|\.claude)\/[\w./-]+\.\w+)`/g
function deadPaths () {
  const dead = []
  for (const file of agentDocs()) {
    const text = read(file)
    text.split('\n').forEach((line, index) => {
      for (const [, named] of line.matchAll(PATH)) {
        const skill = /^\.claude\/skills\/[^/]+\//.exec(file)?.[0]
        if (!fs.existsSync(path.join(root, named)) && !(skill && fs.existsSync(path.join(root, skill, named)))) dead.push(`  ${file}:${index + 1} names \`${named}\``)
      }
    })
  }
  return dead
}

// The ids the laws and the labs wait for, each with its line under "Laws waiting"
function waitingIds () {
  const plan = read('docs/physics_plan.md')
  const register = /^## Laws waiting\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(plan)?.[1]
  if (register === undefined) return []
  const named = new Map()
  const scripts = [...fs.readdirSync(path.join(root, 'scripts', 'laws')).map(file => `scripts/laws/${file}`), 'scripts/mirrors/rows.mjs', 'scripts/lab.mjs',
    ...(fs.existsSync(path.join(root, 'scripts', 'lab')) ? fs.readdirSync(path.join(root, 'scripts', 'lab')).map(file => `scripts/lab/${file}`) : [])]
    .filter(file => /\.(mjs|js)$/.test(file) && fs.existsSync(path.join(root, file)))
  for (const file of scripts) {
    for (const [, id] of read(file).matchAll(/\bwaiting\(\s*'([A-Z]\d+[a-z]?)'|\bwaits:\s*'([A-Z]\d+[a-z]?)'/g).map(match => [match[0], match[1] ?? match[2]])) {
      if (!named.has(id)) named.set(id, file)
    }
  }
  return [...named].filter(([id]) => !new RegExp(`^- \\*\\*${id}\\b`, 'm').test(register)).map(([id, file]) => `  ${id}, which ${file} waits for`)
}

// A friction entry says what is still missing and where: its story is the commit's (friction.md gives the shape)
function frictionShape () {
  const odd = []
  for (const file of agentDocs().filter(file => /\/references\/friction\/[^/]+\.md$/.test(file))) {
    let entry = false
    read(file).split('\n').forEach((line, index) => {
      if (line.startsWith('### ')) entry = true
      else if (entry && /^- /.test(line) && !/^- (Missing|Where):/.test(line)) odd.push(`  ${file}:${index + 1}: ${line.slice(0, 50)}`)
    })
  }
  return odd
}

const DURATION = /\b\d[\d ]*(?:\s+to\s+\d+)?\s+(?:seconds?|minutes?|hours?|ms|min)\b/g
function durations () {
  const stated = []
  read('CLAUDE.md').split('\n').forEach((line, index) => {
    for (const match of line.match(DURATION) ?? []) stated.push(`  CLAUDE.md:${index + 1}: ${match}`)
  })
  return stated
}

function main () {
  if (process.argv.includes('--counts')) return sums()
  const problems = []
  const { base, results } = counters()
  for (const { counter, gained, where } of results) {
    if (gained > 0) problems.push(`the docs gained ${gained} ${counter.name} over the base ${base.slice(0, 8)}:\n${where.join('\n')}\n  ${counter.todo} The count is the docs' sum: text moved between docs counts as before, and taking as many out elsewhere in your change passes too.`)
  }
  const traces = lifted()
  if (traces.length > 0) {
    problems.push(`a word of the operator that was lifted is still named (LIFTED in scripts/doc_rot.mjs):\n${traces.map(trace => `  ${trace.file}:${trace.line} (${trace.was})`).join('\n')}\n  In each, ${traces[0].now}.`)
  }
  const dead = deadPaths()
  if (dead.length > 0) problems.push(`a doc names a file that is not there:\n${dead.join('\n')}\n  Name the file as it stands now, or take the pointer out; a file that was deleted is found by \`git log -- <path>\`, said in words and not as a path.`)
  const ids = waitingIds()
  if (ids.length > 0) problems.push(`a law waits for an id with no line under "Laws waiting" of docs/physics_plan.md:\n${ids.join('\n')}\n  Add the id's line there (what is to hold, and what waits on it), or enter the law as holding.`)
  const stated = durations()
  if (stated.length > 0) problems.push(`CLAUDE.md states how long something takes:\n${stated.join('\n')}\n  Name the command that prints it instead (\`land.mjs log\`, \`turn.mjs waits\`): a figure of the machine written down goes stale.`)

  const odd = frictionShape()
  if (odd.length > 0) problems.push(`a friction entry holds more than what is missing and where:\n${odd.join('\n')}\n  Keep its \`- Missing:\` and \`- Where:\` lines; what was wanted, what came and why go into the commit message.`)

  if (problems.length > 0) {
    for (const problem of problems) console.error(`doc rot: ${problem}`)
    process.exit(1)
  }
  console.log(`doc rot: ${base ? `nothing gained over the base ${base.slice(0, 8)}` : 'no master to count against, the counters left out'}; no lifted word named, every path a doc names stands, every waiting id has its line`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
