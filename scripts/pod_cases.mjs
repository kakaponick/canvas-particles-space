#!/usr/bin/env node
// Holds the raising and the end of a pod on Vast.ai to their word, with no machine, no key and no network: pod.mjs runs as
// it is against a made-up Vast.ai of this process, whose answers and machines go as real ones were seen to.
//
//   node scripts/pod_cases.mjs [<word of a case>]
//
// The cases go side by side, a minute of theirs in a second or less (pod_cases_world.mjs): some 12 s, on this machine too. A change
// to scripts/pod*.mjs or pod_*.sh owes them.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isCard } from './pod_cards.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const KEY = 'the-key-of-the-account-0123456789'
const began = Date.now()
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const MIN = 60e3

// An offer of the public search, the fields that are read
const offer = (id, more = {}) => {
  const one = {
    id, machine_id: id + 1000, gpu_name: 'RTX 3070', gpu_arch: 'nvidia', cpu_arch: 'amd64', gpu_ram: 8192, compute_cap: 860, num_gpus: 1, cpu_cores_effective: 12, cpu_ram: 32069,
    disk_space: 200, inet_down: 573, inet_up: 608, inet_down_cost: 0.0026, inet_up_cost: 0.0039, direct_port_count: 49, reliability2: 0.994, verification: 'verified', rentable: true,
    is_bid: false, duration: 90 * 86400, dph_total: 0.08 + id / 1000, geolocation: 'Japan, JP', ...more
  }
  return { ...one, dph_base: one.dph_total - 0.01 }
}

// ---- The made-up Vast.ai ----

