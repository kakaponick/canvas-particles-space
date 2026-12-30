// A film's frames told in numbers (picture_numbers.ts) as they are drawn.
// - a frame is shrunk to the grid by a context of its own (createShrink) and laid into a sheet of small frames, read back once
//   per SHEET_FRAMES: a read back a frame would hold the drawing. Shrunk through 2D canvases, a half at a time, it took two
//   fifths of a 1080p render's time
// - the film's own canvas is never read
// - the card's errors are asked for as seldom, since asking waits for the card: a refused draw is told with the frames
//   it lies between
import { CELLS_ACROSS, createFilmNumbers, filmNumbersTold, motionBetween, percent, readFrameNumbers, type FilmPart, type FrameNumbers, type Motion } from './picture_numbers'
import { fail } from './agent_values'
import { finishProgram, startProgram } from './gl_program'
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

const COVER = `#version 300 es
  void main () {
    gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
  }
`
// A cell of the grid from the frame's level of under twice its width, whose texels are the means of what they cover: the
// filter takes the rest. Rows go top down, as the canvas hands them over and as they are read
const SHRINK = `#version 300 es
  precision highp float;
  uniform sampler2D u_frame;
  uniform vec4 u_place;   // the frame's corner on the sheet and its size there
  uniform float u_level;
  out vec4 cell;
  void main () {
    cell = vec4(textureLod(u_frame, (gl_FragCoord.xy - u_place.xy) / u_place.zw, u_level).rgb, 1.0);
  }
`

interface Shrink {
  fits: (width: number, height: number, columns: number, rows: number) => boolean
  lay: (source: HTMLCanvasElement, slot: number) => void
  // The sheet's first `count` frames, RGBA from the top row, SHEET_ACROSS to a row
  read: (count: number) => Uint8Array
  drop: () => void
}

function createShrink (width: number, height: number, columns: number, rows: number): Shrink {
  const gl = document.createElement('canvas').getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false })
  const program = gl && finishProgram(gl, startProgram(gl, COVER, SHRINK, {}))
  if (!gl || !program) return fail('WebGL 2 is not available, so a film cannot be told in numbers')
  const texture = (levels: number, wide: number, tall: number) => {
    const made = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, made)
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, wide, tall)
    return made
  }
  const sheet = texture(1, columns * SHEET_ACROSS, rows * SHEET_FRAMES / SHEET_ACROSS)
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0)
  const level = Math.max(Math.floor(Math.log2(width / columns)), 0)
  // The frame, bound from here on
  texture(level + 1, width, height)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.useProgram(program)
  gl.uniform1f(gl.getUniformLocation(program, 'u_level'), level)
  const place = gl.getUniformLocation(program, 'u_place')
  return {
    fits: (...size) => !gl.isContextLost() && [width, height, columns, rows].every((side, at) => side === size[at]),
    lay (source, slot) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.generateMipmap(gl.TEXTURE_2D)
      const left = slot % SHEET_ACROSS * columns
      const top = Math.floor(slot / SHEET_ACROSS) * rows
      gl.viewport(left, top, columns, rows)
      gl.uniform4f(place, left, top, columns, rows)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    read (count) {
      const data = new Uint8Array(columns * SHEET_ACROSS * rows * Math.ceil(count / SHEET_ACROSS) * 4)
      gl.readPixels(0, 0, columns * SHEET_ACROSS, rows * Math.ceil(count / SHEET_ACROSS), gl.RGBA, gl.UNSIGNED_BYTE, data)
      return data
    },
    drop: () => gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

// One film is drawn at a time (exclusively), so one stands at a time, until the film is over (dropWatch)
let shrink: Shrink | null = null
export function dropWatch () {
  shrink?.drop()
  shrink = null
}
function shrinkOf (width: number, height: number, columns: number, rows: number) {
  if (!shrink?.fits(width, height, columns, rows)) {
    dropWatch()
    shrink = createShrink(width, height, columns, rows)
  }
  return shrink as Shrink
}

// `errors` asks the player's contexts for theirs; `hear` is handed each frame's numbers in order
export function watchFrames (
  source: HTMLCanvasElement, errors: () => string[],
  hear: (frame: number, numbers: FrameNumbers, motion: Motion | null, laid: TileCells) => void
) {
  const columns = Math.min(CELLS_ACROSS, source.width)
  const rows = Math.max(1, Math.round(columns * source.height / source.width))
  // What one frame leaves for the next, which a render's copy takes
  const own = { cells: new Float32Array(columns * rows), before: new Float32Array(columns * rows), first: true, refused: [] as string[] }
  const scratch = new Float32Array(columns * rows)
  const held: number[] = []

  const flush = () => {
    if (held.length === 0) return
    const data = shrinkOf(source.width, source.height, columns, rows).read(held.length)
    held.forEach((frame, slot) => {
      const left = slot % SHEET_ACROSS * columns
      const top = Math.floor(slot / SHEET_ACROSS) * rows
      const numbers = readFrameNumbers(data, columns * SHEET_ACROSS, left, top, columns, rows, own.cells, scratch)
      hear(frame, numbers, own.first ? null : motionBetween(own.before, own.cells, columns, rows), { cells: own.cells, columns, rows })
      own.first = false
      ;[own.before, own.cells] = [own.cells, own.before]
    })
    const found = errors()
    if (found.length > 0) own.refused.push(`WebGL refused a call (${found.join(', ')}) by frame ${held[held.length - 1]}, after frame ${held[0] - 1}`)
    held.length = 0
  }
  const see = (frame: number) => {
    shrinkOf(source.width, source.height, columns, rows).lay(source, held.length)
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
    if (!heard) throw new Error('The frame was not read')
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
