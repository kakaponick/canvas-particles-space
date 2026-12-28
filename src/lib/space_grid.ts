// The space sheet: a square grid drawn as a surface of the scene, dented where the black hole sits.
// - A piece of the main hole's equator (the plane matter and flows follow), lifted so that the bottom of the hole's
//   well is the hole, as a textbook draws it: a point is the hole's place, plus its two coordinates in that plane, plus
//   its depth in the well less the bottom's, along the way the plane faces, away from a camera that looks down the
//   flight. Nothing is drawn inside the throat, below the horizon.
// - The dent is the well of slowed time in the picture's measure, vertical at the shadow's edge (dent() in
//   sheet_glsl.ts). Well Shape draws it partway toward the curving of space, Flamm's paraboloid in the same measure,
//   which has no bottom far away and is cut at the sheet's edge (sheetSpace()).
// - Seen through the camera's own pose, as a particle is, so it moves, turns and comes near with everything else.
// - SHEET_GLSL (sheet_glsl.ts) places and sees the surface from the numbers laid out here, for the grid program, the
//   field's step and the flows.
// - The lines are a static buffer of segments the grid vertex shader places: the sheet costs the main thread a few
//   numbers a frame, nothing while off.
import { turnOnto } from './camera_pose'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import { createLightMedium, type LightMedium } from './light_front'
import { SHEET_RING_ROWS, SHEET_ROWS } from './sheet_glsl'
import { MERGER_SAMPLES, MERGER_SHEET_ROW, mergerSum } from './merger_ring'
import { RING_TERM_FLOATS, RING_TONES, ringTone } from './ring_modes'
import { kerrSheetNearest, kerrSheetRise, kerrSheetSlowed, kerrSheetThroat } from './sheet_kerr'
import { SHADOW_RADII } from './units'
import type { SimulationSettings } from './simulation_presets'
import type { StepSettings } from './particle_simulation'
import { massWell } from './hole_stead'
import { marksFieldShown } from './sheet_marks'

// In the hole's radii: the slowed-time well's depth at the shadow's edge at Well Depth 1. Nature gives that well no
// length (a slowing of clocks has no unit), so the scene picks it; the curved-space well has nature's own, Flamm's
// paraboloid, which Well Depth 1 draws (sheetSpace)
export const TIME_WELL = 2.5

export const GRID_LINES_PER_SIDE = 112
export const GRID_SEGMENTS = 192
export const GRID_INSTANCE_FLOATS = 4
export const GRID_INSTANCE_COUNT = 2 * (2 * GRID_LINES_PER_SIDE + 1) * GRID_SEGMENTS

// The pose's slots, sent as SHEET_ROWS' sheetU, sheetV, sheetN, sheetO (sheet_glsl.ts), which say what each holds;
// directions and places are in the camera's space (right, down, ahead), in units of the plane
export const SHEET_POSE_SLOTS = 16
// GridSettings.wave's layout: five slots of four, then the ringing hole's terms, then the merger's table
const SHEET_RING_AT = 20
const SHEET_MERGER_AT = SHEET_RING_AT + RING_TONES * RING_TERM_FLOATS
const SHEET_WAVE_FLOATS = SHEET_MERGER_AT + 4

// Lengths on the plane are its units: CSS pixels seen straight on at the black hole's distance
export interface GridSettings {
  // The camera's motion (layCameraMotion of camera_motion.ts) and the picture's middle and focal length, CSS pixels, by which
  // what is drawn on the sheet over the finished frame stands where the moving camera sees it
  motion: Float32Array
  motionEye: Float32Array
  // Brightness of the lines; 0 draws nothing
  brightness: number
  cell: number
  // How far from the black hole the lines reach, and the distance from it they begin to fade out at
  span: number
  fadeFrom: number
  // Width of a line where the camera looks, and the most it widens near the camera
  lineWidth: number
  lineScale: number
  // Shadow radii: lines gone within clearFrom, whole beyond clearTo
  clearFrom: number
  clearTo: number
  // How many times the stretch a gravitational wave gives the sky lifts the sheet
  waveLift: number
  // Rings round the hole in place of square cells, at equal steps of the well's depth (0 keeps the cells), and spokes
  // across them; ringSpacing: share of the way from equal steps of depth to equal steps of radius
  rings: number
  spokes: number
  ringSpacing: number
  // How many times brighter a line is where time is slowed most, at a throat (0: even), and the power of
  // that slowing it follows; the light the holes shed on the sheet (0: none), the shadow radii it falls to
  // half at, and its colour
  throatGlow: number
  throatCurve: number
  light: number
  lightReach: number
  lightColor: SceneColor
  // A flash of light running over the sheet's lines (0: none, nothing of it is worked out): its band's
  // brightness, where it flashed, from the main hole in the plane's units (the scene keeps it where it went
  // off on the sheet), how long its light has run (the eikonal field of light_front.ts), the band's rise
  // ahead of that and its tail behind, in the main well's radii, and its colour
  front: number
  frontX: number
  frontY: number
  // The flash's distance from the main hole its field is solved for, throat radii: where it is, but round a
  // spin as last solved while it moves (fieldTrace in scene.ts)
  frontSolve: number
  frontRun: number
  frontLead: number
  frontTail: number
  // How bright the ring stands where the flash's light would be with no hole (0 = none)
  frontGhost: number
  // How many flashes go off one after another from the same place, and the run between them, in throat radii
  frontPulses: number
  frontPulseGap: number
  // The medium all the light on the sheet runs in (light_front.ts): Light Front's field, the photons and Light
  // Path, filled by the scene every frame
  medium: LightMedium
  frontColor: SceneColor
  frontGhostColor: SceneColor
  // The share of the sheet behind the holes drawn into the layer the lens reads, the rest over the frame
  lensed: number
  // SHEET_GLSL's waves, sent by sendSheet: five slots of four (the ringing hole's wave, how it spreads, the pair's
  // spiral wave, the pair's centre, the merger's front), then the ringing hole's terms, then the merger table's first
  // sample, step and whether it is read. Heights are already lifted by waveLift; 0 is no wave
  wave: Float32Array
  // Particles on Sheet: rideShape of RIDE_ROWS (sheet_glsl.ts)
  rideSoft: number
  rideFar: number
  rideWave: number
  rideCut: number
  // The pose the surface is seen through (SHEET_POSE_SLOTS)
  pose: Float32Array
  // The main well, at the plane's middle. throat: where it ends round a non-spinning hole of its mass, the unit of its
  // measure (round a spin it ends at kerrSheetThroat of it, sheet_kerr.ts); depth: its depth there; holeDepth: where
  // the hole stands, by which the sheet is lifted (lift 1: the bottom)
  throat: number
  // A star's surface in place of the hole's horizon, in throat radii from the middle (0: a hole)
  star: number
  // The main hole's spin along the sheet's normal, chi as a size alone, whose equator the main well is
  // (sheet_kerr.ts): 0 for a hole that does not spin, and for a star or a planet in its stead
  spin: number
  // The way it turns: 1 turning the plane's first direction toward its second, -1 back, as matter on the sheet
  // goes round with it (sheetSpin in step_sheet.ts); light on the sheet runs faster that way (sheet_light.ts)
  spinSense: number
  // A planet drawn at the main hole, its surface in throat radii (0: none): the sheet within it lies inside the
  // planet and is not drawn
  body: number
  // The share of the way the wells are drawn from slowed time to curved space (Well Shape)
  shape: number
  depth: number
  holeDepth: number
  // Well Width: the main hole's radii in one radius of its well; places round the hole are measured in the hole's
  // radii, not the well's
  wellWidth: number
  // A second black hole's well where its place falls on the plane, from the main hole; a depth of 0 is none
  well2X: number
  well2Y: number
  throat2: number
  depth2: number
  // The centre the two turn around, on the plane from the main hole, and the angle of the second well; 1 where
  // that angle runs the way the pair turns in its own plane, -1 where the plane faces the other side
  pairX: number
  pairY: number
  pairPhase: number
  pairTurn: number
  // A place the lines are counted from, which stays put in the scene while the hole moves across the sheet
  anchorX: number
  anchorY: number
  // The equator in the scene, row by row: its two directions and the way the well goes down (the way it
  // faces, turned away from a camera looking down the flight), and that turn: 1, or -1 where it is turned
  equator: Float32Array
  down: number
}

