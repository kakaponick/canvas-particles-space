// Captions of a film, drawn over a finished frame on a 2D canvas: lines of text at a place on the frame,
// or a label with a line pointing at the black hole's shadow or its Einstein ring, wherever the camera
// has put them. The text is what popular science is written in: raised and lowered parts, stressed terms,
// numbers read from the film as it plays, Greek and mathematics, words that arrive one at a time.
import { TITLE_FONTS } from './title_sprite'
import type { CompositeSettings } from './particle_renderer'
import { shadowScaleAt } from './kerr_shadow'
import { MIN_CONTRAST, PLATE_CONTRAST, captionAlpha, captionValue, type FilmCaption, type FilmNumber, type FilmPlace, type FilmPlan, type FilmPoint } from './film'

// What captions need of the frame: where the black hole and the camera stand, for a caption that points
export type CaptionFrame = Pick<CompositeSettings, 'letterbox' | 'cameraZoom' | 'holeX' | 'holeY' | 'horizon' | 'einstein' |
  'companionRadius' | 'companionX' | 'companionY' | 'shakeX' | 'shakeY' | 'zoomX' | 'zoomY' | 'shadowShape' | 'spinAxis'>
import { captionLetters, writeNumber, type CaptionRun } from './caption_text'
import { sheetAroundPoint, sheetPoint, sheetSpacePoint, type GridSettings } from './space_grid'
import { MARK_POINTS, MARK_ROW_LIGHT, MARK_ROW_STRAIGHT, lightPoint, markPoint, type SheetMarks } from './sheet_marks'
import { PLATFORMS, zonesOnFrame, type PlatformName, type PlatformZone } from './platform_zones'

const LINE_HEIGHT = 1.3
// Shares of the frame's short side: room kept from the frame's edges, and how far a label stands from
// what it points at
const SAFE_MARGIN = 0.06
const LABEL_REACH = 0.09
// Gap between a pointer line and the letters it leads to, in letter heights
const LABEL_GAP = 0.5
// A raised or lowered part: its letters as a share of the line's, and how far it leaves the line, in the
// line's letter heights
const SCRIPT_SIZE = 0.62
const RAISED = -0.34
const LOWERED = 0.2
// The faces behind the one a caption asks for: text with Greek, mathematics, the signs of the sky. They are
// bundled, so a letter the caption's own face lacks is the same letter on every machine
const BEHIND = '"Noto Sans", "Noto Sans Math", "Noto Sans Symbols", system-ui, sans-serif'

// What crowds the words of a film, found as its frames are drawn: two captions on one another, a stroke of a
// shape through a caption, a platform's interface over one, or a picture too bright under one to read it.
// The film's shapes hand over the strokes of each frame (drawGraphics), the captions check their blocks
// against them, against each other and against the platforms' places, and measure the light under them a
// few times a second (CONTRAST_RATE); each meeting is kept once with the first and last second it was seen
// at, a faint caption with the worst it read at, for the preview, the render and the review to print
export interface FrameCrowd {
  strokes: { graphic: number, what: string, points: (readonly [number, number])[] }[]
  found: Map<string, { what: string, from: number, to: number }>
  faint: Map<number, { name: string, worst: number, cure: string, from: number, to: number }>
  // The last slot of CONTRAST_RATE each caption's light was measured in
  measured: Map<number, number>
}

export const createCrowd = (): FrameCrowd => ({ strokes: [], found: new Map(), faint: new Map(), measured: new Map() })

// What was found, one to a line, its seconds moved on by `shift`: a reel's clip tells them in the reel's seconds
export function crowdNotes (crowd: FrameCrowd, shift = 0): string[] {
  const moved = (second: number) => Number((second + shift).toFixed(2))
  const when = (from: number, to: number) => from === to ? `at ${moved(from)}` : `${moved(from)}-${moved(to)}`
  return [
    ...[...crowd.found.values()].map(({ what, from, to }) => `${what}, ${when(from, to)} s`),
    ...[...crowd.faint.values()].map(({ name, worst, cure, from, to }) =>
      `${name} reads at ${worst.toFixed(1)}:1 over the picture under it, ${when(from, to)} s; ${MIN_CONTRAST}:1 is the least: ${cure}`)
  ]
}

// The darkest an automatic plate gets (the contrasts it answers to are MIN_CONTRAST and PLATE_CONTRAST in
// film.ts), and how many times a second of the film the light is measured for the note alone
const MAX_AUTO_PLATE = 0.85
const CONTRAST_RATE = 4
// The share of the picture under the words, brightest first, the plate answers to: the brightest tenth
const BRIGHT_SHARE = 0.1
// The picture is measured on a copy this many cells wide, its height in proportion: a cell of 17 px of a 1080
// px frame averages out the stars and keeps a lit line of the sheet
const LIGHT_COLUMNS = 64

// The light of each cell of the frame as the eye weighs it (relative luminance, linear), measured on a small
// copy made on the graphics card and read from a canvas of its own: the frame's own canvas is never read
// back, so it stays on the card
interface FrameLight { cells: Float32Array, columns: number, rows: number, width: number, height: number }
let lightCopy: HTMLCanvasElement | null = null
let lightRead: HTMLCanvasElement | null = null
const LINEAR = Float32Array.from({ length: 256 }, (_, value) => {
  const share = value / 255
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
})
const luminance = (red: number, green: number, blue: number) => 0.2126 * LINEAR[red] + 0.7152 * LINEAR[green] + 0.0722 * LINEAR[blue]
const colorLight = (color: string) => luminance(parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16))

// The rounded block last drawn (fillRounded), kept since a plate stands for seconds
let rounded: HTMLCanvasElement | null = null
let roundedAs = ''

/**
 * Fills a rounded block in the canvas's fill colour, a plain one, by way of a small canvas the processor draws. Its path filled on the
 * film's own canvas left a line a pixel wide, a fifth to a quarter darker, round everything drawn since the picture, on
 * the driver a pod draws by (an RTX A4000 under Vulkan).
 */
