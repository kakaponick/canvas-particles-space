// Where a black hole's rays show matter near it: its primary image and its second.
//
// A point at the areal radius r from a hole that does not spin, at the angle psi from the direction hole -> camera (0
// between the two, pi straight behind the hole), seen by a far camera. Its photon stays in the plane of camera, hole
// and point and arrives with an impact parameter b(r, psi): the point is seen b from the hole's centre on the picture,
// on its own side, in that plane. With u = r_s / r along the ray and phi the angle swept from the camera's direction,
// u'' + u = 1.5 u^2 and (u')^2 = 1 / b^2 - u^2 + u^3, from u = 0; the primary image is the ray through u = r_s / r at
// phi = psi, with no turn round the hole. A ray with b below CRITICAL_IMPACT (the shadow's edge) ends in the horizon
// and shows what stands in front of and beside the hole inside the shadow's disc; one above it has a nearest point and
// shows what lies behind.
//
// Straight light would show the point at b0 = r sin(psi), and the lens adds delta = b - b0 >= 0. Far from the hole
// delta goes over into the weak field's closed form
//   delta = K / (2 (b0 + sqrt(b0^2 + K))),  K = 2 r r_s (1 - cos psi)^2,
// the thin lens b = (b0 + sqrt(b0^2 + 8 r_s d)) / 2 straight behind the hole (d the depth behind it), half a
// Schwarzschild radius beside it (psi = pi / 2), nothing in front. The table holds the exact delta as a multiple of
// that form: 1 far away and in front, 1.58 at most, at the horizon behind the hole. Its axes are sqrt(r_s / r) from 0
// (infinitely far) to 1 (the horizon) and psi from 0 to pi, with no far edge and no unit, so one table serves every
// hole, each in its own Schwarzschild radius. The step and the line shaders read it (imageShift in BEHIND_GLSL,
// behind_glsl.ts) and move a stroke's end along the line on the picture from the hole's centre through its straight
// projection. For a camera at a distance D of its own: past the camera a ray sweeps on round the hole until it leaves
// (cameraLeg), so its b is the far camera's of that sweep and the image's together, which a secant solves. A neutron
// star's face is drawn by the same table (neutronSeen, composite_bodies.ts): on a sphere of one radius the pixel b from
// its middle shows the place psi round it where b(R, psi) is b, out to the rim's ray (surfaceDepth, surfaceEdge).
//
// The second image's ray reaches the point the other way round the hole, sweeping 2 pi - psi: it stands on the far side
// of the hole's centre, b2 = b(r, 2 pi - psi) from it, outside the shadow's edge for a point from 1.61 r_s out (nearer,
// a ray just inside the edge passes the point as it winds down onto the photon sphere). In the weak field it is the
// thin lens's other root, b2 = (sqrt(b0^2 + K) - b0) / 2, nothing in front of the hole, where the exact b2 is a ray
// that winds a whole turn round the photon sphere. So the table's second block holds b2 over sqrt(b2w^2 + b_c^2) (b2w
// that weak root, b_c the shadow's edge): near 1 everywhere, the weak field's own ratio far behind the hole and b2 /
// b_c in front of it.
//
// An image carries the light its area holds, and its stretch along the line from the hole's centre is db / db0 at the
// point. b is a function of the point's distance and of its ray's sweep, so the stretch is b's two slopes times how a
// step of the point moves those two. The slopes are the ray's own (rayImpactSlopes). Beside each multiple the table
// holds its slopes along the row and down the rows (rayMultiple), the ray's less the closed form's; the card puts them
// together with the closed form's own (sweptSlopes in BEHIND_GLSL) and with the slope of the camera's leg
// (cameraLegSlope). A second solve a step away would give the stretch between the two places instead, 0.22 of a point's
// light off close to a hole.
//
// Checked against rays integrated directly (RK4 on u'' + u = 1.5 u^2): b to 0.03% at sixteen points from 1.05 to 50
// r_s, the table read as the card reads it to 0.05% of b over 20 000 points; straight behind and far, b / sqrt(2 r_s r)
// is 1.053, 1.017, 1.005 at 100, 1000, 10 000 r_s; beside the hole delta is 0.488, 0.499, 0.500 r_s at 10, 100, 1000
// r_s; in front (psi 5 degrees) 0.00008 r_s; b2 the same way. The card's slopes are within 0.0007 of their size of the
// ray's own from inside the photon sphere to 5 000 r_s (the mirror sweptSlopes); each image's light is within 0.0009 of
// the point's own light of the stretch of rays followed directly either side of the point, at 94 images from 1.8 r_s to
// 10 000 (scripts/laws/rays.mjs).
//
// Lengths here are in Schwarzschild radii.
import { GAUSS_4_UNIT_AT as GAUSS_AT, GAUSS_4_UNIT_WEIGHT as GAUSS_WEIGHT, carlsonRF } from './quadrature'
import { CRITICAL_IMPACT, PHOTON_SPHERE } from './units'

