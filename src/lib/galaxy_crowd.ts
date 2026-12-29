// The stars of a galaxy one by one, each at a place of its own in the disc, the bar, the bulge and the halo
// (galaxy_shaders.ts draws them: galaxyCrowdVertexShaderSource).
// - How many shine how bright is what is counted: of old stars the giants' branch, above a light l as l^-0.8 up to its tip,
//   of young ones the main sequence's upper end. So a galaxy seen whole is smooth, and stands apart into stars as a pixel
//   shrinks to parsecs, by the root of how many a pixel holds
// - Light is kept: what is drawn as stars is taken out of the light the rays gather (drawnShare)
// - A star is named by its cell and its rank there, the brightest first, so it stays the same one from everywhere. A cell is
//   a piece of a ring about its kind's axis; where fainter stars are wanted it falls into halves, each with stars of its own
// - They move: a ring of the disc turns at the disc's own speed there; the bulge and the halo are three crowds, each turning
//   round an axis of its own, which together give the bulge's random speeds and its slow turn
//
// Simplifications, taken as recommended by the operator's standing word (09.12.2026) on 29.12.2026, each with what it leaves
// out, where it stops holding and what nature's law would cost, by estimate:
// - a star goes round in a circle, a ring's stars at one rate: left out are its swings in and out of the plane and off the
//   circle. Its speed is within a sixth of the disc's there, as nature's own scatter is, but no star of the bulge falls through
//   the middle: seen where a film follows one star of the bulge for some tens of millions of years. Each star's orbit solved
//   in the galaxy's pull: 100 steps a star a frame, some 10 ms, and no cell to find it by
// - the bar's stars stand still in the bar, where nature's stream along it: seen where a film watches the bar from within.
//   The same cost
// - stars too faint for a frame's count (DEALT_MOST) stay smooth light, their unevenness left out: some half of the whole grain
//   where a pixel holds more than a star of the giants' tip, as round the bulge. Each star drawn: ten times the pass
//
// Lengths are kiloparsecs, times millions of years, light the disc's own unit, 1e8 Suns (galaxy_shaders.ts).

import { GALAXY_PATTERN, galaxyTurning, type GalaxyFrame } from './galaxy'
import { KPC_MYR_PER_KM_S } from './units'

export const CROWD_DISC = 0
export const CROWD_BAR = 1
export const CROWD_BALL = 2
export const CROWD_YOUNG = 3

/** The light of the whole old disc over exp(-r / 3.3), and its layers' shares and heights, h of sech^2(z / h) */
export const DISC_LIGHT = 1.35
export const DISC_LAYERS = [[0.18, 1.6], [0.5, 0.46], [0.5, 0.15]] as const
/**
 * Old stars of the middle as a multi-Gaussian expansion (Emsellem, Monnet and Bacon 1994): light, then width along the bar,
 * across it and up. The middle itself, the bulge in two, the bar; the bar's long thin part, the halo in three
 */
export const MIDDLE_LIGHTS = [
  [24, 0.045, 0.045, 0.040], [34, 0.24, 0.22, 0.19], [7.2, 0.62, 0.50, 0.42], [1.7, 1.45, 0.56, 0.40],
  [0.95, 2.35, 0.58, 0.20], [0.16, 1.15, 1.10, 0.80], [0.013, 2.4, 2.4, 1.7], [0.0011, 5, 5, 3.6]
] as const
const BAR = [3, 4]
const BALL = [1, 2, 5, 6, 7]

/**
 * The brightest old star, the tip of the giants' branch: some 1 000 Suns in the visible (its V -2.7), and of the young ones
 * those just under the stars drawn as families; both in units of 1e8 Suns
 */
export const GIANT = 1e-5
export const YOUNG_GIANT = 8e-5
/** Stars above a light l go as l^-slope: giants 0.32 a magnitude (Lee, Freedman and Madore 1993 count them so) */
export const GIANT_SLOPE = 0.8
export const YOUNG_SLOPE = 1 / 0.85
/**
 * How bright a young star has to be to show, over what an old one has to: they crowd in the arms, whose own light, which crowdGlow
 * leaves out, is some four times what it tells
 */
export const YOUNG_LEAST = 4 * GIANT / YOUNG_GIANT
/** The faintest drawn, against the brightest: where the giants' branch leaves the main sequence, two Suns, and ten Suns */
export const GIANT_LAST = 0.002
export const YOUNG_LAST = 0.00125
/** The young light's most, against its mean at a radius, that stars are dealt for; past it each is brighter */
export const YOUNG_MOST = 1.6
export const YOUNG_HEIGHT = 0.060

