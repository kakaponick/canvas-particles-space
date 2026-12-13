// The sheet table's survey: the Node side of `node scripts/lab.mjs sheet`, no browser and no card.
//
// The sheet table of the moving pair's echo (echoSheetFragmentShaderSource, blast_echo_moving.ts) is a search a
// texel, and its time follows its slowest texels (F31, F38 of docs/physics_plan.md); the mirror rows sample a few
// places a pair and the hard texels stand within a few tenths of a radian of a hole's direction, so a table is read
// whole here. Each table's every texel (every `every`-th each way) is searched by the card's twin (movingLeg, in
// doubles), its light, shots and march stages kept (MOVING_TALLY), in worker threads. Against it the blast's light
// front over the sheet (sheet_front.mjs: F26's law, a place lit at the least of its images' times wherever light
// reaches it; launches over the whole sky followed past every row's sphere, every crossing kept, halved where they
// part), its sky shared out among the threads in base triangles; and every texel the two read apart (the front's
// light earlier past the echo's bar of 0.02 of the light-time from the blast, or where the search leaves it dark)
// found again by Newton's steps from the front's launch in the fine steps. It tells, a table a line: the texels lit
// and dark, the shots, the slowest lit and dark texels by stages; against the front the texels it reaches, those the
// search leaves dark, lights later or earlier, those dark to both, and the front's lights the fine steps did not find
// again (no light it vouches for: the search's stands).
//
// The front finds light that goes round a hole only as finely as its triangles are halved there (`--deep`): the
// deeper, the more (round the close spinning pair face on, row 22, three halvings leave 31 texels of 256 dark, four
// none), so a texel it leaves dark is dark in nature only as far as that depth tells, and its counts are read at the
// depth they were taken at.
//
// The tables, 22 round ten pairs (F31's survey, 13.12.2026): the five of the mirror rows' moving pairs, two held
// still with spins, three wider, each with the blast 75 r_s off and 25 r_s / c old, edge on with the sheet 13 r_s
// behind the blast and face on with the sheet through it; and the bench's two (bench.mjs's sheet table, Blast
// Clock 3 round Size 0.7 at Distance 8, turning, and with spins 0.9 and 0.7), laid as the scene lays them.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import fs from 'node:fs'
import os from 'node:os'
import process from 'node:process'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { frontOf } from './sheet_front.mjs'
import { sceneOf } from '../laws/stand_in.mjs'

const ANGLES = 256
const RADII = 128
// A warp's texels, 8 columns by 4 rows, as the card runs a pass's fragments
const WARP = [8, 4]
// The echo's bar: a light-time off the reference's by more than this share of the light-time from the blast
const BAR = 0.02

const PAIRS = [
  ['two equal holes 5.7 r_s apart', { size: 1, gap: 5.7, slow: 1 }],
  ['Size 0.5 at 6', { size: 0.5, gap: 6, slow: 1 }],
  ['two equal holes 5.7 r_s apart, spins (0.3, 0.2, 0.8) and (0, -0.6, 0.5)', { size: 1, gap: 5.7, slow: 1, c1: [0.3, 0.2, 0.8], c2: [0, -0.6, 0.5] }],
  ['Size 0.7 at 20.8, Light Crossing 3', { size: 0.7, gap: 20.8, slow: 3 }],
  ['two equal holes 5.7 r_s apart closing at Inspiral 1, Precession 1, the main hole of Spin 0.9', { size: 1, gap: 5.7, slow: 1, c1: [0.886, 0, -0.156], inspiral: 1, precession: 1 }],
  ['the third held still', { size: 1, gap: 5.7, slow: 1, c1: [0.3, 0.2, 0.8], c2: [0, -0.6, 0.5], still: true }],
  ['two equal holes 5.7 r_s apart held still, spins 0.9 and 0.7 across the line', { size: 1, gap: 5.7, slow: 1, c1: [0, 0.9, 0], c2: [0.7, 0, 0], still: true }],
  ['Size 0.7 at 10, spins 0.9 and 0.7 along the turn', { size: 0.7, gap: 10, slow: 1, c1: [0, 0, 0.9], c2: [0, 0, 0.7] }],
  ['two equal holes 14 r_s apart, spins as the third\'s', { size: 1, gap: 14, slow: 1, c1: [0.3, 0.2, 0.8], c2: [0, -0.6, 0.5] }],
  ['two equal holes 8 r_s apart', { size: 1, gap: 8, slow: 1 }]
]
const BENCH = [
  ['bench-turn', 'the bench\'s: Blast Clock 3 round Size 0.7 at Distance 8, turning', { blast: 3, companionSize: 0.7 }],
  ['bench-spin', 'the bench\'s with the main hole at Spin 0.9 and the second at 0.7', { blast: 3, companionSize: 0.7, blackHoleSpin: 0.9, companionOwnSpin: 0.7 }]
]
export const SHEET_TABLES = [
  ...PAIRS.flatMap(([said, pair], k) => [['edge', 1, -13], ['face', 0, 0]].map(([on, edge, depth]) => ({
    name: `p${k}-${on}`, said: `${said}, ${on} on`, pair, edge, depth, far: 75, since: 25
  }))),
  ...BENCH.map(([name, said, settings]) => ({ name, said, settings }))
]

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const MODULES = ['blast_echo_moving', 'blast_echo', 'pair_clock', 'pair_metric', 'companion', 'scene', 'merger_attach']

