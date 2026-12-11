// The pair's clock as light keeps it (F27): where the two holes of a pair stand, how they move and how each spins
// at any moment of the pair's time, from the pair as it stands at one moment, by the closed forms the scene's pair
// keeps from step to step (companion.ts): Peters' closing, a(t)^4 = C (t_c - t), with the phase Kepler's rate
// turns over it, omega = k / max(a, F)^1.5 (closedPhase's law, Orbit Floor F holding the rate); the orbit's plane
// turned by the spins' precession, psi' = P |J(a)| / max(a, F)^3 about J(a) = L(a) m + S (precessPair's law, L =
// lean sqrt(max(a, F)) along the plane's normal m as Orbit Tilt sets it, S the spins as Spin Tilt and Spin Axis set
// them), the plane carried from where its tilt sets it by the shortest turn to where it then faces and the spins
// turned as they are (scene.ts); and one hole from the moment the two merge, the gap's fourth power spent, of the
// mass and spin the two leave, moving at the waves' kick once the scene holds one.
//
// What light needs of a hole is where it stands, its velocity, its acceleration and that one's rate (pair_metric.ts:
// the metric's motion terms), and its spin. The places are the closed forms' own, and the rest their exact rates:
// the line between the two turns at Omega = omega m + Omega_T, Omega_T the turn of the shortest turn as the plane's
// normal m moves, m x m' - (K . m') / (1 + m0 . m) m with K = m0 x m (m0 the normal as its tilt sets it), m moving
// as psi grows and as J's direction moves while L shrinks; its gap moves at a'; and each rate is the one before
// taken on, to the third rates of a, omega, J, psi and m.
//
// Lengths in the units the clock is handed (the echo's: the main hole's r_s), times in the pair's own time of the
// world's light (Orbit Speed in the rates).

// A clock at a moment, its "reference": Kepler's k, signed, about the plane's normal; C, the rate the gap's fourth
// power falls at (0 without Inspiral); the Orbit Floor F; when the two merge, t_c, from the reference (Infinity:
// never; at or below 0: they are one already); the gap at the reference while C is 0; P, the precession's rate
// over |J| / max(a, F)^3 (0 while the plane does not turn); L's lean; S, the spins summed as precessPair sums them
// (or, while the plane does not turn, the axis it was last turned about, the lean 0); the plane's normal m0 as its
// tilt sets it; the line from the main hole to the second as that plane holds it, and psi, how far the plane has
// turned, both at the reference or the merger if that came first; each hole's spin, chi along its axis, as the
// tilt and the knobs set it; and the hole the two leave: its size (0 where they never merge, whatever t_c says),
// its spin as the spins are laid, before precession (it turns with them up to the merger), its place from the
// pair's centre at the reference and its velocity, the kick
export const PAIR_CLOCK = {
  kepler: 0, closing: 1, floor: 2, merger: 3, gap: 4, precess: 5, lean: 6, total: 7, base: 10, line: 13, turned: 16, spins: 17,
  mergedSize: 23, mergedSpin: 24, mergedAt: 27, kick: 30, length: 33
} as const

// The clock's vectors, which turn with a frame the clock is laid in
export const CLOCK_VECTORS = [
  PAIR_CLOCK.total, PAIR_CLOCK.base, PAIR_CLOCK.line, PAIR_CLOCK.spins, PAIR_CLOCK.spins + 3, PAIR_CLOCK.mergedSpin, PAIR_CLOCK.mergedAt, PAIR_CLOCK.kick
] as const

// What clockHoles hands back: each hole's place, velocity, acceleration, that one's rate and spin, the main hole's
// first, and their sizes (the second's 0 once the two are one)
export const CLOCK_HOLES = { places: 0, speeds: 6, falls: 12, jerks: 18, spins: 24, sizes: 30, length: 32 } as const

/** Whether a clock moves the pair as a circle would not: it closes, it turns its plane or the two merge. */
export const clockOn = (clock: ArrayLike<number>, at: number) =>
  clock[at + PAIR_CLOCK.closing] > 0 || clock[at + PAIR_CLOCK.precess] !== 0 || clock[at + PAIR_CLOCK.mergedSize] > 0

/** When the two merge, from the clock's reference: never where it holds no hole they leave. */
export const clockMerger = (clock: ArrayLike<number>, at: number) =>
  clock[at + PAIR_CLOCK.mergedSize] > 0 ? clock[at + PAIR_CLOCK.merger] : Infinity

// (1 - (1 - x)^p) / (p x), 1 at x 0: the share of a span's start the closed forms keep, written so no digit is lost
// where little of it closes
function kept (x: number, p: number) {
  return x === 0 ? 1 : -Math.expm1(p * Math.log1p(-x)) / (p * x)
}

// Gauss and Legendre's five points on -1 to 1 and their weights, as precessPair's
const NODES = [-0.906179845938664, -0.5384693101056831, 0, 0.5384693101056831, 0.906179845938664]
const WEIGHTS = [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891]

