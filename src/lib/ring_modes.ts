// A struck hole rings in its modes. A strike pushes the horizon toward an oval P = FF - SS, long along F and
// short along S, the two directions of the plane it is struck in (the pair's while there is one, Lone Ring
// Tilt's otherwise): the horizon starts round and moves along P. A hole rings in its quasinormal modes, and
// the five of l = 2 about its spin axis k, m from -2 to 2, each ring at a tone of their own (ringdown.ts). So
// the strike is split into them: the parts of P that turn about k as m = 0, 1 and 2 turn, each ringing with
// its prograde tone (m > 0, turning with the hole) and its retrograde one (m < 0, against it), started so
// that the horizon starts round and moves along P alone. A push moves a faster tone less, by the sum of the
// two tones of its m against twice a still hole's. Without spin the five tones are one, and the oval swings
// along P, e^{-g t} sin(w t), as it always has.
//
// The hole two leave as they become one rings as SEOBNRv5HM's merger-ringdown, in the modes of l = 2 to 5
// about its own spin (merger_ring.ts), and the shape of a mode is held there as here: one tensor of rank l
// for the horizon and the wave.
//
// A term is a tone, w = pitch - i fade, and a complex shape E of the horizon: the oval t seconds after the
// strike is Re sum E e^{-i w t}, a share of the radius for each unit of Wobble Size. The oval and the sheet's
// wave each read the terms along their own two directions (ringShape and shapeForm, ringForms), and the shaders
// sum them by ringTone (RING_GLSL).
//
// The shape of each mode is a hole's without spin: a simplification, taken on 09.12.2026 by the operator's
// standing word (CLAUDE.md, "Working here": a decision is taken as recommended). It holds for the merger's
// modes too, but where SEOBNRv5HM mixes them: its (3,2) and (4,3) tones and the leak of (2,2)'s and (3,3)'s into
// the next l, in their parts that turn as m or -m about the spin (merger_ring.ts); the parts that turn as
// another m' about a leaning spin keep their spherical shapes, for Berti and Klein fit the mixing of no other
// m. What it leaves out: a spinning hole's modes are spin-weighted spheroidal harmonics, which mix the l = 2
// shape with l = 3 and higher by a share that grows with a w; here each keeps the spherical l = 2 shape and
// its tone alone follows the spin. Where it stops holding: the part beyond l = 2 that the strongest mode, l = m = 2, carries is 0.06% of
// its power at Spin 0.3, 0.3% at 0.6, 1.3% at 0.9, 2.6% at 0.99 and 3.0% at 0.998 (in amplitude 2.4%, 5.7%,
// 11%, 16% and 17%), so the shape holds to a percent of the power up to about 0.85; and the horizon's own shape
// (scripts/ringdown/strain.mjs, 10.12.2026) holds beyond l = 2, against its l = 2 share in amplitude, 0.7% at
// 0.3, 3.1% at 0.6, 10.5% at 0.9, 18.9% at 0.99 and 21.6% at 0.998 for m = 2, and up to 41% for m = -2 at
// 0.998, where the oval drawn is its l = 2 part (F17 of docs/physics_plan.md). What nature's law would
// cost: the mixing of each mode at each spin, which the angular series of Leaver's method already solves
// (separation in scripts/ringdown/leaver.mjs), as a table beside the tones, and an octupole beside the
// quadrupole in the oval and both waves: 15 more complex numbers a frame, and the l = 3 pattern, some twenty
// more multiplications a pixel while a hole rings.
//
// A struck hole rings in its fundamental modes alone: a simplification, taken on 09.12.2026 by the operator's
// standing word (CLAUDE.md, "Working here": a decision is taken as recommended), since the scene has no model
// of the strike that could weigh the overtones. What it leaves out: the overtones n = 1, 2 and on of each
// mode, which ring near the same pitch and fade far sooner. Where it stops holding: in the first fade times
// after the strike. Without spin the n = 1 overtone of l = m = 2 fades by e in 3.65 M and n = 2 in 2.09 M,
// against the fundamental's 11.24 M, so one struck as hard is 12% of the fundamental one fade time after the
// strike and 2% after two; at Spin 0.9 n = 1 fades in 5.12 M against 15.4 M, and at 0.998 in 22.9 M against
// 68.8 M (13% after one fade time). What nature's law would cost: a model of what struck the hole, where and
// how hard, to weigh each overtone, which the scene has none of; with one, the overtones' tones from the
// same solver as a table, and 10 more terms in the oval and both waves, twice and three times the ringing's
// work a pixel. A merger's ringing (merger_ring.ts) is SEOBNRv5HM's, whose ansatz shapes each mode from the
// peak to its fundamental tone in place of the overtones, fitted to numerical relativity.
import { kerrTone, readSpinNodes } from './ringdown'
import { KERR_TONE_NODES } from './ringdown_table'
import { RING_STRAIN_RATIOS } from './ring_strain_table'

