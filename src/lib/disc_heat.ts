// A thin disc's heat round a hole that spins: Novikov and Thorne's disc, its flux in Page and Thorne's closed
// form (1974, eq. 15n). The GLSL every caller runs is DISC_HEAT_GLSL of disc_glsl.ts, the same steps; this copy,
// in double precision, is what that text is held to, and it works out what the GLSL is handed: the hottest
// ring's flux, once a disc's inner edge changes.
//
// Gas on circular orbits in the hole's equator passes its angular momentum outward and turns the energy of its
// fall into heat, radiated where it is made; at the last stable orbit it is let go and plunges with no more
// torque, so the flux is 0 there and none comes from inside. With x = sqrt(r / M), x0 that of the last stable
// orbit and a the spin along the orbit's axis (below 0 against it), the flux is, up to Mdot and constants,
//   F = [x - x0 - 3/2 a ln(x / x0) - sum_i c_i ln((x - x_i) / (x0 - x_i))] / (x^4 (x^3 - 3 x + 2 a)),
// the x_i the three roots of x^3 - 3 x + 2 a (photon orbits' square roots among them) and
// c_i = 3 (x_i - a)^2 / (x_i (x_i - x_j)(x_i - x_k)). With 2 a = 3 x_i - x_i^3 that is (x_i - a) / 2, which is
// what is written here: no division by a root that is 0 at no spin. The heat goes as F^(1/4).
//
// A disc's inner edge is the one number its callers have of its spin: the last stable orbit of the disc's
// tilt (lastOrbit in kerr_orbit.ts). The spin of the equator's disc with that inner edge is
// a = x0 (4 - sqrt(3 x0^2 - 2)) / 3 (Bardeen, Press and Teukolsky 1972 turned round), which is the hole's own
// spin, signed by the orbit's sense, for a disc in its equator. Agreed simplification (the operator's standing
// word of 09.12.2026, taken 11.12.2026): a disc tilted out of the spin's equator takes Page and Thorne's flux and
// a circular orbit's speed (discShift) at the equator's spin that has its inner edge. It leaves out that such a
// disc's orbits are not circles in a plane (they precess about the spin, and a viscous disc warps into the
// equator near the hole, Bardeen and Petterson 1975); it holds exactly at Spin 0 or a disc in the spin's
// equator, and parts from nature as Spin and the disc's tilt from the equator grow. Nature's law is a warped,
// precessing disc whose flux and speeds come from its own evolution, a solve of the disc's equations no frame
// could pay for.

// The coldest a disc's gas is said to be, in doublings of its hottest: the flux is 0 at the inner edge and
// none comes from inside it, and 2^(-4 * 24) of the light is nothing on any screen. One number with the GLSL
export const DISC_COLD = -24

// The spin of a disc in its hole's equator whose last stable orbit is `last` Schwarzschild radii out, a / M,
// below 0 going against the spin: 0 at 3, 1 at 0.5, -1 at 4.5
export function discSpin (last: number) {
  const x0 = Math.sqrt(2 * last)
  return Math.min(Math.max(x0 * (4 - Math.sqrt(Math.max(3 * x0 * x0 - 2, 0))) / 3, -1), 1)
}

/**
 * Page and Thorne's flux at x = sqrt(r / M) of a disc whose inner edge is at x0, round the equator's spin `a`,
 * up to a constant: 0 at the inner edge, and 0 inside it
 */