// |J| at a gap whose root is s, and S along m0
function momentum (clock: ArrayLike<number>, at: number, s: number, along: number) {
  const C = PAIR_CLOCK
  const lean = clock[at + C.lean]
  const tx = clock[at + C.total]
  const ty = clock[at + C.total + 1]
  const tz = clock[at + C.total + 2]
  return Math.sqrt(Math.max(lean * lean * s * s + 2 * lean * s * along + tx * tx + ty * ty + tz * tz, 0))
}

// omega (which 0) or psi' (which 1) at the gap a, S along m0 `along`
function sweptRate (clock: ArrayLike<number>, at: number, a: number, which: number, along: number) {
  const held = Math.max(a, clock[at + PAIR_CLOCK.floor])
  return which === 0 ? clock[at + PAIR_CLOCK.kepler] / (held * Math.sqrt(held))
    : clock[at + PAIR_CLOCK.precess] * momentum(clock, at, Math.sqrt(held), along) / (held * held * held)
}

/**
 * The turn of the orbit (which 0) or of its plane (which 1) between the moments `from` and `to` of a clock, both
 * before the merger: omega or psi' integrated over Peters' closing above the floor, in closed form for the orbit
 * and by Gauss and Legendre's five points in the root of the gap for the plane, as precessPair does, each taken
 * from the span's start so a short span loses no digits; at the floor's rate below it.
 */
export function clockSwept (clock: ArrayLike<number>, at: number, from: number, to: number, which: number) {
  const C = PAIR_CLOCK
  if (to === from) return 0
  const sign = to > from ? 1 : -1
  const lo = Math.min(from, to)
  const hi = Math.max(from, to)
  const k = clock[at + C.kepler]
  if (which === 1 && clock[at + C.precess] === 0) return 0
  const F = clock[at + C.floor]
  const rate = clock[at + C.closing]
  const along = clock[at + C.base] * clock[at + C.total] + clock[at + C.base + 1] * clock[at + C.total + 1] + clock[at + C.base + 2] * clock[at + C.total + 2]
  if (!(rate > 0)) return sign * sweptRate(clock, at, clock[at + C.gap], which, along) * (hi - lo)
  const merger = clockMerger(clock, at)
  // Above the floor until the gap's fourth power falls to F's
  const floorAt = merger - F * F * F * F / rate
  let swept = 0
  const top = Math.min(hi, floorAt)
  if (lo < top) {
    const start = rate * (merger - lo)
    const span = top - lo
    const x = rate * span / start
    const a = Math.sqrt(Math.sqrt(start))
    if (which === 0) swept += k / (a * Math.sqrt(a)) * span * kept(x, 0.625)
    else {
      // In s = sqrt(a): dt = -8 s^7 ds / C, psi' = P |J| / s^6, so the turn is 8 P / C times the integral of s |J|
      // over s from where the span ends to where it starts, its width s0 x / 8 kept(x, 1 / 8)
      const s0 = Math.sqrt(a)
      const width = s0 * x / 8 * kept(x, 0.125)
      let sum = 0
      for (let node = 0; node < 5; node++) {
        const s = s0 - width / 2 + NODES[node] * width / 2
        sum += WEIGHTS[node] * s * momentum(clock, at, s, along)
      }
      swept += clock[at + C.precess] * s0 * span / start * kept(x, 0.125) * sum / 2
    }
  }
  if (hi > floorAt) swept += sweptRate(clock, at, F, which, along) * (hi - Math.max(lo, floorAt))
  return sign * swept
}

// Scratch numbers: a frame allocates none. Vectors of v by their first number: J's direction and its three
// rates, the plane's normal m and its three, m0, the shortest turn's K and its two rates, the line before the
// shortest turn, the line and its three rates, Omega and its two, Omega_T's parts, two at hand; and the cosine and
// sine of psi, J along m0 and the share of J the turn of psi takes, each with its three rates
const v = new Float64Array(72)
const J = 0
const M = 12
const B = 24
const K = 27
const E = 36
const U = 39
const OM = 51
const OT = 60
const TMP = 66
const TMP2 = 69
const cs = new Float64Array(4)
const sn = new Float64Array(4)
const ps = new Float64Array(4)
const gs = new Float64Array(4)
// Pascal's triangle by rows of four
const BINOMIAL = [1, 0, 0, 0, 1, 1, 0, 0, 1, 2, 1, 0, 1, 3, 3, 1]

// Rodrigues: `vector` (x, y, z) turned by `angle` about the unit (kx, ky, kz), into `out` at `to`
function turnInto (out: Float64Array, to: number, kx: number, ky: number, kz: number, angle: number, x: number, y: number, z: number) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const along = (kx * x + ky * y + kz * z) * (1 - cos)
  out[to] = x * cos + (ky * z - kz * y) * sin + kx * along
  out[to + 1] = y * cos + (kz * x - kx * z) * sin + ky * along
  out[to + 2] = z * cos + (kx * y - ky * x) * sin + kz * along
}

// a x b into `to`, all of v
function crossInto (to: number, a: number, b: number) {
  const x = v[a + 1] * v[b + 2] - v[a + 2] * v[b + 1]
  const y = v[a + 2] * v[b] - v[a] * v[b + 2]
  const z = v[a] * v[b + 1] - v[a + 1] * v[b]
  v[to] = x
  v[to + 1] = y
  v[to + 2] = z
}
const dotOf = (a: number, b: number) => v[a] * v[b] + v[a + 1] * v[b + 1] + v[a + 2] * v[b + 2]