// The strain a struck hole sends far away, for each tone, against its horizon's shape: the tone's own ratio Q,
// read again only when the spin moves from the table scripts/ringdown/strain.mjs solves from Teukolsky's
// equation (ring_strain_table.ts), so that h D / 2 = Q S M / 2 = Q S r_s / 4 at the distance D for a shape S, a
// share of the radius. Q is complex: the strain far away at the retarded time t - r* against the horizon's shape
// at the advanced time t + r*, in coordinates that ride its generators, r* the usual tortoise coordinate, which
// the scene pairs as the wave's time of leaving, t - D / c. Its phase is the wave's lag behind the shape, its
// size how strong the wave is. Without spin Q = -3.4896 - 1.1333 i for every m, |Q| 3.669, three times the one
// tensor of merger_ring.ts (c_2 = 1.2247), and Zerilli's function gives the same to 4e-9 (strain.mjs check);
// with spin the tones part: at Spin 0.9 |Q| is 3.71 for m = 2 and 5.86 for m = -2, at 0.999 1.32 and 7.59, for
// the prograde tone of a nearly extremal hole rings mostly in its horizon.
// What struck the hole is the scene's to say, and it says a push toward an oval: of the two ways a tone can
// ring, the push's is taken whose wave is electric, the TT part of a real tensor as the sheet draws it (without
// spin a polar wave, Zerilli's; the other, magnetic, leaves a hole without spin round and twists it alone)
const ratio = new Float64Array(2)

// The terms a strike rings in: l = 2, m = 2, 1, 0, -1 and -2 about the spin
export const RING_TONES = 5
const RING_M = [2, 1, 0, -1, -2] as const
// Floats a term's form takes where the shaders read it: its pitch and fade, then three complex numbers
export const RING_TERM_FLOATS = 8

export interface Ring {
  // Each term's pitch (radians a second) and fade (1 / its fade time in seconds)
  pitch: Float64Array
  fade: Float64Array
  // Each term's shape, a complex symmetric tensor in the scene's x, y and z for a strike of unit squash: xx,
  // xy, xz, yy, yz and zz, their real parts then their imaginary
  shape: Float64Array
  // Each term's wave, its shape times its tone's ratio of strain to shape Q (RING_STRAIN_RATIOS), laid as the
  // shape is: h D / 2 = Re(wave e^{-i omega t}) r_s / 4 for each unit of Wobble Size
  wave: Float64Array
  // Each term's Q (real, imaginary), and the spin it was read at
  ratio: Float64Array
  ratioSpin: number
}

export function createRing (): Ring {
  return {
    pitch: new Float64Array(RING_TONES),
    fade: new Float64Array(RING_TONES),
    shape: new Float64Array(RING_TONES * 12),
    wave: new Float64Array(RING_TONES * 12),
    ratio: new Float64Array(RING_TONES * 2),
    ratioSpin: NaN
  }
}

// The tones as the table gives them, and a still hole's
const tone = { pitch: 0, fade: 0 }
const STILL = kerrTone(0, 2, 2, { pitch: 0, fade: 0 })

// The frame of a spin axis k, as aboutAxis lays it: two directions across it, e1 and e2, (e1, e2, k) turning
// the way the hole spins (e1 then e2, three parts each), and the real tensors the five terms are made of
// (six parts each, from BASIS_B0 on): B0 = kk - (e1e1 + e2e2) / 2, and B1 = (e1k + ke1) + i (e2k + ke2) and
// B2 = (e1e1 - e2e2) + i (e1e2 + e2e1) by their real and imaginary parts. A term turning as m about k is a
// complex number times B_m, as -m times its conjugate. Laid once a frame for each ring; the per-frame path
// makes no array
const axes = new Float64Array(6)
const basis = new Float64Array(30)
const BASIS_B0 = 0
const BASIS_B1 = 6
const BASIS_B1_IM = 12
const BASIS_B2 = 18
const BASIS_B2_IM = 24