export function discFlux (x: number, a: number, x0: number) {
  if (x <= x0) return 0
  // The largest root, 2 cos(acos(-a) / 3), one step of Newton's method after it as the GLSL takes it, and the
  // other two from it: x^2 + x1 x + x1^2 - 3 is what is left of the cubic
  let x1 = 2 * Math.cos(Math.acos(Math.min(Math.max(-a, -1), 1)) / 3)
  x1 -= (x1 * (x1 * x1 - 3) + 2 * a) / Math.max(3 * x1 * x1 - 3, 1e-3)
  const spread = Math.sqrt(Math.max(12 - 3 * x1 * x1, 0))
  const x2 = 0.5 * (spread - x1)
  const x3 = -0.5 * (spread + x1)
  // The bracket's rate at the inner edge is (x0^4 - 6 x0^2 + 8 a x0 - 3 a^2) / (x0 (x0^3 - 3 x0 + 2 a)), 0 at
  // the last stable orbit: each logarithm's first order cancels the rest, so the bracket is written as that
  // rate times x - x0 and what each logarithm keeps past its first order (logRest), which floats keep near the
  // edge, where the flux goes as (x - x0)^2
  const gap = x - x0
  const edge = (x0 * x0 * x0 * x0 - 6 * x0 * x0 + 8 * a * x0 - 3 * a * a) / (x0 * (x0 * x0 * x0 - 3 * x0 + 2 * a))
  const bracket = edge * gap - 1.5 * a * logRest(gap / x0) - 0.5 * (
    (x1 - a) * logRest(gap / (x0 - x1)) + (x2 - a) * logRest(gap / (x0 - x2)) + (x3 - a) * logRest(gap / (x0 - x3))
  )
  return bracket / (x * x * x * x * (x - x1) * (x - x2) * (x - x3))
}

// ln(1 + y) - y: its series to y^9 below a tenth, the logarithm itself above it, as the GLSL takes them
export function logRest (y: number) {
  if (Math.abs(y) < 0.1) return y * y * (-1 / 2 + y * (1 / 3 + y * (-1 / 4 + y * (1 / 5 + y * (-1 / 6 + y * (1 / 7 + y * (-1 / 8 + y / 9)))))))
  return Math.log(1 + y) - y
}

// The answers worked out last: a frame asks for each disc's inner edge, a few of them, and they change only
// with the spin and the disc's tilt
const KEPT = 6
const keptLast = new Float64Array(KEPT).fill(-1)
const keptPeak = new Float64Array(KEPT)
let keptNext = 0

/**
 * log2 of the flux of the hottest ring of a disc whose inner edge is `last` Schwarzschild radii out
 * (discFlux, at the equator's spin with that edge): what DISC_HEAT_GLSL measures a ring's heat from. Found by
 * golden sections in x between the edge and four times it, where the flux has one top (at 9.55 M round a hole
 * that does not spin, 1.6 times the edge's radius), to a millionth of x
 */
export function discHeatPeak (last: number) {
  for (let k = 0; k < KEPT; k++) if (keptLast[k] === last) return keptPeak[k]
  const a = discSpin(last)
  const x0 = Math.sqrt(2 * last)
  const gold = 0.5 * (Math.sqrt(5) - 1)
  let low = x0
  let high = 4 * x0
  let left = high - gold * (high - low)
  let right = low + gold * (high - low)
  let fLeft = discFlux(left, a, x0)
  let fRight = discFlux(right, a, x0)
  while (high - low > 1e-6 * x0) {
    if (fLeft < fRight) {
      low = left
      left = right
      fLeft = fRight
      right = low + gold * (high - low)
      fRight = discFlux(right, a, x0)
    } else {
      high = right
      right = left
      fRight = fLeft
      left = high - gold * (high - low)
      fLeft = discFlux(left, a, x0)
    }
  }
  const peak = Math.log2(discFlux(0.5 * (low + high), a, x0))
  keptLast[keptNext] = last
  keptPeak[keptNext] = peak
  keptNext = (keptNext + 1) % KEPT
  return peak
}

/**
 * How hot a disc's gas is `r` Schwarzschild radii from the hole, in doublings of its hottest ring's heat, for
 * a disc whose inner edge is `last` out and whose hottest flux is `peak` (discHeatPeak): DISC_HEAT_GLSL's twin
 */
export function discHeat (r: number, last: number, peak: number) {
  const x0 = Math.sqrt(2 * last)
  const flux = discFlux(Math.sqrt(2 * r), discSpin(last), x0)
  return Math.max(0.25 * (Math.log2(Math.max(flux, 1e-30)) - peak), DISC_COLD)
}
