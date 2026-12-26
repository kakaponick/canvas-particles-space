// Matter round a spinning (Kerr) black hole: the law the field's step moves it by (step_laws.ts and step_kerr.ts write
// the same arithmetic in GLSL, function for function; the mirrors of `pnpm test` hold the two together), the law of the
// orbiting stars (orbiters.ts steps them by it), and the orbit numbers the rest of the scene reads: the last stable
// orbit, how fast space turns, how fast a circle goes round. Light's is kerr_trace.ts.
//
// Lengths are in the hole's Schwarzschild radii, speeds in light's, so GM = 1/2 and a = spin / 2, `spin` being a / M
// (chi, 0 to 0.998). A place is Boyer-Lindquist r, theta, phi about the spin's axis laid out flat (r from the hole,
// theta from the axis), so the horizon is a sphere (horizonRadius in units.ts), and at no spin the coordinates are
// Schwarzschild's.
//
// A body's motion is its place and a vector w: along the radius, dr / ds; across it, p_theta / r and L / (r sin theta),
// its momentum about the middle and angular momentum about the axis each over its arm. ds = (r^2 / Sigma) dtau, Sigma =
// r^2 + a^2 cos^2 theta (Mino's time times r^2); at no spin s is the body's own time and w its velocity. In s Kerr's
// geodesic, exactly, is
// - w moving the place in a straight line, as in empty space;
// - a pull, the gradient of V = -GM / r + a^2 (1 - E^2)(1 + cos^2 theta) / (2 r^2) - GM K / r^3 + a^2 Q / (2 r^4)
//   (kerrPull), along the radius and along the axis;
// - a turn of place and w together about the spin's axis at a (2 GM r E - a L) / (r^2 Delta) (kerrTurn), Delta = r^2 -
//   2 GM r + a^2, which moves nothing nearer or farther.
// E, L, K and Q are the body's energy, angular momentum about the axis and Carter's two constants (kerrHeld), which the
// geodesic keeps. Radially d^2 r / ds^2 = d/dr [R(r) / (2 r^4)], R Carter's ((dr / dlambda)^2 = R in Mino's time), and
// the polar part is Carter's Theta: the straight move gives empty space's share of them, the pull the rest. With the
// constants held over a step the pull is a potential's, separable in r and theta, so a leapfrog keeps Carter's torus.
// Checked: `pnpm test` (scripts/laws/kerr_matter.mjs) holds circles, the last stable orbits and a tilted orbit to
// Kerr's closed forms and to the geodesic followed directly.
import { LAST_ORBIT, leastCapture } from './units'

// G M in the unit: a Schwarzschild radius is 2 G M / c^2
const GM = 0.5

/**
 * The radius, r_s, of the last stable circular orbit round a hole of `spin`, for an orbit leaning `tilt` (cosine) from
 * the spin's axis: 1 in the equator with the spin (Bardeen, Press and Teukolsky 1972: 3 r_s at no spin, 0.62 at 0.998),
 * -1 against it (4.5 at 0.998), between them spherical orbits (one r, swinging in theta), cos i = L / sqrt(L^2 + Q):
 * where Carter's R, its slope and curvature are 0 together, the least energy among those of that tilt (a polar orbit at
 * spin 1, Stone, Loeb and Berger 2013: (1 + sqrt 3 + sqrt(3 + 2 sqrt 3)) / 2 r_s, 2.64). Newton's method in r, E and J
 * = sqrt(L^2 + Q), carried from the equatorial orbit against the spin in steps of 0.1 radian of tilt, so it stays on
 * that family. A frame asks with each hole's spin and the disc's tilt: the last two answers are kept (about 30
 * microseconds a new one). Holds for every spin below 1; at 1 the orbits going with the spin near the equator meet the
 * horizon.
 */
