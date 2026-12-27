// What a pod just raised does before its first command: `pod.mjs up` sends this file there, so the packages stand and the
// page is built (pod_run.sh does both for any command), and draws one still, so its browser stands and holds the scene's
// programs compiled. A command sent meanwhile waits for what of it is under way and does none of it twice.
//
//   node scripts/warm_up.mjs [--packages]      on the pod; --packages for one that draws nothing by the page (`landing`)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawnSync } from 'node:child_process'

const { POD_ROOT, POD_JOB } = process.env
if (!POD_ROOT || !POD_JOB) {
  console.error('warm_up.mjs is a pod\'s: pod.mjs up sends it there')
  process.exit(2)
}
// It is no command of an agent's: the pod still gives its first one twice the idle time (idle_limit, pod_start.sh)
fs.writeFileSync(path.join(POD_JOB, 'warm-up'), '')
if (process.argv.includes('--packages')) process.exit(0)

// The browser is Electron's once that is laid, some seconds after the pod is ready: one opened before would stand for a
// page nobody asks for again
const ENCODER_MS = 150e3
const stages = path.join(POD_ROOT, 'pub', 'stages.txt')
const laid = () => { try { return /encoder/.test(fs.readFileSync(stages, 'utf8')) } catch { return true } }
for (const until = Date.now() + ENCODER_MS; !laid() && Date.now() < until;) await new Promise(resolve => setTimeout(resolve, 500))

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-warm-up-'))
try {
  const film = path.join(folder, 'film.json')
  fs.writeFileSync(film, JSON.stringify({ duration: 1, width: 640, height: 360 }))
  const { status } = spawnSync(process.execPath, ['.claude/skills/space-scene/scripts/space.mjs', 'still', film, path.join(folder, 'still.png'), '0.5'], { stdio: 'inherit' })
  process.exitCode = status ?? 1
} finally {
  fs.rmSync(folder, { recursive: true, force: true })
}