/**
 * The pair a clock (laid in `clock` from `at`, PAIR_CLOCK) holds `tau` after its reference, its centre (cx, cy,
 * cz), the main hole's size `size1` and the second's `size2` before they merge: each hole's place, velocity,
 * acceleration, that one's rate, spin and size, into `out` (CLOCK_HOLES). Allocates nothing.
 */
export function clockHoles (clock: ArrayLike<number>, at: number, cx: number, cy: number, cz: number, size1: number, size2: number, tau: number,
  out: Float64Array) {
  const C = PAIR_CLOCK
  const H = CLOCK_HOLES
  const merger = clockMerger(clock, at)
  if (tau >= merger) {
    // One hole, of the mass and spin the two leave, carried by the kick
    for (let c = 0; c < 3; c++) {
      const kick = clock[at + C.kick + c]
      const place = (c === 0 ? cx : c === 1 ? cy : cz) + clock[at + C.mergedAt + c] + kick * tau
      out[H.places + c] = place
      out[H.places + 3 + c] = place
      out[H.speeds + c] = kick
      out[H.speeds + 3 + c] = kick
      out[H.falls + c] = 0
      out[H.falls + 3 + c] = 0
      out[H.jerks + c] = 0
      out[H.jerks + 3 + c] = 0
      out[H.spins + 3 + c] = 0
    }
    // Its spin, laid as the spins are, before precession, turned as the plane stood as they met
    const held = clock[at + C.floor]
    const lean = clock[at + C.lean] * Math.sqrt(held)
    let jx = lean * clock[at + C.base] + clock[at + C.total]
    let jy = lean * clock[at + C.base + 1] + clock[at + C.total + 1]
    let jz = lean * clock[at + C.base + 2] + clock[at + C.total + 2]
    const n = Math.sqrt(jx * jx + jy * jy + jz * jz)
    jx /= n
    jy /= n
    jz /= n
    const psi = clock[at + C.turned] + clockSwept(clock, at, Math.min(0, merger), merger, 1)
    turnInto(out, H.spins, jx, jy, jz, psi, clock[at + C.mergedSpin], clock[at + C.mergedSpin + 1], clock[at + C.mergedSpin + 2])
    out[H.sizes] = clock[at + C.mergedSize]
    out[H.sizes + 1] = 0
    return out
  }
  const rate = clock[at + C.closing]
  const F = clock[at + C.floor]
  // The gap and its rates
  let a = clock[at + C.gap]
  let da = 0
  let dda = 0
  let ddda = 0
  if (rate > 0) {
    const left = merger - tau
    a = Math.sqrt(Math.sqrt(rate * left))
    da = -a / (4 * left)
    dda = -3 * a / (16 * left * left)
    ddda = -21 * a / (64 * left * left * left)
  }
  const above = rate > 0 && a > F
  const held = Math.max(a, F)
  // The orbit's rate and its rates
  const k = clock[at + C.kepler]
  const omega = k / (held * Math.sqrt(held))
  const dOmega = above ? -1.5 * omega * da / a : 0
  const ddOmega = above ? -1.5 * (dOmega * da + omega * dda - omega * da * da / a) / a : 0
  // How far the orbit and its plane have turned since the clock's own moment, the reference or the merger
  const since = Math.min(0, merger)
  const phase = clockSwept(clock, at, since, tau, 0)
  const psi = clock[at + C.turned] + clockSwept(clock, at, since, tau, 1)
  // L = lean sqrt(max(a, F)) along m0 and its rates; J = L m0 + S, its length n and its direction, each with its
  // rates (J's own rates are L's along m0)
  const P = clock[at + C.precess]
  const lean = clock[at + C.lean]
  const root = Math.sqrt(held)
  const L = lean * root
  const L1 = above ? lean * da / (2 * root) : 0
  const L2 = above ? lean * (dda / (2 * root) - da * da / (4 * a * root)) : 0
  const L3 = above ? lean * (ddda / (2 * root) - 3 * da * dda / (4 * a * root) + 3 * da * da * da / (8 * a * a * root)) : 0
  for (let c = 0; c < 3; c++) {
    v[B + c] = clock[at + C.base + c]
    v[J + c] = L * v[B + c] + clock[at + C.total + c]
  }
  const n = Math.sqrt(dotOf(J, J))
  for (let c = 0; c < 3; c++) v[J + c] /= n
  ps[0] = dotOf(J, B)
  const n1 = L1 * ps[0]
  for (let c = 0; c < 3; c++) v[J + 3 + c] = (L1 * v[B + c] - v[J + c] * n1) / n
  ps[1] = dotOf(J + 3, B)
  const n2 = L1 * ps[1] + L2 * ps[0]
  for (let c = 0; c < 3; c++) v[J + 6 + c] = (L2 * v[B + c] - 2 * v[J + 3 + c] * n1 - v[J + c] * n2) / n
  ps[2] = dotOf(J + 6, B)
  const n3 = L1 * ps[2] + 2 * L2 * ps[1] + L3 * ps[0]
  for (let c = 0; c < 3; c++) v[J + 9 + c] = (L3 * v[B + c] - 3 * v[J + 6 + c] * n1 - 3 * v[J + 3 + c] * n2 - v[J + c] * n3) / n
  ps[3] = dotOf(J + 9, B)
  // psi' = P n / max(a, F)^3 and its rates
  const a3 = held * held * held
  const psi1 = P * n / a3
  const psi2 = above ? P * (n1 - 3 * n * da / a) / a3 : 0
  const psi3 = above ? P * (n2 - 6 * n1 * da / a - 3 * n * dda / a + 12 * n * da * da / (a * a)) / a3 : 0
  // m = m0 cos psi + (J x m0) sin psi + J (J . m0)(1 - cos psi), and its rates by Leibniz's rule
  const cos = Math.cos(psi)
  const sin = Math.sin(psi)
  cs[0] = cos
  cs[1] = -sin * psi1
  cs[2] = -cos * psi1 * psi1 - sin * psi2
  cs[3] = sin * psi1 * psi1 * psi1 - 3 * cos * psi1 * psi2 - sin * psi3
  sn[0] = sin
  sn[1] = cos * psi1
  sn[2] = -sin * psi1 * psi1 + cos * psi2
  sn[3] = -cos * psi1 * psi1 * psi1 - 3 * sin * psi1 * psi2 + cos * psi3
  for (let r = 0; r < 4; r++) {
    gs[r] = r === 0 ? ps[0] * (1 - cos) : ps[r] * (1 - cos)
    for (let j = 1; j <= r; j++) gs[r] -= BINOMIAL[4 * r + j] * ps[r - j] * cs[j]
  }
  for (let r = 0; r < 4; r++) {
    const to = M + 3 * r
    for (let c = 0; c < 3; c++) v[to + c] = v[B + c] * cs[r]
    for (let j = 0; j <= r; j++) {
      crossInto(TMP, J + 3 * j, B)
      const times = BINOMIAL[4 * r + j]
      for (let c = 0; c < 3; c++) v[to + c] += times * (v[TMP + c] * sn[r - j] + v[J + 3 * j + c] * gs[r - j])
    }
  }
  // The shortest turn from m0 onto m, T v = (m0 . m) v + K x v + K (K . v) / (1 + m0 . m), K = m0 x m, and its own
  // turn Omega_T = m x m' + lambda m, lambda = -(K . m') / (1 + m0 . m), with their rates
  for (let r = 0; r < 3; r++) crossInto(K + 3 * r, B, M + 3 * r)
  const meet = 1 / Math.max(1 + dotOf(B, M), 1e-12)
  const bm1 = dotOf(B, M + 3)
  const bm2 = dotOf(B, M + 6)
  const twist = -dotOf(K, M + 3) * meet
  const turning = dotOf(K, M + 6) + twist * bm1
  const twist1 = -turning * meet
  const twist2 = meet * meet * bm1 * turning - meet * (dotOf(K + 3, M + 6) + dotOf(K, M + 9) + twist1 * bm1 + twist * bm2)
  crossInto(OT, M, M + 3)
  crossInto(OT + 3, M, M + 6)
  crossInto(TMP, M + 3, M + 6)
  crossInto(TMP2, M, M + 9)
  for (let c = 0; c < 3; c++) {
    const m0 = v[M + c]
    const m1 = v[M + 3 + c]
    const m2 = v[M + 6 + c]
    v[OM + c] = omega * m0 + v[OT + c] + twist * m0
    v[OM + 3 + c] = dOmega * m0 + omega * m1 + v[OT + 3 + c] + twist1 * m0 + twist * m1
    v[OM + 6 + c] = ddOmega * m0 + 2 * dOmega * m1 + omega * m2 + v[TMP + c] + v[TMP2 + c] + twist2 * m0 + 2 * twist1 * m1 + twist * m2
  }
  // The line: turned by the orbit about m0 from where the clock holds it, then by the shortest turn onto m; its
  // rates u' = Omega x u, u'' = Omega' x u + Omega x u', u''' = Omega'' x u + 2 Omega' x u' + Omega x u''
  turnInto(v, E, v[B], v[B + 1], v[B + 2], phase, clock[at + C.line], clock[at + C.line + 1], clock[at + C.line + 2])
  crossInto(TMP, K, E)
  const cosine = dotOf(B, M)
  const kE = dotOf(K, E) * meet
  for (let c = 0; c < 3; c++) v[U + c] = cosine * v[E + c] + v[TMP + c] + v[K + c] * kE
  crossInto(U + 3, OM, U)
  crossInto(U + 6, OM + 3, U)
  crossInto(TMP, OM, U + 3)
  for (let c = 0; c < 3; c++) v[U + 6 + c] += v[TMP + c]
  crossInto(U + 9, OM + 6, U)
  crossInto(TMP, OM + 3, U + 3)
  crossInto(TMP2, OM, U + 6)
  for (let c = 0; c < 3; c++) v[U + 9 + c] += 2 * v[TMP + c] + v[TMP2 + c]
  // Each hole along the line by its share of the mass, the main one back along it
  const mass = size1 + size2
  for (let h = 0; h < 2; h++) {
    const share = h === 0 ? -size2 / mass : size1 / mass
    const d = share * a
    const dd = share * da
    const ddd = share * dda
    const dddd = share * ddda
    out[H.places + 3 * h] = cx + d * v[U]
    out[H.places + 3 * h + 1] = cy + d * v[U + 1]
    out[H.places + 3 * h + 2] = cz + d * v[U + 2]
    for (let c = 0; c < 3; c++) {
      out[H.speeds + 3 * h + c] = dd * v[U + c] + d * v[U + 3 + c]
      out[H.falls + 3 * h + c] = ddd * v[U + c] + 2 * dd * v[U + 3 + c] + d * v[U + 6 + c]
      out[H.jerks + 3 * h + c] = dddd * v[U + c] + 3 * ddd * v[U + 3 + c] + 3 * dd * v[U + 6 + c] + d * v[U + 9 + c]
    }
    const spin = C.spins + 3 * h
    turnInto(out, H.spins + 3 * h, v[J], v[J + 1], v[J + 2], psi, clock[at + spin], clock[at + spin + 1], clock[at + spin + 2])
  }
  out[H.sizes] = size1
  out[H.sizes + 1] = size2
  return out
}