// As many as the page's start can sum (rayImageTable); between them the multiple is smooth enough to read to a
// thousandth
export const RAY_IMAGE_SIDE = 64
// The table's rows: a block of RAY_IMAGE_SIDE for the primary image, then one for the second
export const RAY_IMAGE_ROWS = 2 * RAY_IMAGE_SIDE
// Numbers a point of the table: an image's multiple and its two slopes
export const RAY_IMAGE_CHANNELS = 3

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
 * b of the image of a point at 1 / `u` Schwarzschild radii whose ray sweeps `psi` round the hole from the camera's
 * direction, for a far camera: `psi` from 0 to pi its primary image, 2 pi less the point's angle its second.
 */
export function rayImpact (u: number, psi: number) {
  if (psi <= 0) return 0
  return mostThrough(u) * Math.sin(rayLeave(u, psi))
}

/**
 * rayImpact for a camera at 1 / `camera` Schwarzschild radii, `psi` counted from the way to it: the ray sweeps on past
 * the camera before it leaves for ever, so the b the shaders solve by imageImpact (behind_glsl.ts) off this module's
 * table, here off the ray itself
 */
export function cameraImpact (u: number, psi: number, camera: number) {
  if (psi <= 0) return 0
  return mostThrough(u) * Math.sin(rayLeave(u, psi, camera))
}

// The most a ray through a point at 1 / u has of impact parameter: the ray whose nearest point it is
function mostThrough (u: number) {
  return 1 / (u * Math.sqrt(Math.max(1 - u, 1e-12)))
}

// The largest leaving angle (rayLeave's) that reaches a point at 1 / u: the photon sphere's ray, which winds without
// end
function leaveEnd (u: number) {
  const edge = Math.asin(Math.min(CRITICAL_IMPACT / mostThrough(u), 1))
  return u < 1 / PHOTON_SPHERE ? Math.PI - edge : edge
}

// Radians the ray that leaves a point at 1 / u at the angle `leave` (rayLeave's) has swept there
function sweptLeaving (u: number, leave: number) {
  return raySweep(u, mostThrough(u) * Math.sin(leave), leave > 0.5 * Math.PI)
}

