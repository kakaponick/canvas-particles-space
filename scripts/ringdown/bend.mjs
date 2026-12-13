#!/usr/bin/env node
// How a ringing hole bends light far from it: F9's far part (docs/physics_plan.md). Each l = 2 tone's mass
// quadrupole, from its ratio of strain to shape Q (strain.mjs), and the bend it gives a ray that passes at an
// impact parameter b, worked out two ways: along the ray through the tone's whole linear field, its near zone
// and its wave, and by the closed form that field reduces to.
//
//   node scripts/ringdown/bend.mjs          the far law's numbers: each tone's quadrupole at spins 0 to 0.998,
//                                           its bend at 3 and 10 shadow radii and at the default Einstein ring
//                                           against the uniform stretch the composite draws
//   node scripts/ringdown/bend.mjs check    the closed form against the bend along the ray, spins 0 and 0.9
//
// M = 1, G = c = 1, signature (-+++), the field linear about flat space in harmonic gauge.
//
// 1. A tone's quadrupole. Far away a mass quadrupole I_ij(t) sends r h_ij = 2 d^2 I_ij^TT / dt^2 at the
//    retarded time; in the sector e^{-i omega t}, h_+ - i h_x = h_ij mbar^i mbar^j, mbar = (e_theta - i e_phi)
//    / sqrt 2. The STF tensor Y^{2m}_ij with Y_2m(n) = Y^{2m}_ij n^i n^j gives Y^{2m}_ij mbar^i mbar^j = c_2
//    -2Y_2m, c_2 = sqrt(6) / 2 for every m (a rotation carries one m to the others). A tone whose horizon's
//    shape is eps(n) = E_ij n^i n^j, E = S Y^{2m}, sends r h / M = Q S -2Y_2m (strain.mjs), so its
//    quadrupole is I = kappa E, kappa = -Q / (2 c_2 omega^2), a complex number of M^3 for each tone and spin:
//    the real field's is 2 Re(kappa E e^{-i omega t}) where its shape is 2 Re(E e^{-i omega t}).
// 2. The bend along the ray. A null ray x = b + lambda k, t = t* + lambda turns by dk_a = (1/2) d_a int h_kk
//    dlambda across it (a perpendicular to k), h_kk = h_munu k^mu k^nu the trace-reversed field's, which for
//    a quadrupole outside its source is 2 D_i D_j [I_ij(t - r) / r] with D_i = d_i + k_i d_t
//    (h^00 = 2 d_i d_j (I_ij / r), h^0i = -2 d_j (dI_ij / dt / r), h^ij = 2 d^2 I_ij / dt^2 / r): near zone and
//    wave whole, no expansion in omega r. rayBend integrates it from the strike's front, where the field
//    starts, out to a million b.
// 3. The closed form. D_i = d_i(perpendicular) + k_i d/dlambda, and the parts along the ray are whole
//    derivatives, which end where the field does: the bend is d_a d_b d_c of int I_bc(t* + lambda - r) / r
//    dlambda = int I_bc(t* - tau) dtau / tau (lambda - r = -tau), whose b rides on its outgoing end alone, -2
//    I_bc(t*) ln b. So the bend is a still quadrupole's at the time the ray passes the hole, whatever I does
//    (Damour and Esposito-Farese 1998, gr-qc/9802019: the wave's own 1/r parts cancel along the ray), and the
//    strike's front adds nothing that hangs on b. With T the trace-free part of I on the plane square to the
//    ray and n the direction of b: the bend inward is 8 T_nn / b^3, across it 8 T_nt / b^3 toward t, against
//    the hole's own 4 / b; its share of the hole's is 2 T_nn / b^2.
// 4. An Einstein ring of a source far behind, seen from D, stands where the bend is b / D: the hole's own
//    4 / b falls there as -1 / D, so the ring moves by half the share of the bend, db / b = T_nn / b^2.
//
// What it leaves out (F9's remainder): the hole's own curvature along the ray, a share of order M / b of the
// bend's change (0.1 at 3 shadow radii), the phase the strain takes over r* - r against flat space's
// retarded time, and the whole of the light within some 3 shadow radii, where only the reconstructed metric
// along the ray and the photon sphere's own orbits say how the shadow's edge wobbles.

import process from 'node:process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Complex numbers as [re, im]
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const scale = (a, k) => [a[0] * k, a[1] * k]
const conj = a => [a[0], -a[1]]
const div = (a, b) => {
  const d = b[0] * b[0] + b[1] * b[1]
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]
}
const abs = a => Math.hypot(a[0], a[1])

