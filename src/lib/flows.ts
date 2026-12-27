// Flows: matter that is told where to go. A flow is a band of particles round the black hole that appear at one radius
// and leave at another, turning as they go: a ring where the two radii are the same, a fall where they close in, a
// spiral with Swirl, an outflow where the second is the larger. Up to three at once, each with its own count, colour
// and motion.
// - a particle has no state: its place is worked out in the flow vertex shader from its number and the flow's clock,
//   and its trail is the stretch of that path it has just come along, drawn anew every frame. So a flow is whole in its
//   first frame, with no history to play through, and costs the main thread a few numbers a frame while on, nothing
//   while off
// - the path is the textbook's by default: matter falling from rest far away keeps r^1.5 falling evenly with time,
//   matter in orbit turns at a rate that falls as r^-1.5 (Kepler); Fall Power and Turn Falloff set each flow's two
//   powers. Under Gravity Pace it is the field's own (layPath): a table laid on the main thread when its knobs change,
//   read in place of the powers
// - the particles' own numbers are a static buffer, made when a flow is first shown; the trail pieces are a second,
//   shared by all. Flows are drawn into the orbits' traces' layer, which the composite reads through the lens, so the
//   hole bends and shadows them
// - a flow lies in the main hole's equator (where a real disc settles), turned toward the camera's plane by Face Camera
//   and, round a pair, toward the pair's orbit by Pair Plane, tipped by its Tilt toward its Node. It is a disc of its
//   Thickness, orbits each tipped a little: a particle's height is its own share of that thickness times its radius
//   times the sine of its turn round the hole plus a phase of its own; Bell and Flare reshape it, and the shared Height
//   Power, Phase Spread and Redraw Each Life say how those shares are drawn
// - with Particles on Sheet a flow lies on the sheet (RIDE_GLSL in sheet_glsl.ts); one that ends inside the horizon
//   lights the photon ring; Around sets a flow round the second black hole or the centre the two turn about
import { GROWN, circleSpeed, kerrClock, kerrHeld, kerrTurn, lastOrbit } from './kerr_orbit'
import { circularSpeed } from './orbit_age'
import { STRETCH_FLOATS, TRACE_CAPACITY, bodyPull, ownPace, type OrbitTuning } from './orbiters'
import { createRandom, nextRandom } from './random'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import { DEGREE, LAST_ORBIT, PHOTON_SPHERE, REFERENCE_FPS, SHADOW_RADII, grownCapture, holeWell, spunGrowth, turnaroundLift } from './units'
import { discHeatPeak, discSpin } from './disc_heat'
import { discAxisOfSpin } from './disc_kerr'
import { feedRing, type RingEnergy } from './ring_energy'
import { carriedTurn, turnBy, type HoleCarried } from './camera_pose'
import type { Spring2D } from './black_hole_motion'
import type { StepSettings } from './particle_simulation'
import type { SimulationSettings } from './simulation_presets'

export const FLOW_SLOTS = ['A', 'B', 'C'] as const
export type FlowSlot = typeof FLOW_SLOTS[number]

export const FLOW_CAPACITY = 40000
export const FLOW_SEGMENTS = 12
// Most slices of a line's piece where the holes' rays sweep its image round a ring (pieceSlice, line_shaders.ts): a
// piece's path turns less than half a turn round a centre on the picture, a slice a twenty-fourth of a turn at most
// (SLICE_TURN)
export const MOST_SLICES = 12
// Slices a piece takes first where its trail (a flow's, or FLOW_SEGMENTS stretches of the stars' traces) is given fewer
// spares than its pieces ask (shareSlices, line_shaders.ts): four keep each under the eighth of a turn past which a
// straight slice would cut across the shadow (rayTorn, a sixth)
export const PIECE_SLICES = 4
// Spare slices past one a piece that a flow draws for the pieces whose image sweeps, a particle's share at each image:
// a trail asks what its pieces' turns ask (trailCuts, line_shaders.ts), the asks are summed across the flow, and the
// spares are one draw of this many a particle, each finding its trail and piece by that sum, one past the sum leaving
// at once (flowLookupVertexShaderSource). Where the flow asks more, each trail is given its share, which it hands to
// its pieces as shareSlices says. A simplification (the operator's standing word of 09.12.2026, taken 13.12.2026):
// FLOW_SPARES a particle. It leaves out: a flow whose trails ask more than FLOW_SPARES spares a particle at an image
// draws each trail with its share, every piece at least as finely as a star's stretch where the share reaches that. It
// stops holding past what a thin disc seen edge on asks: the Traced Disc preset's flow asks 3.2 a particle at the
// primary image and 6.2 at the second at its own pitch, 6.0 and 11.5 a degree from edge on, and more as it is wider, by
// the sectors of its width round the ring (roundCuts, whose own simplification stands over roundSlice): at Size 3 5.1
// and 9.3, and 8.0 and 15.1 a degree from edge on; at Size 10 10.9 and 18.9; at Size 30 27.6 and 45.1. Nature's law
// would cost a draw of every particle's 132 spares, some 118 us a frame each on the preset (RTX 3070, 1080p), every one
// drawn whether asked or not, since WebGL2 has no draw whose count the card finds
export const FLOW_SPARES = 12
export const FLOW_SEED_FLOATS = 4
export const FLOW_CORNER_FLOATS = 4
// Indexed quads: the vertex shader, which places each corner along the flow's path and through the holes' rays, runs
// four times a piece, not six. A particle's draw takes each piece's first slice; the spares' draw the same quads,
// FLOW_SEGMENTS spares an instance
export const FLOW_VERTEX_COUNT = FLOW_SEGMENTS * 4
export const FLOW_INDEX_COUNT = FLOW_SEGMENTS * 6
// Floats the cut pass keeps of each trail (trailCuts, orbitCutVertexShaderSource): each piece's turn round the centre
// at both images, what the trail asks past one slice a piece at each, two left over
export const FLOW_TURN_FLOATS = 28
// Plus each point's light time at both images (seenEnd), the FLOW_SEGMENTS + 1 points of one image then the other's,
// the first two in the two left over. The corners read them, so a point's light time is solved once a frame and not at
// each corner
export const FLOW_KEPT_FLOATS = FLOW_TURN_FLOATS - 2 + 2 * (FLOW_SEGMENTS + 1)
// The stars' traces are cut the flows' way, FLOW_SEGMENTS stretches a trail in drawing order, oldest first
// (orbitCutVertexShaderSource, line_shaders.ts), with ORBIT_SPARES spares a trail at each image. A simplification (the
// operator's standing word of 09.12.2026, taken 13.12.2026): ORBIT_SPARES a trail. It leaves out: traces whose
// stretches ask more spares a trail at an image draw each trail with its share, every stretch at least as finely as
// PIECE_SLICES where the share reaches that. It stops holding where they ask more than one spare a stretch at an image
// in all; 128 stars at Trail 10 and Orbit Size 3 seen 10 degrees above their plane ask 0.07 a stretch at the primary
// image and 0.13 at the second (5 134 and 9 755 of 76 800, lab.mjs at 720p), 16 at Trail 3 0.29 and 0.54. Near edge on
// a trace asks the sectors of its width round the ring too (roundCuts): 48 stars 3 degrees from it ask 0.18 and 0.23 a
// stretch at Star Size 8, 0.64 and 1.09 at 40, 3.1 and 3.9 at 100, where its sectors are wider and its image the same
// to a fifth of a pixel. Nature's law would cost every stretch's eleven spares drawn, some 65 us a frame for each spare
// a stretch at 128 stars and Trail 10 (RTX 3070, 1080p: three more quads a stretch took 179 and 192), asked or not,
// since WebGL2 has no draw whose count the card finds
export const ORBIT_SPARES = 12
export const LOOKUP_TRAILS = Math.max(FLOW_CAPACITY, Math.ceil(TRACE_CAPACITY / FLOW_SEGMENTS))
// The trails' asks are summed by passes of points, each adding RADIX numbers a stride apart, the stride RADIX times
// longer each pass (flowScanVertexShaderSource): five passes for a flow of 30 000. What a pass reads before the first
// trail is zeros the buffers hold ahead: RADIX - 1 trails in the cuts' buffer, (RADIX - 1) times the longest stride
// LOOKUP_TRAILS takes in the sums'
export const FLOW_SCAN_RADIX = 8
export const FLOW_CUT_AHEAD = FLOW_SCAN_RADIX - 1
let longestStride = 1
while (longestStride * FLOW_SCAN_RADIX < LOOKUP_TRAILS) longestStride *= FLOW_SCAN_RADIX
export const FLOW_SCAN_AHEAD = (FLOW_SCAN_RADIX - 1) * longestStride
// spareOf's bisection steps
export const LOOKUP_HALVINGS = Math.ceil(Math.log2(LOOKUP_TRAILS + 1))
// The table a spare finds its trail in (flowLookupVertexShaderSource). Its texels are 32-bit words, each number's bits,
// so half floats come as they were kept.
// - a band is FLOW_LOOKUP_ROWS rows, a texel a trail: the trail's number mod FLOW_LOOKUP_WIDTH across, the rest down
//   the band
// - the first CUT_TEXELS bands: a flow's particle's own numbers, its pieces' slices at both images, the sums of spares
//   given up to it and its own
// - the other bands: what a flow's corners read, how long ago each point's light left it (FLOW_KEPT_FLOATS, from its
//   asks on)
// - below the bands and the paths, from RECORDS_FROM, the stars' stretches as the ring of traces holds them
//   (STRETCH_TEXELS a stretch, RECORDS_ACROSS a row, numbered by place in the ring), which a trace's spare reads
export const CUT_TEXELS = 3
export const LEFT_TEXELS = (FLOW_KEPT_FLOATS - FLOW_TURN_FLOATS) / 4 + 1
// Of those, the first image's: all a flow drawn at one image reads (the traced disc's map)
export const LEFT_FIRST = Math.ceil((2 + FLOW_SEGMENTS + 1) / 4)
export const FLOW_LOOKUP_TEXELS = CUT_TEXELS + LEFT_TEXELS
export const FLOW_LOOKUP_WIDTH = 1024
export const FLOW_LOOKUP_ROWS = Math.ceil(LOOKUP_TRAILS / FLOW_LOOKUP_WIDTH)
export const FLOW_LOOKUP_HEIGHT = FLOW_LOOKUP_ROWS * FLOW_LOOKUP_TEXELS
// Below the bands, Gravity Pace's paths (layPath), two rows a flow: the first by radius, the second by time; the
// stretches stand below them. They share the lines' table because every texture unit is taken: the flows read it
// already, so the paths cost no unit and no binding
export const PATH_TEXELS = FLOW_LOOKUP_WIDTH
export const PATH_FLOATS = 2 * PATH_TEXELS * 4
export const PATHS_FROM = FLOW_LOOKUP_HEIGHT
export const RECORDS_FROM = PATHS_FROM + 2 * FLOW_SLOTS.length
// The numbers a flow's path is laid from (layPath)
const PATH_KEY = 16
export const STRETCH_TEXELS = STRETCH_FLOATS / 4
export const RECORDS_ACROSS = FLOW_LOOKUP_WIDTH / STRETCH_TEXELS
// Black hole radii: a flow is not followed nearer the centre, where an orbit's rate diverges
const FLOW_NEAREST = 0.05
// Floors under which the shader's powers and smoothsteps are undefined: the fall power, the share of a life to appear
// or leave in, the near fade's share of the hole's distance
const MIN_FALL = 0.05
const MIN_EDGE = 0.001
const MIN_NEAR = 0.001
// log10 of metres, for the frame's short side (Frame Size, frameMetres) and for a flow's radius (its Metres): from
// below the Planck length to past the Big Bang's horizon. A flow at the lowest Metres is not measured in metres but in
// hole radii, or Lattice Unit with no hole
export const METRES_LOWEST = -36
export const METRES_HIGHEST = 28
export const FLOW_METRES_OFF = METRES_LOWEST

