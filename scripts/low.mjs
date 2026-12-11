#!/usr/bin/env node
// A check run below normal priority, its exit status handed back as its own:
//
//   node scripts/low.mjs pnpm build
//   node scripts/low.mjs node scripts/lab.mjs shaders
//
// for a build, a lint or a lab while the machine is loaded or the operator works on it. The command and every
// process it starts are born below normal (Windows hands that class on to a child; elsewhere a child inherits
// its parent's niceness), its output is this one's, and this one exits with its status: cmd's `start
// /belownormal /wait` hands back its own, 0 when the check failed, and loses the quotes round a word.
// `pnpm test` needs none of it: scripts/laws.mjs lowers itself. A run of your own is stopped by its PID or by a
// path only it names (your worktree, your scratch folder), never by the command's words, which every agent's
// run of the same tool shares.
import os from 'node:os'
import process from 'node:process'
import { spawnSync } from 'node:child_process'

const [command, ...words] = process.argv.slice(2)
if (!command) {
  console.error('node scripts/low.mjs <command> [<its words>]')
  process.exit(2)
}
try {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
} catch {
  // A system that refuses runs the command at the priority it has
}
// pnpm and its like are script shims on Windows, which only a shell starts; the shell is handed each word
// that holds a space or a sign of its own in quotes
const windows = process.platform === 'win32'
const quoted = word => (windows && /[\s"&|<>^()]/.test(word) ? `"${word.replaceAll('"', '""')}"` : word)
const ran = spawnSync(windows ? quoted(command) : command, words.map(quoted), { stdio: 'inherit', shell: windows })
if (ran.error) {
  console.error(`${command} could not be started: ${ran.error.message}`)
  process.exit(1)
}
process.exit(ran.status ?? 1)