export function fillRounded (ctx: CanvasRenderingContext2D, left: number, top: number, width: number, height: number, radius: number) {
  const x = Math.floor(left)
  const y = Math.floor(top)
  const as = [left - x, top - y, width, height, radius, ctx.fillStyle].join(' ')
  rounded ??= document.createElement('canvas')
  if (as !== roundedAs) {
    // A size given anew clears the canvas; a pixel is left round the block for its soft edge
    rounded.width = Math.ceil(width) + 3
    rounded.height = Math.ceil(height) + 3
    const block = rounded.getContext('2d', { willReadFrequently: true })
    if (!block) return
    block.fillStyle = ctx.fillStyle
    block.beginPath()
    block.roundRect(1 + left - x, 1 + top - y, width, height, radius)
    block.fill()
    roundedAs = as
  }
  ctx.drawImage(rounded, x - 1, y - 1)
}

// The grid of the last frame measured, its cells kept for the next frame of the same shape
let measured: FrameLight | null = null
const sizeTo = (canvas: HTMLCanvasElement, width: number, height: number) => {
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
}

function measureLight (ctx: CanvasRenderingContext2D): FrameLight | null {
  const frame = ctx.canvas
  const columns = LIGHT_COLUMNS
  const rows = Math.max(1, Math.round(columns * frame.height / frame.width))
  lightCopy ??= document.createElement('canvas')
  lightRead ??= document.createElement('canvas')
  sizeTo(lightCopy, columns, rows)
  sizeTo(lightRead, columns, rows)
  const copy = lightCopy.getContext('2d')
  const read = lightRead.getContext('2d', { willReadFrequently: true })
  if (!copy || !read) return null
  copy.imageSmoothingEnabled = true
  copy.imageSmoothingQuality = 'high'
  // A frame with see-through parts leaves nothing of the last one behind
  copy.clearRect(0, 0, columns, rows)
  copy.drawImage(frame, 0, 0, columns, rows)
  read.drawImage(lightCopy, 0, 0)
  const data = read.getImageData(0, 0, columns, rows).data
  if (!measured || measured.cells.length !== columns * rows) measured = { cells: new Float32Array(columns * rows), columns, rows, width: 0, height: 0 }
  measured.rows = rows
  measured.width = frame.width
  measured.height = frame.height
  const cells = measured.cells
  for (let cell = 0; cell < cells.length; cell++) cells[cell] = luminance(data[cell * 4], data[cell * 4 + 1], data[cell * 4 + 2])
  return measured
}

// The light of the brightest tenth of the picture under a block of the frame
const under = new Float32Array(LIGHT_COLUMNS * LIGHT_COLUMNS * 4)
function brightUnder (light: FrameLight, block: Block) {
  const left = Math.max(0, Math.floor(block.left / light.width * light.columns))
  const right = Math.min(light.columns, Math.ceil(block.right / light.width * light.columns))
  const top = Math.max(0, Math.floor(block.top / light.height * light.rows))
  const bottom = Math.min(light.rows, Math.ceil(block.bottom / light.height * light.rows))
  let count = 0
  for (let row = top; row < bottom; row++) {
    for (let column = left; column < right && count < under.length; column++) under[count++] = light.cells[row * light.columns + column]
  }
  if (count === 0) return 0
  const sorted = under.subarray(0, count).sort()
  return sorted[Math.min(count - 1, Math.floor(count * (1 - BRIGHT_SHARE)))]
}

// A dark plate of share `plate` laid over the picture darkens its colour by that share, and its light as the
// colour's 2.2th power (sRGB's curve, near enough)
const platedLight = (light: number, plate: number) => light * (1 - plate) ** 2.2
const contrastOf = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

// The plate that brings light words to PLATE_CONTRAST over a picture whose brightest tenth is `bright`
function autoPlate (text: number, bright: number) {
  const most = (text + 0.05) / PLATE_CONTRAST - 0.05
  // Dark words would only lose by a dark plate
  if (most <= 0 || bright <= most) return 0
  return Math.min(MAX_AUTO_PLATE, 1 - (most / bright) ** (1 / 2.2))
}

// What would make a faint caption read: dark words are not helped by a dark plate, an automatic plate at its
// darkest has nothing more to give, and any other caption is helped by one
const FAINT_CURES = {
  dark: 'a dark plate cannot help dark words; lighter words, or a darker place',
  darkest: 'its plate is at its darkest; a darker place',
  plate: '"plate": "auto" darkens it as much as it needs'
}

function noteFaint (crowd: FrameCrowd, index: number, name: string, contrast: number, cure: string, time: number) {
  const second = Number(time.toFixed(2))
  const seen = crowd.faint.get(index)
  if (!seen) {
    crowd.faint.set(index, { name, worst: contrast, cure, from: second, to: second })
    return
  }
  seen.to = second
  if (contrast < seen.worst) {
    seen.worst = contrast
    seen.cure = cure
  }
}

// A share of a letter's height the blocks may touch by before they count as on one another: the room a
// descender or an accent takes outside its line
const CROWD_SLACK = 0.15

// The places of a film's platforms on its frame (zonesOnFrame), worked out again only when the platforms or the
// frame's shape change, so the frames of a film read the same list
const NO_PLATFORMS: readonly PlatformName[] = []
const zoneCache: { platforms: readonly PlatformName[] | null, width: number, height: number, zones: { platform: string, zone: PlatformZone }[] } =
  { platforms: null, width: 0, height: 0, zones: [] }
function platformZones (platforms: readonly PlatformName[], width: number, height: number) {
  if (zoneCache.platforms !== platforms || zoneCache.width !== width || zoneCache.height !== height) {
    zoneCache.platforms = platforms
    zoneCache.width = width
    zoneCache.height = height
    zoneCache.zones = platforms.flatMap(name => zonesOnFrame(name, width, height).map(zone => ({ platform: PLATFORMS[name].name, zone })))
  }
  return zoneCache.zones
}

