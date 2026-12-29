// A film's solid body round the main hole (the shape "body"): a regular solid, its faces cut into small triangles, that
// falls into it from rest, drawn lit and in depth over the frame as the camera would see it.
// - Fall: each point on its own radial line, the Schwarzschild geodesic from rest at its own radius. Nearer points run
//   ahead, so the solid lengthens toward the hole and narrows across: the tide, from the fall alone.
// - Time (pace, r_s / c a second): a point is seen where it was when the light now reaching the camera left it, by the
//   camera's own clock (its Schwarzschild time plus the light's way out). So the body never seems to cross the horizon:
//   it freezes and flattens onto it.
// - Bending (lens, 1 the real thing): every point is seen along the rays round the near side of the hole (its picture,
//   pulled out round the shadow's edge) and round the far side (the second, thin picture across the hole), the orbit
//   (du/dphi)^2 = 1/b^2 - u^2 + u^3 solved exactly, as the Ray Traced lens does.
// - Shift (redshift, 1 the real thing): the climb out of the well and the Doppler of a fall away from the camera, g =
//   sqrt(1 - r_s / r) / (gamma (1 - v cos psi)), brightness g^4, the blue lost before the red.
// Lengths round the hole are in the hole's radii, on the frame the shadow's: b_c = CRITICAL_IMPACT r_s. The physics
// runs in r_s.
import type { CompositeSettings } from './particle_renderer'
import { fallPlunge } from './falling_camera'
import { carlsonRF } from './quadrature'
import { CRITICAL_IMPACT, PHOTON_SPHERE } from './units'
import { sheetAroundSeen, type GridSettings } from './space_grid'

export const BODY_SHAPES = ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron'] as const
export type BodyShape = typeof BODY_SHAPES[number]

// A body: its solid; its middle at the start (x, y as a sheet place's, z up off the hole's equator, in the hole's
// radii); reach, middle to corner; spin, degrees about its own three directions (across the fall, along it, up); pace,
// the r_s / c its fall runs through in one second of film, by the camera's clock; pieces per edge of a face's triangle;
// lens (0 straight, 1 real bending); redshift (0 none, 1 real shift)
export interface BodyGraphic {
  body: BodyShape
  middle: readonly [number, number, number]
  reach: number
  spin: readonly [number, number, number]
  pace: number
  pieces: number
  lens: number
  redshift: number
  color: string
  from: number
}

type Composite = Pick<CompositeSettings, 'cameraZoom' | 'zoomX' | 'zoomY' | 'shakeX' | 'shakeY'>

// The hole's radius, the shadow's on the frame, in r_s
export const R_S_PER_RADIUS = CRITICAL_IMPACT
const CRITICAL = CRITICAL_IMPACT

// Key light from above, left and the camera's side (x right, y away, z up, as the sheet is seen); every face's share in
// the dark, and the share it gains facing the light
const LIGHT = (() => {
  const way = [-0.45, -0.55, 0.7]
  const size = Math.hypot(...way)
  return way.map(value => value / size)
})()
const AMBIENT = 0.24
const DIFFUSE = 0.76
// Width, pixels, of the stroke in a piece's own colour past its edge, hiding the seams: half of it, a side, passes a
// pixel's half diagonal (0.71), so a shared edge's pixel is covered whole at any slope. At 0.6 the black shows through
// as a lattice
const SEAM = 1.5
// Pieces of one colour drawn as one path. A frame of a falling cube, the card waited for, took 4.5 to 9.7 ms at one, 2.0 to
// 4.3 at twelve and 2.4 to 7.2 at a path a colour, whose long outlines the canvas cuts on the main thread (RTX 3070)
const PATH_PIECES = 12
// Finer cuts than this cost frame time for no curve that shows
export const MAX_PIECES = 10

const PHI = (1 + Math.sqrt(5)) / 2
function signs (...axes: number[]): number[][] {
  let out: number[][] = [[]]
  for (const axis of axes) out = out.flatMap(head => (axis === 0 ? [0] : [axis, -axis]).map(value => [...head, value]))
  return out
}
const cycle = ([a, b, c]: number[]) => [[a, b, c], [b, c, a], [c, a, b]]
// Each solid's corners at a reach of 1
function corners (shape: BodyShape): number[][] {
  const all = shape === 'tetrahedron'
    ? [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]
    : shape === 'cube'
      ? signs(1, 1, 1)
      : shape === 'octahedron'
        ? cycle([1, 0, 0]).flatMap(axes => signs(...axes))
        : shape === 'icosahedron'
          ? cycle([0, 1, PHI]).flatMap(axes => signs(...axes))
          : [...signs(1, 1, 1), ...cycle([0, 1 / PHI, PHI]).flatMap(axes => signs(...axes))]
  return all.map(corner => { const size = Math.hypot(...corner); return corner.map(value => value / size) })
}

