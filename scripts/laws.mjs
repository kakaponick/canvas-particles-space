#!/usr/bin/env node
// The laws of the main thread, each a number this script tests: `pnpm test`.
//
//   node scripts/laws.mjs                  every law
//   node scripts/laws.mjs <words>          the laws whose name holds the words, as "pair" or "shadow at spin 0"
//   node scripts/laws.mjs --jobs 1 <words> in this process alone, for a profiler or a debugger
//
// The words name a law in any subject whose sentence holds them: "piece" names the lines' two laws and
// twenty-three of the step's model and the pair, eight minutes of the processor. Take words that are the
// law's alone ("A line's piece is drawn").
// Every law the words name is run, a broken one too: each is printed with its own time in the order the
// subjects enter them, and the run ends with how long it took, the laws that took longest, and every broken
// law by name, exiting 1 when one broke. The laws are shared out among JOBS_MOST processes, each handed the
// next law as it ends one, and the run lowers its own priority below normal (it needs no scripts/low.mjs), so
// the machine stays the operator's while it runs. A law still running after a minute is named on stderr, each
// minute. A law's seconds are the clock's: beside other work it reads longer than it worked, and the run's
// last line gives the processor's seconds beside them.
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
//   law('what holds', cases, (t, one) => { ... })        one law over a list of cases (scenes, say), for cases
//                                                        that take seconds each: each is run on its own, in
//                                                        any process of the run, and the law reads as its cases
//                                                        run in their order would, the first that breaks ending
//                                                        it. `waiting` takes cases the same way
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
// - A number read off a module before its law is written (a knob's end, a share to quote) comes from the module
//   bundled as the laws bundle it, with the esbuild Vite carries: `node_modules/.pnpm/esbuild@*/node_modules/
//   esbuild/bin/esbuild src/lib/<module>.ts --bundle --format=esm --outfile=<a folder outside the repository>/m.mjs`,
//   then imported by a script there. Node's own type stripping stops at the modules' imports, which name no
//   extension.
// - The main thread's arithmetic is called in doubles (a Float64Array handed where the scene hands the
//   staging's floats, as placeNewborn in laws/birth.mjs): the card's floats are read only for what the card
//   itself is handed, where a record's 32-bit place is a frame's time for a body near rest.
// - A body stepped against a path followed directly is read at the time it has flown (frames times step), not
//   at the time asked, or the gap is the step count's rounding (laws/kerr_matter.mjs).
// - A placing held against a model reads the model against itself first, two seeds, at the length it uses.
// - A step that a path followed directly will not meet, the same at every fineness of the pieces, is read against
//   the step's own law followed directly before the step is blamed. A pair's geodesic is followed with its
//   dt / dtau carried (pairMotionTimed of pair_metric.ts): pairMotion takes its root anew from the velocity by
//   its own clock, which beside a moving hole and in an ergosphere has two, and a body near a moving hole
//   passes onto the one it does not take (laws/birth.mjs, "Near a hole of a pair that moves": 0.57 of the room
//   so, 0.012 carried).
// - A law of counts on the step's model reads several seeds of its draws (stepModel's `seed`), their counts
//   added bin by bin, its bar the noise of those sums: at one seed a gap about the bar holds or breaks by the
//   draw, and any change of the step's arithmetic redraws it. A broken count law is read so on both texts
//   before the change is blamed, and its widest bins named (laws/birth.mjs, "round a second hole": 2.52 to 3.80
//   at six seeds alone, 7.82 added, the field still in step with its first births).
// - A law ends at its first number out: a bar read off its cases before it is written is printed over all of them
//   by a log run once and taken out (F24 read its slices' ten pieces so).
// - The laws call the scene's functions from JavaScript, where tsc does not look: after a change to a
//   signature a law calls, grep scripts/laws/ for its name and run this before the rebase is done.
// - A paper a law is held to is read with curl, the web-fetch agent being refused arxiv.org and iopscience:
//   `curl -s -A "Mozilla/5.0" https://export.arxiv.org/abs/<id>`, and `https://arxiv.org/html/<id>v<n>` for
//   the text, into a folder of their own.
// - A law stands alone, and a case of a law over cases: it runs in any process of the run, after any other
//   law or none. What a law before it worked out reaches it only through a function that works it out again
//   when it is missing (a table kept in the subject's closure, made on its first read), and its random draws
//   come from a stream it begins itself (drawsFrom in laws/merger.mjs): two laws of one stream drew other
//   numbers by the words they were run by.
// - What takes over a tenth of a second is worked out inside a law, on its first read, never while the subject
//   enters its laws: every process of a run, and every run of one law by its words, enters them all (the
//   mirrors' rows laid their slowest inputs there, 6 s of every start; `later` in mirrors/rows.mjs).
// - A law that runs many spans of a past fixes its span on the scene it was written for (fastestOver in
//   laws/flight.mjs: the past with no swirl), so a change of the past leaves the law's length alone; one
//   counted in spans of a past that grew ran for hours.
// - A run that prints nothing is still entering its subjects (the mirrors' rows lay their echo frames there, through
//   the pair's clock), which no minute's line names: `node scripts/laws.mjs "no such law"` times the entering alone,
//   10 s on master on 12.12.2026; one far over it hangs in a subject, before any law.
// - The run's end names the laws that took longest. One that joins them is looked at before it lands: a law
//   over scenes is entered over cases, and a scene far slower a particle's step than the rest has a cost of
//   its own (a moving pair laid anew for every asking took 25 times one hole's, half of the whole run).
// - A change's numbers before and after are its laws run by their words in the main checkout and in the change's
//   worktree, one run a phrase, their lines compared with the seconds and the slowest list left out: a law's
//   lines are the same bytes where the change moved none of its numbers (E58: eight laws, 16 minutes a side).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fork } from 'node:child_process'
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
import echo from './laws/echo.mjs'
import finish from './laws/finish.mjs'

