#!/usr/bin/env node
// What an agent reads is read in one call (G11 of the physics plan, landed: `git log --grep G11`): CLAUDE.md, in context on
// every turn of every agent, holds at most 16 KB; every other Markdown file an agent is pointed at (docs/,
// each skill of .claude/skills/, films/README.md, public/index.md) at most 40 KB, which the Read tool shows
// whole; and no line of any of them is over 1 000 characters. `pnpm lint` runs this.
//
// A file past its bound is cut by what its readers reach it for, a file to each branch, its pointer worded by
// that branch (the writing-for-agents skill), never trimmed to pass. A file still waiting for its cut is in
// WAITING with the package that cuts it: it is named and passes; once it holds its bounds it leaves the list,
// and this fails until it does, so the list holds only what is still to do.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const KB = 1024
const ALWAYS_LOADED = { file: 'CLAUDE.md', most: 16 * KB }
const MOST = 40 * KB
const LONGEST_LINE = 1000

const WAITING = {
}

// What CLAUDE.md sends an agent to read before a change of a kind, in one sitting: the files' sum has a bound too,
// since a file cut in two is read as before. `largest` stands for the one file of a folder the change touches,
// taken at its largest. A set past its bound is cut like a file: by what that reader does not reach for. The rules one
// component keeps go to the head of its file, which the doc names
const SKILL = '.claude/skills/space-scene'
const SETS = [
  { change: 'a law of the field\'s step', most: 160 * KB, files: ['CLAUDE.md', `${SKILL}/references/friction.md`, `${SKILL}/references/friction/scene.md`, 'docs/render.md', 'docs/scene.md', 'docs/checks.md', 'docs/step_cost.md'], largest: 'docs/scene' },
  { change: 'the composite', most: 160 * KB, files: ['CLAUDE.md', `${SKILL}/references/friction.md`, `${SKILL}/references/friction/scene.md`, 'docs/render.md', 'docs/scene.md', 'docs/checks.md', 'docs/composite_cost.md'], largest: 'docs/scene' },
  { change: 'a setting', most: 64 * KB, files: ['CLAUDE.md', 'docs/settings.md', 'docs/ux.md', `${SKILL}/SKILL.md`, `${SKILL}/references/knobs.md`] },
  { change: 'film code', most: 64 * KB, files: ['CLAUDE.md', `${SKILL}/references/friction.md`, `${SKILL}/references/friction/films.md`, 'docs/films.md'], largest: 'docs/film_rules' }
]

const markdown = dir => {
  const at = path.join(root, dir)
  if (!fs.existsSync(at)) return []
  return fs.readdirSync(at, { recursive: true })
    .map(file => path.join(dir, String(file)).replaceAll(path.sep, '/'))
    .filter(file => file.endsWith('.md'))
}
const files = [...new Set([
  ALWAYS_LOADED.file, 'films/README.md', 'public/index.md',
  ...markdown('docs'),
  ...fs.readdirSync(path.join(root, '.claude', 'skills')).flatMap(skill => markdown(path.join('.claude', 'skills', skill)))
])].filter(file => fs.existsSync(path.join(root, file))).sort()

const problems = []
const waiting = []
let largest = { file: '', bytes: 0 }
for (const file of files) {
  // Sizes as git keeps them: a working copy's CRLF counts as LF
  const text = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n')
  const bytes = Buffer.byteLength(text)
  const most = file === ALWAYS_LOADED.file ? ALWAYS_LOADED.most : MOST
  const faults = []
  if (bytes > most) faults.push(`${(bytes / KB).toFixed(1)} KB, past ${most / KB} KB`)
  const long = text.split('\n').map((line, index) => ({ line: index + 1, length: [...line].length })).filter(({ length }) => length > LONGEST_LINE)
  if (long.length > 0) faults.push(`${long.length} line${long.length > 1 ? 's' : ''} over ${LONGEST_LINE} characters (line ${long.slice(0, 5).map(({ line, length }) => `${line}: ${length}`).join(', ')}${long.length > 5 ? ', ...' : ''})`)
  if (WAITING[file]) {
    if (faults.length > 0) waiting.push(`${file}: ${faults.join('; ')}; waits for ${WAITING[file]}`)
    else problems.push(`${file} holds its bounds now: take it out of WAITING in scripts/doc_sizes.mjs`)
  } else {
    if (faults.length > 0) problems.push(`${file}: ${faults.join('; ')}; ${bytes > most ? 'move what one kind of its readers reaches for into a file of its own and leave a pointer to it here: words trimmed, or a figure put in another doc, to get under the bound are no cut' : 'cut the line at its subjects, an item to each'}`)
    if (bytes > largest.bytes) largest = { file, bytes }
  }
}
const sizeOf = file => (fs.existsSync(path.join(root, file)) ? Buffer.byteLength(fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n')) : 0)
const read = []
for (const set of SETS) {
  const parts = set.files.map(file => ({ file, bytes: sizeOf(file) }))
  if (set.largest) parts.push(markdown(set.largest).map(file => ({ file, bytes: sizeOf(file) })).sort((a, b) => b.bytes - a.bytes)[0] ?? { file: set.largest, bytes: 0 })
  const sum = parts.reduce((all, part) => all + part.bytes, 0)
  read.push(`${set.change} ${(sum / KB).toFixed(0)} of ${set.most / KB} KB`)
  if (sum > set.most) problems.push(`what an agent reads before a change to ${set.change} is ${(sum / KB).toFixed(1)} KB, past ${set.most / KB} KB: ${parts.sort((a, b) => b.bytes - a.bytes).map(part => `${part.file} ${(part.bytes / KB).toFixed(1)}`).join(', ')}; take out of the file your change grew what this reader does not reach for (history and run numbers are the commit's; another reader's part goes to a file of its own, off this list)`)
}
for (const line of waiting) console.log(`doc sizes: ${line}`)
if (problems.length > 0) {
  for (const line of problems) console.error(`doc sizes: ${line}`)
  process.exit(1)
}
console.log(`doc sizes: ${files.length} agent docs, ${waiting.length} waiting for their cut, every other within its bounds, the largest ${largest.file} at ${(largest.bytes / KB).toFixed(1)} KB; read before a change: ${read.join(', ')}`)
