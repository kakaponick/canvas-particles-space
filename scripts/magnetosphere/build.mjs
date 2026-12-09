#!/usr/bin/env node
// Builds the table of a neutron star's twisted magnetosphere (src/lib/magnetosphere_table.ts) from the solver
// (solve.mjs): the field solved ahead of time over the star's depth r_s / R, across the depths Star Surface
// makes, and over the twist, out to the largest twist each star's static field holds.
//
//   node scripts/magnetosphere/build.mjs            builds the table and writes the module (minutes, in parallel)
//   node scripts/magnetosphere/build.mjs --one <i>  solves depth node i and prints it as JSON (the builder's worker)
//
// The twist of a field is that of its most twisted line, pole to pole (Kojima's measure, twice his pole to
// equator; TLK's where r_s / R goes to 0, whose most twisted lines are those nearest the poles). Along the
// family of TLK's surface flux and current, from the untwisted dipole (p = 1) down, it rises to a largest
// value and falls again: no static field of more twist exists for that star (Kojima: "Beyond this, we could not
// find any static solutions"), and that largest twist ends the star's row of the table.
//
// A row's nodes are even in sigma = 1 - sqrt(1 - twist / largest), in which the field is smooth at both ends
// (p moves as the square root of what is left of the twist near the largest); its nodes are even in the depth
// from Star Surface 6's to Star Surface 1's, the photon sphere's 2/3. A node holds p and C of the current and
// the field's modes over u: Psi = u sum_l h_l(w) (1 - mu^2) P_l'(mu), l = 1, 3, .. 2 MODES - 1, at even steps of
// w, u = w^3 (3 - 2 w), h the field over a dipole's, which is finite and smooth out to u = 0 where the field is a
// dipole; w's steps reach far out as u^(1/3)'s do and lie three times as close by the star.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createSolver, lineTwist, tlk } from './solve.mjs'

// The table's shape: depth nodes, twist nodes a depth, v nodes (V intervals), modes
export const TABLE = { depths: 13, twists: 13, cells: 24, modes: 8 }
// The solver's grid: v cells (a multiple of the table's) and Gauss nodes in mu
export const SOLVER = { cells: 960, nodes: 24, power: 3 }
// Star Surface's range in shadow radii, which sets the depths the table spans
export const SURFACE_RANGE = [1, 6]

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')

/** r_s / R of a star whose rim is seen `seen` shadow radii out (surfaceDepth in ray_image.ts, by halving). */
export function depthOf (seen) {
  // the rim's impact parameter b = R / sqrt(1 - r_s / R), in r_s: b = 1 / (d sqrt(1 - d)); the shadow's is 3 sqrt(3) / 2
  const b = seen * 1.5 * Math.sqrt(3)
  let lo = 1e-9
  let hi = 2 / 3
  for (let i = 0; i < 200; i++) {
    const mid = 0.5 * (lo + hi)
    if (1 / (mid * Math.sqrt(1 - mid)) > b) lo = mid
    else hi = mid
  }
  return 0.5 * (lo + hi)
}

/** The most twisted line of a solved field: its twist pole to pole and its reach (star radii). */
export function mostTwisted (solver, chi, points = 64) {
  const a = Math.log(1.0001)
  const b = Math.log(1e4)
  const scan = 32
  let best = a
  let bestTwist = -1
  for (let i = 0; i <= scan; i++) {
    const x = a + (b - a) * i / scan
    const twist = lineTwist(solver, chi, Math.exp(x), points)
    if (twist > bestTwist) {
      bestTwist = twist
      best = x
    }
  }
  let lo = Math.max(a, best - (b - a) / scan)
  let hi = Math.min(b, best + (b - a) / scan)
  const g = (Math.sqrt(5) - 1) / 2
  let x1 = hi - g * (hi - lo)
  let x2 = lo + g * (hi - lo)
  let f1 = lineTwist(solver, chi, Math.exp(x1), points)
  let f2 = lineTwist(solver, chi, Math.exp(x2), points)
  for (let i = 0; i < 40 && hi - lo > 1e-7; i++) {
    if (f1 > f2) {
      hi = x2
      x2 = x1
      f2 = f1
      x1 = hi - g * (hi - lo)
      f1 = lineTwist(solver, chi, Math.exp(x1), points)
    } else {
      lo = x1
      x1 = x2
      f1 = f2
      x2 = lo + g * (hi - lo)
      f2 = lineTwist(solver, chi, Math.exp(x2), points)
    }
  }
  return { twist: Math.max(f1, f2, bestTwist), reach: Math.exp(0.5 * (lo + hi)) }
}

