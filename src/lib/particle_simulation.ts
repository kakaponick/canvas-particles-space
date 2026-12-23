// The particle field as the scene makes it, and the numbers a step is given. The step itself runs on the
// graphics card (field_step.ts, field_feedback.ts): this file makes a particle when the field grows and
// holds what the step's shader is told.
import type { ParticleColor } from '../store/particle_store'
import { discHeatPeak } from './disc_heat'
import { type RingEnergy, clearRingEnergy } from './ring_energy'
import { nextRandom, type Random } from './random'
import { createGridSettings, type GridSettings } from './space_grid'
import { createJetStep, type JetField, type JetStep, JET_KINDS, jetLayer, jetSlice, jetSpinPair, type JetSpinPair } from './jet_table'
import { EXPANSE_MIDDLE, EXPANSE_SIDE, SPEED_LEAST, SPEED_MOST, speedTail } from './step_bounds'
import {
  REFERENCE_FPS, SHADOW_RADII, CRITICAL_IMPACT, GROWN_MOST, PHOTON_SPHERE, THORNE_SPIN, growthOf, noReturn, spunGrowth, turnaroundLift, turnaroundRadius,
  type World
} from './units'
import { STAR_TABLE } from './tidal_debris'
import { STEP_COPIES, type StepCopied, type StepCopy } from './step_numbers'
import { STEP_ALL } from './step_gates'
import type { SimulationSettings } from './simulation_presets'
import { cameraAt, comovingCamera, growthHorizon, pastHorizon } from './lens_trace'
import { stepMass } from './hole_stead'
import { lastOrbit } from './kerr_orbit'

// Longest step one frame may advance, so a stall does not teleport the field
const MAX_FRAME_SCALE = 6
// The range of the FPS Limit (frameRateCap): below 10 a frame would take more than the longest step and the
// scene would slow; 500 is about as fast as displays refresh, and a limit above the display's rate is no limit
export const FRAME_RATE_CAP_MIN = REFERENCE_FPS / MAX_FRAME_SCALE
export const FRAME_RATE_CAP_MAX = 500
// A stroke's record in an orbit's trace: x0, y0, x1, y1, width, opacity, packed rgba
export const INSTANCE_FLOATS = 7

export interface ParticleField {
  count: number
  capacity: number
  x: Float32Array
  y: Float32Array
  z: Float32Array
  alpha: Float32Array
  pulsePhase: Float32Array
  speedMultiplier: Float32Array
  color: Uint32Array
  // Sideways speed the black holes gave a particle, in world units per 60 Hz frame; kept only while
  // Inertia is above 0
  vx: Float32Array
  vy: Float32Array
  // The same along the depth
  vz: Float32Array
}

export interface PaletteSampler {
  source: ParticleColor[]
  colors: Uint32Array
  cumulativeWeights: Float32Array
  totalWeight: number
}

export interface SpawnSettings {
  // Every random draw of the field's births comes from here but their colours, so a seed repeats it
  random: Random
  palette: PaletteSampler
  // The colours' draws from the palette, a stream of their own (createStreams), so a palette's draws move no
  // place's
  paletteDraws: Random
  farZ: number
  speedVariance: number
  // Speed Tail, the power of Speed Variance's spread, and Glow Floor, the least of a newborn's own light (G9)
  speedTail: number
  glowLeast: number
  // Particles spawn in a disc of this radius, so the tunnel reads round on every aspect ratio. The
  // radius sets how many bright strokes pass close to the camera
  radius: number
  // The flight's speed toward the camera a particle is born with, before its speed share: Base Speed the
  // way Direction says, scene units per 60 Hz frame. At Inertia 1 it is the flight, as rebirth on the card
  // (step_birth.ts) gives a particle made anew
  speed: number
}

// The step's numbers: the settings it takes unchanged under the store's keys (STEP_COPIES), and those worked out
// from several under names of their own
export interface StepSettings extends Record<StepCopy, number> {
  frameScale: number
  time: number
  speed: number
  width: number
  height: number
  // Shared focal length in pixels, so both axes project with the same scale
  focal: number
  // Vanishing point on screen, the place the field flies out of: the screen centre, or the hole by the
  // share Field At Hole gives
  vanishX: number
  vanishY: number
  // Black hole on screen, where the camera sees it, and its shadow's radius there: a zero radius means there
  // is none. The radius sets the strength of gravity; particles closer than the capture radius are recycled
  holeX: number
  holeY: number
  holeRadius: number
  // The mass of what stands at the main hole as a share of a hole's that size: 1, or a planet's own
  holeMass: number
  captureRadius: number
  // The hole's spin, a/M, as a vector: to the right on screen, up, and toward the camera. Matter round it
  // moves by Kerr's law (step_kerr.ts), and space turns about it and carries the particles round; all zero is
  // a hole that does not spin
  spinRight: number
  spinUp: number
  spinToward: number
  // The last stable orbit of the disc round the main hole, in its Schwarzschild radii: of an orbit about the
  // swirl's axis going the way Orbital Force turns, round the spin (lastOrbit in kerr_orbit.ts), 3 with none:
  // the inner edge of the disc's heat
  lastOrbit: number
  // A second black hole, where the camera sees it: its radius sets the strength of its gravity, and particles
  // closer than its capture radius are recycled. A zero radius means there is none
  companionX: number
  companionY: number
  companionRadius: number
  companionCapture: number
  // Its own spin as the main hole's is, the same way: to the right, up and toward the camera
  companionSpinRight: number
  companionSpinUp: number
  companionSpinToward: number
  // The last stable orbit of a disc round it, in its own Schwarzschild radii, as the main hole's is
  companionLastOrbit: number
  // The last stable orbit of matter on the sheet round each hole, in its own Schwarzschild radii: in the
  // equator of the spin's part along the sheet's normal, the way Orbital Force turns (Kerr's equatorial law,
  // stepSheet in step_sheet.ts), 3 with none
  sheetLastOrbit: number
  companionSheetLastOrbit: number
  // log2 of the hottest ring's flux of a disc whose inner edge is each of those four, which its heat is
  // measured from (discHeatPeak in disc_heat.ts)
  heatPeak: number
  companionHeatPeak: number
  sheetHeatPeak: number
  companionSheetHeatPeak: number
  // 1 while what falls into it lights its own ring, which needs the ring fed (`ringEnergy`) too
  companionFed: number
  // Collects the light of matter falling in or skimming past; null leaves the photon ring unfed
  ringEnergy: RingEnergy | null
  // The laws the step runs with these settings, the variant of its text it takes (step_gates.ts, stepGatesOf)
  gates: number
  // How far the pull reaches, CSS pixels: Gravity Reach's black hole radii of this one
  gravityReach: number
  // The depth of the point the camera circles, on the line of flight at the black hole's depth
  holeDepth: number
  // Gravity: the pull's multiple, of nature's for a hole this size (edgePull), 0 with no hole
  gravityStrength: number
  // The speed of light, CSS pixels per 60 Hz frame: the world's (world.light in units.ts), which the field
  // keeps time by at any Gravity (fieldLight)
  light: number
  // The axis the orbital force turns a particle about in space, a unit vector in the scene's axes (x right,
  // y down, z away from the camera at rest): (0, 0, -1) is the line of flight, toward the camera, and the
  // spin's axis takes over from it by Swirl Follows Spin
  swirlX: number
  swirlY: number
  swirlZ: number
  // Expansion: the share of every distance space grows by in a 60 Hz frame (below 0 it shrinks), whose stretch
  // of light Far Redshift multiplies (stretched in step_light.ts, E9)
  expansion: number
  // A still hole's well in that space, which its clocks and light take (holeWell of units.ts): how far its
  // turnaround radius stands past the photon sphere (turnaroundLift), in its Schwarzschild radii: the main hole's
  // while it is alone, 0 with no growth, round a spin (spinGrowth's) and beside a second hole (E38 of docs/physics_plan.md)
  holeLift: number
  // Its static frame's (E40): the turnaround radius in its Schwarzschild radii (0 with no growth), and how much
  // longer Kottler's static space is along the radius within it, over the root squared: the radius over the lift
  // (1 with no growth), so the step's energy multiplies by it and divides by nothing
  holeTurn: number
  holeStretch: number
  // McVittie's comoving frame round it (comoving of step_expansion.ts, E61), worked out once a frame so the step's
  // loop carries none of them: H R / c over R / R_t, 1 / sqrt(2 R_t) (R_t in r_s), signed as
  // the growth, the root of the lift, twice the root of the lift times R_t, and the growth's sign (0 with no growth)
  holeFlow: number
  holeRoot: number
  holeTop: number
  holeWay: number
  // The camera that moves with the growth (F41 of docs/physics_plan.md), which a lone still hole in a growing space is
  // seen by: the lighter hole's mass over the one Size gives (1 with no such camera), the one holeMass carries, and
  // its growth H r_s / c (0: the static camera), by which the field's images are seen (comovingTan in behind_glsl.ts)
  lensMass: number
  lensGrowth: number
  // A lone spinning hole's well in a growing space, Kerr and de Sitter's (E38; spunGrowth of units.ts): the growth's
  // push (H r_s / c)^2, 0 with no growth, beside a second hole and round a hole that does not spin (holeLift's); the
  // turnaround radius on its axis in its Schwarzschild radii; Delta_r / (r^2 + a^2) there, which its well is over; and
  // the sphere its grown horizon takes at, in its Schwarzschild radii, where the terms of its static frame hold r
  spinGrowth: number
  spinReach: number
  spinTop: number
  spinCapture: number
  // A pair's static frame in a growing space (E38; step_space_carry.ts): the turnaround radius of the pair's whole mass
  // about its centre, in the Schwarzschild radii of that mass (turnaroundRadius of its growth H r_s / c), and each hole's
  // own well, how far its turnaround radius stands past the photon sphere (turnaroundLift of its own growth), the main
  // hole's and the second's; all 0 with no growth and round a lone hole
  pairTurn: number
  pairMainLift: number
  pairSecondLift: number
  // and a spinning hole's own Kerr and de Sitter's push (H r_s / c)^2, the sphere its grown horizon takes at and the top
  // of its well on its axis (spunGrowth's [5] and [3]), the main hole's and the second's; push 0 for a hole that does
  // not spin, and with no growth
  pairMainPush: number
  pairMainCapture: number
  pairMainTop: number
  pairSecondPush: number
  pairSecondCapture: number
  pairSecondTop: number
  // The jets' field round the main hole (jetHolds in step_jet.ts): its numbers (u_jet), and its table, a
  // kind's at every spin, on two textures of its own
  jet: JetStep
  jetField: JetField | null
  // Only particles within this distance of the explosion are drawn (the blast's matter front): in space from
  // the blast's place at the hole's depth, in CSS pixels there
  revealRadius: number
  revealX: number
  revealY: number
  // A blast's matter front sweeping the field (blastSweep in step_blast.ts): the speed out from the blast that what
  // it overtakes is given, in light's by the far camera's clock (0: none sweeps), the front's own speed in light's,
  // and its radius at the frame's end in scene units, round the blast's place (revealX, revealY)
  blastPush: number
  blastSpeed: number
  blastFront: number
  opacityScale: number
  // The two black holes in scene units, and the camera turned around the point at holeDepth on the line of
  // flight, in radians, now and in the frame before (where a stroke starts), then where it stands and looks
  // beyond that circle (cameraPose): its roll and the turn of its head, in radians, and its move right, up
  // and in, in scene units, now and in the frame before
  holeWorldX: number
  holeWorldY: number
  holeWorldZ: number
  companionWorldX: number
  companionWorldY: number
  companionWorldZ: number
  cameraYaw: number
  cameraPitch: number
  cameraYawFrom: number
  cameraPitchFrom: number
  cameraRoll: number
  cameraLookYaw: number
  cameraLookPitch: number
  cameraMoveRight: number
  cameraMoveUp: number
  cameraMoveIn: number
  cameraRollFrom: number
  cameraLookYawFrom: number
  cameraLookPitchFrom: number
  cameraMoveRightFrom: number
  cameraMoveUpFrom: number
  cameraMoveInFrom: number
  // How far in front of the camera the nearer black hole stands, in CSS pixels seen straight on (scene
  // units over the scene units in a CSS pixel at the pivot's distance): a stroke nearer than that is in
  // front of the holes and is drawn into the layer the lens does not bend. 0 while nothing can be in front
  // (no hole, a hole behind the camera)
  frontAway: number
  // How deep behind that, in the same measure, a stroke passes from in front to behind (Front Depth): the
  // share of it seen through the lens grows over this depth. 0 is a hard plane
  frontDepth: number
  // The radii of the two shadows on the screen, CSS pixels round holeX, holeY and companionX,
  // companionY (0 for a hole not there): what lies behind the holes and is seen within one is the lens's
  holeSeen: number
  companionSeen: number
  // How far in front of the camera each of the two stands, in frontAway's measure (0 for a hole not there):
  // what stands behind the nearer and before the farther is the nearer one's alone to bend
  holeFront: number
  companionFront: number
  // How far from the nearer hole's centre on the picture, in radii of its shadow, its lens takes what stands
  // behind it and before the farther hole, and the multiple of a reach by which it lets go
  frontReach: number
  frontLetGo: number
  // The power the thin lens's share across Front Depth is raised to (Front Curve)
  frontPower: number
  // Ray Image: the share of the way to its primary image, where a hole's rays show it, that matter at any
  // distance from a hole is drawn at (ray_image.ts; 0 while nothing can be in front, with the lens off, and
  // for matter drawn at its straight projection)
  rayImage: number
  // While the main hole spins and something can stand in front of it, the row of the outlines' texture its shadow's
  // outline lies in (OUTLINE_ROWS of lens_trace.ts; 0 for a round shadow), which the band and the images read
  // (shadowToward of behind_glsl.ts), turned spinTurn radians on the picture; the second hole's the same way
  spinShape: number
  spinTurn: number
  companionSpinShape: number
  companionSpinTurn: number
  // Particles on Sheet: the share of the field that lives on the sheet, in the main hole's equator (stepSheet
  // in field_step.ts), 0 leaving it alone and the rest unread; the half thickness of the slab whose flows
  // are laid on the sheet (RIDE_GLSL in sheet_glsl.ts), CSS pixels at the hole's distance; the sheet as
  // it is laid out this frame (space_grid.ts)
  ride: number
  rideDepth: number
  // The share of what rides the sheet behind the holes that is seen through the lens (Sheet Through Lens), and how
  // far out what stands at the main hole is seen, in its shadow's radii (1 a hole), within which it hides the rest
  rideLensed: number
  rideBody: number
  sheet: GridSettings
  // The share of the field a shape holds this step (`held` of ShapeStep in step_shape.ts, which the scene
  // copies here): its matter follows the shape's loop and none of the laws', which the laws' shortcuts ask
  shapeHeld: number
  // The way matter born in orbit goes round: 1 as Orbital Force turns, -1 the other
  orbitSense: number
  // Whether the field has had matter in orbit since it was last emptied (1) or never (0): a share born in
  // orbit, a torn star's debris. With none there is no gas, and its map is not made
  gasMatter: number
  // How fast the two holes move, which matter born round them moves with, in scene units per 60 Hz frame
  holeVelX: number
  holeVelY: number
  holeVelZ: number
  companionVelX: number
  companionVelY: number
  companionVelZ: number
  // The doublings of its frequency all light reaches the camera bluer by for its own climb out of the holes'
  // wells, where it stands at rest (restWell and climbSeen of shift_light.ts), which the stroke adds
  cameraClimb: number
  // A star torn apart this step (Tidal Radius): the share of the field set where it came apart (0 none),
  // its place in Schwarzschild radii and velocity in the speed of light, from the main hole in the scene's
  // axes, its radius and polytropic index, the share of it the pass took (its outer layers), the velocity of
  // the hole that tore it, the kick its pieces are
  // given per Schwarzschild radius of their place in it (tornAt in orbiters.ts), and a number of this tearing's
  // own
  burst: number
  burstX: number
  burstY: number
  burstZ: number
  burstVX: number
  burstVY: number
  burstVZ: number
  burstRadius: number
  burstIndex: number
  burstLost: number
  burstBodyVX: number
  burstBodyVY: number
  burstBodyVZ: number
  burstKickX: number
  burstKickY: number
  burstKickZ: number
  burstSeed: number
  // The orbiting stars' table of mass (starTable in tidal_debris.ts), the step's u_starTable, and how many
  // times it has been written: a program is sent it again when that changes
  starTable: Float32Array
  starTableMade: number
}

const isLittleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1

// Packs a color so its bytes read r, g, b, a in memory, the order the GPU attribute expects
export function packColor (r: number, g: number, b: number): number {
  return isLittleEndian
    ? (r | (g << 8) | (b << 16) | (255 << 24)) >>> 0
    : ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0
}

const WHITE = packColor(255, 255, 255)

// Elapsed milliseconds as the scene's seconds, capped against stalls at MAX_FRAME_SCALE 60 Hz frames
export function frameSeconds (elapsedMs: number): number {
  return Math.min(Math.max(elapsedMs, 0) / 1000, MAX_FRAME_SCALE / REFERENCE_FPS)
}

export function createPaletteSampler (palette: ParticleColor[]): PaletteSampler {
  const active = palette.filter(color => color.enabled)
  const colors = new Uint32Array(active.length)
  const cumulativeWeights = new Float32Array(active.length)
  let totalWeight = 0

  active.forEach((color, i) => {
    colors[i] = packColor(color.r, color.g, color.b)
    totalWeight += color.percent
    cumulativeWeights[i] = totalWeight
  })

  return { source: palette, colors, cumulativeWeights, totalWeight }
}

export function samplePaletteColor (palette: PaletteSampler, random: Random): number {
  const last = palette.colors.length - 1
  if (last < 0) return WHITE

  const target = nextRandom(random) * palette.totalWeight
  for (let i = 0; i < last; i++) {
    if (target <= palette.cumulativeWeights[i]) return palette.colors[i]
  }
  return palette.colors[last]
}

export function spawnParticle (field: ParticleField, i: number, z: number, spawn: SpawnSettings) {
  const random = spawn.random
  const angle = nextRandom(random) * Math.PI * 2
  const radius = spawn.radius * Math.sqrt(nextRandom(random))
  field.x[i] = Math.cos(angle) * radius
  field.y[i] = Math.sin(angle) * radius
  field.z[i] = z
  field.vx[i] = 0
  field.vy[i] = 0
  field.color[i] = samplePaletteColor(spawn.palette, spawn.paletteDraws)
  field.alpha[i] = spawn.glowLeast + nextRandom(random) * (1 - spawn.glowLeast)
  field.pulsePhase[i] = nextRandom(random) * Math.PI * 2

  // Its share of Speed Variance's spread (rebirth of step_birth.ts): at Speed Tail 5, 99% of particles stay near the
  // base speed, 1% reach up to 100x
  const r = nextRandom(random)
  field.speedMultiplier[i] = 1 + spawn.speedVariance * (SPEED_LEAST + speedTail(r, spawn.speedTail) * (SPEED_MOST - SPEED_LEAST))
  field.vz[i] = -spawn.speed * field.speedMultiplier[i]
}

// A particle the scene makes (spawnParticle) stands where a flight from the far end with no hole would have
// put it by now, and goes up moving as its fall from there would have it move (bornSpeed). The field the
// camera finds is the stream that has been flowing past the holes all along, so before the newborn are first
// stepped or shown the field's step itself carries them on through their past (settle in field_feedback.ts):
// SETTLE_SCALE 60 Hz frames a step, the longest step the scene takes (10 Hz), with the frame's own numbers,
// for as many steps as settleSteps gives. What a horizon takes or the field leaves on the way is made anew by
// the step's own law, so they stand at the end as the stream stands: each at its place with the speed and
// direction the flight and the holes gave it. With no pull the flight alone moves them, and where they were
// made is already where the stream stands.
// Checked (09.12.2026) on a model of the step written out in Node, one hole at the defaults, 24 000
// particles: made where a flight with no hole puts them, the field read 322 particles within 2 r_s 2 s in
// and 258 at 16.5 s, against 156 for the stream; carried on for 1.3 times the fall below or more, the
// readings of the first 30 s lay within those of the stream's, at Base Speed 0.5, 1.5 and 5, and at 10 Hz
export const SETTLE_SCALE = MAX_FRAME_SCALE
// The span the newborn are carried on by where the flight leaves some of what it brings bound to the hole, in
// falls: how long a body takes to fall from rest from the field's farthest place within Gravity Reach into
// the main hole by Newton's law, with the mass that pulls there as the field's step pulls (pullAt, at Pull
// Falloff 2 the hole's own). The model above read the stream's numbers from 1.3 falls on; less, at 0.9, read
// 256 within 2 r_s at Base Speed 0.5
export const SETTLE_FALLS = 2
// The span where the flight carries the whole field away, in crossings of the field's sphere (about the main
// hole, out to the column's farthest place, past which stepSpace makes anew what goes on away) at the slowest
// speed anything of the flight moves inside it (flowSpeed): nothing is older than the way in from the
// sphere's far side past the hole and out across it, two of its radii, and the turns a close pass adds
// round the photon sphere, which Far Clock slows. On the model of the step (09.12.2026), each newborn going up
// with its fall's speed (bornSpeed) and what leaves the field's side made anew, the last of 24 000 first
// particles was made anew within 0.67 to 2.4 radii's crossing in seventeen scenes where the flight carries the
// field (Pull Falloff 3, 4, 6 and 12, Base Speed 0.5 to 5, the corner of Size 44 and Depth 0, Depth 80, spin
// 0.9 upright and tilted 60 degrees, a planet of Planet Mass 0.01, the hole aside, Far Clock and Relativity 0,
// Gravity 4), never past 0.6 of the span this gives, and the field read as the stream does from then on
export const SETTLE_CROSSINGS = 4
// The e-folds of a speed's fading, or of a body's going off a place it would stand at for ever, that take it
// from a single float's rounding, 2^-24 of it, to its own size: ln 2^24
export const ROUNDING = 24 * Math.LN2
// The span where space grows or shrinks (Expansion), in spans of the e-folds that take a body from a float's
// rounding of the place it would stand at to the field's size (expansionSpan). On the step's model, Hubble's
// drag on, the last first particle was made anew within 2.4 of one in nineteen scenes (Expansion -10 to 100,
// with and without the pull, Base Speed 0, Inertia 0.5, Pull Falloff 4, the corner, a second hole), where the
// drag and the pull hold a body at a place they balance, neither drawing it in nor letting it go, for tens of
// e-folds; and at 4 the field read as at 16 within 2.8 standard deviations by distance, speed and the way it
// goes, both signs (10.12.2026; scripts/laws/birth.mjs, "Where space grows or shrinks")
export const EXPANSE_SPANS = 4
// Under Orbital Force, where the flight carries every birth away: the span without it this many times. On the
// step's model under the stream's drag (Inertia 1, Pull Falloff 2, one hole), the field after it read as one
// 16 to 128 times as old within 3.5 standard deviations by distance, speed and the way it goes, at Orbital
// Force 5 to 1 000 and Base Speeds 0.3 to 3; at Base Speed 1 one span read 4.1 to 5.8 off and two 3.3
// (10.12.2026). Four spans left a field still filling 10 to 15 r_s from the hole where the flight is fast: 2 800
// bodies read 3.7 to 5.2 standard deviations off one four times as old at Orbital Force 5 and Base Speed 3 over
// four seeds, 4.2 to 6.1 at Orbital Force 10 to 40, 3.7 to 4.8 at Base Speed 5; eight read 0.9 to 3.3 over two
// seeds in those five scenes, against eight spans and twelve (14.12.2026)
export const ORBIT_SWEEPS = 8
// Under Orbital Force with no flight (Base Speed 0) where the newborn do not go up in the stream's own state
// (streamKind in newborn_swirl.ts: the field past Gravity Reach, the gas): the falls this many times. Every
// newborn is born at the far end and falls nearly as the last did, so a field carried from its first births
// stays in step with itself until the spread of its cycles mixes it. On the step's model at Inertia 1, Pull
// Falloff 2 and Relativity 1 its counts stopped moving after 512 falls at Orbital Force 5 and 40 (2.9 and 1.8
// standard deviations against 1 024) and after 16 to 64 from 100 to 1 000 (10.12.2026)
export const ORBIT_FALLS = 1024

