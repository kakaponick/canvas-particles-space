// A branch that puts back text a landing on master replaced, a silent revert of another task's work: what
// land.mjs refuses before it takes a ticket (docs/checks.md, "A silent revert").
//
// 16.12.2026: a worktree branched at 78b58b7d ran `git reset --soft master` three landings later and committed;
// its tree kept 78b58b7d's text of every file those landings had changed, every check passed on the old text,
// and 2ed8728b landed undoing 95a8ca10, 9cce7e8b and cb10f461. Git sees such a branch's base as master's tip,
// so the landings it undoes are behind its base, never in its diff against master.
//
// The rule, hunk by hunk: for each file the branch's own commits change (base..HEAD), each hunk of each of the
// last LANDINGS commits of master's first-parent history at the base that touched it is undone when the base
// holds the hunk's new text, the branch's text no longer does, it holds the hunk's old text again, and of the
// hunk's own lines (blank ones aside) at least half those it added are fewer in the branch's text than in the
// base's and half those it took out more: a block the branch writes beside the landing's, ending as its context
// does, gives the old text back at another place but leaves the landing's lines standing. A landing is undone
// when UNDONE of its hunks, in all the files it changed, are: a line a later task takes out of a file is one
// hunk of the landing that wrote it, which a task's own work does every day. A hunk later landings changed
// again is no longer in the base and is never counted; a landing after the base is not the base's, so a branch
// that changes other lines of a file master changed since is never counted either, nor an edit that undoes the
// branch's own commit. An undo that is meant names the landing's hash in one of the branch's commit messages.
import { execFileSync } from 'node:child_process'

// The landings looked back over, per file: master took some 50 a day in December 2026, so this reaches back days
const LANDINGS = 400
// The share of a landing's hunks put back that undoes it. 16.12.2026, each of master's last 300 first-parent
// commits judged against its parent: 2ed8728b put back 11 of 12, 3 of 3 and 36 of 38; every other commit 1 of
// 2 at most, 1 of 36 to 1 of 441 the most of them
const UNDONE = 2 / 3

function gitOut (args, cwd, input) {
  return execFileSync('git', args, { cwd, input, maxBuffer: 1 << 30, stdio: ['pipe', 'pipe', 'pipe'] })
}

// Each path's text at a commit, null where it has none, in one `git cat-file --batch`
function textsAt (commit, files, cwd) {
  const out = gitOut(['cat-file', '--batch'], cwd, files.map(file => `${commit}:${file}\n`).join(''))
  const texts = new Map()
  let at = 0
  for (const file of files) {
    const end = out.indexOf(10, at)
    const header = out.subarray(at, end).toString('utf8').split(' ')
    at = end + 1
    if (header[1] !== 'blob') {
      texts.set(file, null)
      continue
    }
    const size = Number(header[2])
    texts.set(file, `\n${out.subarray(at, at + size).toString('utf8').replaceAll('\r\n', '\n')}\n`)
    at += size + 1
  }
  return texts
}

// The hunks of each landing over the files, as { sha, subject, file, before, after } blocks of whole lines
function landingHunks (base, files, cwd) {
  const log = gitOut(['log', '--first-parent', '--no-merges', '--no-renames', '--unified=3', '-p', `--max-count=${LANDINGS}`,
    '--format=%x00%H%x09%s', base, '--', ...files], cwd).toString('utf8').replaceAll('\r\n', '\n')
  const hunks = []
  for (const entry of log.split('\0').slice(1)) {
    const [head, ...lines] = entry.split('\n')
    const [sha, subject] = head.split('\t')
    let file = null
    let hunk = null
    const close = () => {
      // A hunk one side of which holds the other (lines added at a file's end, or taken from it) says nothing
      // by its text: the branch's edit inside what it added would read as its undoing
      const before = hunk?.before.join('\n')
      const after = hunk?.after.join('\n')
      const distinct = lines => [...new Set(lines.filter(line => line.trim()))]
      if (hunk && before && after && !`\n${after}\n`.includes(`\n${before}\n`) && !`\n${before}\n`.includes(`\n${after}\n`)) {
        hunks.push({ sha, subject, file, before, after, added: distinct(hunk.added), removed: distinct(hunk.removed) })
      }
      hunk = null
    }
    for (const line of lines) {
      if (line.startsWith('diff --git ')) {
        close()
        file = null
      } else if (line.startsWith('+++ ')) file = line === '+++ /dev/null' ? null : line.slice(6)
      else if (line.startsWith('@@')) {
        close()
        if (file) hunk = { before: [], after: [], added: [], removed: [] }
      } else if (hunk) {
        if (line.startsWith(' ')) {
          hunk.before.push(line.slice(1))
          hunk.after.push(line.slice(1))
        } else if (line.startsWith('-')) {
          hunk.before.push(line.slice(1))
          hunk.removed.push(line.slice(1))
        } else if (line.startsWith('+')) {
          hunk.after.push(line.slice(1))
          hunk.added.push(line.slice(1))
        }
      }
    }
    close()
  }
  return hunks
}

