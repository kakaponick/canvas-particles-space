// A struck hole rings in its modes. A strike pushes the horizon toward an oval P = FF - SS, long along F and
// short along S, the two directions of the plane it is struck in (the pair's while there is one, Lone Ring
// Tilt's otherwise): the horizon starts round and moves along P. A hole rings in its quasinormal modes, and
// the five of l = 2 about its spin axis k, m from -2 to 2, each ring at a tone of their own (ringdown.ts). So
// the strike is split into them: the parts of P that turn about k as m = 0, 1 and 2 turn, each ringing with
// its prograde tone (m > 0, turning with the hole) and its retrograde one (m < 0, against it), started so
// that the horizon's l = 2 part starts round and moves along P alone. A push moves a faster tone less, by the
// sum of the two tones of its m against twice a still hole's. Without spin the five tones are one, and the
// oval swings along P, e^{-g t} sin(w t), as it always has. A spinning hole's tone moves its horizon in l = 4
// too, by the tone's own share of its l = 2 part, which Teukolsky's equation gives (RING_SHAPE_SHARES): the
// oval on the picture holds it (ringOval), and the horizon starts off round in l = 4 by what the left-out
// tones would cancel (below).
//
// The hole two leave as they become one rings as SEOBNRv5HM's merger-ringdown, in the modes of l = 2 to 5
// about its own spin (merger_ring.ts), and the shape of a mode is held there as here: one tensor of rank l
// for the horizon and the wave.
//
// A term is a tone, w = pitch - i fade, and a complex shape E of the horizon: its l = 2 part t seconds after
// the strike is Re sum E e^{-i w t}, a share of the radius for each unit of Wobble Size. The oval on the picture
// reads each term's l = 2 and l = 4 parts as scalar harmonics about the spin, folded round the picture's plane
// (ringOval); the ring's light its l = 2 part along the strike's two directions (ringShape and shapeForm); the
// sheet's wave each term along the sheet's two directions (ringForms), which the shaders sum by ringTone
// (RING_GLSL).
//
// The shape of each mode is a hole's without spin: a simplification, taken on 09.12.2026 by the operator's
// standing word (CLAUDE.md, "Working here": a decision is taken as recommended). It holds for the merger's
// modes too, but where SEOBNRv5HM mixes them: its (3,2) and (4,3) tones and the leak of (2,2)'s and (3,3)'s into
// the next l, in their parts that turn as m or -m about the spin (merger_ring.ts); the parts that turn as
// another m' about a leaning spin keep their spherical shapes, for Berti and Klein fit the mixing of no other
// m. What it leaves out: a spinning hole's modes are spin-weighted spheroidal harmonics, which mix the l = 2
// strain with l = 3 and higher by a share that grows with a w; here each tone's wave keeps the spherical l = 2
// shape and its tone alone follows the spin; and a struck tone's horizon past l = 4, whose l = 4 part the oval
// holds (its odd l are nought). Where it stops holding: the part of the strain beyond l = 2 that the strongest
// mode, l = m = 2, carries is 0.06% of its power at Spin 0.3, 0.3% at 0.6, 1.3% at 0.9, 2.6% at 0.99 and 3.0% at
// 0.998 (in amplitude 2.4%, 5.7%, 11%, 16% and 17%), so the wave's shape holds to a percent of the power up to
// about 0.85; the horizon's shape past l = 4 (scripts/ringdown/strain.mjs, 10.12.2026), against its l = 2 share
// in amplitude, is 0.005% at 0.3, 0.10% at 0.6, 1.1% at 0.9, 3.4% at 0.99 and 4.3% at 0.998 for m = 2, and up to
// 9.0% for m = -2 at 0.998. What nature's law would cost: for the wave, the mixing of each mode at each spin,
// which the angular series of Leaver's method already solves (separation in scripts/ringdown/leaver.mjs), as a
// table beside the tones, and an octupole beside the quadrupole in both waves: 15 more complex numbers a frame,
// and the l = 3 pattern, some twenty more multiplications a pixel while a hole rings; for the horizon, the
// shares of l = 6 and on beside l = 4's in the table, two more angles in ringOval's fold for each two of l, and
// the harmonics of the angle past h_5 in the oval, a uniform and some six multiplications a pixel for each,
// while a hole rings.
//
// A struck hole rings in its fundamental modes alone: a simplification, taken on 09.12.2026 by the operator's
// standing word (CLAUDE.md, "Working here": a decision is taken as recommended), since the scene has no model
// of the strike that could weigh the overtones. What it leaves out: the overtones n = 1, 2 and on of each
// mode, which ring near the same pitch and fade far sooner, and the l = 4 tones, which a strike of a spinning
// hole sets going as well. Where it stops holding: in the first fade times after the strike. At the strike the
// l = 4 parts of the tones that ring do not cancel as their l = 2 parts do, which the left-out tones would
// make good: the horizon starts off round by 0.3% of the oval's largest swing at Spin 0.3, 1.7% at 0.6, 6% at
// 0.9 and 10% at 0.998 (struck in its equator, the spin in the picture's plane), 0.15 px at the default Wobble
// Size on a 1080p frame and 0.4 px at its top. Without spin the n = 1 overtone of l = m = 2 fades by e in 3.65 M and n = 2 in 2.09 M,
// against the fundamental's 11.24 M, so one struck as hard is 12% of the fundamental one fade time after the
// strike and 2% after two; at Spin 0.9 n = 1 fades in 5.12 M against 15.4 M, and at 0.998 in 22.9 M against
// 68.8 M (13% after one fade time). What nature's law would cost: a model of what struck the hole, where and
// how hard, to weigh each overtone, which the scene has none of; with one, the overtones' tones from the
// same solver as a table, and 10 more terms in the oval and both waves, twice and three times the ringing's
// work a pixel. A merger's ringing (merger_ring.ts) is SEOBNRv5HM's, whose ansatz shapes each mode from the
// peak to its fundamental tone in place of the overtones, fitted to numerical relativity.
import { kerrTone, readSpinNodes } from './ringdown'
import { CRITICAL_IMPACT } from './units'
import { KERR_TONE_NODES } from './ringdown_table'
import { RING_SHAPE_SHARES, RING_STRAIN_RATIOS } from './ring_strain_table'
import { mergerShape, type MergerRing } from './merger_ring'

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
// The STF tensor of Y_2m against mbar mbar is c_2 -2Y_2m for every m (scripts/ringdown/bend.mjs): a tone whose
// horizon's shape is E sends Q times it, so its mass quadrupole is kappa E, kappa = -Q / (2 c_2 omega^2)
const C_2 = Math.sqrt(6) / 2

