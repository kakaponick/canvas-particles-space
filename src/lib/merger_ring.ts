// The ringing of the hole two leave as they become one, from the peak of their wave on: SEOBNRv5HM's
// merger-ringdown (Pompili et al. 2023, arXiv:2303.18039, eqs. 50-55), mode by mode, each carried about the
// remnant's own spin by Wigner's rotation and ending in its own tones.
//
// The model gives each mode h_lm about the orbit's axis L from t_match on as nu A(t) e^{i phi(t)} e^{-i sigma
// (t - t_match)}: A = c1c tanh(c1f (t - t_match) + c2f) + c2c rises from the amplitude the mode had at the peak to
// where its tone takes it, and phi from its phase there, at the frequency it had, to the tone's. c1c, c2c and
// d1c are fixed by the mode's amplitude, its rate and its frequency at t_match (merger_fits.ts) and by the
// tone; the (2,2) mode is held to peak at t_match. Where the remnant's spin leans from L, each mode's part that
// turns as m' about the spin (Wigner's D^l_{m'm}) starts as that part of the mode and ends in the tone of l and
// m' about the spin (ringdown.ts), its c1c, c2c and d1c fixed for that tone. The mirror of each part, the -m
// mode's, is its conjugate in -m' (h_{l,-m} = (-1)^l conj h_{lm} about L).
//
// (3,2) and (4,3) are built as the model builds them (eqs. 61-64), in their parts that turn as m about the
// spin: their spheroidal tones, (3,2,0) and (4,3,0), start from those parts of the spherical modes with the
// leak of the (2,2,0) and (3,3,0) tones' parts taken out, and ring in the spherical harmonics with Berti and
// Klein's mixing (merger_fits.ts): the (2,2) tone leaks into l = 3 and the (3,3) tone into l = 4 by mu_{232} /
// mu_{222} and mu_{343} / mu_{333}. The parts turned to other m' about a leaning spin ring as the spherical
// modes they are, in the tone of l and m': Berti and Klein fit no other m, and the spheroidal shape is the
// simplification ring_modes.ts names over its tones. So the strain about the spin at each mode's t_match is
// the strain about L turned, however far the spin leans (scripts/laws/merger.mjs).
//
// Each mode is a share of the horizon's shape and of the wave, one tensor for both (ring_modes.ts): a mode
// of strain H_lm, h = sum H_lm -2Y_lm, is a shape of the horizon sum (H_lm / c_l) Y_lm, c_l = sqrt((l + 2)! /
// (l - 2)!) / (2 l (l - 1)), the one tensor of rank l whose transverse traceless part is that strain. The
// modes of even l + m (the electric ones: (2,2), (3,3), (4,4), (5,5)) are shapes; those of odd l + m (the
// magnetic ones, (2,1), (3,2), (4,3), and the tones' leaks between l) stir the horizon without changing its
// shape, and ring in the wave alone. The strain is turned to the scene's sign, H = -h: the quadrupole of two
// holes on a line is long along the line, and the strain it sends at the peak is long across it. The scale K
// holds the (2,2) mode at the peak to the unit oval, |H22| = 2 sqrt(pi / 5), the oval two holes drew out along
// the line they met on.
//
// The wave is read from a table of the time it left (MERGER_SAMPLES samples, from 12 M before the peak to
// where the longest tone has faded): the strain's modes about the spin are sampled once a merger, and turned
// into the sheet's plane, as the harmonics in the angle around the hole of the strain they make there
// (planeRows), which a shader reads (MERGER_GLSL).
//
// The hole two leave rings in the model's seven modes and their mirrors and in no other: a simplification,
// taken on 09.12.2026 by the operator's standing word (CLAUDE.md, "Working here": a decision is taken as
// recommended). What it leaves out: the modes SEOBNRv5HM leaves out, which numerical relativity's waves carry
// beside its seven: about the orbit's axis (3,1), (4,2), (4,1), (5,4), (5,3), (5,2) and (5,1), every l from 6
// on, and m = 0, the memory, a slide the wave leaves behind it for good. Where it stops holding: as the masses
// part, and for the memory at any masses. By their post-Newtonian amplitudes in the last orbits against (2,2)'s
// (Blanchet 2014, Living Rev. Relativ. 17, 2, at Newtonian order and x = 0.3: a guide only so near the merger),
// (6,6) is 0.5% of it for equal holes, 1.9% at q = 3 and 5.0% at q = 10; (5,4) 0.16%, 0.6% and 1.5%; (3,1)
// none, 0.6% and 1.0%; (4,2) 0.3%, 0.5% and 0.8%; (5,3) none, 0.24% and 0.5%; and the memory's (2,0) 15% at any
// q, growing through the merger. What nature's law would cost: the other modes of l up to 5 cost a frame
// nothing, for the table and the shape carry every m of those l about the spin, and l = 6 costs a harmonic
// more in the shape and a texel more a sample in the table, a dozen multiplications a pixel while the wave
// is out; the memory is a harmonic of order 0 that stays where the table ends. Their numbers are what is
// missing: NRHybSur3dq8 (Varma et al. 2019), fitted to numerical relativity's runs, gives (3,1), (4,2) and the
// memory's (2,0) up to q = 8 and spins of 0.8 along the orbit, and no model the scene could read gives them
// over its range, to q = 1100 and spins of 0.998.
import { kerrTone, RINGDOWN_PHYSICAL_DECAY, RINGDOWN_PHYSICAL_FREQUENCY, type RingdownTiming } from './ringdown'
import {
  EARLY_55, MERGER_L, MERGER_M, MERGER_MODES, MIXED_32, MIXED_43, MODE_22, MODE_33, MODE_55, type MergerFits, mixing, fitMerger, peakStrain,
  type MergerPhases
} from './merger_fits'
import { ringForms, ringLongest, shapeForm, type Ring } from './ring_modes'
import { SHADOW_RADII, holeTime, type World } from './units'
import type { Pair, TwoHoles } from './companion'
import type { SimulationSettings } from './simulation_presets'

// The spherical modes the strain is held in about the spin: every l from 2 to 5 and m from -l to l, mode
// (l, m) the (l^2 - 4 + l + m)-th
const LEAST_L = 2
const MOST_L = 5
export const SPHERE_MODES = 32
const sphereIndex = (l: number, m: number) => l * l - LEAST_L * LEAST_L + l + m

// The terms: each mode of the model, its part turning as m' about the spin; 53 at most
const MAX_TERMS = 53
// Samples of the table in time: read by Catmull-Rom's cubic, it holds a tone whose radians a sample stay below
// 0.5 to 0.1% of its amplitude; each is some 0.96 us of the main thread to lay, once a merger
export const MERGER_SAMPLES = 512
// The table's rows: the sheet's three, eleven harmonics in three texels each. The sky has none: a wave moves no
// picture across its path (docs/scene.md, "Every gravitational wave")
export const MERGER_ROWS = 3
export const MERGER_SHEET_ROW = 0
// The texture the table is sent on (TEXTURE_UNITS.mergerTable) holds one row more below them, a neutron star's
// lean at its surface (star_surface.ts, its LEAN_CELLS texels at the row's start), which the composite's star
// reads, and in the row's second half the light left round the photon ring by the orbiting stars and the flows
// (ring_energy.ts, its RING_BINS texels from MERGER_RING_FROM on): three tables on one texture, so they take one texture
// unit (G18). Its reads divide by its rows
export const MERGER_LEAN_ROW = MERGER_ROWS
export const MERGER_RING_FROM = MERGER_SAMPLES / 2
export const MERGER_TEXTURE_ROWS = MERGER_ROWS + 1
// The table starts this many M before the peak: (5,5) is matched 10 M before it
const BEFORE = 12
// It ends where the strongest late tone is below this share of the unit oval's strain, within these bounds
const LAST_SHARE = 1e-3
const LEAST_AFTER = 48
const MOST_AFTER = 600
// |H22| of the unit oval, uu - ww
const UNIT_OVAL = 2 * Math.sqrt(Math.PI / 5)

