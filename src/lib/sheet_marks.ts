// Sheet Marks: a diagram's marks round a body that physics places, worked out by the scene and drawn on the space
// sheet's surface, or in the sheet's own space, so they ride the camera, the well and the body:
// - Light Path (lightPath): light's path from a source on the sheet to an observer on it, the ray of the medium the
//   flash's photons and Light Front run through (light_front.ts: for light a static hole is, in isotropic coordinates,
//   the index n(ρ) = (1 + rs/4ρ)³ / (1 - rs/4ρ)), laid on the sheet by the sheet's own measure, where matter that far
//   from the hole stands (sheetRadius, light_front.ts). Straight Path, its twin, is the straight way across the sheet
//   with no body. Both are drawn in on one clock, light's coordinate time, so the twin arrives first and what is left
//   of the lensed path when it does is the delay the body adds (geometry and Shapiro's slowing together).
// - Spin Axis Line (spinAxisLine): the spin's axis through the body and an arrow round it in the sense of the turn,
//   from Black Hole Spin, Spin Tilt and Spin Axis, in the sheet's space as the equator the sheet is a piece of: at Spin
//   Tilt 0 square to the sheet, as the hole's axis to its equator.
// - Drag Rings (dragRings): rings on the sheet round the body whose arcs turn at the rate frame dragging carries matter
//   round there (dragRate, the field step's law), the textbook's twisting of space.
// - Field Lines (fieldLines): a neutron star's magnetic dipole, about its magnetic axis and turning with the star:
//   closed loops from cap to cap (layDipoleLoop), twisted by a magnetar's currents (Field Twist) as nature's law twists
//   them in the star's gravity (magnetosphere.ts), and those twisted loops' faint light where they scatter the
//   surface's light (Loop Light), drawn along the same loops.
// Main thread: the light's path is traced only when the source, observer, side, field or a star's surface change (a few
// milliseconds, traceLightPath); the axis and the rings' places only when the spin, the equator or their knobs change,
// a star's loops when the star or their knobs do. Otherwise a frame moves the rings' turn on and hands the renderer one
// draw per line, or one for all copies of a line turned about an axis (a ring's arcs, one shell's loops;
// marks_program.ts). With all of them at 0 nothing here runs.

import { FRONT_RS, mediumFloor, mediumIn, mediumKerr, mediumOut, rayHold, rayStep, zoneIndexSlope, type LightMedium } from './light_front'
import { kerrSheetNearest } from './sheet_kerr'
import { KERR_THROAT_M, kerrRadiusAt, kerrRay, kerrRayRate, kerrRayStart, kerrRayStep, kerrRayTaken, kerrSeenAt, kerrSheetThroat } from './sheet_light'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'
import type { GridSettings } from './space_grid'
import { createLoopTrace, createMagnetoField, fillDipole, fillTwisted, traceLoop, type LoopTrace, type MagnetoField, type Magnetosphere } from './magnetosphere'
import { spaceTurn } from './kerr_orbit'
import { DEGREE, PHOTON_SPHERE, SHADOW_RADII } from './units'
import { resonantField, starFrame } from './star_surface'
import { surfaceDepth } from './ray_image'
import { blackBodyLight } from './black_body'
import type { StepSettings } from './particle_simulation'
import { bodyInStead } from './star_system'

// A line's points, and the row layout of the table the renderer uploads, a texel a point: its place on the plane (x
// along the plane's first direction, y along its second), depth below the hole's own (lines in the sheet's space; a
// line on the surface takes the surface's) and distance along the line, by which dashes are counted, all in throat
// radii. 256, held by memory and vertex work, puts the points a twentieth of a radius of run apart where the lensed
// path bends by the hole, however far apart its ends stand (traceLightPath warps their clock round that place)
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
// A star's loops: the most shells, a row each (a shell's loops are one loop turned about the magnetic axis), and the
// most loops round the axis in one shell
export const MAX_FIELD_FEET = 12
export const MAX_FIELD_LINES = 72
export const MARK_ROW_FIELD = MARK_ROW_RINGS + MAX_DRAG_RINGS
// A row a shell: at each point ln(field over the pole's, times light's climb from there) (traceLoop), which the loops'
// light is read by
export const MARK_ROW_FIELD_LIGHT = MARK_ROW_FIELD + MAX_FIELD_FEET
export const MARK_ROWS = MARK_ROW_FIELD_LIGHT + MAX_FIELD_FEET
// The most copies of one line a draw turns about an axis: a ring's arcs, a shell's loops
export const MAX_MARK_COPIES = Math.max(MAX_RING_ARCS, MAX_FIELD_LINES)
// Both paths, both halves of the axis, its turn, a draw a ring, and a draw a shell of the field and one more for its
// loops' light
export const MAX_MARK_DRAWS = 5 + MAX_DRAG_RINGS + 2 * MAX_FIELD_FEET