// A tone moves the horizon's shape in Y_4m beside Y_2m, by its own share (RING_SHAPE_SHARES, which
// scripts/ringdown/strain.mjs solves beside Q from the same curvature): a spinning hole's horizon is not round,
// and its l = 2 tone stands for a curvature that is not its l = 2 part alone. Its share of l = 3 is nought, as
// of every odd l, for the strike's wave is electric. The oval on the picture holds both (ringOval)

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
  // Each term's mass quadrupole over its horizon's shape, kappa = -Q / (2 c_2 omega^2) M^3 (real, imaginary), its
  // tone omega nature's for the spin whatever Wobble Pitch and Length make of it: read with Q
  kappa: Float64Array
  // Each term's shape as the scalar harmonics hold it about the spin, in the frame `frame` (e1, e2 and the
  // spin's axis in the scene, three parts each): its part in Y_2m (complex, `level`), m its tone's, and its
  // share in Y_4m against that (complex, `share`, read at ratioSpin); whether it rings at all
  level: Float64Array
  share: Float64Array
  frame: Float64Array
  rings: boolean
}

export function createRing (): Ring {
  return {
    pitch: new Float64Array(RING_TONES),
    fade: new Float64Array(RING_TONES),
    shape: new Float64Array(RING_TONES * 12),
    wave: new Float64Array(RING_TONES * 12),
    ratio: new Float64Array(RING_TONES * 2),
    ratioSpin: NaN,
    kappa: new Float64Array(RING_TONES * 2),
    level: new Float64Array(RING_TONES * 2),
    share: new Float64Array(RING_TONES * 2),
    frame: new Float64Array(9),
    rings: false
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
// n.B_m.n = KAPPA_m Y_2m(n) about the axis, Y_2m Condon and Shortley's: B0 reads (3 cos^2 - 1) / 2, B1 2 sin cos
// e^{i phi} and B2 sin^2 e^{2 i phi}; a term that turns as -m holds conj B_m, which reads KAPPA_m (-1)^m Y_2,-m
const KAPPA_0 = Math.sqrt(4 * Math.PI / 5)
const KAPPA_1 = -Math.sqrt(32 * Math.PI / 15)
const KAPPA_2 = Math.sqrt(32 * Math.PI / 15)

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
      readSpinNodes(RING_SHAPE_SHARES, 2 * KERR_TONE_NODES * term, spin, ratio)
      ring.share[2 * term] = ratio[0]
      ring.share[2 * term + 1] = ratio[1]
      // kappa = -Q / (2 c_2 omega^2), omega = pitch - i fade in M
      kerrTone(spin, 2, RING_M[term], tone)
      const wRe = tone.pitch * tone.pitch - tone.fade * tone.fade
      const wIm = -2 * tone.pitch * tone.fade
      const size = 2 * C_2 * (wRe * wRe + wIm * wIm)
      const qRe = ring.ratio[2 * term]
      const qIm = ring.ratio[2 * term + 1]
      ring.kappa[2 * term] = -(qRe * wRe + qIm * wIm) / size
      ring.kappa[2 * term + 1] = -(qIm * wRe - qRe * wIm) / size
    }
    ring.ratioSpin = spin
  }
  // A hole that does not ring at all (Wobble Length 0) keeps its shape
  ring.shape.fill(0)
  ring.wave.fill(0)
  ring.level.fill(0)
  ring.rings = pitch > 0 && fade < Infinity
  if (!ring.rings) return
  aboutAxis(kx, ky, kz)
  for (let part = 0; part < 6; part++) ring.frame[part] = axes[part]
  ring.frame[6] = kx
  ring.frame[7] = ky
  ring.frame[8] = kz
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
      ring.level[4] = -KAPPA_0 * cIm * p0
      ring.level[5] = KAPPA_0 * cRe * p0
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
    // The same in the harmonics: a KAPPA_m Y_2m, and -conj(a) KAPPA_m (-1)^m Y_2,-m
    const kappa = m === 1 ? KAPPA_1 : KAPPA_2
    const turn = m === 1 ? -kappa : kappa
    ring.level[2 * up] = kappa * aRe
    ring.level[2 * up + 1] = kappa * aIm
    ring.level[2 * down] = -turn * aRe
    ring.level[2 * down + 1] = turn * aIm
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