export function lastOrbit (spin: number, tilt = 1) {
  const a = Math.min(Math.abs(spin), 1)
  const along = Math.min(Math.max(spin < 0 ? -tilt : tilt, -1), 1)
  if (a === 0) return LAST_ORBIT
  if (along >= 1) return equatorLast(a, 1)
  if (along <= -1) return equatorLast(a, -1)
  for (let k = 0; k < 2; k++) if (kept[3 * k] === a && kept[3 * k + 1] === along) return kept[3 * k + 2]
  // In units of M from here; starts at the equatorial circle against the spin
  let r = 2 * equatorLast(a, -1)
  const root = Math.sqrt(r)
  const free = Math.sqrt(r * root - 3 * root - 2 * a)
  let E = (r * root - 2 * root - a) / (Math.pow(r, 0.75) * free)
  let J = (r * r + 2 * a * root + a * a) / (Math.pow(r, 0.75) * free)
  const goal = Math.acos(along)
  const steps = Math.ceil((Math.PI - goal) / 0.1)
  for (let step = 1; step <= steps; step++) {
    const cos = Math.cos(Math.PI + (goal - Math.PI) * step / steps)
    for (let round = 0; round < 40; round++) {
      carterR(r, a, E, J, cos)
      const f0 = radial[0]
      const f1 = radial[1]
      const f2 = radial[2]
      const hr = 1e-7 * r
      const hE = 1e-7
      const hJ = 1e-7 * J
      carterR(r + hr, a, E, J, cos)
      const r0 = (radial[0] - f0) / hr
      const r1 = (radial[1] - f1) / hr
      const r2 = (radial[2] - f2) / hr
      carterR(r, a, E + hE, J, cos)
      const e0 = (radial[0] - f0) / hE
      const e1 = (radial[1] - f1) / hE
      const e2 = (radial[2] - f2) / hE
      carterR(r, a, E, J + hJ, cos)
      const j0 = (radial[0] - f0) / hJ
      const j1 = (radial[1] - f1) / hJ
      const j2 = (radial[2] - f2) / hJ
      // Cramer's rule; columns: the slopes along r, E and J
      const det = r0 * (e1 * j2 - j1 * e2) - e0 * (r1 * j2 - j1 * r2) + j0 * (r1 * e2 - e1 * r2)
      const dr = (f0 * (e1 * j2 - j1 * e2) - e0 * (f1 * j2 - j1 * f2) + j0 * (f1 * e2 - e1 * f2)) / det
      const dE = (r0 * (f1 * j2 - j1 * f2) - f0 * (r1 * j2 - j1 * r2) + j0 * (r1 * f2 - f1 * r2)) / det
      const dJ = (r0 * (e1 * f2 - f1 * e2) - e0 * (r1 * f2 - f1 * r2) + f0 * (r1 * e2 - e1 * r2)) / det
      r -= dr
      E -= dE
      J -= dJ
      if (Math.abs(dr) < 1e-12 * r && Math.abs(dE) < 1e-13 && Math.abs(dJ) < 1e-12 * J) break
    }
  }
  const slot = kept[6] === 0 ? 1 : 0
  kept[3 * slot] = a
  kept[3 * slot + 1] = along
  kept[3 * slot + 2] = 0.5 * r
  kept[6] = slot
  return 0.5 * r
}
// The last two tilted orbits as (spin, tilt, radius), then which was found last
const kept = new Float64Array([NaN, NaN, 0, NaN, NaN, 0, 1])

// Equatorial ISCO, r_s: with the spin (sign 1) or against it
function equatorLast (a: number, sign: number) {
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a))
  const z2 = Math.sqrt(3 * a * a + z1 * z1)
  return 0.5 * (3 + z2 - sign * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2)))
}

// Carter's R(r), its slope and curvature (units of M), for energy E and J = sqrt(L^2 + Q) at tilt cosine `cos`: L = J
// cos i, Q = J^2 sin^2 i
const radial = new Float64Array(3)
function carterR (r: number, a: number, E: number, J: number, cos: number) {
  const L = J * cos
  const Q = J * J * (1 - cos * cos)
  const delta = r * r - 2 * r + a * a
  const P = E * (r * r + a * a) - a * L
  const W = r * r + (L - a * E) * (L - a * E) + Q
  radial[0] = P * P - delta * W
  radial[1] = 4 * r * E * P - (2 * r - 2) * W - 2 * r * delta
  radial[2] = 4 * E * P + 8 * r * r * E * E - 2 * W - 4 * r * (2 * r - 2) - 2 * delta
}

/**
 * Writes into `out`, as kerrHeld does (E, L, K, Q), the constants of the orbit turning back at `near` and `far` r_s
 * (equal: a circle, off the equator a spherical orbit), leaning `tilt` (cos i = L / sqrt(L^2 + Q)) at `spin`.
 * Schwarzschild's orbit of those turning points, `momentumSq` its L^2, is carried to the spin in ten Newton steps in E
 * and J = sqrt(L^2 + Q) on Carter's R, 0 at both turning points (at a circle's one, R and its slope). False where the
 * spin leaves no such orbit bound, or a circle there is inside the last stable orbit.
 */