// A metre unit's bounds, multiples of the frame's short side, where float arithmetic holds
const MIN_METRE_UNIT = 1e-6
const MAX_METRE_UNIT = 1e6

/** CSS pixels to a length of 10^`metres` metres in a frame whose short side is `shortSide` of them and 10^`frameMetres` metres. */
export const metresOnScreen = (metres: number, frameMetres: number, shortSide: number) =>
  shortSide * Math.min(Math.max(Math.pow(10, metres - frameMetres), MIN_METRE_UNIT), MAX_METRE_UNIT)
// The particles' numbers at Flow Seed 0, whatever the film's seed, so a flow is one picture in every film
const FLOW_SEED = 0x5f10e5

// Key endings of a flow's numbers: flowA is its brightness, flowACount its particle count
const FLOW_PARTS = [
  '', 'Count', 'From', 'To', 'Spread', 'Swirl', 'Life', 'Trail', 'Size', 'Pair', 'Tilt', 'Node', 'Thick',
  'Fall', 'Falloff', 'Face', 'Flare', 'Bell', 'Arms', 'ArmWidth', 'ArmPitch', 'Metres'
] as const
type FlowPart = typeof FLOW_PARTS[number]
export type FlowSliderKey = `flow${FlowSlot}${FlowPart}`
export type FlowColorKey = `flow${FlowSlot}Color`
// The settings all flows share
export const FLOW_SHARED_KEYS = [
  'flowPairPlane', 'flowLiftPower', 'flowPhaseSpread', 'flowLiftRenew', 'flowFadeIn', 'flowFadeOut', 'flowDimmest',
  'flowTrailFade', 'flowNearFade', 'flowNearGone', 'flowSeed', 'flowRingFeed', 'flowRingFlicker', 'flowGravity', 'flowViscosity', 'flowArmTurn'
] as const
export type FlowSharedKey = typeof FLOW_SHARED_KEYS[number]
export type FlowState = Record<FlowSliderKey, number> & Record<FlowColorKey, string> & Record<FlowSharedKey, number>

// A new flow is off; once lit it falls into the hole from twelve radii in the hole's equator, a disc of half height 6%
// of its radius, as a thin disc's, on the textbook's path
const FLOW_DEFAULTS: Record<FlowPart, number> = {
  '': 0, Count: 6000, From: 12, To: 1, Spread: 4, Swirl: 0.3, Life: 6, Trail: 0.4, Size: 1.5, Pair: -1, Tilt: 0, Node: 0, Thick: 0.06,
  Fall: 1.5, Falloff: 1.5, Face: 0, Flare: 1, Bell: 0, Arms: 0, ArmWidth: 0.35, ArmPitch: 90, Metres: FLOW_METRES_OFF
}
// Round a pair too in the main hole's equator; height shares even from 0 to the whole and phases all round, both anew
// each life; 40% to 100% of the flow's brightness; a trail dims as the square of what is left of it; near the camera it
// fades from half the hole's distance, gone at a fifth; a particle a life to the ring, each direction a half to one and
// a half times its even share; each flow's pace its own Swirl and Life. Alpha 0.1 is the fully ionised disc's in the
// dwarf novae's outbursts (King, Pringle and Livio 2007)
const FLOW_SHARED_DEFAULTS: Record<FlowSharedKey, number> = {
  flowPairPlane: 0, flowLiftPower: 1, flowPhaseSpread: 1, flowLiftRenew: 1, flowFadeIn: 0.06, flowFadeOut: 0.06, flowDimmest: 0.4,
  flowTrailFade: 2, flowNearFade: 0.5, flowNearGone: 0.2, flowSeed: 0, flowRingFeed: 1, flowRingFlicker: 0.5, flowGravity: 0, flowViscosity: 0.1, flowArmTurn: 0
}
export const FLOW_DEFAULT_COLORS: Record<FlowSlot, string> = { A: '#ffd9a8', B: '#a8d4ff', C: '#ff8fb8' }

export interface FlowKeys {
  slot: FlowSlot
  brightness: FlowSliderKey
  count: FlowSliderKey
  from: FlowSliderKey
  to: FlowSliderKey
  spread: FlowSliderKey
  swirl: FlowSliderKey
  life: FlowSliderKey
  trail: FlowSliderKey
  size: FlowSliderKey
  pair: FlowSliderKey
  tilt: FlowSliderKey
  node: FlowSliderKey
  thick: FlowSliderKey
  fall: FlowSliderKey
  falloff: FlowSliderKey
  face: FlowSliderKey
  flare: FlowSliderKey
  bell: FlowSliderKey
  arms: FlowSliderKey
  armWidth: FlowSliderKey
  armPitch: FlowSliderKey
  metres: FlowSliderKey
  color: FlowColorKey
}

export const FLOW_KEYS: readonly FlowKeys[] = FLOW_SLOTS.map(slot => ({
  slot,
  brightness: `flow${slot}`,
  count: `flow${slot}Count`,
  from: `flow${slot}From`,
  to: `flow${slot}To`,
  spread: `flow${slot}Spread`,
  swirl: `flow${slot}Swirl`,
  life: `flow${slot}Life`,
  trail: `flow${slot}Trail`,
  size: `flow${slot}Size`,
  pair: `flow${slot}Pair`,
  tilt: `flow${slot}Tilt`,
  node: `flow${slot}Node`,
  thick: `flow${slot}Thick`,
  fall: `flow${slot}Fall`,
  falloff: `flow${slot}Falloff`,
  face: `flow${slot}Face`,
  flare: `flow${slot}Flare`,
  bell: `flow${slot}Bell`,
  arms: `flow${slot}Arms`,
  armWidth: `flow${slot}ArmWidth`,
  armPitch: `flow${slot}ArmPitch`,
  metres: `flow${slot}Metres`,
  color: `flow${slot}Color`
}))

export function createFlowState (): FlowState {
  const state = {} as FlowState
  for (const slot of FLOW_SLOTS) {
    for (const part of FLOW_PARTS) state[`flow${slot}${part}`] = FLOW_DEFAULTS[part]
    state[`flow${slot}Color`] = FLOW_DEFAULT_COLORS[slot]
  }
  for (const key of FLOW_SHARED_KEYS) state[key] = FLOW_SHARED_DEFAULTS[key]
  return state
}

