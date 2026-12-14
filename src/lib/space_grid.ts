// The space sheet: a square grid drawn as a surface of the scene, dented where the black hole sits. The
// sheet is a piece of the main hole's equator (the plane matter and the flows follow), lifted so that the
// bottom of the hole's well is the hole, as a textbook draws it: a point of it is the hole's place, plus its
// two coordinates in that plane, plus its depth in the well less the depth at the bottom, along the way the
// plane faces, away from a camera that looks down the flight. Inside the throat, below the horizon, nothing
// of it is drawn. The dent is drawn in the picture's own measure: a point of the sheet stands where light
// passing the hole at that distance is seen, and lies as deep as time is slowed at the nearest that light
// comes to the hole. Far away that is the Newtonian well. At the
// shadow's edge the light skims the photon sphere, where a clock runs at 58% of its rate, and the sheet
// stands vertical, because light seen any closer never came back (dent() in sheet_glsl.ts). Well Shape
// draws it a share of the way toward the curving of space instead, Flamm's paraboloid in the same measure,
// which has no bottom far away and is cut at the sheet's edge (sheetSpace()).
// The sheet is seen through a pose of the scene's camera, as a particle is: in 3D the camera's own, so it
// moves, turns and comes near with everything else; with 3D off the camera at rest, turned about the hole by
// Sheet Tilt (tiltedPose), so the hole stays where it is seen and the sheet is seen at a slant under it.
// SHEET_GLSL in sheet_glsl.ts places and sees the surface; the grid program, the field's step and the flows
// all read it from the numbers laid out here.
// The lines are a static buffer of segments the grid vertex shader places, so the sheet costs the main
// thread a few numbers per frame and nothing while it is off.
import { cameraTurn, turnOnto } from './camera_pose'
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

// The well of slowed time's depth at the shadow's edge at Well Depth 1, in the hole's radii. Nature gives
// that well no length: it is how far clocks are slowed, a share with no unit, so its depth is the scene's,
// the look it has had since the sheet was made. The well of curved space has nature's own, Flamm's
// paraboloid, and Well Depth 1 draws it so (sheetSpace)
export const TIME_WELL = 2.5

// Lines on each side of the black hole, in both directions, and the pieces each line is drawn in
export const GRID_LINES_PER_SIDE = 112
export const GRID_SEGMENTS = 192
export const GRID_INSTANCE_FLOATS = 4
export const GRID_INSTANCE_COUNT = 2 * (2 * GRID_LINES_PER_SIDE + 1) * GRID_SEGMENTS

// Slots of a pose: where its camera sends the plane's first direction, its focal length; the second
// direction, its near plane; the way the well goes down, the x of the picture's centre; the plane's place
// over the main hole, whose well's bottom is the hole, the y of the picture's centre. Directions and places
// are in the camera's space (right, down, ahead), in units of the plane
export const SHEET_POSE_SLOTS = 16
// The sheet's waves: five slots of four numbers, then the ringing hole's terms, then the merger's table's first
// sample and step and whether it is read (GridSettings.wave)
const SHEET_RING_AT = 20
const SHEET_MERGER_AT = SHEET_RING_AT + RING_TONES * RING_TERM_FLOATS
const SHEET_WAVE_FLOATS = SHEET_MERGER_AT + 4