// `machines` tells how each machine goes, in the order they are rented: `draws` unless told
async function world ({ offers = [offer(1), offer(2), offer(3)], machines = [], orders = [], credit = 5, busy = 0, speed = 60, deny = () => null } = {}) {
  const now = () => began + (Date.now() - began) * speed
  const seen = []
  // The rows of searches by the key: the account has 20 000 of them a day
  let rows = 0
  const up = new Map()
  let born = 0
  let ordered = 0
  const ofPort = port => [...up.values()].find(one => one.port === port || one.port + 1 === port)
  const told = one => {
    const age = now() - one.at
    const way = one.way
    const runs = !['silent', 'exits'].includes(way) && age > 5e3
    // Nothing at first; then the image's coming, in lines
    const state = age < 1e3 ? null : way === 'exits' ? 'exited' : runs ? 'running' : 'loading'
    return {
      id: one.id, label: one.label, actual_status: state, intended_status: 'running', status_msg: way === 'exits' ? 'the container ended' : runs ? 'success, running python:3.12' : 'b0a8c25fcc4a: Verifying Checksum\nb0a8c25fcc4a: Pull complete\n',
      public_ipaddr: '203.0.113.7\n', dph_total: 0.1, ports: runs && way !== 'closed' ? { '22/tcp': [{ HostIp: '0.0.0.0', HostPort: String(one.port + (way === 'locked' ? 10001 : 1)) }], '8080/tcp': [{ HostIp: '0.0.0.0', HostPort: String(one.port) }] } : null
    }
  }
  const stages = one => {
    const lines = ['1 packages']
    if (one.way === 'blind') lines.push('2 card', '3 failed: Chrome does not see the card: drawn by SwiftShader')
    else if (one.way === 'keyless') lines.splice(0, 1, '1 failed: it cannot end itself: its key is refused (401)')
    else if (one.way === 'ends') lines.push('2 end', '3 destroying itself: 200')
    else lines.push('2 card', '3 drawn by ANGLE (NVIDIA, Vulkan 1.4)', '4 ready', '5 the card\'s encoder')
    if (one.ending) lines.push('6 idle for 5 min', '7 end')
    return `${lines.join('\n')}\n`
  }
  const server = http.createServer(async (request, response) => {
    let text = ''
    for await (const part of request) text += part
    const { pathname, searchParams } = new URL(request.url, 'http://x')
    const body = text ? JSON.parse(text) : null
    const what = `${request.method} ${pathname.replace(/^\/vast\/api/, '')}`
    const say = (code, answer, headers = {}) => response.writeHead(code, headers).end(typeof answer === 'string' ? answer : JSON.stringify(answer))
    if (pathname.startsWith('/pod/')) {
      const [, , port, file] = pathname.split('/')
      const one = ofPort(Number(port))
      if (!one) return say(502, '', { 'x-lost': 'ECONNREFUSED' })
      // One that destroys itself is off the account at once, and answers some seconds more
      if (one.way === 'ends' && file === 'stages.txt') setTimeout(() => up.delete(one.id), 100)
      return file === 'stages.txt' ? say(200, stages(one)) : file === 'token.txt' ? say(200, one.token) : file === 'traffic.txt' ? say(200, '0.0312') : file === 'start.log' ? say(200, 'its log') : say(404, '')
    }
    if (pathname.startsWith('/proxy/')) {
      const [, , id, file] = pathname.split('/')
      return up.has(id) ? file === 'stages.txt' ? say(200, stages(up.get(id))) : say(200, 'its log') : say(404, '')
    }
    if (pathname.startsWith('/runpod/')) {
      const route = `${request.method} ${pathname.replace(/^\/runpod\/v2/, '')}`
      seen.push({ what: route, body, by: request.headers.authorization ?? '' })
      const shown = one => ({ id: one.id, name: one.label, ssh: { direct: { host: '203.0.113.8', port: 2201 } } })
      if (route === 'GET /billing/balance') return say(200, { balanceAmount: String(credit) })
      if (route === 'GET /catalog/gpus') return say(200, { gpus: [{ id: 'NVIDIA GeForce RTX 3070', manufacturer: 'NVIDIA', secure: false, community: true, maxCount: { community: 1 }, price: { community: 0.13 }, availability: 'HIGH' }] })
      if (route === 'POST /pods') {
        const one = { id: `rp${++born}`, label: body.name, way: machines[born - 1] ?? 'draws', at: now() }
        up.set(one.id, one)
        return say(200, { id: one.id, cost: 0.13 })
      }
      if (route === 'GET /pods') return say(200, { pods: [...up.values()].map(shown) })
      const id = pathname.split('/')[4]
      if (route === `GET /pods/${id}` && up.has(id)) return say(200, shown(up.get(id)))
      if (route === `DELETE /pods/${id}` && up.delete(id)) return say(200, '')
      return say(404, 'no such pod')
    }
    if (pathname.startsWith('/logs/')) return say(200, 'Pulling from library/python\nUnable to pull: timeout\n')
    seen.push({ what, body, by: request.headers.authorization ?? '' })
    if (busy-- > 0) return say(429, 'API requests too frequent: endpoint threshold=3.0')
    const denied = deny(what, seen)
    if (denied) return say(...denied)
    if (what === 'POST /v0/bundles/') {
      // The cheapest first, 512 at most; without the key or by a limit of 64 or less, 64 drawn by chance, here all but the
      // cheapest. The price is held to the ceiling without the disk, and nothing says that more were left out
      const { limit = 64, dph_total: { gte, lte }, gpu_name } = body
      const free = offers.filter(one => one.dph_base >= gte && one.dph_base <= lte && (!gpu_name || gpu_name.in.includes(one.gpu_name)) && ![...up.values()].some(other => other.offer === one.id)).sort((a, b) => a.dph_total - b.dph_total)
      const drawn = limit <= 64 || request.headers.authorization !== `Bearer ${KEY}`
      const some = drawn && free.length > 64 ? free.slice(1, 65) : free.slice(0, Math.min(limit, 512))
      if (request.headers.authorization) rows += some.length
      return say(200, { offers: some, truncated: false })
    }
    if (request.headers.authorization !== `Bearer ${KEY}`) return say(404, { success: false, error: 'auth_error', msg: 'Invalid user key' })
    if (what === 'GET /v0/users/current/') return say(200, { id: 1, balance: 0, credit, can_pay: credit > 0 })
    if (what === 'GET /v1/instances/') {
      // A page of one, so that the second is asked for
      const all = [...up.values()]
      const from = Number(searchParams.get('after_token') ?? 0)
      return say(200, { success: true, instances: all.slice(from, from + 1).map(told), next_token: from + 1 < all.length ? String(from + 1) : null })
    }
    if (what === 'GET /v0/charges/') {
      const { day } = JSON.parse(searchParams.get('select_filters'))
      const midnight = day.lte - day.lte % 86400
      const row = (source, amount) => ({ start: midnight, end: midnight, type: 'instance', source, amount, metadata: {}, items: [
        { type: 'gpu', amount, description: '0.450 hours at $0.085/hour' }, { type: 'disk', amount: 0, description: '0.500 hours at $0.006/hour' }, { type: 'bwd', amount: 0, description: '0.7 GB Downloaded at $0.004/GB' }
      ] })
      return say(200, { success: true, results: [row('instance-7001', 0.061), row('instance-9', 0.2), row('volume-7001', 5)], next_token: null })
    }
    const id = Number(/\/(\d+)\/$/.exec(pathname)?.[1])
    if (what.startsWith('PUT /v0/asks/')) {
      const way = orders[ordered++] ?? 'taken'
      if (way === 'gone') return say(410, { success: false, error: 'no_such_ask', msg: `error 410/3907: no_such_ask Instance type ${id} is no longer available.`, ask_id: id })
      const one = { id: 7000 + ++born, offer: id, label: body.label, token: body.env.POD_TOKEN, at: now(), port: 40000 + born * 10, way: machines[born - 1] ?? 'draws' }
      up.set(one.id, one)
      return way === 'lost' ? say(200, '', { 'x-lost': 'UND_ERR_SOCKET' }) : say(200, { success: true, new_contract: one.id })
    }
    if (what.startsWith('PUT /v0/instances/request_logs/')) return say(200, { success: true, result_url: 'https://logs.example/one.log' })
    const one = up.get(id)
    if (request.method === 'GET') return say(200, { instances: one ? told(one) : null })
    if (request.method === 'DELETE') {
      if (!one) return say(404, { success: false, error: 'not_found', msg: 'Instance not found' })
      up.delete(id)
      return say(200, { success: true })
    }
    return say(404, { success: false, error: 'not_found', msg: 'no such route' })
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-cases-'))
  const pods = path.join(folder, 'logs', 'pods')
  const env = { ...process.env, SPACE_TURN_DIR: folder, SPACE_POD_DIR: pods, SPACE_POD_OWN: '1', POD_CASES_AT: `http://127.0.0.1:${server.address().port}`, POD_CASES_EPOCH: String(began), POD_CASES_SPEED: String(speed), NODE_OPTIONS: `--import=${pathToFileURL(path.join(HERE, 'pod_cases_world.mjs')).href}` }
  for (const name of ['SECRET_RUN_POD', 'RUNPOD_KEY_FILE', 'SECRET_VAST', 'SPACE_POD', 'SPACE_HERE']) delete env[name]
  let all = ''
  const pod = (words, { key = KEY, secret = 'SECRET_VAST' } = {}) => new Promise(resolve => {
    const child = spawn(process.execPath, [path.join(HERE, 'pod_client.mjs'), ...words.split(' ')], { cwd: path.resolve(HERE, '..'), env: { ...env, ...key ? { [secret]: key } : {} }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    let said = ''
    for (const from of [child.stdout, child.stderr]) from.on('data', part => { said += part })
    child.once('close', code => { all += said; resolve({ code, said }) })
  })
  const read = (name, file) => { try { return fs.readFileSync(path.join(pods, name, file), 'utf8') } catch { return '' } }
  const guards = () => { try { return fs.readdirSync(pods).filter(name => !name.startsWith('.')).flatMap(name => fs.readdirSync(path.join(pods, name)).filter(file => file.startsWith('guard-')).map(file => Number(read(name, file)))) } catch { return [] } }
  const kill = () => { for (const pid of guards()) try { process.kill(pid) } catch { /* it ended before */ } }
  return {
    now, seen, up, pod, read, pods, kill, said: () => all,
    rows: () => rows,
    orders: () => seen.filter(({ what }) => what.startsWith('PUT /v0/asks/')),
    count: word => seen.filter(({ what }) => what.startsWith(word)).length,
    // Waits, by the case's own clock, for what a guard does
    async until (true_, minutes) { for (const end = now() + minutes * MIN; now() < end;) { if (true_()) return true; await sleep(50) } return Boolean(true_()) },
    // Whether the account's key stands in what pod.mjs said, wrote or sent into a machine
    leaks () {
      const files = fs.existsSync(folder) ? fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter(one => one.isFile()).map(one => fs.readFileSync(path.join(one.parentPath, one.name), 'utf8')) : []
      return [all, JSON.stringify(seen.map(({ what, body }) => [what, body])), ...files].some(text => text.includes(KEY))
    },
    async close () { kill(); server.close(); server.closeAllConnections(); await sleep(100); fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }) }
  }
}

// ---- The cases ----

const UP = 'up one --hours 2 --rate 0.4 --budget 0.8'
const CASES = {
  'an offer gone between the search and the order': [{ orders: ['gone'], busy: 1 }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('the next one is raised', code === 0 && /1 of 1 up/.test(said) && it.orders().length === 2)
    const { body } = it.orders()[1]
    holds('it is an order of ours', body.runtype === 'args' && body.cancel_unavail === true && body.disk === 40 && /^cps-lab-one@[0-9a-z]+$/.test(body.label) && body.env['-p 22:22'] === '1' && body.env.NVIDIA_DRIVER_CAPABILITIES === 'all' && Number(body.env.POD_DOLLARS) === 0.8)
    // Vast lays an empty PUBLIC_KEY over one of ours
    holds('its ssh key goes by a name of ours, and its label to itself', /^ssh-ed25519 /.test(body.env.POD_KEY) && !('PUBLIC_KEY' in body.env) && body.env.POD_LABEL === body.label)
    holds('its hours are the yes\'s', Math.abs(Number(body.env.POD_UNTIL) * 1000 - it.now()) < 2.1 * 60 * MIN)
    const record = JSON.parse(it.read('one', 'pod.json'))
    holds('its record names its provider and place', record.provider === 'vast' && record.host === '203.0.113.7' && record.port === 40011 && record.web === 'http://203.0.113.7:40010')
    const status = await it.pod('status', { key: null })
    holds('`status` tells it without a key', status.code === 0 && /RTX 3070, vast, \$0\.082\/h/.test(status.said))
    const none = await it.pod('down one', { key: null })
    holds('`down` with no key says which', none.code === 1 && /withsecret VAST/.test(none.said) && it.up.size === 1)
    const down = await it.pod('down one')
    holds('`down` ends it', down.code === 0 && /pods left: 0/.test(down.said) && it.up.size === 0)
    holds('its guard hears of it and ends', await it.until(() => /gone, dropped by pod\.mjs/.test(it.read('one', 'guard.txt')), 5))
    const again = await it.pod('up one --again')
    holds('--again finds the provider by the yes', again.code === 0 && it.up.size === 1 && /of its \$0\.80 spent/.test(again.said))
  }],
  'a host that never starts': [{ machines: ['silent'] }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('dropped with its host\'s log, the next raised', code === 0 && /no stage was heard from it in 4 min/.test(said) && /its host: Unable to pull/.test(said) && it.up.size === 1 && !it.up.has(7001))
    holds('its machine is not asked again', new Set(it.orders().map(({ what }) => what)).size === 2)
  }],
  'a host with no ports': [{ machines: ['closed'] }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('dropped, the next raised', code === 0 && /it runs, but no public address/.test(said) && it.up.size === 1 && !it.up.has(7001))
  }],
  'a card that does not draw': [{ machines: ['blind', 'blind'] }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('two dropped, the third raised', code === 0 && /drawn by SwiftShader/.test(said) && it.up.size === 1 && it.up.has(7003))
  }],
  'a container that ends at once': [{ machines: ['exits'] }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('dropped, the next raised', code === 0 && /it is exited, the container ended/.test(said) && it.up.size === 1 && !it.up.has(7001))
  }],
  'machines that cannot end themselves': [{ machines: ['keyless', 'keyless', 'keyless'] }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('after two of them none is kept', code === 3 && /the same on two machines, .*its key is refused/.test(said) && it.orders().length === 2 && it.up.size === 0)
  }],
  'machines that end with no reason told': [{ machines: ['ends', 'ends', 'ends'] }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('after two `up` stops with it', code === 3 && /the same on two machines, .*it ended before it was ready: packages was its last stage/.test(said) && it.orders().length === 2 && it.up.size === 0)
  }],
  'machines whose ssh refuses the key': [{ machines: ['locked', 'locked', 'locked'] }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('after two `up` stops with it', code === 3 && /the same on two machines, .*its own key is refused by its ssh/.test(said) && it.orders().length === 2 && it.up.size === 0)
  }],
  'two machines, each with a cause of its own': [{ machines: ['locked', 'ends'] }, async (it, holds) => {
    const { code } = await it.pod(UP)
    holds('the third is raised', code === 0 && it.up.size === 1 && it.up.has(7003))
    const [first] = JSON.parse(it.read('one', 'yes.json')).pods
    holds('a dropped one is reckoned by the traffic it counted', first.traffic === 0.0312)
  }],
  'an order whose answer is lost': [{ orders: ['lost'] }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('its machine is found and dropped', code === 0 && /7001 deleted, an order whose answer was lost/.test(said) && it.up.size === 1 && it.up.has(7002))
  }],
  'an account with no money': [{ credit: 0 }, async (it, holds) => {
    const { code, said } = await it.pod(UP)
    holds('it is said, and nothing looked for', code === 1 && /Vast\.ai's account has no money \(\$0\.00\)/.test(said) && it.count('POST') === 0 && it.orders().length === 0)
    const dry = await it.pod(`${UP} --dry`)
    holds('--dry says it and shows the offers', dry.code === 0 && /NO MONEY/.test(dry.said) && /RTX 3070/.test(dry.said) && it.orders().length === 0)
  }],
  'a key Vast does not know': [{}, async (it, holds) => {
    await it.pod(UP)
    const { code, said } = await it.pod('down one', { key: 'another' })
    holds('no machine is taken for gone', code === 1 && /Invalid user key/.test(said) && !/pods left/.test(said) && it.up.size === 1)
  }],
  'a destroy that fails': [{}, async (it, holds) => {
    await it.pod(UP)
    it.stuck = true
    const { code, said } = await it.pod('down one')
    holds('code 4 and where to end it by hand', code === 4 && /was NOT destroyed/.test(said) && /STILL STANDS/.test(said) && it.up.size === 1)
    it.stuck = false
    holds('the guard ends it once it can', await it.until(() => it.up.size === 0, 5) && await it.until(() => /gone, destroyed from here/.test(it.read('one', 'guard.txt')), 5))
  }, it => (what) => it.stuck && what.startsWith('DELETE') ? [500, { success: false, error: 'server_error', msg: 'try again' }] : null],
  'a machine that stands past its last moment': [{ speed: 150 }, async (it, holds) => {
    await it.pod('up one --hours 0.25 --rate 0.4 --budget 0.8')
    holds('the guard destroys it', await it.until(() => it.up.size === 0, 22) && await it.until(() => fs.existsSync(path.join(it.pods, 'one', 'gone-7001')), 5) && /stands past its last moment/.test(it.read('one', 'guard.txt')))
  }],
  'one whose guard is gone with a restart': [{ speed: 150 }, async (it, holds) => {
    await it.pod('up one --hours 0.25 --rate 0.4 --budget 0.8')
    it.kill()
    await it.until(() => false, 19)
    holds('it stands', it.up.size === 1)
    const { said } = await it.pod('bill')
    holds('`bill` tells its dollars by its name', /one +1 machines +30 min +\$0\.06/.test(said) && /not in rented\.jsonl +1 machines +30 min +\$0\.20/.test(said))
    holds('any command with the key destroys it', it.count('DELETE') === 1 && it.up.size === 0 && /stands past its last moment/.test(said))
  }],
  'one that says it ends and stands': [{}, async (it, holds) => {
    await it.pod(UP)
    it.up.get(7001).ending = true
    holds('the guard destroys it', await it.until(() => it.up.size === 0, 8) && /it said it was ending/.test(it.read('one', 'guard.txt')))
  }],
  'one that ends by itself': [{}, async (it, holds) => {
    await it.pod(UP)
    it.up.clear()
    holds('the guard says so and ends', await it.until(() => /gone by itself/.test(it.read('one', 'guard.txt')), 5) && it.count('DELETE') === 0)
    const { code, said } = await it.pod('down one')
    holds('`down` tells it had ended', code === 0 && /had ended by itself/.test(said))
  }],
  'what is offered': [{ offers: [
    offer(1, { inet_down_cost: 0.039, inet_up_cost: 0.039 }), offer(2), offer(3, { verification: 'unverified' }), offer(4, { reliability2: 0.97 }), offer(5, { direct_port_count: 1 }), offer(6, { cpu_cores_effective: 2 }),
    offer(7, { dph_total: 0.41 }), offer(8, { num_gpus: 2 }), offer(9, { disk_space: 30 }), offer(10, { inet_down: 50 }), offer(11, { duration: 1800 }), offer(12, { is_bid: true }), offer(13, { gpu_name: 'RTX A4000' })
  ] }, async (it, holds) => {
    const { code, said } = await it.pod(`${UP} --dry`, { key: null })
    holds('without a key, and nothing rented', code === 0 && /its key is not here/.test(said) && it.orders().length === 0 && it.seen.every(({ by }) => by === ''))
    holds('those that do not do are left out, dear traffic goes last', /; 3 offers at .*: RTX 3070, Japan, JP \$0\.082 .*; RTX A4000, .*; RTX 3070, Japan, JP \$0\.081 and \$0\.16 of traffic/.test(said))
    const named = await it.pod(`${UP} --card a4000 --dry`, { key: null })
    holds('--card 3070 is no 3070 Ti and no laptop\'s', isCard('NVIDIA GeForce RTX 3070', '3070') && !isCard('RTX 3070 Ti', '3070') && !isCard('RTX_3070_laptop', '3070') &&
      !isCard('RTX 2070S', '2070') && isCard('RTX 3070 Ti', '3070 ti') && isCard('NVIDIA RTX PRO 6000 Blackwell Server Edition', 'RTX PRO 6000 Blackwell'))
    holds('--card names it', /; 1 offers at .*in stock: RTX A4000/.test(named.said))
  }],
  'a market of more than one answer': [{ offers: [
    ...Array.from({ length: 560 }, (_, at) => offer(at + 1, { gpu_name: 'RTX 3060', dph_total: 0.08 + at / 2000 })), offer(601, { gpu_name: 'RTX 2060S', dph_total: 0.07 }), offer(602, { gpu_name: 'RTX A4000', dph_total: 0.39 })
  ] }, async (it, holds) => {
    const [all, named, keyless] = await Promise.all([it.pod(`${UP} --dry`), it.pod(`${UP} --card a4000 --dry`), it.pod(`${UP} --dry`, { key: null })])
    holds('the cheapest is seen and goes first', /in stock: RTX 2060S, /.test(all.said))
    holds('a card dearer than the first 512 is found by its name', /; 1 offers at .*in stock: RTX A4000/.test(named.said))
    holds('without a key it says that it saw some of them alone', /64 offers drawn by chance/.test(keyless.said))
    holds('and the two by the key took no more of the day\'s rows than a choice needs', it.rows() === 101)
  }],
  'the day\'s searches by the key are spent': [{}, async (it, holds) => {
    const { code, said } = await it.pod(`${UP} --card 3070`)
    holds('the search goes on without it, and the pod is raised', code === 0 && /1 of 1 up/.test(said))
    holds('the order goes by the key', it.orders()[0]?.by === `Bearer ${KEY}`)
  }, () => (what, seen) => what === 'POST /v0/bundles/' && seen.at(-1).by ? [429, { error: 'search_quota_exceeded', msg: 'Daily search row quota exhausted', retry_after: 15504, limit: 20000, remaining: 0 }] : null],
  'Runpod by one word': [{}, async (it, holds) => {
    const by = { secret: 'SECRET_RUN_POD' }
    const { code, said } = await it.pod('up one --runpod --hours 2 --rate 0.4 --budget 0.8', by)
    const { body } = it.seen.find(({ what }) => what === 'POST /pods')
    holds('raised there, its end Runpod\'s own', code === 0 && /1 of 1 up/.test(said) && body.restarts.terminateOnExit === true && Date.parse(body.stopAt) > Number(body.env.POD_UNTIL) * 1000 && !body.env.END_B64 && it.read('one', 'guard.txt') === '')
    holds('the other account is not asked for it', (await it.pod('down one')).code === 1 && it.up.size === 1)
    const down = await it.pod('down one', by)
    holds('`down` finds it by its yes', down.code === 0 && /pods left: 0/.test(down.said) && it.up.size === 0)
    const again = await it.pod('up one --again', by)
    holds('and so does --again', again.code === 0 && it.up.size === 1)
  }],
  'a yes of before there were two providers': [{}, async (it, holds) => {
    fs.mkdirSync(path.join(it.pods, 'one'), { recursive: true })
    fs.writeFileSync(path.join(it.pods, 'one', 'yes.json'), JSON.stringify({ hours: 3, rate: 1, budget: 2, cards: [], cpus: 4, disk: 40, idle: 5, wait: 15, until: it.now() + 60 * MIN, pods: [] }))
    const { code, said } = await it.pod('up one --again')
    holds('it is Runpod\'s, and its key is asked for', code === 1 && /withsecret RUN_POD/.test(said) && it.seen.length === 0)
    const word = await it.pod('up two --runpod --dry')
    holds('and Runpod is one word of `up`', word.code === 1 && /withsecret RUN_POD/.test(word.said))
  }]
}

