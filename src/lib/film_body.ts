// A film's solid body in the space round the main hole (the shape "body"): a regular solid, its faces cut
// into small triangles, that falls into the hole from rest, every point of it on its own radial line, and is
// drawn lit and in depth over the frame. Its fall is the radial geodesic of a Schwarzschild hole from rest at
// a point's own radius, in that point's proper time: r = r0 cos^2 e, tau = r0^1.5 (e + sin e cos e) in the
// hole's radius (r_s) and r_s / c, the form Newton's fall from rest has too. Points nearer the hole run
// ahead, so the solid lengthens toward it, and each keeps its own line through the middle, so it narrows
// across both other directions as r falls: the tide, from the fall alone. A piece goes out of sight once a
// corner of it reaches the shadow's edge, and a piece behind the hole while the shadow covers it
import type { CompositeSettings } from './particle_renderer'
import { sheetAroundSeen, type GridSettings } from './space_grid'

export const BODY_SHAPES = ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron'] as const
export type BodyShape = typeof BODY_SHAPES[number]

// What a body is read from: its solid, where its middle starts (x, y as a sheet place's, z up off the hole's
// equator, in the hole's radii), how far its corners reach from its middle, the degrees it is turned about its
// own three directions (across the fall, along it, up), the r_s / c its fall runs through in one second of
// the film, and how many pieces each edge of a face's triangles is cut into
export interface BodyGraphic {
  body: BodyShape
  middle: readonly [number, number, number]
  reach: number
  spin: readonly [number, number, number]
  pace: number
  pieces: number
  color: string
  from: number
}

type Composite = Pick<CompositeSettings, 'cameraZoom' | 'zoomX' | 'zoomY' | 'shakeX' | 'shakeY' | 'horizon'>

// The light: from above, the left and the camera's side, as the sheet is seen (x right, y away, z up); the
// share every face keeps in the dark, and the share it takes facing the light
const LIGHT = (() => {
  const way = [-0.45, -0.55, 0.7]
  const size = Math.hypot(...way)
  return way.map(value => value / size)
})()
const AMBIENT = 0.24
const DIFFUSE = 0.76
// The pixels a piece's own colour spreads past its edge, so neighbouring pieces show no seam between them
const SEAM = 0.6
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
  // Where each point starts, in the space round the hole, three numbers a point
  rest: Float64Array
  // Its radius there
  from: Float64Array
  // Three points a piece
  pieces: Uint32Array
  // Where each point is now, seen on the frame and how far, and its radius now
  now: Float64Array
  seen: Float64Array
  radius: Float64Array
  // The pieces' order of drawing, the farthest first, and each one's depth and light
  order: Uint32Array
  depth: Float64Array
  light: Float64Array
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
  for (let point = 0; point < count; point++) from[point] = Math.hypot(rest[3 * point], rest[3 * point + 1], rest[3 * point + 2])
  const triangles = pieces.length / 3
  const mesh: Mesh = {
    rest,
    from,
    pieces: new Uint32Array(pieces),
    now: new Float64Array(3 * count),
    seen: new Float64Array(3 * count),
    radius: new Float64Array(count),
    order: new Uint32Array(triangles),
    depth: new Float64Array(triangles),
    light: new Float64Array(triangles)
  }
  meshes.set(body, mesh)
  return mesh
}

/**
 * The radius a point falling from rest at `from` (in the hole's radii) has reached after `tau` of its proper
 * time (r_s / c): r = from cos^2 e, tau = from^1.5 (e + sin e cos e); 0 once it has reached the middle.
 */
export function fallenRadius (from: number, tau: number): number {
  const goal = tau / Math.pow(from, 1.5)
  if (goal >= Math.PI / 2) return 0
  if (goal <= 0) return from
  let low = 0
  let high = Math.PI / 2
  // Bisection: 30 rounds hold e to a billionth of a turn
  for (let round = 0; round < 30; round++) {
    const middle = (low + high) / 2
    if (middle + Math.sin(middle) * Math.cos(middle) < goal) low = middle
    else high = middle
  }
  const e = (low + high) / 2
  return from * Math.cos(e) * Math.cos(e)
}

const seenPoint = { x: 0, y: 0, depth: 0 }

/**
 * Draws a body at `time` over `ctx`, as the sheet's camera sees the space round the hole and the scene camera's
 * zoom and shake carry it (placeOnFrame's way). Nothing while the sheet is not laid.
 */
