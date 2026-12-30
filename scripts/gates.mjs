#!/usr/bin/env node
// Holds each spec's `gate` to the picture: a setting the specs say is held back draws the same frame at both
// its ends while its gate is shut, and another frame at one end or the other while the gate is open. `set()`
// and a film's plan tell an agent `inert` from that field, so a gate that is wrong tells an agent a knob that
// acts does nothing; this is the check a gate passes before it enters a spec. Needs the
// page built (pnpm build), Node 22+ and Chrome, Chromium or Edge.
//
//   node scripts/gates.mjs                       every gated setting
//   node scripts/gates.mjs --keys a,b,c          only these
//   node scripts/gates.mjs --entry fieldEnabled  only the settings whose gate names this key
//   node scripts/gates.mjs --shut                only the shut side (the one inert is told from)
//   node scripts/gates.mjs --through             only the shut side of the entries a setting has through another it needs
//   node scripts/gates.mjs --json <file>         every frame's hash and verdict, whole
//   node scripts/gates.mjs --kept <file>         each still's hash kept there as it is drawn and read back by the next run
//                                                on the same build: a run cut short in a long queue goes on from there
//
// A frame is a still of a film of 3 s at 640x360, drawn at 2 s through the space server (mcp/space_mcp.mjs,
// for which this script holds the machine's turn itself, TURN_MS of stills at a time and then behind whoever waits)
// on a shared pod (pod_first.mjs); one seed draws the
// same bytes every time, so two frames are compared by the hash of the JPEG the server returns. A JPEG at 0.9
// can round a difference of a level or two in a smooth region away: a shut gate is held to "no difference
// the eye could find", which is what an agent told `inert` needs.
//
// Shut: in three scenes (the default, a busy one, the sheet's marks), for each entry of a gate (a key that
// must be on, '!key' off, 'a|b' either), the scene with every other entry open and that one shut, the
// settings that name it all at their lowest and then all at their highest, against all at their defaults (one whose
// change acts by itself, TURNED, is taken there by a track, from its default, inside the film):
// three frames for a group of settings, and the group split into its settings only when they differ. A line
// `SHUT ... draws` is a gate the specs hold that the picture does not, a defect: the gate is wrong or misses an
// entry. The entries are the gate's own and those of every setting it needs on (a ring's width waits for the hole
// its ring needs: partOpen of setting_gates.ts).
// Open: each setting in the scene its gate opens (OPEN below, and SCENES for what a setting needs that no
// setting names), at its highest and then at its lowest against its default. A line `OPEN ... nothing` is a
// setting that showed nothing where its gate was open: a scene that does not show it (add it to SCENES), a
// gate that misses an entry, or a knob that does nothing at all; each is read in the code. A 3 s still shows
// only what its scene lights by its second second, so what needs a clock, a table or minutes (the title's
// keys, matter on the sheet, the companion's slow knobs, a blast's remnant: over a hundred keys,
// 10.12.2026) reads OPEN nothing: read an open verdict of --json as "not shown", never as "inert". A setting of the
// hand's alone (HAND) moves no picture by itself, so its open side is not asked: its gate is that of what the hand turns by it.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { startFilms } from './film_client.mjs'
import { podFirst } from './pod_first.mjs'
import { takeTurn } from './turn.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
podFirst(import.meta.url)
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
const keptIn = flag('--kept')
const throughOnly = args.includes('--through')
const shutOnly = throughOnly || args.includes('--shut')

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
  starSystem: '[{"name":"Star","mass":0.3,"radius":1,"closest":4,"phase":30,"heat":6000},{"name":"World","radius":0.8,"closest":7,"phase":-40}]',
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
  neutronLoopLight: 1,
  neutronBeam: 1,
  whiteHole: 1,
  nebula: 1,
  galaxy: 1,
  galaxyFront: 24,
  meet: 1,
  cluster: 1,
  clusterDust: 1,
  cosmicWeb: 1,
  plasma: 1,
  bloom: 1,
  vignette: 0.6,
  filmGrain: 0.5,
  photoNoise: 0.1,
  photoFringe: 2,
  starGhost: 0.1,
  lensFringe: 0.5,
  letterbox: 0.1,
  expansion: 1,
  threeDImage: 1,
  threeDFrontDepth: 0.5
}