export interface MergerRing {
  // Terms built: 0 until a merger has rung
  count: number
  // How many times it has been built: what a frame works out of it (a plane's weights, the shape's modes at a
  // moment) is kept while this and what it was worked out from stand
  version: number
  // Each term's source mode (merger_fits.ts's order), m', and its time of match against the peak, in M
  source: Int8Array
  turn: Int8Array
  match: Float64Array
  // The ansatz's numbers (eqs. 51, 52, 55): c1c, c2c, c1f, c2f, d1c, d1f, d2f, the phase and the frequency at
  // t_match, nu, and the tone's pitch and fade over the remnant's mass (per M)
  c1c: Float64Array
  c2c: Float64Array
  c1f: Float64Array
  c2f: Float64Array
  d1c: Float64Array
  d1f: Float64Array
  d2f: Float64Array
  phase: Float64Array
  frequency: Float64Array
  pitch: Float64Array
  fade: Float64Array
  // The term's weight in its own l and, where a tone leaks, in l + 1 (complex: real then imaginary), with -K
  // and Wigner's D in it; leak 0 where it has none
  weight: Float64Array
  leak: Float64Array
  nu: number
  // The spin's frame in the scene: its x, y and the spin's axis
  frame: Float64Array
  // The table's first sample and its step, in M from the peak, and the strain's modes about the spin at each
  // sample (complex), SPHERE_MODES a sample
  start: number
  step: number
  modes: Float64Array
}

export function createMergerRing (): MergerRing {
  const terms = () => new Float64Array(MAX_TERMS)
  return {
    count: 0, version: 0, source: new Int8Array(MAX_TERMS), turn: new Int8Array(MAX_TERMS), match: terms(),
    c1c: terms(), c2c: terms(), c1f: terms(), c2f: terms(), d1c: terms(), d1f: terms(), d2f: terms(),
    phase: terms(), frequency: terms(), pitch: terms(), fade: terms(),
    weight: new Float64Array(2 * MAX_TERMS), leak: new Float64Array(2 * MAX_TERMS), nu: 0.25,
    frame: new Float64Array(9), start: -BEFORE, step: 0.25,
    modes: new Float64Array(MERGER_SAMPLES * SPHERE_MODES * 2)
  }
}

// Wigner's small d^l_{m'm}(beta) for l up to 5, by its sum (Wigner 1931; Sakurai's (3.8.33))
const FACTORIAL = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800]
export function smallD (l: number, mp: number, m: number, beta: number) {
  const c = Math.cos(beta / 2)
  const s = Math.sin(beta / 2)
  const root = Math.sqrt(FACTORIAL[l + m] * FACTORIAL[l - m] * FACTORIAL[l + mp] * FACTORIAL[l - mp])
  let sum = 0
  for (let k = Math.max(0, m - mp); k <= Math.min(l + m, l - mp); k++) {
    const sign = (k - m + mp) % 2 === 0 ? 1 : -1
    sum += sign * root / (FACTORIAL[l + m - k] * FACTORIAL[k] * FACTORIAL[l - k - mp] * FACTORIAL[k - m + mp]) *
      c ** (2 * l - 2 * k + m - mp) * s ** (2 * k - m + mp)
  }
  return sum
}

/** The spin -2 harmonic -2Y_lm at polar angle theta and azimuth 0 (Goldberg et al. 1967): sqrt((2l + 1) / 4 pi) d^l_{m,2}(theta). */
export const spin2Harmonic = (l: number, m: number, theta: number) => Math.sqrt((2 * l + 1) / (4 * Math.PI)) * smallD(l, m, 2, theta)
/** The scalar harmonic Y_lm at polar angle theta and azimuth 0, Condon and Shortley's phase: sqrt((2l + 1) / 4 pi) d^l_{m,0}(theta). */
export const scalarHarmonic = (l: number, m: number, theta: number) => Math.sqrt((2 * l + 1) / (4 * Math.PI)) * smallD(l, m, 0, theta)
/** c_l: a shape of the horizon sum (H_lm / c_l) Y_lm is the tensor whose transverse traceless part is the strain sum H_lm -2Y_lm. */
export const shapeShare = (l: number) => Math.sqrt(FACTORIAL[l + 2] / FACTORIAL[l - 2]) / (2 * l * (l - 1))

// The Euler angles (z, y, z) that carry modes from frame A to frame B, B's axes given in the scene with A's:
// modes_B(l, m') = sum_m e^{-i m' alpha} d^l_{m'm}(beta) e^{-i m gamma} modes_A(l, m), for the rows of b_ij
// = e^B_i . e^A_j (held by scripts/laws/merger.mjs, which reads a wave's stretch along a direction in either
// frame)
const euler = new Float64Array(3)
function eulerBetween (bx: Float64Array, by: Float64Array, bz: Float64Array, ax: Float64Array, ay: Float64Array, az: Float64Array) {
  const dot = (u: Float64Array, v: Float64Array) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
  const b20 = dot(bz, ax)
  const b21 = dot(bz, ay)
  const b22 = dot(bz, az)
  // sin(beta) from the two parts across z, which hold it where acos of b22 would lose it near the ends
  const across = Math.hypot(b20, b21)
  euler[1] = Math.atan2(across, b22)
  if (across > 1e-6) {
    euler[0] = Math.atan2(dot(by, az), dot(bx, az))
    euler[2] = Math.atan2(b21, -b20)
    return euler
  }
  // Within 1e-6 of z kept or reversed: the turn about z is alpha + gamma, or alpha - gamma, read from the
  // parts in the plane across z (each (1 +- cos beta) times its cosine and sine), gamma 0
  const b00 = dot(bx, ax)
  const b01 = dot(bx, ay)
  const b10 = dot(by, ax)
  const b11 = dot(by, ay)
  euler[0] = b22 > 0 ? Math.atan2(b10 - b01, b00 + b11) : Math.atan2(-(b10 + b01), -(b00 - b11))
  euler[2] = 0
  return euler
}

// Wigner's D^l_{m'm} for every l and m', m of the spherical modes, from the Euler angles: real then imaginary,
// at ((l^2 - 4) ... ) by wignerIndex
const WIGNER_SIZE = 25 + 49 + 81 + 121
const wignerIndex = (l: number, mp: number, m: number) => {
  let at = 0
  for (let k = LEAST_L; k < l; k++) at += (2 * k + 1) * (2 * k + 1)
  return at + (mp + l) * (2 * l + 1) + (m + l)
}

// smallD's sum for every l, m' and m of the spherical modes, in wignerIndex's order: each element's terms from
// DTERM_FIRST[e] to DTERM_FIRST[e + 1], each its coefficient as smallD works it out and the powers of cos(beta /
// 2) and sin(beta / 2) it takes, so that an element at a new beta is the same sum of the same numbers, a few
// products once the powers are laid (layPowers), where smallD worked out the factorials and both powers again
const DTERM_FIRST = new Int16Array(WIGNER_SIZE + 1)
const DTERMS: number[] = []
const DTERM_C: number[] = []
const DTERM_S: number[] = []
for (let l = LEAST_L, e = 0; l <= MOST_L; l++) {
  for (let mp = -l; mp <= l; mp++) {
    for (let m = -l; m <= l; m++, e++) {
      DTERM_FIRST[e] = DTERMS.length
      const root = Math.sqrt(FACTORIAL[l + m] * FACTORIAL[l - m] * FACTORIAL[l + mp] * FACTORIAL[l - mp])
      for (let k = Math.max(0, m - mp); k <= Math.min(l + m, l - mp); k++) {
        const sign = (k - m + mp) % 2 === 0 ? 1 : -1
        DTERMS.push(sign * root / (FACTORIAL[l + m - k] * FACTORIAL[k] * FACTORIAL[l - k - mp] * FACTORIAL[k - m + mp]))
        DTERM_C.push(2 * l - 2 * k + m - mp)
        DTERM_S.push(2 * k - m + mp)
      }
    }
  }
}
DTERM_FIRST[WIGNER_SIZE] = DTERMS.length
const DTERM = Float64Array.from(DTERMS)
const DTERM_COS = Int8Array.from(DTERM_C)
const DTERM_SIN = Int8Array.from(DTERM_S)
// The powers of cos(beta / 2) and sin(beta / 2) an element takes, 0 to 2 MOST_L, at the beta laid last
const cosPower = new Float64Array(2 * MOST_L + 1)
const sinPower = new Float64Array(2 * MOST_L + 1)
function layPowers (beta: number) {
  const c = Math.cos(beta / 2)
  const s = Math.sin(beta / 2)
  for (let n = 0; n <= 2 * MOST_L; n++) {
    cosPower[n] = c ** n
    sinPower[n] = s ** n
  }
}
// d^l_{m'm} of element `e` (wignerIndex) at the beta laid
function smallDAt (e: number) {
  let sum = 0
  for (let term = DTERM_FIRST[e]; term < DTERM_FIRST[e + 1]; term++) sum += DTERM[term] * cosPower[DTERM_COS[term]] * sinPower[DTERM_SIN[term]]
  return sum
}

