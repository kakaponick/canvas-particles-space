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
// set the two powers of each flow.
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
  'flowTrailFade', 'flowNearFade', 'flowNearGone', 'flowSeed', 'flowRingFeed', 'flowRingFlicker', 'flowGravity', 'flowArmTurn'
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
// half to one and a half times its even share; each flow's pace its own Swirl and Life
const FLOW_SHARED_DEFAULTS: Record<FlowSharedKey, number> = {
  flowPairPlane: 0, flowLiftPower: 1, flowPhaseSpread: 1, flowLiftRenew: 1, flowFadeIn: 0.06, flowFadeOut: 0.06, flowDimmest: 0.4,
  flowTrailFade: 2, flowNearFade: 0.5, flowNearGone: 0.2, flowSeed: 0, flowRingFeed: 1, flowRingFlicker: 0.5, flowGravity: 0, flowArmTurn: 0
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
}

export function createFlowSettings (): FlowSettings {
  return {
    brightness: 0, count: 0, from: 1, to: 1, spread: 0, wound: 0, law: new Float32Array([2 / 3, 1.5, 0, 1]), phase: 0, lives: 0, piece: 0, size: 1,
    shape: new Float32Array([0, 1, 0, 1]), draw: new Float32Array([1, 1, 0.06, 0.06]), style: new Float32Array([0.4, 2, 0.5, 0.2]),
    turn: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), plane: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]),
    color: createSceneColor(), x: 0, y: 0, unit: 1, depth: 1, hole: 0, orbit: new Float32Array([0, LAST_ORBIT, 0]), traced: 0, arms: 0, armWidth: 1, armTurn: 0, armWind: 0
  }
}

// The places of Gravity Pace's numbers (gravityPace): the turns a second at one radius, the power the turn falls
// by, the power whose r^power falls evenly, and the seconds the fall takes
export const PACE_SWIRL = 0
export const PACE_FALLOFF = 1
export const PACE_FALL = 2
export const PACE_LIFE = 3
const paceBody = new Float64Array([0, 0, 0, 0, 0, 1])
const paceHeld = new Float64Array(4)
const pacePull = new Float64Array(3)

// The field's pull at `r` from a body of `mass` that does not spin, on what stands still there (bodyPull, the
// stars' law and the step's: Gravity and Pull Falloff; Relativity's term asks a speed across the radius)
function paceNewton (r: number, mass: number, tuning: OrbitTuning) {
  paceBody[0] = mass
  paceBody[1] = mass
  bodyPull(r, 0, 0, 0, 0, 0, paceBody, paceHeld, tuning, pacePull)
  return -pacePull[0]
}

// The turn, radians in r_s / c of the far camera's time, of the field's matter on its circle at `r`: its own
// speed there (circularSpeed, with Relativity's term), at Far Clock's share of the pace of its own clock
function circleTurn (r: number, mass: number, tuning: OrbitTuning, farClock: number) {
  const speed = circularSpeed(r, paceNewton(r, mass, tuning), 1, tuning.relativity)
  return speed / r * (1 + farClock * (ownPace(1 - mass / r, 0, speed * speed) - 1))
}

// The far camera's speed along the radius of the field's matter falling from rest at infinity, at `r`: by its own
// clock Newton's pull's potential, g r / (n - 1) at Pull Falloff n (Relativity's term asks a speed across the
// radius, and it has none), at Far Clock's share of the pace of its own clock
function fallSpeed (r: number, mass: number, tuning: OrbitTuning, farClock: number) {
  const speedSq = 2 * paceNewton(r, mass, tuning) * r / (tuning.falloff - 1)
  return Math.sqrt(speedSq) * (1 + farClock * (ownPace(1 - mass / r, speedSq, 0) - 1))
}

/**
 * Gravity Pace's flow round a body that does not spin, into `out` (PACE_SWIRL on): the field's matter going round
 * on its circles and falling from rest at infinity, by the field's law (bodyPull, circularSpeed and ownPace, the
 * stars' and the step's: Gravity, Pull Falloff, Relativity) seen by Far Clock's share of a far camera's clock.
 * `from` and `to` are the flow's radii and `unit` one of them in the main hole's Schwarzschild radii, `mass` the
 * body's in the main hole's (its Schwarzschild radius in the same unit), `second` the seconds light takes to cross
 * the main hole's Schwarzschild radius. A flow's path takes one power for its turn and one for its fall, so each
 * is the power through the law's values at the flow's two radii, the law's own wherever it is a power: everywhere
 * at Pull Falloff 2 with Relativity and Far Clock both 0 (Newton's, Kepler's r^-1.5 and the r^1.5 fall) or both 1
 * for the turn (Kepler's r^-1.5 by a far camera's clock, Schwarzschild's), and at Relativity and Far Clock 0 for
 * any Pull Falloff. Elsewhere a power between the two radii stands in for the law (the standing word,
 * 09.12.2026, taken as recommended by B6, 11.12.2026): it leaves out how the law bends from a power between them,
 * which grows as the inner radius nears the photon sphere: from 12 to 1 radii, up to 16% in the turn at
 * Relativity 1 and Far Clock 0, 9% at Far Clock 1 alone, and 14% in the fall's speed and 7% in its time at Far
 * Clock 1. Nature's law there, a turn and a fall solved for every radius, asks the flow vertex shader for a table
 * of its path in place of its two powers (E10), a uniform's read per corner. Round a spinning hole it is the same
 * Schwarzschild's law: Kerr's circle in the equator turns 8% slower going with a spin of 0.998 at one radius (2.6
 * r_s) and 0.2% at twelve, a share E10's table takes too. A ring (`from` and
 * `to` one radius) takes the power over the radius twice as far. The radii are held at the photon sphere, inside
 * which no circle stands and outside which a far camera's fall ends. Under a pull that falls no faster than 1 / r
 * (Pull Falloff 1 or less) nothing falls from rest at infinity: there PACE_FALL and PACE_LIFE are NaN, and the flow
 * keeps its own.
 */
export function gravityPace (out: Float64Array, from: number, to: number, unit: number, mass: number, second: number, tuning: OrbitTuning, farClock: number) {
  const least = PHOTON_SPHERE * mass
  const first = Math.max(Math.max(from, FLOW_NEAREST) * unit, least)
  const last = Math.max(Math.max(to, FLOW_NEAREST) * unit, least)
  const apart = Math.abs(Math.log(last / first)) > 1e-6
  const other = apart ? last : 2 * first
  const span = Math.log(other / first)
  const turnFirst = circleTurn(first, mass, tuning, farClock)
  const turnPower = Math.log(turnFirst / circleTurn(other, mass, tuning, farClock)) / span
  out[PACE_SWIRL] = turnFirst * Math.pow(unit / first, -turnPower) / (2 * Math.PI * second)
  out[PACE_FALLOFF] = turnPower
  out[PACE_FALL] = NaN
  out[PACE_LIFE] = NaN
  if (!(tuning.falloff > 1)) return
  // r^power falls evenly: its speed goes as r^(1 - power)
  const fallFirst = fallSpeed(first, mass, tuning, farClock)
  const power = 1 - Math.log(fallSpeed(other, mass, tuning, farClock) / fallFirst) / span
  out[PACE_FALL] = power
  if (apart) out[PACE_LIFE] = Math.abs(Math.pow(first, power) - Math.pow(last, power)) / (power * Math.pow(first, power - 1) * fallFirst) * second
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