/**
 * A family of solved fields for depth `d`, followed along p from the untwisted dipole: `at(p)` solves at p from
 * the nearest solved field (halving the step where Newton fails) and keeps it, `twist(p)` its most twisted line's.
 */
export function createFamily (d, { cells = SOLVER.cells, nodes = SOLVER.nodes, power = SOLVER.power, modes = TABLE.modes, step = 0.01 } = {}) {
  const solver = createSolver({ d, modes, nodes, cells, power, base: d === 0 })
  const kept = new Map()
  solver.setIndex(1)
  const first = new Float64Array(solver.size)
  if (solver.newton(first) < 0) throw new Error(`the dipole at depth ${d} did not solve`)
  kept.set(1, first)
  let lowest = 1
  function nearest (p) {
    let best = 1
    for (const q of kept.keys()) if (Math.abs(q - p) < Math.abs(best - p)) best = q
    return best
  }
  function from (q, p) {
    const chi = Float64Array.from(kept.get(q))
    solver.setIndex(p)
    if (solver.newton(chi) >= 0) return chi
    // halve toward it from q
    const middle = 0.5 * (q + p)
    if (Math.abs(p - q) < 1e-5) throw new Error(`Newton failed at depth ${d}, p ${p}`)
    kept.set(middle, from(q, middle))
    return from(middle, p)
  }
  function at (p) {
    if (kept.has(p)) {
      solver.setIndex(p)
      return kept.get(p)
    }
    // walk the family down in even steps to near p first, so every solve starts close
    while (lowest - step > p) {
      const next = Math.round((lowest - step) * 1e9) / 1e9
      kept.set(next, from(lowest, next))
      lowest = next
    }
    const chi = from(nearest(p), p)
    kept.set(p, chi)
    if (p < lowest) lowest = p
    return chi
  }
  const twists = new Map()
  function twist (p) {
    if (!twists.has(p)) twists.set(p, mostTwisted(solver, at(p)))
    solver.setIndex(p)
    return twists.get(p).twist
  }
  return { solver, at, twist, kept }
}

/** The largest twist of a family and the p it is at: steps down p until the twist falls, then golden section. */
export function largestTwist (family) {
  let p = 1
  let best = 0
  let bestP = 1
  for (;;) {
    p = Math.round((p - 0.02) * 1e9) / 1e9
    if (p < 0.2) throw new Error('no largest twist above p 0.2')
    const t = family.twist(p)
    if (t > best) {
      best = t
      bestP = p
    } else break
  }
  let lo = bestP - 0.02
  let hi = Math.min(bestP + 0.02, 1)
  const g = (Math.sqrt(5) - 1) / 2
  let x1 = hi - g * (hi - lo)
  let x2 = lo + g * (hi - lo)
  let f1 = family.twist(x1)
  let f2 = family.twist(x2)
  while (hi - lo > 2e-5) {
    if (f1 > f2) {
      hi = x2
      x2 = x1
      f2 = f1
      x1 = hi - g * (hi - lo)
      f1 = family.twist(x1)
    } else {
      lo = x1
      x1 = x2
      f1 = f2
      x2 = lo + g * (hi - lo)
      f2 = family.twist(x2)
    }
  }
  return f1 > f2 ? { p: x1, twist: f1 } : { p: x2, twist: f2 }
}

/** The p (between the largest twist's and 1) whose field's most twisted line twists by `twist`, by regula falsi. */
export function indexFor (family, twist, end) {
  if (!(twist > 0)) return 1
  if (twist >= end.twist) return end.p
  // twist falls from end.twist at end.p to 0 at 1
  let a = end.p
  let fa = end.twist - twist
  let b = 1
  let fb = -twist
  let side = 0
  for (let i = 0; i < 60; i++) {
    const c = (a * fb - b * fa) / (fb - fa)
    const fc = family.twist(c) - twist
    if (Math.abs(fc) < 1e-10 || Math.abs(b - a) < 1e-10) return c
    if (fc * fb > 0) {
      b = c
      fb = fc
      if (side === -1) fa /= 2
      side = -1
    } else {
      a = c
      fa = fc
      if (side === 1) fb /= 2
      side = 1
    }
  }
  return 0.5 * (a + b)
}

/** u at the table's coordinate w (magnetoU in magnetosphere.ts). */
export const magnetoU = w => w * w * w * (3 - 2 * w)

/**
 * The modes h_l at the table's w nodes, from a solved field (its state chi, direct), read between the solver's
 * points by its cubic (chiAt). w = 0, where the field is a dipole's, takes the field's at u = 1e-5, a hundred
 * thousand radii out: the solver's first few points wander by its rounding there.
 */