const SUBJECTS = [stars, pair, ringing, merger, rays, kerr, lightFront, measure, sheetMeasure, sheetMatter, sheetLight, mirrors, bodies, heat, field, birth, flight, blast, jets, kerrMatter, light, ends, world, waves, flows, echo, finish]

// The modules of src/lib the laws read, each under its own name in the bundle
const MODULES = [
  'units', 'orbiters', 'companion', 'ringdown', 'ring_modes', 'kerr_trace', 'disc_trace', 'disc_kerr', 'disc_heat', 'ray_image', 'lens_trace', 'blast_echo', 'light_front', 'photons',
  'sheet_marks', 'black_hole_motion', 'random', 'particle_simulation', 'step_record', 'scene_measure', 'scene', 'hole_stead', 'space_grid', 'sheet_kerr', 'sheet_light',
  'webgl_shaders', 'field_step', 'black_body', 'shift_light', 'star_surface', 'marks_program', 'magnetosphere', 'magnetosphere_table', 'base_speed',
  'field_feedback', 'jet_table', 'step_jet', 'simulation_specs', 'beams', 'photon_program', 'kerr_orbit', 'composite_shader', 'newborn_fall', 'newborn_swirl',
  'step_laws', 'step_birth', 'pair_metric', 'orbit_age', 'merger_fits', 'merger_attach', 'merger_ring', 'merger_phases', 'tidal_debris', 'flows',
  'remnant_fit', 'remnant_table', 'last_stretch', 'blast_echo_moving', 'pair_clock', 'camera_pose', 'grade', 'composite_film', 'blast'
]
// The page's store, whose state is the settings a scene is handed at their defaults (stand_in.mjs)
const STORE = 'particle_store'