export function createGridSettings (): GridSettings {
  return {
    motion: new Float32Array(4),
    motionEye: new Float32Array(3),
    brightness: 0,
    cell: 64,
    span: 1,
    fadeFrom: 0.5,
    lineWidth: 1.25,
    lineScale: 3,
    clearFrom: 1.04,
    clearTo: 1.2,
    waveLift: 4,
    rings: 0,
    spokes: 24,
    ringSpacing: 0,
    throatGlow: 0,
    throatCurve: 1,
    light: 0,
    lightReach: 1,
    lightColor: createSceneColor(),
    front: 0,
    frontX: 0,
    frontSolve: 0,
    frontY: 0,
    frontRun: 0,
    frontLead: 0,
    frontTail: 1,
    frontGhost: 0,
    frontPulses: 1,
    frontPulseGap: 2,
    medium: createLightMedium(),
    frontColor: createSceneColor(),
    frontGhostColor: createSceneColor(),
    lensed: 0,
    wave: new Float32Array(SHEET_WAVE_FLOATS),
    rideSoft: 1,
    rideFar: 1,
    rideWave: 1,
    rideCut: 1,
    pose: new Float32Array([1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0]),
    throat: 0,
    star: 0,
    spin: 0,
    spinSense: 1,
    body: 0,
    shape: 0,
    depth: 0,
    holeDepth: 0,
    wellWidth: 1,
    well2X: 0,
    well2Y: 0,
    throat2: 0,
    depth2: 0,
    pairX: 0,
    pairY: 0,
    pairPhase: 0,
    pairTurn: 1,
    anchorX: 0,
    anchorY: 0,
    equator: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
    down: 1
  }
}

// One record per piece of a line: the line's number counted from the one nearest the black hole, where
// the piece starts and ends along it (-1..1), and whether the line runs along the plane's first direction
export function createGridInstances (): Float32Array {
  const instances = new Float32Array(GRID_INSTANCE_COUNT * GRID_INSTANCE_FLOATS)
  let offset = 0
  for (let crosswise = 0; crosswise < 2; crosswise++) {
    for (let line = -GRID_LINES_PER_SIDE; line <= GRID_LINES_PER_SIDE; line++) {
      for (let piece = 0; piece < GRID_SEGMENTS; piece++) {
        instances[offset] = line
        instances[offset + 1] = piece / GRID_SEGMENTS * 2 - 1
        instances[offset + 2] = (piece + 1) / GRID_SEGMENTS * 2 - 1
        instances[offset + 3] = crosswise
        offset += GRID_INSTANCE_FLOATS
      }
    }
  }
  return instances
}

/**
 * Lays the sheet out in the scene, into `grid`, seen through the camera's `pose` (camera_pose.ts, about the point at
 * `pivot` on the line of flight; focal length `focal` and the vanishing point, CSS pixels). Places are scene units,
 * `worldPerPixel` of them a CSS pixel at the pivot's distance; nothing nearer the camera than `nearest` of them is
 * drawn. `equator`: the plane's two directions and the way it faces, row by row. The main hole stands at
 * `holeX`..`holeZ`, its shadow `horizon` pixels at the pivot, its well `depthInRadii` of its radii deep; a second
 * (radius above 0) at `companionX`..`companionZ`, the two turning round `pairX`..`pairZ` in a plane facing
 * `facingX`..`facingZ`, the way about which a pair turning as that plane's angles run turns. The pair's spiral wave
 * turns with the line between the two wells, or `orbitShare` of the way toward the orbit laid flat onto the plane
 * (`orbitX`, `orbitY`, orbitOnSheet). The plane is lifted toward a camera looking down the flight by `lift` of the main
 * well's depth; the second well is `bottom` of the way from its own depth (0) to one deep enough to reach its hole.
 * `star`: a star's surface in the main well's stead; `spin`: the main hole's spin along the plane's normal (a star's
 * well keeps none). The wells are drawn `grid.shape` of the way from slowed time to curved space, the well of space cut
 * at the sheet's edge, `rim` main throat radii from the main hole.
 */