/**
 * The clock `tau` after the reference of the clock in `clock` from `at`, into `out` from `to` (they may be one):
 * the same pair, held at that moment. Allocates nothing.
 */
export function clockMoved (clock: ArrayLike<number>, at: number, tau: number, out: Float64Array | number[], to: number) {
  const C = PAIR_CLOCK
  const merger = clockMerger(clock, at)
  const since = Math.min(0, merger)
  const until = Math.min(tau, merger)
  const phase = clockSwept(clock, at, since, until, 0)
  const psi = clock[at + C.turned] + clockSwept(clock, at, since, until, 1)
  const bx = clock[at + C.base]
  const by = clock[at + C.base + 1]
  const bz = clock[at + C.base + 2]
  const lx = clock[at + C.line]
  const ly = clock[at + C.line + 1]
  const lz = clock[at + C.line + 2]
  for (let c = 0; c < C.length; c++) out[to + c] = clock[at + c]
  const cos = Math.cos(phase)
  const sin = Math.sin(phase)
  const along = (bx * lx + by * ly + bz * lz) * (1 - cos)
  out[to + C.line] = lx * cos + (by * lz - bz * ly) * sin + bx * along
  out[to + C.line + 1] = ly * cos + (bz * lx - bx * lz) * sin + by * along
  out[to + C.line + 2] = lz * cos + (bx * ly - by * lx) * sin + bz * along
  out[to + C.turned] = psi % (2 * Math.PI)
  out[to + C.merger] = merger - tau
  const rate = clock[at + C.closing]
  if (rate > 0) out[to + C.gap] = Math.sqrt(Math.sqrt(rate * Math.max(merger - tau, 0)))
  for (let c = 0; c < 3; c++) out[to + C.mergedAt + c] = clock[at + C.mergedAt + c] + clock[at + C.kick + c] * tau
  return out
}

