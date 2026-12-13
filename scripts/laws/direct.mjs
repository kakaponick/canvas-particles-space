// Light followed directly: the paths the engine's closed forms and tables are held against. Each is the
// textbook's equation stepped by Runge-Kutta's fourth-order rule in short steps, with nothing of the
// engine's own arithmetic in it, so an agreement is not one text read twice.

// A ray past a hole without spin: u = r_s / r against the angle phi it has swept round the hole obeys
// u'' + u = 1.5 u^2, with (u')^2 = 1 / b^2 - u^2 + u^3 for the impact parameter b in Schwarzschild radii.
// One step of `h` radians of the state [u, u'], in place
export function stepRay (ray, h) {
  const u = ray[0]
  const w = ray[1]
  const k1 = 1.5 * u * u - u
  const u2 = u + 0.5 * h * w
  const k2 = 1.5 * u2 * u2 - u2
  const u3 = u + 0.5 * h * w + 0.25 * h * h * k1
  const k3 = 1.5 * u3 * u3 - u3
  const u4 = u + h * w + 0.5 * h * h * k2
  const k4 = 1.5 * u4 * u4 - u4
  ray[0] = u + h * w + h * h * (k1 + k2 + k3) / 6
  ray[1] = w + h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
}

// Steps of the angle the rays here are followed in: a thousandth of a radian holds u to 1e-12
const RAY_STEP = 1e-3

/**
 * 1 / r of the ray that starts at 1 / `u` with the slope `w` = du / dphi, `phi` radians farther round the hole.
 * Infinity once it is inside the horizon, 0 once it has gone off to infinity.
 */
export function rayAt (u, w, phi) {
  const ray = [u, w]
  const steps = Math.max(1, Math.ceil(phi / RAY_STEP))
  const h = phi / steps
  for (let i = 0; i < steps; i++) {
    stepRay(ray, h)
    if (ray[0] >= 1) return Infinity
    if (ray[0] <= 0) return 0
  }
  return ray[0]
}

/**
 * The impact parameter of the ray from a camera far away that passes the point at 1 / `u` Schwarzschild
 * radii, `psi` radians round the hole from the camera's direction, without a turn round the hole: the ray
 * with u = 0 and u' = 1 / b at the camera, found by halving b. A nearer ray stands nearer the hole at every
 * angle of its first half turn, so the one that passes the point lies between one that passes inside it and
 * one that passes outside.
 */
export function impactThrough (u, psi) {
  let inside = 1e-3
  let outside = 4 * (1 / u + 4)
  for (let i = 0; i < 60; i++) {
    const b = 0.5 * (inside + outside)
    if (rayAt(0, 1 / b, psi) > u) inside = b
    else outside = b
  }
  return 0.5 * (inside + outside)
}

/**
 * The slope du / dphi of the ray that leaves a camera at 1 / `u` at the angle `theta` from the direction of
 * the hole: toward the hole u grows. Its impact parameter is sin(theta) / (u sqrt(1 - u)).
 */
export function slopeFrom (u, theta) {
  return u * Math.sqrt(1 - u) * Math.cos(theta) / Math.sin(theta)
}

// Steps of the angle a ray's time is followed in: its time to 1e-9 r_s / c over a turn and a half
const TIME_STEP = 5e-4

/**
 * The ray that leaves a camera at 1 / `camera` at the angle `theta` from the direction of the hole, followed
 * back `phi` radians round the hole with its Schwarzschild coordinate time, dt / dphi = 1 / (b u^2 (1 - u)):
 * { u, time, b } there, null once it is inside the horizon, u 0 once it has gone off to infinity.
 */
export function rayTimeFrom (camera, theta, phi) {
  const b = Math.sin(theta) / (camera * Math.sqrt(1 - camera))
  const rate = u => 1 / (b * u * u * (1 - u))
  const ray = [camera, slopeFrom(camera, theta)]
  const steps = Math.max(1, Math.ceil(phi / TIME_STEP))
  const h = phi / steps
  let time = 0
  for (let i = 0; i < steps; i++) {
    // The time's rate at the four points of Runge-Kutta's step, where stepRay takes u
    const u = ray[0]
    const w = ray[1]
    const k1 = 1.5 * u * u - u
    const u2 = u + 0.5 * h * w
    const k2 = 1.5 * u2 * u2 - u2
    const u3 = u + 0.5 * h * w + 0.25 * h * h * k1
    const u4 = u + h * w + 0.5 * h * h * k2
    time += h * (rate(u) + 2 * rate(u2) + 2 * rate(u3) + rate(u4)) / 6
    stepRay(ray, h)
    if (ray[0] >= 1) return null
    if (ray[0] <= 0) return { u: 0, time: Infinity, b }
  }
  return { u: ray[0], time, b }
}

