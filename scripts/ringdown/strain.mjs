#!/usr/bin/env node
// How strong a struck hole's wave is for each tone: the ratio of the strain far away to the horizon's shape,
// solved from Teukolsky's equation for the five l = 2 fundamental tones over the spin, and written into
// src/lib/ring_strain_table.ts, which ring_modes.ts reads once when a hole is struck.
//
//   node scripts/ringdown/strain.mjs          solves the nodes and writes the module
//   node scripts/ringdown/strain.mjs check    the checks alone: spin 0 against Zerilli's function, the axial
//                                             wave's still horizon, the identities' constants
//
// The ratio Q of a tone, its l = 2 strain over its l = 2 shape: far away h = h_+ - i h_x is
// (M / r) sum H_m -2Y_2m at the retarded time u = t - r*, and the horizon's shape, the share of its radius
// that its intrinsic curvature stands for, eps = R^2 dRicci / (2 (l - 1) (l + 2)) with R^2 = r_+^2 + a^2 (a
// surface r = R (1 + eps) of flat space has that curvature), is sum S_m Y_2m at the advanced time v = t + r*,
// in coordinates that ride the horizon's generators; Q = H_m / S_m, a complex number for the tone of m, its
// phase the wave's lag (r* the usual tortoise coordinate, 2M inside its logarithms). The one tensor of
// merger_ring.ts took Q = c_2 = sqrt(6) / 2 at every tone and spin.
//
// The horizon of a spinning hole is not round, and a tone moves its curvature in every l, not in l = 2 alone:
// the same curvature's part in each Y_lm is a share of the radius eps_l = R^2 dRicci_l / (2 (l - 1) (l + 2)),
// and the table holds each tone's eps_4 / eps_2 beside its Q (SHAPE_L_MOST), which ring_modes.ts lays into the
// oval on the picture. Its odd l are nought, which build() checks on every node.
//
// How it is solved, M = 1, signature (-+++), the Kinnersley tetrad as Dolan, Kavanagh and Wardell give it
// (arXiv:2403.20311, section 1: psi_0 = C(l, m, l, m), psi_4 = C(n, mbar, n, mbar), zeta = r - i a cos theta):
// 1. The tone and its separation constant by Leaver's continued fractions (leaver.mjs), and its radial and
//    angular functions of spin weight -2 by the minimal solutions of the same recurrences. A real
//    perturbation that rings in a tone holds two Teukolsky modes: the tone (m, omega) and its mirror
//    (-m, -conj omega), zeta^4 psi_4 = A R S e^{-i omega t + i m phi} + B conj(R) S' e^{i conj(omega) t - i m phi}.
// 2. Far away psi_4 = -(1/2) d^2 h / dt^2 (n = (d_t - d_r) / 2 there), so r h = 2 psi_4 r / omega^2 for each.
//    The strike is taken as one whose wave is electric, the TT part of a real symmetric tensor as the scene
//    draws it: H_{-m} = (-1)^m conj(H_m), which ties B to A (without spin, a polar wave, Zerilli's).
// 3. psi_0 of the same perturbation by the Teukolsky-Starobinsky identity in its field form (their eq. 1.25a):
//    l^4 zeta^4 psi_4 = (1/4) L_{-1} L_0 L_1 L_2 psi_0 - 3 M d_t conj(psi_0). Its radial part is D_0^4 R, its
//    angular parts are solved here (L_n and its adjoint on spin-weighted harmonics), so that no normalisation
//    is taken on trust.
// 4. On the horizon psi_0 along the Killing generator chi = d_v + Omega_H d_phi (chi = Delta l / (2 (r^2 +
//    a^2)) there) drives the shear, d_v sigma = kappa sigma - psi_0, and the shear the intrinsic metric along
//    the generators, d_v q_AB = 2 sigma_AB: the expansion stays nought to first order, so the trace stays still.
// 5. The curvature's change is D^A D^B dq_AB on the horizon's cross-section, ds^2 = Sigma_+ dtheta^2 +
//    (r_+^2 + a^2)^2 sin^2 theta / Sigma_+ dphi^2: ethbar ethbar of dq's part along mbar mbar and eth eth of its
//    part along m m, eth that surface's own.
// Without spin the same ratio is solved a second way, from Zerilli's function and the metric in Regge and
// Wheeler's gauge (Hopper and Evans 2010, eq. 52; Martel and Poisson 2005, eq. 82 and 83), the horizon's place
// from the null condition (check()).

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { angularTerms, kerrModes, radialTerms } from './leaver.mjs'
import { TABLE, nodeSpins } from './build.mjs'