export function laySheet (
  grid: GridSettings,
  pose: ArrayLike<number>,
  pivot: number,
  focal: number,
  vanishX: number,
  vanishY: number,
  worldPerPixel: number,
  nearest: number,
  equator: ArrayLike<number>,
  holeX: number,
  holeY: number,
  holeZ: number,
  horizon: number,
  depthInRadii: number,
  companionX: number,
  companionY: number,
  companionZ: number,
  companionRadius: number,
  pairX: number,
  pairY: number,
  pairZ: number,
  facingX: number,
  facingY: number,
  facingZ: number,
  orbitX: number,
  orbitY: number,
  orbitShare: number,
  lift: number,
  bottom: number,
  star: number,
  spin: number,
  rim: number
) {
  const down = equator[8] < 0 ? -1 : 1
  const out = grid.pose
  for (let row = 0; row < 3; row++) {
    const a = pose[row * 3]
    const b = pose[row * 3 + 1]
    const c = pose[row * 3 + 2]
    out[row] = a * equator[0] + b * equator[1] + c * equator[2]
    out[4 + row] = a * equator[3] + b * equator[4] + c * equator[5]
    out[8 + row] = (a * equator[6] + b * equator[7] + c * equator[8]) * down
    out[12 + row] = (a * holeX + b * holeY + c * (holeZ - pivot) + pose[9 + row]) / worldPerPixel
  }
  out[3] = focal
  out[7] = nearest / worldPerPixel
  out[11] = vanishX
  out[15] = vanishY
  grid.throat = horizon
  grid.spin = star >= 1 ? 0 : Math.min(Math.abs(spin), 1)
  grid.spinSense = spin < 0 ? -1 : 1
  grid.depth = depthInRadii * horizon
  const spaceUnit = spaceScale(grid.wellWidth)
  const shapeShare = Math.min(Math.max(grid.shape, 0), 1)
  grid.holeDepth = grid.depth * lift * sheetDent(0, 1, star, shapeShare, rim, spaceUnit, grid.spin)
  // Lifts the plane by holeDepth against the way down, so the hole stands that far down its well
  for (let row = 0; row < 3; row++) out[12 + row] -= out[8 + row] * grid.holeDepth
  // The lines are counted from the point the camera circles
  const scale = 1 / worldPerPixel
  grid.anchorX = onPlane(equator, 0, -holeX, -holeY, pivot - holeZ) * scale
  grid.anchorY = onPlane(equator, 3, -holeX, -holeY, pivot - holeZ) * scale
  grid.throat2 = 0
  grid.depth2 = 0
  grid.well2X = 0
  grid.well2Y = 0
  grid.pairX = 0
  grid.pairY = 0
  if (companionRadius > 0) {
    grid.well2X = onPlane(equator, 0, companionX - holeX, companionY - holeY, companionZ - holeZ) * scale
    grid.well2Y = onPlane(equator, 3, companionX - holeX, companionY - holeY, companionZ - holeZ) * scale
    grid.throat2 = companionRadius
    // The second well: its own depth, or deep enough to reach its hole: from the lifted plane, less the main well's
    // dent there, down to the hole's height off the equator the way the well goes
    const height = onPlane(equator, 6, companionX - holeX, companionY - holeY, companionZ - holeZ) * down * scale
    const reached = Math.max(height + grid.holeDepth - grid.depth * sheetDent(Math.hypot(grid.well2X, grid.well2Y), horizon, star, shapeShare, rim * horizon, spaceUnit, grid.spin), 0)
    grid.depth2 = mix(depthInRadii * companionRadius, reached, bottom)
    grid.pairX = onPlane(equator, 0, pairX - holeX, pairY - holeY, pairZ - holeZ) * scale
    grid.pairY = onPlane(equator, 3, pairX - holeX, pairY - holeY, pairZ - holeZ) * scale
  }
  grid.pairTurn = onPlane(equator, 6, facingX, facingY, facingZ) < 0 ? -1 : 1
  grid.pairPhase = Math.atan2(grid.well2Y, grid.well2X)
  if (orbitShare > 0) {
    const wells = Math.hypot(grid.well2X, grid.well2Y)
    const orbit = Math.hypot(orbitX, orbitY)
    if (wells > 0 && orbit > 0) {
      grid.pairPhase = Math.atan2(mix(grid.well2Y / wells, orbitY / orbit, orbitShare), mix(grid.well2X / wells, orbitX / orbit, orbitShare))
    }
  }
}

/**
 * The second hole's direction along its orbit, laid flat onto a plane facing `normalX`..`normalZ`: the orbit's plane
 * turned onto it by the shortest turn, so it goes at the pair's own even pace (its shadow on the plane would sweep
 * unevenly). `plane`: the pair's two directions, then the way it faces; `phase`: the pair's angle; `out`: the direction
 * in the scene.
 */
export function orbitOnSheet (plane: ArrayLike<number>, phase: number, normalX: number, normalY: number, normalZ: number, out: Float64Array) {
  const cos = Math.cos(phase)
  const sin = Math.sin(phase)
  const x = plane[0] * cos + plane[3] * sin
  const y = plane[1] * cos + plane[4] * sin
  const z = plane[2] * cos + plane[5] * sin
  // Onto the side of the plane the orbit faces, so the two turn the same way round
  const side = plane[6] * normalX + plane[7] * normalY + plane[8] * normalZ < 0 ? -1 : 1
  turnOnto(plane[6], plane[7], plane[8], normalX * side, normalY * side, normalZ * side, x, y, z, out, 0)
}

// A scene direction's component along an equator row (0: its first direction, 3: its second, 6: the way it faces)
function onPlane (equator: ArrayLike<number>, row: number, x: number, y: number, z: number) {
  return x * equator[row] + y * equator[row + 1] + z * equator[row + 2]
}

// dent() of DENT_GLSL (sheet_glsl.ts): the sheet's depth this far from a hole of shadow radius `edge`, as a share of
// its depth at the edge
export function dent (away: number, edge: number) {
  if (!(edge > 0)) return 0
  const x = Math.min(edge / Math.max(away, edge), 1)
  return (1 - Math.sqrt(Math.max(1 - x / (3 * Math.cos(Math.acos(-x) / 3)), 0))) * 2.3660254
}