export function orbitHeld (near: number, far: number, tilt: number, spin: number, momentumSq: number, out: Float64Array) {
  const circle = far - near < 1e-3 * far
  // In units of M within
  const r1 = 2 * near
  const r2 = 2 * far
  const cos = Math.min(Math.max(tilt, -1), 1)
  const most = Math.min(Math.abs(spin), 1)
  let J = 2 * Math.sqrt(momentumSq)
  let E = Math.sqrt(Math.max(1 - 1 / far + momentumSq * (far - 1) / (far * far * far), 0))
  for (let step = 1; step <= 10; step++) {
    const a = most * step / 10
    for (let round = 0; round < 30; round++) {
      carterR(r1, a, E, J, cos)
      const f0 = radial[0]
      const f1 = circle ? radial[1] : (carterR(r2, a, E, J, cos), radial[0])
      carterR(r1, a, E + 1e-7, J, cos)
      const e0 = (radial[0] - f0) / 1e-7
      const e1 = ((circle ? radial[1] : (carterR(r2, a, E + 1e-7, J, cos), radial[0])) - f1) / 1e-7
      const hJ = 1e-7 * J
      carterR(r1, a, E, J + hJ, cos)
      const j0 = (radial[0] - f0) / hJ
      const j1 = ((circle ? radial[1] : (carterR(r2, a, E, J + hJ, cos), radial[0])) - f1) / hJ
      const det = e0 * j1 - j0 * e1
      const dE = (f0 * j1 - j0 * f1) / det
      const dJ = (e0 * f1 - f0 * e1) / det
      E -= dE
      J -= dJ
      if (!(E > 0) || !(J > 0)) return false
      if (Math.abs(dE) < 1e-14 && Math.abs(dJ) < 1e-13 * J) break
    }
  }
  if (!(E < 1)) return false
  // Bound: R above 0 between the turning points, a circle's curvature below 0, outside the last stable orbit of its
  // tilt (inside it a body asked to circle falls in)
  carterR(circle ? r1 : 0.5 * (r1 + r2), most, E, J, cos)
  if (circle ? !(radial[2] < 0) : !(radial[0] > 0)) return false
  const L = 0.5 * J * cos
  const Q = 0.25 * J * J * (1 - cos * cos)
  out[0] = E
  out[1] = L
  out[2] = Q + (L - 0.5 * most * E) * (L - 0.5 * most * E)
  out[3] = Q
  return true
}

/**
 * The motion w (header) of a body at `x`..`z` on the orbit of the constants `held` (orbitHeld's), the hole spinning at
 * `spin` about the unit axis `ax`..`az`, into `out`: along the radius sqrt(R) / r^2, outward where `outward` is above
 * 0; across it sqrt(Theta) / r, away from the axis where `polar` is above 0, Theta held at 0 past the orbit's turning
 * latitude; round the axis L / (r sin theta). On the axis there is no way round it, and the body there has none of L.
 */
export function orbitMotion (x: number, y: number, z: number, ax: number, ay: number, az: number, spin: number, held: ArrayLike<number>, outward: number, polar: number, out: Float64Array) {
  const a = 0.5 * Math.min(Math.abs(spin), 1)
  const r = Math.hypot(x, y, z)
  const ux = x / r
  const uy = y / r
  const uz = z / r
  const cosTheta = ux * ax + uy * ay + uz * az
  const sinTheta = Math.sqrt(Math.max(1 - cosTheta * cosTheta, 0))
  const E = held[0]
  const L = held[1]
  const Q = held[3]
  const delta = r * r - 2 * GM * r + a * a
  const P = E * (r * r + a * a) - a * L
  const radial = Math.sqrt(Math.max(P * P - delta * (r * r + (L - a * E) * (L - a * E) + Q), 0)) / (r * r)
  const around = sinTheta > 1e-9 ? L / (r * sinTheta) : 0
  const theta = sinTheta > 1e-9 ? Q - cosTheta * cosTheta * (a * a * (1 - E * E) + L * L / (sinTheta * sinTheta)) : 0
  const across = Math.sqrt(Math.max(theta, 0)) / r
  // Unit vectors round the axis, and away from it (e_theta)
  const roundX = sinTheta > 1e-9 ? (ay * uz - az * uy) / sinTheta : 0
  const roundY = sinTheta > 1e-9 ? (az * ux - ax * uz) / sinTheta : 0
  const roundZ = sinTheta > 1e-9 ? (ax * uy - ay * ux) / sinTheta : 0
  const awayX = sinTheta > 1e-9 ? (ux * cosTheta - ax) / sinTheta : 0
  const awayY = sinTheta > 1e-9 ? (uy * cosTheta - ay) / sinTheta : 0
  const awayZ = sinTheta > 1e-9 ? (uz * cosTheta - az) / sinTheta : 0
  const along = outward > 0 ? radial : -radial
  const polarSpeed = polar > 0 ? across : -across
  out[0] = ux * along + awayX * polarSpeed + roundX * around
  out[1] = uy * along + awayY * polarSpeed + roundY * around
  out[2] = uz * along + awayZ * polarSpeed + roundZ * around
}