/**
 * How long light takes from the point at 1 / `u`, `phi` radians round the hole from a camera at 1 / `camera`,
 * to that camera, along the ray that sweeps `phi` from the camera to it (`phi` past pi the image the other way
 * round the hole): { time, b }, its ray found by halving the angle it leaves the camera at. A ray leaving
 * nearer the hole stands nearer it at every angle of its sweep, so the one through the point lies between one
 * that passes inside it, or falls in, and one that passes outside, or is gone. A delay's size on the picture
 * is counted from the light leaving the hole's depth now: a delay every body shares only moves the scene's
 * clock. Some 0.1 s an image.
 */
export function lightTimeTo (camera, u, phi) {
  let inside = 1e-9
  let outside = Math.PI - 1e-9
  for (let i = 0; i < 64; i++) {
    const theta = 0.5 * (inside + outside)
    const got = rayTimeFrom(camera, theta, phi)
    if (!got || got.u > u) inside = theta
    else outside = theta
  }
  const got = rayTimeFrom(camera, 0.5 * (inside + outside), phi)
  return { time: got.time, b: got.b }
}

/**
 * Radians the ray from a camera at 1 / `u`, `theta` from the direction of the hole, sweeps round it before it
 * is off to infinity; Infinity for one that falls in.
 */
export function sweepFrom (u, theta) {
  const ray = [u, slopeFrom(u, theta)]
  let phi = 0
  for (let i = 0; i < 1e6; i++) {
    const before = ray[0]
    const slope = ray[1]
    stepRay(ray, RAY_STEP)
    if (ray[0] >= 1) return Infinity
    if (ray[0] <= 0) {
      // The last stretch, where u runs out: nearly a straight line in phi, so Newton's step lands on it
      ray[0] = before
      ray[1] = slope
      for (let k = 0; k < 4; k++) {
        const h = -ray[0] / ray[1]
        stepRay(ray, h)
        phi += h
      }
      return phi
    }
    phi += RAY_STEP
  }
  return NaN
}

// The angle from the hole, found by halving, below which `within` holds of the ray's sweep, as F tan(angle) on
// the plane square to the hole's direction for a focal length F of 1
function halved (u, within) {
  let lo = 0
  let hi = 0.5 * Math.PI
  for (let i = 0; i < 50; i++) {
    const mid = 0.5 * (lo + hi)
    if (within(sweepFrom(u, mid))) lo = mid
    else hi = mid
  }
  return Math.tan(0.5 * (lo + hi))
}

/** The shadow's radius a camera at 1 / `u` sees, over its focal length: inside it every ray falls in. */
export function shadowThrough (u) {
  return halved(u, sweep => sweep === Infinity)
}

/**
 * The Einstein ring's radius a camera at 1 / `u` sees, over its focal length: the inward ray that comes from
 * straight behind the hole, half a turn round it.
 */
export function ringThrough (u) {
  return halved(u, sweep => sweep > Math.PI)
}

// A ray past a hole that spins (Kerr), in Boyer-Lindquist's coordinates with M = 1 and the photon's energy
// 1. It keeps lambda, its angular momentum about the spin's axis, and eta, Carter's constant. In Mino time
// (d gamma = d affine / Sigma) the radius and the polar angle part: with u = 1 / r,
//   (u')^2 = 1 + c2 u^2 + c3 u^3 + c4 u^4,  c2 = a^2 - lambda^2 - eta, c3 = 2 (eta + (lambda - a)^2), c4 = -a^2 eta
//   (theta')^2 = eta + a^2 cos^2 - lambda^2 cot^2
//   phi' = lambda / sin^2 + a u (2 - a lambda u) / (1 - 2 u + a^2 u^2)
// and the first two are stepped as second-order equations, u'' and theta'' the halves of those right sides'
// derivatives, which takes them through their turning points with no sign to choose. u reaches 0, infinity,
// in a finite Mino time.
function kerrRates (y, a, lambda, c2, c3, c4, out) {
  const u = y[0]
  const sin = Math.sin(y[2])
  const cos = Math.cos(y[2])
  out[0] = y[1]
  out[1] = u * (c2 + u * (1.5 * c3 + 2 * c4 * u))
  out[2] = y[3]
  out[3] = cos * (lambda * lambda / (sin * sin * sin) - a * a * sin)
  out[4] = lambda / (sin * sin) + a * u * (2 - a * lambda * u) / (1 - 2 * u + a * a * u * u)
}