// Complex numbers as [re, im]
const re = x => [x, 0]
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const scale = (a, k) => [a[0] * k, a[1] * k]
const conj = a => [a[0], -a[1]]
const div = (a, b) => {
  const d = b[0] * b[0] + b[1] * b[1]
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]
}
const cexp = a => scale([Math.cos(a[1]), Math.sin(a[1])], Math.exp(a[0]))
// x^p for a real x > 0 and a complex p
const rpow = (x, p) => cexp(scale(p, Math.log(x)))
const abs = a => Math.hypot(a[0], a[1])
const I = [0, 1]

// The minimal solution of alpha_n a_{n+1} + beta_n a_n + gamma_n a_{n-1} = 0, a_0 = 1, its ratios from the tail
function minimal ({ alpha, beta, gamma }, terms) {
  const ratio = new Array(terms + 2).fill(re(0))
  for (let n = terms; n >= 1; n--) ratio[n] = div(scale(gamma(n), -1), add(beta(n), mul(alpha(n), ratio[n + 1])))
  const a = [re(1)]
  for (let n = 1; n <= terms; n++) a.push(mul(a[n - 1], ratio[n]))
  return a
}

// ---- Functions of theta: Gauss-Legendre nodes in cos theta, and spin-weighted spherical harmonics ----

// The nodes and weights, Newton's method on Legendre's polynomial
const NODES = 120
export const { X, W } = (() => {
  const x = new Float64Array(NODES)
  const w = new Float64Array(NODES)
  for (let i = 0; i < NODES; i++) {
    let z = Math.cos(Math.PI * (i + 0.75) / (NODES + 0.5))
    let dp = 0
    for (let step = 0; step < 100; step++) {
      let p0 = 1
      let p1 = z
      for (let k = 2; k <= NODES; k++) {
        const p2 = ((2 * k - 1) * z * p1 - (k - 1) * p0) / k
        p0 = p1
        p1 = p2
      }
      dp = NODES * (z * p1 - p0) / (z * z - 1)
      const dz = p1 / dp
      z -= dz
      if (Math.abs(dz) < 1e-16) break
    }
    x[i] = z
    w[i] = 2 / ((1 - z * z) * dp * dp)
  }
  return { X: x, W: w }
})()
export const COS = X
const SIN = X.map(x => Math.sqrt(1 - x * x))
const HALF_SIN = X.map(x => Math.sqrt((1 - x) / 2))
const HALF_COS = X.map(x => Math.sqrt((1 + x) / 2))
// A function on the nodes is an array of NODES complex numbers, e^{i m phi} understood
const grid = f => Array.from(X, f)
const gmap = (f, g) => f.map((v, j) => g(v, j))
// The node at pi - theta
const mirrorIndex = j => NODES - 1 - j

// The greatest l the harmonics hold: 1 / Sigma at the top spin, the most slowly converging factor, to 1e-13
const L_MOST = 40
const LOG_FACTORIAL = (() => {
  const f = [0]
  for (let n = 1; n <= 2 * L_MOST + 4; n++) f.push(f[n - 1] + Math.log(n))
  return f
})()
const choose = (n, k) => (k < 0 || k > n ? 0 : Math.exp(LOG_FACTORIAL[n] - LOG_FACTORIAL[k] - LOG_FACTORIAL[n - k]))