/**
 * The struck hole's mass quadrupole `t` seconds after the strike, in M^3 for a strike of unit squash, as a real
 * symmetric tensor into `out` (xx, xy, xz, yy, yz, zz): Re sum kappa E e^{-i w t}, each term's shape E times its
 * kappa, ringing at the term's tone as the shape does; nought before the strike.
 */
export function ringQuadrupole (ring: Ring, t: number, out: Float64Array) {
  out.fill(0)
  if (!ring.rings || !(t > 0)) return out
  for (let term = 0; term < RING_TONES; term++) {
    const fade = Math.exp(-ring.fade[term] * t)
    const cos = fade * Math.cos(ring.pitch[term] * t)
    const sin = fade * Math.sin(ring.pitch[term] * t)
    const kRe = ring.kappa[2 * term]
    const kIm = ring.kappa[2 * term + 1]
    const at = term * 12
    for (let part = 0; part < 6; part++) {
      const sRe = ring.shape[at + part]
      const sIm = ring.shape[at + 6 + part]
      out[part] += (kRe * sRe - kIm * sIm) * cos + (kRe * sIm + kIm * sRe) * sin
    }
  }
  return out
}

// How a still quadrupole round a hole without spin bends a ray, against flat space's closed form, as five
// functions of w = M / b, measured by following rays through Schwarzschild's metric with the still l = 2 field
// that falls off (scripts/ringdown/bend_curved.mjs, a camera 10^5 M out): the ray's turn toward the hole is
// (4 (2 A I_nn + C I_kk) + 8 P I_nk) / b^3 and across its plane 8 (S I_nt + R I_kt) / b^3, n where it passes
// nearest, k its heading there and t square to both, and A, C and S are 1 in flat space and P and R nought. Each
// is 1 + c_0 w + c_1 w^2 + c_2 g + c_3 g^2 (A, C, S) or the same less the 1 (P, R), g = w / (w_c - w) the photon
// sphere's pole, w_c = M / b_c; least squares from 1.25 shadow radii out, within 0.37% of the traced there
// (scripts/laws/ringing.mjs, "Near a ringing hole"). In the order A, C, S, P, R
export const RING_BEND_FIT = [
  -3.5279, -12.1336, 2.3337, 0.0915,
  -7.0227, -24.0562, 3.3854, 0.2245,
  1.8033, 14.2141, 0.7313, -0.1353,
  -0.8125, -4.4602, -0.0310, -0.0057,
  -5.2672, -19.8932, 1.2213, -0.0365
] as const
// The fit's reach: from here in, toward the shadow, the law's factors are held at their value here
export const RING_BEND_LEAST = 1.25
// Shadow radii from which the law alone bends a struck hole's light: inside, toward the shadow's edge, the oval's
// stretch takes over (composite_shader.ts, the yes over the oval). The still law is 5.4 times flat space's there
export const RING_BEND_JOIN = 1.5
// The shadow's radius b_c in M, and M / b_c
const SHADOW_M = 2 * CRITICAL_IMPACT
const BEND_POLE = 1 / SHADOW_M

