#!/usr/bin/env node
// Times a magnetar's loops laid on the main thread as a checkout lays them, while Field Twist moves: a film that
// moves the twist from 0 to 0.96 rad over 600 frames lays every shell again each frame (keyChanged in
// sheet_marks.ts), four shells of the magnetar scene (Line Shells 4, the outermost ten star radii out) round a star
// 0.284 deep (Star Surface 1.6). Five rounds after a warm-up; the median's microseconds a frame, and the
// collections of the young heap while they ran (the engine collecting what the frames allocated), or, where
// none ran, the heap the frames grew. A checkout whose star's caps go by the twisted field (updateStarLean)
// has the same frames' refill of that lean timed after.
//
//   node scripts/magnetosphere/lay_bench.mjs [<checkout>]     this checkout's, or another's (master's, before)
//
// A checkout from before the magnetosphere (layDipoleLoop of six numbers) lays the untwisted loop turned round
// the axis, its points found by halving; one after fills the field from the table and traces each loop.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { PerformanceObserver, constants } from 'node:perf_hooks'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = fileURLToPath(import.meta.url)
const root = path.resolve(process.argv[2] ?? path.join(path.dirname(here), '../..'))
// the young heap's collections, each at its start
const collections = []
new PerformanceObserver(list => {
  for (const entry of list.getEntries()) if (entry.detail?.kind === constants.NODE_PERFORMANCE_GC_MINOR) collections.push(entry.startTime)
}).observe({ entryTypes: ['gc'] })

const fromRoot = createRequire(path.join(root, 'package.json'))
const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lay-bench-')), 'm.mjs')
const source = name => JSON.stringify(path.join(root, `src/lib/${name}.ts`).split(path.sep).join('/'))
const tabled = fs.existsSync(path.join(root, 'src/lib/magnetosphere_table.ts'))
const names = tabled ? ['sheet_marks', 'magnetosphere', 'magnetosphere_table', 'star_surface'] : ['sheet_marks']
await esbuild.build({
  stdin: { contents: names.map(name => `export * as ${name} from ${source(name)}`).join('\n'), resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
})
const m = await import(pathToFileURL(out).href)
fs.rmSync(path.dirname(out), { recursive: true, force: true })
const S = m.sheet_marks
const rows = new Float32Array(S.MARK_ROWS * S.MARK_POINTS * 4)
const depth = 0.284
const end = 0.96
const reaches = Float64Array.from({ length: 4 }, (_, slot) => Math.pow(10, (slot + 1) / 4))
let lay
if (tabled) {
  const M = m.magnetosphere
  const table = M.decodeMagnetosphere(m.magnetosphere_table.MAGNETOSPHERE_TABLE)
  const field = M.createMagnetoField()
  const trace = M.createLoopTrace(S.MARK_POINTS)
  lay = twist => {
    if (twist > 0) M.fillTwisted(field, table, depth, twist)
    else M.fillDipole(field, depth)
    for (let slot = 0; slot < 4; slot++) S.layDipoleLoop(rows, S.MARK_ROW_FIELD + slot, S.MARK_ROW_FIELD_LIGHT + slot, reaches[slot], field, trace, 1.6)
  }
} else {
  lay = twist => {
    for (let slot = 0; slot < 4; slot++) S.layDipoleLoop(rows, S.MARK_ROW_FIELD + slot, reaches[slot], depth, twist, 1.6)
  }
}
// A checkout whose star's heat goes by its twisted field refills the field's lean at the star's surface in the
// same frames (updateStarLean: the star's own field from the table, then the lean at 129 cosines)
let refill = null
if (tabled && typeof m.magnetosphere.updateStarLean === 'function') {
  const M = m.magnetosphere
  const table = M.decodeMagnetosphere(m.magnetosphere_table.MAGNETOSPHERE_TABLE)
  const lean = m.star_surface.createStarLean()
  refill = twist => M.updateStarLean(lean, table, depth, twist)
}
// The film's twists, and its frames in a function of their own: the module's own code runs once, in the
// engine's interpreter, which makes a box of every number it works out, as no frame of the page does
const twists = Float64Array.from({ length: 600 }, (_, f) => end * (f + 1) / 600)
function film () {
  for (let f = 0; f < 600; f++) lay(twists[f])
}
function refillFilm () {
  for (let f = 0; f < 600; f++) refill(twists[f])
}
async function time (what, run) {
  for (let i = 0; i < 3; i++) run()
  const heap = process.memoryUsage().heapUsed
  const timed = performance.now()
  const rounds = []
  for (let round = 0; round < 5; round++) {
    const t0 = performance.now()
    run()
    rounds.push((performance.now() - t0) / 600 * 1000)
  }
  const done = performance.now()
  const grown = process.memoryUsage().heapUsed - heap
  // the observer hears of a collection after it, once the frames let the loop turn
  await new Promise(resolve => setTimeout(resolve, 200))
  const collected = collections.filter(at => at >= timed && at <= done).length
  rounds.sort((a, b) => a - b)
  console.log(`us a frame to ${what}, five rounds:`, rounds.map(r => r.toFixed(1)).join(' '), 'median', rounds[2].toFixed(1))
  // the heap grown says what the frames left only where no collection took some of it away
  console.log(`collections of the young heap over the ${5 * 600} frames timed: ${collected}${collected === 0 ? `; the heap grew ${(grown / (5 * 600)).toFixed(0)} bytes a frame` : ''}`)
}
await time(`lay four shells (${tabled ? 'from the magnetosphere' : 'the dipole turned'})`, film)
if (refill) await time('refill the star\'s lean (updateStarLean)', refillFilm)