export const C2 = Math.sqrt(6) / 2
// The shadow's radius, the critical impact parameter, in M
export const SHADOW = 3 * Math.sqrt(3)

/** A tone's quadrupole over its horizon's shape, kappa = -Q / (2 c_2 omega^2), in M^3. */
export function toneQuadrupole (Q, omega) {
  return scale(div(Q, mul(omega, omega)), -1 / (2 * C2))
}

/** The STF tensor of Y_2m (Goldberg's sign, as strain.mjs's swsh): Y_2m(n) = Y_ij n^i n^j, nine complex. */
export function harmonicTensor (m) {
  const plus = [[1, 0], [0, 1], [0, 0]]
  const z = [[0, 0], [0, 0], [1, 0]]
  const outer = (a, b) => {
    const t = []
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) t.push(scale(add(mul(a[i], b[j]), mul(a[j], b[i])), 0.5))
    return t
  }
  const k = Math.abs(m)
  let t
  if (k === 2) t = outer(plus, plus).map(v => scale(v, Math.sqrt(15 / (32 * Math.PI))))
  else if (k === 1) t = outer(plus, z).map(v => scale(v, -Math.sqrt(15 / (8 * Math.PI))))
  else t = outer(z, z).map((v, at) => scale(sub(scale(v, 3), at % 4 === 0 ? [1, 0] : [0, 0]), Math.sqrt(5 / (16 * Math.PI))))
  // Y_{2,-m} = (-1)^m conj(Y_2m)
  return m >= 0 ? t : t.map(v => scale(conj(v), k % 2 === 0 ? 1 : -1))
}

/** A complex tensor contracted with two complex vectors, a^i T_ij b^j. */
export function contract (t, a, b) {
  let s = [0, 0]
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s = add(s, mul(mul(a[i], t[3 * i + j]), b[j]))
  return s
}

/** A 3 x 3 tensor (nine numbers) turned by the rotation R (nine numbers, rows): R T R^T. */
export function turned (t, R) {
  const out = []
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let s = [0, 0]
      for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) s = add(s, scale(t[3 * p + q], R[3 * i + p] * R[3 * j + q]))
      out.push(s)
    }
  }
  return out
}

/**
 * The closed form: the bend of a ray along z passing at (bx, by), from a real quadrupole I (nine numbers) at
 * the time it passes. Returns [dk_x, dk_y], the turn of its direction, and the hole's own for scale.
 */
export function farBend (I, bx, by) {
  const b = Math.hypot(bx, by)
  const n = [bx / b, by / b]
  const P = [[I[0], I[1]], [I[3], I[4]]]
  const tr = P[0][0] + P[1][1]
  const In = [P[0][0] * n[0] + P[0][1] * n[1], P[1][0] * n[0] + P[1][1] * n[1]]
  const Inn = In[0] * n[0] + In[1] * n[1]
  const b3 = b * b * b
  return {
    bend: [0, 1].map(a => (4 * tr * n[a] - 16 * Inn * n[a] + 8 * In[a]) / b3),
    own: [-4 * n[0] / b, -4 * n[1] / b]
  }
}

// h_kk of the quadrupole's field at (x, y, z, t) for k = z, I(u) handing back [I, dI/du, d^2I/du^2] (nine each)
function fieldAlong (quad, x, y, z, t) {
  const r = Math.hypot(x, y, z)
  const parts = quad(t - r)
  if (!parts) return 0
  const [A0, A1, A2] = parts
  const n = [x / r, y / r, z / r]
  const nn = A => {
    let s = 0
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += n[i] * A[3 * i + j] * n[j]
    return s
  }
  const kn = A => A[6] * n[0] + A[7] * n[1] + A[8] * n[2]
  const tr = A => A[0] + A[4] + A[8]
  return 2 * (nn(A2) / r + 3 * nn(A1) / (r * r) + 3 * nn(A0) / (r * r * r) - tr(A1) / (r * r) - tr(A0) / (r * r * r)) -
    4 * (kn(A2) / r + kn(A1) / (r * r)) + 2 * A2[8] / r
}

// Gauss and Legendre's 16 nodes and weights on [-1, 1]
const GAUSS = (() => {
  const N = 16
  const x = []
  const w = []
  for (let i = 0; i < N; i++) {
    let z = Math.cos(Math.PI * (i + 0.75) / (N + 0.5))
    let dp = 0
    for (let step = 0; step < 100; step++) {
      let p0 = 1
      let p1 = z
      for (let k = 2; k <= N; k++) [p0, p1] = [p1, ((2 * k - 1) * z * p1 - (k - 1) * p0) / k]
      dp = N * (z * p1 - p0) / (z * z - 1)
      const dz = p1 / dp
      z -= dz
      if (Math.abs(dz) < 1e-16) break
    }
    x.push(z)
    w.push(2 / ((1 - z * z) * dp * dp))
  }
  return { x, w }
})()

