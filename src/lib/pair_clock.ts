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

// The spin of the hole the two leave, laid as the spins are, before precession, turned as the plane stood as they
// met, into `out` from `to`
function mergedSpin (clock: ArrayLike<number>, at: number, out: Float64Array, to: number) {
  const C = PAIR_CLOCK
  const merger = clockMerger(clock, at)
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
  turnInto(out, to, jx, jy, jz, psi, clock[at + C.mergedSpin], clock[at + C.mergedSpin + 1], clock[at + C.mergedSpin + 2])
}

// What layLine leaves beside the line: the gap and its three rates, and how far the plane has turned and that
// angle's rate
const gapRates = new Float64Array(4)
const turnRates = new Float64Array(2)

// The line from the main hole to the second that a clock holds `tau` after its reference, before the merger, and
// its three rates into v from U, J's direction and its rates into v from J, the gap and its rates into gapRates,
// psi and its rate into turnRates
function layLine (clock: ArrayLike<number>, at: number, tau: number) {
  const C = PAIR_CLOCK
  const merger = clockMerger(clock, at)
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
  gapRates[0] = a
  gapRates[1] = da
  gapRates[2] = dda
  gapRates[3] = ddda
  turnRates[0] = psi
  turnRates[1] = psi1
}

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
    mergedSpin(clock, at, out, H.spins)
    out[H.sizes] = clock[at + C.mergedSize]
    out[H.sizes + 1] = 0
    return out
  }
  layLine(clock, at, tau)
  const a = gapRates[0]
  const da = gapRates[1]
  const dda = gapRates[2]
  const ddda = gapRates[3]
  const psi = turnRates[0]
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

// What clockLineAt hands back: the unit line from the main hole to the second and its three rates, and each hole's
// spin
export const CLOCK_LINE = { line: 0, spins: 12, length: 18 } as const

/**
 * The line a clock holds `tau` after its reference, before the merger: the unit line from the main hole to the
 * second and its three rates, and each hole's spin, into `out` (CLOCK_LINE). Allocates nothing.
 */
export function clockLineAt (clock: ArrayLike<number>, at: number, tau: number, out: Float64Array) {
  const C = PAIR_CLOCK
  layLine(clock, at, tau)
  for (let k = 0; k < 12; k++) out[CLOCK_LINE.line + k] = v[U + k]
  for (let h = 0; h < 2; h++) {
    const spin = at + C.spins + 3 * h
    turnInto(out, CLOCK_LINE.spins + 3 * h, v[J], v[J + 1], v[J + 2], turnRates[0], clock[spin], clock[spin + 1], clock[spin + 2])
  }
  return out
}

// The clock's table, which the card reads where it would work the clock out (F27): the line from the main hole to
// the second and each hole's spin at moments a step apart over the span the light asks the pair at, each with its
// rates, from which the card lays them at any moment between by Hermite's quintic: the line from its value and its
// first two rates, its rate from its first three, and so to its third from its third, fourth and fifth, each spin
// from its value and two rates. The gap is the closed form's own, a(t)^4 = C (t_c - t), on the card. A column a
// moment, each rate times the step to its power: rows 0 to 5 the line and its five rates in xyz, the main hole's
// spin in the w of 0 to 2 and the second's in that of 3 to 5; rows 6 and 7 the main hole's spin's rate and second
// rate, the second's rate in the w of 6 to 8, and its second rate in row 8. A table's moments in two runs, one
// above the Orbit Floor and one below it, where the orbit's rate stops changing and its rates step, each run's ends
// taken on its own side; the hole the two leave in the column after the last, its place from the centre at the
// clock's reference and its size, its kick and its spin. Two tables, the composite's and the sheet's, one above the
// other.
//
// The step: a run's step turns the line or a spin by CLOCK_TURN at most, judged from its rates at CLOCK_PROBES
// moments of the run; the line's fourth and fifth rates and the spins' two are the exact rates' differences over a
// fiftieth of the step, in doubles. Over the scenes the composite is timed in and the stepped pairs of the clock's
// laws (scripts/laws/echo.mjs, 11.12.2026), the table read in doubles held a hole's place, velocity and
// acceleration within one of a float's roundings of themselves, 2^-24, the acceleration's rate within two and the
// spins within 1.6, at 0.15 rad a step (0.25: the rate 8 and the spins 6.6); a card's floats add 1.6 to 144 times
// that reading it, so the table is a float's reach of the clock, no law left out. A table needing more moments than
// its columns takes a longer step, its error growing as the step's sixth power: the longest of those took 59.
export const CLOCK_TABLE = { rows: 9, columns: 1024, tables: 2 } as const
const CLOCK_TURN = 0.15
const CLOCK_DELTA = 0.02
// How many moments a run is judged at for its step
const CLOCK_PROBES = 17

