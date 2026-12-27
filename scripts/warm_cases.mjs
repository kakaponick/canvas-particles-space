#!/usr/bin/env node
// Holds the browser that stands on a pod (mcp/warm_browser.mjs) to its word: a picture it draws is a new browser's to the
// byte, whatever it drew before; a page of another build is never drawn in place of this one; a film with a mistake costs
// it nothing; and a drawing whose job was stopped ends with it, the next call drawn all the same.
//
//   node scripts/pod.mjs run --pod <pod> -- node scripts/warm_cases.mjs [--light]
//
// It draws each scene by a new browser, then twice by the standing one, the second time in the other order, and prints
// the seconds of each. --light takes three scenes of few particles, for a machine that draws by its processor.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SPACE = '.claude/skills/space-scene/scripts/space.mjs'
if (!process.env.POD_KEPT || !process.env.SPACE_DIST) {
  console.error('run it on a pod, with the page: node scripts/pod.mjs run --pod <pod> -- node scripts/warm_cases.mjs')
  process.exit(2)
}
const light = process.argv.includes('--light')
const presets = fs.readdirSync(path.join(root, 'public', 'presets')).map(name => name.replace(/\.\w+$/, '')).sort()
// Spread over the presets, which hold a scene of every kind
const chosen = light ? [] : Array.from({ length: Math.min(12, presets.length) }, (_, at) => presets[Math.floor(at * presets.length / Math.min(12, presets.length))])
const small = { duration: 1, width: 320, height: 240, fps: 24 }
const FILMS = light
  ? { few: { ...small, settings: { numParticles: 500 } }, none: { ...small, settings: { fieldEnabled: false } }, large: { ...small, settings: { fieldEnabled: false, blackHoleSize: 60 } } }
  : Object.fromEntries(chosen.map(preset => [preset, { ...small, width: 960, height: 540, preset }]))

// A pod's folder of its own, so no other job's browser is met or ended
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'warm-cases-'))
const records = () => { try { return fs.readdirSync(path.join(folder, 'kept', 'browsers')).filter(name => name.endsWith('.json')).map(name => JSON.parse(fs.readFileSync(path.join(folder, 'kept', 'browsers', name), 'utf8'))) } catch { return [] } }
const wrong = []
const holds = (what, right, told = '') => {
  console.log(`${right ? 'holds ' : 'BROKEN'}  ${what}${told ? `: ${told}` : ''}`)
  if (!right) wrong.push(`${what}${told ? `: ${told}` : ''}`)
}
function still (name, how = {}, second = '0.5') {
  const film = path.join(folder, `${name}.json`)
  const out = path.join(folder, `${name}.png`)
  fs.rmSync(out, { force: true })
  const began = Date.now()
  const child = spawn(process.execPath, [SPACE, 'still', film, out, second], { cwd: root, env: { ...process.env, POD_KEPT: path.join(folder, 'kept'), POD_JOB: folder, ...how }, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
  let said = ''
  for (const from of [child.stdout, child.stderr]) from.on('data', part => { said += part })
  const ended = new Promise(resolve => child.once('close', code => resolve({
    code, said, seconds: (Date.now() - began) / 1000, browser: fs.existsSync(path.join(folder, 'browser')) ? fs.readFileSync(path.join(folder, 'browser'), 'utf8') : '',
    sum: fs.existsSync(out) ? crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex').slice(0, 12) : 'nothing'
  })))
  return { child, ended }
}
const drawn = async (...words) => await still(...words).ended
const median = list => [...list].sort((a, b) => a - b)[list.length >> 1].toFixed(1)
const FRESH = { SPACE_FRESH: '1' }
if (light) process.env.SPACE_PAGE_MS ??= '180000'

try {
  for (const [name, film] of Object.entries(FILMS)) fs.writeFileSync(path.join(folder, `${name}.json`), JSON.stringify(film))
  const names = Object.keys(FILMS)
  const cold = {}
  for (const name of names) {
    cold[name] = await drawn(name, { SPACE_COLD: '1' })
    if (cold[name].code !== 0) throw new Error(`${name}: ${cold[name].said}`)
  }
  await drawn(names[0], FRESH)
  const warm = []
  for (const order of [names, [...names].reverse()]) {
    for (const name of order) {
      const one = await drawn(name, FRESH)
      warm.push(one.seconds)
      holds(`${name}, ${order === names ? 'once' : 'in the other order'}`, one.sum === cold[name].sum && one.browser === 'warm', `${one.sum} for ${cold[name].sum}, ${one.browser}, ${one.seconds.toFixed(1)} s for ${cold[name].seconds.toFixed(1)}`)
    }
  }
  console.log(`a still: ${median(Object.values(cold).map(one => one.seconds))} s by a new browser, ${median(warm)} s by the standing one (medians)`)

  const again = await drawn(names[0])
  const once = await drawn(names[0])
  holds('a still drawn before is given as it was', once.sum === cold[names[0]].sum && again.sum === once.sum && /given as it was/.test(once.said), `${once.seconds.toFixed(1)} s`)

  const [stood] = records()
  fs.writeFileSync(path.join(folder, 'mistake.json'), JSON.stringify({ ...small, settings: { noSuchKey: 1 } }))
  const mistake = await drawn('mistake')
  holds('a film with a mistake is told and ends no browser', mistake.code === 1 && /noSuchKey/.test(mistake.said) && records()[0]?.pid === stood.pid)

  // Another build of the page, where this one's title is changed
  const other = path.join(folder, 'dist')
  fs.cpSync(process.env.SPACE_DIST, other, { recursive: true })
  fs.writeFileSync(path.join(other, 'index.html'), fs.readFileSync(path.join(other, 'index.html'), 'utf8').replace('</head>', '<meta name="case" content="1"></head>'))
  await drawn(names[0], { ...FRESH, SPACE_DIST: other })
  holds('another build of the page has a browser of its own', records().length === 2 && new Set(records().map(one => one.dist)).size === 2)

  // Stopped as its page draws, a field carried through ten minutes: the keeper hears the call go
  fs.writeFileSync(path.join(folder, 'long.json'), JSON.stringify({ ...small, duration: 600, settings: { numParticles: light ? 24000 : 200000 } }))
  const cut = still('long', FRESH, '599')
  for (let tries = 0; tries < 600 && !fs.existsSync(path.join(os.tmpdir(), 'space-chrome-turn')); tries++) await new Promise(resolve => setTimeout(resolve, 50))
  await new Promise(resolve => setTimeout(resolve, 500))
  holds('a long drawing is at work', cut.child.exitCode === null)
  try { process.kill(-cut.child.pid, 'SIGKILL') } catch {}
  await cut.ended
  await new Promise(resolve => setTimeout(resolve, 4000))
  holds('a drawing whose job was stopped ends with its browser', !records().some(one => one.dist === process.env.SPACE_DIST))
  const next = await drawn(names[0], FRESH)
  holds('the next call is drawn by a new one', next.sum === cold[names[0]].sum && next.browser === 'cold', next.browser)
} finally {
  for (const { pid } of records()) try { process.kill(pid, 'SIGTERM') } catch {}
  await new Promise(resolve => setTimeout(resolve, 3000))
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}
console.log(wrong.length > 0 ? `VERDICT ${wrong.length} cases do not hold:\n${wrong.join('\n')}` : 'VERDICT the standing browser draws what a new one draws, and ends with what breaks it')
process.exitCode = wrong.length > 0 ? 1 : 0