function sech2 (x: number) {
  const up = Math.exp(Math.min(Math.abs(x), 20))
  const both = up + 1 / up
  return 4 / (both * both)
}

// The light of a crowd whose brightest star is 1, over the count's scale: slope times the integral of l^-slope to 1
const lightOf = (slope: number, last: number) => slope * (1 - last ** (1 - slope)) / (1 - slope)
export const GIANT_WHOLE = lightOf(GIANT_SLOPE, 0)
export const YOUNG_WHOLE = lightOf(YOUNG_SLOPE, YOUNG_LAST)

/**
 * The old stars' light along a line, roughly, a round ball's for the middle's and the halo's: brightness, one over twice the
 * width squared. And the least light about a star, a black sky's on the screen
 */
export const GLOWS = [[18.7, 10], [8.7, 2], [2.4, 0.7], [0.12, 0.12]] as const
export const GLOW_LEAST = 0.03
// exp(-x) and sech^2(x) near enough, as fractions: a list reads crowdGlow some ten thousand times
const dies = (x: number) => 1 / (1 + x * (1 + x * (0.5 + x * (1 / 6 + x / 24))))
function thins (x: number) {
  const x2 = x * x
  const c = 1 + x2 * (0.5 + x2 * (1 / 24 + x2 / 720))
  return 1 / (c * c)
}
const [[BULGE, BULGE_NARROW], [BULGE_WIDE, BULGE_WIDE_NARROW], [BAR_WIDE, BAR_WIDE_NARROW], [DARKER, DARKER_NARROW]] = GLOWS
const [[LAYER_A, HIGH_A], [LAYER_B, HIGH_B], [LAYER_C, HIGH_C]] = DISC_LAYERS
/** How far along the disc a low line gathers its light, on either side of where it passes the middle */
export const GLOW_ALONG = 4
/**
 * How bright a galaxy is about a line, roughly: what a star has to show against. The line passes the middle at `b`, there `high`
 * over the plane, and climbs by `slope` of its way. Mirrored in GLSL: crowdGlow in galaxy_shaders.ts
 */
export function crowdGlow (b: number, high: number, slope: number, thick: number) {
  const b2 = b * b
  const over = Math.max(Math.abs(high) - GLOW_ALONG * Math.abs(slope), 0) / thick
  const s2 = slope * slope
  const t2 = thick * thick / 10.89
  return GLOW_LEAST + BULGE * dies(BULGE_NARROW * b2) + BULGE_WIDE * dies(BULGE_WIDE_NARROW * b2) + BAR_WIDE * dies(BAR_WIDE_NARROW * b2) + DARKER * dies(DARKER_NARROW * b2) +
    DISC_LIGHT * dies(b / 3.3) * (LAYER_A * thins(over / HIGH_A) / Math.sqrt(s2 + HIGH_A * HIGH_A * t2) +
      LAYER_B * thins(over / HIGH_B) / Math.sqrt(s2 + HIGH_B * HIGH_B * t2) + LAYER_C * thins(over / HIGH_C) / Math.sqrt(s2 + HIGH_C * HIGH_C * t2))
}

/** The shape the crowds are dealt by */
export interface CrowdShape {
  thick: number
  bar: number
  barLength: number
  bulge: number
  young: number
}

/** Light of a kind's stars a cubic kiloparsec. Mirrored in GLSL: crowdDensity in galaxy_shaders.ts, but the young's, whose there is the map's */
export function crowdDensity (kind: number, x: number, y: number, z: number, shape: CrowdShape) {
  if (kind === CROWD_DISC || kind === CROWD_YOUNG) {
    const r = Math.sqrt(x * x + y * y)
    if (kind === CROWD_YOUNG) {
      const h = YOUNG_HEIGHT * shape.thick
      return shape.young * YOUNG_MOST * Math.exp(-r / 4.4) / (1 + Math.exp((r - 15) / 1.5)) * 0.5 / h * sech2(z / h)
    }
    let sum = 0
    for (let i = 0; i < DISC_LAYERS.length; i++) {
      const h = DISC_LAYERS[i][1] * shape.thick
      sum += DISC_LAYERS[i][0] * 0.5 / h * sech2(z / h)
    }
    return DISC_LIGHT * Math.exp(-r / 3.3) / (1 + Math.exp((r - 17) / 1.6)) * sum
  }
  const which = kind === CROWD_BAR ? BAR : BALL
  const long = kind === CROWD_BAR ? shape.barLength : 1
  let sum = 0
  for (let i = 0; i < which.length; i++) {
    const g = MIDDLE_LIGHTS[which[i]]
    const u = x / (g[1] * long)
    const v = y / g[2]
    const w = z / g[3]
    sum += g[0] * Math.exp(-0.5 * (u * u + v * v + w * w))
  }
  return sum * (kind === CROWD_BAR ? shape.bar : shape.bulge)
}

