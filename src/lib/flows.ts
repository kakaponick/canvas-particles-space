// Flows: matter that is told where to go. A flow is a band of particles around the black hole that appear
// at one radius and leave at another, turning as they go: a ring where the two radii are the same, a fall
// from every side where they close in, a spiral with Swirl, an outflow where the second radius is the
// larger. Up to three stand in a scene at once, each with its own count, colour and motion.
// A particle of a flow has no state. Where it stands is worked out from its number and from how far the
// flow's clock has run, in the flow vertex shader, and its trail is the stretch of that same path it has
// just come along, drawn anew every frame. So a flow is whole in the first frame it is asked for, with
// nothing to gather and no history to play through, and it costs the main thread a few numbers a frame
// while it is on and nothing while it is off.
// The path is the textbook's by default: matter falling from rest far away keeps r^1.5 falling evenly with
// time, and matter in orbit turns at a rate that falls as r^-1.5, Kepler's law; Fall Power and Turn Falloff
// set the two powers of each flow. Under Gravity Pace the path is the field's own instead (layPath): a table of
// it laid on the main thread when its knobs change, which the shader reads in place of the two powers.
// The particles' own numbers are a static buffer, made the first time a flow is shown; the pieces of a
// trail are a second one, shared by every particle. They are drawn into the layer the orbits' traces live
// in, which the composite pass reads through the lens, so a flow behind the hole is bent by it and the
// shadow covers it.
// A flow lies in the main hole's equator, the plane a real disc settles into, turned from it toward the
// camera's plane by Face Camera and, round a pair, toward the pair's orbit by Pair Plane, tipped out of it by
// its Tilt toward its Node, and is a disc of its Thickness: orbits each tipped a little, a particle's height its
// own share of that thickness times its radius times the sine of its turn round the hole plus a phase of its
// own; Bell and Flare reshape it, and the shared Height Power, Phase Spread and Redraw Each Life say how those
// shares are drawn.
// With Particles on Sheet a flow lies on the sheet (RIDE_GLSL in sheet_glsl.ts), a flow
// that ends inside the horizon lights the photon ring, and Around sets a flow round the second black hole
// or the centre the two turn about.
import { GROWN, circleSpeed, kerrClock, kerrHeld, kerrTurn, lastOrbit } from './kerr_orbit'
import { circularSpeed } from './orbit_age'
import { STRETCH_FLOATS, TRACE_CAPACITY, bodyPull, ownPace, type OrbitTuning } from './orbiters'
import { createRandom, nextRandom } from './random'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import { DEGREE, LAST_ORBIT, PHOTON_SPHERE, REFERENCE_FPS, SHADOW_RADII, grownCapture, holeWell, spunGrowth, turnaroundLift } from './units'
import { discHeatPeak, discSpin } from './disc_heat'
import { discAxisOfSpin } from './disc_kerr'
import { feedRing, type RingEnergy } from './ring_energy'
import type { Spring2D } from './black_hole_motion'
import type { StepSettings } from './particle_simulation'
import type { SimulationSettings } from './simulation_presets'

export const FLOW_SLOTS = ['A', 'B', 'C'] as const
export type FlowSlot = typeof FLOW_SLOTS[number]

