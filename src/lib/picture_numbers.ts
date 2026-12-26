// A film's picture in numbers, for an agent that has not looked: film_watch.ts shrinks each frame to a grid of cells on
// the card; here, with no page, each frame's light, black and motion, and over the whole film where it is black, stands
// still, jumps in light, rushes or stops. scripts/laws/picture.mjs holds the arithmetic on patterns of known motion.
//
// Light is of the frame as shown, its sRGB codes weighed as the eye weighs them, 0 black to 1 white: not the scene's
// linear light (that is measure()'s `light`).

export const CELLS_ACROSS = 96
const BLACK = 8 / 255
const WHITE = 250 / 255
// A cell that changed: past what the eye tells of one step to the next
const CHANGED = 6 / 255

export interface FrameNumbers {
  light: number
  // Shares of the frame
  black: number
  white: number
  // The light's centroid, in shares of the frame from its top left; null in a black frame
  middle: [number, number] | null
  // A hash of the cells' bytes: equal in two frames drawn alike
  print: number
}

// Reads the frame at `left`, `top` of an RGBA picture `stride` pixels wide; its cells' light goes into `cells`,
// smoothed 3 by 3 (1 2 1 each way): an edge then spans cells, and its slope says how far it moved
export function readFrameNumbers (
  rgba: ArrayLike<number>, stride: number, left: number, top: number, columns: number, rows: number, cells: Float32Array, scratch: Float32Array
): FrameNumbers {
  let sum = 0
  let black = 0
  let white = 0
  let across = 0
  let down = 0
  let print = 0x811c9dc5
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const at = ((top + row) * stride + left + column) * 4
      const red = rgba[at]
      const green = rgba[at + 1]
      const blue = rgba[at + 2]
      print = Math.imul(print ^ (red | green << 8 | blue << 16), 0x01000193)
      const light = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255
      scratch[row * columns + column] = light
      sum += light
      across += light * (column + 0.5)
      down += light * (row + 0.5)
      if (light < BLACK) black++
      else if (light >= WHITE) white++
    }
  }
  smooth(scratch, columns, rows, cells)
  const count = columns * rows
  return {
    light: sum / count,
    black: black / count,
    white: white / count,
    middle: black === count ? null : [across / sum / columns, down / sum / rows],
    print: print >>> 0
  }
}

function smooth (from: Float32Array, columns: number, rows: number, into: Float32Array) {
  for (let row = 0; row < rows; row++) {
    const above = Math.max(row - 1, 0) * columns
    const own = row * columns
    const below = Math.min(row + 1, rows - 1) * columns
    for (let column = 0; column < columns; column++) {
      const before = Math.max(column - 1, 0)
      const after = Math.min(column + 1, columns - 1)
      into[own + column] = (from[above + before] + 2 * from[above + column] + from[above + after] +
        2 * (from[own + before] + 2 * from[own + column] + from[own + after]) +
        from[below + before] + 2 * from[below + column] + from[below + after]) / 16
    }
  }
}

export interface Motion {
  // A cell's mean absolute change of light, and the share of cells past CHANGED
  moved: number
  changed: number
  // The picture's move as a whole, its mean over the frame in shares of the width: the slide, zoom and turn that
  // together best explain the change where the light has a slope (dI = -(grad I . v), least squares). Motion every way
  // at once (a crowd of particles, a flicker) adds up to none. It reads a move of up to a cell or two, under two
  // hundredths of the width; past that the picture has passed its own slopes and it reads less
  pace: number
}

// The slide across and down, the zoom and the turn
const MOVES_KNOWN = 4
const sums = new Float64Array(MOVES_KNOWN * (MOVES_KNOWN + 1))
const row4 = new Float64Array(MOVES_KNOWN)

export function motionBetween (before: Float32Array, after: Float32Array, columns: number, rows: number): Motion {
  let moved = 0
  let changed = 0
  // Places are counted from the frame's middle in half widths, so the four unknowns are of one size
  const half = columns / 2
  sums.fill(0)
  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5 - rows / 2) / half
    for (let column = 0; column < columns; column++) {
      const at = row * columns + column
      const step = after[at] - before[at]
      moved += Math.abs(step)
      if (Math.abs(step) > CHANGED) changed++
      if (row === 0 || column === 0 || row === rows - 1 || column === columns - 1) continue
      const x = (column + 0.5 - half) / half
      const across = (after[at + 1] - after[at - 1] + before[at + 1] - before[at - 1]) / 4
      const down = (after[at + columns] - after[at - columns] + before[at + columns] - before[at - columns]) / 4
      row4[0] = across
      row4[1] = down
      row4[2] = across * x + down * y
      row4[3] = down * x - across * y
      for (let i = 0; i < MOVES_KNOWN; i++) {
        for (let j = 0; j < MOVES_KNOWN; j++) sums[i * (MOVES_KNOWN + 1) + j] += row4[i] * row4[j]
        sums[i * (MOVES_KNOWN + 1) + MOVES_KNOWN] -= row4[i] * step
      }
    }
  }
  const count = columns * rows
  return { moved: moved / count, changed: changed / count, pace: solved() ? meanPace(rows / columns) / columns : 0 }
}

