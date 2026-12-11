#!/usr/bin/env node
// The laws of the main thread, each a number this script tests: `pnpm test`.
//
//   node scripts/laws.mjs            every law; exits 1 on the first that fails
//   node scripts/laws.mjs <words>    the laws whose name holds the words, as "pair" or "shadow at spin 0"
//
// The run stops at the first law that fails: after a change that may break several, run the words of each
// law after it alone, or a broken one reads as holding until the first is fixed.
//
// A law is a number physics gives and the number the engine gives for it, within what the law says. The
// engine's modules without the DOM (MODULES below) are bundled with the esbuild Vite carries, as audit.mjs
// bundles the registries, and run here as the scene runs them: no browser, no build, no graphics card. What
// runs on the card (the field's step, a shader) needs a browser and is not held here.
//
// The laws stand in scripts/laws/, a file to a subject (SUBJECTS below); direct.mjs there holds the paths of
// light followed directly, which the engine's closed forms are held against, stand_in.mjs runs the scene
// itself on a stand-in for the graphics context, for a law of a number `advance` hands the renderer (the
// bundle holds the scene and the page's store for it), and step_model.mjs is a model of the field's step in
// doubles for the flight's matter round one hole, for a law of what the step makes of a field over many
// steps. A subject is a function of the
// two words below and the bundle, `m.<module>.<its export>`:
//
//   law('what holds, as a sentence', t => { ... })       fails the run when a number is out
//   waiting('D2', 'what will hold', t => { ... })        a law the engine does not keep yet, and the package
//                                                        of docs/physics_plan.md that will make it keep it:
//                                                        printed at every run with its numbers, failing
//                                                        nothing. The package's change enters it as a law
//
// and inside one, each number is a line of the output:
//
//   t.within(what, got, law, share)    got is within that share of the law's number (0.01: 1%)
//   t.near(what, got, law, margin)     got is within that margin of it, in the number's own unit
//   t.below(what, got, limit)          got is under the limit
//   t.above(what, got, limit)          got is over it
//   t.is(what, got, law)               got is the law's value itself (a count, true or false)
//
// A law of a module the bundle lacks adds the module's name to MODULES. A threshold is the law's own, or
// what the module's header or docs/ claim for it: a number that is out is a finding, never a threshold to
// move. Its repair is the change's own, or the law is entered as waiting for the package that holds it.
//
// Writing one:
// - The main thread's arithmetic is called in doubles (a Float64Array handed where the scene hands the
//   staging's floats, as placeNewborn in laws/birth.mjs): the card's floats are read only for what the card
//   itself is handed, where a record's 32-bit place is a frame's time for a body near rest.
// - A body stepped against a path followed directly is read at the time it has flown (frames times step), not
//   at the time asked, or the gap is the step count's rounding (laws/kerr_matter.mjs).
// - A placing held against a model reads the model against itself first, two seeds, at the length it uses.
// - The laws call the scene's functions from JavaScript, where tsc does not look: after a change to a
//   signature a law calls, grep scripts/laws/ for its name and run this before the rebase is done.
// - A paper a law is held to is read with curl, the web-fetch agent being refused arxiv.org and iopscience:
//   `curl -s -A "Mozilla/5.0" https://export.arxiv.org/abs/<id>`, and `https://arxiv.org/html/<id>v<n>` for
//   the text, into a folder of their own.
// - Every law a change moved, at once: a throwaway copy of this runner whose laws' tallies go on
//   (createTally(true)), since a run stops at the first that fails.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import stars from './laws/stars.mjs'
import pair from './laws/pair.mjs'
import rays from './laws/rays.mjs'
import kerr from './laws/kerr.mjs'
import lightFront from './laws/light_front.mjs'
import measure from './laws/measure.mjs'
import sheetMeasure from './laws/sheet_measure.mjs'
import sheetMatter from './laws/sheet_matter.mjs'
import sheetLight from './laws/sheet_light.mjs'
import mirrors from './laws/mirrors.mjs'
import bodies from './laws/bodies.mjs'
import heat from './laws/heat.mjs'
import field from './laws/field.mjs'
import birth from './laws/birth.mjs'
import flight from './laws/flight.mjs'
import blast from './laws/blast.mjs'
import jets from './laws/jets.mjs'
import ringing from './laws/ringing.mjs'
import merger from './laws/merger.mjs'
import kerrMatter from './laws/kerr_matter.mjs'
import light from './laws/light.mjs'
import ends from './laws/ends.mjs'
import world from './laws/world.mjs'
import waves from './laws/waves.mjs'
import flows from './laws/flows.mjs'

const SUBJECTS = [stars, pair, ringing, merger, rays, kerr, lightFront, measure, sheetMeasure, sheetMatter, sheetLight, mirrors, bodies, heat, field, birth, flight, blast, jets, kerrMatter, light, ends, world, waves, flows]