/**
 * The turn of the pair a clock holds at its reference, Kepler's rate about the plane's normal as it then faces,
 * into `out` from `to`: none once the two are one.
 */
export function clockTurn (clock: ArrayLike<number>, at: number, out: Float64Array | number[], to: number) {
  const C = PAIR_CLOCK
  const merger = clockMerger(clock, at)
  out[to] = 0
  out[to + 1] = 0
  out[to + 2] = 0
  if (merger <= 0) return out
  const rate = clock[at + C.closing]
  const a = rate > 0 ? Math.sqrt(Math.sqrt(rate * merger)) : clock[at + C.gap]
  const held = Math.max(a, clock[at + C.floor])
  const omega = clock[at + C.kepler] / (held * Math.sqrt(held))
  const L = clock[at + C.lean] * Math.sqrt(held)
  const bx = clock[at + C.base]
  const by = clock[at + C.base + 1]
  const bz = clock[at + C.base + 2]
  let jx = L * bx + clock[at + C.total]
  let jy = L * by + clock[at + C.total + 1]
  let jz = L * bz + clock[at + C.total + 2]
  const n = Math.sqrt(jx * jx + jy * jy + jz * jz)
  jx /= n
  jy /= n
  jz /= n
  turnInto(v, TMP, jx, jy, jz, clock[at + C.turned], bx, by, bz)
  for (let c = 0; c < 3; c++) out[to + c] = omega * v[TMP + c]
  return out
}

/**
 * The clock in `clock` from `at` laid in another frame, its vectors along the unit rows (ax, ay, az), (bx, by,
 * bz) and (fx, fy, fz) of that frame, into `out` from `to`. Allocates nothing.
 */
