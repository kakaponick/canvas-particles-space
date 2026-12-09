// Sheet Marks: what a diagram draws round a body that physics places, worked out by the scene and drawn on the
// space sheet's surface, or in the sheet's own space, so it rides the camera, the well and the body:
//
// - Light Path (lightPath): the path light takes from a source on the sheet to an observer on it, the ray of
//   the same medium the flash's photons and Light Front run through (light_front.ts: for light a static hole
//   is, in isotropic coordinates, the index n(ρ) = (1 + rs/4ρ)³ / (1 - rs/4ρ)), laid on the sheet by the
//   sheet's own measure, where matter that far from the hole stands (sheetRadius there), and Straight Path,
//   its twin: the straight way the light would take across the sheet with no body.
//   Both are drawn in on one clock, the coordinate time of light, so the twin arrives first and what is left
//   of the lensed path when it does is the delay the body adds (geometry and Shapiro's slowing together).
// - Spin Axis Line (spinAxisLine): the spin's axis through the body and an arrow round it in the sense of the
//   turn, from the spin's own knobs (Black Hole Spin, Spin Tilt, Spin Axis), standing in the sheet's space as
//   the equator the sheet is a piece of stands: where the scene's axis is, which at Spin Tilt 0 stands square
//   to the sheet as the hole's axis stands to its equator.
// - Drag Rings (dragRings): rings on the sheet round the body whose arcs turn at the rate the scene's frame
//   dragging carries matter round there (dragRate, the field step's law), the textbook's twisting of space.
// - Field Lines (fieldLines): the lines of the magnetic field Field Kind names (fieldKind, marksField). The
//   field that throws jets out of a disc's gas (Magnetic Field; magnetise in step_magnet.ts) stands in the
//   sheet's space about its own up, the disc's axis: the level lines of the same flux the step holds gas to,
//   each turning at the rate the step turns its line at (lineRate), and wound round the axis past the
//   distance where the field stops turning matter, as the gas's angular momentum winds it. A neutron star's
//   dipole stands about its magnetic axis and turns with the star: closed loops from cap to cap
//   (layDipoleLoop), twisted by a magnetar's currents (Field Twist) as nature's law twists them in the star's
//   gravity (magnetosphere.ts), and those twisted loops' faint light where they scatter the surface's light
//   (Loop Light), drawn along the same loops.
//
// What costs the main thread: the light's path is traced only when the source, the observer, the side, the
// field or a star's surface change (a few milliseconds, `traceLightPath`); the axis and the rings' places only
// when the spin, the equator or their knobs change, and the field's lines only when their shape or the rates
// that wind them change; a frame otherwise moves the rings' and the lines' turn on and hands the renderer one
// draw per line, or one for all the copies of a line turned round the hole: a ring's arcs, the lines of one
// foot of the field (marks_program.ts). With all of them at 0 nothing here runs.

import { FRONT_RS, SPHERE_RHO, frontIndex, mediumRadius, sheetRadius } from './light_front'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'
import type { GridSettings } from './space_grid'
import { createLoopTrace, createMagnetoField, fillDipole, fillTwisted, traceLoop, type LoopTrace, type MagnetoField, type Magnetosphere } from './magnetosphere'
import { LAST_ORBIT, PHOTON_SPHERE, SHADOW_RADII } from './units'

// Points a line is drawn through, and the rows of the table the renderer uploads: a texel a point, its place
// on the plane in throat radii (x along the plane's first direction, y along its second), its depth below the
// hole's own in throat radii (lines in the sheet's space; a line on the surface takes the surface's), and how
// far along the line it lies, in throat radii, which dashes are counted by. What memory and the vertex work
// hold them to: 256 points follow the lensed path's bend at a quarter radius of run apart
export const MARK_POINTS = 256
export const MAX_DRAG_RINGS = 6
// Arcs a ring is drawn in, at most
export const MAX_RING_ARCS = 6
export const MARK_ROW_LIGHT = 0
export const MARK_ROW_STRAIGHT = 1
export const MARK_ROW_AXIS = 2
export const MARK_ROW_AXIS_BACK = 3
export const MARK_ROW_TURN = 4
export const MARK_ROW_RINGS = 5
// The field's lines: the feet they are drawn from at most (a row a foot: every line of one foot is the same
// line turned round the axis), and the lines round the axis from one foot at most
export const MAX_FIELD_FEET = 4
export const MAX_FIELD_LINES = 12
export const MARK_ROW_FIELD = MARK_ROW_RINGS + MAX_DRAG_RINGS
// A star's loops' field along them, a row a shell beside its loop's row: at each point the log of the field
// over the pole's, times light's climb from there (traceLoop), which their light is read by
export const MARK_ROW_FIELD_LIGHT = MARK_ROW_FIELD + MAX_FIELD_FEET
export const MARK_ROWS = MARK_ROW_FIELD_LIGHT + MAX_FIELD_FEET
// The most copies of one line a draw turns round the hole: a ring's arcs, the lines of one foot of the field
export const MAX_MARK_COPIES = Math.max(MAX_RING_ARCS, MAX_FIELD_LINES)
// The most draws a frame makes: both paths, both halves of the axis, its turn, a draw a ring, and a draw a foot
// of the field and one more for its loops' light
export const MAX_MARK_DRAWS = 5 + MAX_DRAG_RINGS + 2 * MAX_FIELD_FEET

// One draw of a frame: a line's row of the table and its last point, the stretch of it drawn (point indices,
// fractional) and the piece of it left out (the point it starts from; -1: none), its stroke's width and its
// arrowhead's barbs (CSS pixels; 0: none), its dashes (a dash and its gap in throat radii along the line, 0:
// solid, and the dash's share), whether its points carry their own depth (1) or lie on the surface (0), how
// many copies of it are drawn and the turn about the hole, round the sheet's up, of each (its cosine and
// sine, four floats a copy as the card keeps them), and its colour at its brightness. A line laid in a frame
// of its own (a star's dipole, about its magnetic axis) carries that frame's three directions in the sheet's
// (`frame`, row by row; the sheet's own for every other line) and its copies turn about the third; a loop's
// light carries the field at its pole over the resonant one (0: a plain line) and the row of its field along
// it, and how soft its stroke's edge is (0: a hard line, 1: a bell)
export interface MarkDraw {
  row: number
  last: number
  from: number
  to: number
  skip: number
  width: number
  arrow: number
  dash: number
  dashShare: number
  free: number
  copies: number
  turns: Float32Array
  frame: Float32Array
  glowRow: number
  resonance: number
  soft: number
  r: number
  g: number
  b: number
}

