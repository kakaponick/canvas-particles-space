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
  // The pieces' order of drawing, the farthest first, and each one's depth and the share of the light it faces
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
// Shades a piece's colour is drawn in, from the darkest (AMBIENT) to the fullest light: enough that the steps
// do not show on a face, few enough that each is one string made once for a body
const SHADES = 64
const shadesOf = new WeakMap<BodyGraphic, string[]>()
function shades (body: BodyGraphic) {
  const made = shadesOf.get(body)
  if (made) return made
  const red = parseInt(body.color.slice(1, 3), 16)
  const green = parseInt(body.color.slice(3, 5), 16)
  const blue = parseInt(body.color.slice(5, 7), 16)
  const list: string[] = []
  for (let step = 0; step <= SHADES; step++) {
    const shade = AMBIENT + DIFFUSE * step / SHADES
    list.push(`rgb(${Math.round(red * shade)},${Math.round(green * shade)},${Math.round(blue * shade)})`)
  }
  shadesOf.set(body, list)
  return list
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

/**
 * Draws a body at `time` over `ctx`, as the sheet's camera sees the space round the hole and the scene camera's
 * zoom and shake carry it (placeOnFrame's way). Nothing while the sheet is not laid.
 */
export function drawBody (ctx: CanvasRenderingContext2D, body: BodyGraphic, time: number, sheet: GridSettings | null, composite: Composite, pixel: number) {
  if (!sheet || !(sheet.throat > 0)) return
  const mesh = meshOf(body)
  const tau = Math.max(time - body.from, 0) * body.pace
  const zoom = composite.cameraZoom
  // The hole's middle as seen, and its shadow's radius on the frame
  if (!sheetAroundSeen(sheet, 0, 0, 0, seenPoint)) return
  const holeX = (composite.zoomX + (seenPoint.x - composite.shakeX - composite.zoomX) * zoom) * pixel
  const holeY = (composite.zoomY + (seenPoint.y - composite.shakeY - composite.zoomY) * zoom) * pixel
  const holeDepth = seenPoint.depth
  const shadow = composite.horizon * zoom * pixel
  const { rest, from, now, seen, radius, pieces, order, depth, light } = mesh
  const count = from.length
  for (let point = 0; point < count; point++) {
    const reached = fallenRadius(from[point], tau)
    const share = reached / from[point]
    radius[point] = reached
    const x = rest[3 * point] * share
    const y = rest[3 * point + 1] * share
    const z = rest[3 * point + 2] * share
    now[3 * point] = x
    now[3 * point + 1] = y
    now[3 * point + 2] = z
    if (sheetAroundSeen(sheet, x, y, z, seenPoint)) {
      seen[3 * point] = (composite.zoomX + (seenPoint.x - composite.shakeX - composite.zoomX) * zoom) * pixel
      seen[3 * point + 1] = (composite.zoomY + (seenPoint.y - composite.shakeY - composite.zoomY) * zoom) * pixel
      seen[3 * point + 2] = seenPoint.depth
    } else {
      seen[3 * point + 2] = -1
    }
  }
  // The pieces still to be seen, each with its depth, its light and the turn of its corners on the frame. The
  // pieces' corners go round the way the clock does not, seen from outside, and the fall keeps that, so the
  // nearest piece, which faces the camera, gives the turn every piece facing the camera has
  let shown = 0
  let nearest = -1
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
      const x = (seen[3 * a] + seen[3 * b] + seen[3 * c]) / 3 - holeX
      const y = (seen[3 * a + 1] + seen[3 * b + 1] + seen[3 * c + 1]) / 3 - holeY
      if (x * x + y * y < shadow * shadow) continue
    }
    // Its normal, outward by the corners' turn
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
  if (shown === 0) return
  const turnOf = (piece: number) => {
    const a = pieces[3 * piece]
    const b = pieces[3 * piece + 1]
    const c = pieces[3 * piece + 2]
    return (seen[3 * b] - seen[3 * a]) * (seen[3 * c + 1] - seen[3 * a + 1]) - (seen[3 * b + 1] - seen[3 * a + 1]) * (seen[3 * c] - seen[3 * a])
  }
  const facing = Math.sign(turnOf(nearest)) || 1
  let kept = 0
  for (let at = 0; at < shown; at++) if (turnOf(order[at]) * facing > 0) order[kept++] = order[at]
  const drawn = order.subarray(0, kept).sort((i, j) => depth[j] - depth[i])
  const colours = shades(body)
  // Faded, on a layer of its own; whole, straight onto the frame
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
  for (const piece of drawn) {
    const a = pieces[3 * piece]
    const b = pieces[3 * piece + 1]
    const c = pieces[3 * piece + 2]
    const colour = colours[Math.round(light[piece] * SHADES)]
    target.fillStyle = colour
    target.strokeStyle = colour
    target.beginPath()
    target.moveTo(seen[3 * a], seen[3 * a + 1])
    target.lineTo(seen[3 * b], seen[3 * b + 1])
    target.lineTo(seen[3 * c], seen[3 * c + 1])
    target.closePath()
    target.fill()
    target.stroke()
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