export function clockTurned (clock: ArrayLike<number>, at: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number,
  fx: number, fy: number, fz: number, out: Float64Array | number[], to: number) {
  for (let c = 0; c < PAIR_CLOCK.length; c++) out[to + c] = clock[at + c]
  for (const vector of CLOCK_VECTORS) {
    const x = clock[at + vector]
    const y = clock[at + vector + 1]
    const z = clock[at + vector + 2]
    out[to + vector] = x * ax + y * ay + z * az
    out[to + vector + 1] = x * bx + y * by + z * bz
    out[to + vector + 2] = x * fx + y * fy + z * fz
  }
  return out
}

// (1 - (1 - x)^p) / (p x) for the card: its series where x is small, which a float's pow loses there
function keptGlsl (name: string, p: number) {
  let coefficient = 1
  const terms: string[] = []
  for (let n = 1; n <= 5; n++) {
    coefficient *= (n - p) / (n + 1)
    terms.push(coefficient.toExponential(9))
  }
  const series = terms.reduceRight((inner, term) => `${term} + x * (${inner})`, '0.0')
  return `  float ${name} (float x) {
    return abs(x) < 0.05 ? 1.0 + x * (${series}) : (1.0 - pow(1.0 - x, ${p.toFixed(3)})) / (${p.toFixed(3)} * x);
  }`
}

// The clock as the card's functions take it, ten numbers of four (clockRows of blast_echo_moving.ts): Kepler's k,
// C, the floor and the merger; the gap, P, the lean and psi; S, and 1 where the clock moves the pair as a circle
// would not (clockOn); m0; the line; each hole's spin; the hole the two leave, its spin and size; its place from the
// centre; its kick. Plain vectors and no struct, which the laws' reader of GLSL does not read (glsl_run.mjs)
export const CLOCK_NAMES = ['Law', 'Rates', 'Total', 'Base', 'Line', 'First', 'Second', 'Merged', 'MergedAt', 'Kick'] as const
/** The clock's ten parameters of a GLSL function, by `prefix`, and the same names as its arguments. */
export const clockParams = (prefix = 'clock', out = '') => CLOCK_NAMES.map(name => `${out}vec4 ${prefix}${name}`).join(', ')
export const clockArgs = (prefix = 'clock') => CLOCK_NAMES.map(name => `${prefix}${name}`).join(', ')
const CLOCK_PARAMS = clockParams()
const CLOCK_ARGS = clockArgs()

