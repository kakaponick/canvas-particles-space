// Kerr quasinormal modes by Leaver's continued fractions (Leaver 1985, Proc. R. Soc. A 402, 285, in the form of Berti,
// Cardoso and Starinets 2009, section 4): Teukolsky's equation of spin weight s = -2 separates into angular and radial
// three-term recurrences, whose series converge only where their continued fraction vanishes. The angular one gives the
// separation constant A for a frequency; the radial one, with that A, vanishes at a quasinormal frequency. Both are
// solved together by Newton's method, the spin stepped up from 0, each from the last one's mode.
//
// Leaver's units are 2M = 1: his a is a/M over 2, his omega 2 M omega. Handed out: M omega with e^{-i omega t}, so a
// ringing-down mode has a negative imaginary part.
//
// Berti's tables, https://centra.tecnico.ulisboa.pt/grit/Webpagecodes/l2.tar.gz (n1l2m2.dat: a / M, M omega's two
// parts, A's two parts, every 0.0001 of spin up to 0.9999), agree with this solver to 1e-9 up to spin 0.9 and part from
// it past 0.95, more the lower m, where this one gives the same digits at 4 000 to 60 000 terms: a law takes a table
// only where it holds against this (SOLVED in scripts/laws/ringing.mjs).

// A complex number is a pair [re, im]
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const scale = (a, k) => [a[0] * k, a[1] * k]
const div = (a, b) => {
  const d = b[0] * b[0] + b[1] * b[1]
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]
}
const I = [0, 1]
const re = x => [x, 0]

/**
 * Continued fraction beta_0 - alpha_0 gamma_1 / (beta_1 - alpha_1 gamma_2 / (beta_2 - ...)) of a three-term recurrence,
 * terms as functions of n, cut after `terms`: zero at the minimal solution. Its `inversion`-th inversion (Leaver 1985,
 * eq. 14), beta_N - alpha_{N-1} gamma_N / (beta_{N-1} - ... alpha_0 gamma_1 / beta_0) - alpha_N gamma_{N+1} /
 * (beta_{N+1} - ...), has the same roots, and Newton's method finds the N-th steadily: the N-th eigenvalue above the
 * lowest.
 */
function fraction (alpha, beta, gamma, terms, inversion = 0) {
  let tail = beta(terms)
  for (let n = terms - 1; n > inversion; n--) tail = sub(beta(n), div(mul(alpha(n), gamma(n + 1)), tail))
  if (inversion === 0) return sub(beta(0), div(mul(alpha(0), gamma(1)), tail))
  // The part above N and the finite part below it, from beta_0 up
  const above = div(mul(alpha(inversion), gamma(inversion + 1)), tail)
  let below = beta(0)
  for (let n = 1; n <= inversion; n++) below = sub(beta(n), div(mul(alpha(n - 1), gamma(n)), below))
  return sub(below, above)
}

/**
 * Angular fraction (Leaver's eq. 21): zero when A is the separation constant of s, m and c = a omega. Harmonic l is the
 * (l - l_min)-th eigenvalue above the lowest, l_min = max(|m|, |s|), found steadily on that inversion.
 */
function angular (A, c, s, m, terms, inversion = 0) {
  const { alpha, beta, gamma } = angularTerms(A, c, s, m)
  return fraction(alpha, beta, gamma, terms, inversion)
}

/**
 * Angular recurrence (Leaver's eq. 20 and 21) alpha_n a_{n+1} + beta_n a_n + gamma_n a_{n-1} = 0, whose minimal
 * solution a_n makes S(u) = e^{c u} (1 + u)^{|m - s| / 2} (1 - u)^{|m + s| / 2} sum a_n (1 + u)^n.
 */
export function angularTerms (A, c, s, m) {
  const k1 = Math.abs(m - s) / 2
  const k2 = Math.abs(m + s) / 2
  const k = k1 + k2
  const alpha = n => re(-2 * (n + 1) * (n + 2 * k1 + 1))
  // n (n - 1) + 2 n (k + 1 - 2 c) - [2 c (2 k1 + s + 1) - k (k + 1)] - [c^2 + s (s + 1) + A]
  const fixed = sub(sub(re(k * (k + 1)), scale(c, 2 * (2 * k1 + s + 1))), add(add(mul(c, c), re(s * (s + 1))), A))
  const beta = n => add(sub(re(n * (n - 1) + 2 * n * (k + 1)), scale(c, 4 * n)), fixed)
  const gamma = n => scale(c, 2 * (n + k + s))
  return { alpha, beta, gamma }
}

/** Radial fraction (Leaver's eq. 25 and 26), 2M = 1: zero at a quasinormal frequency w. */
function radial (w, A, a, s, m, terms) {
  const { alpha, beta, gamma } = radialTerms(w, A, a, s, m)
  return fraction(alpha, beta, gamma, terms)
}

/**
 * Radial recurrence (Leaver's eq. 25 and 26, 2M = 1), whose minimal solution a_n makes R(r) = e^{i w r} (r - r_-)^{-1 -
 * s + i w + i sigma} (r - r_+)^{-s - i sigma} sum a_n ((r - r_+) / (r - r_-))^n, sigma = (w r_+ - a m) / b.
 */
