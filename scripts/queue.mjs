// The way to the page of all that computes for the agents: the machine's own queue (`q`, the skill `queue`) serves it, with
// this repository's pods, its card's turns, its tasks, days and money beside every other project's.
//
//   node scripts/queue.mjs up               prints the page's address, starting what serves it if nothing does
//   node scripts/queue.mjs print             who has the pods and this machine's card now, and who waits for them, as text
//   node scripts/queue.mjs [--port 4790]     sends whoever opens the page's earlier address on to it; `up` starts this
import { execFileSync, spawn } from 'node:child_process'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const PORT = 4790
const EARLIER = `http://127.0.0.1:${PORT}`
const Q = path.join(os.homedir(), '.claude', 'skills', 'queue')

/** The page's address, asked of `q`, which starts its server where none answers. */
function address () {
  try {
    return execFileSync('bun', ['--no-env-file', `--config=${path.join(Q, 'none.toml')}`, path.join(Q, 'q.ts'), 'page'], { encoding: 'utf8', windowsHide: true, timeout: 40000 }).trim()
  } catch (error) {
    throw new Error(`the machine's queue does not answer: ${String(error.stderr ?? '').trim() || error.message}`)
  }
}

/** Answers on the earlier address with the way to the new one. */
function serve (port) {
  let tries = 0
  let known = null
  const server = http.createServer((request, response) => {
    // A tab opened before asks for its news here still, each second: a reload brings it over
    if (request.url !== '/') { response.writeHead(410, { connection: 'close' }).end(); return }
    try { response.writeHead(302, { location: known ??= address(), 'cache-control': 'no-store', connection: 'close' }).end() } catch (error) { response.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' }).end(error.message) }
  })
  server.on('error', error => {
    // The page that stood here starts this in its place, and is still giving the port back
    if (error.code === 'EADDRINUSE' && process.env.SPACE_QUEUE_AGAIN && tries++ < 40) { setTimeout(() => server.listen(port, '127.0.0.1'), 250); return }
    console.error(error.message)
    process.exit(1)
  })
  if (process.env.SPACE_QUEUE_AGAIN && process.send) process.send('ready')
  server.listen(port, '127.0.0.1')
}

const long = ms => ms < 60000 ? `${Math.round(ms / 1000)} s` : `${Math.round(ms / 60000)} min`
async function print () {
  const pods = await (await fetch(`${address()}/pods?wait`, { signal: AbortSignal.timeout(20000) })).json()
  const row = (what, one, since) => `  ${what}  ${one.whose}: ${one.name ?? one.what} (${long(pods.now - since)})`
  const [has, waits] = [pods.line.filter(one => one.holds), pods.line.filter(one => !one.holds)]
  const cards = new Map(pods.up.map(one => [one.id, one.name]))
  console.log([
    pods.error ? `The pods' account does not answer: ${pods.error}` : `Pods that stand: ${pods.up.length}`,
    ...pods.going.map(one => row(cards.get(one.pod) ?? 'pod', one, one.from)),
    `This machine's card: ${has.length ? 'taken' : 'free'}`,
    ...has.map(one => row('draws', one, one.asked)),
    `Wait: ${waits.length}`,
    ...waits.map(one => row(one.for === 'card' ? 'for the card' : 'for a pod', one, one.asked))
  ].join('\n'))
}

const [word, value] = process.argv.slice(2)
if (word === 'up') {
  const to = address()
  if (!await fetch(EARLIER, { redirect: 'manual', signal: AbortSignal.timeout(3000) }).then(() => true, () => false)) spawn(process.execPath, [fileURLToPath(import.meta.url)], { cwd: os.homedir(), detached: true, stdio: 'ignore', windowsHide: true }).unref()
  console.log(to)
} else if (word === 'print') await print()
else if (word === undefined || (word === '--port' && Number(value) > 0)) serve(Number(value ?? PORT))
else {
  console.error('node scripts/queue.mjs up | print | [--port <port>]')
  process.exit(2)
}