function fillWigner (angles: Float64Array, out: Float64Array) {
  layPowers(angles[1])
  for (let l = LEAST_L, e = 0; l <= MOST_L; l++) {
    for (let mp = -l; mp <= l; mp++) {
      for (let m = -l; m <= l; m++, e++) {
        const d = smallDAt(e)
        const phase = -mp * angles[0] - m * angles[2]
        out[2 * e] = d * Math.cos(phase)
        out[2 * e + 1] = d * Math.sin(phase)
      }
    }
  }
  return out
}

// Scratch, laid once
const orbitX = new Float64Array(3)
const orbitY = new Float64Array(3)
const orbitZ = new Float64Array(3)
const spinX = new Float64Array(3)
const spinY = new Float64Array(3)
const spinZ = new Float64Array(3)
const wigner = new Float64Array(2 * WIGNER_SIZE)
const mu = new Float64Array(2)
const muSelf = new Float64Array(2)
const tone = { pitch: 0, fade: 0 }
// Each mode's start about the orbit at its t_match: its amplitude (with nu), rate, frequency and phase
const startAmp = new Float64Array(MERGER_MODES)
const startRate = new Float64Array(MERGER_MODES)
const startFrequency = new Float64Array(MERGER_MODES)
const startPhase = new Float64Array(MERGER_MODES)
// The leak of a spheroidal tone that turns as -m about the spin, against the one that turns as m: about a spin
// against L the model's (l + 1, m) mode about L holds its leak as the (l + 1, -m) mode about the spin, which
// Wigner's rotation by half a turn gives with the sign of (-1)^(l + 1 + l)
const COUNTER = -1
// A term's start about the spin as a complex value and its rate (re, im, rate re, rate im), and read back as its
// amplitude, rate, frequency and phase
const start = new Float64Array(4)
const termStart = { amp: 0, rate: 0, frequency: 0, phase: 0 }

function setUnit (out: Float64Array, x: number, y: number, z: number) {
  const length = Math.hypot(x, y, z)
  out[0] = x / length
  out[1] = y / length
  out[2] = z / length
}

// Adds mode `source`'s start about the orbit times the complex (cRe, cIm) to the term's start: h = A e^{i phi},
// dh / dt = (dA / dt + i A omega) e^{i phi}
function addStart (source: number, cRe: number, cIm: number) {
  const amp = startAmp[source]
  const rate = startRate[source]
  const omega = startFrequency[source]
  const cos = Math.cos(startPhase[source])
  const sin = Math.sin(startPhase[source])
  const hRe = amp * cos
  const hIm = amp * sin
  const dRe = rate * cos - amp * omega * sin
  const dIm = rate * sin + amp * omega * cos
  start[0] += cRe * hRe - cIm * hIm
  start[1] += cRe * hIm + cIm * hRe
  start[2] += cRe * dRe - cIm * dIm
  start[3] += cRe * dIm + cIm * dRe
}

// The term's start read back from its value and rate: the amplitude, the rate of the amplitude, the phase and the
// rate of the phase, Re(conj(h) dh / dt) / A and Im(conj(h) dh / dt) / A^2, each through h / A, which holds where
// Wigner's D leaves a part some 1e-160 of its mode; a term that starts at nothing keeps its mode's frequency
function readStart (source: number) {
  const amp = Math.hypot(start[0], start[1])
  termStart.amp = amp
  termStart.phase = Math.atan2(start[1], start[0])
  if (amp > 0) {
    const re = start[0] / amp
    const im = start[1] / amp
    termStart.rate = re * start[2] + im * start[3]
    termStart.frequency = re * (start[3] / amp) - im * (start[2] / amp)
  } else {
    termStart.rate = 0
    termStart.frequency = startFrequency[source]
  }
}

// The leak of the spheroidal (l, m) tone into the spherical harmonic of l + 1, conj(mu_{m, l+1, l}) / conj(mu_{m l
// l}), into `out` (complex)
function leakOf (m: number, l: number, spin: number, out: Float64Array) {
  mixing(m, l + 1, l, spin, mu)
  mixing(m, l, l, spin, muSelf)
  const size = muSelf[0] * muSelf[0] + muSelf[1] * muSelf[1]
  out[0] = (mu[0] * muSelf[0] + mu[1] * muSelf[1]) / size
  out[1] = (mu[0] * muSelf[1] - mu[1] * muSelf[0]) / size
  return out
}
const leak = new Float64Array(2)

/**
 * Builds the merger's terms and samples its strain about the remnant's spin: `fits` for the binary
 * (fitMerger), the remnant's `mass` in the binary's, which its tones are as slow as, and its `spin` (a / M)
 * along the unit axis `k`, the orbit's angular momentum along the
 * unit axis `l`, and `u`, the unit direction from the lighter hole to the heavier at the peak, at right angles
 * to l. Run once a merger, and again only when what it is built from moves.
 */
