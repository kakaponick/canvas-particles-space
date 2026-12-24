// Watches a film's frames as they are drawn and tells them in numbers (picture_numbers.ts). A frame is halved on the
// card until it is under twice the grid, laid into a sheet of small frames, and that sheet read back once it is
// full: a read back a frame would hold the drawing, one in SHEET_FRAMES does not, and the film's own canvas is never
// read. The card's errors are asked for as seldom, since asking waits for the card: a refused draw is told with the
// frames it lies between.
import { CELLS_ACROSS, createFilmNumbers, filmNumbersTold, motionBetween, percent, readFrameNumbers, type FilmPart, type FrameNumbers, type Motion } from './picture_numbers'
import type { SceneMeasure } from './scene_measure'

const SHEET_ACROSS = 8
const SHEET_FRAMES = SHEET_ACROSS * 8

const GL_ERRORS: Record<number, string> = {
  0x0500: 'INVALID_ENUM', 0x0501: 'INVALID_VALUE', 0x0502: 'INVALID_OPERATION', 0x0505: 'OUT_OF_MEMORY',
  0x0506: 'INVALID_FRAMEBUFFER_OPERATION', 0x9242: 'CONTEXT_LOST'
}

// Every error the card holds against a context since it was last asked: a context keeps one of each kind
export function glErrors (gl: WebGL2RenderingContext): string[] {
  const found: string[] = []
  for (let error = gl.getError(); error !== gl.NO_ERROR && found.length < 8; error = gl.getError()) found.push(GL_ERRORS[error] ?? String(error))
  return found
}

function canvasOf (width: number, height: number, options?: CanvasRenderingContext2DSettings) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false, ...options })
  if (ctx) ctx.imageSmoothingQuality = 'high'
  return { canvas, ctx }
}

// `errors` asks the player's contexts for theirs; `hear` is handed each frame's numbers in order
export function watchFrames (
  source: HTMLCanvasElement, errors: () => string[],
  hear: (frame: number, numbers: FrameNumbers, motion: Motion | null, laid: TileCells) => void
) {
  const columns = Math.min(CELLS_ACROSS, source.width)
  const rows = Math.max(1, Math.round(columns * source.height / source.width))
  const halves: ReturnType<typeof canvasOf>[] = []
  for (let width = source.width, height = source.height; width >= 2 * columns;) {
    width = Math.max(1, Math.round(width / 2))
    height = Math.max(1, Math.round(height / 2))
    halves.push(canvasOf(width, height))
  }
  const sheet = canvasOf(columns * SHEET_ACROSS, rows * SHEET_FRAMES / SHEET_ACROSS)
  // Read from a canvas of its own, so the sheet the frames are laid into stays on the card
  const read = canvasOf(sheet.canvas.width, sheet.canvas.height, { willReadFrequently: true })
  let cells = new Float32Array(columns * rows)
  let before = new Float32Array(columns * rows)
  const scratch = new Float32Array(columns * rows)
  let first = true
  const held: number[] = []
  const refused: string[] = []

  const flush = () => {
    if (held.length === 0 || !read.ctx) return
    read.ctx.drawImage(sheet.canvas, 0, 0)
    const data = read.ctx.getImageData(0, 0, read.canvas.width, read.canvas.height).data
    held.forEach((frame, slot) => {
      const left = slot % SHEET_ACROSS * columns
      const top = Math.floor(slot / SHEET_ACROSS) * rows
      const numbers = readFrameNumbers(data, read.canvas.width, left, top, columns, rows, cells, scratch)
      hear(frame, numbers, first ? null : motionBetween(before, cells, columns, rows), { cells, columns, rows })
      first = false
      ;[before, cells] = [cells, before]
    })
    const found = errors()
    if (found.length > 0) refused.push(`WebGL refused a call (${found.join(', ')}) by frame ${held[held.length - 1]}, after frame ${held[0] - 1}`)
    held.length = 0
  }
  const see = (frame: number) => {
    let from = source
    for (const half of halves) {
      half.ctx?.drawImage(from, 0, 0, half.canvas.width, half.canvas.height)
      from = half.canvas
    }
    const slot = held.length
    sheet.ctx?.drawImage(from, slot % SHEET_ACROSS * columns, Math.floor(slot / SHEET_ACROSS) * rows, columns, rows)
    held.push(frame)
    if (held.length === SHEET_FRAMES) flush()
  }
  return { see, flush, refused }
}