// int h_kk dlambda along the ray through (x, y), from the front (u = t0) to a million b. The ray's retarded
// time is t* - tau, lambda = (b^2 - tau^2) / (2 tau), r = (b^2 + tau^2) / (2 tau), dlambda = r dtau / tau:
// panels of a quarter in ln tau below tau = b, the outgoing leg, and of `panel` M above it, the incoming leg,
// broken where the strike's rise ends, each with Gauss and Legendre's 16 nodes
function alongRay (quad, x, y, tStar, t0, { rise, panel }) {
  const b = Math.hypot(x, y)
  const c = tStar - t0
  if (c <= 0) return 0
  const least = b / 2e6
  const breaks = [...new Set([least, Math.min(b, c), c - rise, c].filter(v => v >= least && v <= c))].sort((p, q) => p - q)
  let sum = 0
  for (let k = 0; k + 1 < breaks.length; k++) {
    const [lo, hi] = [breaks[k], breaks[k + 1]]
    const logged = hi <= b
    const [from, to] = logged ? [Math.log(lo), Math.log(hi)] : [lo, hi]
    const count = Math.max(1, Math.ceil((to - from) / (logged ? 0.25 : panel)))
    const width = (to - from) / count
    for (let p = 0; p < count; p++) {
      for (let i = 0; i < GAUSS.x.length; i++) {
        const v = from + width * (p + (GAUSS.x[i] + 1) / 2)
        const tau = logged ? Math.exp(v) : v
        const lambda = (b * b - tau * tau) / (2 * tau)
        const r = (b * b + tau * tau) / (2 * tau)
        // dlambda = r dtau / tau = r d(ln tau)
        const jac = logged ? r : r / tau
        sum += GAUSS.w[i] * width / 2 * fieldAlong(quad, x, y, lambda, tStar + lambda) * jac
      }
    }
  }
  return sum
}

/** The bend along the ray, (1/2) grad of int h_kk across it, by a five-point difference. */
export function rayBend (quad, bx, by, tStar, t0, { rise = 4, panel = 0.5 } = {}) {
  const b = Math.hypot(bx, by)
  const d = 1e-3 * b
  const grad = (ex, ey) => {
    const J = k => alongRay(quad, bx + k * d * ex, by + k * d * ey, tStar, t0, { rise, panel })
    return (J(-2) - 8 * J(-1) + 8 * J(1) - J(2)) / (12 * d)
  }
  return [0.5 * grad(1, 0), 0.5 * grad(0, 1)]
}

/**
 * A real quadrupole 2 Re(kappa E e^{-i omega (t - t0)}) w(t - t0) for E (nine complex), started by w, a quintic
 * smooth step over `rise` M from t0 whose first two derivatives start at nought, so no shell of the field is
 * a delta. Hands back [I, I', I''] at u, or null before t0.
 */
export function struckQuadrupole (kappa, omega, E, t0, rise) {
  const KE = E.map(v => mul(kappa, v))
  return u => {
    const s = u - t0
    if (s <= 0) return null
    const x = Math.min(s / rise, 1)
    const w = [x ** 3 * (10 - 15 * x + 6 * x * x), x < 1 ? 30 * x * x * (1 - x) ** 2 / rise : 0, x < 1 ? 60 * x * (1 - x) * (1 - 2 * x) / (rise * rise) : 0]
    // e^{-i omega s} and its derivatives
    const e0 = [Math.exp(omega[1] * s) * Math.cos(omega[0] * s), -Math.exp(omega[1] * s) * Math.sin(omega[0] * s)]
    const mi = scale([omega[1], -omega[0]], 1)
    const e1 = mul(mi, e0)
    const e2 = mul(mi, e1)
    const g = [e0, e1, e2]
    // (w e)^(p) = sum C(p, j) w^(j) e^(p - j), real part twice
    const at = p => KE.map(v => {
      let s2 = [0, 0]
      const C = [[1], [1, 1], [1, 2, 1]][p]
      for (let j = 0; j <= p; j++) s2 = add(s2, scale(g[p - j], C[j] * w[j]))
      return 2 * mul(v, s2)[0]
    })
    return [at(0), at(1), at(2)]
  }
}

/** The same quadrupole at u, real, nine numbers. */
export function quadrupoleAt (quad, u) {
  const p = quad(u)
  return p ? p[0] : new Array(9).fill(0)
}

