// A horizon that has been struck rings down like a bell: the shadow wobbles as an oval, its pitch and length
// following the hole's size and spin, and the gravitational wave is that same wobble carried outward at the
// speed of light. A hole alone rings by the Ringdown Clock (`ringing`), seconds since it was struck, in the
// five tones of its spin (ring_modes.ts); two holes that merged ring by the pair's own clock (companion.ts).
// Both read their tones and their timing here.
//
// A hole's ringing is its quasinormal modes: the fundamental mode of each l from 2 to 5 and each m from -l to l
// of a hole of spin a is read from a table solved ahead of time by Leaver's continued fractions
// (ringdown_table.ts, scripts/ringdown/build.mjs), by barycentric interpolation over its Chebyshev nodes in
// u = sqrt(1 - a), which holds each solved mode to 3e-9 of itself up to the table's top spin, 0.999. The
// strongest is l = m = 2, which turns the way the hole does; m = -2 turns against it, lower and, near an
// extremal hole, far shorter.
import { KERR_TONES, KERR_TONE_LEAST_L, KERR_TONE_MOST_L, KERR_TONE_NODES, KERR_TONE_TOP } from './ringdown_table'
import { SHADOW_RADII } from './units'

/** A mode of a hole's ringing in its mass: M omega = pitch - i fade, with e^{-i omega t}. */
export interface KerrTone {
  pitch: number
  fade: number
}

// The table's nodes in u, node k at u0 + (1 - u0) (1 - cos(pi k / (N - 1))) / 2, and their barycentric
// weights, (-1)^k and half that at the two ends
const LEAST = Math.sqrt(1 - KERR_TONE_TOP)
const NODE_U = new Float64Array(KERR_TONE_NODES)
const NODE_WEIGHT = new Float64Array(KERR_TONE_NODES)
for (let k = 0; k < KERR_TONE_NODES; k++) {
  NODE_U[k] = k === KERR_TONE_NODES - 1 ? 1 : LEAST + (1 - LEAST) * 0.5 * (1 - Math.cos(Math.PI * k / (KERR_TONE_NODES - 1)))
  NODE_WEIGHT[k] = (k % 2 === 0 ? 1 : -1) * (k === 0 || k === KERR_TONE_NODES - 1 ? 0.5 : 1)
}

/**
 * The fundamental quasinormal mode of harmonic `l` (2 to 5) and azimuthal number `m` (-l to l) of a hole of
 * spin `spin` (a / M, 0 to the table's top), into `out`: its pitch and fade in units of 1 / M. l = m = 2 is
 * the strongest tone.
 */
export function kerrTone (spin: number, l: number, m: number, out: KerrTone) {
  if (!(l >= KERR_TONE_LEAST_L && l <= KERR_TONE_MOST_L && Math.abs(m) <= l && Number.isInteger(l) && Number.isInteger(m))) {
    throw new Error(`No mode of l = ${l}, m = ${m} in the table of a hole's ringing`)
  }
  readSpinNodes(KERR_TONES, 2 * KERR_TONE_NODES * (l * l - KERR_TONE_LEAST_L * KERR_TONE_LEAST_L + l + m), spin, pair)
  out.pitch = pair[0]
  out.fade = pair[1]
  return out
}
const pair = new Float64Array(2)

/**
 * A pair of numbers laid as the tones' table lays them (scripts/ringdown/build.mjs: the nodes from the top spin
 * down, two numbers a node, from `first`), read at `spin` by barycentric interpolation into `out`. The tones and
 * the ratios of a struck hole's strain to its shape (ring_strain_table.ts) are read so.
 */
export function readSpinNodes (table: ArrayLike<number>, first: number, spin: number, out: Float64Array) {
  const u = Math.sqrt(1 - Math.min(Math.max(spin, 0), KERR_TONE_TOP))
  let one = 0
  let two = 0
  let sum = 0
  for (let k = 0; k < KERR_TONE_NODES; k++) {
    const gap = u - NODE_U[k]
    if (gap === 0) {
      out[0] = table[first + 2 * k]
      out[1] = table[first + 2 * k + 1]
      return out
    }
    const weight = NODE_WEIGHT[k] / gap
    one += weight * table[first + 2 * k]
    two += weight * table[first + 2 * k + 1]
    sum += weight
  }
  out[0] = one / sum
  out[1] = two / sum
  return out
}

// A hole that does not spin, which a lone hole's ringing is measured against: its l = 2 mode, Leaver's
// 0.37367 - 0.08896 i. With its shadow radius R = SHADOW_RADII r_s = 2 SHADOW_RADII M and the speed of light c,
// it wobbles at 0.309 c / R and its wobble fades by e in 2.163 R / c
const STILL = kerrTone(0, 2, 2, { pitch: 0, fade: 0 })
export const RINGDOWN_PHYSICAL_FREQUENCY = STILL.pitch * SHADOW_RADII / Math.PI
export const RINGDOWN_PHYSICAL_DECAY = 1 / (2 * SHADOW_RADII * STILL.fade)

// How a horizon rings, in absolute units for the current black hole and screen
export interface RingdownTiming {
  // Wobbles per second
  frequency: number
  // Seconds for the wobble to fade by e
  decay: number
}

// The ringdown of a black hole whose shadow has this radius, seen on a screen where light moves this fast;
// both lengths in the same pixels. `pitch` and `length` scale what a real black hole of that size does
export function getRingdownTiming (pitch: number, length: number, shadowRadius: number, lightSpeed: number, out: RingdownTiming) {
  const radius = Math.max(shadowRadius, 4)
  out.frequency = pitch * RINGDOWN_PHYSICAL_FREQUENCY * lightSpeed / radius
  out.decay = length * RINGDOWN_PHYSICAL_DECAY * radius / Math.max(lightSpeed, 1)
  return out
}
