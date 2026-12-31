// A film's captions, drawn on a 2D canvas over a finished frame: text at a place on the frame, or a label with a line
// to the black hole's shadow or Einstein ring, wherever the camera has put them. Raised and lowered parts, stressed
// terms, numbers read from the film as it plays, Greek and mathematics, words arriving one at a time.
import { TITLE_FONTS, type TitleFontKey } from './title_sprite'
import type { CompositeSettings } from './particle_renderer'
import { shadowScaleAt } from './kerr_shadow'
import { DISPLAY_FROM, LEAST_SIZE, MIN_CONTRAST, PLATE_CONTRAST, TEXT_LEAST_WEIGHT, TEXT_WEIGHT, captionAlpha, captionLife, captionValue, type FilmCaption, type FilmNumber, type FilmPlace, type FilmPlan, type FilmPoint } from './film'

export type CaptionFrame = Pick<CompositeSettings, 'letterbox' | 'cameraZoom' | 'holeShownX' | 'holeShownY' | 'horizon' | 'einstein' |
  'companionRadius' | 'companionShownX' | 'companionShownY' | 'shakeX' | 'shakeY' | 'zoomX' | 'zoomY' | 'shadowShape' | 'spinAxis'>
import { captionLetters, writeNumber, type CaptionRun } from './caption_text'
import { sheetAroundPoint, sheetPoint, sheetSpacePoint, type GridSettings } from './space_grid'
import { MARK_POINTS, MARK_ROW_LIGHT, MARK_ROW_STRAIGHT, lightPoint, markPoint, type SheetMarks } from './sheet_marks'
import { PLATFORMS, zonesOnFrame, type PlatformName, type PlatformZone } from './platform_zones'

// Lines of a display face sit close, the text face's at its reading measure; a line of capitals is spaced by
// CAPS_TRACKING of its size
const DISPLAY_LEADING = 1.12
const LINE_HEIGHT = 1.3
const CAPS_TRACKING = 0.06
// The blur of a plate's edge, in letter heights
const PLATE_FEATHER = 0.9
// Shares of the frame's short side
const SAFE_MARGIN = 0.06
const LABEL_REACH = 0.09
// Between a pointer line and its letters, in letter heights
const LABEL_GAP = 0.5
// Raised and lowered parts: their size as a share of the line's, their shift in the line's letter heights
const SCRIPT_SIZE = 0.62
const RAISED = -0.34
const LOWERED = 0.2
// Fallback faces (text with Greek, mathematics, astronomical signs), bundled so a letter the caption's face lacks is
// the same on every machine
const BEHIND = '"Noto Sans", "Noto Sans Math", "Noto Sans Symbols", system-ui, sans-serif'

// What crowds a film's words, found as frames are drawn and printed by preview, render and review: captions on one
// another, a shape's stroke through one, a platform's interface over one, a picture too bright under one. drawGraphics
// hands over each frame's strokes; the light is measured CONTRAST_RATE times a second; each meeting is kept once with
// its first and last second, a faint caption also with its worst contrast.
export interface FrameCrowd {
  strokes: { graphic: number, what: string, points: (readonly [number, number])[] }[]
  found: Map<string, { what: string, from: number, to: number }>
  faint: Map<number, { name: string, worst: number, cure: string, from: number, to: number }>
  // By caption index: the CONTRAST_RATE slot its light was last measured in
  measured: Map<number, number>
}

export const createCrowd = (): FrameCrowd => ({ strokes: [], found: new Map(), faint: new Map(), measured: new Map() })

// `shift`, seconds, turns a reel clip's times into the reel's
export function crowdNotes (crowd: FrameCrowd, shift = 0): string[] {
  const moved = (second: number) => Number((second + shift).toFixed(2))
  const when = (from: number, to: number) => from === to ? `at ${moved(from)}` : `${moved(from)}-${moved(to)}`
  return [
    ...[...crowd.found.values()].map(({ what, from, to }) => `${what}, ${when(from, to)} s`),
    ...[...crowd.faint.values()].map(({ name, worst, cure, from, to }) =>
      `${name} reads at ${worst.toFixed(1)}:1 over the picture under it, ${when(from, to)} s; ${MIN_CONTRAST}:1 is the least: ${cure}`)
  ]
}