const k1 = new Float64Array(5)
const k2 = new Float64Array(5)
const k3 = new Float64Array(5)
const k4 = new Float64Array(5)
const trial = new Float64Array(5)
function stepKerr (y, h, a, lambda, c2, c3, c4) {
  kerrRates(y, a, lambda, c2, c3, c4, k1)
  for (let j = 0; j < 5; j++) trial[j] = y[j] + 0.5 * h * k1[j]
  kerrRates(trial, a, lambda, c2, c3, c4, k2)
  for (let j = 0; j < 5; j++) trial[j] = y[j] + 0.5 * h * k2[j]
  kerrRates(trial, a, lambda, c2, c3, c4, k3)
  for (let j = 0; j < 5; j++) trial[j] = y[j] + h * k3[j]
  kerrRates(trial, a, lambda, c2, c3, c4, k4)
  for (let j = 0; j < 5; j++) y[j] += h * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) / 6
}

/**
 * The direction on the sky the light of a pixel came from, for a camera at rest (u along d/dt, the static
 * observer) at 1 / `u` Schwarzschild radii, `incl` radians from the spin's axis, looking at the hole. The pixel
 * is `psi` from the camera's forward, `chi` round it from the camera's right (the way the hole turns) toward
 * its up (the north pole). Returns the direction's parts along right, up and forward, or null for a ray that
 * came out of the hole, or for a camera inside the ergosphere, where nothing stays at rest.
 *
 * The photon reaches the camera flying against the pixel's direction: in the camera's frame its four-momentum
 * is e_0 + cos psi e_r + sin psi sin chi e_theta - sin psi cos chi e_phi, of unit energy there. The frame is
 * built from the metric's own components: e_0 = d_t / sqrt(-g_tt), e_r = d_r / sqrt(g_rr), e_theta =
 * d_theta / sqrt(g_thth), and e_phi the part of d_phi square to e_0, (d_phi - g_tphi / g_tt d_t) over its
 * length. The momentum is lowered by the metric, lambda = p_phi / -p_t, and the path is then followed back in
 * Mino time until u runs out.
 */
export function kerrSky (psi, chi, spin, incl, u) {
  const a = spin
  const r = 2 / u
  const si = Math.sin(incl)
  const ci = Math.cos(incl)
  const sigma = r * r + a * a * ci * ci
  const delta = r * r - 2 * r + a * a
  // Boyer-Lindquist's metric at the camera
  const gtt = -(1 - 2 * r / sigma)
  const gtp = -2 * a * r * si * si / sigma
  const gpp = ((r * r + a * a) ** 2 - a * a * delta * si * si) * si * si / sigma
  const grr = sigma / delta
  const gthth = sigma
  if (gtt >= 0) return null
  // The four-momentum's contravariant parts (t, r, theta, phi)
  const across = Math.sqrt(gpp - gtp * gtp / gtt)
  const pAlong = -Math.sin(psi) * Math.cos(chi)
  const kt = 1 / Math.sqrt(-gtt) - pAlong * gtp / (gtt * across)
  const kr = Math.cos(psi) / Math.sqrt(grr)
  const kth = Math.sin(psi) * Math.sin(chi) / Math.sqrt(gthth)
  const kphi = pAlong / across
  // Lowered, and taken per unit of energy at infinity
  const energy = -(gtt * kt + gtp * kphi)
  const lambda = (gtp * kt + gpp * kphi) / energy
  const polar = gthth * kth / energy
  const radial = grr * kr / energy
  const eta = polar * polar + ci * ci * (lambda * lambda / (si * si) - a * a)
  const c2 = a * a - lambda * lambda - eta
  const c3 = 2 * (eta + (lambda - a) * (lambda - a))
  const c4 = -a * a * eta
  // u, u', theta, theta', phi; dr / d gamma = Delta p_r
  const y = new Float64Array([1 / r, -delta * radial / (r * r), incl, polar, 0])
  const rates = new Float64Array(5)
  const horizon = 1 / (1 + Math.sqrt(1 - a * a))
  for (let i = 0; i < 1e6; i++) {
    kerrRates(y, a, lambda, c2, c3, c4, rates)
    // Back in time, in steps short against whatever moves fastest
    const h = -2e-3 / (1 + Math.abs(rates[0]) + Math.abs(rates[2]) + Math.abs(rates[4]))
    if (y[0] + h * rates[0] <= 0) {
      for (let k = 0; k < 4; k++) stepKerr(y, -y[0] / y[1], a, lambda, c2, c3, c4)
      const x = Math.sin(y[2]) * Math.cos(y[4])
      const across = Math.sin(y[2]) * Math.sin(y[4])
      const z = Math.cos(y[2])
      return [across, si * z - ci * x, -(si * x + ci * z)]
    }
    stepKerr(y, h, a, lambda, c2, c3, c4)
    if (y[0] >= horizon) return null
  }
  return null
}