// sheetSlow() of SHEET_GLSL: dent() for a star's well (surface `star` throat radii out, 0: a hole), round-bottomed
// within it, or Kerr's equator's round a hole spinning at `spin` along the sheet's normal (sheet_kerr.ts)
export function sheetSlow (away: number, edge: number, star: number, spin = 0) {
  if (spin > 0 && !(star >= 1)) return edge > 0 ? kerrSheetSlowed(kerrSheetNearest(away / edge, spin), spin) * 2.3660254 : 0
  if (!(star >= 1) || away >= star * edge) return dent(away, edge)
  const x = 1 / star
  const shallow = x / (3 * Math.cos(Math.acos(-x) / 3))
  const share = away / (star * edge)
  const a = Math.max(2 - (1 - shallow) / Math.max(1 - 1.5 * shallow, 0.001), 0)
  const within = share * (a + (1 - a) * share)
  return (1 - (1.5 * Math.sqrt(1 - shallow) - 0.5 * Math.sqrt(Math.max(1 - shallow * within * within, 0)))) * 2.3660254
}

// sheetSpace() of SHEET_GLSL: Flamm's paraboloid at nature's depth, in throat radii (`edge`, the shadow's edge), less
// its height at the sheet's edge `rim` (in the unit of `away` and `edge`); Kerr's equator round a `spin` along the
// sheet's normal (sheet_kerr.ts)
export function sheetSpace (away: number, edge: number, star: number, rim: number, spin = 0) {
  if (!(edge > 0)) return 0
  if (spin > 0 && !(star >= 1)) {
    const edgeAt = kerrSheetNearest(Math.max(rim, edge * 1.01) / edge, spin)
    return Math.max(kerrSheetRise(kerrSheetNearest(away / edge, spin), edgeAt, spin), 0)
  }
  const xRim = Math.min(edge / Math.max(rim, edge * 1.01), 1)
  const top = Math.sqrt(Math.max(3 * Math.cos(Math.acos(-xRim) / 3) / xRim - 1, 0))
  const x = Math.min(edge / Math.max(away, edge), 1)
  let rise: number
  if (!(star >= 1) || away >= star * edge) {
    rise = Math.sqrt(Math.max(3 * Math.cos(Math.acos(-x) / 3) / x - 1, 0))
  } else {
    const xs = 1 / star
    const shallow = xs / (3 * Math.cos(Math.acos(-xs) / 3))
    const share = away / (star * edge)
    const a = Math.max(2 - (1 - shallow) / Math.max(1 - 1.5 * shallow, 0.001), 0)
    const within = share * (a + (1 - a) * share)
    const surface = 1 / shallow
    const cap = surface * surface * surface
    const inside = within * surface
    rise = Math.sqrt(Math.max(surface - 1, 0)) - 0.5 * (Math.sqrt(Math.max(cap - inside * inside, 0)) - Math.sqrt(Math.max(cap - surface * surface, 0)))
  }
  // Past the edge the plane lies at no depth, as SHEET_GLSL's says; w = 2 rs rise, rs = edge / SHADOW_RADII
  return Math.max(top - rise, 0) * 2 / SHADOW_RADII
}

/**
 * u_sheetShape_scale, the space well's unit in the time well's: a throat radius of a well `wellWidth` times its hole's,
 * in depths of TIME_WELL hole radii. With Well Depth on the depth, the space well is the Flamm surface of a hole
 * `wellWidth` times larger, Well Depth times as deep, and the time well keeps its depth whatever Well Width
 */
export function spaceScale (wellWidth: number) {
  return (wellWidth > 0 ? wellWidth : 1) / TIME_WELL
}

// sheetDent() of SHEET_GLSL: a well's depth `away` from it, in its depth: `shape` of the way from slowed time's (a
// share of that at the shadow's edge) to curved space's, its throat radii `scale` of that depth (spaceScale) and its
// height at `rim` (in `away`'s unit) taken off; `spin` along the sheet's normal
export function sheetDent (away: number, edge: number, star: number, shape = 0, rim = 1, scale = spaceScale(1), spin = 0) {
  const slow = sheetSlow(away, edge, star, spin)
  return shape > 0 ? slow + (scale * sheetSpace(away, edge, star, rim, spin) - slow) * shape : slow
}

// The rings' radii, four to a vector of u_ringAt (grid_shaders.ts)
export const RING_VECTORS = Math.ceil(GRID_LINES_PER_SIDE / 4)
// Halvings of the search for a ring of a well drawn toward curved space or round a spin: 2^-30 of four sheets'
// edges, past what a float holds
const RING_HALVINGS = 30

// Sheet Rings' radii for the grid program; `version` bumps when they change; `key`: what they were laid for (layRings)
export interface RingTable {
  radii: Float32Array
  version: number
  key: Float64Array
}

export function createRingTable (): RingTable {
  return { radii: new Float32Array(4 * RING_VECTORS), version: 0, key: new Float64Array(5).fill(NaN) }
}

/**
 * Lays Sheet Rings' radii into `table`, in the main well's throat radii (`grid.throat`, the round throat's): ring k of
 * `count` is the contour where the well lies k / (count + 1) of its depth at the throat's rim. Closed form for slowed
 * time round a hole that does not spin; toward curved space or round a spin (Kerr's equator, sheet_kerr.ts) sheetDent
 * is halved between the rim and four times the sheet's edge. Laid here, not per vertex, and again only when the count,
 * Well Shape, the edge in throat radii, the space well's unit or the spin change. Returns whether it laid them
 */
export function layRings (table: RingTable, grid: GridSettings, count: number) {
  const rings = Math.min(Math.max(Math.floor(count), 0), GRID_LINES_PER_SIDE)
  const edge = grid.span / Math.max(grid.throat, 1e-6)
  const scale = spaceScale(grid.wellWidth)
  const key = table.key
  if (key[0] === rings && key[1] === grid.shape && key[2] === edge && key[3] === scale && key[4] === grid.spin) return false
  key[0] = rings
  key[1] = grid.shape
  key[2] = edge
  key[3] = scale
  key[4] = grid.spin
  const rim = grid.spin > 0 ? kerrSheetThroat(grid.spin) : 1
  const searched = grid.shape > 0 || grid.spin > 0
  const bottom = searched ? sheetDent(rim, 1, 0, grid.shape, edge, scale, grid.spin) : 0
  for (let ring = 1; ring <= rings; ring++) {
    const share = ring / (rings + 1)
    let radius: number
    if (searched) {
      const depth = share * bottom
      let low = rim
      let high = Math.max(edge, rim * 1.01) * 4
      for (let halving = 0; halving < RING_HALVINGS; halving++) {
        const middle = 0.5 * (low + high)
        if (sheetDent(middle, 1, 0, grid.shape, edge, scale, grid.spin) > depth) low = middle
        else high = middle
      }
      radius = 0.5 * (low + high)
    } else {
      // dent() inverted: a share of the depth is a slowing of time, 1 - sqrt(1 - rs / nearest), and light coming that
      // near is seen at b = nearest / sqrt(1 - rs / nearest)
      const kept = 1 - share / 2.3660254
      const sunk = 1 - kept * kept
      radius = 1 / (SHADOW_RADII * sunk * kept)
    }
    table.radii[ring - 1] = radius
  }
  table.version++
  return true
}