export function radialTerms (w, A, a, s, m) {
  const b = Math.sqrt(1 - 4 * a * a)
  const turn = sub(scale(w, 0.5), re(a * m))
  const iw = mul(I, w)
  const ww = mul(w, w)
  const D0 = sub(sub(re(1 - s), iw), mul(scale(I, 2 / b), turn))
  const D1 = add(add(re(-4), scale(iw, 2 * (2 + b))), mul(scale(I, 4 / b), turn))
  const D2 = sub(sub(re(s + 3), scale(iw, 3)), mul(scale(I, 2 / b), turn))
  const lift = div(add(scale(w, 4), scale(I, 2)), re(b))
  const D3 = add(sub(add(sub(scale(ww, 4 + 2 * b - a * a), scale(w, 2 * a * m)), re(-s - 1)), sub(A, scale(iw, 2 + b))), mul(lift, turn))
  const D4 = sub(sub(sub(re(s + 1), scale(ww, 2)), scale(iw, 2 * s + 3)), mul(lift, turn))
  const alpha = n => add(re(n * n + n), add(scale(D0, n), D0))
  const beta = n => add(re(-2 * n * n + 2 * n), add(scale(D1, n), D3))
  const gamma = n => add(re(n * n - 3 * n + 2), add(scale(D2, n - 1), D4))
  return { alpha, beta, gamma }
}

/** Newton's method on an analytic function of one complex number, its slope by a central difference. */
function newton (f, start, tolerance = 1e-13, steps = 60) {
  let x = start
  for (let i = 0; i < steps; i++) {
    const h = Math.max(1e-7, 1e-7 * Math.hypot(x[0], x[1]))
    const fx = f(x)
    const slope = div(sub(f(add(x, re(h))), f(sub(x, re(h)))), re(2 * h))
    const step = div(fx, slope)
    x = sub(x, step)
    if (Math.hypot(step[0], step[1]) < tolerance * Math.max(1, Math.hypot(x[0], x[1]))) return x
  }
  throw new Error(`Newton's method did not settle near ${x[0]} ${x[1]}`)
}

/**
 * Separation constant A of s, l, m at c = a omega (the same in either unit), from a guess; the fraction's terms grow
 * with |c|.
 */
export function separation (c, s, l, m, guess, terms = 60) {
  const inversion = l - Math.max(Math.abs(m), Math.abs(s))
  // To 1e-12 of A: past three inversions the fraction's own rounding keeps a step near 1e-13 of A
  return newton(A => angular(A, c, s, m, terms, inversion), guess ?? re(l * (l + 1) - s * (s + 1)), 1e-12)
}

/**
 * Fundamental mode (n = 0), s = -2, of harmonic l, m at spin `spin` (a / M), from a guess of M omega and A: { omega:
 * [re, im] in M omega, A }. `terms` cuts the radial fraction.
 */
export function kerrMode (spin, l, m, guess, terms = 4000) {
  const s = -2
  const a = spin / 2
  let A = guess.A
  const residual = w => {
    A = separation(mul(re(a), w), s, l, m, A)
    return radial(w, A, a, s, m, terms)
  }
  const w = newton(residual, scale(guess.omega, 2), 1e-12)
  residual(w)
  return { omega: scale(w, 0.5), A }
}

// M omega of the spinless hole's fundamental mode per l, where a spin's modes are followed up from: Leaver 1985, Table
// 1 (n1l<l>m0.dat of Berti, Cardoso and Starinets at a = 0), to seven digits; Newton's method solves them to the
// fraction's precision
const STILL_MODES = {
  2: [0.3736717, -0.0889623],
  3: [0.5994433, -0.0927030],
  4: [0.8091783, -0.0941640],
  5: [1.0122953, -0.0948705]
}

/**
 * Fundamental mode of l, m at each of `spins` (rising from 0): the first from STILL_MODES and A = l (l + 1) - 2, then
 * each from the line through the last two, which keeps Newton's method on this mode where the spin's step is long.
 */
export function kerrModes (spins, l = 2, m = 2, terms = 4000) {
  const still = STILL_MODES[l]
  if (!still) throw new Error(`No mode of a hole without spin is known here for l = ${l}`)
  const out = []
  let guess = { omega: still, A: [l * (l + 1) - 2, 0] }
  for (let i = 0; i < spins.length; i++) {
    const spin = spins[i]
    if (i > 0 && !(spin > spins[i - 1])) throw new Error('The spins of kerrModes rise')
    const mode = kerrMode(spin, l, m, guess, terms)
    out.push({ spin, omega: mode.omega, A: mode.A })
    if (i + 1 < spins.length) {
      const last = out[i - 1]
      const reach = last ? (spins[i + 1] - spin) / (spin - last.spin) : 0
      guess = last
        ? { omega: add(mode.omega, scale(sub(mode.omega, last.omega), reach)), A: add(mode.A, scale(sub(mode.A, last.A), reach)) }
        : { omega: mode.omega, A: mode.A }
    }
  }
  return out
}