// The list that opens a gate by a face of its bodies ('starSystem=neutron')
const FACED = {
  neutron: '[{"name":"Star","face":"neutron","stead":"main","radius":1.14}]',
  donor: '[{"name":"Neighbour","face":"donor","mass":0.7,"radius":3,"closest":6,"tilt":60,"phase":-50,"heat":4100}]',
  planet: '[{"name":"Earth","face":"planet","stead":"main","radius":2}]',
  'planet without a star': '[{"name":"Earth","face":"planet","stead":"main","radius":2}]',
  sun: '[{"name":"Sun","face":"sun","radius":2,"heat":5772,"closest":6}]',
  earth: '[{"name":"Earth","face":"earth","mass":0.00052,"radius":1,"closest":9}]',
  'earth without a star': '[{"name":"Earth","face":"earth","mass":0.00052,"radius":1,"closest":9}]'
}

// What else an opened key needs to be seen: a title lit by the light front waits for a blast, so the title
// is opened fading in
const OPEN_WITH = {
  title: { titleEntrance: 1, titleText: 'GATE' },
  shape: { shapeA: 'O' }
}

// A near star by itself, before a camera at rest
const NEAR_SUN = { blackHoleSize: 0, gridLatticeUnit: 0.01, sunPace: 0, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0 }