/**
 * sheetDepth() of SHEET_GLSL: the wells' depth of `grid` at (`alongX`, `alongY`) from the main hole, in the plane's
 * units, their waves left out
 */
export function sheetDepthAt (grid: GridSettings, alongX: number, alongY: number) {
  const scale = spaceScale(grid.wellWidth)
  let depth = grid.depth > 0 ? grid.depth * sheetDent(Math.hypot(alongX, alongY), grid.throat, grid.star, grid.shape, grid.span, scale, grid.spin) : 0
  if (grid.depth2 > 0) depth += grid.depth2 * sheetDent(Math.hypot(alongX - grid.well2X, alongY - grid.well2Y), grid.throat2, 0, grid.shape, grid.span, scale)
  return depth
}

/**
 * Where a point on the sheet as last placed is seen on the scene's frame, CSS pixels before the scene camera's zoom and
 * shake. `x`, `y`: main well radii from its middle, along the plane's first direction and against its second (right and
 * away from a camera at rest); sunk into the wells as the surface is, waves left out. Null with no sheet laid, or
 * nearer than the near plane.
 */
export function sheetPoint (grid: GridSettings, x: number, y: number): { x: number, y: number } | null {
  if (!(grid.throat > 0)) return null
  const alongX = x * grid.throat
  const alongY = -y * grid.throat
  return sheetSeenAt(grid, alongX, alongY, sheetDepthAt(grid, alongX, alongY))
}

/**
 * A point of the space round the main hole, seen through the sheet's camera. `x`, `y`, `z`: main hole radii from its
 * middle (Well Width divided out), x and y as sheetPoint's (right and away from a camera at rest, in the hole's
 * equator), z up off that plane, against the way the wells go down. It stands in the hole's own space whatever the
 * sheet's dent, so a body falling into the hole falls in three dimensions while the well is drawn flat, deep or not at
 * all.
 */
export function sheetAroundPoint (grid: GridSettings, x: number, y: number, z: number): { x: number, y: number } | null {
  if (!(grid.throat > 0)) return null
  const unit = grid.throat / (grid.wellWidth > 0 ? grid.wellWidth : 1)
  return sheetSeenAt(grid, x * unit, -y * unit, grid.holeDepth - z * unit)
}

/**
 * sheetAroundPoint with the point's distance from the sheet's camera, into `seen` (depth larger the farther): what a
 * solid in the space round the hole is sorted by. False with no sheet laid, or nearer than the near plane.
 */
export function sheetAroundSeen (grid: GridSettings, x: number, y: number, z: number, seen: { x: number, y: number, depth: number }): boolean {
  if (!(grid.throat > 0)) return false
  const unit = grid.throat / (grid.wellWidth > 0 ? grid.wellWidth : 1)
  return seenThrough(grid.pose, x * unit, -y * unit, grid.holeDepth - z * unit, seen)
}

/**
 * A point of the sheet's own space, seen as sheetPoint sees one of its surface: `x`, `y` along the plane's first and
 * second directions, main well radii from its middle, `depth` below the hole's own depth in those radii, the way the
 * wells go down (a line standing through the body, as Sheet Marks' spin axis does). Null with no sheet laid, or nearer
 * than the near plane.
 */
export function sheetSpacePoint (grid: GridSettings, x: number, y: number, depth: number): { x: number, y: number } | null {
  if (!(grid.throat > 0)) return null
  return sheetSeenAt(grid, x * grid.throat, y * grid.throat, grid.holeDepth + depth * grid.throat)
}

// sheetSeen and sheetScreen of SHEET_GLSL (mirror row sheetPose): a place of the sheet's space, in the plane's units,
// through `pose` into `seen` (depth: distance from the camera); false nearer than the near plane
function seenThrough (pose: ArrayLike<number>, alongX: number, alongY: number, depth: number, seen: { x: number, y: number, depth: number }): boolean {
  const seenZ = pose[2] * alongX + pose[6] * alongY + pose[10] * depth + pose[14]
  if (!(seenZ > pose[7])) return false
  seen.x = pose[11] + (pose[0] * alongX + pose[4] * alongY + pose[8] * depth + pose[12]) * pose[3] / seenZ
  seen.y = pose[15] + (pose[1] * alongX + pose[5] * alongY + pose[9] * depth + pose[13]) * pose[3] / seenZ
  seen.depth = seenZ
  return true
}

const seenAt = { x: 0, y: 0, depth: 0 }
function sheetSeenAt (grid: GridSettings, alongX: number, alongY: number, depth: number): { x: number, y: number } | null {
  return seenThrough(grid.pose, alongX, alongY, depth, seenAt) ? { x: seenAt.x, y: seenAt.y } : null
}

/**
 * Sets what of the sheet does not hang on its pose, after laySheet: the equator as Particles on Sheet measures a height
 * in it, and the lines, `cell` apart, reaching `spanSides` long screen sides from the hole, fading out over the share
 * `fade` of that.
 */
export function placeSheet (
  grid: GridSettings,
  equator: ArrayLike<number>,
  cell: number,
  width: number,
  height: number,
  spanSides: number,
  fade: number
) {
  const down = equator[8] < 0 ? -1 : 1
  grid.down = down
  for (let slot = 0; slot < 9; slot++) grid.equator[slot] = slot < 6 ? equator[slot] : equator[slot] * down
  grid.cell = cell
  grid.span = Math.min(spanSides * Math.max(width, height), GRID_LINES_PER_SIDE * cell)
  grid.fadeFrom = (1 - fade) * grid.span
}

function mix (a: number, b: number, share: number) {
  return a + (b - a) * share
}