// The most particles one flow holds, and the pieces a particle's trail is drawn in
export const FLOW_CAPACITY = 40000
export const FLOW_SEGMENTS = 12
// The most slices a piece of a line is cut into where the holes' rays sweep its image round a ring (pieceSlice
// in line_shaders.ts): a piece's path turns less than half a turn round a centre on the picture, and a slice a
// twenty-fourth of a turn at most (SLICE_TURN), so twelve
export const MOST_SLICES = 12
// The slices a piece of a trail (a flow's, or FLOW_SEGMENTS stretches of the stars' traces) takes first where its
// trail is given fewer spares than its pieces ask (shareSlices in line_shaders.ts): four keep each under the eighth
// of a turn past which a straight slice would cut across the shadow (rayTorn, a sixth)
export const PIECE_SLICES = 4
// The slices past one a piece that a flow draws for its pieces whose image sweeps, at each image, a particle's
// share of them: a trail asks what its pieces' turns ask (trailCuts in line_shaders.ts), the asks are summed
// across the flow, and the spares are drawn in one draw of this many a particle, each finding its trail and piece
// by that sum, a spare past the sum leaving at once (flowLookupVertexShaderSource). Where the flow asks more in all,
// each trail is given its share of them, which it hands to its pieces as shareSlices says.
// A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision
// is taken as recommended), 13.12.2026, F39 of docs/physics_plan.md: FLOW_SPARES a particle. What it leaves out:
// a flow whose trails ask more than FLOW_SPARES spares a particle at an image draws each trail with its share of
// them, every piece at least as finely as a star's stretch where the share reaches that. Where it stops holding:
// past what a thin disc seen edge on asks; the Traced Disc preset's flow asks 3.2 a particle at the primary image and
// 6.2 at the second at its own pitch, 6.0 and 11.5 a degree from edge on, and more as it is wider, by the sectors of its
// width round the ring (roundCuts, whose own simplification stands over roundSlice): at Size 3 5.1 and 9.3, and 8.0 and
// 15.1 a degree from edge on; at Size 10 10.9 and 18.9; at Size 30 27.6 and 45.1. What nature's law would cost: a draw
// of every particle's 132 spares, some 118 us a frame each on the preset (RTX 3070, 1080p), every one of them
// drawn whether asked or not, since WebGL2 has no draw whose count the card finds
export const FLOW_SPARES = 12
export const FLOW_SEED_FLOATS = 4
export const FLOW_CORNER_FLOATS = 4
// A piece is a quad of four corners drawn as two triangles by six indices: the vertex shader, which places
// every corner along the flow's path and through the holes' rays, runs for four corners a piece, not six. A
// particle's draw takes its pieces' quads, each its piece's first slice; the spares' draw takes the same quads,
// FLOW_SEGMENTS spares an instance
export const FLOW_VERTEX_COUNT = FLOW_SEGMENTS * 4
export const FLOW_INDEX_COUNT = FLOW_SEGMENTS * 6
// What the pass that cuts a line's trails keeps of each (trailCuts, orbitCutVertexShaderSource): each piece's turn
// round the centre at both images and what the trail asks past one slice a piece at each, two numbers left over
export const FLOW_TURN_FLOATS = 28
// A flow's trail keeps how long ago the light of each image left each of its points too (seenEnd), the
// FLOW_SEGMENTS + 1 points of an image after the other's: the first two in the two numbers left over, the rest
// after them. Its corners read them, so a point's light time is solved once a frame and not at each corner drawn
export const FLOW_KEPT_FLOATS = FLOW_TURN_FLOATS - 2 + 2 * (FLOW_SEGMENTS + 1)
// The stars' traces are cut the flows' way, FLOW_SEGMENTS stretches a trail in the order they are drawn, oldest
// first (orbitCutVertexShaderSource in line_shaders.ts), and draw ORBIT_SPARES spares a trail at each image.
// A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision
// is taken as recommended), 13.12.2026, F39 of docs/physics_plan.md: ORBIT_SPARES a trail. What it leaves out:
// traces whose stretches ask more than ORBIT_SPARES spares a trail at an image draw each trail of them with its
// share, every stretch at least as finely as PIECE_SLICES where the share reaches that. Where it stops holding:
// traces asking more than one spare a stretch at an image in all; 128 stars at Trail 10 and Orbit Size 3 seen 10
// degrees above their plane ask 0.07 a stretch at the primary image and 0.13 at the second (5 134 and 9 755 of 76 800,
// lab.mjs at 720p), 16 at Trail 3 0.29 and 0.54. A trace seen near edge on asks the sectors of its width round the
// ring too (roundCuts): 48 stars 3 degrees from it ask 0.18 and 0.23 a stretch at Star Size 8, 0.64 and 1.09 at 40, 3.1
// and 3.9 at 100, where its sectors are wider and its image the same to a fifth of a pixel. What nature's law would cost: every stretch's eleven spares drawn,
// some 65 us a frame for each spare a stretch at 128 stars and Trail 10 (RTX 3070, 1080p: F24's three more quads a stretch took 179 and 192), whether asked or not,
// since WebGL2 has no draw whose count the card finds
export const ORBIT_SPARES = 12
// The most trails the table is laid for: a flow's particles, or the stars' longest traces cut into trails
export const LOOKUP_TRAILS = Math.max(FLOW_CAPACITY, Math.ceil(TRACE_CAPACITY / FLOW_SEGMENTS))
// The sum of the trails' asks is made by passes of points that each add RADIX numbers apart by a stride, the
// stride RADIX times longer each pass (flowScanVertexShaderSource), so a flow of 30 000 takes five passes. The
// numbers a pass reads before the first trail are zeros the buffers hold ahead of it: the cuts' buffer
// RADIX - 1 trails, the sums' (RADIX - 1) times the longest stride LOOKUP_TRAILS takes
export const FLOW_SCAN_RADIX = 8
export const FLOW_CUT_AHEAD = FLOW_SCAN_RADIX - 1
let longestStride = 1
while (longestStride * FLOW_SCAN_RADIX < LOOKUP_TRAILS) longestStride *= FLOW_SCAN_RADIX
export const FLOW_SCAN_AHEAD = (FLOW_SCAN_RADIX - 1) * longestStride
// The halvings a spare finds its trail in (spareOf): as many as reach LOOKUP_TRAILS
export const LOOKUP_HALVINGS = Math.ceil(Math.log2(LOOKUP_TRAILS + 1))
// The table a spare finds its trail in (flowLookupVertexShaderSource), a texel a trail in each of its bands of
// FLOW_LOOKUP_ROWS rows: in the first three (CUT_TEXELS) a flow's particle's own numbers, its pieces' slices at both
// images, and the sums of the spares given up to it and its own; in the rest what a flow's corners read, how long ago
// each point's light left it (FLOW_KEPT_FLOATS, from its asks on). A trail's texel stands at its number's remainder by
// FLOW_LOOKUP_WIDTH across, the rest down its band. Below the bands the stars' stretches as the ring of traces holds them (STRETCH_TEXELS a
// stretch, RECORDS_ACROSS a row, a stretch's place in the ring its number), which a spare of a trace reads its
// stretch from. Its texels are 32-bit words, each number's bits, so a stretch's half floats come as they were kept
export const CUT_TEXELS = 3
export const LEFT_TEXELS = (FLOW_KEPT_FLOATS - FLOW_TURN_FLOATS) / 4 + 1
// Of those, the texels that hold the first image's points, all a flow drawn at one image reads (the traced disc's map)
export const LEFT_FIRST = Math.ceil((2 + FLOW_SEGMENTS + 1) / 4)
export const FLOW_LOOKUP_TEXELS = CUT_TEXELS + LEFT_TEXELS
export const FLOW_LOOKUP_WIDTH = 1024
export const FLOW_LOOKUP_ROWS = Math.ceil(LOOKUP_TRAILS / FLOW_LOOKUP_WIDTH)
export const FLOW_LOOKUP_HEIGHT = FLOW_LOOKUP_ROWS * FLOW_LOOKUP_TEXELS
// Below the bands, Gravity Pace's paths (layPath), two rows a flow, FLOW_LOOKUP_WIDTH texels a row: the first by
// the radius, the second by the time; the stretches stand below them, from RECORDS_FROM. They share the lines'
// table because every unit is taken (G18 of docs/physics_plan.md): the flows read it already, so the paths cost
// no unit and no binding
export const PATH_TEXELS = FLOW_LOOKUP_WIDTH
export const PATH_FLOATS = 2 * PATH_TEXELS * 4
export const PATHS_FROM = FLOW_LOOKUP_HEIGHT
export const RECORDS_FROM = PATHS_FROM + 2 * FLOW_SLOTS.length
// The numbers a flow's path is laid from (layPath)
const PATH_KEY = 16
export const STRETCH_TEXELS = STRETCH_FLOATS / 4
export const RECORDS_ACROSS = FLOW_LOOKUP_WIDTH / STRETCH_TEXELS
// The nearest the hole's centre a flow is followed to, in black hole radii: an orbit's rate has no end there
const FLOW_NEAREST = 0.05
// The least fall power, share of a life to appear or leave in, and share of the hole's distance a near fade
// spans: below them the shader's powers and smoothsteps have no answer
const MIN_FALL = 0.05
const MIN_EDGE = 0.001
const MIN_NEAR = 0.001
// Lengths in metres, as base-10 logarithms: the frame's short side (Frame Size, frameMetres) and one radius of
// a flow measured in metres (its Metres), from below the Planck length to past the Big Bang's horizon. A flow
// at the lowest Metres is measured as before, in the hole's radii, or Lattice Unit with no hole
export const METRES_LOWEST = -36
export const METRES_HIGHEST = 28
export const FLOW_METRES_OFF = METRES_LOWEST

// A thing measured in metres keeps its unit within these multiples of the frame's short side, where float
// arithmetic holds
const MIN_METRE_UNIT = 1e-6
const MAX_METRE_UNIT = 1e6

/** CSS pixels to a length of 10^`metres` metres in a frame whose short side is `shortSide` of them and 10^`frameMetres` metres. */
export const metresOnScreen = (metres: number, frameMetres: number, shortSide: number) =>
  shortSide * Math.min(Math.max(Math.pow(10, metres - frameMetres), MIN_METRE_UNIT), MAX_METRE_UNIT)
// What sets the particles' own numbers at Flow Seed 0, whatever the film's seed, so a flow is the same
// picture in every film until Flow Seed picks another set
const FLOW_SEED = 0x5f10e5