// Radii in black hole radii
export interface FlowSettings {
  // 0 draws nothing
  brightness: number
  // FLOW_CAPACITY at most
  count: number
  // `from`, `to`: the radius its matter appears at and the one it leaves at, each to the power Fall Power, which is
  // what falls evenly with time; `spread`: the width of the band it appears in, a share of the first radius
  from: number
  to: number
  spread: number
  // Radians a particle at the first radius turns in the seconds of a life
  wound: number
  // 1 / p (p: Fall Power), q (Turn Falloff), 1 - q / p (the power the turn's rate is summed along the fall with), 1 /
  // the first radius (which the disc flares from)
  law: Float32Array
  // The flow's clock in lives: the share of the life now running, and the whole lives before
  phase: number
  lives: number
  // The share of a life one piece of a trail spans
  piece: number
  // Seconds a life spans, which the light's time from each place is counted in (seenEnd in line_shaders.ts)
  seconds: number
  // Width of a stroke, in CSS pixels
  size: number
  // The half height at the first radius, a share of it; the radius power it grows with past there (1 holds the share);
  // the share of a bell in the draw of heights; the power bending the even draw of a particle's share of the height
  shape: Float32Array
  // Shared draws: the share of a full turn orbit phases are drawn over, whether a life draws anew (1) or a particle
  // keeps its draws (0), the shares of a life to appear and to leave
  draw: Float32Array
  // Shared light: the dimmest particle among its flow's, the power its trail dims by, the shares of the hole's distance
  // a stroke starts to fade at and is gone at
  style: Float32Array
  // The camera's image of the flow's three directions, three numbers each: its plane's x and y (y down the screen, as
  // the scene's) and the one the plane faces. Seen straight on, the directions themselves
  turn: Float32Array
  // Particles on Sheet: maps a place in the flow's three directions into the main hole's equator, row by row (its first
  // direction, its second, the height off it), each ending with the flow centre's offset from the main hole that way,
  // CSS pixels at the hole's distance
  plane: Float32Array
  color: SceneColor
  // x, y: what it turns round, on screen; unit: one of its radii; depth: that point's distance from the camera, below 0
  // behind it, and the flow is not drawn. All CSS pixels
  x: number
  y: number
  unit: number
  depth: number
  // The shadow's radius of the hole it turns about, CSS pixels, which its light's shift is taken round (0: none)
  hole: number
  // Its gas round that hole as the traced disc's (flowLight):
  // - a / M of the equator's disc with the same last stable orbit as the flow's tilt round the hole's spin, signed by
  //   the way the flow turns (discSpin of disc_heat.ts; 0 round a hole that does not spin)
  // - that orbit, Schwarzschild radii
  // - log2 of its hottest ring's flux (discHeatPeak)
  // - 1 round the second hole, 0 the main one
  orbit: Float32Array
  // The hole it turns about in a pair (flowBeside of line_shaders.ts): how fast it moved when its light left it, in
  // light's speed along the camera's right, down and ahead, and log2 of that motion's gamma; and the other hole: where it
  // stands from this one the same way, CSS pixels at the pivot's depth, and its r_s (0: none)
  carried: Float32Array
  beside: Float32Array
  // Share the traced disc draws (0: none): its light goes to the disc's map at full brightness and this share of it is
  // read along the paths of light; the rest is drawn as strokes
  traced: number
  // `arms`: how many spiral arms a particle is born on (0: anywhere round the band). `armWidth`: share of the gap
  // between two arms an arm is wide at half its density, thinning to both sides (1: even, no arms)
  arms: number
  armWidth: number
  // Radians the first arm stands at, the way a positive Swirl turns, from the flow's own first direction
  armTurn: number
  // Logarithmic spiral: radians an arm turns by over an e-fold of radius, the way the flow turns (0: a straight spoke);
  // it trails the turn, as a galaxy's arms do
  armWind: number
  // Gravity Pace's path (layPath). `pace`: its share of the place (0: the powers alone, no table read), seconds a life
  // spans along it, which way it runs (1 in, -1 out, 0 a ring turning on its circles). `track`: the logs of the table's
  // farthest and nearest radii in the flow's radii, seconds from one to the other, seconds the time row's evenly spaced
  // logs rest on; in doubles as layPath works them out (the card's uniform takes each as float)
  pace: Float32Array
  track: Float64Array
  // The table, PATH_FLOATS numbers (two rows). `pathMade`: times laid, on a change of which the renderer sends it
  // again. `pathKey`: what layPath laid it from
  path: Float32Array
  // `path`'s bytes as the words the texture takes
  pathWords: Uint32Array
  pathMade: number
  pathKey: Float64Array
}

export function createFlowSettings (): FlowSettings {
  const path = new Float32Array(PATH_FLOATS)
  return {
    brightness: 0, count: 0, from: 1, to: 1, spread: 0, wound: 0, law: new Float32Array([2 / 3, 1.5, 0, 1]), phase: 0, lives: 0, piece: 0, seconds: 1, size: 1,
    shape: new Float32Array([0, 1, 0, 1]), draw: new Float32Array([1, 1, 0.06, 0.06]), style: new Float32Array([0.4, 2, 0.5, 0.2]),
    turn: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), plane: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]),
    color: createSceneColor(), x: 0, y: 0, unit: 1, depth: 1, hole: 0, orbit: new Float32Array([0, LAST_ORBIT, 0, 0]),
    carried: new Float32Array(4), beside: new Float32Array(4), traced: 0, arms: 0, armWidth: 1, armTurn: 0, armWind: 0,
    pace: new Float32Array(4), track: new Float64Array(4), path, pathWords: new Uint32Array(path.buffer), pathMade: 0, pathKey: new Float64Array(PATH_KEY).fill(Number.NaN)
  }
}

// Fine steps of layPath's sum, even in the log of radius, four between two texels of its radius row. Frame time holds
// it: the sum runs on the main thread when a knob of the path changes
const PATH_FINE = 4 * (PATH_TEXELS - 1)
// The fine steps at the path's end the time row's logarithms rest on (layPath's rest), and the least share of the
// whole time that is: a float's precision in the shader, whose time runs to the whole
const PATH_REST_STEPS = 16
const PATH_REST_LEAST = 1e-5
const pathBody = new Float64Array([0, 0, 0, 0, 0, 1])
const pathHeld = new Float64Array(4)
const pathPull = new Float64Array(3)
// The path on the fine steps from its farthest radius: the far camera's time, r_s / c, and the radians turned
const fineTime = new Float64Array(PATH_FINE + 1)
const fineTurn = new Float64Array(PATH_FINE + 1)
// What a path is asked for this frame (layPath's key)
const pathAsked = new Float64Array(PATH_KEY)
// The path last laid, for pathPlace: far and near radii (r_s), the logs of the far one and of a fine step, the flow's
// radius, the seconds of r_s / c, the body and knobs a ring's circles are worked from
const pathLaid = { far: 1, near: 1, logFar: 0, logStep: 0, unit: 1, second: 1, mass: 1, farClock: 0, tuning: null as OrbitTuning | null }
// The growing space of the path last laid (layPath's `growth`); 0 with none.
// - push: (H r_s / c)^2 in the main hole's Schwarzschild radius
// - lift: round a body that does not spin, how far its turnaround radius stands past the photon sphere, in its own
//   Schwarzschild radii (turnaroundLift, holeWell's)
// - pathGrown: round a spin, Kerr and de Sitter's static frame as kerrHeld, kerrPull, kerrTurn and kerrClock take it
//   (GROWN of kerr_orbit.ts): (H r_s / c)^2 in the body's own radius, the turnaround radius on the axis, the top and
//   the sphere the grown horizon takes at (spunGrowth of units.ts); [0] 0 with none
const pathGrowth = { push: 0, lift: 0 }
const pathGrown = new Float64Array(GROWN)
const grownPath = () => pathGrown[0] > 0 ? pathGrown : undefined

// The field's pull at `r` from a body of `mass` that does not spin, on what stands still there (bodyPull, the
// stars' law and the step's: Gravity and Pull Falloff; Relativity's term asks a speed across the radius)
function pathNewton (r: number, mass: number, tuning: OrbitTuning) {
  pathBody[0] = mass
  pathBody[1] = mass
  bodyPull(r, 0, 0, 0, 0, 0, pathBody, pathHeld, tuning, pathPull)
  return -pathPull[0]
}

// (dtau / dt)^2 of a clock at rest `r` from a body of `mass` that does not spin, against the camera's: 1 - r_s / r; in
// a growing space Kottler's well over its value at the turnaround radius (holeWell), 0 at the grown horizon, where a
// far camera sees the path's pace end
const pathWell = (r: number, mass: number) => pathGrowth.lift > 0 ? holeWell(r / mass, pathGrowth.lift) : 1 - mass / r

// Kottler's stretch along the radius within the turnaround radius, 1 / f_0, f_0 = lift / R the top of g_tt: a speed
// along the radius counts this much more in a body's clock (the stars' paceAt, wellTop of step_laws.ts); 1 with no
// growth
const pathStretch = () => pathGrowth.lift > 0 ? (PHOTON_SPHERE + pathGrowth.lift) / pathGrowth.lift : 1

// The turn, radians in r_s / c of the far camera's time, of the field's matter on its circle at `r`: its own speed
// there (circularSpeed, with Relativity's term), at Far Clock's share of the pace of its own clock. Round a spin
// (spunBody) Kerr's circle in the spin's equator by the same knobs (spunCircle). In a growing space the growth pushes
// it out by H^2 r: in Kottler's metric a circle's r dphi / dtau squared is (G M / r - (H r)^2) / (1 - 3 G M / (c^2 r))
// exactly, Relativity's term the mass's alone, so Newton's term is taken less the push and the share is Newton's own;
// its clock is the grown well's. Sets circleRound, what a thin disc's drift is a share of: the speed round by the same
// clock, r times the turn with no spin, and round a spin Kerr's L / r, the speed through space itself with none of
// space's own turn, which near a spin of 0.998's last stable orbit is some nine tenths of r times the turn (there r
// dphi / dtau is 5.6 c, L / r 0.57 c)
let circleRound = 0
function circleTurn (r: number, mass: number, tuning: OrbitTuning, farClock: number) {
  if (spunBody[2] > 0) {
    // The field holds no circle (a ring inside light's): Kerr's speed instead
    const found = spunCircle(r, tuning)
    const across = Number.isFinite(found) ? found : circleSpeed(r / spunBody[1], spunBody[2] * spunBody[5])
    spunField(r, 0, across, tuning)
    const clock = 1 + farClock * (spunOut[2] - 1)
    circleRound = across * clock
    return (across / r + spunOut[1]) * clock
  }
  const speed = circleAcross(r, mass, tuning)
  const turn = speed / r * (1 + farClock * (ownPace(pathWell(r, mass), 0, speed * speed) - 1))
  circleRound = r * turn
  return turn
}

// r dphi / dtau, c, of the field's circle `r` out from a body of `mass` that does not spin (circularSpeed). In a
// growing space Kottler's: Newton's term less the push, H^2 r times r, over 1 less Relativity's share of Newton's own
// (circleTurn says why), 0 at the turnaround radius
function circleAcross (r: number, mass: number, tuning: OrbitTuning) {
  const push = pathGrowth.push
  if (!(push > 0)) return circularSpeed(r, pathNewton(r, mass, tuning), 1, tuning.gravityRelativity)
  const newton = r * pathNewton(r, mass, tuning)
  return Math.sqrt(Math.max(newton - push * r * r, 0) / Math.max(1 - 3 * tuning.gravityRelativity * newton, 0.1))
}