function noteCrowd (crowd: FrameCrowd, key: string, what: string, time: number) {
  const second = Number(time.toFixed(2))
  const seen = crowd.found.get(key)
  if (seen) seen.to = second
  else crowd.found.set(key, { what, from: second, to: second })
}

interface Block { left: number, top: number, right: number, bottom: number }

// Whether a segment passes through a block: an end inside it, or a crossing of one of its sides
function crosses (block: Block, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]) {
  const inside = (x: number, y: number) => x > block.left && x < block.right && y > block.top && y < block.bottom
  if (inside(ax, ay) || inside(bx, by)) return true
  // Clipped against the block's four sides, the segment keeps a stretch inside it (Liang-Barsky)
  let enter = 0
  let leave = 1
  const dx = bx - ax
  const dy = by - ay
  for (const [p, q] of [[-dx, ax - block.left], [dx, block.right - ax], [-dy, ay - block.top], [dy, block.bottom - ay]]) {
    if (p === 0) {
      if (q < 0) return false
      continue
    }
    const t = q / p
    if (p < 0) enter = Math.max(enter, t)
    else leave = Math.min(leave, t)
    if (enter > leave) return false
  }
  return true
}

// A subtitle is named by its second, since the film did not write it among its captions
const captionName = (index: number, caption: FilmCaption) =>
  `${caption.subtitle ? `the subtitle at ${Number(caption.from.toFixed(2))} s` : `captions[${index}]`} "${caption.text.replace(/\n/g, ' ').slice(0, 32)}"`

function captionFont (caption: FilmCaption, size: number) {
  // The bundled faces have no italic of their own, so the browser leans the upright one
  const style = `${caption.italic ? 'italic ' : ''}${caption.weight} ${size}px`
  if (caption.font === 'system') return `${style} system-ui, sans-serif`
  return caption.font === 'noto' ? `${style} ${BEHIND}` : `${style} "${TITLE_FONTS[caption.font].family}", ${BEHIND}`
}

// Where the composite pass put a black hole on the frame, and how long one of its radii is there
export function holeOnFrame (composite: CaptionFrame, pixel: number, second: boolean) {
  const zoom = composite.cameraZoom
  const sceneX = second ? composite.companionX : composite.holeX
  const sceneY = second ? composite.companionY : composite.holeY
  return {
    x: (composite.zoomX + (sceneX - composite.shakeX - composite.zoomX) * zoom) * pixel,
    y: (composite.zoomY + (sceneY - composite.shakeY - composite.zoomY) * zoom) * pixel,
    radius: (second ? composite.companionRadius : composite.horizon) * zoom * pixel
  }
}

/**
 * A place of a caption or a shape on a frame `width` by `height` video pixels: where it is, and how long
 * its unit is there (the hole's radius, or the frame's short side). Null for a place at a second black hole
 * while there is none, unless `orMain` puts it at the main one instead, and for a place on the space sheet
 * (`sheet`, as the scene last laid it) while there is no sheet or the point is behind its camera.
 */
export function placeOnFrame (
  place: FilmPlace, read: (value: FilmNumber) => number, composite: CaptionFrame, pixel: number, width: number, height: number, orMain = false,
  sheet: GridSettings | null = null, marks: SheetMarks | null = null
): { x: number, y: number, unit: number } | null {
  if (place.anchor === 'between') {
    const share = Math.min(Math.max(read(place.share), 0), 1)
    const from = share < 1 ? placeOnFrame(place.from, read, composite, pixel, width, height, orMain, sheet, marks) : null
    const to = share > 0 ? placeOnFrame(place.to, read, composite, pixel, width, height, orMain, sheet, marks) : null
    // An end that is not there (a sheet not laid) leaves the place at the other
    if (!from || !to) return from ?? to
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, unit: from.unit + (to.unit - from.unit) * share }
  }
  const point = pointOnFrame(place, read, composite, pixel, width, height, orMain, sheet, marks)
  if (!point || !place.shift) return point
  // A drawing standing at the point: moved on the frame in the point's own unit, y up
  return { x: point.x + read(place.shift[0]) * point.unit, y: point.y - read(place.shift[1]) * point.unit, unit: point.unit }
}

function pointOnFrame (
  place: FilmPoint, read: (value: FilmNumber) => number, composite: CaptionFrame, pixel: number, width: number, height: number, orMain: boolean,
  sheet: GridSettings | null, marks: SheetMarks | null
): { x: number, y: number, unit: number } | null {
  if (place.anchor === 'frame') return { x: read(place.x) * width, y: read(place.y) * height, unit: Math.min(width, height) }
  if (place.anchor === 'metres') {
    // Metres at the frame's size as the tracks left it, from a point of the frame, which the camera does not carry
    const [fromX, fromY] = place.origin ?? [0.5, 0.5]
    const unit = Math.min(width, height) * Math.pow(10, -read('frameMetres'))
    return { x: fromX * width + read(place.x) * unit, y: fromY * height - read(place.y) * unit, unit }
  }
  if (place.anchor === 'sheet' || place.anchor === 'space' || place.anchor === 'light' || place.anchor === 'straight' || place.anchor === 'axis') {
    const point = !sheet
      ? null
      : place.anchor === 'space' ? sheetAroundPoint(sheet, read(place.x), read(place.y), read(place.z ?? 0)) : markOrSheetPoint(place.anchor, read(place.x), read(place.y), sheet, marks)
    if (!point) return null
    // Seen through the scene camera's zoom and shake, as the sheet's lines are
    const zoom = composite.cameraZoom
    return {
      x: (composite.zoomX + (point.x - composite.shakeX - composite.zoomX) * zoom) * pixel,
      y: (composite.zoomY + (point.y - composite.shakeY - composite.zoomY) * zoom) * pixel,
      unit: composite.horizon * zoom * pixel
    }
  }
  const second = place.anchor === 'companion' && composite.companionRadius > 0
  if (place.anchor === 'companion' && !second && !orMain) return null
  const hole = holeOnFrame(composite, pixel, second)
  return { x: hole.x + read(place.x) * hole.radius, y: hole.y - read(place.y) * hole.radius, unit: hole.radius }
}

