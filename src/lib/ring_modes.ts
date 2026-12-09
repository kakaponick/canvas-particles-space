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
// The hole two leave as they become one rings in the same five (turnRing): it starts drawn out along the line
// the two stood on and turning the way they circled, the m = 2 mode about the orbit's axis, and that oval is
// split into the modes about the hole's own spin by the rotation from the one axis to the other (Wigner's),
// each part ringing on in its own tone. Its spin leans from the orbit's axis as far as the holes' own spins
// lay across the orbit, and the more it leans the less of the ringing m = 2 carries: cos^4 of half the angle.
//
// A term is a tone, w = pitch - i fade, and a complex shape E of the horizon: the oval t seconds after the
// strike is Re sum E e^{-i w t}, a share of the radius for each unit of Wobble Size. The oval, the sky's wave
// and the sheet's wave each read the terms along their own two directions (ringShape and shapeForm, ringForms,
// ringWaveForms), and the shaders sum them by ringTone (RING_GLSL).
//
// The shape of each mode is a hole's without spin: a simplification, taken on 09.12.2026 by the operator's
// standing word (CLAUDE.md, "Working here": a decision is taken as recommended). What it leaves out: a
// spinning hole's modes are spin-weighted spheroidal harmonics, which mix the l = 2 shape with l = 3 and higher
// by a share that grows with a w; here each keeps the spherical l = 2 shape and its tone alone follows the
// spin. Where it stops holding: the part beyond l = 2 that the strongest mode, l = m = 2, carries is 0.06% of
// its power at Spin 0.3, 0.3% at 0.6, 1.3% at 0.9, 2.6% at 0.99 and 3.0% at 0.998 (in amplitude 2.4%, 5.7%,
// 11%, 16% and 17%), so the shape holds to a percent of the power up to about 0.85. What nature's law would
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
// work a pixel. The merger's overtones are E12 of docs/physics_plan.md.
import { kerrTone } from './ringdown'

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
}

export function createRing (): Ring {
  return { pitch: new Float64Array(RING_TONES), fade: new Float64Array(RING_TONES), shape: new Float64Array(RING_TONES * 12) }
}

// The tones as the table gives them, and a still hole's
const tone = { pitch: 0, fade: 0 }
const STILL = kerrTone(0, 2, { pitch: 0, fade: 0 })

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
    kerrTone(spin, RING_M[term], tone)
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
  // A hole that does not ring at all (Wobble Length 0) keeps its shape
  ring.shape.fill(0)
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
}

/**
 * Splits into the five terms a hole rings in the ringing of one left turning: the hole two leave as they become
 * one, its horizon drawn out along the unit direction `u` (the line they stood on) and turning about the unit
 * axis `l` at right angles to it (the way they circled), as the m = 2 mode about l turns. `spin` is the hole's
 * a/M about the unit axis `k`; `pitch` and `fade` are strikeRing's. The oval it starts in, uu - ww for w = l x
 * u, is the real part of X = e e for e = u + i w, which turns as m = 2 about l; about k, X is the sum of the
 * five X_m B_m, and each part rings on in its own tone: the rotation from l to k (Wigner's), which leaves m = 2
 * whole where the two axes are one and m = -2 where they are opposed.
 */