export function buildMergerRing (
  ring: MergerRing, fits: MergerFits, mass: number, spin: number, kx: number, ky: number, kz: number,
  lx: number, ly: number, lz: number, ux: number, uy: number, uz: number
) {
  ring.version++
  // A spin below 0 along k is its size along -k
  const sense = spin < 0 ? -1 : 1
  const size = Math.abs(spin)
  const nu = fits.nu
  ring.nu = nu
  // The orbit's frame (x from the lighter to the heavier, z along L) and the spin's (z along it, x the
  // orbit's x as near as it stands across the spin)
  setUnit(orbitZ, lx, ly, lz)
  setUnit(orbitX, ux, uy, uz)
  orbitY[0] = orbitZ[1] * orbitX[2] - orbitZ[2] * orbitX[1]
  orbitY[1] = orbitZ[2] * orbitX[0] - orbitZ[0] * orbitX[2]
  orbitY[2] = orbitZ[0] * orbitX[1] - orbitZ[1] * orbitX[0]
  setUnit(spinZ, sense * kx, sense * ky, sense * kz)
  const along = orbitX[0] * spinZ[0] + orbitX[1] * spinZ[1] + orbitX[2] * spinZ[2]
  let acrossX = orbitX[0] - along * spinZ[0]
  let acrossY = orbitX[1] - along * spinZ[1]
  let acrossZ = orbitX[2] - along * spinZ[2]
  if (Math.hypot(acrossX, acrossY, acrossZ) < 1e-6) {
    // The spin along the line they met on: the orbit's y across it instead
    acrossX = orbitY[0]
    acrossY = orbitY[1]
    acrossZ = orbitY[2]
  }
  setUnit(spinX, acrossX, acrossY, acrossZ)
  spinY[0] = spinZ[1] * spinX[2] - spinZ[2] * spinX[1]
  spinY[1] = spinZ[2] * spinX[0] - spinZ[0] * spinX[2]
  spinY[2] = spinZ[0] * spinX[1] - spinZ[1] * spinX[0]
  ring.frame.set(spinX, 0)
  ring.frame.set(spinY, 3)
  ring.frame.set(spinZ, 6)
  fillWigner(eulerBetween(spinX, spinY, spinZ, orbitX, orbitY, orbitZ), wigner)

  // Each mode's start about the orbit at its t_match (merger_fits.ts)
  for (let mode = 0; mode < MERGER_MODES; mode++) {
    startAmp[mode] = nu * fits.amplitude[mode]
    startRate[mode] = nu * fits.slope[mode]
    startFrequency[mode] = fits.frequency[mode]
    startPhase[mode] = fits.phase[mode]
  }

  // The scale that holds (2,2) at the peak to the unit oval, and the scene's sign of the strain
  const scale = -UNIT_OVAL / (nu * fits.amplitude[MODE_22])
  let count = 0
  let after = LEAST_AFTER
  for (let source = 0; source < MERGER_MODES; source++) {
    const l = MERGER_L[source]
    const m = MERGER_M[source]
    const c2f = fits.c2f[source]
    const d1f = fits.d1f[source]
    const d2f = fits.d2f[source]
    // The spheroidal (3,2) and (4,3) tones' own share of their harmonic, conj(mu_{m l l}), and the mode (m, m)
    // whose tone leaks into theirs; the (2,2) and (3,3) tones' leak into l + 1
    const mixed = source === MIXED_32 || source === MIXED_43
    const partner = source === MIXED_32 ? MODE_22 : MODE_33
    let ownRe = 1
    let ownIm = 0
    if (mixed) {
      mixing(m, l, l, size, mu)
      ownRe = mu[0]
      ownIm = -mu[1]
    }
    const leaks = source === MODE_22 || source === MODE_33
    for (let mp = -l; mp <= l; mp++) {
      // The parts that turn as m or -m about the spin are spheroidal tones, as the model takes them about a spin
      // along L or against it, Berti and Klein's mixing at the spin's size; the leak of a part turning as -m
      // runs into l + 1 the other way round (COUNTER)
      const spheroidal = mp === m || mp === -m
      const leakSense = mp === m ? 1 : COUNTER
      // The term's start about the spin: Wigner's D^l_{m'm} of the mode's start; for the part of (3,2) or (4,3)
      // that turns as m or -m, the spheroidal tone's, (D^l_{m'm} h_lm - leak D^m_{m'm} h_mm) / conj(mu_{m l l}),
      // the leak of (m, m)'s part that turns as m' taken out (eqs. 62-64, about the spin)
      const at = 2 * wignerIndex(l, mp, m)
      const split = mixed && spheroidal
      start.fill(0)
      if (split) {
        const share = ownRe * ownRe + ownIm * ownIm
        const invRe = ownRe / share
        const invIm = -ownIm / share
        addStart(source, wigner[at] * invRe - wigner[at + 1] * invIm, wigner[at] * invIm + wigner[at + 1] * invRe)
        leakOf(m, m, size, leak)
        const pair = 2 * wignerIndex(m, mp, m)
        const lRe = leakSense * (leak[0] * wigner[pair] - leak[1] * wigner[pair + 1])
        const lIm = leakSense * (leak[0] * wigner[pair + 1] + leak[1] * wigner[pair])
        addStart(partner, -(lRe * invRe - lIm * invIm), -(lRe * invIm + lIm * invRe))
      } else {
        addStart(source, wigner[at], wigner[at + 1])
      }
      readStart(source)
      const amp = termStart.amp
      const rate = termStart.rate
      kerrTone(size, l, mp, tone)
      const pitch = tone.pitch / mass
      const fade = tone.fade / mass
      // (2,2) is held to peak at t_match (pyseobnr's compute_MR_mode_free): sigma_R = -fade
      let c1f = fits.c1f[source]
      if (source === MODE_22 && -fade > 2 * c1f * Math.tanh(c2f)) c1f = -fade / (2 * Math.tanh(c2f))
      const lift = (rate + fade * amp) / (c1f * nu)
      ring.source[count] = source
      ring.turn[count] = mp
      ring.match[count] = source === MODE_55 ? -EARLY_55 : 0
      ring.c1c[count] = lift * Math.cosh(c2f) ** 2
      ring.c2c[count] = amp / nu - lift * Math.cosh(c2f) * Math.sinh(c2f)
      ring.c1f[count] = c1f
      ring.c2f[count] = c2f
      ring.d1c[count] = (termStart.frequency + pitch) * (1 + d2f) / (d1f * d2f)
      ring.d1f[count] = d1f
      ring.d2f[count] = d2f
      ring.phase[count] = termStart.phase
      ring.frequency[count] = termStart.frequency
      ring.pitch[count] = pitch
      ring.fade[count] = fade
      // -K, times the spheroidal tone's own share of its harmonic, and its leak into l + 1 where it turns as m or
      // -m
      ring.weight[2 * count] = split ? scale * ownRe : scale
      ring.weight[2 * count + 1] = split ? scale * ownIm : 0
      const leaking = leaks && spheroidal
      if (leaking) leakOf(m, l, size, leak)
      ring.leak[2 * count] = leaking ? leakSense * scale * leak[0] : 0
      ring.leak[2 * count + 1] = leaking ? leakSense * scale * leak[1] : 0
      // How long it takes to fall below the table's last share, from its late amplitude
      const late = nu * Math.abs(ring.c1c[count] + ring.c2c[count]) *
        (Math.hypot(ring.weight[2 * count], ring.weight[2 * count + 1]) + Math.hypot(ring.leak[2 * count], ring.leak[2 * count + 1]))
      if (late > LAST_SHARE && fade > 0) after = Math.max(after, ring.match[count] + Math.log(late / LAST_SHARE) / fade)
      count++
    }
  }
  ring.count = count
  ring.start = -BEFORE
  ring.step = (Math.min(after, MOST_AFTER) + BEFORE) / (MERGER_SAMPLES - 1)
  sampleModes(ring)
  return ring
}

/**
 * Term `term`'s strain at `t` M from the peak (before the term's t_match, its value there turned back at its
 * frequency there, as strong), into `out` (complex) without its weight: nu A e^{i phi} e^{-i sigma (t - t_match)}.
 */
const value = new Float64Array(2)
function termAt (ring: MergerRing, term: number, t: number, out: Float64Array) {
  const since = t - ring.match[term]
  let size: number
  let angle: number
  if (since >= 0) {
    const shape = ring.c1c[term] * Math.tanh(ring.c1f[term] * since + ring.c2f[term]) + ring.c2c[term]
    const d2f = ring.d2f[term]
    const bend = Math.log((1 + d2f * Math.exp(-ring.d1f[term] * since)) / (1 + d2f))
    size = ring.nu * shape * Math.exp(-ring.fade[term] * since)
    angle = ring.phase[term] - ring.d1c[term] * bend - ring.pitch[term] * since
  } else {
    size = ring.nu * (ring.c1c[term] * Math.tanh(ring.c2f[term]) + ring.c2c[term])
    angle = ring.phase[term] + ring.frequency[term] * since
  }
  out[0] = size * Math.cos(angle)
  out[1] = size * Math.sin(angle)
  return out
}