const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: number[]) => { const size = Math.hypot(a[0], a[1], a[2]) || 1; return a.map(value => value / size) }

// Faces of a convex solid round the origin, each a loop of corners counterclockwise seen from outside
function faces (points: number[][]): number[][] {
  const found = new Map<string, number[]>()
  const count = points.length
  for (let a = 0; a < count; a++) {
    for (let b = a + 1; b < count; b++) {
      for (let c = b + 1; c < count; c++) {
        let normal = cross(sub(points[b], points[a]), sub(points[c], points[a]))
        if (Math.hypot(...normal) < 1e-6) continue
        normal = unit(normal)
        let level = dot(normal, points[a])
        if (level < 0) { normal = normal.map(value => -value); level = -level }
        if (points.some(point => dot(normal, point) > level + 1e-6)) continue
        const on = points.map((point, index) => Math.abs(dot(normal, point) - level) < 1e-6 ? index : -1).filter(index => index >= 0)
        const key = on.join(',')
        if (found.has(key)) continue
        const middle = [0, 1, 2].map(k => on.reduce((sum, index) => sum + points[index][k], 0) / on.length)
        const first = unit(sub(points[on[0]], middle))
        const second = cross(normal, first)
        on.sort((i, j) => {
          const angle = (index: number) => { const d = sub(points[index], middle); return Math.atan2(dot(d, second), dot(d, first)) }
          return angle(i) - angle(j)
        })
        found.set(key, on)
      }
    }
  }
  return [...found.values()]
}

const turned = ([x, y, z]: number[], [a, b, c]: readonly [number, number, number]) => {
  const [ca, sa, cb, sb, cc, sc] = [a, b, c].flatMap(degrees => [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)])
  const y1 = y * ca - z * sa
  const z1 = y * sa + z * ca
  const x2 = x * cb + z1 * sb
  const z2 = -x * sb + z1 * cb
  return [x2 * cc - y1 * sc, x2 * sc + y1 * cc, z2]
}


interface Mesh {
  // Where each point starts, in the space round the hole (hole radii), three numbers a point
  rest: Float64Array
  // Each point's start radius, r_s
  from: Float64Array
  // TIMES samples a point: the camera's time it is seen at (r_s / c, from its fall's start), and ln(r - 1) then (r in
  // r_s), from rest to r = 1 + NEAREST_SEEN
  seenAt: Float64Array
  seenLog: Float64Array
  // Three points a piece, and the face of the solid it is cut from
  pieces: Uint32Array
  faceOf: Uint8Array
  // Each point now: place (hole radii), radius (r_s), g (the share of its light's frequency that reaches the camera),
  // and its two pictures on the frame as x, y, depth (depth -1: not seen)
  now: Float64Array
  radius: Float64Array
  shift: Float64Array
  seen: Float64Array
  seen2: Float64Array
  // The pieces' order of drawing and each one's depth, the share of the key light it faces and its place in that order
  // (drawBody)
  order: Uint32Array
  depth: Float64Array
  light: Float64Array
  place: Float64Array
}

// Time samples a point, and the nearest above the horizon they reach (r_s): nearer, a point is frozen against it, its
// light shifted to nothing
const TIMES = 64
const NEAREST_SEEN = 1e-4
// A piece with a corner nearer than this (r_s) is frozen, its light all but gone, and is not drawn
const FROZEN = 1 + 2 * NEAREST_SEEN

