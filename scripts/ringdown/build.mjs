#!/usr/bin/env node
// Builds the table of a spinning black hole's ringing (src/lib/ringdown_table.ts) from Leaver's continued
// fractions (leaver.mjs): the fundamental quasinormal mode of each l from 2 to 5 and each m from -l to l,
// M omega, at the spins of its nodes. A mode of m above 0 turns the way the hole does and one of m below 0
// against it; the 2l + 1 modes of one l part as the hole spins, all being one at no spin. A merger's ringing
// reads l = 2 to 5 (merger_ring.ts), a lone struck hole l = 2.
//
//   node scripts/ringdown/build.mjs           solves the nodes and writes the module (some forty seconds)
//
// The nodes are Chebyshev's (Gauss-Lobatto) in u = sqrt(1 - spin), from the table's top spin to 0, in which
// each mode is smooth at both ends: near an extremal hole it moves as sqrt(1 - spin^2) does, which u keeps
// smooth. ringdown.ts reads them by barycentric interpolation, which with 40 nodes holds every mode the solver
// gives to 3e-9 of itself, at seven spins between each two nodes (l = 2, m = 1 and l = 3, m = 2 bend most,
// near the top). The solver agrees with the published tables of Berti, Cardoso and Starinets to some 1e-9
// where they hold (scripts/laws/ringing.mjs); toward an extremal hole they part from it, the more the lower m.

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { kerrModes } from './leaver.mjs'

// The table's shape: its least and greatest l, each with every m from -l to l, its nodes and its top spin,
// past Black Hole Spin's top (0.998)
export const TABLE = { least: 2, most: 5, nodes: 40, top: 0.999 }
// Its modes in order, l from the least up and m from -l up, so mode (l, m) is the (l^2 - least^2 + l + m)-th
export const tableModes = ({ least, most } = TABLE) => Array.from({ length: most - least + 1 }, (_, i) => least + i)
  .flatMap(l => Array.from({ length: 2 * l + 1 }, (_, j) => [l, j - l]))
// Terms of the radial fraction: no mode moves past 2 000 by more than 1e-10, nor between 4 000 and 8 000 at
// the top spin
const TERMS = 4000

const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.resolve(here, '../../src/lib/ringdown_table.ts')

/** The spins of the table's nodes, node k at u = u0 + (1 - u0) (1 - cos(pi k / (N - 1))) / 2, from the top spin to 0. */
export function nodeSpins ({ nodes, top } = TABLE) {
  const least = Math.sqrt(1 - top)
  const spins = []
  for (let k = 0; k < nodes; k++) {
    const u = least + (1 - least) * 0.5 * (1 - Math.cos(Math.PI * k / (nodes - 1)))
    spins.push(k === nodes - 1 ? 0 : 1 - u * u)
  }
  return spins
}

function build () {
  const spins = nodeSpins()
  // Solved from spin 0 up, by steps of 0.01 at most between the nodes, so each starts near the last
  const route = [...new Set([...spins, ...Array.from({ length: 100 }, (_, i) => i / 100)])].filter(a => a <= TABLE.top).sort((a, b) => a - b)
  const rows = []
  const modes = tableModes()
  for (const [l, m] of modes) {
    const solved = new Map(kerrModes(route, l, m, TERMS).map(mode => [mode.spin, mode.omega]))
    const values = spins.map(spin => solved.get(spin))
    rows.push(`  // l = ${l}, m = ${m}: at spin ${TABLE.top} ${values[0][0].toFixed(10)} - ${(-values[0][1]).toFixed(10)} i`)
    for (let k = 0; k < values.length; k += 4) {
      rows.push('  ' + values.slice(k, k + 4).map(([pitch, fade]) => `${pitch.toPrecision(11)}, ${(-fade).toPrecision(11)}`).join(', ') + ',')
    }
  }
  rows[rows.length - 1] = rows[rows.length - 1].slice(0, -1)
  const text = `// The ringing of a spinning black hole, written by scripts/ringdown/build.mjs: never edited by hand
// (ringdown.ts reads it). The fundamental quasinormal modes of a hole of spin a, each l from ${TABLE.least} to ${TABLE.most}
// with each m from -l to l, solved by Leaver's continued fractions: M omega = pitch - i fade, at ${TABLE.nodes} Chebyshev
// nodes in u = sqrt(1 - a) from a = ${TABLE.top} to 0.

// The table's top spin, its nodes, and its least and greatest l: its modes run l from the least up, each with
// m from -l up, so mode (l, m) is the (l^2 - least^2 + l + m)-th
export const KERR_TONE_TOP = ${TABLE.top}
export const KERR_TONE_NODES = ${TABLE.nodes}
export const KERR_TONE_LEAST_L = ${TABLE.least}
export const KERR_TONE_MOST_L = ${TABLE.most}
// Each mode's nodes in turn, each node's pitch and fade, M omega's real part and minus its imaginary part,
// node 0 at the top spin
export const KERR_TONES = [
${rows.join('\n')}
] as const
`
  fs.writeFileSync(out, text)
  console.log(`Wrote ${path.relative(process.cwd(), out)}: ${modes.length} modes of ${TABLE.nodes} nodes`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build()