// What a setting needs to be seen that no gate names: something behind the hole, matter reaching it
const EARTH_ALONE = { blackHoleSize: 0, fieldEnabled: false }
const SHEET_SEEN = { gridSheet: 0.6, cameraPitch: 50 }
const SCENES = {
  // The poles its gas falls on are a neutron star's, clear of whose surface the disc ends
  donorFall: { starSystem: `${FACED.neutron.slice(0, -1)},${FACED.donor.slice(1)}`, donorDiscInner: 1.8 },
  fieldAtHole: { blackHoleX: 0.3 },
  // The tint is a fast flight's
  ...Object.fromEntries(['flightTintGradient', 'flightTintLimit', 'flightTintFrom', 'flightTintFull', 'flightTintAhead', 'flightTintEdge', 'flightTintBehind'].map(key => [key, { baseSpeed: 0.3 }])),
  fieldOrbitRadius: { fieldOrbit: 0.6 },
  fieldOrbitSpread: { fieldOrbit: 0.6 },
  orbitalSwirlSpeed: { orbitalStrength: 200, gravityInertia: 0.9 },
  orbitalSpinFollow: { orbitalStrength: 200, spinTilt: 60 },
  orbitalSpinFollowCurve: { orbitalStrength: 200, spinTilt: 60 },
  skyCenter: { blackHoleX: 0.3, fieldAtHole: 1 },
  colorEmber: { blast: 60 },
  // What the shocks light is a remnant's, and a grain throws the flash's light while the front still crosses the dust
  supernovaSheets: { blast: 13.6 },
  supernovaFolds: { blast: 13.6 },
  ...Object.fromEntries(['supernovaHaze', 'supernovaHairs', 'supernovaWind', 'supernovaWindSize', 'supernovaHydrogenColor', 'supernovaOxygenColor',
    'supernovaSulphurColor', 'supernovaHazeColor', 'supernovaFilter'].map(key => [key, { blast: 10.3 }])),
  // An old shock's threads are its own once it has cooled
  ...Object.fromEntries(['supernovaRipples', 'supernovaRippleSize', 'supernovaDrawn', 'supernovaThread', 'supernovaCooling', 'supernovaCooled', 'supernovaVeil', 'supernovaCover',
    'supernovaTorn', 'supernovaBare', 'supernovaStretch'].map(key => [key, { blast: 14 }])),
  // Its net shows from near alone
  ...Object.fromEntries(['supernovaNetSize', 'supernovaNetDepth', 'supernovaNetLight'].map(key => [key, { blast: 14, cameraZoom: 24 }])),
  dustForward: { lightCrossTime: 18, echoPowerDecay: 30, echoDecay: 0.4 },
  // A granule, a spot's fibres and what moves them show from near; a giant's colours part where its cells are huge; the white corona
  // where a body covers the face
  ...Object.fromEntries(['sunGranules', 'sunLife', 'sunAge', 'sunPenumbra', 'sunFlow', 'sunWaves', 'sunShed', 'sunFieldLines', 'sunFieldCount', 'sunFieldWaves', 'sunFieldReflection', 'sunFieldSway', 'sunFieldUnder', 'sunPolarity'].map(key => [key, { ...NEAR_SUN, cameraZoom: 56, starSystem: '[{"name":"Sun","face":"sun","mass":0.0001,"radius":25.5}]', sunLongitude: 7.75, sunTilt: 20.9 }])),
  sunBands: { sunCells: 45 },
  // A flash is a few thousand kilometres long
  sunSparks: { ...NEAR_SUN, cameraZoom: 56, sunSeen: 1, sunLongitude: 73 },
  ...Object.fromEntries(['sunSource', 'sunLoops', 'sunLoopWaves', 'sunStrands', 'sunNetwork', 'sunStir', 'sunHoles', 'sunFilaments', 'sunCorona', 'sunCoronaHeight', 'sunRange'].map(key => [key, { sunSeen: 2, sunLongitude: 73 }])),
  sunRays: { ...NEAR_SUN, cameraZoom: 11, systemSpeed: 0, starSystem: '[{"name":"Sun","face":"sun","mass":0.0001,"radius":2},{"name":"Moon","mass":0,"radius":1.05,"closest":44.4,"tilt":90,"phase":90}]' },
  // The Earth's flight starts over within a still's two seconds only where it flies fast; a photograph's light shows near its place; what
  // its night side keeps, by night
  // (flown at life's pace, and alone: beside a hole the field's past is hours of life, and settles for minutes)
  ...Object.fromEntries(['earthFlight', 'earthPlace', 'earthLatitude', 'earthLongitude', 'earthHeight', 'earthLens', 'earthDown', 'earthHeading', 'earthRoll', 'earthCourse', 'earthTime',
    'earthSunAt', 'earthSunUp', 'earthClouds', 'earthWind', 'earthAir', 'earthOzone', 'earthExposure', 'earthWhite', 'earthContrast', 'earthColor', 'earthClear', 'earthFalloff'].map(key => [key, EARTH_ALONE])),
  earthStretch: { ...EARTH_ALONE, earthTime: 3000 },
  earthDissolve: { ...EARTH_ALONE, earthTime: 60, earthStretch: 400 },
  earthPhoto: { ...EARTH_ALONE, earthLatitude: 25.76, earthLongitude: 28.51, earthSunAt: 169.3, earthSunUp: 69.4 },
  earthNight: { ...EARTH_ALONE, earthSunUp: -40 },
  // The core lights the dust its blast's matter has not cleared
  dustCore: { lightCrossTime: 18, echoPowerDecay: 30, echoDecay: 0.4 },
  // The camera's lean needs its swing, and what turns to face it a camera off the front
  ...Object.fromEntries(['cameraBankLag', 'cameraBankMax'].map(key => [key, { cameraSpin: 120 }])),
  shapeFace: { cameraYaw: 60 },
  nebulaDriftFollow: { cameraYaw: 60 },
  // The way a galaxy's plane tips needs a tilt, its clouds' motion a clock, and the light late on its way a plane seen aslant
  galaxyNode: { galaxyTilt: 50 },
  // The picture of a cluster shows its heavy stars' place, clumps, dust and a telescope's rays where its stars are few and
  // bright, as the Pleiades; from outside, one exposure and that of the light where the camera stands differ
  ...Object.fromEntries(['clusterClumps', 'clusterSegregation', 'clusterDustLight', 'clusterStreaks', 'clusterDustSize', 'clusterDustColor', 'clusterClock', 'clusterPace'].map(key => [key,
    { cluster: 12, clusterStars: 260, clusterAge: 110, clusterDepth: 9, clusterSize: 60 }])),
  // At its top the front has long left the disc: what it lit shows where it lingers
  galaxyFront: { galaxyFrontDepth: 100, galaxyFrontLight: 100 },
  galaxyFrontDelay: { cameraPitch: 60 },
  // The bands that wind into a galaxy's middle lie behind the default hole
  galaxyArms: { blackHoleSize: 0 },
  galaxyPitch: { blackHoleSize: 0 },
  galaxyRagged: { blackHoleSize: 0 },
  // Light comes bluer the nearer the horizon the camera hovers, and what shows by it needs it near and looking up. The
  // background needs light 40 times bluer: hovering that is nearer than the slider's step goes, falling the dark's rim
  // beside the centre
  cameraFallExposure: { cameraFall: 1.05, cameraFallLook: 180 },
  cosmicBackground: { cameraFall: 0.01, cameraFallFree: 1, cameraFallLook: 84 },
  gridWaveOrbit: { gridSheet: 0.6, cameraPitch: 50 },
  // Its two ends are a quiet hole and one long still again: struck half a second ago it wobbles
  ringing: { ringing: 0.5, ringdownAmplitude: 0.1 },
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

// What moves in a setting's scene, as a film's tracks: Scale Flight flies by a dive through Frame Size
const MOVES = {
  scaleFlight: { frameMetres: [[0, 3], [3, 0]] }
}
// The settings whose change acts beside where they stand: a change of the flight pushes what keeps its speed, the
// stars and the matter in orbit, which look the same at every steady speed. Each goes from its default to its end
// between these seconds of the still's film
const TURNED = ['baseSpeed', 'flightDirection']
const TURN = [1, 1.3]
// What the hand turns something else by, the wheel or a phone's tilt: it moves no picture by itself
const HAND = ['scrollSpeedStep', 'planetParallax']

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

async function loadRegistries () {
  const source = file => JSON.stringify(path.join(root, 'src', file).replaceAll(path.sep, '/'))
  const entry = `
export { SLIDERS, TOGGLES, COLORS, SHAPES, SYSTEMS, TEXTS } from ${source('lib/agent_values.ts')}
export { readGate, PLAIN_SETTING_GATES } from ${source('lib/simulation_specs.ts')}
export { DEFAULT_PRESET } from ${source('store/preset_store.ts')}
`
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = fromRoot('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-gates-')), 'registries.mjs')
  try {
    await esbuild.build({ stdin: { contents: entry, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

const { SLIDERS, TOGGLES, COLORS, SHAPES, SYSTEMS, TEXTS, readGate, PLAIN_SETTING_GATES, DEFAULT_PRESET } = await loadRegistries()
const defaults = DEFAULT_PRESET.settings

// What is known of each setting: its gate and the two ends it is drawn at
function factsOf (key) {
  if (key in SLIDERS) return { gate: SLIDERS[key].gate ?? [], ends: [SLIDERS[key].min, SLIDERS[key].max] }
  if (key in COLORS) return { gate: COLORS[key].gate ?? [], ends: ['#000000', '#ffffff'] }
  if (key in SHAPES) return { gate: SHAPES[key].gate ?? [], ends: ['', 'O'] }
  if (key in SYSTEMS) return { gate: SYSTEMS[key].gate ?? [], ends: ['', OPEN[key]] }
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
// A value under a gate's number: the default where it stands there, else the middle of the way from the slider's least
const lowValue = ({ key, below }) => {
  if (defaults[key] < below) return defaults[key]
  const { min, step } = SLIDERS[key]
  return min + Math.round((below - min) / 2 / step) * step
}
const shutValue = key => key in TOGGLES ? false : (key in SHAPES || key in SYSTEMS || key in TEXTS) ? '' : 0

// The patch that opens one entry of a gate, and the one that shuts it
const openEntry = entry => {
  const parts = readGate(entry)
  const first = parts[0]
  if (first.face !== undefined) return { [first.key]: FACED[first.face] }
  if (first.below !== undefined) return { [first.key]: lowValue(first) }
  return first.on ? { ...OPEN_WITH[first.key], [first.key]: openValue(first.key) } : { [first.key]: shutValue(first.key) }
}
const shutEntry = entry => Object.fromEntries(readGate(entry).map(({ key, on, below, face }) => [key, face !== undefined ? defaults[key] : below ?? (on ? shutValue(key) : openValue(key))]))
// A gate's entries with those of each setting it needs on, which hold it back as well
const wholeGate = (gate, asked, known = new Set()) => {
  for (const entry of gate) {
    if (known.has(entry) || readGate(entry).some(part => asked.includes(part.key))) continue
    known.add(entry)
    const [first, ...others] = readGate(entry)
    if (others.length === 0 && first.on && first.below === undefined && first.face === undefined) wholeGate(factsOf(first.key)?.gate ?? [], [...asked, first.key], known)
  }
  return [...known]
}
const movesOf = group => Object.assign({}, ...group.map(key => MOVES[key] ?? {}))
const scenesOf = group => Object.assign({}, ...group.map(key => SCENES[key] ?? {}))
const openGate = (gate, key) => Object.assign({}, ...gate.map(openEntry), SCENES[key] ?? {})

const keys = [...Object.keys(SLIDERS), ...Object.keys(COLORS), ...Object.keys(SHAPES), ...Object.keys(SYSTEMS), ...Object.keys(TEXTS), ...Object.keys(TOGGLES)]
  .filter(key => {
    const facts = factsOf(key)
    if (!facts || facts.gate.length === 0) return false
    if (onlyKeys && !onlyKeys.includes(key)) return false
    if (onlyEntry && !facts.gate.some(entry => readGate(entry).some(part => part.key === onlyEntry))) return false
    return true
  })
if (keys.length === 0) {
  console.error('No gated setting matches')
  process.exit(2)
}

const films = startFilms(root)

// The build, by the names its page loads its scripts under, which change with their text, and what draws it
const build = createHash('sha1').update(process.platform).update(fs.readFileSync(path.join(process.env.SPACE_DIST ?? path.join(root, 'dist'), 'index.html'))).digest('hex')
const readKept = () => {
  try {
    const kept = JSON.parse(fs.readFileSync(keptIn, 'utf8'))
    return kept.build === build ? kept.drawn : []
  } catch {
    // None kept yet
    return []
  }
}
const drawn = new Map(keptIn ? readKept() : [])
let stills = 0
// The machine's turn, held over some twenty stills: a turn of its own for each waits behind every other job as often, and
// one of three minutes held up the stills of others, a second or two each, for as long (a night's jobs replayed: their
// median from asked to drawn 94 s at three minutes, 60 at twenty seconds, this script's own the same)
const TURN_MS = 20 * 1000
let turn = null
function giveTurn () {
  turn?.release()
  turn = null
}
async function frame (scene, tracks = {}, ends = {}) {
  const settings = { ...scene }
  const moved = { ...tracks }
  for (const [key, value] of Object.entries(ends)) {
    if (TURNED.includes(key)) moved[key] = [[TURN[0], scene[key] ?? defaults[key]], [TURN[1], value]]
    else settings[key] = value
  }
  const film = { duration: 3, width: 640, height: 360, settings, ...(Object.keys(moved).length > 0 ? { tracks: moved } : {}) }
  const named = from => JSON.stringify(Object.fromEntries(Object.entries(from).sort(([a], [b]) => a < b ? -1 : 1)))
  const name = named(settings) + (film.tracks ? named(moved) : '')
  if (drawn.has(name)) return drawn.get(name)
  turn ??= { release: await takeTurn('gates.mjs'), from: Date.now() }
  const { image } = await films.preview({ film, at: [2], still: true })
  if (Date.now() - turn.from > TURN_MS) giveTurn()
  stills++
  const hash = createHash('sha1').update(image).digest('hex').slice(0, 12)
  drawn.set(name, hash)
  if (keptIn) fs.writeFileSync(keptIn, JSON.stringify({ build, drawn: [...drawn] }))
  return hash
}

const report = []
const failures = []
// Said as it is found too, so a run cut short has told what it saw
function failed (line) {
  failures.push(line)
  process.stderr.write(`${line}\n`)
}
const at = (group, end) => Object.fromEntries(group.map(key => [key, factsOf(key).ends[end]]))

// Shut: each entry with the rest open, the group at its defaults, its lowest, its highest
async function shut (label, scene, group) {
  if (group.length === 0) return
  const moves = movesOf(group)
  const rest = await frame(scene, moves)
  const low = await frame(scene, moves, at(group, 0))
  const high = await frame(scene, moves, at(group, 1))
  if (low === rest && high === rest) {
    for (const key of group) report.push({ key, side: 'shut', by: label, same: true })
    return
  }
  if (group.length > 1) {
    for (const key of group) await shut(label, scene, [key])
    return
  }
  report.push({ key: group[0], side: 'shut', by: label, same: false })
  failed(`SHUT ${group[0]}: draws with ${label} (${low === rest ? '' : 'lowest '}${high === rest ? '' : 'highest'})`.replace(' )', ')'))
}

try {
  // The browser opens while others draw, before the turn is asked for
  await films.open()
  // Settings with the same gate share their scenes
  const groups = new Map()
  for (const key of keys) {
    const { gate } = factsOf(key)
    const sign = JSON.stringify(gate)
    if (!groups.has(sign)) groups.set(sign, { gate, keys: [] })
    groups.get(sign).keys.push(key)
  }
  for (const { gate: own, keys: group } of groups.values()) {
    // Those its settings wait for each other by are no entries of either (a shape and its letters)
    const gate = wholeGate(own, group)
    for (const [where, around] of [['', {}], [' in the busy scene', BUSY], [' on the sheet', SHEET]]) {
      for (const entry of throughOnly ? gate.filter(other => !own.includes(other)) : gate) {
        const scene = { ...around, ...openGate(gate.filter(other => other !== entry)), ...scenesOf(group), ...shutEntry(entry) }
        await shut(`${entry} shut${where}`, scene, group.filter(key => !readGate(entry).some(part => part.key === key) && !(key in around)))
      }
    }
    if (shutOnly) continue
    for (const key of group.filter(each => !HAND.includes(each))) {
      const scene = openGate(gate, key)
      const moves = movesOf([key])
      const rest = await frame(scene, moves)
      const [lowest, highest] = factsOf(key).ends
      const acts = await frame(scene, moves, { [key]: highest }) !== rest || await frame(scene, moves, { [key]: lowest }) !== rest
      report.push({ key, side: 'open', same: !acts })
      if (!acts) failed(`OPEN ${key}: nothing at either end with ${gate.join(', ')} open`)
    }
    process.stderr.write(`${report.length} verdicts, ${stills} stills\n`)
  }
} finally {
  giveTurn()
  await films.close()
}

if (written) fs.writeFileSync(written, JSON.stringify({ report, failures }, null, 1))
const shutHeld = report.filter(line => line.side === 'shut' && line.same).length
const opened = report.filter(line => line.side === 'open' && !line.same).length
console.log(failures.join('\n'))
console.log(`${keys.length} settings, ${stills} stills: ${shutHeld} shut gates draw nothing, ${opened} settings act with their gate open; ${failures.length} failures`)
if (failures.length > 0) process.exitCode = 1
