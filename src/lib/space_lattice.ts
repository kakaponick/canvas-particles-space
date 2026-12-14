// The space lattice: lines along all three axes of the scene around the black hole, drawn in towards it by
// gravity, the classic picture of curved space in three dimensions. Like the sheet it is a diagram: every
// node is pulled towards the hole by as much as time is slowed where it stands, the measure the sheet's well
// uses, so the lattice is straight far away and tightest at the shadow's edge. The lines stay where they are
// in the scene while the black hole moves through them.
// The lines are a static buffer of pieces that the lattice vertex shader bends and sets in front of the
// camera, through its pose. They are drawn into the layer the
// orbits' traces live in, which the composite pass reads through the lens, so the lattice behind the hole
// is bent by it and the shadow covers it. The buffer is made the first time the lattice is shown, and the
// lattice costs the main thread a few numbers a frame while it is on and nothing while it is off.
import { POSE_SLOTS } from './camera_pose'
import type { SimulationSettings } from './simulation_presets'
import type { StepSettings } from './particle_simulation'

// Lines on each side of the black hole across each axis, and the pieces each line is drawn in
export const LATTICE_LINES_PER_SIDE = 12
export const LATTICE_SEGMENTS = 48
export const LATTICE_INSTANCE_FLOATS = 4

// The pieces of the lines that lie no more than this many lines from the black hole across, on all three
// axes: the buffer holds them first, so a lattice that reaches less far draws only the start of it
export function latticeInstancesWithin (lines: number) {
  const across = 2 * lines + 1
  return 3 * across * across * LATTICE_SEGMENTS
}
export const LATTICE_INSTANCE_COUNT = latticeInstancesWithin(LATTICE_LINES_PER_SIDE)

// Lengths in scene units unless said otherwise
export interface LatticeSettings {
  // Brightness of the lines; 0 draws nothing
  brightness: number
  cell: number
  // How far from the black hole the lines reach, and the distance from it they begin to fade out at
  reach: number
  fadeFrom: number
  // The lines on each side of the hole the reach needs, the most a cell's lines lie off it included; the
  // renderer draws the pieces of these alone (latticeInstancesWithin)
  lines: number
  // How strongly the nodes are pulled in: the slowing of time in shadow radii, times this; 0 leaves the
  // lines straight
  warp: number
  // Where the lattice's nearest node lies from the black hole, as a share of a cell on each axis, so the
  // lines stay put in the scene while the hole moves
  anchorX: number
  anchorY: number
  anchorZ: number
  // The black hole and the radius of its shadow; a radius of 0 pulls nothing
  holeX: number
  holeY: number
  holeZ: number
  edge: number
  // A second black hole, the same way
  companionX: number
  companionY: number
  companionZ: number
  companionEdge: number
  // The camera: its pose (cameraPose: a turn, row-major 3 × 3, around the point at `pivot` on the line of
  // flight, then the offset in the camera's space), its focal length and the vanishing point in CSS pixels,
  // and the distance under which lines fade out as they come close to it
  turn: Float64Array
  pivot: number
  focal: number
  vanishX: number
  vanishY: number
  near: number
  // The distance from the camera a line is gone at: a share of `near`
  gone: number
  // The share of their light lines far behind the point the camera circles keep
  farthest: number
  // Width of a line in CSS pixels, the same at any zoom, and how much brighter than the grids' colour a
  // line is at full brightness: the lattice is read among the particles, not laid over them
  lineWidth: number
  gain: number
}

export function createLatticeSettings (): LatticeSettings {
  const turn = new Float64Array(POSE_SLOTS)
  turn[0] = 1
  turn[4] = 1
  turn[8] = 1
  return {
    brightness: 0,
    cell: 1,
    reach: 1,
    fadeFrom: 0.5,
    lines: LATTICE_LINES_PER_SIDE,
    warp: 0,
    anchorX: 0,
    anchorY: 0,
    anchorZ: 0,
    holeX: 0,
    holeY: 0,
    holeZ: 1,
    edge: 0,
    companionX: 0,
    companionY: 0,
    companionZ: 1,
    companionEdge: 0,
    turn,
    pivot: 1,
    focal: 1,
    vanishX: 0,
    vanishY: 0,
    near: 1,
    gone: 0.25,
    farthest: 0.3,
    lineWidth: 1.5,
    gain: 1.6
  }
}

