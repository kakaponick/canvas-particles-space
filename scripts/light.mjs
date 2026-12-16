#!/usr/bin/env node
// The light of the field against how many particles give it and the frame rate (docs/scene.md, "A particle's
// light adds"): the trails' mean light over the frame, or over a patch of it, as the count and the rate change.
// Light that adds holds it per particle at every count and every rate. Needs Node 22+, Chrome, Chromium or Edge,
// and the page built (pnpm build).
//
//   node scripts/light.mjs [<dist>] [--counts 1000,3000,10000,30000,100000] [--rates 60,240] [--warm 4]
//                          [--over 2] [--seeds 11,12,13,14,15] [--patch x,y,w,h] [--set '<json>']
//
// It serves the build (this checkout's dist/ unless one is named) in headless Chrome at 1920x1080 with ?agent,
// ends its opening and steps the paused page's scene itself at a fixed frame rate (window.space.step): for each
// rate and count, the scene of --set on a black background with Particles at the count, from the start of each
// seed, --warm seconds of the scene, then --over seconds more read eight times (window.space.measure({ light })),
// whose mean over the reads and the seeds is the patch's light (a particle's light falls as the inverse square
// of its distance, so the few nearest the camera carry much of a small field's and one seed swings it), behind the holes and in front of them together, in linear light. The patch is
// in device pixels from the top left, the whole frame unless --patch names one. A line a count: the mean light
// at each rate, that light per particle as a share of its value at the first count, and the last rate against
// the first. The script takes the machine's turn (turn.mjs), as every script that draws in Chrome does.
//
// A new stamp, fade or composite is read back so before it is drawn anywhere else: `--counts 24000 --rates 60
// --warm 1 --over 1` prints NaN for a layer a NaN poisoned, which a half-float trail keeps for ever and the
// composite shows as black, while `lab.mjs shaders` and the mirrors pass. (A ratio that feeds asin or acos is
// held within [-1, 1] wherever it divides: Direct3D divides by a reciprocal, so r / r comes out a hair over 1.)
// A law of the trails is read at the ends of the knobs it reads too (--set '{"trailIntensity":0.02}' --rates
// 60,240), and a rounding is modelled in Node before the card, a few lines that round to the format as
// glsl_run.mjs rounds to 32 bits: near its steady level a trail's change in a frame rounds back to itself in
// a half float, which a law in doubles never meets.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { openBrowser } from './chrome.mjs'
import { getReady, takeTurn } from './turn.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = name => {
  const at = args.indexOf(name)
  if (at < 0) return undefined
  const [, value] = args.splice(at, 2)
  return value
}
const numbers = text => text.split(',').map(Number)
const counts = numbers(flag('--counts') ?? '1000,3000,10000,30000,100000')
const rates = numbers(flag('--rates') ?? '60,240')
const warm = Number(flag('--warm') ?? 4)
const over = Number(flag('--over') ?? 2)
const seeds = numbers(flag('--seeds') ?? flag('--seed') ?? '11,12,13,14,15')
const patch = numbers(flag('--patch') ?? '0,0,1920,1080')
const scene = flag('--set')
const extra = scene === undefined ? {} : JSON.parse(scene)
const dist = path.resolve(args[0] ?? path.join(root, 'dist'))
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const READS = 8
// Steps handed to the page in one call, so no call holds the page for long
const CHUNK = 120
// A fresh profile compiles the whole step cold in minutes (docs/step_cost.md): the first frame is waited for this
// long at most, step_pair.mjs's half hour
const FIRST_FRAME_MS = 1800000

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.md': 'text/markdown', '.png': 'image/png' }

function serve (folder) {
  const missing = file => !fs.existsSync(file) || fs.statSync(file).isDirectory()
  const server = createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname)
    let file = path.join(folder, name)
    if (name === '/' || missing(file)) file = path.join(folder, 'index.html')
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(response)
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)))
}

