// A film's frames told in numbers (picture_numbers.ts) as they are drawn.
// - a frame is halved on the card to under twice the grid and laid into a sheet of small frames, read back once per
//   SHEET_FRAMES: a read back a frame would hold the drawing
// - the film's own canvas is never read
// - the card's errors are asked for as seldom, since asking waits for the card: a refused draw is told with the frames
//   it lies between
import { CELLS_ACROSS, createFilmNumbers, filmNumbersTold, motionBetween, percent, readFrameNumbers, type FilmPart, type FrameNumbers, type Motion } from './picture_numbers'
import type { SceneMeasure } from './scene_measure'
import { copyState, putState } from './state_copy'
import { layState, tellState, type BytesOut, type StateTree } from './state_file'

const SHEET_ACROSS = 8
const SHEET_FRAMES = SHEET_ACROSS * 8

const GL_ERRORS: Record<number, string> = {
  0x0500: 'INVALID_ENUM', 0x0501: 'INVALID_VALUE', 0x0502: 'INVALID_OPERATION', 0x0505: 'OUT_OF_MEMORY',
  0x0506: 'INVALID_FRAMEBUFFER_OPERATION', 0x9242: 'CONTEXT_LOST'
}

// Drains the context's errors: it keeps one of each kind since last asked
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
  // What one frame leaves for the next, which a render's copy takes
  const own = { cells: new Float32Array(columns * rows), before: new Float32Array(columns * rows), first: true, refused: [] as string[] }
  const scratch = new Float32Array(columns * rows)
  const held: number[] = []

  const flush = () => {
    if (held.length === 0 || !read.ctx) return
    read.ctx.drawImage(sheet.canvas, 0, 0)
    const data = read.ctx.getImageData(0, 0, read.canvas.width, read.canvas.height).data
    held.forEach((frame, slot) => {
      const left = slot % SHEET_ACROSS * columns
      const top = Math.floor(slot / SHEET_ACROSS) * rows
      const numbers = readFrameNumbers(data, read.canvas.width, left, top, columns, rows, own.cells, scratch)
      hear(frame, numbers, own.first ? null : motionBetween(own.before, own.cells, columns, rows), { cells: own.cells, columns, rows })
      own.first = false
      ;[own.before, own.cells] = [own.cells, own.before]
    })
    const found = errors()
    if (found.length > 0) own.refused.push(`WebGL refused a call (${found.join(', ')}) by frame ${held[held.length - 1]}, after frame ${held[0] - 1}`)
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
  return { see, flush, own }
}

// Call the returned `draw` in place of the job's own; `told` gives the film in lines at the end. `parts` are its shots
// or a reel's clips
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
    // What is heard so far as a copy of the render tells it, and such a copy heard on from
    tell: (out: BytesOut): StateTree => {
      watch.flush()
      return tellState(copyState([numbers, watch.own]), out)
    },
    goOn: (tree: StateTree, bytes: Uint8Array) => putState(layState(tree, bytes, copyState([numbers, watch.own]))),
    told: () => {
      watch.flush()
      return [...watch.own.refused, ...filmNumbersTold(numbers, fps, parts)]
    }
  }
}

export interface TileNumbers extends FrameNumbers {
  second: number
  // Share changed since the sheet's frame before; in a sheet of variants, since the first variant's frame of the same
  // second
  changed: number | null
  // From scene_measure.ts; null where no scene of particles drew the frame
  field: { particles: number, kinds: Record<string, number>, rushed: number, unfinite: number, momentum: number | null, fastest: number | null } | null
  refused: string[]
}
export interface TileCells { cells: Float32Array, columns: number, rows: number }

export const fieldOf = (measured: SceneMeasure): NonNullable<TileNumbers['field']> => {
  const { particles, kinds, rushed, unfinite, momentum, fastest } = measured.field
  return { particles, kinds: { ...kinds }, rushed, unfinite, momentum, fastest }
}

// Reads each frame as it is laid on the sheet: a full read back a frame
export function watchTiles (source: HTMLCanvasElement, errors: () => string[]) {
  let heard: { numbers: FrameNumbers, motion: Motion | null, laid: TileCells } | null = null
  const watch = watchFrames(source, errors, (_frame, numbers, motion, laid) => {
    heard = { numbers, motion, laid: { ...laid, cells: laid.cells.slice() } }
  })
  return (frame: number, second: number, field: TileNumbers['field'], against?: TileCells) => {
    const before = watch.own.refused.length
    watch.see(frame)
    watch.flush()
    if (!heard) throw new Error('A 2D canvas is not available')
    const { numbers, motion, laid } = heard
    const changed = against ? motionBetween(against.cells, laid.cells, laid.columns, laid.rows).changed : motion?.changed ?? null
    return { tile: { ...numbers, second, changed, field, refused: watch.own.refused.slice(before) }, cells: laid }
  }
}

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