// The sheet's waves as the scene hands them over (CompositeSettings): each one's reach, its strain's h D / 2 times a
// shadow radius (the depth at the distance D times D, Wave Lift aside), its source's size and its timing
export interface SheetWaveSource {
  gravityWaveAmplitude: number
  gravityWaveTime: number
  gravityWaveRadius: number
  gravityWaveSpeed: number
  gravityWaveHandover: number
  pairWave: number
  pairSource: number
  pairPitch: number
  pairFront: number
  pairFrontSoft: number
  // The ringing hole's terms along the sheet's two directions (ringForms in ring_modes.ts)
  ringSheet: Float32Array
  // The merger's wave from its table instead of the terms (merger_ring.ts): 1 while it is, and the seconds of
  // its first sample from the merger and of a sample
  mergerOn: number
  mergerStart: number
  mergerStep: number
}

/**
 * Sets the frame's waves from `waves`, lifted `waveLift` times as high: a ringing hole's, and the pair's spiral wave
 * while there is a second well. Once a frame, after the sheet is placed
 */
export function waveSheet (grid: GridSettings, waves: SheetWaveSource) {
  const wave = grid.wave
  wave.fill(0)
  if (waves.gravityWaveAmplitude > 0 && grid.waveLift > 0) {
    wave[0] = waves.gravityWaveAmplitude * grid.waveLift
    wave[1] = waves.gravityWaveTime
    wave[2] = waves.gravityWaveHandover
    // Floors of 1 against division by 0
    wave[4] = Math.max(waves.gravityWaveRadius, 1)
    wave[5] = Math.max(waves.gravityWaveSpeed, 1)
    // The merger table's sheet rows are sampled by the scene along the sheet's two directions
    wave.set(waves.ringSheet, SHEET_RING_AT)
    wave[SHEET_MERGER_AT] = waves.mergerStart
    wave[SHEET_MERGER_AT + 1] = waves.mergerStep
    wave[SHEET_MERGER_AT + 2] = waves.mergerOn
  }
  wave[11] = 1
  // The spiral's arms turn the way the pair's angle runs on the sheet, trailing the pair as in its own plane
  if (waves.pairWave > 0 && grid.throat2 > 0 && grid.waveLift > 0) {
    wave[8] = waves.pairWave * grid.waveLift
    wave[9] = grid.pairPhase
    wave[10] = grid.pairTurn * waves.pairPitch
    wave[11] = Math.max(waves.pairSource, 1)
    wave[12] = grid.pairX
    wave[13] = grid.pairY
    wave[16] = waves.pairFront
    wave[17] = Math.max(waves.gravityWaveSpeed, 1)
    wave[18] = Math.max(waves.pairFrontSoft, 0.001)
  }
}

/**
 * sheetWave() of SHEET_GLSL: the waves' lift of `grid` at (`alongX`, `alongY`) from the main hole, in the plane's
 * units, the merger's read from `table` (the one the renderer sends: MERGER_ROWS rows of MERGER_SAMPLES texels),
 * Catmull-Rom as mergerWave() reads it. For the laws, never a frame: it allocates the four samples each call
 */
export function sheetWaveAt (grid: GridSettings, alongX: number, alongY: number, table: ArrayLike<number>) {
  const wave = grid.wave
  let depth = 0
  if (wave[8] > 0) {
    const x = alongX - wave[12]
    const y = alongY - wave[13]
    const pairDist = Math.hypot(x, y)
    const away = Math.max(pairDist, wave[11])
    const turn = 2 * (wave[10] * away - wave[9])
    let height = wave[8] / away
    if (wave[16] >= 0) height *= smoothstep(-wave[18], wave[18], away / wave[17] - wave[16])
    depth += height * ((x * x - y * y) * Math.cos(turn) - 2 * x * y * Math.sin(turn)) / Math.max(pairDist * pairDist, 0.0001)
  }
  if (wave[0] > 0) {
    const r = Math.hypot(alongX, alongY)
    const away = Math.max(r, wave[4])
    const emitted = wave[1] - away / wave[5]
    const handover = wave[2]
    if (emitted > -handover) {
      const nx = alongX / Math.max(r, 0.0001)
      const ny = alongY / Math.max(r, 0.0001)
      let along = 0
      if (wave[SHEET_MERGER_AT + 2] > 0) {
        const at = (emitted - wave[SHEET_MERGER_AT]) / wave[SHEET_MERGER_AT + 1]
        if (at >= 1 && at <= MERGER_SAMPLES - 2) {
          const first = Math.floor(at)
          const rowFloats = MERGER_SAMPLES * 4
          const mergerFour = new Float64Array(44)
          for (let sample = 0; sample < 4; sample++) {
            for (let part = 0; part < 11; part++) {
              mergerFour[sample * 11 + part] = table[(MERGER_SHEET_ROW + (part >> 2)) * rowFloats + (first - 1 + sample) * 4 + (part & 3)]
            }
          }
          along = mergerSum(mergerFour, at - first, nx, ny)
        }
      } else {
        for (let term = 0; term < RING_TONES; term++) {
          const of = SHEET_RING_AT + term * RING_TERM_FLOATS
          along += ringTone(wave[of], wave[of + 1], wave[of + 2], wave[of + 3], wave[of + 4], wave[of + 5], wave[of + 6], wave[of + 7], nx, ny, emitted)
        }
      }
      if (handover > 0) along *= smoothstep(-handover, handover, emitted)
      depth += wave[0] / away * along
    }
  }
  return depth
}