/**
 * The field's speed of light, CSS pixels per 60 Hz frame, as the step reads it (lightIn in step_laws.ts, the
 * mirror row lightIn): the world's, at any Gravity and with no hole.
 */
export const fieldLight = (step: StepSettings) => step.light

/**
 * The pull at the edge of the main hole's shadow, CSS pixels per 60 Hz frame squared, as the step works it out
 * (edgePull in step_laws.ts): Gravity times nature's G M / R^2 for a hole that size, G M = c^2 r_s / 2 and r_s =
 * R / SHADOW_RADII, so c^2 / (2 SHADOW_RADII R) with c the world's light. The radius is held at a pixel, a floor
 * against a division by nothing while a hole forms. Below 0 it pushes.
 */
export const edgePull = (step: StepSettings) => step.gravityStrength * step.light * step.light / (2 * SHADOW_RADII * Math.max(step.holeRadius, 1))

// The numbers the birth's arithmetic below hands its helpers and gets back, in place. A number handed to a
// function, or returned by one, that the engine does not fold into its caller is a box made at each call:
// settleSteps runs each frame (advance) and bornSpeed for each newborn, and they make none (docs/render.md,
// "The per-frame path allocates nothing")
const birth = new Float64Array(16)
// pullPotential's: how far from the hole, the angular momentum's square and its part along the spin, and the
// potential there
const AT = 0
const MOMENTUM_SQ = 1
const SPIN_MOMENTUM = 2
const POTENTIAL = 3
// flowSpeed's: how far the column reaches aside of the hole, the radius of the field's sphere about it, and the
// slowest speed inside that sphere
const ASIDE = 4
const EDGE = 5
const FLOW = 6
// pairEnergy's: a place and a speed, from x on, and what it gives back
const PLACE_X = 7
const SPEED_X = 10
const ENERGY = 13
// The falls settleSteps last worked out, the field's whole past where it is bound
const FALLS = 14

// The way along the line through the hole from the capture's sphere to the camera at the speed Inertia below 1
// leaves (dampedCrossings), frames, and the numbers it was worked out from: worked out again only when one
// of them moves, for it takes some hundred powers
const axisKept = new Float64Array(10)

// The holes pullPotential and pairEnergy take: the main one, and a second one
const MAIN = 0
const SECOND = 1

/**
 * The potential hole `hole` (MAIN or SECOND) gives the flight's matter `birth[AT]` from it, into
 * `birth[POTENTIAL]`, scene units per 60 Hz frame squared, 0 at its Gravity Reach and beyond, where its pull
 * ends (a second hole's reach is the main one's in the ratio of their shadows, as stepSpace has it): Newton's
 * pull falling by Pull Falloff (pullAt in step_laws.ts), relativity's term for a body whose angular momentum
 * about the hole, per mass, has the square `birth[MOMENTUM_SQ]` (wellPull), and the push the turn of space gives
 * one whose angular momentum along the spin is `birth[SPIN_MOMENTUM]` (stepSpace; the spin as the step is
 * handed it, times Frame Drag), both in scene units squared per frame. Each is a force along the radius for a
 * body whose angular momentum about that hole the step keeps, so round one hole a body's speed squared over two
 * plus this is the same wherever it goes inside the reach.
 */
function pullPotential (step: StepSettings, hole: number) {
  const unit = step.holeDepth / step.focal
  const second = hole === SECOND
  // The shadow of a hole as heavy as what stands there, and its reach (stepSpace's shadows and reaches)
  const heavy = (second ? step.companionRadius : step.holeRadius * step.holeMass) * unit
  const reach = step.gravityReach * unit * (second ? step.companionRadius / Math.max(step.holeRadius, 0.000001) : 1)
  const at = Math.min(birth[AT], reach)
  const n = step.gravityFalloff
  // The pull is edgePull u (R / heavy) (heavy / r)^n, R the main hole's shadow (pullAt): this times r^-n
  const strength = edgePull(step) * unit * (step.holeRadius * unit / heavy) * Math.pow(heavy, n)
  let potential = n === 1 ? strength * Math.log(at / reach) : -strength * (Math.pow(at, 1 - n) - Math.pow(reach, 1 - n)) / (n - 1)
  const light = fieldLight(step) * unit
  if (light > 0 && step.gravityRelativity > 0) {
    potential -= 3 * step.gravityRelativity * birth[MOMENTUM_SQ] * strength * (Math.pow(at, -(n + 1)) - Math.pow(reach, -(n + 1))) / (light * light * (n + 1))
  }
  if (light > 0 && step.gravityStrength > 0 && birth[SPIN_MOMENTUM] !== 0) {
    // The turn of space for a spin of 1, radians per frame in the unit of `light`, held at the Schwarzschild
    // radius (spaceTurn in step_laws.ts), here and at the reach
    const schwarzschild = heavy / SHADOW_RADII
    const near = Math.max(at, schwarzschild)
    const far = Math.max(reach, schwarzschild)
    const turned = Math.pow(heavy / near, step.frameDragFalloff) / (near * near * near) - Math.pow(heavy / far, step.frameDragFalloff) / (far * far * far)
    potential += birth[SPIN_MOMENTUM] * light * schwarzschild * schwarzschild / 2 * turned
  }
  birth[POTENTIAL] = potential
}

// Whether the step has a second hole to pull with, standing somewhere
const hasSecond = (step: StepSettings) => step.companionRadius > 0 &&
  Number.isFinite(step.companionWorldX) && Number.isFinite(step.companionWorldY) && Number.isFinite(step.companionWorldZ)

/**
 * A body's energy per mass in the pull of both holes, into `birth[ENERGY]`: its speed squared over two and each
 * hole's potential (pullPotential) for the angular momentum it has about that hole, at the place `birth[PLACE_X]`
 * on and moving at `birth[SPEED_X]` on, scene units and scene units per 60 Hz frame. Round one hole the step keeps
 * it. Round two, each hole's pull turns the angular momentum about the other, and relativity's term and the turn
 * of space, which ask that angular momentum, no longer add to a potential: there Newton's pull alone keeps it
 */
function pairEnergy (step: StepSettings) {
  const vx = birth[SPEED_X]
  const vy = birth[SPEED_X + 1]
  const vz = birth[SPEED_X + 2]
  let energy = 0.5 * (vx * vx + vy * vy + vz * vz)
  const holes = hasSecond(step) ? 2 : 1
  for (let hole = MAIN; hole < holes; hole++) {
    const second = hole === SECOND
    const ox = birth[PLACE_X] - (second ? step.companionWorldX : step.holeWorldX)
    const oy = birth[PLACE_X + 1] - (second ? step.companionWorldY : step.holeWorldY)
    const oz = birth[PLACE_X + 2] - (second ? step.companionWorldZ : step.holeWorldZ)
    const momentumX = oy * vz - oz * vy
    const momentumY = oz * vx - ox * vz
    const momentumZ = ox * vy - oy * vx
    birth[AT] = Math.sqrt(ox * ox + oy * oy + oz * oz)
    birth[MOMENTUM_SQ] = momentumX * momentumX + momentumY * momentumY + momentumZ * momentumZ
    // Along the spin as the step stands it there (stepSpace: x right, y down, z away from the camera)
    birth[SPIN_MOMENTUM] = second
      ? step.companionSpinRight * momentumX - step.companionSpinUp * momentumY - step.companionSpinToward * momentumZ
      : step.spinRight * momentumX - step.spinUp * momentumY - step.spinToward * momentumZ
    pullPotential(step, hole)
    energy += birth[POTENTIAL]
  }
  birth[ENERGY] = energy
}

/**
 * The speed newborn `i` of `field` goes up with (send in field_feedback.ts), into `out` from `at` on, scene units
 * per 60 Hz frame. spawnParticle gave it a place and the flight's speed; matter that flew so from the far end
 * would have fallen toward the main hole on the way, so it moves toward the hole at the speed that fall gave it,
 * by the step's own pull (pullPotential), and round it at the flight's, so it keeps the flight's angular
 * momentum. Placed with the flight's own speed it was slower than anything the stream holds there, bound where
 * its birth was not, and what of it no horizon took orbited the hole for good: on the model of the step
 * (09.12.2026) 280 particles of the default field within 60 r_s, 1 280 at Base Speed 5, on orbits no birth at
 * the far end has. It goes toward the hole, never out from it: going out from near the hole it would have come
 * out of a periapsis, which matter with so little angular momentum never leaves, and with the fall's speed it
 * flew out of the horizon's reach as nothing of the stream does.
 * With a second hole it goes up moving along the two holes' pull where it stands at the speed that leaves it its
 * birth's energy in the pull of both (pairEnergy), and across that pull at the flight's: the pull of two holes
 * points at neither, and a speed along it is what a fall gives (E13b, 09.12.2026). Round one hole that is the
 * radius, and the two are one law. The step's pull keeps a speed squared over two plus the potential only where
 * it keeps the speed whole: at Inertia below 1, under Expansion and with no pull it goes up with the flight's
 * own, and inside a horizon's sphere, which takes it before it moves.
 */
export function bornSpeed (step: StepSettings, field: ParticleField, i: number, out: Float32Array, at: number) {
  const vx = field.vx[i]
  const vy = field.vy[i]
  const vz = field.vz[i]
  out[at] = vx
  out[at + 1] = vy
  out[at + 2] = vz
  const unit = step.holeDepth / step.focal
  const placed = Number.isFinite(step.holeWorldX) && Number.isFinite(step.holeWorldY) && Number.isFinite(step.holeWorldZ)
  if (!(step.gravityInertia >= 1) || !(step.gravityStrength > 0) || step.expansion !== 0 ||
    !(step.holeRadius > 0) || !placed || !(unit > 0)) return
  const ox = field.x[i] - step.holeWorldX
  const oy = field.y[i] - step.holeWorldY
  const oz = field.z[i] - step.holeWorldZ
  const away = Math.sqrt(ox * ox + oy * oy + oz * oz)
  if (!(away > step.captureRadius * unit)) return
  if (hasSecond(step)) {
    pairBorn(step, field, i, out, at)
    return
  }
  // Its angular momentum about the hole, the straight flight's, in the scene's axes, and along the spin as the
  // step stands it there (stepSpace: x right, y down, z away from the camera)
  const momentumX = oy * vz - oz * vy
  const momentumY = oz * vx - ox * vz
  const momentumZ = ox * vy - oy * vx
  birth[MOMENTUM_SQ] = momentumX * momentumX + momentumY * momentumY + momentumZ * momentumZ
  birth[SPIN_MOMENTUM] = step.spinRight * momentumX - step.spinUp * momentumY - step.spinToward * momentumZ
  // The potential where it was born, the far end or by the camera for a flight away from it (rebirth in
  // step_birth.ts), and where it stands
  const bornZ = (vz > 0 ? 0 : step.farZ) - step.holeWorldZ
  birth[AT] = Math.sqrt(ox * ox + oy * oy + bornZ * bornZ)
  pullPotential(step, MAIN)
  const atBirth = birth[POTENTIAL]
  birth[AT] = away
  pullPotential(step, MAIN)
  // Its speed along the radius, and the one its fall from its birth leaves it, toward the hole
  const radial = (vx * ox + vy * oy + vz * oz) / away
  const fallen = radial * radial + 2 * (atBirth - birth[POTENTIAL])
  const change = (-Math.sqrt(Math.max(fallen, 0)) - radial) / away
  out[at] = vx + change * ox
  out[at + 1] = vy + change * oy
  out[at + 2] = vz + change * oz
}

/**
 * bornSpeed with a second hole: newborn `i`, outside the main hole's sphere, goes up with its birth's energy in
 * the pull of both (pairEnergy), its speed along the two holes' pull where it stands changed by what that asks,
 * into `out` from `at` on. The energy is a quadratic in that change, its speed's square and the squares of its
 * angular momenta about the holes being one each, so three energies give it whole. Of its two roots it takes the
 * one that moves it the more along the pull; where its place lies beyond the turning point of its birth's energy,
 * none, and it goes up at that point, with no less energy than its birth's
 */
