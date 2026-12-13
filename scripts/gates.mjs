#!/usr/bin/env node
// Holds each spec's `gate` and `mode` to the picture: a setting the specs say is held back draws the same
// frame at both its ends while its gate is shut, and another frame at one end or the other while the gate is
// open. `set()` and a film's plan tell an agent `inert` from those two fields, so a gate that is wrong tells
// an agent a knob that acts does nothing; this is the check a gate passes before it enters a spec. Needs the
// page built (pnpm build), Node 22+ and Chrome, Chromium or Edge.
//
//   node scripts/gates.mjs                       every gated setting and every setting of one mode
//   node scripts/gates.mjs --keys a,b,c          only these
//   node scripts/gates.mjs --entry fieldEnabled  only the settings whose gate names this key
//   node scripts/gates.mjs --shut                only the shut side (the one inert is told from)
//   node scripts/gates.mjs --json <file>         every frame's hash and verdict, whole
//
// A frame is a still of a film of 3 s at 640x360, drawn at 2 s through the space server (mcp/space_mcp.mjs,
// which takes its turn on the machine as every preview does, each still its own: one key's 39 stills waited 28
// turns, 37 minutes, while films landed, so start it first, in the background, with no limit under an hour and
// a half) from this checkout's dist/; one seed draws the
// same bytes every time, so two frames are compared by the hash of the JPEG the server returns. A JPEG at 0.9
// can round a difference of a level or two in a smooth region away: a shut gate is held to "no difference
// the eye could find", which is what an agent told `inert` needs.
//
// Shut: in three scenes (the default, a busy one, the sheet's marks), for each entry of a gate (a key that
// must be on, '!key' off, 'a|b' either), the scene with every other entry open and that one shut, the
// settings that name it all at their lowest and then all at their highest, against all at their defaults:
// three frames for a group of settings, and the group split into its settings only when they differ. The mode: the same with 3D the other way. A line `SHUT ... draws`
// is a gate the specs hold that the picture does not, a defect: the gate is wrong or misses an entry.
// Open: each setting in the scene its gate opens (OPEN below, and SCENES for what a setting needs that no
// setting names), at its highest and then at its lowest against its default. A line `OPEN ... nothing` is a
// setting that showed nothing where its gate was open: a scene that does not show it (add it to SCENES), a
// gate that misses an entry, or a knob that does nothing at all; each is read in the code. A 3 s still shows
// only what its scene lights by its second second, so what needs a clock, a table or minutes (the title's
// keys, the jets', matter on the sheet, the companion's slow knobs, a blast's remnant: over a hundred keys,
// 10.12.2026) reads OPEN nothing: read an open verdict of --json as "not shown", never as "inert".
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import readline from 'node:readline'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = name => {
  const at = args.indexOf(name)
  if (at < 0) return undefined
  const [, value] = args.splice(at, 2)
  return value
}
const onlyKeys = flag('--keys')?.split(',').map(key => key.trim()).filter(Boolean)
const onlyEntry = flag('--entry')
const written = flag('--json')
const shutOnly = args.includes('--shut')

// The value that opens a gate's key where its default leaves it shut, and makes what stands behind it seen
const OPEN = {
  fieldOrbit: 0.6,
  companionSize: 0.5,
  companionWaves: 1,
  ringing: 1.5,
  blast: 1.5,
  star: 1,
  title: 1,
  titleText: 'GATE',
  shape: 1,
  shapeShare: 1,
  shapeA: 'O',
  shapeMorph: 0.5,
  nebulaCore: 0.8,
  gridBeamRun: 20,
  planetHaze: 0.6,
  gridFrontGhost: 0.6,
  flowA: 1.8,
  flowACount: 3000,
  flowB: 1.8,
  flowBCount: 3000,
  flowC: 1.8,
  flowCCount: 3000,
  flowTrace: 1,
  orbitCount: 8,
  orbitTrail: 2,
  orbitTidal: 1,
  blackHoleSpin: 0.9,
  gridSheet: 0.6,
  gridSky: 0.6,
  gridLattice: 0.6,
  gridHorizon: 0.8,
  gridRide: 0.5,
  gridFront: 1,
  gridFrontPhotons: 1,
  gridFrontField: 1,
  gridFrontFieldLine: 1,
  gridBeams: 1,
  lightPath: 1,
  lightPathStraight: 1,
  spinAxisLine: 1,
  spinAxisTurn: 1,
  dragRings: 1,
  fieldLines: 1,
  neutronStar: 1,
  neutronLoopLight: 1,
  magnet: 1,
  whiteHole: 1,
  planet: 1,
  nebula: 1,
  cosmicWeb: 1,
  plasma: 1,
  bloom: 1,
  vignette: 0.6,
  filmGrain: 0.5,
  lensFringe: 0.5,
  letterbox: 0.1,
  expansion: 1,
  threeDImage: 1,
  threeDFrontDepth: 0.5
}

