// A neutron star's twisted magnetosphere, solved: the axisymmetric force-free field outside a star in its own
// curved space (the Grad-Shafranov equation in Schwarzschild's metric, Kojima 2017, his eq. 9), with the
// surface flux and the current of the self-similar twisted dipole of Thompson, Lyutikov and Kulkarni (2002,
// TLK), so that it is theirs where the star's depth r_s / R goes to 0.
//
// Units: the star's radius R = 1, u = R / r, mu = cos(theta), the flux Psi in units whose surface has
// Psi(1, mu) = F(mu) with F'(1) = -2, so the field at the surface's magnetic pole is 2 (B_pole = 2 Psi_0 / R^2).
//
//   alpha^2 = 1 - d u                                                d = r_s / R, the star's depth
//   d_u(alpha^2 u^2 d_u Psi) + (1 - mu^2) d_mu^2 Psi + I I'(Psi) / (alpha^2 u^2) = 0         (Kojima's eq. 9)
//   B_r = -u^2 d_mu Psi,  B_theta = alpha u^3 d_u Psi / sin(theta),  B_phi = u I(Psi) / (alpha sin(theta))
//   I(Psi) = sqrt(C p / (1 + p)) Psi^(1 + 1/p),  I I' = C Psi^(1 + 2/p)                    (TLK's current)
//   Psi(1, mu) = F(mu),  Psi(u, +-1) = 0,  Psi(0, mu) = 0
//
// F and C are TLK's: (1 - mu^2) F'' + p (p + 1) F + C F^(1 + 2/p) = 0, F(1) = 0, F'(1) = -2, F'(0) = 0, so
// that at d = 0 Psi = u^p F(mu) exactly and a line's twist, pole to pole, is TLK's
//   twist = 2 sqrt(C / (p (1 + p))) int_0^1 F^(1/p) / (1 - mu^2) dmu.
// A line of the flux psi twists round the axis, pole to pole, by (Kojima's eq. 13, twice his pole to equator)
//   dphi = 2 I(psi) int_0^mu_foot dmu / (alpha^2 (1 - mu^2) u^2 d_u Psi)   along the line.
//
// The method. Psi = u^p F(mu) + chi: TLK's field and what the star's curve adds, chi(0) = chi(1) = 0, so at
// d = 0 chi = 0 exactly whatever the grid. chi is a sum over odd l of chi_l(u) (1 - mu^2) P_l'(mu), each of
// which (1 - mu^2) d_mu^2 takes to -l (l + 1) times itself; the current's term is projected on them by Gauss's
// quadrature in mu. In u, u = v^k with v even, so the far field's u^p is many points deep, and the radial
// operator is written in v as a flux, second order. Newton's method solves the whole, its Jacobian a block
// tridiagonal of the modes, and the family is followed along p from the untwisted dipole (p = 1) by
// pseudo-arclength, so a turning point of p, past which no static field of more twist exists, is passed and
// found (Kojima: "Beyond this, we could not find any static solutions").

// ---------------------------------------------------------------------------------------------------------
// TLK's self-similar field

/**
 * Integrates TLK's equation from the pole (mu = 1, F = 0, F' = -2) to the equator in `steps` steps of RK4 at
 * the current C; returns F'(0), and fills `out` (when given) with F and F' at mu = 1 - i / steps, and the twist
 * integral int F^(1/p) / (1 - mu^2) dmu, its pole's power x^(1/p - 1) (J0 + J1 x) taken out exactly.
 */