function pairBorn (step: StepSettings, field: ParticleField, i: number, out: Float32Array, at: number) {
  const unit = step.holeDepth / step.focal
  const x = field.x[i]
  const y = field.y[i]
  const z = field.z[i]
  const vx = field.vx[i]
  const vy = field.vy[i]
  const vz = field.vz[i]
  const sx = x - step.companionWorldX
  const sy = y - step.companionWorldY
  const sz = z - step.companionWorldZ
  if (!((sx * sx + sy * sy + sz * sz) > (step.companionCapture * unit) ** 2)) return
  // The way the two holes pull it where it stands, each by Newton's pull out to its reach (pullAt)
  let gx = 0
  let gy = 0
  let gz = 0
  const n = step.gravityFalloff
  for (let hole = MAIN; hole <= SECOND; hole++) {
    const second = hole === SECOND
    const hx = x - (second ? step.companionWorldX : step.holeWorldX)
    const hy = y - (second ? step.companionWorldY : step.holeWorldY)
    const hz = z - (second ? step.companionWorldZ : step.holeWorldZ)
    const dist = Math.sqrt(hx * hx + hy * hy + hz * hz)
    const heavy = (second ? step.companionRadius : step.holeRadius * step.holeMass) * unit
    const reach = step.gravityReach * unit * (second ? step.companionRadius / Math.max(step.holeRadius, 0.000001) : 1)
    if (!(dist < reach)) continue
    const pull = (step.holeRadius * unit / heavy) * Math.pow(heavy / dist, n) / dist
    gx -= hx * pull
    gy -= hy * pull
    gz -= hz * pull
  }
  const size = Math.sqrt(gx * gx + gy * gy + gz * gz)
  // Beyond both reaches: no fall, and its potential there is none, no less than its birth's
  if (!(size > 0)) return
  gx /= size
  gy /= size
  gz /= size
  // Its energy at its birth, the far end or by the camera for a flight away from it (rebirth in step_birth.ts),
  // with the flight's speed
  birth[PLACE_X] = x
  birth[PLACE_X + 1] = y
  birth[PLACE_X + 2] = vz > 0 ? 0 : step.farZ
  birth[SPEED_X] = vx
  birth[SPEED_X + 1] = vy
  birth[SPEED_X + 2] = vz
  pairEnergy(step)
  const atBirth = birth[ENERGY]
  // Where it stands, by how much its speed along the pull is changed: none, and as much as its speed or its
  // fall's either way
  birth[PLACE_X + 2] = z
  pairEnergy(step)
  const still = birth[ENERGY] - atBirth
  const scale = Math.sqrt(vx * vx + vy * vy + vz * vz) + Math.sqrt(2 * Math.abs(still))
  if (!(scale > 0)) return
  birth[SPEED_X] = vx + scale * gx
  birth[SPEED_X + 1] = vy + scale * gy
  birth[SPEED_X + 2] = vz + scale * gz
  pairEnergy(step)
  const ahead = birth[ENERGY] - atBirth
  birth[SPEED_X] = vx - scale * gx
  birth[SPEED_X + 1] = vy - scale * gy
  birth[SPEED_X + 2] = vz - scale * gz
  pairEnergy(step)
  const behind = birth[ENERGY] - atBirth
  // The energy over its birth's is a t^2 + b t + c, t the change along the pull
  const a = (ahead + behind - 2 * still) / (2 * scale * scale)
  const b = (ahead - behind) / (2 * scale)
  const c = still
  const along = vx * gx + vy * gy + vz * gz
  const ask = b * b - 4 * a * c
  let change = 0
  if (a > 0) {
    if (ask >= 0) {
      // The larger root, taken without the difference of two near numbers
      const root = Math.sqrt(ask)
      const q = b >= 0 ? -b - root : -b + root
      change = b >= 0 ? (q !== 0 ? 2 * c / q : 0) : q / (2 * a)
    } else change = -b / (2 * a)
  } else if (a < 0 ? ask >= 0 : b !== 0) {
    // Where relativity's term outgrows the speed's square: the root that moves it along the pull and changes
    // its speed the least
    const root = a < 0 ? Math.sqrt(ask) : 0
    const first = a < 0 ? (-b + root) / (2 * a) : -c / b
    const second = a < 0 ? (-b - root) / (2 * a) : first
    const firstFits = along + first >= 0
    const secondFits = along + second >= 0
    if (firstFits && (!secondFits || Math.abs(first) <= Math.abs(second))) change = first
    else if (secondFits) change = second
  }
  if (!Number.isFinite(change)) return
  out[at] = vx + change * gx
  out[at + 1] = vy + change * gy
  out[at + 2] = vz + change * gz
}

/**
 * How many steps of SETTLE_SCALE frames the flight's newborn are carried on by before their first frame
 * (field_feedback.ts, settle): nothing they are given then is older than that span, so the field ends as the
 * stream stands. Matter in orbit asks a span of its own (orbitKind in orbit_age.ts), and the field's past is the
 * longer of the two (scene.ts); the falls this works out are settleFalls'. Where the flight carries every birth away it is SETTLE_CROSSINGS crossings of the field's
 * sphere at the slowest speed inside it (flowSpeed), and the lesser of that and the falls; elsewhere
 * SETTLE_FALLS falls into the main hole from the field's farthest place within Gravity Reach, however many
 * steps that takes: no past is cut (the operator, 09.12.2026: the whole of it, whatever it costs). Below Inertia 1
 * the crossings at the speed Inertia leaves (dampedCrossings) where one hole pulls a flight toward the camera,
 * and elsewhere the falls Inertia drags (dampedFall), E13f. Where space grows or shrinks Expansion's span
 * (expansionSpan), and below Inertia 1 with a pull the longer of it and the falls Inertia drags. `step` is
 * the frame's step numbers and `spawn` the birth's, its disc's radius in scene units and Speed Variance. 0 with
 * no pull, which leaves the flight alone.
 */
export function settleSteps (step: StepSettings, spawn: SpawnSettings) {
  birth[FALLS] = 0
  // Scene units in a CSS pixel at the hole's depth, as the step has them
  const unit = step.holeDepth / step.focal
  const placed = Number.isFinite(step.holeWorldX) && Number.isFinite(step.holeWorldY) && Number.isFinite(step.holeWorldZ)
  const pulls = step.holeRadius > 0 && step.gravityStrength !== 0 && placed && unit > 0
  // Where space grows or shrinks its own span, with no pull, and with one where the step's model measured it
  // (expansionHolds); elsewhere the falls
  const expanding = step.expansion !== 0 && (!pulls || expansionHolds(step)) ? expansionSpan(step, spawn) : 0
  if (!pulls) return expanding
  // The field's farthest place from the hole: its column of the birth disc's radius about the line of flight,
  // from the camera to the far end; within Gravity Reach for the falls
  const aside = Math.sqrt(step.holeWorldX * step.holeWorldX + step.holeWorldY * step.holeWorldY) + spawn.radius
  const along = Math.max(step.holeWorldZ, step.farZ - step.holeWorldZ)
  const edge = Math.sqrt(aside * aside + along * along)
  const farthest = Math.min(edge, step.gravityReach * unit)
  if (!(farthest > 0)) return 0
  // The pull there, per 60 Hz frame squared, as the step works it out (pullAt in step_laws.ts): Gravity at the
  // shadow's edge falling by Pull Falloff from what stands at the hole, as heavy as its mass makes it
  const heavy = step.holeRadius * unit * step.holeMass
  const pull = Math.abs(edgePull(step)) * unit / step.holeMass * Math.pow(heavy / farthest, step.gravityFalloff)
  // The fall from rest under the mass that pulls so there, GM = pull d^2: (pi / 2) sqrt(d^3 / 2GM); where the
  // step keeps less than a body's whole speed, the fall Inertia drags (dampedFall)
  const damped = step.gravityInertia < 1
  const fall = damped ? dampedFall(step, farthest) : Math.PI / 2 * Math.sqrt(farthest / (2 * pull))
  const falls = Math.ceil(SETTLE_FALLS * fall / SETTLE_SCALE)
  birth[FALLS] = Number.isFinite(falls) ? falls : 0
  birth[ASIDE] = aside
  birth[EDGE] = edge
  // Below Inertia 1 the longer of Expansion's span and the falls Inertia drags (dampedFall): where space shrinks
  // the drag and the carry hold the field on the line through the hole toward the camera, about the turnaround
  // radius, where Inertia's drag turns from the hole's static frame to space's, and the field fills that trap as
  // its bodies fall into it dragged. On the step's model the trap took 325 to 15 675 steps to hold 5 600 bodies
  // at Expansion -0.3, -1 and -3 and Inertia 0, 0.5 and 0.9, where Expansion's span is 275 to 2 745 and the
  // falls 1.87 to 263 times that (14.12.2026; scripts/laws/birth.mjs, "Where space grows or shrinks"). Nothing
  // proves the falls bound every trap; a growing space takes them too, unmeasured, so that no past is cut
  if (expanding > 0) return damped && birth[FALLS] > expanding ? birth[FALLS] : expanding
  const swirled = orbitalSpan(step, spawn, falls)
  if (swirled > 0) return swirled
  if (damped) {
    // Below Inertia 1 the flight's crossings at the speed Inertia leaves, where they hold, and elsewhere the falls
    const across = Math.ceil(dampedCrossings(step, spawn) / SETTLE_SCALE)
    const steps = Number.isFinite(across) ? across : falls
    return Number.isFinite(steps) ? steps : 0
  }
  flowSpeed(step, spawn)
  const crossings = Math.ceil(SETTLE_CROSSINGS * edge / birth[FLOW] / SETTLE_SCALE)
  const steps = Math.min(falls, crossings)
  return Number.isFinite(steps) ? steps : 0
}

/**
 * The past under Orbital Force where the step's model measured it (ORBIT_SWEEPS, ORBIT_FALLS), steps; 0
 * elsewhere, where the span stays the one without it (E22): Inertia below 1, Pull Falloff other than 2, a
 * second hole, a spin or a shape; with no flight, Relativity below 1 and Orbital Force between 5 and 40; and a
 * flight that does not carry every birth away. With no flight the stream's own state takes its place where
 * newborn_swirl.ts places it or the card runs it in passes (streamKind, in scene.ts)
 */
function orbitalSpan (step: StepSettings, spawn: SpawnSettings, falls: number) {
  const spinning = step.spinRight !== 0 || step.spinUp !== 0 || step.spinToward !== 0
  if (step.orbitalStrength === 0 || step.gravityInertia < 1 || step.gravityFalloff !== 2 || !(step.gravityStrength > 0) ||
    hasSecond(step) || spinning || step.shapeHeld > 0) return 0
  const force = Math.abs(step.orbitalStrength)
  if (step.speed === 0) return step.gravityRelativity === 1 && (force === 5 || force >= 40) && Number.isFinite(falls) ? falls * ORBIT_FALLS : 0
  flowSpeed(step, spawn)
  if (!(birth[FLOW] > 0)) return 0
  const crossings = Math.ceil(SETTLE_CROSSINGS * birth[EDGE] / birth[FLOW] / SETTLE_SCALE)
  const steps = ORBIT_SWEEPS * Math.min(falls, crossings)
  return Number.isFinite(steps) ? steps : 0
}

/**
 * Where the pull leaves Expansion's span measured on the step's model (scripts/laws/birth.mjs, "Where space grows
 * or shrinks"): a pull or a push at any Pull Falloff, any Inertia, a second hole where the step keeps the two
 * holes' energy (flowSpeed). Not round a spin or with Orbital Force, which the model has not measured it under for
 * the flight's matter, nor with matter in a shape; nor round a second hole off nature's knobs, which keeps its whole
 * past (the decision of 10.12.2026: no stand-in where the knobs leave nature), though on the model at Pull
 * Falloff 6, Relativity 0.5, a close pair, the last first particle went within 0.60 of the span
 */
