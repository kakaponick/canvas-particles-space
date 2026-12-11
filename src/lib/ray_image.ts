// Where a black hole's rays show matter that stands near it: its primary image and its second.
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
// line shaders read it (imageShift in BEHIND_GLSL of behind_glsl.ts) and move a stroke's end along the line
// on the picture from the hole's centre through its straight projection; a camera at a distance D of its
// own is allowed for there: past the camera a ray sweeps on round the hole until it leaves (cameraLeg), so
// its b is the far camera's of that sweep and the image's together, which a secant solves. A neutron star's
// face is drawn by the same table (neutronSeen in composite_bodies.ts): the surface is a sphere of one
// radius, so the pixel b from its middle shows the place psi round it where b(R, psi) is b, out to the rim's
// ray (surfaceDepth, surfaceEdge below).
//
// The second image is the ray that reaches the point the other way round the hole, sweeping 2 pi - psi: it
// stands on the far side of the hole's centre on the picture, b2 = b(r, 2 pi - psi) from it, outside the
// shadow's edge for a point from 1.61 r_s out (nearer, a ray just inside the edge passes the point as it winds
// down onto the photon sphere).
// In the weak field it is the thin lens's other root, b2 = (sqrt(b0^2 + K) - b0) / 2, which is nothing in
// front of the hole, where the exact b2 is a ray that winds a whole turn round the photon sphere. So the
// table's second block holds b2 over sqrt(b2w^2 + b_c^2) (b2w that weak root, b_c the shadow's edge): near 1
// everywhere, the weak field's own ratio far behind the hole and b2 / b_c in front of it.
//
// An image carries the light its area holds, and its stretch along the line from the hole's centre is how
// b moves as the point does: db / db0 at the point itself. b is a function of the point's distance and of its
// ray's sweep, so the stretch is b's two slopes times how a step of the point moves those two. The slopes are
// the ray's own (rayImpactSlopes): the rays through a point are counted by the angle each leaves it at, in
// which the sweep is smooth through the ray whose nearest point it is, where b turns. The table holds beside
// each multiple its slopes along the row and down the rows (rayMultiple), the ray's less the closed form's,
// and the card puts them together with the closed form's own (sweptSlopes in BEHIND_GLSL) and with the
// slope of the camera's leg (cameraLegSlope): the stretch at the point, with no second solve a step away,
// whose answer was the stretch between the two places and 0.22 of a point's light off close to a hole.
//
// Checked against rays integrated directly (RK4 on u'' + u = 1.5 u^2): b to 0.03% at sixteen points from
// 1.05 to 50 r_s, the table read as the card reads it to 0.05% of b over 20 000 points; straight behind and
// far, b / sqrt(2 r_s r) is 1.053, 1.017, 1.005 at 100, 1000, 10 000 r_s; beside the hole delta is 0.488,
// 0.499, 0.500 r_s at 10, 100, 1000 r_s; in front (psi 5 degrees) 0.00008 r_s. The second image's b2 the
// same way. The slopes the card reads, against the ray's own: within 0.0007 of their size from inside the
// photon sphere to 5 000 r_s (the mirror sweptSlopes); each image's light, against the stretch of rays
// followed directly either side of the point: within 0.0009 of the point's own light at 94 images from
// 1.8 r_s to 10 000 (scripts/laws/rays.mjs).
//
// Lengths here are in Schwarzschild radii.
import { carlsonRF } from './lens_trace'
import { CRITICAL_IMPACT, PHOTON_SPHERE } from './units'

// The table's points a side: what the page's start holds (its sums, rayImageTable); between them the multiple
// is smooth enough to be read to a thousandth
export const RAY_IMAGE_SIDE = 64
// The table's rows: a block of RAY_IMAGE_SIDE for the primary image, then one for the second
export const RAY_IMAGE_ROWS = 2 * RAY_IMAGE_SIDE
// Numbers a point of the table: an image's multiple and its two slopes
export const RAY_IMAGE_CHANNELS = 3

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
 * The impact parameter of the image of a point at 1 / `u` Schwarzschild radii from the hole whose ray sweeps
 * `psi` round it from the direction of the camera, for a camera far away: 0 to pi its primary image, and
 * 2 pi less the point's angle its second, the ray that goes the other way round the hole.
 */
export function rayImpact (u: number, psi: number) {
  if (psi <= 0) return 0
  return mostThrough(u) * Math.sin(rayLeave(u, psi))
}

// The most a ray through a point at 1 / u has of impact parameter: the ray whose nearest point it is
function mostThrough (u: number) {
  return 1 / (u * Math.sqrt(Math.max(1 - u, 1e-12)))
}

// The angle past which no ray through a point at 1 / u reaches it (rayLeave's): the photon sphere's own ray,
// which winds without end
function leaveEnd (u: number) {
  const edge = Math.asin(Math.min(CRITICAL_IMPACT / mostThrough(u), 1))
  return u < 1 / PHOTON_SPHERE ? Math.PI - edge : edge
}

