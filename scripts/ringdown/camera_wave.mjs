#!/usr/bin/env node
// How a ringing hole's own field moves the picture at the camera: F46's size (docs/physics_plan.md). The camera
// stands in the struck tone's field, its wave and its near zone; light from the sky reaches it through the same
// field. Worked out whole, in harmonic gauge about flat space (bend.mjs's field), for a camera that moves as the
// field moves a free body and keeps its gyroscopes' frame:
//
//   node scripts/ringdown/camera_wave.mjs [D in M] [wobble]   the shift of the sky on a 1080p frame over time
//
// 1. The field of a real trace-free quadrupole I(t - r), M = 1: h̄_00 = 2 d_i d_j (I_ij / r), h̄_0i = 2 d_j (dI_ij
//    / dt / r) lowered, h̄_ij = 2 d^2 I_ij / dt^2 / r; h_munu = h̄_munu + eta_munu h̄_00 / 2 (h̄ = -h̄_00).
// 2. The camera: at rest at x_c before the strike, then free: dv_i / dt = -Gamma^i_00 = -(d_t h_0i - d_i h_00 /
//    2). Its frame: e_j = d_j + (-h_ij / 2 + R_ij) d_i + (h_0j + v_j) d_t, R_ij = -int (d_j h_0i - d_i h_0j) / 2
//    dt the gyroscopes' turn against the coordinates (Fermi and Walker's transport, first order).
// 3. The light: p_mu = (-1, k) + dp_mu, dp_mu = (1/2) int d_mu h_kk dlambda along the unperturbed ray from where
//    the field starts. Seen in the camera's frame it travels along e_j . p / (-u . p).
//
// The shift of a direction, the seen less what the camera sees with no ring, is split into the light's own
// bend on its way (dp) and the camera's frame (all the rest), and F9's far law (8 T / b^3 at the time the ray
// passes the hole) is printed beside it.

import process from 'node:process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { toneQuadrupole } from './bend.mjs'

// The tone without spin, its ratio Q (strain.mjs) and its quadrupole over its shape
export const OMEGA = [0.3736716844, -0.08896231569]
export const Q_STILL = [-3.4896, -1.1333]
export const KAPPA = toneQuadrupole(Q_STILL, OMEGA)

// A quadrupole ringing as the scene strikes a hole without spin: shape S e^{-f t} sin(w t) P, P = f f - s s for
// the strike's unit directions; I = S Re(kappa i e^{-i w u}) P, raised from nought over `rise` M by a smoothstep
// so the front's step does not spoil the differences
export function struckQuadrupole (S, P, { rise = 2, kappa = KAPPA, omega = OMEGA } = {}) {
  return u => {
    if (!(u > 0)) return null
    // z = i e^{-i w u} = e^{-f u} (sin + i cos), and its derivatives -i w z, -w^2 z
    const fade = Math.exp(omega[1] * u)
    const c = Math.cos(omega[0] * u)
    const s = Math.sin(omega[0] * u)
    const z = [fade * s, fade * c]
    const mulC = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
    const w = omega
    const z1 = mulC([w[1], -w[0]], z)
    const z2 = mulC(mulC(w, w), z).map(v => -v)
    const k0 = mulC(kappa, z)[0]
    const k1 = mulC(kappa, z1)[0]
    const k2 = mulC(kappa, z2)[0]
    // The smooth rise, x = u / rise: g = x^3 (10 - 15 x + 6 x^2)
    let g = 1
    let g1 = 0
    let g2 = 0
    if (u < rise) {
      const x = u / rise
      g = x * x * x * (10 - 15 * x + 6 * x * x)
      g1 = 30 * x * x * (1 - x) * (1 - x) / rise
      g2 = 60 * x * (1 - x) * (1 - 2 * x) / (rise * rise)
    }
    const a0 = S * g * k0
    const a1 = S * (g * k1 + g1 * k0)
    const a2 = S * (g * k2 + 2 * g1 * k1 + g2 * k0)
    return [P.map(v => v * a0), P.map(v => v * a1), P.map(v => v * a2)]
  }
}

/** The unit tensor f f - s s, nine numbers. */
export function strikeTensor (f, s) {
  const out = []
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out.push(f[i] * f[j] - s[i] * s[j])
  return out
}

/** h_munu of the quadrupole's field at (t, x): [h00, h01, h02, h03, h11, h12, h13, h22, h23, h33]. */
export function field (quad, t, x) {
  const r = Math.hypot(x[0], x[1], x[2])
  const parts = quad(t - r)
  if (!parts) return null
  const [A0, A1, A2] = parts
  const n = [x[0] / r, x[1] / r, x[2] / r]
  const nn = A => {
    let s = 0
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += n[i] * A[3 * i + j] * n[j]
    return s
  }
  const An = (A, i) => A[3 * i] * n[0] + A[3 * i + 1] * n[1] + A[3 * i + 2] * n[2]
  const bar00 = 2 * (nn(A2) / r + 3 * nn(A1) / (r * r) + 3 * nn(A0) / (r * r * r))
  // h̄^0i = 2 (I''_ij n_j / r + I'_ij n_j / r^2), lowered once by eta: h̄_0i = -h̄^0i
  const bar0 = [0, 1, 2].map(i => -2 * (An(A2, i) / r + An(A1, i) / (r * r)))
  const h = [bar00 / 2, bar0[0], bar0[1], bar0[2]]
  for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) h.push(2 * A2[3 * i + j] / r + (i === j ? bar00 / 2 : 0))
  return h
}

