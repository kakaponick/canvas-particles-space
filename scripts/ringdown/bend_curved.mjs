#!/usr/bin/env node
// How a ringing hole's quadrupole bends light near the hole, where its own curvature along the ray counts: the
// far law of bend.mjs is flat space's, a share of order M / b short; here nature's ray is followed through the
// whole metric round a hole without spin and a still quadrupole, the law the composite reads (ringBend in
// ring_modes.ts, each tone's quadrupole as a still one at the time the ray passes). F9's step 1
// (docs/physics_plan.md).
//
//   node scripts/ringdown/bend_curved.mjs        the still field's vacuum, the five functions the bend takes
//                                                against flat space's closed form, and RING_BEND_FIT afresh
//
// M = 1, G = c = 1. The field is the still l = 2 perturbation of Schwarzschild's metric that falls off far away,
// in Regge and Wheeler's gauge: h_tt = f H Y, h_rr = H Y / f, h_AB = r^2 K Y Omega_AB, Y(n) = E_ij n^i n^j for a
// real trace-free E. H solves the associated Legendre equation of l = 2, m = 2 in x = r - 1 (Hinderer 2008): H =
// N (x^2 - 1) Q_2''(x), whose part that falls off is Q_2's; K' = H' + 2 H / (r (r - 2)) (the tidal field's own
// H = -(r^2 - 2r), K = -(r^2 - 2) keeps it), so K = H + 2 N Q_2'(x). N sets f H Y -> 3 E_nn / r^3 far away,
// the field of a quadrupole I = E (h_tt = -2 Phi, Phi = -(3/2) I_nn / r^3), the far law's I. That it is a
// vacuum to first order is the law's to show (vacuumResidual).
//
// A ray leaves the camera, D out on -z, at the angle theta from the hole toward +x, as the composite's pixel
// does, and is followed through the metric with the field at +eps and -eps to a hundred thousand M; the change of
// the direction it escapes in, over 2 eps, is the bend the field gives it (tracedBend).

import process from 'node:process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SHADOW } from './bend.mjs'

// Q_2(x)'s second derivative for x > 1 as its series in 1 / x: sum_k c_k x^{-(2k+1)}, c_k = 3 / (2k + 1) - 3 +
// 2k, nought for k = 0 and 1 (from Q_2 = (3x^2 - 1) L / 4 - 3x / 2, L = ln((x + 1) / (x - 1))). A ray outside
// the photon sphere keeps x above 2, where 40 terms hold to the last digit
const TERMS = 40
const C = Array.from({ length: TERMS }, (_, k) => 3 / (2 * k + 1) - 3 + 2 * k)
// f H Y -> 3 E_nn / r^3: (x^2 - 1) Q_2'' -> c_2 / x^3 = 1.6 / x^3
const N = 3 / C[2]

/** H, K and their slopes at r. */
export function stillField (r) {
  const x = r - 1
  const inv = 1 / x
  const inv2 = inv * inv
  let q1 = 0
  let q2 = 0
  let q3 = 0
  // x^{-(2k+1)} from k = 2
  let power = inv2 * inv2 * inv
  for (let k = 2; k < TERMS; k++) {
    q1 -= C[k] * power * x / (2 * k)
    q2 += C[k] * power
    q3 -= C[k] * (2 * k + 1) * power * inv
    power *= inv2
  }
  const H = N * (x * x - 1) * q2
  const dH = N * (2 * x * q2 + (x * x - 1) * q3)
  return { H, dH, K: H + 2 * N * q1, dK: dH + 2 * N * q2 }
}

// The metric as g_tt, A and B (g_ij = A n_i n_j + B (delta_ij - n_i n_j)) at r for the field's Y and eps
function metric (r, Y, eps) {
  const f = 1 - 2 / r
  const { H, K } = stillField(r)
  return { tt: -f * (1 - eps * H * Y), A: (1 + eps * H * Y) / f, B: 1 + eps * K * Y }
}

const yOf = (E, n) => {
  let s = 0
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += n[i] * E[3 * i + j] * n[j]
  return s
}