// Round a spin, the field's matter in its equator, as the step and the stars move it round one spinning body (bodyPull,
// kerrTurn and kerrClock, orbiters.ts). spunBody, in the flow's own frame: the mass, the Schwarzschild radius, the size
// of a / M of the circles the flow keeps (layPath's `spin`) and the spin's axis, the flow's own (0, 0, 1) where the
// flow goes with it, against it where not. The others: the matter's Kerr constants, turn and clocks
const spunBody = new Float64Array([0, 0, 0, 0, 0, 1])
const spunHeld = new Float64Array(4)
const spunTurned = new Float64Array(2)
const spunClocks = new Float64Array(2)
// spunField's answer: the pull toward the body, the hole's turn of the place about the flow's own axis (radians in r_s
// / c of the matter's time; in the equator s is its own time), its own clock's pace against a far camera's
const spunOut = new Float64Array(3)

// The pull on matter `r` (r_s) out in the spin's equator, moving in at `along` and round the way the flow turns at
// `across` (Kerr's w, c), with the constants that speed holds there, into spunOut[0]; in a growing space Kerr and de
// Sitter's, its constants and its terms of the spin and the growth, less the growth's push, H^2 r (pathGrowth)
function spunPull (r: number, along: number, across: number, tuning: OrbitTuning) {
  const inSize = 1 / spunBody[1]
  // At (r, 0, 0) of the flow's frame, where the way round is y
  kerrHeld(r * inSize, 0, 0, -along, across, 0, 0, 0, spunBody[5], spunBody[2], spunHeld, grownPath())
  bodyPull(r, 0, 0, -along, across, 0, spunBody, spunHeld, tuning, pathPull, grownPath())
  spunOut[0] = -pathPull[0] - pathGrowth.push * r
}

// The turn and clock at that place with spunHeld's constants (spunPull's, or a fall's from rest), into spunOut[1] and
// [2].
// - turn: Frame Drag's share of space's own, falling by Drag Falloff's powers more, and Relativity's of the rest
//   (turnRate of orbiters.ts), signed by the way the flow turns
// - clock: Kerr's dtau / dt
// - in a growing space: Kerr and de Sitter's turn and clock in the hole's static frame (the grown kerrTurn and
//   kerrClock)
function spunClock (r: number, tuning: OrbitTuning) {
  const size = spunBody[1]
  const inSize = 1 / size
  kerrTurn(r * inSize, 0, 0, 0, 0, spunBody[5], spunBody[2], spunHeld, spunTurned, grownPath())
  const dragFalloff = tuning.frameDragFalloff
  const drag = dragFalloff === 0 ? tuning.frameDrag : tuning.frameDrag * Math.pow(SHADOW_RADII * size / Math.max(r, size), dragFalloff)
  spunOut[1] = spunBody[5] * (drag * spunTurned[0] + tuning.gravityRelativity * spunTurned[1]) * inSize
  kerrClock(r * inSize, 0, 0, 0, 0, spunBody[5], spunBody[2], spunHeld, spunClocks, grownPath())
  spunOut[2] = Math.max(spunClocks[0], 0)
}

function spunField (r: number, along: number, across: number, tuning: OrbitTuning) {
  spunPull(r, along, across, tuning)
  spunClock(r, tuning)
}

// A circle's miss at `across`: the pull is what turns that speed's way round at its own rate, across^2 / r; the hole's
// turn moves place and speed together and asks for nothing
function circleMiss (r: number, across: number, tuning: OrbitTuning) {
  spunPull(r, 0, across, tuning)
  return across * across - r * spunOut[0]
}

// w's speed round, c, of the field's circle `r` out in the spin's equator the way the flow turns, by the secant method
// from Kerr's circle there (circleSpeed), which it is at nature's knobs (Gravity 1, Pull Falloff 2, Relativity 1, Frame
// Drag 1, Drag Falloff 0); NaN where the field holds no circle
function spunCircle (r: number, tuning: OrbitTuning) {
  let before = circleSpeed(r / spunBody[1], spunBody[2] * spunBody[5])
  let missedBefore = circleMiss(r, before, tuning)
  if (missedBefore === 0) return before
  let speed = before * 1.001
  for (let round = 0; round < 40; round++) {
    const missed = circleMiss(r, speed, tuning)
    if (Math.abs(missed) <= 1e-13 * speed * speed) return speed
    const next = speed - missed * (speed - before) / (missed - missedBefore)
    before = speed
    missedBefore = missed
    speed = next
    if (!(speed > 0) || !Number.isFinite(speed)) return Number.NaN
  }
  return Number.NaN
}

// Light's circle in the spin's equator the way the flow turns, Schwarzschild radii (spin a / M, below 0 against it): 2
// M (1 + cos(2/3 acos(-a))) (Bardeen, Press and Teukolsky 1972): M at a spin of 1, 4 M against it, the photon sphere at
// none
const photonCircle = (spin: number) => spin === 0 ? PHOTON_SPHERE : 1 + Math.cos(2 / 3 * Math.acos(Math.min(Math.max(-spin, -1), 1)))

// Half height over radius at `r`: `thick` at `first`, growing as r^(flare - 1) (placeAt's height), at most 1
const heightAt = (r: number, first: number, thick: number, flare: number) => Math.min(Math.max(thick, 0) * Math.pow(r / first, flare - 1), 1)

// The fine path's `values` at radius `r` (r_s), linear in log r between steps
function fineAt (values: Float64Array, r: number, logFar: number, logStep: number) {
  const at = Math.min(Math.max((Math.log(r) - logFar) / logStep, 0), PATH_FINE)
  const below = Math.min(Math.floor(at), PATH_FINE - 1)
  return values[below] + (at - below) * (values[below + 1] - values[below])
}

/**
 * Gravity Pace's path of a flow, laid into its table (`path`, `track`, `pace`) when what it is laid from changes;
 * whether a path stands. The field's matter moves by the field's law (bodyPull, circularSpeed, ownPace, the stars' and
 * the step's: Gravity, Pull Falloff, Relativity), seen by Far Clock's share of a far camera's clock; its fall and turn
 * come from one angular momentum L.
 * - a flow that turns (Swirl not 0) is a thin disc: matter on the field's circles, L the circle's, drifting in as its
 *   viscosity hands L outward, v_r = -3/2 alpha (H / R)^2 v_K / (1 - sqrt(r_in / r)) for a steady disc with no torque
 *   at its inner edge r_in (Shakura and Sunyaev 1973; Frank, King and Raine, 5.3), alpha `viscosity`, H / R the flow's
 *   Thickness at its first radius growing as its Flare has it (placeAt's height), v_K the circle's speed; at r_in it is
 *   held at the gas's speed of sound, H / R v_K, turning transonic. r_in is the field's last stable circle, where the
 *   circles' L is least (3 r_s at Relativity 1 and Pull Falloff 2, none under Newton's, whose edge is the photon
 *   sphere's floor); inside it matter keeps that L and falls by the field's law with it, (dr / dtau)^2 / 2 = E - V(r),
 *   from the speed of sound. An outflow is the drift outward (a disc fed from within, as a Be star's), on the same
 *   circles
 * - Swirl 0 has L 0: a fall from rest at infinity, by its own clock at the speed Newton's pull's potential gives, 2 g r
 *   / (n - 1) its square at Pull Falloff n (Relativity's term asks a speed across the radius, and it has none); an
 *   outflow is that fall run backward. Under a pull that falls no faster than 1 / r nothing falls from there, no path
 *   stands, and the flow keeps its own powers
 * - a ring (`from` and `to` one radius), or a disc with no viscosity or no thickness, does not drift: each particle
 *   turns on the field's circle at its own radius, its life its own
 * - `from`, `to`: the flow's radii; `unit`: one of them in the main hole's Schwarzschild radii; `spread`: the band's
 *   width in its radii; `mass`: the body's in the main hole's (also its Schwarzschild radius in that unit); `second`:
 *   seconds light takes to cross the main hole's Schwarzschild radius
 * - radius row: at radii evenly in their log from the farthest a particle of the band reaches to the photon sphere
 *   (inside which no circle stands and outside which a far camera's fall ends), the seconds and radians from the
 *   farthest, or a ring's turn a second. Time row: the radius in the flow's radii and the radians at times whose rest
 *   to the end, plus the rest at the end's last steps, are evenly spaced in their log, so the slow drift far out and
 *   the fast fall at the end are both read finely
 * - every particle runs one path from its birth's radius: one born where the band starts farther in reaches the photon
 *   sphere before its life ends and is gone there, as matter the hole takes is
 * - round a spinning hole (`spin`, a / M of the circles the flow keeps, below 0 against the hole's turn) the field is
 *   Kerr's in the spin's equator, by the knobs the step and the stars move by round one spinning body (bodyPull,
 *   kerrTurn, kerrClock: Relativity's share of Kerr's pull and of the hole's turn beyond space's own, Frame Drag's of
 *   space's turn and of its push, Far Clock's of Kerr's clock). A circle is where the pull turns the matter's speed
 *   round (spunCircle), its rate that speed's turn and the hole's turn of the place, so at nature's knobs Kerr's own,
 *   sqrt(G M) / (r^1.5 + a sqrt(G M)) by a far camera's clock. r_in, where those circles' L is least, is Kerr's last
 *   stable orbit (0.62 r_s going with a spin of 0.998, 4.5 against it); inside it matter keeps that L and plunges by
 *   the same field, its constants taken from its speed at each fine step's start as the step takes them, turning at L /
 *   r^2 and the hole's turn. Swirl 0 falls from rest at infinity with no L, at 2 G M / r (1 + a^2 / r^2) squared at
 *   nature's knobs, turned by the hole alone. The table ends at light's circle there (photonCircle). The main thread
 *   lays it when the spin changes, nothing a frame
 * - in a growing space (`growth`, the body's H r_s / c, growthOf of units.ts) the body's well is the grown one, as the
 *   step's and the stars' are. Round a body that does not spin Kottler's, the growth pushing matter out by H^2 r in the
 *   body's static frame (its circles, its plunge, and a Swirl 0 fall from rest at the turnaround radius), its clock the
 *   grown well's (holeWell), with the static space's stretch along the radius. Round a spin Kerr and de Sitter's
 *   geodesic in the hole's static frame, as the step's within the turnaround radius (kerrHeld, kerrPull, kerrTurn and
 *   kerrClock with GROWN of kerr_orbit.ts: Carter's R and Theta with Delta_r, Delta_theta and Xi), the push H^2 r with
 *   it. So the matter's pace by a far camera's clock is 0 at the grown horizon, not at r_s. The table reaches no
 *   farther out than the turnaround radius, past which space carries all away, nor nearer than the sphere the grown
 *   horizon takes at (noReturn); r_in is the first least L from the photon sphere out, past which the circles' L rises
 *   and falls to 0 at the turnaround radius
 * - a simplification (the operator's standing word of 09.12.2026, taken 13.12.2026), as the traced disc and the flow's
 *   light take it (the yes of 11.12.2026 over disc_heat.ts): a flow tilted out of the spin's equator runs on the
 *   circles of the equator's spin whose last stable orbit is that of its tilt (discSpin of lastOrbit, the flow's
 *   orbit[0]). It leaves out: a tilted orbit round a spin is a spherical orbit that swings in latitude, its rate round
 *   the axis not the equator's circle's, its plane precessing about the spin's axis (Lense and Thirring; a viscous disc
 *   warps into the equator near the hole, Bardeen and Petterson 1975). It holds exactly at Spin 0 and for a flow in the
 *   spin's equator going either way, and parts as Spin and the tilt grow, the edge staying Kerr's of the tilt. Nature's
 *   law would cost the table laid from the spherical orbits of the flow's tilt (Carter's R and Theta, a lay of some
 *   milliseconds on the main thread), and for the precession a turn of the flow's plane a frame, a new motion of every
 *   particle's place in the shader that no flow has yet
 */
