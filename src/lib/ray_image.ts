// Where a black hole's rays show matter that stands near it: its primary image.
//
// A point at the areal radius r from a hole that does not spin, at the angle psi from the direction hole ->
// camera (0 between the hole and the camera, pi straight behind the hole), seen by a camera far away. The
// photon that reaches the camera stays in the plane of the camera, the hole and the point and arrives with an
// impact parameter b(r, psi): the point is seen b from the hole's centre on the picture, on its own side, in
// that plane. With u = r_s / r along the ray and phi the angle swept from the camera's direction the ray
// obeys u'' + u = 1.5 u^2, (u')^2 = 1 / b^2 - u^2 + u^3, from u = 0; the primary image is the ray that passes
// through u = r_s / r at phi = psi, with no turn round the hole. A ray with b below the photon sphere's
// (CRITICAL_IMPACT, the shadow's edge) ends in the horizon and shows what stands in front of and beside the
// hole inside the shadow's disc; one above it has a nearest point and shows what lies behind.
//
// Straight light would show the point at b0 = r sin(psi), and the lens adds delta = b - b0 >= 0. Far from the
// hole delta goes over into the weak field's closed form,
//   delta = K / (2 (b0 + sqrt(b0^2 + K))),  K = 2 r r_s (1 - cos psi)^2,
// which is the thin lens b = (b0 + sqrt(b0^2 + 8 r_s d)) / 2 straight behind the hole (d the depth behind
// it), half a Schwarzschild radius beside it (psi = pi / 2) and nothing in front of it. So the table holds
// the exact delta as a multiple of that form: 1 far away and in front, 1.58 at most, at the horizon behind
// the hole, over sqrt(r_s / r) from 0 (infinitely far) to 1 (the horizon) and psi from 0 to pi. It has
// no far edge, and no unit: one table for every hole, each in its own Schwarzschild radius. The step and the
// line shaders read it (rayShift in BEHIND_GLSL of behind_glsl.ts) and move a stroke's end outward by
// delta along the line on the picture from the hole's centre through its straight projection; a camera at
// a distance of its own is allowed for there, by reading the table a second time. A neutron star's face is
// drawn by the same table (neutronSeen in composite_bodies.ts): the surface is a sphere of one radius, so
// the pixel b from its middle shows the place psi round it where b(R, psi) is b, out to the rim's ray
// (surfaceDepth, surfaceEdge below).
//
// Checked against rays integrated directly (RK4 on u'' + u = 1.5 u^2): b to 0.03% at sixteen points from
// 1.05 to 50 r_s, the table read as the card reads it to 0.05% of b over 20 000 points; straight behind and
// far, b / sqrt(2 r_s r) is 1.053, 1.017, 1.005 at 100, 1000, 10 000 r_s; beside the hole delta is 0.488,
// 0.499, 0.500 r_s at 10, 100, 1000 r_s; in front (psi 5 degrees) 0.00008 r_s.
//
// Lengths here are in Schwarzschild radii.
import { carlsonRF } from './lens_trace'
import { CRITICAL_IMPACT, PHOTON_SPHERE } from './units'

// The table's points a side: what the page's start holds (some 15 ms of sums); between them the multiple is
// smooth enough to be read to a thousandth
export const RAY_IMAGE_SIDE = 64

// Gauss-Legendre's four points on [0, 1] and their weights
const GAUSS_AT = [0.0694318442, 0.3300094782, 0.6699905218, 0.9305681558]
const GAUSS_WEIGHT = [0.1739274226, 0.3260725774, 0.3260725774, 0.1739274226]
// The stretches a plunging ray's sweep is summed over: its integrand peaks at the photon sphere, no sharper
// than a primary image's half turn lets it
const PLUNGE_PANELS = 24

/**
 * Radians a ray with the impact parameter `b` sweeps round the hole from the camera's direction to the point
 * where it stands at 1 / `u`: on its way in, or with `past` on its way out again past its nearest point (a
 * ray above the photon sphere's impact parameter alone has one).
 */
export function raySweep (u: number, b: number, past: boolean) {
  if (b > CRITICAL_IMPACT) {
    // The roots u1 < 0 < u2 <= u3 of 1 / b^2 - u^2 + u^3, as lens_trace.ts writes them; u2 is the nearest
    // the ray comes
    const angle = 2 * Math.asin(CRITICAL_IMPACT / b)
    const sixth = Math.sin(angle / 6)
    const u1 = -4 / 3 * Math.sin(Math.PI / 3 - angle / 6) * sixth
    const u2 = 4 / 3 * Math.sin(Math.PI / 3 + angle / 6) * sixth
    const gap = 2 / Math.sqrt(3) * Math.sin(Math.PI / 3 - angle / 3)
    const spread = u2 - u1
    const whole = 2 * Math.sqrt(u2) * carlsonRF(-u1 * gap, spread * gap, (gap + u2) * spread)
    const left = Math.max(u2 - u, 0)
    const near = 2 * Math.sqrt(left) * carlsonRF((u - u1) * gap, spread * gap, (gap + left) * spread)
    return past ? whole + near : whole - near
  }
  // A ray that ends in the horizon only falls: the integral of dv / sqrt(1 / b^2 - v^2 + v^3) from 0 to u
  const level = 1 / (b * b)
  const panel = u / PLUNGE_PANELS
  let sum = 0
  for (let i = 0; i < PLUNGE_PANELS; i++) {
    for (let k = 0; k < 4; k++) {
      const v = (i + GAUSS_AT[k]) * panel
      sum += GAUSS_WEIGHT[k] / Math.sqrt(level - v * v * (1 - v))
    }
  }
  return sum * panel
}