/**
 * Frame-dragging rate `r` from a hole spinning at `spin`, `cosTheta` the cosine from its axis: omega = 2 G M a r / A, A
 * = (r^2 + a^2)^2 - a^2 Delta sin^2 theta, radians per r_s / c of a far camera's clock. The turn of a body with no
 * angular momentum about the axis (the ZAMO's); far out Lense-Thirring's 2 G J / (c^2 r^3), at the horizon the hole's
 * own turn. Not held: inside the horizon A still has its value, and the scene takes what reaches it.
 */
export function spaceTurn (r: number, cosTheta: number, spin: number) {
  const a = 0.5 * spin
  const r2 = r * r
  const delta = r2 - 2 * GM * r + a * a
  const big = (r2 + a * a) * (r2 + a * a) - a * a * delta * (1 - cosTheta * cosTheta)
  return 2 * GM * a * r / big
}

/**
 * Angular speed of a circular equatorial orbit at `r` (`spin` negative: against the hole's turn), radians per r_s / c
 * of a far camera's clock: Omega = sqrt(G M) / (r^1.5 + a sqrt(G M)), Kepler's at no spin and far out. A magnitude: the
 * sense is the caller's.
 */
export function orbitRate (r: number, spin: number) {
  const a = 0.5 * spin
  const root = Math.sqrt(GM)
  return root / (r * Math.sqrt(r) + a * root)
}

/**
 * w's part round the axis, L / r in units of c, on a circular equatorial orbit at `r` (`spin` negative: against the
 * hole): sqrt(G M) (r^2 - 2 a sqrt(G M r) + a^2) / (r^1.75 sqrt(r^1.5 - 3 G M sqrt(r) + 2 a sqrt(G M))); at no spin
 * sqrt(G M / (r - 3 G M)), as the step's circularSpeed. Inside the photon orbit there is no circle: the root's argument
 * is floored at 0.1 r^1.5.
 */
export function circleSpeed (r: number, spin: number) {
  const a = 0.5 * spin
  const root = Math.sqrt(GM)
  const rootR = Math.sqrt(r)
  const free = Math.max(r * rootR - 3 * GM * rootR + 2 * a * root, 0.1 * r * rootR)
  return root * (r * r - 2 * a * root * rootR + a * a) / (Math.pow(r, 1.75) * Math.sqrt(free))
}

/**
 * Into `out`: E (energy per mass), L (angular momentum about the axis), Carter's K and Q, of a body at `x`..`z` moving
 * at w = `wx`..`wz` (header), the hole spinning at `spin` about the unit axis `ax`..`az`. E from normalising the body's
 * clock: E = omega L + sqrt(D) / A, D = A (r^4 w_r^2 + Delta (Sigma + |x cross w|^2)) - a^2 Delta L^2 (Sigma + 2 G M
 * r), which has a root for any w outside the horizon. This and the laws below take a place nearer than leastCapture
 * (units.ts) as there, along its radius: only a scene with no horizon (Event Horizon 0) lets a body so near. With
 * `grown` (GROWN's, push above 0: a lone spinning hole's static frame in a growing space) Kerr and de Sitter's
 * (grownHeld).
 */