export function layPath (
  flow: FlowSettings, from: number, to: number, spread: number, unit: number, mass: number, second: number, tuning: OrbitTuning,
  farClock: number, swirl: number, viscosity: number, thick: number, flare: number, spin = 0, growth = 0
): boolean {
  // Rounded to a millionth: the flow's tilt round the spin comes through the camera's turn (discAxisOfSpin), whose last
  // digits move with the camera and would lay the path anew each frame
  const spun = Math.round(spin * 1e6) / 1e6
  const asked = pathAsked
  asked[0] = from
  asked[1] = to
  asked[2] = spread
  asked[3] = unit
  asked[4] = mass
  asked[5] = second
  asked[6] = tuning.gravity
  asked[7] = tuning.gravityFalloff
  asked[8] = tuning.gravityRelativity
  asked[9] = farClock
  asked[10] = Math.sign(swirl)
  asked[11] = viscosity
  asked[12] = thick
  asked[13] = flare
  asked[14] = spun
  asked[15] = growth
  const key = flow.pathKey
  let same = true
  for (let i = 0; i < PATH_KEY; i++) {
    if (key[i] !== asked[i]) same = false
    key[i] = asked[i]
  }
  const pace = flow.pace
  if (same) return pace[3] > 0
  const track = flow.track
  const path = flow.path
  pace[1] = 0
  pace[2] = 0
  pace[3] = 0
  spunBody[0] = mass
  spunBody[1] = mass
  spunBody[2] = mass > 0 ? Math.min(Math.abs(spun), 1) : 0
  spunBody[5] = spun < 0 ? -1 : 1
  const spinning = spunBody[2] > 0
  // `taken`: the sphere the grown horizon takes at, in the body's own radii
  const own = mass > 0 && growth > 0 ? growth : 0
  pathGrowth.push = own > 0 ? (own / mass) * (own / mass) : 0
  pathGrowth.lift = own > 0 && !spinning ? turnaroundLift(own) : 0
  pathGrown[0] = 0
  let taken = 0
  if (own > 0 && spinning) {
    const grownWell = spunGrowth(spunBody[2], own)
    if (grownWell[2] > 0) {
      pathGrown[0] = own * own
      pathGrown[1] = grownWell[2]
      pathGrown[2] = grownWell[3]
      pathGrown[3] = grownWell[5]
    }
    taken = grownWell[5]
  } else if (own > 0) {
    taken = grownCapture(own)
  }
  const push = pathGrowth.push
  const least = Math.max(photonCircle(spinning ? spun : 0), taken) * mass
  const firstRadius = Math.max(from, FLOW_NEAREST)
  const first = firstRadius * unit
  const last = Math.max(to, FLOW_NEAREST) * unit
  // Half the band's width, a share of its middle (the shader's band)
  const reach = Math.max(spread, 0) / firstRadius * 0.5
  const still = swirl === 0
  const ring = Math.abs(Math.log(last / first)) <= 1e-6 || (!still && !(viscosity > 0 && thick > 0))
  if (still && (ring || !(tuning.gravityFalloff > 1))) return false
  // The turnaround radius, where the pull at rest, k / r^n past the body's radius (pathNewton), equals the push H^2 r
  const pullAt = Math.max(first, last, mass)
  const turnaround = push > 0 && tuning.gravityFalloff > -1 ?
    Math.pow(pathNewton(pullAt, mass, tuning) * Math.pow(pullAt, tuning.gravityFalloff) / push, 1 / (tuning.gravityFalloff + 1)) : Infinity
  const far = Math.min(ring ? first * (1 + reach) : Math.max(first, last) * (1 + reach) * 1.1, turnaround)
  const near = ring ? Math.max(first * Math.max(1 - reach, 0.05), least) : least
  if (!(far > near * 1.000001) || !(second > 0)) return false
  const logFar = Math.log(far)
  const logNear = Math.log(near)
  const logUnit = Math.log(unit)
  track[0] = logFar - logUnit
  track[1] = logNear - logUnit
  path.fill(0)
  flow.pathMade++
  const texelStep = (logNear - logFar) / (PATH_TEXELS - 1)
  const logStep = (logNear - logFar) / PATH_FINE
  pathLaid.far = far
  pathLaid.near = near
  pathLaid.logFar = logFar
  pathLaid.logStep = logStep
  pathLaid.unit = unit
  pathLaid.second = second
  pathLaid.mass = mass
  pathLaid.farClock = farClock
  pathLaid.tuning = tuning
  if (ring) {
    for (let i = 0; i < PATH_TEXELS; i++) path[i * 4 + 2] = circleTurn(Math.exp(logFar + i * texelStep), mass, tuning, farClock) / second
    track[2] = 0
    track[3] = 0
    pace[3] = 1
    return true
  }
  const relativity = tuning.gravityRelativity
  const falloff = tuning.gravityFalloff
  // r_in, where the circles' L is least; that L; the speed of sound there, by the matter's own clock
  let inner = near
  let held = 0
  let sound = 0
  if (!still) {
    let leastMomentum = Infinity
    if (push > 0) {
      // In a growing space the circles' L rises past r_in, peaks at the outer edge of the stable circles and falls to 0
      // at the turnaround radius, where the push holds what the pull does (Stuchlik and Hledik 1999): r_in is the first
      // least L from the photon sphere out
      for (let k = PATH_FINE; k >= 0; k--) {
        const r = Math.exp(logFar + k * logStep)
        const momentum = r * (spinning ? spunCircle(r, tuning) : circleAcross(r, mass, tuning))
        if (momentum < leastMomentum) {
          leastMomentum = momentum
          inner = r
        } else if (momentum > leastMomentum) {
          break
        }
      }
    } else {
      for (let k = 0; k <= PATH_FINE; k++) {
        const r = Math.exp(logFar + k * logStep)
        const momentum = r * (spinning ? spunCircle(r, tuning) : circularSpeed(r, pathNewton(r, mass, tuning), 1, relativity))
        if (momentum < leastMomentum) {
          leastMomentum = momentum
          inner = r
        }
      }
    }
    // Round a spin under knobs whose field holds no circle in the table's reach, no path stands
    if (!Number.isFinite(leastMomentum)) return false
    held = leastMomentum
    sound = heightAt(inner, first, thick, flare) * held / inner
  }
  // a as a length, in the main hole's Schwarzschild radii and in the body's own, which Kerr's constants are in
  const spinLength = 0.5 * spunBody[2] * mass
  const spinOwn = 0.5 * spunBody[2]
  // Radial speed squared at the last fine step's start, for a plunge's constants
  let alongBefore = sound * sound
  // A fall with no L: its radial speed squared, by its own clock. From rest at infinity, the work of Newton's pull,
  // round a spin with Relativity's share of Kerr's 3 a^2 E^2 / r^2 more. In a growing space from rest at the turnaround
  // radius R: less that work there and the push's, H^2 (R^2 - r^2), so Kottler's (dr / dtau)^2 = f(R) - f(r) at
  // nature's knobs, which a body's clock reads in the static space's stretch (pathStretch)
  const fallFrom = (r: number) => {
    const pull = pathNewton(r, mass, tuning)
    return spinning ? 2 * pull * r / (falloff - 1) + 6 * relativity * spinLength * spinLength * pull / (r * (falloff + 1)) : 2 * pull * r / (falloff - 1)
  }
  const fallTop = still && push > 0 ? fallFrom(turnaround) + push * turnaround * turnaround : 0
  // Round a spin in a growing space, Kerr and de Sitter's term of spin and growth in the same fall: from V's push a^2 K
  // / r^2 (GROWN of kerr_orbit.ts), K = a^2 (Xi E)^2 in the equator with no L, at Relativity's share. Xi E is the
  // energy of rest at the turnaround radius: (Xi E)^2 = Delta_r r^2 / A (grownHeld's root at rest)
  const fallRest = (() => {
    if (!(still && spinning && pathGrown[0] > 0)) return 0
    const at = turnaround / mass
    const a2 = spinOwn * spinOwn
    const deltaR = (at * at + a2) * (1 - pathGrown[0] * at * at) - at
    return Math.max(deltaR * at * at / ((at * at + a2) * (at * at + a2) - deltaR * a2), 0)
  })()
  const fallSpun = (r: number) => fallRest > 0 ?
    relativity * push * spinLength * spinLength * spinLength * spinLength * fallRest * (1 / (r * r) - 1 / (turnaround * turnaround)) : 0
  const stretch = pathStretch()
  // The path summed inward, a fine step at a time at its middle radius
  fineTime[0] = 0
  fineTurn[0] = 0
  let work = 0
  for (let k = 0; k < PATH_FINE; k++) {
    const outer = Math.exp(logFar + k * logStep)
    const inside = Math.exp(logFar + (k + 1) * logStep)
    const r = Math.sqrt(outer * inside)
    const step = outer - inside
    let speed: number
    let turn = 0
    if (still && spinning) {
      // From rest at infinity E = 1, speed squared 2 G M / r (1 + a^2 / r^2) at nature's knobs. In a growing space,
      // from rest at the turnaround radius, Kerr's constants are taken from that speed, as the step takes them
      // (kerrHeld)
      const speedSq = push > 0 ? Math.max(fallFrom(r) - fallTop + push * r * r + fallSpun(r), 0) : fallFrom(r)
      if (push > 0) {
        kerrHeld(r / mass, 0, 0, -Math.sqrt(speedSq), 0, 0, 0, 0, spunBody[5], spunBody[2], spunHeld, grownPath())
      } else {
        spunHeld[0] = 1
        spunHeld[1] = 0
        spunHeld[2] = spinOwn * spinOwn
        spunHeld[3] = 0
      }
      spunClock(r, tuning)
      const clock = 1 + farClock * (spunOut[2] - 1)
      speed = Math.sqrt(speedSq) * clock
      turn = spunOut[1] * clock
    } else if (still) {
      const speedSq = push > 0 ? Math.max(fallFrom(r) - fallTop + push * r * r, 0) : fallFrom(r)
      speed = Math.sqrt(speedSq) * (1 + farClock * (ownPace(pathWell(r, mass), speedSq * stretch, 0) - 1))
    } else if (r > inner) {
      turn = circleTurn(r, mass, tuning, farClock)
      const height = heightAt(r, first, thick, flare)
      const circling = circleRound
      speed = Math.min(1.5 * viscosity * height * height * circling / Math.max(1 - Math.sqrt(inner / r), 1e-9), height * circling)
    } else if (spinning) {
      // Inside r_in round a spin: Kerr's pull with the constants of the speed at the step's start (along, and r_in's L
      // across); its turn is L / r^2 and the hole's turn of its place
      const across = held / r
      spunField(r, Math.sqrt(alongBefore), across, tuning)
      const pull = spunOut[0] - held * held / (r * r * r)
      const middle = work + pull * (outer - r)
      work += pull * step
      const alongSq = sound * sound + 2 * Math.max(middle, 0)
      alongBefore = sound * sound + 2 * Math.max(work, 0)
      const clock = 1 + farClock * (spunOut[2] - 1)
      speed = Math.sqrt(alongSq) * clock
      turn = (across / r + spunOut[1]) * clock
    } else {
      // Inside r_in: E - V(r), the work of the pull and the turn from the edge in, with its L; in a growing space less
      // the push, H^2 r, Kottler's radial law exactly (its H^2 L^2 terms fall out), and the clock the grown well's
      const momentumSq = held * held
      const pull = pathNewton(r, mass, tuning) * (1 + 3 * relativity * momentumSq / (r * r)) - momentumSq / (r * r * r) - push * r
      const middle = work + pull * (outer - r)
      work += pull * step
      const alongSq = sound * sound + 2 * Math.max(middle, 0)
      const across = held / r
      const clock = 1 + farClock * (ownPace(pathWell(r, mass), alongSq * stretch, across * across) - 1)
      speed = Math.sqrt(alongSq) * clock
      turn = across / r * clock
    }
    const time = step / Math.max(speed, 1e-30)
    fineTime[k + 1] = fineTime[k] + time
    fineTurn[k + 1] = fineTurn[k] + turn * time
  }
  const whole = fineTime[PATH_FINE]
  const rest = Math.max(whole - fineTime[PATH_FINE - PATH_REST_STEPS], whole * PATH_REST_LEAST)
  if (!(whole > 0) || !Number.isFinite(whole)) {
    pace[3] = 0
    return false
  }
  for (let i = 0; i < PATH_TEXELS; i++) {
    path[i * 4] = fineTime[i * 4] * second
    path[i * 4 + 1] = fineTurn[i * 4]
  }
  const timeRow = PATH_TEXELS * 4
  let below = 0
  for (let j = 0; j < PATH_TEXELS; j++) {
    const left = (whole + rest) * Math.pow(rest / (whole + rest), j / (PATH_TEXELS - 1)) - rest
    const time = Math.min(Math.max(whole - left, 0), whole)
    while (below < PATH_FINE - 1 && fineTime[below + 1] < time) below++
    const gap = fineTime[below + 1] - fineTime[below]
    const share = gap > 0 ? Math.min(Math.max((time - fineTime[below]) / gap, 0), 1) : 0
    path[timeRow + j * 4] = Math.exp(logFar + (below + share) * logStep - logUnit)
    path[timeRow + j * 4 + 1] = fineTurn[below] + share * (fineTurn[below + 1] - fineTurn[below])
  }
  track[2] = whole * second
  track[3] = rest * second
  // A life runs the path from the first radius to the last, at the band's middle
  pace[1] = Math.abs(fineAt(fineTime, Math.max(last, near), logFar, logStep) - fineAt(fineTime, first, logFar, logStep)) * second
  pace[2] = last < first ? 1 : -1
  pace[3] = pace[1] > 0 ? 1 : 0
  return pace[3] > 0
}