// Adds term `term`'s value (complex, without weight) to the spherical modes at `at` of `modes`, in its own l
// and its leak, each with its mirror: h_{l', -m'} += (-1)^(l' + m + m') conj(h_{l' m'}). `electric` keeps
// only the parts that are shapes (l' + m even), each divided by c_l'
function addTerm (ring: MergerRing, term: number, re: number, im: number, modes: Float64Array, at: number, electric: boolean) {
  const source = ring.source[term]
  const l = MERGER_L[source]
  const m = MERGER_M[source]
  const mp = ring.turn[term]
  for (let piece = 0; piece < 2; piece++) {
    const lp = l + piece
    const weights = piece === 0 ? ring.weight : ring.leak
    const wRe = weights[2 * term]
    const wIm = weights[2 * term + 1]
    if (wRe === 0 && wIm === 0) continue
    if (electric && (lp + m) % 2 !== 0) continue
    const share = electric ? 1 / shapeShare(lp) : 1
    const hRe = share * (wRe * re - wIm * im)
    const hIm = share * (wRe * im + wIm * re)
    const own = at + 2 * sphereIndex(lp, mp)
    modes[own] += hRe
    modes[own + 1] += hIm
    const sign = (lp + m + mp) % 2 === 0 ? 1 : -1
    const mirror = at + 2 * sphereIndex(lp, -mp)
    modes[mirror] += sign * hRe
    modes[mirror + 1] -= sign * hIm
  }
}

// The strain's spherical modes about the spin at every sample of the table
function sampleModes (ring: MergerRing) {
  const modes = ring.modes
  modes.fill(0)
  for (let sample = 0; sample < MERGER_SAMPLES; sample++) {
    const t = ring.start + sample * ring.step
    const at = sample * SPHERE_MODES * 2
    for (let term = 0; term < ring.count; term++) {
      termAt(ring, term, t, value)
      addTerm(ring, term, value[0], value[1], modes, at, false)
    }
  }
}

/**
 * The strain's spherical modes about the spin at `t` M from the peak, into `out` (SPHERE_MODES complex):
 * every part, or with `electric` only the shapes, each over c_l (the horizon's shape, sum S_lm Y_lm).
 */
export function mergerModes (ring: MergerRing, t: number, electric: boolean, out: Float64Array) {
  out.fill(0)
  for (let term = 0; term < ring.count; term++) {
    termAt(ring, term, t, value)
    addTerm(ring, term, value[0], value[1], out, 0, electric)
  }
  return out
}

// A plane's weights: for each harmonic m'' of the angle around it (-5 to 5) and each mode (l, m') about the
// spin, 2 -2Y_{l m''}(pi / 2, 0) D^l_{m'' m'} (or Y_{l m''}(pi / 2, 0) D^l_{m'' m'} for a shape), in
// wignerIndex's order (l, m'', m'), and which mode and harmonic each is. The wave's and the shape's are kept
// apart, each with the plane and the ring it was laid for, and laid again only when one of those moves: the
// shape's plane is the picture's and the wave's the sheet's, which stands while the camera moves
const PLANE_TERMS = WIGNER_SIZE
const planeMode = new Int16Array(PLANE_TERMS)
const planeHarmonic = new Int8Array(PLANE_TERMS)
// Each entry's harmonic of the angle at a right angle, by its l and m'' (sphereIndex)
const planeRead = new Int16Array(PLANE_TERMS)
// The harmonics of the plane's angle at a right angle to its facing, 2 -2Y_{l m''}(pi / 2, 0) for the wave and
// Y_{l m''}(pi / 2, 0) for a shape, a number each (sphereIndex)
const EQUATOR_WAVE = new Float64Array(SPHERE_MODES)
const EQUATOR_SHAPE = new Float64Array(SPHERE_MODES)
for (let l = LEAST_L, count = 0; l <= MOST_L; l++) {
  for (let mpp = -l; mpp <= l; mpp++) {
    EQUATOR_WAVE[sphereIndex(l, mpp)] = 2 * spin2Harmonic(l, mpp, Math.PI / 2)
    EQUATOR_SHAPE[sphereIndex(l, mpp)] = scalarHarmonic(l, mpp, Math.PI / 2)
    for (let mp = -l; mp <= l; mp++, count++) {
      planeMode[count] = sphereIndex(l, mp)
      planeHarmonic[count] = mpp
      planeRead[count] = sphereIndex(l, mpp)
    }
  }
}
interface PlaneWeights {
  weight: Float64Array
  // The plane's two directions it was laid for, and the ring and its version
  laid: Float64Array
  ring: MergerRing | null
  version: number
}
const planeWeights = (): PlaneWeights => ({ weight: new Float64Array(2 * PLANE_TERMS), laid: new Float64Array(6).fill(NaN), ring: null, version: -1 })
const wavePlane = planeWeights()
const shapePlane = planeWeights()
const planeX = new Float64Array(3)
const planeY = new Float64Array(3)
const planeZ = new Float64Array(3)
const planeWigner = new Float64Array(2 * WIGNER_SIZE)
const harmonics = new Float64Array(22)
const frameAxis = (ring: MergerRing, axis: number, out: Float64Array) => {
  out[0] = ring.frame[3 * axis]
  out[1] = ring.frame[3 * axis + 1]
  out[2] = ring.frame[3 * axis + 2]
  return out
}
const scratchX = new Float64Array(3)
const scratchY = new Float64Array(3)
const scratchZ = new Float64Array(3)

function layPlane (ring: MergerRing, ax: number, ay: number, az: number, bx: number, by: number, bz: number, shape: boolean) {
  const plane = shape ? shapePlane : wavePlane
  const laid = plane.laid
  if (
    plane.ring === ring && plane.version === ring.version &&
    laid[0] === ax && laid[1] === ay && laid[2] === az && laid[3] === bx && laid[4] === by && laid[5] === bz
  ) return plane.weight
  plane.ring = ring
  plane.version = ring.version
  laid[0] = ax
  laid[1] = ay
  laid[2] = az
  laid[3] = bx
  laid[4] = by
  laid[5] = bz
  planeX[0] = ax
  planeX[1] = ay
  planeX[2] = az
  planeY[0] = bx
  planeY[1] = by
  planeY[2] = bz
  planeZ[0] = ay * bz - az * by
  planeZ[1] = az * bx - ax * bz
  planeZ[2] = ax * by - ay * bx
  fillWigner(eulerBetween(planeX, planeY, planeZ, frameAxis(ring, 0, scratchX), frameAxis(ring, 1, scratchY), frameAxis(ring, 2, scratchZ)), planeWigner)
  const reads = shape ? EQUATOR_SHAPE : EQUATOR_WAVE
  const weight = plane.weight
  for (let entry = 0; entry < PLANE_TERMS; entry++) {
    const read = reads[planeRead[entry]]
    weight[2 * entry] = read * planeWigner[2 * entry]
    weight[2 * entry + 1] = read * planeWigner[2 * entry + 1]
  }
  return weight
}

// The harmonics of the plane's angle from the modes at `at` of `modes`, folded to real form: the value at
// angle psi is h0 + sum_k Re(h_k e^{i k psi}), h0 then h1 to h5 (real, imaginary) into `out` from `offset`
function foldPlane (weight: Float64Array, modes: Float64Array, at: number, out: Float32Array | Float64Array, offset: number) {
  harmonics.fill(0)
  for (let entry = 0; entry < PLANE_TERMS; entry++) {
    const mode = at + 2 * planeMode[entry]
    const re = modes[mode]
    const im = modes[mode + 1]
    const wRe = weight[2 * entry]
    const wIm = weight[2 * entry + 1]
    const k = 2 * (planeHarmonic[entry] + 5)
    harmonics[k] += wRe * re - wIm * im
    harmonics[k + 1] += wRe * im + wIm * re
  }
  // h0 = Re C0; h_k = C_k + conj(C_-k)
  out[offset] = harmonics[10]
  for (let k = 1; k <= 5; k++) {
    out[offset + 2 * k - 1] = harmonics[2 * (5 + k)] + harmonics[2 * (5 - k)]
    out[offset + 2 * k] = harmonics[2 * (5 + k) + 1] - harmonics[2 * (5 - k) + 1]
  }
}

// One sample's eleven harmonics, as the table's three texels hold them
const sampleHarmonics = new Float64Array(11)