function expansionHolds (step: StepSettings) {
  const spinning = step.spinRight !== 0 || step.spinUp !== 0 || step.spinToward !== 0 ||
    step.companionSpinRight !== 0 || step.companionSpinUp !== 0 || step.companionSpinToward !== 0
  if (spinning || step.orbitalStrength !== 0 || step.shapeHeld > 0) return false
  if (!hasSecond(step)) return true
  const light = fieldLight(step) * step.holeDepth / step.focal
  const exact = step.gravityFalloff === 2 && step.gravityRelativity === 1 && step.gravityStrength === 1
  return !(step.gravityRelativity > 0 && light > 0) || exact
}

/**
 * The past where space grows or shrinks (Expansion, E13g), steps of SETTLE_SCALE frames. Space carries the
 * flight's matter from the field's middle at H a frame (expanded in step_laws.ts) and drags the speed it keeps
 * beside its flight as 1 / a (hubbleDrag), so a body's place from the middle goes as y' = u + H y: with no pull
 * the one place it would stand at, -u / H, holds none nearer it than a float's rounding while space grows, and
 * draws all in while it shrinks, so ROUNDING e-folds of H and the log of the field's size over the least it is
 * measured from (Field Depth growing, the middle's sphere shrinking) take every body out of the field or onto
 * that place. The pull adds places where it and the drag balance, which neither draw a body in nor let it go
 * (their rates are sqrt(H^2 + mu), mu the pull's tidal rates, and across the radius those are below 0): there
 * the span is EXPANSE_SPANS of those e-folds, measured. Every pull, and none; below Inertia 1 with a pull
 * settleSteps takes the longer of it and the falls Inertia drags, which fill the trap the drag and the carry make.
 */
function expansionSpan (step: StepSettings, spawn: SpawnSettings) {
  const rate = Math.abs(step.expansion)
  const size = Math.sqrt(step.farZ * step.farZ + 4 * EXPANSE_SIDE * EXPANSE_SIDE * spawn.radius * spawn.radius)
  const least = step.expansion > 0 ? step.farZ : EXPANSE_MIDDLE * step.farZ
  const steps = Math.ceil(EXPANSE_SPANS * (ROUNDING + Math.log(size / least)) / rate / SETTLE_SCALE)
  return Number.isFinite(steps) && steps > 0 ? steps : 0
}

/**
 * The frames a speed a body was born with takes to fade into the one Inertia below 1 leaves it: the step keeps
 * the share Inertia a 60 Hz frame of what it moves at beside that speed (inertiaOver in step_laws.ts), so what
 * it was born with is a float's rounding of itself after ROUNDING e-folds of Inertia^t. 0 at Inertia 0, where
 * nothing is kept.
 */
function fadeOf (step: StepSettings) {
  return step.gravityInertia > 0 ? ROUNDING / -Math.log(step.gravityInertia) : 0
}

/**
 * A body's fall from rest at `farthest` scene units from the main hole into its capture's sphere where the step
 * keeps the share Inertia below 1 of its speed a 60 Hz frame, frames: its speed fades into the pull's over 1 -
 * Inertia (fadeOf), and it falls at that, so the fall is the fade and (1 - I) the integral of dr / F(r), the
 * pull F falling by Pull Falloff n from what stands at the hole (pullAt in step_laws.ts): (1 - I) (d^(n + 1) -
 * c^(n + 1)) / ((n + 1) F(R) R^n), R the shadow of a hole as heavy. On the step's model at Base Speed 0 the last
 * of 500 first particles fell in at 0.99 of it at Inertia 0.5 and 0.9, and at 0.81 at 0.99, where a near pass
 * swings round the hole before Inertia takes it (10.12.2026)
 */
function dampedFall (step: StepSettings, farthest: number) {
  const unit = step.holeDepth / step.focal
  const heavy = step.holeRadius * unit * step.holeMass
  const edge = Math.abs(edgePull(step)) * unit / step.holeMass
  const capture = Math.min(step.captureRadius * unit, farthest)
  const n = step.gravityFalloff
  const fall = (1 - step.gravityInertia) * (farthest ** (n + 1) - capture ** (n + 1)) / ((n + 1) * edge * heavy ** n)
  return fadeOf(step) + fall
}

/**
 * The span the flight's matter takes to leave the field where the step keeps the share Inertia below 1 of its
 * speed a 60 Hz frame, frames; NaN where it does not hold. Once what it was born with has faded (fadeOf), a
 * body moves at the speed the pull and Inertia leave, u = flow + F / (1 - Inertia): the flight's and the pull's
 * own pace. That is the slope of s z + U / (1 - I), U the pull's potential, so nothing goes round for ever, and
 * only one place stands still: on the line through the hole toward the camera, where the pull's pace meets the
 * flight's, d* out, whence what lies nearer falls in and what lies farther goes on. So the span is the fade,
 * SETTLE_CROSSINGS crossings of the field's sphere at the slowest share of the flight s, and the way along that
 * line from the capture's sphere to the camera at the speed it leaves, |s - F(r) / (1 - I)|, which the place
 * that stands still slows to nothing: a body is off it by a float's rounding at least, and ROUNDING e-folds of
 * its going off at n s / d* a frame take it from there (axisTime). It holds for one hole that pulls (Gravity
 * above 0), a flight toward the camera, no Expansion and no shape
 */
function dampedCrossings (step: StepSettings, spawn: SpawnSettings) {
  const placed = Number.isFinite(step.holeWorldX) && Number.isFinite(step.holeWorldY) && Number.isFinite(step.holeWorldZ)
  const spinning = step.spinRight !== 0 || step.spinUp !== 0 || step.spinToward !== 0
  if (!(step.gravityStrength > 0) || !(step.speed > 0) || step.expansion !== 0 || step.shapeHeld > 0 || hasSecond(step) ||
    spinning || !placed) return NaN
  const unit = step.holeDepth / step.focal
  const slowest = step.speed * Math.min(1 + SPEED_LEAST * spawn.speedVariance, 1 + SPEED_MOST * spawn.speedVariance)
  const heavy = step.holeRadius * unit * step.holeMass
  const light = fieldLight(step) * unit
  // The pull's pace at the shadow's edge of a hole as heavy, scene units a frame
  const pace = Math.abs(edgePull(step)) * unit / step.holeMass / (1 - step.gravityInertia)
  const way = axisTime(slowest, pace, heavy, step.gravityFalloff, step.captureRadius * unit, step.gravityReach * unit, step.holeWorldZ, light, step.gravityFarClock)
  return fadeOf(step) + SETTLE_CROSSINGS * birth[EDGE] / seenSpeed(slowest, light, step.gravityFarClock) + way
}

/**
 * A speed `v` as the far camera sees it away from the holes, its clock slowed by its speed alone at Far Clock
 * `clock` (stepSpace): v (1 + (1 / sqrt(1 + v^2 / c^2) - 1) clock).
 */
function seenSpeed (v: number, light: number, clock: number) {
  return light > 0 ? v * (1 + (1 / Math.sqrt(1 + v * v / (light * light)) - 1) * clock) : v
}

/**
 * The frames a body takes along the line through the hole from the capture's sphere `capture` out to `far`
 * moving at |s - P(r)|, P(r) = `pace` (`heavy` / r)^n the pull's pace within `reach` and 0 past it, as the far
 * camera sees it (seenSpeed, light `light` and Far Clock `clock`): the time of dr / |s - P| (dampedCrossings). Where P meets s, at d* = heavy (pace / s)^(1 / n), what stands within a
 * float's rounding of d* is taken as the rounding off it, and the time there is ROUNDING e-folds at n s / d*.
 * Infinity where P is s all along (Pull Falloff 0, the pace the flight's). Kept until a number moves.
 */
function axisTime (s: number, pace: number, heavy: number, n: number, capture: number, reach: number, far: number, light: number, clock: number) {
  const k = axisKept
  if (k[1] === s && k[2] === pace && k[3] === heavy && k[4] === n && k[5] === capture && k[6] === reach && k[7] === far &&
    k[8] === light && k[9] === clock) return k[0]
  k[1] = s; k[2] = pace; k[3] = heavy; k[4] = n; k[5] = capture; k[6] = reach; k[7] = far; k[8] = light; k[9] = clock
  axisLight = light
  axisClock = clock
  const end = Math.min(far, reach)
  let time = far > reach && reach > capture ? (far - Math.max(reach, capture)) / seenSpeed(s, light, clock) : 0
  if (end > capture) {
    if (n === 0) time = pace === s ? Infinity : time + (end - capture) / seenSpeed(Math.abs(s - pace), light, clock)
    else {
      const still = heavy * Math.pow(pace / s, 1 / n)
      const off = Math.pow(2, -24)
      if (still > capture && still < end) {
        // Either side of d*, by the log of the distance from it, which the speed grows with near it
        time += axisPiece(s, pace, heavy, n, still, -1, Math.log(off * still), Math.log(still - capture))
        time += axisPiece(s, pace, heavy, n, still, 1, Math.log(off * still), Math.log(end - still))
      } else time += axisPiece(s, pace, heavy, n, 0, 1, Math.log(capture), Math.log(end))
    }
  }
  k[0] = time
  return time
}

// The time of dr / |s - P(r)| over r = from + side e^y, y from `low` to `high` (Simpson's rule on 128 pieces):
// by the log of the radius where `from` is 0, by the log of the distance from d* on either side of it
const AXIS_PIECES = 128
// The light and Far Clock axisTime hands axisPiece
let axisLight = 0
let axisClock = 0
function axisPiece (s: number, pace: number, heavy: number, n: number, from: number, side: number, low: number, high: number) {
  if (!(high > low)) return 0
  const h = (high - low) / AXIS_PIECES
  let sum = 0
  for (let i = 0; i <= AXIS_PIECES; i++) {
    const y = low + i * h
    const step = Math.exp(y)
    const r = from + side * step
    const f = step / seenSpeed(Math.abs(s - pace * Math.pow(heavy / r, n)), axisLight, axisClock)
    sum += (i === 0 || i === AXIS_PIECES ? 1 : i % 2 === 1 ? 4 : 2) * f
  }
  return sum * h / 3
}

/** The falls settleSteps last worked out, steps of SETTLE_SCALE frames: 0 where it gave none. */
export const settleFalls = () => birth[FALLS]

/**
 * The slowest speed the flight's matter moves at inside the field's sphere, of radius `birth[EDGE]` about the
 * main hole, as the far camera sees it, scene units per 60 Hz frame, into `birth[FLOW]`; 0 where the flight does
 * not carry every birth away. Every birth is unbound when the slowest share is, born at the far end where it
 * comes nearest the hole and with the most angular momentum a birth has, at the column's edge `birth[ASIDE]`
 * from the line through the hole, whose relativity's term and turn of space draw it in the most; its speed
 * squared over two and the potential then add to no less than at its birth wherever it goes, and since the
 * potential grows outward no newborn is slower inside the sphere than at its edge (each goes up with its fall's
 * speed, bornSpeed). It holds where the step keeps a body's speed whole (Inertia 1, no Expansion, Gravity above
 * 0), for a flight toward the camera of the flight's matter, whatever share of the field is born in orbit or lives
 * on the sheet, which neither moves nor meets it: matter in a shape follows laws of its own.
 * A second hole adds its potential: each hole's least over the births, nearest it and with the most angular
 * momentum about it, and inside the sphere each hole's most, where the sphere lies farthest from it (E13b,
 * 09.12.2026). Round two holes the step keeps the energy where Newton's pull alone acts, at Relativity 0, and on
 * their still metric's geodesic at Pull Falloff 2, Relativity 1 and Gravity 1, where a hole spins at Frame Drag 1
 * and Drag Falloff 0 too (E18); there, on the step's model, every first particle was made anew within the span
 * (scripts/laws/birth.mjs).
 * Elsewhere the past is the falls
 */
