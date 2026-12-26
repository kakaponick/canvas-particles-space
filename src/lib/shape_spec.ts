// What a shape of the field is written as (Shape A, Shape B): words, an SVG path or a picture used as a mask.
// This module only reads the text, with no canvas and no network, so the agent API, films and the audit can
// check a shape anywhere; shape_table.ts turns one into the places its particles gather at.
//
//   'ТЫ'                    words, lines split by \n, in the title's look; the same as 'text:ТЫ'
//   'text:path:...'         words that begin with a prefix are written after text:
//   'path:M0 0 L10 0 ...'   an SVG path's data, filled; its own box sets its size
//   'image:films/f/x.svg'   a picture: its opaque part where it has any transparency, else its light
//   'points:films/<film>/stars.f32'  places in space, one after another as three little-endian 32-bit floats each: across,
//                           down and away from the viewer, in the shape's own unit, its height; a catalogue of
//                           stars or galaxies, each particle standing at one of them
//   'points:films/<film>/way.f32#ordered'  the same, the places kept in the file's order: with as
//                           many particles as places, particle n stands at place n, so a film says which particle a
//                           morph carries where, and when (shapeMine in step_claim.ts)
//   ''                      no shape: the field
import type { TitleStyle } from './title_sprite'

export type ShapeSpec =
  | { kind: 'text', text: string }
  | { kind: 'path', path: string }
  | { kind: 'image', src: string }
  | { kind: 'points', src: string, ordered: boolean }

// What of the title's style a shape's words are drawn in (title_sprite.ts): its face, capitals,
// weight, tracking and line spacing. Its size and glow are the title's own; a shape has its own size
export type ShapeLook = Pick<TitleStyle, 'font' | 'uppercase' | 'weight' | 'tracking' | 'lineHeight'>

/** The look as one text, which changes when what words are drawn in does. */
export const shapeLookKey = (look: ShapeLook) =>
  `${look.font} ${look.uppercase} ${look.weight} ${look.tracking} ${look.lineHeight}`

// The places a shape is spread over (shape_table.ts makes them): a texture of this many a side holds them
// (shape_census.ts)
export const SHAPE_SIDE = 256
export const SHAPE_POINTS = SHAPE_SIDE * SHAPE_SIDE
// The cells a side of the Hilbert curve over the square a shape's box stands in, along which its places are
// laid (shape_spread.ts) and a particle's claim is ranked (claimRank in field_step.ts): a cell is about a
// pixel of the drawn mask, and its index stays an exact float
export const SHAPE_CURVE = 1024

export interface ShapeTable {
  // Where each place stands, x, y then z, in the shape's own unit: its height is 1 and its middle at 0, y down,
  // z away from the viewer (0 but for a shape of places in space)
  points: Float32Array
  // How many places it holds (SHAPE_POINTS but for a shape too thin to take that many)
  count: number
  // The side of the square of the shape each place stands for, in the same unit: a particle is scattered
  // over it, so the shape is filled whatever the number of particles. 0 for a shape of places in space, whose
  // particles stand at them
  cell: number
  // Width over height
  aspect: number
}

// What ends the address of a file whose places keep its order
const ORDERED = '#ordered'

// The settings that hold a shape as it is written
export const SHAPE_KEYS = ['shapeA', 'shapeB'] as const
export type ShapeKey = typeof SHAPE_KEYS[number]
export const isShapeKey = (key: string): key is ShapeKey => (SHAPE_KEYS as readonly string[]).includes(key)

// The longest text a shape is written in, so a mistake cannot hand the page megabytes to draw
export const SHAPE_TEXT_LIMIT = 200_000

// An SVG path's data: its commands, numbers and separators, starting with a move
const PATH_DATA = /^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE+\-.,\s]*$/

/**
 * Reads a shape as it is written; null for no shape. Throws with what to write instead when the text is no
 * shape: an empty path or picture, or path data with something besides its commands and numbers.
 */
export function readShapeSpec (written: string): ShapeSpec | null {
  if (written.length > SHAPE_TEXT_LIMIT) throw new Error(`a shape is at most ${SHAPE_TEXT_LIMIT} characters, got ${written.length}`)
  const text = written.trim()
  if (text === '') return null
  if (text.startsWith('path:')) {
    const path = text.slice(5).trim()
    if (!PATH_DATA.test(path)) throw new Error('path: takes an SVG path\'s data, its commands (M L H V C S Q T A Z) and numbers, starting with M, e.g. "path:M0 0 L10 0 L5 9 Z"')
    return { kind: 'path', path }
  }
  if (text.startsWith('image:')) {
    const src = text.slice(6).trim()
    if (src === '') throw new Error('image: takes a picture\'s address: a data URL, a URL other pages may read, a file of the page or, through the film server and the film mode, a file of a film')
    return { kind: 'image', src }
  }
  if (text.startsWith('points:')) {
    const written = text.slice(7).trim()
    const ordered = written.endsWith(ORDERED)
    const src = ordered ? written.slice(0, -ORDERED.length) : written
    if (src === '') throw new Error('points: takes the address of a file of places in space, three little-endian 32-bit floats each (across, down, away, in the shape\'s height): a URL other pages may read, a file of the page or, through the film server and the film mode, a file of a film')
    return { kind: 'points', src, ordered }
  }
  // Words keep their own line breaks; a line that is only spaces is dropped when drawn
  const words = text.startsWith('text:') ? text.slice(5) : text
  return words.trim() === '' ? null : { kind: 'text', text: words }
}

/** A shape as it is kept: one that reads as none (spaces, 'text:' alone) is the field, ''. */
export function shapeOrField (written: string) {
  try {
    return readShapeSpec(written) === null ? '' : written
  } catch {
    return written
  }
}

/** Whether a shape as written is words, which the title's look draws (an unreadable one is not). */
export function drawnInLook (written: string) {
  try {
    return readShapeSpec(written)?.kind === 'text'
  } catch {
    return false
  }
}

/** Whether a text is a shape as written ('' included: the field). */
export function isShapeText (value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    readShapeSpec(value)
    return true
  } catch {
    return false
  }
}

/** The files the shapes name, pictures and places, for a film server that hands out files of its machine. */
export function shapePictures (written: Iterable<string>): string[] {
  const pictures = new Set<string>()
  for (const one of written) {
    try {
      const spec = readShapeSpec(one)
      if (spec?.kind === 'image' || spec?.kind === 'points') pictures.add(spec.src)
    } catch {
      // A shape that is no shape is told by the check that reads it
    }
  }
  return [...pictures]
}