/** sY_lm at the node j and phi = 0, Goldberg's: real. */
export function swsh (s, l, m, j) {
  if (l < Math.abs(s) || l < Math.abs(m)) return 0
  const front = (m % 2 === 0 ? 1 : -1) * Math.exp(0.5 * (LOG_FACTORIAL[l + m] + LOG_FACTORIAL[l - m] - LOG_FACTORIAL[l + s] - LOG_FACTORIAL[l - s])) *
    Math.sqrt((2 * l + 1) / (4 * Math.PI))
  let sum = 0
  for (let r = 0; r <= l - s; r++) {
    const c = choose(l - s, r) * choose(l + s, r + s - m)
    if (c === 0) continue
    const p = 2 * r + s - m
    sum += c * ((l - r - s) % 2 === 0 ? 1 : -1) * HALF_SIN[j] ** (2 * l - p) * HALF_COS[j] ** p
  }
  return front * sum
}
// The harmonics of each spin and m on the nodes, laid once
const TABLES = new Map()
export function harmonics (s, m) {
  const key = `${s},${m}`
  if (!TABLES.has(key)) {
    // sY_lm is (1 - x)^{a/2} (1 + x)^{b/2} P_n^(a,b)(x), a = |m + s|, b = |m - s|, n = l - max(|m|, |s|), up to
    // its norm and sign: Jacobi's polynomials by their recurrence, which holds every l, normed on the nodes and
    // signed as Goldberg's sum, whose cancellations lose digits past l of some twenty but never its sign
    const least = Math.max(Math.abs(s), Math.abs(m))
    const ja = Math.abs(m + s)
    const jb = Math.abs(m - s)
    const rows = []
    let before = null
    let last = null
    for (let n = 0; n <= L_MOST - least; n++) {
      const p = Float64Array.from(X, (x, j) => {
        if (n === 0) return 1
        if (n === 1) return (ja + 1) + (ja + jb + 2) * (x - 1) / 2
        const k = 2 * n + ja + jb
        return ((k - 1) * (k * (k - 2) * x + ja * ja - jb * jb) * last[j] - 2 * (n + ja - 1) * (n + jb - 1) * k * before[j]) / (2 * n * (n + ja + jb) * (k - 2))
      })
      before = last
      last = p
      const row = Float64Array.from(X, (x, j) => (1 - x) ** (ja / 2) * (1 + x) ** (jb / 2) * p[j])
      let norm = 0
      let sign = 0
      for (let j = 0; j < NODES; j++) {
        norm += 2 * Math.PI * W[j] * row[j] * row[j]
        sign += W[j] * row[j] * swsh(s, least + n, m, j)
      }
      const k = (sign < 0 ? -1 : 1) / Math.sqrt(norm)
      rows.push(row.map(v => v * k))
    }
    TABLES.set(key, { least, rows })
  }
  return TABLES.get(key)
}
/** The coefficients of f e^{i m phi} of spin s on sY_lm, from l = max(|s|, |m|) up. */
export function coefficients (f, s, m) {
  const { least, rows } = harmonics(s, m)
  const c = rows.map(row => {
      let c0 = 0
      let c1 = 0
      for (let j = 0; j < NODES; j++) {
        const k = 2 * Math.PI * W[j] * row[j]
        c0 += k * f[j][0]
        c1 += k * f[j][1]
      }
      return [c0, c1]
  })
  // The nodes round each value to 1e-16 of the largest, which raising and lowering would lift by l a step at
  // the high l where the function itself has long faded: what lies below 1e-13 of the largest is dropped
  const top = Math.max(...c.map(abs))
  return { least, c: c.map(v => (abs(v) < 1e-13 * top ? re(0) : v)) }
}
function synthesis (c, least, s, m) {
  const table = harmonics(s, m)
  return grid((_, j) => {
    let v = re(0)
    for (let i = 0; i < c.length; i++) {
      const l = least + i
      if (l < table.least) continue
      v = add(v, scale(c[i], table.rows[l - table.least][j]))
    }
    return v
  })
}
// eth and ethbar of the round sphere, Goldberg's: eth sY_lm = sqrt((l - s)(l + s + 1)) s+1Y_lm, ethbar sY_lm =
// -sqrt((l + s)(l - s + 1)) s-1Y_lm
export function eth (f, s, m) {
  const { least, c } = coefficients(f, s, m)
  return synthesis(c.map((v, i) => scale(v, Math.sqrt(Math.max((least + i - s) * (least + i + s + 1), 0)))), least, s + 1, m)
}
export function ethbar (f, s, m) {
  const { least, c } = coefficients(f, s, m)
  return synthesis(c.map((v, i) => scale(v, -Math.sqrt(Math.max((least + i + s) * (least + i - s + 1), 0)))), least, s - 1, m)
}
/** The coefficient of sY_2m in f e^{i m phi}. */
const onL2 = (f, s, m) => coefficients(f, s, m).c[2 - Math.max(Math.abs(s), Math.abs(m))]

// ---- One Teukolsky mode of spin weight -2 ----

const TERMS_ANGULAR = 80
const TERMS_RADIAL = 60000

/**
 * The mode of l = 2, m and omega (M = 1) with Teukolsky's separation constant A, at spin a: its angular
 * function S(theta) of spin weight -2 on the nodes (Leaver's series, a_0 = 1), and its radial function's
 * amplitudes, R -> G (r - r_+)^{2 - i sigma} at the horizon and R -> Z r^3 e^{i omega r*} far away.
 */