const holds = (text, block) => text !== null && text.includes(`\n${block}\n`)

// How many times a text holds each of its lines, counted once a text
function countsOf (text, counted) {
  if (!counted.has(text)) {
    const counts = new Map()
    for (const line of text.split('\n')) counts.set(line, (counts.get(line) ?? 0) + 1)
    counted.set(text, counts)
  }
  const counts = counted.get(text)
  return line => counts.get(line) ?? 0
}

// Each landing's hunks across all its files, in one `git show`
function hunksOf (shas, cwd) {
  const out = gitOut(['show', '--no-renames', '--unified=3', '--format=%x00%H', ...shas], cwd).toString('utf8')
  return new Map(out.split('\0').slice(1).map(entry => [entry.slice(0, 40), (entry.match(/^@@/gm) ?? []).length]))
}

// The landings the branch's own commits (base..head) undo, newest first: [{ sha, subject, undone, hunks, files }],
// `undone` of the landing's `hunks` in all its files put back, at least UNDONE of them, in `files`
export function silentReverts (base, head, cwd) {
  const files = gitOut(['diff', '--name-only', '--no-renames', base, head], cwd).toString('utf8').split('\n').filter(Boolean)
  if (files.length === 0) return []
  // land.mjs's paragraph of its checks names the commit they ran on, which is no undo
  const meant = gitOut(['log', '--format=%B%x00', `${base}..${head}`], cwd).toString('utf8').replaceAll('\r\n', '\n')
    .split(/\n{2,}|\0/).filter(paragraph => !paragraph.trim().startsWith('Checks run by land.mjs')).join('\n')
  const before = textsAt(base, files, cwd)
  const after = textsAt(head, files, cwd)
  const found = new Map()
  const counted = new Map()
  for (const hunk of landingHunks(base, files, cwd)) {
    if (meant.includes(hunk.sha.slice(0, 7))) continue
    const was = before.get(hunk.file)
    const is = after.get(hunk.file)
    if (!holds(was, hunk.after) || holds(is, hunk.after) || !holds(is, hunk.before)) continue
    const [wasCount, isCount] = [was, is].map(text => countsOf(text, counted))
    const gone = hunk.added.filter(line => isCount(line) < wasCount(line)).length
    const back = hunk.removed.filter(line => isCount(line) > wasCount(line)).length
    if (gone * 2 < hunk.added.length || back * 2 < hunk.removed.length) continue
    const entry = found.get(hunk.sha) ?? { sha: hunk.sha, subject: hunk.subject, undone: 0, hunks: 0, files: new Set() }
    entry.undone++
    entry.files.add(hunk.file)
    found.set(hunk.sha, entry)
  }
  if (found.size === 0) return []
  const totals = hunksOf([...found.keys()], cwd)
  for (const entry of found.values()) entry.hunks = totals.get(entry.sha)
  return [...found.values()].filter(entry => entry.undone >= UNDONE * entry.hunks).map(entry => ({ ...entry, files: [...entry.files] }))
}

// The refusal's text: each landing undone with its files, and how to carry the branch's own diff over
export function revertsSaid (reverts, base, head, cwd) {
  const short = sha => sha.slice(0, 8)
  const lines = reverts.map(entry => `  ${short(entry.sha)} "${entry.subject}": ${entry.undone} of its ${entry.hunks} hunks, in ${entry.files.join(', ')}`)
  // The oldest landing undone: the branch's text is likely of the commit before it, its true base
  const oldest = reverts.at(-1).sha
  const own = gitOut(['diff', '--name-only', '--no-renames', base, head], cwd).toString('utf8').split('\n').filter(Boolean)
  const undoing = new Set(reverts.flatMap(entry => entry.files))
  const kept = own.filter(file => !undoing.has(file))
  return [
    `the branch's text puts back what ${reverts.length} landing${reverts.length === 1 ? '' : 's'} of master replaced, a silent revert:`,
    ...lines,
    'Carry the branch\'s own diff onto master instead of its old text. It was likely made on the commit before the',
    'oldest landing it undoes, so, on a new branch from master:',
    `  git diff ${short(oldest)}^ ${short(head)} -- <the task's own files> > own.patch && git apply -3 own.patch`,
    `Of the ${own.length} files the branch changes, those that undo nothing: ${kept.join(', ') || 'none'}.`,
    'An undo that is meant names the landing\'s hash in a commit message of the branch.'
  ].join('\n')
}