// An automatic plate's darkest share. CONTRAST_RATE: measurements a second of film for the faint note alone; an auto
// plate measures every frame
const MAX_AUTO_PLATE = 0.85
const CONTRAST_RATE = 4
// The plate answers to this share of the picture under the words, the brightest
const BRIGHT_SHARE = 0.1
// Width in cells of the copy the light is measured on, height in proportion: a 17 px cell of a 1080 px frame averages
// out the stars and keeps a lit line of the sheet
const LIGHT_COLUMNS = 64

// Each cell's relative luminance, linear. The frame is copied small on the graphics card and read back through a second
// canvas: the frame's own canvas is never read back, so it stays on the card
interface FrameLight { cells: Float32Array, columns: number, rows: number, width: number, height: number }
let lightCopy: HTMLCanvasElement | null = null
let lightRead: HTMLCanvasElement | null = null
const LINEAR = Float32Array.from({ length: 256 }, (_, value) => {
  const share = value / 255
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
})
const luminance = (red: number, green: number, blue: number) => 0.2126 * LINEAR[red] + 0.7152 * LINEAR[green] + 0.0722 * LINEAR[blue]
const colorLight = (color: string) => luminance(parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16))

// fillRounded's last block, kept: a plate stands for seconds
let rounded: HTMLCanvasElement | null = null
let roundedAs = ''

/**
 * Fills a rounded block in the canvas's fill colour (a plain one) through a small CPU-drawn canvas: a path filled on
 * the film's own canvas leaves a line a pixel wide, a fifth to a quarter darker, round everything drawn since the
 * picture, where the browser smooths a canvas by four samples over Vulkan. A pod's is told not to (SMOOTHED_BY_SHARE in
 * mcp/studio.mjs), a viewer's may.
 */