/**
 * The slide the merger's wave makes across a plane through the hole, with the unit directions `a` and `b` (a
 * to b the way the angle runs), as eleven harmonics of the angle at each sample of the table, into three rows
 * of `table` (MERGER_SAMPLES texels of four floats a row) from `row`: at a point in the direction n = cos(psi)
 * a + sin(psi) b, -2 times the strain's stretch along t = -sin(psi) a + cos(psi) b, the plane's own direction
 * across n. The samples from `first` to `last` alone, the whole table by default: each sample is some 0.96 us
 * of the main thread, where its plane moves with a camera that moves.
 */
export function planeRows (
  ring: MergerRing, ax: number, ay: number, az: number, bx: number, by: number, bz: number, table: Float32Array, row: number,
  first = 0, last = MERGER_SAMPLES - 1
) {
  const weight = layPlane(ring, ax, ay, az, bx, by, bz, false)
  const rowFloats = MERGER_SAMPLES * 4
  for (let sample = Math.max(first, 0); sample <= Math.min(last, MERGER_SAMPLES - 1); sample++) {
    foldPlane(weight, ring.modes, sample * SPHERE_MODES * 2, sampleHarmonics, 0)
    for (let part = 0; part < 12; part++) {
      table[(row + (part >> 2)) * rowFloats + sample * 4 + (part & 3)] = part < 11 ? sampleHarmonics[part] : 0
    }
  }
}

// The shape's modes at a time, laid once, and the ring, its version and the time they were worked out for: a
// frame asks for them at one moment three times (the horizon's outline and the ring's light along two
// directions), and works them out once
const shapeModes = new Float64Array(SPHERE_MODES * 2)
let shapeRing: MergerRing | null = null
let shapeVersion = -1
let shapeTime = NaN
function shapeModesAt (ring: MergerRing, t: number) {
  if (ring === shapeRing && ring.version === shapeVersion && t === shapeTime) return shapeModes
  shapeRing = ring
  shapeVersion = ring.version
  shapeTime = t
  return mergerModes(ring, t, true, shapeModes)
}
// sqrt((2 l + 1) / 4 pi), the scalar harmonic's own share, by l
const HARMONIC_SHARE = Float64Array.from({ length: MOST_L + 1 }, (_, l) => Math.sqrt((2 * l + 1) / (4 * Math.PI)))

/**
 * The horizon's shape `t` M from the peak around the plane with the unit directions `a` and `b`, as the share
 * of its radius at the angle psi: h0 + sum_k Re(h_k e^{i k psi}), the eleven numbers into `out` from
 * `offset`, times `scale`.
 */
export function mergerShape (
  ring: MergerRing, t: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number,
  scale: number, out: Float64Array | Float32Array, offset: number
) {
  const modes = shapeModesAt(ring, t)
  foldPlane(layPlane(ring, ax, ay, az, bx, by, bz, true), modes, 0, sampleHarmonics, 0)
  for (let part = 0; part < 11; part++) out[offset + part] = scale * sampleHarmonics[part]
  return out
}

/** The horizon's shape `t` M from the peak in the unit direction n, as a share of its radius. */
export function mergerShapeAlong (ring: MergerRing, t: number, nx: number, ny: number, nz: number) {
  const modes = shapeModesAt(ring, t)
  const x = nx * ring.frame[0] + ny * ring.frame[1] + nz * ring.frame[2]
  const y = nx * ring.frame[3] + ny * ring.frame[4] + nz * ring.frame[5]
  const z = nx * ring.frame[6] + ny * ring.frame[7] + nz * ring.frame[8]
  const theta = Math.acos(Math.min(Math.max(z, -1), 1))
  const phi = Math.atan2(y, x)
  // Y_lm(theta, 0) = sqrt((2 l + 1) / 4 pi) d^l_{m0}(theta), as scalarHarmonic works it out
  layPowers(theta)
  let sum = 0
  for (let l = LEAST_L; l <= MOST_L; l++) {
    for (let m = -l; m <= l; m++) {
      const harmonic = HARMONIC_SHARE[l] * smallDAt(wignerIndex(l, m, 0))
      const at = 2 * sphereIndex(l, m)
      sum += harmonic * (modes[at] * Math.cos(m * phi) - modes[at + 1] * Math.sin(m * phi))
    }
  }
  return sum
}

/** The table's last sample, in M from the peak. */
export const mergerEnd = (ring: MergerRing) => ring.start + (MERGER_SAMPLES - 1) * ring.step

/**
 * The value of the table's harmonics `x` samples in (fractional) along the unit direction (nx, ny) of the
 * plane, from the four samples about it by Catmull-Rom's cubic: the twin of mergerWave's sum in GLSL, which the
 * mirror row mergerSum holds to it. `samples` holds the four samples' eleven harmonics in turn (44 numbers).
 */
export function mergerSum (samples: Float64Array | Float32Array | number[], fraction: number, nx: number, ny: number) {
  const f = fraction
  const w0 = ((-0.5 * f + 1) * f - 0.5) * f
  const w1 = (1.5 * f - 2.5) * f * f + 1
  const w2 = ((-1.5 * f + 2) * f + 0.5) * f
  const w3 = (0.5 * f - 0.5) * f * f
  const at = (part: number) => w0 * samples[part] + w1 * samples[11 + part] + w2 * samples[22 + part] + w3 * samples[33 + part]
  let sum = at(0)
  let zRe = 1
  let zIm = 0
  for (let k = 1; k <= 5; k++) {
    const re = zRe * nx - zIm * ny
    zIm = zRe * ny + zIm * nx
    zRe = re
    sum += at(2 * k - 1) * zRe - at(2 * k) * zIm
  }
  return sum
}

// The table in GLSL ES 1.00, for the sheet: u_mergerTable, RGBA32F, a texel a sample, in three rows of the
// texture's MERGER_TEXTURE_ROWS; read at texel centres (NEAREST) and joined by Catmull-Rom's cubic. The sheet's program reads it as GLSL ES 1.00, the field's step, the flows, Sheet Marks and the photons as 3.00 (SHEET_GLSL);
// it is read as floats a card keeps whole, highp, whatever a vertex shader's samplers default to
export const MERGER_GLSL = `  uniform highp sampler2D u_mergerTable;

  // One texel of the merger's table: sample s of row r
  vec4 mergerTexel (float s, float r) {
    vec2 at = vec2((s + 0.5) / ${MERGER_SAMPLES.toFixed(1)}, (r + 0.5) / ${MERGER_TEXTURE_ROWS.toFixed(1)});
#if __VERSION__ >= 300
    return texture(u_mergerTable, at);
#else
    return texture2D(u_mergerTable, at);
#endif
  }

  // The eleven harmonics of four samples joined at the fraction f by Catmull-Rom's cubic, read along the unit
  // direction n: h0 + sum_k Re(h_k (n.x + i n.y)^k), the texels a, b and c each sample's three in turn
  // (mergerSum in merger_ring.ts, which the mirror row mergerSum holds to it)
  float mergerSum (vec4 a0, vec4 b0, vec4 c0, vec4 a1, vec4 b1, vec4 c1, vec4 a2, vec4 b2, vec4 c2, vec4 a3, vec4 b3, vec4 c3, float f, vec2 n) {
    float w0 = ((-0.5 * f + 1.0) * f - 0.5) * f;
    float w1 = (1.5 * f - 2.5) * f * f + 1.0;
    float w2 = ((-1.5 * f + 2.0) * f + 0.5) * f;
    float w3 = (0.5 * f - 0.5) * f * f;
    vec4 a = w0 * a0 + w1 * a1 + w2 * a2 + w3 * a3;
    vec4 b = w0 * b0 + w1 * b1 + w2 * b2 + w3 * b3;
    vec4 c = w0 * c0 + w1 * c1 + w2 * c2 + w3 * c3;
    vec2 z1 = n;
    vec2 z2 = vec2(z1.x * n.x - z1.y * n.y, z1.x * n.y + z1.y * n.x);
    vec2 z3 = vec2(z2.x * n.x - z2.y * n.y, z2.x * n.y + z2.y * n.x);
    vec2 z4 = vec2(z3.x * n.x - z3.y * n.y, z3.x * n.y + z3.y * n.x);
    vec2 z5 = vec2(z4.x * n.x - z4.y * n.y, z4.x * n.y + z4.y * n.x);
    return a.x + a.y * z1.x - a.z * z1.y + a.w * z2.x - b.x * z2.y + b.y * z3.x - b.z * z3.y
      + b.w * z4.x - c.x * z4.y + c.y * z5.x - c.z * z5.y;
  }

  // The merger's wave at x samples into its table (from its first, by its step) in the rows from r, along
  // the unit direction n: 0 outside the table, where the merger's wave is yet to come or has faded
  float mergerWave (float x, vec2 n, float r) {
    if (x < 1.0 || x > ${(MERGER_SAMPLES - 2).toFixed(1)}) return 0.0;
    float s = floor(x);
    return mergerSum(
      mergerTexel(s - 1.0, r), mergerTexel(s - 1.0, r + 1.0), mergerTexel(s - 1.0, r + 2.0),
      mergerTexel(s, r), mergerTexel(s, r + 1.0), mergerTexel(s, r + 2.0),
      mergerTexel(s + 1.0, r), mergerTexel(s + 1.0, r + 1.0), mergerTexel(s + 1.0, r + 2.0),
      mergerTexel(s + 2.0, r), mergerTexel(s + 2.0, r + 1.0), mergerTexel(s + 2.0, r + 2.0),
      x - s, n);
  }`