function shoot (p, C, steps, out) {
  const h = -1 / steps
  const pp = p * (p + 1)
  const ip = 1 / p
  const J0 = Math.pow(2, ip - 1)
  const J1 = Math.pow(2, ip) * (1 - p) / 8
  let mu = 1
  let F = 0
  let D = -2
  let G = 0
  const k = new Float64Array(12)
  const rhs = (m, f, d, o) => {
    const x = 1 - m
    const s = x * (2 - x)
    const ff = Math.max(f, 0)
    k[o] = d
    if (s < 1e-300) {
      k[o + 1] = -pp
      k[o + 2] = 0
      return
    }
    const pw = Math.pow(ff, 2 * ip)
    k[o + 1] = -(pp * f + C * ff * pw) / s
    k[o + 2] = Math.sqrt(pw) / s - (x > 0 ? Math.pow(x, ip - 1) * (J0 + J1 * x) : (p === 1 ? J0 : 0))
  }
  if (out) {
    out.F[0] = 0
    out.D[0] = -2
  }
  for (let i = 0; i < steps; i++) {
    rhs(mu, F, D, 0)
    rhs(mu + h / 2, F + h / 2 * k[0], D + h / 2 * k[1], 3)
    rhs(mu + h / 2, F + h / 2 * k[3], D + h / 2 * k[4], 6)
    rhs(mu + h, F + h * k[6], D + h * k[7], 9)
    F += h / 6 * (k[0] + 2 * k[3] + 2 * k[6] + k[9])
    D += h / 6 * (k[1] + 2 * k[4] + 2 * k[7] + k[10])
    G -= h / 6 * (k[2] + 2 * k[5] + 2 * k[8] + k[11])
    mu += h
    if (out) {
      out.F[i + 1] = F
      out.D[i + 1] = D
    }
  }
  if (out) {
    out.F0 = F
    // int_0^1 of x^(1/p - 1) (J0 + J1 x) dx, the pole's power taken out above
    out.G = G + p * J0 + J1 / (ip + 1)
  }
  return D
}

// TLK's fields solved so far, by index and steps: the solver asks for one p many times
const tlkSolved = new Map()
function tlkKept (p, steps) {
  const key = `${p} ${steps}`
  if (!tlkSolved.has(key)) {
    if (tlkSolved.size > 4000) tlkSolved.clear()
    tlkSolved.set(key, tlk(p, steps))
  }
  return tlkSolved.get(key)
}

/**
 * TLK's field for the index p (0 < p <= 1): C, F and F' on `steps` steps from the pole, and the twist pole to
 * pole. F'(0) rises with C; C is found by bisection to the last bit.
 */
export function tlk (p, steps = 4096) {
  let C = 0
  if (p < 1) {
    let lo = 0
    let hi = 1
    while (shoot(p, hi, steps) < 0) hi *= 2
    for (let i = 0; i < 64; i++) {
      const mid = 0.5 * (lo + hi)
      if (shoot(p, mid, steps) < 0) lo = mid
      else hi = mid
    }
    C = 0.5 * (lo + hi)
  }
  const out = { F: new Float64Array(steps + 1), D: new Float64Array(steps + 1), F0: 0, G: 0 }
  shoot(p, C, steps, out)
  const twist = 2 * Math.sqrt(C / (p * (1 + p))) * out.G
  // F at mu (0 <= mu <= 1) by cubic Hermite between the steps, from its values and slopes
  const at = (mu, slope = false) => {
    const x = (1 - Math.min(Math.max(mu, 0), 1)) * steps
    const i = Math.min(Math.floor(x), steps - 1)
    const t = x - i
    const h = -1 / steps
    const f0 = out.F[i]
    const f1 = out.F[i + 1]
    const m0 = out.D[i] * h
    const m1 = out.D[i + 1] * h
    if (slope) {
      const d = (6 * t * t - 6 * t) * f0 + (3 * t * t - 4 * t + 1) * m0 + (-6 * t * t + 6 * t) * f1 + (3 * t * t - 2 * t) * m1
      return d / h
    }
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * f0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * f1 + (t3 - t2) * m1
  }
  return { p, C, twist, F0: out.F0, F: at }
}

/** TLK's index p for a twist pole to pole (0 <= twist < pi), by bisection on tlk's twist, which falls with p. */
export function tlkIndex (twist, steps = 4096) {
  if (!(twist > 0)) return 1
  let lo = 0.02
  let hi = 1
  for (let i = 0; i < 50; i++) {
    const mid = 0.5 * (lo + hi)
    if (tlk(mid, steps).twist > twist) lo = mid
    else hi = mid
  }
  return 0.5 * (lo + hi)
}