/** Stars a batch deals out, how many a frame aims to deal, and the most batches: frame time */
export const CROWD_BATCH = 512
const DEALT_MOST = 4.0e6
const BATCHES_MOST = 9000
/** Floats of a batch: its ring (radii squared, way round and how far), its rise (heights, its cell's first count, 1 / stars a count), its name (axes, light at most, first star, salt) */
export const CROWD_FLOATS = 12

// A star shows from a twentieth of the light about it: two levels of 255 on the default curve (Range), as GLOW_LEAST on black
const SHOWS = 0.07

// ---- The cells ----

// A cell holds CELL_STARS stars, the next in brightness after those of the cell it is a half of, so cells grow small where
// faint stars show and a list wastes little on those that do not. What a cell is hangs on the galaxy's shape alone
const CELL_STARS = 2 * CROWD_BATCH
// Where its middle holds less than this share of the most its density comes to, a cell of over EVEN_FROM stars a count is halved
// before it is given any: they are dealt evenly and kept by the density, so an uneven cell is mostly stars that stand nowhere
const EVEN = 0.45
const EVEN_FROM = 1600
const CELLS_MOST = 40000

interface Rings {
  kind: number
  /** Radii, those of the bar by Bar Length; the height of its pile, those of the disc and the young by Thickness */
  radii: readonly number[]
  tall: number
  /** How much finer a cell is cut up and down than along */
  steep: number
}
const KINDS: readonly Rings[] = [
  { kind: CROWD_DISC, radii: [0, 0.4, 0.9, 1.6, 2.5, 3.6, 5, 6.7, 8.7, 11, 14, 18, 23], tall: 4, steep: 3 },
  { kind: CROWD_BAR, radii: [0, 1.8, 6.5], tall: 1.3, steep: 3 },
  { kind: CROWD_BALL, radii: [0, 0.2, 0.5, 0.9, 1.5, 2.4, 3.8, 6, 9.5, 15], tall: 15, steep: 1 },
  { kind: CROWD_YOUNG, radii: [0.8, 1.6, 2.5, 3.6, 5, 6.7, 8.7, 11, 14, 18], tall: 0.25, steep: 6 }
]
// The pieces a ring starts from: quarters, over the plane and under it
const QUARTERS = 4

/** The axes of the ball's three crowds, square to each other and as steep to the plane, which leaves them the bulge's slow turn, 110 km/s */
const AXES = [0, 1, 2].map(k => [Math.sqrt(2 / 3) * Math.cos(2 * Math.PI * k / 3 + 0.4), Math.sqrt(2 / 3) * Math.sin(2 * Math.PI * k / 3 + 0.4), Math.sqrt(1 / 3)])
/** Their speed, so that along any line it spreads by the bulge's 110 km/s, and the core within which it falls off */
const BALL_SPEED = 190 * KPC_MYR_PER_KM_S
const BALL_CORE = 0.4
/** The crowds by the axes they turn round: the disc's, the bar's, the young stars', the ball's three */
export const CROWD_AXES = 3 + AXES.length
// Each one's kind, a row of KINDS
const KIND_OF = [0, 1, 3, ...AXES.map(() => 2)]
const YOUNG_AXES = 2
const YOUNG_ROW = 3

/** Radians a million years a ring of a kind turns against the arms' frame; the ball's in the frame that does not turn */
export const crowdTurning = (kind: number, r: number) =>
  kind === CROWD_BAR ? 0 : kind === CROWD_BALL ? BALL_SPEED / Math.hypot(r, BALL_CORE) : galaxyTurning(r) - GALAXY_PATTERN

export interface CrowdView {
  /** The picture, device pixels, how many a CSS pixel is, its zoom and the point that holds, CSS pixels */
  width: number
  height: number
  ratio: number
  zoom: number
  zoomX: number
  zoomY: number
}

