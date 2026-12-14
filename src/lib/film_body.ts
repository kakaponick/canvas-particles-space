// A film's solid body in the space round the main hole (the shape "body"): a regular solid, its faces cut
// into small triangles, that falls into the hole from rest, every point of it on its own radial line, drawn
// lit and in depth over the frame as the camera would see it.
//
// Its fall is the radial geodesic of a Schwarzschild hole from rest at each point's own radius. Points nearer
// the hole run ahead, so the solid lengthens toward it, and each keeps its own line through the middle, so it
// narrows across: the tide, from the fall alone. What the camera sees of it is three things more, each the
// physics and each a knob that is 1 at the real thing:
// - Time: a point is seen where it was when the light now reaching the camera left it, by the camera's own
//   clock: its Schwarzschild time plus the light's way out. So the fall slows as it nears the horizon and
//   never seems to cross it; the body freezes against it, flattened onto it (pace: r_s / c a second).
// - The bending of light: every point is seen along the ray that comes from it to the camera, round the near
//   side of the hole (its picture, pulled out round the shadow's edge) and round the far side (the second,
//   thin picture on the other side of the hole), the orbit (du/dphi)^2 = 1/b^2 - u^2 + u^3 solved exactly,
//   as the Ray Traced lens solves it (lens).
// - The shift of its light: the climb out of the well and the Doppler of a fall away from the camera,
//   g = sqrt(1 - r_s / r) / (gamma (1 - v cos psi)), its brightness as g^4, the blue lost before the red
//   (redshift).
//
// Lengths in the space round the hole are in the hole's radii, which on the frame is the shadow's: b_c =
// CRITICAL_IMPACT r_s. The physics runs in r_s.
import type { CompositeSettings } from './particle_renderer'
import { carlsonRF } from './quadrature'
import { CRITICAL_IMPACT, PHOTON_SPHERE } from './units'
import { sheetAroundSeen, type GridSettings } from './space_grid'

export const BODY_SHAPES = ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron'] as const
export type BodyShape = typeof BODY_SHAPES[number]

// What a body is read from: its solid, where its middle starts (x, y as a sheet place's, z up off the hole's
// equator, in the hole's radii), how far its corners reach from its middle, the degrees it is turned about its
// own three directions (across the fall, along it, up), the r_s / c its fall runs through in one second of
// the film by the camera's clock, how many pieces each edge of a face's triangles is cut into, how far its
// pictures are bent by the hole (0 straight, 1 the real bending) and how far its light is shifted (0 none,
// 1 the real shift)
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

// The light: from above, the left and the camera's side, as the sheet is seen (x right, y away, z up); the
// share every face keeps in the dark, and the share it takes facing the light
const LIGHT = (() => {
  const way = [-0.45, -0.55, 0.7]
  const size = Math.hypot(...way)
  return way.map(value => value / size)
})()
const AMBIENT = 0.24
const DIFFUSE = 0.76
// The width in pixels of the stroke a piece's own colour spreads past its edge with, so neighbouring pieces
// show no seam between them: half of it a side, past a pixel's half diagonal (0.71), so a pixel on a shared
// edge is covered whole at any slope. At 0.6 the black behind showed through every edge, a faint lattice of
// the pieces on each face of a 1080p render (films/falling_cube, 13.12.2026)
const SEAM = 1.5
// The pieces' edges at most: a face's triangles cut finer than this cost frame time for no curve that shows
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

// The faces of a convex solid round the middle: each the loop of its corners, the way the clock does not go
// seen from outside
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
  // Its radius there, in r_s
  from: Float64Array
  // For each point, TIMES samples of the camera's time it is seen at, from the start of its fall (r_s / c),
  // and of ln(r - 1) then (r in r_s), from rest down to r = 1 + NEAREST_SEEN
  seenAt: Float64Array
  seenLog: Float64Array
  // Three points a piece
  pieces: Uint32Array
  // Where each point is now (hole radii) and its radius (r_s), the share of its light's frequency that
  // reaches the camera (g), and where its two pictures are seen on the frame, with how far (-1: not seen)
  now: Float64Array
  radius: Float64Array
  shift: Float64Array
  seen: Float64Array
  seen2: Float64Array
  // The pieces' order of drawing and each one's depth and the share of the key light it faces
  order: Uint32Array
  depth: Float64Array
  light: Float64Array
}