// Into `out`, the camera's time (r_s / c, from the fall's start) at which a point fallen from rest at r0 (r_s) is seen
// at each of the descending `radii`: Schwarzschild time, integrated in the fall's angle e (dt / de = 2 r0^1.5 cos^2 e E
// / (1 - 1 / (r0 cos^2 e)), smooth up to the horizon), plus the light's way out, less r0's (r* = r + ln(r - 1))
export function seenTimes (r0: number, radii: ArrayLike<number>, out: Float64Array, offset: number) {
  const energy = Math.sqrt(1 - 1 / r0)
  const scale = 2 * Math.pow(r0, 1.5) * energy
  const rate = (e: number) => {
    const c2 = Math.cos(e) * Math.cos(e)
    return scale * c2 / (1 - 1 / (r0 * c2))
  }
  const tortoise = (r: number) => r + Math.log(r - 1)
  let t = 0
  let e = 0
  for (let k = 0; k < radii.length; k++) {
    const next = Math.acos(Math.sqrt(Math.min(radii[k] / r0, 1)))
    // 8 Simpson pieces a step do: radii even in ln(r - 1) give each step a like share of the rate's growth near the
    // horizon
    const pieces = 8
    const width = (next - e) / pieces
    let sum = rate(e) + rate(next)
    for (let i = 1; i < pieces; i++) sum += (i % 2 ? 4 : 2) * rate(e + i * width)
    t += sum * width / 3
    e = next
    out[offset + k] = t - tortoise(radii[k]) + tortoise(r0)
  }
}

// The radii a point's samples are taken at, falling from r0 (r_s) to the horizon, evenly in ln(r - 1)
export function seenRadii (r0: number) {
  const first = Math.log(r0 - 1)
  const last = Math.log(NEAREST_SEEN)
  return Array.from({ length: TIMES }, (_, k) => 1 + Math.exp(first + (last - first) * k / (TIMES - 1)))
}

const meshes = new WeakMap<BodyGraphic, Mesh>()
function meshOf (body: BodyGraphic): Mesh {
  const made = meshes.get(body)
  if (made) return made
  const own = corners(body.body).map(corner => turned(corner, body.spin))
  // The body's own three directions where its middle stands: along the line out of the hole's middle, across
  // it level with the equator, and up as near as the fall allows
  const along = unit([...body.middle])
  const level = Math.hypot(along[1], along[0]) > 1e-6 ? unit([along[1], -along[0], 0]) : [1, 0, 0]
  const up = cross(level, along)
  const place = ([x, y, z]: number[]) => [0, 1, 2].map(k => body.middle[k] + (level[k] * x + along[k] * y + up[k] * z) * body.reach)
  const points: number[][] = []
  const pieces: number[] = []
  const faceOf: number[] = []
  const cut = Math.max(1, Math.min(MAX_PIECES, Math.round(body.pieces)))
  // The number of the point at a place: one that triangles or faces share is one point, its two rays found once
  const numbers = new Map<string, number>()
  const pointAt = (at: number[]) => {
    const key = at.map(value => Math.round(value * 1e9)).join()
    const made = numbers.get(key)
    if (made !== undefined) return made
    numbers.set(key, points.length)
    return points.push(at) - 1
  }
  for (const [face, loop] of faces(own).entries()) {
    const middle = [0, 1, 2].map(k => loop.reduce((sum, index) => sum + own[index][k], 0) / loop.length)
    for (let side = 0; side < loop.length; side++) {
      const a = middle
      const b = own[loop[side]]
      const c = own[loop[(side + 1) % loop.length]]
      const row: number[] = []
      const index = (i: number, j: number) => row[(i * (2 * cut + 3 - i)) / 2 + j]
      for (let i = 0; i <= cut; i++) {
        for (let j = 0; j <= cut - i; j++) {
          const u = i / cut
          const v = j / cut
          row.push(pointAt(place([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v))))
        }
      }
      for (let i = 0; i < cut; i++) {
        for (let j = 0; j < cut - i; j++) {
          pieces.push(index(i, j), index(i + 1, j), index(i, j + 1))
          if (j < cut - i - 1) pieces.push(index(i + 1, j), index(i + 1, j + 1), index(i, j + 1))
        }
      }
    }
    while (faceOf.length < pieces.length / 3) faceOf.push(face)
  }
  const count = points.length
  const rest = new Float64Array(points.flat())
  const from = new Float64Array(count)
  const seenAt = new Float64Array(count * TIMES)
  const seenLog = new Float64Array(count * TIMES)
  for (let point = 0; point < count; point++) {
    from[point] = Math.max(Math.hypot(rest[3 * point], rest[3 * point + 1], rest[3 * point + 2]) * R_S_PER_RADIUS, 1 + 2 * NEAREST_SEEN)
    const radii = seenRadii(from[point])
    seenTimes(from[point], radii, seenAt, point * TIMES)
    for (let k = 0; k < TIMES; k++) seenLog[point * TIMES + k] = Math.log(radii[k] - 1)
  }
  const triangles = pieces.length / 3
  const mesh: Mesh = {
    rest,
    from,
    seenAt,
    seenLog,
    pieces: new Uint32Array(pieces),
    faceOf: new Uint8Array(faceOf),
    now: new Float64Array(3 * count),
    radius: new Float64Array(count),
    shift: new Float64Array(count),
    seen: new Float64Array(3 * count),
    seen2: new Float64Array(3 * count),
    order: new Uint32Array(triangles),
    depth: new Float64Array(triangles),
    light: new Float64Array(triangles),
    place: new Float64Array(triangles)
  }
  meshes.set(body, mesh)
  return mesh
}

