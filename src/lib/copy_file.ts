// A copy of what the graphics card keeps between frames as it goes to a file: the copies the renderer and the field take
// (RendererCopy, FieldCopy) are walked as they stand, so what joins one of them is in the file with no word here. A picture
// (CopyTarget) and a buffer are read back whole, a copy of numbers told as its tree (state_file.ts), and a number, a word
// or a list as it is. Laid back, each picture and buffer goes up into one of the scene's own that takes it (copyTarget,
// copyBuffer), and the scene puts the whole back as it does a copy it took itself.
import { copyBuffer, copyBytes, copyTarget, dropTarget, type CopyTarget } from './field_feedback'
import { LAID_AGAIN, type RendererCopy } from './particle_renderer'
import type { Scene, SceneCopy } from './scene'
import { layBytes, layState, tellState, type BytesOut, type StateNames, type StateTree } from './state_file'
import type { StateCopy } from './state_copy'
import { TEXTURE_UNITS } from './texture_units'

// Milliseconds between two asks whether the card is done with a copy's reading
const ASK_MS = 4

interface HeldBuffer { buffer: WebGLBuffer | null, bytes: number }

// The bytes a number of a picture takes, by what it is read as
const BYTES_OF = { bytes: 1, halves: 2, floats: 4 }

// ['state', its tree], ['picture', wide, tall, its format, what it was read as, where its bytes begin],
// ['buffer', its bytes, where they begin], ['list', values], ['object', keys, values], ['number', one JSON has no word for]
export type CardNode = number | string | boolean | null | [string, ...unknown[]]

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isPicture = (value: unknown): value is CopyTarget => isObject(value) && 'framebuffer' in value && 'texture' in value
const isBuffer = (value: unknown): value is HeldBuffer => isObject(value) && 'buffer' in value && 'bytes' in value
const isState = (value: unknown): value is StateCopy => isObject(value) && 'roots' in value && 'bytes' in value

// What is asked of the card and not yet here: a buffer of its own the bytes are copied to, and where they go
interface Asked { buffer: WebGLBuffer | null, into: Uint8Array }

function ask (gl: WebGL2RenderingContext, bytes: number, out: BytesOut, asked: Asked[], usage: number) {
  const into = new Uint8Array(bytes)
  const buffer = gl.createBuffer()
  gl.bindBuffer(usage, buffer)
  gl.bufferData(usage, Math.max(bytes, 4), gl.STREAM_READ)
  asked.push({ buffer, into })
  return layBytes(out, into)
}

// Whether a card gives half floats as they are, asked of it once: the asking waits for all it was handed
const givesHalves = new WeakMap<WebGL2RenderingContext, boolean>()
function readsHalves (gl: WebGL2RenderingContext) {
  let gives = givesHalves.get(gl)
  if (gives === undefined) {
    gives = gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE) === gl.HALF_FLOAT && gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT) === gl.RGBA
    givesHalves.set(gl, gives)
  }
  return gives
}

function tellPicture (gl: WebGL2RenderingContext, { framebuffer, width, height, format }: CopyTarget, out: BytesOut, asked: Asked[]): CardNode {
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  // Half floats as they are where the card gives them so, or as floats, which hold each exactly
  const as = format === gl.RGBA8 ? 'bytes' : format === gl.RGBA16F && readsHalves(gl) ? 'halves' : 'floats'
  const from = ask(gl, width * height * 4 * BYTES_OF[as], out, asked, gl.PIXEL_PACK_BUFFER)
  gl.readPixels(0, 0, width, height, gl.RGBA, as === 'bytes' ? gl.UNSIGNED_BYTE : as === 'halves' ? gl.HALF_FLOAT : gl.FLOAT, 0)
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return ['picture', width, height, format === gl.RGBA8 ? 'RGBA8' : format === gl.R16F ? 'R16F' : format === gl.RGBA32F ? 'RGBA32F' : 'RGBA16F', as, from]
}

function layPicture (gl: WebGL2RenderingContext, node: CardNode[], bytes: Uint8Array, held: CopyTarget | null): CopyTarget {
  const [, width, height, format, as, from] = node as unknown as [string, number, number, 'RGBA8' | 'R16F' | 'RGBA16F' | 'RGBA32F', keyof typeof BYTES_OF, number]
  const target = copyTarget(gl, held, width, height, gl[format])
  const own = bytes.slice(from, from + width * height * 4 * BYTES_OF[as])
  let pixels: Uint8Array | Uint16Array | Float32Array = as === 'bytes' ? own : as === 'halves' ? new Uint16Array(own.buffer) : new Float32Array(own.buffer)
  // Read with four numbers a pixel, of which this format has the first
  if (format === 'R16F') pixels = pixels.filter((_: number, at: number) => at % 4 === 0)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.make)
  gl.bindTexture(gl.TEXTURE_2D, target.texture)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, format === 'R16F' ? gl.RED : gl.RGBA, as === 'bytes' ? gl.UNSIGNED_BYTE : as === 'halves' ? gl.HALF_FLOAT : gl.FLOAT, pixels)
  gl.bindTexture(gl.TEXTURE_2D, null)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  return target
}

