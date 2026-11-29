// A shape of the field (Shape A, Shape B; shape_spec.ts says how one is written) turned into the places its
// particles gather at: the shape is drawn as a mask, SHAPE_POINTS places are spread over it one to a square of
// a grid, each at a place of its own in its square, as densely as the mask is light, and laid in the order of
// a Hilbert curve over its box, so places near in the list stand near on the shape. The field's step reads a
// particle's place from its own rank in that list (field_step.ts), and a particle of the same rank stands at
// the same share of the way along the curve in either shape, which is what lets one shape melt into another.
//
// The scene reads no network and no window: the page makes a table when a shape first shows and a film's
// render makes every one it names before its first frame, and each hands it over (scene.setShape), as the
// planet's map is handed over. Making one is a few milliseconds of the main thread, once per shape.
import { SHAPE_POINTS, readShapeSpec, type ShapeSpec, type ShapeTable } from './shape_spec'

// The longest side of the mask a shape is drawn in, pixels: fine enough for a word's serifs at the height of
// a 4K frame, small enough to read back in a few milliseconds
const MASK_SIDE = 1024
// The blank margin round a drawn shape, pixels, so its anti-aliased edge is drawn whole
const MASK_MARGIN = 8
// What of a pixel counts as part of the shape's box, of 255
const INK_FLOOR = 8
// The face words are drawn in: the title's, bold
const TEXT_FACE = '"Unbounded", sans-serif'
const TEXT_WEIGHT = 700
// A line's height for its size
const LINE_HEIGHT = 1.15
// The Hilbert curve's grid a side: places in one cell of it are left in the order they were found
const CURVE_SIDE = 1024
// The seed of the numbers that place each point in its square: the same shape is the same table everywhere
const SPREAD_SEED = 0x5eed

interface Mask {
  values: Uint8Array
  width: number
  height: number
}

function maskCanvas (width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('a 2D canvas is not available to draw the shape in')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, width, height)
  return { canvas, ctx }
}

// The red channel of a white drawing on black
function readRed (ctx: CanvasRenderingContext2D, width: number, height: number): Mask {
  const pixels = ctx.getImageData(0, 0, width, height).data
  const values = new Uint8Array(width * height)
  for (let i = 0; i < values.length; i++) values[i] = pixels[i * 4]
  return { values, width, height }
}

async function textMask (text: string, fontTimeoutMs: number): Promise<Mask> {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0)
  const font = (size: number) => `${TEXT_WEIGHT} ${size}px ${TEXT_FACE}`
  // The face's Cyrillic is a file of its own, loaded for the glyphs asked for
  const loaded = document.fonts?.load(font(64), lines.join(' ')).then(() => undefined) ?? Promise.resolve()
  await Promise.race([loaded.catch(() => undefined), new Promise<void>(resolve => setTimeout(resolve, fontTimeoutMs))])
  const probe = maskCanvas(1, 1).ctx
  probe.font = font(100)
  const widest = Math.max(...lines.map(line => probe.measureText(line).width), 1)
  const tall = lines.length * 100 * LINE_HEIGHT
  const size = 100 * (MASK_SIDE - 2 * MASK_MARGIN) / Math.max(widest, tall)
  const width = Math.ceil(widest * size / 100) + 2 * MASK_MARGIN
  const height = Math.ceil(tall * size / 100) + 2 * MASK_MARGIN
  const { ctx } = maskCanvas(width, height)
  ctx.font = font(size)
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  lines.forEach((line, index) => ctx.fillText(line, width / 2, MASK_MARGIN + (index + 0.5) * size * LINE_HEIGHT))
  return readRed(ctx, width, height)
}