/**
 * Texel `i` of the radius row of the path last laid (layPath), in doubles, into `out`: seconds and radians from the
 * farthest radius (floats in the table). The path's rates are read here: near the plunge two texels stand some 10^-5 of
 * the whole time apart, where a float's last digit is some 5% of that
 */
export function pathTexel (i: number, out: Float64Array) {
  out[0] = fineTime[i * 4] * pathLaid.second
  out[1] = fineTurn[i * 4]
  return out
}

/**
 * Into `out`: the radius (flow radii) and the radians turned since birth, the way the path runs, of a particle born at
 * `band` (a multiple of `first`, the flow's first radius in its radii) at `age` of its life, on the path layPath last
 * laid into `flow`; read off the fine path in doubles. pathAt of the flow vertex shader (line_shaders.ts) reads the
 * same off the table's two rows; the mirror row pathAt (scripts/mirrors/rows.mjs) holds the two together
 */
export function pathPlace (flow: FlowSettings, first: number, age: number, band: number, out: Float64Array) {
  const laid = pathLaid
  const born = Math.min(Math.max(band * first * laid.unit, laid.near), laid.far)
  const way = flow.pace[2]
  const span = flow.pace[1]
  if (way === 0) {
    out[0] = band * first
    out[1] = laid.tuning ? circleTurn(born, laid.mass, laid.tuning, laid.farClock) / laid.second * age * span : 0
    return out
  }
  const bornAt = fineAt(fineTime, born, laid.logFar, laid.logStep)
  const time = Math.min(Math.max(bornAt + way * age * span / laid.second, 0), fineTime[PATH_FINE])
  let below = 0
  let above = PATH_FINE
  while (above - below > 1) {
    const middle = (below + above) >> 1
    if (fineTime[middle] <= time) below = middle
    else above = middle
  }
  const gap = fineTime[below + 1] - fineTime[below]
  const share = gap > 0 ? Math.min(Math.max((time - fineTime[below]) / gap, 0), 1) : 0
  out[0] = Math.exp(laid.logFar + (below + share) * laid.logStep) / laid.unit
  out[1] = way * (fineTurn[below] + share * (fineTurn[below + 1] - fineTurn[below]) - fineAt(fineTurn, born, laid.logFar, laid.logStep))
  return out
}

/**
 * Moves the flow's clock on by `dt` seconds. The clock runs in lives, so a Life that changes along a film's track
 * changes how fast the particles go and never where they are.
 */
export function stepFlow (
  flow: FlowSettings, dt: number, brightness: number, count: number, from: number, to: number, spread: number,
  swirl: number, life: number, trail: number, size: number, thick: number, fall: number, falloff: number, flare: number, bell: number,
  arms: number, armWidth: number, armTurn: number, armPitch: number
) {
  flow.brightness = brightness
  flow.count = Math.min(Math.max(Math.floor(count), 0), FLOW_CAPACITY)
  const power = Math.max(fall, MIN_FALL)
  const turnPower = Math.max(falloff, 0)
  const first = Math.max(from, FLOW_NEAREST)
  flow.from = Math.pow(first, power)
  const last = Math.max(to, FLOW_NEAREST)
  flow.to = Math.pow(last, power)
  flow.spread = spread / first
  const seconds = Math.max(life, 0.01)
  // Swirl is turns a second at radius 1; the falloff carries it to the first radius
  flow.wound = swirl * seconds * Math.PI * 2 * Math.pow(first, -turnPower)
  const law = flow.law
  law[0] = 1 / power
  law[1] = turnPower
  law[2] = 1 - turnPower / power
  law[3] = 1 / first
  const shape = flow.shape
  shape[0] = Math.max(thick, 0)
  shape[1] = flare
  shape[2] = Math.min(Math.max(bell, 0), 1)
  flow.piece = trail / seconds / FLOW_SEGMENTS
  flow.seconds = seconds
  flow.arms = Math.max(Math.round(arms), 0)
  flow.armWidth = Math.min(Math.max(armWidth, 0), 1)
  flow.armTurn = armTurn * Math.PI / 180
  // Pitch: the angle between an arm and the circle it crosses, 90 a spoke, a galaxy's 10 to 25 degrees. Arms trail the
  // turn, so they wind against a positive Swirl
  const pitch = Math.min(Math.max(armPitch, 2), 90) * Math.PI / 180
  flow.armWind = pitch >= Math.PI / 2 - 1e-6 ? 0 : -(swirl < 0 ? -1 : 1) / Math.tan(pitch)
  flow.size = size
  const turn = flow.phase + dt / seconds
  const whole = Math.floor(turn)
  flow.phase = turn - whole
  flow.lives += whole
}