function tellCard (gl: WebGL2RenderingContext, value: unknown, out: BytesOut, asked: Asked[], names: StateNames): CardNode {
  if (isState(value)) return ['state', tellState(value, out, names)]
  if (isPicture(value)) return tellPicture(gl, value, out, asked)
  if (isBuffer(value)) {
    const from = ask(gl, value.bytes, out, asked, gl.COPY_WRITE_BUFFER)
    copyBytes(gl, value.buffer, asked[asked.length - 1].buffer, value.bytes)
    return ['buffer', value.bytes, from]
  }
  if (Array.isArray(value)) return ['list', value.map(item => tellCard(gl, item, out, asked, names))]
  if (isObject(value)) return ['object', Object.keys(value), Object.values(value).map(item => tellCard(gl, item, out, asked, names))]
  if (typeof value === 'number') return Number.isFinite(value) && !Object.is(value, -0) ? value : ['number', Object.is(value, -0) ? '-0' : String(value)]
  return value as string | boolean | null
}

// What a node of a file tells, `mine` what the scene's own copy holds in its place, whose pictures and buffers it takes
function layCard (gl: WebGL2RenderingContext, node: CardNode, bytes: Uint8Array, mine: unknown, names: StateNames): unknown {
  if (!Array.isArray(node)) return node
  const [kind, first, second] = node as [string, unknown, unknown]
  if (kind === 'number') return Number(first)
  if (kind === 'state') {
    // Laid over nothing they would come back into objects no one reads
    if (!isState(mine)) throw new Error('the file of a copy holds numbers this scene has no place for: it has not opened what they are of')
    return layState(first as StateTree, bytes, mine, names)
  }
  if (kind === 'picture') return layPicture(gl, node as CardNode[], bytes, isPicture(mine) ? mine : null)
  if (kind === 'buffer') {
    const size = first as number
    const held = copyBuffer(gl, isBuffer(mine) ? mine : null, size)
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, held.buffer)
    gl.bufferSubData(gl.COPY_WRITE_BUFFER, 0, bytes, second as number, size)
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, null)
    return held
  }
  if (kind === 'list') return (first as CardNode[]).map((item, at) => layCard(gl, item, bytes, Array.isArray(mine) ? mine[at] : null, names))
  const keys = first as string[]
  const laid: Record<string, unknown> = {}
  keys.forEach((key, at) => { laid[key] = layCard(gl, (second as CardNode[])[at], bytes, isObject(mine) ? mine[key] : null, names) })
  return laid
}

/** A SceneCopy as a file holds it: its numbers, and what the card held. The title is not in it */
export interface PackedScene {
  // Whether the numbers are a second view's too, whose parts the scene is to have before it takes them (Scene.openSecond)
  second: boolean
  numbers: StateTree
  gpu: CardNode
}

/**
 * Tells a copy of `scene`, whose context `gl` is, its bytes laid into `out`; without the trails and the lines unless `light`
 * (LAID_AGAIN). The card is asked for what it holds and never waited for: `out` is whole once `come` settles, the scene drawing
 * on meanwhile, and the copy may be written over as soon as this returns.
 */
export function packScene (gl: WebGL2RenderingContext, scene: Scene, copy: SceneCopy, out: BytesOut, light: boolean): { packed: PackedScene, come: Promise<void> } {
  const dark = light ? {} : Object.fromEntries(LAID_AGAIN.map(key => [key, null]))
  const gpu = { ...copy.gpu, ...dark, second: copy.gpu?.second ? { ...copy.gpu.second, ...dark } : null }
  const asked: Asked[] = []
  const packed = { second: copy.second !== null, numbers: tellState(copy.numbers, out, scene.names), gpu: tellCard(gl, gpu, out, asked, scene.names) }
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
  const collect = async () => {
    while (fence && !gl.isContextLost() && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise(resolve => setTimeout(resolve, ASK_MS))
    if (gl.isContextLost()) throw new Error('the graphics card was taken away while a copy of the scene was read')
    gl.deleteSync(fence)
    for (const { buffer, into } of asked) {
      gl.bindBuffer(gl.COPY_READ_BUFFER, buffer)
      gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, into)
      gl.bindBuffer(gl.COPY_READ_BUFFER, null)
      gl.deleteBuffer(buffer)
    }
  }
  return { packed, come: collect() }
}

/** Lays what a file tells into `copy`, one just taken of `scene`, for scene.load to take: `scene` is of the same settings and
 *  size, and was handed the same things */
export function unpackScene (gl: WebGL2RenderingContext, scene: Scene, copy: SceneCopy, packed: PackedScene, bytes: Uint8Array) {
  const mine = copy.gpu
  if (!mine) return
  const laid = layCard(gl, packed.gpu, bytes, mine, scene.names) as RendererCopy
  for (const key of LAID_AGAIN) if (!laid[key]) dropTarget(gl, mine[key])
  copy.gpu = laid
  copy.numbers = layState(packed.numbers, bytes, copy.numbers, scene.names)
  copy.bytes = laid.bytes + copy.numbers.bytes
}