export function mode (a, m, omega, A) {
  const s = -2
  const c = scale(omega, a)
  const k1 = Math.abs(m - s) / 2
  const k2 = Math.abs(m + s) / 2
  const an = minimal(angularTerms(A, c, s, m), TERMS_ANGULAR)
  const S = grid(u => {
    let sum = re(0)
    let power = 1
    for (const coefficient of an) {
      sum = add(sum, scale(coefficient, power))
      power *= 1 + u
    }
    return scale(mul(cexp(scale(c, u)), sum), (1 + u) ** k1 * (1 - u) ** k2)
  })
  // Leaver's radial series in his units, 2M = 1: w = 2 omega, his a = a / 2
  const b = Math.sqrt(1 - a * a)
  const rPlus = 1 + b
  const sigma = div(sub(scale(omega, rPlus), re(a * m / 2)), re(b))
  const rn = minimal(radialTerms(scale(omega, 2), A, a / 2, s, m), TERMS_RADIAL)
  let total = re(0)
  for (const coefficient of rn) total = add(total, coefficient)
  return {
    a, m, omega, A, S, sigma, b, rPlus,
    // R = (r - r_+)^{2 - i sigma} (r - r_-)^{1 + 2 i omega + i sigma} e^{i omega r} sum a_n u^n in M = 1
    G: mul(rpow(2 * b, add(re(1), mul(I, add(scale(omega, 2), sigma)))), cexp(mul(I, scale(omega, rPlus)))),
    Z: mul(rpow(2, mul(I, scale(omega, 2))), total),
    tail: abs(rn[rn.length - 1])
  }
}

// L_n f = f' + Q f + n cot f on f of spin n, -ethbar f - a omega sin f, and its adjoint L_n^+ f = f' - Q f +
// n cot f on f of spin -n, -eth f + a omega sin f; Q = -a omega sin + m / sin
function lower (md, n, f, adjoint) {
  const d = adjoint ? eth(f, -n, md.m) : ethbar(f, n, md.m)
  const k = scale(md.omega, md.a * (adjoint ? 1 : -1))
  return gmap(f, (v, j) => sub(mul(k, scale(v, SIN[j])), d[j]))
}
export const raiseFour = (md, f) => lower(md, -1, lower(md, 0, lower(md, 1, lower(md, 2, f, true), true), true), true)
export const lowerFour = (md, f) => lower(md, -1, lower(md, 0, lower(md, 1, lower(md, 2, f, false), false), false), false)

// The constant k of f = k g, by least squares, and how far f is from it
export function ratioOf (f, g) {
  let top = re(0)
  let bottom = 0
  for (let j = 0; j < NODES; j++) {
    top = add(top, mul(f[j], conj(g[j])))
    bottom += abs(g[j]) ** 2
  }
  const k = scale(top, 1 / bottom)
  let miss = 0
  let size = 0
  for (let j = 0; j < NODES; j++) {
    miss = Math.max(miss, abs(sub(f[j], mul(k, g[j]))))
    size = Math.max(size, abs(f[j]))
  }
  return { k, miss: miss / size }
}

/**
 * The ratio of strain to shape of the tone l = 2, m at spin a, whose omega and A (Teukolsky's separation
 * constant of spin weight -2) are given, for a strike whose wave is electric (or magnetic, `wave: -1`, which
 * leaves a hole without spin round). Returns Q = H_m / S_m and what the checks read.
 */