export interface GalaxyCrowd {
  /** The batches to draw, CROWD_FLOATS each */
  batches: Float32Array
  count: number
  /** Counts the lists laid, so the pass sends each once */
  version: number
  /** Three axes for each crowd, in the galaxy's frame */
  axes: Float32Array
  /** The light a star has to have to show, over the giants' tip, times crowdGlow and the distance squared; no star reaches 1e9 */
  least: number
  /** Lays the list for a frame */
  lay: (frame: GalaxyFrame, view: CrowdView) => void
}

/** A star's spread on the picture, device pixels: the lens's point, never under a pixel */
export const starPoint = (ratio: number) => Math.max(0.55 * ratio, 0.55)

// What a cell is kept as
const R0 = 0
const R1 = 1
const START = 2
const ROUND = 3
const H0 = 4
const H1 = 5
// Its middle, before its ring's turn, and half its diagonal
const X = 6
const Y = 7
const Z = 8
const WIDE = 9
// The most light a cubic kiloparsec there, its stars a count, the counts of its first star and past its last, the first of its
// two halves (0: not cut yet), its name
const MOST = 10
const EACH = 11
const FIRST = 12
const PAST = 13
const HALVES = 14
const NAME = 15
const CELL = 16

// A cell's stars are listed by what shows this share of its half width from its middle toward the dark. Told by its darkest corner
// a list is three parts stars that do not show; so a corner lacks some stars it should, a hundredth of the light there
const LOOSE = 0.35

// The widest even cells in view, the most of them
const SEEDS_MOST = 12000
const SEED = 6