// Solves the four sums in place, the unknowns left in their last column; false for a picture with no slope to tell by
function solved () {
  const wide = MOVES_KNOWN + 1
  let most = 0
  for (let i = 0; i < MOVES_KNOWN; i++) most = Math.max(most, sums[i * wide + i])
  if (most <= 0) return false
  // A direction the picture has next to no slope along is held at rest rather than told by noise
  for (let i = 0; i < MOVES_KNOWN; i++) sums[i * wide + i] += most * 1e-3
  for (let i = 0; i < MOVES_KNOWN; i++) {
    const pivot = sums[i * wide + i]
    for (let j = i; j < wide; j++) sums[i * wide + j] /= pivot
    for (let k = 0; k < MOVES_KNOWN; k++) {
      const share = sums[k * wide + i]
      if (k === i || share === 0) continue
      for (let j = i; j < wide; j++) sums[k * wide + j] -= share * sums[i * wide + j]
    }
  }
  return true
}

// The mean over the frame of how far that motion takes a place, in cells
function meanPace (tall: number) {
  const wide = MOVES_KNOWN + 1
  const [slideX, slideY, zoom, turn] = [sums[wide - 1], sums[2 * wide - 1], sums[3 * wide - 1], sums[4 * wide - 1]]
  let sum = 0
  for (let j = 0; j < PLACES; j++) {
    for (let i = 0; i < PLACES; i++) {
      const x = (2 * i + 1) / PLACES - 1
      const y = ((2 * j + 1) / PLACES - 1) * tall
      sum += Math.hypot(slideX + zoom * x - turn * y, slideY + zoom * y + turn * x)
    }
  }
  return sum / (PLACES * PLACES)
}
const PLACES = 6

// A film's frames as they were drawn, a number a frame each
export interface FilmNumbers { light: number[], black: number[], white: number[], moved: number[], pace: number[] }
export const createFilmNumbers = (): FilmNumbers => ({ light: [], black: [], white: [], moved: [], pace: [] })
// A shot or a reel's clip: frames from `from` up to `to`, the next one's first
export interface FilmPart { name: string, from: number, to: number }

// A frame is black when at least this share of it is; a black or still stretch is told from these many seconds on
const BLACK_FRAME = 0.995
const BLACK_SECONDS = 0.5
const STILL_SECONDS = 1
// A frame stands still when its cells changed by less than this on the average: a thirtieth of an 8-bit level
const STILL = 1 / 255 / 30
// A one-frame step of the whole frame's light that startles a viewer; two closer than JUMPS_APART, s, are told as one
const JUMP = 0.04
const JUMPS_APART = 0.5
const MOST_TOLD = 4
// Pace is read over windows of these seconds against the part's average while moving (over MOVES of its fastest):
// rushes at RUSH times that, as in film_descent.ts, stops under STOP of it
const WINDOW = 0.5
const RUSH = 3
const STOP = 1 / 3
const MOVES = 0.05
// A part whose fastest window is under this many widths a second has no motion of its own to be uneven
const LEAST_PACE = 0.01

const mean = (values: number[], from = 0, to = values.length) => {
  let sum = 0
  for (let index = from; index < to; index++) sum += values[index]
  return to > from ? sum / (to - from) : 0
}
const round = (value: number, digits: number) => String(Number(value.toFixed(digits)))
export const percent = (share: number) => `${round(share * 100, share < 0.1 ? 2 : 1)}%`