export function strainRatio (a, m, omega, A, { wave = 1 } = {}) {
  const one = mode(a, m, omega, A)
  // The mirror (-m, -conj omega), its separation constant conj A: its angular function is conj S(pi - theta),
  // its radial one conj R
  const two = { ...one, m: -m, omega: scale(conj(omega), -1), A: conj(A), S: one.S.map((_, j) => conj(one.S[mirrorIndex(j)])), G: conj(one.G), Z: conj(one.Z) }
  // Spin weight +2: S+ = L^+_{-1} L^+_0 L^+_1 L^+_2 S, and L_{-1} L_0 L_1 L_2 S+ = D S
  const plusOne = raiseFour(one, one.S)
  const plusTwo = raiseFour(two, two.S)
  const dOne = ratioOf(lowerFour(one, plusOne), one.S)
  const dTwo = ratioOf(lowerFour(two, plusTwo), two.S)
  // conj S+ of the mirror is S of the tone times eta, and the other way about
  const eta = ratioOf(plusTwo.map(conj), one.S)
  const etaTwo = ratioOf(plusOne.map(conj), two.S)
  // The strain's l = 2 parts far away for A = 1, and B from the wave's parity
  const hOne = mul(div(scale(one.Z, 2), mul(omega, omega)), onL2(one.S, -2, m))
  const perB = mul(div(scale(two.Z, 2), mul(two.omega, two.omega)), onL2(two.S, -2, -m))
  const B = div(scale(conj(hOne), wave * (m % 2 === 0 ? 1 : -1)), perB)
  // psi_0 = X R+ S+ e1 + Y R+' S+' e2: A = (D1 / 4) X + 3 i omega eta conj(Y), conj B = (conj D2 / 4) conj Y +
  // 3 i omega conj(eta2) X
  const p = scale(dOne.k, 0.25)
  const q = mul(scale(mul(I, omega), 3), eta.k)
  const r = mul(scale(mul(I, omega), 3), conj(etaTwo.k))
  const s = scale(conj(dTwo.k), 0.25)
  const det = sub(mul(p, s), mul(q, r))
  const X = div(sub(s, mul(q, conj(B))), det)
  const Ybar = div(sub(mul(p, conj(B)), r), det)
  // On the horizon: R+ = D_0^4 R -> G prod (2 - j - 2 i sigma) (r - r_+)^{-2 - i sigma}, psi_0 along chi takes
  // (Delta / (2 (r^2 + a^2)))^2, and e^{-i omega t + i m phi} (r - r_+)^{-i sigma} goes to e^{-i omega v + i m
  // phitilde} times a phase of the coordinates' constants
  const { b, rPlus } = one
  const gap = 2 * b
  const twoMr = 2 * rPlus
  let gamma = re(1)
  for (let j = 0; j < 4; j++) gamma = mul(gamma, sub(re(2 - j), scale(mul(I, one.sigma), 2)))
  const rMinus = 1 - b
  const tortoise = rPlus - (2 * rPlus / gap) * Math.log(2) - (2 * rMinus / gap) * Math.log(gap / 2)
  const phase = cexp(add(mul(I, scale(omega, tortoise)), [0, m * (a / gap) * Math.log(gap)]))
  const onHorizon = scale(mul(mul(one.G, gamma), phase), gap * gap / (4 * twoMr * twoMr))
  // d_v sigma = kappa sigma - psi_0 and d_v dq = 2 sigma, d_v -> -i k along the generators
  const omegaH = a / twoMr
  const kappa = gap / (2 * twoMr)
  const k = sub(omega, re(m * omegaH))
  // dq-hat = m^A m^B dq_AB = 2 i sigma / k, sigma = -psi_0 / (-i k - kappa) = psi_0 / (i k + kappa)
  const shear = mul(div(mul(I, re(2)), mul(k, add(mul(I, k), re(kappa)))), onHorizon)
  const dqOne = plusOne.map(v => mul(mul(shear, X), v))
  const dqTwo = one.S.map(v => mul(mul(shear, Ybar), mul(eta.k, v)))
  // The curvature's change, D^A D^B of dq_AB = dqOne mbar_A mbar_B + dqTwo m_A m_B, e^{i m phi}
  const curvature = divDiv(a, rPlus, m, dqOne, dqTwo)
  const { least, c } = coefficients(curvature, 0, m)
  const onTwo = c[2 - least]
  // Each l's share of the radius, eps_l = R^2 dRicci_l / (2 (l - 1) (l + 2)), and against l = 2's
  const shapeOn = l => (l - least < c.length ? scale(c[l - least], twoMr / (2 * (l - 1) * (l + 2))) : re(0))
  const eps = shapeOn(2)
  const shares = Array.from({ length: L_MOST + 1 }, (_, l) => (l < 3 ? re(l === 2 ? 1 : 0) : div(shapeOn(l), eps)))
  let rest = 0
  c.forEach((v, i) => { if (i !== 2 - least) rest += abs(v) ** 2 })
  // What the table leaves out of the shape, past SHAPE_L_MOST: its amplitude against l = 2's
  let beyond = 0
  for (let l = SHAPE_L_MOST + 1; l <= L_MOST; l++) beyond += abs(shares[l]) ** 2
  return {
    Q: div(hOne, eps), H: hOne, eps, curvature, shares,
    checks: { dOne, dTwo, eta, etaTwo, tail: one.tail, rest: Math.sqrt(rest) / abs(onTwo), beyond: Math.sqrt(beyond) }
  }
}

