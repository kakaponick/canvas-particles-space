// Holds two rules of CLAUDE.md. "Nothing is computed on this machine": it refuses a command that sets SPACE_HERE, a pod's
// word that has a script compute where it stands; under it the checks of one thread took 10 of the 16 cores for minutes at a
// time. With the operator's yes for the run at hand, or in an interface task, it is set to `operator`. "Wait by the tool": over one night nine agents slept 780 times beside a log, 12.8 hours, and
// cut 475 clients of the pods with `timeout`, whose jobs went on unheard. Claude Code runs this before a command
// (.claude/settings.json), the event on stdin, and it refuses
// - a wait of more than MOST_S seconds by `sleep`, in a loop or not: a loop is counted by its `seq` or `{1..n}`, as 60
//   rounds where neither tells it. One in the background is let through: it watches, and its end is a notice;
// - `timeout` before a command that runs on a pod.
// What a heredoc or a quoted text holds is a file's or a pod's, and is not read. Any failure of the hook lets the event
// through.
//
// `node .claude/hooks/waiting.mjs --check "<command>"` prints what it says of a command: nothing where it lets it through.
import { readFileSync } from 'node:fs'

const MOST_S = 20
const ROUNDS = 60
const UNITS = { s: 1, m: 60, h: 3600 }
// What sends itself to a pod (scripts/pod_first.mjs), and the client's own words that wait for a job
const POD_CLIENT = /\btimeout\s+(?:-[ks]\s+\S+\s+|-\S+\s+)*[\d.]+[smh]?\s+(?:env\s+)?(?:\w+=\S*\s+)*(?:node\s+(?:\S*pod\.mjs|\S*\$\S+)\s+(?:run|follow)|node\s+\S*(?:(?:space|lab|gates|laws|bench|fuzz|preset_stills|film_stills|photo_match|pod_film|measure|light)\.mjs)|pnpm\s+test)\b/

// Set before a command, by export or env, or in PowerShell
const HERE = /(?:^|[;&|(\n]|\b(?:export|env|do|then)\s)\s*(?:\w+=\S*\s+)*SPACE_HERE=(?!operator\b)|\$env:SPACE_HERE\s*=(?!\s*operator\b)/i

const bare = command => command
  .replace(/<<-?\s*(['"]?)(\w+)\1[\s\S]*?\n\s*\2(?=\s|$)/g, ' ')
  .replace(/'([^'\s]*)'|"([^"\s]*)"/g, '$1$2')
  .replace(/'[^']*'|"[^"]*"/g, ' ')

function slept (command) {
  let seconds = 0
  for (const one of command.matchAll(/\bsleep\s+([\d.]+)([smh]?)\b/g)) {
    const before = command.slice(0, one.index)
    // How many loops stand open here, and the head of the last
    const open = (before.match(/\bdo\b/g) ?? []).length - (before.match(/\bdone\b/g) ?? []).length
    const head = before.slice(Math.max(...['for ', 'while ', 'until '].map(word => before.lastIndexOf(word)), 0))
    const count = /\bseq\s+(?:\d+\s+)?(\d+)/.exec(head) ?? /\{\d+\.\.(\d+)\}/.exec(head)
    seconds += Number(one[1]) * (UNITS[one[2]] ?? 1) * (open > 0 ? Number(count?.[1] ?? ROUNDS) : 1)
  }
  for (const [, value] of command.matchAll(/\bStart-Sleep\s+(?:-s\w*\s+)?([\d.]+)/gi)) seconds += Number(value)
  return seconds
}

export function judge (command, background = false) {
  const text = bare(command)
  if (HERE.test(text)) return 'CLAUDE.md, "Nothing is computed on this machine": SPACE_HERE is a pod\'s word. Send the command: `node scripts/pod.mjs run --pod shared --no-page [--with <file git ignores>] -- <command>`, without `--no-page` for one that opens the page. What needs this machine\'s own Direct3D is `lab.mjs hlsl`, which runs here plainly; an interface task\'s command runs here by SPACE_HERE=operator (CLAUDE.md); anything else here waits for the operator\'s yes in this conversation, and is then run under SPACE_HERE=operator.'
  if (POD_CLIENT.test(text)) return 'CLAUDE.md, "Wait by the tool": `timeout` cuts the client here and leaves its job at work on the pod, its place taken and its end unheard. Send the command bare: the call has ten minutes, up to an hour by its own timeout parameter, and a longer one goes by --detach, then `node scripts/pod.mjs wait`. A job that hangs is ended by `node scripts/pod.mjs stop <job>`.'
  if (!background && slept(text) > MOST_S) return `CLAUDE.md, "Wait by the tool": a sleep here is ${MOST_S} s at most. For a pod's command: run it in the foreground, or \`node scripts/pod.mjs wait\` for one still at work (75: call it again). For anything else (a server, a deploy, a file): the Monitor tool, or a loop with a limit run in the background, whose end is your notice.`
  return null
}

if (process.argv[2] === '--check') {
  const said = judge(process.argv[3] ?? '')
  if (said) console.log(said)
} else if (process.argv[1]?.endsWith('waiting.mjs')) {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'))
    const said = judge(String(input.tool_input?.command ?? ''), input.tool_input?.run_in_background === true)
    if (said) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: said } }))
  } catch {
    // A hook that cannot read its event holds nothing up
  }
}