/**
 * `from`, `out`: nine numbers, row by row: two directions of the scene that span a plane, then the one it faces. Turns
 * `from` by `share` of the shortest turn that makes it face `face` (a unit direction of the scene), into `out`; facing
 * straight away from it, it turns over about its own first direction
 */
export function leanPlane (out: Float64Array, from: ArrayLike<number>, faceX: number, faceY: number, faceZ: number, share: number) {
  for (let slot = 0; slot < 9; slot++) out[slot] = from[slot]
  if (!(share > 0)) return
  const nowX = from[6]
  const nowY = from[7]
  const nowZ = from[8]
  let axisX = nowY * faceZ - nowZ * faceY
  let axisY = nowZ * faceX - nowX * faceZ
  let axisZ = nowX * faceY - nowY * faceX
  const sine = Math.hypot(axisX, axisY, axisZ)
  const cosine = nowX * faceX + nowY * faceY + nowZ * faceZ
  if (sine > 1e-9) {
    axisX /= sine
    axisY /= sine
    axisZ /= sine
  } else if (cosine > 0) {
    return
  } else {
    axisX = from[0]
    axisY = from[1]
    axisZ = from[2]
  }
  const angle = Math.atan2(sine, cosine) * Math.min(share, 1)
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  // Rodrigues' rotation
  for (let row = 0; row < 3; row++) {
    const x = from[row * 3]
    const y = from[row * 3 + 1]
    const z = from[row * 3 + 2]
    const along = (axisX * x + axisY * y + axisZ * z) * (1 - c)
    out[row * 3] = x * c + (axisY * z - axisZ * y) * s + axisX * along
    out[row * 3 + 1] = y * c + (axisZ * x - axisX * z) * s + axisY * along
    out[row * 3 + 2] = z * c + (axisX * y - axisY * x) * s + axisZ * along
  }
}

/**
 * Lays `flow`'s turn and plane for this frame. `base` (nine numbers as leanPlane's: the equator, or the plane the
 * equator leans to) is tipped by `tilt` radians, the side at `node` radians round it (from its x the way a positive
 * Swirl turns) rising against the way it faces, which seen straight on is toward the camera; then seen through `camera`
 * (nine numbers, row by row: scene direction j lands on camera axis i at [3i + j]). The flow's directions in the
 * `equator`'s own go to `plane`; where its centre stands there is the caller's
 */
export function turnFlow (
  flow: FlowSettings, base: ArrayLike<number>, equator: ArrayLike<number>, camera: ArrayLike<number>, tilt: number, node: number
) {
  // The tipping axis lies in the equator, a quarter turn behind the rising side, (cos, -sin) in the equator's x and y,
  // which goes to cos(tilt) of itself less sin(tilt) of the face
  const ax = Math.sin(node)
  const ay = Math.cos(node)
  const c = Math.cos(tilt)
  const s = Math.sin(tilt)
  const k = 1 - c
  const turn = flow.turn
  const plane = flow.plane
  for (let column = 0; column < 3; column++) {
    let p: number
    let q: number
    let r: number
    if (column === 0) {
      p = c + k * ax * ax
      q = k * ax * ay
      r = -s * ay
    } else if (column === 1) {
      p = k * ax * ay
      q = c + k * ay * ay
      r = s * ax
    } else {
      p = s * ay
      q = -s * ax
      r = c
    }
    const x = p * base[0] + q * base[3] + r * base[6]
    const y = p * base[1] + q * base[4] + r * base[7]
    const z = p * base[2] + q * base[5] + r * base[8]
    plane[column] = x * equator[0] + y * equator[1] + z * equator[2]
    plane[4 + column] = x * equator[3] + y * equator[4] + z * equator[5]
    plane[8 + column] = x * equator[6] + y * equator[7] + z * equator[8]
    turn[column * 3] = camera[0] * x + camera[1] * y + camera[2] * z
    turn[column * 3 + 1] = camera[3] * x + camera[4] * y + camera[5] * z
    turn[column * 3 + 2] = camera[6] * x + camera[7] * y + camera[8] * z
  }
}

export function shareFlow (
  flow: FlowSettings, liftPower: number, phaseSpread: number, liftRenew: number, fadeIn: number, fadeOut: number,
  dimmest: number, trailFade: number, nearFade: number, nearGone: number
) {
  flow.shape[3] = Math.max(liftPower, 0)
  const draw = flow.draw
  draw[0] = phaseSpread
  draw[1] = liftRenew >= 0.5 ? 1 : 0
  draw[2] = Math.max(fadeIn, MIN_EDGE)
  draw[3] = Math.max(fadeOut, MIN_EDGE)
  const style = flow.style
  style[0] = Math.min(Math.max(dimmest, 0), 1)
  style[1] = Math.max(trailFade, 0)
  const gone = Math.max(nearGone, MIN_NEAR)
  style[3] = gone
  style[2] = Math.max(nearFade, gone + MIN_NEAR)
}

export function resetFlow (flow: FlowSettings) {
  flow.phase = 0
  flow.lives = 0
}

// Four numbers, 0 to 1, for every particle of every flow: when in a life it is, where round the hole it appears, where
// across the band, how bright among the others. Each flow reads its own stretch of them. `seed` 0: the set in the code;
// any other a set of its own
export function createFlowSeeds (seed = 0): Float32Array {
  const random = createRandom(seed === 0 ? FLOW_SEED : FLOW_SEED ^ Math.imul(Math.round(seed), 0x9e3779b1))
  const seeds = new Float32Array(FLOW_SLOTS.length * FLOW_CAPACITY * FLOW_SEED_FLOATS)
  for (let i = 0; i < seeds.length; i++) seeds[i] = nextRandom(random)
  return seeds
}

// Four corners a quad: 0 at the piece's newer end or 1 at its older one, the side of the stroke, the piece's number
// from the particle back (a spare's among its instance's), 0
export function createFlowCorners (): Float32Array {
  const corners = new Float32Array(FLOW_VERTEX_COUNT * FLOW_CORNER_FLOATS)
  const quad = [0, -1, 1, -1, 0, 1, 1, 1]
  let offset = 0
  for (let quadAt = 0; quadAt < FLOW_SEGMENTS; quadAt++) {
    for (let corner = 0; corner < 4; corner++) {
      corners[offset] = quad[corner * 2]
      corners[offset + 1] = quad[corner * 2 + 1]
      corners[offset + 2] = quadAt
      offset += FLOW_CORNER_FLOATS
    }
  }
  return corners
}

// Two triangles a quad. The orbits' stretches take the first quad's (a stretch's first slice), their spares all
// FLOW_SEGMENTS, a spare each
export function createFlowIndices (): Uint16Array {
  const quads = FLOW_SEGMENTS
  const indices = new Uint16Array(quads * 6)
  const triangles = [0, 1, 2, 2, 1, 3]
  for (let quad = 0; quad < quads; quad++) {
    for (let corner = 0; corner < 6; corner++) indices[quad * 6 + corner] = quad * 4 + triangles[corner]
  }
  return indices
}

// Part of FrameInput (particle_renderer.ts); updateScene: whether the frame moves the scene
export interface FlowsLaid {
  flowSeed: number
  flows: FlowSettings[]
  updateScene: boolean
}

const flowStands = new Float64Array(3)
const flowMoves = new Float64Array(3)
const flowTurned = new Float64Array(3)

// A flow round a hole of a pair, carried with it as the light that shows it left it (`main`, `second`: HoleCarried of
// camera_pose.ts), by the share `around` it stands at that hole: seen turned as the hole is, its gas moving with the hole
// and its light climbing out of the other's well too (flowBeside of line_shaders.ts). `mainSize`, `secondSize`: the holes'
// r_s, CSS pixels at the pivot's depth, the second's 0 without one
function carryFlow (
  flow: FlowSettings, around: number, main: HoleCarried, second: HoleCarried, vanishX: number, vanishY: number, focal: number,
  mainSize: number, secondSize: number
) {
  const { carried, beside } = flow
  const own = around > 0 ? second : main
  const other = around > 0.5 ? main : second
  const share = Math.min(Math.abs(around), 1)
  flowStands[0] = (flow.x - vanishX) * flow.depth / focal
  flowStands[1] = (flow.y - vanishY) * flow.depth / focal
  flowStands[2] = flow.depth
  let speedSq = 0
  for (let i = 0; i < 3; i++) {
    flowMoves[i] = own.moves[i] * share
    speedSq += flowMoves[i] * flowMoves[i]
    carried[i] = flowMoves[i]
    beside[i] = other.stands[i] - flowStands[i]
  }
  carried[3] = -0.5 * Math.log2(1 - Math.min(speedSq, 0.999999))
  beside[3] = secondSize > 0 ? around > 0.5 ? mainSize : secondSize : 0
  carriedTurn(flowMoves, flowStands, flowTurned)
  for (let row = 0; row < 9; row += 3) turnBy(flowTurned, 1, flow.turn, row)
}

/**
 * A stage of advance (scene.ts): each flow's plane, the Kerr circle it turns on, its path under Gravity Pace (layPath),
 * its clock (stepFlow), where it is seen and the ring it feeds. Lengths are CSS pixels, `dt` seconds; `flowLeaned`,
 * `flowBase` and `flowAxis` are the scene's scratch, `flowOrbits` the flows' kept last orbits
 */