export function kerrHeld (x: number, y: number, z: number, wx: number, wy: number, wz: number, ax: number, ay: number, az: number, spin: number, out: Float64Array, grown?: ArrayLike<number>) {
  if (grown && grown[0] > 0) {
    grownHeld(x, y, z, wx, wy, wz, ax, ay, az, spin, grown, out)
    return
  }
  const a = 0.5 * spin
  const a2 = a * a
  const placed = Math.hypot(x, y, z)
  const r = Math.max(placed, leastCapture(spin))
  const r2 = r * r
  const up = (x * ax + y * ay + z * az) / placed
  const cosSq = up * up
  const sigma = r2 + a2 * cosSq
  const delta = r2 - 2 * GM * r + a2
  const big = (r2 + a2) * (r2 + a2) - a2 * delta * (1 - cosSq)
  const cx = y * wz - z * wy
  const cy = z * wx - x * wz
  const cz = x * wy - y * wx
  const scale = r / placed
  const L = (cx * ax + cy * ay + cz * az) * scale
  const ellSq = (cx * cx + cy * cy + cz * cz) * scale * scale
  const along = (x * wx + y * wy + z * wz) / placed
  const d = big * (r2 * r2 * along * along + delta * (sigma + ellSq)) - a2 * delta * L * L * (sigma + 2 * GM * r)
  const E = (2 * GM * a * r * L + Math.sqrt(Math.max(d, 0))) / big
  const Q = ellSq - L * L + a2 * cosSq * (1 - E * E)
  out[0] = E
  out[1] = L
  out[2] = Q + (L - a * E) * (L - a * E)
  out[3] = Q
}

/**
 * Kerr's pull on a body at `x`..`z` with the constants `held` (kerrHeld's), as shares of Newton's G M / r^2, into
 * `out`: [0] radial beyond Newton's, even in the spin (Relativity's); [1] radial, odd in the spin: turning space's push
 * on what goes with it or against it (Frame Drag's); [2] along the axis, toward the equator for what is bound. The pull
 * is -(G M / r^2) ((1 + [0] + [1]) x / r + [2] axis).
 */
export function kerrPull (x: number, y: number, z: number, ax: number, ay: number, az: number, spin: number, held: ArrayLike<number>, out: Float64Array, grown?: ArrayLike<number>) {
  const a = 0.5 * spin
  const a2 = a * a
  const placed = Math.hypot(x, y, z)
  const push = grown && grown[0] > 0 ? grown[0] : 0
  const r = Math.max(placed, push > 0 ? (grown as ArrayLike<number>)[3] : leastCapture(spin))
  const r2 = r * r
  const cosTheta = (x * ax + y * ay + z * az) / placed
  const E = held[0]
  const L = held[1]
  const K = held[2]
  const Q = held[3]
  const bound = 1 - E * E
  const odd = -2 * a * E * L
  out[0] = 3 * (K - odd) / r2 - 2 * a2 * Q / (GM * r2 * r) - a2 * bound * (1 + 2 * cosTheta * cosTheta) / (GM * r)
  out[1] = 3 * odd / r2
  out[2] = a2 * bound * cosTheta / (GM * r)
  // Kerr and de Sitter's spin-growth terms (GROWN); the growth's own push, H^2 r, is the caller's, and no share of
  // Relativity takes it
  if (push > 0) {
    const cosSq = cosTheta * cosTheta
    out[0] += push * a2 * (K * (1 + 2 * cosSq) - 3 * a2 * cosSq * cosSq) / (GM * r)
    out[2] -= push * a2 * cosTheta * (K - 2 * a2 * cosSq) / (GM * r)
  }
}

/**
 * The hole's turn of a body at `x`..`z` with the constants `held` round its axis, radians per r_s / c of s, into `out`:
 * [0] space's own, omega (spaceTurn) over the time it keeps, 2 G M a (E - omega L) / (r Delta) (Frame Drag's); [1] the
 * rest, a (2 G M r E - a L) / (r^2 Delta) less [0] (Relativity's).
 */
export function kerrTurn (x: number, y: number, z: number, ax: number, ay: number, az: number, spin: number, held: ArrayLike<number>, out: Float64Array, grown?: ArrayLike<number>) {
  if (grown && grown[0] > 0) {
    grownTurn(x, y, z, ax, ay, az, spin, held, grown, out)
    return
  }
  const a = 0.5 * spin
  const placed = Math.hypot(x, y, z)
  const r = Math.max(placed, leastCapture(spin))
  const r2 = r * r
  const delta = r2 - 2 * GM * r + a * a
  const omega = spaceTurn(r, (x * ax + y * ay + z * az) / placed, spin)
  const E = held[0]
  const L = held[1]
  const space = 2 * GM * a * (E - omega * L) / (r * delta)
  out[0] = space
  out[1] = a * (2 * GM * r * E - a * L) / (r2 * delta) - space
}

