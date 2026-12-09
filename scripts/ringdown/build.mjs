#!/usr/bin/env node
// Builds the table of a spinning black hole's ringing (src/lib/ringdown_table.ts) from Leaver's continued
// fractions (leaver.mjs): the fundamental quasinormal mode of l = 2 for each m from -2 to 2, M omega, at the
// spins of its nodes. A mode of m above 0 turns the way the hole does and one of m below 0 against it; their
// pitches part as the hole spins, all five being one at no spin.
//
//   node scripts/ringdown/build.mjs           solves the nodes and writes the module (some ten seconds)
//
// The nodes are Chebyshev's (Gauss-Lobatto) in u = sqrt(1 - spin), from the table's top spin to 0, in which
// each mode is smooth at both ends: near an extremal hole it moves as sqrt(1 - spin^2) does, which u keeps
// smooth. ringdown.ts reads them by barycentric interpolation, which holds every mode the solver gives to 6e-8
// of itself over the whole table with 40 nodes (the m = 1 mode, which bends most near the top, needs them:
// 32 hold it to 5e-7). The solver agrees with the published tables of Berti, Cardoso and Starinets to some
// 1e-9 below a spin of 0.999 (scripts/laws/pair.mjs).

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { kerrModes } from './leaver.mjs'

// The table's shape: its modes (m), its nodes and its top spin, past Black Hole Spin's top (0.998)
export const TABLE = { modes: [-2, -1, 0, 1, 2], nodes: 40, top: 0.999 }
// Terms of the radial fraction: a mode moves by less than 1e-10 past 2 000 at every spin of the table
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
  for (const m of TABLE.modes) {
    const modes = new Map(kerrModes(route, m, TERMS).map(mode => [mode.spin, mode.omega]))
    const values = spins.map(spin => modes.get(spin))
    rows.push(`  // m = ${m}: at spin ${TABLE.top} ${values[0][0].toFixed(10)} - ${(-values[0][1]).toFixed(10)} i`)
    for (let k = 0; k < values.length; k += 4) {
      rows.push('  ' + values.slice(k, k + 4).map(([pitch, fade]) => `${pitch.toPrecision(11)}, ${(-fade).toPrecision(11)}`).join(', ') + ',')
    }
  }
  rows[rows.length - 1] = rows[rows.length - 1].slice(0, -1)
  const text = `// The ringing of a spinning black hole, written by scripts/ringdown/build.mjs: never edited by hand
// (ringdown.ts reads it). The fundamental quasinormal modes of l = 2 of a hole of spin a, m from ${TABLE.modes[0]} to
// ${TABLE.modes[TABLE.modes.length - 1]}, solved by Leaver's continued fractions: M omega = pitch - i fade, at ${TABLE.nodes} Chebyshev nodes in
// u = sqrt(1 - a) from a = ${TABLE.top} to 0.

// The table's top spin, its nodes, and the m of its modes in order
export const KERR_TONE_TOP = ${TABLE.top}
export const KERR_TONE_NODES = ${TABLE.nodes}
export const KERR_TONE_MODES = [${TABLE.modes.join(', ')}] as const
// Each mode's nodes in turn, each node's pitch and fade, M omega's real part and minus its imaginary part,
// node 0 at the top spin
export const KERR_TONES = [
${rows.join('\n')}
] as const
`
  fs.writeFileSync(out, text)
  console.log(`Wrote ${path.relative(process.cwd(), out)}: ${TABLE.modes.length} modes of ${TABLE.nodes} nodes`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build()