export function nodeModes (solver, chi, cells = TABLE.cells) {
  const K = solver.K
  const h = new Float64Array(K * (cells + 1))
  for (let a = 0; a < K; a++) {
    for (let m = 0; m <= cells; m++) {
      const u = m === 0 ? 1e-5 : magnetoU(m / cells)
      h[a * (cells + 1) + m] = solver.chiAt(chi, u, a) / u
    }
  }
  return h
}

/** Depth node `index` of the table: its largest twist and, at each twist node, p, C and the modes. */
export function solveDepth (index) {
  const dMin = depthOf(SURFACE_RANGE[1])
  const dMax = depthOf(SURFACE_RANGE[0])
  const d = dMin + (dMax - dMin) * index / (TABLE.depths - 1)
  const family = createFamily(d)
  const end = largestTwist(family)
  const nodes = []
  for (let j = 0; j < TABLE.twists; j++) {
    const sigma = j / (TABLE.twists - 1)
    const twist = end.twist * (1 - (1 - sigma) * (1 - sigma))
    const p = j === TABLE.twists - 1 ? end.p : indexFor(family, twist, end)
    const chi = family.at(p)
    const got = j === 0 ? 0 : family.twist(p)
    nodes.push({ sigma, twist, got, p, C: family.solver.P.C, h: Array.from(nodeModes(family.solver, chi)) })
  }
  return { index, d, end, nodes }
}

// The table as floats: a header, each depth's largest twist and its p, then each node's p, C and modes
export function packTable (rows) {
  const { depths, twists, cells, modes } = TABLE
  const header = 8
  const perNode = 2 + modes * (cells + 1)
  const out = new Float32Array(header + depths * 2 + depths * twists * perNode)
  out.set([1, depths, twists, cells, modes, rows[0].d, rows[depths - 1].d, 0])
  for (const row of rows) {
    out[header + 2 * row.index] = row.end.twist
    out[header + 2 * row.index + 1] = row.end.p
    row.nodes.forEach((node, j) => {
      const at = header + depths * 2 + (row.index * twists + j) * perNode
      out[at] = node.p
      out[at + 1] = node.C
      out.set(node.h, at + 2)
    })
  }
  return out
}

async function build () {
  const started = performance.now()
  const workers = Math.max(1, Math.min(Number(process.env.WORKERS ?? 4), os.availableParallelism?.() ?? 4))
  const queue = Array.from({ length: TABLE.depths }, (_, i) => i)
  const rows = []
  const run = () => new Promise((resolve, reject) => {
    const next = queue.shift()
    if (next === undefined) return resolve()
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--one', String(next)], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    child.stdout.on('data', chunk => { text += chunk })
    child.on('close', code => {
      if (code !== 0) return reject(new Error(`depth node ${next} failed`))
      const row = JSON.parse(text)
      rows.push(row)
      console.log(`depth ${row.d.toFixed(4)}: largest twist ${row.end.twist.toFixed(5)} at p ${row.end.p.toFixed(5)} (${((performance.now() - started) / 1000).toFixed(0)} s)`)
      run().then(resolve, reject)
    })
  })
  await Promise.all(Array.from({ length: workers }, run))
  rows.sort((a, b) => a.index - b.index)
  const worst = Math.max(...rows.flatMap(r => r.nodes.map(n => Math.abs(n.got - n.twist) * (n.sigma > 0 ? 1 : 0))))
  const floats = packTable(rows)
  const text = Buffer.from(floats.buffer).toString('base64')
  const file = path.join(root, 'src/lib/magnetosphere_table.ts')
  fs.writeFileSync(file, `// The table of a neutron star's twisted magnetosphere, written by scripts/magnetosphere/build.mjs: never edited
// by hand (magnetosphere.ts reads it). ${TABLE.depths} depths by ${TABLE.twists} twists, ${TABLE.modes} modes on ${TABLE.cells + 1} points of v, as float32
// in base64. The page fetches it as a chunk of its own and hands it to the scene (setMagnetosphere).
export const MAGNETOSPHERE_TABLE = '${text}'
`)
  console.log(`wrote ${path.relative(root, file)}: ${floats.length} floats, ${text.length} characters; nodes' twists within ${worst.toExponential(1)} rad of their aim; ${((performance.now() - started) / 1000).toFixed(0)} s`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const one = process.argv.indexOf('--one')
  if (one > 0) process.stdout.write(JSON.stringify(solveDepth(Number(process.argv[one + 1]))))
  else await build()
}
void tlk