// What the card is sent of a table, five rows of four: the frame it is read in (its three rows, the clock's frame
// turned to the reader's) with the closing's rate C, the merger, and the gap where the pair does not close; the run
// above the floor (where it starts, the steps a unit, below 0 where it is laid by the gap, its moments, and when the
// floor is reached, or +-1e30 where one run holds the span), and the run below (its first moment, the steps a unit
// of time, its moments, and the table's first row)
export const CLOCK_SPAN = {
  closing: 0, merger: 1, gap: 2, start: 3, per: 4, count: 5, split: 6, startBelow: 7, perBelow: 8, countBelow: 9, row: 10, length: 11
} as const

// The rates and spins at the moments a sample's differences are taken at, by their place in the stencil
const stencil = Array.from({ length: 4 }, () => new Float64Array(CLOCK_LINE.length))

// What a run is laid by: the moment; or, above the floor, the gap, as x = -a, which the line and the spins run
// smoothly in however fast the gap closes as the floor nears, and which a run takes where it needs fewer moments
// so (the moment keeps a card's floats where the gap closes little over the run: a float's t_c - t moves the gap's
// x by more than the moment's). The clock's merger and closing's rate while a table is laid
let layMerger = 0
let layClosing = 0
const runByGap = [false, false]

// The line and the spins at `x` of a run laid by the gap (`byGap`) or by the moment into `out` (CLOCK_LINE), the
// line's rates taken by x: by the gap the moment t_c - x^4 / C, and the rates by t's of x, dt/dx = -4 x^3 / C and
// its two
function lineIn (clock: ArrayLike<number>, at: number, byGap: boolean, x: number, out: Float64Array) {
  if (!byGap) return clockLineAt(clock, at, x, out)
  clockLineAt(clock, at, layMerger - x * x * x * x / layClosing, out)
  const t1 = -4 * x * x * x / layClosing
  const t2 = -12 * x * x / layClosing
  const t3 = -24 * x / layClosing
  const L = CLOCK_LINE.line
  for (let c = 0; c < 3; c++) {
    const u1 = out[L + 3 + c]
    const u2 = out[L + 6 + c]
    const u3 = out[L + 9 + c]
    out[L + 3 + c] = u1 * t1
    out[L + 6 + c] = u2 * t1 * t1 + u1 * t2
    out[L + 9 + c] = u3 * t1 * t1 * t1 + 3 * u2 * t1 * t2 + u1 * t3
  }
  return out
}

// How fast the line and the spins turn at `x` of a run laid by the gap or the moment, a unit of x: the line's rate
// and the share each rate gives the next, and the plane's turn and its axis's
function turnRate (clock: ArrayLike<number>, at: number, byGap: boolean, x: number) {
  const out = lineIn(clock, at, byGap, x, stencil[0])
  const L = CLOCK_LINE.line
  const n1 = Math.hypot(out[L + 3], out[L + 4], out[L + 5])
  const n2 = Math.hypot(out[L + 6], out[L + 7], out[L + 8])
  const n3 = Math.hypot(out[L + 9], out[L + 10], out[L + 11])
  const pace = byGap ? 4 * Math.abs(x * x * x) / layClosing : 1
  let rate = Math.max(n1, (Math.abs(turnRates[1]) + Math.sqrt(dotOf(J + 3, J + 3))) * pace)
  if (n1 > 0) rate = Math.max(rate, n2 / n1)
  if (n2 > 0) rate = Math.max(rate, n3 / n2)
  return rate
}

// The number at `k` of the stencil's moments: its first rate by their differences, along the run (`side` 0),
// forward from its first moment (1) or back from its last (-1), the moments `e` apart; and its second
function firstRate (k: number, side: number, e: number) {
  const s0 = stencil[0]
  const s1 = stencil[1]
  const s2 = stencil[2]
  return side === 0 ? (s1[k] - s2[k]) / (2 * e) : side * (-3 * s0[k] + 4 * s1[k] - s2[k]) / (2 * e)
}
function secondRate (k: number, side: number, e: number) {
  const s0 = stencil[0]
  const s1 = stencil[1]
  const s2 = stencil[2]
  const s3 = stencil[3]
  return side === 0 ? (s1[k] - 2 * s0[k] + s2[k]) / (e * e) : (2 * s0[k] - 5 * s1[k] + 4 * s2[k] - s3[k]) / (e * e)
}