export function layFlows (
  frame: FlowsLaid, settings: StepSettings, state: SimulationSettings, hole: Spring2D, ringEnergy: RingEnergy, orbitTuning: OrbitTuning,
  equator: ArrayLike<number>, pairPlane: ArrayLike<number>, flowLeaned: Float64Array, flowBase: Float64Array, flowAxis: Float64Array,
  flowOrbits: Float64Array, shortSide: number, dt: number, shadowRadius: number, horizon: number, massShare: number,
  kickedX: number, kickedY: number, kickedZ: number, companionRadius: number, placeRadius: number, pivot: number, spin: number, spinTilt: number,
  spinAxis: number, companionSpin: number, companionSpinTilt: number, companionSpinAxis: number, lighter: number, aloneGrowth: number,
  ringFed: boolean, seenTurn: ArrayLike<number>, holeX: number, holeY: number, holeScale: number, companionScale: number,
  centreX: number, centreY: number, centreScale: number, mainCarried: HoleCarried, secondCarried: HoleCarried
) {
  // Flows turn round the main hole in its equator, each tipped by its Tilt and seen through the camera's turn (none
  // straight on), at the hole's present size; without a hole they keep the lattice's stand-in for its radius. Around
  // moves a flow to the centre a pair turns about and on to the second hole, whose radii it then takes, its plane
  // leaning toward the pair's orbit by Pair Plane as it goes; Face Camera leans it toward the camera's plane. As the
  // two overlap, the hole at the second's place grows to the one they leave (`placeRadius`, layKick), and the flow's
  // radii, pace and shift with it; once one (`companionRadius` 0) every flow turns round that hole, in the plane it lay
  // in. Their clocks run with the scene
  const flowUnit = shadowRadius > 0 ? horizon : state.gridLatticeUnit * shortSide
  // A flow measured in metres (its Metres above the lowest) takes its radius from Frame Size, so it keeps its true size
  // whatever the hole does
  frame.flowSeed = Math.round(state.flowSeed)
  for (let slot = 0; slot < FLOW_KEYS.length; slot++) {
    const keys = FLOW_KEYS[slot]
    const flow = frame.flows[slot]
    // Gravity Pace (layPath): lengths in the main hole's Schwarzschild radii (its shadow over SHADOW_RADII), times in
    // the time light takes to cross one (`light`: CSS pixels a 60 Hz frame). The shader takes Gravity Pace's share of a
    // particle's place from the path, the rest from the flow's powers; a life runs the same share of the path's seconds
    let life = state[keys.life]
    const inMetres = state[keys.metres] > FLOW_METRES_OFF
    const ownUnit = inMetres ? metresOnScreen(state[keys.metres], state.frameMetres, shortSide) : flowUnit
    const pace = state.flowGravity
    const around = companionRadius > 0 ? state[keys.pair] : -1
    const paceUnit = around > 0 ? ownUnit + (placeRadius - ownUnit) * around : ownUnit
    const towardPair = placeRadius > 0 ? Math.min(Math.max(state[keys.pair] + 1, 0), 1) : 0
    leanPlane(flowLeaned, equator, pairPlane[6], pairPlane[7], pairPlane[8], state.flowPairPlane * towardPair)
    leanPlane(flowBase, flowLeaned, seenTurn[6], seenTurn[7], seenTurn[8], state[keys.face])
    turnFlow(flow, flowBase, equator, seenTurn, state[keys.tilt] * DEGREE, state[keys.node] * DEGREE)
    // The hole its light is shifted round, the main one or the second; the second's radius is reached as Around reaches
    // it
    flow.hole = shadowRadius > 0 ? flowUnit + (around > 0 ? (placeRadius - flowUnit) * around : 0) : 0
    // Round a spin its gas is the traced disc's (flowLight) and layPath runs on its circles: Kerr's circle in the
    // equator whose last stable orbit is that of its tilt round that hole's spin (the second's once Around is past
    // halfway to it, as its radius mostly is). For a positive Swirl it turns anticlockwise about the axis against the
    // way its plane faces, as the traced disc's (discTurn), its heat Page and Thorne's from that edge. Each flow keeps
    // its own answer (flowOrbits), so three flows' tilts and the disc's do not outrun the two lastOrbit keeps
    const toSecond = around > 0.5
    const orbitSpin = flow.hole > 0 ? toSecond ? companionSpin : spin : 0
    const orbit = flow.orbit
    // The hole whose spin its gas takes (flowHoleKerr of line_shaders.ts)
    orbit[3] = toSecond ? 1 : 0
    if (orbitSpin > 0) {
      const sense = state[keys.swirl] < 0 ? -1 : 1
      for (let i = 0; i < 3; i++) flowAxis[i] = -sense * flow.turn[6 + i]
      discAxisOfSpin(flowAxis, toSecond ? companionSpinTilt : spinTilt, toSecond ? companionSpinAxis : spinAxis, flowAxis)
      const kept = 3 * slot
      if (flowOrbits[kept] !== orbitSpin || flowOrbits[kept + 1] !== flowAxis[2]) {
        flowOrbits[kept] = orbitSpin
        flowOrbits[kept + 1] = flowAxis[2]
        flowOrbits[kept + 2] = lastOrbit(orbitSpin, flowAxis[2])
      }
      const last = flowOrbits[kept + 2]
      orbit[0] = discSpin(last)
      orbit[1] = last
      orbit[2] = discHeatPeak(last)
    } else {
      orbit[0] = 0
      orbit[1] = LAST_ORBIT
      orbit[2] = 0
    }
    // A metres flow keeps its own Swirl and Life: the hole's pull is in CSS pixels and the flow's radius in them
    // follows Frame Size, so a Kepler pace would change with the zoom
    if (pace > 0 && state[keys.brightness] > 0 && !inMetres && settings.gravityStrength > 0 && settings.light > 0 && horizon > 0 && paceUnit > 0 && (massShare > 0 || around > 0)) {
      // The mass: the main body's, a planet's own; round the second hole its own, a hole's mass being its size. A lone
      // hole in a growing space is the comoving camera's lighter one the step pulls with, its H r_s / c the path's
      // (layPath takes its grown well)
      const paceMass = around > 0 ? massShare + (placeRadius / horizon - massShare) * around : massShare * lighter
      const schwarzschild = horizon / SHADOW_RADII
      const laid = layPath(
        flow, state[keys.from], state[keys.to], state[keys.spread], paceUnit / schwarzschild, paceMass, schwarzschild / settings.light / REFERENCE_FPS,
        orbitTuning, state.gravityFarClock, state[keys.swirl], state.flowViscosity, state[keys.thick], state[keys.flare], orbit[0],
        around <= -1 ? aloneGrowth : 0
      )
      flow.pace[0] = laid ? pace : 0
      // A ring turns its own life on its circles; a fall's life is the path's at Gravity Pace's share
      if (laid && flow.pace[2] === 0) flow.pace[1] = Math.max(life, 0.01)
      else if (laid) life += (flow.pace[1] - life) * pace
    } else {
      flow.pace[0] = 0
    }
    stepFlow(
      flow, frame.updateScene ? dt : 0, ownUnit > 0 ? state[keys.brightness] : 0, state[keys.count], state[keys.from], state[keys.to],
      state[keys.spread], state[keys.swirl], life, state[keys.trail], state[keys.size], state[keys.thick],
      state[keys.fall], state[keys.falloff], state[keys.flare], state[keys.bell], state[keys.arms], state[keys.armWidth], state.flowArmTurn, state[keys.armPitch]
    )
    shareFlow(
      flow, state.flowLiftPower, state.flowPhaseSpread, state.flowLiftRenew, state.flowFadeIn, state.flowFadeOut,
      state.flowDimmest, state.flowTrailFade, state.flowNearFade, state.flowNearGone
    )
    readSceneColor(flow.color, state[keys.color])
    let seenScale = holeScale
    flow.unit = ownUnit
    if (around <= -1) {
      flow.x = holeX
      flow.y = holeY
    } else if (around <= 0) {
      const share = around + 1
      flow.x = holeX + (centreX - holeX) * share
      flow.y = holeY + (centreY - holeY) * share
      seenScale = holeScale + (centreScale - holeScale) * share
    } else {
      flow.x = centreX + (settings.companionX - centreX) * around
      flow.y = centreY + (settings.companionY - centreY) * around
      seenScale = centreScale + (companionScale - centreScale) * around
      if (!inMetres) flow.unit = ownUnit + (placeRadius - ownUnit) * around
    }
    flow.depth = seenScale > 0 ? settings.focal / seenScale : -1
    carryFlow(
      flow, around, mainCarried, secondCarried, settings.vanishX, settings.vanishY, settings.focal, horizon * massShare / SHADOW_RADII,
      companionRadius / SHADOW_RADII
    )
    // Particles on Sheet: where the flow's centre stands from the main hole in the equator, CSS pixels at the hole's
    // distance
    if (settings.ride > 0) {
      const worldPerPixel = pivot / settings.focal
      const pairX = (hole.x - settings.vanishX + kickedX) * worldPerPixel
      const pairY = (hole.y - settings.vanishY + kickedY) * worldPerPixel
      const pairZ = pivot + kickedZ * worldPerPixel
      const toward = around <= -1 ? 0 : around <= 0 ? around + 1 : around
      const fromX = around <= 0 ? settings.holeWorldX : pairX
      const fromY = around <= 0 ? settings.holeWorldY : pairY
      const fromZ = around <= 0 ? settings.holeWorldZ : pairZ
      const toX = around <= 0 ? pairX : settings.companionWorldX
      const toY = around <= 0 ? pairY : settings.companionWorldY
      const toZ = around <= 0 ? pairZ : settings.companionWorldZ
      const offX = (fromX + (toX - fromX) * toward - settings.holeWorldX) / worldPerPixel
      const offY = (fromY + (toY - fromY) * toward - settings.holeWorldY) / worldPerPixel
      const offZ = (fromZ + (toZ - fromZ) * toward - settings.holeWorldZ) / worldPerPixel
      flow.plane[3] = equator[0] * offX + equator[1] * offY + equator[2] * offZ
      flow.plane[7] = equator[3] * offX + equator[4] * offY + equator[5] * offZ
      flow.plane[11] = equator[6] * offX + equator[7] * offY + equator[8] * offZ
    }
    // Matter ending inside captureRadius, where the field's is taken, lights the main hole's ring, by Ring Feed as the
    // field's would: a particle a life, each leaving what a captured particle leaves, uneven by Ring Flicker
    if (ringFed && frame.updateScene && around <= -1 && flow.brightness > 0 && state[keys.to] * ownUnit < settings.captureRadius) {
      feedRing(
        ringEnergy, flow.count / Math.max(life, 0.01) * dt * state.ringFeedCapture * Math.min(flow.brightness, 1) * state.flowRingFeed,
        state.flowRingFlicker
      )
    }
  }
}