// The ray's equations, Hamilton's with p_t = -1: dx/dl = g^ij p_j, dp/dl = -(1/2) grad (g^tt + g^ij p_i p_j),
// the gradient worked out by hand from the metric's parts in r, n and Y
function rates (E, eps, x, p) {
  const r = Math.hypot(x[0], x[1], x[2])
  const n = [x[0] / r, x[1] / r, x[2] / r]
  const En = [0, 1, 2].map(i => E[3 * i] * n[0] + E[3 * i + 1] * n[1] + E[3 * i + 2] * n[2])
  const Y = En[0] * n[0] + En[1] * n[1] + En[2] * n[2]
  const { H, dH, K, dK } = stillField(r)
  const f = 1 - 2 / r
  const df = 2 / (r * r)
  const u = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]
  const pp = p[0] * p[0] + p[1] * p[1] + p[2] * p[2]
  // F0 = g^tt = -1 / D0, D0 = f (1 - eps H Y); a = 1 / A = f / (1 + eps H Y); c = 1 / B = 1 / (1 + eps K Y)
  const D0 = f * (1 - eps * H * Y)
  const sH = 1 + eps * H * Y
  const sK = 1 + eps * K * Y
  const a = f / sH
  const c = 1 / sK
  const F0r = (df * (1 - eps * H * Y) - f * eps * dH * Y) / (D0 * D0)
  const F0Y = (-f * eps * H) / (D0 * D0)
  const ar = (df * sH - f * eps * dH * Y) / (sH * sH)
  const aY = -f * eps * H / (sH * sH)
  const cr = -eps * dK * Y / (sK * sK)
  const cY = -eps * K / (sK * sK)
  const byR = F0r + u * u * ar + (pp - u * u) * cr
  const byY = F0Y + u * u * aY + (pp - u * u) * cY
  const dx = [0, 1, 2].map(i => a * u * n[i] + c * (p[i] - u * n[i]))
  const dp = [0, 1, 2].map(i => {
    const gradY = 2 * (En[i] - Y * n[i]) / r
    const gradU = (p[i] - u * n[i]) / r
    return -0.5 * (byR * n[i] + byY * gradY + 2 * u * (a - c) * gradU)
  })
  return { dx, dp }
}

// One fourth-order Runge and Kutta step of the ray
function step (E, eps, x, p, h) {
  const k1 = rates(E, eps, x, p)
  const at = (k, s) => [x.map((v, i) => v + s * k.dx[i]), p.map((v, i) => v + s * k.dp[i])]
  const k2 = rates(E, eps, ...at(k1, h / 2))
  const k3 = rates(E, eps, ...at(k2, h / 2))
  const k4 = rates(E, eps, ...at(k3, h))
  return [
    x.map((v, i) => v + h / 6 * (k1.dx[i] + 2 * k2.dx[i] + 2 * k3.dx[i] + k4.dx[i])),
    p.map((v, i) => v + h / 6 * (k1.dp[i] + 2 * k2.dp[i] + 2 * k3.dp[i] + k4.dp[i]))
  ]
}

/**
 * The ray from the camera, D out on -z, leaving theta from the hole toward +x in the camera's still frame,
 * followed to `far` through the metric with the field E at eps: the direction it escapes in, as the angle
 * from +z toward +x and its part along +y. `steps` are the parameter's steps, the same for every eps, so the
 * integrator's own error leaves the difference between two eps alone; null to lay them (handed back).
 */
export function traceStill (E, eps, D, theta, { far = 1e5, steps = null, fine = 0.002 } = {}) {
  let x = [0, 0, -D]
  const m = metric(D, yOf(E, [0, 0, -1]), eps)
  // The camera's still frame: e = (sin theta, 0, cos theta), its part along the radius n = -z inward
  const energy = 1 / Math.sqrt(-m.tt)
  let p = [energy * Math.sqrt(m.B) * Math.sin(theta), 0, energy * Math.sqrt(m.A) * Math.cos(theta)]
  const laid = steps ?? []
  let k = 0
  for (;;) {
    const r = Math.hypot(...x)
    if (steps) {
      if (k >= steps.length) break
    } else {
      if (r > far && x[0] * p[0] + x[1] * p[1] + x[2] * p[2] > 0) break
      laid.push(fine * r)
    }
    ;[x, p] = step(E, eps, x, p, laid[k])
    k++
  }
  const size = Math.hypot(...p)
  return { cameFrom: Math.atan2(p[0], p[2]), across: p[1] / size, steps: laid }
}

