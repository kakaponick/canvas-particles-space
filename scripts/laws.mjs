#!/usr/bin/env node
// The laws of the main thread, each a number this script tests: `pnpm test`.
//
//   node scripts/laws.mjs                  every law, a law whose inputs did not move printed from its kept run
//   node scripts/laws.mjs <words>          the laws whose name holds the words, as "pair" or "shadow at spin 0"
//   node scripts/laws.mjs --jobs 1 <words> in this process alone, for a profiler or a debugger
//   node scripts/laws.mjs --jobs <n>       in n processes, whatever the other runs take (land.mjs: the threads free)
//   node scripts/laws.mjs --subject <names> [<words>]  the laws of those files of scripts/laws/, split at commas
//   node scripts/laws.mjs --waits-kept     a law that waits printed from its last run, whatever moved since but its own
//                                          subject's text (land.mjs: such a law judges nothing)
//   node scripts/laws.mjs --fresh [<words>] every law run, none printed from a kept run and no work read from one
//
// The words name a law in any subject whose sentence holds them: "piece" names some twenty-five. Take words
// that are the law's alone ("A line's piece is drawn"), or its subject beside them.
// Every law the words name is run, a broken one too: each is printed with its own time in the order the
// subjects enter them, and the run ends with how long it took, the laws that took longest, the longest case
// (below which no run ends), and every broken law by name, exiting 1 when one broke. The laws are shared out
// among processes, each handed the next law or case as it ends one: the machine's threads less RESERVED, shared
// evenly among the runs of the laws on it at the time (RUNS), so a run alone takes 14 of 16 and two take 7 each,
// a run's processes started and ended as others start and end; `--jobs` takes a number whatever the others take,
// and those that share take what it leaves. The run lowers its own priority below normal (it needs no
// scripts/low.mjs), so the machine stays the operator's while it runs. A law still running after a minute is
// named on stderr, each minute. A law's seconds are the clock's: beside other work it reads longer than it
// worked, and the run's last line gives the processor's seconds beside them.
//
// A law whose inputs are what they were at a run where it held (or waited) is not run again: it is printed from
// that run, `kept` beside its seconds, and the run's last line counts the kept ones. What keys a law, and where
// the kept runs stand, is scripts/laws_kept.mjs's header: its subject's scripts, the bundle's modules they name
// with all those import, the files its subject read, the runner's code and Node's version. A broken law is never
// kept. `--fresh` runs every law the words name and keeps what it ran.
//
// A law is a number physics gives and the number the engine gives for it, within what the law says. The
// engine's modules without the DOM (MODULES below) are bundled with the project's esbuild, as audit.mjs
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
//   waiting('E31', 'what will hold', t => { ... })       a law the engine does not keep yet, and the id of its
//                                                        line in docs/physics_plan.md's "Laws waiting" (CLAUDE.md,
//                                                        "A threshold is the law's own"): printed at every run
//                                                        with its numbers, failing nothing. The change that
//                                                        makes it hold enters it as a law
//   law('what holds', cases, (t, one) => { ... })        one law over a list of cases (scenes, say), for cases
//                                                        that take seconds each: each is run on its own, in
//                                                        any process of the run, and the law reads as its cases
//                                                        run in their order would, the first that breaks ending
//                                                        it. `waiting` takes cases the same way
//   law('what holds', cases, one => part,                one law whose numbers come from all its cases at once
//       (t, parts) => { ... })                           (seeds whose counts are added, bodies split in parts):
//                                                        each case works out its part in any process, handed back
//                                                        by value (Node's structured clone), and the last
//                                                        function reads the parts in their order and writes the
//                                                        law's numbers. A case that throws breaks the law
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
// what the module's header or docs/ claim for it (CLAUDE.md, "A threshold is the law's own").
//
// Writing one: docs/writing_laws.md, the habits a law's writer reads first.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fork } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { podFirst } from './pod_first.mjs'
import { threads } from './threads.mjs'
import { KEPT, heldAt, keep, keptFile, keptRun, openWork, readsOf, recordReads, subjectKeys, sweepKept, tellWork, waitFile, workRead } from './laws_kept.mjs'