// A number into a table's `data` (rows of CLOCK_TABLE.columns columns of four)
function put (data: Float32Array, row: number, column: number, part: number, value: number) {
  data[(row * CLOCK_TABLE.columns + column) * 4 + part] = value
}

// One column of the table: `x` of a run laid by the gap or the moment, its step `h`, the differences taken along
// the run (`side` 0), forward from its first moment (1) or back from its last (-1); into `data` at `column`
function clockSample (clock: ArrayLike<number>, at: number, byGap: boolean, x: number, h: number, side: number, data: Float32Array, column: number) {
  const e = CLOCK_DELTA * h
  const L = CLOCK_LINE
  lineIn(clock, at, byGap, x, stencil[0])
  if (side === 0) {
    lineIn(clock, at, byGap, x + e, stencil[1])
    lineIn(clock, at, byGap, x - e, stencil[2])
  } else {
    for (let k = 1; k < 4; k++) lineIn(clock, at, byGap, x + k * side * e, stencil[k])
  }
  const s0 = stencil[0]
  for (let c = 0; c < 3; c++) {
    let scale = 1
    for (let r = 0; r < 4; r++) {
      put(data, r, column, c, s0[L.line + 3 * r + c] * scale)
      scale *= h
    }
    put(data, 4, column, c, firstRate(L.line + 9 + c, side, e) * scale)
    put(data, 5, column, c, secondRate(L.line + 9 + c, side, e) * scale * h)
    const one = L.spins + c
    const two = L.spins + 3 + c
    put(data, c, column, 3, s0[one])
    put(data, 3 + c, column, 3, s0[two])
    put(data, 6, column, c, firstRate(one, side, e) * h)
    put(data, 7, column, c, secondRate(one, side, e) * h * h)
    put(data, 6 + c, column, 3, firstRate(two, side, e) * h)
    put(data, 8, column, c, secondRate(two, side, e) * h * h)
  }
}

// How many moments a run of x from `from` to `to` laid by the gap or the moment takes: as many as turn the line
// and the spins CLOCK_TURN a step at most, judged at CLOCK_PROBES moments of it
function runMoments (clock: ArrayLike<number>, at: number, byGap: boolean, from: number, to: number) {
  let fastest = 0
  const inset = 1e-9 * Math.max(Math.abs(from), Math.abs(to), 1)
  for (let k = 0; k < CLOCK_PROBES; k++) {
    const x = Math.min(Math.max(from + (to - from) * k / (CLOCK_PROBES - 1), from + inset), to - inset)
    fastest = Math.max(fastest, turnRate(clock, at, byGap, x))
  }
  return Math.max(2, Math.ceil((to - from) * fastest / CLOCK_TURN) + 1)
}

// The table's two runs, above the floor and below it: their ends, whether each is laid, and their moments
const runFrom = new Float64Array(2)
const runTo = new Float64Array(2)
const runOn = [false, false]
const runCount = new Float64Array(2)
const holdMerged = new Float64Array(3)

/**
 * The table of the clock in `clock` from `at` over the moments `from` to `to` of its time, its first row `row`,
 * into `data` (CLOCK_TABLE.rows rows of CLOCK_TABLE.columns columns of four, the clock's own frame) and what the
 * card is sent of it into `span` (CLOCK_SPAN): the columns it fills, 0 where the clock is off. Allocates nothing.
 */