// Radius (r_s) a mesh point is seen at, `time` (camera's, r_s / c) into its fall: linear in ln(r - 1) between samples,
// as the time grows as -ln(r - 1) near the horizon; past the last it stays frozen
function seenRadius (mesh: Mesh, point: number, time: number) {
  const at = mesh.seenAt
  const base = point * TIMES
  if (time <= 0) return mesh.from[point]
  if (time >= at[base + TIMES - 1]) return 1 + NEAREST_SEEN
  let low = 0
  let high = TIMES - 1
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (at[base + middle] <= time) low = middle
    else high = middle
  }
  const share = (time - at[base + low]) / (at[base + high] - at[base + low])
  return 1 + Math.exp(mesh.seenLog[base + low] + (mesh.seenLog[base + high] - mesh.seenLog[base + low]) * share)
}

// ---- The bending of light: the orbit of a ray in r_s, u = 1 / r, (du/dphi)^2 = F(u) = 1/b^2 - u^2 + u^3

// Roots u1 < 0 < u2 <= u3 of F for a turning ray (b above CRITICAL), as lens_trace.ts writes them: none a small
// difference of large numbers. u2 is the nearest approach, `gap` u3 - u2. `half`, half the roots' angle short of a
// quarter turn, comes from b's distance to CRITICAL: by the arcsine it loses half its digits there
const roots = { low: 0, near: 0, gap: 0 }
function rootsOf (b: number) {
  const half = Math.atan2(Math.sqrt((b - CRITICAL) * (b + CRITICAL)), CRITICAL)
  const sixth = (Math.PI - 2 * half) / 6
  const share = Math.sin(sixth)
  roots.low = -4 / 3 * Math.sin(Math.PI / 3 - sixth) * share
  roots.near = 4 / 3 * Math.sin(Math.PI / 3 + sixth) * share
  roots.gap = 2 / Math.sqrt(3) * Math.sin(2 * half / 3)
}
// Radians a turning ray sweeps between u and its nearest approach, after rootsOf: Carlson's form, as traceSweep writes it
function tail (u: number) {
  const left = Math.max(roots.near - u, 0)
  if (left === 0) return 0
  const spread = roots.near - roots.low
  return 2 * Math.sqrt(left) * carlsonRF((u - roots.low) * roots.gap, spread * roots.gap, (roots.gap + left) * spread)
}

// How near the photon sphere's b a ray that turns, and one that falls in from beside it, is taken: shares of CRITICAL.
// The rays between wind round more often than a picture tells apart
const TURNS_FROM = 1e-9
const FALLS_TO = 1e-6

// The ray from the camera (u = from) that reaches u, by one number `aim`, in which the radians it sweeps run nearly
// straight, so a secant finds it in a few steps:
// - u outside the photon sphere: rays up to b = `reach` pass u going in, sweeping more the wider they aim (aim 1 at
//   b = 0, 0 at `reach`, b = reach (1 - aim^2)); those from `reach` in to CRITICAL pass it again going out (aim below
//   0). The sweep goes as the root of reach - b beside `reach` and as ln(b - CRITICAL) beside CRITICAL
// - inside it only rays that fall in reach u: b = CRITICAL (1 - exp(aim))
const ray = { from: 0, u: 0, outside: true, reach: 0, room: 0, b: 0 }
function sweepAt (aim: number) {
  if (!ray.outside) {
    ray.b = -CRITICAL * Math.expm1(aim)
    return fallPlunge(1 / ray.b, ray.u) - fallPlunge(1 / ray.b, ray.from)
  }
  if (aim < 0) {
    ray.b = CRITICAL + ray.room * Math.exp(-aim * aim * ray.reach / ray.room)
    rootsOf(ray.b)
    return tail(ray.from) + tail(ray.u)
  }
  ray.b = ray.reach * (1 - aim * aim)
  if (ray.b <= CRITICAL * (1 + TURNS_FROM)) return fallPlunge(1 / ray.b, ray.u) - fallPlunge(1 / ray.b, ray.from)
  rootsOf(ray.b)
  return tail(ray.from) - tail(ray.u)
}