// A place on the sheet, or along one of Sheet Marks' lines as the scene last laid them, before the scene
// camera's zoom and shake; null while that line is not drawn
const along = new Float64Array(2)
function markOrSheetPoint (anchor: 'sheet' | 'light' | 'straight' | 'axis', x: number, y: number, sheet: GridSettings, marks: SheetMarks | null) {
  if (anchor === 'sheet') return sheetPoint(sheet, x, y)
  if (!marks) return null
  if (anchor === 'axis') {
    if (!marks.axis) return null
    const at = x * marks.holeShare
    return sheetSpacePoint(sheet, marks.axisX * at, marks.axisY * at, marks.axisZ * at)
  }
  if (anchor === 'light' && !marks.lit) return null
  if (anchor === 'straight' && !(marks.straightTime > 0)) return null
  // A share of the lensed path is one of the light's time, whose points crowd where it bends (lightPoint); the
  // straight path's are even
  if (anchor === 'light') markPoint(marks.table, MARK_ROW_LIGHT, lightPoint(marks, x) / (MARK_POINTS - 1), along)
  else markPoint(marks.table, MARK_ROW_STRAIGHT, x, along)
  // The marks' plane runs along its second direction, a sheet place's y against it
  return sheetPoint(sheet, along[0], -along[1])
}

// The plain text face at a size: a plot's labels and numbers
export const plainFont = (size: number) => `500 ${size}px ${BEHIND}`

/**
 * One line of words with raised and lowered parts, in the plain text face, its middle at `y`. `align` says
 * which of its ends, or its middle, stands at `x`.
 */
export function drawMarked (
  ctx: CanvasRenderingContext2D, line: CaptionRun[], x: number, y: number, size: number, color: string, accent: string, align: 'left' | 'center' | 'right'
) {
  const whole = plainFont(size)
  const small = plainFont(size * SCRIPT_SIZE)
  const widths = line.map(run => {
    ctx.font = run.shift === 0 ? whole : small
    return ctx.measureText(run.text).width
  })
  let left = x - widths.reduce((sum, one) => sum + one, 0) * (align === 'center' ? 0.5 : align === 'right' ? 1 : 0)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  line.forEach((run, index) => {
    ctx.font = run.shift === 0 ? whole : small
    ctx.fillStyle = run.accent ? accent : color
    ctx.fillText(run.text, left, y + (run.shift > 0 ? RAISED : run.shift < 0 ? LOWERED : 0) * size)
    left += widths[index]
  })
}

// A stretch of a line drawn in one go: a word, or the part of a word that is raised, lowered or stressed
interface Piece {
  text: string
  shift: CaptionRun['shift']
  accent: boolean
  // From the line's left edge, and how wide it is
  x: number
  width: number
  // Its place in the caption's order of words and letters, for words that arrive one at a time or are said
  word: number
  letter: number
  letters: number
  // The stressed term it belongs to, in the order they are written; -1 when it is not stressed
  term: number
}

interface Line {
  pieces: Piece[]
  width: number
  // The whole line as one string when nothing in it is raised, lowered or stressed
  plain: string | null
  // The line of the caption as written it was broken from
  row: number
}

// A caption as it fits the frame, kept from one frame to the next while its words and its room stay the same
interface Fit {
  key: string
  size: number
  lines: Line[]
  // The widest line
  width: number
  words: number
  letters: number
}

type Fragment = Pick<Piece, 'text' | 'shift' | 'accent' | 'term'>

const fitted = new WeakMap<FilmCaption, Fit>()
const isPlain = (word: Fragment[]) => word.every(part => part.shift === 0 && !part.accent)
const wordText = (word: Fragment[]) => word.map(part => part.text).join('')

// Breaks a line that is wider than the room at its spaces. Letters shrink only when a single word is
// still too wide, so the words never leave the frame whatever was written. A subtitle's lines are the plan's
// (planSubtitles cut them to its lines and the SRT's rules) and never break again: drawn on a narrower frame
// than they were cut for (the page's own scene in a narrow window) or in letters wider than the plan counted,
// its letters shrink instead, so it never grows a third line. `read` gives a run's words
function layOut (ctx: CanvasRenderingContext2D, caption: FilmCaption, size: number, room: number, read: (run: CaptionRun) => string) {
  // Each line as words, a word as the parts it is drawn from; a stressed term is a stretch of stressed runs,
  // counted as stressedTerms in film.ts counts them
  let terms = -1
  const source = caption.lines.map(line => {
    const words: Fragment[][] = [[]]
    let inside = false
    for (const run of line) {
      if (run.accent && !inside) terms++
      inside = run.accent
      read(run).split(' ').forEach((part, index) => {
        if (index > 0) words.push([])
        if (part !== '') words[words.length - 1].push({ text: part, shift: run.shift, accent: run.accent, term: run.accent ? terms : -1 })
      })
    }
    return words
  })

  let fit = size
  let lines: Line[] = []
  let widest = 0
  let words = 0
  let letters = 0
  for (let tries = 0; ; tries++) {
    const whole = captionFont(caption, fit)
    const small = captionFont(caption, fit * SCRIPT_SIZE)
    const measure = (text: string, shift: number) => {
      ctx.font = shift === 0 ? whole : small
      return ctx.measureText(text).width
    }
    const space = measure(' ', 0)
    const widthOf = (parts: Fragment[]) => parts.reduce((sum, part) => sum + measure(part.text, part.shift), 0)
    // Plain words are measured as the one string they are drawn as; a line with marks is the sum of its parts
    const lineWidth = (line: Fragment[][]) => line.every(isPlain)
      ? measure(line.map(wordText).join(' '), 0)
      : line.reduce((sum, parts) => sum + widthOf(parts), 0) + space * (line.length - 1)

    const broken: { words: Fragment[][], row: number }[] = []
    source.forEach((line, row) => {
      let current: Fragment[][] = []
      for (const parts of line) {
        const longer = [...current, parts]
        if (current.length > 0 && !caption.subtitle && lineWidth(longer) > room) {
          broken.push({ words: current, row })
          current = [parts]
        } else {
          current = longer
        }
      }
      broken.push({ words: current, row })
    })

    words = 0
    letters = 0
    lines = broken.map(({ words: line, row }) => {
      const pieces: Piece[] = []
      let x = 0
      for (const parts of line) {
        for (const part of parts) {
          const count = Array.from(part.text).length
          const wide = measure(part.text, part.shift)
          pieces.push({ ...part, x, width: wide, word: words, letter: letters, letters: count })
          x += wide
          letters += count
        }
        x += space
        // Two spaces in a row leave an empty word, which is no word to arrive or be said
        if (parts.length > 0) words++
      }
      const plain = line.every(isPlain) ? line.map(wordText).join(' ') : null
      return { pieces, width: plain === null ? Math.max(x - space, 0) : measure(plain, 0), plain, row }
    })
    widest = Math.max(...lines.map(line => line.width))
    if (widest <= room || tries === 5) break
    fit *= Math.max(room / widest, 0.5)
  }
  return { size: fit, lines, width: widest, words, letters }
}