export function clockTable (clock: ArrayLike<number>, at: number, from: number, to: number, row: number, data: Float32Array, span: Float64Array) {
  const C = PAIR_CLOCK
  const S = CLOCK_SPAN
  span.fill(0)
  span[S.row] = row
  span[S.merger] = 1e30
  if (!clockOn(clock, at) || !(to > from)) return 0
  const merger = clockMerger(clock, at)
  const rate = clock[at + C.closing]
  const F = clock[at + C.floor]
  span[S.closing] = rate > 0 ? rate : 0
  span[S.gap] = clock[at + C.gap]
  span[S.merger] = Number.isFinite(merger) ? merger : 1e30
  layMerger = merger
  layClosing = rate
  // The runs: above the floor to where it is reached, below it on to the merger or the span's end
  const end = Math.min(to, merger)
  const floorAt = rate > 0 ? merger - F * F * F * F / rate : -Infinity
  runOn[0] = from < Math.min(floorAt, end)
  runOn[1] = Math.max(floorAt, from) < end
  runFrom[0] = from
  runTo[0] = Math.min(floorAt, end)
  runFrom[1] = Math.max(floorAt, from)
  runTo[1] = end
  span[S.split] = runOn[0] && runOn[1] ? floorAt : runOn[0] ? 1e30 : -1e30
  // Each run's moments, from how fast the line and the spins turn over it; above the floor by the gap where that
  // needs fewer
  for (let g = 0; g < 2; g++) {
    runCount[g] = 0
    runByGap[g] = false
    if (!runOn[g]) continue
    runCount[g] = runMoments(clock, at, false, runFrom[g], runTo[g])
    if (g === 1) continue
    const gapFrom = -Math.sqrt(Math.sqrt(rate * (merger - runFrom[g])))
    const gapTo = -Math.sqrt(Math.sqrt(rate * (merger - runTo[g])))
    const byGap = runMoments(clock, at, true, gapFrom, gapTo)
    if (byGap < runCount[g]) {
      runCount[g] = byGap
      runByGap[g] = true
      runFrom[g] = gapFrom
      runTo[g] = gapTo
    }
  }
  // A span longer than the columns: longer steps
  const room = CLOCK_TABLE.columns - 1
  if (runCount[0] + runCount[1] > room) {
    const share = (room - 4) / (runCount[0] + runCount[1])
    for (let g = 0; g < 2; g++) if (runOn[g]) runCount[g] = Math.max(2, Math.floor(runCount[g] * share))
  }
  let column = 0
  for (let g = 0; g < 2; g++) {
    if (!runOn[g]) continue
    const n = runCount[g]
    const h = (runTo[g] - runFrom[g]) / (n - 1)
    const inset = 1e-9 * Math.max(Math.abs(runFrom[g]), Math.abs(runTo[g]), 1)
    span[g === 0 ? S.start : S.startBelow] = runFrom[g]
    span[g === 0 ? S.per : S.perBelow] = (runByGap[g] ? -1 : 1) / h
    span[g === 0 ? S.count : S.countBelow] = n
    for (let i = 0; i < n; i++) {
      const side = i === 0 ? 1 : i === n - 1 ? -1 : 0
      clockSample(clock, at, runByGap[g], runFrom[g] + i * h + side * inset, h, side, data, column + i)
    }
    column += n
  }
  // The hole the two leave: its place from the centre at the reference and its size, its kick, its spin
  holdMerged.fill(0)
  if (Number.isFinite(merger)) mergedSpin(clock, at, holdMerged, 0)
  for (let c = 0; c < 3; c++) {
    put(data, 0, column, c, clock[at + C.mergedAt + c])
    put(data, 1, column, c, clock[at + C.kick + c])
    put(data, 2, column, c, holdMerged[c])
  }
  put(data, 0, column, 3, clock[at + C.mergedSize])
  put(data, 1, column, 3, 0)
  put(data, 2, column, 3, 0)
  return column + 1
}

/**
 * The five rows of four the card is sent of a table (CLOCK_SPAN), its frame the clock's own, into `out`.
 */