// The subjects, a file of scripts/laws/ each by its name, in the order their laws are printed
const SUBJECTS = ['stars', 'system', 'planet', 'pair', 'pair_sight', 'ringing', 'merger', 'rays', 'kerr', 'light_front', 'measure', 'sheet_measure', 'sheet_matter', 'sheet_light', 'mirrors',
  'bodies', 'heat', 'field', 'gates', 'birth', 'flight', 'blast', 'supernova', 'donor', 'sun', 'earth', 'centre', 'kerr_matter', 'light', 'motion', 'ends', 'world', 'waves', 'flows', 'echo', 'echo_first', 'finish', 'sky', 'nebula', 'galaxy', 'star_cluster', 'galaxies_meet', 'fall', 'picture', 'air', 'sea', 'clouds', 'photo', 'film', 'film_events', 'film_edit', 'film_programs', 'film_parts', 'resume', 'second_view', 'setup', 'deck']

// The modules of src/lib the laws read, each under its own name in the bundle
const MODULES = [
  'units', 'orbiters', 'star_system', 'system_motion', 'system_light', 'system_lens', 'system_shaders', 'neutron_shaders', 'planet_shaders', 'companion', 'ringdown', 'ring_modes', 'camera_wave', 'kerr_shadow', 'kerr_trace', 'disc_trace', 'disc_kerr', 'disc_heat', 'ray_image', 'lens_trace', 'blast_echo', 'light_front', 'photons',
  'sheet_marks', 'black_hole_motion', 'random', 'particle_simulation', 'step_record', 'scene_measure', 'life_size', 'describe_settings', 'setting_entry', 'scene', 'hole_stead', 'space_grid', 'sheet_kerr', 'sheet_light',
  'webgl_shaders', 'screen_shaders', 'field_step', 'black_body', 'shift_light', 'star_surface', 'pulsar_beam', 'marks_program', 'magnetosphere', 'magnetosphere_table', 'base_speed',
  'field_feedback', 'shape_spec', 'simulation_specs', 'beams', 'field_ring', 'photon_program', 'kerr_orbit', 'composite_shader', 'newborn_fall', 'newborn_swirl',
  'step_laws', 'step_kerr', 'step_birth', 'step_sheet', 'pair_metric', 'orbit_age', 'merger_fits', 'merger_attach', 'merger_ring', 'merger_phases', 'tidal_debris', 'flows',
  'remnant_fit', 'remnant_table', 'last_stretch', 'blast_echo_moving', 'pair_clock', 'pair_sight', 'pair_late', 'pair_rays', 'pair_light_field', 'pair_rays_glsl', 'pair_rays_pass', 'camera_pose', 'start_sight', 'camera_motion', 'grade', 'film_look', 'composite_film', 'blast', 'cosmic_clock', 'light_time', 'step_retarded', 'step_seen', 'texture_units', 'film_script', 'film', 'film_play', 'film_parts', 'reel', 'film_events', 'film_inset', 'second_view', 'film_body',
  'supernova', 'supernova_glsl', 'state_copy', 'state_file', 'scene_moment', 'supernova_threads', 'supernova_knots', 'blast_dust', 'donor', 'donor_gas', 'donor_glsl', 'sun', 'sun_glsl', 'sun_corona', 'earth', 'earth_light', 'air_edge', 'globe_shader', 'globe_view', 'centre', 'composite_show',
  'line_shaders', 'step_chance', 'step_gates', 'step_system_rows', 'step_shape', 'shape_census', 'shape_spread', 'preset_scenes', 'loop_formula', 'nebula', 'galaxy', 'galaxy_crowd', 'galaxy_shaders', 'star_cluster', 'star_cluster_shaders', 'galaxies_meet', 'galaxies_meet_shaders', 'composite_sky', 'falling_camera', 'falling_spin', 'fall_light', 'gas_light', 'descent_camera', 'descent_look', 'scroll_motion', 'camera_hand', 'picture_numbers', 'air_light', 'globe_sea', 'globe_clouds_light', 'globe_clouds_shade', 'globe_photo', 'film_track', 'film_timeline', 'film_steps', 'film_written', 'film_recent', 'word_match', 'film_programs', 'scene_programs', 'particle_renderer', 'steady_trails', 'simulation_presets', 'preset_names', 'setup_file', 'setup_address', 'hole_handles', 'stead_words', 'deck_merge', 'key_ways', 'changed_rows', 'knob_loops', 'camera_loops', 'view_clip'
]
// The page's store, whose state is the settings a scene is handed at their defaults (stand_in.mjs)
const STORE = 'particle_store'