// The widest a caption with live numbers comes to be, so its block keeps one place while the digits change
const steady = new WeakMap<FilmCaption, { room: number, width: number }>()

function fitCaption (ctx: CanvasRenderingContext2D, plan: FilmPlan, caption: FilmCaption, time: number, size: number, room: number, frame: CaptionFrame): Fit {
  // The words as they read at this second: a live number is written out
  const live = caption.lines.some(line => line.some(run => run.value))
  const write = (run: CaptionRun, value: number) => run.value ? writeNumber(value, run.value.digits, run.value.comma) : run.text
  const read = (run: CaptionRun) => run.value ? write(run, captionValue(plan, caption, run.value.key, time, frame)) : run.text
  const key = live ? `${room}|${size}|${caption.lines.map(line => line.map(read).join('')).join('\n')}` : `${room}|${size}`
  const kept = fitted.get(caption)
  if (kept && kept.key === key) return kept

  const result: Fit = { key, ...layOut(ctx, caption, size, room, read) }
  if (live) {
    let widest = steady.get(caption)
    if (!widest || widest.room !== room) {
      // Each number written the longest way it will be: at the keys of its own track, or of the scene's
      const longest = (run: CaptionRun) => {
        if (!run.value) return run.text
        const name = run.value.key
        const track = caption.values[name] ?? plan.tracks.find(entry => entry.key === name)
        const seen = name === 'seconds' ? [plan.duration] : [captionValue(plan, caption, name, time, frame), ...(track ? track.values : [])]
        return seen.map(value => write(run, value)).reduce((long, written) => written.length > long.length ? written : long)
      }
      widest = { room, width: layOut(ctx, caption, size, room, longest).width }
      steady.set(caption, widest)
    }
    result.width = Math.max(result.width, widest.width)
  }
  fitted.set(caption, result)
  return result
}

// Faces a film's captions need, loaded before the first frame so no frame is drawn in a fallback face
export function loadCaptionFonts (plan: Pick<FilmPlan, 'captions'> & Partial<Pick<FilmPlan, 'graphics'>>): Promise<unknown> {
  const loads = plan.captions
    .filter(caption => caption.font !== 'system')
    .map(caption => {
      // A live number may come to show any digit
      const live = caption.lines.some(line => line.some(run => run.value))
      return document.fonts.load(captionFont(caption, 32), captionLetters(caption.lines) + (live ? '0123456789.,-' : '')).catch(() => undefined)
    })
  // A plot's labels and the numbers at the ends of its axes are in the plain text face
  for (const graphic of plan.graphics ?? []) {
    if (graphic.kind !== 'plot') continue
    const letters = [graphic.xLabel, graphic.yLabel].map(line => line ? captionLetters([line]) : '').join('') + '0123456789.,-'
    loads.push(document.fonts.load(plainFont(32), letters).catch(() => undefined))
  }
  return Promise.all(loads)
}

/**
 * Draws the captions shown at `time` over `ctx`, whose canvas holds the frame at `pixel` video pixels per
 * scene pixel. `composite` is the frame as the scene drew it: where the hole is and how the camera stands;
 * `sheet` the space sheet as it laid it, for words on it. `picture` says whether `ctx`'s canvas holds the
 * picture the words lie over, which the light under them is measured on: the page's own scene draws its
 * words on a canvas of their own, with nothing under them to measure, and so no automatic plate.
 * `least` is the size in `ctx`'s pixels a subtitle's letters are drawn at when the frame's share would be
 * smaller: the film mode's, for a film shown small on the screen; a render and a preview give none.
 */