export function fillRounded (ctx: CanvasRenderingContext2D, left: number, top: number, width: number, height: number, radius: number) {
  const x = Math.floor(left)
  const y = Math.floor(top)
  const as = [left - x, top - y, width, height, radius, ctx.fillStyle].join(' ')
  rounded ??= document.createElement('canvas')
  if (as !== roundedAs) {
    // Setting a size clears the canvas; the spare pixel round the block holds its soft edge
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

// A black plate of opacity `plate` scales the encoded colour by 1 - plate, so linear light by its 2.2th power (sRGB's
// curve, near enough)
const platedLight = (light: number, plate: number) => light * (1 - plate) ** 2.2
const contrastOf = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

// The plate that brings light words to PLATE_CONTRAST over a picture whose brightest tenth is `bright`
function autoPlate (text: number, bright: number) {
  const most = (text + 0.05) / PLATE_CONTRAST - 0.05
  // Dark words would only lose by a dark plate
  if (most <= 0 || bright <= most) return 0
  return Math.min(MAX_AUTO_PLATE, 1 - (most / bright) ** (1 / 2.2))
}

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

// Overlap allowed, as a share of letter height: a descender's or an accent's room outside its line
const CROWD_SLACK = 0.15

// zonesOnFrame, cached by the list's identity and the frame's size; NO_PLATFORMS is one array for that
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

function crosses (block: Block, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]) {
  const inside = (x: number, y: number) => x > block.left && x < block.right && y > block.top && y < block.bottom
  if (inside(ax, ay) || inside(bx, by)) return true
  // Liang-Barsky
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

// A subtitle is named by its second: the film's own captions[] does not list it
const captionName = (index: number, caption: FilmCaption) =>
  `${caption.subtitle ? `the subtitle at ${Number(caption.from.toFixed(2))} s` : `captions[${index}]`} "${caption.text.replace(/\n/g, ' ').slice(0, 32)}"`

// Whether a caption is drawn in its display face: one given a display face at DISPLAY_FROM or more
const displayed = (caption: FilmCaption) => caption.font !== 'noto' && caption.font !== 'system' && caption.size >= DISPLAY_FROM

function captionFont (caption: FilmCaption, size: number) {
  // No italic is bundled: the browser leans the upright face
  const lean = caption.italic ? 'italic ' : ''
  if (caption.font === 'system') return `${lean}${caption.weight} ${size}px system-ui, sans-serif`
  if (!displayed(caption)) return `${lean}${Math.max(caption.weight, caption.font === 'noto' ? TEXT_LEAST_WEIGHT : TEXT_WEIGHT)} ${size}px ${BEHIND}`
  return `${lean}${caption.weight} ${size}px "${TITLE_FONTS[caption.font as TitleFontKey].family}", ${BEHIND}`
}

// A caption whose every line has capitals and no small letters (a heading in capitals, an "UPPERCASE" subtitle)
const allCapitals = (caption: FilmCaption) => /\p{Lu}/u.test(caption.text) && !/\p{Ll}/u.test(caption.text)
const trackingOf = (caption: FilmCaption, size: number) => allCapitals(caption) ? `${(CAPS_TRACKING * size).toFixed(2)}px` : '0px'

// Where the composite pass put a black hole, and its radius there, video pixels
export function holeOnFrame (composite: CaptionFrame, pixel: number, second: boolean) {
  const zoom = composite.cameraZoom
  const sceneX = second ? composite.companionShownX : composite.holeShownX
  const sceneY = second ? composite.companionShownY : composite.holeShownY
  return {
    x: (composite.zoomX + (sceneX - composite.shakeX - composite.zoomX) * zoom) * pixel,
    y: (composite.zoomY + (sceneY - composite.shakeY - composite.zoomY) * zoom) * pixel,
    radius: (second ? composite.companionRadius : composite.horizon) * zoom * pixel
  }
}

/**
 * A caption's or shape's place on a frame `width` by `height` video pixels, and its unit's length there: the frame's
 * short side at a frame place, a metre at a metres place, else the hole's radius. Null at the second black hole while
 * there is none (`orMain`: the main one instead), and on the sheet (`sheet`, as the scene last laid it) with no sheet,
 * behind its camera, or on a Sheet Marks line not drawn.
 */
export function placeOnFrame (
  place: FilmPlace, read: (value: FilmNumber) => number, composite: CaptionFrame, pixel: number, width: number, height: number, orMain = false,
  sheet: GridSettings | null = null, marks: SheetMarks | null = null
): { x: number, y: number, unit: number } | null {
  if (place.anchor === 'between') {
    const share = Math.min(Math.max(read(place.share), 0), 1)
    const from = share < 1 ? placeOnFrame(place.from, read, composite, pixel, width, height, orMain, sheet, marks) : null
    const to = share > 0 ? placeOnFrame(place.to, read, composite, pixel, width, height, orMain, sheet, marks) : null
    if (!from || !to) return from ?? to
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, unit: from.unit + (to.unit - from.unit) * share }
  }
  const point = pointOnFrame(place, read, composite, pixel, width, height, orMain, sheet, marks)
  if (!point || !place.shift) return point
  return { x: point.x + read(place.shift[0]) * point.unit, y: point.y - read(place.shift[1]) * point.unit, unit: point.unit }
}

function pointOnFrame (
  place: FilmPoint, read: (value: FilmNumber) => number, composite: CaptionFrame, pixel: number, width: number, height: number, orMain: boolean,
  sheet: GridSettings | null, marks: SheetMarks | null
): { x: number, y: number, unit: number } | null {
  if (place.anchor === 'frame') return { x: read(place.x) * width, y: read(place.y) * height, unit: Math.min(width, height) }
  if (place.anchor === 'metres') {
    // Metres from a point of the frame, 10^frameMetres of them across its short side; the camera does not move them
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

// A place on the sheet or along one of Sheet Marks' lines as last laid, before the scene camera's zoom and shake; null
// while that line is not drawn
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
  // On the lensed path `x` is a share of the light's time, and its points crowd where it bends (lightPoint); the
  // straight path's are even
  if (anchor === 'light') markPoint(marks.table, MARK_ROW_LIGHT, lightPoint(marks, x) / (MARK_POINTS - 1), along)
  else markPoint(marks.table, MARK_ROW_STRAIGHT, x, along)
  // The marks' second direction runs against a sheet place's y
  return sheetPoint(sheet, along[0], -along[1])
}

// A plot's labels and numbers
export const plainFont = (size: number) => `500 ${size}px ${BEHIND}`

/** `y` is the line's middle; `align` says which of its ends, or its middle, stands at `x` */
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

// Drawn in one go: a word, or its raised, lowered or stressed part
interface Piece {
  text: string
  shift: CaptionRun['shift']
  accent: boolean
  // `x` is from the line's left edge
  x: number
  width: number
  // Place in the caption's order of words and letters, for reveal and `spoken`
  word: number
  letter: number
  letters: number
  // Its stressed term's index in written order; -1 when not stressed
  term: number
}

interface Line {
  pieces: Piece[]
  width: number
  // The whole line, null if any part is raised, lowered or stressed
  plain: string | null
  // Index of the written line it was broken from
  row: number
}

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

// Breaks an over-wide line at its spaces; letters shrink only when a single word is still too wide. A subtitle's lines
// are planSubtitles' (cut to its lines and the SRT's rules) and never break again, so it never grows a third line: on a
// narrower frame than cut for (the page's own scene in a narrow window), or in letters wider than the plan counted, its
// letters shrink.
function layOut (ctx: CanvasRenderingContext2D, caption: FilmCaption, size: number, room: number, read: (run: CaptionRun) => string) {
  // Words as their drawn parts. A stressed term is a stretch of stressed runs, counted as film.ts's stressedTerms
  // counts them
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
    ctx.letterSpacing = trackingOf(caption, fit)
    const whole = captionFont(caption, fit)
    const small = captionFont(caption, fit * SCRIPT_SIZE)
    const measure = (text: string, shift: number) => {
      ctx.font = shift === 0 ? whole : small
      return ctx.measureText(text).width
    }
    const space = measure(' ', 0)
    const widthOf = (parts: Fragment[]) => parts.reduce((sum, part) => sum + measure(part.text, part.shift), 0)
    // A plain line is drawn as one string, so it is measured as one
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
        // A double space leaves an empty word, not one to arrive or be said
        if (parts.length > 0) words++
      }
      const plain = line.every(isPlain) ? line.map(wordText).join(' ') : null
      return { pieces, width: plain === null ? Math.max(x - space, 0) : measure(plain, 0), plain, row }
    })
    widest = Math.max(...lines.map(line => line.width))
    if (widest <= room || tries === 5) break
    fit *= Math.max(room / widest, 0.5)
  }
  ctx.letterSpacing = '0px'
  return { size: fit, lines, width: widest, words, letters }
}