// Lengths on the plane are its units: CSS pixels seen straight on at the black hole's distance
export interface GridSettings {
  // Brightness of the lines; 0 draws nothing
  brightness: number
  cell: number
  // How far from the black hole the lines reach, and the distance from it they begin to fade out at
  span: number
  fadeFrom: number
  // Width of a line where the camera looks, and the most it widens near the camera
  lineWidth: number
  lineScale: number
  // The radii of a black hole's shadow inside which the lines are gone and beyond which they are whole
  clearFrom: number
  clearTo: number
  // How many times the stretch a gravitational wave gives the sky lifts the sheet
  waveLift: number
  // Rings drawn around the black hole in place of the square cells, at equal steps of the well's depth
  // (0 keeps the cells), and the spokes across them; the share of the way the rings are moved from equal
  // steps of depth to equal steps of radius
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
  // The sheet's waves for SHEET_GLSL, five slots of four, the ringing hole's terms and the merger's table's
  // times (sendSheet): the ringing hole's wave, how it spreads, the pair's spiral wave, the pair's centre, the
  // merger's front, then the terms, then the table's first sample, its step and whether it is read. Heights
  // are already lifted by waveLift; a height of 0 is no wave
  wave: Float32Array
  // Particles on Sheet: the share of the slab the ride fades over, the slab's half thickness on the side the
  // well goes down as a multiple of the near side's, the share of the waves the riders go with, and the most
  // of a ridden stroke nearer than the near plane that is cut there rather than dropped
  rideSoft: number
  rideFar: number
  rideWave: number
  rideCut: number
  // The pose the surface is seen through (SHEET_POSE_SLOTS)
  pose: Float32Array
  // The main hole's well, at the middle of the plane: the radius it ends at round a hole of its mass that does
  // not spin, the unit its measure is in (round a spin it ends at kerrSheetThroat of it, sheet_kerr.ts), and
  // its depth there; the depth the hole itself stands at, the share of it the sheet is lifted by (1: the
  // well's bottom)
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
  // Well Width: how many of the main hole's own radii one radius of its well is, so a place in the space round
  // the hole is measured in the hole's radii, not the well's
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
 * The pose the sheet is seen through with 3D off, into `out` (POSE_SLOTS of camera_pose.ts): the camera at
 * rest, which circles the point at `pivot` on the line of flight with no turn, turned about the main hole at
 * `holeX`..`holeZ` (scene units) by `tiltDegrees`. The hole stays where the camera at rest sees it, and the
 * sheet is seen at that slant: 0 looks straight down the well, which is the camera at rest itself; higher
 * sees it more from the side, its far side rising up the picture.
 */
export function tiltedPose (tiltDegrees: number, pivot: number, holeX: number, holeY: number, holeZ: number, out: Float64Array) {
  // The camera's elevation the other way round: the plane's second direction comes down the picture and
  // toward the camera, and the well goes down the picture and away
  cameraTurn(0, -tiltDegrees * Math.PI / 180, out)
  // A point p is seen at q = A (p - c) + b, c the pivot. The camera at rest sees the hole at q = h, and so
  // does this one: b = h + A (c - h)
  const toX = -holeX
  const toY = -holeY
  const toZ = pivot - holeZ
  out[9] = holeX + out[0] * toX + out[1] * toY + out[2] * toZ
  out[10] = holeY + out[3] * toX + out[4] * toY + out[5] * toZ
  out[11] = holeZ + out[6] * toX + out[7] * toY + out[8] * toZ
}

/**
 * Lays the sheet out in the scene, into `grid`, seen through `pose` (camera_pose.ts, about the point at
 * `pivot` on the line of flight; its focal length `focal` and the vanishing point, CSS pixels): the camera's
 * own, or with 3D off the camera at rest tilted by Sheet Tilt (tiltedPose). Places are in scene units,
 * `worldPerPixel` of them in a CSS pixel at the pivot's distance, and nothing nearer the camera than `nearest`
 * of them is drawn; `equator` is the plane's two directions and the way it faces, row by row. The main hole
 * stands at `holeX`..`holeZ` with its shadow `horizon` pixels at the pivot, its well `depthInRadii` of its
 * radii deep; a second one (radius above 0) at `companionX`..`companionZ`, the two turning round
 * `pairX`..`pairZ` in a plane facing `facingX`..`facingZ`, the way about which a pair turning the way that
 * plane's angles run turns. The pair's spiral wave turns with the line between the two wells, or `orbitShare`
 * of the way toward the orbit itself laid flat onto the plane (`orbitX`, `orbitY`, orbitOnSheet). The plane is
 * lifted toward a camera looking down the flight by `lift` of the main well's depth, and the second well is
 * deep enough to reach its hole
 * `bottom` of the way from its own depth (0); `star` is a star's surface in the main well's stead, and `spin`
 * the main hole's spin along the plane's normal, whose equator the main well is (a star's well keeps none).
 * The wells are drawn `grid.shape` of the way from slowed time to curved space, the well of space cut at the
 * sheet's edge, `rim` of the main well's throat radii from the main hole.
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
  // The well goes down along the way the plane faces, on the side away from a camera that looks down the flight
  const down = equator[8] < 0 ? -1 : 1
  const out = grid.pose
  for (let row = 0; row < 3; row++) {
    const a = pose[row * 3]
    const b = pose[row * 3 + 1]
    const c = pose[row * 3 + 2]
    out[row] = a * equator[0] + b * equator[1] + c * equator[2]
    out[4 + row] = a * equator[3] + b * equator[4] + c * equator[5]
    out[8 + row] = (a * equator[6] + b * equator[7] + c * equator[8]) * down
    // The hole's place in the camera's space, in the plane's units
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
  // The well's bottom stands at the hole: the plane is lifted along the way it faces by the depth there, so
  // its flat part lies that much nearer a camera looking down the flight; by a share of it, the hole stands
  // that share of the way down the well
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
    // Its own depth, or as deep as its bottom must go to reach the hole: from the lifted plane, less what the
    // main well has dented there, down to the hole's height off the equator the way the well goes
    const height = onPlane(equator, 6, companionX - holeX, companionY - holeY, companionZ - holeZ) * down * scale
    const reached = Math.max(height + grid.holeDepth - grid.depth * sheetDent(Math.hypot(grid.well2X, grid.well2Y), horizon, star, shapeShare, rim * horizon, spaceUnit, grid.spin), 0)
    grid.depth2 = mix(depthInRadii * companionRadius, reached, bottom)
    grid.pairX = onPlane(equator, 0, pairX - holeX, pairY - holeY, pairZ - holeZ) * scale
    grid.pairY = onPlane(equator, 3, pairX - holeX, pairY - holeY, pairZ - holeZ) * scale
  }
  // The pair's angle on the plane runs the way it turns in its own where the two face the same side, else the
  // other way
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
 * The direction the second hole stands in along its orbit, laid flat onto a plane facing `normalX`..
 * `normalZ`: the orbit's plane turned onto it by the shortest turn, so that it turns there at the pair's own
 * even pace, where its shadow on the plane sweeps round unevenly. `plane` is the pair's plane (two
 * directions, then the way it faces), `phase` the pair's angle; `out` takes the direction in the scene.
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

// A direction of the scene along one of the equator's rows (0: its first direction, 3: its second, 6: the
// way it faces)
function onPlane (equator: ArrayLike<number>, row: number, x: number, y: number, z: number) {
  return x * equator[row] + y * equator[row + 1] + z * equator[row + 2]
}

// dent() of DENT_GLSL (sheet_glsl.ts): how deep the sheet lies this far from a hole whose shadow has the
// radius `edge`, as a share of its depth at the shadow's edge
export function dent (away: number, edge: number) {
  if (!(edge > 0)) return 0
  const x = Math.min(edge / Math.max(away, edge), 1)
  return (1 - Math.sqrt(Math.max(1 - x / (3 * Math.cos(Math.acos(-x) / 3)), 0))) * 2.3660254
}

// sheetSlow() of SHEET_GLSL: dent() for the well of a star whose surface is seen `star` throat radii from
// its middle (0: a hole), which closes in a round bottom within the surface, and for a hole spinning at `spin`
// along the sheet's normal Kerr's equator's (sheet_kerr.ts)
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

// sheetSpace() of SHEET_GLSL: the well of curved space, Flamm's paraboloid as deep as nature has it, in
// throat radii (`edge`, the shadow's edge), its height at the sheet's edge `rim` (the unit of `away` and
// `edge`) taken off; round a hole spinning at `spin` along the sheet's normal Kerr's equator (sheet_kerr.ts)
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
 * The well of curved space's unit in the well of time's (u_sheetShape_scale): a throat radius of a well drawn
 * `wellWidth` times as wide as its hole's is this many of its depth, Well Depth times TIME_WELL of the hole's
 * own radii. So the well of space is the Flamm surface of a hole that many times larger, Well Depth times as
 * deep, and the well of time keeps its depth whatever Well Width is
 */
export function spaceScale (wellWidth: number) {
  return (wellWidth > 0 ? wellWidth : 1) / TIME_WELL
}

// sheetDent() of SHEET_GLSL: how deep a well lies `away` from it, in its depth: the well of time as a share
// of its depth at the shadow's edge, `shape` of the way toward the well of curved space, whose throat radii
// are `scale` of that depth (spaceScale), its height at `rim` taken off (in the unit of `away` and `edge`),
// round a hole spinning at `spin` along the sheet's normal
export function sheetDent (away: number, edge: number, star: number, shape = 0, rim = 1, scale = spaceScale(1), spin = 0) {
  const slow = sheetSlow(away, edge, star, spin)
  return shape > 0 ? slow + (scale * sheetSpace(away, edge, star, rim, spin) - slow) * shape : slow
}

// The rings' radii, four to a vector of u_ringAt (grid_shaders.ts)
export const RING_VECTORS = Math.ceil(GRID_LINES_PER_SIDE / 4)
// Halvings of the search for a ring of a well drawn toward curved space or round a spin: 2^-30 of four sheets'
// edges, past what a float holds
const RING_HALVINGS = 30

// Sheet Rings' radii as the grid program reads them, the version that says they changed, and what they were
// laid for (layRings)
export interface RingTable {
  radii: Float32Array
  version: number
  key: Float64Array
}

export function createRingTable (): RingTable {
  return { radii: new Float32Array(4 * RING_VECTORS), version: 0, key: new Float64Array(5).fill(NaN) }
}

/**
 * Lays Sheet Rings' radii into `table`, in the main well's throat radii (`grid.throat`, the round throat's):
 * ring k of `count` stands where the well lies k / (count + 1) of its depth at the throat's rim, its contour.
 * The well of slowed time round a hole that does not spin has it in closed form; toward curved space, or round a
 * spin (Kerr's equator, sheet_kerr.ts), it is found by halving sheetDent between the rim and four times the
 * sheet's edge. A ring is the same for every vertex of it, so it is laid here, once, and again only when the
 * count, Well Shape, the sheet's edge in throat radii, the well of space's unit or the spin changed. Returns
 * whether it laid them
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
      // dent() turned inside out: a share of the depth is a slowing of time, 1 - sqrt(1 - rs / nearest), and
      // light that comes that near is seen at b = nearest / sqrt(1 - rs / nearest)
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
 * sheetDepth() of SHEET_GLSL: how deep the wells of `grid` lie at a place of its plane, `alongX`, `alongY`
 * from the main hole in the plane's units, their waves left out
 */
export function sheetDepthAt (grid: GridSettings, alongX: number, alongY: number) {
  const scale = spaceScale(grid.wellWidth)
  let depth = grid.depth > 0 ? grid.depth * sheetDent(Math.hypot(alongX, alongY), grid.throat, grid.star, grid.shape, grid.span, scale, grid.spin) : 0
  if (grid.depth2 > 0) depth += grid.depth2 * sheetDent(Math.hypot(alongX - grid.well2X, alongY - grid.well2Y), grid.throat2, 0, grid.shape, grid.span, scale)
  return depth
}

/**
 * Where a point lying on the sheet as it was last placed is seen on the scene's frame, in CSS pixels before
 * the scene camera's zoom and shake: `x`, `y` in the main well's radii from its middle, along the plane's
 * first direction and against its second (to the right and away from a camera at rest), sunk into the wells
 * as the surface is; their waves are left out. Null while no sheet is laid, and for a point nearer than its
 * near plane.
 */
export function sheetPoint (grid: GridSettings, x: number, y: number): { x: number, y: number } | null {
  if (!(grid.throat > 0)) return null
  const alongX = x * grid.throat
  const alongY = -y * grid.throat
  return sheetSeenAt(grid, alongX, alongY, sheetDepthAt(grid, alongX, alongY))
}

/**
 * Where a point of the space round the main hole is seen, through the camera the sheet is seen by: `x`, `y`,
 * `z` in the main hole's radii from its middle (Well Width divided out), x and y as sheetPoint's (to the right and away from
 * a camera at rest, in the hole's equator) and z up off that plane, against the way the wells go down. It
 * stands in the hole's own space whatever the sheet's dent, so a body falling into the hole falls in three
 * dimensions while the well is drawn flat, deep or not at all.
 */
export function sheetAroundPoint (grid: GridSettings, x: number, y: number, z: number): { x: number, y: number } | null {
  if (!(grid.throat > 0)) return null
  const unit = grid.throat / (grid.wellWidth > 0 ? grid.wellWidth : 1)
  return sheetSeenAt(grid, x * unit, -y * unit, grid.holeDepth - z * unit)
}

/**
 * sheetAroundPoint with the point's distance from the sheet's camera, into `seen` (x, y as there, depth the
 * larger the farther): what a solid in the space round the hole is sorted by. False while no sheet is laid or
 * the point is behind the camera.
 */
export function sheetAroundSeen (grid: GridSettings, x: number, y: number, z: number, seen: { x: number, y: number, depth: number }): boolean {
  if (!(grid.throat > 0)) return false
  const unit = grid.throat / (grid.wellWidth > 0 ? grid.wellWidth : 1)
  return seenThrough(grid.pose, x * unit, -y * unit, grid.holeDepth - z * unit, seen)
}

/**
 * Where a point of the sheet's own space is seen, as sheetPoint sees one of its surface: `x` along the plane's
 * first direction and `y` along its second, both in the main well's radii from its middle, `depth` below the
 * hole's own depth in those radii along the way the wells go down (a line standing through the body, as Sheet
 * Marks' spin axis does). Null while no sheet is laid, and for a point nearer than its near plane.
 */
export function sheetSpacePoint (grid: GridSettings, x: number, y: number, depth: number): { x: number, y: number } | null {
  if (!(grid.throat > 0)) return null
  return sheetSeenAt(grid, x * grid.throat, y * grid.throat, grid.holeDepth + depth * grid.throat)
}

// A place of the sheet's space, in the plane's units, seen through `pose` into `seen` (its distance from the
// camera as depth); false for a place nearer than the near plane. sheetSeen and sheetScreen of SHEET_GLSL, held to
// it by the mirror row sheetPose
function seenThrough (pose: ArrayLike<number>, alongX: number, alongY: number, depth: number, seen: { x: number, y: number, depth: number }): boolean {
  const seenZ = pose[2] * alongX + pose[6] * alongY + pose[10] * depth + pose[14]
  if (!(seenZ > pose[7])) return false
  seen.x = pose[11] + (pose[0] * alongX + pose[4] * alongY + pose[8] * depth + pose[12]) * pose[3] / seenZ
  seen.y = pose[15] + (pose[1] * alongX + pose[5] * alongY + pose[9] * depth + pose[13]) * pose[3] / seenZ
  seen.depth = seenZ
  return true
}

// A place of the sheet's space, in the plane's units, seen through its pose
const seenAt = { x: 0, y: 0, depth: 0 }
function sheetSeenAt (grid: GridSettings, alongX: number, alongY: number, depth: number): { x: number, y: number } | null {
  return seenThrough(grid.pose, alongX, alongY, depth, seenAt) ? { x: seenAt.x, y: seenAt.y } : null
}

/**
 * Sets what of the sheet does not hang on its pose, once it is laid (laySheet): the equator as Particles on
 * Sheet measures a height in it, and the lines, `cell` apart, reaching `spanSides` long screen sides from the
 * hole, fading out over the share `fade` of that.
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
  // Particles on Sheet measures a height the way the well goes down
  const down = equator[8] < 0 ? -1 : 1
  grid.down = down
  for (let slot = 0; slot < 9; slot++) grid.equator[slot] = slot < 6 ? equator[slot] : equator[slot] * down
  grid.cell = cell
  grid.span = Math.min(spanSides * Math.max(width, height), GRID_LINES_PER_SIDE * cell)
  grid.fadeFrom = (1 - fade) * grid.span
}

// Between two numbers, by a share
function mix (a: number, b: number, share: number) {
  return a + (b - a) * share
}

// The waves the sheet draws, as the scene hands them over (CompositeSettings): each one's reach is its strain's
// h D / 2 times a shadow radius (the depth at the distance D times D, Wave Lift aside), its source's size and
// its timing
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
 * Sets the sheet's waves for this frame from `waves`, each lifted `waveLift` times as high: the wave of a
 * ringing hole, and the pair's spiral wave while there is a second well. Once a frame, after the sheet is
 * placed; the grid program, the field's step and the flows all read them (SHEET_GLSL)
 */
export function waveSheet (grid: GridSettings, waves: SheetWaveSource) {
  const wave = grid.wave
  wave.fill(0)
  if (waves.gravityWaveAmplitude > 0 && grid.waveLift > 0) {
    wave[0] = waves.gravityWaveAmplitude * grid.waveLift
    wave[1] = waves.gravityWaveTime
    wave[2] = waves.gravityWaveHandover
    // The source's size: a floor of a pixel against a division by nothing
    wave[4] = Math.max(waves.gravityWaveRadius, 1)
    wave[5] = Math.max(waves.gravityWaveSpeed, 1)
    // The ringing hole's terms, worked out along the sheet's two directions, or the merger's table, whose
    // rows of the sheet the scene samples along them
    wave.set(waves.ringSheet, SHEET_RING_AT)
    wave[SHEET_MERGER_AT] = waves.mergerStart
    wave[SHEET_MERGER_AT + 1] = waves.mergerStep
    wave[SHEET_MERGER_AT + 2] = waves.mergerOn
  }
  wave[11] = 1
  // The pair's spiral trails the pair on the sheet as it does in its own plane: its arms turn the way the
  // pair's angle runs on the sheet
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
 * sheetWave() of SHEET_GLSL: how far the waves of `grid` lift the sheet at a place of its plane, `alongX`,
 * `alongY` from the main hole in the plane's units, the merger's wave read from `table` (the table the
 * renderer sends, MERGER_ROWS rows of MERGER_SAMPLES texels). The laws read it, never a frame: it makes the
 * four samples of the merger's table it reads, Catmull-Rom's, as mergerWave() reads them, each call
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

// The uniforms SHEET_GLSL reads, the rows of its table (SHEET_ROWS in sheet_glsl.ts), by their names without
// u_, as a program holds them
type SheetRows = typeof SHEET_ROWS
type SheetRow = keyof SheetRows
type SheetUniforms<U> = Record<SheetRow, U>
type SheetSetter<U> = (uniform: U, x: number, y: number, z: number, w: number) => void

// The names of those uniforms, for a program to look them up
export const SHEET_UNIFORMS = Object.keys(SHEET_ROWS) as SheetRow[]

// One row through a program's setter: each value after the name of its component. The names are for tsc and
// the reader alone, held to the row's order, so a value in another component's place does not build; ''
// is a component nothing reads
function put<U, Row extends SheetRow> (
  set: SheetSetter<U>, u: SheetUniforms<U>, row: Row,
  _a: SheetRows[Row][0], x: number, _b: SheetRows[Row][1], y: number, _c: SheetRows[Row][2], z: number, _d: SheetRows[Row][3], w: number
) {
  set(u[row], x, y, z, w)
}

// Hands the surface, its pose and its waves to a program that reads SHEET_GLSL, through that program's setter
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

// The sheet as it is laid before the step (advance's stage laySheetAndPast in scene.ts): the record it hands the
// stages after it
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
  massShare: number
  kickedX: number
  kickedY: number
  kickedZ: number
  companionRadius: number
}

// The sheet laid before the particles are stepped, and the share of the field that rides it, told the step;
// `nearDepth` is the nearest the camera anything of a hole is drawn. Allocates nothing
export function laySheetBeforeStep (
  frame: { grid: GridSettings }, settings: StepSettings, hole: { x: number, y: number }, pair: { phase: number },
  sheetPose: Float64Array, equator: Float64Array, pairPlane: Float64Array, turned: Float64Array, clocks: SheetClocks,
  flown: SheetFlown, camera: { pivot: number, sheetSeen: Float64Array }, sights: { holeScale: number }, nearDepth: number,
  record: SheetLaid
) {
  const { viewportWidth, viewportHeight, shortSide, state } = clocks
  const { horizon, planetAt, massShare, kickedX, kickedY, kickedZ, companionRadius } = flown
  const { pivot, sheetSeen } = camera
  const { holeScale } = sights
  // The space sheet is a piece of the main hole's equator. It is laid out here, before the particles are
  // stepped, because Particles on Sheet draws them on it. It is seen through a pose of the scene's camera:
  // in 3D the camera's own, as the particles are; with 3D off the camera at rest turned about the hole by
  // Sheet Tilt, so the sheet is seen at a slant under a field seen straight on. Its well's bottom is on the
  // hole
  const grid = frame.grid
  const onSheet = state.gridRide > 0 && horizon > 0
  // A planet lighter than the hole dents the sheet as a hole that many times smaller would, which is the well
  // of its mass, in slowed time and in curved space alike: Well Width times its share, the well's depth at
  // its own throat kept. Held above nothing, where the sheet lies flat
  const wellWidth = massWell(state.gridWellWidth, massShare)
  // The main well's bottom: a star's surface, or a planet's, which has no throat under it, in the throat's radii
  const wellStar = planetAt > 0 ? Math.max(state.neutronSurface, planetAt / wellWidth, 1) : state.neutronSurface
  // The flash's photons ride the sheet too, drawn or not
  // and so do Sheet Marks
  const marked = state.lightPath > 0 || state.lightPathStraight > 0 || state.spinAxisLine > 0 || state.dragRings > 0 || marksFieldShown(state)
  if (state.gridSheet > 0 || onSheet || state.gridFrontPhotons > 0 || state.gridBeams > 0 || marked) {
    const worldPerPixel = pivot / settings.focal
    // Well Shape: the wells drawn from slowed time toward curved space, whose well is cut at the sheet's edge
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
    tiltedPose(state.gridTilt, pivot, settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ, sheetPose)
    // Well Width draws the main well as a hole that many times larger would dent it. Well Depth is a multiple
    // of nature's depth: the well of time TIME_WELL of the hole's own radii deep at the shadow's edge, whatever
    // Well Width is, the well of space that larger hole's Flamm surface (spaceScale). Round a spin the well is
    // Kerr's equator for the spin's part along the sheet's normal, the one matter on the sheet moves by
    // (sheetSpin in step_sheet.ts)
    const sheetSpin = settings.spinRight * equator[6] - settings.spinUp * equator[7] - settings.spinToward * equator[8]
    laySheet(
      grid, sheetSeen, pivot, settings.focal, settings.vanishX, settings.vanishY, worldPerPixel, nearDepth, equator,
      settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ, horizon * wellWidth, state.gridDepth * TIME_WELL / wellWidth,
      settings.companionWorldX, settings.companionWorldY, settings.companionWorldZ, companionRadius,
      (hole.x - settings.vanishX + kickedX) * worldPerPixel, (hole.y - settings.vanishY + kickedY) * worldPerPixel,
      pivot + kickedZ * worldPerPixel, pairPlane[6], pairPlane[7], pairPlane[8], orbitX, orbitY, orbitShare, state.gridLift, state.gridWell2Bottom, wellStar, sheetSpin, wellRim
    )
    placeSheet(grid, equator, state.gridCell / 100 * shortSide, viewportWidth, viewportHeight, state.gridSpan, state.gridFade)
    grid.waveLift = state.gridWaveLift
  }
  // Particles on Sheet: that share of the field lives on the sheet (stepSheet in field_step.ts), and the
  // flows within Ride Depth of the equator are laid on it, as it lies now. Seen through the sheet of the
  // frame before, as a stroke of the 3D camera is, every slow particle would be drawn as a long line while
  // the camera moves
  settings.ride = onSheet ? state.gridRide : 0
  settings.rideDepth = state.gridRideDepth * horizon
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
  // The space grid: the flat one is read through the lens in the composite pass, the sheet is laid
  // over the frame with its well under the black hole
  const gridCell = state.gridCell / 100 * shortSide
  // Grid Zoom shrinks the lensed grid by powers of ten; with the decades only its part after the point,
  // which they draw seamlessly, so the cell never grows back on a track's way between two keys
  const gridZoom = state.gridSkyDecades > 0 ? state.gridSkyZoom - Math.floor(state.gridSkyZoom) : state.gridSkyZoom
  composite.gridPull = state.gridSkyPull * massShare
  readSceneColor(composite.gridColor, state.gridColor)
  composite.gridCell = gridCell * Math.pow(10, -gridZoom)
  composite.gridSide = shortSide
}

/**
 * Lays what the sheet's drawing reads of its lines, its light and Light Front's band, while the sheet is drawn:
 * `planetAt` a planet's radius on the screen (0 for none), `wellWidth` the well's, `flashX` and `flashY` the
 * flash's place from the main hole in the plane's units.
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
 * Lays the sheet's waves (waveSheet) while anything draws the sheet or rides it: its lines, the field riding its
 * wave (`ride` the step's Ride), the photons, the beams, the field's ring (`ringShown` its brightness) or Sheet
 * Marks (`marked`).
 */
export function waveRidden (
  grid: GridSettings, waves: SheetWaveSource, state: SimulationSettings, ride: number, ringShown: number, marked: boolean
) {
  if (state.gridSheet > 0 || (ride > 0 && state.gridRideWave > 0) || state.gridFrontPhotons > 0 || state.gridBeams > 0 || ringShown > 0 || marked) waveSheet(grid, waves)
}
