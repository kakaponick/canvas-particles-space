#!/usr/bin/env node
// What an agent reads is read in one call (docs/physics_plan/g_structure.md, G11): CLAUDE.md, in context on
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
  'CLAUDE.md': 'G11, last: its rules stay, their mechanics go behind pointers',
  'docs/scene.md': 'G11: a file to each subsystem, docs/scene/<subsystem>.md',
  '.claude/skills/space-scene/references/friction.md': 'G11: an entry whose piece exists leaves, the rest by section'
}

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
    if (faults.length > 0) problems.push(`${file}: ${faults.join('; ')}; cut it by what its readers reach it for (scripts/doc_sizes.mjs says how)`)
    if (bytes > largest.bytes) largest = { file, bytes }
  }
}
for (const line of waiting) console.log(`doc sizes: ${line}`)
if (problems.length > 0) {
  for (const line of problems) console.error(`doc sizes: ${line}`)
  process.exit(1)
}
console.log(`doc sizes: ${files.length} agent docs, ${waiting.length} waiting for their cut, every other within its bounds, the largest ${largest.file} at ${(largest.bytes / KB).toFixed(1)} KB`)