export interface SheetMarks {
  // The table (MARK_ROWS rows of MARK_POINTS texels of four floats), and a count bumped whenever it changes,
  // which the renderer uploads it on
  table: Float32Array
  version: number
  // This frame's lines, the first `count` of them
  draws: MarkDraw[]
  count: number
  // The lensed path while there is one (false: none, or no ray reaches the observer from that side): the
  // coordinate time light takes along it and along the straight way, in throat radii of light's run
  lit: boolean
  lightTime: number
  straightTime: number
  // The spin's axis in the sheet's frame (its first and second directions and the way its wells go down), a
  // unit vector along the spin, and throat radii in one radius of the hole; false while no axis is drawn
  axis: boolean
  axisX: number
  axisY: number
  axisZ: number
  holeShare: number
  // The body's outline in radii of the hole: the shadow, or a neutron star's surface; a line behind the body is
  // hidden inside it
  body: number
  // What the table was last filled from, each line's own, so a frame that changes nothing fills nothing
  lightKey: Float64Array
  axisKey: Float64Array
  ringKey: Float64Array
  // Each ring's distance in the equator, in the hole's radii, kept with the rings' places
  ringAt: Float64Array
  // How far each ring has turned, radians, run up on the scene's clock
  turned: Float64Array
  // The field's lines: what each foot's row was laid from, and how far the lines of each foot have turned
  fieldKeys: Float64Array[]
  fieldTurned: Float64Array
  // A star's field, filled from the magnetosphere's table at the star's depth and twist when either changes,
  // what it was filled from, and a loop traced through it
  magneto: MagnetoField
  magnetoKey: Float64Array
  loop: LoopTrace
  // The colours read from the settings, kept here so a frame allocates nothing
  lightColor: SceneColor
  straightColor: SceneColor
  axisColor: SceneColor
  ringColor: SceneColor
  fieldColor: SceneColor
}

export function createSheetMarks (): SheetMarks {
  const draws: MarkDraw[] = []
  for (let slot = 0; slot < MAX_MARK_DRAWS; slot++) {
    draws.push({
      row: 0, last: 0, from: 0, to: 0, skip: -1, width: 1, arrow: 0, dash: 0, dashShare: 1, free: 0, copies: 1, turns: new Float32Array(4 * MAX_MARK_COPIES),
      frame: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), glowRow: 0, resonance: 0, soft: 0, r: 0, g: 0, b: 0
    })
  }
  return {
    table: new Float32Array(MARK_ROWS * MARK_POINTS * 4),
    version: 0,
    draws,
    count: 0,
    lit: false,
    lightTime: 0,
    straightTime: 0,
    axis: false,
    axisX: 0,
    axisY: 0,
    axisZ: -1,
    holeShare: 1,
    body: 1,
    lightKey: new Float64Array(KEY_NUMBERS).fill(NaN),
    axisKey: new Float64Array(KEY_NUMBERS).fill(NaN),
    ringKey: new Float64Array(KEY_NUMBERS).fill(NaN),
    ringAt: new Float64Array(MAX_DRAG_RINGS),
    turned: new Float64Array(MAX_DRAG_RINGS),
    fieldKeys: Array.from({ length: MAX_FIELD_FEET }, () => new Float64Array(KEY_NUMBERS).fill(NaN)),
    fieldTurned: new Float64Array(MAX_FIELD_FEET),
    magneto: createMagnetoField(),
    magnetoKey: new Float64Array(KEY_NUMBERS).fill(NaN),
    loop: createLoopTrace(MARK_POINTS),
    lightColor: createSceneColor(),
    straightColor: createSceneColor(),
    axisColor: createSceneColor(),
    ringColor: createSceneColor(),
    fieldColor: createSceneColor()
  }
}

// The numbers a key holds: what a line was last made from
const KEY_NUMBERS = 9

// Whether the numbers in `key` are those given, writing them there when not. They are named, not gathered:
// a frame calls this for every line while a mark is on, and a gathered list is an array made each call
export function keyChanged (key: Float64Array, a: number, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0) {
  if (key[0] === a && key[1] === b && key[2] === c && key[3] === d && key[4] === e && key[5] === f && key[6] === g && key[7] === h && key[8] === i) return false
  key[0] = a
  key[1] = b
  key[2] = c
  key[3] = d
  key[4] = e
  key[5] = f
  key[6] = g
  key[7] = h
  key[8] = i
  return true
}

// ---------------------------------------------------------------------------------------------------------
// The light's path

// The horizon's isotropic radius
const HORIZON = FRONT_RS / 4
// A step's length as a share of the ray's height above the horizon, and its longest, in coordinate time: what
// the arithmetic's precision asks for near the hole, and chords short enough that the path drawn through them
// shows no corner
const STEP_SHARE = 0.02
const LONGEST_STEP = 0.2
// The most steps a ray takes: a ray that winds round the photon sphere is stopped there and counted as taken
const MOST_STEPS = 20000
// Halvings of the aim the shooting takes: the ray then lands on the observer to far below a pixel
const AIM_HALVINGS = 40

// The index and its slope over the index, n and n'/n, at ρ, for a field `strength` times the hole's own
let indexN = 1
let indexSlope = 0
function index (rho: number, strength: number) {
  const u = HORIZON / rho
  const own = frontIndex(rho)
  indexN = 1 + strength * (own - 1)
  // dn/dρ of the hole's own index over it, -(u / ρ) (4 - 2u) / ((1 + u)(1 - u)) (photons.ts), times its share
  indexSlope = strength * own * (-(u / rho) * (4 - 2 * u) / ((1 + u) * (1 - u))) / indexN
}

const k = new Float64Array(16)
function slope (x: number, y: number, px: number, py: number, slot: number, strength: number) {
  const rho = Math.sqrt(x * x + y * y)
  index(rho, strength)
  const n = indexN
  const pull = indexSlope / rho
  k[slot] = px / (n * n)
  k[slot + 1] = py / (n * n)
  k[slot + 2] = pull * x
  k[slot + 3] = pull * y
}

// The steps of the last ray shot with `record`: x, y and the coordinate time, a step a row
const raw = new Float64Array(MOST_STEPS * 3 + 6)
let rawCount = 0

/**
 * One ray from (sx, sy) heading at `aim`: how far from the hole it is, less `rhoO`, where it has swept `need`
 * radians round the hole the way `side` gives (1: clockwise, the light passing the hole on its left), so 0 is
 * a ray through the observer. A ray the hole or a star's surface (`floor`) takes first gives -rhoO, one that
 * flies off first +Infinity: the farther from the hole a ray is aimed, the larger
 */