// The samples of the camera's time a point is seen at, and the nearest to the horizon they reach, in r_s: a
// point seen nearer is frozen against it, its light shifted to nothing
const TIMES = 64
const NEAREST_SEEN = 1e-4

// The camera's time (r_s / c) at which a point falling from rest at r0 (r_s) is seen passing each radius of
// `radii` (falling), from the start of its fall: its Schwarzschild time, integrated in the fall's angle e
// (dt / de = 2 r0^1.5 cos^2 e E / (1 - 1 / (r0 cos^2 e)), smooth up to the horizon), plus the light's way out,
// less r0's (r* = r + ln(r - 1))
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
    // Simpson over the step in 8 pieces: the radii are spaced evenly in ln(r - 1), so each step holds a like
    // share of the rate's growth near the horizon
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

// A body's mesh, made once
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
  const cut = Math.max(1, Math.min(MAX_PIECES, Math.round(body.pieces)))
  for (const loop of faces(own)) {
    const middle = [0, 1, 2].map(k => loop.reduce((sum, index) => sum + own[index][k], 0) / loop.length)
    for (let side = 0; side < loop.length; side++) {
      const a = middle
      const b = own[loop[side]]
      const c = own[loop[(side + 1) % loop.length]]
      // The triangle cut into cut^2 pieces along its sides
      const first = points.length
      const index = (i: number, j: number) => first + (i * (2 * cut + 3 - i)) / 2 + j
      for (let i = 0; i <= cut; i++) {
        for (let j = 0; j <= cut - i; j++) {
          const u = i / cut
          const v = j / cut
          points.push(place([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v)))
        }
      }
      for (let i = 0; i < cut; i++) {
        for (let j = 0; j < cut - i; j++) {
          pieces.push(index(i, j), index(i + 1, j), index(i, j + 1))
          if (j < cut - i - 1) pieces.push(index(i + 1, j), index(i + 1, j + 1), index(i, j + 1))
        }
      }
    }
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
    now: new Float64Array(3 * count),
    radius: new Float64Array(count),
    shift: new Float64Array(count),
    seen: new Float64Array(3 * count),
    seen2: new Float64Array(3 * count),
    order: new Uint32Array(triangles),
    depth: new Float64Array(triangles),
    light: new Float64Array(triangles)
  }
  meshes.set(body, mesh)
  return mesh
}

// The radius (r_s) a point of the mesh is seen at, `time` (r_s / c of the camera's time) into its fall: its
// samples' ln(r - 1), between the two it falls between (the time grows as -ln(r - 1) near the horizon, so the
// line between them follows it); past the last sample it is frozen there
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