export function turnRing (
  ring: Ring, spin: number, kx: number, ky: number, kz: number,
  lx: number, ly: number, lz: number, ux: number, uy: number, uz: number, pitch: number, fade: number
) {
  tune(ring, spin, pitch, fade)
  ring.shape.fill(0)
  if (!(pitch > 0) || !(fade < Infinity)) return
  aboutAxis(kx, ky, kz)
  const wx = ly * uz - lz * uy
  const wy = lz * ux - lx * uz
  const wz = lx * uy - ly * ux
  // e's parts along e1, e2 and k, e_1, e_2 and e_k, each its real (from u) and imaginary (from w) part
  const firstRe = ux * axes[0] + uy * axes[1] + uz * axes[2]
  const firstIm = wx * axes[0] + wy * axes[1] + wz * axes[2]
  const secondRe = ux * axes[3] + uy * axes[4] + uz * axes[5]
  const secondIm = wx * axes[3] + wy * axes[4] + wz * axes[5]
  const axisRe = ux * kx + uy * ky + uz * kz
  const axisIm = wx * kx + wy * ky + wz * kz
  // X's parts along B2, B1, B0 and the conjugates of B1 and B2, which strikeRing's split of a real P gives for
  // a complex X, whose m and -m parts are not each other's conjugates: X_2 = p^2 / 4, X_1 = p e_k / 2, X_0 =
  // e_k^2, X_-1 = q e_k / 2 and X_-2 = q^2 / 4, for p = e_1 - i e_2 and q = e_1 + i e_2
  const pRe = firstRe + secondIm
  const pIm = firstIm - secondRe
  const qRe = firstRe - secondIm
  const qIm = firstIm + secondRe
  setShape(ring, 0, 0.25 * (pRe * pRe - pIm * pIm), 0.5 * pRe * pIm, 1, BASIS_B2, BASIS_B2_IM)
  setShape(ring, 1, 0.5 * (pRe * axisRe - pIm * axisIm), 0.5 * (pRe * axisIm + pIm * axisRe), 1, BASIS_B1, BASIS_B1_IM)
  setShape(ring, 2, axisRe * axisRe - axisIm * axisIm, 2 * axisRe * axisIm, 0, BASIS_B0, BASIS_B0)
  setShape(ring, 3, 0.5 * (qRe * axisRe - qIm * axisIm), 0.5 * (qRe * axisIm + qIm * axisRe), -1, BASIS_B1, BASIS_B1_IM)
  setShape(ring, 4, 0.25 * (qRe * qRe - qIm * qIm), 0.5 * qRe * qIm, -1, BASIS_B2, BASIS_B2_IM)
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
 * Each term read along a plane's two directions `a` and `b`, into `out` from `offset`, RING_TERM_FLOATS a
 * term: its pitch and fade, then xx, xy and yy, each its real then its imaginary part, of n.E.n = xx x^2 + xy
 * x y + yy y^2 for n = x a + y b. The sheet reads the terms so, along its two directions (sheetWave).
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
      out[at + 2 + part] = between(ring.shape, from, ax, ay, az, ax, ay, az)
      out[at + 4 + part] = 2 * between(ring.shape, from, ax, ay, az, bx, by, bz)
      out[at + 6 + part] = between(ring.shape, from, bx, by, bz, bx, by, bz)
    }
  }
}

/**
 * Each term as the sky's wave reads it (WAVES_MAIN in composite_waves.ts), into `out`, RING_TERM_FLOATS a term:
 * the shape turned an eighth of a turn about the facing of the plane F, S (the strike's, or the orbit's of the
 * pair a merged hole was), F toward S, read along the picture's
 * right and down (`right`, `down`: the scene's directions whose parts are those of the picture, seenTurn's
 * first two rows), and the slide across a direction n of the picture it makes, -(2 t.E.t + n.E.n) for t = (-n.y,
 * n.x): the forms of -(M_xx + 2 M_yy) n.x^2 + 2 M_xy n.x n.y - (2 M_xx + M_yy) n.y^2.
 */
export function ringWaveForms (
  ring: Ring, fx: number, fy: number, fz: number, sx: number, sy: number, sz: number,
  rx: number, ry: number, rz: number, dx: number, dy: number, dz: number, out: Float32Array
) {
  // Turning the shape an eighth of a turn about N = F x S reads it along the directions turned back as far
  const nx = fy * sz - fz * sy
  const ny = fz * sx - fx * sz
  const nz = fx * sy - fy * sx
  const cos = Math.SQRT1_2
  const sin = -Math.SQRT1_2
  const rAlong = (rx * nx + ry * ny + rz * nz) * (1 - cos)
  const dAlong = (dx * nx + dy * ny + dz * nz) * (1 - cos)
  const ux = rx * cos + (ny * rz - nz * ry) * sin + nx * rAlong
  const uy = ry * cos + (nz * rx - nx * rz) * sin + ny * rAlong
  const uz = rz * cos + (nx * ry - ny * rx) * sin + nz * rAlong
  const vx = dx * cos + (ny * dz - nz * dy) * sin + nx * dAlong
  const vy = dy * cos + (nz * dx - nx * dz) * sin + ny * dAlong
  const vz = dz * cos + (nx * dy - ny * dx) * sin + nz * dAlong
  for (let term = 0; term < RING_TONES; term++) {
    const at = term * RING_TERM_FLOATS
    out[at] = ring.pitch[term]
    out[at + 1] = ring.fade[term]
    for (let part = 0; part < 2; part++) {
      const from = term * 12 + 6 * part
      const xx = between(ring.shape, from, ux, uy, uz, ux, uy, uz)
      const xy = between(ring.shape, from, ux, uy, uz, vx, vy, vz)
      const yy = between(ring.shape, from, vx, vy, vz, vx, vy, vz)
      out[at + 2 + part] = -(xx + 2 * yy)
      out[at + 4 + part] = 2 * xy
      out[at + 6 + part] = -(2 * xx + yy)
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
 * time before it began (the wave of a merger as it takes over from the pair's) turned back as far and as
 * strong as it began. The GLSL's twin (RING_GLSL), which the mirror row ringTone holds to it.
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