function flowSpeed (step: StepSettings, spawn: SpawnSettings) {
  birth[FLOW] = 0
  if (!(step.gravityInertia >= 1) || !(step.gravityStrength > 0) || !(step.speed > 0) || step.expansion !== 0 || step.shapeHeld > 0) return
  const unit = step.holeDepth / step.focal
  const light = fieldLight(step) * unit
  // The slowest share of the flight a particle is born with (spawnParticle, rebirth), the birth disc's place
  // nearest the hole and the angular momentum of a birth at its edge farthest aside
  const slowest = step.speed * Math.min(1 + SPEED_LEAST * spawn.speedVariance, 1 + SPEED_MOST * spawn.speedVariance)
  const nearestAside = Math.max(Math.sqrt(step.holeWorldX * step.holeWorldX + step.holeWorldY * step.holeWorldY) - spawn.radius, 0)
  const nearestAlong = step.farZ - step.holeWorldZ
  const most = birth[ASIDE] * slowest
  const spin = Math.sqrt(step.spinRight * step.spinRight + step.spinUp * step.spinUp + step.spinToward * step.spinToward)
  birth[AT] = Math.sqrt(nearestAside * nearestAside + nearestAlong * nearestAlong)
  birth[MOMENTUM_SQ] = most * most
  birth[SPIN_MOMENTUM] = -spin * most
  pullPotential(step, MAIN)
  let energy = 0.5 * slowest * slowest + birth[POTENTIAL]
  const second = hasSecond(step)
  // Round two holes the step keeps the energy by Newton's pull (Relativity 0), and on their static metric's
  // geodesic where it moves a body by that (Pull Falloff 2, Relativity 1, Gravity 1; docs/scene/companion.md,
  // "The field of two holes"), the past's pair standing still, and where a hole spins at Frame Drag 1 and Drag
  // Falloff 0 on that metric with each hole's own field Kerr's (E18). Elsewhere relativity's term and a spin's push, each taken with the angular momentum
  // about its own hole, which the other's pull turns, add to no potential, and on the step's model a close pair
  // (Companion Size 1, Companion Distance 2.2, Base Speed 0.148) held a first particle 2.7 crossings' spans:
  // there the past stays the falls (the decision of 10.12.2026: no stand-in where the knobs leave nature)
  const spinning = step.spinRight !== 0 || step.spinUp !== 0 || step.spinToward !== 0 ||
    step.companionSpinRight !== 0 || step.companionSpinUp !== 0 || step.companionSpinToward !== 0
  const exact = step.gravityFalloff === 2 && step.gravityRelativity === 1 && step.gravityStrength === 1
  const kerr = exact && light > 0 && step.frameDrag === 1 && step.frameDragFalloff === 0
  if (second && (spinning ? !kerr : step.gravityRelativity > 0 && light > 0 && !exact)) return
  // The second hole's least potential over the births: nearest it, and with the most angular momentum about it
  const secondAside = second ? Math.sqrt(step.companionWorldX * step.companionWorldX + step.companionWorldY * step.companionWorldY) : 0
  if (second) {
    const secondNearest = Math.max(secondAside - spawn.radius, 0)
    const secondAlong = step.farZ - step.companionWorldZ
    const secondMost = (secondAside + spawn.radius) * slowest
    const secondSpin = Math.sqrt(step.companionSpinRight * step.companionSpinRight + step.companionSpinUp * step.companionSpinUp +
      step.companionSpinToward * step.companionSpinToward)
    birth[AT] = Math.sqrt(secondNearest * secondNearest + secondAlong * secondAlong)
    birth[MOMENTUM_SQ] = secondMost * secondMost
    birth[SPIN_MOMENTUM] = -secondSpin * secondMost
    pullPotential(step, SECOND)
    energy += birth[POTENTIAL]
  }
  if (!(energy >= 0)) return
  birth[AT] = birth[EDGE]
  birth[MOMENTUM_SQ] = 0
  birth[SPIN_MOMENTUM] = 0
  pullPotential(step, MAIN)
  let left = energy - birth[POTENTIAL]
  if (second) {
    // The sphere's place farthest from the second hole: its radius beyond the second hole's distance from the main
    const apartX = step.companionWorldX - step.holeWorldX
    const apartY = step.companionWorldY - step.holeWorldY
    const apartZ = step.companionWorldZ - step.holeWorldZ
    birth[AT] = Math.sqrt(apartX * apartX + apartY * apartY + apartZ * apartZ) + birth[EDGE]
    pullPotential(step, SECOND)
    left -= birth[POTENTIAL]
  }
  const inside = Math.sqrt(2 * left)
  // As the far camera sees it away from the hole, its clock slowed by its speed alone (Far Clock, stepSpace)
  birth[FLOW] = inside * (1 + (1 / Math.sqrt(1 + inside * inside / (light * light)) - 1) * step.gravityFarClock)
}

function growFloats (source: Float32Array, capacity: number): Float32Array {
  const grown = new Float32Array(capacity)
  grown.set(source)
  return grown
}

export function createParticleField (): ParticleField {
  return {
    count: 0,
    capacity: 0,
    x: new Float32Array(0),
    y: new Float32Array(0),
    z: new Float32Array(0),
    alpha: new Float32Array(0),
    pulsePhase: new Float32Array(0),
    speedMultiplier: new Float32Array(0),
    color: new Uint32Array(0),
    vx: new Float32Array(0),
    vy: new Float32Array(0),
    vz: new Float32Array(0)
  }
}

// Changes the particle count, keeping existing particles; storage only ever grows
export function setParticleCount (field: ParticleField, requested: number, spawn: SpawnSettings) {
  // A count sizes typed arrays, so it is a whole number whatever a setting or a saved value holds
  const count = Math.max(0, Math.floor(requested))
  if (count > field.capacity) {
    field.capacity = count
    field.x = growFloats(field.x, count)
    field.y = growFloats(field.y, count)
    field.z = growFloats(field.z, count)
    field.alpha = growFloats(field.alpha, count)
    field.pulsePhase = growFloats(field.pulsePhase, count)
    field.speedMultiplier = growFloats(field.speedMultiplier, count)
    field.vx = growFloats(field.vx, count)
    field.vy = growFloats(field.vy, count)
    field.vz = growFloats(field.vz, count)
    const color = new Uint32Array(count)
    color.set(field.color)
    field.color = color
  }

  for (let i = field.count; i < count; i++) {
    spawnParticle(field, i, nextRandom(spawn.random) * spawn.farZ, spawn)
  }
  field.count = count
}

// What a frame's step is handed of the field's count and of how its newborn are made (FieldInput of
// field_feedback.ts holds it)
export interface FieldCounted {
  fieldCount: number
  fieldBorn: number
  palette: PaletteSampler
  spawnRadius: number
  speedVariance: number
}

/**
 * Brings the field to `fieldCount` particles, the count the settings ask (none with the field off), and hands
 * `frame` its count and how its newborn are made.
 */
export function countField (frame: FieldCounted, field: ParticleField, spawn: SpawnSettings, fieldCount: number) {
  if (fieldCount !== field.count) {
    // The newborn go to the graphics card with the next step
    if (fieldCount > field.count) frame.fieldBorn = Math.min(frame.fieldBorn, field.count)
    setParticleCount(field, fieldCount, spawn)
  }
  frame.fieldCount = field.count
  frame.palette = spawn.palette
  frame.spawnRadius = spawn.radius
  frame.speedVariance = spawn.speedVariance
}

// Copies the settings the step takes unchanged from `state` into `settings`, allocating nothing
export function copyStepSettings (settings: StepSettings, state: StepCopied) {
  for (let i = 0; i < STEP_COPIES.length; i++) {
    const key = STEP_COPIES[i]
    settings[key] = state[key]
  }
}

// What the holes pull with, take and turn, laid for the step each frame (advance's stage layPulls in scene.ts):
// the record it hands the stages after it
export interface HolePulls {
  lighter: number
  aloneGrowth: number
  spaceRate: number
  lensGrowth: number
  lensHorizon: number
  skyOnly: boolean
  mainTaken: number
  secondTaken: number
  starPush: number
  spinShare: number
  secondLength: number
  secondShare: number
}
// What layHolePulls reads of a frame's clocks (scene.ts's Clocks)
export interface PullsClocks {
  frameScale: number
  viewportWidth: number
  viewportHeight: number
  animationTime: number
  state: SimulationSettings
}
// What layHolePulls reads of where the holes flew and what stands in the main one's stead (scene.ts's Flown)
export interface PullsFlown {
  speed: number
  centerX: number
  centerY: number
  horizon: number
  planetAt: number
  starAt: number
  massShare: number
  companionRadius: number
}
// What layHolePulls reads of the camera and the spins as they stand in the scene (scene.ts's Camera)
export interface PullsCamera {
  sceneRight: number
  sceneUp: number
  sceneToward: number
  spinToward: number
  across: number
  spin: number
  secondRight: number
  secondUp: number
  secondToward: number
  companionSpin: number
}