function bendPart (k: number, w: number, g: number) {
  return RING_BEND_FIT[4 * k] * w + RING_BEND_FIT[4 * k + 1] * w * w + RING_BEND_FIT[4 * k + 2] * g + RING_BEND_FIT[4 * k + 3] * g * g
}

/**
 * The turn a ringing hole's quadrupole gives the ray through a pixel, in radians: into `out`, toward the hole's
 * direction within the ray's plane (inward), and along t square to that plane (across). The ray leaves the
 * camera theta from the hole (sinT, cosT), `u` = r_s over the camera's distance, along the unit direction
 * (sideX, sideY) of the plane square to the hole's direction (the picture's right and down); I is the
 * quadrupole in M^3 in that plane's right and down and the hole's direction (xx, xy, xz, yy, yz, zz). It passes
 * nearest the hole at b = D sin(theta) / sqrt(1 - 2M / D) along n, leaning from the plane toward the camera
 * by theta less half the hole's own weak bend, 2M / b, and heading along k there. The GLSL's twin
 * (RING_BEND_GLSL), which the mirror row ringBend holds to it.
 */
export function ringBend (
  sinT: number, cosT: number, u: number, sideX: number, sideY: number, I: ArrayLike<number>, out: Float64Array | number[]
) {
  const b = 2 * sinT / (u * Math.sqrt(1 - u))
  const half = 2 / b
  const cosHalf = Math.cos(half)
  const sinHalf = Math.sin(half)
  const cl = cosT * cosHalf + sinT * sinHalf
  const sl = sinT * cosHalf - cosT * sinHalf
  // n, k and t in the plane's right, down and the hole's direction
  const n0 = cl * sideX
  const n1 = cl * sideY
  const n2 = -sl
  const k0 = sl * sideX
  const k1 = sl * sideY
  const k2 = cl
  const t0 = -sideY
  const t1 = sideX
  const In0 = I[0] * n0 + I[1] * n1 + I[2] * n2
  const In1 = I[1] * n0 + I[3] * n1 + I[4] * n2
  const In2 = I[2] * n0 + I[4] * n1 + I[5] * n2
  const Ik0 = I[0] * k0 + I[1] * k1 + I[2] * k2
  const Ik1 = I[1] * k0 + I[3] * k1 + I[4] * k2
  const Ik2 = I[2] * k0 + I[4] * k1 + I[5] * k2
  const nn = In0 * n0 + In1 * n1 + In2 * n2
  const kk = Ik0 * k0 + Ik1 * k1 + Ik2 * k2
  const nk = In0 * k0 + In1 * k1 + In2 * k2
  const nt = In0 * t0 + In1 * t1
  const kt = Ik0 * t0 + Ik1 * t1
  const w = Math.min(1 / b, BEND_POLE / RING_BEND_LEAST)
  const g = w / (BEND_POLE - w)
  const b3 = b * b * b
  out[0] = (4 * (2 * (1 + bendPart(0, w, g)) * nn + (1 + bendPart(1, w, g)) * kk) + 8 * bendPart(3, w, g) * nk) / b3
  out[1] = 8 * ((1 + bendPart(2, w, g)) * nt + bendPart(4, w, g) * kt) / b3
  return out
}

