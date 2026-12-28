// A shape of the field (Shape A, Shape B; shape_spec.ts says how one is written) turned into the places its particles
// gather at: drawn on a 2D canvas, its places spread over the drawing (shape_spread.ts) by a worker of its own
// (shape_worker.ts), so the scene's frames do not wait. Words are drawn as the title is (title_draw.ts), in its look as
// it stands; a picture is read as a film's are (picture.ts). A file of places in space ('points:') is not drawn: the
// worker takes its places as they are.
//
// The scene reads no network and no window: the page makes a table when a shape first shows, a film's render every one
// it names before its first frame, and each hands it to scene.setShape, as a planet's map. Drawing one holds the main
// thread a few milliseconds, once per shape; the worker reads its pixels back.
import { readPicture } from './picture'
import { readShapeSpec, type ShapeLook, type ShapeSpec, type ShapeTable } from './shape_spec'
import type { ShapeReading } from './shape_spread'
import type { ShapeWork } from './shape_worker'
import { renderTitleSprite, waitForTitleFont } from './title_draw'

// The longest side a path or a picture is drawn at, and the width of a word's widest line, pixels: fine
// enough for a word's serifs at the height of a 4K frame, small enough to spread in a few tens of milliseconds
const MASK_SIDE = 1024
// The blank margin round a drawn path or picture, pixels, so its anti-aliased edge is drawn whole (the
// title's sprite leaves its own)
const MASK_MARGIN = 8

interface Drawn {
  canvas: HTMLCanvasElement
  reading: ShapeReading
}

// A shape's drawing is read back, so the processor draws it (`willReadFrequently`): left to itself the browser draws on the
// card or not as it sees fit, a letter's edge comes out otherwise from one run to the next, and with it every place
function canvasOf (width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('a 2D canvas is not available to draw the shape in')
  return ctx
}

async function drawText (text: string, look: ShapeLook, fontTimeoutMs: number): Promise<Drawn> {
  const style = { ...look, text, size: 1, maxWidth: MASK_SIDE, haloRadius: 0, haloStreak: 1 }
  await waitForTitleFont(style, fontTimeoutMs)
  const { canvas, width } = renderTitleSprite(style, MASK_SIDE, 1, true)
  if (width === 0) throw new Error('the shape draws nothing')
  return { canvas, reading: { read: 'red', drawn: [0, 0, canvas.width, canvas.height] } }
}

function drawPath (data: string): Drawn {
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
  const ctx = canvasOf(width, height)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, width, height)
  ctx.translate(MASK_MARGIN - box.x * scale, MASK_MARGIN - box.y * scale)
  ctx.scale(scale, scale)
  ctx.fillStyle = '#f00'
  ctx.fill(new Path2D(data))
  return { canvas: ctx.canvas, reading: { read: 'red', drawn: [0, 0, width, height] } }
}

async function drawPicture (src: string, urls: Record<string, string>): Promise<Drawn> {
  let picture: ImageBitmap
  try {
    picture = await readPicture(src, urls)
  } catch (error) {
    throw new Error(`image: ${error instanceof Error ? error.message : String(error)}`)
  }
  const scale = (MASK_SIDE - 2 * MASK_MARGIN) / Math.max(picture.width, picture.height, 1)
  const drawnWidth = Math.max(1, Math.round(picture.width * scale))
  const drawnHeight = Math.max(1, Math.round(picture.height * scale))
  const ctx = canvasOf(drawnWidth + 2 * MASK_MARGIN, drawnHeight + 2 * MASK_MARGIN)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(picture, MASK_MARGIN, MASK_MARGIN, drawnWidth, drawnHeight)
  picture.close()
  return { canvas: ctx.canvas, reading: { read: 'picture', drawn: [MASK_MARGIN, MASK_MARGIN, MASK_MARGIN + drawnWidth, MASK_MARGIN + drawnHeight] } }
}

// The worker that spreads the places, made with the first shape; each drawing goes with a number of its own
let worker: Worker | null = null
let asked = 0
const waiting = new Map<number, { resolve: (table: ShapeTable) => void, reject: (error: Error) => void }>()

function workAway (work: ShapeWork, handed: Transferable): Promise<ShapeTable> {
  if (!worker) {
    worker = new Worker(new URL('./shape_worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<{ id: number, table?: ShapeTable, error?: string }>) => {
      const { id, table, error } = event.data
      const one = waiting.get(id)
      waiting.delete(id)
      if (table) one?.resolve(table)
      else one?.reject(new Error(error ?? 'the shape could not be spread'))
    }
  }
  const id = ++asked
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject })
    worker?.postMessage({ id, ...work }, [handed])
  })
}

async function spreadAway ({ canvas, reading }: Drawn): Promise<ShapeTable> {
  const picture = await createImageBitmap(canvas)
  return workAway({ picture, reading }, picture)
}

async function readPlaces (src: string, ordered: boolean, urls: Record<string, string>): Promise<ShapeTable> {
  let file: ArrayBuffer
  try {
    const response = await fetch(urls[src] ?? src)
    if (!response.ok) throw new Error(`the answer was ${response.status}`)
    file = await response.arrayBuffer()
  } catch (error) {
    throw new Error(`points: the file "${src}" cannot be read (${error instanceof Error ? error.message : String(error)})`)
  }
  try {
    return await workAway({ file, ordered }, file)
  } catch (error) {
    throw new Error(`points: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/**
 * Makes the table of a shape as it is written (shape_spec.ts). Words are drawn in `look`, the title's as it
 * stands, and wait for their face at most `fontTimeoutMs`; `urls` gives the address a picture is read at,
 * for a film server that hands out files of its own machine. Throws with what is wrong for a shape that
 * cannot be drawn.
 */
export async function makeShapeTable (
  written: string, look: ShapeLook, urls: Record<string, string> = {}, fontTimeoutMs = 3000
): Promise<ShapeTable> {
  const spec: ShapeSpec | null = readShapeSpec(written)
  if (!spec) throw new Error('an empty shape is the field: it has no table')
  if (spec.kind === 'points') return readPlaces(spec.src, spec.ordered, urls)
  const drawn = spec.kind === 'text'
    ? await drawText(spec.text, look, fontTimeoutMs)
    : spec.kind === 'path' ? drawPath(spec.path) : await drawPicture(spec.src, urls)
  return spreadAway(drawn)
}
