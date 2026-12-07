#!/usr/bin/env node
// Proves a cut of a document: takes every sentence of a file before and after, and prints those that are in
// one and not in the other. A cut that rewords nothing prints only what was written on purpose (a heading, a
// list's lead-in), and no sentence of the file before.
//
//   node scripts/sentences.mjs <before> <after>
//   node scripts/sentences.mjs --against <commit> <file>    the file at that commit against the file now
//   node scripts/sentences.mjs --longest <file> [<chars>]   its longest paragraph, and those over <chars>
//
// After a rebase over someone's cut of a file you edited, take their file and run --against <your commit>:
// what it prints first is what your edit said and their file lacks, to be put under the heading it belongs to.
//
// What it takes as one sentence:
// - A heading, a list's item and a paragraph each hold whole sentences; lines wrapped under one are joined.
// - An item nested under another runs on from it, so a sentence laid out as a list is one sentence still.
// - A sentence is cut again at each semicolon outside brackets, so a clause given an item of its own is found.
// - The marks of bold, a sentence's closing mark and the case of its first letter are not compared.
// A paragraph, for --longest, is a heading, an item or a run of lines, with its marker and without its wrap.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import process from 'node:process'

const HEADING = /^#{1,6}\s+/
const ITEM = /^(\s*)(?:[-*]|\d+\.)\s+/

// The file's paragraphs: { kind, depth, text }, the text with its marker, wrapped lines joined
export function paragraphsOf (text) {
  const paragraphs = []
  let open = null
  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) { open = null; continue }
    const item = ITEM.exec(line)
    if (HEADING.test(line)) {
      paragraphs.push({ kind: 'heading', depth: 0, text: line.trim() })
      open = null
    } else if (item) {
      open = { kind: 'item', depth: item[1].length, text: line.trim() }
      paragraphs.push(open)
    } else if (open) {
      open.text += ' ' + line.trim()
    } else {
      open = { kind: 'paragraph', depth: 0, text: line.trim() }
      paragraphs.push(open)
    }
  }
  return paragraphs
}

// A sentence's clauses: cut at each semicolon that stands outside brackets
function clausesOf (sentence) {
  const clauses = []
  let depth = 0
  let from = 0
  for (let at = 0; at < sentence.length; at++) {
    const mark = sentence[at]
    if (mark === '(' || mark === '[') depth++
    else if (mark === ')' || mark === ']') depth = Math.max(0, depth - 1)
    else if (mark === ';' && depth === 0 && sentence[at + 1] === ' ') {
      clauses.push(sentence.slice(from, at))
      from = at + 2
    }
  }
  clauses.push(sentence.slice(from))
  return clauses
}

// A sentence as it is compared, and as it is printed
const plain = clause => {
  const shown = clause.replace(/\s+/g, ' ').trim().replace(/[.;:,]+$/, '')
  return { plain: shown.charAt(0).toLowerCase() + shown.slice(1), shown }
}

// Every sentence of a text, as the header says one is taken
export function sentencesOf (text) {
  const runs = []
  for (const { kind, depth, text: words } of paragraphsOf(text)) {
    const bare = words.replace(HEADING, '').replace(ITEM, '').replace(/\*\*/g, '')
    if (kind === 'item' && depth > 0 && runs.length > 0) runs[runs.length - 1] += ' ' + bare
    else runs.push(bare)
  }
  return runs
    .flatMap(run => run.split(/(?<=[.!?][)"']?)\s+(?=[A-Z0-9`"'([])/))
    .flatMap(clausesOf)
    .map(plain)
    .filter(sentence => sentence.plain)
}

// How many times a text holds each sentence
function count (sentences) {
  const counts = new Map()
  for (const { plain, shown } of sentences) {
    const held = counts.get(plain)
    if (held) held.times++
    else counts.set(plain, { times: 1, shown })
  }
  return counts
}

// What one side holds more of than the other, in the order it stands there
function missing (from, other) {
  const lines = []
  for (const [sentence, { times, shown }] of from) {
    const more = times - (other.get(sentence)?.times ?? 0)
    if (more > 0) lines.push(shown + (more > 1 ? `  (${more} times)` : ''))
  }
  return lines
}

function compare (before, after, names) {
  const was = sentencesOf(before)
  const is = sentencesOf(after)
  const gone = missing(count(was), count(is))
  const added = missing(count(is), count(was))
  console.log(`${was.length} sentences in ${names[0]}, ${is.length} in ${names[1]}`)
  console.log(`\nIn the first and not in the second: ${gone.length}`)
  for (const line of gone) console.log(`< ${line}`)
  console.log(`\nIn the second and not in the first: ${added.length}`)
  for (const line of added) console.log(`> ${line}`)
}

function longest (file, limit) {
  const paragraphs = paragraphsOf(readFileSync(file, 'utf8'))
  const over = paragraphs.filter(paragraph => paragraph.text.length > limit)
  const most = Math.max(0, ...paragraphs.map(paragraph => paragraph.text.length))
  console.log(`${paragraphs.length} paragraphs in ${file}, the longest ${most} characters, ${over.length} over ${limit}`)
  for (const paragraph of over) console.log(`${paragraph.text.length}  ${paragraph.text.slice(0, 80)}`)
}

function main () {
  const args = process.argv.slice(2)
  if (args[0] === '--against' && args.length === 3) {
    // Git names a path from the repository's root with forward slashes
    const root = execFileSync('git', ['rev-parse', '--show-prefix'], { encoding: 'utf8' }).trim()
    const before = execFileSync('git', ['show', `${args[1]}:${root}${args[2].replaceAll('\\', '/')}`],
      { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    compare(before, readFileSync(args[2], 'utf8'), [`${args[2]} at ${args[1]}`, 'the file now'])
  } else if (args[0] === '--longest' && args.length >= 2) {
    longest(args[1], Number(args[2] ?? 600))
  } else if (args.length === 2 && !args[0].startsWith('--')) {
    compare(readFileSync(args[0], 'utf8'), readFileSync(args[1], 'utf8'), args)
  } else {
    console.error('node scripts/sentences.mjs <before> <after> | --against <commit> <file> | --longest <file> [<chars>]')
    process.exit(2)
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) main()