const fitText = (k: number) => `${RING_BEND_FIT[4 * k].toFixed(4)} * w + ${RING_BEND_FIT[4 * k + 1].toFixed(4)} * w * w + ${RING_BEND_FIT[4 * k + 2].toFixed(4)} * g + ${RING_BEND_FIT[4 * k + 3].toFixed(4)} * g * g`

// ringBend in GLSL: psi = (sin theta, cos theta), u = r_s over the camera's distance, side the unit direction on
// the plane square to the hole's direction, the quadrupole I as its diagonal (xx, yy, zz) and the rest (xy, xz,
// yz) in that plane's right and down and the hole's direction; the turn inward and across, in radians
export const RING_BEND_GLSL = `  // The turn a ringing hole's quadrupole gives a ray (ringBend in ring_modes.ts): toward the hole's direction
  // within the ray's plane, and across it, in radians; I in M^3 in the plane's right and down and the hole's
  // direction, its diagonal and its rest (xy, xz, yz)
  vec2 ringBend (vec2 psi, float u, vec2 side, vec3 diag, vec3 rest) {
    float b = 2.0 * psi.x / (u * sqrt(1.0 - u));
    float halfBend = 2.0 / b;
    float cosHalf = cos(halfBend);
    float sinHalf = sin(halfBend);
    float cl = psi.y * cosHalf + psi.x * sinHalf;
    float sl = psi.x * cosHalf - psi.y * sinHalf;
    vec3 n = vec3(cl * side, -sl);
    vec3 k = vec3(sl * side, cl);
    vec3 t = vec3(-side.y, side.x, 0.0);
    // I's rows
    vec3 Ix = vec3(diag.x, rest.x, rest.y);
    vec3 Iy = vec3(rest.x, diag.y, rest.z);
    vec3 Iz = vec3(rest.y, rest.z, diag.z);
    vec3 In = vec3(dot(Ix, n), dot(Iy, n), dot(Iz, n));
    vec3 Ik = vec3(dot(Ix, k), dot(Iy, k), dot(Iz, k));
    float w = min(1.0 / b, ${(BEND_POLE / RING_BEND_LEAST).toFixed(8)});
    float g = w / (${BEND_POLE.toFixed(8)} - w);
    float b3 = b * b * b;
    float inward = (4.0 * (2.0 * (1.0 + ${fitText(0)}) * dot(In, n) + (1.0 + ${fitText(1)}) * dot(Ik, k))
      + 8.0 * (${fitText(3)}) * dot(In, k)) / b3;
    float across = 8.0 * ((1.0 + ${fitText(2)}) * dot(In, t) + (${fitText(4)}) * dot(Ik, t)) / b3;
    return vec2(inward, across);
  }`

// The struck hole's shape at a moment about its spin: for m = 0, 1 and 2 the complex W_lm of its l = 2 and 4
// parts, Re sum W_lm Y_lm, each pair of terms m and -m in one (W_m = w_m + (-1)^m conj w_-m), real then imaginary
const turning = new Float64Array(12)
// Y_lm = (its norm) g(x) (u + i v)^m about the frame (e1, e2, k), x = n.k, u = n.e1, v = n.e2, Condon and
// Shortley's: the norms of l = 2, then l = 4, m = 0 to 2
const Y2_0 = Math.sqrt(5 / Math.PI) / 4
const Y2_1 = -Math.sqrt(15 / (2 * Math.PI)) / 2
const Y2_2 = Math.sqrt(15 / (2 * Math.PI)) / 4
const Y4_0 = 3 / (16 * Math.sqrt(Math.PI))
const Y4_1 = -3 * Math.sqrt(5 / Math.PI) / 8
const Y4_2 = 3 * Math.sqrt(5 / (2 * Math.PI)) / 8
// A shape of l = 2 and 4 holds the harmonics 0, 2 and 4 of the angle round a plane through the hole, and no
// other: five angles over half a turn, psi_k = k pi / 5, take them apart exactly, by the cosines and sines of
// 2 psi_k and 4 psi_k
const OVAL_ANGLES = 5
const ANGLE_COS = Float64Array.from({ length: OVAL_ANGLES }, (_, k) => Math.cos(Math.PI * k / OVAL_ANGLES))
const ANGLE_SIN = Float64Array.from({ length: OVAL_ANGLES }, (_, k) => Math.sin(Math.PI * k / OVAL_ANGLES))
const TWICE_COS = Float64Array.from({ length: OVAL_ANGLES }, (_, k) => Math.cos(2 * Math.PI * k / OVAL_ANGLES))
const TWICE_SIN = Float64Array.from({ length: OVAL_ANGLES }, (_, k) => Math.sin(2 * Math.PI * k / OVAL_ANGLES))
const FOUR_COS = Float64Array.from({ length: OVAL_ANGLES }, (_, k) => Math.cos(4 * Math.PI * k / OVAL_ANGLES))
const FOUR_SIN = Float64Array.from({ length: OVAL_ANGLES }, (_, k) => Math.sin(4 * Math.PI * k / OVAL_ANGLES))