/**
 * The ray of kerrSky's pixel followed back from the camera to where it crosses 1 / `reach` (M = 1), on its way in
 * (`crossing` 0) or out again past its nearest point (1): its angular momentum `lambda` and Carter's `eta` per unit
 * of energy far away, and there its polar angle `theta`, its angle `phi` swept round the axis from the camera's
 * meridian, and the photon's covariant p_r and p_theta on its way to the camera. null where it never gets there.
 * A shift's size round a spin is read off its crossings: each is a place on an orbit of that radius and the photon's
 * p there, so 1 / (-p . u) for any body there (F28's size, and the friction log's "A shift's size round a spinning
 * hole").
 */
export function kerrReach (psi, chi, spin, incl, u, reach, crossing = 0) {
  const a = spin
  const r = 1 / u
  const si = Math.sin(incl)
  const ci = Math.cos(incl)
  const sigma = r * r + a * a * ci * ci
  const delta = r * r - 2 * r + a * a
  const gtt = -(1 - 2 * r / sigma)
  const gtp = -2 * a * r * si * si / sigma
  const gpp = ((r * r + a * a) ** 2 - a * a * delta * si * si) * si * si / sigma
  const grr = sigma / delta
  if (gtt >= 0) return null
  const across = Math.sqrt(gpp - gtp * gtp / gtt)
  const pAlong = -Math.sin(psi) * Math.cos(chi)
  const kt = 1 / Math.sqrt(-gtt) - pAlong * gtp / (gtt * across)
  const kr = Math.cos(psi) / Math.sqrt(grr)
  const kth = Math.sin(psi) * Math.sin(chi) / Math.sqrt(sigma)
  const kphi = pAlong / across
  const energy = -(gtt * kt + gtp * kphi)
  const lambda = (gtp * kt + gpp * kphi) / energy
  const polar = sigma * kth / energy
  const radial = grr * kr / energy
  const eta = polar * polar + ci * ci * (lambda * lambda / (si * si) - a * a)
  const c2 = a * a - lambda * lambda - eta
  const c3 = 2 * (eta + (lambda - a) * (lambda - a))
  const c4 = -a * a * eta
  const y = new Float64Array([u, -delta * radial / (r * r), incl, polar, 0])
  const rates = new Float64Array(5)
  const horizon = 1 / (1 + Math.sqrt(1 - a * a))
  let met = 0
  for (let i = 0; i < 1e6; i++) {
    kerrRates(y, a, lambda, c2, c3, c4, rates)
    const h = -2e-4 / (1 + Math.abs(rates[0]) / u + Math.abs(rates[2]) + Math.abs(rates[4]))
    const before = y[0]
    stepKerr(y, h, a, lambda, c2, c3, c4)
    if (y[0] >= horizon || y[0] <= 0) return null
    if ((before - reach) * (y[0] - reach) <= 0) {
      if (met++ < crossing) continue
      // Onto the radius by Newton's steps along u' (the crossing is no turning point)
      for (let k = 0; k < 3; k++) stepKerr(y, (reach - y[0]) / y[1], a, lambda, c2, c3, c4)
      const rr = 1 / y[0]
      return { lambda, eta, theta: y[2], phi: y[4], pr: -y[1] * rr * rr / (rr * rr - 2 * rr + a * a), ptheta: y[3] }
    }
  }
  return null
}

