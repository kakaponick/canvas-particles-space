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
import { circularSpeed } from './orbit_age'
import { STRETCH_FLOATS, TRACE_CAPACITY, bodyPull, ownPace, type OrbitTuning } from './orbiters'
import { createRandom, nextRandom } from './random'
import { createSceneColor, type SceneColor } from './scene_color'
import { LAST_ORBIT, PHOTON_SPHERE } from './units'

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
// past what a disc seen edge on asks; the Traced Disc preset asks 3.1 a particle at the primary image and 5.9 at
// the second at its own pitch, 4.2 and 8.3 at 0.5 degrees from edge on. What nature's law would cost: a draw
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
// What the pass that cuts a flow's trails keeps of each particle (trailCuts): each piece's turn round the centre
// at both images, what the trail asks past one slice a piece at each, and two numbers unused
export const FLOW_TURN_FLOATS = 28
// The stars' traces are cut the flows' way, FLOW_SEGMENTS stretches a trail in the order they are drawn, oldest
// first (orbitCutVertexShaderSource in line_shaders.ts), and draw ORBIT_SPARES spares a trail at each image.
// A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision
// is taken as recommended), 13.12.2026, F39 of docs/physics_plan.md: ORBIT_SPARES a trail. What it leaves out:
// traces whose stretches ask more than ORBIT_SPARES spares a trail at an image draw each trail of them with its
// share, every stretch at least as finely as PIECE_SLICES where the share reaches that. Where it stops holding:
// traces asking more than one spare a stretch at an image in all; 128 stars at Trail 10 and Orbit Size 3 seen 10
// degrees above their plane ask 0.07 a stretch at the primary image and 0.13 at the second (5 134 and 9 755 of 76 800,
// lab.mjs at 720p), 16 at Trail 3 0.29 and 0.54. What nature's law would cost: every stretch's eleven spares drawn,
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
// The table a spare finds its trail in (flowLookupVertexShaderSource), three texels a trail in three bands of
// FLOW_LOOKUP_ROWS rows: a flow's particle's own numbers, its pieces' slices at both images, and the sums of the
// spares given up to it and its own; a trail's texel stands at its number's remainder by FLOW_LOOKUP_WIDTH across,
// the rest down its band. Below the bands the stars' stretches as the ring of traces holds them (STRETCH_TEXELS a
// stretch, RECORDS_ACROSS a row, a stretch's place in the ring its number), which a spare of a trace reads its
// stretch from. Its texels are 32-bit words, each number's bits, so a stretch's half floats come as they were kept
export const FLOW_LOOKUP_TEXELS = 3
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
const PATH_KEY = 14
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
// spreads, how its trail dims, how near the 3D camera it fades, which set of numbers its particles start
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
// the flow's brightness; a trail dimming as the square of what is left of it; fading in 3D from half the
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

export const FLOW_SLIDER_KEYS: readonly FlowSliderKey[] = FLOW_SLOTS.flatMap(slot => FLOW_PARTS.map((part): FlowSliderKey => `flow${slot}${part}`))
export const FLOW_COLOR_KEYS: readonly FlowColorKey[] = FLOW_SLOTS.map((slot): FlowColorKey => `flow${slot}Color`)
export const FLOW_SETTING_KEYS: readonly (FlowSliderKey | FlowColorKey | FlowSharedKey)[] = [...FLOW_SLIDER_KEYS, ...FLOW_COLOR_KEYS, ...FLOW_SHARED_KEYS]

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
  // by, and in 3D the shares of the hole's distance a stroke starts to fade at and is gone at
  style: Float32Array
  // Where the camera sends the flow's own three directions, three numbers each: the two that span its
  // plane (its x and y, y down the screen as the scene's is) and the one the plane faces. Straight on, with
  // 3D off, they are the directions themselves
  turn: Float32Array
  // Particles on Sheet: where a place of the flow (its own three directions) falls in the main hole's
  // equator, row by row: along its first direction, its second and the height off it, each with where the
  // flow's centre stands that way from the main hole (CSS pixels at the hole's distance) last
  plane: Float32Array
  color: SceneColor
  // What it turns round, on the screen in CSS pixels, CSS pixels in one of its radii, and in 3D that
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
  // hottest ring's flux (discHeatPeak)
  orbit: Float32Array
  // The share of it the traced disc draws (0 = none): its light goes to the disc's map at full brightness and
  // that share of it is read along the paths of light, the rest is drawn as strokes as before
  traced: number
  // Spiral arms: how many a particle is born on (0 = anywhere round the band), and the share of the gap
  // between two arms the births spread over (1 = evenly round, no arms)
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
  // seconds the time row's evenly spaced logarithms rest on
  pace: Float32Array
  track: Float32Array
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
    brightness: 0, count: 0, from: 1, to: 1, spread: 0, wound: 0, law: new Float32Array([2 / 3, 1.5, 0, 1]), phase: 0, lives: 0, piece: 0, size: 1,
    shape: new Float32Array([0, 1, 0, 1]), draw: new Float32Array([1, 1, 0.06, 0.06]), style: new Float32Array([0.4, 2, 0.5, 0.2]),
    turn: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), plane: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]),
    color: createSceneColor(), x: 0, y: 0, unit: 1, depth: 1, hole: 0, orbit: new Float32Array([0, LAST_ORBIT, 0]), traced: 0, arms: 0, armWidth: 1, armTurn: 0, armWind: 0,
    pace: new Float32Array(4), track: new Float32Array(4), path, pathWords: new Uint32Array(path.buffer), pathMade: 0, pathKey: new Float64Array(PATH_KEY).fill(Number.NaN)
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