// What else an opened key needs to be seen: a title lit by the light front waits for a blast, so the title
// is opened fading in
const OPEN_WITH = {
  title: { titleEntrance: 1, titleText: 'GATE' },
  shape: { shapeA: 'O' }
}

// An entry of either key opens by the first it names but these, which fetch tables the page does not hold
const AVOID = ['magnet']

// What a setting needs to be seen that no gate names: something behind the hole, matter reaching it
const SHEET_SEEN = { gridSheet: 0.6, cameraPitch: 50 }
const SCENES = {
  fieldAtHole: { blackHoleX: 0.3 },
  fieldOrbitRadius: { fieldOrbit: 0.6 },
  fieldOrbitSpread: { fieldOrbit: 0.6 },
  orbitalSwirlSpeed: { orbitalStrength: 200, gravityInertia: 0.9 },
  orbitalSpinFollow: { orbitalStrength: 200, spinTilt: 60 },
  orbitalSpinFollowCurve: { orbitalStrength: 200, spinTilt: 60 },
  skyCenter: { blackHoleX: 0.3, fieldAtHole: 1 },
  colorEmber: { blast: 60 },
  gridTilt: { gridSheet: 0.6 },
  gridWaveOrbit: { gridSheet: 0.6, cameraPitch: 50 },
  companionWaves: { gridSheet: 0.6, cameraPitch: 50 },
  gridLatticeUnit: { gridLattice: 0.6 },
  ...Object.fromEntries(['spinAxisTurn', 'spinAxisTurnAt', 'spinAxisTurnArc', 'spinAxisHead', 'dragRingPace'].map(key => [key, { blackHoleSpin: 0.9, cameraPitch: 50 }])),
  ...Object.fromEntries(['gridRideDepth', 'gridRideSoft', 'gridRideFar', 'gridRideWave', 'gridRideCut'].map(key => [key, { lensingEnabled: false, ...SHEET_SEEN }])),
  gravityWaveGain: { gridSky: 0.6, ringing: 0.5, ringdownAmplitude: 0.1 },
  // A disc's heat needs a disc: matter in orbit, lit by its heat
  discKelvin: { fieldOrbit: 0.6, fieldOrbitHeat: 1 },
  // The traced disc's tint needs its sides moving toward and away from the camera: the Traced Disc preset's
  // flow, ten degrees above its plane
  flowTraceTint: {
    fieldEnabled: false, blackHoleSize: 2.5, cameraZoom: 4, cameraYaw: 0, cameraPitch: -80, flowA: 1, flowACount: 30000, flowAFrom: 4.5,
    flowATo: 1.2, flowASpread: 2, flowASwirl: 0.6, flowALife: 40, flowATrail: 3, flowASize: 1, flowAThick: 0, flowTrace: 1
  },
  // A star torn as it is born, the Sun round a hole of a million Suns (r_t 23 r_s, past the default orbits): the
  // default star, a white dwarf, is swallowed whole and leaves no debris
  ...Object.fromEntries(['orbitTidalShare', 'orbitStarIndex', 'orbitTidalSpread'].map(key => [key, { orbitStarRadius: -0.63, orbitStarMass: -6 }])),
  ...Object.fromEntries(['gridBeams', 'gridBeamX', 'gridBeamNear', 'gridBeamFar', 'gridBeamRun', 'gridBeamTrail', 'gridBeamWidth', 'gridBeamFade', 'gridBeamColor',
    'gridFrontX', 'gridFrontY', 'gridFrontRun', 'gridFrontPulseGap', 'gridFrontStrength', 'gridFrontField', 'gridFrontFieldLine', 'gridFrontFieldWidth', 'gridFrontFieldColor'].map(key => [key, { ...SHEET_SEEN, gridBeams: 4, cameraPitch: 70 }])),
  // A zone wider than the throat's rim, which takes the light: Light Field 1 lies within it, where evenness
  // has nothing to slow
  gridFrontFieldEven: { ...SHEET_SEEN, gridBeams: 4, cameraPitch: 70, gridFrontField: 3.5 }
}