// D^A D^B T_AB on the horizon's cross-section for T_AB = f mbar_A mbar_B + g m_A m_B, all e^{i m phi}, m the
// Kinnersley m there, (d_theta + i Sigma / (P sin) d_phi) / (sqrt 2 zetabar), P = r_+^2 + a^2. Against the
// orthonormal dyad m_o = (e_theta + i e_phi) / sqrt 2, m = e^{-i gamma} m_o with e^{-i gamma} = zeta / sqrt Sigma;
// on the surface, eth_o eta = (-eth eta + (a^2 m / P) sin eta - s a^2 cos sin eta / Sigma) / sqrt(2 Sigma) and
// ethbar_o eta = (-ethbar eta - (a^2 m / P) sin eta + s a^2 cos sin eta / Sigma) / sqrt(2 Sigma), eth the round
// sphere's; and D^A D^B T_AB = ethbar_o^2 (T m_o m_o) + eth_o^2 (T mbar_o mbar_o)
function divDiv (a, rPlus, m, f, g) {
  const P = 2 * rPlus
  const sigma = X.map(u => rPlus * rPlus + a * a * u * u)
  const step = (eta, s, raise) => {
    const d = raise ? eth(eta, s, m) : ethbar(eta, s, m)
    const sign = raise ? 1 : -1
    return gmap(eta, (v, j) => scale(add(scale(d[j], -1), scale(v, sign * (a * a * m / P) * SIN[j] - sign * s * a * a * X[j] * SIN[j] / sigma[j])), 1 / Math.sqrt(2 * sigma[j])))
  }
  // T m_o m_o = f e^{2 i gamma} = f zetabar^2 / Sigma, T mbar_o mbar_o = g zeta^2 / Sigma
  const fo = gmap(f, (v, j) => scale(mul(v, mul([rPlus, a * X[j]], [rPlus, a * X[j]])), 1 / sigma[j]))
  const go = gmap(g, (v, j) => scale(mul(v, mul([rPlus, -a * X[j]], [rPlus, -a * X[j]])), 1 / sigma[j]))
  const down = step(step(fo, 2, false), 1, false)
  const up = step(step(go, -2, true), -1, true)
  return gmap(down, (v, j) => add(v, up[j]))
}

// ---- Without spin, a second way: Zerilli's function and the metric in Regge and Wheeler's gauge ----

/** The ratio of strain to shape of the polar l = 2 tone without spin, from Zerilli's function. */
export function zerilliRatio (omega) {
  const lam = 2
  const Lam = r => lam + 3 / r
  const f = r => 1 - 2 / r
  const Afn = r => (lam * (lam + 1) + 3 / r * (lam + 2 / r)) / (r * Lam(r))
  const Vf = r => (2 * lam * lam * (lam + 1 + 3 / r) + 18 / (r * r) * (lam + 1 / r)) / (r * r * Lam(r) ** 2)
  // Psi = e^{-i omega r*} phi: (f phi')' - 2 i omega phi' - (V / f) phi = 0, phi regular at the horizon. In
  // x = ln(r - 2) near it, with y = [phi, f phi']: phi_x = (2 + z) y1, (y1)_x = 2 i omega (2 + z) y1 + z (V / f) phi
  const rk4 = (rhs, y, x, h) => {
    const k1 = rhs(x, y)
    const k2 = rhs(x + h / 2, y.map((v, i) => add(v, scale(k1[i], h / 2))))
    const k3 = rhs(x + h / 2, y.map((v, i) => add(v, scale(k2[i], h / 2))))
    const k4 = rhs(x + h, y.map((v, i) => add(v, scale(k3[i], h))))
    return y.map((v, i) => add(v, scale(add(add(k1[i], scale(k2[i], 2)), add(scale(k3[i], 2), k4[i])), h / 6)))
  }
  const near = (x, y) => {
    const z = Math.exp(x)
    return [scale(y[1], 2 + z), add(mul(scale(mul(I, omega), 2 * (2 + z)), y[1]), scale(y[0], z * Vf(2 + z)))]
  }
  const out = (r, y) => {
    const phiP = scale(y[1], 1 / f(r))
    return [phiP, add(mul(scale(I, 2), mul(omega, phiP)), scale(y[0], Vf(r)))]
  }
  // At the horizon f phi' -> 0 and (1/2 - 2 i omega) phi' = (V / f) phi
  const phi0 = re(1)
  const slope0 = div(scale(phi0, Vf(2)), sub(re(0.5), mul(scale(I, 2), omega)))
  const z0 = 1e-9
  let y = [add(phi0, scale(slope0, z0)), scale(slope0, z0 / (2 + z0))]
  const steps = 40000
  const h = -Math.log(z0) / steps
  for (let i = 0; i < steps; i++) y = rk4(near, y, Math.log(z0) + i * h, h)
  let r = 3
  const samples = []
  for (const target of [60, 80, 100, 120, 140, 160, 180, 200]) {
    while (r < target - 1e-12) {
      const dh = Math.min(1e-3, target - r)
      y = rk4(out, y, r, dh)
      r += dh
    }
    samples.push([target, y[0]])
  }
  // Far away Psi = Z e^{i omega r*} (1 + c1 / r + ...): Z(r) = phi e^{-2 i omega r*}, extrapolated in 1 / r
  const tortoise = r => r + 2 * Math.log(r / 2 - 1)
  const Z = neville(samples.map(([r, phi]) => [1 / r, mul(phi, cexp(mul(I, scale(omega, -2 * tortoise(r)))))]), 0)
  // At the horizon, Psi = phi e^{-i omega r*}: K = f Psi' + A Psi -> (A - i omega) phi; h_tt = f^2 h_rr =
  // Lam [(lam + 1) Psi / r - K] + r f K' -> Lam [(lam + 1) phi / 2 - K] - 2 i omega K, all e^{-i omega v}
  const K = mul(sub(re(Afn(2)), mul(I, omega)), phi0)
  const htt = add(scale(sub(scale(phi0, (lam + 1) / 2), K), Lam(2)), mul(scale(mul(I, omega), -2), K))
  // The horizon r = 2 + xi: g^{mu nu} N N = 0 gives d_v xi - kappa xi = -h_tt / 2, kappa = 1 / 4
  const xi = div(htt, scale(add(mul(I, omega), re(0.25)), 2))
  // Its intrinsic metric 4 (1 + (xi + K) Y) Omega: the share of the radius (xi + K) / 2
  const eps = scale(add(xi, K), 0.5)
  // h_+ - i h_x = (Psi / r) [Y'' + 3 Y + (m / sin)(Y' - cot Y)] (Martel and Poisson, eq. 82 and 83), for Y = Y_22
  // = sqrt(15 / (32 pi)) sin^2: Y'' + 3 Y + (2 / sin)(Y' - cot Y) = sqrt(15 / (32 pi)) (2 cos^2 - 2 sin^2 + 3
  // sin^2 + 2 cos) = sqrt(15 / (32 pi)) (1 + cos)^2, which is sqrt 6 -2Y_22
  const H = scale(Z, Math.sqrt(6))
  return { Q: div(H, eps), Z, eps, K, xi }
}