/**
 * The impact parameter of the primary image of a point at 1 / `u` Schwarzschild radii from the hole, `psi`
 * round it from the direction of the camera (0 to pi), for a camera far away.
 */
export function rayImpact (u: number, psi: number) {
  if (psi <= 0) return 0
  // The rays that pass the point, by the angle each leaves it at from the radius on its way to the camera: 0
  // is the one aimed at the hole's centre, a quarter turn the one whose nearest point it is (its impact
  // parameter 1 / (u sqrt(1 - u)), the most a ray through the point has), and past that the rays that reach
  // it on their way out again, down to the photon sphere's own, which winds without end. A point inside
  // the photon sphere is reached only by rays that fall. The angle a ray has swept there grows all the way,
  // so the one that has swept psi is found between two that miss it on either side (Illinois' false
  // position)
  const most = 1 / (u * Math.sqrt(Math.max(1 - u, 1e-12)))
  const edge = Math.asin(Math.min(CRITICAL_IMPACT / most, 1))
  let low = 0
  let high = u < 1 / PHOTON_SPHERE ? Math.PI - edge : edge
  let missLow = -psi
  // The winding ray's sweep has no end: any miss above a half turn stands in for it
  let missHigh = 4
  let leave = 0.5 * (low + high)
  let side = 0
  for (let i = 0; i < 80 && high - low > 1e-14; i++) {
    leave = (low * missHigh - high * missLow) / (missHigh - missLow)
    const miss = raySweep(u, most * Math.sin(leave), leave > 0.5 * Math.PI) - psi
    if (Math.abs(miss) < 1e-13) break
    if (miss < 0) {
      low = leave
      missLow = miss
      if (side < 0) missHigh *= 0.5
      side = -1
    } else {
      high = leave
      missHigh = miss
      if (side > 0) missLow *= 0.5
      side = 1
    }
  }
  return most * Math.sin(leave)
}

/** What the weak field adds to the straight projection of a point at 1 / `u`, `psi` round the hole. */
export function weakDelta (u: number, psi: number) {
  const straight = Math.sin(psi) / u
  const turn = 1 - Math.cos(psi)
  const lens = 2 * turn * turn / u
  return lens / (2 * (straight + Math.sqrt(straight * straight + lens)))
}

/**
 * How deep in its own well the surface of a star lies whose rim is seen `seen` shadow radii from its middle:
 * r_s / R, the Schwarzschild radius in its radius. The rim is the ray that grazes the surface, seen
 * R / sqrt(1 - r_s / R) from the centre, and the shadow's radius is the photon sphere's such ray, so the
 * depth is the root of a cubic: 2 / 3 at 1, a surface on the photon sphere, 1 / 3 at sqrt(2), a star three
 * Schwarzschild radii across. A rim inside the shadow's is taken at the shadow's.
 */
export function surfaceDepth (seen: number) {
  const x = 1 / Math.max(seen, 1)
  return x / (3 * Math.cos(Math.acos(-x) / 3))
}

/**
 * How far round a star from the direction of the camera its surface is seen, in radians, for a surface
 * `u` deep in its well (r_s / R, surfaceDepth): where the ray that grazes it, the rim's, leaves it. A
 * quarter turn for a ball that bends no light (0), a third of a turn at three Schwarzschild radii, and the
 * whole star, a half turn, from 1.76 radii in: nearer the photon sphere the rays wind round the star and
 * show it again, which is held at the half turn the table ends at.
 */
export function surfaceEdge (u: number) {
  if (!(u > 0)) return 0.5 * Math.PI
  if (u >= 2 / 3) return Math.PI
  return Math.min(raySweep(u, 1 / (u * Math.sqrt(1 - u)), false), Math.PI)
}

let made: Float32Array | null = null

/**
 * The table the card reads: RAY_IMAGE_SIDE rows of sqrt(r_s / r) from 0 to 1, each RAY_IMAGE_SIDE points of
 * psi from 0 to pi, holding what the lens adds to a point's straight projection as a multiple of the weak
 * field's closed form. Worked out once, the first time it is asked for (about 15 ms of sums).
 */
export function rayImageTable () {
  if (made) return made
  const side = RAY_IMAGE_SIDE
  const table = new Float32Array(side * side)
  for (let row = 0; row < side; row++) {
    const root = row / (side - 1)
    const u = root * root
    for (let column = 0; column < side; column++) {
      const psi = Math.PI * column / (side - 1)
      // Infinitely far, and straight in front, the weak field is the whole of it
      let multiple = 1
      if (row > 0 && column > 0) multiple = (rayImpact(u, psi) - Math.sin(psi) / u) / weakDelta(u, psi)
      table[row * side + column] = multiple
    }
  }
  made = table
  return table
}