// The numeric settings of one flow, by the end of their keys: `flowA` is its brightness, `flowACount` how
// many particles it holds, and so on
const FLOW_PARTS = [
  '', 'Count', 'From', 'To', 'Spread', 'Swirl', 'Life', 'Trail', 'Size', 'Pair', 'Tilt', 'Node', 'Thick',
  'Fall', 'Falloff', 'Face', 'Flare', 'Bell', 'Arms', 'ArmWidth', 'ArmPitch', 'Metres'
] as const
type FlowPart = typeof FLOW_PARTS[number]
export type FlowSliderKey = `flow${FlowSlot}${FlowPart}`
export type FlowColorKey = `flow${FlowSlot}Color`
// The settings every flow shares: how a flow round a pair turns toward the pair's orbit, how a particle's
// share of the disc's height and its orbit's phase are drawn, how it fades in and out, how its brightness
// spreads, how its trail dims, how near the camera it fades, which set of numbers its particles start
// from, what it leaves in the photon ring, and how far its pace is the pull's (Gravity Pace)
export const FLOW_SHARED_KEYS = [
  'flowPairPlane', 'flowLiftPower', 'flowPhaseSpread', 'flowLiftRenew', 'flowFadeIn', 'flowFadeOut', 'flowDimmest',
  'flowTrailFade', 'flowNearFade', 'flowNearGone', 'flowSeed', 'flowRingFeed', 'flowRingFlicker', 'flowGravity', 'flowViscosity', 'flowArmTurn'
] as const
export type FlowSharedKey = typeof FLOW_SHARED_KEYS[number]
export type FlowState = Record<FlowSliderKey, number> & Record<FlowColorKey, string> & Record<FlowSharedKey, number>

// A new flow, until it is told otherwise, is off, and once lit a fall into the hole from twelve radii in
// the hole's equator, a disc whose half height is 6% of its radius, as a thin disc's is, on the textbook's
// path: r^1.5 falling evenly, turning at Kepler's r^-1.5
const FLOW_DEFAULTS: Record<FlowPart, number> = {
  '': 0, Count: 6000, From: 12, To: 1, Spread: 4, Swirl: 0.3, Life: 6, Trail: 0.4, Size: 1.5, Pair: -1, Tilt: 0, Node: 0, Thick: 0.06,
  Fall: 1.5, Falloff: 1.5, Face: 0, Flare: 1, Bell: 0, Arms: 0, ArmWidth: 0.35, ArmPitch: 90, Metres: FLOW_METRES_OFF
}
// The shared settings: in the main hole's equator round a pair too; a height share drawn evenly from 0 to the
// whole, a phase all the way round, both anew each life; 6% of a life to appear and to leave; 40% to 100% of
// the flow's brightness; a trail dimming as the square of what is left of it; fading near the camera from half the
// hole's distance, gone at a fifth; the one set of numbers; a particle a life to the ring, each direction a
// half to one and a half times its even share; each flow's pace its own Swirl and Life; under Gravity Pace a disc's
// viscosity of alpha 0.1, the fully ionised disc's of the dwarf novae's outbursts (King, Pringle and Livio 2007)
const FLOW_SHARED_DEFAULTS: Record<FlowSharedKey, number> = {
  flowPairPlane: 0, flowLiftPower: 1, flowPhaseSpread: 1, flowLiftRenew: 1, flowFadeIn: 0.06, flowFadeOut: 0.06, flowDimmest: 0.4,
  flowTrailFade: 2, flowNearFade: 0.5, flowNearGone: 0.2, flowSeed: 0, flowRingFeed: 1, flowRingFlicker: 0.5, flowGravity: 0, flowViscosity: 0.1, flowArmTurn: 0
}
export const FLOW_DEFAULT_COLORS: Record<FlowSlot, string> = { A: '#ffd9a8', B: '#a8d4ff', C: '#ff8fb8' }

// The keys of one flow's settings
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

// The flows' settings as the store first holds them
export function createFlowState (): FlowState {
  const state = {} as FlowState
  for (const slot of FLOW_SLOTS) {
    for (const part of FLOW_PARTS) state[`flow${slot}${part}`] = FLOW_DEFAULTS[part]
    state[`flow${slot}Color`] = FLOW_DEFAULT_COLORS[slot]
  }
  for (const key of FLOW_SHARED_KEYS) state[key] = FLOW_SHARED_DEFAULTS[key]
  return state
}

// One flow as the renderer draws it. Radii are in black hole radii
export interface FlowSettings {
  // Brightness of its particles; 0 draws nothing
  brightness: number
  // How many particles it draws, FLOW_CAPACITY at most
  count: number
  // The radius its matter appears at and the one it leaves at, each to the power Fall Power, which is what
  // falls evenly with time; and the width of the band it appears in, as a share of the first radius
  from: number
  to: number
  spread: number
  // Radians a particle at the first radius turns in the seconds of a life
  wound: number
  // The path's law: one over the fall's power, the turn's falloff, one less their ratio (the power the
  // turn's rate is summed along the fall with), and one over the first radius, which the disc flares from
  law: Float32Array
  // How far the flow's clock has run, in lives: the share of the life now running and the whole lives before
  phase: number
  lives: number
  // The share of a life one piece of a trail spans
  piece: number
  // The seconds a life spans, which the light's time from each place is counted in (F4: seenEnd in line_shaders.ts)
  seconds: number
  // Width of a stroke, in CSS pixels
  size: number
  // The disc's half height as a share of the radius at the first radius, the power of the radius it grows
  // with past there (1 holds it a share of the radius), the share of a bell in the draw of its heights, and
  // the power the even draw of a particle's share of the height is bent by
  shape: Float32Array
  // The draws the flows share: the share of a full turn an orbit's phase is drawn over, whether a life
  // draws anew (1) or a particle keeps its draws (0), the shares of a life to appear and to leave
  draw: Float32Array
  // The light the flows share: the dimmest a particle is drawn among its flow's, the power its trail dims
  // by, and the shares of the hole's distance a stroke starts to fade at and is gone at
  style: Float32Array
  // Where the camera sends the flow's own three directions, three numbers each: the two that span its
  // plane (its x and y, y down the screen as the scene's is) and the one the plane faces. Seen straight on
  // they are the directions themselves
  turn: Float32Array
  // Particles on Sheet: where a place of the flow (its own three directions) falls in the main hole's
  // equator, row by row: along its first direction, its second and the height off it, each with where the
  // flow's centre stands that way from the main hole (CSS pixels at the hole's distance) last
  plane: Float32Array
  color: SceneColor
  // What it turns round, on the screen in CSS pixels, CSS pixels in one of its radii, and that
  // point's distance from the camera in CSS pixels (below 0: behind the camera, the flow is not drawn)
  x: number
  y: number
  unit: number
  depth: number
  // The shadow's radius of the hole it turns about, CSS pixels, which its light's shift is taken round (0: none)
  hole: number
  // Its gas round that hole as the traced disc's (flowLight): the spin a / M of the equator's disc whose last
  // stable orbit is that of the flow's tilt round the hole's spin, signed by the way the flow turns (discSpin of
  // disc_heat.ts; 0 round a hole that does not spin), that orbit in Schwarzschild radii, and the log2 of its
  // hottest ring's flux (discHeatPeak); and 1 while that hole is the second, 0 the main one
  orbit: Float32Array
  // The share of it the traced disc draws (0 = none): its light goes to the disc's map at full brightness and
  // that share of it is read along the paths of light, the rest is drawn as strokes as before
  traced: number
  // Spiral arms: how many a particle is born on (0 = anywhere round the band), and the share of the gap
  // between two arms an arm is wide at half its density, thinning past it to both sides (1 = evenly round, no arms)
  arms: number
  armWidth: number
  // Radians the first arm stands at, the way a positive Swirl turns, from the flow's own first direction
  armTurn: number
  // Radians an arm turns by over an e-fold of radius, the way the flow turns (0 = a straight spoke): a
  // logarithmic spiral that trails the turn, as a galaxy's arms do
  armWind: number
  // Gravity Pace's path (layPath): its share of the place (0: the powers alone, no table read), the seconds a life
  // spans along it, which way it runs (1 in, -1 out, 0 a ring that turns on its circles); then its table's reach, the
  // logs of its farthest and nearest radii in the flow's radii, the seconds from the one to the other, and the
  // seconds the time row's evenly spaced logarithms rest on, in doubles as layPath works them out (the card's
  // uniform takes each as its float)
  pace: Float32Array
  track: Float64Array
  // The table, PATH_FLOATS numbers (its two rows), and a count of the times it was laid, which tells the renderer to
  // send it again; what it was laid from (layPath's key)
  path: Float32Array
  // The table's numbers as the words the texture takes (the same bytes)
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
    color: createSceneColor(), x: 0, y: 0, unit: 1, depth: 1, hole: 0, orbit: new Float32Array([0, LAST_ORBIT, 0, 0]), traced: 0, arms: 0, armWidth: 1, armTurn: 0, armWind: 0,
    pace: new Float32Array(4), track: new Float64Array(4), path, pathWords: new Uint32Array(path.buffer), pathMade: 0, pathKey: new Float64Array(PATH_KEY).fill(Number.NaN)
  }
}

