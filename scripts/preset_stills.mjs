// The still of each built-in preset, shown beside its description on the Presets card (preset_control.tsx):
// public/presets/<id>.webp, 192 x 108, drawn by the page with nothing over the scene. Run when a built-in preset is
// added or its picture changes. Draws on a shared pod (pod_first.mjs), the page built there from the working tree:
//
//   node scripts/preset_stills.mjs                                         every built-in preset
//   node scripts/preset_stills.mjs --only kerr,merger
//   node scripts/preset_stills.mjs check                                   every built-in preset has its still
//
// A preset is drawn once the scene waits for nothing (field's past run, programs and tables in) and SHOWN_S seconds
// more, its matter moved into the picture the preset is for
import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { openBrowser, serve } from './chrome.mjs'
import { podFirst } from './pod_first.mjs'
import { takeTurn } from './turn.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const folder = path.join(root, 'public', 'presets')
// The still, 192 x 108 after SCALE, is twice the size it is shown at
const WIDTH = 1280
const HEIGHT = 720
const SCALE = 0.15
const SHOWN_S = 7
const WAIT_MOST_S = 240
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// Read off the sources, not off the page: `check` opens none
function presetIds () {
  const ids = []
  for (const file of ['src/lib/simulation_presets.ts', 'src/lib/preset_scenes.ts', 'src/store/preset_store.ts']) {
    const text = fs.readFileSync(path.join(root, file), 'utf8')
    for (const match of text.matchAll(/DEFAULT_PRESET_ID = '([a-z0-9-]+)'/g)) ids.push(match[1])
    for (const match of text.matchAll(/^\s+id: '([a-z0-9-]+)',?\s*$/gm)) ids.push(match[1])
  }
  return [...new Set(ids)]
}

const args = process.argv.slice(2)
if (args[0] === 'check') {
  const missing = presetIds().filter(id => !fs.existsSync(path.join(folder, `${id}.webp`)))
  if (missing.length > 0) {
    console.log(`preset stills: ${missing.length} built-in ${missing.length === 1 ? 'preset has' : 'presets have'} no still (${missing.join(', ')}): node scripts/preset_stills.mjs`)
    process.exit(1)
  }
  console.log(`preset stills: every built-in preset has its still (${presetIds().length})`)
  process.exit(0)
}

// A preset named without --only would have every one of them drawn anew, eight minutes of a pod
if (args.length > 0 && (args.length !== 2 || args[0] !== '--only')) {
  console.error(`preset_stills.mjs takes "check" or "--only <preset>,<preset>", not: ${args.join(' ')}`)
  process.exit(2)
}
const option = name => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
podFirst(import.meta.url, { back: ['public/presets'] })
const server = await serve(process.env.SPACE_DIST ?? path.join(root, 'dist'))
const url = `http://127.0.0.1:${server.address().port}/`
const only = option('--only')?.split(',')

const release = await takeTurn('the presets\' stills')
const browser = await openBrowser({ width: WIDTH, height: HEIGHT })
const { send, evaluate } = browser
process.once('SIGINT', () => { void browser.close().finally(() => { release(); process.exit(130) }) })
try {
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false })
  await send('Page.enable')
  await send('Page.navigate', { url: `${url}?agent` })
  for (let tries = 0; tries < 600; tries++) {
    await sleep(200)
    if (await evaluate('Boolean(window.space && document.querySelector("[data-deck-bar]"))').catch(() => false)) break
  }
  await evaluate('window.space.opening.skip()')
  for (let tries = 0; tries < 300; tries++) {
    await sleep(100)
    if (await evaluate('window.space.readout().openingOver')) break
  }
  // Nothing over the scene, as a viewer judges a picture: H puts away the deck and what stands with it
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'h', code: 'KeyH', windowsVirtualKeyCode: 72, text: 'h' })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'h', code: 'KeyH', windowsVirtualKeyCode: 72 })
  await sleep(300)
  if (await evaluate('Boolean(document.querySelector("[data-deck-bar]"))')) throw new Error('the deck did not go away under H')

  const presets = await evaluate('window.space.preset.list().presets.map(preset => ({ id: preset.id, name: preset.name }))')
  // A browser of its own holds no saved preset: every one the page lists is built in
  const known = new Set(presets.map(preset => preset.id))
  const unlisted = presetIds().filter(id => !known.has(id))
  if (unlisted.length > 0) throw new Error(`the page lists no preset ${unlisted.join(', ')}: this script reads the ids off the sources`)
  fs.mkdirSync(folder, { recursive: true })
  let drawn = 0
  for (const preset of presets) {
    if (only && !only.includes(preset.id)) continue
    await evaluate(`(window.space.preset.apply(${JSON.stringify(preset.name)}), true)`)
    // Till the scene waits for nothing, a second running
    let calm = 0
    const began = Date.now()
    while (calm < 5 && Date.now() - began < WAIT_MOST_S * 1000) {
      await sleep(200)
      const waits = await evaluate('(() => { const now = window.space.readout(); const line = document.querySelector("[data-scene-waits]"); return now.past > 0 || now.compiling > 0 || (line !== null && getComputedStyle(line).opacity !== "0") })()')
      calm = waits ? 0 : calm + 1
    }
    if (calm < 5) console.log(`  ${preset.id}: still waiting after ${WAIT_MOST_S} s, drawn as it stands`)
    await sleep(SHOWN_S * 1000)
    const shot = await send('Page.captureScreenshot', { format: 'webp', quality: 82, clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: SCALE } })
    if (shot.error) throw new Error(shot.error.message)
    const file = path.join(folder, `${preset.id}.webp`)
    fs.writeFileSync(file, Buffer.from(shot.result.data, 'base64'))
    drawn++
    console.log(`  ${preset.id}: ${fs.statSync(file).size} bytes, after ${((Date.now() - began) / 1000).toFixed(1)} s`)
  }
  console.log(`preset stills: ${drawn} drawn into public/presets`)
} finally {
  await browser.close()
  release()
  server.close()
  server.closeAllConnections()
}