const IJ = [[4, 5, 6], [5, 7, 8], [6, 8, 9]]
const kk = (h, k) => {
  let s = h[0] + 2 * (h[1] * k[0] + h[2] * k[1] + h[3] * k[2])
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += h[IJ[i][j]] * k[i] * k[j]
  return s
}

// Gauss and Legendre's 8 nodes on [-1, 1]
const GX = [-0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498, 0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363]
const GW = [0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620, 0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763]

// d_mu of a function of (t, x) by central differences of step e
function gradient (f, t, x, e) {
  const g = [0, 0, 0, 0]
  const at = (dt, d) => f(t + dt, [x[0] + d[0], x[1] + d[1], x[2] + d[2]])
  g[0] = (at(e, [0, 0, 0]) - at(-e, [0, 0, 0])) / (2 * e)
  for (let a = 0; a < 3; a++) {
    const d = [0, 0, 0]
    d[a] = e
    const m = [0, 0, 0]
    m[a] = -e
    g[a + 1] = (at(0, d) - at(0, m)) / (2 * e)
  }
  return g
}

/**
 * dp_mu of light reaching the camera at x_c at time tObs travelling along the unit k, from where the field starts
 * (or from `from`, a lambda < 0 where it leaves a body) to the camera: (1/2) int d_mu h_kk dlambda.
 */
export function lightKick (quad, xc, k, tObs, { from = -Infinity } = {}) {
  const hk = (t, x) => {
    const h = field(quad, t, x)
    return h ? kk(h, k) : 0
  }
  const place = l => [xc[0] + l * k[0], xc[1] + l * k[1], xc[2] + l * k[2]]
  const ahead = l => tObs + l - Math.hypot(...place(l))
  // The front: ahead(lambda) rises with lambda
  let lo = -1
  while (ahead(lo) > 0 && lo > -1e7) lo *= 2
  let hi = 0
  if (ahead(hi) <= 0) return [0, 0, 0, 0]
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (ahead(mid) > 0) hi = mid
    else lo = mid
  }
  let l = Math.max(hi, from)
  const sum = [0, 0, 0, 0]
  while (l < 0) {
    const r = Math.hypot(...place(l))
    const width = Math.min(-l, Math.max(0.02, Math.min(0.5, 0.08 * r)))
    for (let i = 0; i < 8; i++) {
      const at = l + width * (GX[i] + 1) / 2
      const x = place(at)
      const e = Math.min(1e-3 * Math.hypot(...x), 1e-2)
      const g = gradient(hk, tObs + at, x, e)
      for (let a = 0; a < 4; a++) sum[a] += GW[i] * width / 2 * g[a] / 2
    }
    l += width
  }
  return sum
}

/**
 * The camera at x_c at time tObs: its velocity v and its gyroscopes' turn R (nine numbers), from the strike on,
 * and the field there.
 */
export function cameraState (quad, xc, tObs, { step = 0.05 } = {}) {
  const v = [0, 0, 0]
  const R = new Array(9).fill(0)
  const D = Math.hypot(...xc)
  const e = Math.min(1e-3 * D, 1e-2)
  const comp = c => (t, x) => {
    const h = field(quad, t, x)
    return h ? h[c] : 0
  }
  const start = D
  for (let t = start; t < tObs; t += step) {
    const width = Math.min(step, tObs - t)
    for (let i = 0; i < 8; i++) {
      const at = t + width * (GX[i] + 1) / 2
      const w = GW[i] * width / 2
      const g00 = gradient(comp(0), at, xc, e)
      const g0 = [1, 2, 3].map(c => gradient(comp(c), at, xc, e))
      // dv_i / dt = -(d_t h_0i - d_i h_00 / 2)
      for (let a = 0; a < 3; a++) v[a] -= w * (g0[a][0] - g00[a + 1] / 2)
      // R_ij = -int (d_j h_0i - d_i h_0j) / 2
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) R[3 * a + b] -= w * (g0[a][b + 1] - g0[b][a + 1]) / 2
    }
  }
  return { v, R, h: field(quad, tObs, xc) || new Array(10).fill(0) }
}

/**
 * The direction the camera sees a ray arriving along k (travelling) in its own frame, less k: [the light's own
 * turn, the camera's frame's], each the part square to k, of the travelling direction.
 */
export function seenTurn (camera, kick, k) {
  const { v, R, h } = camera
  const light = [kick[1], kick[2], kick[3]]
  const frame = [0, 1, 2].map(j => {
    let s = -h[j + 1] - v[j]
    for (let i = 0; i < 3; i++) s += -h[IJ[i][j]] * k[i] / 2 + R[3 * i + j] * k[i]
    return s
  })
  const square = a => {
    const along = a[0] * k[0] + a[1] * k[1] + a[2] * k[2]
    return a.map((x, i) => x - along * k[i])
  }
  return { light: square(light), frame: square(frame) }
}