/**
 * A still field E (nine, trace-free) seen from a camera D out, the ray leaving radii shadow radii from the
 * hole toward +x: the turn of the direction it escapes in that the field gives it, over 2 eps from +eps and
 * -eps, toward the hole's direction within its plane (inward) and along +y (across), and theta.
 */
export function tracedBend (E, D, radii, { eps = 0.01 } = {}) {
  const f = 1 - 2 / D
  const theta = Math.asin(radii * SHADOW * Math.sqrt(f) / D)
  const still = traceStill(new Array(9).fill(0), 0, D, theta)
  const up = traceStill(E, eps, D, theta, { steps: still.steps })
  const down = traceStill(E, -eps, D, theta, { steps: still.steps })
  return { inward: -(up.cameFrom - down.cameFrom) / (2 * eps), across: (up.across - down.across) / (2 * eps), theta }
}

/**
 * The five functions of ring_modes.ts's RING_BEND_FIT at a ray of `radii` shadow radii from a camera D out: each
 * part of E in the ray's own frame (n where it passes nearest, leaning from the plane square to the hole's
 * direction by theta less 2M / b, t across, k its heading) laid alone, its bend against flat space's closed
 * form: A for I_nn - I_tt, C for I_kk - I_tt, S for I_nt (1 in flat space), P for I_nk and R for I_kt (nought).
 */
export function bendFactors (D, radii) {
  const f = 1 - 2 / D
  const theta = Math.asin(radii * SHADOW * Math.sqrt(f) / D)
  const b = D * Math.sin(theta) / Math.sqrt(f)
  const lean = theta - 2 / b
  const frame = [[Math.cos(lean), 0, -Math.sin(lean)], [0, 1, 0], [Math.sin(lean), 0, Math.cos(lean)]]
  // A tensor of the ray's frame (n, t, k) in the camera's x, y, z
  const seen = parts => {
    const out = new Array(9).fill(0)
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        let s = 0
        for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) s += frame[p][i] * parts[3 * p + q] * frame[q][j]
        out[3 * i + j] = s
      }
    }
    return out
  }
  const flat = 8 / (b * b * b)
  const bend = parts => tracedBend(seen(parts), D, radii)
  return {
    b,
    A: bend([1, 0, 0, 0, -1, 0, 0, 0, 0]).inward / flat,
    C: bend([0, 0, 0, 0, -1, 0, 0, 0, 1]).inward / (flat / 2),
    S: bend([0, 1, 0, 1, 0, 0, 0, 0, 0]).across / flat,
    P: bend([0, 0, 1, 0, 0, 0, 1, 0, 0]).inward / flat,
    R: bend([0, 0, 0, 0, 0, 1, 0, 1, 0]).across / flat
  }
}

/**
 * RING_BEND_FIT afresh: the five functions from a camera 10^5 M out at shadow radii from 1.08 up by 6% to 60,
 * each fitted by least squares in its share from `least` shadow radii out as c_0 w + c_1 w^2 + c_2 g + c_3 g^2
 * (A, C and S less their 1), w = M / b, g = w / (w_c - w). Hands back the twenty numbers and each function's
 * worst share against the traced.
 */