// The modules of src/lib the laws read, each under its own name in the bundle
const MODULES = [
  'units', 'orbiters', 'companion', 'ringdown', 'ring_modes', 'kerr_trace', 'disc_trace', 'ray_image', 'lens_trace', 'blast_echo', 'light_front', 'photons',
  'sheet_marks', 'black_hole_motion', 'random', 'particle_simulation', 'step_record', 'scene_measure', 'scene', 'hole_stead', 'space_grid', 'sheet_kerr', 'sheet_light',
  'webgl_shaders', 'field_step', 'black_body', 'shift_light', 'star_surface', 'marks_program', 'magnetosphere', 'magnetosphere_table', 'base_speed',
  'field_feedback', 'jet_table', 'step_jet', 'simulation_specs', 'beams', 'photon_program', 'kerr_orbit', 'composite_shader', 'newborn_fall', 'newborn_swirl',
  'step_laws', 'step_birth', 'pair_metric', 'orbit_age', 'merger_fits', 'merger_ring', 'merger_phases', 'tidal_debris', 'flows',
  'remnant_fit', 'remnant_table'
]
// The page's store, whose state is the settings a scene is handed at their defaults (stand_in.mjs)
const STORE = 'particle_store'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

async function loadModules () {
  const source = (name, folder = 'lib') => JSON.stringify(path.join(root, 'src', folder, `${name}.ts`).replaceAll(path.sep, '/'))
  const entry = [...MODULES.map(name => `export * as ${name} from ${source(name)}`), `export * as ${STORE} from ${source(STORE, 'store')}`].join('\n')
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-laws-')), 'modules.mjs')
  try {
    await esbuild.build({
      stdin: { contents: entry, resolveDir: root, loader: 'ts' },
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
    })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

// A number as the output shows it: six significant digits, an exponent only where it is needed
function shown (value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return String(value)
  if (value === 0) return '0'
  const size = Math.abs(value)
  return size >= 1e-4 && size < 1e7 ? String(Number(value.toPrecision(6))) : value.toExponential(3)
}

const percent = share => `${shown(share * 100)}%`

class Broken extends Error {}

// What a law measures: every number is kept as a line. The first that is out ends a law; a law that waits
// goes on, so that all its numbers are shown
function createTally (goesOn) {
  const tally = {
    lines: [],
    out: 0,
    within (what, got, law, share) {
      const off = Math.abs(got - law) / Math.abs(law)
      settle(off <= share, `${what}: the engine gives ${shown(got)}, the law ${shown(law)}, off by ${percent(off)} of the ${percent(share)} allowed`)
    },
    near (what, got, law, margin) {
      const off = Math.abs(got - law)
      settle(off <= margin, `${what}: the engine gives ${shown(got)}, the law ${shown(law)}, off by ${shown(off)} of the ${shown(margin)} allowed`)
    },
    below (what, got, limit) {
      settle(got < limit, `${what}: the engine gives ${shown(got)}, the law under ${shown(limit)}`)
    },
    above (what, got, limit) {
      settle(got > limit, `${what}: the engine gives ${shown(got)}, the law over ${shown(limit)}`)
    },
    is (what, got, law) {
      settle(got === law, `${what}: the engine gives ${shown(got)}, the law ${shown(law)}`)
    }
  }
  function settle (held, line) {
    tally.lines.push(`${held ? '       ' : '   out '}${line}`)
    if (held) return
    tally.out++
    if (!goesOn) throw new Broken(line)
  }
  return tally
}

const entries = []
const words = {
  law: (name, work) => entries.push({ name, work, waits: null }),
  waiting: (waits, name, work) => entries.push({ name, work, waits })
}

const filter = process.argv.slice(2).join(' ').toLowerCase()
const started = performance.now()
const modules = await loadModules()
for (const subject of SUBJECTS) subject(words, modules)

let held = 0
let waited = 0
for (const entry of entries) {
  if (filter && !entry.name.toLowerCase().includes(filter)) continue
  const tally = createTally(entry.waits !== null)
  const began = performance.now()
  let fault = null
  try {
    entry.work(tally)
  } catch (error) {
    fault = error
  }
  const took = `${((performance.now() - began) / 1000).toFixed(2)} s`
  const detail = tally.lines.join('\n')
  if (fault && !(fault instanceof Broken)) {
    console.log(`BROKEN  ${entry.name}\n${detail ? detail + '\n' : ''}       the law could not be run: ${fault.stack ?? fault}`)
    process.exit(1)
  }
  if (entry.waits) {
    waited++
    console.log(tally.out > 0
      ? `waits for ${entry.waits}  ${entry.name}\n${detail}`
      : `holds now, and waited for ${entry.waits}: enter it as a law  ${entry.name}\n${detail}`)
    continue
  }
  if (fault) {
    console.log(`BROKEN  ${entry.name}\n${detail}`)
    process.exit(1)
  }
  held++
  console.log(`ok  ${took}  ${entry.name}\n${detail}`)
}

const seconds = ((performance.now() - started) / 1000).toFixed(1)
if (held + waited === 0) {
  console.log(filter ? `No law's name holds "${filter}"` : 'No law to run')
  process.exit(1)
}
console.log(`\n${held} law${held === 1 ? ' holds' : 's hold'}${waited ? `, ${waited} waiting` : ''}, in ${seconds} s`)