// GLSL's smoothstep
function smoothstep (from: number, to: number, x: number) {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

// SHEET_GLSL's uniforms (SHEET_ROWS in sheet_glsl.ts), by name without u_, as a program holds them
type SheetRows = typeof SHEET_ROWS
type SheetRow = keyof SheetRows
type SheetUniforms<U> = Record<SheetRow, U>
type SheetSetter<U> = (uniform: U, x: number, y: number, z: number, w: number) => void

export const SHEET_UNIFORMS = Object.keys(SHEET_ROWS) as SheetRow[]

// One row through a program's setter. Component names are for tsc and the reader: held to the row's order, so a value
// in another component's place does not build; '' is read by nothing
function put<U, Row extends SheetRow> (
  set: SheetSetter<U>, u: SheetUniforms<U>, row: Row,
  _a: SheetRows[Row][0], x: number, _b: SheetRows[Row][1], y: number, _c: SheetRows[Row][2], z: number, _d: SheetRows[Row][3], w: number
) {
  set(u[row], x, y, z, w)
}

export function sendSheet<U> (set: SheetSetter<U>, u: SheetUniforms<U>, grid: GridSettings) {
  const pose = grid.pose
  put(set, u, 'sheetU', 'to.x', pose[0], 'to.y', pose[1], 'to.z', pose[2], 'focal', pose[3])
  put(set, u, 'sheetV', 'to.x', pose[4], 'to.y', pose[5], 'to.z', pose[6], 'near', pose[7])
  put(set, u, 'sheetN', 'to.x', pose[8], 'to.y', pose[9], 'to.z', pose[10], 'centreX', pose[11])
  put(set, u, 'sheetO', 'at.x', pose[12], 'at.y', pose[13], 'at.z', pose[14], 'centreY', pose[15])
  put(set, u, 'sheetWell', 'throat', grid.throat, 'depth', grid.depth, 'stands', grid.holeDepth, 'star', grid.star)
  put(set, u, 'sheetWell2', 'at.x', grid.well2X, 'at.y', grid.well2Y, 'radius', grid.throat2, 'depth', grid.depth2)
  const wave = grid.wave
  put(set, u, 'sheetWave', 'height', wave[0], 'since', wave[1], 'handover', wave[2], '', wave[3])
  put(set, u, 'sheetWaveSpread', 'edge', wave[4], 'speed', wave[5], '', wave[6], '', wave[7])
  for (let term = 0; term < RING_TONES; term++) {
    const at = SHEET_RING_AT + term * RING_TERM_FLOATS
    const [ring, form] = SHEET_RING_ROWS[term]
    put(set, u, ring, 'pitch', wave[at], 'fade', wave[at + 1], 'xx.x', wave[at + 2], 'xx.y', wave[at + 3])
    put(set, u, form, 'xy.x', wave[at + 4], 'xy.y', wave[at + 5], 'yy.x', wave[at + 6], 'yy.y', wave[at + 7])
  }
  put(set, u, 'sheetMerger', 'start', wave[SHEET_MERGER_AT], 'step', wave[SHEET_MERGER_AT + 1], 'on', wave[SHEET_MERGER_AT + 2], '', 0)
  put(set, u, 'sheetPairWave', 'height', wave[8], 'angle', wave[9], 'pitch', wave[10], 'edge', wave[11])
  put(set, u, 'sheetPairAt', 'at.x', wave[12], 'at.y', wave[13], '', wave[14], '', wave[15])
  put(set, u, 'sheetPairFront', 'since', wave[16], 'speed', wave[17], 'soft', wave[18], '', wave[19])
  put(set, u, 'sheetShape', 'space', grid.shape, 'rim', grid.span, 'scale', spaceScale(grid.wellWidth), 'spin', grid.spin)
}

// What advance's stage laySheetAndPast (scene.ts) lays before the step and hands the stages after it
export interface SheetLaid {
  grid: GridSettings
  wellWidth: number
  wellStar: number
  marked: boolean
}
// What laySheetBeforeStep reads of a frame's clocks (scene.ts's Clocks)
export interface SheetClocks {
  viewportWidth: number
  viewportHeight: number
  shortSide: number
  state: SimulationSettings
}
// What laySheetBeforeStep reads of where the holes flew and what stands in the main one's stead (scene.ts's Flown)
export interface SheetFlown {
  horizon: number
  planetAt: number
  worldAt: number
  starSeen: number
  massShare: number
  kickedX: number
  kickedY: number
  kickedZ: number
  companionRadius: number
}

// How wholly the picture is a diagram, the sheet's or the lattice's, of where the holes stand as they pull (layHolesSeen of
// camera_pose.ts): by the brightest thing drawn on it, whole from a tenth of its brightness
export const sheetDrawn = (state: SimulationSettings) => Math.min(10 * Math.max(
  state.gridSheet, state.gridLattice, state.gridRide, state.gridFrontPhotons, state.gridBeams, state.lightPath, state.lightPathStraight,
  state.spinAxisLine, state.dragRings, 0
), 1)

// Lays the sheet before the particles are stepped and tells the step the share of the field that rides it; `nearDepth`
// is the nearest the camera anything of a hole is drawn. Allocates nothing
export function laySheetBeforeStep (
  frame: { grid: GridSettings }, settings: StepSettings, hole: { x: number, y: number }, pair: { phase: number },
  pose: Float64Array, equator: Float64Array, pairPlane: Float64Array, turned: Float64Array, clocks: SheetClocks,
  flown: SheetFlown, camera: { pivot: number }, sights: { holeScale: number }, nearDepth: number,
  record: SheetLaid
) {
  const { viewportWidth, viewportHeight, shortSide, state } = clocks
  const { horizon, planetAt, worldAt, starSeen, massShare, kickedX, kickedY, kickedZ, companionRadius } = flown
  const { pivot } = camera
  const { holeScale } = sights
  // Before the step, since Particles on Sheet draws the particles on the sheet
  const grid = frame.grid
  const onSheet = state.gridRide > 0 && horizon > 0
  // A planet lighter than the hole dents the sheet as a hole of its mass would, in slowed time and curved space alike:
  // Well Width times its mass share, the well's depth at its own throat kept. Floored above 0, where the sheet lies
  // flat
  const wellWidth = massWell(state.gridWellWidth, massShare)
  // The main well's bottom, in throat radii: a world's rim, which has no throat under it, or a star's, as many throats out at any
  // Well Width as at 1, so a wide well is the textbook's bowl with the star on its bottom
  const world = Math.max(planetAt, worldAt)
  const wellStar = world > 0 ? Math.max(world / wellWidth, 1) : starSeen
  // The flash's photons and Sheet Marks ride the sheet too, drawn or not
  const marked = state.lightPath > 0 || state.lightPathStraight > 0 || state.spinAxisLine > 0 || state.dragRings > 0 || marksFieldShown(state)
  if (state.gridSheet > 0 || onSheet || state.gridFrontPhotons > 0 || state.gridBeams > 0 || marked) {
    const worldPerPixel = pivot / settings.focal
    // wellRim: the sheet's edge in throat radii, where the well of curved space is cut
    grid.shape = state.gridWellShape
    grid.wellWidth = wellWidth
    const wellRim = state.gridSpan * Math.max(viewportWidth, viewportHeight) / Math.max(horizon * holeScale * wellWidth, 0.000001)
    // Wave Turn: the second hole along its orbit laid flat onto the equator
    const orbitShare = companionRadius > 0 ? state.gridWaveOrbit : 0
    let orbitX = 0
    let orbitY = 0
    if (orbitShare > 0) {
      orbitOnSheet(pairPlane, pair.phase, equator[6], equator[7], equator[8], turned)
      orbitX = turned[0] * equator[0] + turned[1] * equator[1] + turned[2] * equator[2]
      orbitY = turned[0] * equator[3] + turned[1] * equator[4] + turned[2] * equator[5]
    }
    // Well Width draws the main well as a hole that many times larger would dent it, so Well Depth x TIME_WELL is
    // divided by it: the time well stays that many of the hole's own radii deep whatever Well Width is, and the space
    // well is that larger hole's Flamm surface (spaceScale). sheetSpin: the spin along the sheet's normal, whose Kerr
    // equator the well is and which matter on the sheet moves by (sheetSpin in step_sheet.ts)
    const sheetSpin = settings.spinRight * equator[6] - settings.spinUp * equator[7] - settings.spinToward * equator[8]
    laySheet(
      grid, pose, pivot, settings.focal, settings.vanishX, settings.vanishY, worldPerPixel, nearDepth, equator,
      settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ, horizon * wellWidth, state.gridDepth * TIME_WELL / wellWidth,
      settings.companionWorldX, settings.companionWorldY, settings.companionWorldZ, companionRadius,
      (hole.x - settings.vanishX + kickedX) * worldPerPixel, (hole.y - settings.vanishY + kickedY) * worldPerPixel,
      pivot + kickedZ * worldPerPixel, pairPlane[6], pairPlane[7], pairPlane[8], orbitX, orbitY, orbitShare, state.gridLift, state.gridWell2Bottom, wellStar, sheetSpin, wellRim
    )
    placeSheet(grid, equator, state.gridCell / 100 * shortSide, viewportWidth, viewportHeight, state.gridSpan, state.gridFade)
    grid.waveLift = state.gridWaveLift
  }
  // Particles on Sheet: that share of the field lives on the sheet (stepSheet in step_sheet.ts), and the flows within
  // Ride Depth of the equator are laid on it, as it lies now: seen through the sheet of the frame before, as a stroke
  // of the field is, every slow particle would draw as a long line while the camera moves
  settings.ride = onSheet ? state.gridRide : 0
  settings.rideDepth = state.gridRideDepth * horizon
  settings.rideLensed = state.gridLensed
  settings.rideBody = Math.max(starSeen, planetAt, 1)
  grid.rideSoft = state.gridRideSoft
  grid.rideFar = state.gridRideFar
  grid.rideWave = state.gridRideWave
  grid.rideCut = state.gridRideCut
  record.grid = grid
  record.wellWidth = wellWidth
  record.wellStar = wellStar
  record.marked = marked
}

// What the composite is handed of the lensed grid (CompositeSettings of particle_renderer.ts holds it)
export interface GridSkyLaid {
  gridPull: number
  gridColor: SceneColor
  gridCell: number
  gridSide: number
}

/**
 * Lays the lensed grid on the composite: `massShare` the share of the hole's mass the pull grows with,
 * `shortSide` CSS pixels.
 */
export function layGridSky (composite: GridSkyLaid, state: SimulationSettings, massShare: number, shortSide: number) {
  const gridCell = state.gridCell / 100 * shortSide
  // Grid Zoom shrinks the lensed grid by powers of ten; with decades on, only its fraction, which they draw seamlessly,
  // so the cell never grows back on a track's way between two keys
  const gridZoom = state.gridSkyDecades > 0 ? state.gridSkyZoom - Math.floor(state.gridSkyZoom) : state.gridSkyZoom
  composite.gridPull = state.gridSkyPull * massShare
  readSceneColor(composite.gridColor, state.gridColor)
  composite.gridCell = gridCell * Math.pow(10, -gridZoom)
  composite.gridSide = shortSide
}

/**
 * Lays what the sheet's drawing reads of its lines, its light and Light Front's band, while the sheet is drawn:
 * `planetAt` the rim of a world in the hole's stead in hole radii (0: none), `wellWidth` the well's, `flashX`, `flashY` the flash's place
 * from the main hole in the plane's units.
 */
export function laySheetLines (
  grid: GridSettings, state: SimulationSettings, planetAt: number, wellWidth: number, flashX: number, flashY: number
) {
  if (state.gridSheet > 0) {
    grid.lineWidth = state.gridLine
    grid.lineScale = state.gridLineNear
    grid.clearFrom = state.gridClearing
    grid.clearTo = state.gridClearingEdge
    grid.rings = state.gridRings
    grid.spokes = state.gridSpokes
    grid.ringSpacing = state.gridRingSpacing
    grid.lensed = state.gridLensed
    grid.throatGlow = state.gridThroatGlow
    grid.body = planetAt > 0 ? Math.max(planetAt / wellWidth, 1) : 0
    grid.throatCurve = state.gridThroatCurve
    grid.light = state.gridLight
    grid.lightReach = state.gridLightReach
    readSceneColor(grid.lightColor, state.gridLightColor)
    grid.front = state.gridFront
    if (state.gridFront > 0) {
      grid.frontX = flashX
      grid.frontY = flashY
      grid.frontRun = state.gridFrontRun
      const width = state.gridFrontWidth
      const lead = state.gridFrontLead
      grid.frontLead = width * lead
      grid.frontTail = width * (1 - lead)
      grid.frontGhost = state.gridFrontGhost
      grid.frontPulses = Math.round(state.gridFrontPulses)
      grid.frontPulseGap = state.gridFrontPulseGap
      readSceneColor(grid.frontColor, state.gridFrontColor)
      readSceneColor(grid.frontGhostColor, state.gridFrontGhostColor)
    }
  }
}

/**
 * waveSheet while anything draws or rides the sheet: its lines, the field riding its wave (`ride`: the step's Ride),
 * the photons, the beams, the field's ring (`ringShown`: its brightness) or Sheet Marks (`marked`).
 */
export function waveRidden (
  grid: GridSettings, waves: SheetWaveSource, state: SimulationSettings, ride: number, ringShown: number, marked: boolean
) {
  if (state.gridSheet > 0 || (ride > 0 && state.gridRideWave > 0) || state.gridFrontPhotons > 0 || state.gridBeams > 0 || ringShown > 0 || marked) waveSheet(grid, waves)
}