export function drawCaptions (
  ctx: CanvasRenderingContext2D, plan: FilmPlan, time: number, composite: CaptionFrame, pixel: number, sheet: GridSettings | null = null,
  crowd: FrameCrowd | null = null, marks: SheetMarks | null = null, picture = true, least = 0
) {
  const width = plan.width * pixel
  const height = plan.height * pixel
  const shortSide = Math.min(width, height)
  const margin = Math.max(SAFE_MARGIN * shortSide, composite.letterbox * pixel + 0.02 * shortSide)
  const alphaOf = (caption: FilmCaption) => captionAlpha(caption, time) *
    Math.min(Math.max(typeof caption.opacity === 'number' ? caption.opacity : captionValue(plan, caption, caption.opacity, time, composite), 0), 1)

  // The light of the picture under the words, measured before any caption is drawn, on a frame where a
  // caption's plate follows it, or a caption is due to be checked for being faint
  const slot = Math.floor(time * CONTRAST_RATE)
  const lit = picture && plan.captions.some((caption, index) => caption.plate === 'auto' ? alphaOf(caption) > 0 : crowd !== null && crowd.measured.get(index) !== slot && alphaOf(caption) >= 0.5)
  const light = lit ? measureLight(ctx) : null

  // The blocks of the words already drawn on this frame, for the ones after to be checked against
  const blocks: { index: number, caption: FilmCaption, block: Block }[] = []
  for (const [index, caption] of plan.captions.entries()) {
    const alpha = alphaOf(caption)
    if (alpha <= 0) continue

    const { size, lines, width: widest, words, letters } = fitCaption(ctx, plan, caption, time, caption.subtitle ? Math.max(caption.size * shortSide, least) : caption.size * shortSide, (width - 2 * margin) * caption.width, composite)
    const lineHeight = size * LINE_HEIGHT
    const blockHeight = lineHeight * lines.length
    const whole = captionFont(caption, size)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = whole
    ctx.textBaseline = 'middle'
    ctx.fillStyle = caption.color
    ctx.strokeStyle = caption.color
    // A soft dark edge keeps the letters readable over bright stars
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)'
    ctx.shadowBlur = size * 0.35

    let x = width / 2
    let y = height / 2
    ctx.textAlign = 'center'

    if (typeof caption.at === 'object' && 'anchor' in caption.at) {
      // The words are centred on a point of the scene and ride with it
      const read = (value: FilmNumber) => typeof value === 'number' ? value : captionValue(plan, caption, value, time, composite)
      const point = placeOnFrame(caption.at, read, composite, pixel, width, height, true, sheet, marks)
      // A place on the sheet while none is laid, or behind its camera, shows nothing
      if (!point) {
        // Nothing to measure either, until its next slot
        crowd?.measured.set(index, slot)
        ctx.restore()
        continue
      }
      x = point.x
      y = point.y
    } else if (caption.at === 'hole' || caption.at === 'einstein' || caption.at === 'companion') {
      // Where the composite pass put the black hole on the frame
      const second = caption.at === 'companion' && composite.companionRadius > 0
      const hole = holeOnFrame(composite, pixel, second)
      const angle = caption.angle * Math.PI / 180
      // A spinning hole's shadow is not round: the label starts on its outline in that direction
      const shadow = composite.horizon * shadowScaleAt(composite.shadowShape, angle, composite.spinAxis)
      const edge = (second
        ? composite.companionRadius
        : caption.at === 'einstein' && composite.einstein > 0 ? composite.einstein : shadow) * composite.cameraZoom * pixel
      // A label can start anywhere around the hole it points at, in that hole's radii: an orbit, a distance
      const radius = caption.radius === null ? edge : hole.radius * caption.radius
      const dirX = Math.cos(angle)
      const dirY = -Math.sin(angle)
      const fromX = hole.x + dirX * radius
      const fromY = hole.y + dirY * radius
      const reach = LABEL_REACH * shortSide
      const toX = fromX + dirX * reach
      const toY = fromY + dirY * reach
      const leftward = dirX < -0.2
      const sideways = Math.abs(dirX) >= 0.2

      ctx.lineWidth = Math.max(1, size * 0.05)
      ctx.beginPath()
      ctx.moveTo(fromX, fromY)
      ctx.lineTo(toX, toY)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(fromX, fromY, Math.max(1.5, size * 0.11), 0, Math.PI * 2)
      ctx.fill()

      ctx.textAlign = sideways ? (leftward ? 'right' : 'left') : 'center'
      x = toX + (sideways ? (leftward ? -1 : 1) * size * LABEL_GAP : 0)
      y = sideways ? toY : toY + (dirY < 0 ? -1 : 1) * (blockHeight / 2 + size * LABEL_GAP)
    } else if (caption.at === 'bottom') {
      y = height - margin - blockHeight / 2
    } else if (caption.at === 'top') {
      y = margin + blockHeight / 2
    } else if (caption.at !== 'center') {
      x = caption.at[0] * width
      // A subtitle stands on its y by its last line, so one of one line and one of two share their bottom
      y = caption.at[1] * height - (caption.subtitle ? blockHeight / 2 : 0)
    }
    // A block given its edge stands there by that edge: a legend's rows, a column inside a plate
    const pointing = caption.at === 'hole' || caption.at === 'einstein' || caption.at === 'companion'
    if (caption.anchor && !pointing && caption.at !== 'bottom' && caption.at !== 'top' && caption.at !== 'center') ctx.textAlign = caption.anchor

    // The words stay inside the frame, whatever they point at and however far the camera has moved in. Under a
    // letterbox they keep inside the picture, but words given a place of their own in a bar keep it there, as
    // a scope film's subtitles stand in its bar: the frame's safe margin alone holds them
    const left = ctx.textAlign === 'center' ? x - widest / 2 : ctx.textAlign === 'right' ? x - widest : x
    x += Math.max(margin - left, 0) - Math.max(left + widest - (width - margin), 0)
    const room = Array.isArray(caption.at) ? SAFE_MARGIN * shortSide : margin
    y = Math.min(Math.max(y, room + blockHeight / 2), Math.max(height - room - blockHeight / 2, room + blockHeight / 2))
    const blockLeft = ctx.textAlign === 'center' ? x - widest / 2 : ctx.textAlign === 'right' ? x - widest : x
    // Words that are there to be read are checked for what crowds them: other words, the shapes' strokes,
    // and the interface of each platform the film is made for
    if (crowd && alpha >= 0.5) {
      const slack = size * CROWD_SLACK
      const block = { left: blockLeft + slack, top: y - blockHeight / 2 + slack, right: blockLeft + widest - slack, bottom: y + blockHeight / 2 - slack }
      for (const other of blocks) {
        const apart = other.block.right <= block.left || block.right <= other.block.left || other.block.bottom <= block.top || block.bottom <= other.block.top
        if (!apart) noteCrowd(crowd, `c${other.index}-${index}`, `${captionName(other.index, other.caption)} and ${captionName(index, caption)} lie on one another`, time)
      }
      for (const stroke of crowd.strokes) {
        if (stroke.points.some((point, at) => at > 0 && crosses(block, stroke.points[at - 1], point))) {
          noteCrowd(crowd, `g${stroke.graphic}-${index}`, `${stroke.what} runs through ${captionName(index, caption)}`, time)
        }
      }
      // One line for each kind of thing it lies under, with every platform that puts one there, at the places
      // they take on this frame's shape
      const zones = platformZones(plan.platforms ?? NO_PLATFORMS, plan.width, plan.height)
      const under = zones.length > 0 ? new Map<string, string[]>() : null
      for (const { platform, zone } of zones) {
        const apart = zone.right * width <= block.left || block.right <= zone.left * width || zone.bottom * height <= block.top || block.bottom <= zone.top * height
        if (!apart) under?.set(zone.what, [...under.get(zone.what) ?? [], platform])
      }
      if (under) for (const [what, names] of under) noteCrowd(crowd, `z${what}-${index}`, `${captionName(index, caption)} lies under the ${what} of ${names.join(', ')}`, time)
      blocks.push({ index, caption, block })
    }

    // The plate: as written, or as dark as the picture under the words needs this frame
    const pad = size * 0.6
    const plateBlock = { left: blockLeft - pad, top: y - blockHeight / 2 - pad * 0.6, right: blockLeft + widest + pad, bottom: y + blockHeight / 2 + pad * 0.6 }
    const bright = light ? brightUnder(light, plateBlock) : 0
    const textLight = wordsLight(caption)
    const plate = caption.plate === 'auto' ? autoPlate(textLight, bright) : caption.plate
    if (light && crowd && alpha >= 0.5 && (caption.plate === 'auto' || crowd.measured.get(index) !== slot)) {
      crowd.measured.set(index, slot)
      const contrast = contrastOf(textLight, platedLight(bright, plate))
      const cure = autoPlate(textLight, 1) === 0 ? FAINT_CURES.dark : caption.plate === 'auto' && plate >= MAX_AUTO_PLATE ? FAINT_CURES.darkest : FAINT_CURES.plate
      if (contrast < MIN_CONTRAST) noteFaint(crowd, index, captionName(index, caption), contrast, cure, time)
    }
    if (plate > 0) {
      ctx.save()
      ctx.shadowColor = 'transparent'
      ctx.globalAlpha = alpha * plate
      ctx.fillStyle = '#000000'
      fillRounded(ctx, plateBlock.left, plateBlock.top, plateBlock.right - plateBlock.left, plateBlock.bottom - plateBlock.top, size * 0.4)
      ctx.restore()
    }

    // Words that arrive one at a time: how many of them are there by now, or, at their own seconds, whether
    // the last has arrived
    const local = time - caption.from
    const units = caption.reveal === 'letters' ? letters : caption.reveal === 'words' ? words : lines.length
    const timed = caption.revealAt
    const arrived = !caption.reveal ? 1
      : timed ? (local >= timed[timed.length - 1] + REVEAL_FADE ? 1 : 0)
        : Math.min(Math.max(local / caption.revealOver, 0), 1)
    const shown = arrived * units
    // When a piece's word or line arrives: what a stressed term in it waits for before it is stressed
    const arrival = (piece: Piece, row: number, index: number) => !caption.reveal || caption.reveal === 'letters'
      ? (caption.reveal === 'letters' ? piece.letter / Math.max(letters, 1) * caption.revealOver : caption.fade)
      : timed ? timed[caption.reveal === 'words' ? piece.word : row] ?? 0
        : (caption.reveal === 'words' ? piece.word : index) / Math.max(units, 1) * caption.revealOver
    const align = caption.align ?? ctx.textAlign
    const placed = ctx.textAlign
    const small = captionFont(caption, size * SCRIPT_SIZE)

    lines.forEach((line, index) => {
      const lineY = y + (index - (lines.length - 1) / 2) * lineHeight
      if (line.plain !== null && arrived >= 1 && caption.align === null && !caption.spoken) {
        // A plain line that is all there is one string, drawn as it always was
        ctx.textAlign = placed
        ctx.globalAlpha = alpha
        ctx.font = whole
        ctx.fillStyle = caption.color
        ctx.fillText(line.plain, x, lineY)
        return
      }
      const lineLeft = align === 'center' ? blockLeft + (widest - line.width) / 2 : align === 'right' ? blockLeft + widest - line.width : blockLeft
      ctx.textAlign = 'left'
      for (const piece of line.pieces) {
        let text = piece.text
        let there = 1
        if (arrived < 1) {
          if (caption.reveal === 'letters') {
            const count = Math.floor(shown) - piece.letter
            if (count < piece.letters) text = count > 0 ? Array.from(piece.text).slice(0, count).join('') : ''
          } else if (timed) {
            there = Math.min(Math.max((local - (timed[caption.reveal === 'words' ? piece.word : line.row] ?? 0)) / REVEAL_FADE, 0), 1)
          } else {
            there = Math.min(Math.max(shown - (caption.reveal === 'words' ? piece.word : index), 0), 1)
          }
        }
        if (text === '' || there <= 0) continue
        ctx.globalAlpha = alpha * there
        ctx.font = piece.shift === 0 ? whole : small
        const left = lineLeft + piece.x
        const baseline = lineY + (piece.shift > 0 ? RAISED : piece.shift < 0 ? LOWERED : 0) * size
        // The word being said, then a stressed term from its second on: how far its emphasis has played, and
        // the pieces it takes the eye with (the word's, or the term's on this line)
        let played = -1
        let sweep = 1
        let byTerm = false
        const said = caption.spoken?.[piece.word]
        if (said && local >= said[0] && local < said[1]) {
          // A short word plays its emphasis within the time it is said
          const lasts = Math.max(said[1] - said[0], 1e-3)
          played = (local - said[0]) / Math.min(caption.emphasisOver, lasts)
          sweep = (local - said[0]) / lasts
        } else if (piece.accent) {
          const from = caption.emphasisAt?.[piece.term] ?? (caption.emphasis === 'color' && !caption.reveal ? -Infinity : arrival(piece, line.row, index))
          if (local >= from) played = (local - from) / caption.emphasisOver
          sweep = Math.min(played, 1)
          byTerm = true
        }
        if (played < 0) {
          ctx.fillStyle = caption.color
          ctx.fillText(text, left, baseline)
          continue
        }
        let groupLeft = Infinity
        let groupRight = -Infinity
        for (const other of line.pieces) {
          if (byTerm ? other.term !== piece.term : other.word !== piece.word) continue
          groupLeft = Math.min(groupLeft, other.x)
          groupRight = Math.max(groupRight, other.x + other.width)
        }
        drawEmphasis(ctx, caption, text, left, baseline, lineY, lineLeft + groupLeft, groupRight - groupLeft, size, played, sweep, alpha * there)
      }
    })
    ctx.restore()
  }
}