// ---------------------------------------------------------------------------------------------------------
// Legendre's functions and Gauss's nodes

/** Gauss-Legendre's nodes and weights on (-1, 1), `count` of them. */
export function gauss (count) {
  const x = new Float64Array(count)
  const w = new Float64Array(count)
  for (let i = 0; i < count; i++) {
    let z = Math.cos(Math.PI * (i + 0.75) / (count + 0.5))
    let dp = 0
    for (let it = 0; it < 100; it++) {
      let p0 = 1
      let p1 = z
      for (let k = 2; k <= count; k++) {
        const p2 = ((2 * k - 1) * z * p1 - (k - 1) * p0) / k
        p0 = p1
        p1 = p2
      }
      dp = count * (z * p1 - p0) / (z * z - 1)
      const dz = p1 / dp
      z -= dz
      if (Math.abs(dz) < 1e-15) break
    }
    x[i] = z
    w[i] = 2 / ((1 - z * z) * dp * dp)
  }
  return { x, w }
}

/**
 * P_l(mu) and P_l'(mu) for the odd l = 1, 3, .. 2 modes - 1, into `value` and `slope` (a mode each).
 * The basis of the flux is (1 - mu^2) P_l'(mu), whose slope in mu is -l (l + 1) P_l(mu).
 */
export function legendre (mu, modes, value, slope) {
  let p0 = 1
  let p1 = mu
  let d0 = 0
  let d1 = 1
  value[0] = mu
  slope[0] = 1
  for (let l = 2; l <= 2 * modes - 1; l++) {
    const p2 = ((2 * l - 1) * mu * p1 - (l - 1) * p0) / l
    const d2 = d0 + (2 * l - 1) * p1
    p0 = p1
    p1 = p2
    d0 = d1
    d1 = d2
    if (l % 2 === 1) {
      value[(l - 1) / 2] = p2
      slope[(l - 1) / 2] = d2
    }
  }
}

// ---------------------------------------------------------------------------------------------------------
// Dense K x K arithmetic for the block tridiagonal

function luSolveInPlace (A, K, B, columns) {
  // Gaussian elimination with partial pivoting of A (K x K, row-major) against B (K x columns), B overwritten
  for (let c = 0; c < K; c++) {
    let best = c
    for (let r = c + 1; r < K; r++) if (Math.abs(A[r * K + c]) > Math.abs(A[best * K + c])) best = r
    if (best !== c) {
      for (let j = 0; j < K; j++) {
        const t = A[c * K + j]
        A[c * K + j] = A[best * K + j]
        A[best * K + j] = t
      }
      for (let j = 0; j < columns; j++) {
        const t = B[c * columns + j]
        B[c * columns + j] = B[best * columns + j]
        B[best * columns + j] = t
      }
    }
    const pivot = A[c * K + c]
    for (let r = c + 1; r < K; r++) {
      const f = A[r * K + c] / pivot
      if (f === 0) continue
      for (let j = c; j < K; j++) A[r * K + j] -= f * A[c * K + j]
      for (let j = 0; j < columns; j++) B[r * columns + j] -= f * B[c * columns + j]
    }
  }
  for (let c = K - 1; c >= 0; c--) {
    const pivot = A[c * K + c]
    for (let j = 0; j < columns; j++) {
      let s = B[c * columns + j]
      for (let r = c + 1; r < K; r++) s -= A[c * K + r] * B[r * columns + j]
      B[c * columns + j] = s / pivot
    }
  }
}

// ---------------------------------------------------------------------------------------------------------
// The curved field

/**
 * A solver for one star depth `d` on a grid of `modes` odd l, `nodes` Gauss points in 0 < mu < 1 and `cells`
 * cells of v (u = v^power). Its state is chi's modes at the inner points of v, chi[i * modes + a], i = 1 ..
 * cells - 1 at index i - 1.
 */
