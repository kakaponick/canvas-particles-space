#!/usr/bin/env node
// What the composite's two stacked bends leave out round a pair of holes, in pixels of a 1080p frame: its own text run in
// Node against light followed through the pair's metric one ray at a time (scripts/laws/pair_direct.mjs says how).
//
//   node scripts/pair_light.mjs                 the table of docs/scene/pair_light.md, a line a scene as it is done
//   node scripts/pair_light.mjs <words>         the scenes whose name holds the words
//   node scripts/pair_light.mjs --prove         the light alone: one hole against its closed form, still and moving, and
//                                               how far a ray moves as its steps are halved
//   --every <pixels>   the grid of the frame's points (72)
//   --ways <n>         the lines a shadow's edge is read along (12)
//
// It sends itself to a pod (SPACE_POD, pod_first.mjs) and shares the scenes out among its processors.
//
// A scene's lines: against the pair standing still as it is drawn, and against it as it turns, how far off the composite
// shows the sky's light, pixels of the picture (the median, what nine tenths of it lie within, the worst of the images it
// can be followed to), the share of the frame's points past one pixel (among them those dark in one of the two alone, and
// the light whose image is lost), and the farthest either shadow's edge stands off; "doubt", how far apart the pair's
// metric and Brill and Lindquist's (punctureField) read the sky, which is how well the light itself is known. The tables
// at the end, one to a side, hold the turning pair's, then the still one's in brackets.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fork } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { podFirst } from './pod_first.mjs'
import { threads } from './threads.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MODULES = ['units', 'pair_metric', 'blast_echo_moving', 'composite_shader', 'lens_trace', 'scene', 'preset_scenes']

const args = process.argv.slice(2)
const option = (name, or) => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : or)
const every = option('--every', 72)
const ways = option('--ways', 12)
const words = args.filter((word, at) => !word.startsWith('--') && !['--every', '--ways'].includes(args[at - 1])).join(' ')

// The camera straight on, nothing drawn but the holes. The sheet is off: over it a hole is drawn where it pulls, and not
// where its light left it
const ALONE = { fieldEnabled: false, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, companionWaves: 0, gridSheet: 0 }
const SIDES = [
  ['face on', {}],
  ['edge on, side by side', { companionTilt: 90 }],
  ['edge on, the second passing behind', { companionTilt: 90, companionPhase: -75 }],
  ['edge on, the second passing before', { companionTilt: 90, companionPhase: 75 }]
]
// Distances in the main hole's shadow radii, null the shadows touching, under which the two are drawn merging
const DISTANCES = [null, 2.6, 4, 8, 13]
const SIZES = [1, 0.33]

function scenes (m) {
  const all = []
  for (const size of SIZES) {
    for (const distance of DISTANCES) {
      for (const [side, view] of SIDES) {
        // Two equal holes look the same from either side
        if (size === 1 && side.endsWith('before')) continue
        const gap = distance ?? 1 + size
        all.push({ name: `Size ${size}, Distance ${gap}, ${side}`, table: `Size ${size}, ${side}`, at: `${gap}`, settings: { ...ALONE, companionSize: size, companionDistance: gap, ...view } })
      }
    }
  }
  for (const id of ['binary', 'merger', 'triple']) {
    const { sets } = m.preset_scenes.SCENE_PRESETS.find(preset => preset.id === id)
    all.push({ name: `preset ${id}`, table: 'The presets in their own frames, Size 0.8', at: `${sets.companionDistance}, \`${id}\``, settings: { ...sets, ...ALONE, cameraYaw: sets.cameraYaw ?? 0, cameraPitch: sets.cameraPitch ?? 0, companionInspiral: 0, starSystem: '' } })
  }
  return all.filter(one => one.name.includes(words))
}

async function bundle () {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'pair-light-'))
  const source = (name, from = 'lib') => JSON.stringify(path.join(root, 'src', from, `${name}.ts`).replaceAll(path.sep, '/'))
  const contents = [...MODULES.map(name => `export * as ${name} from ${source(name)}`), `export * as particle_store from ${source('particle_store', 'store')}`].join('\n')
  const esbuild = createRequire(path.join(root, 'package.json'))('esbuild')
  await esbuild.build({
    stdin: { contents, resolveDir: root, loader: 'ts' }, absWorkingDir: root, bundle: true, format: 'esm', platform: 'node',
    outfile: path.join(folder, 'modules.mjs'), logLevel: 'silent'
  })
  return folder
}