// How long a word or a line given its own second takes to come in
const REVEAL_FADE = 0.15
// How much a growing word swells at most, and the share of a space it may take of the words beside it (a long
// term swells less, so it never runs into them); the ink of a word in a box
const GROW = 0.12
const GROW_ROOM = 0.6
const BOX_INK = '#0b0d12'
const easeOut = (share: number) => 1 - (1 - share) * (1 - share)

// The light of a caption's words as they read against the picture, kept with the caption: the dimmer of its
// two colours when a term is stressed or a word said in the accent, except in a box, where the stressed word
// is dark ink on the accent
const lightOfWords = new WeakMap<FilmCaption, number>()
function wordsLight (caption: FilmCaption) {
  const kept = lightOfWords.get(caption)
  if (kept !== undefined) return kept
  const accented = caption.emphasis !== 'box' && (caption.spoken !== null || caption.lines.some(line => line.some(run => run.accent)))
  const light = accented ? Math.min(colorLight(caption.color), colorLight(caption.accent)) : colorLight(caption.color)
  lightOfWords.set(caption, light)
  return light
}

/**
 * A stressed piece of a caption, `played` emphases into its emphasis (0 when it starts, 1 when it has played;
 * Infinity for a term stressed throughout), drawn at its left edge and baseline on the line at `lineY`.
 * `groupLeft` and `groupWide` are the stretch of the line its word or term takes: what grows about its middle,
 * what a line is drawn under, the colour runs across and a box is laid behind, all by the first piece of it.
 * `sweep` is the share of that stretch the colour has run across.
 */