// The step's numbers worked out from several: what the holes pull with, take and turn, after the settings it
// takes unchanged (copyStepSettings); the frame is told the point the field is born around. Allocates nothing
export function layHolePulls (
  hole: { x: number, y: number }, settings: StepSettings, world: World, frame: { vanishX: number, vanishY: number },
  clocks: PullsClocks, flown: PullsFlown, camera: PullsCamera, record: HolePulls
) {
  const { frameScale, viewportWidth, viewportHeight, animationTime, state } = clocks
  const { speed, centerX, centerY, horizon, planetAt, starAt, massShare, companionRadius } = flown
  const {
    sceneRight, sceneUp, sceneToward, spinToward, across, spin, secondRight, secondUp, secondToward, companionSpin
  } = camera
  settings.frameScale = frameScale
  settings.time = animationTime
  settings.speed = speed
  settings.width = viewportWidth
  settings.height = viewportHeight
  settings.focal = Math.max(centerX, centerY)
  // Field at Hole moves the point the field is born around from the screen centre toward the black hole (a
  // pair's centre), wherever that stands
  settings.vanishX = centerX + (hole.x - centerX) * state.fieldAtHole
  settings.vanishY = centerY + (hole.y - centerY) * state.fieldAtHole
  frame.vanishX = settings.vanishX
  frame.vanishY = settings.vanishY
  settings.companionRadius = companionRadius
  // What a hole takes: its surface of no return (noReturn in units.ts), here in shadow radii: Event Horizon of
  // its horizon's radius, which its spin draws in, never nearer than the sphere its light is lost at while there
  // is one (leastCapture), so what stands in front of the hole is seen against the shadow down to there, fading
  // out; or a planet's
  // surface or a neutron star's, the sphere of its own radius, where that lies farther out. In a growing space a
  // lone hole that does not spin has its own horizon, farther out (growthOf, its H r_s / c, by the mass the step
  // pulls with, stepMass), whose well its clocks, light and carry take in the step (holeWell); a lone spinning hole
  // Kerr and de Sitter's, whose well its clocks and light take (spunGrowth in units.ts, grownLapse in step_kerr.ts:
  // E38); each hole of a pair its own, Kottler's or Kerr and de Sitter's by its own growth, H r_s / c of its own mass,
  // and within the pair's static frame its metric's lapse takes the growth's term (pairGrown of step_pair_boost.ts, E38)
  const crossing = world.light > 0 ? world.rs / world.light : 0
  const alone = companionRadius === 0
  const lone = spin === 0 && alone
  // In a growing space round a lone still hole the scene's camera moves with the growth (F41 of
  // docs/physics_plan.md, McVittie's comoving observer; comovingCamera of lens_trace.ts): Black Hole Size is the
  // shadow that camera sees from the pivot's distance, and the hole's r_s, worked out from it, is "lighter" of the
  // one a static camera there would see that shadow round, the camera as many metres off (H D / c stays). So the
  // step pulls with that mass and takes its growth, the lens sees from that camera, and a camera that moves
  // nearer the hole meets the same hole. A neutron star in the hole's stead takes the same camera: it has the
  // hole's mass, Size the shadow a hole of it would cast, and Star Surface its rim in that hole's shadow radii, so
  // it lies as deep in its well whatever the growth (F41's last part). A planet, whose own mass is Planet Mass of
  // the hole's, keeps the static camera.
  // In a shrinking space the camera moves in with it (F41's remainder, 14.12.2026): within the growth's horizon it sees
  // the shadow smaller than a static camera would, so Size's shadow asks a heavier hole (lighter above 1); past that
  // horizon, the past region, no light that passed the hole reaches it and it sees the sky alone (skyOnly): no shadow,
  // no lens, the field's images straight (no hole in front of the camera).
  // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
  // taken as recommended), 14.12.2026, F41's remainder. What it leaves out: past that horizon the hole's bend of the
  // light that comes in to the camera from places farther out, and the loss of all light from places nearer the hole
  // than the camera, which moves in and never reaches it; the stepped past and McVittie's light time there (the static
  // straight line's). Where it stops holding: the camera past the growth's horizon of a shrinking space, below
  // Expansion -1.33 round the default hole (not measured: no tests, 13.12.2026). What nature's law would cost: the
  // comoving camera's rays from the past's infinity traced for each image of the field and the lines, with their
  // light time by McVittie's clock, the lens's sweep of rays that never pass the hole
  const comovingAt = lone && state.expansion !== 0 && horizon > 0 && planetAt <= 0 && crossing > 0
  const pivotU = comovingAt ? cameraAt(horizon / CRITICAL_IMPACT, settings.focal) : 0
  const comoving = comovingAt ? comovingCamera(pivotU, state.expansion * stepMass(massShare) * crossing) : null
  const skyOnly = comoving !== null && pastHorizon(comoving.u, comoving.g)
  const lighter = comoving && comoving.g !== 0 && !skyOnly ? comoving.u / pivotU : 1
  const massCrossing = stepMass(massShare) * lighter * crossing
  const aloneGrowth = alone ? growthOf(state.expansion, massCrossing) : 0
  const mainGrowth = lone ? aloneGrowth : 0
  // Past GROWN_MOST the hole keeps its last well, and the space it stands in grows at the H that well is held at,
  // GROWN_MOST c / r_s (E59): Kottler's metric, McVittie's at a steady H, has one H, and the hole's comoving frame,
  // which reaches the whole field (E61), is built of the held one, so the carry, the hand-over into the hole's
  // static frame, Hubble's drag, the growth's push and a newborn's carry take it too.
  // In a growing space the camera that moves with the growth keeps the hole's growth under Nariai's (F41: 0.329 at
  // Expansion 128 round a hole of Size 102), so there GROWN_MOST holds only precision, as its comment in units.ts
  // says: its well's room past it, Expansion times Size 119.8 to 120.0 of a static camera's r_s, which the
  // comoving camera's r_s does not reach at the ends of Expansion and Size.
  // In a shrinking space the comoving camera stands within the growth's horizon, u^2 (1 - u) above g^2, so its growth
  // stays under sqrt(4 / 27), 0.3849, and GROWN_MOST holds only precision there too (F41's remainder, 14.12.2026).
  // Where it stands past that horizon (skyOnly) E59's hold stays, nothing else standing there: Size is the shadow's
  // own radius, SHADOW_RADII r_s, and past Expansion times Size -119.8 (Expansion -14.4 at the default Size, -1.17 at Size 102) the field grows
  // at the held H. What it leaves out: the field's growth past the held H, to 14.4 times as fast at -215. Where it
  // stops holding: Expansion times Size below -119.8. Nature's law: past Nariai's no hole stands still in the
  // growth, and the step would need Kantowski and Sachs's space, a law of its own (GROWN_MOST says so). Taken by
  // E59 on the operator's standing word (CLAUDE.md, "Working here": a decision is taken as recommended),
  // 13.12.2026; lifted for a growing space by F41 on the same word, 13.12.2026
  const spaceRate = aloneGrowth > 0 && Math.abs(state.expansion) * massCrossing > GROWN_MOST ?
    Math.sign(state.expansion) * GROWN_MOST / massCrossing : state.expansion
  // The lens's growth and the horizon it sees its sky at (comovingSweep): the hole's own, H r_s / c, while the
  // camera moves with the growth, below 0 while space shrinks; none where it sees the sky alone
  const lensGrowth = comoving && comoving.g !== 0 && !skyOnly ? Math.sign(state.expansion) * mainGrowth : 0
  const lensHorizon = lensGrowth !== 0 ? growthHorizon(lensGrowth) : 0
  settings.lensMass = lighter
  settings.lensGrowth = lensGrowth !== 0 && lensHorizon > 0 ? lensGrowth : 0
  // What it takes, in the r_s Size gives: the sphere of the comoving camera's lighter hole, or a surface, a neutron
  // star's as many of that hole's r_s out as Star Surface puts it (a planet keeps lighter 1)
  const mainOwnGrowth = alone ? aloneGrowth : growthOf(state.expansion, massCrossing)
  const secondGrowth = alone || horizon <= 0 ? 0 : growthOf(state.expansion, crossing * companionRadius / horizon)
  const mainTaken = lighter * noReturn(state.horizonScale, spin, Math.max(planetAt, starAt) * SHADOW_RADII, mainOwnGrowth)
  const secondTaken = noReturn(state.horizonScale, companionSpin, 0, secondGrowth)
  settings.holeLift = turnaroundLift(mainGrowth)
  settings.holeTurn = settings.holeLift > 0 ? PHOTON_SPHERE + settings.holeLift : 0
  settings.holeStretch = settings.holeLift > 0 ? settings.holeTurn / settings.holeLift : 1
  // McVittie's comoving frame's numbers round it (E61, particle_simulation.ts says which)
  settings.holeWay = settings.holeLift > 0 ? Math.sign(state.expansion) : 0
  settings.holeFlow = settings.holeLift > 0 ? settings.holeWay / Math.sqrt(2 * settings.holeTurn) : 0
  settings.holeRoot = Math.sqrt(settings.holeLift)
  settings.holeTop = 2 * Math.sqrt(settings.holeLift * settings.holeTurn)
  // A lone spinning hole's well, Kerr and de Sitter's (E38): the growth's push, the turnaround radius on its axis and
  // the axis's Delta_r / (r^2 + a^2) there (spunGrowth in units.ts; Kerr's, none, where no place on the axis is at rest)
  const spun = spin > 0 && aloneGrowth > 0 ? spunGrowth(spin, aloneGrowth) : null
  settings.spinReach = spun ? spun[2] : 0
  settings.spinTop = spun && spun[2] > 0 ? spun[3] : 1
  settings.spinGrowth = settings.spinReach > 0 ? aloneGrowth * aloneGrowth : 0
  // and the sphere its grown horizon takes at, where the terms of its static frame hold r (grownPlace, E38)
  settings.spinCapture = settings.spinReach > 0 && spun ? spun[5] : 0
  // A pair's static frame in a growing space (E38, step_space_carry.ts): the turnaround radius of its whole mass about its
  // centre, in that mass's r_s, the shadows' sum being the measure of the masses' (bodyShadow), and each hole's own well
  const pairGrowth = alone || horizon <= 0 ? 0 : growthOf(state.expansion, massCrossing + crossing * companionRadius / horizon)
  settings.pairTurn = pairGrowth > 0 ? turnaroundRadius(pairGrowth) : 0
  settings.pairMainLift = pairGrowth > 0 ? turnaroundLift(mainOwnGrowth) : 0
  settings.pairSecondLift = pairGrowth > 0 ? turnaroundLift(secondGrowth) : 0
  // and a spinning hole's Kerr and de Sitter's push, the sphere its grown horizon takes at and the top of its well on the
  // axis, by its own growth, which its pieces take within that frame (grownFor in step_kerr_grown.ts); spunGrowth keeps
  // one answer, so each is read out before the next
  const mainSpun = pairGrowth > 0 && spin > 0 ? spunGrowth(spin, mainOwnGrowth) : null
  settings.pairMainPush = mainSpun && mainSpun[2] > 0 ? mainOwnGrowth * mainOwnGrowth : 0
  settings.pairMainCapture = mainSpun && settings.pairMainPush > 0 ? mainSpun[5] : 0
  settings.pairMainTop = mainSpun && settings.pairMainPush > 0 ? mainSpun[3] : 1
  const secondSpun = pairGrowth > 0 && companionSpin > 0 ? spunGrowth(companionSpin, secondGrowth) : null
  settings.pairSecondPush = secondSpun && secondSpun[2] > 0 ? secondGrowth * secondGrowth : 0
  settings.pairSecondCapture = secondSpun && settings.pairSecondPush > 0 ? secondSpun[5] : 0
  settings.pairSecondTop = secondSpun && settings.pairSecondPush > 0 ? secondSpun[3] : 1
  // The orbiting stars' push, (H r_s / c)^2 in their unit of the main hole's Schwarzschild radius
  const starPush = mainGrowth > 0 ? (mainGrowth / (stepMass(massShare) * lighter)) ** 2 : 0
  settings.companionCapture = companionRadius * secondTaken / SHADOW_RADII
  settings.holeRadius = horizon
  settings.captureRadius = horizon * mainTaken / SHADOW_RADII
  // Matter moves round the spin the shadow is drawn for by Kerr's law: the same vector, held to the fastest
  // spin there is, about the axis as it stands in the scene; Frame Drag multiplies its turn of space
  const spinShare = spin > 0 ? spin / Math.sqrt(across * across + spinToward * spinToward) : 0
  settings.spinRight = sceneRight * spinShare
  settings.spinUp = sceneUp * spinShare
  settings.spinToward = sceneToward * spinShare
  // The second hole moves matter round its own spin by the same law
  const secondLength = Math.hypot(secondRight, secondUp, secondToward)
  const secondShare = companionSpin > 0 ? companionSpin / secondLength : 0
  settings.companionSpinRight = secondRight * secondShare
  settings.companionSpinUp = secondUp * secondShare
  settings.companionSpinToward = secondToward * secondShare
  record.lighter = lighter
  record.aloneGrowth = aloneGrowth
  record.spaceRate = spaceRate
  record.lensGrowth = lensGrowth
  record.lensHorizon = lensHorizon
  record.skyOnly = skyOnly
  record.mainTaken = mainTaken
  record.secondTaken = secondTaken
  record.starPush = starPush
  record.spinShare = spinShare
  record.secondLength = secondLength
  record.secondShare = secondShare
}

// The ring's feed, gravity and the swirl, laid for the step each frame (advance's stage laySwirl in scene.ts): the
// record it hands the stages after it
export interface HoleSwirls {
  ringFed: boolean
  gravity: number
  spinLength: number
}
// What layHoleSwirl keeps from one frame to the next (scene.ts's own): whether the ring was fed, the jets' clock
export interface SwirlHeld {
  ringWasFed: boolean
  fieldTime: number
}