/**
 * F9's far law for the same ray (bend.mjs): the turn of its travelling direction by a still quadrupole at the
 * time it passes the hole, (4 tr(I) n - 16 I_nn n + 8 I n) / b^3 with I on the plane square to k.
 */
export function farTurn (quad, xc, k, tObs) {
  const along = -(xc[0] * k[0] + xc[1] * k[1] + xc[2] * k[2])
  const bv = [0, 1, 2].map(i => xc[i] + along * k[i])
  const b = Math.hypot(...bv)
  const n = bv.map(x => x / b)
  const parts = quad(tObs + along)
  if (!parts) return [0, 0, 0]
  const I = parts[0]
  const P = (i, j) => (i === j ? 1 : 0) - k[i] * k[j]
  const flat = []
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    let s = 0
    for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) s += P(i, a) * I[3 * a + c] * P(c, j)
    flat.push(s)
  }
  const tr = flat[0] + flat[4] + flat[8]
  const In = [0, 1, 2].map(i => flat[3 * i] * n[0] + flat[3 * i + 1] * n[1] + flat[3 * i + 2] * n[2])
  const Inn = In[0] * n[0] + In[1] * n[1] + In[2] * n[2]
  const b3 = b * b * b
  return [0, 1, 2].map(a => (4 * tr * n[a] - 16 * Inn * n[a] + 8 * In[a]) / b3)
}

// A screen of `width` by `height`, focal length half the long side, looking along +z from x_c = (0, 0, -D): the
// pixel's direction and the shift on the screen of a turn dn of the seen direction
export function pixelDirection (px, py, focal) {
  const len = Math.hypot(px, py, focal)
  return [px / len, py / len, focal / len]
}
export function screenShift (n, dn, focal) {
  return [focal * (dn[0] * n[2] - n[0] * dn[2]) / (n[2] * n[2]), focal * (dn[1] * n[2] - n[1] * dn[2]) / (n[2] * n[2])]
}

function main () {
  const D = Number(process.argv[2] || 57.735026918962575)
  const S = Number(process.argv[3] || 0.035)
  const width = 1920
  const height = 1080
  const focal = width / 2
  const xc = [0, 0, -D]
  const strikes = {
    'in the picture': strikeTensor([1, 0, 0], [0, 1, 0]),
    'along the sight': strikeTensor([0, 0, 1], [1, 0, 0]),
    'leaning': strikeTensor([Math.SQRT1_2, 0, Math.SQRT1_2], [0, 1, 0])
  }
  const pixels = []
  for (const px of [0, 120, 240, 480, 960]) for (const py of [0, 120, 540]) if (px || py) pixels.push([px, py])
  console.log(`camera ${D.toFixed(2)} M out, Wobble Size ${S}; shift on a ${width} x ${height} frame in px, [light, F9's far law, frame, the camera's: light + frame - far law]`)
  for (const [name, P] of Object.entries(strikes)) {
    const quad = struckQuadrupole(S, P)
    // the strain at the camera, its TT part across the line of sight, over time
    let most = { at: 0, size: 0 }
    const rows = []
    for (let tObs = D + 2; tObs < D + 24; tObs += 1) {
      const state = cameraState(quad, xc, tObs)
      let worst = 0
      const row = []
      for (const [px, py] of pixels) {
        const n = pixelDirection(px, py, focal)
        const b = D * Math.hypot(n[0], n[1])
        if (b < 6) continue
        const k = n.map(x => -x)
        const kick = lightKick(quad, xc, k, tObs)
        const turn = seenTurn(state, kick, k)
        // The seen direction is -k: its turn is minus the travelling one's
        const sL = screenShift(n, turn.light.map(x => -x), focal)
        const sF = screenShift(n, turn.frame.map(x => -x), focal)
        const far = farTurn(quad, xc, k, tObs)
        const sN = screenShift(n, far.map(x => -x), focal)
        const camera = Math.hypot(sL[0] + sF[0] - sN[0], sL[1] + sF[1] - sN[1])
        worst = Math.max(worst, camera)
        row.push(`${px},${py}: ${Math.hypot(...sL).toFixed(3)} ${Math.hypot(...sN).toFixed(3)} ${Math.hypot(...sF).toFixed(3)} ${camera.toFixed(3)}`)
      }
      const hPlus = (state.h[4] - state.h[7]) / 2
      const hCross = state.h[5]
      rows.push(`t - D ${(tObs - D).toFixed(0)}: h+ ${hPlus.toExponential(2)} hx ${hCross.toExponential(2)} | ${row.join(' | ')}`)
      if (worst > most.size) most = { at: tObs - D, size: worst }
    }
    console.log(`\n${name}: the most ${most.size.toFixed(3)} px at t - D = ${most.at}`)
    for (const row of rows) console.log(row)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