function drawEmphasis (
  ctx: CanvasRenderingContext2D, caption: FilmCaption, text: string, left: number, baseline: number, lineY: number,
  groupLeft: number, groupWide: number, size: number, played: number, sweep: number, alpha: number
) {
  const share = Math.min(Math.max(played, 0), 1)
  const first = left <= groupLeft + 0.5
  const kind = caption.emphasis
  if (kind === 'color') {
    // The colour comes over the word as it plays
    ctx.fillStyle = caption.color
    if (share < 1) ctx.fillText(text, left, baseline)
    ctx.globalAlpha = alpha * share
    ctx.fillStyle = caption.accent
    ctx.fillText(text, left, baseline)
    ctx.globalAlpha = alpha
  } else if (kind === 'grow') {
    // It swells and settles back about the middle of its word or term, so the line around it stays where it was
    const room = GROW_ROOM * 2 * ctx.measureText(' ').width / Math.max(groupWide, 1)
    const scale = 1 + Math.min(GROW, room) * Math.sin(Math.PI * share)
    const middle = groupLeft + groupWide / 2
    ctx.save()
    ctx.translate(middle, baseline)
    ctx.scale(scale, scale)
    ctx.fillStyle = caption.accent
    ctx.fillText(text, left - middle, 0)
    ctx.restore()
  } else if (kind === 'underline') {
    // A line drawn under the whole term, left to right
    ctx.fillStyle = caption.accent
    ctx.fillText(text, left, baseline)
    if (!first) return
    ctx.save()
    ctx.shadowColor = 'transparent'
    ctx.fillRect(groupLeft, lineY + size * 0.6, groupWide * easeOut(share), Math.max(1, size * 0.07))
    ctx.restore()
  } else if (kind === 'sweep') {
    // The colour runs across the term left to right: over its emphasis, or over the seconds the word is said
    const across = Math.min(Math.max(sweep, 0), 1)
    ctx.fillStyle = caption.color
    ctx.fillText(text, left, baseline)
    ctx.save()
    ctx.beginPath()
    ctx.rect(groupLeft, lineY - size * 2, groupWide * across, size * 4)
    ctx.clip()
    ctx.fillStyle = caption.accent
    ctx.fillText(text, left, baseline)
    ctx.restore()
  } else {
    // A box in the accent colour comes up behind the term, and its letters turn dark on it
    if (first) {
      const pad = size * 0.14
      ctx.save()
      ctx.shadowColor = 'transparent'
      ctx.globalAlpha = alpha * share
      ctx.fillStyle = caption.accent
      fillRounded(ctx, groupLeft - pad, lineY - size * 0.62, groupWide + pad * 2, size * 1.24, size * 0.18)
      ctx.restore()
    }
    ctx.globalAlpha = alpha * (1 - share)
    ctx.fillStyle = caption.color
    ctx.fillText(text, left, baseline)
    ctx.globalAlpha = alpha * share
    ctx.fillStyle = BOX_INK
    ctx.fillText(text, left, baseline)
    ctx.globalAlpha = alpha
  }
}