// The strain of (2,2) at the peak of two equal holes without spin, which the oval a pair draws out is measured
// against (Merger Oval)
const EQUAL_PEAK = peakStrain(1, 0, 0)

// The ringing as a frame lays it (ringMerger), which advance (scene.ts) hands on by name
export interface Ringings {
  sinceRing: number
  sinceMerger: number
  mergerUnit: number
  ringing: number
  mergerMost: number
}

// The scene's parts the ringing of the hole a pair leaves is laid in: how often its ring was built, its timing,
// the fits and the ring built from them, what it was last built from (mergerFrom) and is asked of now, the
// pair's oval and its reading, the pair, its plane and the world's light
export interface MergerParts {
  own: { mergerBuilt: number }
  mergerRing: RingdownTiming
  mergerFits: MergerFits
  merged: MergerRing
  mergerAsked: Float64Array
  mergerFrom: Float64Array
  pairOval: Float64Array
  ringRead: Float64Array
  pair: Pair
  world: World
  pairPlane: Float64Array
}

/**
 * Lays the ringing of a frame into `out`: the struck hole's clock, and the ringing of the hole a pair leaves,
 * its timing, its ring built from the merger's fits when what it is built from moves, and the oval the pair
 * draws out before; the two holes as stepTwoHoles (companion.ts) left them. Allocates nothing.
 */
export function ringMerger (
  parts: MergerParts, mergerPhases: MergerPhases | null, state: SimulationSettings, shortSide: number, twoHoles: TwoHoles,
  out: Ringings
) {
  const { own, mergerRing, mergerFits, merged, mergerAsked, mergerFrom, pairOval, ringRead, pair, world, pairPlane } = parts
  const { shadowShare, pairRatio, pairTurn, chi1, chi2, shadowRadius } = twoHoles
  // A hole that was struck rings by the Ringdown Clock: its tones follow its spin, so the struck hole's
  // ringing is worked out once the spin is known, with the plane it rings in
  const sinceRing = state.ringing
  // Two black holes becoming one are another matter. As their shadows overlap the main one is drawn out
  // along the line between them, the most as they become one: Merger Oval times a hole struck alone, as far
  // as the pair's wave at its peak is strong against two equal holes' without spin (peakStrain). What they
  // leave rings as SEOBNRv5HM's merger-ringdown (merger_ring.ts): each of its seven modes about the orbit's
  // axis from the numbers numerical relativity fixes at the peak (merger_fits.ts), carried about the spin it
  // leaves and ending in its own tones, as a real hole of its size and spin does, at the speed of light the
  // pair's own orbit is counted in, so the last turns of the pair, the merger and the ringing are one
  // motion. It starts drawn out along the line the two met on, as the pair drew it, the higher modes on it
  // It rings by the clock that runs from the merger (stepPair): the Merger Clock while it runs, the pair's
  // own from the moment its waves spent the gap otherwise
  const sinceMerger = pair.since
  const pairRate = Math.max(Math.abs(state.companionSpeed), 0.01)
  const reach = Math.max(shadowRadius, 4)
  mergerRing.frequency = RINGDOWN_PHYSICAL_FREQUENCY * pair.ringPitch * pairRate * world.light / reach
  mergerRing.decay = RINGDOWN_PHYSICAL_DECAY * pair.ringLength * reach / (pairRate * world.light)
  // Seconds of the scene an M of the pair takes, M the two holes' whole mass, the unit the model's fits are
  // in: a hole of it would have a shadow 2 SHADOW_RADII M across, the one drawn after the merger being
  // `pair.remnant` of that, at the world's light, Orbit Speed its multiple
  const mergerUnit = 1 / (holeTime(world, Math.max(shadowShare * shortSide * (1 + pair.companion), 4)) * pairRate)
  // The oval in the scene, and how far it is drawn out along the line the two stand on, which the ring's
  // light flickers with: as they close, the line between them; once they are one, the line they met on,
  // and the merger's own shape, Merger Oval times its share of the radius (`mergerMost`)
  let ringing = 0
  let mergerMost = 0
  pairOval.fill(0)
  if (pair.companion > 0) {
    const ratio = pairRatio
    const mainHeavier = state.companionSize <= 1
    const axisX = pairTurn * pairPlane[6]
    const axisY = pairTurn * pairPlane[7]
    const axisZ = pairTurn * pairPlane[8]
    const most = state.ringdownAmplitude * state.companionOval * peakStrain(ratio, chi1, chi2) / EQUAL_PEAK
    const along = sinceMerger >= 0 ? pair.mergedPhase : pair.phase
    const cos = Math.cos(along)
    const sin = Math.sin(along)
    // The line in the scene, from the main hole to the second, and the direction across it in the pair's plane
    const lineX = cos * pairPlane[0] + sin * pairPlane[3]
    const lineY = cos * pairPlane[1] + sin * pairPlane[4]
    const lineZ = cos * pairPlane[2] + sin * pairPlane[5]
    const acrossX = cos * pairPlane[3] - sin * pairPlane[0]
    const acrossY = cos * pairPlane[4] - sin * pairPlane[1]
    const acrossZ = cos * pairPlane[5] - sin * pairPlane[2]
    if (sinceMerger >= 0) {
      // The hole they leave, built once they are one and again only when what it is built from moves: the
      // pair, the mass and the spin it leaves, the orbit's axis, the line from the lighter hole to the heavier,
      // and whether the merger's phases have come
      const sense = mainHeavier ? -1 : 1
      mergerAsked[0] = ratio
      mergerAsked[1] = chi1
      mergerAsked[2] = chi2
      mergerAsked[3] = pair.spin
      mergerAsked[4] = pair.spinX
      mergerAsked[5] = pair.spinY
      mergerAsked[6] = pair.spinZ
      mergerAsked[7] = axisX
      mergerAsked[8] = axisY
      mergerAsked[9] = axisZ
      mergerAsked[10] = sense * lineX
      mergerAsked[11] = sense * lineY
      mergerAsked[12] = sense * lineZ
      mergerAsked[13] = pair.remnant
      mergerAsked[14] = mergerPhases ? 1 : 0
      let moved = own.mergerBuilt === 0
      for (let part = 0; part < mergerAsked.length; part++) {
        if (mergerAsked[part] !== mergerFrom[part]) moved = true
        mergerFrom[part] = mergerAsked[part]
      }
      if (moved) {
        fitMerger(ratio, chi1, chi2, mergerFits, mergerPhases)
        buildMergerRing(
          merged, mergerFits, pair.remnant, pair.spin, pair.spinX, pair.spinY, pair.spinZ, axisX, axisY, axisZ,
          sense * lineX, sense * lineY, sense * lineZ
        )
        own.mergerBuilt++
      }
      mergerMost = most
      const since = sinceMerger / mergerUnit
      ringing = 0.5 * most * (mergerShapeAlong(merged, since, lineX, lineY, lineZ) - mergerShapeAlong(merged, since, acrossX, acrossY, acrossZ))
    } else {
      // Drawn out along the line: uu - ww times its share of the radius
      const drawnOut = most * pair.merged
      pairOval[0] = drawnOut * (lineX * lineX - acrossX * acrossX)
      pairOval[1] = drawnOut * (lineX * lineY - acrossX * acrossY)
      pairOval[2] = drawnOut * (lineX * lineZ - acrossX * acrossZ)
      pairOval[3] = drawnOut * (lineY * lineY - acrossY * acrossY)
      pairOval[4] = drawnOut * (lineY * lineZ - acrossY * acrossZ)
      pairOval[5] = drawnOut * (lineZ * lineZ - acrossZ * acrossZ)
      shapeForm(pairOval, lineX, lineY, lineZ, acrossX, acrossY, acrossZ, ringRead, 0)
      ringing = 0.5 * (ringRead[0] - ringRead[2])
    }
  }
  out.sinceRing = sinceRing
  out.sinceMerger = sinceMerger
  out.mergerUnit = mergerUnit
  out.ringing = ringing
  out.mergerMost = mergerMost
  return out
}