// A whole film watched as it is rendered: `draw` in place of the job's own, and what it was, in lines, at the end.
// `parts` are its shots or a reel's clips
export function watchFilm (
  canvas: HTMLCanvasElement, draw: (index: number) => unknown, errors: () => string[], fps: number, parts: readonly FilmPart[]
) {
  const numbers = createFilmNumbers()
  const watch = watchFrames(canvas, errors, (_frame, { light, black, white }, motion) => {
    numbers.light.push(light)
    numbers.black.push(black)
    numbers.white.push(white)
    numbers.moved.push(motion?.moved ?? 0)
    numbers.pace.push(motion?.pace ?? 0)
  })
  return {
    draw: async (index: number) => {
      await draw(index)
      watch.see(index)
    },
    told: () => {
      watch.flush()
      return [...watch.refused, ...filmNumbersTold(numbers, fps, parts)]
    }
  }
}

// What a preview knows of one of its frames beside the picture
export interface TileNumbers extends FrameNumbers {
  second: number
  // The share of the frame that changed since the one before it on the sheet; in a sheet of variants, since the
  // first variant's frame of the same second
  changed: number | null
  // The scene's particles as that frame left them (scene_measure.ts); null where no scene of particles drew it
  field: { particles: number, kinds: Record<string, number>, rushed: number, unfinite: number, momentum: number | null, fastest: number | null } | null
  refused: string[]
}
// A frame's cells, to tell another frame against
export interface TileCells { cells: Float32Array, columns: number, rows: number }

export const fieldOf = (measured: SceneMeasure): NonNullable<TileNumbers['field']> => {
  const { particles, kinds, rushed, unfinite, momentum, fastest } = measured.field
  return { particles, kinds: { ...kinds }, rushed, unfinite, momentum, fastest }
}

// The frames of a sheet, each read as it is laid there, so one full read back a frame is what it costs
export function watchTiles (source: HTMLCanvasElement, errors: () => string[]) {
  let heard: { numbers: FrameNumbers, motion: Motion | null, laid: TileCells } | null = null
  const watch = watchFrames(source, errors, (_frame, numbers, motion, laid) => {
    heard = { numbers, motion, laid: { ...laid, cells: laid.cells.slice() } }
  })
  return (frame: number, second: number, field: TileNumbers['field'], against?: TileCells) => {
    const before = watch.refused.length
    watch.see(frame)
    watch.flush()
    if (!heard) throw new Error('A 2D canvas is not available')
    const { numbers, motion, laid } = heard
    const changed = against ? motionBetween(against.cells, laid.cells, laid.columns, laid.rows).changed : motion?.changed ?? null
    return { tile: { ...numbers, second, changed, field, refused: watch.refused.slice(before) }, cells: laid }
  }
}

// Each frame of a sheet in a line; `names` go before the seconds in a sheet of variants
export function tilesTold (tiles: readonly TileNumbers[], names?: readonly string[]) {
  return tiles.map((tile, index) => {
    const { light, middle, black, white, changed, field, refused, second } = tile
    const parts = [
      middle ? `light ${percent(light)}, its middle at ${middle.map(share => share.toFixed(2)).join(', ')}` : 'black all over',
      ...(middle ? [`${percent(black)} black`] : []),
      ...(white > 0 ? [`${percent(white)} burnt to white`] : []),
      ...(changed === null ? [] : [`${percent(changed)} changed since ${names ? 'the first variant' : 'the frame before'}`])
    ]
    if (field && field.particles > 0) {
      const kinds = Object.entries(field.kinds).filter(([, count]) => count > 0).map(([kind, count]) => `${count} ${kind}`)
      parts.push(`particles: ${kinds.join(', ')}`)
      if (field.rushed > 0.001) parts.push(`${percent(field.rushed)} of them stepped too coarsely`)
      if (field.unfinite > 0) parts.push(`${field.unfinite} of them hold no number, a defect of the step`)
    }
    return `${names ? `${names[index]}, ` : ''}${Number(second.toFixed(2))} s: ${[...parts, ...refused].join('; ')}`
  })
}