function shoot (sx: number, sy: number, aim: number, side: number, need: number, rhoO: number, floor: number, far: number, strength: number, record: boolean): number {
  let x = sx
  let y = sy
  let rho = Math.sqrt(x * x + y * y)
  index(rho, strength)
  let px = indexN * Math.cos(aim)
  let py = indexN * Math.sin(aim)
  let swept = 0
  let angle = Math.atan2(y, x)
  let t = 0
  if (record) {
    raw[0] = x
    raw[1] = y
    raw[2] = 0
    rawCount = 1
  }
  for (let step = 0; step < MOST_STEPS; step++) {
    index(rho, strength)
    const h = Math.min(LONGEST_STEP, Math.max(indexN * STEP_SHARE * (rho - HORIZON), 1e-5))
    slope(x, y, px, py, 0, strength)
    slope(x + 0.5 * h * k[0], y + 0.5 * h * k[1], px + 0.5 * h * k[2], py + 0.5 * h * k[3], 4, strength)
    slope(x + 0.5 * h * k[4], y + 0.5 * h * k[5], px + 0.5 * h * k[6], py + 0.5 * h * k[7], 8, strength)
    slope(x + h * k[8], y + h * k[9], px + h * k[10], py + h * k[11], 12, strength)
    const lastX = x
    const lastY = y
    const lastRho = rho
    const lastSwept = swept
    x += h / 6 * (k[0] + 2 * k[4] + 2 * k[8] + k[12])
    y += h / 6 * (k[1] + 2 * k[5] + 2 * k[9] + k[13])
    px += h / 6 * (k[2] + 2 * k[6] + 2 * k[10] + k[14])
    py += h / 6 * (k[3] + 2 * k[7] + 2 * k[11] + k[15])
    t += h
    rho = Math.sqrt(x * x + y * y)
    if (rho <= floor) return -rhoO
    // The ray's own law keeps |p| = n; holding it there keeps the steps' small errors from adding up
    index(rho, strength)
    const fix = indexN / Math.sqrt(px * px + py * py)
    px *= fix
    py *= fix
    const now = Math.atan2(y, x)
    let turn = now - angle
    if (turn > Math.PI) turn -= 2 * Math.PI
    else if (turn < -Math.PI) turn += 2 * Math.PI
    angle = now
    swept += side > 0 ? -turn : turn
    if (swept >= need) {
      const share = (need - lastSwept) / Math.max(swept - lastSwept, 1e-12)
      if (record) {
        raw[3 * rawCount] = lastX + (x - lastX) * share
        raw[3 * rawCount + 1] = lastY + (y - lastY) * share
        raw[3 * rawCount + 2] = t - h + h * share
        rawCount++
      }
      return lastRho + (rho - lastRho) * share - rhoO
    }
    if (record) {
      raw[3 * rawCount] = x
      raw[3 * rawCount + 1] = y
      raw[3 * rawCount + 2] = t
      rawCount++
    }
    if (rho > far && x * px + y * py > 0) return Infinity
  }
  return -rhoO
}

/**
 * The lensed path from a source at (sheetSX, sheetSY) to an observer at (sheetOX, sheetOY), throat radii on
 * the sheet from the hole, passing the hole on the light's left (`side` 1) or right (-1), through the hole's
 * medium made `strength` times stronger (1: the real one), a star's surface `star` throat radii out on the
 * sheet (0: a hole) taking what meets it: its points into `table` at `row`, on the sheet, evenly in coordinate
 * time, and that time; -1, with nothing written, when no ray from that side reaches the observer. The ray
 * runs in the medium, from the place of it the sheet shows at the source to the one it shows at the
 * observer (mediumRadius), and each of its points is laid back on the sheet (sheetRadius); the well's
 * bottom, the photon sphere or the star's surface, takes a ray that meets it, and a source or an observer
 * at the throat or within it has no path. Shoots the aim from straight at the hole (taken) to straight away
 * (flies off) by halves, so it costs some forty rays: a few milliseconds, run only when one of these changes
 */