// ---- The far law's numbers ----

export async function tones (spins) {
  const { kerrModes } = await import('./leaver.mjs')
  const { strainRatio, STRAIN_M } = await import('./strain.mjs')
  const route = [...new Set([...spins, ...Array.from({ length: 100 }, (_, i) => i / 100)])].filter(a => a <= 0.999).sort((a, b) => a - b)
  const out = {}
  for (const m of STRAIN_M) {
    const modes = new Map(kerrModes(route, 2, m, 4000).map(md => [md.spin, md]))
    out[m] = spins.map(spin => {
      const md = modes.get(spin)
      return { spin, omega: md.omega, Q: strainRatio(spin, m, md.omega, md.A).Q }
    })
  }
  return out
}

function rotation (tilt, turn) {
  const [ct, st, cp, sp] = [Math.cos(tilt), Math.sin(tilt), Math.cos(turn), Math.sin(turn)]
  // about x by tilt, then about z by turn
  const X = [1, 0, 0, 0, ct, -st, 0, st, ct]
  const Z = [cp, -sp, 0, sp, cp, 0, 0, 0, 1]
  const R = []
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R.push(Z[3 * i] * X[j] + Z[3 * i + 1] * X[3 + j] + Z[3 * i + 2] * X[6 + j])
  return R
}

/** The closed form against the ray, for each tone at spins 0 and 0.9, at 3 and 10 shadow radii. */
export function farAgainstRay (kappa, omega, m, b, { tilt = 0.7, turn = 0.4, angle = 0.9, after = b + 15 } = {}) {
  const E = turned(harmonicTensor(m), rotation(tilt, turn))
  const t0 = 0
  const quad = struckQuadrupole(kappa, omega, E, t0, 4)
  const bx = b * Math.cos(angle)
  const by = b * Math.sin(angle)
  const tStar = t0 + after
  const along = rayBend(quad, bx, by, tStar, t0)
  const closed = farBend(quadrupoleAt(quad, tStar), bx, by).bend
  return { along, closed, apart: Math.hypot(along[0] - closed[0], along[1] - closed[1]) / Math.hypot(...closed) }
}

async function numbers () {
  const spins = [0, 0.6, 0.9, 0.998]
  const all = await tones(spins)
  // The default scene's camera, 28.87 r_s = 57.74 M out, its Einstein ring 3.3419 seen shadow radii
  // (lens_trace.ts's ringRatio, measured at HEAD), the shadow 85.22 px on a 1080p frame
  const D = 2 * 28.867513459481284
  const f = 1 - 2 / D
  const shadowSine = SHADOW * Math.sqrt(f) / D
  const ringTan = 3.34189576801076 * Math.tan(Math.asin(shadowSine))
  const ringB = D * Math.sin(Math.atan(ringTan)) / Math.sqrt(f)
  console.log(`the default Einstein ring passes at b = ${ringB.toFixed(3)} M, ${(ringB / SHADOW).toFixed(3)} shadow radii`)
  console.log('spin   m   |kappa| M^3   arg   share of the bend for an oval of 1 seen face on: at 3, 10 shadow radii, the ring moves')
  for (const spin of spins) {
    for (const m of Object.keys(all).map(Number).sort((a, b) => b - a)) {
      const { omega, Q } = all[m].find(row => row.spin === spin)
      const k = toneQuadrupole(Q, omega)
      const share = b => 2 * abs(k) / (b * b)
      console.log(`${spin.toFixed(3)} ${String(m).padStart(3)}   ${abs(k).toFixed(4).padStart(8)}   ${Math.atan2(k[1], k[0]).toFixed(3).padStart(6)}   ` +
        `${share(3 * SHADOW).toFixed(5)}  ${share(10 * SHADOW).toFixed(6)}  ring ${(share(ringB) / 2).toFixed(5)}`)
    }
  }
}

async function check () {
  const all = await tones([0, 0.9])
  for (const spin of [0, 0.9]) {
    for (const m of [2, 1, 0, -1, -2]) {
      const { omega, Q } = all[m].find(row => row.spin === spin)
      const k = toneQuadrupole(Q, omega)
      for (const radii of [3, 10]) {
        const { along, closed, apart } = farAgainstRay(k, omega, m, radii * SHADOW)
        console.log(`spin ${spin} m ${m} at ${radii} shadow radii: along the ray ${along.map(v => v.toExponential(6)).join(', ')}, closed ${closed.map(v => v.toExponential(6)).join(', ')}, apart ${apart.toExponential(2)}`)
      }
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'check') await check()
  else await numbers()
}