export function createSolver ({ d, modes = 16, nodes = 32, cells = 160, power = 4, steps = 4096, base = d === 0 }) {
  // With `base`, the state is chi = Psi - u^p F (TLK's field taken out, exact at d = 0); without, Psi itself,
  // whose far field is a dipole's for d > 0 and smooth in v
  const K = modes
  const N = cells
  const k = power
  const h = 1 / N
  const { x: gx, w: gw } = gauss(2 * nodes)
  const mus = new Float64Array(nodes)
  const ws = new Float64Array(nodes)
  let count = 0
  for (let i = 0; i < 2 * nodes; i++) {
    if (gx[i] > 0) {
      mus[count] = gx[i]
      ws[count] = gw[i]
      count++
    }
  }
  const M = nodes
  // basis (1 - mu^2) P_l' at the nodes, and the projection onto it
  const basis = new Float64Array(K * M)
  const project = new Float64Array(K * M)
  const value = new Float64Array(K)
  const slope = new Float64Array(K)
  for (let j = 0; j < M; j++) {
    legendre(mus[j], K, value, slope)
    for (let a = 0; a < K; a++) {
      const l = 2 * a + 1
      basis[a * M + j] = (1 - mus[j] * mus[j]) * slope[a]
      project[a * M + j] = (2 * l + 1) / (2 * l * (l + 1)) * 2 * ws[j] * slope[a]
    }
  }
  const v = i => i * h
  const uOf = vv => Math.pow(vv, k)
  // The flux coefficient at the half points and the weight du / dv at the points
  const flux = new Float64Array(N + 1)
  for (let i = 0; i < N; i++) {
    const vh = (i + 0.5) * h
    flux[i] = (1 - d * uOf(vh)) * Math.pow(vh, k + 1) / k
  }
  const weight = new Float64Array(N + 1)
  const us = new Float64Array(N + 1)
  for (let i = 0; i <= N; i++) {
    us[i] = uOf(v(i))
    weight[i] = k * Math.pow(v(i), k - 1)
  }

  // What depends on p: TLK's F, C and n, F and F^n at the nodes, their projections
  const P = { p: 1, C: 0, n: 3, twist: 0, F: null, Fn: new Float64Array(M), Fj: new Float64Array(M), projF: new Float64Array(K), projFn: new Float64Array(K) }
  function setIndex (p) {
    const t = tlkKept(p, steps)
    P.p = p
    P.C = t.C
    P.n = 1 + 2 / p
    P.twist = t.twist
    P.F = t.F
    P.F0 = t.F0
    for (let j = 0; j < M; j++) {
      P.Fj[j] = t.F(mus[j])
      P.Fn[j] = Math.pow(Math.max(P.Fj[j], 0), P.n)
    }
    for (let a = 0; a < K; a++) {
      let s = 0
      let sn = 0
      for (let j = 0; j < M; j++) {
        s += project[a * M + j] * P.Fj[j]
        sn += project[a * M + j] * P.Fn[j]
      }
      P.projF[a] = s
      P.projFn[a] = sn
    }
  }

  const inner = N - 1
  const size = inner * K
  const psi = new Float64Array(M)
  const src = new Float64Array(K)

  // The residual of the state `chi` at the index set, into `out`; with `jac`, the diagonal blocks' current part
  function residual (chi, out, jac) {
    const { p, C, n } = P
    for (let i = 1; i < N; i++) {
      const u = us[i]
      const a2 = 1 - d * u
      const up = Math.pow(u, p)
      const row = (i - 1) * K
      // Psi at the nodes
      const b = base ? up : 0
      for (let j = 0; j < M; j++) {
        let s = b * P.Fj[j]
        for (let a = 0; a < K; a++) s += chi[row + a] * basis[a * M + j]
        psi[j] = s
      }
      // C Psi^n / (alpha^2 u^2), projected, less TLK's own C u^p F^n, less the curve's term on u^p F
      const scale = C / (a2 * u * u)
      for (let a = 0; a < K; a++) src[a] = 0
      for (let j = 0; j < M; j++) {
        const q = Math.max(psi[j], 0)
        const f = scale * Math.pow(q, n)
        for (let a = 0; a < K; a++) src[a] += project[a * M + j] * f
      }
      const w = weight[i]
      for (let a = 0; a < K; a++) {
        const l = 2 * a + 1
        const here = chi[row + a]
        const before = i > 1 ? chi[row - K + a] : 0
        const after = i < N - 1 ? chi[row + K + a] : (base ? 0 : P.projF[a])
        const fd = (flux[i] * (after - here) - flux[i - 1] * (here - before)) / (h * h)
        const taken = base ? C * up * P.projFn[a] + p * (p + 2) * d * up * u * P.projF[a] : 0
        out[row + a] = fd + w * (-l * (l + 1) * here + src[a] - taken)
      }
      if (jac) {
        // d src_a / d chi_b = sum_j project[a, j] C n Psi^(n-1) / (alpha^2 u^2) basis[b, j], times w
        const block = jac[i - 1]
        block.fill(0)
        for (let j = 0; j < M; j++) {
          const q = Math.max(psi[j], 0)
          const f = w * scale * n * Math.pow(q, n - 1)
          if (f === 0) continue
          for (let a = 0; a < K; a++) {
            const pa = project[a * M + j] * f
            for (let b = 0; b < K; b++) block[a * K + b] += pa * basis[b * M + j]
          }
        }
        for (let a = 0; a < K; a++) {
          const l = 2 * a + 1
          block[a * K + a] += -(flux[i] + flux[i - 1]) / (h * h) - w * l * (l + 1)
        }
      }
    }
  }

  const jac = Array.from({ length: inner }, () => new Float64Array(K * K))
  const res = new Float64Array(size)

  // Solves the block tridiagonal J x = b in place of b (the off-diagonal blocks are flux / h^2 on the diagonal),
  // with extra right-hand sides in `more` (each a Float64Array of `size`)
  const work = Array.from({ length: inner }, () => new Float64Array(K * K))
  const rhs = new Float64Array(K * 2)
  function blockSolve (columns) {
    // Thomas: D_i' = D_i - L_i D_{i-1}'^-1 U_{i-1}; L_i = flux[i-1]/h^2 I, U_{i-1} = flux[i-1]/h^2 I
    // columns: array of Float64Array(size), solved in place
    const C = columns.length
    const scratchB = new Float64Array(K * (K + C))
    // forward: keep G_i = D_i'^-1 U_i (K x K) and y_i
    const G = work
    for (let i = 0; i < inner; i++) {
      const D = jac[i].slice()
      const coupling = flux[i] / (h * h) // L_{i} between index i-1 and i is flux[(i+1) - 1] = flux[i]
      if (i > 0) {
        // D -= L * G_{i-1}, L = coupling * I
        const g = G[i - 1]
        for (let e = 0; e < K * K; e++) D[e] -= coupling * g[e]
        for (const col of columns) for (let a = 0; a < K; a++) col[i * K + a] -= coupling * col[(i - 1) * K + a]
      }
      // solve D [G_i | y_i] = [U_i | rhs]
      const up = i < inner - 1 ? flux[i + 1] / (h * h) : 0
      const width = K + C
      scratchB.fill(0)
      for (let a = 0; a < K; a++) {
        scratchB[a * width + a] = up
        for (let c = 0; c < C; c++) scratchB[a * width + K + c] = columns[c][i * K + a]
      }
      luSolveInPlace(D, K, scratchB, width)
      for (let a = 0; a < K; a++) {
        for (let b = 0; b < K; b++) G[i][a * K + b] = scratchB[a * width + b]
        for (let c = 0; c < C; c++) columns[c][i * K + a] = scratchB[a * width + K + c]
      }
    }
    for (let i = inner - 2; i >= 0; i--) {
      const g = G[i]
      for (const col of columns) {
        for (let a = 0; a < K; a++) {
          let s = col[i * K + a]
          for (let b = 0; b < K; b++) s -= g[a * K + b] * col[(i + 1) * K + b]
          col[i * K + a] = s
        }
      }
    }
  }
  void rhs

  const norm = x => {
    let s = 0
    for (let e = 0; e < x.length; e++) s = Math.max(s, Math.abs(x[e]))
    return s
  }

  /**
   * Newton at fixed p from `chi` (changed in place); returns the iterations, or -1 if it did not converge. A step
   * under `tol` ends it; so does a residual at the arithmetic's floor with a step under a millionth, which the
   * first points of v, a few 1e-9 of u out where Psi is some 1e-8, wander by as rounding moves them.
   */
  function newton (chi, { tol = 1e-12, maxIter = 30 } = {}) {
    const step = new Float64Array(size)
    for (let it = 0; it < maxIter; it++) {
      residual(chi, res, jac)
      const left = norm(res)
      for (let e = 0; e < size; e++) step[e] = -res[e]
      blockSolve([step])
      let biggest = norm(step)
      if (!Number.isFinite(biggest)) return -1
      for (let e = 0; e < size; e++) chi[e] += step[e]
      if (biggest < tol || (it > 0 && left < 1e-9 && biggest < 1e-6)) return it + 1
    }
    return -1
  }

  /**
   * Pseudo-arclength continuation: from (chi, p) along the tangent (tChi, tp), a step `ds`; the corrector solves
   * R(chi, p) = 0 and tangent . (x - x_predicted) = 0 by Newton with the bordered system (dR/dp by a
   * difference). Returns { chi, p, ok }.
   */
  function arcStep (chi, p, tChi, tp, ds, { tol = 1e-11, maxIter = 25, scaleP = 1 } = {}) {
    const x = Float64Array.from(chi)
    let q = p
    for (let e = 0; e < size; e++) x[e] += ds * tChi[e]
    q += ds * tp
    const x0 = Float64Array.from(x)
    const q0 = q
    const rp = new Float64Array(size)
    const dx = new Float64Array(size)
    const dq = new Float64Array(size)
    for (let it = 0; it < maxIter; it++) {
      if (!(q > 0.02 && q <= 1)) return { ok: false }
      const eps = 1e-6
      setIndex(q + eps > 1 ? q - eps : q + eps)
      residual(x, rp, null)
      setIndex(q)
      residual(x, res, jac)
      const sign = q + eps > 1 ? -1 : 1
      for (let e = 0; e < size; e++) {
        dq[e] = sign * (rp[e] - res[e]) / eps
        dx[e] = -res[e]
      }
      blockSolve([dx, dq])
      // J dx + Rp dq_p = -R; tangent . (x + dx - x0) * 1 + tp (q + dqp - q0) scaleP^2 = 0
      // dx_total = dx - dq * dqp
      let tdx = 0
      let tdq = 0
      let tgap = 0
      for (let e = 0; e < size; e++) {
        tdx += tChi[e] * dx[e]
        tdq += tChi[e] * dq[e]
        tgap += tChi[e] * (x[e] - x0[e])
      }
      tgap += tp * (q - q0) * scaleP * scaleP
      const dqp = -(tgap + tdx) / (tp * scaleP * scaleP - tdq)
      let biggest = Math.abs(dqp)
      for (let e = 0; e < size; e++) {
        const s = dx[e] - dq[e] * dqp
        x[e] += s
        biggest = Math.max(biggest, Math.abs(s))
      }
      q += dqp
      if (!Number.isFinite(biggest)) return { ok: false }
      if (biggest < tol) {
        setIndex(q)
        return { ok: true, chi: x, p: q, iterations: it + 1 }
      }
    }
    return { ok: false }
  }

  // chi's modes at u by cubic interpolation in v (Catmull-Rom on the points, chi = 0 at both ends)
  function chiAt (chi, u, a) {
    const vv = Math.pow(Math.min(Math.max(u, 0), 1), 1 / k)
    const x = vv * N
    const i = Math.min(Math.floor(x), N - 1)
    const t = x - i
    const at = j => j <= 0 ? 0 : j >= N ? (base ? 0 : P.projF[a]) : chi[(j - 1) * K + a]
    const y0 = i - 1 < 0 ? -at(1) : at(i - 1)
    const y1 = at(i)
    const y2 = at(i + 1)
    // past the surface, the parabola through the last three points, so the slope there keeps its second order
    const y3 = i + 2 > N ? 3 * at(N) - 3 * at(N - 1) + at(N - 2) : at(i + 2)
    return y1 + 0.5 * t * (y2 - y0 + t * (2 * y0 - 5 * y1 + 4 * y2 - y3 + t * (3 * (y1 - y2) + y3 - y0)))
  }

  /** Psi at (u, mu), and with `parts`, its slopes d_u and d_mu into parts[0], parts[1]. */
  function psiAt (chi, u, mu, parts) {
    const m = Math.abs(mu)
    legendre(m, K, value, slope)
    const F = base ? P.F(m) : 0
    let s = Math.pow(u, P.p) * F
    for (let a = 0; a < K; a++) s += chiAt(chi, u, a) * (1 - m * m) * slope[a]
    if (parts) {
      const e = 1e-6
      const uu = Math.min(Math.max(u, 2 * e), 1 - 2 * e)
      let sp = Math.pow(uu + e, P.p) * F
      let sm = Math.pow(uu - e, P.p) * F
      let sMu = base ? Math.pow(u, P.p) * P.F(m, true) : 0
      for (let a = 0; a < K; a++) {
        const l = 2 * a + 1
        sp += chiAt(chi, uu + e, a) * (1 - m * m) * slope[a]
        sm += chiAt(chi, uu - e, a) * (1 - m * m) * slope[a]
        sMu += chiAt(chi, u, a) * -l * (l + 1) * value[a]
      }
      parts[0] = (sp - sm) / (2 * e)
      parts[1] = mu < 0 ? -sMu : sMu
    }
    return s
  }

  return { K, N, M, size, d, base, power: k, P, setIndex, residual, newton, arcStep, psiAt, chiAt, us, blockSolve, res, jac }
}