export function fitBend (least = 1.25) {
  const pole = 1 / SHADOW
  const rows = []
  for (let radii = 1.08; radii < 60; radii *= 1.06) {
    if (radii >= least) rows.push(bendFactors(1e5, radii))
  }
  const basis = w => {
    const g = w / (pole - w)
    return [w, w * w, g, g * g]
  }
  const fit = []
  const worst = {}
  for (const [key, one] of [['A', 1], ['C', 1], ['S', 1], ['P', 0], ['R', 0]]) {
    // Normal equations weighted by the function's own size (P and R as 1 + P and 1 + R), so each point counts by its share
    const M = Array.from({ length: 4 }, () => new Array(5).fill(0))
    for (const row of rows) {
      const v = basis(1 / row.b)
      const size = (one === 1 ? 0 : 1) + row[key]
      const weight = 1 / (size * size)
      for (let i = 0; i < 4; i++) {
        M[i][4] += weight * v[i] * (row[key] - one)
        for (let j = 0; j < 4; j++) M[i][j] += weight * v[i] * v[j]
      }
    }
    for (let i = 0; i < 4; i++) {
      let pivot = i
      for (let k = i + 1; k < 4; k++) if (Math.abs(M[k][i]) > Math.abs(M[pivot][i])) pivot = k
      ;[M[i], M[pivot]] = [M[pivot], M[i]]
      for (let k = 0; k < 4; k++) {
        if (k === i) continue
        const by = M[k][i] / M[i][i]
        for (let j = i; j < 5; j++) M[k][j] -= by * M[i][j]
      }
    }
    const c = M.map((row, i) => row[4] / row[i])
    fit.push(...c)
    worst[key] = Math.max(...rows.map(row => {
      const v = basis(1 / row.b)
      const value = one + c.reduce((s, ci, i) => s + ci * v[i], 0)
      return Math.abs(value - row[key]) / Math.abs((one === 1 ? 0 : 1) + row[key])
    }))
  }
  return { fit, worst }
}

/**
 * The first-order Ricci tensor of the field at a point, by differences of the whole metric's Christoffel
 * symbols at +eps and -eps (Cartesian coordinates, still): its largest part over eps, against the field's
 * own scale H / r^2 there. Nought for a vacuum.
 */
export function vacuumResidual (E, x0, { eps = 1e-3, d = 2e-3 } = {}) {
  const g = (x, e) => {
    const r = Math.hypot(...x)
    const n = x.map(v => v / r)
    const m = metric(r, yOf(E, n), e)
    const out = [[m.tt, 0, 0, 0], [0], [0], [0]]
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out[i + 1][j + 1] = m.A * n[i] * n[j] + m.B * ((i === j ? 1 : 0) - n[i] * n[j])
    for (let i = 1; i < 4; i++) out[i][0] = 0
    out[0][1] = out[0][2] = out[0][3] = 0
    return out
  }
  const inverse = a => {
    // Block: tt apart, the 3 x 3 by its cofactors
    const s = [1, 2, 3].map(i => [1, 2, 3].map(j => a[i][j]))
    const det = s[0][0] * (s[1][1] * s[2][2] - s[1][2] * s[2][1]) - s[0][1] * (s[1][0] * s[2][2] - s[1][2] * s[2][0]) + s[0][2] * (s[1][0] * s[2][1] - s[1][1] * s[2][0])
    const out = [[1 / a[0][0], 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const r = [0, 1, 2].filter(v => v !== j)
        const c = [0, 1, 2].filter(v => v !== i)
        const minor = s[r[0]][c[0]] * s[r[1]][c[1]] - s[r[0]][c[1]] * s[r[1]][c[0]]
        out[i + 1][j + 1] = ((i + j) % 2 ? -1 : 1) * minor / det
      }
    }
    return out
  }
  // Gamma^a_bc at x: (1/2) g^ad (d_b g_dc + d_c g_db - d_d g_bc), spatial derivatives by differences
  const christoffel = (x, e) => {
    const dg = [null]
    for (let k = 0; k < 3; k++) {
      const plus = x.slice()
      const minus = x.slice()
      plus[k] += d
      minus[k] -= d
      const gp = g(plus, e)
      const gm = g(minus, e)
      dg.push(gp.map((row, i) => row.map((v, j) => (v - gm[i][j]) / (2 * d))))
    }
    const der = (k, i, j) => (k === 0 ? 0 : dg[k][i][j])
    const inv = inverse(g(x, e))
    const G = []
    for (let a = 0; a < 4; a++) {
      G.push([])
      for (let b = 0; b < 4; b++) {
        G[a].push([])
        for (let c = 0; c < 4; c++) {
          let s = 0
          for (let q = 0; q < 4; q++) s += 0.5 * inv[a][q] * (der(b, q, c) + der(c, q, b) - der(q, b, c))
          G[a][b].push(s)
        }
      }
    }
    return G
  }
  // R_bc = d_a G^a_bc - d_c G^a_ba + G^a_ad G^d_bc - G^a_cd G^d_ba
  const ricci = e => {
    const G0 = christoffel(x0, e)
    const dG = [null]
    for (let k = 0; k < 3; k++) {
      const plus = x0.slice()
      const minus = x0.slice()
      plus[k] += d
      minus[k] -= d
      const Gp = christoffel(plus, e)
      const Gm = christoffel(minus, e)
      dG.push(Gp.map((A, a) => A.map((B, b) => B.map((v, c) => (v - Gm[a][b][c]) / (2 * d)))))
    }
    const dd = (k, a, b, c) => (k === 0 ? 0 : dG[k][a][b][c])
    const R = []
    for (let b = 0; b < 4; b++) {
      R.push([])
      for (let c = 0; c < 4; c++) {
        let s = 0
        for (let a = 0; a < 4; a++) {
          s += dd(a, a, b, c) - dd(c, a, b, a)
          for (let q = 0; q < 4; q++) s += G0[a][a][q] * G0[q][b][c] - G0[a][c][q] * G0[q][b][a]
        }
        R[b].push(s)
      }
    }
    return R
  }
  const up = ricci(eps)
  const down = ricci(-eps)
  let most = 0
  for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) most = Math.max(most, Math.abs(up[b][c] - down[b][c]) / (2 * eps))
  const r = Math.hypot(...x0)
  return most / (Math.abs(stillField(r).H) / (r * r))
}