// Radians a ray's sweep is found to, and the most steps taken for it: a few do, the rest hold a point whose sweep is
// rounded coarser than that (beside `reach`)
const SWEEP_WITHIN = 1e-8
const STEPS = 60
// Where the last ray of each kind was found, outside the photon sphere and inside, for each picture: its aim and how
// fast the sweep moved with it there. A body's next point lies beside its last, so its ray is looked for from there; a
// frame begins from none (forgetRays), so that it hangs on no frame before it
const near = Array.from({ length: 4 }, () => ({ aim: NaN, rate: 0 }))
const forgetRays = () => { for (const one of near) one.aim = NaN }

// b of the ray from the camera (u = from) that reaches u after `sweep` radians round the hole, for picture `image`; -1
// when none does (u not inside the camera's distance, or more windings than a picture tells apart)
export function rayTo (from: number, u: number, sweep: number, image = 0) {
  if (!(u > from * 1.0001)) return -1
  ray.from = from
  ray.u = u
  ray.reach = 1 / (u * Math.sqrt(Math.max(1 - u, 0)))
  ray.room = ray.reach - CRITICAL
  ray.outside = u < 1 / PHOTON_SPHERE && ray.room > CRITICAL * TURNS_FROM
  // The sweep falls as the aim grows, from the most a ray sweeps at `low` to 0 at `high`
  let low = ray.outside ? -Math.sqrt(Math.log(ray.room / (CRITICAL * TURNS_FROM)) * ray.room / ray.reach) : Math.log(FALLS_TO)
  let high = ray.outside ? 1 : 0
  const lowest = low
  const last = near[(ray.outside ? 0 : 2) + image]
  let aim = last.aim
  let rate = last.rate
  if (!(aim > low && aim < high)) {
    aim = ray.outside ? 0.5 : -1
    rate = ray.outside ? -1.5 : -1
  }
  let before = NaN
  let gapBefore = 0
  for (let step = 0; step < STEPS; step++) {
    const gap = sweepAt(aim) - sweep
    if (before !== aim && before === before) rate = (gap - gapBefore) / (aim - before)
    if (Math.abs(gap) <= SWEEP_WITHIN) break
    if (gap > 0) low = aim
    else high = aim
    before = aim
    gapBefore = gap
    const next = aim - gap / rate
    aim = next > low && next < high ? next : (low + high) / 2
    if (aim === low || aim === high) break
  }
  // The search ran up against the most winding ray there is, which sweeps less: the point is seen by none
  if (low === lowest && high - lowest < 1e-9 * Math.abs(lowest)) return -1
  last.aim = aim
  last.rate = rate
  return ray.b
}

// A piece's colour strings: key light in LIT steps, its light's shift in SHIFTED, each pair made once a body, when
// first needed. A step is under one 8-bit level of the brightest channel (the key light moves DIFFUSE / LIT of white a
// step, the shift's g^4 about 4 / SHIFTED near g = 1), so no seam shows where a face's pieces straddle a step. At 32
// steps a cube's face shows a diagonal seam, and the shift's fall to the rim runs in bands up to an eighth of the light
// apart
const LIT = 256
const SHIFTED = 1024
const shadesOf = new WeakMap<BodyGraphic, string[]>()
const COLOURS = (LIT + 1) * (SHIFTED + 1)
const colourKey = (light: number, shift: number) =>
  Math.round(Math.min(Math.max(light, 0), 1) * LIT) * (SHIFTED + 1) + Math.round(Math.min(Math.max(shift, 0), 1) * SHIFTED)