// The roots u1 < 0 < u2 <= u3 of F for a ray that turns back (b above CRITICAL), written as lens_trace.ts writes
// them, so none is the small difference of two large numbers; u2 is the ray's nearest approach
const roots = [0, 0, 0]
function rootsOf (b: number) {
  const angle = 2 * Math.asin(Math.min(CRITICAL / b, 1))
  const sixth = Math.sin(angle / 6)
  roots[0] = -4 / 3 * Math.sin(Math.PI / 3 - angle / 6) * sixth
  roots[1] = 4 / 3 * Math.sin(Math.PI / 3 + angle / 6) * sixth
  roots[2] = 1 - roots[0] - roots[1]
  gap = 2 / Math.sqrt(3) * Math.sin(Math.PI / 3 - angle / 3)
}
// Radians a turning ray (roots set) sweeps between u and its nearest approach u2, in Carlson's form as
// traceSweep writes it: the gap u3 - u2 from the roots' angle, not as a difference
let gap = 0
function tail (u: number) {
  const [u1, u2] = roots
  const left = Math.max(u2 - u, 0)
  if (left === 0) return 0
  const spread = u2 - u1
  return 2 * Math.sqrt(left) * carlsonRF((u - u1) * gap, spread * gap, (gap + left) * spread)
}
// A ray that falls in has no root of F on its way, but comes close to one by the photon sphere as b nears the
// critical: adaptive Simpson, its tolerance radians, and the depth it may halve to
const FALL_TOLERANCE = 1e-7
const FALL_DEPTH = 24
let inverse = 0
const fallRate = (x: number) => 1 / Math.sqrt(Math.max(inverse - x * x + x * x * x, 1e-15))
function simpson (a: number, b: number, fa: number, fm: number, fb: number, whole: number, tolerance: number, depth: number): number {
  const middle = (a + b) / 2
  const left = (a + middle) / 2
  const right = (middle + b) / 2
  const fl = fallRate(left)
  const fr = fallRate(right)
  const first = (middle - a) / 6 * (fa + 4 * fl + fm)
  const second = (b - middle) / 6 * (fm + 4 * fr + fb)
  if (depth <= 0 || Math.abs(first + second - whole) <= 15 * tolerance) return first + second + (first + second - whole) / 15
  return simpson(a, middle, fa, fl, fm, first, tolerance / 2, depth - 1) + simpson(middle, b, fm, fr, fb, second, tolerance / 2, depth - 1)
}
// Radians a ray of impact parameter b sweeps from the camera (u = from) in to u, on its way in
function sweepIn (b: number, from: number, u: number) {
  if (b > CRITICAL * (1 + 1e-9)) {
    rootsOf(b)
    return tail(from) - tail(u)
  }
  inverse = 1 / (b * b)
  const fa = fallRate(from)
  const fb = fallRate(u)
  const fm = fallRate((from + u) / 2)
  return simpson(from, u, fa, fm, fb, (u - from) / 6 * (fa + 4 * fm + fb), FALL_TOLERANCE, FALL_DEPTH)
}
// Radians a turning ray sweeps from the camera past its nearest approach and back out to u
function sweepOut (b: number, from: number, u: number) {
  rootsOf(b)
  return tail(from) + tail(u)
}
// Rounds of bisection for a ray's b: each halves its error, and 40 hold it to a trillionth of its range
const ROUNDS = 40
// What a ray of impact parameter b sweeps from the camera (u = from) to u: on its way in (IN) or past its
// nearest approach and back out (OUT)
const IN = 0
const OUT = 1
function sweepOf (way: number, b: number, from: number, u: number) {
  return way === IN ? sweepIn(b, from, u) : sweepOut(b, from, u)
}
// The b between low and high whose ray sweeps `sweep`, the sweep below it at low and above it at high
function bisect (way: number, low: number, high: number, from: number, u: number, sweep: number) {
  for (let round = 0; round < ROUNDS; round++) {
    const middle = (low + high) / 2
    if (sweepOf(way, middle, from, u) < sweep) low = middle
    else high = middle
  }
  return (low + high) / 2
}
// The impact parameter of the ray that leaves the camera (u = from) and reaches u after sweeping `sweep`
// radians round the hole, or -1 when none does (u not inside the camera's distance, or the ray would wind
// round more often than a picture can be told apart)
function rayTo (from: number, u: number, sweep: number) {
  if (!(u > from * 1.0001)) return -1
  if (u <= 1 / PHOTON_SPHERE) {
    // Outside the photon sphere: rays up to `reach` come at u on their way in, sweeping more the wider they
    // aim; past their nearest approach, rays between the critical one and `reach` come at it on their way out
    const reach = 1 / (u * Math.sqrt(1 - u)) * (1 - 1e-12)
    if (sweep <= sweepIn(reach, from, u)) return bisect(IN, 0, reach, from, u, sweep)
    const tightest = CRITICAL * (1 + 1e-9)
    if (sweepOut(tightest, from, u) < sweep) return -1
    return bisect(OUT, reach, tightest, from, u, sweep)
  }
  // Inside the photon sphere only rays that fall in reach it
  const tightest = CRITICAL * (1 - 1e-6)
  if (sweepIn(tightest, from, u) < sweep) return -1
  return bisect(IN, 0, tightest, from, u, sweep)
}

