import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const TOOL = ['pod.mjs', 'pod_help.txt', 'pod_client.mjs', 'pod_queue.mjs', 'pod_yes.mjs', 'pod_facts.mjs', 'pod_providers.mjs', 'pod_vast.mjs', 'pod_vast_end.sh', 'pod_runpod.mjs', 'pod_guard.mjs', 'pod_run.sh', 'pod_start.sh', 'turn.mjs']
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

function rules () {
  if (process.env.SPACE_POD_OWN) return HERE
  try {
    const main = path.join(path.dirname(git(HERE, 'rev-parse', '--path-format=absolute', '--git-common-dir')), 'scripts')
    const text = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8').replaceAll('\r\n', '\n')
    if (path.relative(main, HERE) === '' || TOOL.every(name => text(main, name) === text(HERE, name))) return HERE
    if (git(HERE, 'diff', '--name-only', git(HERE, 'merge-base', 'HEAD', 'master'), '--', ...TOOL) !== '') return HERE
    return git(main, 'diff', '--name-only', 'HEAD', '--', ...TOOL) === '' && git(main, 'branch', '--show-current') === 'master' ? main : HERE
  } catch {
    return HERE
  }
}

await import(pathToFileURL(path.join(rules(), 'pod_client.mjs')).href)
