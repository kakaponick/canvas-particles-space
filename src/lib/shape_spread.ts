// A shape's places spread over its drawn mask (shape_table.ts draws it): SHAPE_POINTS places, one to a square
// of a grid, each at a place of its own in its square, as densely as the mask is light, laid in the order of
// a Hilbert curve over its box, so places near in the list stand near on the shape. The field's step reads a
// particle's place from its own rank in that list (field_step.ts), and a particle of the same rank stands at
// the same share of the way along the curve in either shape, which is what lets one shape melt into another.
// This module touches no page: shape_worker.ts runs it off the main thread.
import { createRandom, nextRandom } from './random'
import { SHAPE_POINTS, type ShapeTable } from './shape_spec'

// What of a pixel counts as part of the shape's box, of 255: below it is the faint edge of anti-aliasing
const INK_FLOOR = 8
// An opaque picture's alpha is 255 everywhere; one with a pixel below this is a cut-out, read by its alpha
const OPAQUE = 250
// The Hilbert curve's grid a side: places in one cell of it are left in the order they were found, and a
// cell is about a pixel of the mask
const CURVE_SIDE = 1024
// The most tries the grid takes, about a tenth of a second off the main thread: a shape whose ink is a small
// share of its box (a few dots far apart) would take tries without end, so past this its squares grow and it
// holds fewer places than SHAPE_POINTS
const MAX_TRIES = 1 << 21
// The seed of the numbers that place each point in its square: the same shape is the same table everywhere
const SPREAD_SEED = 0x5eed

/** How a drawn shape is read: 'red' for a drawing in red on black (words, a path); 'picture' for a picture
 * drawn in the box `drawn` (left, top, right, bottom), read by its alpha if it has any transparency there,
 * else by its light. */
export interface ShapeReading {
  read: 'red' | 'picture'
  drawn: [number, number, number, number]
}

/** A drawn shape's pixels, as a canvas gives them, and how they are read. */
export interface ShapeDrawing extends ShapeReading {
  pixels: Uint8ClampedArray
  width: number
  height: number
}

// How much of the shape each pixel is, of 255
function maskOf (drawing: ShapeDrawing) {
  const { pixels, width, height, read, drawn } = drawing
  const values = new Uint8Array(width * height)
  if (read === 'red') {
    for (let i = 0; i < values.length; i++) values[i] = pixels[i * 4]
    return values
  }
  let seeThrough = false
  for (let y = drawn[1]; y < drawn[3] && !seeThrough; y++) {
    for (let x = drawn[0]; x < drawn[2]; x++) {
      if (pixels[(y * width + x) * 4 + 3] < OPAQUE) {
        seeThrough = true
        break
      }
    }
  }
  for (let i = 0; i < values.length; i++) {
    const at = i * 4
    values[i] = seeThrough
      ? pixels[at + 3]
      : Math.round(0.2126 * pixels[at] + 0.7152 * pixels[at + 1] + 0.0722 * pixels[at + 2])
  }
  return values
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

/** Spreads a shape's places over its drawing; throws for a drawing with nothing in it. */
export function spreadOver (drawing: ShapeDrawing): ShapeTable {
  const { width, height } = drawing
  const values = maskOf(drawing)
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
  const square = Math.max(Math.sqrt(ink / 255 / SHAPE_POINTS), Math.sqrt(boxWidth * boxHeight / MAX_TRIES))
  const columns = Math.ceil(boxWidth / square)
  const rows = Math.ceil(boxHeight / square)
  const random = createRandom(SPREAD_SEED)
  const xs = new Float32Array(SHAPE_POINTS)
  const ys = new Float32Array(SHAPE_POINTS)
  let taken = 0
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const px = left + (column + nextRandom(random)) * square
      const py = top + (row + nextRandom(random)) * square
      const light = nextRandom(random) * 255
      if (px >= right + 1 || py >= bottom + 1 || values[Math.floor(py) * width + Math.floor(px)] <= light) continue
      const slot = taken < SHAPE_POINTS ? taken : Math.floor(nextRandom(random) * (taken + 1))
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