async function run () {
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`${dist} has no index.html; run pnpm build`)
  const server = await serve(dist)
  const browser = await getReady(() => openBrowser({ width: 1920, height: 1080 }))
  const { send, evaluate } = browser
  const release = await takeTurn('light.mjs')
  try {
    await send('Page.enable')
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?agent` })
    let drawing = false
    for (let waited = 0; waited < FIRST_FRAME_MS && !drawing; waited += 250) {
      await sleep(250)
      drawing = await evaluate('typeof window.space === "object" && window.space.readout().fps > 0').catch(() => false)
    }
    if (!drawing) throw new Error(`the page drew no frame in ${FIRST_FRAME_MS / 1000} s`)
    await evaluate('window.space.opening.skip()')
    await evaluate('window.space.frames(30)')
    const card = await evaluate('(() => { const gl = document.createElement("canvas").getContext("webgl2"); const info = gl && gl.getExtension("WEBGL_debug_renderer_info"); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "a card it does not name" })()')
    console.log(`${path.relative(root, dist) || dist} at 1920x1080 on ${card}; patch ${patch.join(',')}; seeds ${seeds.join(',')}; ${warm} s warm, ${over} s read ${READS} times${scene === undefined ? '' : `; set ${scene}`}`)
    const steps = async (count, rate, from) => {
      for (let done = 0; done < count; done += CHUNK) {
        const now = Math.min(CHUNK, count - done)
        const options = done === 0 && from !== undefined ? { rate, seed: from } : { rate }
        await evaluate(`window.space.step(${now}, ${JSON.stringify(options)})`)
      }
    }
    const light = {}
    for (const rate of rates) {
      for (const count of counts) {
        const set = { ...extra, numParticles: count, backgroundR: 0, backgroundG: 0, backgroundB: 0 }
        const clamped = await evaluate(`JSON.stringify(window.space.set(${JSON.stringify(set)}).clamped)`)
        if (clamped !== '[]' && clamped !== '{}') console.log(`set clamped: ${clamped}`)
        // Each seed from its start, the light the mean over the seeds: under the inverse square the few
        // particles nearest the camera carry much of a small field's light, so one seed swings it
        const each = Math.max(1, Math.round(over * rate / READS)) + 1
        const bySeed = []
        for (const seed of seeds) {
          await steps(Math.round(warm * rate), rate, seed)
          // One step more than an even share, so the reads do not land at one phase of anything that beats
          let sum = 0
          for (let read = 0; read < READS; read++) {
            await steps(each, rate)
            const got = JSON.parse(await evaluate(`JSON.stringify(window.space.measure({ light: ${JSON.stringify(patch)} }).light)`))
            sum += got.behind + got.front
          }
          bySeed.push(sum / READS)
        }
        light[`${rate} ${count}`] = bySeed.reduce((a, b) => a + b, 0) / bySeed.length
        console.error(`  ${rate} Hz, ${count}: light ${light[`${rate} ${count}`].toExponential(4)}, by seed ${bySeed.map(value => value.toExponential(3)).join(' ')}`)
      }
    }
    // The table: per count, the light at each rate, per particle against the first count, the last rate
    // against the first
    const first = rates[0]
    const last = rates[rates.length - 1]
    console.log(['particles'.padStart(10), ...rates.flatMap(rate => [`light ${rate} Hz`.padStart(14), 'per particle'.padStart(13)]), ...(rates.length > 1 ? [`${last} / ${first}`.padStart(10)] : [])].join(' '))
    for (const count of counts) {
      const cells = [String(count).padStart(10)]
      for (const rate of rates) {
        const value = light[`${rate} ${count}`]
        const base = light[`${rate} ${counts[0]}`]
        cells.push(value.toExponential(4).padStart(14), (value / count / (base / counts[0])).toFixed(3).padStart(13))
      }
      if (rates.length > 1) cells.push((light[`${last} ${count}`] / light[`${first} ${count}`]).toFixed(3).padStart(10))
      console.log(cells.join(' '))
    }
  } finally {
    release()
    await browser.close()
    server.close()
  }
}

await run()