// One draw: a line's row of the table and its last point, the stretch drawn (fractional point indices), stroke width
// and arrowhead barbs (CSS pixels; 0: none), dashes (a dash and its gap in throat radii along the line, 0: solid, and
// the dash's share), whether points carry their own depth (1) or lie on the surface (0), how many copies and each one's
// turn about the hole round the sheet's up (cos, sin; four floats a copy as the card keeps them), colour at its
// brightness. A line laid in a frame of its own (a star's dipole, about its magnetic axis) carries that frame's three
// directions in the sheet's (frame, row by row; the sheet's own otherwise), its copies turning about the third; a
// loop's light carries the field at its pole over the resonant one (0: a plain line), its field's row, and how soft its
// stroke's edge is (0: a hard line, 1: a bell)
export interface MarkDraw {
  row: number
  last: number
  from: number
  to: number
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
  // MARK_ROWS rows of MARK_POINTS texels of four floats; the renderer uploads it when version bumps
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
  // The clock the lensed path's points stand on (traceLightPath): the time of its nearest approach to the hole,
  // the clock's scale there, and the warped clock at the source and at the observer
  lightClock: Float64Array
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
  // What each line was last filled from, so a frame that changes nothing fills nothing
  lightKey: Float64Array
  axisKey: Float64Array
  ringKey: Float64Array
  // Each ring's distance in the equator, in the hole's radii
  ringAt: Float64Array
  // How far each ring has turned, radians, run up on the scene's clock
  turned: Float64Array
  // What each shell of a star's loops was laid from
  fieldKeys: Float64Array[]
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
      row: 0, last: 0, from: 0, to: 0, width: 1, arrow: 0, dash: 0, dashShare: 1, free: 0, copies: 1, turns: new Float32Array(4 * MAX_MARK_COPIES),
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
    lightClock: new Float64Array(4),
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

const KEY_NUMBERS = 10

// Whether key holds the numbers given, writing them when not. Named, not a rest list, which allocates an array each
// call: a frame calls this for every line while a mark is on
export function keyChanged (key: Float64Array, a: number, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0, j = 0) {
  if (key[0] === a && key[1] === b && key[2] === c && key[3] === d && key[4] === e && key[5] === f && key[6] === g && key[7] === h && key[8] === i && key[9] === j) return false
  key[0] = a
  key[1] = b
  key[2] = c
  key[3] = d
  key[4] = e
  key[5] = f
  key[6] = g
  key[7] = h
  key[8] = i
  key[9] = j
  return true
}

// ---------------------------------------------------------------------------------------------------------
// The light's path

// The horizon's isotropic radius
const HORIZON = FRONT_RS / 4
// A step's length in coordinate time, as a share of the ray's height above the horizon: precision's near the hole. Far
// from it a step's chord bows from the path by r_s (0.02 ρ)² / (8 ρ²), 2e-5 radii (4e-4 at Light Strength 20): no
// corner shows
const STEP_SHARE = 0.02
// A ray between two ends at the corner of their reach takes some 800; one that winds round the photon sphere is stopped
// here and counted as taken
const MOST_STEPS = 20000
// Halvings of the aim the shooting takes: the ray then lands on the observer to far below a pixel
const AIM_HALVINGS = 40

// The marks' scratch, made with the scene (or by a law for its own calls) and handed down, so a frame allocates nothing
// and two scenes share nothing. index: n and n'/n at the ρ last asked (zoneIndexSlope, light_front.ts); k, ray: a
// step's four slopes and the (x, y, px, py) it moves (rayStep); raw: the steps of the last ray shot with record, x, y
// and coordinate time a row, count of them
export interface MarksWork {
  index: Float64Array
  k: Float64Array
  ray: Float64Array
  raw: Float64Array
  count: number
}

export function createMarksWork (): MarksWork {
  return {
    index: new Float64Array(2),
    k: new Float64Array(16),
    ray: new Float64Array(4),
    raw: new Float64Array(MOST_STEPS * 3 + 6),
    count: 0
  }
}

/**
 * Shoots one ray from (sx, sy) heading at aim; returns its distance from the hole less rhoO where it has swept need
 * radians the way side gives (1: clockwise, the light passing the hole on its left), so 0 is a ray through the
 * observer. -rhoO if the hole or a star's surface (floor) takes it first, +Infinity if it flies off first: the farther
 * from the hole it is aimed, the larger
 */
function shoot (work: MarksWork, medium: LightMedium, sx: number, sy: number, aim: number, side: number, need: number, rhoO: number, floor: number, far: number, record: boolean): number {
  let x = sx
  let y = sy
  const { index, k, ray, raw } = work
  let rho = Math.sqrt(x * x + y * y)
  zoneIndexSlope(rho, medium.strength, medium.zone, medium.even, index)
  let px = index[0] * Math.cos(aim)
  let py = index[0] * Math.sin(aim)
  let swept = 0
  let angle = Math.atan2(y, x)
  let t = 0
  if (record) {
    raw[0] = x
    raw[1] = y
    raw[2] = 0
    work.count = 1
  }
  for (let step = 0; step < MOST_STEPS; step++) {
    zoneIndexSlope(rho, medium.strength, medium.zone, medium.even, index)
    const h = Math.max(index[0] * STEP_SHARE * (rho - HORIZON), 1e-5)
    const lastX = x
    const lastY = y
    const lastRho = rho
    const lastSwept = swept
    ray[0] = x
    ray[1] = y
    ray[2] = px
    ray[3] = py
    rayStep(medium, ray, h, index, k)
    x = ray[0]
    y = ray[1]
    t += h
    rho = Math.sqrt(x * x + y * y)
    if (rho <= floor) return -rhoO
    rayHold(medium, ray, rho, index)
    px = ray[2]
    py = ray[3]
    const now = Math.atan2(y, x)
    let turn = now - angle
    if (turn > Math.PI) turn -= 2 * Math.PI
    else if (turn < -Math.PI) turn += 2 * Math.PI
    angle = now
    swept += side > 0 ? -turn : turn
    if (swept >= need) {
      const share = (need - lastSwept) / Math.max(swept - lastSwept, 1e-12)
      if (record) {
        raw[3 * work.count] = lastX + (x - lastX) * share
        raw[3 * work.count + 1] = lastY + (y - lastY) * share
        raw[3 * work.count + 2] = t - h + h * share
        work.count++
      }
      return lastRho + (rho - lastRho) * share - rhoO
    }
    if (record) {
      raw[3 * work.count] = x
      raw[3 * work.count + 1] = y
      raw[3 * work.count + 2] = t
      work.count++
    }
    if (rho > far && x * px + y * py > 0) return Infinity
  }
  return -rhoO
}

/**
 * shoot's twin round a hole spinning at |spin| along the sheet's normal (above 0 turning the plane's first direction
 * toward its second), at the real strength: Kerr's light in the equator (sheet_light.ts), aim taken at (sx, sy) in the
 * frame of a clock that does not turn against space, the circle light runs round with the spin taking it. Places, times
 * and the miss stand on the sheet itself
 */
function shootKerr (work: MarksWork, sx: number, sy: number, aim: number, side: number, need: number, seenO: number, far: number, spin: number, record: boolean): number {
  const a = Math.abs(spin)
  const sense = spin < 0 ? -1 : 1
  const from = Math.atan2(sy, sx)
  kerrRayStart(kerrRadiusAt(Math.hypot(sx, sy), a), a, sense * (aim - from))
  // The way round the hole the light goes, side 1 clockwise
  const way = (side > 0 ? -1 : 1) * sense
  let seen = Math.hypot(sx, sy)
  let swept = 0
  let x = sx
  let y = sy
  const raw = work.raw
  if (record) {
    raw[0] = x
    raw[1] = y
    raw[2] = 0
    work.count = 1
  }
  for (let step = 0; step < MOST_STEPS; step++) {
    const lastX = x
    const lastY = y
    const lastSeen = seen
    const lastSwept = swept
    const lastTime = kerrRay[3]
    kerrRayStep(1e30)
    if (kerrRayTaken()) return -seenO
    seen = kerrSeenAt(kerrRay[0])
    const turn = from + sense * kerrRay[2]
    x = seen * Math.cos(turn)
    y = seen * Math.sin(turn)
    swept = way * kerrRay[2]
    const t = kerrRay[3] / KERR_THROAT_M
    if (swept >= need) {
      const share = (need - lastSwept) / Math.max(swept - lastSwept, 1e-12)
      if (record) {
        raw[3 * work.count] = lastX + (x - lastX) * share
        raw[3 * work.count + 1] = lastY + (y - lastY) * share
        raw[3 * work.count + 2] = (lastTime + (kerrRay[3] - lastTime) * share) / KERR_THROAT_M
        work.count++
      }
      return lastSeen + (seen - lastSeen) * share - seenO
    }
    if (record) {
      raw[3 * work.count] = x
      raw[3 * work.count + 1] = y
      raw[3 * work.count + 2] = t
      work.count++
    }
    if (seen > far && kerrRayRate[0] > 0) return Infinity
  }
  return -seenO
}

/**
 * The lensed path from a source at (sheetSX, sheetSY) to an observer at (sheetOX, sheetOY), throat radii on the sheet
 * from the hole, passing the hole on the light's left (side 1) or right (-1), through the medium Light Front and the
 * photons run in (LightMedium, light_front.ts). Writes its points into table at row, on the sheet, and returns its
 * coordinate time; -1, writing nothing, when no ray from that side reaches the observer, or an end is at or within the
 * medium's floor (the well's bottom or a star's surface, which takes a ray that meets it).
 * - The ray runs in the medium, between the places of it the sheet shows at the two ends (mediumIn), its points laid
 *   back on the sheet (mediumOut).
 * - Round a spin along the sheet's normal (the medium's spin, above 0 turning the plane's first direction toward its
 *   second) light at the real strength, with no zone and no star (mediumKerr), is Kerr's in the equator (shootKerr), on
 *   the sheet itself; any other is the medium's, laid by Kerr's measure (a zone's flat plane as it stands).
 * - The aim is shot by halves from straight at the hole (taken) to straight away (flies off), some forty rays: a few
 *   milliseconds, run only when an end, the side or the medium changes.
 * - The points are even on a clock warped round the nearest approach, crowding where the light bends: t = near + scale
 *   sinh(w), w even from the source to the observer, scale the path's impact parameter on the sheet (at least the
 *   throat's radius). clock gets near, scale and w at both ends (lightPoint reads a time of the path by them).
 * - From ends 8 radii out to ends at the corner of their reach (1 556 radii), the nearest point stands within 0.03% of
 *   the impact parameter, and the place at half its time within 0.001 radii of the ray followed directly
 *   (scripts/laws/sheet_measure.mjs).
 * - work is the scene's (createMarksWork); a law's call that gives none makes its own.
 */
export function traceLightPath (table: Float32Array, row: number, sheetSX: number, sheetSY: number, sheetOX: number, sheetOY: number, side: number, through: LightMedium, clock: Float64Array,
  work: MarksWork = createMarksWork()): number {
  const raw = work.raw
  const spin = through.spin
  const size = Math.abs(spin)
  const kerr = mediumKerr(through)
  const seenS = Math.hypot(sheetSX, sheetSY)
  const seenO = Math.hypot(sheetOX, sheetOY)
  const rhoS = kerr ? seenS : mediumIn(through, seenS)
  const rhoO = kerr ? seenO : mediumIn(through, seenO)
  const floor = kerr ? kerrSheetThroat(size) : mediumFloor(through)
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
  const fire = (aim: number, record: boolean) => kerr ? shootKerr(work, sx, sy, aim, sense, need, rhoO, far, spin, record) : shoot(work, through, sx, sy, aim, sense, need, rhoO, floor, far, record)
  let low = 0
  let high = Math.PI - 1e-9
  if (!(fire(aimAt(high), false) > 0)) return -1
  for (let halving = 0; halving < AIM_HALVINGS; halving++) {
    const middle = 0.5 * (low + high)
    if (fire(aimAt(middle), false) > 0) high = middle
    else low = middle
  }
  const miss = fire(aimAt(high), true)
  // A root the halving closed on across a jump (the edge between taken and freed rays) reaches no observer
  if (!(Math.abs(miss) < 1e-3 * Math.max(rhoO, 1)) || work.count < 2) return -1
  raw[3 * (work.count - 1)] = ox
  raw[3 * (work.count - 1) + 1] = oy
  const total = raw[3 * (work.count - 1) + 2]
  let nearest = 0
  let least = Infinity
  for (let step = 0; step < work.count; step++) {
    const rho = Math.hypot(raw[3 * step], raw[3 * step + 1])
    if (rho < least) {
      least = rho
      nearest = step
    }
  }
  const near = raw[3 * nearest + 2]
  const scale = Math.max(kerr ? least : mediumOut(through, least), 1)
  clock[0] = near
  clock[1] = scale
  clock[2] = Math.asinh(-near / scale)
  clock[3] = Math.asinh((total - near) / scale)
  const base = row * MARK_POINTS * 4
  let at = 0
  let along = 0
  let lastX = sheetSX
  let lastY = sheetSY
  for (let point = 0; point < MARK_POINTS; point++) {
    const warped = clock[2] + (clock[3] - clock[2]) * point / (MARK_POINTS - 1)
    const time = Math.min(Math.max(near + scale * Math.sinh(warped), 0), total)
    while (at < work.count - 2 && raw[3 * (at + 1) + 2] < time) at++
    const t0 = raw[3 * at + 2]
    const t1 = raw[3 * (at + 1) + 2]
    const share = t1 > t0 ? Math.min(Math.max((time - t0) / (t1 - t0), 0), 1) : 0
    const inX = raw[3 * at] + (raw[3 * (at + 1)] - raw[3 * at]) * share
    const inY = raw[3 * at + 1] + (raw[3 * (at + 1) + 1] - raw[3 * at + 1]) * share
    const rho = Math.hypot(inX, inY)
    const laid = kerr ? 1 : mediumOut(through, rho) / rho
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

/**
 * The fractional point of the lensed path at share (0 to 1) of the light's time, on the clock traceLightPath laid its
 * points by: linear in time between the two points round that time (the warped clock is uneven in time)
 */
export function lightPoint (marks: SheetMarks, share: number): number {
  const clock = marks.lightClock
  const span = clock[3] - clock[2]
  if (!(span > 0)) return 0
  const time = Math.min(Math.max(share, 0), 1) * marks.lightTime
  const step = span / (MARK_POINTS - 1)
  const point = Math.min(Math.max((Math.asinh((time - clock[0]) / clock[1]) - clock[2]) / step, 0), MARK_POINTS - 1)
  const before = Math.min(Math.floor(point), MARK_POINTS - 2)
  const from = clock[0] + clock[1] * Math.sinh(clock[2] + before * step)
  const to = clock[0] + clock[1] * Math.sinh(clock[2] + (before + 1) * step)
  return before + Math.min(Math.max((time - from) / (to - from), 0), 1)
}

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

/**
 * A circle of `radius` round the hole on the plane into `table` at `row`: `sense` 1 from the first direction toward the
 * second, -1 away
 */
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
 * The arrow's arc round the unit axis (ax, ay, az) into `table` at `row`: `arc` of a turn, of `radius`, at `height`
 * along the axis, all in throat radii of the sheet's frame, right-handed about the axis (the spin's sense) from `start`
 * radians. `handed` is 1 when the frame's three directions are right-handed, -1 when the way down was turned over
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
 * Radians a second the scene's frame dragging carries matter round at `distance` in the equator of a hole spinning at
 * `spin`, for a Frame Drag of 1; `distance` and `shadow` (the shadow's radius) are CSS pixels, `light` the field's
 * speed of light in pixels a second. The field step's law: Kerr's turn of space (spaceTurn in kerr_orbit.ts, which the
 * step's GLSL twin of it mirrors), the far camera's turn of what has no angular momentum about the axis,
 * Lense-Thirring's c r_s^2 spin / (2 r^3) far out, falling faster by Drag Falloff powers of the distance, held at the
 * Schwarzschild radius as the step holds them (dragAt); the mirror row dragRate holds it to the step's
 */
export function dragRate (distance: number, shadow: number, light: number, dragFalloff: number, spin: number): number {
  if (!(distance > 0) || !(shadow > 0)) return 0
  const schwarzschild = shadow / SHADOW_RADII
  const held = Math.max(distance, schwarzschild)
  return spaceTurn(distance / schwarzschild, 0, spin) * light / schwarzschild * Math.pow(shadow / held, dragFalloff)
}

/**
 * The distance in the hole's equator, hole radii, of a body the sheet draws `seen` throat radii out with its well
 * `width` times the hole's (Well Width): the sheet's measure b = r / sqrt(1 - r_s / r) (sheetSpot in step_sheet.ts)
 * solved for r; the throat's rim, where the shadow's edge is drawn, is the photon sphere. Round a `spin` along the
 * sheet's normal the measure is Kerr's equator's, its rim the circle light runs round with the spin (kerrSheetNearest).
 * The mirror row sheetDistance holds it to sheetSpot
 */
export function sheetDistance (seen: number, width: number, spin = 0): number {
  if (spin > 0) return kerrSheetNearest(seen, spin) / SHADOW_RADII * width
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
// A star's loops

/**
 * A loop of a neutron star's field into `table` at `row`, north foot over the magnetic equator to south foot, in the
 * dipole's frame (z the magnetic north pole; it crosses the equator in the plane of the first direction): the line of
 * `field` that crosses the equator `reach` star radii out (traceLoop in magnetosphere.ts), the dipole in the star's
 * gravity, twisted or not by a magnetar's currents, which turn it round the axis, its feet against each other, and
 * swell it. Lengths in `scale` (the star's radius in throat radii), points even in the colatitude; into `lightRow`,
 * what its light is read by (MARK_ROW_FIELD_LIGHT)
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
    // Not Math.hypot: with three it takes their list, which the engine allocates each call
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

export function marksFieldShown (state: SimulationSettings) {
  return bodyInStead(state.starSystem, 'main')?.face === 'neutron' && (state.fieldLines > 0 || (state.neutronLoopLight > 0 && state.neutronTwist > 0))
}

// ---------------------------------------------------------------------------------------------------------
// The frame's lines

// The frame's numbers the marks are laid from, filled by the scene each frame: the shadow's radius (CSS pixels, as the
// field's step takes it), Well Width, the spin the field is dragged by in the scene's coordinates (x right, y down, z
// away from the camera; length the spin times Frame Drag), the unit axis it turns about (Spin Tilt and Spin Axis while
// there is no spin), the body's outline in radii of the hole, the seconds the scene stepped. A neutron star's dipole:
// magnetic north pole and the meridian turned with it, in the scene's coordinates (starFrame); depth r_s / R; its
// pole's field over the field resonating with its light; that light's colour; the twisted magnetosphere's table once
// the page or a film's render hands it over (null till then: a twisted star's loops are not drawn)
export interface MarksView {
  shadow: number
  // The field's speed of light, CSS pixels a second
  light: number
  wellWidth: number
  dragX: number
  dragY: number
  dragZ: number
  // The spin the drag turns at Kerr's rate for
  spin: number
  axisX: number
  axisY: number
  axisZ: number
  spinning: boolean
  body: number
  dt: number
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
    shadow: 0, light: 0, wellWidth: 1, dragX: 0, dragY: 0, dragZ: 0, spin: 0, axisX: 0, axisY: 0, axisZ: -1, spinning: false, body: 1, dt: 0,
    magnetX: 0, magnetY: -1, magnetZ: 0, meridianX: 1, meridianY: 0, meridianZ: 0, starDepth: 0, resonance: 0, loopColor: createSceneColor(),
    magnetosphere: null
  }
}

const DASH_SHARE = 0.5

// One more draw of the frame: `copies` of a line, the first at `turn` about the hole and each next `between`
// farther round
function addDraw (marks: SheetMarks, row: number, from: number, to: number, width: number, arrow: number, dash: number, free: number,
  turn: number, color: SceneColor, brightness: number, copies = 1, between = 0) {
  if (marks.count >= MAX_MARK_DRAWS) return
  const line = marks.draws[marks.count++]
  line.row = row
  line.last = MARK_POINTS - 1
  line.from = from
  line.to = to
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
 * Lays this frame's lines from the settings and `grid`, which must be laid out this frame first, filling the table
 * again only where what a line is made from changed. With no mark on, or no sheet, it does nothing else
 */
export function layMarks (marks: SheetMarks, state: SimulationSettings, grid: GridSettings, view: MarksView, work: MarksWork) {
  marks.count = 0
  marks.lit = false
  marks.axis = false
  const lightShown = state.lightPath > 0 || state.lightPathStraight > 0
  const field = marksFieldShown(state)
  if (!(grid.throat > 0) || (!lightShown && !(state.spinAxisLine > 0) && !(state.dragRings > 0) && !field)) return
  const table = marks.table
  const last = MARK_POINTS - 1
  const holeShare = 1 / Math.max(view.wellWidth, 0.000001)
  marks.holeShare = holeShare
  marks.body = view.body

  // The light's path and its twin, on the plane in throat radii, y along the plane's second direction (against
  // a sheet place's y, which runs away from a camera at Turn 0 and a negative Elevation)
  if (lightShown) {
    const sx = state.lightPathSourceX
    const sy = -state.lightPathSourceY
    const ox = state.lightPathObserverX
    const oy = -state.lightPathObserverY
    // The sheet's y runs away from a camera above, the plane's second direction toward it: left of the light's way
    // there is right on the plane
    const side = state.lightPathSide < 0 ? 1 : -1
    const traced = state.lightPath > 0
    const medium = grid.medium
    if (keyChanged(marks.lightKey, sx, sy, ox, oy, traced ? side : 0, medium.strength, medium.zone, medium.even, medium.star, medium.spin)) {
      marks.lightTime = traced ? traceLightPath(table, MARK_ROW_LIGHT, sx, sy, ox, oy, side, medium, marks.lightClock, work) : -1
      marks.straightTime = layStraight(table, MARK_ROW_STRAIGHT, sx, sy, 0, ox, oy, 0)
      marks.version++
    }
    marks.lit = marks.lightTime > 0
    const run = Math.min(Math.max(state.lightPathRun, 0), 1)
    const clock = run * (marks.lit ? marks.lightTime : marks.straightTime)
    if (state.lightPathStraight > 0 && marks.straightTime > 0) {
      readSceneColor(marks.straightColor, state.lightPathStraightColor)
      addDraw(marks, MARK_ROW_STRAIGHT, 0, Math.min(clock / marks.straightTime, 1) * last, state.lightPathStraightWidth, 0,
        state.lightPathDash, 0, 0, marks.straightColor, state.lightPathStraight)
    }
    if (marks.lit && state.lightPath > 0) {
      readSceneColor(marks.lightColor, state.lightPathColor)
      addDraw(marks, MARK_ROW_LIGHT, 0, lightPoint(marks, run), state.lightPathWidth, state.lightPathArrow, 0, 0, 0, marks.lightColor, state.lightPath)
    }
  }

  if (state.spinAxisLine > 0) {
    const e = grid.equator
    const ax = e[0] * view.axisX + e[1] * view.axisY + e[2] * view.axisZ
    const ay = e[3] * view.axisX + e[4] * view.axisY + e[5] * view.axisZ
    const az = e[6] * view.axisX + e[7] * view.axisY + e[8] * view.axisZ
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

  // Rings: arcs on the surface turning at the rate the field is dragged at each ring's distance, by the drag's share
  // about the sheet's up. Angles run from the plane's first direction toward its second, so a turn about the way down
  // is positive
  if (state.dragRings > 0) {
    const count = Math.min(Math.max(Math.round(state.dragRingCount), 1), MAX_DRAG_RINGS)
    const arcs = Math.min(Math.max(Math.round(state.dragRingArcs), 1), MAX_RING_ARCS)
    const inner = Math.max(state.dragRingInner, 0.01)
    const gap = Math.max(state.dragRingGap, 1)
    const e = grid.equator
    const about = e[6] * view.dragX + e[7] * view.dragY + e[8] * view.dragZ
    // A ring is laid the way it turns, so each arc's head leads
    const sense = about < 0 ? -1 : 1
    // sheetDistance is a search, so each ring's distance is kept with its place
    if (keyChanged(marks.ringKey, count, inner, gap, sense, view.wellWidth, grid.spin)) {
      for (let ring = 0; ring < count; ring++) {
        const seen = inner * Math.pow(gap, ring)
        layCircle(table, MARK_ROW_RINGS + ring, seen, sense)
        marks.ringAt[ring] = sheetDistance(seen, view.wellWidth, grid.spin)
      }
      marks.version++
    }
    readSceneColor(marks.ringColor, state.dragRingColor)
    const span = Math.min(Math.max(state.dragRingArc, 0), 1) * last / arcs
    for (let ring = 0; ring < count; ring++) {
      const rate = dragRate(marks.ringAt[ring] * view.shadow, view.shadow, view.light, state.frameDragFalloff, view.spin) * about * state.dragRingPace
      marks.turned[ring] = (marks.turned[ring] + rate * view.dt) % (2 * Math.PI)
      // A ring's arcs are one draw, each a turn of the first; each ring starts further round than the one inside it, so
      // the heads do not line up
      addDraw(marks, MARK_ROW_RINGS + ring, 0, span, state.dragRingWidth, state.dragRingHead, 0, 0,
        marks.turned[ring] + 0.35 * ring * 2 * Math.PI / arcs, marks.ringColor, state.dragRings, arcs, 2 * Math.PI / arcs)
    }
  }

  // The dipole's loops: Line Count round the magnetic axis on each of Line Shells, the outermost crossing the magnetic
  // equator Line Length out, the rest at even steps of the logarithm inside it. No row is laid again as the star turns,
  // only the frame they are drawn in. They stand on the star as seen, its rim the surface, so a loop leaves the ball
  // where its cap is drawn. Field Twist twists them as the star's field holds it, out to the largest twist the star
  // holds (magnetosphere.ts, from its table: none drawn till it is handed over). Twisted with Loop Light on, each shell
  // is drawn once more, wide and soft, in the surface's own light, as bright as its twist, where its field resonates
  // with that light (loopLight)
  const twist = Math.max(state.neutronTwist, 0)
  if (field && (twist === 0 || view.magnetosphere)) {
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
      if (keyChanged(marks.fieldKeys[slot], reach, view.starDepth, magneto.twist, scale, tabled)) {
        layDipoleLoop(table, row, lightRow, reach, magneto, marks.loop, scale)
        marks.version++
      }
      // Shells start at different turns, so their loops do not line up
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

// Puts the draw just added in the dipole's frame: first direction e, second n, north pole m, each in the sheet's; a
// loop's light gets its field row, the resonance (0: a plain line) and a soft stroke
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

// The screen's numbers are light's to the power 1 / 2.2: what a colour worked out as light is brought to
const SCREEN_ROOT = 1 / 2.2

// What the marks read of the scene's own numbers, carried from one frame to the next (its `own`): the neutron
// star's turn
export interface MarksHeld {
  neutronTurned: number
}

/**
 * Fills `marksView` for the frame (MarksView says what each is). `horizon` the shadow's radius on the screen, `light`
 * the world's speed of light, `planetAt` a planet's surface in hole radii, `starSeen` a star's surface as the lens sees
 * it, `dt` the frame's seconds, `starTurn` scratch for the star's frame. The hole's spin: its axis in the camera's
 * right, up and toward (`sceneRight`, `sceneUp`, `sceneToward`, of length `spinLength`), a/M (`spin`); Spin Tilt and
 * Spin Axis in radians while there is none (`ownTilt`, `ownAxis`).
 */
export function layMarksView (
  marksView: MarksView, state: SimulationSettings, settings: StepSettings, own: MarksHeld,
  starTurn: Float64Array, magnetosphere: Magnetosphere | null,
  horizon: number, light: number, wellWidth: number, planetAt: number, starSeen: number, dt: number,
  spin: number, spinLength: number, sceneRight: number, sceneUp: number, sceneToward: number, ownTilt: number, ownAxis: number
) {
  marksView.shadow = horizon
  marksView.light = light
  marksView.wellWidth = wellWidth
  // Dragged only while the hole pulls (Frame Drag's gate)
  const dragAxis = spin > 0 && settings.gravityStrength > 0 ? state.frameDrag / spinLength : 0
  marksView.dragX = sceneRight * dragAxis
  marksView.dragY = -sceneUp * dragAxis
  marksView.dragZ = -sceneToward * dragAxis
  marksView.spin = spin
  marksView.spinning = spinLength > 0
  if (spinLength > 0) {
    marksView.axisX = sceneRight / spinLength
    marksView.axisY = -sceneUp / spinLength
    marksView.axisZ = -sceneToward / spinLength
  } else {
    marksView.axisX = -Math.sin(ownTilt) * Math.sin(ownAxis)
    marksView.axisY = -Math.sin(ownTilt) * Math.cos(ownAxis)
    marksView.axisZ = -Math.cos(ownTilt)
  }
  marksView.body = Math.max(starSeen, 1, planetAt)
  marksView.dt = dt
  // As the composite's face makes them (starFrame), from the same axis and a meridian that stood toward the scene's
  // right, so the loops stand on the caps the face draws. The light's colour: a black body at the pole's heat as the
  // screen shows it, its brightest channel full
  if (starSeen > 0) {
    let toward = Math.cos(ownTilt)
    let right = -Math.sin(ownTilt) * Math.sin(ownAxis)
    let up = Math.sin(ownTilt) * Math.cos(ownAxis)
    if (spinLength > 0) {
      right = sceneRight / spinLength
      up = sceneUp / spinLength
      toward = sceneToward / spinLength
    }
    starFrame(right, up, toward, 1, 0, 0, own.neutronTurned + state.neutronPhase * DEGREE, state.neutronTilt * DEGREE, starTurn)
    marksView.meridianX = starTurn[0]
    marksView.meridianY = -starTurn[1]
    marksView.meridianZ = -starTurn[2]
    marksView.magnetX = starTurn[3]
    marksView.magnetY = -starTurn[4]
    marksView.magnetZ = -starTurn[5]
    marksView.starDepth = surfaceDepth(starSeen)
    marksView.magnetosphere = magnetosphere
    const poleKelvin = state.neutronHeat
    marksView.resonance = resonantField(state.neutronField, poleKelvin)
    const loop = blackBodyLight(poleKelvin, marksView.loopColor)
    const brightest = Math.max(loop.r, loop.g, loop.b, 1e-30)
    loop.r = (loop.r / brightest) ** SCREEN_ROOT
    loop.g = (loop.g / brightest) ** SCREEN_ROOT
    loop.b = (loop.b / brightest) ** SCREEN_ROOT
  }
}