// Neville's polynomial through the points [x, complex y], at x0
function neville (pts, x0) {
  const p = pts.map(([, v]) => v)
  const x = pts.map(([u]) => u)
  for (let k = 1; k < p.length; k++) {
    for (let i = p.length - 1; i >= k; i--) {
      p[i] = div(sub(scale(p[i], x0 - x[i - k]), scale(p[i - 1], x0 - x[i])), re(x[i] - x[i - k]))
    }
  }
  return p[p.length - 1]
}

// ---- The table ----

const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.resolve(here, '../../src/lib/ring_strain_table.ts')
export const STRAIN_M = [2, 1, 0, -1, -2]
// The greatest l of the shape the table holds: the picture's oval holds harmonics of its angle up to 5, and a
// shape of l lays harmonics up to l on a plane through the hole, of l's parity alone; odd l are nought (build)
export const SHAPE_L_MOST = 4

/** Each m's tone at each node spin, by Leaver's fractions from spin 0 up, and its ratio. */
export function solveTable (spins = nodeSpins()) {
  const route = [...new Set([...spins, ...Array.from({ length: 100 }, (_, i) => i / 100)])].filter(a => a <= TABLE.top).sort((a, b) => a - b)
  const rows = {}
  for (const m of STRAIN_M) {
    const modes = new Map(kerrModes(route, 2, m, 4000).map(md => [md.spin, md]))
    rows[m] = spins.map(spin => {
      const md = modes.get(spin)
      return { spin, ...strainRatio(spin, m, md.omega, md.A) }
    })
  }
  return rows
}