// One scene's part: the sky or the shadows' edges, against the still pair or the turning one
function work (direct, m, { settings, part }) {
  const started = performance.now()
  const seen = direct.pairSeen(m, settings)
  const [of, what] = part.split(' ')
  const light = seen[of]
  // What a message between processes may carry: the numbers, no function
  const plain = { camera: seen.camera, speed: seen.speed, late: seen.late, missed: seen.missed }
  if (!light) return { plain, seconds: 0 }
  const out = what === 'sky' ? direct.skyOff(seen, light, every, of === 'still' ? seen.puncture : null) : { edges: [0, 1].map(hole => direct.edgeOff(seen, light, hole, ways)) }
  return { plain, ...out, counted: light.counted, seconds: (performance.now() - started) / 1000 }
}

const PARTS = ['still sky', 'turning sky', 'still edge', 'turning edge']
const digits = value => (value === undefined ? '-' : value === Infinity ? 'none' : value >= 10 ? value.toFixed(0) : value.toFixed(1))
const inOrder = list => [...list].sort((a, b) => a - b)
const middle = list => inOrder(list)[Math.floor(list.length / 2)]
// What the four parts of a scene say of the still pair (0) and of the turning one (1)
function told (parts, of) {
  const sky = parts[of]
  const { edges } = parts[2 + of]
  if (!sky.moved) return null
  const found = inOrder(sky.moved.filter(Number.isFinite))
  const nine = inOrder(sky.moved)[Math.floor(0.9 * sky.moved.length)]
  const past = sky.one + sky.moved.filter(value => value > 1).length
  return {
    median: digits(middle(sky.moved)), nine: digits(nine), worst: digits(found.at(-1)), share: `${(100 * past / sky.points).toFixed(0)}%`, edges: edges.map(list => digits(inOrder(list).at(-1))),
    rest: `dark in one ${sky.one}, lost ${sky.moved.length - found.length} of ${sky.points}; edges on the median ${edges.map(list => `${digits(middle(list))} of ${list.length} ways`).join(' and ')}; ` +
      `steps settled to ${sky.settledOff.toExponential(1)} rad, ${sky.counted.lost + parts[2 + of].counted.lost} rays cut` +
      (sky.doubt.length > 0 ? `; doubt ${digits(middle(sky.doubt))}, ${digits(inOrder(sky.doubt)[Math.floor(0.9 * sky.doubt.length)])} at nine tenths` : '')
  }
}
function lineOf (one, parts) {
  const { plain } = parts[0]
  const lines = ['still', 'turning'].map((name, of) => {
    const said = told(parts, of)
    return said ? `  ${name}: median ${said.median}, nine tenths within ${said.nine}, worst ${said.worst}, ${said.share} past 1 px, edges ${said.edges.join(' and ')} (${said.rest})` : `  ${name}: -`
  })
  return `${one.name}\n  cameras ${plain.camera.map(c => c.toFixed(1)).join(' and ')} r_s off, the holes ${plain.speed.toFixed(2)} c past each other, their light ${plain.late.toFixed(2)} r_s / c late, ` +
    `each drawn within ${plain.missed.toExponential(1)} r_s of where it left\n${lines.join('\n')}\n  ${PARTS.map((name, slot) => `${name} ${parts[slot].seconds.toFixed(0)} s`).join(', ')}`
}
function rowOf (one, parts) {
  const [still, turning] = [told(parts, 0), told(parts, 1)]
  const cell = what => `${(turning ?? still)[what]} (${still[what]})`
  const edges = [0, 1].map(hole => `${(turning ?? still).edges[hole]} (${still.edges[hole]})`)
  return `| ${[one.at, cell('median'), cell('nine'), cell('worst'), cell('share'), ...edges].join(' | ')} |`
}