// Shades a piece's colour is drawn in: its key light in LIT steps, its light's shift in SHIFTED steps; each
// pair one string, made once for a body as it is first needed. Each step is under one 8-bit level of the
// brightest channel, so a face whose pieces' light or shift lie across a step shows no seam: the key light
// moves DIFFUSE / LIT of white a step, the shift's g^4 about 4 / SHIFTED of it near g = 1. At 32 steps each
// a cube's face showed a diagonal seam where its two halves fell either side of a step, and the shift's
// fall to the rim ran in bands up to an eighth of the light apart (films/falling_cube, 13.12.2026)
const LIT = 256
const SHIFTED = 1024
const shadesOf = new WeakMap<BodyGraphic, string[]>()
function colourOf (body: BodyGraphic, light: number, shift: number) {
  let list = shadesOf.get(body)
  if (!list) {
    list = []
    shadesOf.set(body, list)
  }
  const lit = Math.round(Math.min(Math.max(light, 0), 1) * LIT)
  const shifted = Math.round(Math.min(Math.max(shift, 0), 1) * SHIFTED)
  const key = lit * (SHIFTED + 1) + shifted
  const made = list[key]
  if (made) return made
  const red = parseInt(body.color.slice(1, 3), 16)
  const green = parseInt(body.color.slice(3, 5), 16)
  const blue = parseInt(body.color.slice(5, 7), 16)
  const shade = AMBIENT + DIFFUSE * lit / LIT
  // Its brightness as g^4, the bluer channels dimming faster as its spectrum slides to the red
  const g = shifted / SHIFTED
  const power = 4 * body.redshift
  const colour = `rgb(${Math.round(red * shade * Math.pow(g, power))},${Math.round(green * shade * Math.pow(g, power * 1.25))},${Math.round(blue * shade * Math.pow(g, power * 1.5))})`
  list[key] = colour
  return colour
}

// A body seen through a fade is drawn whole on a layer of its own, then laid over the frame at the fade's
// alpha, so its seams and its pieces do not show through one another
let layer: OffscreenCanvas | HTMLCanvasElement | null = null
function layerOf (width: number, height: number) {
  if (!layer || layer.width !== width || layer.height !== height) {
    layer = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height })
  }
  return layer
}

const seenPoint = { x: 0, y: 0, depth: 0 }
const camera = [0, 0, 0]