// ---------------------------------------------------------------------------------------------------------
// Lines of a solved field

/** u where Psi(u, mu) = psi on the line, by bisection then Newton, or -1 if the line does not reach mu. */
export function lineAt (solver, chi, psi, mu) {
  // Psi rises from 0 at u = 0; where it passes psi first
  let lo = 0
  let hi = 1
  if (solver.psiAt(chi, 1, mu) < psi) return -1
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi)
    if (solver.psiAt(chi, mid, mu) < psi) lo = mid
    else hi = mid
  }
  return 0.5 * (lo + hi)
}

/**
 * The twist pole to pole of the line that crosses the equator at u = 1 / reach: 2 I(psi) int_0^mu_foot dmu /
 * (alpha^2 (1 - mu^2) u^2 d_u Psi) along it, by Gauss's quadrature in theta between the equator and its foot.
 */
export function lineTwist (solver, chi, reach, points = 64) {
  const { p, C } = solver.P
  const psi = solver.psiAt(chi, 1 / reach, 0)
  // the foot: Psi(1, mu) = F(mu) = psi
  let lo = 0
  let hi = 1
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi)
    if (solver.P.F(mid) > psi) lo = mid
    else hi = mid
  }
  const muFoot = 0.5 * (lo + hi)
  const I = Math.sqrt(C * p / (1 + p)) * Math.pow(psi, 1 + 1 / p)
  const { x, w } = gauss(points)
  const thetaFoot = Math.acos(muFoot)
  const parts = [0, 0]
  let sum = 0
  for (let i = 0; i < points; i++) {
    // theta from the foot to the equator; dmu = sin(theta) dtheta
    const theta = thetaFoot + (Math.PI / 2 - thetaFoot) * (x[i] + 1) / 2
    const mu = Math.cos(theta)
    const u = lineAt(solver, chi, psi, mu)
    solver.psiAt(chi, u, mu, parts)
    const a2 = 1 - solver.d * u
    const sin = Math.sin(theta)
    sum += w[i] * (Math.PI / 2 - thetaFoot) / 2 * sin / (a2 * sin * sin * u * u * parts[0])
  }
  return 2 * I * sum
}