// The fine steps Gravity Pace's path is summed over (layPath), evenly in the log of the radius: four between two
// texels of its radius row. What frame time holds: the sum runs on the main thread when a knob of the path changes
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
// The path last laid, which pathPlace reads with the fine steps: its farthest and nearest radii (r_s), the log of
// the farthest and of a fine step, the flow's radius and the seconds of r_s / c, and the body and knobs a ring's
// circles are worked from
const pathLaid = { far: 1, near: 1, logFar: 0, logStep: 0, unit: 1, second: 1, mass: 1, farClock: 0, tuning: null as OrbitTuning | null }
// The growing space the path last laid stands in (layPath's `growth`, E38 of docs/physics_plan.md): the growth's push
// (H r_s / c)^2 in the main hole's Schwarzschild radius, 0 with none; round a body that does not spin how far its
// turnaround radius stands past the photon sphere in its own Schwarzschild radii (turnaroundLift, holeWell's), 0 with
// none; round a spin Kerr and de Sitter's static frame as kerrHeld, kerrPull, kerrTurn and kerrClock take it (GROWN of
// kerr_orbit.ts: (H r_s / c)^2 in the body's own radius, the turnaround radius on the axis, the top and the sphere the
// grown horizon takes at: spunGrowth of units.ts), its [0] 0 with none
const pathGrowth = { push: 0, lift: 0 }
const pathGrown = new Float64Array(GROWN)
// That frame while the path stands in it, else none
const grownPath = () => pathGrown[0] > 0 ? pathGrown : undefined

// The field's pull at `r` from a body of `mass` that does not spin, on what stands still there (bodyPull, the
// stars' law and the step's: Gravity and Pull Falloff; Relativity's term asks a speed across the radius)
function pathNewton (r: number, mass: number, tuning: OrbitTuning) {
  pathBody[0] = mass
  pathBody[1] = mass
  bodyPull(r, 0, 0, 0, 0, 0, pathBody, pathHeld, tuning, pathPull)
  return -pathPull[0]
}

// The square of the rate a clock at rest `r` from a body of `mass` that does not spin keeps against the camera's:
// 1 - r_s / r, and in a growing space Kottler's well over its value at the turnaround radius (holeWell), 0 at the
// grown horizon, where a far camera sees the path's pace end
const pathWell = (r: number, mass: number) => pathGrowth.lift > 0 ? holeWell(r / mass, pathGrowth.lift) : 1 - mass / r

// In a growing space, how much longer Kottler's static space is along the radius within the turnaround radius: 1 /
// f_0, f_0 = lift / R the top of g_tt, by which a speed along the radius counts more in a body's clock (the stars'
// paceAt, wellTop of step_laws.ts); 1 with no growth
const pathStretch = () => pathGrowth.lift > 0 ? (PHOTON_SPHERE + pathGrowth.lift) / pathGrowth.lift : 1

