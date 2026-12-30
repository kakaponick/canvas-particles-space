// The second hold on a rented machine whose provider ends none at our hour (Vast.ai): a process of this computer that
// outlives the `pod.mjs up` that starts it, asks the provider about the one machine each minute, and destroys it where it
//   - stands past its last moment, or some minutes after it said it was ending (its own end did not work);
//   - has stopped, exited or gone offline, which bills its disk and will not come back;
//   - was to be dropped by `up` or `down`, and that failed.
// It ends once the machine is gone, and tells the keyless commands so (`gone-<id>` in the pod's folder). What it saw
// and did stands in the folder's guard.txt.
//
//   withsecret VAST -- node scripts/pod_guard.mjs <provider> <pod> <id> <last moment, ms>     `up` starts it
//
// It holds the account's key in its environment, as `up` does, and writes it nowhere.
import './net_ipv4.mjs'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { get } from './drama3_pod.mjs'
import { PROVIDERS } from './pod_providers.mjs'
import { folder, marks } from './pod_queue.mjs'
import { GRACE_MS, endPod } from './pod_yes.mjs'

const [provider, name, id, last] = process.argv.slice(2)
const { find, drop } = PROVIDERS[provider]
const until = Number(last)
const mark = marks(name, id)
const EVERY_MS = 60e3
// A key that was taken back, or an account that is no more, holds this no longer than so
const GIVE_UP_MS = 24 * 3600e3

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const note = line => fs.appendFileSync(path.join(folder(name), 'guard.txt'), `${new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 19).replace('T', ' ')} МСК ${id}: ${line}\n`)

fs.writeFileSync(mark.guard, String(process.pid))
note(`watched by process ${process.pid}`)
let missing = 0
let ending = null
let dropped = false
let dead = 0
let told = ''
const once = line => { if (line !== told) note(line); told = line }
while (Date.now() < until + GIVE_UP_MS) {
  await sleep(EVERY_MS)
  try {
    const pod = await find(id)
    if (!pod) {
      // Asked twice: a machine is not given up for gone by one answer
      if (++missing < 2) continue
      note(dropped ? 'gone, destroyed from here' : fs.existsSync(mark.unwanted) ? 'gone, dropped by pod.mjs' : 'gone by itself')
      fs.writeFileSync(mark.gone, new Date().toISOString())
      endPod(name, id)
      fs.rmSync(mark.guard, { force: true })
      process.exit(0)
    }
    missing = 0
    const stages = pod.web && pod.runs ? await get(`${pod.web}/stages.txt`) : null
    const traffic = pod.web && pod.runs ? Number(await get(`${pod.web}/traffic.txt`)) : 0
    if (traffic > 0) fs.writeFileSync(mark.traffic, String(traffic))
    if (/ end$/m.test(stages ?? '')) ending ??= Date.now()
    // A host may be out of reach for a moment
    dead = pod.dead ? dead + 1 : 0
    const why = Date.now() > until + GRACE_MS ? 'it stands past its last moment'
      : ending !== null && Date.now() - ending > GRACE_MS ? `it said it was ending ${Math.round((Date.now() - ending) / 60e3)} min ago and stands`
        : dead > 1 ? `it is ${pod.state}${pod.why ? ` (${pod.why.slice(0, 200)})` : ''}`
          : fs.existsSync(mark.unwanted) ? 'pod.mjs was to destroy it' : null
    if (!why) continue
    once(`destroying it: ${why}`)
    await drop(id)
    dropped = true
  } catch (error) {
    once(error.message)
  }
}
note(`given up on a day after its last moment: see ${PROVIDERS[provider].console}`)