function build () {
  const spins = nodeSpins()
  const rows = solveTable(spins)
  // Each m's nodes in turn, two numbers a node, from `pick` of a node's row
  const table = (pick, head) => {
    const lines = []
    for (const m of STRAIN_M) {
      const top = pick(rows[m][0])
      lines.push(`  // m = ${m}: at spin ${TABLE.top} ${head} ${top[0].toFixed(8)} ${top[1] < 0 ? '-' : '+'} ${Math.abs(top[1]).toFixed(8)} i`)
      for (let k = 0; k < spins.length; k += 4) {
        lines.push('  ' + rows[m].slice(k, k + 4).map(row => pick(row).map(v => v.toPrecision(11)).join(', ')).join(', ') + ',')
      }
    }
    lines[lines.length - 1] = lines[lines.length - 1].slice(0, -1)
    return lines.join('\n')
  }
  let worst = 0
  let odd = 0
  let beyond = { share: 0, m: 0, spin: 0 }
  for (const m of STRAIN_M) {
    for (const row of rows[m]) {
      worst = Math.max(worst, row.checks.dOne.miss, row.checks.eta.miss, row.checks.etaTwo.miss)
      for (let l = 3; l < row.shares.length; l += 2) odd = Math.max(odd, abs(row.shares[l]))
      if (row.checks.beyond > beyond.share) beyond = { share: row.checks.beyond, m, spin: row.spin }
    }
  }
  // The strike's wave is electric: its shape is the same in the hole's two halves, and holds no odd l but the
  // nodes' rounding, 2e-10 of l = 2's at most (l = 13, m = 2), far below the identities' own miss
  if (odd > 1e-9) throw new Error(`a shape of odd l holds ${odd.toExponential(2)} of l = 2's`)
  const text = `// How strong a struck hole's wave is for each of its tones, and the shape of its horizon, written by
// scripts/ringdown/strain.mjs: never edited by hand (ring_modes.ts reads it). For each l = 2 fundamental tone,
// m = ${STRAIN_M.join(', ')}, solved from Teukolsky's equation at ${TABLE.nodes} Chebyshev nodes in u = sqrt(1 - a) from a = ${TABLE.top}
// to 0, as ringdown_table.ts lays its tones.

// The ratio Q = H_m / S_m of each tone's strain far away, r h / M in -2Y_2m at the retarded time, to its
// horizon's shape, the share of the radius its intrinsic curvature stands for in Y_2m at the advanced time:
// each m's nodes in turn, each node's Q, its real part then its imaginary, node 0 at the top spin
export const RING_STRAIN_RATIOS = [
${table(row => row.Q, 'Q =')}
] as const

// Each tone's shape beyond l = 2: the share of the radius its curvature stands for in Y_4m, against its share in
// Y_2m (complex), laid as Q is. Its share in Y_3m is nought, as in every odd l: the strike's wave is electric,
// its shape the same in the hole's two halves (below ${Math.max(odd, 1e-16).toExponential(0)} of l = 2's on the nodes). Its shares in l = 6 and
// up are not held: at most ${(100 * beyond.share).toFixed(1)}% of l = 2's in amplitude, m = ${beyond.m} at spin ${beyond.spin.toFixed(4)}
export const RING_SHAPE_SHARES = [
${table(row => row.shares[SHAPE_L_MOST], 'l = 4:')}
] as const
`
  fs.writeFileSync(out, text)
  console.log(`Wrote ${path.relative(process.cwd(), out)}: ${STRAIN_M.length} tones of ${spins.length} nodes; the identities hold to ${worst.toExponential(1)} on the nodes; odd l at most ${odd.toExponential(1)} of l = 2; past l = ${SHAPE_L_MOST} at most ${beyond.share.toFixed(4)} (m = ${beyond.m}, spin ${beyond.spin})`)
}

function check () {
  // The harmonics: -2Y_22 against Goldberg's closed form, and ethbar^2 Y_22 = sqrt 24 -2Y_22
  const y22 = grid(u => re(0.25 * Math.sqrt(15 / (2 * Math.PI)) * (1 - u * u)))
  const s22 = grid(u => re(Math.sqrt(5 / (64 * Math.PI)) * (1 + u) ** 2))
  console.log('ethbar^2 Y22 / -2Y22 (sqrt 24 = 4.89898)', ratioOf(ethbar(ethbar(y22, 0, 2), -1, 2), s22))
  const [still] = kerrModes([0], 2, 2, 4000)
  const z = zerilliRatio(still.omega)
  const t = strainRatio(0, 2, still.omega, still.A)
  const axial = strainRatio(0, 2, still.omega, still.A, { wave: -1 })
  console.log('Zerilli Q', z.Q, '|Q|', abs(z.Q), z)
  console.log('Teukolsky Q', t.Q, '|Q|', abs(t.Q), 'apart', abs(sub(t.Q, z.Q)) / abs(z.Q))
  console.log('axial: shape over polar', abs(axial.eps) / abs(t.eps))
  console.log('D at spin 0 (576)', t.checks.dOne, 'eta', t.checks.eta, t.checks.etaTwo, 'tail', t.checks.tail, 'rest', t.checks.rest)
  for (const m of [2, 1, 0, -1, -2]) {
    const [md] = kerrModes([0], 2, m, 4000)
    console.log('m', m, strainRatio(0, m, md.omega, md.A).Q)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'check') check()
  else build()
}