function colourOf (body: BodyGraphic, key: number) {
  let list = shadesOf.get(body)
  if (!list) {
    list = []
    shadesOf.set(body, list)
  }
  const made = list[key]
  if (made) return made
  const shifted = key % (SHIFTED + 1)
  const lit = (key - shifted) / (SHIFTED + 1)
  const red = parseInt(body.color.slice(1, 3), 16)
  const green = parseInt(body.color.slice(3, 5), 16)
  const blue = parseInt(body.color.slice(5, 7), 16)
  const shade = AMBIENT + DIFFUSE * lit / LIT
  // Brightness g^4, the bluer channels dimming faster as the spectrum slides red
  const g = shifted / SHIFTED
  const power = 4 * body.redshift
  const colour = `rgb(${Math.round(red * shade * Math.pow(g, power))},${Math.round(green * shade * Math.pow(g, power * 1.25))},${Math.round(blue * shade * Math.pow(g, power * 1.5))})`
  list[key] = colour
  return colour
}

// A faded body is drawn whole on its own layer, then laid over at the fade's alpha, so its pieces and seams do not show
// through one another
let layer: OffscreenCanvas | HTMLCanvasElement | null = null
function layerOf (width: number, height: number) {
  if (!layer || layer.width !== width || layer.height !== height) {
    layer = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height })
  }
  return layer
}

const seenPoint = { x: 0, y: 0, depth: 0 }
// Each face's mean depth over its pieces to be drawn, how many they are, and how many faces lie farther (drawBody)
const MOST_FACES = 20
const faceDepth = new Float64Array(MOST_FACES)
const faceCount = new Uint32Array(MOST_FACES)
const faceRank = new Uint32Array(MOST_FACES)
const camera = [0, 0, 0]

// The sheet's camera in the space round the hole (hole radii): the point its pose takes to the camera-space origin
function cameraOf (sheet: GridSettings) {
  const p = sheet.pose
  const unit = sheet.throat / (sheet.wellWidth > 0 ? sheet.wellWidth : 1)
  // Solve A q = -t, A's columns the pose's first three, t its fourth
  const a = [p[0], p[4], p[8], p[1], p[5], p[9], p[2], p[6], p[10]]
  const t = [-p[12], -p[13], -p[14]]
  const det = a[0] * (a[4] * a[8] - a[5] * a[7]) - a[1] * (a[3] * a[8] - a[5] * a[6]) + a[2] * (a[3] * a[7] - a[4] * a[6])
  if (Math.abs(det) < 1e-12) return false
  const solve = (column: number) => {
    const m = a.slice()
    for (let row = 0; row < 3; row++) m[row * 3 + column] = t[row]
    return (m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6])) / det
  }
  const alongX = solve(0)
  const alongY = solve(1)
  const depth = solve(2)
  camera[0] = alongX / unit
  camera[1] = -alongY / unit
  camera[2] = (sheet.holeDepth - depth) / unit
  return true
}

// seenPoint carried by the scene camera's zoom and shake onto the frame's pixels, into `into` at `at`
function onFrame (into: Float64Array, at: number, composite: Composite, pixel: number) {
  const zoom = composite.cameraZoom
  into[at] = (composite.zoomX + (seenPoint.x - composite.shakeX - composite.zoomX) * zoom) * pixel
  into[at + 1] = (composite.zoomY + (seenPoint.y - composite.shakeY - composite.zoomY) * zoom) * pixel
  into[at + 2] = seenPoint.depth
}

/**
 * Draws a body at `time` over `ctx`, as the sheet's camera sees the space round the hole and the scene camera's
 * zoom and shake carry it (placeOnFrame's way). Nothing while the sheet is not laid.
 */