export const PAIR_CLOCK_GLSL = `${keptGlsl('clockKept8', 0.125)}

${keptGlsl('clockKept58', 0.625)}

  // |J| at a gap whose root is s, S along m0 "along"
  float clockMomentum (${CLOCK_PARAMS}, float s, float along) {
    return sqrt(max(clockRates.z * clockRates.z * s * s + 2.0 * clockRates.z * s * along + dot(clockTotal.xyz, clockTotal.xyz), 0.0));
  }

  // clockSwept of pair_clock.ts for both turns in one pass: how far the orbit ("phase") and its plane ("psi") have
  // turned between two moments before the merger
  void clockTurns (${CLOCK_PARAMS}, float from, float to, out float phase, out float psi) {
    phase = 0.0;
    psi = 0.0;
    float sign = to > from ? 1.0 : -1.0;
    float lo = min(from, to);
    float hi = max(from, to);
    float rate = clockLaw.y;
    float F = clockLaw.z;
    float along = dot(clockBase.xyz, clockTotal.xyz);
    float merger = clockMerged.w > 0.0 ? clockLaw.w : 1.0e30;
    // Above the floor until the gap's fourth power falls to F's; at the gap with no closing
    float floorAt = rate > 0.0 ? merger - F * F * F * F / rate : -1.0e30;
    float top = min(hi, floorAt);
    if (lo < top) {
      float start = rate * (merger - lo);
      float span = top - lo;
      float x = rate * span / start;
      float a = sqrt(sqrt(start));
      phase += clockLaw.x / (a * sqrt(a)) * span * clockKept58(x);
      float s0 = sqrt(a);
      float width = s0 * x / 8.0 * clockKept8(x);
      float sum = 0.0;
      for (int node = 0; node < 5; node++) {
        float t = node == 0 ? ${-0.906179845938664} : node == 1 ? ${-0.5384693101056831} : node == 2 ? 0.0 : node == 3 ? ${0.5384693101056831} : ${0.906179845938664};
        float s = s0 - 0.5 * width + t * 0.5 * width;
        sum += (node == 0 || node == 4 ? ${0.2369268850561891} : node == 2 ? ${0.5688888888888889} : ${0.4786286704993665}) * s * clockMomentum(${CLOCK_ARGS}, s, along);
      }
      psi += clockRates.y * s0 * span / start * clockKept8(x) * sum / 2.0;
    }
    float held = rate > 0.0 ? F : max(clockRates.x, F);
    float level = hi - max(lo, floorAt);
    if (level > 0.0) {
      phase += clockLaw.x / (held * sqrt(held)) * level;
      psi += clockRates.y * clockMomentum(${CLOCK_ARGS}, sqrt(held), along) / (held * held * held) * level;
    }
    phase *= sign;
    psi *= sign;
  }

  // clockHoles of pair_clock.ts: the pair the clock holds "tau" after its reference, its centre "centre" and the
  // holes' sizes before they merge "masses": each hole's place, velocity, acceleration, that one's rate and spin,
  // and their sizes (the second's 0 once the two are one)
  void clockHoles (${CLOCK_PARAMS}, vec3 centre, vec2 masses, float tau, out vec3 p1, out vec3 p2, out vec3 v1, out vec3 v2, out vec3 w1,
    out vec3 w2, out vec3 j1, out vec3 j2, out vec3 s1, out vec3 s2, out vec2 sizes) {
    float merger = clockMerged.w > 0.0 ? clockLaw.w : 1.0e30;
    // How far the orbit and its plane have turned since the clock's own moment, the reference or the merger, up to
    // this one or the merger
    float phase;
    float psi;
    clockTurns(${CLOCK_ARGS}, min(0.0, merger), min(tau, merger), phase, psi);
    psi += clockRates.w;
    if (tau >= merger) {
      p1 = centre + clockMergedAt.xyz + clockKick.xyz * tau;
      p2 = p1;
      v1 = clockKick.xyz;
      v2 = clockKick.xyz;
      w1 = vec3(0.0);
      w2 = vec3(0.0);
      j1 = vec3(0.0);
      j2 = vec3(0.0);
      vec3 J = clockRates.z * sqrt(clockLaw.z) * clockBase.xyz + clockTotal.xyz;
      s1 = turnAbout(clockMerged.xyz, normalize(J), psi);
      s2 = vec3(0.0);
      sizes = vec2(clockMerged.w, 0.0);
      return;
    }
    float rate = clockLaw.y;
    float F = clockLaw.z;
    // The gap and its rates; the orbit's rate and its rates
    float a = clockRates.x;
    float da = 0.0;
    float dda = 0.0;
    float ddda = 0.0;
    if (rate > 0.0) {
      float left = merger - tau;
      a = sqrt(sqrt(rate * left));
      da = -a / (4.0 * left);
      dda = -3.0 * a / (16.0 * left * left);
      ddda = -21.0 * a / (64.0 * left * left * left);
    }
    bool above = rate > 0.0 && a > F;
    float held = max(a, F);
    float omega = clockLaw.x / (held * sqrt(held));
    float dOmega = above ? -1.5 * omega * da / a : 0.0;
    float ddOmega = above ? -1.5 * (dOmega * da + omega * dda - omega * da * da / a) / a : 0.0;
    // L along m0 and its rates; J's length, its direction and their rates
    float P = clockRates.y;
    float lean = clockRates.z;
    float root = sqrt(held);
    float L1 = above ? lean * da / (2.0 * root) : 0.0;
    float L2 = above ? lean * (dda / (2.0 * root) - da * da / (4.0 * a * root)) : 0.0;
    float L3 = above ? lean * (ddda / (2.0 * root) - 3.0 * da * dda / (4.0 * a * root) + 3.0 * da * da * da / (8.0 * a * a * root)) : 0.0;
    vec3 B = clockBase.xyz;
    vec3 J0 = lean * root * B + clockTotal.xyz;
    float n = length(J0);
    J0 /= n;
    float q0 = dot(J0, B);
    float n1 = L1 * q0;
    vec3 J1 = (L1 * B - J0 * n1) / n;
    float q1 = dot(J1, B);
    float n2 = L1 * q1 + L2 * q0;
    vec3 J2 = (L2 * B - 2.0 * J1 * n1 - J0 * n2) / n;
    float q2 = dot(J2, B);
    float n3 = L1 * q2 + 2.0 * L2 * q1 + L3 * q0;
    vec3 J3 = (L3 * B - 3.0 * J2 * n1 - 3.0 * J1 * n2 - J0 * n3) / n;
    float q3 = dot(J3, B);
    float a3 = held * held * held;
    float psi1 = P * n / a3;
    float psi2 = above ? P * (n1 - 3.0 * n * da / a) / a3 : 0.0;
    float psi3 = above ? P * (n2 - 6.0 * n1 * da / a - 3.0 * n * dda / a + 12.0 * n * da * da / (a * a)) / a3 : 0.0;
    // m and its rates
    float co = cos(psi);
    float si = sin(psi);
    float c1 = -si * psi1;
    float c2 = -co * psi1 * psi1 - si * psi2;
    float c3 = si * psi1 * psi1 * psi1 - 3.0 * co * psi1 * psi2 - si * psi3;
    float sn1 = co * psi1;
    float sn2 = -si * psi1 * psi1 + co * psi2;
    float sn3 = -co * psi1 * psi1 * psi1 - 3.0 * si * psi1 * psi2 + co * psi3;
    float g0 = q0 * (1.0 - co);
    float g1 = q1 * (1.0 - co) - q0 * c1;
    float g2 = q2 * (1.0 - co) - 2.0 * q1 * c1 - q0 * c2;
    float g3 = q3 * (1.0 - co) - 3.0 * q2 * c1 - 3.0 * q1 * c2 - q0 * c3;
    vec3 x0 = cross(J0, B);
    vec3 x1 = cross(J1, B);
    vec3 x2 = cross(J2, B);
    vec3 x3 = cross(J3, B);
    vec3 m0 = B * co + x0 * si + J0 * g0;
    vec3 m1 = B * c1 + x0 * sn1 + x1 * si + J0 * g1 + J1 * g0;
    vec3 m2 = B * c2 + x0 * sn2 + 2.0 * x1 * sn1 + x2 * si + J0 * g2 + 2.0 * J1 * g1 + J2 * g0;
    vec3 m3 = B * c3 + x0 * sn3 + 3.0 * x1 * sn2 + 3.0 * x2 * sn1 + x3 * si + J0 * g3 + 3.0 * J1 * g2 + 3.0 * J2 * g1 + J3 * g0;
    // The shortest turn onto m and its own turn, with their rates; Omega and its rates
    vec3 K0 = cross(B, m0);
    vec3 K1 = cross(B, m1);
    float meet = 1.0 / max(1.0 + dot(B, m0), 0.000001);
    float bm1 = dot(B, m1);
    float twist = -dot(K0, m1) * meet;
    float turning = dot(K0, m2) + twist * bm1;
    float twist1 = -turning * meet;
    float twist2 = meet * meet * bm1 * turning - meet * (dot(K1, m2) + dot(K0, m3) + twist1 * bm1 + twist * dot(B, m2));
    vec3 om0 = omega * m0 + cross(m0, m1) + twist * m0;
    vec3 om1 = dOmega * m0 + omega * m1 + cross(m0, m2) + twist1 * m0 + twist * m1;
    vec3 om2 = ddOmega * m0 + 2.0 * dOmega * m1 + omega * m2 + cross(m1, m2) + cross(m0, m3) + twist2 * m0 + 2.0 * twist1 * m1 + twist * m2;
    // The line and its rates
    vec3 e = turnAbout(clockLine.xyz, B, phase);
    vec3 u0 = dot(B, m0) * e + cross(K0, e) + K0 * (dot(K0, e) * meet);
    vec3 u1 = cross(om0, u0);
    vec3 u2 = cross(om1, u0) + cross(om0, u1);
    vec3 u3 = cross(om2, u0) + 2.0 * cross(om1, u1) + cross(om0, u2);
    // Each hole along it by its share of the mass
    float share1 = -masses.y / (masses.x + masses.y);
    float share2 = masses.x / (masses.x + masses.y);
    p1 = centre + share1 * a * u0;
    p2 = centre + share2 * a * u0;
    v1 = share1 * (da * u0 + a * u1);
    v2 = share2 * (da * u0 + a * u1);
    w1 = share1 * (dda * u0 + 2.0 * da * u1 + a * u2);
    w2 = share2 * (dda * u0 + 2.0 * da * u1 + a * u2);
    j1 = share1 * (ddda * u0 + 3.0 * dda * u1 + 3.0 * da * u2 + a * u3);
    j2 = share2 * (ddda * u0 + 3.0 * dda * u1 + 3.0 * da * u2 + a * u3);
    s1 = turnAbout(clockFirst.xyz, J0, psi);
    s2 = turnAbout(clockSecond.xyz, J0, psi);
    sizes = masses;
  }`