export function filmNumbersTold (numbers: FilmNumbers, fps: number, parts: readonly FilmPart[]): string[] {
  const { light, black, white, moved, pace } = numbers
  const frames = light.length
  if (frames === 0) return []
  const second = (frame: number) => round(frame / fps, 1)
  const spans = (holds: (frame: number) => boolean, least: number) => {
    const found: string[] = []
    for (let frame = 0; frame < frames; frame++) {
      if (!holds(frame)) continue
      const from = frame
      while (frame + 1 < frames && holds(frame + 1)) frame++
      if ((frame + 1 - from) / fps >= least) found.push(`${second(from)}-${second(frame + 1)} s`)
    }
    return found
  }
  const listed = (found: string[]) => found.length > MOST_TOLD * 2 ? `${found.slice(0, MOST_TOLD * 2).join(', ')} and ${found.length - MOST_TOLD * 2} more` : found.join(', ')

  let darkest = 0
  let lightest = 0
  let whitest = 0
  for (let frame = 1; frame < frames; frame++) {
    if (light[frame] < light[darkest]) darkest = frame
    if (light[frame] > light[lightest]) lightest = frame
    if (white[frame] > white[whitest]) whitest = frame
  }
  const lines = [`light ${percent(mean(light))} on average, from ${percent(light[darkest])} at ${second(darkest)} s to ${percent(light[lightest])} at ${second(lightest)} s` +
    (white[whitest] >= 0.01 ? `; ${percent(white[whitest])} of the frame burnt to white at ${second(whitest)} s` : '')]

  const isBlack = (frame: number) => black[frame] >= BLACK_FRAME
  const dark = spans(isBlack, BLACK_SECONDS)
  if (dark.length > 0) lines.push(`black ${listed(dark)}`)
  // A frame's motion is from the one before it, so the first says nothing
  const still = spans(frame => !isBlack(frame) && frame > 0 && moved[frame] < STILL, STILL_SECONDS)
  if (still.length > 0) lines.push(`stands still ${listed(still)}`)

  // A part's first frame is a cut's
  const cuts = new Set(parts.map(part => part.from))
  const jumps: { frame: number, step: number }[] = []
  for (let frame = 1; frame < frames; frame++) {
    const step = light[frame] - light[frame - 1]
    if (Math.abs(step) < JUMP || cuts.has(frame)) continue
    const last = jumps[jumps.length - 1]
    if (last && (frame - last.frame) / fps < JUMPS_APART) {
      if (Math.abs(step) > Math.abs(last.step)) jumps[jumps.length - 1] = { frame, step }
    } else jumps.push({ frame, step })
  }
  if (jumps.length > 0) {
    const worst = [...jumps].sort((a, b) => Math.abs(b.step) - Math.abs(a.step)).slice(0, MOST_TOLD).sort((a, b) => a.frame - b.frame)
    lines.push(`light jumps in one frame ${worst.map(({ frame, step }) => `${step > 0 ? '+' : '-'}${percent(Math.abs(step))} at ${second(frame)} s`).join(', ')}` +
      (jumps.length > worst.length ? ` and ${jumps.length - worst.length} times less` : ''))
  }

  // A width a second, so films of any rate and size compare
  const told = (value: number) => `${round(value * fps * 100, 1)}%`
  const all = parts.length > 0 ? parts : [{ name: '', from: 0, to: frames }]
  for (const part of all) lines.push(...uneven(part, pace, isBlack, fps, frames, second))
  if (parts.length > 1) {
    lines.push(`by part, its light and its pace in widths of the frame a second: ${parts.slice(0, 24).map(part => {
      const to = Math.min(part.to, frames)
      return `${part.name} ${percent(mean(light, part.from, to))}, ${told(mean(pace, part.from + 1, to))}`
    }).join('; ')}`)
  } else lines.push(`pace ${told(mean(pace, 1))} of the frame's width a second on average`)
  return lines
}

function uneven (part: FilmPart, pace: number[], isBlack: (frame: number) => boolean, fps: number, frames: number, second: (frame: number) => string) {
  const span = Math.max(1, Math.round(WINDOW * fps))
  const windows: { from: number, to: number, pace: number }[] = []
  for (let from = part.from + 1; from + span <= Math.min(part.to, frames); from += span) {
    let dark = false
    for (let frame = from; frame < from + span; frame++) dark ||= isBlack(frame)
    if (!dark) windows.push({ from, to: from + span, pace: mean(pace, from, from + span) })
  }
  if (windows.length < 4) return []
  const fastest = Math.max(...windows.map(window => window.pace))
  const moving = windows.filter(window => window.pace > MOVES * fastest)
  if (fastest * fps < LEAST_PACE) return []
  const average = mean(moving.map(window => window.pace))
  const found: string[] = []
  const where = part.name === '' ? '' : ` in ${part.name}`
  const rush = windows.filter(window => window.pace > RUSH * average)
  if (rush.length > 0) {
    const worst = rush.reduce((most, window) => window.pace > most.pace ? window : most)
    found.push(`rushes at ${second(worst.from)}-${second(worst.to)} s${where}, ${round(worst.pace / average, 1)} times its average pace there`)
  }
  // A stop is a run of slow windows with a moving one on both sides: a part may begin or end at rest
  const slow = (index: number) => windows[index].pace < STOP * average
  for (let index = 0; index < windows.length; index++) {
    if (!slow(index)) continue
    const from = index
    while (index + 1 < windows.length && slow(index + 1)) index++
    if (from > 0 && index + 1 < windows.length) found.push(`stops at ${second(windows[from].from)}-${second(windows[index].to)} s${where}, moving on both sides`)
  }
  return found.length > MOST_TOLD ? [...found.slice(0, MOST_TOLD), `and ${found.length - MOST_TOLD} more stops${where}`] : found
}