export function drawBody (ctx: CanvasRenderingContext2D, body: BodyGraphic, time: number, sheet: GridSettings | null, composite: Composite, pixel: number) {
  if (!sheet || !(sheet.throat > 0) || !cameraOf(sheet)) return
  const mesh = meshOf(body)
  const fallen = Math.max(time - body.from, 0) * body.pace
  const { rest, from, now, seen, seen2, radius, shift, pieces, faceOf, order, depth, light, place } = mesh
  const count = from.length
  const cx = camera[0]
  const cy = camera[1]
  const cz = camera[2]
  const cameraAway = Math.hypot(cx, cy, cz)
  const uc = 1 / (cameraAway * R_S_PER_RADIUS)
  const hx = -cx / cameraAway
  const hy = -cy / cameraAway
  const hz = -cz / cameraAway
  forgetRays()
  for (let point = 0; point < count; point++) {
    const r = seenRadius(mesh, point, fallen)
    const share = r / from[point]
    radius[point] = r
    // Frozen against the horizon: no piece of it is drawn (below)
    if (r < FROZEN) continue
    const x = rest[3 * point] * share
    const y = rest[3 * point + 1] * share
    const z = rest[3 * point + 2] * share
    now[3 * point] = x
    now[3 * point + 1] = y
    now[3 * point + 2] = z
    const away = Math.sqrt(x * x + y * y + z * z)
    const tx = cx - x
    const ty = cy - y
    const tz = cz - z
    const toCamera = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1
    const cosine = -(x * tx + y * ty + z * tz) / ((away || 1) * toCamera)
    const r0 = from[point]
    const speed = Math.sqrt(Math.max((1 / r - 1 / r0) / (1 - 1 / r0), 0))
    shift[point] = Math.sqrt(Math.max(1 - 1 / r, 0)) * Math.sqrt(1 - speed * speed) / (1 - speed * cosine)
    seen[3 * point + 2] = -1
    seen2[3 * point + 2] = -1
    const straight = sheetAroundSeen(sheet, x, y, z, seenPoint)
    if (straight) onFrame(seen, 3 * point, composite, pixel)
    if (body.lens <= 0 || !straight) continue
    // The camera-hole-point plane: h toward the hole, w square to it toward the point; angle, the point's round the
    // hole from the camera
    const along = (x - cx) * hx + (y - cy) * hy + (z - cz) * hz
    let wx = x - cx - along * hx
    let wy = y - cy - along * hy
    let wz = z - cz - along * hz
    const side = Math.sqrt(wx * wx + wy * wy + wz * wz)
    if (side < 1e-9) continue
    wx /= side
    wy /= side
    wz /= side
    const angle = Math.acos(Math.max(-1, Math.min(1, (cx * x + cy * y + cz * z) / (cameraAway * away))))
    const u = 1 / (r)
    const straightX = seen[3 * point]
    const straightY = seen[3 * point + 1]
    const straightDepth = seen[3 * point + 2]
    for (let image = 0; image < 2; image++) {
      const into = image === 0 ? seen : seen2
      const sign = image === 0 ? 1 : -1
      const b = rayTo(uc, u, image === 0 ? angle : 2 * Math.PI - angle, image)
      if (b < 0) continue
      // The ray leaves the camera at the angle a still observer there sees: sin = b u sqrt(1 - u)
      const sine = Math.min(b * uc * Math.sqrt(1 - uc), 1)
      const cosine2 = Math.sqrt(1 - sine * sine)
      const qx = cx + (cosine2 * hx + sign * sine * wx) * cameraAway
      const qy = cy + (cosine2 * hy + sign * sine * wy) * cameraAway
      const qz = cz + (cosine2 * hz + sign * sine * wz) * cameraAway
      if (!sheetAroundSeen(sheet, qx, qy, qz, seenPoint)) continue
      onFrame(into, 3 * point, composite, pixel)
      // Depth stays the point's own, for the drawing order; the place goes from straight to bent as `lens` goes to 1
      into[3 * point + 2] = straightDepth
      if (image === 0) {
        seen[3 * point] = straightX + (seen[3 * point] - straightX) * body.lens
        seen[3 * point + 1] = straightY + (seen[3 * point + 1] - straightY) * body.lens
      }
    }
  }
  // Pieces to be seen, with depth, light and the turn of their corners on the frame. Corners go counterclockwise seen
  // from outside, and the fall keeps that, so the nearest piece, which faces the camera, gives the turn of every facing
  // piece; the mirrored second picture's nearest gives its own
  const faded = ctx.globalAlpha < 1
  const target = faded ? layerOf(ctx.canvas.width, ctx.canvas.height).getContext('2d') as CanvasRenderingContext2D : ctx
  if (faded) target.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  target.save()
  target.globalAlpha = 1
  // A shape's dash and glow are its strokes', and would dash and blur every seam here
  target.setLineDash([])
  target.shadowBlur = 0
  target.lineJoin = 'round'
  target.lineWidth = SEAM * pixel
  for (const where of body.lens > 0 ? [seen2, seen] : [seen]) {
    let shown = 0
    let nearest = -1
    for (let piece = 0; piece < pieces.length / 3; piece++) {
      const a = pieces[3 * piece]
      const b = pieces[3 * piece + 1]
      const c = pieces[3 * piece + 2]
      // Frozen against the horizon, its light all but gone, or not seen
      if (radius[a] < FROZEN || radius[b] < FROZEN || radius[c] < FROZEN) continue
      if (where[3 * a + 2] < 0 || where[3 * b + 2] < 0 || where[3 * c + 2] < 0) continue
      const far = (where[3 * a + 2] + where[3 * b + 2] + where[3 * c + 2]) / 3
      const ux = now[3 * b] - now[3 * a]
      const uy = now[3 * b + 1] - now[3 * a + 1]
      const uz = now[3 * b + 2] - now[3 * a + 2]
      const vx = now[3 * c] - now[3 * a]
      const vy = now[3 * c + 1] - now[3 * a + 1]
      const vz = now[3 * c + 2] - now[3 * a + 2]
      const nx = uy * vz - uz * vy
      const ny = uz * vx - ux * vz
      const nz = ux * vy - uy * vx
      const size = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
      depth[piece] = far
      light[piece] = Math.max((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / size, 0)
      if (nearest < 0 || far < depth[nearest]) nearest = piece
      order[shown++] = piece
    }
    if (shown === 0) continue
    const turnOf = (piece: number) => {
      const a = pieces[3 * piece]
      const b = pieces[3 * piece + 1]
      const c = pieces[3 * piece + 2]
      return (where[3 * b] - where[3 * a]) * (where[3 * c + 1] - where[3 * a + 1]) - (where[3 * b + 1] - where[3 * a + 1]) * (where[3 * c] - where[3 * a])
    }
    const facing = Math.sign(turnOf(nearest)) || 1
    let kept = 0
    for (let at = 0; at < shown; at++) if (turnOf(order[at]) * facing > 0) order[kept++] = order[at]
    // Face by face, the farthest first, and within a face colour by colour, PATH_PIECES of one colour a path: pieces that
    // face the camera lie over one another only by half a stroke at a shared edge, where a face's colours are a level
    // apart and the nearer face lies over the farther
    faceDepth.fill(0)
    faceCount.fill(0)
    for (let at = 0; at < kept; at++) {
      faceDepth[faceOf[order[at]]] += depth[order[at]]
      faceCount[faceOf[order[at]]]++
    }
    for (let face = 0; face < MOST_FACES; face++) faceDepth[face] /= faceCount[face] || 1
    for (let face = 0; face < MOST_FACES; face++) {
      faceRank[face] = 0
      for (let other = 0; other < MOST_FACES; other++) {
        if (faceDepth[other] > faceDepth[face] || (faceDepth[other] === faceDepth[face] && other < face)) faceRank[face]++
      }
    }
    for (let at = 0; at < kept; at++) {
      const piece = order[at]
      const reddened = body.redshift > 0 ? (shift[pieces[3 * piece]] + shift[pieces[3 * piece + 1]] + shift[pieces[3 * piece + 2]]) / 3 : 1
      place[piece] = faceRank[faceOf[piece]] * COLOURS + colourKey(light[piece], reddened)
    }
    const drawn = order.subarray(0, kept).sort((i, j) => place[i] - place[j])
    for (let at = 0; at < kept;) {
      const colour = colourOf(body, place[drawn[at]] % COLOURS)
      target.fillStyle = colour
      target.strokeStyle = colour
      target.beginPath()
      const end = Math.min(at + PATH_PIECES, kept)
      do {
        const a = pieces[3 * drawn[at]]
        const b = pieces[3 * drawn[at] + 1]
        const c = pieces[3 * drawn[at] + 2]
        target.moveTo(where[3 * a], where[3 * a + 1])
        target.lineTo(where[3 * b], where[3 * b + 1])
        target.lineTo(where[3 * c], where[3 * c + 1])
        target.closePath()
        at++
      } while (at < end && colourOf(body, place[drawn[at]] % COLOURS) === colour)
      target.fill()
      target.stroke()
    }
  }
  target.restore()
  if (faded && layer) {
    ctx.save()
    ctx.setLineDash([])
    ctx.shadowBlur = 0
    ctx.drawImage(layer, 0, 0)
    ctx.restore()
  }
}