// Lays the frame of the unit axis k into `axes` and `basis`
function aboutAxis (kx: number, ky: number, kz: number) {
  const across = Math.abs(kz) < 0.9
  const hx = across ? 0 : 1
  const hz = across ? 1 : 0
  const along = hx * kx + hz * kz
  let e1x = hx - along * kx
  let e1y = -along * ky
  let e1z = hz - along * kz
  const e1 = Math.hypot(e1x, e1y, e1z)
  e1x /= e1
  e1y /= e1
  e1z /= e1
  const e2x = ky * e1z - kz * e1y
  const e2y = kz * e1x - kx * e1z
  const e2z = kx * e1y - ky * e1x
  axes[0] = e1x
  axes[1] = e1y
  axes[2] = e1z
  axes[3] = e2x
  axes[4] = e2y
  axes[5] = e2z
  const half = -0.5
  basis[BASIS_B0] = half * (e1x * e1x + e2x * e2x) + kx * kx
  basis[BASIS_B0 + 1] = half * (e1x * e1y + e2x * e2y) + kx * ky
  basis[BASIS_B0 + 2] = half * (e1x * e1z + e2x * e2z) + kx * kz
  basis[BASIS_B0 + 3] = half * (e1y * e1y + e2y * e2y) + ky * ky
  basis[BASIS_B0 + 4] = half * (e1y * e1z + e2y * e2z) + ky * kz
  basis[BASIS_B0 + 5] = half * (e1z * e1z + e2z * e2z) + kz * kz
  basis[BASIS_B1] = 2 * e1x * kx
  basis[BASIS_B1 + 1] = e1x * ky + kx * e1y
  basis[BASIS_B1 + 2] = e1x * kz + kx * e1z
  basis[BASIS_B1 + 3] = 2 * e1y * ky
  basis[BASIS_B1 + 4] = e1y * kz + ky * e1z
  basis[BASIS_B1 + 5] = 2 * e1z * kz
  basis[BASIS_B1_IM] = 2 * e2x * kx
  basis[BASIS_B1_IM + 1] = e2x * ky + kx * e2y
  basis[BASIS_B1_IM + 2] = e2x * kz + kx * e2z
  basis[BASIS_B1_IM + 3] = 2 * e2y * ky
  basis[BASIS_B1_IM + 4] = e2y * kz + ky * e2z
  basis[BASIS_B1_IM + 5] = 2 * e2z * kz
  basis[BASIS_B2] = e1x * e1x - e2x * e2x
  basis[BASIS_B2 + 1] = e1x * e1y - e2x * e2y
  basis[BASIS_B2 + 2] = e1x * e1z - e2x * e2z
  basis[BASIS_B2 + 3] = e1y * e1y - e2y * e2y
  basis[BASIS_B2 + 4] = e1y * e1z - e2y * e2z
  basis[BASIS_B2 + 5] = e1z * e1z - e2z * e2z
  basis[BASIS_B2_IM] = 2 * e1x * e2x
  basis[BASIS_B2_IM + 1] = e1x * e2y + e2x * e1y
  basis[BASIS_B2_IM + 2] = e1x * e2z + e2x * e1z
  basis[BASIS_B2_IM + 3] = 2 * e1y * e2y
  basis[BASIS_B2_IM + 4] = e1y * e2z + e2y * e1z
  basis[BASIS_B2_IM + 5] = 2 * e1z * e2z
}

// Writes the term `term` of `ring`: the complex number (re, im) times the tensor A + i sign B, A and B real
// symmetric tensors of `basis` at `a` and `b` (sign 0: A alone)
function setShape (ring: Ring, term: number, re: number, im: number, sign: number, a: number, b: number) {
  const at = term * 12
  const out = ring.shape
  const bRe = -sign * im
  const bIm = sign * re
  for (let part = 0; part < 6; part++) {
    const tensorB = sign === 0 ? 0 : basis[b + part]
    out[at + part] = re * basis[a + part] + bRe * tensorB
    out[at + 6 + part] = im * basis[a + part] + bIm * tensorB
  }
}

// Each term's tone: the table's for its m about the spin, times the multiples `pitch` and `fade` make of a
// still hole's
function tune (ring: Ring, spin: number, pitch: number, fade: number) {
  for (let term = 0; term < RING_TONES; term++) {
    kerrTone(spin, 2, RING_M[term], tone)
    ring.pitch[term] = pitch * tone.pitch / STILL.pitch
    ring.fade[term] = fade * tone.fade / STILL.fade
  }
}

/**
 * Splits a strike into the five terms a hole rings in. `spin` is the hole's a/M about the unit axis `k`; the
 * strike's plane has the unit directions `f` and `s`, at right angles; `pitch` and `fade` are the ringing of a
 * hole of this size without spin, in radians a second and 1 / seconds (Wobble Pitch and Wobble Length on the
 * scene's speed of light, getRingdownTiming). Each tone is the table's times the same multiples.
 */