function prove (direct, m) {
  const { traceSweep } = m.lens_trace
  const { pairRow } = m.pair_metric
  const apart = (a, b) => 2 * Math.asin(Math.min(0.5 * Math.hypot(...a.map((x, i) => x - b[i])), 1))
  // Where light seen `theta` from a lone hole's direction, along z, comes from (traceSweep, its closed form)
  const alone = (theta, u) => {
    const from = Math.PI - traceSweep(theta, u)
    return [Math.sin(from), 0, Math.cos(from)]
  }
  for (const D of [10, 29]) {
    const far = direct.lightFrom(direct.stillField(m, { first: [0, 0, D], second: [1e9, 0, 0], sizes: [1, 1e-12] }), 0)
    const shadow = Math.asin(m.units.CRITICAL_IMPACT / D * Math.sqrt(1 - 1 / D))
    for (const times of [1.001, 1.01, 1.1, 1.5, 3, 6]) {
      const theta = shadow * times
      const ray = far.settled([Math.sin(theta), 0, Math.cos(theta)])
      const turns = Math.PI - traceSweep(theta, 1 / D)
      console.log(`one hole ${D} r_s off, ${times} of its shadow: ${ray.dark ? 'dark' : `${apart(ray.from, alone(theta, 1 / D)).toExponential(2)} rad off the closed form, bent by ${(theta - turns).toFixed(4)}, halving moved it ${ray.off.toExponential(1)}`}`)
    }
    const [inside, outside] = [0.9999, 1.0001].map(times => far.follow([Math.sin(shadow * times), 0, Math.cos(shadow * times)], 1e-9).dark)
    console.log(`one hole ${D} r_s off, its shadow's edge: ${inside === 1 && outside === 0 ? 'within' : 'NOT within'} 1e-4 of itself`)
  }
  // A hole that moves evenly: in its own frame it stands, so its light is the closed form's between two boosts
  const v = [0.1, 0.05, 0.2]
  const gamma = 1 / Math.sqrt(1 - v.reduce((s, c) => s + c * c, 0))
  const boost = (t, x, way) => {
    const along = v.reduce((s, c, i) => s + c * x[i], 0)
    return [gamma * (t + way * along), x.map((c, i) => c + way * gamma * v[i] * t + gamma * gamma / (gamma + 1) * along * v[i])]
  }
  // The camera at the origin at the moment 0, the hole at `at` then
  const at = [0, 0, 20]
  const field = direct.rowField(m, [1, 1e-12], time => pairRow({
    first: at.map((c, i) => c + v[i] * time), second: [1e9, 0, 0], sizes: [1, 1e-12], floors: [1.0001, 1e-12], speeds: [v, [0, 0, 0]]
  }, 1))
  const light = direct.lightFrom(field, 0)
  // The hole's place in its frame from the camera then; a camera at rest there sees the same light turned by the boost.
  // Both cameras are at rest in curved space, so they agree only as r_s / D: followed instead, a still hole's light from a
  // camera carried at -v is what a moving one's is
  const still = direct.stillField(m, { first: boost(0, at, -1)[1], second: [1e9, 0, 0], sizes: [1, 1e-12] })
  for (const look of [[0.3, 0, 1], [-0.2, 0.2, 1], [0.1, -0.25, 1], [0.05, 0.9, 1]]) {
    const ray = light.settled(look)
    const k = light.launch(look)
    const [t, x] = boost(k[0], [k[1], k[2], k[3]], -1)
    const own = direct.lightFrom(still, 0).sent([t, ...x])
    const [, back] = boost(-1, own.from, 1)
    const from = back.map(c => c / Math.hypot(...back))
    console.log(`a hole at ${v.join(', ')} c, seen along ${look.join(', ')}: ${apart(ray.from, from).toExponential(2)} rad off the same light in the hole's own frame, halving moved it ${ray.off.toExponential(1)}`)
  }
}

if (process.env.PAIR_LIGHT_BUNDLE) {
  const m = await import(pathToFileURL(path.join(process.env.PAIR_LIGHT_BUNDLE, 'modules.mjs')).href)
  const direct = await import('./laws/pair_direct.mjs')
  process.on('message', job => { process.send(work(direct, m, job)) })
  process.send('ready')
} else {
  podFirst(import.meta.url, { page: false })
  const folder = await bundle()
  try {
    const m = await import(pathToFileURL(path.join(folder, 'modules.mjs')).href)
    if (args.includes('--prove')) prove(await import('./laws/pair_direct.mjs'), m)
    else {
      const list = scenes(m)
      const jobs = list.flatMap((one, scene) => PARTS.map((part, slot) => ({ scene, slot, part, settings: one.settings })))
      const done = list.map(() => [])
      let next = 0
      let printed = 0
      const started = performance.now()
      await Promise.all(Array.from({ length: Math.min(threads(), jobs.length) }, () => new Promise((resolve, reject) => {
        const child = fork(fileURLToPath(import.meta.url), args, { env: { ...process.env, PAIR_LIGHT_BUNDLE: folder }, serialization: 'advanced' })
        let job = null
        child.on('message', result => {
          if (job) {
            done[job.scene][job.slot] = result
            for (; printed < list.length && PARTS.every((_, slot) => done[printed][slot]); printed++) console.log(lineOf(list[printed], done[printed]))
          }
          job = jobs[next++] ?? null
          if (job) child.send(job)
          else child.disconnect()
        })
        child.on('error', reject)
        child.on('exit', code => (code === 0 ? resolve() : reject(new Error(`a part ended with ${code}`))))
      })))
      for (const table of new Set(list.map(one => one.table))) {
        console.log(`\n${table}:\n\n| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |\n|---|---|---|---|---|---|---|`)
        list.forEach((one, at) => { if (one.table === table) console.log(rowOf(one, done[at])) })
      }
      console.log(`\n${list.length} scenes in ${((performance.now() - started) / 1000).toFixed(0)} s, ${threads()} processors`)
    }
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
}