// One record per piece of a line: its two line numbers across the line, counted from the black hole, the
// piece's number along it, and the axis the line runs along (0 = x, 1 = y, 2 = z). The lines come in shells
// round the hole, the nearer first: shell k holds those whose farther line number is k, so the first
// latticeInstancesWithin(k) records are the lines within k of it
export function createLatticeInstances (): Float32Array {
  const instances = new Float32Array(LATTICE_INSTANCE_COUNT * LATTICE_INSTANCE_FLOATS)
  let offset = 0
  for (let shell = 0; shell <= LATTICE_LINES_PER_SIDE; shell++) {
    for (let axis = 0; axis < 3; axis++) {
      for (let first = -shell; first <= shell; first++) {
        for (let second = -shell; second <= shell; second++) {
          if (Math.max(Math.abs(first), Math.abs(second)) !== shell) continue
          for (let piece = 0; piece < LATTICE_SEGMENTS; piece++) {
            instances[offset] = first
            instances[offset + 1] = second
            instances[offset + 2] = piece
            instances[offset + 3] = axis
            offset += LATTICE_INSTANCE_FLOATS
          }
        }
      }
    }
  }
  return instances
}

// The share of a cell a coordinate lies past the lattice line just below it
export function latticeAnchor (offset: number, cell: number) {
  const cells = offset / cell
  return cells - Math.floor(cells)
}

/**
 * Lays the lattice as the camera sees it: `pose` the camera's turn, `pivot` the distance to the point it circles,
 * in scene units; `shadowRadius`, `shortSide`, `horizon` and `companionRadius` CSS pixels.
 */
export function layLattice (
  lattice: LatticeSettings, state: SimulationSettings, settings: StepSettings, pose: Float64Array, pivot: number,
  shadowRadius: number, shortSide: number, horizon: number, companionRadius: number
) {
  // The lattice stands in the scene around the black hole and is seen by the camera. Its cells are counted
  // in the hole's full radius, so it is there before the hole forms; the pull grows with the hole
  lattice.brightness = state.gridLattice
  if (state.gridLattice > 0) {
    const worldPerPixel = pivot / settings.focal
    lattice.turn.set(pose)
    lattice.holeX = settings.holeWorldX
    lattice.holeY = settings.holeWorldY
    lattice.holeZ = settings.holeWorldZ
    lattice.companionX = settings.companionWorldX
    lattice.companionY = settings.companionWorldY
    lattice.companionZ = settings.companionWorldZ
    // With no black hole the cells are measured from a shadow that is a share of the short side
    const unit = (shadowRadius > 0 ? shadowRadius : state.gridLatticeUnit * shortSide) * worldPerPixel
    lattice.cell = state.gridLatticeCell * unit
    // No farther than its lines go
    lattice.reach = state.gridLatticeReach * lattice.cell
    lattice.fadeFrom = (1 - state.gridLatticeFade) * lattice.reach
    lattice.warp = state.gridLatticeWarp
    lattice.edge = horizon * worldPerPixel
    lattice.companionEdge = companionRadius * worldPerPixel
    lattice.anchorX = latticeAnchor(lattice.holeX, lattice.cell)
    lattice.anchorY = latticeAnchor(lattice.holeY, lattice.cell)
    lattice.anchorZ = latticeAnchor(lattice.holeZ - pivot, lattice.cell)
    // Line n across lies n less its anchor cells from the hole, and one past the reach is not lit
    const reachCells = state.gridLatticeReach
    lattice.lines = Math.min(LATTICE_LINES_PER_SIDE, Math.floor(reachCells + Math.max(lattice.anchorX, lattice.anchorY, lattice.anchorZ)))
    lattice.pivot = pivot
    lattice.focal = settings.focal
    lattice.vanishX = settings.vanishX
    lattice.vanishY = settings.vanishY
    // The lines fade out as they come nearer the camera than a share of the distance to that point
    lattice.near = pivot * state.gridLatticeNear
    lattice.gone = lattice.near * state.gridLatticeNearEdge
    lattice.farthest = state.gridLatticeFar
    lattice.lineWidth = state.gridLatticeLine
    lattice.gain = state.gridLatticeGain
  }
}