// The processes a run shares its laws among, at most: several agents run the laws on one machine at once, and
// the operator works on it meanwhile
const JOBS_MOST = 3
// The laws named at a run's end as its slowest, at most, each over SLOW_FROM seconds
const SLOWEST = 10
const SLOW_FROM = 1
// A law still running is named on stderr after this long, and each time it has run as long again
const STILL_MS = 60000
// A run's bundle lives in a folder of the temporary one, named so, until the run ends; a run that was killed
// leaves it, and the next run takes away those older than this, which no run lasts
const BUNDLES = 'space-laws-'
const LEFT_MS = 24 * 3600 * 1000

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// The modules bundled once a run into a file of a temporary folder, which every process of the run reads:
// the folder, for the run to take away at its end
async function bundleModules () {
  for (const name of fs.readdirSync(os.tmpdir())) {
    if (!name.startsWith(BUNDLES)) continue
    const left = path.join(os.tmpdir(), name)
    try {
      if (Date.now() - fs.statSync(left).mtimeMs > LEFT_MS) fs.rmSync(left, { recursive: true, force: true })
    } catch {
      // Another run took it away first
    }
  }
  const source = (name, folder = 'lib') => JSON.stringify(path.join(root, 'src', folder, `${name}.ts`).replaceAll(path.sep, '/'))
  const entry = [...MODULES.map(name => `export * as ${name} from ${source(name)}`), `export * as ${STORE} from ${source(STORE, 'store')}`].join('\n')
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), BUNDLES))
  try {
    await esbuild.build({
      stdin: { contents: entry, resolveDir: root, loader: 'ts' },
      bundle: true, format: 'esm', platform: 'node', outfile: path.join(folder, 'modules.mjs'), logLevel: 'silent'
    })
  } catch (error) {
    fs.rmSync(folder, { recursive: true, force: true })
    throw error
  }
  return folder
}