export function drawBody (ctx: CanvasRenderingContext2D, body: BodyGraphic, time: number, sheet: GridSettings | null, composite: Composite, pixel: number) {
  if (!sheet || !(sheet.throat > 0)) return
  const mesh = meshOf(body)
  const tau = Math.max(time - body.from, 0) * body.pace
  const zoom = composite.cameraZoom
  const onFrameX = (x: number) => (composite.zoomX + (x - composite.shakeX - composite.zoomX) * zoom) * pixel
  const onFrameY = (y: number) => (composite.zoomY + (y - composite.shakeY - composite.zoomY) * zoom) * pixel
  // The hole's middle as seen, and its shadow's radius on the frame
  if (!sheetAroundSeen(sheet, 0, 0, 0, seenPoint)) return
  const holeX = onFrameX(seenPoint.x)
  const holeY = onFrameY(seenPoint.y)
  const holeDepth = seenPoint.depth
  const shadow = composite.horizon * zoom * pixel
  const { rest, from, now, seen, radius } = mesh
  const count = from.length
  let middleX = 0
  let middleY = 0
  let middleZ = 0
  for (let point = 0; point < count; point++) {
    const reached = fallenRadius(from[point], tau)
    const share = reached / from[point]
    radius[point] = reached
    for (let k = 0; k < 3; k++) now[3 * point + k] = rest[3 * point + k] * share
    middleX += now[3 * point]
    middleY += now[3 * point + 1]
    middleZ += now[3 * point + 2]
    if (sheetAroundSeen(sheet, now[3 * point], now[3 * point + 1], now[3 * point + 2], seenPoint)) {
      seen[3 * point] = onFrameX(seenPoint.x)
      seen[3 * point + 1] = onFrameY(seenPoint.y)
      seen[3 * point + 2] = seenPoint.depth
    } else {
      seen[3 * point + 2] = -1
    }
  }
  middleX /= count
  middleY /= count
  middleZ /= count
  const { pieces, order, depth, light } = mesh
  let shown = 0
  for (let piece = 0; piece < pieces.length / 3; piece++) {
    const a = pieces[3 * piece]
    const b = pieces[3 * piece + 1]
    const c = pieces[3 * piece + 2]
    // Gone into the hole once a corner has reached the shadow's edge, or not to be seen behind the camera
    if (radius[a] < 1 || radius[b] < 1 || radius[c] < 1) continue
    if (seen[3 * a + 2] < 0 || seen[3 * b + 2] < 0 || seen[3 * c + 2] < 0) continue
    const far = (seen[3 * a + 2] + seen[3 * b + 2] + seen[3 * c + 2]) / 3
    // Behind the hole, where its shadow covers it
    if (far > holeDepth) {
      const x = (seen[3 * a] + seen[3 * b] + seen[3 * c]) / 3
      const y = (seen[3 * a + 1] + seen[3 * b + 1] + seen[3 * c + 1]) / 3
      if (Math.hypot(x - holeX, y - holeY) < shadow) continue
    }
    const pa = [now[3 * a], now[3 * a + 1], now[3 * a + 2]]
    const pb = [now[3 * b], now[3 * b + 1], now[3 * b + 2]]
    const pc = [now[3 * c], now[3 * c + 1], now[3 * c + 2]]
    let normal = unit(cross(sub(pb, pa), sub(pc, pa)))
    // Outward: away from the body's middle
    const out = [(pa[0] + pb[0] + pc[0]) / 3 - middleX, (pa[1] + pb[1] + pc[1]) / 3 - middleY, (pa[2] + pb[2] + pc[2]) / 3 - middleZ]
    if (dot(normal, out) < 0) normal = normal.map(value => -value)
    depth[piece] = far
    light[piece] = AMBIENT + DIFFUSE * Math.max(dot(normal, LIGHT), 0)
    order[shown++] = piece
  }
  const drawn = order.subarray(0, shown).sort((i, j) => depth[j] - depth[i])
  const red = parseInt(body.color.slice(1, 3), 16)
  const green = parseInt(body.color.slice(3, 5), 16)
  const blue = parseInt(body.color.slice(5, 7), 16)
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineWidth = SEAM * pixel
  for (const piece of drawn) {
    const a = pieces[3 * piece]
    const b = pieces[3 * piece + 1]
    const c = pieces[3 * piece + 2]
    const shade = light[piece]
    const colour = `rgb(${Math.round(red * shade)},${Math.round(green * shade)},${Math.round(blue * shade)})`
    ctx.fillStyle = colour
    ctx.strokeStyle = colour
    ctx.beginPath()
    ctx.moveTo(seen[3 * a], seen[3 * a + 1])
    ctx.lineTo(seen[3 * b], seen[3 * b + 1])
    ctx.lineTo(seen[3 * c], seen[3 * c + 1])
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}
