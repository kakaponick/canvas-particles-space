// The world pod_cases.mjs runs pod.mjs in, loaded before it (`--import`) in each of its processes: every request goes to the
// made-up provider of the case, time goes POD_CASES_SPEED times as fast, ssh answers without a machine. Nothing here reaches the network.
import childProcess from 'node:child_process'
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import process from 'node:process'

const { POD_CASES_AT: AT, POD_CASES_EPOCH: EPOCH, POD_CASES_SPEED } = process.env
const SPEED = Number(POD_CASES_SPEED)
const now = Date.now.bind(Date)
const clock = () => Number(EPOCH ?? 0) + (now() - Number(EPOCH ?? 0)) * SPEED

if (AT) {
  Date.now = clock
  const later = globalThis.setTimeout
  globalThis.setTimeout = (act, ms, ...more) => later(act, ms / SPEED, ...more)

  const real = globalThis.fetch
  globalThis.fetch = async (url, how = {}) => {
    const { host, pathname, search, port } = new URL(url)
    const to = host === 'console.vast.ai' ? `/vast${pathname}${search}` : host === 'logs.example' ? `/logs${pathname}` : host.startsWith('203.0.113.') ? `/pod/${port}${pathname}`
      : host === 'api.runpod.io' ? `/runpod${pathname}${search}` : host.endsWith('-8080.proxy.runpod.net') ? `/proxy/${host.split('-8080')[0]}${pathname}` : null
    if (!to) throw new TypeError('fetch failed', { cause: new Error(`the cases know no ${host}`) })
    const answer = await real(AT + to, { ...how, signal: undefined })
    const lost = answer.headers.get('x-lost')
    if (lost) throw new TypeError('fetch failed', { cause: Object.assign(new Error(lost), { code: lost }) })
    return answer
  }

  const said = command => /rev-parse/.test(command) ? 'a'.repeat(40) : /echo "room/.test(command) ? 'room 6 16\ncard 0 %, 1 MiB\nidle 3\ntraffic 0.0312\ndisk 30' : '6 processors, 16 GB, RTX 3070, 8192 MiB'
  const { spawnSync, spawn, execFile } = childProcess
  childProcess.spawnSync = (program, words, ...more) => {
    // A machine whose ssh refuses the key is told by its port
    if (program === 'ssh' && Number(words[words.indexOf('-p') + 1]) >= 50000) return { status: 255, stdout: '', stderr: 'root@203.0.113.7: Permission denied (publickey).' }
    if (program === 'ssh') return { status: 0, stdout: said(words.at(-1)), stderr: '' }
    if (program === 'ssh-keygen') {
      const file = words[words.indexOf('-f') + 1]
      fs.writeFileSync(file, 'a private key')
      fs.writeFileSync(`${file}.pub`, 'ssh-ed25519 AAAA cases')
      return { status: 0, stdout: '', stderr: '' }
    }
    return spawnSync(program, words, ...more)
  }
  // What `up` sends to a new pod is no matter of its raising
  childProcess.spawn = (program, words, ...more) => program === process.execPath && words[1] === 'run' ? spawn(process.execPath, ['-e', '0'], ...more) : spawn(program, words, ...more)
  childProcess.execFile = (program, words, how, done) => program === 'ssh' ? done(null, said(words.at(-1))) : execFile(program, words, how, done)
  syncBuiltinESMExports()
}