// The modules bundled with the esbuild Vite carries, as the laws bundle them, into a temporary folder
export async function bundle () {
  const source = (name, folder = 'lib') => JSON.stringify(path.join(root, 'src', folder, `${name}.ts`).replaceAll(path.sep, '/'))
  const entry = [...MODULES.map(name => `export * as ${name} from ${source(name)}`), `export * as particle_store from ${source('particle_store', 'store')}`].join('\n')
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-sheet-'))
  await esbuild.build({
    stdin: { contents: entry, resolveDir: root, loader: 'ts' }, absWorkingDir: root,
    bundle: true, format: 'esm', platform: 'node', outfile: path.join(folder, 'modules.mjs'), logLevel: 'silent'
  })
  return folder
}

// The pair's clock of a pair that closes or precesses, as the mirror rows lay it (movingPairOf, rows.mjs)
function clockOf (m, input, normal) {
  const { PAIR_CLOCK } = m.pair_clock
  const { closingSpan, closingTop, horizonGap } = m.companion
  const clock = new Float64Array(PAIR_CLOCK.length)
  if (!(input.inspiral > 0 || input.precession > 0)) return clock
  const { size, gap } = input
  const c1 = input.c1 ?? [0, 0, 0]
  const c2 = input.c2 ?? [0, 0, 0]
  const closing = 6.4 * input.inspiral * size * (1 + size)
  clock[PAIR_CLOCK.kepler] = Math.sqrt((1 + size) / 2)
  clock[PAIR_CLOCK.closing] = closing
  clock[PAIR_CLOCK.floor] = gap
  clock[PAIR_CLOCK.gap] = gap
  clock[PAIR_CLOCK.meet] = horizonGap(size, Math.hypot(...c1), Math.hypot(...c2))
  clock[PAIR_CLOCK.top] = closingTop(clock[PAIR_CLOCK.kepler], 1, size, clock[PAIR_CLOCK.floor], clock[PAIR_CLOCK.meet])
  clock[PAIR_CLOCK.merger] = closing > 0 ? closingSpan(gap, clock[PAIR_CLOCK.meet], closing, clock[PAIR_CLOCK.top]) : Infinity
  clock[PAIR_CLOCK.precess] = 2 * input.precession / 8
  clock[PAIR_CLOCK.lean] = size * Math.sqrt(2 / (1 + size))
  clock[PAIR_CLOCK.ratio] = size
  clock[PAIR_CLOCK.share] = 1
  clock.set([...c1, ...c2.map(c => size * size * c)], PAIR_CLOCK.own)
  clock.set(normal, PAIR_CLOCK.base)
  clock.set([1, 0, 0], PAIR_CLOCK.line)
  clock.set([...c1, ...c2], PAIR_CLOCK.spins)
  clock[PAIR_CLOCK.mergedSize] = closing > 0 ? 0.95 * (1 + size) : 0
  clock.set(normal.map(c => 0.69 * c), PAIR_CLOCK.mergedSpin)
  return clock
}

