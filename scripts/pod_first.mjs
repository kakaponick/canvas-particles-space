// A script that draws or counts sends itself to the rented pods (pod_queue.mjs): its line is written as if it ran here;
// this machine computes nothing.
//
//   podFirst(import.meta.url)          before the script takes the turn or looks for a built page
//
// - It reruns on a shared pod, or the one SPACE_POD names, with the same words, from the working tree as it stands when
//   its place comes; this process ends with its code.
// - Two codes are not the script's (the message says what to do): 3, nothing was drawn (no shared pod up or answering,
//   it ended midway, or the line cannot go there); 75, the connection was lost and the job may still run.
// - SPACE_HERE=1 lets a script run where it stands: pod.mjs gives it to all it runs on a pod.
// - A line goes from the checkout's root, its files inside the checkout. What a file of the line reads in turn goes
//   only where git does not ignore it: name another by SPACE_POD_WITH=<path>,<path>.
// - A build, browser or way of drawing of this machine (SPACE_DIST, SPACE_WAY, ...) cannot go: draw another state of
//   the page from a checkout of it.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { slashes } from './pod_queue.mjs'
import { secretOf } from './pod_yes.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const OF_THIS_MACHINE = ['SPACE_DIST', 'SPACE_WAY', 'CHROME_PATH', 'SPACE_ELECTRON', 'SPACE_FFMPEG', 'SPACE_BROWSER_ENCODER']
// pod.mjs's code too: nothing came of the command there
const NOTHING = 3

const isIgnoredFolder = word => {
  try {
    return fs.statSync(path.join(ROOT, word)).isDirectory() && spawnSync('git', ['check-ignore', '-q', '--', word], { cwd: ROOT }).status === 0
  } catch {
    return false
  }
}

// `page`: the script draws the built page; `back`: folders it writes into that its line does not name; `tied`: why this
// line cannot leave this machine
// `base`: it draws the page before the change too (SPACE_DIST_BASE); `reads`: files its line does not name
export function podFirst (script, { page = true, base = false, back = [], reads = [], tied } = {}) {
  if (process.env.SPACE_HERE || process.platform === 'linux') return
  const refuse = why => {
    console.error(`nothing drawn: ${why}`)
    process.exit(NOTHING)
  }
  if (tied) refuse(tied)
  const own = OF_THIS_MACHINE.find(name => process.env[name])
  if (own) refuse(`${own} names what is this machine's alone, where nothing is drawn: draw another state of the page from a checkout of it`)
  if (path.relative(ROOT, process.cwd()) !== '') refuse(`run it from the checkout's root, ${ROOT}`)
  const words = process.argv.slice(2).map(word => path.isAbsolute(word) ? path.relative(ROOT, word) || '.' : word)
  const outside = words.find(word => path.isAbsolute(word) || /^\.\.([\\/]|$)/.test(word))
  if (outside) refuse(`${outside} lies outside the checkout, whose files alone go to a pod: put it in scratch/`)
  // A folder of `back` may stand here from the run before
  const unsent = words.find(word => !back.includes(word) && isIgnoredFolder(word))
  if (unsent) refuse(`${unsent} is a folder git ignores, which is not sent: name its files`)
  const extra = [...(process.env.SPACE_POD_WITH ?? '').split(',').filter(Boolean), ...reads]
  const { status, error } = spawnSync(process.execPath, [
    path.join(HERE, 'pod.mjs'), 'run', '--pod', process.env.SPACE_POD ?? 'shared', ...(page ? base ? ['--base-page'] : [] : ['--no-page']),
    ...back.flatMap(one => ['--back', one]), ...extra.flatMap(one => ['--with', one]),
    '--', 'node', slashes(path.relative(ROOT, fileURLToPath(script))), ...words
  ], { stdio: 'inherit' })
  if (error) throw error
  if (status === NOTHING) refuse(process.env.SPACE_POD ? `${process.env.SPACE_POD} did not take it (the line above says why)` : `no shared pod took it. Raise one while its yes lasts: \`withsecret ${secretOf('shared')} -- node scripts/pod.mjs up shared --again\`; with no yes left the agent the operator talks to asks for one (the pod-swarm skill, steps 2 and 3); then run this again`)
  process.exit(status ?? 1)
}