// The laws the subjects enter over the bundle in `folder`, in their order: the same list in every process
async function enterLaws (folder) {
  const modules = await import(pathToFileURL(path.join(folder, 'modules.mjs')).href)
  const entries = []
  const enter = (name, waits, cases, work) => {
    if (work === undefined) return entries.push({ name, waits, cases: null, work: cases })
    if (!Array.isArray(cases) || cases.length === 0) throw new Error(`the law "${name}" is entered over no cases`)
    entries.push({ name, waits, cases, work })
  }
  const words = {
    law: (name, cases, work) => enter(name, null, cases, work),
    waiting: (waits, name, cases, work) => enter(name, waits, cases, work)
  }
  for (const subject of SUBJECTS) subject(words, modules)
  return entries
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

// Runs one law, or its case `part`: how it ended ('ok', 'BROKEN', or for one that waits 'waits' and 'holds
// now'), the seconds it took, by the clock and of the processor, and its numbers' lines, as any process of the
// run hands them back
function runLaw (entry, part) {
  const tally = createTally(entry.waits !== null)
  const began = performance.now()
  const worked = process.cpuUsage()
  let fault = null
  try {
    if (entry.cases) entry.work(tally, entry.cases[part])
    else entry.work(tally)
  } catch (error) {
    fault = error
  }
  const seconds = (performance.now() - began) / 1000
  const { user, system } = process.cpuUsage(worked)
  if (fault && !(fault instanceof Broken)) tally.lines.push(`       the law could not be run: ${fault.stack ?? fault}`)
  const ended = fault ? 'BROKEN' : entry.waits === null ? 'ok' : tally.out > 0 ? 'waits' : 'holds now'
  return { ended, seconds, processor: (user + system) / 1e6, detail: tally.lines.join('\n') }
}

// A law over cases from its cases' ends, in their order: the first case that broke ends it, as the first number
// out ends a law, so it reads as its cases run one after another in one process would
function joined (entry, parts) {
  const broke = parts.findIndex(part => part.ended === 'BROKEN')
  const read = broke < 0 ? parts : parts.slice(0, broke + 1)
  const ended = broke >= 0 ? 'BROKEN' : entry.waits === null ? 'ok' : read.some(part => part.ended === 'waits') ? 'waits' : 'holds now'
  const summed = key => parts.reduce((sum, part) => sum + part[key], 0)
  return { ended, seconds: summed('seconds'), processor: summed('processor'), detail: read.map(part => part.detail).filter(lines => lines !== '').join('\n') }
}

// The run lowers its own priority, and the processes it starts are born with it (Windows hands a class below
// normal on to a child; elsewhere a child inherits its parent's niceness)
function lowerPriority () {
  try {
    os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
  } catch {
    // A system that refuses runs the laws at the priority it has
  }
}

// One of a run's processes: it enters the laws from the run's bundle, runs each it is handed by its place in
// the list (and its case), and ends when the run does or is gone
async function work (folder) {
  lowerPriority()
  const entries = await enterLaws(folder)
  process.on('message', ({ index, part }) => process.send({ result: runLaw(entries[index], part) }))
  process.on('disconnect', () => process.exit(0))
  process.send({ entered: entries.length })
}

// Runs the `shares` (a law by its place in `order`, and its case) in `jobs` processes over the bundle in
// `folder`, each handed the next share as it ends one, and tells `settle` each share and how it ended as it
// ends, in any order
function shareOut (entries, order, shares, jobs, folder, settle) {
  return new Promise((resolve, reject) => {
    const running = new Set()
    let next = 0
    let left = shares.length
    const stop = () => {
      clearInterval(beat)
      for (const child of running) child.kill()
    }
    const fail = error => {
      stop()
      reject(error)
    }
    const hand = child => {
      if (next >= shares.length) return
      child.law = { share: shares[next++], since: performance.now(), told: 0 }
      child.send({ index: order[child.law.share.place], part: child.law.share.part })
    }
    const ended = (child, result) => {
      const { share } = child.law
      child.law = null
      settle(share, result)
      if (--left > 0) return true
      stop()
      resolve()
      return false
    }
    const start = () => {
      const child = fork(fileURLToPath(import.meta.url), ['--worker', folder])
      child.law = null
      child.entered = false
      running.add(child)
      child.on('message', message => {
        if (message.entered !== undefined) {
          if (message.entered !== entries.length) return fail(new Error(`a process of the run entered ${message.entered} laws, the run ${entries.length}`))
          child.entered = true
          return hand(child)
        }
        if (ended(child, message.result)) hand(child)
      })
      child.on('error', fail)
      child.on('exit', (status, signal) => {
        running.delete(child)
        if (left === 0) return
        const how = signal ? `signal ${signal}` : `status ${status}`
        // A process that never entered the laws would fail again; one that ended under a law breaks that law
        // alone, and another takes its place for the laws left
        if (!child.entered) return fail(new Error(`a process of the run ended before it had entered the laws (${how})`))
        if (!child.law) return
        const took = (performance.now() - child.law.since) / 1000
        if (ended(child, { ended: 'BROKEN', seconds: took, processor: 0, detail: `       the law could not be run: its process ended under it (${how})` }) && next < shares.length) start()
      })
    }
    const beat = setInterval(() => {
      for (const child of running) {
        if (!child.law) continue
        const spans = Math.floor((performance.now() - child.law.since) / STILL_MS)
        if (spans <= child.law.told) continue
        child.law.told = spans
        const entry = entries[order[child.law.share.place]]
        console.error(`still running after ${spans * STILL_MS / 60000} min${entry.cases ? `, case ${child.law.share.part + 1} of ${entry.cases.length}` : ''}: ${entry.name}`)
      }
    }, 1000)
    for (let job = 0; job < jobs; job++) start()
  })
}

// What stands before a law's words on the command line: --jobs <n>
function asked (given) {
  let jobs = JOBS_MOST
  let at = 0
  for (; at < given.length && given[at].startsWith('--'); at++) {
    const count = Number(given[at + 1])
    if (given[at] !== '--jobs' || !Number.isInteger(count) || count < 1) {
      console.error(`node scripts/laws.mjs [--jobs <1 to ${JOBS_MOST}>] [<words of a law's name>]`)
      process.exit(2)
    }
    jobs = Math.min(count, JOBS_MOST)
    at++
  }
  return { jobs, filter: given.slice(at).join(' ').toLowerCase() }
}

async function run () {
  const { jobs: most, filter } = asked(process.argv.slice(2))
  const started = performance.now()
  lowerPriority()
  const folder = await bundleModules()
  const results = []
  let entries
  let order
  let jobs
  try {
    entries = await enterLaws(folder)
    order = entries.map((_, index) => index).filter(index => !filter || entries[index].name.toLowerCase().includes(filter))
    if (order.length === 0) {
      console.log(filter ? `No law's name holds "${filter}"` : 'No law to run')
      process.exitCode = 1
      return
    }
    // What the processes are handed: a law, or each case of a law over cases
    const shares = order.flatMap((index, place) => (entries[index].cases ?? [null]).map((_, part) => ({ place, part })))
    jobs = Math.min(most, shares.length)
    // Each law is printed once every law before it has been: the output reads the same however they were shared out
    let printed = 0
    const print = (place, parts) => {
      results[place] = entries[order[place]].cases ? joined(entries[order[place]], parts) : parts[0]
      for (; printed < order.length && results[printed]; printed++) {
        const entry = entries[order[printed]]
        const { ended, seconds, detail } = results[printed]
        const head = ended === 'waits' ? `waits for ${entry.waits}` : ended === 'holds now' ? `holds now, and waited for ${entry.waits}: enter it as a law` : ended
        console.log(`${head}  ${seconds.toFixed(2)} s  ${entry.name}\n${detail}`)
      }
    }
    if (jobs === 1) {
      order.forEach((index, place) => {
        const parts = []
        const cases = entries[index].cases?.length ?? 1
        for (let part = 0; part < cases && parts.at(-1)?.ended !== 'BROKEN'; part++) parts.push(runLaw(entries[index], part))
        print(place, parts)
      })
    } else {
      const ends = order.map(() => [])
      let ended = 0
      await shareOut(entries, order, shares, jobs, folder, ({ place, part }, result) => {
        ends[place][part] = result
        ended++
        if (ends[place].length === (entries[order[place]].cases?.length ?? 1) && !ends[place].includes(undefined)) print(place, ends[place])
      })
      if (ended !== shares.length) throw new Error(`${shares.length - ended} of the run's laws never ended`)
    }
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }

  const named = place => entries[order[place]].name
  const ending = how => results.filter(result => how.includes(result.ended)).length
  const broken = results.flatMap((result, place) => (result.ended === 'BROKEN' ? [named(place)] : []))
  const held = ending(['ok'])
  const waited = ending(['waits', 'holds now'])
  const summed = key => results.reduce((sum, result) => sum + result[key], 0).toFixed(1)
  const seconds = ((performance.now() - started) / 1000).toFixed(1)
  // The laws' seconds are the clock's, and the processor's beside them: on a machine other work loads a law
  // waits its turn, and reads longer than it worked
  console.log(`\n${broken.length > 0 ? `${broken.length} BROKEN, ` : ''}${held} law${held === 1 ? ' holds' : 's hold'}${waited ? `, ${waited} waiting` : ''}, in ${seconds} s` +
    `: ${summed('seconds')} s of laws${jobs > 1 ? ` in ${jobs} processes` : ''}, ${summed('processor')} s of the processor`)
  const slowest = results.map((result, place) => ({ seconds: result.seconds, name: named(place) })).filter(law => law.seconds >= SLOW_FROM)
    .sort((a, b) => b.seconds - a.seconds).slice(0, SLOWEST)
  if (slowest.length > 0 && order.length > 1) {
    console.log(`The slowest${slowest.length === SLOWEST ? ` ${SLOWEST}` : ', each over a second'}:`)
    for (const law of slowest) console.log(`${law.seconds.toFixed(2).padStart(8)} s  ${law.name.length > 120 ? `${law.name.slice(0, 117)}...` : law.name}`)
  }
  if (broken.length > 0) {
    console.log(`BROKEN, ${broken.length} law${broken.length === 1 ? '' : 's'}:`)
    for (const name of broken) console.log(`  ${name}`)
    process.exitCode = 1
  }
}

if (process.argv[2] === '--worker') await work(process.argv[3])
else await run()