// The field's pull at `r` from a body of `mass` that does not spin, on what stands still there (bodyPull, the
// stars' law and the step's: Gravity and Pull Falloff; Relativity's term asks a speed across the radius)
function pathNewton (r: number, mass: number, tuning: OrbitTuning) {
  pathBody[0] = mass
  pathBody[1] = mass
  bodyPull(r, 0, 0, 0, 0, 0, pathBody, pathHeld, tuning, pathPull)
  return -pathPull[0]
}

// The turn, radians in r_s / c of the far camera's time, of the field's matter on its circle at `r`: its own
// speed there (circularSpeed, with Relativity's term), at Far Clock's share of the pace of its own clock
function circleTurn (r: number, mass: number, tuning: OrbitTuning, farClock: number) {
  const speed = circularSpeed(r, pathNewton(r, mass, tuning), 1, tuning.relativity)
  return speed / r * (1 + farClock * (ownPace(1 - mass / r, 0, speed * speed) - 1))
}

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
 * Round a spinning hole it is Schwarzschild's law still, the yes of B6 (11.12.2026, on the operator's standing word
 * of 09.12.2026): it leaves out Kerr's circle, which turns 8% slower going with a spin of 0.998 at one radius (2.6
 * r_s) and 0.2% at twelve, and Kerr's last stable orbit, 0.62 r_s (1.24 M) at that spin in place of 3; it stops holding as the spin
 * and the nearness to the hole grow; nature's law is the same table laid from Kerr's circles of the flow's tilt
 * round the spin (kerr_orbit.ts), a lay on the main thread when the spin changes and no cost a frame.
 */
export function layPath (
  flow: FlowSettings, from: number, to: number, spread: number, unit: number, mass: number, second: number, tuning: OrbitTuning,
  farClock: number, swirl: number, viscosity: number, thick: number, flare: number
): boolean {
  const asked = pathAsked
  asked[0] = from
  asked[1] = to
  asked[2] = spread
  asked[3] = unit
  asked[4] = mass
  asked[5] = second
  asked[6] = tuning.gravity
  asked[7] = tuning.falloff
  asked[8] = tuning.relativity
  asked[9] = farClock
  asked[10] = Math.sign(swirl)
  asked[11] = viscosity
  asked[12] = thick
  asked[13] = flare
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
  const least = PHOTON_SPHERE * mass
  const firstRadius = Math.max(from, FLOW_NEAREST)
  const first = firstRadius * unit
  const last = Math.max(to, FLOW_NEAREST) * unit
  // Half the band's width, a share of its middle (the shader's band)
  const reach = Math.max(spread, 0) / firstRadius * 0.5
  const still = swirl === 0
  const ring = Math.abs(Math.log(last / first)) <= 1e-6 || (!still && !(viscosity > 0 && thick > 0))
  if (still && (ring || !(tuning.falloff > 1))) return false
  // The table's reach: a ring's band, or from past the farthest a particle of the band is born at, a tenth more, to
  // the photon sphere
  const far = ring ? first * (1 + reach) : Math.max(first, last) * (1 + reach) * 1.1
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
  if (ring) {
    for (let i = 0; i < PATH_TEXELS; i++) path[i * 4 + 2] = circleTurn(Math.exp(logFar + i * texelStep), mass, tuning, farClock) / second
    track[2] = 0
    track[3] = 0
    pace[3] = 1
    return true
  }
  const logStep = (logNear - logFar) / PATH_FINE
  const relativity = tuning.relativity
  const falloff = tuning.falloff
  // The inner edge, where the circles' L is least, and that L and the speed of sound there, by the matter's own clock
  let inner = near
  let held = 0
  let sound = 0
  if (!still) {
    let leastMomentum = Infinity
    for (let k = 0; k <= PATH_FINE; k++) {
      const r = Math.exp(logFar + k * logStep)
      const momentum = r * circularSpeed(r, pathNewton(r, mass, tuning), 1, relativity)
      if (momentum < leastMomentum) {
        leastMomentum = momentum
        inner = r
      }
    }
    held = leastMomentum
    sound = heightAt(inner, first, thick, flare) * held / inner
  }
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
    if (still) {
      const speedSq = 2 * pathNewton(r, mass, tuning) * r / (falloff - 1)
      speed = Math.sqrt(speedSq) * (1 + farClock * (ownPace(1 - mass / r, speedSq, 0) - 1))
    } else if (r > inner) {
      turn = circleTurn(r, mass, tuning, farClock)
      const height = heightAt(r, first, thick, flare)
      const circling = r * turn
      speed = Math.min(1.5 * viscosity * height * height * circling / Math.max(1 - Math.sqrt(inner / r), 1e-9), height * circling)
    } else {
      // Inside the edge: E - V(r), the work of the pull and the turn from the edge in, with the edge's L
      const momentumSq = held * held
      const pull = pathNewton(r, mass, tuning) * (1 + 3 * relativity * momentumSq / (r * r)) - momentumSq / (r * r * r)
      const middle = work + pull * (outer - r)
      work += pull * step
      const alongSq = sound * sound + 2 * Math.max(middle, 0)
      const across = held / r
      const clock = 1 + farClock * (ownPace(1 - mass / r, alongSq, across * across) - 1)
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
 * out, the spread of its brightness, its trail's dimming and the 3D camera's near fade.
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