/**
 * Round a lone spinning hole in a growing space, Kerr and de Sitter's alpha^2 = Delta_r Delta_theta Sigma / (Xi^2 A), a
 * ZAMO clock's squared rate `r` from it and `cosTheta` from its axis, over its value at the turnaround radius on the
 * axis (the camera's), `reach`, which is `top` / Xi^2 (spunGrowth of units.ts); read no farther out than `reach` and
 * held under 1; `push` is (H r_s / c)^2, above 0. The step's grownLapse is its twin.
 */
export function grownLapse (r: number, cosTheta: number, spin: number, push: number, reach: number, top: number) {
  const a2 = 0.25 * spin * spin
  const x = Math.min(r, reach)
  const x2 = x * x
  const cosSq = cosTheta * cosTheta
  const sum = x2 + a2
  const deltaR = sum * (1 - push * x2) - 2 * GM * x
  const deltaT = 1 + push * a2 * cosSq
  const big = deltaT * sum * sum - deltaR * a2 * (1 - cosSq)
  return Math.min(Math.max((x2 + a2 * cosSq) * deltaT * deltaR / (big * top), 0), 1)
}

/**
 * The same for a clock at rest: -g_tt = (Delta_r - Delta_theta a^2 sin^2 theta) / (Xi^2 Sigma) over the same `top`,
 * read no farther out than `reach`; 0 inside the ergosphere, where nothing stays at rest. At no growth Kerr's 1 - r_s r
 * / Sigma (restWell of shift_light.ts), which the camera's own climb reads (scene.ts).
 */
export function grownRest (r: number, cosTheta: number, spin: number, push: number, reach: number, top: number) {
  const a2 = 0.25 * spin * spin
  const x = Math.min(r, reach)
  const x2 = x * x
  const cosSq = cosTheta * cosTheta
  const deltaR = (x2 + a2) * (1 - push * x2) - 2 * GM * x
  const deltaT = 1 + push * a2 * cosSq
  return Math.min(Math.max((deltaR - deltaT * a2 * (1 - cosSq)) / ((x2 + a2 * cosSq) * top), 0), 1)
}

// Kerr and de Sitter's geodesic, in a lone spinning hole's static frame. Round such a hole in a growing space, within
// its turnaround radius on the axis, a body keeps its speed in the static frame: Boyer-Lindquist coordinates of the
// Kerr and de Sitter metric (Carter 1968), laid out flat as Kerr's are (header), growth g = H r_s / c, push = g^2:
// Delta_r = (r^2 + a^2)(1 - push r^2) - r, Delta_theta = 1 + push a^2 cos^2 theta, Xi = 1 + push a^2. In Mino's time
// (dtau = Sigma dlambda) a geodesic keeps (dr / dlambda)^2 = R = Xi^2 ((r^2 + a^2) E - a L)^2 - Delta_r (r^2 + K),
// (dtheta / dlambda)^2 = Theta = Delta_theta (K - a^2 cos^2 theta) - Xi^2 (a E sin^2 theta - L)^2 / sin^2 theta, dt /
// dlambda = Xi (Xi E A - a F Xi L) / (Delta_r Delta_theta) and dphi / dlambda = Xi^2 (a P / Delta_r - (a E sin^2 theta
// - L) / (Delta_theta sin^2 theta)), with A = Delta_theta (r^2 + a^2)^2 - Delta_r a^2 sin^2 theta, F = Delta_theta (r^2
// + a^2) - Delta_r = push (r^2 + a^2) Sigma + r (2 G M r at no growth) and P = (r^2 + a^2) E - a L (Hackmann,
// Kagramanova, Kunz and Laemmerzahl 2010).
// Its constants are kept as Xi E and Xi L, which takes Xi out of R and of Theta + (Xi L)^2 / sin^2 theta: w round the
// axis is Xi L / (r sin theta), so the body's angular momentum about the axis in the flat layout, |x cross w| along it,
// is kept as round Kerr, and the geodesic in s (ds = r^2 dlambda) is again w moving the place straight, the gradient of
// V = -(R / r^4 + (Theta + (Xi L)^2 / sin^2 theta) / r^2) / 2 and a turn about the axis. V is Kerr's with Xi E for E,
// less push (r^2 + a^2 (K (1 + cos^2 theta) - a^2 cos^4 theta) / r^2) / 2: the growth's push H^2 r, and terms of the
// spin and the growth (kerrPull adds them). Kerr's every law at push 0.
// GROWN, what the step and the path take it with, in the hole's Schwarzschild radii: [0] the push (H r_s / c)^2, [1]
// the turnaround radius on the axis and [2] Delta_r / (r^2 + a^2) there (spunGrowth of units.ts), the camera's clock
// being a clock at rest there, and [3] the sphere the grown horizon takes at, where its terms hold r
export const GROWN = 4

