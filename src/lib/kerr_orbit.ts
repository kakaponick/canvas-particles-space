// Matter round a black hole that spins (Kerr): the law the field's step moves it by (step_laws.ts and
// step_kerr.ts write the same arithmetic in GLSL, function for function, and the mirrors of `pnpm test` hold
// the two together), the law the orbiting stars follow (orbiters.ts steps them by it), and the numbers of its
// orbits the rest of the scene reads: where the last stable orbit stands, how fast space turns, how fast a
// circle goes round.
// Beside kerr_trace.ts, which is light's.
//
// Lengths are in the hole's Schwarzschild radii and speeds in light's, so GM = 1/2 and the hole's a = spin / 2,
// `spin` being its a / M (chi, 0 to 0.998). A place round the hole is its Boyer-Lindquist r, theta and phi about
// the spin's axis laid out as a flat place: r its distance from the hole, theta its angle from the axis. So the
// horizon is a sphere (horizonRadius in units.ts), and at no spin the coordinates are Schwarzschild's, which
// the scene laid out the same way before it knew the spin.
//
// A body's motion is the place and a vector w beside it: along the radius, dr / ds; across it, p_theta / r and
// L / (r sin theta), its momentum about the middle and its angular momentum about the axis each over its arm.
// s is a time of its own, ds = (r^2 / Sigma) dtau with Sigma = r^2 + a^2 cos^2 theta, Mino's time times r^2.
// At no spin s is the body's own time and w its own velocity, the state the scene kept before. In s Kerr's
// geodesic, exactly, is
//   - w moving the place in a straight line, as in empty space;
//   - a pull, the gradient of V = -GM / r + a^2 (1 - E^2)(1 + cos^2 theta) / (2 r^2) - GM K / r^3 + a^2 Q / (2 r^4)
//     (kerrPull), along the radius and along the axis;
//   - a turn of the place and of w together about the spin's axis at a (2 GM r E - a L) / (r^2 Delta)
//     (kerrTurn), Delta = r^2 - 2 GM r + a^2, which moves nothing nearer or farther;
// E, L, K and Q being the body's energy, its angular momentum about the axis and Carter's two constants
// (kerrHeld), which the geodesic keeps. The radial part is d^2 r / ds^2 = d/dr [R(r) / (2 r^4)], Carter's
// R(r) of the geodesic in Mino's time (dr / dlambda)^2 = R, and the polar part Carter's Theta; the straight
// move gives the share of them that empty space gives, and the pull the rest. Held while a step is taken, the
// constants make the pull a potential's, separable in r and theta, so a leapfrog keeps Carter's torus.
// Checked: `pnpm test` (scripts/laws/kerr_matter.mjs) holds circles, the last stable orbits and a tilted
// orbit to Kerr's closed forms and to the geodesic followed directly.
import { LAST_ORBIT, leastCapture } from './units'

// G M in the unit: a Schwarzschild radius is 2 G M / c^2
const GM = 0.5

/**
 * The radius of the last stable circular orbit round a hole spinning at `spin`, in Schwarzschild radii, for
 * an orbit whose angular momentum leans `tilt` from the spin's axis, as a cosine: 1 going round with the hole
 * in its equator (Bardeen, Press and Teukolsky 1972: 3 r_s at no spin, 0.62 at 0.998), -1 against it (4.5 at
 * 0.998), and between them the orbits tilted out of the equator, which stay at one r and swing in theta
 * (spherical orbits), cos i = L / sqrt(L^2 + Q): the one where Carter's R, its slope and its curvature are 0
 * together, the least energy among the spherical orbits of that tilt (a polar orbit round a hole spinning at
 * 1, Stone, Loeb and Berger 2013: (1 + sqrt 3 + sqrt(3 + 2 sqrt 3)) / 2 r_s, 2.64). It is found by Newton's
 * method in r, E and J = sqrt(L^2 + Q), carried from the orbit in the equator going against the spin in steps
 * of a tenth of a radian of the tilt, so it stays on that family; a frame asks for it with each hole's spin
 * and the disc's tilt, and the last two answers are kept (about 30 microseconds a new one). It holds for
 * every spin below 1; at 1 the orbits going with the spin near its equator meet the horizon.
 */