// kerrRates with the far clock's time as a sixth number: dt / dgamma = (r^2 + a^2)(r^2 + a^2 - a lambda) / Delta +
// a (lambda - a sin^2 theta), the photon's energy 1 (M = 1)
function kerrTimeRates (y, a, lambda, c2, c3, c4, out) {
  kerrRates(y, a, lambda, c2, c3, c4, out)
  const r = 1 / y[0]
  const sin = Math.sin(y[2])
  const spread = r * r + a * a
  out[5] = spread * (spread - a * lambda) / (r * r - 2 * r + a * a) + a * (lambda - a * sin * sin)
}

const t1 = new Float64Array(6)
const t2 = new Float64Array(6)
const t3 = new Float64Array(6)
const t4 = new Float64Array(6)
const timeTrial = new Float64Array(6)
function stepKerrTime (y, h, a, lambda, c2, c3, c4) {
  kerrTimeRates(y, a, lambda, c2, c3, c4, t1)
  for (let j = 0; j < 6; j++) timeTrial[j] = y[j] + 0.5 * h * t1[j]
  kerrTimeRates(timeTrial, a, lambda, c2, c3, c4, t2)
  for (let j = 0; j < 6; j++) timeTrial[j] = y[j] + 0.5 * h * t2[j]
  kerrTimeRates(timeTrial, a, lambda, c2, c3, c4, t3)
  for (let j = 0; j < 6; j++) timeTrial[j] = y[j] + h * t3[j]
  kerrTimeRates(timeTrial, a, lambda, c2, c3, c4, t4)
  for (let j = 0; j < 6; j++) y[j] += h * (t1[j] + 2 * t2[j] + 2 * t3[j] + t4[j]) / 6
}

/**
 * kerrReach's ray with its time: the pixel `psi`, `chi` of a camera at rest 1 / `u` M from a hole of the spin
 * `spin`, `incl` from its axis, followed back to where it crosses 1 / `reach` (on its way in, `crossing` 0, or out
 * again past its nearest point, 1). { theta, phi, time, turned }: where it crosses (phi round the axis from the
 * camera's meridian), the far clock's time the light takes from there to the camera, in M / c, and the angle its
 * place turned round the hole on the way, seen from the hole (a primary image's under pi). null where it never gets
 * there. The time a spinning hole's image takes (F45: kerrImageTime of light_time.ts)
 */
export function kerrTimeReach (psi, chi, spin, incl, u, reach, crossing = 0) {
  const a = spin
  const r = 1 / u
  const si = Math.sin(incl)
  const ci = Math.cos(incl)
  const sigma = r * r + a * a * ci * ci
  const delta = r * r - 2 * r + a * a
  const gtt = -(1 - 2 * r / sigma)
  const gtp = -2 * a * r * si * si / sigma
  const gpp = ((r * r + a * a) ** 2 - a * a * delta * si * si) * si * si / sigma
  const grr = sigma / delta
  if (gtt >= 0) return null
  const across = Math.sqrt(gpp - gtp * gtp / gtt)
  const pAlong = -Math.sin(psi) * Math.cos(chi)
  const kt = 1 / Math.sqrt(-gtt) - pAlong * gtp / (gtt * across)
  const kr = Math.cos(psi) / Math.sqrt(grr)
  const kth = Math.sin(psi) * Math.sin(chi) / Math.sqrt(sigma)
  const kphi = pAlong / across
  const energy = -(gtt * kt + gtp * kphi)
  const lambda = (gtp * kt + gpp * kphi) / energy
  const polar = sigma * kth / energy
  const radial = grr * kr / energy
  const eta = polar * polar + ci * ci * (lambda * lambda / (si * si) - a * a)
  const c2 = a * a - lambda * lambda - eta
  const c3 = 2 * (eta + (lambda - a) * (lambda - a))
  const c4 = -a * a * eta
  const y = new Float64Array([u, -delta * radial / (r * r), incl, polar, 0, 0])
  const rates = new Float64Array(6)
  const horizon = 1 / (1 + Math.sqrt(1 - a * a))
  const way = th => [Math.sin(th[0]) * Math.cos(th[1]), Math.sin(th[0]) * Math.sin(th[1]), Math.cos(th[0])]
  let before = way([incl, 0])
  let turned = 0
  let met = 0
  for (let i = 0; i < 2e6; i++) {
    kerrTimeRates(y, a, lambda, c2, c3, c4, rates)
    const h = -2e-4 / (1 + Math.abs(rates[0]) / u + Math.abs(rates[2]) + Math.abs(rates[4]))
    const was = y[0]
    stepKerrTime(y, h, a, lambda, c2, c3, c4)
    if (y[0] >= horizon || y[0] <= 0) return null
    const now = way([y[2], y[4]])
    const cross = [before[1] * now[2] - before[2] * now[1], before[2] * now[0] - before[0] * now[2], before[0] * now[1] - before[1] * now[0]]
    turned += Math.atan2(Math.hypot(...cross), before[0] * now[0] + before[1] * now[1] + before[2] * now[2])
    before = now
    if ((was - reach) * (y[0] - reach) <= 0) {
      if (met++ < crossing) continue
      // Onto the radius by Newton's steps along u' (the crossing is no turning point)
      for (let k = 0; k < 3; k++) stepKerrTime(y, (reach - y[0]) / y[1], a, lambda, c2, c3, c4)
      return { theta: y[2], phi: y[4], time: -y[5], turned }
    }
  }
  return null
}