// The widest a caption with live numbers comes to be, so its block keeps one place while the digits change
const steady = new WeakMap<FilmCaption, { room: number, width: number }>()

function fitCaption (ctx: CanvasRenderingContext2D, plan: FilmPlan, caption: FilmCaption, time: number, size: number, room: number, frame: CaptionFrame): Fit {
  const live = caption.lines.some(line => line.some(run => run.value))
  const write = (run: CaptionRun, value: number) => !run.value ? run.text : run.value.life ? captionLife(plan, run.value.key, value) : writeNumber(value, run.value.digits, run.value.comma)
  const read = (run: CaptionRun) => run.value ? write(run, captionValue(plan, caption, run.value.key, time, frame)) : run.text
  const key = live ? `${room}|${size}|${caption.lines.map(line => line.map(read).join('')).join('\n')}` : `${room}|${size}`
  const kept = fitted.get(caption)
  if (kept && kept.key === key) return kept

  const result: Fit = { key, ...layOut(ctx, caption, size, room, read) }
  if (live) {
    let widest = steady.get(caption)
    if (!widest || widest.room !== room) {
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

// Loaded before the first frame, or it is drawn in a fallback face
export function loadCaptionFonts (plan: Pick<FilmPlan, 'captions'> & Partial<Pick<FilmPlan, 'graphics'>>): Promise<unknown> {
  const loads = plan.captions
    .filter(caption => caption.font !== 'system')
    .map(caption => {
      // A live number may come to show any digit, and one in life's words any letter of its units
      const values = caption.lines.flatMap(line => line.flatMap(run => run.value ?? []))
      const letters = (values.length > 0 ? '0123456789.,-' : '') + (values.some(value => value.life) ? 'abcdefghijklmnopqrstuvwxyzE/^×µ ' : '')
      return document.fonts.load(captionFont(caption, 32), captionLetters(caption.lines) + letters).catch(() => undefined)
    })
  for (const graphic of plan.graphics ?? []) {
    if (graphic.kind !== 'plot') continue
    const letters = [graphic.xLabel, graphic.yLabel].map(line => line ? captionLetters([line]) : '').join('') + '0123456789.,-'
    loads.push(document.fonts.load(plainFont(32), letters).catch(() => undefined))
  }
  return Promise.all(loads)
}

/**
 * `pixel`: video pixels per scene pixel. `composite`, `sheet`: the frame and the space sheet as the scene drew them.
 * `picture` false: `ctx`'s canvas does not hold the picture under the words (the page's own scene draws them on a
 * canvas of their own), so no light is measured and there is no automatic plate. `least`: the smallest letters of a
 * subtitle, `ctx` pixels, for a film shown small (the film mode); render and preview give none.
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

  // Measured before any caption is drawn, so no words are in the light
  const slot = Math.floor(time * CONTRAST_RATE)
  const lit = picture && plan.captions.some((caption, index) => caption.plate === 'auto' ? alphaOf(caption) > 0 : crowd !== null && crowd.measured.get(index) !== slot && alphaOf(caption) >= 0.5)
  const light = lit ? measureLight(ctx) : null

  const blocks: { index: number, caption: FilmCaption, block: Block }[] = []
  for (const [index, caption] of plan.captions.entries()) {
    const alpha = alphaOf(caption)
    if (alpha <= 0) continue

    const asked = Math.max(caption.size, LEAST_SIZE) * shortSide
    const { size, lines, width: widest, words, letters } = fitCaption(ctx, plan, caption, time, caption.subtitle ? Math.max(asked, least) : asked, (width - 2 * margin) * caption.width, composite)
    const lineHeight = size * (displayed(caption) ? DISPLAY_LEADING : LINE_HEIGHT)
    const blockHeight = lineHeight * lines.length
    const whole = captionFont(caption, size)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = whole
    ctx.letterSpacing = trackingOf(caption, size)
    ctx.textBaseline = 'middle'
    ctx.fillStyle = caption.color
    ctx.strokeStyle = caption.color
    // A soft dark edge half a letter wide keeps the letters readable over bright stars and gas without a plate
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)'
    ctx.shadowBlur = size * 0.45

    let x = width / 2
    let y = height / 2
    ctx.textAlign = 'center'

    if (typeof caption.at === 'object' && 'anchor' in caption.at) {
      const read = (value: FilmNumber) => typeof value === 'number' ? value : captionValue(plan, caption, value, time, composite)
      const point = placeOnFrame(caption.at, read, composite, pixel, width, height, true, sheet, marks)
      if (!point) {
        // Counted as measured for this slot, or every frame of it would read the light for this caption
        crowd?.measured.set(index, slot)
        ctx.restore()
        continue
      }
      x = point.x
      y = point.y
    } else if (caption.at === 'hole' || caption.at === 'einstein' || caption.at === 'companion') {
      const second = caption.at === 'companion' && composite.companionRadius > 0
      const hole = holeOnFrame(composite, pixel, second)
      const angle = caption.angle * Math.PI / 180
      // A spinning hole's shadow is not round: the label starts on its outline in that direction
      const shadow = composite.horizon * shadowScaleAt(composite.shadowShape, angle, composite.spinAxis)
      const edge = (second
        ? composite.companionRadius
        : caption.at === 'einstein' && composite.einstein > 0 ? composite.einstein : shadow) * composite.cameraZoom * pixel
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
      // A subtitle's `y` is its bottom, so one of one line and one of two share it
      y = caption.at[1] * height - (caption.subtitle ? blockHeight / 2 : 0)
    }
    const pointing = caption.at === 'hole' || caption.at === 'einstein' || caption.at === 'companion'
    if (caption.anchor && !pointing && caption.at !== 'bottom' && caption.at !== 'top' && caption.at !== 'center') ctx.textAlign = caption.anchor

    // The words stay in the frame, and under a letterbox in the picture; words given their own place may stand in a bar
    // (a scope film's subtitles), held by the safe margin alone
    const left = ctx.textAlign === 'center' ? x - widest / 2 : ctx.textAlign === 'right' ? x - widest : x
    x += Math.max(margin - left, 0) - Math.max(left + widest - (width - margin), 0)
    const room = Array.isArray(caption.at) ? SAFE_MARGIN * shortSide : margin
    y = Math.min(Math.max(y, room + blockHeight / 2), Math.max(height - room - blockHeight / 2, room + blockHeight / 2))
    const blockLeft = ctx.textAlign === 'center' ? x - widest / 2 : ctx.textAlign === 'right' ? x - widest : x
    // Only words there to be read are checked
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
      const zones = platformZones(plan.platforms ?? NO_PLATFORMS, plan.width, plan.height)
      const under = zones.length > 0 ? new Map<string, string[]>() : null
      for (const { platform, zone } of zones) {
        const apart = zone.right * width <= block.left || block.right <= zone.left * width || zone.bottom * height <= block.top || block.bottom <= zone.top * height
        if (!apart) under?.set(zone.what, [...under.get(zone.what) ?? [], platform])
      }
      if (under) for (const [what, names] of under) noteCrowd(crowd, `z${what}-${index}`, `${captionName(index, caption)} lies under the ${what} of ${names.join(', ')}`, time)
      blocks.push({ index, caption, block })
    }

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
      // A shade with feathered edges, part of the picture rather than a card laid on it: the block, grown by half its
      // feather so the words keep the full dark, drawn off the canvas and only its blurred shadow brought onto it
      const feather = size * PLATE_FEATHER
      const grow = feather / 2
      const away = width + (plateBlock.right - plateBlock.left) + 4 * feather
      ctx.save()
      ctx.globalAlpha = alpha * plate
      ctx.shadowColor = '#000000'
      ctx.shadowBlur = feather
      ctx.shadowOffsetX = away
      ctx.fillStyle = '#000000'
      fillRounded(ctx, plateBlock.left - grow - away, plateBlock.top - grow, plateBlock.right - plateBlock.left + 2 * grow, plateBlock.bottom - plateBlock.top + 2 * grow, size * 0.4)
      ctx.restore()
    }

    // `shown`: units there by now. With `revealAt`, all or none (whether the last has arrived): each piece fades in at
    // its own second below
    const local = time - caption.from
    const units = caption.reveal === 'letters' ? letters : caption.reveal === 'words' ? words : lines.length
    const timed = caption.revealAt
    const arrived = !caption.reveal ? 1
      : timed ? (local >= timed[timed.length - 1] + REVEAL_FADE ? 1 : 0)
        : Math.min(Math.max(local / caption.revealOver, 0), 1)
    const shown = arrived * units
    // When a piece arrives; a stressed term waits for it before it is stressed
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
        // The word being said wins, else a stressed term from its second on. `played`: emphases into it, -1 before;
        // `byTerm`: what takes the eye is the term's pieces on this line, else the word's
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

// Seconds a word or line given its own second takes to come in
const REVEAL_FADE = 0.15
// GROW: a growing word's most swell. GROW_ROOM: the share of each neighbouring space it may take, so a long term swells
// less and never runs into them. BOX_INK: a boxed word's letters
const GROW = 0.12
const GROW_ROOM = 0.6
const BOX_INK = '#0b0d12'
const easeOut = (share: number) => 1 - (1 - share) * (1 - share)

// The light of a caption's words against the picture: the dimmer of its two colours when any is drawn in the accent,
// except in a box, whose stressed word is dark ink on the accent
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
 * Draws a stressed piece at `left`, `baseline` on the line at `lineY`. `played`: emphases into it, 0 at the start, 1
 * played, Infinity for a term stressed throughout. `groupLeft`, `groupWide`: the stretch of the line its word or term
 * takes, which grow swells about the middle of and the underline, colour sweep and box cover; the first piece draws the
 * underline and the box. `sweep`: share of the stretch the colour has run across.
 */
function drawEmphasis (
  ctx: CanvasRenderingContext2D, caption: FilmCaption, text: string, left: number, baseline: number, lineY: number,
  groupLeft: number, groupWide: number, size: number, played: number, sweep: number, alpha: number
) {
  const share = Math.min(Math.max(played, 0), 1)
  const first = left <= groupLeft + 0.5
  const kind = caption.emphasis
  if (kind === 'color') {
    ctx.fillStyle = caption.color
    if (share < 1) ctx.fillText(text, left, baseline)
    ctx.globalAlpha = alpha * share
    ctx.fillStyle = caption.accent
    ctx.fillText(text, left, baseline)
    ctx.globalAlpha = alpha
  } else if (kind === 'grow') {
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
    ctx.fillStyle = caption.accent
    ctx.fillText(text, left, baseline)
    if (!first) return
    ctx.save()
    ctx.shadowColor = 'transparent'
    ctx.fillRect(groupLeft, lineY + size * 0.6, groupWide * easeOut(share), Math.max(1, size * 0.07))
    ctx.restore()
  } else if (kind === 'sweep') {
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