export function strikeRing (
  ring: Ring, spin: number, kx: number, ky: number, kz: number,
  fx: number, fy: number, fz: number, sx: number, sy: number, sz: number, pitch: number, fade: number
) {
  tune(ring, spin, pitch, fade)
  // Each tone's ratio of strain to shape, read again only when the spin moves: its m's nodes in turn, in
  // RING_M's order
  if (spin !== ring.ratioSpin) {
    for (let term = 0; term < RING_TONES; term++) {
      readSpinNodes(RING_STRAIN_RATIOS, 2 * KERR_TONE_NODES * term, spin, ratio)
      ring.ratio[2 * term] = ratio[0]
      ring.ratio[2 * term + 1] = ratio[1]
    }
    ring.ratioSpin = spin
  }
  // A hole that does not ring at all (Wobble Length 0) keeps its shape
  ring.shape.fill(0)
  ring.wave.fill(0)
  if (!(pitch > 0) || !(fade < Infinity)) return
  aboutAxis(kx, ky, kz)
  // P in the frame of the spin
  const f1 = fx * axes[0] + fy * axes[1] + fz * axes[2]
  const f2 = fx * axes[3] + fy * axes[4] + fz * axes[5]
  const f3 = fx * kx + fy * ky + fz * kz
  const s1 = sx * axes[0] + sy * axes[1] + sz * axes[2]
  const s2 = sx * axes[3] + sy * axes[4] + sz * axes[5]
  const s3 = sx * kx + sy * ky + sz * kz
  const p11 = f1 * f1 - s1 * s1
  const p22 = f2 * f2 - s2 * s2
  const p33 = f3 * f3 - s3 * s3
  const p12 = f1 * f2 - s1 * s2
  const p13 = f1 * f3 - s1 * s3
  const p23 = f2 * f3 - s2 * s3
  // Its parts that turn as m = 0, 1 and 2: P = P0 B0 + Re(P1 B1) + Re(P2 B2)
  const p0 = p33
  const p1Re = p13
  const p1Im = -p23
  const p2Re = 0.5 * (p11 - p22)
  const p2Im = -p12
  // A push of P sets each pair of tones going by i P_m / (w_m + conj w_-m) times a still hole's twice its pitch,
  // the m term by that times B_m and the -m term by minus its conjugate times conj B_m: the horizon starts
  // round and moves along P. Without spin the factor is 1
  for (let m = 0; m <= 2; m++) {
    const up = 2 - m
    const down = 2 + m
    const sumRe = ring.pitch[up] + ring.pitch[down]
    const sumIm = -(ring.fade[up] - ring.fade[down])
    const size = sumRe * sumRe + sumIm * sumIm
    // c = 2 still pitch / (sum), and the term's number a = i c P_m / 2 (P_0 whole, its two terms one)
    const cRe = 2 * pitch * sumRe / size
    const cIm = -2 * pitch * sumIm / size
    if (m === 0) {
      // B0 is real and its own conjugate: one term, i c P0 B0
      setShape(ring, 2, -cIm * p0, cRe * p0, 0, BASIS_B0, BASIS_B0)
      continue
    }
    const pRe = m === 1 ? p1Re : p2Re
    const pIm = m === 1 ? p1Im : p2Im
    // a = i c P_m / 2
    const cpRe = cRe * pRe - cIm * pIm
    const cpIm = cRe * pIm + cIm * pRe
    const aRe = -0.5 * cpIm
    const aIm = 0.5 * cpRe
    const real = m === 1 ? BASIS_B1 : BASIS_B2
    const imaginary = m === 1 ? BASIS_B1_IM : BASIS_B2_IM
    setShape(ring, up, aRe, aIm, 1, real, imaginary)
    setShape(ring, down, -aRe, aIm, -1, real, imaginary)
  }
  // The wave: each term's shape times its Q
  for (let term = 0; term < RING_TONES; term++) {
    const qRe = ring.ratio[2 * term]
    const qIm = ring.ratio[2 * term + 1]
    const at = term * 12
    for (let part = 0; part < 6; part++) {
      const sRe = ring.shape[at + part]
      const sIm = ring.shape[at + 6 + part]
      ring.wave[at + part] = qRe * sRe - qIm * sIm
      ring.wave[at + 6 + part] = qRe * sIm + qIm * sRe
    }
  }
}

/**
 * The horizon's shape `t` seconds after the strike, for a strike of unit squash, as a real symmetric tensor
 * into `out` (xx, xy, xz, yy, yz, zz): Re sum E e^{-i w t}; round before the strike.
 */