// A table's shape and the pair its shots march through
export function layTable (m, table) {
  const E = m.blast_echo_moving
  const { ECHO_PAIR_FRAME: F, echoPairFrame } = m.blast_echo
  const frame = new Float64Array(F.length)
  let lay
  let depth
  let since
  if (table.settings) {
    // The bench's frame, laid as the renderer lays it from what `advance` hands it (echo.mjs, the coarse grid's law)
    const width = 1920
    const height = 1080
    const { scene, input } = sceneOf(m, table.settings, { width, height })
    for (let k = 0; k < 3; k++) scene.advance(1 / 60, input)
    const c = scene.frame.composite
    const sky = [width / 2 + (c.skyVanishX - width / 2) * c.skyCenter, height / 2 + (c.skyVanishY - height / 2) * c.skyCenter, Math.max(width, height) / 2]
    const toward = (x, y) => {
      const length = Math.hypot(x - sky[0], y - sky[1], sky[2])
      return [(x - sky[0]) / length, (y - sky[1]) / length, sky[2] / length]
    }
    echoPairFrame(frame, ...toward(c.holeX, c.holeY), c.echoMainFar, c.echoMainSize, ...toward(c.companionX, c.companionY), c.echoSecondFar, c.echoSecondSize, c.echoDepth)
    lay = here => E.echoMovingFrame(frame, c.echoTurnX, c.echoTurnY, c.echoTurnZ, c.echoSlow, c.echoFirstSpinX, c.echoFirstSpinY, c.echoFirstSpinZ,
      c.echoSecondSpinX, c.echoSecondSpinY, c.echoSecondSpinZ, here, c.echoClock)
    depth = c.echoDepth
    since = c.echoSince
  } else {
    const input = table.pair
    const first = [-input.gap * input.size / (1 + input.size), 0, table.far]
    const second = [input.gap / (1 + input.size), 0, table.far]
    const l1 = Math.hypot(...first)
    const l2 = Math.hypot(...second)
    echoPairFrame(frame, ...first.map(c => c / l1), l1, 1, ...second.map(c => c / l2), l2, input.size, table.depth)
    const rate = input.still ? 0 : Math.sqrt((1 + input.size) / 2) / input.gap ** 1.5
    const clock = clockOf(m, input, table.edge > 0 ? [0, 1, 0] : [0, 0, 1])
    const c1 = input.c1 ?? [0, 0, 0]
    const c2 = input.c2 ?? [0, 0, 0]
    lay = here => E.echoMovingFrame(frame, 0, table.edge > 0 ? rate : 0, table.edge > 0 ? 0 : rate, input.slow, ...c1, ...c2, here, clock)
    depth = table.depth
    since = table.since
  }
  lay(0)
  const here = E.sheetHere(E.echoSheetShape(new Float64Array(E.ECHO_SHEET.length), frame, depth, since))
  lay(here)
  const shape = E.echoSheetShape(new Float64Array(E.ECHO_SHEET.length), frame, depth, since)
  return { shape, pair: E.sheetPair(new Float64Array(E.LIGHT_PAIR.length), shape) }
}

if (!isMainThread) {
  const { folder, jobs, front } = workerData
  const m = await import(pathToFileURL(path.join(folder, 'modules.mjs')).href)
  const E = m.blast_echo_moving
  const laid = new Map()
  const fronts = new Map()
  const at = [0, 0, 0]
  for (const [t, column, row, kind, more] of jobs) {
    if (!laid.has(t)) laid.set(t, await layTable(m, SHEET_TABLES[t]))
    const { shape, pair } = laid.get(t)
    if (kind === 'front' || kind === 'polish') {
      if (!fronts.has(t)) fronts.set(t, frontOf(m, pair, shape, front))
      const F = fronts.get(t)
      if (kind === 'front') {
        // A share of the sky's base triangles: the first light each texel takes of their launches
        const { firstLight, seed, rays } = F.front(more)
        parentPort.postMessage([t, F.rows, firstLight, seed, rays])
      } else {
        // A texel's light found again in the fine steps from the front's launch, on the same crossing
        const j = F.rows.indexOf(row)
        parentPort.postMessage([t, column, row, F.polish(j, column, more.slice(0, 3), more[3])])
      }
      continue
    }
    // A warp's texels from (column, row): each one's light, shots and stages
    const texels = []
    for (let r = row; r < Math.min(row + WARP[1], RADII); r++) {
      for (let c = column; c < Math.min(column + WARP[0], ANGLES); c++) {
        E.sheetPlace(at, shape, c, r)
        E.MOVING_TALLY.shots = 0
        E.MOVING_TALLY.stages = 0
        const late = E.movingLeg(pair, at[0], at[1], at[2])
        texels.push([c, r, late, E.MOVING_TALLY.shots, E.MOVING_TALLY.stages, Math.hypot(at[0], at[1], at[2])])
      }
    }
    parentPort.postMessage([t, column, row, texels])
  }
  parentPort.postMessage('done')
}