// Radians the ray that leaves a point at 1 / u at the angle `leave` (rayLeave's) has swept there
function sweptLeaving (u: number, leave: number) {
  return raySweep(u, mostThrough(u) * Math.sin(leave), leave > 0.5 * Math.PI)
}

// The angle at which the ray that has swept `psi` round the hole to a point at 1 / u leaves it, from the
// radius, on its way to the camera: its impact parameter is mostThrough(u) times that angle's sine
function rayLeave (u: number, psi: number) {
  // The rays that pass the point, by the angle each leaves it at from the radius on its way to the camera: 0
  // is the one aimed at the hole's centre, a quarter turn the one whose nearest point it is (its impact
  // parameter 1 / (u sqrt(1 - u)), the most a ray through the point has), and past that the rays that reach
  // it on their way out again, down to the photon sphere's own, which winds without end. A point inside
  // the photon sphere is reached only by rays that fall. The angle a ray has swept there grows all the way,
  // so the one that has swept psi is found between two that miss it on either side (Illinois' false
  // position)
  const most = mostThrough(u)
  let low = 0
  let high = leaveEnd(u)
  let missLow = -psi
  // The winding ray's sweep has no end: any miss above a whole turn stands in for it
  let missHigh = 8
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
  return leave
}

// The steps the slopes of an image's ray are taken by (rayImpactSlopes): shares of the angle a ray leaves the
// point at and of 1 / r, and of how far that angle stands from its ends and 1 / r from the photon sphere and
// the horizon, where the rays through a point change kind
const SLOPE_STEP = 1e-6
const SLOPE_ROOM = 1e-3

/**
 * The slopes of rayImpact at 1 / `u` and the sweep `psi`, into `out`: by u, the sweep held (0), by the sweep,
 * u held (1), and the impact parameter itself (2). The rays through a point are counted by the angle each
 * leaves it at (rayLeave), in which the sweep is smooth through the ray whose nearest point it is, where the
 * impact parameter turns; the sweep's slopes by that angle and by u are taken either side of the ray.
 */
export function rayImpactSlopes (u: number, psi: number, out: Float64Array) {
  const leave = rayLeave(u, psi)
  const most = mostThrough(u)
  const room = Math.min(leave, leaveEnd(u) - leave)
  const turn = Math.min(SLOPE_STEP, SLOPE_ROOM * room)
  const byLeave = (sweptLeaving(u, leave + turn) - sweptLeaving(u, leave - turn)) / (2 * turn)
  // The angle's end moves with u by no more than 2.6 a unit of u
  const depth = Math.min(SLOPE_STEP * u, 0.1 * SLOPE_ROOM * room, SLOPE_ROOM * Math.abs(u - 1 / PHOTON_SPHERE), SLOPE_ROOM * (1 - u))
  const byDepth = (sweptLeaving(u + depth, leave) - sweptLeaving(u - depth, leave)) / (2 * depth)
  const bySweep = most * Math.cos(leave) / byLeave
  out[0] = -most * (2 - 3 * u) / (2 * u * (1 - u)) * Math.sin(leave) - bySweep * byDepth
  out[1] = bySweep
  out[2] = most * Math.sin(leave)
}

/**
 * What the weak field adds to the straight projection of a point at 1 / `u`, `psi` round the hole, the thin
 * lens's K / (2 (b0 + sqrt(b0^2 + K))). It is also where the weak field shows the point's second image, on
 * the far side of the hole's centre: the thin lens's two images stand b0 apart.
 */
export function weakDelta (u: number, psi: number) {
  const straight = Math.sin(psi) / u
  const turn = 1 - Math.cos(psi)
  const lens = 2 * turn * turn / u
  return lens / (2 * (straight + Math.sqrt(straight * straight + lens)))
}

/**
 * The second image's b over the closed form the table holds it against, sqrt(b2w^2 + b_c^2), b2w the weak
 * field's (weakDelta): b2 is the ray that sweeps 2 pi - `psi` round the hole. Infinitely far (`u` 0) b2 is
 * the ray from infinity to infinity bent by pi - psi, found by halving its sweep, and b2w the thin lens's
 * limit (1 - cos psi)^2 / (2 sin psi); straight behind the hole there both grow without end and the ratio
 * is 1.
 */