function pathMask (data: string): Mask {
  // A path's box is known only to the page's own SVG, and only once laid out
  const svgNS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(svgNS, 'svg')
  svg.setAttribute('width', '0')
  svg.setAttribute('height', '0')
  svg.style.position = 'absolute'
  svg.style.visibility = 'hidden'
  const element = document.createElementNS(svgNS, 'path')
  element.setAttribute('d', data)
  svg.appendChild(element)
  document.body.appendChild(svg)
  let box: DOMRect
  try {
    box = element.getBBox()
  } finally {
    svg.remove()
  }
  const longest = Math.max(box.width, box.height)
  if (!(longest > 0)) throw new Error('path: the path encloses nothing')
  const scale = (MASK_SIDE - 2 * MASK_MARGIN) / longest
  const width = Math.ceil(box.width * scale) + 2 * MASK_MARGIN
  const height = Math.ceil(box.height * scale) + 2 * MASK_MARGIN
  const { ctx } = maskCanvas(width, height)
  ctx.translate(MASK_MARGIN - box.x * scale, MASK_MARGIN - box.y * scale)
  ctx.scale(scale, scale)
  ctx.fillStyle = '#fff'
  ctx.fill(new Path2D(data))
  return readRed(ctx, width, height)
}

// A picture as the browser draws it. An SVG is drawn by an image element: createImageBitmap takes no SVG
async function readPicture (src: string, urls: Record<string, string>): Promise<{ source: CanvasImageSource, width: number, height: number }> {
  const name = src.startsWith('data:') ? 'a picture given as data' : `the picture "${src}"`
  let blob: Blob
  try {
    const response = await fetch(urls[src] ?? src)
    if (!response.ok) throw new Error(`the answer was ${response.status}`)
    blob = await response.blob()
  } catch (error) {
    throw new Error(`image: ${name} cannot be read (${error instanceof Error ? error.message : String(error)}). ` +
      'A picture is a data URL, a URL that allows other pages to read it, a file of the page (shapes/...) or, through the film server, a path on its machine')
  }
  try {
    if (blob.type === 'image/svg+xml' || /\.svg($|[?#])/i.test(src) || src.startsWith('data:image/svg')) {
      const url = URL.createObjectURL(blob.type === 'image/svg+xml' ? blob : new Blob([blob], { type: 'image/svg+xml' }))
      try {
        const image = new Image()
        image.src = url
        await image.decode()
        // An SVG with no size of its own is drawn square
        const width = image.naturalWidth || MASK_SIDE
        const height = image.naturalHeight || MASK_SIDE
        return { source: image, width, height }
      } finally {
        // The element keeps what it decoded
        setTimeout(() => URL.revokeObjectURL(url), 0)
      }
    }
    const bitmap = await createImageBitmap(blob)
    return { source: bitmap, width: bitmap.width, height: bitmap.height }
  } catch {
    throw new Error(`image: ${name} is not a picture the browser can draw (png, jpeg, webp, gif, avif, svg)`)
  }
}

async function imageMask (src: string, urls: Record<string, string>): Promise<Mask> {
  const picture = await readPicture(src, urls)
  const scale = (MASK_SIDE - 2 * MASK_MARGIN) / Math.max(picture.width, picture.height, 1)
  const drawnWidth = Math.max(1, Math.round(picture.width * scale))
  const drawnHeight = Math.max(1, Math.round(picture.height * scale))
  const width = drawnWidth + 2 * MASK_MARGIN
  const height = drawnHeight + 2 * MASK_MARGIN
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('a 2D canvas is not available to draw the shape in')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(picture.source, MASK_MARGIN, MASK_MARGIN, drawnWidth, drawnHeight)
  if ('close' in picture.source && typeof picture.source.close === 'function') picture.source.close()
  const pixels = ctx.getImageData(0, 0, width, height).data
  // A picture with any transparency is its opaque part; one that is opaque throughout is its light
  let seeThrough = false
  for (let y = MASK_MARGIN; y < MASK_MARGIN + drawnHeight && !seeThrough; y++) {
    for (let x = MASK_MARGIN; x < MASK_MARGIN + drawnWidth; x++) {
      if (pixels[(y * width + x) * 4 + 3] < 250) {
        seeThrough = true
        break
      }
    }
  }
  const values = new Uint8Array(width * height)
  for (let i = 0; i < values.length; i++) {
    const at = i * 4
    values[i] = seeThrough
      ? pixels[at + 3]
      : Math.round(0.2126 * pixels[at] + 0.7152 * pixels[at + 1] + 0.0722 * pixels[at + 2])
  }
  return { values, width, height }
}

// Numbers in [0, 1) from a seed, the same each time (mulberry32)
function seeded (seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// The place along a Hilbert curve over a grid of `side` cells a side (a power of two) of the cell x, y
function hilbertIndex (x: number, y: number, side: number) {
  let index = 0
  for (let s = side >> 1; s > 0; s >>= 1) {
    const rx = (x & s) > 0 ? 1 : 0
    const ry = (y & s) > 0 ? 1 : 0
    index += s * s * ((3 * rx) ^ ry)
    if (ry === 0) {
      if (rx === 1) {
        x = side - 1 - x
        y = side - 1 - y
      }
      const swap = x
      x = y
      y = swap
    }
  }
  return index
}

/** Spreads the shape's places over a mask (exported for the tests of the shape's layout). */
export function spreadOver (mask: Mask): ShapeTable {
  const { values, width, height } = mask
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  let ink = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = values[y * width + x]
      ink += value
      if (value > INK_FLOOR) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }
  if (right < 0) throw new Error('the shape draws nothing')
  const boxWidth = right - left + 1
  const boxHeight = bottom - top + 1
  const unit = 1 / boxHeight
  const middleX = left + boxWidth / 2
  const middleY = top + boxHeight / 2
  // One try in each square of a grid as fine as the shape holds SHAPE_POINTS of them, at a place of its own in
  // the square, taken as often as the mask is light there: as even as a grid, with none of its lines. A
  // sequence of low discrepancy left its lattice's columns in a narrow stroke. What the tries take beyond
  // SHAPE_POINTS is dropped evenly (a reservoir), so no part of the shape loses more than another
  const square = Math.sqrt(ink / 255 / SHAPE_POINTS)
  const columns = Math.ceil(boxWidth / square)
  const rows = Math.ceil(boxHeight / square)
  const random = seeded(SPREAD_SEED)
  const xs = new Float32Array(SHAPE_POINTS)
  const ys = new Float32Array(SHAPE_POINTS)
  let taken = 0
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const px = left + (column + random()) * square
      const py = top + (row + random()) * square
      const light = random() * 255
      if (px >= right + 1 || py >= bottom + 1 || values[Math.floor(py) * width + Math.floor(px)] <= light) continue
      const slot = taken < SHAPE_POINTS ? taken : Math.floor(random() * (taken + 1))
      taken++
      if (slot >= SHAPE_POINTS) continue
      xs[slot] = (px - middleX) * unit
      ys[slot] = (py - middleY) * unit
    }
  }
  const count = Math.min(taken, SHAPE_POINTS)
  if (count === 0) throw new Error('the shape draws nothing')
  // Along the curve over the box's square: the index of a place rides below its place on the curve
  const side = Math.max(boxWidth, boxHeight) * unit
  const keys = new Float64Array(count)
  for (let i = 0; i < count; i++) {
    const cellX = Math.min(Math.floor((xs[i] + side / 2) / side * CURVE_SIDE), CURVE_SIDE - 1)
    const cellY = Math.min(Math.floor((ys[i] + side / 2) / side * CURVE_SIDE), CURVE_SIDE - 1)
    keys[i] = hilbertIndex(Math.max(cellX, 0), Math.max(cellY, 0), CURVE_SIDE) * SHAPE_POINTS + i
  }
  keys.sort()
  const points = new Float32Array(SHAPE_POINTS * 2)
  for (let k = 0; k < count; k++) {
    const i = keys[k] % SHAPE_POINTS
    points[k * 2] = xs[i]
    points[k * 2 + 1] = ys[i]
  }
  const area = ink / 255 * unit * unit
  return { points, count, cell: Math.sqrt(area / count), aspect: boxWidth / boxHeight }
}

/**
 * Makes the table of a shape as it is written (shape_spec.ts). `urls` gives the address a picture is read
 * at, for a film server that hands out files of its own machine; words wait for their face at most
 * `fontTimeoutMs`. Throws with what is wrong for a shape that cannot be drawn.
 */
export async function makeShapeTable (written: string, urls: Record<string, string> = {}, fontTimeoutMs = 3000): Promise<ShapeTable> {
  const spec: ShapeSpec | null = readShapeSpec(written)
  if (!spec) throw new Error('an empty shape is the field: it has no table')
  const mask = spec.kind === 'text'
    ? await textMask(spec.text, fontTimeoutMs)
    : spec.kind === 'path' ? pathMask(spec.path) : await imageMask(spec.src, urls)
  return spreadOver(mask)
}