// The turn, radians in r_s / c of the far camera's time, of the field's matter on its circle at `r`: its own
// speed there (circularSpeed, with Relativity's term), at Far Clock's share of the pace of its own clock. Round a
// spin (spunBody) Kerr's circle in the spin's equator by the same knobs (spunCircle). In a growing space the growth
// pushes it out by H^2 r: in Kottler's metric a circle's r dphi / dtau squared is (G M / r - (H r)^2) / (1 - 3 G M /
// (c^2 r)) exactly, Relativity's term the mass's alone, so Newton's term is taken less the push and the share is
// Newton's own; and its clock is the grown well's. Its speed round by the same clock, what a thin disc's drift is a
// share of, into circleRound: r times the turn with no spin, and round a spin the speed through space itself, Kerr's
// L / r, with none of space's own turn, which near a spin of 0.998's last stable orbit is some nine tenths of r times
// the turn (there r dphi / dtau is 5.6 c, L / r 0.57 c)
let circleRound = 0
function circleTurn (r: number, mass: number, tuning: OrbitTuning, farClock: number) {
  if (spunBody[2] > 0) {
    // Where the field holds no circle (a ring inside light's), Kerr's speed of one a tenth of the way out from it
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

// The speed round (r dphi / dtau, c) of the field's circle `r` out from a body of `mass` that does not spin
// (circularSpeed); in a growing space Newton's term less the push, H^2 r times r, over 1 less Relativity's share of
// Newton's own, Kottler's (circleTurn says why), 0 at the turnaround radius
function circleAcross (r: number, mass: number, tuning: OrbitTuning) {
  const push = pathGrowth.push
  if (!(push > 0)) return circularSpeed(r, pathNewton(r, mass, tuning), 1, tuning.gravityRelativity)
  const newton = r * pathNewton(r, mass, tuning)
  return Math.sqrt(Math.max(newton - push * r * r, 0) / Math.max(1 - 3 * tuning.gravityRelativity * newton, 0.1))
}

// Round a spin the field's matter in the spin's equator, as the step and the stars move it round one spinning body
// (bodyPull, kerrTurn and kerrClock, orbiters.ts): the body in the flow's own frame, its mass, its Schwarzschild
// radius, the spin a / M of the circles the flow keeps (layPath's `spin`, its size) and the axis it spins about,
// along the flow's own (0, 0, 1) where the flow goes with it and against it where not; Kerr's constants of the matter
// there, its turn and its clocks
const spunBody = new Float64Array([0, 0, 0, 0, 0, 1])
const spunHeld = new Float64Array(4)
const spunTurned = new Float64Array(2)
const spunClocks = new Float64Array(2)
// What spunField gives: the pull toward the body, the hole's turn of the place about the flow's own axis (radians in
// r_s / c of the matter's time; in the equator s is its own time), and its own clock's pace against a far camera's
const spunOut = new Float64Array(3)

// The pull on matter `r` out in the spin's equator (r_s) moving in at `along` and round the way the flow turns at
// `across` (Kerr's w, c), with the constants that speed holds there, into spunOut[0]; in a growing space Kerr and de
// Sitter's, its constants and its terms of the spin and the growth, less the growth's push, H^2 r (pathGrowth)
function spunPull (r: number, along: number, across: number, tuning: OrbitTuning) {
  const inSize = 1 / spunBody[1]
  // The place (r, 0, 0) in the flow's own frame, where the way round is its y
  kerrHeld(r * inSize, 0, 0, -along, across, 0, 0, 0, spunBody[5], spunBody[2], spunHeld, grownPath())
  bodyPull(r, 0, 0, -along, across, 0, spunBody, spunHeld, tuning, pathPull, grownPath())
  spunOut[0] = -pathPull[0] - pathGrowth.push * r
}

// The turn and the clock at that place with the constants spunHeld holds (spunPull's, or a fall's from rest), into
// spunOut[1] and spunOut[2]: Frame Drag's share of space's own turn, falling by Drag Falloff's powers more, and
// Relativity's of the rest (turnRate of orbiters.ts), signed by the way the flow turns; Kerr's dtau / dt, in a
// growing space Kerr and de Sitter's turn and clock in the hole's static frame (kerrTurn's and kerrClock's grown)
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

// The pull, turn and clock of matter `r` out moving at `along` and `across` (spunPull, spunClock)
function spunField (r: number, along: number, across: number, tuning: OrbitTuning) {
  spunPull(r, along, across, tuning)
  spunClock(r, tuning)
}

// How far the pull misses what turns matter `r` out round at `across` on a circle: the pull is what turns that
// speed's way round at its own rate, across^2 / r, while the hole's turn moves the place and the speed together and
// asks for nothing
function circleMiss (r: number, across: number, tuning: OrbitTuning) {
  spunPull(r, 0, across, tuning)
  return across * across - r * spunOut[0]
}

// The speed round (w's, c) of the field's circle `r` out in the spin's equator the way the flow turns, by the secant
// method from Kerr's own circle there (circleSpeed), which it is at nature's knobs (Gravity 1, Pull Falloff 2,
// Relativity 1, Frame Drag 1, Drag Falloff 0); NaN where the field holds no circle there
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

// The circle light keeps in the spin's equator the way the flow turns, in Schwarzschild radii (spin a / M, below 0
// against it): 2 M (1 + cos(2/3 acos(-a))) (Bardeen, Press and Teukolsky 1972), M at a spin of 1, 4 M against
// it, and the photon sphere at none
const photonCircle = (spin: number) => spin === 0 ? PHOTON_SPHERE : 1 + Math.cos(2 / 3 * Math.acos(Math.min(Math.max(-spin, -1), 1)))

// A disc's half height over its radius at `r`: `thick` at the first radius `first`, growing as the radius to the
// power `flare` less one (placeAt's height), held at its radius
const heightAt = (r: number, first: number, thick: number, flare: number) => Math.min(Math.max(thick, 0) * Math.pow(r / first, flare - 1), 1)

// The time and the turn of the fine path at radius `r` (r_s), between its steps: its log's place among them
function fineAt (values: Float64Array, r: number, logFar: number, logStep: number) {
  const at = Math.min(Math.max((Math.log(r) - logFar) / logStep, 0), PATH_FINE)
  const below = Math.min(Math.floor(at), PATH_FINE - 1)
  return values[below] + (at - below) * (values[below + 1] - values[below])
}

/**
 * Gravity Pace's path of a flow round a body that does not spin, laid into the flow's table (`path`, `track`,
 * `pace`) when what it is laid from changed; whether a path stands. The field's matter moves by the field's law
 * (bodyPull, circularSpeed and ownPace, the stars' and the step's: Gravity, Pull Falloff, Relativity), seen by Far
 * Clock's share of a far camera's clock, and its fall and its turn come from one angular momentum L:
 * - A flow that turns (Swirl not 0) is a thin disc: its matter on the field's circles, L the circle's, drifting in
 *   as its viscosity hands L outward, v_r = -3/2 alpha (H / R)^2 v_K / (1 - sqrt(r_in / r)) for a steady disc with
 *   no torque at its inner edge r_in (Shakura and Sunyaev 1973; Frank, King and Raine, 5.3), alpha `viscosity`,
 *   H / R the flow's Thickness at its first radius growing as its Flare has it (placeAt's height), v_K the circle's
 *   speed; at its inner edge it is held at the gas's speed of sound, H / R v_K, where the flow turns transonic. The
 *   inner edge is the field's last stable circle, where L of the circles is least (3 r_s at Relativity 1 and Pull
 *   Falloff 2, none under Newton's, whose edge is the photon sphere's floor); inside it the matter keeps that L and
 *   falls by the field's law with it, (dr / dtau)^2 / 2 = E - V(r), from the speed of sound there. An outflow is
 *   the drift outward (a disc fed from within, as a Be star's), its matter on the same circles.
 * - A flow that does not turn (Swirl 0) has L 0: it falls from rest at infinity, by its own clock at the speed
 *   Newton's pull's potential gives, 2 g r / (n - 1) its square at Pull Falloff n (Relativity's term asks a speed
 *   across the radius, and it has none); an outflow is that fall run backward. Under a pull that falls no faster
 *   than 1 / r nothing falls from there, and no path stands: the flow keeps its own powers.
 * - A ring (`from` and `to` one radius), or a disc with no viscosity or no thickness, which does not drift, turns
 *   each particle on the field's circle at its own radius; its life is its own.
 * `from` and `to` are the flow's radii and `unit` one of them in the main hole's Schwarzschild radii, `spread` the
 * band's width in its radii, `mass` the body's in the main hole's (its Schwarzschild radius in the same unit),
 * `second` the seconds light takes to cross the main hole's Schwarzschild radius. The table's radius row holds, at
 * radii evenly in their log from the farthest a particle of the band reaches to the photon sphere (inside which no
 * circle stands and outside which a far camera's fall ends), the seconds and radians from the farthest, or a ring's
 * turn a second; its time row the radius in the flow's radii and the radians at times whose rest to the end, plus
 * the rest at the end's last steps, are evenly spaced in their log, so the slow drift far out and the fast fall at
 * the end are both read finely. Every particle runs one path from its birth's radius: one born where the band
 * starts farther in reaches the photon sphere before its life ends and is gone there, as matter the hole takes is.
 * Round a spinning hole (`spin`, a / M of the circles the flow keeps, below 0 where it goes against the hole's turn)
 * the field is Kerr's in the spin's equator, by the same knobs as the step and the stars move by round one spinning
 * body (bodyPull, kerrTurn, kerrClock: Relativity's share of Kerr's pull and of the hole's turn beyond space's own,
 * Frame Drag's of space's turn and of its push, Far Clock's of Kerr's clock): a circle is where the pull turns the
 * matter's speed round (spunCircle), its rate that speed's turn and the hole's turn of the place, so at nature's
 * knobs Kerr's own, sqrt(G M) / (r^1.5 + a sqrt(G M)) by a far camera's clock; the inner edge, where those circles'
 * L is least, is Kerr's last stable orbit there (0.62 r_s going with a spin of 0.998, 4.5 against it); inside it the
 * matter keeps that L and plunges by the same field, its constants taken from its speed at each fine step's start as
 * the step takes them, and turns at L / r^2 and the hole's turn; a flow with Swirl 0 falls from rest at infinity
 * with no L, at 2 G M / r (1 + a^2 / r^2) squared at nature's knobs, and is turned by the hole alone; the table ends
 * at light's circle there (photonCircle). The lay is the main thread's when the spin changes, nothing a frame.
 * In a growing space (`growth`, the body's H r_s / c, growthOf of units.ts: E38 of docs/physics_plan.md) the body's
 * well is the grown one, as the step's and the stars' are: round a body that does not spin Kottler's, the growth
 * pushing the matter out by H^2 r in the body's static frame (its circles, its plunge, and a fall with Swirl 0 from rest
 * at the turnaround radius), its clock the grown well's (holeWell), with the static space's stretch along the radius;
 * round a spin Kerr and de Sitter's geodesic in the hole's static frame, as the step's is within the turnaround radius
 * (kerrHeld, kerrPull, kerrTurn and kerrClock with GROWN of kerr_orbit.ts: Carter's R and Theta with Delta_r,
 * Delta_theta and Xi), the push H^2 r with it; so the pace of the path's matter by a far camera's clock is 0 at the
 * grown horizon, not at r_s. The table reaches no farther out than the turnaround radius, past which space carries all away, nor
 * nearer than the sphere the grown horizon takes at (noReturn); the inner edge is the first least L from the photon
 * sphere out, past which the circles' L rises and falls to 0 at the turnaround radius.
 * A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
 * taken as recommended), 13.12.2026, E10 of docs/physics_plan.md, as the traced disc and the flow's light take it
 * (the yes of 11.12.2026 over disc_heat.ts): a flow tilted out of the spin's equator runs on the circles of the
 * equator's spin whose last stable orbit is that of its tilt (discSpin of lastOrbit, the flow's orbit[0]). What it
 * leaves out: a tilted orbit round a spin is a spherical orbit that swings in latitude, its rate round the axis not
 * the equator's circle's, and its plane precesses about the spin's axis (Lense and Thirring; a viscous disc warps into
 * the equator near the hole, Bardeen and Petterson 1975). Where it stops holding: exact at Spin 0 and for a flow in
 * the spin's equator going either way; it parts as Spin and the tilt grow, the edge staying Kerr's of the tilt. What
 * nature's law would cost: the table laid from the spherical orbits of the flow's tilt (Carter's R and Theta, a lay of
 * some milliseconds on the main thread), and the precession a turn of the flow's plane a frame, a new motion of every
 * particle's place in the shader that no flow has yet.
 */
export function layPath (
  flow: FlowSettings, from: number, to: number, spread: number, unit: number, mass: number, second: number, tuning: OrbitTuning,
  farClock: number, swirl: number, viscosity: number, thick: number, flare: number, spin = 0, growth = 0
): boolean {
  // The spin held to a millionth, which precision holds: the flow's tilt round the spin comes through the camera's
  // turn (discAxisOfSpin in scene.ts), whose last digits move with the camera, and would lay the path anew each frame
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
  // In a growing space (`growth`, H r_s / c in the body's own Schwarzschild radius) the growth's push and the body's
  // grown well, Kottler's or Kerr and de Sitter's, and the sphere its grown horizon takes at, in its own radii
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
  // In a growing space the turnaround radius, where the field's pull on what stands still (Newton's by the knobs,
  // pathNewton, k / r^n past the body's radius) is the push, H^2 r: past it space carries all away and no circle or
  // fall stands, so the table reaches no farther out
  const pullAt = Math.max(first, last, mass)
  const turnaround = push > 0 && tuning.gravityFalloff > -1 ?
    Math.pow(pathNewton(pullAt, mass, tuning) * Math.pow(pullAt, tuning.gravityFalloff) / push, 1 / (tuning.gravityFalloff + 1)) : Infinity
  // The table's reach: a ring's band, or from past the farthest a particle of the band is born at, a tenth more, to
  // the photon sphere; in a growing space no farther out than the turnaround radius, nor nearer than where the grown
  // horizon takes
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
  // The inner edge, where the circles' L is least, and that L and the speed of sound there, by the matter's own clock
  let inner = near
  let held = 0
  let sound = 0
  if (!still) {
    let leastMomentum = Infinity
    if (push > 0) {
      // In a growing space the circles' L rises past the inner edge, is greatest at the outer edge of the stable
      // circles and falls to 0 at the turnaround radius, where the push holds what the pull does (Stuchlik and Hledik
      // 1999): the inner edge is the first least L from the photon sphere out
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
  // Round a spin, a in the main hole's Schwarzschild radii and in the body's own (Kerr's constants are in its own)
  const spinLength = 0.5 * spunBody[2] * mass
  const spinOwn = 0.5 * spunBody[2]
  // The speed along the radius squared at the last fine step's start, which a plunge's constants are taken from
  let alongBefore = sound * sound
  // A fall with no L, its speed along the radius by its own clock squared: from rest at infinity the work of Newton's
  // pull, with Relativity's share of Kerr's 3 a^2 E^2 / r^2 more round a spin; in a growing space from rest at the
  // turnaround radius R, less that work there and the push's, H^2 (R^2 - r^2), so Kottler's (dr / dtau)^2 = f(R) -
  // f(r) at nature's knobs, which a body's clock reads in the static space's stretch (pathStretch)
  const fallFrom = (r: number) => {
    const pull = pathNewton(r, mass, tuning)
    return spinning ? 2 * pull * r / (falloff - 1) + 6 * relativity * spinLength * spinLength * pull / (r * (falloff + 1)) : 2 * pull * r / (falloff - 1)
  }
  const fallTop = still && push > 0 ? fallFrom(turnaround) + push * turnaround * turnaround : 0
  // Round a spin in a growing space Kerr and de Sitter's term of the spin and the growth in the same fall, from V's
  // push a^2 K / r^2 (kerr_orbit.ts, GROWN), K = a^2 (Xi E)^2 in the equator with no L, Relativity's share of it, Xi E
  // the energy of rest at the turnaround radius there, (Xi E)^2 = Delta_r r^2 / A (grownHeld's root at rest)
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
      // From rest at infinity with no L round a spin: E 1, and the work of Newton's pull with Relativity's share of
      // Kerr's 3 a^2 E^2 / r^2 more, so 2 G M / r (1 + a^2 / r^2) at nature's knobs; the hole turns it as it falls.
      // In a growing space from rest at the turnaround radius, Kerr's constants taken from that speed, as the step
      // takes them (kerrHeld)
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
      // Inside the edge round a spin: the same, the pull Kerr's with the constants of the speed the matter has at the
      // step's start (along, and the edge's L round), and its turn L / r^2 and the hole's turn of its place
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
      // Inside the edge: E - V(r), the work of the pull and the turn from the edge in, with the edge's L; in a growing
      // space less the push, H^2 r, Kottler's radial law exactly (its terms of H^2 L^2 fall out), and the clock the
      // grown well's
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
  // The radius row: the seconds and the radians from the farthest radius
  for (let i = 0; i < PATH_TEXELS; i++) {
    path[i * 4] = fineTime[i * 4] * second
    path[i * 4 + 1] = fineTurn[i * 4]
  }
  // The time row: the radius in the flow's radii and the radians, at the times whose rest to the end, plus `rest`,
  // runs evenly in its log from the whole to `rest`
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
  // A life is the path from the first radius to the last at the band's middle; in where the last is the nearer
  pace[1] = Math.abs(fineAt(fineTime, Math.max(last, near), logFar, logStep) - fineAt(fineTime, first, logFar, logStep)) * second
  pace[2] = last < first ? 1 : -1
  pace[3] = pace[1] > 0 ? 1 : 0
  return pace[3] > 0
}

/**
 * The radius row's texel `i` of the path last laid (layPath) as it was summed, in doubles, into `out`: the seconds
 * and the radians from the farthest radius, which the table holds as floats. The path's rates are read here: near the
 * plunge two texels stand some 10^-5 of the path's whole time apart, where a float's last digit is some 5% of that
 */
export function pathTexel (i: number, out: Float64Array) {
  out[0] = fineTime[i * 4] * pathLaid.second
  out[1] = fineTurn[i * 4]
  return out
}

/**
 * Where the path last laid (layPath, into `flow`) has a particle born at `band`, a multiple of the flow's first radius
 * `first` (in its radii), at `age` of its life, into `out`: its radius in the flow's radii and the radians it has
 * turned since its birth, the way the path runs. Read off the fine path itself in doubles, the law the table is laid
 * from; pathAt of the flow vertex shader (line_shaders.ts) reads the same off the table's two rows, and the mirror
 * row pathAt (scripts/mirrors/rows.mjs) holds the two together. A ring turns on its circle at its birth's radius.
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
  // The fine step the time falls in, by halves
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
 * Sets a flow for this frame from its settings and moves its clock on by `dt` seconds. The clock runs in
 * lives, so a Life that changes along a film's track changes how fast the particles go and never where
 * they are.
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
  // Swirl is turns a second at one radius; the falloff carries it to the first radius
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
  // A pitch is the angle between an arm and the circle it crosses: 90 a spoke, a galaxy's 10 to 25. The arm
  // trails the turn, so it winds against a positive Swirl
  const pitch = Math.min(Math.max(armPitch, 2), 90) * Math.PI / 180
  flow.armWind = pitch >= Math.PI / 2 - 1e-6 ? 0 : -(swirl < 0 ? -1 : 1) / Math.tan(pitch)
  flow.size = size
  const turn = flow.phase + dt / seconds
  const whole = Math.floor(turn)
  flow.phase = turn - whole
  flow.lives += whole
}

/**
 * Turns the plane `from` (nine numbers, row by row: two directions of the scene that span it, then the one
 * it faces) by `share` of the shortest turn that makes it face `face` (a unit direction of the scene), into
 * `out`. Facing straight away from it, it turns over about its own first direction.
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
  // Each direction turned about the axis (Rodrigues)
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
 * Lays a flow's plane for this frame: `base` (nine numbers, row by row: two directions of the scene that
 * span it, then the one it faces; the equator, or the plane the equator leans to) tipped by `tilt` radians,
 * the side at `node` radians round it (from its x the way a positive Swirl turns) rising against the way it
 * faces, which is toward the camera seen straight on; then seen through `camera` (nine numbers, row by row:
 * the scene's direction j lands on the camera's axis i at [3i + j]). The flow's directions in the
 * `equator`'s own go to `plane`; where its centre stands there is the caller's.
 */
export function turnFlow (
  flow: FlowSettings, base: ArrayLike<number>, equator: ArrayLike<number>, camera: ArrayLike<number>, tilt: number, node: number
) {
  // The axis it tips about lies in the equator, a quarter turn behind the side that rises: that side,
  // (cos, -sin) in the equator's own x and y, goes to cos(tilt) of itself less sin(tilt) of the face
  const ax = Math.sin(node)
  const ay = Math.cos(node)
  const c = Math.cos(tilt)
  const s = Math.sin(tilt)
  const k = 1 - c
  const turn = flow.turn
  const plane = flow.plane
  // The flow's three directions in the equator's own, column by column of the turn about that axis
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
    // That direction in the scene, where it falls in the equator, then where the camera sends it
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

/**
 * Sets what every flow shares for this frame: the draws of a particle's height and phase, its fade in and
 * out, the spread of its brightness, its trail's dimming and its fade near the camera.
 */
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

// Starts a flow's clock again
export function resetFlow (flow: FlowSettings) {
  flow.phase = 0
  flow.lives = 0
}

// Four numbers from 0 to 1 for every particle of every flow: when in a life it is, where round the hole it
// appears, where across the band, and how bright it is among the others. A flow reads its own stretch of them
// `seed` picks the set: 0 the one set in the code, any other a set of its own
export function createFlowSeeds (seed = 0): Float32Array {
  const random = createRandom(seed === 0 ? FLOW_SEED : FLOW_SEED ^ Math.imul(Math.round(seed), 0x9e3779b1))
  const seeds = new Float32Array(FLOW_SLOTS.length * FLOW_CAPACITY * FLOW_SEED_FLOATS)
  for (let i = 0; i < seeds.length; i++) seeds[i] = nextRandom(random)
  return seeds
}

// The corners of the quads of one trail, four a quad: 0 at the piece's newer end and 1 at its older one, the
// side of the stroke, the piece's number from the particle back (a spare's among its instance's), and 0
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

// The two triangles of every quad of a trail, by its corners' numbers; the orbits' stretches take the first quad's
// (a stretch's first slice), and their spares all FLOW_SEGMENTS, a spare each
export function createFlowIndices (): Uint16Array {
  const quads = FLOW_SEGMENTS
  const indices = new Uint16Array(quads * 6)
  const triangles = [0, 1, 2, 2, 1, 3]
  for (let quad = 0; quad < quads; quad++) {
    for (let corner = 0; corner < 6; corner++) indices[quad * 6 + corner] = quad * 4 + triangles[corner]
  }
  return indices
}

// What a frame of the flows hands the renderer (FrameInput of particle_renderer.ts holds it), and whether the
// frame moves the scene
export interface FlowsLaid {
  flowSeed: number
  flows: FlowSettings[]
  updateScene: boolean
}

/**
 * Lays a frame's flows, a stage of advance (scene.ts) calls it: each flow's plane, the Kerr circle it turns on,
 * its path under Gravity Pace (layPath), its clock (stepFlow), where it is seen and the ring it feeds. Lengths are
 * CSS pixels, `dt` seconds; `flowLeaned`, `flowBase`, `flowAxis` and `flowOrbits` are the scene's scratch and
 * the flows' kept last orbits.
 */
export function layFlows (
  frame: FlowsLaid, settings: StepSettings, state: SimulationSettings, hole: Spring2D, ringEnergy: RingEnergy, orbitTuning: OrbitTuning,
  equator: ArrayLike<number>, pairPlane: ArrayLike<number>, flowLeaned: Float64Array, flowBase: Float64Array, flowAxis: Float64Array,
  flowOrbits: Float64Array, shortSide: number, dt: number, shadowRadius: number, horizon: number, massShare: number,
  kickedX: number, kickedY: number, kickedZ: number, companionRadius: number, placeRadius: number, pivot: number, spin: number, spinTilt: number,
  spinAxis: number, companionSpin: number, companionSpinTilt: number, companionSpinAxis: number, lighter: number, aloneGrowth: number,
  ringFed: boolean, seenTurn: ArrayLike<number>, holeX: number, holeY: number, holeScale: number, companionScale: number,
  centreX: number, centreY: number, centreScale: number
) {
  // The flows turn round the main hole in its equator, each tipped out of it by its own Tilt and seen
  // through the camera's turn (none straight on), at the size the hole has now; without a hole they keep
  // the lattice's stand-in for its radius. Around moves a flow to the centre a pair turns about and on to
  // the second hole, whose radii it then takes, its plane leaning toward the pair's orbit by Pair Plane as
  // it goes; Face Camera leans it toward the camera's own plane. The hole at the second one's place grows from the
  // second to the one the two leave as they overlap (`placeRadius`, layKick), and the flow's radii, pace and shift
  // with it; once they are one (`companionRadius` 0) every flow turns round that hole, in the plane it lay in.
  // Their clocks run with the scene
  const flowUnit = shadowRadius > 0 ? horizon : state.gridLatticeUnit * shortSide
  // A flow measured in metres (its Metres above the lowest) takes its radius from Frame Size instead, so it
  // keeps its true size whatever the hole does: CSS pixels in one radius, held where float arithmetic holds
  frame.flowSeed = Math.round(state.flowSeed)
  for (let slot = 0; slot < FLOW_KEYS.length; slot++) {
    const keys = FLOW_KEYS[slot]
    const flow = frame.flows[slot]
    // Gravity Pace: the flow turns and falls as the field's matter does round the body it turns round, on the
    // path layPath (flows.ts) lays by the law of gravity the stars and the step move by and the far camera's
    // clock at Far Clock's share, in the main hole's Schwarzschild radii (its shadow over SHADOW_RADII) and the
    // time light takes to cross one at the scene's speed of light (CSS pixels a 60 Hz frame); the shader takes
    // Gravity Pace's share of its place from that path and the rest from the flow's own powers, and a life
    // runs the same share of the path's seconds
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
    // Its light is shifted round the hole it turns about, the main one or the second (the second's radius
    // reached as Around reaches it)
    flow.hole = shadowRadius > 0 ? flowUnit + (around > 0 ? (placeRadius - flowUnit) * around : 0) : 0
    // Round a spinning hole its gas is the traced disc's (flowLight), and Gravity Pace's path runs on its circles
    // (layPath): on Kerr's circle in the equator whose last stable orbit is that of its tilt round the spin of the
    // hole it turns about (the second's once Around is past halfway to it, as its radius mostly is), the axis it
    // turns about anticlockwise against the way its plane faces for a positive Swirl, as the traced disc's
    // (discTurn), its heat Page and Thorne's from that edge. Each flow keeps its own answer, so the three flows'
    // tilts and the disc's do not outrun lastOrbit's two
    const toSecond = around > 0.5
    const orbitSpin = flow.hole > 0 ? toSecond ? companionSpin : spin : 0
    const orbit = flow.orbit
    // Which hole it turns about, whose spin its gas's is (flowHoleKerr of line_shaders.ts)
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
    // A flow measured in metres keeps its own Swirl and Life: the hole's pull is in CSS pixels, and its radius in
    // them follows Frame Size, so a Kepler pace would change with the zoom
    if (pace > 0 && state[keys.brightness] > 0 && !inMetres && settings.gravityStrength > 0 && settings.light > 0 && horizon > 0 && paceUnit > 0 && (massShare > 0 || around > 0)) {
      // Round the main body it is that body's mass, a planet's own; round the second hole its own, a hole's
      // mass its size. Round a lone hole in a growing space it is the comoving camera's lighter hole the step pulls
      // with (F41), whose growth, H r_s / c, is the path's (E38: layPath takes its grown well)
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
    // Particles on Sheet lays the flow from its place in the scene: where its centre stands from the main
    // hole in the equator, CSS pixels at the hole's distance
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
    // Matter that ends inside the main hole's surface of no return, the one the field is taken at, lights its
    // ring, by Ring Feed as much as the field's would: a particle a life, each leaving what a captured
    // particle leaves, unevenly by Ring Flicker
    if (ringFed && frame.updateScene && around <= -1 && flow.brightness > 0 && state[keys.to] * ownUnit < settings.captureRadius) {
      feedRing(
        ringEnergy, flow.count / Math.max(life, 0.01) * dt * state.ringFeedCapture * Math.min(flow.brightness, 1) * state.flowRingFeed,
        state.flowRingFlicker
      )
    }
  }
}