// A real trace-free E of unit size, turned so no part of it is nought along the ray's frame
export function leaningField (tilt = 0.7, turn = 0.4, roll = 0.3) {
  const R = (() => {
    const [ct, st, cp, sp, cr, sr] = [Math.cos(tilt), Math.sin(tilt), Math.cos(turn), Math.sin(turn), Math.cos(roll), Math.sin(roll)]
    const X = [1, 0, 0, 0, ct, -st, 0, st, ct]
    const Z = [cp, -sp, 0, sp, cp, 0, 0, 0, 1]
    const Zr = [cr, -sr, 0, sr, cr, 0, 0, 0, 1]
    const mul = (a, b) => Array.from({ length: 9 }, (_, at) => {
      const i = Math.floor(at / 3)
      const j = at % 3
      return a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]
    })
    return mul(Z, mul(X, Zr))
  })()
  // diag(1, -0.4, -0.6) turned by R
  const D = [1, -0.4, -0.6]
  return Array.from({ length: 9 }, (_, at) => {
    const i = Math.floor(at / 3)
    const j = at % 3
    let s = 0
    for (let q = 0; q < 3; q++) s += R[3 * i + q] * D[q] * R[3 * j + q]
    return s
  })
}

async function numbers () {
  for (const x of [[4, 1, 2], [3, -3, 2], [5, 2, -3]]) console.log(`the still field at r = ${Math.hypot(...x).toFixed(2)}: its first-order Ricci tensor ${vacuumResidual(leaningField(), x).toExponential(2)} of H / r^2`)
  console.log('the five functions from a camera 1e5 M out (1 and 0 in flat space):')
  for (const radii of [1.25, 1.5, 2, 3, 3.34, 5, 10, 30]) {
    const { b, A, C, S, P, R } = bendFactors(1e5, radii)
    console.log(`  ${radii} shadow radii, M / b ${(1 / b).toFixed(4)}: A ${A.toFixed(4)}  C ${C.toFixed(4)}  S ${S.toFixed(4)}  P ${P.toFixed(4)}  R ${R.toFixed(4)}`)
  }
  const { fit, worst } = fitBend()
  console.log('RING_BEND_FIT, from 1.25 shadow radii out:')
  for (let k = 0; k < 5; k++) console.log(`  ${fit.slice(4 * k, 4 * k + 4).map(v => v.toFixed(4)).join(', ')}`)
  console.log(`each within ${Object.entries(worst).map(([key, v]) => `${key} ${(100 * v).toFixed(3)}%`).join(', ')} of the traced`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await numbers()