export function secondRatio (u: number, psi: number) {
  // Straight in front of the hole the weak field shows no second image
  if (u > 0) {
    const weak = psi > 0 ? weakDelta(u, psi) : 0
    return rayImpact(u, 2 * Math.PI - psi) / Math.sqrt(weak * weak + CRITICAL_IMPACT * CRITICAL_IMPACT)
  }
  if (psi >= Math.PI) return 1
  const turn = 1 - Math.cos(psi)
  const weak = psi > 0 ? turn * turn / (2 * Math.sin(psi)) : 0
  // The sweep from infinity to infinity, twice the way in, falls as b grows
  let inside = CRITICAL_IMPACT
  let outside = CRITICAL_IMPACT + 4 + 4 * weak
  for (let i = 0; i < 64; i++) {
    const b = 0.5 * (inside + outside)
    if (raySweep(0, b, true) > 2 * Math.PI - psi) inside = b
    else outside = b
  }
  return 0.5 * (inside + outside) / Math.sqrt(weak * weak + CRITICAL_IMPACT * CRITICAL_IMPACT)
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

const slopes = new Float64Array(3)

/**
 * A number of the table with its two slopes, into `out`, for a point at 1 / `u`, `psi` round the hole: the
 * primary image's multiple of the weak field's adding, or with `other` the second image's of its own closed
 * form (0); its slope by psi / pi, along a row of the table (1); its slope by sqrt(u), down the rows (2).
 * They are the slopes of the image's own ray (rayImpactSlopes) less the closed form's, so the card has an
 * image's stretch at the point itself (imageShift in BEHIND_GLSL): the slope of the table's numbers between
 * two of its points is another number, the same all the way from one to the next.
 */
export function rayMultiple (u: number, psi: number, other: boolean, out: Float64Array) {
  rayImpactSlopes(u, other ? 2 * Math.PI - psi : psi, slopes)
  const sine = Math.sin(psi)
  const cosine = Math.cos(psi)
  const straight = sine / u
  const turn = 1 - cosine
  const lens = 2 * turn * turn / u
  const root = Math.sqrt(straight * straight + lens)
  // The weak field's adding (weakDelta) and its slopes by psi and by u; straight in front it adds nothing
  const weak = root > 0 ? lens / (2 * (straight + root)) : 0
  const weakByPsi = root > 0 ? (turn * sine - cosine * weak) / (u * root) : 0
  const weakByU = root > 0 ? (2 * sine * weak - turn * turn) / (2 * root * u * u) : 0
  if (other) {
    // The ray the other way round sweeps 2 pi - psi: its slope by psi is the sweep's turned round
    const both = Math.sqrt(weak * weak + CRITICAL_IMPACT * CRITICAL_IMPACT)
    out[0] = slopes[2] / both
    out[1] = Math.PI * (-slopes[1] - out[0] * weak * weakByPsi / both) / both
    out[2] = 2 * Math.sqrt(u) * (slopes[0] - out[0] * weak * weakByU / both) / both
    return
  }
  out[0] = (slopes[2] - straight) / weak
  out[1] = Math.PI * (slopes[1] - cosine / u - out[0] * weakByPsi) / weak
  out[2] = 2 * Math.sqrt(u) * (slopes[0] + sine / (u * u) - out[0] * weakByU) / weak
}

// Where the slopes are taken for a point of the table's edge, a hair inside it: 10^6 r_s for the row
// infinitely far, 1.0001 r_s for the horizon's, where the rays through a point have no angle to be counted
// by, and for the primary image a hundredth of a radian round for the column straight in front, where the
// weak field adds nothing to divide by
const SLOPE_FAR = 1e-6
const SLOPE_DEEP = 1 - 1e-4
const SLOPE_FRONT = 0.01

let made: Float32Array | null = null

/**
 * The table the card reads, two blocks of RAY_IMAGE_SIDE rows of sqrt(r_s / r) from 0 to 1, each
 * RAY_IMAGE_SIDE points of psi from 0 to pi, the primary image's block and then the second's
 * (RAY_IMAGE_ROWS rows in all), three numbers a point (RAY_IMAGE_CHANNELS): what the lens adds to a point's
 * straight projection as a multiple of the weak field's closed form, or the second image's b as a multiple
 * of its own (secondRatio), and that multiple's slopes along the row and down the rows (rayMultiple). Worked
 * out once, the first time it is asked for: the slopes are a third again of the sums the multiples took
 * alone (66 ms against 49 in Node, cold, medians of seven in turn), four sweeps more an image.
 */
export function rayImageTable () {
  if (made) return made
  const side = RAY_IMAGE_SIDE
  const block = side * side * RAY_IMAGE_CHANNELS
  const table = new Float32Array(2 * block)
  const numbers = new Float64Array(3)
  for (let row = 0; row < side; row++) {
    const root = row / (side - 1)
    const u = root * root
    const depth = Math.min(Math.max(u, SLOPE_FAR), SLOPE_DEEP)
    for (let column = 0; column < side; column++) {
      const psi = Math.PI * column / (side - 1)
      const at = (row * side + column) * RAY_IMAGE_CHANNELS
      rayMultiple(depth, Math.max(psi, SLOPE_FRONT), false, numbers)
      // Infinitely far, and straight in front, the weak field is the whole of it
      let multiple = 1
      if (row > 0 && column > 0) multiple = depth === u ? numbers[0] : (rayImpact(u, psi) - Math.sin(psi) / u) / weakDelta(u, psi)
      table[at] = multiple
      table[at + 1] = numbers[1]
      table[at + 2] = numbers[2]
      rayMultiple(depth, psi, true, numbers)
      table[block + at] = depth === u ? numbers[0] : secondRatio(u, psi)
      table[block + at + 1] = numbers[1]
      table[block + at + 2] = numbers[2]
    }
  }
  made = table
  return table
}