/**
 * The struck hole's shape `t` seconds after the strike around the plane with the unit directions `a` and `b`,
 * its l = 2 and l = 4 parts, as the share of its radius at the angle psi from a toward b: h0 + sum_k Re(h_k e^{i
 * k psi}), the eleven numbers times `scale` added into `out` from `offset` (the picture's oval, beside the
 * merger's): h_0, h_2 and h_4, the odd ones nought. Its l = 2 part is ringShape's read along the plane; nothing
 * before the strike. Some 1 us of the main thread, as the l = 2 forms it took the place of, the plane still or
 * moving, where folding by Wigner's rotation (merger_ring.ts) takes 40 each time the plane moves.
 */
export function ringOval (
  ring: Ring, t: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number,
  scale: number, out: Float64Array | Float32Array, offset: number
) {
  if (!ring.rings || !(t > 0) || scale === 0) return out
  turning.fill(0)
  for (let term = 0; term < RING_TONES; term++) {
    const fade = Math.exp(-ring.fade[term] * t)
    const cos = fade * Math.cos(ring.pitch[term] * t)
    const sin = fade * Math.sin(ring.pitch[term] * t)
    // w = level e^{-i w t} in Y_2m, and w times the share in Y_4m
    const lRe = ring.level[2 * term]
    const lIm = ring.level[2 * term + 1]
    const zRe = lRe * cos + lIm * sin
    const zIm = lIm * cos - lRe * sin
    const sRe = ring.share[2 * term]
    const sIm = ring.share[2 * term + 1]
    const fRe = zRe * sRe - zIm * sIm
    const fIm = zRe * sIm + zIm * sRe
    const mode = RING_M[term]
    const m = Math.abs(mode)
    // A term of -m joins its m as (-1)^m conj
    const sign = mode >= 0 ? 1 : (m % 2 === 0 ? 1 : -1)
    const flip = mode >= 0 ? 1 : -sign
    turning[4 * m] += sign * zRe
    turning[4 * m + 1] += flip * zIm
    turning[4 * m + 2] += sign * fRe
    turning[4 * m + 3] += flip * fIm
  }
  // The plane's directions in the spin's frame
  const f = ring.frame
  const a1 = ax * f[0] + ay * f[1] + az * f[2]
  const a2 = ax * f[3] + ay * f[4] + az * f[5]
  const a3 = ax * f[6] + ay * f[7] + az * f[8]
  const b1 = bx * f[0] + by * f[1] + bz * f[2]
  const b2 = bx * f[3] + by * f[4] + bz * f[5]
  const b3 = bx * f[6] + by * f[7] + bz * f[8]
  let h0 = 0
  let h2Re = 0
  let h2Im = 0
  let h4Re = 0
  let h4Im = 0
  for (let k = 0; k < OVAL_ANGLES; k++) {
    const u = a1 * ANGLE_COS[k] + b1 * ANGLE_SIN[k]
    const v = a2 * ANGLE_COS[k] + b2 * ANGLE_SIN[k]
    const x = a3 * ANGLE_COS[k] + b3 * ANGLE_SIN[k]
    const xx = x * x
    // (u + i v)^2
    const pRe = u * u - v * v
    const pIm = 2 * u * v
    // Re sum (W2_m g2_m + W4_m g4_m) (u + i v)^m
    const g0 = Y2_0 * (3 * xx - 1)
    const k0 = Y4_0 * ((35 * xx - 30) * xx + 3)
    const g1 = Y2_1 * x
    const k1 = Y4_1 * (7 * xx - 3) * x
    const g2 = Y2_2
    const k2 = Y4_2 * (7 * xx - 1)
    const c1Re = turning[4] * g1 + turning[6] * k1
    const c1Im = turning[5] * g1 + turning[7] * k1
    const c2Re = turning[8] * g2 + turning[10] * k2
    const c2Im = turning[9] * g2 + turning[11] * k2
    const value = turning[0] * g0 + turning[2] * k0 + c1Re * u - c1Im * v + c2Re * pRe - c2Im * pIm
    h0 += value
    h2Re += value * TWICE_COS[k]
    h2Im -= value * TWICE_SIN[k]
    h4Re += value * FOUR_COS[k]
    h4Im -= value * FOUR_SIN[k]
  }
  out[offset] += scale * h0 / OVAL_ANGLES
  out[offset + 3] += scale * 2 * h2Re / OVAL_ANGLES
  out[offset + 4] += scale * 2 * h2Im / OVAL_ANGLES
  out[offset + 7] += scale * 2 * h4Re / OVAL_ANGLES
  out[offset + 8] += scale * 2 * h4Im / OVAL_ANGLES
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

// The numbers of the ringing a frame reads: since the strike and the merger (in the merger's unit), the merger's
// ringing of the light and the most of its oval
export interface RingingNow {
  sinceRing: number
  sinceMerger: number
  mergerUnit: number
  ringing: number
  mergerMost: number
}

// A struck hole's ringing and the horizon's shape as a frame lays them, in the plane `ringPlane` the ringing oval
// lies in, about the spin as the camera sees it (`sceneRight`, `sceneUp`, `sceneToward`; the hole's own tilt and
// axis while it has none): the ring's swing into `own.ringdown`, the horizon's harmonics into `holeShape`
// (`struckShape`, `ringNow` and `ringRead` scratch), and the ring's light returned
export function layRinging (
  struck: Ring, ringTiming: { frequency: number, decay: number }, ringPlane: ArrayLike<number>, ringNow: Float64Array,
  ringRead: Float64Array, holeShape: Float64Array, struckShape: Float64Array, pairOval: Float64Array, merged: MergerRing,
  seenTurn: ArrayLike<number>, own: { ringdown: number },
  state: { ringdownAmplitude: number, ringFormed: number, ringFlicker: number }, ringings: RingingNow, spin: number,
  sceneRight: number, sceneUp: number, sceneToward: number, ownTilt: number, ownAxis: number
): number {
  const { sinceRing, sinceMerger, mergerUnit, ringing, mergerMost } = ringings
  // A struck hole rings in its five tones about its spin as it now stands (ring_modes.ts): the strike pushes
  // the horizon toward an oval in this plane, long along its first direction, and each tone takes its part.
  // Without spin the oval swings along the plane's first direction and across, as a bell does
  const struckAxis = Math.hypot(sceneRight, sceneUp, sceneToward)
  strikeRing(
    struck, spin,
    struckAxis > 0 ? sceneRight / struckAxis : -Math.sin(ownTilt) * Math.sin(ownAxis),
    struckAxis > 0 ? -sceneUp / struckAxis : -Math.sin(ownTilt) * Math.cos(ownAxis),
    struckAxis > 0 ? -sceneToward / struckAxis : -Math.cos(ownTilt),
    ringPlane[0], ringPlane[1], ringPlane[2], ringPlane[3], ringPlane[4], ringPlane[5],
    2 * Math.PI * ringTiming.frequency, 1 / ringTiming.decay
  )
  ringShape(struck, sinceRing, ringNow)
  // The ring's light flickers with the oval's swing along the strike's own, and with the merger's
  shapeForm(ringNow, ringPlane[0], ringPlane[1], ringPlane[2], ringPlane[3], ringPlane[4], ringPlane[5], ringRead, 0)
  const ringdown = state.ringdownAmplitude * 0.5 * (ringRead[0] - ringRead[2]) + ringing
  const ringPower = state.ringFormed * Math.max(1 + state.ringFlicker * ringdown, 0)
  own.ringdown = ringdown
  // The horizon's shape on the picture as harmonics of its angle (holeShape: the mean, then h_1 to h_5): Wobble
  // Size times the struck hole's shape, its l = 2 and l = 4 parts about its spin (ringOval), the pair's oval as
  // they close, and once they are one the merger's modes, Merger Oval times their share of the radius
  holeShape.fill(0)
  if (mergerMost !== 0) {
    mergerShape(merged, sinceMerger / mergerUnit, seenTurn[0], seenTurn[1], seenTurn[2], seenTurn[3], seenTurn[4], seenTurn[5], mergerMost, holeShape, 0)
  }
  struckShape.fill(0)
  ringOval(struck, sinceRing, seenTurn[0], seenTurn[1], seenTurn[2], seenTurn[3], seenTurn[4], seenTurn[5], state.ringdownAmplitude, struckShape, 0)
  for (let part = 0; part < holeShape.length; part++) holeShape[part] += struckShape[part]
  // xx n.x^2 + xy n.x n.y + yy n.y^2 = (xx + yy) / 2 + Re((xx - yy - i xy) / 2 (n.x + i n.y)^2)
  shapeForm(pairOval, seenTurn[0], seenTurn[1], seenTurn[2], seenTurn[3], seenTurn[4], seenTurn[5], ringRead, 0)
  holeShape[0] += 0.5 * (ringRead[0] + ringRead[2])
  holeShape[3] += 0.5 * (ringRead[0] - ringRead[2])
  holeShape[4] -= 0.5 * ringRead[1]
  return ringPower
}

// A ringdown wobble smaller than this share of the radius no longer shows, so the oval is switched off
const MIN_HOLE_OVAL = 1e-4

// What the composite is handed of the ringing horizon (CompositeSettings of particle_renderer.ts holds it)
export interface HoleRingLaid {
  holeOval: Float32Array
  ringBend: Float32Array
}

/**
 * Lays the ringing horizon's oval and the struck hole's quadrupole bend on the composite and says whether the
 * horizon is an oval: `horizon` the shadow's radius on the screen, `since` seconds since the strike, `wobble`
 * Wobble Size, `holeShape` the horizon's harmonics, `struckShape` the struck hole's, `quad` scratch for its
 * quadrupole, `seenTurn` the camera's right, down and ahead in the scene.
 */
export function layHoleRing (
  composite: HoleRingLaid, struck: Ring, horizon: number, since: number, wobble: number,
  holeShape: Float64Array, struckShape: Float64Array, quad: Float64Array, seenTurn: ArrayLike<number>
) {
  // The ringing horizon's shape, its harmonics worked out on the picture
  let shaped = 0
  for (let part = 0; part < holeShape.length; part++) shaped += Math.abs(holeShape[part])
  const oval = horizon > 0 && shaped > MIN_HOLE_OVAL
  for (let part = 0; part < holeShape.length; part++) composite.holeOval[part] = oval ? holeShape[part] : 0
  // The struck hole's quadrupole in the camera's right, down and ahead, Wobble Size times its own, M^3 (xx,
  // yy, zz, then xy, xz, yz), and its part of the oval (the mean, h_2 and h_4), which the composite lets go
  // where the quadrupole's bend takes over (ringBend in ring_modes.ts); all nought while it does not ring
  const bent = composite.ringBend
  bent.fill(0)
  if (oval && struck.rings && since > 0 && wobble !== 0) {
    ringQuadrupole(struck, since, quad)
    const q = quad
    for (let row = 0; row < 3; row++) {
      for (let col = row; col < 3; col++) {
        const ax = seenTurn[3 * row]
        const ay = seenTurn[3 * row + 1]
        const az = seenTurn[3 * row + 2]
        const bx = seenTurn[3 * col]
        const by = seenTurn[3 * col + 1]
        const bz = seenTurn[3 * col + 2]
        const value = wobble * (
          ax * (q[0] * bx + q[1] * by + q[2] * bz) + ay * (q[1] * bx + q[3] * by + q[4] * bz) + az * (q[2] * bx + q[4] * by + q[5] * bz))
        bent[row === col ? row : row + col + 2] = value
      }
    }
    bent[6] = struckShape[0]
    bent[7] = struckShape[3]
    bent[8] = struckShape[4]
    bent[9] = struckShape[7]
    bent[10] = struckShape[8]
  }
  return oval
}