export function ringShape (ring: Ring, t: number, out: Float64Array) {
  out.fill(0)
  if (!(t > 0)) return out
  for (let term = 0; term < RING_TONES; term++) {
    const fade = Math.exp(-ring.fade[term] * t)
    const cos = fade * Math.cos(ring.pitch[term] * t)
    const sin = fade * Math.sin(ring.pitch[term] * t)
    const at = term * 12
    for (let part = 0; part < 6; part++) out[part] += ring.shape[at + part] * cos + ring.shape[at + 6 + part] * sin
  }
  return out
}

// v.T.w for a symmetric tensor of six parts at `at` of `shape`
function between (shape: Float64Array, at: number, vx: number, vy: number, vz: number, wx: number, wy: number, wz: number) {
  return vx * (shape[at] * wx + shape[at + 1] * wy + shape[at + 2] * wz) +
    vy * (shape[at + 1] * wx + shape[at + 3] * wy + shape[at + 4] * wz) +
    vz * (shape[at + 2] * wx + shape[at + 4] * wy + shape[at + 5] * wz)
}

/**
 * A real shape (six parts, as ringShape gives it) read along a plane's two directions `a` and `b`: for n =
 * x a + y b, n.T.n = xx x^2 + xy x y + yy y^2, the three numbers into `out` from `offset`.
 */
export function shapeForm (
  shape: Float64Array, ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Float64Array | number[], offset: number
) {
  out[offset] = between(shape, 0, ax, ay, az, ax, ay, az)
  out[offset + 1] = 2 * between(shape, 0, ax, ay, az, bx, by, bz)
  out[offset + 2] = between(shape, 0, bx, by, bz, bx, by, bz)
}

/**
 * Each term's wave read along a plane's two directions `a` and `b`, into `out` from `offset`,
 * RING_TERM_FLOATS a term: its pitch and fade, then xx, xy and yy, each its real then its imaginary part, of
 * n.E.n = xx x^2 + xy x y + yy y^2 for n = x a + y b, E the term's wave (its shape times its Q). The sheet reads
 * the terms so, along its two directions (sheetWave).
 */
export function ringForms (
  ring: Ring, ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Float32Array, offset: number
) {
  for (let term = 0; term < RING_TONES; term++) {
    const at = offset + term * RING_TERM_FLOATS
    out[at] = ring.pitch[term]
    out[at + 1] = ring.fade[term]
    for (let part = 0; part < 2; part++) {
      const from = term * 12 + 6 * part
      out[at + 2 + part] = between(ring.wave, from, ax, ay, az, ax, ay, az)
      out[at + 4 + part] = 2 * between(ring.wave, from, ax, ay, az, bx, by, bz)
      out[at + 6 + part] = between(ring.wave, from, bx, by, bz, bx, by, bz)
    }
  }
}

/** The longest any term rings, in seconds to fade by e. */
export function ringLongest (ring: Ring) {
  let least = Infinity
  for (let term = 0; term < RING_TONES; term++) least = Math.min(least, ring.fade[term])
  return least > 0 ? 1 / least : Infinity
}

/**
 * One term of a ringing read along the direction (nx, ny) `t` seconds after it began: its form there, xx
 * nx^2 + xy nx ny + yy ny^2 (complex), turned by e^{-i pitch t} and faded by e^{-fade t}, its real part; at a
 * time before it began turned back as far and as strong as it began. The GLSL's twin (RING_GLSL), which the
 * mirror row ringTone holds to it.
 */
export function ringTone (
  pitch: number, fade: number, xxRe: number, xxIm: number, xyRe: number, xyIm: number, yyRe: number, yyIm: number,
  nx: number, ny: number, t: number
) {
  const formRe = xxRe * nx * nx + xyRe * nx * ny + yyRe * ny * ny
  const formIm = xxIm * nx * nx + xyIm * nx * ny + yyIm * ny * ny
  return Math.exp(-fade * Math.max(t, 0)) * (formRe * Math.cos(pitch * t) + formIm * Math.sin(pitch * t))
}

// One term of a ringing in GLSL, ringTone's text: the composite's sky wave and the sheet's both read it
export const RING_GLSL = `  // One term of a ringing hole read along the direction n, t seconds after it began: its form there (complex),
  // turned by e^{-i pitch t} and faded by e^{-fade t}, its real part; before it began turned back as far and as
  // strong as it began (ringTone in ring_modes.ts)
  float ringTone (float pitch, float fade, vec2 xx, vec2 xy, vec2 yy, vec2 n, float t) {
    vec2 form = xx * (n.x * n.x) + xy * (n.x * n.y) + yy * (n.y * n.y);
    return exp(-fade * max(t, 0.0)) * (form.x * cos(pitch * t) + form.y * sin(pitch * t));
  }`