/**
 * Sets the line of the clock in `clock` from `at` so that the pair it holds at its reference lies along the unit
 * (ux, uy, uz) from the main hole to the second: that way turned back by the shortest turn from m0 onto the
 * plane's normal as it then faces.
 */
export function clockLine (clock: Float64Array, at: number, ux: number, uy: number, uz: number) {
  const C = PAIR_CLOCK
  const rate = clock[at + C.closing]
  const merger = clockMerger(clock, at)
  const a = rate > 0 ? Math.sqrt(Math.sqrt(rate * Math.max(merger, 0))) : clock[at + C.gap]
  const held = Math.max(a, clock[at + C.floor])
  const L = clock[at + C.lean] * Math.sqrt(held)
  const bx = clock[at + C.base]
  const by = clock[at + C.base + 1]
  const bz = clock[at + C.base + 2]
  let jx = L * bx + clock[at + C.total]
  let jy = L * by + clock[at + C.total + 1]
  let jz = L * bz + clock[at + C.total + 2]
  const n = Math.sqrt(jx * jx + jy * jy + jz * jz)
  jx /= n
  jy /= n
  jz /= n
  turnInto(v, TMP, jx, jy, jz, clock[at + C.turned], bx, by, bz)
  // The turn back, from m onto m0: K' = m x m0
  const mx = v[TMP]
  const my = v[TMP + 1]
  const mz = v[TMP + 2]
  const kx = my * bz - mz * by
  const ky = mz * bx - mx * bz
  const kz = mx * by - my * bx
  const cosine = mx * bx + my * by + mz * bz
  const meet = 1 / Math.max(1 + cosine, 1e-12)
  const along = (kx * ux + ky * uy + kz * uz) * meet
  clock[at + C.line] = cosine * ux + (ky * uz - kz * uy) + kx * along
  clock[at + C.line + 1] = cosine * uy + (kz * ux - kx * uz) + ky * along
  clock[at + C.line + 2] = cosine * uz + (kx * uy - ky * ux) + kz * along
}