// The second scene a shut gate is held in: everything a setting could reach the frame through at once (the
// flows, matter in orbit, stars, the grids, a second hole, a spinning hole, the sky), so a gate that holds in
// the default scene alone, where the field is all that moves, fails here
const BUSY = {
  flowA: 1.8,
  flowACount: 3000,
  fieldOrbit: 0.6,
  orbitCount: 8,
  orbitTrail: 2,
  gridSheet: 0.6,
  gridSky: 0.6,
  gridLattice: 0.6,
  gridHorizon: 0.8,
  gridRide: 0.5,
  companionSize: 0.5,
  blackHoleSpin: 0.9,
  nebula: 1,
  title: 1,
  titleEntrance: 1,
  titleText: 'GATE'
}

// A third: what is laid on the sheet with no sheet drawn (the path of light, the spin's axis, the drag's
// rings, the light front, its photons and the beams, matter on the sheet), seen from above
const SHEET = {
  lightPath: 1,
  lightPathStraight: 1,
  spinAxisLine: 1,
  dragRings: 1,
  gridFront: 1,
  gridFrontPhotons: 1,
  gridBeams: 1,
  gridRide: 0.5,
  blackHoleSpin: 0.9,
  cameraPitch: 50
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function loadRegistries () {
  const source = file => JSON.stringify(path.join(root, 'src', file).replaceAll(path.sep, '/'))
  const entry = `
export { SLIDERS, TOGGLES, COLORS, SHAPES, TEXTS } from ${source('lib/agent_values.ts')}
export { readGate, PLAIN_SETTING_GATES } from ${source('lib/simulation_specs.ts')}
export { DEFAULT_PRESET } from ${source('store/preset_store.ts')}
`
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-gates-')), 'registries.mjs')
  try {
    await esbuild.build({ stdin: { contents: entry, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

const { SLIDERS, TOGGLES, COLORS, SHAPES, TEXTS, readGate, PLAIN_SETTING_GATES, DEFAULT_PRESET } = await loadRegistries()
const defaults = DEFAULT_PRESET.settings

// What is known of each setting: its gate, its mode and the two ends it is drawn at
function factsOf (key) {
  if (key in SLIDERS) return { gate: SLIDERS[key].gate ?? [], mode: SLIDERS[key].mode, ends: [SLIDERS[key].min, SLIDERS[key].max] }
  if (key in COLORS) return { gate: COLORS[key].gate ?? [], ends: ['#000000', '#ffffff'] }
  if (key in SHAPES) return { gate: SHAPES[key].gate ?? [], ends: ['', 'O'] }
  if (key in TEXTS) return { gate: TEXTS[key].gate ?? [], ends: ['', 'GATE'] }
  if (key in TOGGLES) return { gate: PLAIN_SETTING_GATES?.[key] ?? [], ends: [false, true] }
  return null
}

const isOn = value => value !== 0 && value !== false && value !== '' && value !== undefined
const openValue = key => {
  if (isOn(defaults[key])) return defaults[key]
  if (key in OPEN) return OPEN[key]
  // A slider OPEN does not name opens at the middle of its range
  if (key in SLIDERS) {
    const { min, max, step } = SLIDERS[key]
    return min + Math.round((max - min) / 2 / step) * step
  }
  if (key in TOGGLES) return true
  throw new Error(`No value opens ${key}: its default is off; give it one in OPEN`)
}
const shutValue = key => key in TOGGLES ? false : (key in SHAPES || key in TEXTS) ? '' : 0

// The patch that opens one entry of a gate, and the one that shuts it
const openEntry = entry => {
  const parts = readGate(entry)
  const first = parts.find(part => !AVOID.includes(part.key)) ?? parts[0]
  return first.on ? { ...OPEN_WITH[first.key], [first.key]: openValue(first.key) } : { [first.key]: shutValue(first.key) }
}
const shutEntry = entry => Object.fromEntries(readGate(entry).map(({ key, on }) => [key, on ? shutValue(key) : openValue(key)]))
const scenesOf = group => Object.assign({}, ...group.map(key => SCENES[key] ?? {}))
const openGate = (gate, key) => Object.assign({}, ...gate.map(openEntry), SCENES[key] ?? {})

const keys = [...Object.keys(SLIDERS), ...Object.keys(COLORS), ...Object.keys(SHAPES), ...Object.keys(TEXTS), ...Object.keys(TOGGLES)]
  .filter(key => {
    const facts = factsOf(key)
    if (!facts || (facts.gate.length === 0 && !facts.mode)) return false
    if (onlyKeys && !onlyKeys.includes(key)) return false
    if (onlyEntry && !facts.gate.some(entry => readGate(entry).some(part => part.key === onlyEntry))) return false
    return true
  })
if (keys.length === 0) {
  console.error('No gated setting matches')
  process.exit(2)
}

// The space server, as space.mjs drives it
const server = spawn(process.execPath, [path.join(root, 'mcp', 'space_mcp.mjs')], { cwd: root, stdio: ['pipe', 'pipe', 'inherit'] })
const waiting = new Map()
let nextId = 1
readline.createInterface({ input: server.stdout }).on('line', line => {
  const message = JSON.parse(line)
  if (message.id === undefined) return
  waiting.get(message.id)?.resolve(message)
  waiting.delete(message.id)
})
const call = (method, params) => new Promise((resolve, reject) => {
  const id = nextId++
  waiting.set(id, { resolve, reject })
  server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
})

const drawn = new Map()
let stills = 0
async function frame (settings) {
  const film = { duration: 3, width: 640, height: 360, settings }
  const name = JSON.stringify(settings, Object.keys(settings).sort())
  if (drawn.has(name)) return drawn.get(name)
  const reply = await call('tools/call', { name: 'space_preview', arguments: { film, at: [2], still: true } })
  if (reply.error) throw new Error(reply.error.message)
  const image = reply.result.content.find(part => part.type === 'image')
  if (reply.result.isError || !image) throw new Error(reply.result.content.map(part => part.text).join('\n'))
  stills++
  const hash = createHash('sha1').update(image.data).digest('hex').slice(0, 12)
  drawn.set(name, hash)
  return hash
}

const report = []
const failures = []
const at = (group, end) => Object.fromEntries(group.map(key => [key, factsOf(key).ends[end]]))

// Shut: each entry, and the mode, with the rest open, the group at its defaults, its lowest, its highest
async function shut (label, scene, group) {
  if (group.length === 0) return
  const rest = await frame(scene)
  const low = await frame({ ...scene, ...at(group, 0) })
  const high = await frame({ ...scene, ...at(group, 1) })
  if (low === rest && high === rest) {
    for (const key of group) report.push({ key, side: 'shut', by: label, same: true })
    return
  }
  if (group.length > 1) {
    for (const key of group) await shut(label, scene, [key])
    return
  }
  report.push({ key: group[0], side: 'shut', by: label, same: false })
  failures.push(`SHUT ${group[0]}: draws with ${label} (${low === rest ? '' : 'lowest '}${high === rest ? '' : 'highest'})`.replace(' )', ')'))
}

try {
  await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'gates', version: '1' } })
  // Settings with the same gate and mode share their scenes
  const groups = new Map()
  for (const key of keys) {
    const { gate, mode } = factsOf(key)
    const sign = JSON.stringify([gate, mode ?? ''])
    if (!groups.has(sign)) groups.set(sign, { gate, mode, keys: [] })
    groups.get(sign).keys.push(key)
  }
  for (const { gate, mode, keys: group } of groups.values()) {
    const threeD = mode === undefined ? {} : { threeD: mode === '3d' }
    for (const [where, around] of [['', {}], [' in the busy scene', BUSY], [' on the sheet', SHEET]]) {
      for (const entry of gate) {
        const scene = { ...around, ...openGate(gate.filter(other => other !== entry)), ...scenesOf(group), ...threeD, ...shutEntry(entry) }
        await shut(`${entry} shut${where}`, scene, group.filter(key => !readGate(entry).some(part => part.key === key) && !(key in around)))
      }
      if (mode) await shut(`3D ${mode === '3d' ? 'off' : 'on'}${where}`, { ...around, ...openGate(gate), ...scenesOf(group), threeD: mode !== '3d' }, group.filter(key => !(key in around)))
    }
    if (shutOnly) continue
    for (const key of group) {
      const scene = { ...openGate(gate, key), ...threeD }
      const rest = await frame(scene)
      const [lowest, highest] = factsOf(key).ends
      const acts = await frame({ ...scene, [key]: highest }) !== rest || await frame({ ...scene, [key]: lowest }) !== rest
      report.push({ key, side: 'open', same: !acts })
      if (!acts) failures.push(`OPEN ${key}: nothing at either end with ${gate.join(', ') || 'no gate'} open${mode ? ` in ${mode}` : ''}`)
    }
    process.stderr.write(`${report.length} verdicts, ${stills} stills\n`)
  }
} finally {
  server.stdin.end()
  await Promise.race([new Promise(resolve => server.once('exit', resolve)), sleep(10000)])
}

if (written) fs.writeFileSync(written, JSON.stringify({ report, failures }, null, 1))
const shutHeld = report.filter(line => line.side === 'shut' && line.same).length
const opened = report.filter(line => line.side === 'open' && !line.same).length
console.log(failures.join('\n'))
console.log(`${keys.length} settings, ${stills} stills: ${shutHeld} shut gates draw nothing, ${opened} settings act with their gate open; ${failures.length} failures`)
if (failures.length > 0) process.exitCode = 1