// The machine's threads the laws leave to the rest of its work; the others are shared evenly among the runs of
// the laws on the machine at the time, each run its share, one at least. A run told `--jobs <n>` takes n
// processes whatever the others take, and the runs that share take what it leaves
const RESERVED = 2
// The scripts of scripts/laws/ whose long work is kept by its numbers (keptWork of laws_kept.mjs)
const WORKERS = ['step_model']
// The runs of the laws on the machine: a file each in this folder of the temporary one, written again every
// RUNS_MS while its run lasts; a file not written for six of them is a run that was killed
const RUNS = path.join(fs.realpathSync.native(os.tmpdir()), 'space-law-runs')
const RUNS_MS = 5000
// The laws named at a run's end as its slowest, at most, each over SLOW_FROM seconds
const SLOWEST = 10
const SLOW_FROM = 1
// A case, or a law of none, that takes one process longer than this, in the processor's seconds, is named at the end:
// no run is shorter than it, however many processes it has
const CASE_MOST = 60
// A law still running is named on stderr after this long, and each time it has run as long again
const STILL_MS = 60000
// A run's bundle lives in a folder of the temporary one, named so, until the run ends; a run that was killed
// leaves it, and the next run takes away those older than this, which no run lasts
const BUNDLES = 'space-laws-'
const LEFT_MS = 24 * 3600 * 1000

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// The modules bundled once a run into a file of a temporary folder, which every process of the run reads: the
// folder, for the run to take away at its end, and esbuild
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
  const esbuild = fromRoot('esbuild')
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), BUNDLES))
  try {
    await esbuild.build({
      stdin: { contents: entry, resolveDir: root, loader: 'ts' }, absWorkingDir: root,
      bundle: true, format: 'esm', platform: 'node', outfile: path.join(folder, 'modules.mjs'), logLevel: 'silent'
    })
    return { folder, esbuild }
  } catch (error) {
    fs.rmSync(folder, { recursive: true, force: true })
    throw error
  }
}