// Where the sheet's camera stands in the space round the hole (hole radii), from its pose: the point its
// pose takes to the camera's own middle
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
  const { rest, from, now, seen, seen2, radius, shift, pieces, order, depth, light } = mesh
  const count = from.length
  const cx = camera[0]
  const cy = camera[1]
  const cz = camera[2]
  const cameraAway = Math.hypot(cx, cy, cz)
  // The camera's u (r_s), and the way from it to the hole's middle
  const uc = 1 / (cameraAway * R_S_PER_RADIUS)
  const hx = -cx / cameraAway
  const hy = -cy / cameraAway
  const hz = -cz / cameraAway
  for (let point = 0; point < count; point++) {
    const r = seenRadius(mesh, point, fallen)
    const share = r / from[point]
    radius[point] = r
    const x = rest[3 * point] * share
    const y = rest[3 * point + 1] * share
    const z = rest[3 * point + 2] * share
    now[3 * point] = x
    now[3 * point + 1] = y
    now[3 * point + 2] = z
    // Its light's shift: the climb out of the well and the Doppler of its fall, away from the camera's way
    const away = Math.hypot(x, y, z)
    const tx = cx - x
    const ty = cy - y
    const tz = cz - z
    const toCamera = Math.hypot(tx, ty, tz) || 1
    const cosine = -(x * tx + y * ty + z * tz) / ((away || 1) * toCamera)
    const r0 = from[point]
    const speed = Math.sqrt(Math.max((1 / r - 1 / r0) / (1 - 1 / r0), 0))
    shift[point] = Math.sqrt(Math.max(1 - 1 / r, 0)) * Math.sqrt(1 - speed * speed) / (1 - speed * cosine)
    // Where its light is seen. Straight: where the camera sees the point. Bent: the rays that reach it from
    // the camera, round the near side (its picture) and round the far side (the second picture)
    seen[3 * point + 2] = -1
    seen2[3 * point + 2] = -1
    const straight = sheetAroundSeen(sheet, x, y, z, seenPoint)
    if (straight) onFrame(seen, 3 * point, composite, pixel)
    if (body.lens <= 0 || !straight) continue
    // The plane of the camera, the hole and the point: the way toward the hole and, square to it, toward the
    // point; the point's angle round the hole from the camera
    const along = (x - cx) * hx + (y - cy) * hy + (z - cz) * hz
    let wx = x - cx - along * hx
    let wy = y - cy - along * hy
    let wz = z - cz - along * hz
    const side = Math.hypot(wx, wy, wz)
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
      const b = rayTo(uc, u, image === 0 ? angle : 2 * Math.PI - angle)
      if (b < 0) continue
      // The ray leaves the camera at the angle a still observer there sees: sin = b u sqrt(1 - u)
      const sine = Math.min(b * uc * Math.sqrt(1 - uc), 1)
      const cosine2 = Math.sqrt(1 - sine * sine)
      const qx = cx + (cosine2 * hx + sign * sine * wx) * cameraAway
      const qy = cy + (cosine2 * hy + sign * sine * wy) * cameraAway
      const qz = cz + (cosine2 * hz + sign * sine * wz) * cameraAway
      if (!sheetAroundSeen(sheet, qx, qy, qz, seenPoint)) continue
      onFrame(into, 3 * point, composite, pixel)
      // Its depth stays the point's own, for the order of drawing; the picture's place goes from the straight
      // line to the bent one as `lens` goes to 1
      into[3 * point + 2] = straightDepth
      if (image === 0) {
        seen[3 * point] = straightX + (seen[3 * point] - straightX) * body.lens
        seen[3 * point + 1] = straightY + (seen[3 * point + 1] - straightY) * body.lens
      }
    }
  }
  // The pieces still to be seen, each with its depth, its light and the turn of its corners on the frame. The
  // pieces' corners go round the way the clock does not, seen from outside, and the fall keeps that, so the
  // nearest piece, which faces the camera, gives the turn every piece facing the camera has; the second
  // picture is a mirror's, and its nearest piece gives its own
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
      if (radius[a] < 1 + 2 * NEAREST_SEEN || radius[b] < 1 + 2 * NEAREST_SEEN || radius[c] < 1 + 2 * NEAREST_SEEN) continue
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
      const size = Math.hypot(nx, ny, nz) || 1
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
    const drawn = order.subarray(0, kept).sort((i, j) => depth[j] - depth[i])
    for (const piece of drawn) {
      const a = pieces[3 * piece]
      const b = pieces[3 * piece + 1]
      const c = pieces[3 * piece + 2]
      const colour = colourOf(body, light[piece], body.redshift > 0 ? (shift[a] + shift[b] + shift[c]) / 3 : 1)
      target.fillStyle = colour
      target.strokeStyle = colour
      target.beginPath()
      target.moveTo(where[3 * a], where[3 * a + 1])
      target.lineTo(where[3 * b], where[3 * b + 1])
      target.lineTo(where[3 * c], where[3 * c + 1])
      target.closePath()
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