/**
 * Constants of a body at `x`..`z` moving at w = `wx`..`wz` in that frame (`grown`, GROWN's), into `out`: Xi E, Xi L,
 * Carter's K and K - (Xi L - a Xi E)^2 (Kerr's Q at no growth); kerrHeld at push 0. Xi E solves the mass shell: Xi^2 A
 * E^2 - 2 Xi^2 a F L E + Xi^2 a^2 Delta_theta L^2 = Delta_theta (r^4 w_r^2 + Delta_r Sigma) + Delta_r |x cross w|^2,
 * whose root is (a F l + sqrt(A (Delta_theta (r^4 w_r^2 + Delta_r Sigma) + Delta_r |x cross w|^2) - a^2 l^2 Delta_r
 * (Delta_theta Sigma + F))) / A, l = Xi L; K = (|x cross w|^2 + a^2 (Xi E)^2 sin^2 theta - 2 a Xi E l) / Delta_theta +
 * a^2 cos^2 theta.
 */
export function grownHeld (x: number, y: number, z: number, wx: number, wy: number, wz: number, ax: number, ay: number, az: number, spin: number, grown: ArrayLike<number>, out: Float64Array) {
  const push = grown[0]
  const a = 0.5 * spin
  const a2 = a * a
  const placed = Math.hypot(x, y, z)
  const r = Math.max(placed, grown[3])
  const r2 = r * r
  const up = (x * ax + y * ay + z * az) / placed
  const cosSq = up * up
  const sigma = r2 + a2 * cosSq
  const sum = r2 + a2
  const deltaR = sum * (1 - push * r2) - 2 * GM * r
  const deltaT = 1 + push * a2 * cosSq
  const big = deltaT * sum * sum - a2 * deltaR * (1 - cosSq)
  const frame = push * sum * sigma + 2 * GM * r
  const cx = y * wz - z * wy
  const cy = z * wx - x * wz
  const cz = x * wy - y * wx
  const scale = r / placed
  const L = (cx * ax + cy * ay + cz * az) * scale
  const ellSq = (cx * cx + cy * cy + cz * cz) * scale * scale
  const along = (x * wx + y * wy + z * wz) / placed
  const d = big * (deltaT * (r2 * r2 * along * along + deltaR * sigma) + deltaR * ellSq) - a2 * deltaR * L * L * (deltaT * sigma + frame)
  const E = (a * frame * L + Math.sqrt(Math.max(d, 0))) / big
  const K = (ellSq + a2 * E * E * (1 - cosSq) - 2 * a * E * L) / deltaT + a2 * cosSq
  out[0] = E
  out[1] = L
  out[2] = K
  out[3] = K - (L - a * E) * (L - a * E)
}

/**
 * kerrTurn in that frame (`held`: grownHeld's), radians per r_s / c of s, into `out`: [0] space's turn, omega = a F / A
 * over the time t the body keeps, Xi a F (Xi E - omega Xi L) / (r^2 Delta_r Delta_theta) (Frame Drag's); [1] the rest
 * of dphi / ds beyond the flat layout's own, (a / r^2) (Xi P Xi / Delta_r - (Xi E Xi - push a Xi L) / Delta_theta) less
 * [0] (Relativity's). Kerr's kerrTurn at push 0.
 */
export function grownTurn (x: number, y: number, z: number, ax: number, ay: number, az: number, spin: number, held: ArrayLike<number>, grown: ArrayLike<number>, out: Float64Array) {
  const push = grown[0]
  const a = 0.5 * spin
  const a2 = a * a
  const placed = Math.hypot(x, y, z)
  const r = Math.max(placed, grown[3])
  const r2 = r * r
  const up = (x * ax + y * ay + z * az) / placed
  const cosSq = up * up
  const sigma = r2 + a2 * cosSq
  const sum = r2 + a2
  const deltaR = sum * (1 - push * r2) - 2 * GM * r
  const deltaT = 1 + push * a2 * cosSq
  const big = deltaT * sum * sum - a2 * deltaR * (1 - cosSq)
  const frame = push * sum * sigma + 2 * GM * r
  const xi = 1 + push * a2
  const E = held[0]
  const L = held[1]
  const space = xi * a * frame * (E - a * frame * L / big) / (r2 * deltaR * deltaT)
  out[0] = space
  out[1] = a * (xi * (E * sum - a * L) / deltaR - (xi * E - push * a * L) / deltaT) / r2 - space
}