export function clockTableRows (span: ArrayLike<number>, out: Float64Array | number[]) {
  const S = CLOCK_SPAN
  for (let k = 0; k < 12; k++) out[k] = k % 5 === 0 ? 1 : 0
  out[3] = span[S.closing]
  out[7] = span[S.merger]
  out[11] = span[S.gap]
  out[12] = span[S.start]
  out[13] = span[S.per]
  out[14] = span[S.count]
  out[15] = span[S.split]
  out[16] = span[S.startBelow]
  out[17] = span[S.perBelow]
  out[18] = span[S.countBelow]
  out[19] = span[S.row]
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

// The clock as the card's functions take it, five rows of four (clockTableRows; CLOCK_SPAN): the rows of the turn from
// the table's frame to the reader's, with C, the merger and the gap; the run above the floor and the run below.
// Plain vectors and no struct, which the laws' reader of GLSL does not read (glsl_run.mjs)
export const CLOCK_NAMES = ['X', 'Y', 'Z', 'A', 'B'] as const
/** The clock's five parameters of a GLSL function, by `prefix`, and the same names as its arguments. */
export const clockParams = (prefix = 'clock', out = '') => CLOCK_NAMES.map(name => `${out}vec4 ${prefix}${name}`).join(', ')
export const clockArgs = (prefix = 'clock') => CLOCK_NAMES.map(name => `${prefix}${name}`).join(', ')
const CLOCK_PARAMS = clockParams()
const CLOCK_WIDTH = CLOCK_TABLE.columns.toFixed(1)
const CLOCK_HEIGHT = (CLOCK_TABLE.rows * CLOCK_TABLE.tables).toFixed(1)

/** Whether a clock the card is sent moves the pair as a circle would not (clockOn): it has a table or a merger. */
export const CLOCK_ON_GLSL = (prefix = 'clock') => `(${prefix}A.z + ${prefix}B.z > 0.0 || ${prefix}Y.w < 1.0e29)`

export const PAIR_CLOCK_GLSL = `  uniform sampler2D u_clockTable;

  // A texel of the clock's table, by its column and its row
  vec4 clockRead (float column, float row) {
    return texture2D(u_clockTable, vec2((column + 0.5) / ${CLOCK_WIDTH}, (row + 0.5) / ${CLOCK_HEIGHT}));
  }

  // A vector of the table's frame in the reader's
  vec3 clockFrame (${CLOCK_PARAMS}, vec3 x) {
    return vec3(dot(clockX.xyz, x), dot(clockY.xyz, x), dot(clockZ.xyz, x));
  }

  // clockHoles of pair_clock.ts read from the clock's table (clockTable): the pair the clock holds "tau" after its
  // reference, its centre "centre" and the holes' sizes before they merge "masses": each hole's place, velocity,
  // acceleration, that one's rate and spin, and their sizes (the second's 0 once the two are one). The line and
  // the spins by Hermite's quintic between the two moments of the run "tau" falls in, held at a run's ends outside
  // it; the gap the closed form's
  void clockHoles (${CLOCK_PARAMS}, vec3 centre, vec2 masses, float tau, out vec3 p1, out vec3 p2, out vec3 v1, out vec3 v2, out vec3 w1,
    out vec3 w2, out vec3 j1, out vec3 j2, out vec3 s1, out vec3 s2, out vec2 sizes) {
    float merger = clockY.w;
    float count = clockA.z + clockB.z;
    float row = clockB.w;
    if (tau >= merger || count < 2.0) {
      // One hole, of the mass and spin the two leave, carried by the kick
      vec4 left = clockRead(count, row);
      vec3 kick = clockRead(count, row + 1.0).xyz;
      p1 = centre + clockFrame(${clockArgs()}, left.xyz + kick * tau);
      p2 = p1;
      v1 = clockFrame(${clockArgs()}, kick);
      v2 = v1;
      w1 = vec3(0.0);
      w2 = vec3(0.0);
      j1 = vec3(0.0);
      j2 = vec3(0.0);
      s1 = clockFrame(${clockArgs()}, clockRead(count, row + 2.0).xyz);
      s2 = vec3(0.0);
      sizes = vec2(left.w, 0.0);
      return;
    }
    // The gap and its rates: Peters' closing, or the gap held
    float a = clockZ.w;
    float da = 0.0;
    float dda = 0.0;
    float ddda = 0.0;
    if (clockX.w > 0.0) {
      float later = merger - tau;
      a = sqrt(sqrt(clockX.w * later));
      da = -a / (4.0 * later);
      dda = -3.0 * a / (16.0 * later * later);
      ddda = -21.0 * a / (64.0 * later * later * later);
    }
    // The run and the two columns round "tau", and where between them it falls: by the moment, or above the floor
    // by -a where its steps are sent below 0
    bool above = tau < clockA.w;
    bool byGap = above && clockA.y < 0.0;
    float start = above ? clockA.x : clockB.x;
    float per = abs(above ? clockA.y : clockB.y);
    float n = above ? clockA.z : clockB.z;
    float x = clamp(((byGap ? -a : tau) - start) * per, 0.0, n - 1.0);
    float i = min(floor(x), n - 2.0);
    float f = x - i;
    float c0 = (above ? 0.0 : clockA.z) + i;
    float c1 = c0 + 1.0;
    // Hermite's quintic on 0 to 1: the weights of the first moment's value, rate and second rate, the second's
    // second rate, rate and value
    float f2 = f * f;
    float f3 = f2 * f;
    float f4 = f3 * f;
    float f5 = f4 * f;
    float q0 = 1.0 - 10.0 * f3 + 15.0 * f4 - 6.0 * f5;
    float q1 = f - 6.0 * f3 + 8.0 * f4 - 3.0 * f5;
    float q2 = 0.5 * (f2 - 3.0 * f3 + 3.0 * f4 - f5);
    float q3 = 0.5 * (f3 - 2.0 * f4 + f5);
    float q4 = -4.0 * f3 + 7.0 * f4 - 3.0 * f5;
    float q5 = 10.0 * f3 - 15.0 * f4 + 6.0 * f5;
    vec4 a0 = clockRead(c0, row);
    vec4 a1 = clockRead(c0, row + 1.0);
    vec4 a2 = clockRead(c0, row + 2.0);
    vec4 a3 = clockRead(c0, row + 3.0);
    vec4 a4 = clockRead(c0, row + 4.0);
    vec4 a5 = clockRead(c0, row + 5.0);
    vec4 a6 = clockRead(c0, row + 6.0);
    vec4 a7 = clockRead(c0, row + 7.0);
    vec4 a8 = clockRead(c0, row + 8.0);
    vec4 b0 = clockRead(c1, row);
    vec4 b1 = clockRead(c1, row + 1.0);
    vec4 b2 = clockRead(c1, row + 2.0);
    vec4 b3 = clockRead(c1, row + 3.0);
    vec4 b4 = clockRead(c1, row + 4.0);
    vec4 b5 = clockRead(c1, row + 5.0);
    vec4 b6 = clockRead(c1, row + 6.0);
    vec4 b7 = clockRead(c1, row + 7.0);
    vec4 b8 = clockRead(c1, row + 8.0);
    // The line and its three rates, each from itself and its next two, the step taken out
    vec3 u0 = q0 * a0.xyz + q1 * a1.xyz + q2 * a2.xyz + q3 * b2.xyz + q4 * b1.xyz + q5 * b0.xyz;
    vec3 u1 = (q0 * a1.xyz + q1 * a2.xyz + q2 * a3.xyz + q3 * b3.xyz + q4 * b2.xyz + q5 * b1.xyz) * per;
    vec3 u2 = (q0 * a2.xyz + q1 * a3.xyz + q2 * a4.xyz + q3 * b4.xyz + q4 * b3.xyz + q5 * b2.xyz) * (per * per);
    vec3 u3 = (q0 * a3.xyz + q1 * a4.xyz + q2 * a5.xyz + q3 * b5.xyz + q4 * b4.xyz + q5 * b3.xyz) * (per * per * per);
    // Each spin from itself and its two rates
    vec3 one = q0 * vec3(a0.w, a1.w, a2.w) + q1 * a6.xyz + q2 * a7.xyz + q3 * b7.xyz + q4 * b6.xyz + q5 * vec3(b0.w, b1.w, b2.w);
    vec3 two = q0 * vec3(a3.w, a4.w, a5.w) + q1 * vec3(a6.w, a7.w, a8.w) + q2 * a8.xyz + q3 * b8.xyz + q4 * vec3(b6.w, b7.w, b8.w) +
      q5 * vec3(b3.w, b4.w, b5.w);
    // The line's rates by the moment from those by its run's x, -a or the moment itself: x's rates, and the chain
    // rule. Written with no branch: a branch rewriting the rates compiled the sheet table's program 7 times as long
    // (11.12.2026)
    float x1 = byGap ? -da : 1.0;
    float x2 = byGap ? -dda : 0.0;
    float x3 = byGap ? -ddda : 0.0;
    vec3 r1 = u1;
    vec3 r2 = u2;
    u1 = x1 * r1;
    u2 = x1 * x1 * r2 + x2 * r1;
    u3 = x1 * x1 * x1 * u3 + 3.0 * x1 * x2 * r2 + x3 * r1;
    vec3 d0 = clockFrame(${clockArgs()}, a * u0);
    vec3 d1 = clockFrame(${clockArgs()}, da * u0 + a * u1);
    vec3 d2 = clockFrame(${clockArgs()}, dda * u0 + 2.0 * da * u1 + a * u2);
    vec3 d3 = clockFrame(${clockArgs()}, ddda * u0 + 3.0 * dda * u1 + 3.0 * da * u2 + a * u3);
    // Each hole along it by its share of the mass
    float share1 = -masses.y / (masses.x + masses.y);
    float share2 = masses.x / (masses.x + masses.y);
    p1 = centre + share1 * d0;
    p2 = centre + share2 * d0;
    v1 = share1 * d1;
    v2 = share2 * d1;
    w1 = share1 * d2;
    w2 = share2 * d2;
    j1 = share1 * d3;
    j2 = share2 * d3;
    s1 = clockFrame(${clockArgs()}, one);
    s2 = clockFrame(${clockArgs()}, two);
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