// The jobs shared out among the machine's threads less two, each a share of every table; each answer to onResult
async function share (folder, jobs, options, onResult, said) {
  const threads = Math.max(1, os.availableParallelism() - 2)
  const started = Date.now()
  let answered = 0
  const every = Math.max(1, Math.round(jobs.length / 20))
  const shares = Array.from({ length: threads }, () => [])
  jobs.forEach((job, k) => shares[k % threads].push(job))
  await Promise.all(shares.map(part => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { folder, jobs: part, ...options } })
    worker.on('message', message => {
      if (message === 'done') return resolve()
      onResult(message)
      if (++answered % every === 0) process.stderr.write(`${said}: ${answered} of ${jobs.length} in ${((Date.now() - started) / 1000).toFixed(0)} s\n`)
    })
    worker.on('error', reject)
  })))
}

const pad = (value, width) => String(value).padStart(width)
const where = texel => (texel ? `(${texel.column}, ${texel.row}) ${texel.shots} shots ${texel.stages} stages` : 'none')

/**
 * The survey over the tables named (all 22 by default): every `every`-th texel each way searched, against the
 * blast's light front over every row (frontOf, sheet_front.mjs, its options `front`), each texel the two read apart
 * found again in the fine steps; `keep` a file the run's texels are written to as JSON. True where the search left
 * no texel the front lights dark, and lit none later or earlier.
 */