// The step's numbers: the ring's feed, gravity, the swirl, the jets, the last orbits and the equator, worked out
// from the holes' pulls (layHolePulls); the frame is told whether the ring is fed or cleared. Allocates nothing
export function layHoleSwirl (
  settings: StepSettings, world: World, frame: { ringClear: boolean, ringFed: boolean }, own: SwirlHeld,
  ringEnergy: RingEnergy, jetHeld: (JetField | null)[], jetPair: JetSpinPair, equator: Float64Array,
  clocks: { frameScale: number, state: SimulationSettings }, flown: { horizon: number, massShare: number }, camera: PullsCamera,
  pulls: HolePulls, record: HoleSwirls
) {
  const { frameScale, state } = clocks
  const { horizon, massShare } = flown
  const { sceneRight, sceneUp, sceneToward, spin, secondRight, secondUp, secondToward, companionSpin } = camera
  const { lighter, spaceRate, secondLength } = pulls
  // With the feed off the simulation stops collecting light, and old light does not return later
  const ringFed = state.ringEnabled && state.ringFeedEnabled
  if (own.ringWasFed && !ringFed) {
    clearRingEnergy(ringEnergy)
    frame.ringClear = true
  }
  own.ringWasFed = ringFed
  settings.ringEnergy = ringFed ? ringEnergy : null
  settings.companionFed = ringFed && state.companionRingFeed > 0 ? 1 : 0
  frame.ringFed = ringFed
  settings.gravityReach = horizon * state.gravityReach
  // The field's gravity is nature's for a hole this size, the stars' and the pair's: G M = c^2 r_s / 2 with c
  // the world's speed of light, so the pull at the shadow's edge is c^2 / (2 SHADOW_RADII R), and Gravity is
  // its multiple alone. The step is handed both, Gravity and the light in CSS pixels per 60 Hz frame, and works
  // the pull out from them (edgePull in step_laws.ts); its clocks keep the world's light at any Gravity. A
  // larger hole pulls less at its edge, as a heavier one does. With no hole nothing pulls
  const gravity = state.gravityStrength
  settings.gravityStrength = horizon > 0 ? gravity : 0
  settings.light = world.light / REFERENCE_FPS
  // What stands at the main hole pulls and slows clocks by its own mass (a planet's), the comoving camera's
  // lighter hole in a growing space (F41)
  settings.holeMass = stepMass(massShare) * lighter
  // In space the orbital force turns about the line of flight, toward the camera, and the more the hole
  // spins the more about the spin's axis as it stands in the scene, by Swirl Follows Spin, along the
  // spin raised to Follow Curve
  const spinLength = Math.hypot(sceneRight, sceneUp, sceneToward)
  // Expansion: the share of every distance space grows by a second, here per 60 Hz frame, round a lone still hole
  // past GROWN_MOST the H its well is held at (spaceRate)
  settings.expansion = spaceRate / REFERENCE_FPS
  const swirlShare = spinLength > 0 ? state.orbitalSpinFollow * Math.pow(Math.min(spinLength, 1), state.orbitalSpinFollowCurve) : 0
  const toSpin = spinLength > 0 ? swirlShare / spinLength : 0
  const swirlX = sceneRight * toSpin
  const swirlY = -sceneUp * toSpin
  const swirlZ = -(1 - swirlShare) - sceneToward * toSpin
  const swirlLength = Math.hypot(swirlX, swirlY, swirlZ)
  const swirlHeld = swirlLength > 1e-6
  settings.swirlX = swirlHeld ? swirlX / swirlLength : 0
  settings.swirlY = swirlHeld ? swirlY / swirlLength : 0
  settings.swirlZ = swirlHeld ? swirlZ / swirlLength : -1
  // The jets' field round the hole (jetHolds in step_jet.ts) stands about the swirl's axis, the disc's own,
  // the way the disc turns, and is read from the table of the kind Magnetic Field names at the spin along
  // that axis, against the disc's turn below 0. Its time runs as the hole's own clock: light crosses r_g
  // in light / r_g of a 60 Hz frame, light the world's (lightIn in step_laws.ts). No pull, no field
  const jetSpin = Math.min(spinLength, THORNE_SPIN)
  const spinAlongSwirl = spinLength > 0 ? (sceneRight * settings.swirlX - sceneUp * settings.swirlY - sceneToward * settings.swirlZ) / spinLength : 0
  const jet = settings.jet
  const jetKind = Math.round(state.magnet)
  const jetLight = settings.light
  const gravitational = 0.5 * horizon * settings.holeMass / SHADOW_RADII
  if (jetLight > 0 && gravitational > 0) own.fieldTime += frameScale * jetLight / gravitational
  // A spin the kind's tables do not cover (jetSpinPair: one whose table is missing) holds nothing
  const jetField = jetKind > 0 && jetKind < JET_KINDS.length ? jetHeld[jetKind] : null
  if (jetField) jetSpinPair(jetField, jetSpin * spinAlongSwirl * (state.orbitalStrength < 0 ? -1 : 1), jetPair)
  jet.on = gravity > 0 && horizon > 0 && jetField !== null && jetPair.covered ? 1 : 0
  settings.jetField = jet.on > 0 ? jetField : null
  if (jetField && jet.on > 0) {
    const slice = jetSlice(jetField, own.fieldTime)
    jet.low = jetLayer(jetField, jetPair.low, slice)
    jet.high = jetLayer(jetField, jetPair.high, slice)
    jet.mix = jetPair.mix
    jet.inner = jetField.inner
    jet.outer = jetField.outer
    jet.most = 1 + 1 / state.jetLoading
    jet.shape = state.jetShape
  }
  // The last stable orbit of a disc round each hole (lastOrbit in kerr_orbit.ts), the inner edge of its heat:
  // of an orbit about the swirl's axis going the way Orbital Force turns, whose tilt from the spin's axis is
  // the spin's share along the swirl, as a cosine
  const orbitSense = state.orbitalStrength < 0 ? -1 : 1
  settings.lastOrbit = lastOrbit(spin, spinAlongSwirl * orbitSense)
  const secondAlongSwirl = secondLength > 0 ? (secondRight * settings.swirlX - secondUp * settings.swirlY - secondToward * settings.swirlZ) / secondLength : 0
  settings.companionLastOrbit = lastOrbit(companionSpin, secondAlongSwirl * orbitSense)
  // Matter on the sheet moves in the equator of each spin's part along the sheet's normal, the swirl's axis
  // (stepSheet in step_sheet.ts), so its last stable orbit is that spin's in its equator, going with it where
  // the part along the swirl turns the way Orbital Force does
  settings.sheetLastOrbit = lastOrbit(spin * spinAlongSwirl * orbitSense, 1)
  settings.companionSheetLastOrbit = lastOrbit(companionSpin * secondAlongSwirl * orbitSense, 1)
  // The hottest ring's flux of each, which a disc's heat is measured from (discHeatPeak in disc_heat.ts)
  settings.heatPeak = discHeatPeak(settings.lastOrbit)
  settings.companionHeatPeak = discHeatPeak(settings.companionLastOrbit)
  settings.sheetHeatPeak = discHeatPeak(settings.sheetLastOrbit)
  settings.companionSheetHeatPeak = discHeatPeak(settings.companionSheetLastOrbit)
  // The equator faces the way the swirl turns about: down the line of flight while the hole stands still,
  // the spin's axis as far as the swirl follows it. Its two directions are the scene's x and y carried
  // there by the shortest turn, so a plane that does not tilt keeps its places
  const faceX = -settings.swirlX
  const faceY = -settings.swirlY
  const faceZ = -settings.swirlZ
  if (faceZ > -0.999999) {
    const fold = 1 / (1 + faceZ)
    equator[0] = 1 - faceX * faceX * fold
    equator[1] = -faceX * faceY * fold
    equator[2] = -faceX
    equator[3] = -faceX * faceY * fold
    equator[4] = 1 - faceY * faceY * fold
    equator[5] = -faceY
  } else {
    // Facing straight back up the flight there is no shortest turn: it turns over about the scene's x
    equator[0] = 1
    equator[1] = 0
    equator[2] = 0
    equator[3] = 0
    equator[4] = -1
    equator[5] = 0
  }
  equator[6] = faceX
  equator[7] = faceY
  equator[8] = faceZ
  record.ringFed = ringFed
  record.gravity = gravity
  record.spinLength = spinLength
}

// The step's settings as the scene holds them before its first frame: the settings of `state` (copyStepSettings),
// and no black hole, nothing lit, nothing in front; the scene works the rest out in every frame
export function createStepSettings (state: StepCopied, ringEnergy: RingEnergy | null = null): StepSettings {
  const settings = {
    frameScale: 0,
    time: 0,
    speed: 0,
    width: 0,
    height: 0,
    focal: 1,
    vanishX: 0,
    vanishY: 0,
    holeX: NaN,
    holeY: NaN,
    holeRadius: 0,
    holeMass: 1,
    captureRadius: 0,
    spinRight: 0,
    spinUp: 0,
    spinToward: 0,
    lastOrbit: 3,
    companionX: 0,
    companionY: 0,
    companionRadius: 0,
    companionCapture: 0,
    companionSpinRight: 0,
    companionSpinUp: 0,
    companionSpinToward: 0,
    companionLastOrbit: 3,
    sheetLastOrbit: 3,
    companionSheetLastOrbit: 3,
    heatPeak: discHeatPeak(3),
    companionHeatPeak: discHeatPeak(3),
    sheetHeatPeak: discHeatPeak(3),
    companionSheetHeatPeak: discHeatPeak(3),
    companionFed: 0,
    ringEnergy,
    gates: STEP_ALL,
    gravityReach: 0,
    holeDepth: 0,
    gravityStrength: 0,
    light: 0,
    swirlX: 0,
    swirlY: 0,
    swirlZ: -1,
    expansion: 0,
    holeLift: 0,
    holeTurn: 0,
    holeStretch: 1,
    holeFlow: 0,
    holeRoot: 0,
    holeTop: 0,
    holeWay: 0,
    lensMass: 1,
    lensGrowth: 0,
    spinGrowth: 0,
    spinReach: 0,
    spinTop: 1,
    spinCapture: 0,
    pairTurn: 0,
    pairMainLift: 0,
    pairSecondLift: 0,
    pairMainPush: 0,
    pairMainCapture: 0,
    pairMainTop: 1,
    pairSecondPush: 0,
    pairSecondCapture: 0,
    pairSecondTop: 1,
    jet: createJetStep(),
    jetField: null,
    revealRadius: 0,
    revealX: 0,
    revealY: 0,
    blastPush: 0,
    blastSpeed: 0,
    blastFront: 0,
    opacityScale: 1,
    holeWorldX: 0,
    holeWorldY: 0,
    holeWorldZ: 0,
    companionWorldX: 0,
    companionWorldY: 0,
    companionWorldZ: 0,
    cameraYaw: 0,
    cameraPitch: 0,
    cameraYawFrom: 0,
    cameraPitchFrom: 0,
    cameraRoll: 0,
    cameraLookYaw: 0,
    cameraLookPitch: 0,
    cameraMoveRight: 0,
    cameraMoveUp: 0,
    cameraMoveIn: 0,
    cameraRollFrom: 0,
    cameraLookYawFrom: 0,
    cameraLookPitchFrom: 0,
    cameraMoveRightFrom: 0,
    cameraMoveUpFrom: 0,
    cameraMoveInFrom: 0,
    frontAway: 0,
    frontDepth: 0,
    holeSeen: 0,
    companionSeen: 0,
    holeFront: 0,
    companionFront: 0,
    frontReach: 0,
    frontLetGo: 0,
    frontPower: 0,
    rayImage: 0,
    spinShape: 0,
    spinTurn: 0,
    companionSpinShape: 0,
    companionSpinTurn: 0,
    ride: 0,
    rideDepth: 0,
    rideLensed: 0,
    rideBody: 1,
    sheet: createGridSettings(),
    shapeHeld: 0,
    orbitSense: 1,
    gasMatter: 0,
    holeVelX: 0,
    holeVelY: 0,
    holeVelZ: 0,
    companionVelX: 0,
    companionVelY: 0,
    companionVelZ: 0,
    cameraClimb: 0,
    burst: 0,
    burstX: 0,
    burstY: 0,
    burstZ: 0,
    burstVX: 0,
    burstVY: 0,
    burstVZ: 0,
    burstRadius: 0,
    burstIndex: 0,
    burstLost: 0,
    burstBodyVX: 0,
    burstBodyVY: 0,
    burstBodyVZ: 0,
    burstKickX: 0,
    burstKickY: 0,
    burstKickZ: 0,
    burstSeed: 0,
    starTable: new Float32Array(STAR_TABLE),
    starTableMade: 0
  } satisfies Omit<StepSettings, StepCopy> as StepSettings
  copyStepSettings(settings, state)
  return settings
}

// The way matter in orbit turns, whether the field has matter in orbit, and no burst yet, as a frame lays them
export function layFieldOrbit (settings: StepSettings, state: { orbitalStrength: number, fieldOrbit: number }) {
  // The pull near the horizon, matter born in orbit and the light of a particle's own motion
  // (field_step.ts). Matter in orbit is made anew past its band three times over, past the flight's reach
  // and past a second hole's orbit round the main one, all in the main hole's radii
  settings.orbitSense = state.orbitalStrength < 0 ? -1 : 1
  // The field has matter in orbit from the first frame a share of it is born there
  if (state.fieldOrbit > 0) settings.gasMatter = 1
  settings.burst = 0
}

// The newborn's settings as the frame asks them, made at `speed`, the flight the card's rebirth makes them at
export function syncSpawn (spawn: SpawnSettings, state: SimulationSettings, speed: number) {
  if (state.colorPalette !== spawn.palette.source) spawn.palette = createPaletteSampler(state.colorPalette)
  spawn.farZ = state.farZ
  spawn.speedVariance = state.speedVariance
  spawn.speedTail = state.speedVarianceTail
  spawn.glowLeast = state.particleGlowLeast
  spawn.radius = state.spawnRadius
  // The newborn are made at the flight the card's rebirth makes them at, the one the scene last worked out
  spawn.speed = speed
}

// The particles the settings ask the field to hold: none while it is off
export function fieldAsked (settings: SimulationSettings) {
  return settings.fieldEnabled ? settings.numParticles : 0
}