/**
 * Light through a medium whose index depends on the distance from one point alone: a ray of impact parameter
 * `impact` keeps rho n sin(angle to the radius) = impact, turns at `turn`, where rho n is the impact
 * parameter, and from there out to the radius `out` sweeps d(angle) = b d(rho) / (rho sqrt(m^2 - b^2)) and
 * takes dt = m^2 d(rho) / (rho sqrt(m^2 - b^2)), m = rho n. Summed by Simpson's rule over s, rho = turn + s^2,
 * which takes the turn's square root out of both.
 */
export function mediumLeg (index, impact, turn, out, steps = 20000) {
  const slowness = rho => rho * index(rho)
  const top = Math.sqrt(out - turn)
  const h = top / steps
  let sweep = 0
  let time = 0
  for (let k = 0; k <= steps; k++) {
    const s = k * h
    const rho = turn + s * s
    const m = slowness(rho)
    // sqrt(m^2 - b^2) / s stays finite as s goes to 0: its limit there
    const root = s < 1e-9
      ? Math.sqrt((slowness(turn + 1e-7) ** 2 - impact * impact) / 1e-7)
      : Math.sqrt(Math.max(m * m - impact * impact, 0)) / s
    const weight = k === 0 || k === steps ? 1 : k % 2 ? 4 : 2
    sweep += weight * 2 * impact / (rho * root)
    time += weight * 2 * m * m / (rho * root)
  }
  return { sweep: sweep * h / 3, time: time * h / 3 }
}

/** Where a ray of that impact parameter turns: the radius outside `sphere` at which rho n is the impact parameter. */
export function mediumTurn (index, impact, sphere) {
  let lo = sphere
  let hi = impact * 2 + sphere
  for (let k = 0; k < 200; k++) {
    const mid = 0.5 * (lo + hi)
    if (mid * index(mid) < impact) lo = mid
    else hi = mid
  }
  return 0.5 * (lo + hi)
}

/**
 * Where light sent from `from` (the radius it starts at, on the first axis) past the hole at the impact
 * parameter `impact`, turning at `turn` (mediumTurn), stands `time` after it was sent: [radius, angle swept
 * round the hole], on the way in while `time` is short of the leg from the start to the turn, and out after.
 * The radius is found by halving, each guess's leg summed by mediumLeg in `steps`.
 */
export function mediumAt (index, impact, turn, from, time, steps = 4000) {
  const inward = mediumLeg(index, impact, turn, from, steps)
  const left = time <= inward.time ? inward.time - time : time - inward.time
  let lo = turn
  let hi = time <= inward.time ? from : turn + left * 2 + 1
  // A leg too short to sum (within a rounding of the turn, where rho n - b is lost) is none
  const legOf = radius => {
    const leg = mediumLeg(index, impact, turn, radius, steps)
    return Number.isFinite(leg.time) && Number.isFinite(leg.sweep) ? leg : { sweep: 0, time: 0 }
  }
  for (let k = 0; k < 60; k++) {
    const mid = 0.5 * (lo + hi)
    if (legOf(mid).time < left) lo = mid
    else hi = mid
  }
  const radius = 0.5 * (lo + hi)
  const leg = legOf(radius)
  return [radius, time <= inward.time ? inward.sweep - leg.sweep : inward.sweep + leg.sweep]
}