export function createGalaxyCrowd (): GalaxyCrowd {
  const batches = new Float32Array(CROWD_FLOATS * BATCHES_MOST)
  const axes = new Float32Array(9 * CROWD_AXES)
  const shape: CrowdShape = { thick: NaN, bar: 0, barLength: 1, bulge: 0, young: 0 }
  const crowd: GalaxyCrowd = { batches, count: 0, version: 0, axes, least: 1e9, lay }

  // Star Light: each star so much brighter, and as many times fewer
  let light = 1
  const cells = new Float64Array(CELL * CELLS_MOST)
  let cut = 0
  // The first cell of each row of KINDS
  const roots = new Int32Array(KINDS.length)

  // Half the diagonal of a piece of a ring about its middle
  function widthOf (r0: number, r1: number, round: number, tall: number) {
    const middle = 0.5 * (r0 + r1)
    const c = Math.cos(0.5 * round)
    const s = Math.sin(0.5 * round)
    const outer = (r1 * c - middle) ** 2 + (r1 * s) ** 2
    const inner = (r0 * c - middle) ** 2 + (r0 * s) ** 2
    return Math.sqrt(Math.max(outer, inner, (r1 - middle) ** 2) + 0.25 * tall * tall)
  }

  // The light of a crowd's stars a count, over Star Light's: the ball's is shared by its three
  const wholeOf = (kind: number) => kind === CROWD_YOUNG ? YOUNG_WHOLE * YOUNG_GIANT : GIANT_WHOLE * GIANT * (kind === CROWD_BALL ? AXES.length : 1)

  // Lays a cell of a kind whose first star comes after `first` counts; its place in `cells`
  function layCell (kind: number, r0: number, r1: number, start: number, round: number, h0: number, h1: number, first: number, name: number) {
    const at = CELL * cut++
    const middle = 0.5 * (r0 + r1)
    const x = middle * Math.cos(start + 0.5 * round)
    const y = middle * Math.sin(start + 0.5 * round)
    // The most light its kind gives anywhere in it
    const low = h0 * h1 <= 0 ? 0 : Math.min(Math.abs(h0), Math.abs(h1))
    const flat = widthOf(r0, r1, round, 0)
    const most = kind === CROWD_BALL
      ? crowdDensity(kind, Math.hypot(r0, low), 0, 0, shape)
      : kind === CROWD_BAR
        ? crowdDensity(kind, Math.max(Math.abs(x) - flat, 0), Math.max(Math.abs(y) - flat, 0), low, shape)
        : crowdDensity(kind, r0, 0, low, shape)
    const each = most * 0.5 * (r1 * r1 - r0 * r0) * round * (h1 - h0) / (wholeOf(kind) * light)
    cells[at + R0] = r0
    cells[at + R1] = r1
    cells[at + START] = start
    cells[at + ROUND] = round
    cells[at + H0] = h0
    cells[at + H1] = h1
    cells[at + X] = x
    cells[at + Y] = y
    cells[at + Z] = 0.5 * (h0 + h1)
    // The young stand about the sheet of gas, which rises and sinks
    cells[at + WIDE] = widthOf(r0, r1, round, h1 - h0) + (kind === CROWD_YOUNG ? 0.2 : 0)
    cells[at + MOST] = most
    cells[at + EACH] = each
    cells[at + FIRST] = first
    const uneven = each > EVEN_FROM && crowdDensity(kind, x, y, 0.5 * (h0 + h1), shape) < EVEN * most
    cells[at + PAST] = uneven ? first : first + CELL_STARS / Math.max(each, 1e-9)
    cells[at + HALVES] = 0
    cells[at + NAME] = name
    return at
  }

  // Cuts a cell across its longest side
  function halve (at: number, kind: number, steep: number) {
    const r0 = cells[at + R0]
    const r1 = cells[at + R1]
    const start = cells[at + START]
    const round = cells[at + ROUND]
    const h0 = cells[at + H0]
    const h1 = cells[at + H1]
    const past = cells[at + PAST]
    const name = cells[at + NAME] * 2
    const one = (name + 1) % 16777213
    const two = (name + 2) % 16777213
    const deep = r1 - r0
    const long = 0.5 * (r0 + r1) * round
    const tall = (h1 - h0) * steep
    if (tall >= deep && tall >= long) {
      const middle = 0.5 * (h0 + h1)
      cells[at + HALVES] = layCell(kind, r0, r1, start, round, h0, middle, past, one)
      layCell(kind, r0, r1, start, round, middle, h1, past, two)
    } else if (long >= deep) {
      cells[at + HALVES] = layCell(kind, r0, r1, start, 0.5 * round, h0, h1, past, one)
      layCell(kind, r0, r1, start + 0.5 * round, 0.5 * round, h0, h1, past, two)
    } else {
      const middle = 0.5 * (r0 + r1)
      cells[at + HALVES] = layCell(kind, r0, middle, start, round, h0, h1, past, one)
      layCell(kind, middle, r1, start, round, h0, h1, past, two)
    }
  }

  function layRoots (f: GalaxyFrame) {
    if (cut < 0.7 * CELLS_MOST && shape.thick === f.galaxyThick && shape.bar === f.galaxyBar && shape.barLength === f.galaxyBarLength &&
      shape.bulge === f.galaxyBulge && shape.young === f.galaxyYoungLight) return
    shape.thick = f.galaxyThick
    shape.bar = f.galaxyBar
    shape.barLength = f.galaxyBarLength
    shape.bulge = f.galaxyBulge
    shape.young = f.galaxyYoungLight
    cut = 0
    for (let k = 0; k < KINDS.length; k++) {
      const { kind, radii } = KINDS[k]
      const long = kind === CROWD_BAR ? Math.max(shape.barLength, 0.4) : 1
      const tall = KINDS[k].tall * (kind === CROWD_DISC || kind === CROWD_YOUNG ? shape.thick : 1)
      roots[k] = CELL * cut
      for (let i = 0; i + 1 < radii.length; i++) {
        for (let part = 0; part < 2 * QUARTERS; part++) {
          const under = part >= QUARTERS
          layCell(
            kind, radii[i] * long, radii[i + 1] * long, part % QUARTERS * 0.5 * Math.PI, 0.5 * Math.PI, under ? -tall : 0, under ? 0 : tall, 1,
            (k * 1000 + i * 50 + part + 1) * 97
          )
        }
      }
    }
  }

  // ---- The camera ----

  // The camera against a crowd's axes: rows right, down, ahead, then where the axes' middle stands
  const against = new Float64Array(12)
  const eye = new Float64Array(3)
  const own = new Float64Array(9)
  // The picture's sides as planes through the camera, each with its length
  let focal = 1
  let left = 0
  let right = 0
  let top = 0
  let bottom = 0
  let leftLong = 1
  let rightLong = 1
  let topLong = 1
  let bottomLong = 1
  // The way up from the plane and the camera's own height, in the camera's axes
  let upX = 0
  let upY = 0
  let upZ = 0
  let eyeHigh = 0
  // The line last measured: how far off the galaxy's middle it passes, how high over the plane there, and how it climbs
  let off = 0
  let high = 0
  let climb = 0

  // A line along x, y, z of the camera's axes, of length `long`
  function measure (x: number, y: number, z: number, long: number) {
    const cx = eye[1] * z - eye[2] * y
    const cy = eye[2] * x - eye[0] * z
    const cz = eye[0] * y - eye[1] * x
    off = Math.sqrt(cx * cx + cy * cy + cz * cz) / long
    climb = (x * upX + y * upY + z * upZ) / long
    high = eyeHigh - (eye[0] * x + eye[1] * y + eye[2] * z) / long * climb
  }

  function layAxes (clock: number) {
    // The ball's axes stand still while the arms' frame turns
    const back = -(GALAXY_PATTERN * clock) % (2 * Math.PI)
    const c = Math.cos(back)
    const s = Math.sin(back)
    for (let turns = 0; turns < CROWD_AXES; turns++) {
      own.fill(0)
      if (turns < 3) own[0] = own[4] = own[8] = 1
      else {
        const axis = AXES[turns - 3]
        const flat = Math.hypot(axis[0], axis[1])
        own[0] = -axis[1] / flat
        own[1] = axis[0] / flat
        own[3] = -axis[2] * axis[0] / flat
        own[4] = -axis[2] * axis[1] / flat
        own[5] = flat
        own[6] = axis[0]
        own[7] = axis[1]
        own[8] = axis[2]
        for (let k = 0; k < 9; k += 3) {
          const x = own[k]
          own[k] = c * x - s * own[k + 1]
          own[k + 1] = s * x + c * own[k + 1]
        }
      }
      for (let k = 0; k < 9; k++) axes[9 * turns + k] = own[k]
    }
  }

  function face (turns: number, view: Float64Array) {
    for (let row = 0; row < 3; row++) {
      const x = view[3 + 3 * row]
      const y = view[4 + 3 * row]
      const z = view[5 + 3 * row]
      for (let k = 0; k < 3; k++) {
        against[3 * row + k] = x * axes[9 * turns + 3 * k] + y * axes[9 * turns + 3 * k + 1] + z * axes[9 * turns + 3 * k + 2]
      }
    }
  }

  // One side of the picture before the zoom, from its axis
  const sideAt = (edge: number, fixed: number, middle: number, zoom: number) => fixed + (edge - fixed) / zoom - middle

  function layCamera (f: GalaxyFrame, v: CrowdView) {
    const view = f.view
    focal = f.focal * v.ratio
    // A few pixels past the picture's sides
    left = sideAt(-4, v.zoomX * v.ratio, f.middleX * v.ratio, v.zoom)
    right = sideAt(v.width + 4, v.zoomX * v.ratio, f.middleX * v.ratio, v.zoom)
    top = sideAt(-4, v.zoomY * v.ratio, f.middleY * v.ratio, v.zoom)
    bottom = sideAt(v.height + 4, v.zoomY * v.ratio, f.middleY * v.ratio, v.zoom)
    leftLong = Math.hypot(focal, left)
    rightLong = Math.hypot(focal, right)
    topLong = Math.hypot(focal, top)
    bottomLong = Math.hypot(focal, bottom)
    for (let row = 0; row < 3; row++) {
      eye[row] = view[3 + 3 * row] * view[0] + view[4 + 3 * row] * view[1] + view[5 + 3 * row] * view[2]
      against[9 + row] = -eye[row]
    }
    upX = view[5]
    upY = view[8]
    upZ = view[11]
    eyeHigh = view[2]
  }

  // ---- The list ----

  let drawn = 0
  let salt = 0
  // least: what a star has to give, over crowdGlow and the distance squared; shown: the same for a star as bright as the sky about it
  let least = 0
  let shown = 0
  let width = 1
  let height = 1
  // The ring a walk is in: its row of KINDS, its axes, its turn
  let row = 0
  let turns = 0
  let turned = 0
  let turnC = 1
  let turnS = 0
  // The rings' turns, by their place in the frame's order
  const rings = KIND_OF.reduce((sum, k) => sum + KINDS[k].radii.length - 1, 0)
  const ringTurned = new Float64Array(rings)
  let ring = 0
  // The widest even cells in view: the cell, its ring, axes and row, its stars a count, how dark its sky is (darkness), and what share
  // of it is in the picture
  const seeds = new Float64Array(SEED * SEEDS_MOST)
  let seeded = 0
  let share = 0
  let inside = 1

  function turnTo (angle: number) {
    turned = angle
    turnC = Math.cos(angle)
    turnS = Math.sin(angle)
  }

  // crowdGlow by the square of the distance about a cell, told a little toward its dark side (LOOSE); -1 where it is off the picture
  function lightAbout (at: number) {
    const lx = turnC * cells[at + X] - turnS * cells[at + Y]
    const ly = turnS * cells[at + X] + turnC * cells[at + Y]
    const lz = cells[at + Z]
    const x = against[0] * lx + against[1] * ly + against[2] * lz + against[9]
    const y = against[3] * lx + against[4] * ly + against[5] * lz + against[10]
    const z = against[6] * lx + against[7] * ly + against[8] * lz + against[11]
    const wide = cells[at + WIDE]
    if (z < -wide || x * focal - left * z < -wide * leftLong || right * z - x * focal < -wide * rightLong ||
      y * focal - top * z < -wide * topLong || bottom * z - y * focal < -wide * bottomLong) return -1
    const far = Math.max(Math.sqrt(x * x + y * y + z * z), 1e-9)
    measure(x, y, z, far)
    const reach = LOOSE * wide
    const near = Math.max(far - reach, 0)
    inside = Math.min(1, 0.5 * width * far / wide) * Math.min(1, 0.5 * height * far / wide)
    return crowdGlow(off + reach, Math.abs(high) + reach, climb, shape.thick) * near * near * (row === YOUNG_ROW ? YOUNG_LEAST : 1)
  }
  const lastCount = (young: boolean) => young ? YOUNG_LAST ** -YOUNG_SLOPE : GIANT_LAST ** -GIANT_SLOPE

  // Halves a cell the first time its halves are asked for; false where there is no room
  function halved (at: number) {
    if (cells[at + HALVES] !== 0) return true
    if (cut + 2 > CELLS_MOST) return false
    halve(at, KINDS[row].kind, KINDS[row].steep)
    return true
  }

  // Finds the widest cells in view that are given stars, under a cell that is not
  function seed (at: number) {
    const about = lightAbout(at)
    if (about < 0 || SHOWS * shown * about >= 1) return
    if (cells[at + PAST] > cells[at + FIRST]) {
      if (seeded >= SEEDS_MOST) return
      const s = SEED * seeded++
      seeds[s] = at
      seeds[s + 1] = ring
      seeds[s + 2] = turns
      seeds[s + 3] = cells[at + EACH]
      // How many a count passes for each of the least's own, to the kind's slope
      seeds[s + 4] = about
      seeds[s + 5] = inside
      return
    }
    if (!halved(at)) return
    const halves = cells[at + HALVES]
    seed(halves)
    seed(halves + CELL)
  }

  // How many stars would be dealt where one has to have this share of the light about it
  function dealing (asked: number) {
    const old = (asked * shown) ** -GIANT_SLOPE
    const young = (asked * shown) ** -YOUNG_SLOPE
    const lastOld = lastCount(false)
    const lastYoung = lastCount(true)
    let sum = 0
    for (let s = 0; s < SEED * seeded; s += SEED) {
      const isYoung = seeds[s + 2] === YOUNG_AXES
      const stars = seeds[s + 3] * (Math.min(isYoung ? young * seeds[s + 4] : old * seeds[s + 4], isYoung ? lastYoung : lastOld) - 1)
      if (stars <= 0) continue
      // Its first cell is dealt whole, those under it where they are in view, each to the end of a batch
      sum += Math.min(stars, CELL_STARS) + Math.max(stars - CELL_STARS, 0) * seeds[s + 5] + 0.5 * CROWD_BATCH
    }
    return sum
  }

  // Deals a cell's stars that show, and its halves'
  function deal (at: number, about: number) {
    const young = row === YOUNG_ROW
    const asked = least * about
    if (asked >= 1 || drawn >= BATCHES_MOST) return
    const wanted = Math.max(asked, young ? YOUNG_LAST : GIANT_LAST) ** (young ? -YOUNG_SLOPE : -GIANT_SLOPE)
    const first = cells[at + FIRST]
    const past = cells[at + PAST]
    const each = cells[at + EACH]
    if (wanted <= first) return
    const stars = past > first ? Math.min(Math.ceil(each * (wanted - first)), CELL_STARS) : 0
    for (let from = 0; from < stars && drawn < BATCHES_MOST; from += CROWD_BATCH) {
      const b = CROWD_FLOATS * drawn++
      batches[b] = cells[at + R0] * cells[at + R0]
      batches[b + 1] = cells[at + R1] * cells[at + R1]
      batches[b + 2] = (cells[at + START] + turned) % (2 * Math.PI)
      batches[b + 3] = cells[at + ROUND]
      batches[b + 4] = cells[at + H0]
      batches[b + 5] = cells[at + H1]
      batches[b + 6] = first
      batches[b + 7] = 1 / each
      batches[b + 8] = turns
      batches[b + 9] = cells[at + MOST]
      batches[b + 10] = from
      batches[b + 11] = (cells[at + NAME] + salt + turns * 200003) % 16777213
    }
    if (wanted <= past || !halved(at)) return
    const halves = cells[at + HALVES]
    const one = lightAbout(halves)
    if (one >= 0) deal(halves, one)
    const two = lightAbout(halves + CELL)
    if (two >= 0) deal(halves + CELL, two)
  }

  const key = new Float64Array(28).fill(NaN)
  let same = true
  function keep (i: number, value: number) {
    same &&= key[i] === value
    key[i] = value
  }
  function moved (f: GalaxyFrame, v: CrowdView) {
    same = true
    for (let i = 0; i < 12; i++) keep(i, f.view[i])
    keep(12, f.clock)
    keep(13, f.focal)
    keep(14, f.middleX)
    keep(15, f.middleY)
    keep(16, f.galaxySeed)
    keep(17, f.galaxyThick)
    keep(18, f.galaxyBar + 1e3 * f.galaxyBarLength)
    keep(19, f.galaxyBulge)
    keep(20, f.galaxyYoungLight)
    keep(21, f.galaxyStarLight)
    keep(22, v.width)
    keep(23, v.height)
    keep(24, v.ratio)
    keep(25, v.zoom)
    keep(26, v.zoomX)
    keep(27, v.zoomY)
    return !same
  }

  function lay (f: GalaxyFrame, v: CrowdView) {
    if (f.galaxyStars <= 0 || f.galaxyStarLight <= 0) {
      crowd.count = 0
      crowd.least = 1e9
      key[0] = NaN
      return
    }
    if (!moved(f, v)) return
    if (light !== f.galaxyStarLight) shape.thick = NaN
    light = f.galaxyStarLight
    salt = f.galaxySeed * 7919
    layRoots(f)
    layAxes(f.clock)
    layCamera(f, v)
    const point = starPoint(v.ratio)
    const long = focal * v.zoom
    shown = 2 * Math.PI * point * point / (long * long * GIANT * light)
    width = (right - left) / focal
    height = (bottom - top) / focal

    seeded = 0
    ring = 0
    for (turns = 0; turns < CROWD_AXES; turns++) {
      row = KIND_OF[turns]
      const { kind, radii } = KINDS[row]
      face(turns, f.view)
      for (let i = 0; i + 1 < radii.length; i++, ring++) {
        const first = roots[row] + CELL * 2 * QUARTERS * i
        turnTo((crowdTurning(kind, 0.5 * (cells[first + R0] + cells[first + R1])) * f.clock) % (2 * Math.PI))
        ringTurned[ring] = turned
        for (let part = 0; part < 2 * QUARTERS; part++) seed(first + CELL * part)
      }
    }
    // One power for each kind, so that `dealing` takes none for a cell
    for (let s = 0; s < SEED * seeded; s += SEED) {
      seeds[s + 4] = Math.max(seeds[s + 4], 1e-12) ** (seeds[s + 2] === YOUNG_AXES ? -YOUNG_SLOPE : -GIANT_SLOPE)
    }
    // What share of the light about it a star has to have: SHOWS, or more where that is more stars than a frame deals
    share = SHOWS
    if (dealing(share) > DEALT_MOST) {
      let low = Math.log(SHOWS)
      let more = low + 9
      for (let i = 0; i < 12; i++) {
        const middle = 0.5 * (low + more)
        if (dealing(Math.exp(middle)) > DEALT_MOST) low = middle
        else more = middle
      }
      share = Math.exp(more)
    }
    // A list that does not fit is laid again for brighter stars alone
    for (let tries = 0; tries < 8; tries++, share *= 1.3) {
      least = share * shown
      drawn = 0
      let facing = -1
      ring = -1
      for (let s = 0; s < SEED * seeded; s += SEED) {
        if (seeds[s + 2] !== facing) {
          facing = turns = seeds[s + 2]
          row = KIND_OF[turns]
          face(turns, f.view)
        }
        if (seeds[s + 1] !== ring) {
          ring = seeds[s + 1]
          turnTo(ringTurned[ring])
        }
        deal(seeds[s], seeds[s + 4] ** (row === YOUNG_ROW ? -1 / YOUNG_SLOPE : -1 / GIANT_SLOPE))
      }
      if (drawn < BATCHES_MOST) break
    }
    crowd.least = least
    crowd.count = drawn
    crowd.version++
  }

  return crowd
}