export async function sheetSurvey ({ tables = null, every = 1, keep = null, front = {}, chunk = 20 } = {}) {
  const chosen = SHEET_TABLES.map((table, k) => k).filter(k => !tables || tables.includes(SHEET_TABLES[k].name))
  if (tables) {
    const unknown = tables.filter(name => !SHEET_TABLES.some(table => table.name === name))
    if (unknown.length) throw new Error(`no table ${unknown.join(', ')}: ${SHEET_TABLES.map(table => table.name).join(', ')}`)
  }
  const started = Date.now()
  const folder = await bundle()
  try {
    // The search
    const runs = new Map(chosen.map(t => [t, { late: new Map(), shots: new Map(), stages: new Map(), dist: new Map() }]))
    const searchJobs = []
    for (const t of chosen) {
      for (let row = 0; row < RADII; row += WARP[1] * every) for (let column = 0; column < ANGLES; column += WARP[0] * every) searchJobs.push([t, column, row, 'search'])
    }
    await share(folder, searchJobs, {}, ([t, , , texels]) => {
      const run = runs.get(t)
      for (const [column, row, late, shots, stages, dist] of texels) {
        if (column % every || row % every) continue
        const key = row * ANGLES + column
        run.late.set(key, late)
        run.shots.set(key, shots)
        run.stages.set(key, stages)
        run.dist.set(key, dist)
      }
    }, 'the search, warps')
    const searched = Date.now()
    // The front, each table's sky shared out in `chunk` base triangles a job: each texel's first light and its launch
    const options = { ...front, rows: Array.from({ length: Math.ceil(RADII / every) }, (_, k) => k * every) }
    const faces = 20 * 4 ** (options.base ?? 3)
    const fronts = new Map(chosen.map(t => [t, { light: new Map(), seed: new Map(), rays: 0 }]))
    const frontJobs = []
    for (const t of chosen) {
      for (let f = 0; f < faces; f += chunk) frontJobs.push([t, 0, 0, 'front', Array.from({ length: Math.min(chunk, faces - f) }, (_, k) => f + k)])
    }
    await share(folder, frontJobs, { front: options }, ([t, rows, firstLight, seed, rays]) => {
      const got = fronts.get(t)
      got.rays += rays
      rows.forEach((row, j) => {
        for (let column = 0; column < ANGLES; column += every) {
          const late = firstLight[j * ANGLES + column]
          const key = row * ANGLES + column
          if (late < 0 || (got.light.has(key) && got.light.get(key) <= late)) continue
          got.light.set(key, late)
          got.seed.set(key, Array.from(seed.subarray(4 * (j * ANGLES + column), 4 * (j * ANGLES + column) + 4)))
        }
      })
    }, 'the front, shares of the sky')
    const fronted = Date.now()
    // Each texel the front lights that the search leaves dark or lights later, found again in the fine steps
    const polished = new Map(chosen.map(t => [t, new Map()]))
    const polishJobs = []
    for (const t of chosen) {
      const run = runs.get(t)
      for (const [key, late] of fronts.get(t).light) {
        const got = run.late.get(key)
        if (got === undefined) continue
        if (got < 0 || (got - late) / Math.max(1, run.dist.get(key) + late) > BAR) polishJobs.push([t, key % ANGLES, Math.floor(key / ANGLES), 'polish', fronts.get(t).seed.get(key)])
      }
    }
    await share(folder, polishJobs, { front: options }, ([t, column, row, late]) => polished.get(t).set(row * ANGLES + column, late), 'the fine steps, texels')
    const ended = Date.now()
    console.log(`the search over ${searchJobs.length} warps of ${WARP[0]} x ${WARP[1]} texels in ${((searched - started) / 1000).toFixed(0)} s; the front (${JSON.stringify(front)}) over ${chosen.length} tables in ${((fronted - searched) / 1000).toFixed(0)} s; the fine steps at ${polishJobs.length} texels in ${((ended - fronted) / 1000).toFixed(0)} s`)
    let wrong = 0
    let reachedAll = 0
    const kept = {}
    for (const t of chosen) {
      const table = SHEET_TABLES[t]
      const run = runs.get(t)
      const ref = fronts.get(t)
      const fine = polished.get(t)
      let dark = 0
      let shots = 0
      let most = 0
      let slowLit = null
      let slowDark = null
      for (const [key, late] of run.late) {
        const texel = { column: key % ANGLES, row: Math.floor(key / ANGLES), shots: run.shots.get(key), stages: run.stages.get(key) }
        shots += texel.shots
        most = Math.max(most, texel.shots)
        if (late >= 0) {
          if (!slowLit || texel.stages > slowLit.stages) slowLit = texel
        } else {
          dark++
          if (!slowDark || texel.stages > slowDark.stages) slowDark = texel
        }
      }
      // Against the front: where it reaches, the search's light dark, later or earlier; a texel the two read apart
      // by its light found again in the fine steps, or the front's own where the fine steps found none
      let reached = 0
      let darkLit = 0
      let later = 0
      let earlier = 0
      let unfound = 0
      let bothDark = 0
      const named = []
      for (const [key, got] of run.late) {
        const column = key % ANGLES
        const row = Math.floor(key / ANGLES)
        const dist = run.dist.get(key)
        let first = ref.light.has(key) ? ref.light.get(key) : -1
        if (fine.has(key)) {
          // The front's light where the fine steps found it again; where they did not, no light it can vouch for, and
          // the search's stands
          if (fine.get(key) >= 0) first = fine.get(key)
          else {
            unfound++
            if (got >= 0) continue
            first = -1
          }
        }
        if (first < 0) {
          if (got < 0) bothDark++
          else if (dist > 0) {
            earlier++
            named.push(`(${column}, ${row}) ${got.toFixed(2)} late, the front dark`)
          }
          continue
        }
        reached++
        if (got < 0) {
          darkLit++
          named.push(`(${column}, ${row}) dark, its light ${first.toFixed(2)}`)
          continue
        }
        const off = (got - first) / Math.max(1, dist + first)
        if (off > BAR) {
          later++
          named.push(`(${column}, ${row}) ${(got - first).toFixed(2)} late`)
        } else if (off < -BAR) {
          earlier++
          named.push(`(${column}, ${row}) ${(first - got).toFixed(2)} early`)
        }
      }
      wrong += darkLit + later + earlier
      reachedAll += reached
      console.log(`${table.name.padEnd(10)} ${pad(run.late.size, 5)} texels: ${pad(dark, 4)} dark, shots ${(shots / run.late.size).toFixed(2)} on the mean, ${most} at most; the slowest lit ${where(slowLit)}, dark ${where(slowDark)}`)
      console.log(`${''.padEnd(10)} the front (${ref.rays} rays) reaches ${reached}: the search ${darkLit} dark there, ${later} later, ${earlier} earlier; ${bothDark} dark to both; ${unfound} of the front's lights not found again in the fine steps` +
        (named.length ? `\n${''.padEnd(10)} ${named.slice(0, 6).join('; ')}${named.length > 6 ? `; ${named.length - 6} more` : ''}` : ''))
      if (keep) kept[table.name] = { said: table.said, late: Object.fromEntries(run.late), shots: Object.fromEntries(run.shots), stages: Object.fromEntries(run.stages), front: Object.fromEntries(ref.light), fine: Object.fromEntries(fine) }
    }
    if (keep) fs.writeFileSync(keep, JSON.stringify(kept))
    console.log(`${wrong ? 'NOT HELD' : 'HELD'}: ${wrong} texels of the ${reachedAll} the front reaches, and those the search lights where it reaches none, stand dark, later or earlier`)
    return wrong === 0
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
}
