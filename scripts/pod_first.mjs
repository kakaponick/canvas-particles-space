// A script that draws sends itself to the rented cards (pod_queue.mjs): whoever calls it writes the line as if it drew here,
// and this machine's card draws a landing's checks alone.
//
//   podFirst(import.meta.url)          before the script takes the turn or looks for a built page
//
// The script is run again on a shared pod with the same words, from the working tree as it stands when its place comes, and
// this process ends with its code. Two codes are not the script's: 3, nothing was drawn (no shared pod is up or answers, it
// ended in the middle, or the line cannot go there; the message says which and what to do), and 75, the connection was lost
// and the job may still run (the message says how to take it up).
//
// SPACE_HERE=1 lets a script draw where it stands: land.mjs gives it to its checks, and pod.mjs to all it runs on a pod.
// A line goes to a pod from the checkout's root, its files inside the checkout. What a file of the line reads in its turn
// goes along only where git does not ignore it: name another by SPACE_POD_WITH=<path>,<path>. A build, a browser or a way of
// drawing of this machine (SPACE_DIST, SPACE_WAY, ...) cannot go: another state of the page is drawn from a checkout of it.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { slashes } from './pod_queue.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const OF_THIS_MACHINE = ['SPACE_DIST', 'SPACE_WAY', 'CHROME_PATH', 'SPACE_ELECTRON', 'SPACE_FFMPEG', 'SPACE_BROWSER_ENCODER']
// pod.mjs's own word too: nothing came of the command there
const NOTHING = 3

const isIgnoredFolder = word => {
  try {
    return fs.statSync(path.join(ROOT, word)).isDirectory() && spawnSync('git', ['check-ignore', '-q', '--', word], { cwd: ROOT }).status === 0
  } catch {
    return false
  }
}

// `page`: whether the script draws the built page; `back`: the folders it writes into that its line does not name;
// `stream`: whether the films its line names are what it makes; `tied`: why this line cannot leave this machine
export function podFirst (script, { page = true, back = [], stream = false, tied } = {}) {
  if (process.env.SPACE_HERE || process.platform === 'linux') return
  const refuse = why => {
    console.error(`nothing drawn: ${why}`)
    process.exit(NOTHING)
  }
  if (tied) refuse(tied)
  const own = OF_THIS_MACHINE.find(name => process.env[name])
  if (own) refuse(`${own} names what is this machine's alone, and its card draws only a landing's checks: draw another state of the page from a checkout of it`)
  if (path.relative(ROOT, process.cwd()) !== '') refuse(`run it from the checkout's root, ${ROOT}`)
  const words = process.argv.slice(2).map(word => path.isAbsolute(word) ? path.relative(ROOT, word) || '.' : word)
  const outside = words.find(word => path.isAbsolute(word) || /^\.\.([\\/]|$)/.test(word))
  if (outside) refuse(`${outside} lies outside the checkout, whose files alone go to a pod: put it in scratch/`)
  const unsent = words.find(isIgnoredFolder)
  if (unsent) refuse(`${unsent} is a folder git ignores, which is not sent: name its files`)
  const extra = (process.env.SPACE_POD_WITH ?? '').split(',').filter(Boolean)
  const { status, error } = spawnSync(process.execPath, [
    path.join(HERE, 'pod.mjs'), 'run', '--pod', 'shared', ...(page ? [] : ['--no-page']), ...(stream ? ['--stream'] : []),
    ...back.flatMap(one => ['--back', one]), ...extra.flatMap(one => ['--with', one]),
    '--', 'node', slashes(path.relative(ROOT, fileURLToPath(script))), ...words
  ], { stdio: 'inherit' })
  if (error) throw error
  if (status === NOTHING) refuse('no shared pod took it. The agent the operator talks to raises one on the operator\'s yes (the pod-swarm skill, steps 2 and 3); then run this again')
  process.exit(status ?? 1)
}