/**
 * kerrClock in that frame (`held`: grownHeld's), into `out`: [0] dtau / dt over the camera clock's dT / dt = root(top)
 * / Xi (at rest at the turnaround radius on the axis): Sigma Delta_r Delta_theta / ((Xi E A - a F Xi L) root(top)); [1]
 * dtau / ds = Sigma / r^2. Kerr's kerrClock at push 0; at rest on the axis the root of grownLapse.
 */
export function grownClock (x: number, y: number, z: number, ax: number, ay: number, az: number, spin: number, held: ArrayLike<number>, grown: ArrayLike<number>, out: Float64Array) {
  const push = grown[0]
  const a = 0.5 * spin
  const a2 = a * a
  const placed = Math.hypot(x, y, z)
  const r = Math.max(placed, grown[3])
  const r2 = r * r
  const up = (x * ax + y * ay + z * az) / placed
  const cosSq = up * up
  const sigma = r2 + a2 * cosSq
  const sum = r2 + a2
  const deltaR = sum * (1 - push * r2) - 2 * GM * r
  const deltaT = 1 + push * a2 * cosSq
  const big = deltaT * sum * sum - a2 * deltaR * (1 - cosSq)
  const frame = push * sum * sigma + 2 * GM * r
  out[0] = sigma * deltaR * deltaT / ((big * held[0] - a * frame * held[1]) * Math.sqrt(grown[2]))
  out[1] = sigma / r2
}

/**
 * Clock rates a body at `x`..`z` with the constants `held` is moved by, into `out`: [0] dtau / dt against a far
 * camera's, Sigma Delta / (A E - 2 G M a r L), (1 - r_s / r) / E at no spin; [1] dtau / ds = Sigma / r^2. With `grown`
 * (GROWN's, push above 0), in a lone spinning hole's static frame in a growing space, Kerr and de Sitter's
 * (grownClock); in the space the growth carries round that hole (`still` false), the stand-in the step's kerrClock
 * dates: [0] alpha / gamma, Kerr's alpha taken out and Kerr and de Sitter's put in (grownLapse).
 */
export function kerrClock (x: number, y: number, z: number, ax: number, ay: number, az: number, spin: number, held: ArrayLike<number>, out: Float64Array, grown?: ArrayLike<number>, still = true) {
  if (grown && grown[0] > 0 && still) {
    grownClock(x, y, z, ax, ay, az, spin, held, grown, out)
    return
  }
  const a = 0.5 * spin
  const a2 = a * a
  const placed = Math.hypot(x, y, z)
  const r = Math.max(placed, leastCapture(spin))
  const r2 = r * r
  const up = (x * ax + y * ay + z * az) / placed
  const cosSq = up * up
  const sigma = r2 + a2 * cosSq
  const delta = r2 - 2 * GM * r + a2
  const big = (r2 + a2) * (r2 + a2) - a2 * delta * (1 - cosSq)
  out[0] = sigma * delta / (big * held[0] - 2 * GM * a * r * held[1])
  if (grown && grown[0] > 0) out[0] *= Math.sqrt(grownLapse(r, up, spin, grown[0], grown[1], grown[2]) * big / Math.max(sigma * delta, 1e-6))
  out[1] = sigma / r2
}

/**
 * alpha^2, a ZAMO clock's squared rate against a far camera's, `r` from a hole spinning at `spin`, `cosTheta` the
 * cosine from its axis: Sigma Delta / A, 1 - r_s / r at no spin, 0 at the horizon and inside. Light climbs out of the
 * well by alpha: a body's light there arrives alpha times redder and alpha^2 times dimmer. With `grown` (GROWN's), Kerr
 * and de Sitter's (grownLapse).
 */
export function kerrLapse (r: number, cosTheta: number, spin: number, grown?: ArrayLike<number>) {
  if (grown && grown[0] > 0) return grownLapse(r, cosTheta, spin, grown[0], grown[1], grown[2])
  const a = 0.5 * spin
  const a2 = a * a
  const r2 = r * r
  const cosSq = cosTheta * cosTheta
  const delta = r2 - 2 * GM * r + a2
  const big = (r2 + a2) * (r2 + a2) - a2 * delta * (1 - cosSq)
  return Math.max((r2 + a2 * cosSq) * delta / big, 0)
}