// The angle at which the ray that has swept `psi` round the hole to a point at 1 / u leaves it, from the
// radius, on its way to the camera: its impact parameter is mostThrough(u) times that angle's sine. The sweep is
// counted from a camera at 1 / `camera`, infinitely far at 0
function rayLeave (u: number, psi: number, camera = 0) {
  // The leaving angle orders the rays: 0 the one aimed at the hole's centre, a quarter turn the one whose nearest point
  // this is (b = mostThrough), past that those on their way out again, down to the photon sphere's own, which winds
  // without end; a point inside the photon sphere is reached only by rays that fall. The swept angle grows all the way,
  // so the ray of `psi` is bracketed by one that misses it on each side (Illinois' false position)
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
    const b = most * Math.sin(leave)
    const miss = raySweep(u, b, leave > 0.5 * Math.PI) - (camera > 0 ? raySweep(camera, b, false) : 0) - psi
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

// The steps of rayImpactSlopes: SLOPE_STEP, radians of the leaving angle and a share of 1 / r, cut to SLOPE_ROOM of how
// far the angle stands from its ends and 1 / r from the photon sphere and the horizon, where the rays through a point
// change kind
const SLOPE_STEP = 1e-6
const SLOPE_ROOM = 1e-3

/**
 * rayImpact's slopes at 1 / `u` and the sweep `psi`, into `out`: by u, the sweep held (0), by the sweep, u held (1),
 * and b itself (2). Rays through a point are counted by the leaving angle (rayLeave), in which the sweep is smooth
 * through the ray whose nearest point it is, where b turns; the sweep's slopes by that angle and by u are taken either
 * side of the ray.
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
 * The weak field's delta over the straight projection of a point at 1 / `u`, `psi` round the hole: the thin lens's K /
 * (2 (b0 + sqrt(b0^2 + K))). Also where the weak field shows the second image, across the hole's centre: the thin
 * lens's two images stand b0 apart. GLSL twin: weakAdds (behind_glsl.ts), held by the mirror row of that name.
 */
export function weakDelta (u: number, psi: number) {
  const straight = Math.sin(psi) / u
  const turn = 1 - Math.cos(psi)
  const lens = 2 * turn * turn / u
  return lens / (2 * (straight + Math.sqrt(straight * straight + lens)))
}

/**
 * The second image's b2, the ray sweeping 2 pi - `psi`, over the closed form the table holds it against, sqrt(b2w^2 +
 * b_c^2), b2w the weak field's (weakDelta). Infinitely far (`u` 0) b2 is the ray from infinity to infinity bent by pi -
 * psi, found by halving its sweep, and b2w the thin lens's limit (1 - cos psi)^2 / (2 sin psi); straight behind there
 * both grow without end and the ratio is 1.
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
 * r_s / R of a star whose rim is seen `seen` shadow radii from its middle. The rim is the grazing ray, seen R / sqrt(1
 * - r_s / R) from the centre, and the shadow's radius is the photon sphere's such ray, so the depth is the root of a
 * cubic: 2 / 3 at 1 (a surface on the photon sphere), 1 / 3 at sqrt(2) (R = 3 r_s). A rim inside the shadow's is taken
 * at the shadow's.
 */
export function surfaceDepth (seen: number) {
  const x = 1 / Math.max(seen, 1)
  return x / (3 * Math.cos(Math.acos(-x) / 3))
}

/**
 * Radians round a star from the camera's direction that its surface is seen, for a surface `u` = r_s / R deep
 * (surfaceDepth): where the grazing ray, the rim's, leaves it. A quarter turn for a ball that bends no light (0), a
 * third of a turn at R = 3 r_s, the whole star (a half turn) from R = 1.76 r_s in. Nearer the photon sphere the rays
 * wind round the star and show it again: held at the half turn the table ends at.
 */
export function surfaceEdge (u: number) {
  if (!(u > 0)) return 0.5 * Math.PI
  if (u >= 2 / 3) return Math.PI
  return Math.min(raySweep(u, 1 / (u * Math.sqrt(1 - u)), false), Math.PI)
}

const slopes = new Float64Array(3)

/**
 * A number of the table with its two slopes, into `out`, for a point at 1 / `u`, `psi` round the hole: (0) the primary
 * image's multiple of what the weak field adds, or with `other` the second image's of its own closed form; (1) its
 * slope by psi / pi, along a row; (2) by sqrt(u), down the rows. The slopes are the image ray's own (rayImpactSlopes)
 * less the closed form's, so the card has an image's stretch at the point itself (imageShift in BEHIND_GLSL): the slope
 * between two of the table's points is another number, constant from one to the next.
 */
export function rayMultiple (u: number, psi: number, other: boolean, out: Float64Array) {
  rayImpactSlopes(u, other ? 2 * Math.PI - psi : psi, slopes)
  const sine = Math.sin(psi)
  const cosine = Math.cos(psi)
  const straight = sine / u
  const turn = 1 - cosine
  const lens = 2 * turn * turn / u
  const root = Math.sqrt(straight * straight + lens)
  // weakDelta and its slopes by psi and by u; straight in front it adds nothing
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

// Where the slopes are taken at the table's edges, a hair inside, the rays through a point having no angle to be
// counted by there: 10^6 r_s for the row infinitely far, 1.0001 r_s for the horizon's, and, for the primary image, a
// hundredth of a radian round for the column straight in front, where the weak field adds nothing to divide by
const SLOPE_FAR = 1e-6
const SLOPE_DEEP = 1 - 1e-4
const SLOPE_FRONT = 0.01

let made: Float32Array | null = null

/**
 * The table the card reads: the primary image's block, then the second's (RAY_IMAGE_ROWS rows in all), each
 * RAY_IMAGE_SIDE rows of sqrt(r_s / r) from 0 to 1 by RAY_IMAGE_SIDE points of psi from 0 to pi, three numbers a point
 * (RAY_IMAGE_CHANNELS): the multiple (what the lens adds to the straight projection over the weak field's closed form,
 * or the second image's b over its own, secondRatio) and its slopes along the row and down the rows (rayMultiple).
 * Worked out once, at the first ask: the slopes are a third again of the sums the multiples alone took (66 ms against
 * 49 in Node, cold, medians of seven in turn), four sweeps more an image.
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