export function traceLightPath (table: Float32Array, row: number, sheetSX: number, sheetSY: number, sheetOX: number, sheetOY: number, side: number, strength: number, star: number): number {
  const seenS = Math.hypot(sheetSX, sheetSY)
  const seenO = Math.hypot(sheetOX, sheetOY)
  const rhoS = mediumRadius(seenS)
  const rhoO = mediumRadius(seenO)
  const floor = star >= 1 ? mediumRadius(star) : SPHERE_RHO
  if (!(rhoS > floor) || !(rhoO > floor)) return -1
  const sx = sheetSX * rhoS / seenS
  const sy = sheetSY * rhoS / seenS
  const ox = sheetOX * rhoO / seenO
  const oy = sheetOY * rhoO / seenO
  const sense = side < 0 ? -1 : 1
  // The angle the light must sweep round the hole, the way it goes round
  const from = Math.atan2(sy, sx)
  const to = Math.atan2(oy, ox)
  let need = sense > 0 ? from - to : to - from
  need = ((need % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  if (need < 1e-6) return -1
  const far = 2 * Math.max(rhoS, rhoO) + 10
  const toHole = Math.atan2(-sy, -sx)
  // Aimed `beta` off the hole, turned so the hole stays on the light's `side`
  const aimAt = (beta: number) => toHole + sense * beta
  let low = 0
  let high = Math.PI - 1e-9
  if (!(shoot(sx, sy, aimAt(high), sense, need, rhoO, floor, far, strength, false) > 0)) return -1
  for (let halving = 0; halving < AIM_HALVINGS; halving++) {
    const middle = 0.5 * (low + high)
    if (shoot(sx, sy, aimAt(middle), sense, need, rhoO, floor, far, strength, false) > 0) high = middle
    else low = middle
  }
  const miss = shoot(sx, sy, aimAt(high), sense, need, rhoO, floor, far, strength, true)
  // A root the halving closed on across a jump (the edge between taken and freed rays) reaches no observer
  if (!(Math.abs(miss) < 1e-3 * Math.max(rhoO, 1)) || rawCount < 2) return -1
  // The last point is the observer
  raw[3 * (rawCount - 1)] = ox
  raw[3 * (rawCount - 1) + 1] = oy
  const total = raw[3 * (rawCount - 1) + 2]
  // Evenly in coordinate time: the light's own pace, slow near the hole. Each point is laid on the sheet
  // where the sheet shows its place of the medium, and the line's length is counted there
  const base = row * MARK_POINTS * 4
  let at = 0
  let along = 0
  let lastX = sheetSX
  let lastY = sheetSY
  for (let point = 0; point < MARK_POINTS; point++) {
    const time = total * point / (MARK_POINTS - 1)
    while (at < rawCount - 2 && raw[3 * (at + 1) + 2] < time) at++
    const t0 = raw[3 * at + 2]
    const t1 = raw[3 * (at + 1) + 2]
    const share = t1 > t0 ? Math.min(Math.max((time - t0) / (t1 - t0), 0), 1) : 0
    const inX = raw[3 * at] + (raw[3 * (at + 1)] - raw[3 * at]) * share
    const inY = raw[3 * at + 1] + (raw[3 * (at + 1) + 1] - raw[3 * at + 1]) * share
    const rho = Math.hypot(inX, inY)
    const laid = sheetRadius(rho) / rho
    // The ends stand where they were given, to the last digit
    const x = point === 0 ? sheetSX : point === MARK_POINTS - 1 ? sheetOX : inX * laid
    const y = point === 0 ? sheetSY : point === MARK_POINTS - 1 ? sheetOY : inY * laid
    along += Math.hypot(x - lastX, y - lastY)
    lastX = x
    lastY = y
    table[base + 4 * point] = x
    table[base + 4 * point + 1] = y
    table[base + 4 * point + 2] = 0
    table[base + 4 * point + 3] = along
  }
  return total
}

/** A straight line from (ax, ay, az) to (bx, by, bz) into `table` at `row`, evenly; returns its length */
export function layStraight (table: Float32Array, row: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
  const base = row * MARK_POINTS * 4
  const length = Math.hypot(bx - ax, by - ay, bz - az)
  for (let point = 0; point < MARK_POINTS; point++) {
    const share = point / (MARK_POINTS - 1)
    table[base + 4 * point] = ax + (bx - ax) * share
    table[base + 4 * point + 1] = ay + (by - ay) * share
    table[base + 4 * point + 2] = az + (bz - az) * share
    table[base + 4 * point + 3] = length * share
  }
  return length
}

/** A circle of `radius` round the hole on the plane into `table` at `row`, from the first direction toward the second (`sense` 1) or away from it (-1) */
export function layCircle (table: Float32Array, row: number, radius: number, sense: number) {
  const base = row * MARK_POINTS * 4
  for (let point = 0; point < MARK_POINTS; point++) {
    const angle = sense * 2 * Math.PI * point / (MARK_POINTS - 1)
    table[base + 4 * point] = radius * Math.cos(angle)
    table[base + 4 * point + 1] = radius * Math.sin(angle)
    table[base + 4 * point + 2] = 0
    table[base + 4 * point + 3] = radius * Math.abs(angle)
  }
}

/**
 * The arc of the arrow round the axis into `table` at `row`: `arc` of a turn of radius `radius` about the unit
 * axis (ax, ay, az) at `height` along it, all in throat radii of the sheet's frame, turning the right-handed
 * way about the axis (the sense the spin turns), from where `start` radians round. `handed` is 1 when the
 * frame's three directions are right-handed, -1 when the way down was turned over
 */
export function layTurn (table: Float32Array, row: number, ax: number, ay: number, az: number, height: number, radius: number, arc: number, start: number, handed: number) {
  // Two directions square to the axis, the second the axis times the first, so angles grow the way it turns
  let ux = Math.abs(az) < 0.9 ? -ay : 0
  let uy = Math.abs(az) < 0.9 ? ax : -az
  let uz = Math.abs(az) < 0.9 ? 0 : ay
  const length = Math.hypot(ux, uy, uz) || 1
  ux /= length
  uy /= length
  uz /= length
  const wx = (ay * uz - az * uy) * handed
  const wy = (az * ux - ax * uz) * handed
  const wz = (ax * uy - ay * ux) * handed
  const base = row * MARK_POINTS * 4
  for (let point = 0; point < MARK_POINTS; point++) {
    const angle = start + arc * 2 * Math.PI * point / (MARK_POINTS - 1)
    const c = Math.cos(angle) * radius
    const s = Math.sin(angle) * radius
    table[base + 4 * point] = ax * height + ux * c + wx * s
    table[base + 4 * point + 1] = ay * height + uy * c + wy * s
    table[base + 4 * point + 2] = az * height + uz * c + wz * s
    table[base + 4 * point + 3] = radius * (angle - start)
  }
}

/** The place on the plane of the point `share` (0 to 1) of the way along a line of the table, into `out` */
export function markPoint (table: Float32Array, row: number, share: number, out: Float64Array) {
  const index = Math.min(Math.max(share, 0), 1) * (MARK_POINTS - 1)
  const a = Math.min(Math.floor(index), MARK_POINTS - 2)
  const t = index - a
  const base = row * MARK_POINTS * 4 + 4 * a
  out[0] = table[base] + (table[base + 4] - table[base]) * t
  out[1] = table[base + 1] + (table[base + 5] - table[base + 1]) * t
}

// ---------------------------------------------------------------------------------------------------------
// The drag's rate

/**
 * The angle a second the scene's frame dragging carries matter round at `distance` from a hole whose shadow
 * is `shadow` across (the same unit, CSS pixels), for a spin and Frame Drag of 1, with the field's speed of
 * light `light` in that unit a second: the field step's law (spaceTurn in step_laws.ts), the turn of space
 * round a spinning mass, c r_s^2 / (2 r^3), Drag Falloff powers of the distance faster, held at the
 * Schwarzschild radius. A change to that law in the shader changes it here
 */
export function dragRate (distance: number, shadow: number, light: number, dragFalloff: number): number {
  if (!(distance > 0) || !(shadow > 0)) return 0
  const schwarzschild = shadow / SHADOW_RADII
  const held = Math.max(distance, schwarzschild)
  return light * schwarzschild * schwarzschild / (2 * held * held * held) * Math.pow(shadow / held, dragFalloff)
}

/**
 * The distance in the hole's equator, in the hole's radii, of a body the sheet draws `seen` throat radii out
 * with its well `width` times the hole's (Well Width): the sheet stands where light whose nearest approach is
 * that distance is seen (sheetSpot in step_sheet.ts), b = r / sqrt(1 - r_s / r), solved for r: the throat's
 * rim, where the shadow's edge is drawn, is the photon sphere
 */
export function sheetDistance (seen: number, width: number): number {
  const lowest = PHOTON_SPHERE / SHADOW_RADII
  if (!(seen > 1)) return lowest * width
  let low = lowest
  let high = Math.max(seen, lowest)
  for (let halving = 0; halving < 48; halving++) {
    const middle = 0.5 * (low + high)
    if (middle / Math.sqrt(Math.max(1 - 1 / (SHADOW_RADII * middle), 1e-6)) > seen) high = middle
    else low = middle
  }
  return 0.5 * (low + high) * width
}

// ---------------------------------------------------------------------------------------------------------
// The magnetic field's lines

// The rate of a circular orbit `distance` from a hole whose Schwarzschild radius is `schwarzschild` (one
// unit), radians a second by the orbiting matter's own clock, with the field's speed of light `light` in that
// unit a second and Relativity's share: circularSpeed in field_step.ts over the distance, with Newton's pull
// c^2 r_s / (2 r^2)
function orbitRate (distance: number, schwarzschild: number, light: number, relativity: number): number {
  const newton = light * light * schwarzschild / (2 * distance)
  const share = 3 * relativity * newton / (light * light)
  return Math.sqrt(newton / Math.max(1 - share, 0.1)) / distance
}

/**
 * The rate a line of the magnetic field turns at, radians a second about the field's axis, for a line that
 * crosses the equator `foot` from a hole whose shadow is `shadow` across (the same unit, CSS pixels), with
 * the field's speed of light `light` in that unit a second: the field step's law (magnetise in
 * field_step.ts). A line whose foot lies inside the last stable orbit, three Schwarzschild radii, threads the
 * hole and turns at half the horizon's rate, `holeTurn` in c / r_s about that axis; one rooted in the disc
 * turns at the rate of an orbit at its foot, the way `sense` the disc goes round. `orbit`, when given, takes
 * the orbit's rate there. A change to that law in the shader changes it here
 */
export function lineRate (foot: number, shadow: number, light: number, holeTurn: number, sense: number, relativity: number, orbit: Float64Array | null = null): number {
  if (!(shadow > 0)) return 0
  const schwarzschild = shadow / SHADOW_RADII
  const last = LAST_ORBIT * schwarzschild
  const held = Math.max(foot, 0.9 * last)
  const round = orbitRate(held, schwarzschild, light, relativity)
  if (orbit) orbit[0] = round
  const t = Math.min(Math.max((foot - 0.9 * last) / (0.2 * last), 0), 1)
  const inDisc = t * t * (3 - 2 * t)
  return holeTurn * light / schwarzschild * (1 - inDisc) + round * sense * inDisc
}

// A half of a line, from where it leaves the body out to its end: its points' distance from the axis, their
// height, how far round the axis they are wound and their length along the line
const HALF = MARK_POINTS / 2
const halfLine = new Float64Array(HALF * 4)
const orbitAt = new Float64Array(1)

/**
 * A line of the field into `table` at `row`, both its halves: the first half of the row runs from the line's
 * end on the side the wells go down away from (above the sheet) in to where it leaves the body, the second
 * from there out to its end below. The line is where the flux r^nu - |z| r^(nu - 1) is `foot`^nu, so it
 * crosses the equator `foot` out; it is drawn from `body` out (or from its foot, when that is farther) to
 * `reach` from the hole. Past `lever` times its foot from the axis it winds round the axis by `wind` radians
 * for each unit of its length far out, and by `wind` (1 - (lever foot / out)^2) at `out` from the axis: the gas
 * the field let go there keeps the angular momentum it had, Omega (lever foot)^2, so it trails the line's
 * turn by Omega (1 - (lever foot / out)^2), and the field's part round the axis, which is that trail over the
 * gas's speed along the line, grows from nothing at the lever. So the line has no corner there. All in throat
 * radii but `shape`, the power nu; denser near the body, where it bends most
 */
export function layFieldLine (table: Float32Array, row: number, foot: number, shape: number, body: number, reach: number, lever: number, wind: number) {
  const from = Math.max(foot, body)
  const to = Math.max(reach, from * 1.001)
  let along = 0
  let wound = 0
  let lastOut = 0
  let lastUp = 0
  for (let point = 0; point < HALF; point++) {
    const t = point / (HALF - 1)
    const r = from + (to - from) * t * t
    const up = r * (1 - Math.pow(foot / r, shape))
    const out = Math.sqrt(Math.max(r * r - up * up, 0))
    if (point > 0) {
      const piece = Math.hypot(out - lastOut, up - lastUp)
      along += piece
      const middle = 0.5 * (out + lastOut)
      const levered = lever * foot
      if (middle > levered) wound += wind * piece * (1 - (levered / middle) * (levered / middle))
    }
    lastOut = out
    lastUp = up
    halfLine[4 * point] = out
    halfLine[4 * point + 1] = up
    halfLine[4 * point + 2] = wound
    halfLine[4 * point + 3] = along
  }
  const base = row * MARK_POINTS * 4
  for (let point = 0; point < HALF; point++) {
    const out = halfLine[4 * point]
    const x = out * Math.cos(halfLine[4 * point + 2])
    const y = out * Math.sin(halfLine[4 * point + 2])
    const above = base + 4 * (HALF - 1 - point)
    const below = base + 4 * (HALF + point)
    table[above] = x
    table[above + 1] = y
    table[above + 2] = -halfLine[4 * point + 1]
    table[above + 3] = along - halfLine[4 * point + 3]
    table[below] = x
    table[below + 1] = y
    table[below + 2] = halfLine[4 * point + 1]
    table[below + 3] = along + halfLine[4 * point + 3]
  }
}

/**
 * A loop of a neutron star's field into `table` at `row`, from its north foot over the magnetic equator to its
 * south foot, in the dipole's own frame: z along the magnetic north pole, the loop crossing the equator in the
 * plane of its first direction. It crosses the equator `reach` star radii out and is the line of `field` there
 * (traceLoop in magnetosphere.ts): the dipole in the star's gravity untwisted, and twisted by a magnetar's
 * currents, which turn it round the axis, its feet against each other, and swell it. Lengths in `scale` (the
 * star's radius in throat radii), its points evenly in the colatitude; at each, in `lightRow`, the log of the
 * field there over the pole's times light's climb from there, which the loop's light is read by
 */
export function layDipoleLoop (table: Float32Array, row: number, lightRow: number, reach: number, field: MagnetoField, trace: LoopTrace, scale: number) {
  traceLoop(field, reach, trace)
  const base = row * MARK_POINTS * 4
  const light = lightRow * MARK_POINTS * 4
  let along = 0
  let lastX = 0
  let lastY = 0
  let lastZ = 0
  for (let point = 0; point < MARK_POINTS; point++) {
    const r = trace.r[point] * scale
    const round = trace.phi[point]
    const out = r * trace.sin[point]
    const x = out * Math.cos(round)
    const y = out * Math.sin(round)
    const z = r * trace.cos[point]
    // the length by its square root: Math.hypot of three takes their list, which the engine makes each call
    if (point > 0) along += Math.sqrt((x - lastX) * (x - lastX) + (y - lastY) * (y - lastY) + (z - lastZ) * (z - lastZ))
    lastX = x
    lastY = y
    lastZ = z
    table[base + 4 * point] = x
    table[base + 4 * point + 1] = y
    table[base + 4 * point + 2] = z
    table[base + 4 * point + 3] = along
    table[light + 4 * point] = trace.field[point]
  }
}

// Field Kind's options: the field of the body that stands at the hole, the jets' field, a neutron star's dipole
export const FIELD_KINDS = ['by body', 'jets', 'dipole'] as const

/**
 * Which field Field Lines draw, by Field Kind (`fieldKind`): 2 a neutron star's dipole, 1 the field that throws
 * jets out of a disc's gas (Magnetic Field), 0 none. "by body" takes the star's dipole where a star is drawn and
 * the jets' field elsewhere; the dipole needs a star, the jets' field Magnetic Field
 */
export function marksField (state: SimulationSettings) {
  const star = state.neutronStar > 0
  const dipole = state.fieldKind >= 1.5 || (state.fieldKind < 0.5 && star)
  if (dipole) return star ? 2 : 0
  return state.magnet > 0 ? 1 : 0
}

/** Whether Sheet Marks draw anything of the magnetic field: its lines, or a star's twisted loops' light */
export function marksFieldShown (state: SimulationSettings) {
  const kind = marksField(state)
  return kind === 2 ? state.fieldLines > 0 || (state.neutronLoopLight > 0 && state.neutronTwist > 0) : kind === 1 && state.fieldLines > 0
}

// ---------------------------------------------------------------------------------------------------------
// The frame's lines

// What of the frame the marks are laid from, filled by the scene each frame: the shadow's radius (CSS pixels,
// as the field's step takes it), Well Width, the spin the field is dragged by in the scene's coordinates (x
// right, y down, z away from the camera; its length the spin times Frame Drag), the axis it turns about as a
// unit vector (Spin Tilt and Spin Axis while there is no spin), the body's outline in radii of the hole, the
// seconds the scene stepped, and what the magnetic field's lines turn by: the axis the field stands about in
// the scene's coordinates (the swirl's), the rate its lines through the hole turn at about it, in c / r_s,
// the way the disc goes round it and Relativity's share; and a neutron star's dipole: its magnetic north pole
// and its meridian that has turned with it in the scene's coordinates (starFrame), how deep the star is
// (r_s / R), its pole's field over the field that resonates with its light, the colour of that light, and the
// table of its twisted magnetosphere once the page or a film's render has handed it over (null till then: a
// twisted star's loops are not drawn without it)
export interface MarksView {
  shadow: number
  // The field's speed of light, CSS pixels a second
  light: number
  wellWidth: number
  dragX: number
  dragY: number
  dragZ: number
  axisX: number
  axisY: number
  axisZ: number
  spinning: boolean
  body: number
  dt: number
  fieldX: number
  fieldY: number
  fieldZ: number
  holeTurn: number
  orbitSense: number
  relativity: number
  magnetX: number
  magnetY: number
  magnetZ: number
  meridianX: number
  meridianY: number
  meridianZ: number
  starDepth: number
  resonance: number
  loopColor: SceneColor
  magnetosphere: Magnetosphere | null
}

export function createMarksView (): MarksView {
  return {
    shadow: 0, light: 0, wellWidth: 1, dragX: 0, dragY: 0, dragZ: 0, axisX: 0, axisY: 0, axisZ: -1, spinning: false, body: 1, dt: 0,
    fieldX: 0, fieldY: 0, fieldZ: -1, holeTurn: 0, orbitSense: 1, relativity: 1,
    magnetX: 0, magnetY: -1, magnetZ: 0, meridianX: 1, meridianY: 0, meridianZ: 0, starDepth: 0, resonance: 0, loopColor: createSceneColor(),
    magnetosphere: null
  }
}

// A dash and its gap are as long as each other
const DASH_SHARE = 0.5

// One more draw of the frame: `copies` of a line, the first at `turn` about the hole and each next `between`
// farther round, with the piece that starts at point `skip` left out (-1: none)
function addDraw (marks: SheetMarks, row: number, from: number, to: number, width: number, arrow: number, dash: number, free: number,
  turn: number, color: SceneColor, brightness: number, copies = 1, between = 0, skip = -1) {
  if (marks.count >= MAX_MARK_DRAWS) return
  const line = marks.draws[marks.count++]
  line.row = row
  line.last = MARK_POINTS - 1
  line.from = from
  line.to = to
  line.skip = skip
  line.width = width
  line.arrow = Math.max(arrow, 0)
  line.dash = Math.max(dash, 0)
  line.dashShare = DASH_SHARE
  line.free = free
  line.copies = Math.min(Math.max(copies, 1), MAX_MARK_COPIES)
  for (let copy = 0; copy < line.copies; copy++) {
    line.turns[4 * copy] = Math.cos(turn + copy * between)
    line.turns[4 * copy + 1] = Math.sin(turn + copy * between)
  }
  line.frame[0] = 1
  line.frame[1] = 0
  line.frame[2] = 0
  line.frame[3] = 0
  line.frame[4] = 1
  line.frame[5] = 0
  line.frame[6] = 0
  line.frame[7] = 0
  line.frame[8] = 1
  line.resonance = 0
  line.soft = 0
  line.r = color.r * brightness
  line.g = color.g * brightness
  line.b = color.b * brightness
}

/**
 * Lays this frame's lines out from the settings and the sheet as it lies (`grid`, laid out this frame), filling
 * the table again only where what a line is made from changed. With Light Path, Straight Path, Spin Axis Line,
 * Drag Rings and Field Lines all at 0, or no sheet, it draws nothing and does nothing else
 */
export function layMarks (marks: SheetMarks, state: SimulationSettings, grid: GridSettings, view: MarksView) {
  marks.count = 0
  marks.lit = false
  marks.axis = false
  const lightShown = state.lightPath > 0 || state.lightPathStraight > 0
  // The field Field Lines draw (marksField), while anything of it is drawn
  const field = marksFieldShown(state) ? marksField(state) : 0
  if (!(grid.throat > 0) || (!lightShown && !(state.spinAxisLine > 0) && !(state.dragRings > 0) && field === 0)) return
  const table = marks.table
  const last = MARK_POINTS - 1
  const holeShare = 1 / Math.max(view.wellWidth, 0.000001)
  marks.holeShare = holeShare
  marks.body = view.body

  // The light's path and its twin, on the plane in throat radii, y along the plane's second direction (against
  // a sheet place's y, which runs away from the camera that sees the sheet at Sheet Tilt)
  if (lightShown) {
    const sx = state.lightPathSourceX
    const sy = -state.lightPathSourceY
    const ox = state.lightPathObserverX
    const oy = -state.lightPathObserverY
    // Left of the light's way seen from above the sheet, whose places run their y away from that camera,
    // is the right of it on the plane, whose second direction runs toward that camera
    const side = state.lightPathSide < 0 ? 1 : -1
    const star = grid.star >= 1 ? grid.star : 0
    const traced = state.lightPath > 0 ? 1 : 0
    if (keyChanged(marks.lightKey, sx, sy, ox, oy, side, state.lightPathStrength, star, traced)) {
      marks.lightTime = traced ? traceLightPath(table, MARK_ROW_LIGHT, sx, sy, ox, oy, side, Math.max(state.lightPathStrength, 0), star) : -1
      marks.straightTime = layStraight(table, MARK_ROW_STRAIGHT, sx, sy, 0, ox, oy, 0)
      marks.version++
    }
    marks.lit = marks.lightTime > 0
    const run = Math.min(Math.max(state.lightPathRun, 0), 1)
    // Both are drawn in on the lensed light's clock, the straight one at light's speed with no body
    const clock = run * (marks.lit ? marks.lightTime : marks.straightTime)
    if (state.lightPathStraight > 0 && marks.straightTime > 0) {
      readSceneColor(marks.straightColor, state.lightPathStraightColor)
      addDraw(marks, MARK_ROW_STRAIGHT, 0, Math.min(clock / marks.straightTime, 1) * last, state.lightPathStraightWidth, 0,
        state.lightPathDash, 0, 0, marks.straightColor, state.lightPathStraight)
    }
    if (marks.lit && state.lightPath > 0) {
      readSceneColor(marks.lightColor, state.lightPathColor)
      addDraw(marks, MARK_ROW_LIGHT, 0, run * last, state.lightPathWidth, state.lightPathArrow, 0, 0, 0, marks.lightColor, state.lightPath)
    }
  }

  // The spin's axis in the sheet's frame: its two directions and the way its wells go down, row by row
  if (state.spinAxisLine > 0) {
    const e = grid.equator
    const ax = e[0] * view.axisX + e[1] * view.axisY + e[2] * view.axisZ
    const ay = e[3] * view.axisX + e[4] * view.axisY + e[5] * view.axisZ
    const az = e[6] * view.axisX + e[7] * view.axisY + e[8] * view.axisZ
    // Whether the frame is right-handed, as the scene's own is, or the way down was turned over
    const handed = e[6] * (e[1] * e[5] - e[2] * e[4]) + e[7] * (e[2] * e[3] - e[0] * e[5]) + e[8] * (e[0] * e[4] - e[1] * e[3]) < 0 ? -1 : 1
    const body = view.body * holeShare
    const length = Math.max(state.spinAxisLength, view.body) * holeShare
    if (keyChanged(marks.axisKey, ax, ay, az, body, length, state.spinAxisTurn * holeShare, state.spinAxisTurnAt * holeShare, state.spinAxisTurnArc, handed)) {
      layStraight(table, MARK_ROW_AXIS, ax * body, ay * body, az * body, ax * length, ay * length, az * length)
      layStraight(table, MARK_ROW_AXIS_BACK, -ax * body, -ay * body, -az * body, -ax * length, -ay * length, -az * length)
      layTurn(table, MARK_ROW_TURN, ax, ay, az, state.spinAxisTurnAt * holeShare, state.spinAxisTurn * holeShare, Math.min(Math.max(state.spinAxisTurnArc, 0), 1), 0, handed)
      marks.version++
    }
    marks.axis = true
    marks.axisX = ax
    marks.axisY = ay
    marks.axisZ = az
    readSceneColor(marks.axisColor, state.spinAxisColor)
    const dash = state.spinAxisDash * holeShare
    addDraw(marks, MARK_ROW_AXIS, 0, last, state.spinAxisWidth, 0, dash, 1, 0, marks.axisColor, state.spinAxisLine)
    addDraw(marks, MARK_ROW_AXIS_BACK, 0, last, state.spinAxisWidth, 0, dash, 1, 0, marks.axisColor, state.spinAxisLine)
    if (view.spinning && state.spinAxisTurn > 0) {
      addDraw(marks, MARK_ROW_TURN, 0, last, state.spinAxisWidth, state.spinAxisHead, 0, 1, 0, marks.axisColor, state.spinAxisLine)
    }
  }

  // The rings: arcs on the surface that turn at the rate the field is dragged round at each ring's distance,
  // by the share of the drag about the sheet's up. An angle runs from the plane's first direction toward its
  // second, so a turn about the way down is a positive one
  if (state.dragRings > 0) {
    const count = Math.min(Math.max(Math.round(state.dragRingCount), 1), MAX_DRAG_RINGS)
    const arcs = Math.min(Math.max(Math.round(state.dragRingArcs), 1), MAX_RING_ARCS)
    const inner = Math.max(state.dragRingInner, 0.01)
    const gap = Math.max(state.dragRingGap, 1)
    const e = grid.equator
    const about = e[6] * view.dragX + e[7] * view.dragY + e[8] * view.dragZ
    // A ring is laid the way it turns, so each arc's head leads
    const sense = about < 0 ? -1 : 1
    // The rings' places, and with them the distance in the equator each is drawn for, which a search finds
    if (keyChanged(marks.ringKey, count, inner, gap, sense, view.wellWidth)) {
      for (let ring = 0; ring < count; ring++) {
        const seen = inner * Math.pow(gap, ring)
        layCircle(table, MARK_ROW_RINGS + ring, seen, sense)
        marks.ringAt[ring] = sheetDistance(seen, view.wellWidth)
      }
      marks.version++
    }
    readSceneColor(marks.ringColor, state.dragRingColor)
    const span = Math.min(Math.max(state.dragRingArc, 0), 1) * last / arcs
    for (let ring = 0; ring < count; ring++) {
      const rate = dragRate(marks.ringAt[ring] * view.shadow, view.shadow, view.light, state.frameDragFalloff) * about * state.dragRingPace
      marks.turned[ring] = (marks.turned[ring] + rate * view.dt) % (2 * Math.PI)
      // A ring's arcs are one draw, each a turn of the first. Each ring's arcs start a little further round
      // than the ring's inside it, so the heads do not line up
      addDraw(marks, MARK_ROW_RINGS + ring, 0, span, state.dragRingWidth, state.dragRingHead, 0, 0,
        marks.turned[ring] + 0.35 * ring * 2 * Math.PI / arcs, marks.ringColor, state.dragRings, arcs, 2 * Math.PI / arcs)
    }
  }

  // The magnetic field's lines, about the sheet's up, which is the disc's axis: from feet spread evenly out to
  // Field Reach, Field Lines Count of them round the axis from each foot, every foot's lines turning at their
  // own rate. A line wound past its lever trails the turn: the gas that carries it there keeps its angular
  // momentum and falls behind the foot by the line's rate times the time it has flown, at the speed the field
  // gave it at the lever (the rate times the lever's distance, light's at most). A line that turns slower than
  // an orbit at its foot flings nothing out and is wound that much less
  if (field === 1 && state.fieldLines > 0) {
    const e = grid.equator
    const handed = e[6] * (e[1] * e[5] - e[2] * e[4]) + e[7] * (e[2] * e[3] - e[0] * e[5]) + e[8] * (e[0] * e[4] - e[1] * e[3]) < 0 ? -1 : 1
    // An angle on the plane runs from its first direction toward its second, the turn about the way down
    const about = (e[6] * view.fieldX + e[7] * view.fieldY + e[8] * view.fieldZ) * handed
    const feet = Math.min(Math.max(Math.round(state.fieldLineFeet), 1), MAX_FIELD_FEET)
    const count = Math.min(Math.max(Math.round(state.fieldLineCount), 1), MAX_FIELD_LINES)
    const shape = Math.max(state.magnetShape, 0.01)
    const body = view.body * holeShare
    const reach = state.fieldLineLength * holeShare
    const lever = Math.max(state.magnetLever, 1)
    readSceneColor(marks.fieldColor, state.fieldLineColor)
    const dash = state.fieldLineDash * holeShare
    // What the hole's own units, its shadow's radius and the time light takes to cross it, are in the scene's
    const perSecond = view.shadow > 0 ? view.light / view.shadow : 0
    for (let slot = 0; slot < feet; slot++) {
      const foot = Math.max(state.magnetReach, 0.01) * (slot + 1) / feet
      // The line's rate in the hole's own units, so the winding, which is a shape, does not move with the
      // shadow's size on the screen: a hole that grows or a frame that is resized lays no row again
      const unit = lineRate(foot, 1, 1, view.holeTurn, view.orbitSense, view.relativity, orbitAt) * about
      const rate = unit * perSecond
      // Radians of winding for each throat radius of the line far past the lever
      const flown = Math.min(Math.abs(unit) * lever * Math.max(foot, 1 / SHADOW_RADII), 1)
      const flung = Math.min(Math.abs(unit) / Math.max(orbitAt[0], 1e-9), 1)
      const wind = rate !== 0 && flown > 0 ? -unit / flown * flung * state.fieldLineTwist / holeShare : 0
      const row = MARK_ROW_FIELD + slot
      if (keyChanged(marks.fieldKeys[slot], 1, foot * holeShare, shape, body, reach, lever, wind)) {
        layFieldLine(table, row, foot * holeShare, shape, body, reach, lever, wind)
        marks.version++
      }
      marks.fieldTurned[slot] = (marks.fieldTurned[slot] + rate * state.fieldLinePace * view.dt) % (2 * Math.PI)
      // The lines of one foot are one draw: the row's two halves, without the piece that would join them
      // through the body, at each line's turn
      addDraw(marks, row, 0, last, state.fieldLineWidth, 0, dash, 1, marks.fieldTurned[slot], marks.fieldColor, state.fieldLines,
        count, 2 * Math.PI / count, MARK_POINTS / 2 - 1)
    }
  }

  // A neutron star's dipole: loops from cap to cap about its magnetic axis, which turns with the star, so no
  // row is laid again as it turns; the frame it is drawn in is. Field Lines Count of them round the axis on
  // each of Line Feet shells, the outermost crossing the magnetic equator Line Length out, the rest at even
  // steps of the logarithm inside it. They stand on the star as it is seen, its rim the surface, so a loop
  // leaves the ball where its cap is drawn. Field Twist twists them as the star's field holds it, out to the
  // largest twist the star holds (magnetosphere.ts, from its table: none drawn till the table is handed
  // over). Where they are twisted and Loop Light is on, each shell is drawn once more, wide and soft, in the
  // surface's own light, as bright as its twist, where its field resonates with that light (loopLight)
  const twist = Math.max(state.neutronTwist, 0)
  if (field === 2 && (twist === 0 || view.magnetosphere)) {
    const e = grid.equator
    const handed = e[6] * (e[1] * e[5] - e[2] * e[4]) + e[7] * (e[2] * e[3] - e[0] * e[5]) + e[8] * (e[0] * e[4] - e[1] * e[3]) < 0 ? -1 : 1
    // The dipole's frame in the sheet's: its north pole, its meridian (the star's, turned square to the pole)
    // and the third, so that its loops' copies turn the right-handed way about the pole
    const mx = e[0] * view.magnetX + e[1] * view.magnetY + e[2] * view.magnetZ
    const my = e[3] * view.magnetX + e[4] * view.magnetY + e[5] * view.magnetZ
    const mz = e[6] * view.magnetX + e[7] * view.magnetY + e[8] * view.magnetZ
    let ex = e[0] * view.meridianX + e[1] * view.meridianY + e[2] * view.meridianZ
    let ey = e[3] * view.meridianX + e[4] * view.meridianY + e[5] * view.meridianZ
    let ez = e[6] * view.meridianX + e[7] * view.meridianY + e[8] * view.meridianZ
    const onPole = ex * mx + ey * my + ez * mz
    ex -= onPole * mx
    ey -= onPole * my
    ez -= onPole * mz
    const length = Math.hypot(ex, ey, ez) || 1
    ex /= length
    ey /= length
    ez /= length
    const nx = (my * ez - mz * ey) * handed
    const ny = (mz * ex - mx * ez) * handed
    const nz = (mx * ey - my * ex) * handed
    const feet = Math.min(Math.max(Math.round(state.fieldLineFeet), 1), MAX_FIELD_FEET)
    const count = Math.min(Math.max(Math.round(state.fieldLineCount), 1), MAX_FIELD_LINES)
    // The star's radius as it is seen, in throat radii, and the outermost loop's reach in its radii
    const scale = view.body * holeShare
    const outermost = Math.max(state.fieldLineLength / Math.max(view.body, 0.000001), 1.05)
    // The star's field at its depth and twist, filled again only when either changes
    const tabled = view.magnetosphere && twist > 0 ? 1 : 0
    const magneto = marks.magneto
    if (keyChanged(marks.magnetoKey, view.starDepth, twist, tabled)) {
      if (view.magnetosphere && twist > 0) fillTwisted(magneto, view.magnetosphere, view.starDepth, twist)
      else fillDipole(magneto, view.starDepth)
    }
    const glow = state.neutronLoopLight > 0 && magneto.twist > 0 ? state.neutronLoopLight * magneto.twist : 0
    readSceneColor(marks.fieldColor, state.fieldLineColor)
    const dash = state.fieldLineDash * holeShare
    for (let slot = 0; slot < feet; slot++) {
      const reach = Math.pow(outermost, (slot + 1) / feet)
      const row = MARK_ROW_FIELD + slot
      const lightRow = MARK_ROW_FIELD_LIGHT + slot
      if (keyChanged(marks.fieldKeys[slot], 2, reach, view.starDepth, magneto.twist, scale, tabled)) {
        layDipoleLoop(table, row, lightRow, reach, magneto, marks.loop, scale)
        marks.version++
      }
      // Each shell's loops start a little farther round than the one inside it, so they do not line up
      const turn = 0.35 * slot * 2 * Math.PI / count
      if (glow > 0) {
        addDraw(marks, row, 0, last, state.neutronLoopWidth, 0, 0, 1, turn, view.loopColor, glow, count, 2 * Math.PI / count)
        dipoleDraw(marks, mx, my, mz, ex, ey, ez, nx, ny, nz, lightRow, view.resonance)
      }
      if (state.fieldLines > 0) {
        addDraw(marks, row, 0, last, state.fieldLineWidth, 0, dash, 1, turn, marks.fieldColor, state.fieldLines, count, 2 * Math.PI / count)
        dipoleDraw(marks, mx, my, mz, ex, ey, ez, nx, ny, nz, lightRow, 0)
      }
    }
  }
}

// The draw just added stands in the dipole's frame: its first direction (ex, ey, ez), its second (nx, ny,
// nz) and its north pole (mx, my, mz), each in the sheet's; a loop's light, the row of its field along it
// and the resonance (0: a plain line), and a soft stroke for it
function dipoleDraw (marks: SheetMarks, mx: number, my: number, mz: number, ex: number, ey: number, ez: number, nx: number, ny: number, nz: number,
  lightRow: number, resonance: number) {
  const line = marks.draws[marks.count - 1]
  const frame = line.frame
  frame[0] = ex
  frame[1] = ey
  frame[2] = ez
  frame[3] = nx
  frame[4] = ny
  frame[5] = nz
  frame[6] = mx
  frame[7] = my
  frame[8] = mz
  line.glowRow = lightRow
  line.resonance = resonance
  line.soft = resonance > 0 ? 1 : 0
}