export function lastOrbit (spin: number, tilt = 1) {
  const a = Math.min(Math.abs(spin), 1)
  const along = Math.min(Math.max(spin < 0 ? -tilt : tilt, -1), 1)
  if (a === 0) return LAST_ORBIT
  if (along >= 1) return equatorLast(a, 1)
  if (along <= -1) return equatorLast(a, -1)
  for (let k = 0; k < 2; k++) if (kept[3 * k] === a && kept[3 * k + 1] === along) return kept[3 * k + 2]
  // In units of M within, from the circle in the equator going against the spin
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
      // The step by Cramer's rule: the columns are the slopes along r, E and J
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
// The last two tilted orbits found, each its spin, its tilt and its radius, and which was found last
const kept = new Float64Array([NaN, NaN, 0, NaN, NaN, 0, 1])

// The last stable orbit in the equator, in Schwarzschild radii, going with the spin (sign 1) or against it
function equatorLast (a: number, sign: number) {
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a))
  const z2 = Math.sqrt(3 * a * a + z1 * z1)
  return 0.5 * (3 + z2 - sign * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2)))
}

// Carter's radial function R(r) of a spherical orbit, its slope and its curvature, in units of M, for the
// energy E and J = sqrt(L^2 + Q) at the tilt whose cosine is `cos` (L = J cos i, Q = J^2 sin^2 i)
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
 * Kerr's constants of the orbit round a hole spinning at `spin` that turns back at `near` and `far`
 * Schwarzschild radii from it (one radius for a circle, which off the equator is a spherical orbit), whose
 * angular momentum leans `tilt` from the spin's axis as a cosine, cos i = L / sqrt(L^2 + Q), into `out` as
 * kerrHeld gives them: E, L, K and Q. Schwarzschild's orbit of those turning points, `momentumSq` its L^2, is
 * carried to the spin in ten steps by Newton's method in E and J = sqrt(L^2 + Q) on Carter's R, 0 at both
 * turning points (at a circle's one, R and its slope). False where the spin leaves no such orbit bound, or a
 * circle there is inside the last stable orbit.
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
  // Bound between its turning points: R above 0 between them, and a circle's curvature below 0, outside the
  // last stable orbit of its tilt (inside it a body asked to circle falls in)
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
 * The motion w (the header's) of a body at `x`..`z` from a hole spinning at `spin` about the unit axis
 * `ax`..`az`, on the orbit of the constants `held` (orbitHeld's), into `out`: along the radius sqrt(R) / r^2,
 * outward where `outward` is above 0; across it sqrt(Theta) / r, away from the axis where `polar` is above 0,
 * Carter's Theta held at 0 past the orbit's turning latitude; round the axis L / (r sin theta). A place on
 * the axis has no way round it, and the body there none of L.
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
  // Round the axis: axis x place; away from it: the place's own direction less the axis's share, over sin theta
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
 * How fast space turns round a hole spinning at `spin`, `r` from it and `cosTheta` from its axis as a cosine:
 * omega = 2 G M a r / A, A = (r^2 + a^2)^2 - a^2 Delta sin^2 theta, in radians for each r_s / c of a far camera's
 * clock. It is the turn of a body that has no angular momentum about the axis, and of the frame that does not
 * turn against space there; far out Lense-Thirring's 2 G J / (c^2 r^3), and at the horizon the hole's own
 * turn. Nothing is held: inside the horizon A still has its value, and the scene takes what reaches it.
 */
export function spaceTurn (r: number, cosTheta: number, spin: number) {
  const a = 0.5 * spin
  const r2 = r * r
  const delta = r2 - 2 * GM * r + a * a
  const big = (r2 + a * a) * (r2 + a * a) - a * a * delta * (1 - cosTheta * cosTheta)
  return 2 * GM * a * r / big
}

/**
 * How fast a circular orbit `r` out in the equator goes round a hole spinning at `spin` (negative: the orbit
 * goes against the hole's turn), in radians for each r_s / c of a far camera's clock: Omega = sqrt(G M) /
 * (r^1.5 + a sqrt(G M)), Kepler's at no spin and far out. Signed as the spin is.
 */
export function orbitRate (r: number, spin: number) {
  const a = 0.5 * spin
  const root = Math.sqrt(GM)
  return root / (r * Math.sqrt(r) + a * root)
}

/**
 * The speed round the hole a body on a circular orbit `r` out in the equator keeps (w's part round the axis,
 * L / r, in the speed of light), round a hole spinning at `spin` (negative: the orbit goes against it):
 * sqrt(G M) (r^2 - 2 a sqrt(G M r) + a^2) / (r^1.75 sqrt(r^1.5 - 3 G M sqrt(r) + 2 a sqrt(G M))), at no spin
 * sqrt(G M / (r - 3 G M)), the speed the step's circularSpeed gives. Inside the photon orbit there is no circle:
 * the speed of one that stays a tenth of the way out from it.
 */
export function circleSpeed (r: number, spin: number) {
  const a = 0.5 * spin
  const root = Math.sqrt(GM)
  const rootR = Math.sqrt(r)
  const free = Math.max(r * rootR - 3 * GM * rootR + 2 * a * root, 0.1 * r * rootR)
  return root * (r * r - 2 * a * root * rootR + a * a) / (Math.pow(r, 1.75) * Math.sqrt(free))
}

/**
 * Kerr's constants of a body `x`..`z` from a hole spinning at `spin` about the unit axis `ax`..`az`, moving at
 * w = `wx`..`wz` (the state the header gives), into `out`: its energy per mass E, its angular momentum about the
 * axis L, and Carter's K and Q. E is what the body's own clock, normalised, leaves of the time it keeps:
 * E = omega L + sqrt(D) / A, D = A (r^4 w_r^2 + Delta (Sigma + |x cross w|^2)) - a^2 Delta L^2 (Sigma + 2 G M r),
 * which has a root for any w outside the horizon. A place nearer than the nearest a horizon takes (leastCapture
 * in units.ts) is taken as there, along its radius, by this and the laws below: only a scene with no horizon
 * (Event Horizon 0) lets a body come so near. In a lone spinning hole's static frame in a growing space (`grown`,
 * GROWN's, its push above 0) Kerr and de Sitter's (grownHeld).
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
 * Kerr's pull on a body `x`..`z` from the hole with the constants `held` (kerrHeld's), as shares of Newton's
 * pull G M / r^2, into `out`: [0] the part along the radius beyond Newton's own, that has the spin squared or
 * none (Relativity's), [1] the part along the radius that changes sign with the spin, the push the turning of
 * space gives what goes round with it or against it (Frame Drag's), [2] the part along the axis, toward the
 * equator for what is bound. The pull is -(G M / r^2) ((1 + [0] + [1]) x / r + [2] axis).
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
  // Kerr and de Sitter's terms of the spin and the growth (grownHeld says why); the growth's own push, H^2 r, is the
  // caller's, which no share of Relativity takes
  if (push > 0) {
    const cosSq = cosTheta * cosTheta
    out[0] += push * a2 * (K * (1 + 2 * cosSq) - 3 * a2 * cosSq * cosSq) / (GM * r)
    out[2] -= push * a2 * cosTheta * (K - 2 * a2 * cosSq) / (GM * r)
  }
}

/**
 * How fast the hole turns a body `x`..`z` from it with the constants `held` round its axis, radians for each
 * r_s / c of s, into `out`: [0] the turn of space itself, the frame that does not turn against space carried
 * round at omega (spaceTurn) for the time it keeps, 2 G M a (E - omega L) / (r Delta) (Frame Drag's), and [1]
 * the rest of the hole's turn of its place, a (2 G M r E - a L) / (r^2 Delta) less that (Relativity's).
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
 * Round a lone spinning hole in a growing space (E38), the square of the rate a clock that does not turn against
 * space keeps `r` from it and `cosTheta` from its axis, against the camera's: Kerr and de Sitter's alpha^2 = Delta_r
 * Delta_theta Sigma / (Xi^2 A) over its value at the turnaround radius on the axis, `reach`, which is `top` / Xi^2
 * (spunGrowth of units.ts), read no farther out than that radius and held under 1; `push` is (H r_s / c)^2, above 0.
 * The step's grownLapse is its twin.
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
 * The square of the rate a clock at rest keeps there, against the camera's, round that hole: Kerr and de Sitter's
 * -g_tt = (Delta_r - Delta_theta a^2 sin^2 theta) / (Xi^2 Sigma) over the same top, read no farther out than
 * `reach`; 0 inside the ergosphere, where nothing stays at rest. Kerr's 1 - r_s r / Sigma at no growth (restWell of
 * shift_light.ts), which the camera's own climb reads (scene.ts).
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

// ---- Kerr and de Sitter's geodesic, in a lone spinning hole's static frame (E38) ----
// Round a lone spinning hole in a growing space, within its turnaround radius on the axis, a body keeps its speed in
// the hole's static frame, Boyer and Lindquist's coordinates of Kerr and de Sitter's metric (Carter 1968), laid out
// flat as Kerr's are (the header), with the growth g = H r_s / c, push = g^2: Delta_r = (r^2 + a^2)(1 - push r^2) - r,
// Delta_theta = 1 + push a^2 cos^2 theta, Xi = 1 + push a^2. In Mino's time (dtau = Sigma dlambda) a geodesic keeps
// (dr / dlambda)^2 = R = Xi^2 ((r^2 + a^2) E - a L)^2 - Delta_r (r^2 + K), (dtheta / dlambda)^2 = Theta = Delta_theta
// (K - a^2 cos^2 theta) - Xi^2 (a E sin^2 theta - L)^2 / sin^2 theta, dt / dlambda = Xi (Xi E A - a F Xi L) /
// (Delta_r Delta_theta) and dphi / dlambda = Xi^2 (a P / Delta_r - (a E sin^2 theta - L) / (Delta_theta sin^2
// theta)), A = Delta_theta (r^2 + a^2)^2 - Delta_r a^2 sin^2 theta, F = Delta_theta (r^2 + a^2) - Delta_r = push (r^2
// + a^2) Sigma + r (2 G M r at no growth) and P = (r^2 + a^2) E - a L (Hackmann, Kagramanova, Kunz and Laemmerzahl
// 2010). Its constants are kept as Xi E and Xi L, in which Xi leaves R and Theta + (Xi L)^2 / sin^2 theta: w round
// the axis is Xi L / (r sin theta), so the body's angular momentum about the axis in the flat layout, |x cross w| along
// it, is kept as round Kerr, and the geodesic in s (ds = r^2 dlambda) is again w moving the place straight, the
// gradient of V = -(R / r^4 + (Theta + (Xi L)^2 / sin^2 theta) / r^2) / 2 and a turn about the axis. V is Kerr's with
// Xi E for E, less push (r^2 + a^2 (K (1 + cos^2 theta) - a^2 cos^4 theta) / r^2) / 2: the growth's push H^2 r, and
// terms of the spin and the growth (kerrPull adds them). Kerr's every law at push 0.
// What the step and the path take it with, in the hole's Schwarzschild radii: [0] the push (H r_s / c)^2, [1] the
// turnaround radius on the axis and [2] Delta_r / (r^2 + a^2) there (spunGrowth of units.ts), the camera's clock being
// a clock at rest there, and [3] the sphere the grown horizon takes at, where its terms hold r
export const GROWN = 4

/**
 * A body's constants `x`..`z` from the hole moving at w = `wx`..`wz`, in that frame (`grown`, GROWN's), into `out`:
 * Xi E, Xi L, Carter's K and K - (Xi L - a Xi E)^2 (Kerr's Q at no growth). Xi E solves the mass shell: Xi^2 A E^2 -
 * 2 Xi^2 a F L E + Xi^2 a^2 Delta_theta L^2 = Delta_theta (r^4 w_r^2 + Delta_r Sigma) + Delta_r |x cross w|^2, whose
 * root is (a F l + sqrt(A (Delta_theta (r^4 w_r^2 + Delta_r Sigma) + Delta_r |x cross w|^2) - a^2 l^2 Delta_r
 * (Delta_theta Sigma + F))) / A, l = Xi L; K = (|x cross w|^2 + a^2 (Xi E)^2 sin^2 theta - 2 a Xi E l) / Delta_theta +
 * a^2 cos^2 theta. Kerr's kerrHeld at push 0.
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
 * The hole's turn of a body with the constants `held` (grownHeld's) in that frame, radians for each r_s / c of s, into
 * `out`: [0] the turn of space, omega = a F / A for the time t the body keeps, Xi a F (Xi E - omega Xi L) / (r^2
 * Delta_r Delta_theta) (Frame Drag's), [1] the rest of dphi / ds beyond the flat layout's own, (a / r^2) (Xi P Xi /
 * Delta_r - (Xi E Xi - push a Xi L) / Delta_theta) less that (Relativity's). Kerr's kerrTurn at push 0.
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
 * The pace of the clocks a body with the constants `held` (grownHeld's) keeps in that frame, into `out`: [0] its own
 * against the camera's, a clock at rest at the turnaround radius on the axis, dtau / dt over that clock's dT / dt,
 * root(top) / Xi: Sigma Delta_r Delta_theta / ((Xi E A - a F Xi L) root(top)), and [1] its own against s, Sigma / r^2.
 * Kerr's kerrClock at push 0; at rest on the axis the root of grownLapse.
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
 * The pace of the clocks a body `x`..`z` from the hole with the constants `held` is moved by, into `out`:
 * [0] its own clock against a far camera's, dtau / dt = Sigma Delta / (A E - 2 G M a r L), which is (1 - r_s /
 * r) / E at no spin, and [1] its own clock against s, dtau / ds = Sigma / r^2. In a lone spinning hole's static
 * frame in a growing space (`grown`, GROWN's, its push above 0) Kerr and de Sitter's (grownClock); in the space the
 * growth carries round that hole (`still` false), the stand-in the step's kerrClock dates: [0] alpha / gamma, Kerr's
 * alpha taken out and Kerr and de Sitter's put in (grownLapse).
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
 * The square of the rate a clock that does not turn against space keeps `r` from a hole spinning at `spin`
 * and `cosTheta` from its axis as a cosine, against a far camera's: alpha^2 = Sigma Delta / A, which is 1 -
 * r_s / r at no spin. Its light climbs out of the well by alpha, so the light of a body there arrives alpha
 * times redder and alpha^2 times dimmer. 0 at the horizon and inside it. Round a lone spinning hole in a growing
 * space (`grown`, GROWN's), Kerr and de Sitter's (grownLapse).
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