// The laws the subjects enter over the bundle in `folder`, in their order: the same list in every process, each
// law with its subject's place in SUBJECTS. The subjects are imported here, so that what they read as they load
// is among the files `reads` records. Hands back the bundle's modules beside them
async function enterLaws (folder, reads) {
  const modules = await import(pathToFileURL(path.join(folder, 'modules.mjs')).href)
  const entries = []
  let subject = 0
  const enter = (name, waits, cases, work, join) => {
    if (work === undefined) return entries.push({ name, waits, subject, cases: null, work: cases, join: null })
    if (!Array.isArray(cases) || cases.length === 0) throw new Error(`the law "${name}" is entered over no cases`)
    entries.push({ name, waits, subject, cases, work, join: join ?? null })
  }
  const words = {
    law: (name, cases, work, join) => enter(name, null, cases, work, join),
    waiting: (waits, name, cases, work, join) => enter(name, waits, cases, work, join)
  }
  reads.on = true
  try {
    for (; subject < SUBJECTS.length; subject++) {
      reads.subject = subject
      ;(await import(`./laws/${SUBJECTS[subject]}.mjs`)).default(words, modules)
    }
  } finally {
    reads.on = false
    reads.subject = -1
  }
  return { entries, modules }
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
      // The same number is within any share of itself, the law's 0 too (0 / 0 read NaN and broke a turn of 0 against 0)
      const off = got === law ? 0 : Math.abs(got - law) / Math.abs(law)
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

// Runs `act` on a law's tally: how it ended ('ok', 'BROKEN', or for one that waits 'waits' and 'holds now'),
// the seconds it took, by the clock and of the processor, its numbers' lines and what `act` handed back
function timed (entry, act) {
  const tally = createTally(entry.waits !== null)
  const began = performance.now()
  const worked = process.cpuUsage()
  let fault = null
  let value
  try {
    value = act(tally)
  } catch (error) {
    fault = error
  }
  const seconds = (performance.now() - began) / 1000
  const { user, system } = process.cpuUsage(worked)
  if (fault && !(fault instanceof Broken)) tally.lines.push(`       the law could not be run: ${fault.stack ?? fault}`)
  const ended = fault ? 'BROKEN' : entry.waits === null ? 'ok' : tally.out > 0 ? 'waits' : 'holds now'
  return { ended, seconds, processor: (user + system) / 1e6, detail: tally.lines.join('\n'), value }
}

// Runs one law, or its case `part`, as any process of the run hands it back. A case of a law with a join ends
// as 'part', with what it worked out
function runLaw (entry, part) {
  if (entry.join) {
    const result = timed(entry, () => entry.work(entry.cases[part]))
    return result.ended === 'BROKEN' ? result : { ...result, ended: 'part' }
  }
  return timed(entry, tally => entry.cases ? entry.work(tally, entry.cases[part]) : entry.work(tally))
}

// A law over cases from its cases' ends, in their order: the first case that broke ends it, as the first number
// out ends a law, so it reads as its cases run one after another in one process would. A law with a join has
// its numbers from the join, handed what its cases worked out in their order
function joined (entry, parts) {
  const summed = (key, among = parts) => among.reduce((sum, part) => sum + part[key], 0)
  const broke = parts.findIndex(part => part.ended === 'BROKEN')
  if (entry.join) {
    if (broke >= 0) return { ended: 'BROKEN', seconds: summed('seconds'), processor: summed('processor'), detail: parts[broke].detail }
    const ending = timed(entry, tally => entry.join(tally, parts.map(part => part.value)))
    return { ended: ending.ended, seconds: summed('seconds') + ending.seconds, processor: summed('processor') + ending.processor, detail: ending.detail }
  }
  const read = broke < 0 ? parts : parts.slice(0, broke + 1)
  const ended = broke >= 0 ? 'BROKEN' : entry.waits === null ? 'ok' : read.some(part => part.ended === 'waits') ? 'waits' : 'holds now'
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
// the list (and its case), hands back the files read since it last handed them, and ends when the run does or
// is gone
async function work (folder) {
  lowerPriority()
  const reads = recordReads()
  const { entries } = await enterLaws(folder, reads)
  openWork(folder)
  const handed = new Set()
  const fresh = () => [...reads.read].filter(file => !handed.has(file) && handed.add(file))
  process.on('message', ({ index, part }) => {
    reads.on = true
    reads.subject = entries[index].subject
    const result = runLaw(entries[index], part)
    reads.on = false
    process.send({ result, read: fresh(), work: workRead() })
  })
  process.on('disconnect', () => process.exit(0))
  process.send({ entered: entries.length, read: fresh() })
}

// This run among the runs of the laws on the machine, `jobs` the processes it was told to take or null for its
// share: a function that takes it away
function enterRuns (jobs) {
  fs.mkdirSync(RUNS, { recursive: true })
  const file = path.join(RUNS, `${process.pid}.json`)
  const tell = () => {
    try {
      fs.writeFileSync(file, JSON.stringify({ jobs }))
    } catch {
      // Told at the next beat
    }
  }
  tell()
  const beat = setInterval(tell, RUNS_MS)
  beat.unref()
  const leave = () => {
    clearInterval(beat)
    fs.rmSync(file, { force: true })
  }
  process.on('exit', leave)
  return leave
}

// The processes a run that shares may take now: the machine's threads less RESERVED and less what runs told a
// number take, over the runs that share
function shareNow () {
  let sharing = 0
  let taken = 0
  for (const name of fs.readdirSync(RUNS)) {
    const file = path.join(RUNS, name)
    try {
      if (Date.now() - fs.statSync(file).mtimeMs > 6 * RUNS_MS) {
        fs.rmSync(file, { force: true })
        continue
      }
      const { jobs } = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (jobs) taken += jobs
      else sharing++
    } catch {
      // A run that has just ended, or is writing its file
    }
  }
  return Math.max(1, Math.floor((threads() - RESERVED - taken) / Math.max(sharing, 1)))
}

// Runs the `shares` (a law by its place in `order`, and its case) over the bundle in `folder`, in `jobs`
// processes or, where it is null, in this run's share of the machine, its processes started and ended as the
// share moves; each process is handed the next share as it ends one. Tells `settle` each share, how it ended
// and the files its process read, as it ends, in any order, and hands back the most processes it ran at once
function shareOut (entries, order, shares, jobs, folder, settle, addWork) {
  return new Promise((resolve, reject) => {
    const running = new Set()
    let next = 0
    let left = shares.length
    let most = 0
    let wanted = Math.min(jobs ?? shareNow(), shares.length)
    let since = performance.now()
    const stop = () => {
      clearInterval(beat)
      for (const child of running) child.kill()
    }
    const fail = error => {
      stop()
      reject(error)
    }
    // A process past the run's share, or with no share left to hand, ends
    const retire = child => {
      child.retired = true
      running.delete(child)
      child.kill()
    }
    const hand = child => {
      if (next >= shares.length || running.size > wanted) return retire(child)
      child.law = { share: shares[next++], since: performance.now(), told: 0 }
      child.send({ index: order[child.law.share.place], part: child.law.share.part })
    }
    const ended = (child, result, read) => {
      const { share } = child.law
      child.law = null
      settle(share, result, read)
      if (--left > 0) return true
      stop()
      resolve(most)
      return false
    }
    const start = () => {
      const child = fork(fileURLToPath(import.meta.url), ['--worker', folder], { serialization: 'advanced' })
      child.law = null
      child.entered = false
      child.retired = false
      running.add(child)
      most = Math.max(most, running.size)
      child.on('message', message => {
        if (message.entered !== undefined) {
          if (message.entered !== entries.length) return fail(new Error(`a process of the run entered ${message.entered} laws, the run ${entries.length}`))
          child.entered = true
          settle(null, null, message.read)
          return hand(child)
        }
        addWork(message.work)
        if (ended(child, message.result, message.read)) hand(child)
      })
      child.on('error', fail)
      child.on('exit', (status, signal) => {
        if (child.retired) return
        running.delete(child)
        if (left === 0) return
        const how = signal ? `signal ${signal}` : `status ${status}`
        // A process that never entered the laws would fail again; one that ended under a law breaks that law
        // alone, and another takes its place for the laws left
        if (!child.entered) return fail(new Error(`a process of the run ended before it had entered the laws (${how})`))
        if (!child.law) return
        const took = (performance.now() - child.law.since) / 1000
        if (ended(child, { ended: 'BROKEN', seconds: took, processor: 0, detail: `       the law could not be run: its process ended under it (${how})` }, []) && next < shares.length) start()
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
      // The share moves as other runs start and end: a process more for each share left to hand that no process
      // entering will take (one with none to hand has ended), and one past the share ends as it ends its share
      if (jobs || performance.now() - since < RUNS_MS) return
      since = performance.now()
      wanted = Math.min(shareNow(), shares.length)
      let entering = [...running].filter(child => !child.entered).length
      for (; running.size < wanted && shares.length - next > entering; entering++) start()
    }, 1000)
    for (let job = 0; job < wanted; job++) start()
  })
}

// What stands before a law's words on the command line: --jobs <n>, --subject <names>, --waits-kept, --fresh
function asked (given) {
  const usage = why => {
    console.error(`${why ? `${why}\n` : ''}node scripts/laws.mjs [--jobs <n>] [--subject <names>] [--waits-kept] [--fresh] [<words of a law's name>]`)
    process.exit(2)
  }
  let jobs = null
  let fresh = false
  let waitsKept = false
  let subjects = null
  let at = 0
  for (; at < given.length && given[at].startsWith('--'); at++) {
    if (given[at] === '--fresh') {
      fresh = true
      continue
    }
    if (given[at] === '--waits-kept') {
      waitsKept = true
      continue
    }
    if (given[at] === '--subject') {
      subjects = (given[++at] ?? '').split(',')
      const unknown = subjects.filter(name => !SUBJECTS.includes(name))
      if (unknown.length > 0) usage(`no subject ${unknown.join(', ')}: ${SUBJECTS.join(', ')}`)
      continue
    }
    const count = Number(given[at + 1])
    if (given[at] !== '--jobs' || !Number.isInteger(count) || count < 1) usage()
    jobs = count
    at++
  }
  return { jobs, fresh, waitsKept, subjects, filter: given.slice(at).join(' ').toLowerCase() }
}

async function run () {
  const { jobs, fresh, waitsKept, subjects: chosen, filter } = asked(process.argv.slice(2))
  const started = performance.now()
  lowerPriority()
  sweepKept()
  const { folder, esbuild } = await bundleModules()
  const reads = recordReads()
  const read = new Set()
  const results = []
  const kept = []
  let entries
  let order
  // What the run read of work kept by its numbers
  const worked = { read: 0, seconds: 0 }
  const addWork = ({ read: runs, seconds }) => {
    worked.read += runs
    worked.seconds += seconds
  }
  let most = 1
  let longest = null
  const over = []
  let shareCount = 0
  try {
    const entered = await enterLaws(folder, reads)
    entries = entered.entries
    order = entries.map((_, index) => index).filter(index => (!filter || entries[index].name.toLowerCase().includes(filter)) && (!chosen || chosen.includes(SUBJECTS[entries[index].subject])))
    if (order.length === 0) {
      console.log(filter ? `No law's name holds "${filter}"` : 'No law to run')
      process.exitCode = 1
      return
    }
    // Each law's file among the kept runs: its subject's key, its name, and which of that subject's laws of
    // that name it is
    const subjects = SUBJECTS.map(name => path.join(root, 'scripts', 'laws', `${name}.mjs`))
    const { keys, scripts, work: workers } = await subjectKeys(root, subjects,
      Object.fromEntries(WORKERS.map(name => [name, path.join(root, 'scripts', 'laws', `${name}.mjs`)])),
      [...MODULES.map(name => [name, `src/lib/${name}.ts`]), [STORE, `src/store/${STORE}.ts`]].map(([name, file]) => ({ name, file, exports: Object.keys(entered.modules[name]) })),
      [fileURLToPath(import.meta.url), path.join(root, 'scripts', 'laws_kept.mjs')], esbuild)
    tellWork(folder, workers, fresh)
    openWork(folder)
    const twins = new Map()
    const waitPlaces = []
    const places = entries.map((entry, index) => {
      const named = `${entry.subject}\n${entry.name}`
      const twin = twins.get(named) ?? 0
      twins.set(named, twin + 1)
      if (entry.waits) waitPlaces[index] = waitFile(subjects[entry.subject], entry.name, twin)
      return keptFile(keys[entry.subject], entry.name, twin)
    })
    const heldNow = new Map()
    if (!fresh) order.forEach((index, place) => { kept[place] = keptRun(places[index], root, heldNow) })
    if (waitsKept && !fresh) {
      order.forEach((index, place) => {
        const last = kept[place] || !entries[index].waits ? null : keptRun(waitPlaces[index], root, heldNow)
        if (last) kept[place] = { ...last, since: last.at }
      })
    }
    // What the processes are handed: a law, or each case of a law over cases, but the kept ones
    const shares = order.flatMap((index, place) => kept[place] ? [] : (entries[index].cases ?? [null]).map((_, part) => ({ place, part })))
    shareCount = shares.length
    // Each law is printed once every law before it has been: the output reads the same however they were shared out
    let printed = 0
    const print = (place, parts) => {
      if (parts) {
        reads.on = true
        reads.subject = entries[order[place]].subject
        results[place] = entries[order[place]].cases ? joined(entries[order[place]], parts) : parts[0]
        reads.on = false
      } else results[place] = { ...kept[place], kept: true }
      for (; printed < order.length && results[printed]; printed++) {
        const entry = entries[order[printed]]
        const { ended, seconds, detail } = results[printed]
        const head = ended === 'waits' ? `waits for ${entry.waits}` : ended === 'holds now' ? `holds now, and waited for ${entry.waits}: enter it as a law` : ended
        console.log(`${head}  ${seconds.toFixed(2)} s${results[printed].kept ? ' kept' : ''}${results[printed].since ? ` from its run of ${results[printed].since.slice(0, 10)}` : ''}  ${entry.name}\n${detail}`)
      }
    }
    order.forEach((_, place) => { if (kept[place]) print(place, null) })
    const ends = order.map(() => [])
    const settle = (share, result, files) => {
      for (const file of files) read.add(file)
      if (!share) return
      const { place, part } = share
      ends[place][part] = result
      const entry = entries[order[place]]
      if (!longest || result.seconds > longest.seconds) longest = { seconds: result.seconds, place, part }
      if (result.processor > CASE_MOST) over.push({ processor: result.processor, place, part })
      if (ends[place].length === (entry.cases?.length ?? 1) && !ends[place].includes(undefined)) print(place, ends[place])
    }
    if (shares.length === 0) {
      // Every law the words name is kept
    } else if (jobs === 1 || shares.length === 1) {
      for (const share of shares) {
        const parts = ends[share.place]
        // A law over cases with no join ends at its first broken case, as its cases run in their order
        if (!entries[order[share.place]].join && parts.some(part => part?.ended === 'BROKEN')) {
          parts[share.part] = null
          continue
        }
        reads.on = true
        reads.subject = entries[order[share.place]].subject
        const result = runLaw(entries[order[share.place]], share.part)
        reads.on = false
        addWork(workRead())
        settle(share, result, [])
      }
      // Laws cut short by a broken case are printed with the cases they ran
      order.forEach((_, place) => {
        if (!results[place] && ends[place].includes(null)) print(place, ends[place].filter(Boolean))
      })
    } else {
      most = await shareOut(entries, order, shares, jobs, folder, settle, addWork)
    }
    if (results.filter(Boolean).length !== order.length) throw new Error(`${order.length - results.filter(Boolean).length} of the run's laws never ended`)
    // What the run read that keys each subject, held beside each law it ran that held or waits (a law over cases,
    // once its every case ended so), a file of the tree by its path from the root
    for (const line of reads.read) read.add(line)
    const own = [RUNS, KEPT, folder].map(at => path.resolve(at).toLowerCase())
    const named = file => path.relative(root, file).startsWith('..') ? file : path.relative(root, file).replaceAll(path.sep, '/')
    const held = readsOf(read, subjects, scripts)
      .map(files => Object.fromEntries(files.filter(file => !own.some(at => file.toLowerCase().startsWith(at))).map(file => [named(file), heldAt(file)])))
    order.forEach((index, place) => {
      const result = results[place]
      if (result.ended === 'BROKEN') return
      const told = { ended: result.ended, seconds: result.seconds, processor: result.processor, detail: result.detail }
      if (entries[index].waits && !result.since && !(result.kept && fs.existsSync(waitPlaces[index]))) keep(waitPlaces[index], told, {})
      if (!result.kept) keep(places[index], told, held[entries[index].subject])
    })
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }

  const named = place => entries[order[place]].name
  const ran = results.filter(result => !result.kept)
  const ending = how => results.filter(result => how.includes(result.ended)).length
  const broken = results.flatMap((result, place) => (result.ended === 'BROKEN' ? [named(place)] : []))
  const holding = ending(['ok'])
  const waited = ending(['waits', 'holds now'])
  const summed = (key, among = ran) => among.reduce((sum, result) => sum + result[key], 0).toFixed(1)
  const seconds = ((performance.now() - started) / 1000).toFixed(1)
  const keptCount = results.length - ran.length
  // The laws' seconds are the clock's, and the processor's beside them: on a machine other work loads a law
  // waits its turn, and reads longer than it worked
  console.log(`\n${broken.length > 0 ? `${broken.length} BROKEN, ` : ''}${holding} law${holding === 1 ? ' holds' : 's hold'}${waited ? `, ${waited} waiting` : ''}, in ${seconds} s` +
    `: ${summed('seconds')} s of laws${most > 1 ? ` in ${most} processes` : ''}, ${summed('processor')} s of the processor` +
    `${keptCount > 0 ? `; ${keptCount} kept, which took ${summed('seconds', results.filter(result => result.kept))} s when run` : ''}` +
    `${worked.read > 0 ? `; ${worked.read} runs of the step's model read from kept ones, which took ${worked.seconds.toFixed(1)} s` : ''}`)
  const slowest = results.flatMap((result, place) => result.kept ? [] : [{ seconds: result.seconds, name: named(place) }]).filter(law => law.seconds >= SLOW_FROM)
    .sort((a, b) => b.seconds - a.seconds).slice(0, SLOWEST)
  const short = name => name.length > 120 ? `${name.slice(0, 117)}...` : name
  if (slowest.length > 0 && order.length > 1) {
    console.log(`The slowest${slowest.length === SLOWEST ? ` ${SLOWEST}` : ', each over a second'}:`)
    for (const law of slowest) console.log(`${law.seconds.toFixed(2).padStart(8)} s  ${short(law.name)}`)
  }
  // The longest a process took over one law or case, below which no run of these laws ends
  const cases = longest && entries[order[longest.place]].cases
  if (longest && shareCount > 1) {
    console.log(`The longest case, ${longest.seconds.toFixed(2)} s: ${cases && cases.length > 1 ? `${longest.part + 1} of ${cases.length} of ` : ''}${short(named(longest.place))}`)
  }
  for (const { processor, place, part } of over) {
    const of = entries[order[place]].cases?.length ?? 1
    console.log(`Over a minute of the processor in one process, to be split (docs/writing_laws.md), ${processor.toFixed(0)} s: ${of > 1 ? `${part + 1} of ${of} of ` : ''}${short(named(place))}`)
  }
  if (broken.length > 0) {
    console.log(`BROKEN, ${broken.length} law${broken.length === 1 ? '' : 's'}:`)
    for (const name of broken) console.log(`  ${name}`)
    process.exitCode = 1
  }
}

if (process.argv[2] === '--worker') await work(process.argv[3])
else {
  const { jobs } = asked(process.argv.slice(2))
  podFirst(import.meta.url, { page: false })
  enterRuns(jobs)
  await run()
}