// The gravitational wave is switched off this many wobble decay times after its front left the screen
const GRAVITY_WAVE_FADES = 6

// What the composite is handed of the gravitational waves (CompositeSettings of particle_renderer.ts holds it)
export interface GravityWavesLaid {
  ringSheet: Float32Array
  mergerTable: Float32Array
  mergerVersion: number
  mergerOn: number
  mergerStart: number
  mergerStep: number
  pairWave: number
  pairSource: number
  pairFront: number
  pairFrontSoft: number
  gravityWaveAmplitude: number
  gravityWaveTime: number
  gravityWaveRadius: number
  gravityWaveHandover: number
  gravityWaveSpeed: number
}

// What the waves read of the pair: its spiral's wave and its two bodies' places (Pair of companion.ts)
export interface PairWaveSource {
  wave: number
  mainX: number
  mainY: number
  companionX: number
  companionY: number
}

// The merger's table's rows along the sheet's two directions, laid again only when they or the ring moved (sheetAsked)
/**
 * Lays the merger's rows along the sheet's plane (`sheet` its two directions) into the composite's table, once
 * the plane or the ring (`built` the times it has been built) moves: `sheetAsked` and `sheetLaid` seven numbers
 * each, the plane and the builds asked this frame and those last laid.
 */
export function layMergerRows (
  merged: MergerRing, built: number, sheetAsked: Float64Array, sheetLaid: Float64Array, sheet: ArrayLike<number>,
  composite: GravityWavesLaid
) {
  for (let part = 0; part < 6; part++) sheetAsked[part] = sheet[part]
  sheetAsked[6] = built
  let moved = false
  for (let part = 0; part < 7; part++) if (sheetAsked[part] !== sheetLaid[part]) moved = true
  if (!moved) return
  sheetLaid.set(sheetAsked)
  planeRows(merged, sheet[0], sheet[1], sheet[2], sheet[3], sheet[4], sheet[5], composite.mergerTable, MERGER_SHEET_ROW)
  composite.mergerVersion++
}

/**
 * Lays the gravitational waves on the composite: a struck hole's (`struck`, `sinceRing` seconds since the strike,
 * `wobble` Wobble Size) and, once it is gone, the one two that became one send (`merged`, `mergerRing` its
 * timing, `sinceMerger` seconds since they met, `mergerUnit` its time unit), the pair's spiral before (`pair`,
 * `pairUnit` its length unit), read along `equator`, the sheet's two directions, the merger's rows laid
 * through `sheetAsked` and `sheetLaid` (layMergerRows), `built` the times its ring has been built. `shadowRadius` and the
 * picture's centre (`centreX`, `centreY`, `centreScale`) and size are CSS pixels, `light` the world's speed of light.
 */
export function layGravityWaves (
  composite: GravityWavesLaid, struck: Ring, merged: MergerRing, mergerRing: RingdownTiming, pair: PairWaveSource,
  sheetAsked: Float64Array, sheetLaid: Float64Array, built: number, equator: ArrayLike<number>, light: number, wobble: number, handover: number,
  sinceRing: number, sinceMerger: number, mergerUnit: number, pairUnit: number, shadowRadius: number,
  centreX: number, centreY: number, centreScale: number, viewportWidth: number, viewportHeight: number
) {
  // The gravitational wave is that wobble carried outward at the world's speed of light: every point shows
  // the wobble the horizon had when the wave left it. It is off once its last ripples are past the far
  // corner and its longest tone has faded
  const farthest = Math.hypot(Math.max(centreX, viewportWidth - centreX), Math.max(centreY, viewportHeight - centreY)) / Math.max(centreScale, 0.01)
  const waveLife = farthest / light + ringLongest(struck) * GRAVITY_WAVE_FADES
  const ringWave = sinceRing > 0 && sinceRing <= waveLife
  // Two that became one send the ringing of the hole they leave, from where they met and at the same speed
  // of light, once a struck hole's wave is gone. It starts as strong as the pair's spiral had grown, which
  // flies on ahead of it until its last arm is past the far corner
  const pairWave = pair.wave * pairUnit
  const mergerWave = !ringWave && pairWave > 0 && sinceMerger >= 0 && sinceMerger <= farthest / light + mergerEnd(merged) * mergerUnit
  // Each tone of a struck hole whose wave is out, as the sheet's wave reads it along the equator, its shape times
  // its own ratio of strain to shape (ring_modes.ts): h D / 2 = Q S r_s / 4 for Wobble Size S; the wave of the
  // hole two leave from its table, laid on the main thread once a merger
  if (ringWave) ringForms(struck, equator[0], equator[1], equator[2], equator[3], equator[4], equator[5], composite.ringSheet, 0)
  if (mergerWave) layMergerRows(merged, built, sheetAsked, sheetLaid, equator, composite)
  composite.mergerOn = mergerWave ? 1 : 0
  composite.mergerStart = merged.start * mergerUnit
  composite.mergerStep = merged.step * mergerUnit
  // A wave's reach on the sheet is its h D / 2 times a shadow radius (waveSheet in space_grid.ts), and its source's
  // size the farther body's orbit, or the horizon of the hole that rings
  composite.pairWave = sinceMerger >= 0 && sinceMerger * light > farthest + shadowRadius ? 0 : pairWave * shadowRadius
  composite.pairSource = Math.max(Math.hypot(pair.mainX, pair.mainY), Math.hypot(pair.companionX, pair.companionY)) * pairUnit
  composite.pairFront = mergerWave ? sinceMerger : -1
  composite.pairFrontSoft = handover / mergerRing.frequency
  composite.gravityWaveAmplitude = !(ringWave || mergerWave)
    ? 0
    : (mergerWave ? pairWave : wobble * shadowRadius / SHADOW_RADII / 4) * shadowRadius
  composite.gravityWaveTime = mergerWave ? sinceMerger : sinceRing
  composite.gravityWaveRadius = shadowRadius / SHADOW_RADII
  // The merger's wave takes over from the pair's over a quarter of a wobble either side of the merger
  composite.gravityWaveHandover = mergerWave ? 0.25 / mergerRing.frequency : 0
  composite.gravityWaveSpeed = light
}