const wrong = []
let held = 0
const tell = (of, what, right, more = '') => {
  console.log(`${right ? 'holds ' : 'BROKEN'}  ${of}: ${what}`)
  if (right) held++
  else { wrong.push(`${of}: ${what}`); if (more) console.log(more.replace(/^/gm, '        ')) }
}

// What the machine does inside: its scripts' own text in a folder here, with a curl that answers as told
const textOf = file => fs.readFileSync(path.join(HERE, file), 'utf8').replace(/\r\n/g, '\n')
async function inside (script) {
  const at = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-cases-in-'))
  try {
    fs.mkdirSync(path.join(at, 'pub'))
    fs.writeFileSync(path.join(at, 'net'), 'Inter-|   Receive\n face |bytes\n    lo: 9000000000 1 0 0 0 0 0 0 9000000000 1 0 0 0 0 0 0\n  eth0:2000000000 1 0 0 0 0 0 0 1000000000 1 0 0 0 0 0 0\n')
    // The start as far as its choice between beginning, beginning anew and ending
    fs.writeFileSync(path.join(at, 'begin.sh'), textOf('pod_start.sh').split('\nprove_end () {')[0].replace('W=/w\n', 'W=$PWD\n').replace(/^mkdir -p .*$/m, ''))
    fs.writeFileSync(path.join(at, 'case.sh'), `CONTAINER_ID=7001 CONTAINER_API_KEY=own POD_TOKEN=t POD_LABEL=cps-lab-one@1 POD_CPUS=6 POD_GB=16 NET=net POD_DOWN=0.01 POD_UP=0.02 POD_HOURLY=0.1 POD_FROM=$(date +%s)\n${textOf('pod_vast_end.sh')}\nstage () { echo "$*"; }\n${script}`)
    return await new Promise(resolve => {
      const child = spawn('bash', ['case.sh'], { cwd: at, stdio: ['ignore', 'pipe', 'inherit'], timeout: 30e3, windowsHide: true })
      let said = ''
      child.stdout.on('data', part => { said += part })
      child.once('close', () => resolve(said))
    })
  } finally {
    fs.rmSync(at, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
}
const BEGIN = '. ./begin.sh; echo "over:$OVER anew:$ANEW"; tail -1 pub/stages.txt | cut -d" " -f2-'
const INSIDE = {
  'a key that is refused fails the start': ['sleep () { :; }; ask_vast () { echo 401; }; prove_end && echo proved', /^it cannot end itself: its key is refused \(401\)\n$/],
  'its key is proved by the label it has: a start of what runs makes some hosts start it again': ['ask_vast () { echo "$1 $2" > asked; echo 200; }; prove_end && cat asked', /^PUT \{"label": "cps-lab-one@1"\}\n$/],
  'no key at all fails it': ['CONTAINER_API_KEY=; prove_end || echo no', /laid no key in it\nno\n$/],
  'it destroys itself until it is gone, and stops where that is refused': ['N=0; sleep () { N=$((N + 1)); [ $N -lt 3 ] || exit; }; ask_vast () { [ "$1" = DELETE ] && echo 401 || echo 200; }; end_machine', /^(destroying itself: 401\nstopping itself: 200\n){3}$/],
  'its traffic is counted, and nothing of the loopback': ['POD_DOLLARS=1; over_budget || echo "within $(cat pub/traffic.txt)"', /^within 0\.0400\n$/],
  'and ends it with the hours': ['POD_FROM=$((POD_FROM - 3600)); POD_DOLLARS=0.139; over_budget && echo over', /^over\n$/],
  'a first start begins': [BEGIN, /^over: anew:\n$/],
  'one started again before it was ready begins anew': [`echo "1 packages" > pub/stages.txt; touch failed; ${BEGIN}; ls failed 2> /dev/null`, /^over: anew:1\nstarted again by its host, from the beginning\n$/],
  'one started again once ready ends, its reason told': [`echo "1 ready" > pub/stages.txt; ${BEGIN}`, /^over:1 anew:\nstarted again by its host once ready: its commands are lost\n$/],
  'and so does one started for the fourth time': [`for N in 1 2 3; do echo "$N started again by its host, from the beginning"; done > pub/stages.txt; ${BEGIN}`, /^over:1 anew:\nstarted again by its host for the fourth time\n$/]
}

const wanted = process.argv[2] ?? ''
await Promise.all([...Object.entries(CASES).filter(([name]) => name.includes(wanted)).map(async ([name, [how, check, deny]]) => {
  let it = null
  it = await world({ ...how, deny: (...words) => it && deny ? deny(it)(...words) : null })
  try {
    await check(it, (what, right) => tell(name, what, right, it.said()))
    tell(name, 'the key stands nowhere', !it.leaks())
  } catch (error) {
    tell(name, error.stack, false, it.said())
  } finally {
    await it.close()
  }
}), ...Object.entries(INSIDE).filter(([what]) => `inside: ${what}`.includes(wanted)).map(async ([what, [script, is]]) => {
  const said = await inside(script)
  tell('inside', what, is.test(said), said)
})])
console.log(`${wrong.length === 0 ? `VERDICT a pod on Vast.ai is raised and ended as said: ${held} hold` : `VERDICT ${wrong.length} BROKEN, ${held} hold`}, ${((Date.now() - began) / 1000).toFixed(0)} s`)
process.exitCode = wrong.length > 0 ? 1 : 0
