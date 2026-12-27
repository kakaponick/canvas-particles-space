// Stars in orbit around the black hole. Unlike the particle field they have velocity, so they keep real
// orbits: ellipses that turn a little further round on every pass (the pericentre precession S2 shows
// around Sagittarius A*), tight ones that swing close to the speed of light, and none that last inside
// three Schwarzschild radii. They move by the field's law of gravity (docs/scene/step.md, "One law of gravity
// for the field and the stars"), its knobs and all, round either hole: one function, bodyPull, gives a body's
// pull on a star. At nature's knobs it is the Schwarzschild geodesic's own: by its proper time a body round such
// a hole is pulled by -(GM / r^2) (1 + 3 L^2 / (c^2 r^2)) along the radius, L its angular momentum per mass
// about that hole. That is exact: the last stable orbit at 3 Schwarzschild radii, the last bound one at 2, and
// the pericentre turning by 6 pi GM / (c^2 a (1 - e^2)) a pass. Gravity multiplies Newton's pull, Pull Falloff
// is the power it falls by and Relativity the share of the term relativity adds. Round a spinning hole the law
// is Kerr's geodesic (kerr_orbit.ts), the one the field's matter moves by: the last stable orbit draws in for a
// star going round with the spin and out for one against it, space turns about the spin's axis and carries the
// stars round, turning each tipped orbit's plane about the axis (Lense-Thirring's precession far out), and
// Frame Drag multiplies that turn and the push it gives what moves through it, Drag Falloff steepening both. The
// second hole pulls by the same law about itself, its own spin and all, from where it stands as it moves
// through the frame, the main hole's own motion taken away. Where both pull at Gravity 1, Pull Falloff 2 and
// Relativity 1, and where one spins at Frame Drag 1 and Drag Falloff 0, a star moves on the geodesic of the pair's
// own metric instead (pairMotion of pair_metric.ts), each hole's Kerr space laid with the other's, the one the
// field moves on there, which keeps a body's energy round a still pair where the two pulls added keep none. Far
// Clock runs each star by the clock of a camera far away, d tau / dt of its place and speed by both holes, the
// pair's metric's own where the star moves on it.
//
// The state is kept in Schwarzschild radii and units of the speed of light (so GM is 0.5), relative to the
// black hole, in the scene's three coordinates (x right, y down, z away from the camera at rest), so the orbits
// scale with the hole and move with it; a star's velocity is its proper one, dx / d tau, and round a spinning
// hole Kerr's w (kerr_orbit.ts), the same at no spin, but on the pair's metric its own (carrySpeed). A star is
// born in the hole's equator, tipped out of it about a node of its own; after that it is the motion alone that
// moves it, so a spin axis that turns later precesses its orbit.
//
// The trace of an orbit is kept as lines, not as a picture: a star hands the renderer the stretch it is
// flying, from where the stretch began to where the star is now, in the same Schwarzschild radii. The
// renderer keeps every stretch and draws them all anew each frame, so the traces follow the hole, grow
// with it and stay sharp at any zoom.
import { flightKick } from './base_speed'
import { nextRandom, type Random } from './random'
import { depositRingEnergy, type RingEnergy } from './ring_energy'
import { samplePaletteColor, type PaletteSampler } from './particle_simulation'
import { kerrClock, kerrHeld, kerrLapse, kerrPull, kerrTurn, orbitHeld, orbitMotion } from './kerr_orbit'
import { PAIR_FLOOR, PHOTON_SPHERE, REFERENCE_FPS, SHADOW_RADII, holeWell, horizonRadius, leastCapture, leastRoom } from './units'
import { heldStill, kerrSeen } from './shift_light'
import { FIELD_PIECE, FIELD_STEPS } from './step_laws'
import { PRINCE_ERRORS, PRINCE_LONGEST, PRINCE_STAGES, PRINCE_TIMES, PRINCE_WEIGHTS, princeNext } from './quadrature'
import { LOSS_REACH, STAR_TABLE, massLost, remnantStar, starTable, tidalRadius } from './tidal_debris'
import {
  PAIR_FALLS, PAIR_FLOORS, PAIR_FRAME_FALL, PAIR_FRAME_SPEED, PAIR_JERKS, PAIR_LIGHT, PAIR_PLACES, PAIR_ROW, PAIR_SIZES, PAIR_SPEEDS, PAIR_SPIN, kerrBeside,
  kerrMotion, labPlace, labSpeedOf, ownPace as framePace, ownPlace, ownSpeedOf, pairBoostBy, pairLapse, pairMomenta, pairMotion, pairSeen, pairTimeRate
} from './pair_metric'
import type { StepSettings } from './particle_simulation'
import type { SimulationSettings } from './simulation_presets'

// A star's motion as the picture shows it, then as the observers at rest beside the holes count it (stepOrbiters)
const shownMotion = new Float64Array(3)
// The speed against the far camera's frame of the observers who turn with space round the spinning holes
// (kerrSeen's "frame"), 0 round holes that do not spin
const shownFrame = new Float64Array(3)
// Round a pair on its metric that moves or spins a star's light reads its 4-velocity (c T, U) in the pair's
// coordinates in the holes' own frames (pairSeen of pair_metric.ts, F47): U and T where the frame ends, the u' it keeps
// inside a floor, its place from each hole in that hole's frame, and the holes' boosts, shadows, lifts, spins and axes
// as pairSeen reads them, the boosts and axes turned round where the stars' time runs backwards
const seenU = new Float64Array(3)
const seenKept = new Float64Array(3)
const seenFroms = [new Float64Array(3), new Float64Array(3)]
const seenBoosts = [new Float64Array(4), new Float64Array(4)]
const seenShadows = new Float64Array(2)
const seenLifts = new Float64Array(2)
const seenSpins = new Float64Array(2)
const seenAxes = [new Float64Array(3), new Float64Array(3)]
// Round a pair a star's light climbs out of the pair's metric (pairLapse of pair_metric.ts, F34), as the field's
// does: its place from each hole (in that hole's own frame where the pair moves or spins on its metric), and for the
// frame the unit line from the main hole to the second, the holes' r_s and their accelerations about their centre
// of mass, the main hole's first (layPair's)
const climbFroms = [new Float64Array(3), new Float64Array(3)]
const climbLine = new Float64Array(3)
const climbSizes = new Float64Array(2)
const climbFalls = new Float64Array(6)

// A number as a half float's bits, rounded to the nearest (IEEE 754 binary16: infinities kept, past its most
// infinite, under its least subnormal 0), through a float's bits
const halfFloat = new Float32Array(1)
const halfFloatBits = new Uint32Array(halfFloat.buffer)
function halfOf (value: number) {
  halfFloat[0] = value
  const bits = halfFloatBits[0]
  const sign = (bits >>> 16) & 0x8000
  const exponent = ((bits >>> 23) & 0xff) - 112
  const mantissa = bits & 0x7fffff
  if (exponent === 143) return sign | 0x7c00 | (mantissa ? 0x200 : 0)
  if (exponent >= 31) return sign | 0x7c00
  if (exponent <= 0) {
    if (exponent < -10) return sign
    const whole = mantissa | 0x800000
    const shift = 14 - exponent
    return sign | ((whole >>> shift) + ((whole >>> (shift - 1)) & 1))
  }
  return (sign | (exponent << 10) | (mantissa >>> 13)) + ((mantissa >>> 12) & 1)
}

// Two numbers as half floats in one slot, the first in its low bits (GLSL's unpackHalf2x16)
const halves = (low: number, high: number) => (halfOf(low) | (halfOf(high) << 16)) >>> 0

// The most stars (the top of the Orbiting Stars' Count): the main thread integrates each every frame
export const MAX_ORBITERS = 128
// The longest trace a star may leave, seconds (the top of the Orbit Trail setting). A frame draws every
// stretch still lit, up to this many seconds of them for each star, and the renderer's ring of traces grows
// to hold them only as far as the trail and the count ask
export const LONGEST_TRACE = 120
// A stretch: its start and how far the traces had dimmed when it was last flown, its end and its
// brightness, its colour as four bytes, then the light each end left with (STRETCH_LIGHT): the star's motion
// there as the observer at rest beside it counts it and the doublings of its climb out of the holes' wells at
// Redshift 1, four half floats each, two to a slot. Half floats, as frame time holds them: two more vec4 a
// stretch, read by every corner, took the orbits' pass from 9.3 to 18 ns a stretch on the RTX 3070 (128 stars,
// Trail 10, F20); a half float keeps a speed and a climb's doublings to 2^-11 of themselves, g to 0.05%. Then
// round a spinning hole the speed of the observer who turns with space there against the far camera's frame
// at each end (STRETCH_FRAME, kerrSeen's "frame"), three half floats each: the start's x and y, its z and the
// end's x, the end's y and z. An orbit program of its own reads them, drawn only while a stretch still lit was
// flown round a spinning hole (framedTill, orbitFramed); else they are 0 and unread
export const STRETCH_FLOATS = 16
// Where in a stretch the light of its start begins; its end's follows
export const STRETCH_LIGHT = 9
// Where the frames of its two ends begin
export const STRETCH_FRAME = 13
// The numbers a star's light is kept in at an end: its motion, its climb's doublings, its observer's frame
const LIGHT_NUMBERS = 7
// A trace never loses its brightness faster than over this many seconds, so a trail of 0 still shows the star
const SHORTEST_TRACE = 0.05
// Seconds a stretch is flown before the next one begins, whatever the frame rate, so the longest trace
// of a star is a known number of them. A hair under one sixtieth: a 60 Hz frame that ran a moment short
// still closes its stretch
export const STRETCH_SECONDS = 0.016
// Rows of stretches the longest traces take, and one more for the row being flown; the most the renderer's
// ring of traces grows to, every star's longest trace (35 MB)
export const TRACE_ROWS = Math.ceil(LONGEST_TRACE / STRETCH_SECONDS) + 1
export const TRACE_CAPACITY = TRACE_ROWS * MAX_ORBITERS
// What a torn star leaves (Orbiters.tornAt): its place, its velocity, the velocity of the hole that tore it and
// the kick of its pieces, three numbers each; then the share of the star the pass took, the star's radius and the
// polytrope index its table of mass (Orbiters.tornTable) steps by
export const TORN_FLOATS = 15
// Of a torn star that waits for a frame of its own (Orbiters.waiting), those and the number of the hole that tore it,
// its place and its velocity counted from that hole
const WAIT_FLOATS = TORN_FLOATS + 1
const TORN_BY = TORN_FLOATS
// The bit of Orbiters.passing, shifted by the body's number, of a pass whose star has moved out from that body
const OUTBOUND = 4

// The longest straight piece a star's path is tested in, r_s / c, against what takes it or tears it (starMet), and the
// longest substep inside a floor of a pair's metric (ownStar), which takes no more substeps than the field's step takes
// pieces of a 60 Hz frame
const MAX_STEP = 0.12
const OWN_PIECES = FIELD_STEPS
// The error a step of a star may make (flyStar), as a share of its distance from the nearest body and of the speed it falls
// that far at
const STAR_ERROR = 1e-9
// The steps a star tries in a 60 Hz frame at most, twice as many in one twice as long: past them it stands where it came
// to, and is that much behind its time from then on. A simplification, taken 27.12.2026 on the operator's standing word of
// 09.12.2026 (CLAUDE.md, "Working here"). What it leaves out: the rest of such a frame, so the star goes slower than its law.
// Where it stops holding: the default orbit asks 0.45 steps for each r_s / c of a frame and the last stable circle 2.4, so
// 64 fall short of a 60 Hz frame below Black Hole Size 0.04 and 0.19; beside a spin near 1, a circle of 0.7 to 1 r_s, below
// 0.44, where the star goes round more than twice a frame; the end of a fall onto a hole, below some 0.8. What nature's law
// would cost: the steps it asks, 1.2 microseconds each round a lone hole that does not spin, 3 round a spin, 10 to 20 round
// a pair: 128 stars on the last stable circle of a hole of Size 0.1 would take 19 ms a frame
const STAR_STEPS = 64
// The first step tried, as a share of the time the star falls to its nearest body in
const STAR_FIRST = 0.02
// Inside a floor Far Clock's pace is taken at both ends of a substep, which then has the length that makes the two agree:
// found by rounds of the substep, until two lengths part by this share of themselves, and no more rounds than this (a
// substep at the horizon, where the pace falls to 0, takes the last)
const PACE_AGREED = 1e-6
const PACE_ROUNDS = 8
const DEGREE = Math.PI / 180
// The settings the stars take unchanged, by the store's keys, each a number of OrbitTuning under its key, which
// copyOrbitTuning hands over in one loop: the Fine Tuning of the Orbiting Stars, the stars' part of the Photon
// Ring's (Star Flare, Star Spread, Star Sides), and the field's knobs of gravity the stars move by (step_laws.ts,
// step_kerr.ts). What each means is its description's (setting_descriptions.ts)
export const ORBIT_COPIES = [
  'orbitSizeSpread', 'orbitEccentricitySpread', 'orbitInclination', 'orbitTiltSky', 'orbitNodeSpread', 'orbitRetrograde', 'orbitClosest',
  'orbitEscape', 'orbitFadeIn', 'gravityFalloff', 'gravityRelativity', 'frameDrag', 'frameDragFalloff', 'ringStarFlare', 'ringStarSpread',
  'ringStarSides', 'orbitTidal', 'orbitTidalSpread', 'orbitStarIndex'
] as const

// How the orbits are made and held, beyond their number, size and pace: the settings of ORBIT_COPIES, and the
// numbers worked out from several. Made once with the scene, which fills it in every frame
export interface OrbitTuning extends Record<OrbitCopy, number> {
  // Gravity, the multiple of nature's pull, 0 or below none and a push: 0 with no hole
  gravity: number
  // The star's radius R and mass, in the stars' unit and the main hole's mass as it has grown (0: a point, never
  // torn), which Tidal Radius times R (M_hole / M_star)^(1/3) tears it at (tidalRadius in tidal_debris.ts)
  starRadius: number
  starMass: number
  // The table of mass of the polytrope Star Index names (starTable in tidal_debris.ts): how much of itself a star
  // loses on a pass (massLost), where its debris lay in it, and what it settles to (remnantStar)
  starTable: ArrayLike<number>
}
export type OrbitCopy = typeof ORBIT_COPIES[number]
// The state they are copied from: the scene's settings, whose defaults are the specs' (simulation_specs.ts)
export type OrbitCopied = Readonly<Record<OrbitCopy | 'gravityStrength', number>>

// Copies the settings the stars take unchanged from `state` into `tuning`, allocating nothing
export function copyOrbitTuning (tuning: OrbitTuning, state: OrbitCopied) {
  for (let i = 0; i < ORBIT_COPIES.length; i++) {
    const key = ORBIT_COPIES[i]
    tuning[key] = state[key]
  }
}

// The tuning of `state` (copyOrbitTuning) round a hole of Gravity's pull, its stars points that are never torn of
// the polytrope Star Index names (starTable), cut as the field's step's pieces are: the scene fills it in every frame
export function createOrbitTuning (state: OrbitCopied): OrbitTuning {
  const table = new Float64Array(STAR_TABLE)
  starTable(state.orbitStarIndex, table)
  const worked: Omit<OrbitTuning, OrbitCopy> = { gravity: state.gravityStrength, starRadius: 0, starMass: 0, starTable: table }
  const tuning = worked as OrbitTuning
  copyOrbitTuning(tuning, state)
  return tuning
}

/**
 * A body as the stars feel it, a row of the bodies' list (createStarBodies: the main hole, then the second, the
 * holes the step reads from its bodies' table, BODY_TABLE of step_numbers.ts), in the stars' unit (the main hole's
 * Schwarzschild radius as it has grown), filled in every frame by advance (stepStars of scene.ts): its mass in main
 * hole masses (0: none; the main one's, what stands at it), its place from the main hole (the main one's 0), its
 * Schwarzschild radius (the main one's its mass), the distance it takes a star at (its surface of no return,
 * noReturn in units.ts; 0 takes none), and its spin, chi along its axis as it stands in the scene.
 */
export interface StarBody {
  mass: number
  x: number
  y: number
  z: number
  radius: number
  taken: number
  spinX: number
  spinY: number
  spinZ: number
}

export function createStarBody (): StarBody {
  return { mass: 0, x: 0, y: 0, z: 0, radius: 0, taken: 0, spinX: 0, spinY: 0, spinZ: 0 }
}

/** The bodies' list the stars read, the main hole first: one row of each body, made once and filled in place. */
export function createStarBodies (): StarBody[] {
  return [createStarBody(), createStarBody()]
}

/**
 * What moves the stars beside the holes: the bodies of a star system (createStarDraw of system_motion.ts). `draw` gives what
 * they add to the motion of a star at `at`, its place from the main hole and its own speed as who stands still beside the
 * holes' centre counts it (six numbers, the stars' unit), at the share `share` of the frame, by the star's own clock, less
 * what they pull the holes themselves with; `takes` says whether the star stands within one of them as the frame ends; and
 * `seen` turns `motion`, its own as its light leaves counted beside the holes' centre, to the scene's, where the camera
 * rests, and gives how much of a clock's pace, squared, the bodies' wells leave there, which that light climbs out of.
 */
export interface StarDraw {
  draw: (share: number, at: Float64Array, tuning: OrbitTuning, out: Float64Array) => void
  takes: (at: Float64Array) => boolean
  seen: (at: Float64Array, motion: Float64Array) => number
}

export interface Orbiters {
  count: number
  // Position in Schwarzschild radii and velocity in units of the speed of light, from the black hole
  x: Float64Array
  y: Float64Array
  z: Float64Array
  vx: Float64Array
  vy: Float64Array
  vz: Float64Array
  // Where the star was drawn last; NaN before it has been drawn
  drawnX: Float64Array
  drawnY: Float64Array
  drawnZ: Float64Array
  // Where the stretch the star is flying began
  fromX: Float64Array
  fromY: Float64Array
  fromZ: Float64Array
  // The light each star left with where it was drawn last, and where its stretch began: its motion as the
  // observer at rest beside it counts it, three numbers, the climb out of the holes' wells (STRETCH_LIGHT) and
  // round a spin that observer's own speed, three (STRETCH_FRAME)
  drawnLight: Float64Array
  fromLight: Float64Array
  // The stretches the stars are flying, one record each, and the same bytes for their colours
  row: Float32Array
  rowColors: Uint32Array
  // True on the frame a new row of stretches begins; false while the stars go on with the last one
  rowNew: boolean
  rowCount: number
  rowSeconds: number
  // Brightness every trace has lost since the traces began, the measure a stretch's age is kept in: it
  // grows by 1 over the seconds a trace stays lit, so a trail that changes length dims what is already
  // there at the new rate from then on. 0 again once the last star is gone
  dimmed: number
  // The dimming at which the last stretch flown round a spinning hole goes dark, its own and 1 (STRETCH_FRAME):
  // till then the orbit program reads the frames of the stretches' ends, after it none is lit
  framedTill: number
  // Seconds since the star appeared
  age: Float32Array
  color: Uint32Array
  // Whether a star torn apart by the tides leaves its debris this frame, and what that is made from (TORN_FLOATS): its
  // place in Schwarzschild radii and its velocity in the speed of light, from the main hole, the velocity of
  // the hole that tore it, and the kick debrisSpeed (tidal_debris.ts) gives its pieces, per Schwarzschild
  // radius of their place in the star; velocities in the direction its time runs
  torn: boolean
  tornAt: Float64Array
  // The table of mass of that star (starTable in tidal_debris.ts): Star Index's, or what a pass left of a star
  // settled (remnantStar)
  tornTable: Float64Array
  // The field's step takes one star's debris a frame, so of several torn in one frame the others wait, first torn first
  // taken, each a frame longer: how many, the same numbers of each (WAIT_FLOATS), and their tables. As many wait as there
  // may be stars; one torn past that leaves nothing
  waiting: number
  waitingAt: Float64Array
  waitingTables: Float64Array
  // What is left of each star, as shares of Star Mass and Star Radius: 1 till a pass takes part of it; once one
  // has, the polytrope index it reads as and its table of mass (STAR_TABLE numbers a star), as it settled
  starShare: Float64Array
  starReach: Float64Array
  starIndex: Float64Array
  starTables: Float64Array
  // Each star's pass decided round each hole (1 the main, 2 the second): set where it comes within the reach of
  // that hole's tides (LOSS_REACH of its r_t) and its fate is read, cleared once it is outside it again or has
  // turned in from its orbit's farthest (OUTBOUND, 4 and 8, once it has moved out from that hole), so a pass is
  // decided once a pericentre; and for each star and hole (two numbers a star) the share of it the pass will take, and
  // where: at r_t, or at 0 where its orbit turns short of it
  passing: Uint8Array
  lost: Float64Array
  tearAt: Float64Array
  // Where the second hole stood at the last frame, in the stars' unit, while `secondKnown`: the frame moves it
  // from there to where it stands now
  secondWas: Float64Array
  secondKnown: boolean
  // Whether the stars' velocities are their own, dx / d tau, as the pair's metric moves them and every law where
  // nothing spins, or Kerr's w, as each spinning hole's own law moves them (carrySpeed)
  ownSpeeds: boolean
  // Round a pair on its metric, the hole inside whose floor a star ended the frame (ownStar), -1 for none, and there
  // its 4-velocity in that hole's own frame, u' = dx' / d tau (three numbers a star) and dt' / d tau, which the next
  // frame goes on from: near a moving horizon two speeds of the frame give one in the stars' (E67)
  ownHole: Int8Array
  ownKept: Float64Array
  ownTime: Float64Array
  // Round a pair on its metric that moves or spins, the dt / d tau a star's path carried where the frame ended, 0 for
  // none: where -g_00 is below 0 one velocity has two clocks that run forward, and the next frame takes the one its path
  // is on (E49, starClock)
  clockKept: Float64Array
  // How long each star's next step may be, r_s / c (flyStar), 0 while it has taken none
  stepAsked: Float64Array
  // Every random draw of the orbits comes from here but the stars' colours, so a seed repeats them
  random: Random
  // The stars' colours' draws from the palette (the scene's stream of them, createStreams); `random` itself
  // where none is handed
  paletteDraws: Random
  // The settings the orbits were made for; a change makes them all again
  size: number
  eccentricity: number
  sizeSpread: number
  eccentricitySpread: number
  inclination: number
  tiltSky: number
  nodeSpread: number
  retrograde: number
  closest: number
  // The flight the stars last flew at, scene units per 60 Hz frame (kickOrbiters); NaN before the first
  flight: number
}

export function createOrbiters (random: Random, paletteDraws: Random = random): Orbiters {
  const row = new Float32Array(MAX_ORBITERS * STRETCH_FLOATS)
  return {
    random,
    paletteDraws,
    count: 0,
    torn: false,
    tornAt: new Float64Array(TORN_FLOATS),
    tornTable: new Float64Array(STAR_TABLE),
    waiting: 0,
    waitingAt: new Float64Array(MAX_ORBITERS * WAIT_FLOATS),
    waitingTables: new Float64Array(MAX_ORBITERS * STAR_TABLE),
    starShare: new Float64Array(MAX_ORBITERS),
    starReach: new Float64Array(MAX_ORBITERS),
    starIndex: new Float64Array(MAX_ORBITERS),
    starTables: new Float64Array(MAX_ORBITERS * STAR_TABLE),
    passing: new Uint8Array(MAX_ORBITERS),
    lost: new Float64Array(2 * MAX_ORBITERS),
    tearAt: new Float64Array(2 * MAX_ORBITERS),
    secondWas: new Float64Array(3),
    secondKnown: false,
    ownSpeeds: true,
    ownHole: new Int8Array(MAX_ORBITERS).fill(-1),
    ownKept: new Float64Array(3 * MAX_ORBITERS),
    ownTime: new Float64Array(MAX_ORBITERS),
    clockKept: new Float64Array(MAX_ORBITERS),
    stepAsked: new Float64Array(MAX_ORBITERS),
    fromX: new Float64Array(MAX_ORBITERS),
    fromY: new Float64Array(MAX_ORBITERS),
    fromZ: new Float64Array(MAX_ORBITERS),
    drawnLight: new Float64Array(LIGHT_NUMBERS * MAX_ORBITERS),
    fromLight: new Float64Array(LIGHT_NUMBERS * MAX_ORBITERS),
    row,
    rowColors: new Uint32Array(row.buffer),
    rowNew: true,
    rowCount: 0,
    rowSeconds: 0,
    dimmed: 0,
    framedTill: 0,
    x: new Float64Array(MAX_ORBITERS),
    y: new Float64Array(MAX_ORBITERS),
    z: new Float64Array(MAX_ORBITERS),
    vx: new Float64Array(MAX_ORBITERS),
    vy: new Float64Array(MAX_ORBITERS),
    vz: new Float64Array(MAX_ORBITERS),
    drawnX: new Float64Array(MAX_ORBITERS),
    drawnY: new Float64Array(MAX_ORBITERS),
    drawnZ: new Float64Array(MAX_ORBITERS),
    age: new Float32Array(MAX_ORBITERS),
    color: new Uint32Array(MAX_ORBITERS),
    size: 0,
    eccentricity: 0,
    sizeSpread: 0,
    eccentricitySpread: 0,
    inclination: 0,
    tiltSky: 0,
    nodeSpread: 0,
    retrograde: 0,
    closest: 0,
    flight: NaN
  }
}

/**
 * The pull of one body on a star, the field's law for matter that keeps its speed (pullAt and wellPull in
 * step_laws.ts, spunPull and dragAt in step_kerr.ts), in the stars' unit, into `out`. The star stands at `x`..`z`
 * from the body and moves at `wx`..`wz` beside it; `body` is the body: its mass in main hole masses, which pulls,
 * its Schwarzschild radius, which its horizon, its turn of space and its clock are laid in, its spin (0: none)
 * and the unit axis it spins about. By the knobs of `tuning`. Newton's pull is Gravity times G M / r^2 at Pull
 * Falloff 2, and otherwise that at the edge of the shadow of a hole that heavy (SHADOW_RADII of its
 * Schwarzschild radii) falling from there by the power Pull Falloff. Round a body that does not spin it is that
 * times 1 + Relativity 3 L^2 / (c^2 r^2), L the star's angular momentum about the body, per the star's own time;
 * it is along the radius and leaves that L as it was. Round one that spins it is Kerr's (spinPull) with the
 * star's constants `held`, per its time s. The distance is held at the body's Schwarzschild radius, or the
 * nearest its horizon takes round a spin (leastCapture), inside which a star is only with no horizon (Event
 * Horizon 0). In a lone spinning body's static frame in a growing space (`grown`, GROWN of kerr_orbit.ts, its
 * push above 0) Kerr and de Sitter's terms of the spin and the growth join Kerr's (kerrPull), the growth's own push
 * H^2 r being the caller's.
 * Small, so the main thread's loop takes it into its own code and boxes none of its numbers.
 */
export function bodyPull (
  x: number, y: number, z: number, wx: number, wy: number, wz: number, body: ArrayLike<number>, held: ArrayLike<number>, tuning: OrbitTuning,
  out: Float64Array, grown?: ArrayLike<number>
) {
  if (body[2] > 0) {
    spinAt[0] = x
    spinAt[1] = y
    spinAt[2] = z
    spinPull(body, held, tuning, out, grown)
    return
  }
  const mass = body[0]
  const away = Math.max(Math.sqrt(x * x + y * y + z * z), body[1], 1e-12)
  const relativity = tuning.gravityRelativity
  const cx = y * wz - z * wy
  const cy = z * wx - x * wz
  const cz = x * wy - y * wx
  const pull = -newtonOver(away, mass, tuning) * (relativity > 0 ? 1 + 3 * relativity * (cx * cx + cy * cy + cz * cz) / (away * away) : 1)
  out[0] = x * pull
  out[1] = y * pull
  out[2] = z * pull
}

// Newton's pull of a body of `mass` main hole masses `away` from it over that distance (bodyPull's)
const newtonOver = (away: number, mass: number, tuning: OrbitTuning) => {
  if (!(mass > 0)) return 0
  if (tuning.gravityFalloff === 2) return 0.5 * tuning.gravity * mass / (away * away * away)
  const shadow = SHADOW_RADII * mass
  return 0.5 * tuning.gravity / (SHADOW_RADII * shadow) * Math.pow(shadow / away, tuning.gravityFalloff) / away
}

// A spinning body's pull on a star at spinAt (bodyPull's): Kerr's (kerrPull) with the star's constants `held`
// (kerrHeld's, in the body's own Schwarzschild radii), per its time s, Relativity's share of the parts along the
// radius that do not change sign with the spin and of the part along the axis, and Frame Drag's of the part
// that does (falling by Drag Falloff's powers more, a third of them more for the push), as the step has it
function spinPull (body: ArrayLike<number>, held: ArrayLike<number>, tuning: OrbitTuning, out: Float64Array, grown?: ArrayLike<number>) {
  const x = spinAt[0]
  const y = spinAt[1]
  const z = spinAt[2]
  const size = body[1]
  const spin = body[2]
  const ax = body[3]
  const ay = body[4]
  const az = body[5]
  const away = Math.max(Math.sqrt(x * x + y * y + z * z), (grown && grown[0] > 0 ? grown[3] : leastCapture(spin)) * size)
  const newton = newtonOver(away, body[0], tuning)
  const inSize = 1 / size
  kerrPull(x * inSize, y * inSize, z * inSize, ax, ay, az, spin, held, pullShares, grown)
  const relativity = tuning.gravityRelativity
  const dragFalloff = tuning.frameDragFalloff
  const drag = dragFalloff === 0 ? tuning.frameDrag : tuning.frameDrag * Math.pow(SHADOW_RADII * size / Math.max(away, size), dragFalloff)
  const along = (1 + relativity * pullShares[0] + drag * (1 + dragFalloff / 3) * pullShares[1]) * newton
  const up = away * relativity * pullShares[2] * newton
  out[0] = -(x * along + ax * up)
  out[1] = -(y * along + ay * up)
  out[2] = -(z * along + az * up)
}
const spinAt = new Float64Array(3)
const pullShares = new Float64Array(3)

// ---- A star's birth: an orbit of the stars' law round the main body ----

/** Newton's pull of a body of `mass` main hole masses as `strength` r^-power, power Pull Falloff (newtonOver's). */
export const pullStrength = (mass: number, tuning: OrbitTuning) =>
  mass > 0 ? 0.5 * tuning.gravity * Math.pow(SHADOW_RADII, tuning.gravityFalloff - 2) * Math.pow(mass, tuning.gravityFalloff - 1) : 0

// The work of Newton's pull, `strength` r^-power (pullStrength's), as a potential at `r`: strength r^(1 - power) /
// (1 - power), and strength ln r at the power 1
const newtonWork = (r: number, strength: number, power: number) =>
  power === 1 ? strength * Math.log(r) : strength * Math.pow(r, 1 - power) / (1 - power)

// What the angular momentum squared multiplies in the potential: the turn's 1 / (2 r^2) less the work of
// Relativity's term, 3 Relativity strength r^-(power + 2) of it
const momentumWork = (r: number, strength: number, power: number, relativity: number) =>
  0.5 / (r * r) - 3 * relativity * strength * Math.pow(r, -power - 1) / (power + 1)

// A star's radial motion by its own clock under the stars' law round a body that does not spin, Newton's pull
// being `strength` r^-power: half its radial speed squared is its energy less this, the effective potential
// for the angular momentum squared `momentumSq`. At Gravity 1, Pull Falloff 2 and Relativity 1 (strength G M,
// power 2) it is Schwarzschild's, -GM / r + L^2 / (2 r^2) - GM L^2 / r^3
export const potential = (r: number, momentumSq: number, strength: number, power: number, relativity: number) =>
  newtonWork(r, strength, power) + momentumSq * momentumWork(r, strength, power, relativity)

// The angular momentum squared of the orbit that turns back at `pericentre` and `apocentre`, where the
// potential is the same, under the law of potential(); the circle's where the two meet, where the pull is the
// centripetal force. A pass the law turns back nowhere so near (the potential still falling inward there, as
// inside (3 + e) / (1 + e) r_s at nature's knobs) gets Newton's angular momentum for it, too little, and falls
// in; so does a circle inside the photon sphere. No pull holds nothing: none
export function turningMomentum (pericentre: number, apocentre: number, strength: number, power: number, relativity: number) {
  if (!(strength > 0)) return 0
  const r = apocentre
  if (apocentre - pericentre < 1e-3 * apocentre) {
    const pull = strength * Math.pow(r, -power)
    const turn = 1 / (r * r * r) - 3 * relativity * strength * Math.pow(r, -power - 2)
    return turn > 0 ? pull / turn : pull * r * r * r
  }
  const worked = newtonWork(apocentre, strength, power) - newtonWork(pericentre, strength, power)
  const momentumSq = worked / (momentumWork(pericentre, strength, power, relativity) - momentumWork(apocentre, strength, power, relativity))
  // The potential's slope at the pericentre: the pull's own, less what the turn and Relativity's term ask
  const slope = strength * Math.pow(pericentre, -power) + momentumSq *
    (-1 / (pericentre * pericentre * pericentre) + 3 * relativity * strength * Math.pow(pericentre, -power - 2))
  if (momentumSq > 0 && slope < 0) return momentumSq
  return worked / (0.5 / (pericentre * pericentre) - 0.5 / (apocentre * apocentre))
}

// Puts a star at a random point of a random orbit of about the size and eccentricity set, under the stars'
// law round the main body (`mass` of the hole's, by the knobs of `tuning`). Energy and angular momentum follow
// from the orbit's two turning points, where its potential is the energy, so the star is on that orbit
// wherever along it it starts. No orbit turns back inside (3 + e) / (1 + e) Schwarzschild radii at nature's
// knobs (3 for a circle, 2 for the longest ellipse): a star asked to pass closer gets the angular momentum
// Newton would give that pass, which is too little here, and falls in. The orbit lies in the equator (its two
// directions, then the one it faces) tipped by up to `inclination` radians about a node of its own, the
// tilt drawn evenly in angle or, at `tiltSky` 1, by the share of the sky at each tilt (more orbits steep
// than flat, as for stars come from every direction), the node within `nodeSpread` of the equator's
// first direction; `retrograde` of the stars go round it the other way. Round a hole spinning at `spin`
// about the unit axis (ax, ay, az), at Gravity 1, Pull Falloff 2 and Relativity 1, the orbit is Kerr's of the
// same turning points and the same tilt from the spin's axis (orbitHeld in kerr_orbit.ts), in the body's own
// Schwarzschild radii, and the star's speed is that orbit's where it starts, going the same ways along the
// radius and across it; elsewhere, or where the spin leaves no such orbit bound, it keeps the orbit of a body
// that does not spin
function spawnOrbiter (
  orbiters: Orbiters, i: number, size: number, eccentricity: number, inclination: number, equator: ArrayLike<number>, palette: PaletteSampler,
  spin: number, ax: number, ay: number, az: number, mass: number, tuning: OrbitTuning
) {
  const random = orbiters.random
  const { sizeSpread, eccentricitySpread } = orbiters
  const semiMajor = size * SHADOW_RADII * (1 - sizeSpread / 2 + sizeSpread * nextRandom(random))
  const e = eccentricity * (1 - eccentricitySpread + eccentricitySpread * nextRandom(random))
  const pericentre = Math.max(semiMajor * (1 - e), orbiters.closest)
  const apocentre = Math.max(semiMajor * (1 + e), pericentre)

  // A star is born outside the reach of the main hole's tides (LOSS_REACH of its r_t) where its orbit reaches
  // past it: one that stood inside would have passed the hole coming in, so it comes in from where its pass begins
  const tidal = LOSS_REACH * tidalRadius(tuning.orbitTidal, tuning.starRadius, tuning.starMass, mass)
  const nearest = tidal > pericentre && tidal < apocentre ? tidal : pericentre
  let r = apocentre
  const circle = apocentre - pericentre < 1e-3 * apocentre
  if (!circle) r = nearest + (apocentre - nearest) * nextRandom(random)
  // Newton's pull of the main body is strength r^-power
  const power = tuning.gravityFalloff
  const relativity = Math.max(tuning.gravityRelativity, 0)
  const strength = pullStrength(mass, tuning)
  const momentumSq = turningMomentum(pericentre, apocentre, strength, power, relativity)
  const energy = potential(apocentre, momentumSq, strength, power, relativity)

  // The way round: every star the same way, unless a share is sent the other. Drawn only then, so the
  // orbits made without it keep their draws
  const against = orbiters.retrograde > 0 && nextRandom(random) < orbiters.retrograde
  const around = (against ? -1 : 1) * Math.sqrt(momentumSq) / r
  const outSign = nextRandom(random) < 0.5 ? -1 : 1
  const outward = Math.sqrt(Math.max(2 * (energy - potential(r, momentumSq, strength, power, relativity)), 0)) * outSign
  // The plane: the node is a direction in the equator, and the orbit's second direction is the equator's
  // one across the node, turned out of it toward the way the equator faces by the inclination
  const node = nextRandom(random) * orbiters.nodeSpread * DEGREE
  // The sky's share of a tilt i is its sin i: the cosine is drawn evenly between that of the widest tilt and 1
  const tipDraw = nextRandom(random)
  const evenTip = tipDraw * inclination
  const tip = orbiters.tiltSky > 0
    ? evenTip + (Math.acos(1 - tipDraw * (1 - Math.cos(inclination))) - evenTip) * orbiters.tiltSky
    : evenTip
  const nodeCos = Math.cos(node)
  const nodeSin = Math.sin(node)
  const tipCos = Math.cos(tip)
  const tipSin = Math.sin(tip)
  const nx = nodeCos * equator[0] + nodeSin * equator[3]
  const ny = nodeCos * equator[1] + nodeSin * equator[4]
  const nz = nodeCos * equator[2] + nodeSin * equator[5]
  const qx = tipCos * (nodeCos * equator[3] - nodeSin * equator[0]) + tipSin * equator[6]
  const qy = tipCos * (nodeCos * equator[4] - nodeSin * equator[1]) + tipSin * equator[7]
  const qz = tipCos * (nodeCos * equator[5] - nodeSin * equator[2]) + tipSin * equator[8]
  // Where along the orbit it starts, measured from the node
  const angle = nextRandom(random) * Math.PI * 2
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const out = outward * cos - around * sin
  const side = outward * sin + around * cos
  orbiters.x[i] = r * (cos * nx + sin * qx)
  orbiters.y[i] = r * (cos * ny + sin * qy)
  orbiters.z[i] = r * (cos * nz + sin * qz)
  orbiters.vx[i] = out * nx + side * qx
  orbiters.vy[i] = out * ny + side * qy
  orbiters.vz[i] = out * nz + side * qz
  orbiters.drawnX[i] = NaN
  orbiters.drawnY[i] = NaN
  orbiters.drawnZ[i] = NaN
  orbiters.age[i] = 0
  orbiters.starShare[i] = 1
  orbiters.starReach[i] = 1
  orbiters.passing[i] = 0
  orbiters.lost.fill(0, 2 * i, 2 * i + 2)
  orbiters.tearAt.fill(0, 2 * i, 2 * i + 2)
  orbiters.ownHole[i] = -1
  orbiters.clockKept[i] = 0
  orbiters.stepAsked[i] = 0
  orbiters.color[i] = samplePaletteColor(palette, orbiters.paletteDraws)
  if (!(spin > 0) || !(mass > 0) || tuning.gravity !== 1 || power !== 2 || tuning.gravityRelativity !== 1) return
  // Kerr's orbit: its angular momentum leans from the spin's axis as the plane's own does (n x q, the other
  // way for a star sent against), and it crosses the radius going toward the axis where the plane's way
  // round does (away from it where that leans off the axis). Schwarzschild's of the same turning points, in
  // the body's own units, is where Newton's method starts
  const sense = against ? -1 : 1
  const tilt = ((ny * qz - nz * qy) * ax + (nz * qx - nx * qz) * ay + (nx * qy - ny * qx) * az) * sense
  const near = pericentre / mass
  const far = apocentre / mass
  if (!orbitHeld(near, far, tilt, spin, turningMomentum(near, far, 0.5, 2, 1), spawnHeld)) return
  const polar = -((qx * cos - nx * sin) * ax + (qy * cos - ny * sin) * ay + (qz * cos - nz * sin) * az) * sense
  orbitMotion(orbiters.x[i] / mass, orbiters.y[i] / mass, orbiters.z[i] / mass, ax, ay, az, spin, spawnHeld, outSign, polar, spawnMotion)
  orbiters.vx[i] = spawnMotion[0]
  orbiters.vy[i] = spawnMotion[1]
  orbiters.vz[i] = spawnMotion[2]
}
// What spawnOrbiter works a Kerr orbit out in
const spawnHeld = new Float64Array(4)
const spawnMotion = new Float64Array(3)

// ---- A star's flight among the bodies ----

// The bodies the stars move among this frame, the main one first, laid by stepOrbiters before a star flies, in
// the stars' unit: each one's law for bodyPull (its mass, its Schwarzschild radius, its spin and the unit axis
// it spins about), the surface it takes a star at, where it stands at the frame's start and how far it moves over
// the frame (the main one is the stars' origin), where it stands and its velocity at the moment a pull is taken
// (placeBodies), and where it stood as the open step, or the straight piece of it being tested, began.
// The flight's helpers are handed none of their numbers but in these arrays: a number handed to a function V8
// does not fold into its caller is boxed, and a frame of 128 stars took some 80 KB of the heap
const BODIES = 2
const bodyLaw = [new Float64Array(6), new Float64Array(6)]
const bodyTaken = new Float64Array(BODIES)
// Each body's well's lift in a growing space (holeWell of units.ts): the main hole's alone while it does not spin, 0
// with no growth. A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here"),
// 14.12.2026, E38: round a pair the stars keep no grown well and no static frame. What it leaves out: each hole's
// Kottler's well of its own mass and the pair's push H^2 R about its static frame's centre (pairGrown of the step).
// Where it stops holding: exact at Expansion 0; a star's orbit near the pair's turnaround radius (5.5 r_s of its whole
// mass at Expansion 3), where the push is the pull's own size. What nature's law would cost: the step's lifts and
// push laid on the stars' bodies (bodyLift, bodyLaw), a few operations a star a frame
const bodyLift = new Float64Array(BODIES)
const bodyFrom = new Float64Array(3 * BODIES)
const bodyMove = new Float64Array(3 * BODIES)
const bodySpeed = new Float64Array(3 * BODIES)
const bodyAt = new Float64Array(3 * BODIES)
const bodyWas = new Float64Array(3 * BODIES)
// A star's constants round each spinning body where its pull is read (kerrHeld)
const bodyHeld = [new Float64Array(4), new Float64Array(4)]
// The star as the flight's helpers read it, and from a body
const tried = new Float64Array(6)
const beside = new Float64Array(6)
// The frame's numbers the flight's helpers read: Far Clock, the shares of the frame at a step's two ends, 1 where the
// stars move on the pair's own metric, the frame's time, the most pieces a star takes of it inside a floor (ownStar),
// Escape, the push a growing space gives a star round the main hole that does not spin, (H r_s / c)^2 times its distance in
// the stars' units (0 with no growth), and the main hole's acceleration for each unit of the line to the second across the
// pair's axis; then a star's step (flyStar): the own time from where it opened, how much of the star's own clock passes for
// each unit of the frame's time, how long it is, and how many are tried at most
const flight = new Float64Array(15)
// What moves the stars beside the holes this frame (StarDraw; none without a star system), a star as it is handed there
// and what it gives, and the tuning the stars move by
let others: StarDraw | null = null
let othersTuning: OrbitTuning
const othersAt = new Float64Array(6)
const othersSpeed = new Float64Array(3)
const othersGive = new Float64Array(3)
// The star's momentum in the pair's metric, its energy first (pairMomenta), and the least of that energy the push of its
// clock is counted by: where a path passes from one root of its clock to the other its energy passes through 0 (E49)
const starMomenta = new Float64Array(4)
const LEAST_ENERGY = 0.01
const FAR_CLOCK = 0
const FROM = 1
const TO = 2
const ON_PAIR = 3
const ELAPSED = 4
const OWN_MOST = 5
const ESCAPE = 6
const GROWTH_PUSH = 7
const FRAME_FALL = 8
const SINCE = 9
const PACE = 10
const SPAN = 11
const STEPS_MOST = 12
const FRAME_ROUND = 13
const FRAME_LINE = 14
// What the bodies' laws are worked out in: a pull, Kerr's turn and clocks
const pulled = new Float64Array(3)
const turned = new Float64Array(2)
const clocks = new Float64Array(2)
// The pair's own metric, which a star moves on where both holes pull at Gravity 1, Pull Falloff 2 and Relativity 1
// and a spin's Frame Drag 1 and Drag Falloff 0 (pairMotion of pair_metric.ts, the field's law there): its row, laid by layPair where a kick
// or a pace is taken; how the pair turned over the frame, read from the second hole's move (pairTurned's axis and
// rate), each hole's share of the mass, and the rate the line between them closed at, a share of its length (gapClosing of
// pair_metric.ts); the star as pairMotion reads it, and what it gives
const pairField = new Float64Array(PAIR_ROW)
const pairTurn = new Float64Array(7)
const TURN_RATE = 3
const FIRST_SHARE = 4
const SECOND_SHARE = 5
const TURN_CLOSING = 6
const pairBody = new Float64Array(6)
const pairOut = new Float64Array(4)

// The pair's row where the bodies stand (bodyAt), in the main hole's frame, the stars' own: the two about their
// centre of mass, which stands still, each moving and accelerated at its share of their line's turn and its closing over
// the frame (pairHoleAt's, the field's), the frame's speed and acceleration the main hole's own. Its sizes, floors and
// light are laid once a frame
function layPair () {
  const rate = pairTurn[TURN_RATE]
  const closing = pairTurn[TURN_CLOSING]
  const firstShare = pairTurn[FIRST_SHARE]
  const secondShare = pairTurn[SECOND_SHARE]
  const dx = bodyAt[3] - bodyAt[0]
  const dy = bodyAt[4] - bodyAt[1]
  const dz = bodyAt[5] - bodyAt[2]
  const along = pairTurn[0] * dx + pairTurn[1] * dy + pairTurn[2] * dz
  for (let c = 0; c < 3; c++) {
    // The line's part across the axis, which a circle's acceleration is -rate^2 times and its rate -rate^2 times the
    // second's speed beside the main hole, rate (axis x line)
    const line = bodyAt[3 + c] - bodyAt[c]
    const circle = -rate * rate * (line - pairTurn[c] * along)
    const round = rate * (c === 0 ? pairTurn[1] * dz - pairTurn[2] * dy : c === 1 ? pairTurn[2] * dx - pairTurn[0] * dz : pairTurn[0] * dy - pairTurn[1] * dx)
    const speed = round - closing * line
    const fall = circle - closing * (0.5 * round + 3 * closing * line)
    const jerk = -rate * rate * round + 1.5 * closing * circle
    pairField[PAIR_PLACES + c] = bodyAt[c]
    pairField[PAIR_PLACES + 3 + c] = bodyAt[3 + c]
    pairField[PAIR_SPEEDS + c] = -secondShare * speed
    pairField[PAIR_SPEEDS + 3 + c] = firstShare * speed
    pairField[PAIR_FALLS + c] = -secondShare * fall
    pairField[PAIR_FALLS + 3 + c] = firstShare * fall
    pairField[PAIR_JERKS + c] = -secondShare * jerk
    pairField[PAIR_JERKS + 3 + c] = firstShare * jerk
  }
  for (let c = 0; c < 3; c++) {
    pairField[PAIR_FRAME_SPEED + c] = pairField[PAIR_SPEEDS + c]
    pairField[PAIR_FRAME_FALL + c] = pairField[PAIR_FALLS + c]
  }
}

// Each body's spin and the radius of its horizon in its Schwarzschild radii (horizonRadius), laid again only when
// the spin changes: a number a call hands back that V8 does not take into its caller is boxed, and the pair's
// floors read it every frame
const bodyHorizon = new Float64Array(2 * BODIES)
function layHorizon (k: number) {
  const spin = bodyLaw[k][2]
  if (bodyHorizon[2 * k] === spin && bodyHorizon[2 * k + 1] > 0) return
  bodyHorizon[2 * k] = spin
  bodyHorizon[2 * k + 1] = horizonRadius(spin)
}

// Body k's law for bodyPull and the surface it takes a star at, laid from its row: its mass, its Schwarzschild
// radius, its spin and the unit axis it spins about, none for a body with no mass, nor with gravity off or pushing
// nothing (the turn of space is the pull's, as Frame Drag's gate has it). One text for each body, the main one too.
// It is handed no number V8 could box but the body's index (a small integer), and keeps what it works out in the arrays
function layBody (k: number, body: StarBody, tuning: OrbitTuning) {
  const law = bodyLaw[k]
  const spin = Math.sqrt(body.spinX * body.spinX + body.spinY * body.spinY + body.spinZ * body.spinZ)
  const spun = spin > 0 && body.mass > 0 && tuning.gravity > 0
  law[0] = body.mass
  law[1] = body.radius
  law[2] = spun ? spin : 0
  law[3] = spun ? body.spinX / spin : 0
  law[4] = spun ? body.spinY / spin : 0
  law[5] = spun ? body.spinZ / spin : 0
  bodyTaken[k] = body.taken
}

// Where the second hole stands at the share of the frame flight[TO] holds, and its velocity there by the stars' time: along
// the arc the line from the main hole, the stars' origin, turned through over the frame, closing at its mean rate over it, as
// the field's pair goes (pairHoleAt), or straight where that line did not turn
function placeBodies () {
  const share = flight[TO]
  const rate = pairTurn[TURN_RATE]
  const elapsed = flight[ELAPSED]
  if (rate === 0) {
    for (let o = 3; o < 6; o++) {
      bodyAt[o] = bodyFrom[o] + bodyMove[o] * share
      bodySpeed[o] = elapsed === 0 ? 0 : bodyMove[o] / elapsed
    }
    return
  }
  const cos = Math.cos(rate * elapsed * share)
  const sin = Math.sin(rate * elapsed * share)
  const closing = pairTurn[TURN_CLOSING]
  const long = closing === 0 ? 1 : Math.exp(-closing * elapsed * share)
  const nx = pairTurn[0]
  const ny = pairTurn[1]
  const nz = pairTurn[2]
  const fx = bodyFrom[3]
  const fy = bodyFrom[4]
  const fz = bodyFrom[5]
  // (the line as the frame starts lies across the turn's axis, so its turn is its own and the axis's cross with it)
  const x = (fx * cos + (ny * fz - nz * fy) * sin) * long
  const y = (fy * cos + (nz * fx - nx * fz) * sin) * long
  const z = (fz * cos + (nx * fy - ny * fx) * sin) * long
  bodyAt[3] = x
  bodyAt[4] = y
  bodyAt[5] = z
  bodySpeed[3] = rate * (ny * z - nz * y) - closing * x
  bodySpeed[4] = rate * (nz * x - nx * z) - closing * y
  bodySpeed[5] = rate * (nx * y - ny * x) - closing * z
}

// How far along the move in `move`, from its first three numbers to its next three, it first comes within `move[6]`
// of the origin, as a share of the move, or -1 when it does not (horizonMet in step_laws.ts), into `move[7]`: what
// reaches a surface anywhere along a move is taken there. Its numbers come and go in the array, so a loop that does
// not take it into its own code boxes none of them
export function sphereMet (move: Float64Array | number[]) {
  const fx = move[0]
  const fy = move[1]
  const fz = move[2]
  const mx = move[3] - fx
  const my = move[4] - fy
  const mz = move[5] - fz
  const reach = move[6]
  const moveSq = mx * mx + my * my + mz * mz
  const line = moveSq > 0 ? -(fx * mx + fy * my + fz * mz) / moveSq : 0
  const along = Math.min(Math.max(line, 0), 1)
  const missX = fx + mx * along
  const missY = fy + my * along
  const missZ = fz + mz * along
  if (missX * missX + missY * missY + missZ * missZ >= reach * reach) {
    move[7] = -1
    return
  }
  // Back along the move's line from where the line, not the move, comes nearest
  const passX = fx + mx * line
  const passY = fy + my * line
  const passZ = fz + mz * line
  move[7] = moveSq > 0 ? Math.max(line - Math.sqrt(Math.max(reach * reach - (passX * passX + passY * passY + passZ * passZ), 0) / moveSq), 0) : 0
}

// The surfaces a star's path is tested against, laid once a frame: the main body's, the second hole's, then each one's
// tides; a straight piece of the path (moveEnds, from and to, in the stars' frame); and a move as sphereMet reads it
const surfaces = new Float64Array(4)
// The r_t of what is left of the star being moved, round each hole
const starTides = new Float64Array(BODIES)
const moveEnds = new Float64Array(6)
const sphereMove = new Float64Array(8)

// Where that piece first meets surface `kind` (of `surfaces`), from the body it is about, which stood at bodyWas as the
// piece began and stands at bodyAt as it ends, into sphereMove[7]
function surfaceMet (kind: number) {
  const o = 3 * (kind & 1)
  for (let c = 0; c < 3; c++) {
    sphereMove[c] = moveEnds[c] - bodyWas[o + c]
    sphereMove[3 + c] = moveEnds[3 + c] - bodyAt[o + c]
  }
  if (kind < 2 && floorOwn[kind] > 0) boostMove(kind)
  sphereMove[6] = surfaces[kind]
  sphereMet(sphereMove)
}

// ---- Inside a floor of a pair on its metric: the hole's own law in its frame (E66) ----
//
// Round a pair on its metric the stars read it no nearer than either floor, PAIR_FLOOR of its horizon (units.ts says
// why), as the field does. Inside a floor, read in the hole's own frame, a star moves by that hole's own law there, as
// the field's bodies do (SPACE_OWN_LOOP_GLSL of step_space_pair.ts says the law, E31, E67 and E66): a still hole's frame
// is the coordinates', a moving one's its own boosted (x' = x - X + kappa beta (beta . (x - X)), ownPlace of
// pair_metric.ts), where its geodesic is Schwarzschild's (bodyPull at nature's knobs, by its own clock) or, round a
// spinning hole, Kerr's, the stars' own Kerr law (its constants held through a substep, their pull, the turn of place
// and speed about the axis, s at Sigma / r^2 of its own time); the other hole's pull beside it, Schwarzschild's from
// where it stands, less the hole's own fall, which the frame shares; its far clock gamma (dt' + beta . dx' / c)
// (framePace), Far Clock's share of it. A star comes in where its path meets the floor (the surface of its hole, read
// in the frame: boostMove) or where it stands inside one as the frame starts (floorHeld): its 4-velocity (c T, u)
// boosted into the frame (ownSpeedOf), T the pair's metric's there (pairMotion), and round a spinning hole made Kerr's
// w (kerrBeside); and it moves there till the frame ends (ownStar), as the field's floor's loop does, the hole taking
// it at its capture radius, where its light is lost (leastCapture round a spin, bodyTaken), not at the floor. As the
// frame ends its 4-velocity in the frame is kept for the next (Orbiters' ownKept and ownTime), its place and own speed
// handed back to the stars' frame (labPlace, labSpeedOf, kerrMotion and kerrClock round a spin), which light and the
// rest read. The pair's metric is not read inside a floor.
// Three simplifications, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
// taken as recommended), 13.12.2026, E66 of docs/physics_plan.md; the first two are the field's floor's own, whose
// facts stand over SPACE_OWN_LOOP_GLSL, so a star and a body there move alike. What they leave out: the other hole's
// spin inside a floor (its turn of space and its spin's share of its pull, some 3 a v / d of a pull itself (r / d)^2 of
// the own hole's: some 1e-4 of the own pull at the floor at Distance 8); for the rest of the frame a star spends
// outside the floor it came into, the terms the pair's metric shares beyond each hole's own (some r_s1 r_s2 / (r d) of
// the lapse); and the turn of each hole's velocity over the frame in the floor's shape, read with the boost as the
// frame starts (the floor's radius moved by some (gamma - 1) times the angle the pair turns in a frame, 1e-4 r_s at the
// default pair). Where they stop holding: Distance toward the holes' meeting, below some 2 radii; a spin past 0.96,
// where a star going round with it between the prograde circle of light and the floor climbs out within the frame; a
// pair turning a large angle in a frame, which the stars' Orbit Speed and Distance's least do not reach. What nature's
// law would cost: the other hole's Kerr constants held and turned beside the own hole's in each substep, and a floor
// tested at each substep's end with the star handed back to flyStar mid-frame, both on the main thread for the few
// stars inside a floor; the field's text would part from the stars'
const floorOwn = new Uint8Array(BODIES)
// Each hole's boost as the frame starts (pairBoostBy: beta, then gamma), which a floor is read in
const floorBoosts = new Float64Array(4 * BODIES)
// The move in sphereMove, from hole `k`, read in its own frame as the frame started (floorBoosts): a line there too
function boostMove (k: number) {
  const b = 4 * k
  const gamma = floorBoosts[b + 3]
  const kappa = gamma * gamma / (gamma + 1)
  for (let end = 0; end < 6; end += 3) {
    const along = kappa * (floorBoosts[b] * sphereMove[end] + floorBoosts[b + 1] * sphereMove[end + 1] + floorBoosts[b + 2] * sphereMove[end + 2])
    for (let c = 0; c < 3; c++) sphereMove[end + c] += floorBoosts[b + c] * along
  }
}

// The hole of a pair on its metric inside whose floor the star at `tried`'s place stands as the frame starts, read in
// its own frame, the main hole's first (pairOwnFloor's order), or -1
function floorHeld () {
  for (let k = 0; k < BODIES; k++) {
    if (!(floorOwn[k] > 0)) continue
    const o = 3 * k
    for (let c = 0; c < 3; c++) {
      sphereMove[c] = tried[c] - bodyFrom[o + c]
      sphereMove[3 + c] = sphereMove[c]
    }
    boostMove(k)
    const floor = surfaces[k]
    if (sphereMove[0] * sphereMove[0] + sphereMove[1] * sphereMove[1] + sphereMove[2] * sphereMove[2] < floor * floor) return k
  }
  return -1
}

// The star inside the floor of hole `k`: its place x' and the speed it keeps there (u', or Kerr's w round a spin), each
// three numbers, and both where a substep starts; the hole's boost where the bodies stand (ownLay), its unit axis, the
// other hole's law with no spin, the star's Kerr constants while a substep is open; ds / dt (Far Clock's share of the
// far camera's), s's pace against its own clock and dt' / d tau, from ownClockAt; and what is worked out in passing
const ownP = new Float64Array(3)
const ownV = new Float64Array(3)
const ownFrom = new Float64Array(6)
const ownBoost = new Float64Array(4)
const ownAxis = new Float64Array(3)
const ownLaw = new Float64Array(6)
// Each body's least room round its horizon (leastRoom of units.ts), laid once a frame
const bodyRoom = new Float64Array(BODIES)
const ownHeld = new Float64Array(4)
const paceHeld = new Float64Array(4)
const ownPaces = new Float64Array(3)
const ownU = new Float64Array(3)
const ownLab = new Float64Array(3)
// The star as it is handed to ownStar (its place and own speed in the stars' frame, then the share of the frame it
// comes in at) and as ownStar hands it back (its place and own speed there)
const ownIn = new Float64Array(7)
const ownOut = new Float64Array(6)

// The bodies where they stand at the share `share` of the frame, the pair's row there, and hole `k`'s boost
function ownLay (k: number, share: number) {
  flight[TO] = share
  placeBodies()
  layPair()
  for (let c = 0; c < 3; c++) ownLab[c] = pairField[PAIR_SPEEDS + 3 * k + c]
  pairBoostBy(ownLab, 1, ownBoost)
}

// Round hole `k` the star at ownP keeping ownV: its u' into ownU, dt' / d tau, s's pace against its own clock and ds /
// dt into ownPaces (the far camera's clock at Far Clock's share, flight[FAR_CLOCK]): round a spin Kerr's clock with
// its constants there (kerrClock, kerrMotion), else (1 - r_s / r) / E (ownPace), no nearer than its capture radius
function ownClockAt (k: number, tuning: OrbitTuning) {
  const law = bodyLaw[k]
  const size = law[1]
  const spin = law[2]
  const placed = Math.sqrt(ownP[0] * ownP[0] + ownP[1] * ownP[1] + ownP[2] * ownP[2])
  let own = 1
  let sPace = 1
  if (spin > 0) {
    const inSize = 1 / size
    kerrHeld(ownP[0] * inSize, ownP[1] * inSize, ownP[2] * inSize, ownV[0], ownV[1], ownV[2], law[3], law[4], law[5], spin, paceHeld)
    kerrClock(ownP[0] * inSize, ownP[1] * inSize, ownP[2] * inSize, law[3], law[4], law[5], spin, paceHeld, clocks)
    own = Math.max(clocks[0], 1e-9)
    kerrMotion(ownP, ownV, paceHeld[0], ownAxis, spin, size, 1, ownU)
    const away = Math.max(placed, leastCapture(spin) * size)
    const lean = 0.5 * spin * size * (ownP[0] * law[3] + ownP[1] * law[4] + ownP[2] * law[5]) / (away * away)
    sPace = 1 + tuning.gravityRelativity * lean * lean
  } else {
    const away = Math.max(placed, bodyTaken[k], 1e-12)
    const climb = Math.max(1 - size / away, 1e-9)
    const along = (ownP[0] * ownV[0] + ownP[1] * ownV[1] + ownP[2] * ownV[2]) / away
    const alongSq = along * along
    own = ownPace(climb, alongSq, Math.max(ownV[0] * ownV[0] + ownV[1] * ownV[1] + ownV[2] * ownV[2] - alongSq, 0))
    for (let c = 0; c < 3; c++) ownU[c] = ownV[c]
  }
  const time = framePace(own, ownU, ownBoost, 1)
  ownPaces[0] = (1 + flight[FAR_CLOCK] * (time - 1)) / sPace
  ownPaces[1] = sPace
  ownPaces[2] = 1 / own
}

// Kicks the star at ownP by `share` of s: the other hole's pull (Schwarzschild's, from where it stands in the stars'
// frame) for half of it, then the own hole's with the frame's fall whole, then the other's again, so the kick is its
// own mirror; what is per its own time counted in s by Sigma / r^2 (ownClockAt's, laid there)
function ownKick (k: number, share: number, tuning: OrbitTuning) {
  const law = bodyLaw[k]
  const o = 3 * k
  const other = 3 * (1 - k)
  const sPace = ownPaces[1]
  labPlace(ownP, ownBoost, ownLab)
  for (let side = 0; side < 3; side++) {
    if (side === 1) {
      if (law[2] > 0) bodyPull(ownP[0], ownP[1], ownP[2], 0, 0, 0, law, ownHeld, tuning, pulled)
      else bodyPull(ownP[0], ownP[1], ownP[2], ownV[0], ownV[1], ownV[2], law, ownHeld, tuning, pulled)
      for (let c = 0; c < 3; c++) ownV[c] += (pulled[c] - pairField[PAIR_FALLS + o + c] * sPace) * share
      continue
    }
    bodyPull(ownLab[0] + bodyAt[o] - bodyAt[other], ownLab[1] + bodyAt[o + 1] - bodyAt[other + 1], ownLab[2] + bodyAt[o + 2] - bodyAt[other + 2],
      ownV[0], ownV[1], ownV[2], ownLaw, ownHeld, tuning, pulled)
    for (let c = 0; c < 3; c++) ownV[c] += pulled[c] * 0.5 * share * sPace
  }
  if (others === null) return
  labSpeedOf(ownU, ownPaces[2], ownBoost, 1, othersSpeed)
  for (let c = 0; c < 3; c++) {
    othersAt[c] = ownLab[c] + bodyAt[o + c] - bodyAt[c]
    othersAt[3 + c] = othersSpeed[c]
  }
  others.draw(flight[TO], othersAt, othersTuning, othersGive)
  // (into the hole's own frame as a four-vector goes: across its own four-velocity, so U . a / T of the clock's)
  const time = Math.sqrt(1 + othersSpeed[0] * othersSpeed[0] + othersSpeed[1] * othersSpeed[1] + othersSpeed[2] * othersSpeed[2])
  ownSpeedOf(othersGive, (othersSpeed[0] * othersGive[0] + othersSpeed[1] * othersGive[1] + othersSpeed[2] * othersGive[2]) / time, ownBoost, 1, othersSpeed)
  for (let c = 0; c < 3; c++) ownV[c] += othersSpeed[c] * share * sPace
}

// How fast spinning hole `k` turns the star at ownP with the constants ownHeld about its axis, radians a unit of s
// (turnRate's, in the hole's frame), into turned[0]
function ownTurnAt (k: number, tuning: OrbitTuning) {
  const law = bodyLaw[k]
  const size = law[1]
  const inSize = 1 / size
  kerrTurn(ownP[0] * inSize, ownP[1] * inSize, ownP[2] * inSize, law[3], law[4], law[5], law[2], ownHeld, turned)
  const away = Math.sqrt(ownP[0] * ownP[0] + ownP[1] * ownP[1] + ownP[2] * ownP[2])
  const drag = tuning.frameDragFalloff === 0 ? tuning.frameDrag : tuning.frameDrag * Math.pow(SHADOW_RADII * size / Math.max(away, size), tuning.frameDragFalloff)
  turned[0] = (drag * turned[0] + tuning.gravityRelativity * turned[1]) * inSize
}

// Turns the star's place and the speed it keeps about the unit axis ownAxis through the hole by `angle`
function ownTurned (angle: number) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const ax = ownAxis[0]
  const ay = ownAxis[1]
  const az = ownAxis[2]
  for (let v = 0; v < 2; v++) {
    const at = v === 0 ? ownP : ownV
    const x = at[0]
    const y = at[1]
    const z = at[2]
    const along = (ax * x + ay * y + az * z) * (1 - c)
    at[0] = x * c + (ay * z - az * y) * s + ax * along
    at[1] = y * c + (az * x - ax * z) * s + ay * along
    at[2] = z * c + (ax * y - ay * x) * s + az * along
  }
}

/**
 * Star `i` of `orbiters`, handed in ownIn, flown inside the floor of hole `k` of a pair on its metric by that hole's
 * own law in its frame from the share of the frame it comes in at to the frame's end (the section's head says the
 * law), in leapfrog substeps: half a kick, the move, Kerr's turn round a spin, half a kick, each substep's length its
 * frame time at the mean of the pace at its two ends; bounded by its room round the horizon as the field's pieces are
 * (pieceSpan of step_laws.ts), by MAX_STEP, and by flight[OWN_MOST] of them, the last what is left. `kept` where it
 * goes on from the 4-velocity in the frame the frame before left it (Orbiters' ownKept). Leaves its place and own
 * speed in the stars' frame in ownOut and returns 0, or k + 1 where the hole took it, ownOut its place there, or -1
 * where its numbers failed
 */
function ownStar (orbiters: Orbiters, i: number, k: number, kept: boolean, tuning: OrbitTuning) {
  const law = bodyLaw[k]
  const o = 3 * k
  const size = law[1]
  const spin = law[2]
  const spinning = spin > 0
  const elapsed = flight[ELAPSED]
  const whole = Math.abs(elapsed)
  const way = elapsed < 0 ? -1 : 1
  const capture = bodyTaken[k]
  for (let c = 0; c < 6; c++) ownLaw[c] = c < 2 ? bodyLaw[1 - k][c] : 0
  for (let c = 0; c < 3; c++) ownAxis[c] = law[3 + c]
  // In: its place in the frame, and its 4-velocity there, kept from the frame before or boosted from the stars'
  // (U = u + F T, F the stars' frame's velocity, T the pair's metric's), round a spin made Kerr's w
  let share = ownIn[6]
  ownLay(k, share)
  for (let c = 0; c < 3; c++) ownLab[c] = ownIn[c] - bodyAt[o + c]
  ownPlace(ownLab, ownBoost, ownP)
  let time = 1
  if (kept) {
    for (let c = 0; c < 3; c++) ownU[c] = orbiters.ownKept[3 * i + c]
    time = orbiters.ownTime[i]
  } else {
    for (let c = 0; c < 6; c++) pairBody[c] = ownIn[c]
    flight[SINCE] = 0
    starMotion()
    const T = starClock[2]
    for (let c = 0; c < 3; c++) ownLab[c] = ownIn[3 + c] + pairField[PAIR_FRAME_SPEED + c] * T
    ownSpeedOf(ownLab, T, ownBoost, 1, ownU)
    time = ownBoost[3] * (T - (ownBoost[0] * ownLab[0] + ownBoost[1] * ownLab[1] + ownBoost[2] * ownLab[2]))
  }
  if (spinning) kerrBeside(ownP, ownU, time, ownAxis, spin, size, 1, ownV)
  else for (let c = 0; c < 3; c++) ownV[c] = ownU[c]
  const most = flight[OWN_MOST]
  const horizon = size * bodyHorizon[2 * k + 1]
  let left = whole * (1 - share)
  ownClockAt(k, tuning)
  let start = ownPaces[0]
  let startBefore = start
  for (let piece = 0; left > 0; piece++) {
    // The substep opens: round a spin the constants it holds and the turn they give where it starts
    let turnStart = 0
    if (spinning) {
      const inSize = 1 / size
      kerrHeld(ownP[0] * inSize, ownP[1] * inSize, ownP[2] * inSize, ownV[0], ownV[1], ownV[2], law[3], law[4], law[5], spin, ownHeld)
      ownTurnAt(k, tuning)
      turnStart = turned[0]
    }
    const away = Math.max(Math.sqrt(ownP[0] * ownP[0] + ownP[1] * ownP[1] + ownP[2] * ownP[2]), 1e-12)
    const room = Math.max(away - horizon, size * bodyRoom[k])
    const along = Math.abs(ownP[0] * ownV[0] + ownP[1] * ownV[1] + ownP[2] * ownV[2]) / away
    const fast = Math.sqrt(ownV[0] * ownV[0] + ownV[1] * ownV[1] + ownV[2] * ownV[2])
    const pace = Math.max(start, 1e-9)
    const bound = Math.min(FIELD_PIECE * Math.min(room / Math.max(along * pace, 1e-9), away / Math.max(fast * pace, 1e-9),
      1 / Math.max(Math.abs(turnStart) * pace, 1e-9)), MAX_STEP)
    const frame = piece < most - 1 ? Math.min(left, bound) : left
    const to = Math.min(share + frame / Math.max(whole, 1e-12), 1)
    let span = way * frame * Math.max(start + 0.5 * (start - startBefore), 0)
    let end = start
    let met = -1
    for (let c = 0; c < 3; c++) {
      ownFrom[c] = ownP[c]
      ownFrom[3 + c] = ownV[c]
    }
    for (let round = 0; round < PACE_ROUNDS; round++) {
      for (let c = 0; c < 3; c++) {
        ownP[c] = ownFrom[c]
        ownV[c] = ownFrom[3 + c]
      }
      ownLay(k, share)
      ownClockAt(k, tuning)
      ownKick(k, 0.5 * span, tuning)
      // The move, tested against the horizon in the frame, where the hole stands still
      for (let c = 0; c < 3; c++) {
        sphereMove[c] = ownP[c]
        ownP[c] += ownV[c] * span
        sphereMove[3 + c] = ownP[c]
      }
      sphereMove[6] = capture
      sphereMet(sphereMove)
      met = sphereMove[7]
      ownLay(k, to)
      if (spinning) {
        ownTurnAt(k, tuning)
        ownTurned((turnStart + turned[0]) * 0.5 * span)
      }
      ownClockAt(k, tuning)
      ownKick(k, 0.5 * span, tuning)
      ownClockAt(k, tuning)
      end = ownPaces[0]
      const next = 0.5 * way * frame * (start + end)
      const agreed = Math.abs(next - span) <= PACE_AGREED * Math.abs(next)
      span = next
      if (agreed) break
    }
    if (met >= 0) {
      // Taken where its move met the horizon, its place there back in the stars' frame
      for (let c = 0; c < 3; c++) ownP[c] = sphereMove[c] + (sphereMove[3 + c] - sphereMove[c]) * met
      labPlace(ownP, ownBoost, ownLab)
      for (let c = 0; c < 3; c++) {
        ownOut[c] = bodyAt[o + c] + ownLab[c]
        ownOut[3 + c] = ownFrom[3 + c]
      }
      return k + 1
    }
    if (ownP[0] !== ownP[0] || ownV[0] !== ownV[0]) return -1
    startBefore = start
    start = end
    share = to
    left -= frame
  }
  // Out where the frame ends: its 4-velocity in the frame kept for the next, its place and own speed in the stars'
  ownLay(k, 1)
  ownClockAt(k, tuning)
  const own = ownPaces[2]
  orbiters.ownHole[i] = k
  for (let c = 0; c < 3; c++) orbiters.ownKept[3 * i + c] = ownU[c]
  orbiters.ownTime[i] = own
  const T = 1 / framePace(1 / own, ownU, ownBoost, 1)
  orbiters.clockKept[i] = T
  labSpeedOf(ownU, own, ownBoost, 1, ownLab)
  for (let c = 0; c < 3; c++) ownOut[3 + c] = ownLab[c] - pairField[PAIR_FRAME_SPEED + c] * T
  labPlace(ownP, ownBoost, ownLab)
  for (let c = 0; c < 3; c++) ownOut[c] = bodyAt[o + c] + ownLab[c]
  return 0
}

/**
 * Decides the pass of star `i` that came within the reach of body `k`'s tides (LOSS_REACH times its r_t, starTides) at
 * `state`, its place and velocity: how deep it goes, beta = r_t / r_p, its pericentre r_p found from its constants there
 * (nearestPass), and the share of itself it will lose, the fits' for Star Index, or for the index what an earlier pass left
 * of it reads as (massLost and remnantStar in tidal_debris.ts), into orbiters.lost. It comes apart where it crosses r_t, or
 * where its orbit turns if it does not come so near (orbiters.tearAt: r_t, or 0 for its pericentre).
 */
function passDecide (orbiters: Orbiters, i: number, k: number, state: Float64Array, tuning: OrbitTuning) {
  besideAt(k, state, tuning)
  nearestPass(k, tuning)
  const tidal = starTides[k]
  const nearest = passLaw[NEAREST]
  orbiters.passing[i] |= 1 << k
  orbiters.lost[2 * i + k] = massLost(tidal / nearest, orbiters.starShare[i] < 1 ? orbiters.starIndex[i] : tuning.orbitStarIndex)
  orbiters.tearAt[2 * i + k] = nearest < tidal ? tidal : 0
}

/**
 * Tears star `i` where body `k`'s tides take what its pass decided it loses (orbiters.lost), at `state`, its place and
 * velocity. A star that loses part of itself flies on as what is left, lighter by that share and settled to its own
 * star (remnantStar in tidal_debris.ts): its radius, the index it reads as and its table of mass. Returns whether it
 * was torn whole.
 * What it lost becomes the field's debris, one star a frame (orbiters.tornAt; another torn in the same frame waits for
 * the next, leaveDebris): the star's place and velocity, the body's velocity and the kick of its pieces (debrisSpeed
 * in tidal_debris.ts), Debris Spread less 1 times the tide's energy across a unit of place over the square of the
 * star's speed beside the body, then the share it lost, its radius before the pass and the index its table of mass
 * (orbiters.tornTable) steps by. The tide's energy is the body's pull the other way, by the field's law and knobs
 * (bodyPull), whose difference across the star is the spread of its pieces' energy at nature's, set where it comes
 * apart: at r_t whatever beta past 1 (Stone, Sari and Loeb 2013), at its pericentre short of it (`way`, -1 where time
 * runs backwards, turns the velocities to the way it runs; a kick does not turn).
 * The operator's standing word of 09.12.2026, taken 13.12.2026 (E48): what a pass leaves settles at once to the
 * hydrostatic star of the entropy its shells had in the star, and the fits read it as the polytrope as
 * concentrated as it is. It leaves out the pass's heat, tidal and shocked, and the spin it gives the core, and of
 * the core's structure all but its concentration; above index 1.5 its gas is an ideal gas's 5/3, where the fit
 * of index 3 is of a 4/3 gas. It holds where the stripping is the change (Bandopadhyay, Coughlin and Nixon
 * 2025: the stripped star's FLASH and SPH runs match it, the oscillations' energy two or three orders below the
 * change of its own) and stops holding near where a pass begins to take any of a star, where its tides heat
 * more than they take: a Sun-like star's FLASH passes at beta 0.6 (Liu, Yarza and Ramirez-Ruiz 2025) took
 * 0.19% of it, then 1.32% and 3.1% of what was left as it swelled from 1.03 to 1.34 and 1.51 R_sun, where a core
 * that kept so much settles back to the star. Its settling takes a few of the star's dynamical times, sqrt(r_t^3
 * / G M_hole), and a bound orbit comes back in 2 pi (a / r_t)^(3/2) of them. Nature's would cost a hydrodynamic
 * run of each pass, hours of a graphics card
 */
function passTear (orbiters: Orbiters, i: number, k: number, state: Float64Array, way: number, tuning: OrbitTuning) {
  const lost = orbiters.lost[2 * i + k]
  orbiters.lost[2 * i + k] = 0
  orbiters.tearAt[2 * i + k] = 0
  if (!(lost > 0)) return false
  const settled = orbiters.starShare[i] < 1
  if (!orbiters.torn || orbiters.waiting < MAX_ORBITERS) {
    const at = tornNow
    const law = bodyLaw[k]
    const o = 3 * k
    besideAt(k, state, tuning)
    const spinning = law[2] > 0
    const still = spinning ? 0 : 1
    bodyPull(beside[0], beside[1], beside[2], beside[3] * still, beside[4] * still, beside[5] * still, law, bodyHeld[k], tuning, pulled)
    const besideSq = beside[3] * beside[3] + beside[4] * beside[4] + beside[5] * beside[5]
    const kick = besideSq > 0 ? -(tuning.orbitTidalSpread - 1) / besideSq : 0
    for (let c = 0; c < 3; c++) {
      at[c] = state[c]
      at[3 + c] = state[3 + c] * way
      at[6 + c] = bodySpeed[o + c] * way
      at[9 + c] = pulled[c] * kick
    }
    at[12] = lost
    at[13] = tuning.starRadius * orbiters.starReach[i]
    at[14] = settled ? orbiters.starIndex[i] : tuning.orbitStarIndex
    if (orbiters.torn) {
      // Its place and velocity from the hole that tore it, which goes on through the frames it waits
      const to = WAIT_FLOATS * orbiters.waiting
      for (let c = 0; c < 3; c++) {
        at[c] -= bodyAt[o + c]
        at[3 + c] -= at[6 + c]
      }
      for (let j = 0; j < TORN_FLOATS; j++) orbiters.waitingAt[to + j] = at[j]
      orbiters.waitingAt[to + TORN_BY] = k
    } else {
      for (let j = 0; j < TORN_FLOATS; j++) orbiters.tornAt[j] = at[j]
    }
    const table = orbiters.torn ? orbiters.waitingTables : orbiters.tornTable
    const from = orbiters.torn ? STAR_TABLE * orbiters.waiting : 0
    for (let j = 0; j < STAR_TABLE; j++) table[from + j] = settled ? orbiters.starTables[i * STAR_TABLE + j] : tuning.starTable[j]
    if (orbiters.torn) orbiters.waiting++
    orbiters.torn = true
  }
  if (lost >= 1) return true
  orbiters.starShare[i] *= 1 - lost
  remnantStar(tuning.orbitStarIndex, orbiters.starShare[i], tuning.starTable, remnantTable, remnant)
  orbiters.starReach[i] = remnant[0]
  orbiters.starIndex[i] = remnant[1]
  orbiters.starTables.set(remnantTable, i * STAR_TABLE)
  return false
}

// What a star leaves as it is torn (TORN_FLOATS), as passTear works it out
const tornNow = new Float64Array(TORN_FLOATS)

/**
 * Hands the frame the debris of the star that has waited longest for one (Orbiters.waiting), none where none waits: where it
 * was torn, beside the hole that tore it as that stands and moves now (`way`, -1 where time runs backwards), so its pieces
 * set off on the orbits they were torn onto. A frame late is all the wait costs them, at most as many frames as stars were
 * torn before it. Called with the bodies laid where the frame starts.
 */
function leaveDebris (orbiters: Orbiters, bodies: number, way: number) {
  const { tornAt, tornTable, waitingAt, waitingTables } = orbiters
  orbiters.torn = orbiters.waiting > 0
  if (!orbiters.torn) return
  // (a second hole that merged while it waited leaves it to the main one)
  const o = 3 * Math.min(waitingAt[TORN_BY], bodies - 1)
  for (let j = 0; j < TORN_FLOATS; j++) tornAt[j] = waitingAt[j]
  for (let c = 0; c < 3; c++) {
    tornAt[c] += bodyAt[o + c]
    tornAt[6 + c] = bodySpeed[o + c] * way
    tornAt[3 + c] += tornAt[6 + c]
  }
  for (let j = 0; j < STAR_TABLE; j++) tornTable[j] = waitingTables[j]
  orbiters.waiting--
  waitingAt.copyWithin(0, WAIT_FLOATS, WAIT_FLOATS * (orbiters.waiting + 1))
  waitingTables.copyWithin(0, STAR_TABLE, STAR_TABLE * (orbiters.waiting + 1))
}

// What a pass left of a star, settled (remnantStar): its radius and index, and its table of mass
const remnant = new Float64Array(2)
const remnantTable = new Float64Array(STAR_TABLE)

// The star at `state`, its place and velocity, from body `k` and beside it, into `beside`; round a spinning body its Kerr
// constants into bodyHeld[k], which ask the star's w (on the pair's metric it keeps its own velocity: carrySpeed), in the
// body's own Schwarzschild radii
function besideAt (k: number, state: Float64Array, tuning: OrbitTuning) {
  const law = bodyLaw[k]
  if (law[2] > 0) {
    for (let c = 0; c < 6; c++) tried[c] = state[c]
    if (flight[ON_PAIR] > 0) carrySpeed(BODIES, tuning, false)
    besideBody(tried, k)
    const inSize = 1 / law[1]
    kerrHeld(beside[0] * inSize, beside[1] * inSize, beside[2] * inSize, beside[3], beside[4], beside[5], law[3], law[4], law[5], law[2], bodyHeld[k])
  }
  besideBody(state, k)
}

// Ends the pass of star `i` round body `k`: what it had still to lose there it keeps
function endPass (orbiters: Orbiters, i: number, k: number) {
  orbiters.passing[i] &= ~(OUTBOUND << k | 1 << k)
  orbiters.lost[2 * i + k] = 0
  orbiters.tearAt[2 * i + k] = 0
}

/**
 * Tears star `i`, at `state`, its place and velocity, where its orbit turns outward from a body whose pass has still to
 * take part of it (passTear): short of r_t, or where it turned before the r_t its constants said it would cross. Returns 3
 * plus that body's number where it was torn whole, else 0.
 */
function passTurned (orbiters: Orbiters, i: number, bodies: number, state: Float64Array, way: number, tuning: OrbitTuning) {
  for (let k = 0; k < bodies; k++) {
    if (!(orbiters.lost[2 * i + k] > 0)) continue
    besideBody(state, k)
    const out = beside[0] * beside[3] + beside[1] * beside[4] + beside[2] * beside[5]
    if (out * way >= 0 && passTear(orbiters, i, k, state, way, tuning)) return 3 + k
  }
  return 0
}

// A pass's constants about the body it nears, laid by nearestPass and read by passRoom: whether the body spins,
// then round one that does not the star's energy in the effective potential, its angular momentum squared,
// Newton's strength and power, Relativity's share and a growing space's push; round one that spins Kerr's E,
// L and Q, a = chi / 2 and the body's Schwarzschild radius. passRoom leaves its number in ROOM, nearestPass the
// pericentre in NEAREST
const passLaw = new Float64Array(9)
const KERR = 0
const ROOM = 7
const NEAREST = 8
// The step a pericentre is looked for inward by, as a share of the distance, before it is closed in on by halves,
// and how many halves: to the rounding of doubles, far inside what the fits read. Once a pass, a few hundred
// evaluations at most
const PASS_STEP = 0.97
const PASS_HALVES = 48

// What the star laid in passLaw has to move along the radius with `r` from the body (stars' unit), 0 where it
// turns, below 0 where it cannot be, into passLaw[ROOM]: round a body that does not spin its energy less the
// effective potential, half its radial speed squared by its own clock (potential() less a growing space's
// H^2 r^2 / 2); round one that spins Carter's R, P^2 - Delta (r^2 + (L - a E)^2 + Q), in the body's own r_s
function passRoom (r: number) {
  if (passLaw[KERR] > 0) {
    const x = r / passLaw[6]
    const a = passLaw[4]
    const E = passLaw[1]
    const L = passLaw[2]
    const P = E * (x * x + a * a) - a * L
    const delta = x * x - x + a * a
    const carried = L - a * E
    passLaw[ROOM] = P * P - delta * (x * x + carried * carried + passLaw[3])
    return
  }
  passLaw[ROOM] = passLaw[1] - potential(r, passLaw[2], passLaw[3], passLaw[4], passLaw[5]) + 0.5 * passLaw[6] * r * r
}

/**
 * The pericentre of the star laid in `beside` (its place from body `k` and its velocity beside it) round that
 * body, into passLaw[NEAREST], found from its constants: by the body's own law and knobs, where its radial
 * motion first turns inward of where it stands (passRoom), round a spinning body by Kerr's constants in
 * bodyHeld[k] (kerrHeld). A star that does not turn before the surface that takes it, or before the body's
 * Schwarzschild radius with no such surface, passes there. The other hole of a pair is not counted: the pass
 * is the one this body would give, which a second hole nearer than a few of the star's r_t moves.
 */
function nearestPass (k: number, tuning: OrbitTuning) {
  const law = bodyLaw[k]
  const r0 = Math.sqrt(beside[0] * beside[0] + beside[1] * beside[1] + beside[2] * beside[2])
  const spinning = law[2] > 0
  const floor = bodyTaken[k] > 0 ? bodyTaken[k] : law[1] * (spinning ? leastCapture(law[2]) : 1)
  if (spinning) {
    const held = bodyHeld[k]
    passLaw[KERR] = 1
    passLaw[1] = held[0]
    passLaw[2] = held[1]
    passLaw[3] = held[3]
    passLaw[4] = 0.5 * law[2]
    passLaw[6] = law[1]
  } else {
    const cx = beside[1] * beside[5] - beside[2] * beside[4]
    const cy = beside[2] * beside[3] - beside[0] * beside[5]
    const cz = beside[0] * beside[4] - beside[1] * beside[3]
    const momentumSq = cx * cx + cy * cy + cz * cz
    const power = tuning.gravityFalloff
    const strength = pullStrength(law[0], tuning)
    const relativity = Math.max(tuning.gravityRelativity, 0)
    const push = k === 0 ? flight[GROWTH_PUSH] : 0
    const speedSq = beside[3] * beside[3] + beside[4] * beside[4] + beside[5] * beside[5]
    passLaw[KERR] = 0
    passLaw[2] = momentumSq
    passLaw[3] = strength
    passLaw[4] = power
    passLaw[5] = relativity
    passLaw[6] = push
    // Half the speed squared is half the radial speed's and the turn's L^2 / (2 r^2), which potential() holds
    passLaw[1] = 0.5 * speedSq - 0.5 * momentumSq / (r0 * r0) + potential(r0, momentumSq, strength, power, relativity) - 0.5 * push * r0 * r0
  }
  let high = r0
  let low = r0
  for (let tries = 0; tries < 4000; tries++) {
    low = Math.max(high * PASS_STEP, floor)
    passRoom(low)
    if (passLaw[ROOM] < 0) break
    high = low
    if (low <= floor) {
      passLaw[NEAREST] = floor
      return
    }
  }
  for (let half = 0; half < PASS_HALVES; half++) {
    const middle = 0.5 * (low + high)
    passRoom(middle)
    if (passLaw[ROOM] < 0) low = middle
    else high = middle
  }
  passLaw[NEAREST] = high
}

// The star in `state` from body `k` and beside it, into `beside`
function besideBody (state: Float64Array, k: number) {
  const o = 3 * k
  beside[0] = state[0] - bodyAt[o]
  beside[1] = state[1] - bodyAt[o + 1]
  beside[2] = state[2] - bodyAt[o + 2]
  beside[3] = state[3] - bodySpeed[o]
  beside[4] = state[4] - bodySpeed[o + 1]
  beside[5] = state[5] - bodySpeed[o + 2]
}

// How fast s runs against the star's own clock at `state` (Sigma / r^2 round each spinning body, Relativity's
// share of its a^2 cos^2 theta / r^2, the step's sPace), into clocks[1]
function sPaceAt (state: Float64Array, bodies: number, relativity: number) {
  let pace = 1
  for (let k = 0; k < bodies; k++) {
    const law = bodyLaw[k]
    const spin = law[2]
    if (!(spin > 0)) continue
    const o = 3 * k
    const fx = state[0] - bodyAt[o]
    const fy = state[1] - bodyAt[o + 1]
    const fz = state[2] - bodyAt[o + 2]
    const away = Math.max(Math.sqrt(fx * fx + fy * fy + fz * fz), leastCapture(spin) * law[1])
    const lean = 0.5 * spin * law[1] * (fx * law[3] + fy * law[4] + fz * law[5]) / (away * away)
    pace *= 1 + relativity * lean * lean
  }
  clocks[1] = pace
}

// How fast spinning body `k` turns the star in `tried` with the constants it holds about its axis, radians for
// each unit of s: Frame Drag's share of space's own turn (falling by Drag Falloff's powers more) and
// Relativity's of the rest (kerrTurn), into turned[0]
function turnRate (k: number, tuning: OrbitTuning) {
  const law = bodyLaw[k]
  const o = 3 * k
  const size = law[1]
  const inSize = 1 / size
  const fx = tried[0] - bodyAt[o]
  const fy = tried[1] - bodyAt[o + 1]
  const fz = tried[2] - bodyAt[o + 2]
  kerrTurn(fx * inSize, fy * inSize, fz * inSize, law[3], law[4], law[5], law[2], bodyHeld[k], turned)
  const dragFalloff = tuning.frameDragFalloff
  const away = Math.sqrt(fx * fx + fy * fy + fz * fz)
  const drag = dragFalloff === 0 ? tuning.frameDrag : tuning.frameDrag * Math.pow(SHADOW_RADII * size / Math.max(away, size), dragFalloff)
  turned[0] = (drag * turned[0] + tuning.gravityRelativity * turned[1]) * inSize
}

// The turn every spinning body gives the star in `tried` with the constants its velocity there, taken as Kerr's
// w, holds about that body: the sum of rate x axis x (place - body) (turnRate), into spunTurn
function spunTurn (bodies: number, tuning: OrbitTuning) {
  spinTurn[0] = 0
  spinTurn[1] = 0
  spinTurn[2] = 0
  for (let k = 0; k < bodies; k++) {
    const law = bodyLaw[k]
    if (!(law[2] > 0)) continue
    besideBody(tried, k)
    const inSize = 1 / law[1]
    kerrHeld(beside[0] * inSize, beside[1] * inSize, beside[2] * inSize, beside[3], beside[4], beside[5], law[3], law[4], law[5], law[2], bodyHeld[k])
    turnRate(k, tuning)
    spinTurn[0] += turned[0] * (law[4] * beside[2] - law[5] * beside[1])
    spinTurn[1] += turned[0] * (law[5] * beside[0] - law[3] * beside[2])
    spinTurn[2] += turned[0] * (law[3] * beside[1] - law[4] * beside[0])
  }
}
const spinTurn = new Float64Array(3)
// The rounds the way back from a star's own velocity to Kerr's w takes: the turn asks the constants w gives
const KERR_ROUNDS = 6

// The star in `tried` (its place, then its velocity) carried between the two ways a velocity is kept round a
// spinning body. Kerr's w is the time s's: the place moves at w and turns about each spinning body's axis at its
// rate, and s runs at Sigma / r^2 of the star's own clock (sPaceAt), so its own velocity is dx / d tau = (w + the
// turn) / (Sigma / r^2), the kinematics of each hole's own law (the field's step keeps it so); the pair's metric
// moves a star by dx / d tau (pairMotion). `toOwn` carries w to dx / d tau; the other way the turn asks the
// constants of a w not yet known, found from dx / d tau in KERR_ROUNDS rounds. Where nothing spins the two are one
function carrySpeed (bodies: number, tuning: OrbitTuning, toOwn: boolean) {
  sPaceAt(tried, bodies, tuning.gravityRelativity)
  const pace = clocks[1]
  if (toOwn) {
    spunTurn(bodies, tuning)
    for (let c = 0; c < 3; c++) tried[3 + c] = (tried[3 + c] + spinTurn[c]) / pace
    return
  }
  const ux = tried[3] * pace
  const uy = tried[4] * pace
  const uz = tried[5] * pace
  tried[3] = ux
  tried[4] = uy
  tried[5] = uz
  for (let round = 0; round < KERR_ROUNDS; round++) {
    spunTurn(bodies, tuning)
    tried[3] = ux - spinTurn[0]
    tried[4] = uy - spinTurn[1]
    tried[5] = uz - spinTurn[2]
  }
}

// Carries star `i` of `orbiters` between the two ways (carrySpeed)
function carryStar (orbiters: Orbiters, i: number, bodies: number, tuning: OrbitTuning, toOwn: boolean) {
  tried[0] = orbiters.x[i]
  tried[1] = orbiters.y[i]
  tried[2] = orbiters.z[i]
  tried[3] = orbiters.vx[i]
  tried[4] = orbiters.vy[i]
  tried[5] = orbiters.vz[i]
  carrySpeed(bodies, tuning, toOwn)
  orbiters.vx[i] = tried[3]
  orbiters.vy[i] = tried[4]
  orbiters.vz[i] = tried[5]
}


// The dt / d tau a star's path carries on a pair's metric that moves or spins (E49): where -g_00 is below 0 (beside a
// hole moving at 0.21 c along its motion out to 1.066 r_s, a spin's ergosphere) g U U = -c^2 has two roots that run
// forward for one velocity by its own clock, which meet where U_0 is 0, and a path keeps the one it is on: pairMotion
// takes the one nearest the dt / d tau it carried, moved on by its rate, d^2 t / d tau^2, over the own time since.
// [0] and [1] where the step opened, [2] and [3] where pairMotion last worked them out; [0] 0 for none (pairMotion's
// own root, pairTime's of step_pair.ts)
const starClock = new Float64Array(4)

// pairMotion of the star in pairBody on the pair's field, its clock on the root its path is on, flight[SINCE] the own time
// from where its step opened; with what a star system's bodies add where the frame's share flight[TO] has them
function starMotion () {
  const near = starClock[0] > 0 ? Math.max(starClock[0] + starClock[1] * flight[SINCE], 0) : 0
  pairMotion(pairField, pairBody, pairOut, near)
  starClock[2] = 1 / Math.max(pairOut[3], 1e-9)
  starClock[3] = pairTimeRate()
  if (others === null) return
  // (its speed kept beside the main hole's: U = u + F T, F that hole's velocity)
  for (let c = 0; c < 3; c++) {
    othersAt[c] = pairBody[c]
    othersAt[3 + c] = pairBody[3 + c] + pairField[PAIR_FRAME_SPEED + c] * starClock[2]
  }
  others.draw(flight[TO], othersAt, othersTuning, othersGive)
  // A push a on U moves dt / d tau too, by p . a / E of the star's momentum p, and with it what the frame's motion takes
  // of it: u = U - F T
  let late = 0
  if (pairTurn[TURN_RATE] !== 0) {
    pairMomenta(pairField, pairBody, starMomenta)
    const energy = starMomenta[0]
    late = (starMomenta[1] * othersGive[0] + starMomenta[2] * othersGive[1] + starMomenta[3] * othersGive[2]) /
      (energy < 0 ? Math.min(energy, -LEAST_ENERGY) : Math.max(energy, LEAST_ENERGY))
    starClock[3] += late
  }
  for (let c = 0; c < 3; c++) pairOut[c] += othersGive[c] - pairField[PAIR_FRAME_SPEED + c] * late
}

// The next step opens where pairMotion last worked its clock out
function starOpens () {
  starClock[0] = starClock[2]
  starClock[1] = starClock[3]
}

// ---- A star's steps ----
//
// A star flies the frame in steps of Dormand and Prince's fifth-order pair (quadrature.ts), each as long as the error it may
// make allows (STAR_ERROR), as a star system's bodies do (system_motion.ts), whatever law moves it: round a lone hole that
// does not spin some hundredth of a turn, and the frame's own length where that is shorter. So a star keeps its orbit where
// the hole is small and a frame long against its clock as where it is large (scripts/laws/stars.mjs), and a frame costs
// what its orbits ask. The steps are no mirror of themselves: flown back, a star returns to within their error.

// The star where the open step starts, and as a stage of the step stands or the step ends: its place from the main hole and
// the velocity its law keeps (carrySpeed), six numbers; and the slopes of the seven stages by the frame's time
const starNow = new Float64Array(6)
const starNext = new Float64Array(6)
const starSlopes = new Float64Array(6 * PRINCE_STAGES)
const LAST_SLOPE = 6 * (PRINCE_STAGES - 1)
// What the step's error is counted by at its end, a place and a speed, and the error, as a multiple of what it may be
const starScale = new Float64Array(2)
const starError = new Float64Array(1)
// Where a straight piece of the path starts and ends, and where the star met what it met: its place and velocity there,
// and the share of the frame
const pieceFrom = new Float64Array(6)
const pieceEnd = new Float64Array(6)
const starMetAt = new Float64Array(7)

/**
 * The slopes of the star at `state` by the frame's time, where the frame's share flight[TO] has the bodies, into starSlopes
 * from `to`: how its place goes and its velocity changes by its own clock (round a spinning body off the pair's metric by
 * Kerr's time s), times how much of that clock the far camera's passes at Far Clock's share, left in flight[PACE].
 * On the pair's own metric it is pairMotion's geodesic, its clock on the root its path is on, flight[SINCE] of its own time
 * from where the step opened (starMotion). Else each body's pull (bodyPull) is summed beside the main hole's own motion, a
 * growing space's push and a star system's bodies. Round a body that does not spin its clock is d tau / dt = (1 - r_s / r) /
 * E (ownClock in step_laws.ts), E the star's energy per mass from its speed beside the body along the radius and across it,
 * the distance no nearer than the body's surface, so nothing moves at a horizon or inside it, and in a growing space the
 * body's well (holeWell) stands for 1 - r_s / r; round a spinning one Kerr's (kerrClock), and its turn of the place and the
 * velocity about the axis (turnRate) is by s, d tau = Sigma / r^2 ds. Each body's clock counts the slowing its speed alone
 * gives, which with two is taken once, as the field's step takes it.
 */
function starRate (state: Float64Array, to: number, bodies: number, moves: boolean, tuning: OrbitTuning) {
  if (moves) placeBodies()
  const farClock = flight[FAR_CLOCK]
  if (flight[ON_PAIR] > 0) {
    layPair()
    for (let c = 0; c < 6; c++) pairBody[c] = state[c]
    starMotion()
    const pace = 1 + farClock * (pairOut[3] - 1)
    flight[PACE] = pace
    for (let c = 0; c < 3; c++) {
      starSlopes[to + c] = state[3 + c] * pace
      starSlopes[to + 3 + c] = pairOut[c] * pace
    }
    return
  }
  const x = state[0]
  const y = state[1]
  const z = state[2]
  const ux = state[3]
  const uy = state[4]
  const uz = state[5]
  // What changes its velocity by its own clock, and by s; how its place goes in s; its clock's pace, and its clock's
  // against s
  let gx = 0
  let gy = 0
  let gz = 0
  let sx = 0
  let sy = 0
  let sz = 0
  let mx = ux
  let my = uy
  let mz = uz
  let clock = 1
  let sPace = 1
  for (let k = 0; k < bodies; k++) {
    const law = bodyLaw[k]
    const held = bodyHeld[k]
    const o = 3 * k
    const fx = x - bodyAt[o]
    const fy = y - bodyAt[o + 1]
    const fz = z - bodyAt[o + 2]
    const wx = ux - bodySpeed[o]
    const wy = uy - bodySpeed[o + 1]
    const wz = uz - bodySpeed[o + 2]
    const size = law[1]
    const spin = law[2]
    const placed = Math.sqrt(fx * fx + fy * fy + fz * fz)
    let own = 0
    if (spin > 0) {
      const ax = law[3]
      const ay = law[4]
      const az = law[5]
      const inSize = 1 / size
      kerrHeld(fx * inSize, fy * inSize, fz * inSize, wx, wy, wz, ax, ay, az, spin, held)
      bodyPull(fx, fy, fz, 0, 0, 0, law, held, tuning, pulled)
      for (let c = 0; c < 3; c++) tried[c] = state[c]
      turnRate(k, tuning)
      const rate = turned[0]
      sx += pulled[0] + rate * (ay * wz - az * wy)
      sy += pulled[1] + rate * (az * wx - ax * wz)
      sz += pulled[2] + rate * (ax * wy - ay * wx)
      mx += rate * (ay * fz - az * fy)
      my += rate * (az * fx - ax * fz)
      mz += rate * (ax * fy - ay * fx)
      const away = Math.max(placed, leastCapture(spin) * size)
      const lean = 0.5 * spin * size * (fx * ax + fy * ay + fz * az) / (away * away)
      sPace *= 1 + tuning.gravityRelativity * lean * lean
      if (farClock > 0) {
        kerrClock(fx * inSize, fy * inSize, fz * inSize, ax, ay, az, spin, held, clocks)
        own = Math.max(clocks[0], 0)
      }
    } else {
      bodyPull(fx, fy, fz, wx, wy, wz, law, held, tuning, pulled)
      gx += pulled[0]
      gy += pulled[1]
      gz += pulled[2]
      if (farClock > 0) {
        const at = Math.max(placed, bodyTaken[k])
        const climb = bodyLift[k] > 0 ? holeWell(at / size, bodyLift[k]) : 1 - size / at
        if (climb > 0 && placed > 0) {
          const along = (fx * wx + fy * wy + fz * wz) / placed
          const alongSq = along * along
          const acrossSq = Math.max(wx * wx + wy * wy + wz * wz - alongSq, 0)
          // Inside the turnaround radius Kottler's static space stretches the radius by 1 / sqrt(f0), f0 the well's
          // top (wellTop in step_laws.ts): the speed along it counts that much more
          const turn = (PHOTON_SPHERE + bodyLift[k]) * size
          own = ownPace(climb, bodyLift[k] > 0 && placed < turn ? alongSq * turn / (bodyLift[k] * size) : alongSq, acrossSq)
        }
      }
    }
    clock *= 1 + farClock * (own - 1)
  }
  if (bodies === BODIES) {
    clock /= 1 + farClock * (1 / Math.sqrt(1 + ux * ux + uy * uy + uz * uz) - 1)
    // The main hole's own motion, the frame's acceleration where the star stands at the moment
    const fall = flight[FRAME_FALL]
    const round = flight[FRAME_ROUND]
    const line = flight[FRAME_LINE]
    const along = pairTurn[0] * bodyAt[3] + pairTurn[1] * bodyAt[4] + pairTurn[2] * bodyAt[5]
    gx -= fall * (bodyAt[3] - pairTurn[0] * along) + round * (pairTurn[1] * bodyAt[5] - pairTurn[2] * bodyAt[4]) + line * bodyAt[3]
    gy -= fall * (bodyAt[4] - pairTurn[1] * along) + round * (pairTurn[2] * bodyAt[3] - pairTurn[0] * bodyAt[5]) + line * bodyAt[4]
    gz -= fall * (bodyAt[5] - pairTurn[2] * along) + round * (pairTurn[0] * bodyAt[4] - pairTurn[1] * bodyAt[3]) + line * bodyAt[5]
  }
  // A growing space's push away from the main hole, H^2 r per the star's own time (Kottler's static frame)
  const push = flight[GROWTH_PUSH]
  gx += push * x
  gy += push * y
  gz += push * z
  // and what a star system's bodies add there (StarDraw)
  if (others !== null) {
    // (the main hole goes round the holes' centre at the second's share of its velocity, the other way)
    for (let c = 0; c < 3; c++) {
      othersAt[c] = state[c]
      othersAt[3 + c] = state[3 + c] - pairTurn[SECOND_SHARE] * bodySpeed[3 + c]
    }
    others.draw(flight[TO], othersAt, tuning, othersGive)
    gx += othersGive[0]
    gy += othersGive[1]
    gz += othersGive[2]
  }
  flight[PACE] = clock
  const inS = clock / sPace
  starSlopes[to] = mx * inS
  starSlopes[to + 1] = my * inS
  starSlopes[to + 2] = mz * inS
  starSlopes[to + 3] = gx * clock + sx * inS
  starSlopes[to + 4] = gy * clock + sy * inS
  starSlopes[to + 5] = gz * clock + sz * inS
}

// What an error is counted by at `state`, whose slopes stand from `at`: how far its nearest body is, and the speed it falls
// that far at, into starScale
function layScale (state: Float64Array, at: number, bodies: number) {
  let nearSq = Infinity
  for (let k = 0; k < bodies; k++) {
    const o = 3 * k
    const fx = state[0] - bodyAt[o]
    const fy = state[1] - bodyAt[o + 1]
    const fz = state[2] - bodyAt[o + 2]
    nearSq = Math.min(nearSq, fx * fx + fy * fy + fz * fz)
  }
  const near = Math.max(Math.sqrt(nearSq), 1e-9)
  const gx = starSlopes[at + 3]
  const gy = starSlopes[at + 4]
  const gz = starSlopes[at + 5]
  starScale[0] = near
  starScale[1] = Math.max(Math.sqrt(Math.sqrt(gx * gx + gy * gy + gz * gz) * near), 1e-9)
}

// Tries a step of flight[SPAN] from starNow, whose slopes stand first, over the frame's shares flight[FROM] to flight[TO]:
// where it ends into starNext, its slopes there last, and its error into starError. The bodies are left where it ends
function tryStep (bodies: number, moves: boolean, tuning: OrbitTuning) {
  const span = flight[SPAN]
  const from = flight[FROM]
  const to = flight[TO]
  const opened = flight[PACE]
  for (let s = 1; s < PRINCE_STAGES; s++) {
    const weights = PRINCE_WEIGHTS[s]
    for (let c = 0; c < 6; c++) {
      let slope = 0
      for (let w = 0; w < s; w++) slope += weights[w] * starSlopes[6 * w + c]
      starNext[c] = starNow[c] + slope * span
    }
    flight[TO] = from + (to - from) * PRINCE_TIMES[s]
    flight[SINCE] = span * PRINCE_TIMES[s] * opened
    starRate(starNext, 6 * s, bodies, moves, tuning)
  }
  flight[TO] = to
  layScale(starNext, LAST_SLOPE, bodies)
  starError[0] = 0
  for (let c = 0; c < 6; c++) {
    let error = 0
    for (let s = 0; s < PRINCE_STAGES; s++) error += PRINCE_ERRORS[s] * starSlopes[6 * s + c]
    const share = Math.abs(error * span) / (starScale[c < 3 ? 0 : 1] * STAR_ERROR)
    // (numbers that failed are past any error it may make)
    if (!(share <= starError[0])) starError[0] = share === share ? share : Infinity
  }
}

// Whether the step just tried comes near enough to one of `surfaces` that the star may have met it, or a pass it is in has
// still to take part of it: between its two ends a path comes no nearer than their distances less its own length leave, its
// length here that of its faster end's speed and the body's own way, and half as much again
function mayMeet (orbiters: Orbiters, i: number) {
  if (orbiters.lost[2 * i] > 0 || orbiters.lost[2 * i + 1] > 0) return true
  let fastSq = 0
  for (let at = 0; at <= LAST_SLOPE; at += LAST_SLOPE) {
    fastSq = Math.max(fastSq, starSlopes[at] * starSlopes[at] + starSlopes[at + 1] * starSlopes[at + 1] + starSlopes[at + 2] * starSlopes[at + 2])
  }
  const path = Math.sqrt(fastSq) * Math.abs(flight[SPAN])
  for (let kind = 0; kind < 4; kind++) {
    if (!(surfaces[kind] > 0)) continue
    const o = 3 * (kind & 1)
    let began = 0
    let ended = 0
    let gone = 0
    for (let c = 0; c < 3; c++) {
      const a = starNow[c] - bodyWas[o + c]
      const b = starNext[c] - bodyAt[o + c]
      const moved = bodyAt[o + c] - bodyWas[o + c]
      began += a * a
      ended += b * b
      gone += moved * moved
    }
    // (a moving hole's floor is read in its own frame, where the way along its motion is the longer: boostMove)
    if (Math.sqrt(began) + Math.sqrt(ended) - 1.5 * (path + Math.sqrt(gone)) <= 2 * surfaces[kind]) return true
  }
  return false
}

// The star at the share `share` of the straight piece pieceFrom to pieceEnd of its path, and the share of the frame there,
// into starMetAt, and the bodies where they stand then
function pieceAt (share: number, moves: boolean) {
  for (let c = 0; c < 6; c++) starMetAt[c] = pieceFrom[c] + (pieceEnd[c] - pieceFrom[c]) * share
  const to = flight[TO]
  starMetAt[6] = flight[FROM] + (to - flight[FROM]) * share
  if (!moves) return
  flight[TO] = starMetAt[6]
  placeBodies()
  flight[TO] = to
}

/**
 * What star `i` met over the step just tried (0 nothing, 1 the main body's surface, 2 the second hole's, 3 the main hole's
 * tides, 4 the second's), and there its place, its velocity and the share of the frame, into starMetAt. Its path is the cubic
 * through the step's two ends with their slopes, walked in straight pieces of MAX_STEP at most, each tested against each
 * body's surface and each hole's tides outside it, from where the body stands at each end of the piece. Where the reach of
 * a hole's tides is met the pass is decided (passDecide), and the star comes apart where it crosses r_t, along the same piece
 * too, or where its orbit turns short of it (passTear, passTurned): a star torn whole is gone, one the pass leaves goes on.
 */
function starMet (orbiters: Orbiters, i: number, bodies: number, moves: boolean, way: number, tuning: OrbitTuning) {
  const from = flight[FROM]
  const to = flight[TO]
  const span = flight[SPAN]
  const pieces = Math.max(Math.ceil(Math.abs(span) / MAX_STEP), 1)
  let meeting = 0
  for (let c = 0; c < 6; c++) pieceEnd[c] = starNow[c]
  for (let piece = 1; piece <= pieces && meeting === 0; piece++) {
    const u = piece / pieces
    const v = 1 - u
    for (let c = 0; c < 6; c++) {
      pieceFrom[c] = pieceEnd[c]
      pieceEnd[c] = piece === pieces ? starNext[c]
        : (1 + 2 * u) * v * v * starNow[c] + (3 - 2 * u) * u * u * starNext[c] + span * u * v * (v * starSlopes[c] - u * starSlopes[LAST_SLOPE + c])
    }
    flight[FROM] = from + (to - from) * (piece - 1) / pieces
    flight[TO] = piece === pieces ? to : from + (to - from) * u
    if (moves) placeBodies()
    for (let c = 0; c < 3; c++) {
      moveEnds[c] = pieceFrom[c]
      moveEnds[3 + c] = pieceEnd[c]
    }
    let first = 2
    for (let kind = 0; kind < 4; kind++) {
      if (!(surfaces[kind] > (kind < 2 ? 0 : surfaces[kind - 2]))) continue
      surfaceMet(kind)
      const share = sphereMove[7]
      if (share >= 0 && share < first) {
        first = share
        meeting = kind + 1
      }
    }
    if (meeting >= 3) {
      const k = meeting - 3
      const kind = meeting - 1
      pieceAt(first, moves)
      if (!(orbiters.passing[i] & (1 << k))) {
        passDecide(orbiters, i, k, starMetAt, tuning)
        surfaces[kind] = orbiters.tearAt[2 * i + k]
        meeting = 0
        if (surfaces[kind] > surfaces[k]) {
          if (moves) placeBodies()
          surfaceMet(kind)
          first = sphereMove[7]
          if (first >= 0) meeting = kind + 1
        }
      }
      if (meeting >= 3) {
        pieceAt(first, moves)
        surfaces[kind] = 0
        if (!passTear(orbiters, i, k, starMetAt, way, tuning)) meeting = 0
      }
    }
    if (meeting === 0) {
      if (moves) placeBodies()
      if (orbiters.lost[2 * i] > 0 || orbiters.lost[2 * i + 1] > 0) {
        meeting = passTurned(orbiters, i, bodies, pieceEnd, way, tuning)
        first = 1
      }
      if (moves) for (let o = 3; o < 6; o++) bodyWas[o] = bodyAt[o]
    }
    if (meeting > 0) pieceAt(first, moves)
  }
  flight[FROM] = from
  flight[TO] = to
  return meeting
}

/**
 * Flies star `i` of `orbiters` from starNow through the frame flight[ELAPSED] long, in steps as long as the error each may
 * make allows, tried again shorter while it is past that. Leaves it in starNow, and returns what it met (starMet, where in
 * starMetAt too), -1 where it flew past Escape or its numbers failed. The step it asks for next is kept for the next frame
 * (Orbiters' stepAsked): a frame that ends short of it takes nothing from it.
 */
function flyStar (orbiters: Orbiters, i: number, bodies: number, moves: boolean, tuning: OrbitTuning) {
  const elapsed = flight[ELAPSED]
  const whole = Math.abs(elapsed)
  const way = elapsed < 0 ? -1 : 1
  const escape = flight[ESCAPE]
  const most = flight[STEPS_MOST]
  if (!(whole > 0)) return 0
  flight[TO] = 0
  flight[SINCE] = 0
  starRate(starNow, 0, bodies, moves, tuning)
  starOpens()
  for (let o = 0; o < 3 * bodies; o++) bodyWas[o] = bodyAt[o]
  let asked = orbiters.stepAsked[i]
  if (!(asked > 0)) {
    layScale(starNow, 0, bodies)
    asked = STAR_FIRST * starScale[0] / starScale[1]
  }
  let left = whole
  let meeting = 0
  for (let tries = 0; left > 0 && meeting === 0 && tries < most; tries++) {
    const last = asked >= left
    const span = last ? left : asked
    const opened = flight[PACE]
    flight[FROM] = 1 - left / whole
    flight[TO] = last ? 1 : 1 - (left - span) / whole
    flight[SPAN] = way * span
    tryStep(bodies, moves, tuning)
    const longer = princeNext(starError[0])
    if (starError[0] > 1) {
      asked = span * Math.min(longer, 1)
      flight[PACE] = opened
      continue
    }
    asked = last && longer >= PRINCE_LONGEST ? Math.max(asked, span * longer) : span * longer
    if (mayMeet(orbiters, i)) meeting = starMet(orbiters, i, bodies, moves, way, tuning)
    if (meeting > 0) {
      // (its clock where it met it, for the hole's own law to go on from: ownStar)
      const share = (starMetAt[6] - flight[FROM]) / Math.max(flight[TO] - flight[FROM], 1e-12)
      starClock[0] += (starClock[2] - starClock[0]) * share
      for (let c = 0; c < 6; c++) starNow[c] = starMetAt[c]
      break
    }
    starOpens()
    for (let c = 0; c < 6; c++) {
      starNow[c] = starNext[c]
      starSlopes[c] = starSlopes[LAST_SLOPE + c]
    }
    if (moves) for (let o = 3; o < 6; o++) bodyWas[o] = bodyAt[o]
    left = last ? 0 : left - span
    const rSq = starNow[0] * starNow[0] + starNow[1] * starNow[1] + starNow[2] * starNow[2]
    if (!(rSq <= escape * escape)) meeting = -1
  }
  orbiters.stepAsked[i] = asked
  return meeting
}

/**
 * The pace of a body's own clock against a far camera's round a body that does not spin, d tau / dt = (1 - r_s /
 * r) / E (ownClock in step_laws.ts): `climb` is 1 - r_s / r, above 0, and `alongSq` and `acrossSq` the squares of
 * the body's own speed along the radius and across it, in light's. The stars' (starRate) and a flow's Gravity Pace
 * (layPath in flows.ts); the mirror row ownClock holds it to the step's.
 */
export const ownPace = (climb: number, alongSq: number, acrossSq: number) => climb / Math.sqrt(climb * (1 + acrossSq) + alongSq)

/**
 * Pushes the stars by the change of the flight since they last flew, to `flight` (scene units per 60 Hz
 * frame, toward the camera), with `light` the speed of light in the same unit. The flight is the motion of
 * the camera's and the holes' frame through the matter, so its change is that frame's acceleration: the
 * stars move in it and are not held to it, and feel it at once as every particle of the field does, the same
 * push added as relativity adds speeds (flightKick in base_speed.ts), their speeds being in the speed of light
 * already. The first flight pushes nothing.
 */
export function kickOrbiters (orbiters: Orbiters, flight: number, light: number) {
  const before = orbiters.flight
  orbiters.flight = flight
  if (!(before !== flight) || !Number.isFinite(before) || !(light > 0)) return
  const from = before / light
  const to = flight / light
  const { vx, vy, vz, ownHole, ownKept } = orbiters
  for (let i = 0; i < orbiters.count; i++) {
    vz[i] = flightKick(vx[i], vy[i], vz[i], from, to, 1)
    // (and the speed a star inside a floor keeps in its hole's frame: ownStar)
    if (ownHole[i] >= 0) ownKept[3 * i + 2] = flightKick(ownKept[3 * i], ownKept[3 * i + 1], ownKept[3 * i + 2], from, to, 1)
  }
}

// Forgets the stars and the traces they left
export function clearOrbiters (orbiters: Orbiters) {
  orbiters.count = 0
  orbiters.waiting = 0
  orbiters.rowCount = 0
  orbiters.rowSeconds = 0
  orbiters.dimmed = 0
  orbiters.framedTill = 0
}

/**
 * Advances the stars by `dt` seconds and writes the stretch each is flying into `orbiters.row`. Lengths
 * are CSS pixels; `lightSpeed` is the world's speed of light in CSS pixels a second (world.light in units.ts),
 * which their time is counted by, and `speed` the multiple of it they keep time by, its sign their
 * direction (Orbit Speed: 1 is the real thing); `rows` is the bodies' list (StarBody, createStarBodies), the main
 * hole first, whose spin is at most 0.998 and whose mass is what stands at it as a share of a hole's that size, 1 or
 * a planet's own, while the unit of length stays the hole's Schwarzschild radius; `equator` is the plane
 * new stars are born near (two directions in it, then the one it faces); `trail` is the seconds a trace stays
 * lit; `tuning` is how the orbits are made and held and the field's knobs they move by; `turn` is the camera's
 * turn, row by row, through which a swallowed star is seen round the hole; `farClock` is the share of a far
 * camera's clock a star moves by (0 its own, 1 the far one). In a growing space round a main hole that does not
 * spin, `lift` is its well's (turnaroundLift in units.ts) and `push` is (H r_s / c)^2, the stars kept in its
 * static frame and pushed out by H^2 r. `drawn` is what else pulls them, a star system's bodies. Returns the number of
 * stars.
 */
export function stepOrbiters (
  orbiters: Orbiters,
  requested: number,
  size: number,
  eccentricity: number,
  speed: number,
  dt: number,
  shadowRadius: number,
  rows: readonly StarBody[],
  equator: ArrayLike<number>,
  lightSpeed: number,
  opacity: number,
  trail: number,
  palette: PaletteSampler,
  ringEnergy: RingEnergy | null,
  tuning: OrbitTuning,
  turn: ArrayLike<number>,
  farClock: number,
  lift = 0,
  push = 0,
  drawn: StarDraw | null = null
): number {
  const count = Math.min(Math.max(Math.floor(requested), 0), MAX_ORBITERS)
  orbiters.torn = false
  others = drawn
  othersTuning = tuning
  if (count === 0 || shadowRadius <= 0) {
    clearOrbiters(orbiters)
    orbiters.secondKnown = false
    return 0
  }

  // New settings make every orbit again; a higher count only adds stars
  const remade = size !== orbiters.size || eccentricity !== orbiters.eccentricity || tuning.orbitSizeSpread !== orbiters.sizeSpread ||
    tuning.orbitEccentricitySpread !== orbiters.eccentricitySpread || tuning.orbitInclination !== orbiters.inclination || tuning.orbitClosest !== orbiters.closest ||
    tuning.orbitTiltSky !== orbiters.tiltSky || tuning.orbitNodeSpread !== orbiters.nodeSpread || tuning.orbitRetrograde !== orbiters.retrograde
  orbiters.size = size
  orbiters.eccentricity = eccentricity
  orbiters.sizeSpread = tuning.orbitSizeSpread
  orbiters.eccentricitySpread = tuning.orbitEccentricitySpread
  orbiters.inclination = tuning.orbitInclination
  orbiters.closest = tuning.orbitClosest
  orbiters.tiltSky = tuning.orbitTiltSky
  orbiters.nodeSpread = tuning.orbitNodeSpread
  orbiters.retrograde = tuning.orbitRetrograde
  const inclination = tuning.orbitInclination * DEGREE
  // The main hole's law from its row (layBody), and its spin, its chi and its axis: round a spinning hole the stars
  // move by Kerr's law, in units of the body's own Schwarzschild radius, `mass` of the hole's
  const second = rows[1]
  const mass = rows[0].mass
  const main = bodyLaw[0]
  layBody(0, rows[0], tuning)
  const spin = main[2]
  const spun = spin > 0
  const ax = main[3]
  const ay = main[4]
  const az = main[5]
  // The stars made this frame, from bornFrom on: each with Kerr's w round a spinning main hole (carrySpeed)
  const bornFrom = remade ? 0 : Math.min(orbiters.count, count)
  for (let i = bornFrom; i < count; i++) {
    spawnOrbiter(orbiters, i, size, eccentricity, inclination, equator, palette, spun ? spin : 0, ax, ay, az, mass, tuning)
  }
  orbiters.count = count

  // The stars go on with the stretch they are flying until it is long enough; a change in their number
  // begins a new row of them
  const fresh = orbiters.rowCount !== count || orbiters.rowSeconds >= STRETCH_SECONDS
  orbiters.rowNew = fresh
  orbiters.rowCount = count
  orbiters.rowSeconds = fresh ? dt : orbiters.rowSeconds + dt
  orbiters.dimmed += dt / Math.max(trail, SHORTEST_TRACE)
  const dimmed = orbiters.dimmed

  const { x, y, z, vx, vy, vz, drawnX, drawnY, drawnZ, fromX, fromY, fromZ, drawnLight, fromLight, age, color, row, rowColors } = orbiters
  const radius = shadowRadius / SHADOW_RADII
  const taken = bodyTaken[0]
  const elapsed = dt * speed * lightSpeed / radius
  const { orbitEscape: escape, orbitFadeIn: fadeIn, ringStarFlare: flare, ringStarSpread: flareSpread } = tuning
  // Where the main hole's tides tear a star, by the mass it has so far (tidalRadius): only outside the surface
  // it takes a star at, inside which it swallows the star whole
  const tidal = tidalRadius(tuning.orbitTidal, tuning.starRadius, tuning.starMass, mass)
  const flareSide = flare * tuning.ringStarSides
  // The way the stars' time runs, which a torn star's debris moves along
  const way = speed < 0 ? -1 : 1

  // The bodies: the main one at the stars' origin, and the second hole where it stands, none once the main one
  // has all its mass or while the two stand in one place
  const apartSq = second.x * second.x + second.y * second.y + second.z * second.z
  const paired = second.mass > 0 && apartSq > 0
  const bodies = paired ? 2 : 1
  flight[FAR_CLOCK] = farClock
  flight[ELAPSED] = elapsed
  bodyLift[0] = spun ? 0 : lift
  flight[GROWTH_PUSH] = spun || !(lift > 0) ? 0 : push
  // The second hole moves through the frame from where it stood at the last one (placeBodies), at the speed that takes it
  // there in the stars' time, which its own laws read the star's speed beside: unless it was not there, or
  // would have had to outrun light (a cut, or the pair kept by a clock of its own), and then it stands where
  // it stands now through the frame
  if (paired) layBody(1, second, tuning)
  const secondSpin = bodyLaw[1][2]
  const secondSpun = paired && secondSpin > 0
  // Whether it moves through the frame: the bodies are placed anew for each slope of a step only then
  let secondMoves = false
  if (paired) {
    const was = orbiters.secondWas
    const moveX = second.x - was[0]
    const moveY = second.y - was[1]
    const moveZ = second.z - was[2]
    const moved = Math.sqrt(moveX * moveX + moveY * moveY + moveZ * moveZ)
    const moving = orbiters.secondKnown && moved < Math.abs(elapsed)
    secondMoves = moving
    bodyFrom[3] = moving ? was[0] : second.x
    bodyFrom[4] = moving ? was[1] : second.y
    bodyFrom[5] = moving ? was[2] : second.z
    bodyMove[3] = moving ? moveX : 0
    bodyMove[4] = moving ? moveY : 0
    bodyMove[5] = moving ? moveZ : 0
    // How the line from the main hole to the second turned over the frame (pairTurned of pair_metric.ts): its axis
    // and the angle from where it stood to where it stands, over the frame's time
    const normalX = was[1] * second.z - was[2] * second.y
    const normalY = was[2] * second.x - was[0] * second.z
    const normalZ = was[0] * second.y - was[1] * second.x
    const sine = Math.sqrt(normalX * normalX + normalY * normalY + normalZ * normalZ)
    const turns = moving && sine > 0
    pairTurn[0] = turns ? normalX / sine : 0
    pairTurn[1] = turns ? normalY / sine : 0
    pairTurn[2] = turns ? normalZ / sine : 0
    pairTurn[TURN_RATE] = turns ? Math.atan2(sine, was[0] * second.x + was[1] * second.y + was[2] * second.z) / elapsed : 0
    pairTurn[TURN_CLOSING] = turns ? 0.5 * Math.log1p((moveX * (moveX - 2 * second.x) + moveY * (moveY - 2 * second.y) + moveZ * (moveZ - 2 * second.z)) / apartSq) / elapsed : 0
    const total = Math.max(mass + second.mass, 1e-12)
    pairTurn[FIRST_SHARE] = Math.max(mass, 0) / total
    pairTurn[SECOND_SHARE] = second.mass / total
    was[0] = second.x
    was[1] = second.y
    was[2] = second.z
  } else {
    pairTurn.fill(0)
  }
  orbiters.secondKnown = paired
  bodySpeed.fill(0)
  for (let o = 0; o < 3 * bodies; o++) bodyAt[o] = bodyFrom[o]
  flight[TO] = 0
  if (secondMoves) placeBodies()
  leaveDebris(orbiters, bodies, way)
  // The stars ride the main hole, whose own motion is the pair's: it turns about their centre of mass at the rate
  // the line between them turned over the frame, so the frame's acceleration is the second's share of the mass
  // times rate^2 times the line across the turn's axis, toward the second, whatever turns the pair (Kepler's rate
  // or a clock of its own), with what a gap that closes adds along the way round and the line (pairHoleAt), and none while
  // the pair stands still. A star feels it the other way
  flight[FRAME_FALL] = pairTurn[SECOND_SHARE] * pairTurn[TURN_RATE] * pairTurn[TURN_RATE]
  flight[FRAME_ROUND] = 0.5 * pairTurn[SECOND_SHARE] * pairTurn[TURN_CLOSING] * pairTurn[TURN_RATE]
  flight[FRAME_LINE] = 3 * pairTurn[SECOND_SHARE] * pairTurn[TURN_CLOSING] * pairTurn[TURN_CLOSING]
  // Where both holes pull at nature's knobs, and where one spins Frame Drag is 1 and Drag Falloff 0, the stars move
  // on the pair's own metric, the field's there (E18, E26), in the main hole's frame (layPair): sizes 2 G M / c^2 by
  // their pull, their masses here, each one's spin chi along its axis, and floors the surfaces that take a star,
  // no nearer than PAIR_FLOOR of the horizon (units.ts), nearer than which the metric is held as it stands there.
  // There each hole's own Kerr law (its constants, its turn and its s) stands aside
  const spinning = spun || secondSpun
  const onPair = paired && mass > 0 && tuning.gravity === 1 && tuning.gravityFalloff === 2 && tuning.gravityRelativity === 1 &&
    (!spinning || (tuning.frameDrag === 1 && tuning.frameDragFalloff === 0))
  const split = spinning && !onPair
  flight[OWN_MOST] = Math.ceil(OWN_PIECES * Math.max(dt * REFERENCE_FPS, 1))
  flight[STEPS_MOST] = Math.ceil(STAR_STEPS * Math.max(dt * REFERENCE_FPS, 1))
  flight[ESCAPE] = escape
  flight[ON_PAIR] = onPair ? 1 : 0
  if (onPair) {
    const secondLaw = bodyLaw[1]
    pairField[PAIR_SIZES] = mass
    pairField[PAIR_SIZES + 1] = second.mass
    layHorizon(0)
    layHorizon(1)
    pairField[PAIR_FLOORS] = Math.max(bodyTaken[0], PAIR_FLOOR * bodyHorizon[1] * mass)
    pairField[PAIR_FLOORS + 1] = Math.max(bodyTaken[1], PAIR_FLOOR * bodyHorizon[3] * second.mass)
    pairField[PAIR_LIGHT] = 1
    bodyRoom[0] = leastRoom(main[2])
    bodyRoom[1] = leastRoom(secondLaw[2])
    for (let c = 0; c < 3; c++) {
      pairField[PAIR_SPIN + c] = main[2] * main[3 + c]
      pairField[PAIR_SPIN + 3 + c] = secondLaw[2] * secondLaw[3 + c]
    }
  }
  // A star's velocity is kept as the law that moves it reads it (carrySpeed): its own on the pair's metric and
  // where nothing spins, Kerr's w where each spinning hole's own law moves it, as a star is born round a spinning
  // main hole. A star the frame before kept the other way, or born so this frame, is carried to this one
  const ownSpeeds = !split
  if (spinning) {
    for (let i = 0; i < count; i++) {
      const was = i < bornFrom ? orbiters.ownSpeeds : !spun
      if (was !== ownSpeeds) carryStar(orbiters, i, bodies, tuning, ownSpeeds)
    }
  }
  orbiters.ownSpeeds = ownSpeeds
  const secondRadius = second.radius
  // The surfaces a move meets: each body's, and where each hole's tides tear a star, the second's by its own mass,
  // outside its own surface. On the pair's metric a hole's surface is its floor, read in its own frame: a star that
  // meets it goes on inside it by that hole's own law (ownStar, E66), which the hole takes it by at its capture
  // radius; a floor that is the capture radius itself takes it there
  surfaces[0] = onPair ? pairField[PAIR_FLOORS] : taken
  surfaces[1] = paired ? (onPair ? pairField[PAIR_FLOORS + 1] : bodyTaken[1]) : 0
  floorOwn[0] = onPair && pairField[PAIR_FLOORS] > bodyTaken[0] ? 1 : 0
  floorOwn[1] = onPair && pairField[PAIR_FLOORS + 1] > bodyTaken[1] ? 1 : 0
  if (onPair) {
    layPair()
    for (let k = 0; k < BODIES; k++) {
      for (let c = 0; c < 3; c++) ownLab[c] = pairField[PAIR_SPEEDS + 3 * k + c]
      pairBoostBy(ownLab, 1, ownBoost)
      for (let c = 0; c < 4; c++) floorBoosts[4 * k + c] = ownBoost[c]
    }
  }
  const tidalSecond = paired ? tidalRadius(tuning.orbitTidal, tuning.starRadius, tuning.starMass, second.mass) : 0
  // Round a pair on its metric that moves or spins a star's light reads its 4-velocity in the holes' own frames, as the
  // field's bodies' does (F47, pairSeen): the step's `lit`. Off the metric no frame of the hole's own is the law, and
  // round a still pair that does not spin those frames are the coordinates
  const seenLit = onPair && (spinning || pairTurn[TURN_RATE] !== 0)
  if (seenLit) {
    seenShadows[0] = SHADOW_RADII * mass
    seenShadows[1] = SHADOW_RADII * secondRadius
    seenLifts[0] = bodyLift[0]
    seenLifts[1] = 0
    for (let k = 0; k < BODIES; k++) {
      seenSpins[k] = bodyLaw[k][2]
      for (let c = 0; c < 3; c++) seenAxes[k][c] = way * bodyLaw[k][3 + c]
    }
  }
  // The pair a star's light climbs out of (pairLapse, F34), where it stands as the frame ends: the line from the main
  // hole to the second, their r_s as their wells take them, and each one's acceleration at its share of the circle's
  // turning at the frame's rate, -rate^2 times its line across the turn's axis from their centre (layPair's, on the
  // metric or off it, as the step's pairAt lays it for the field's climb); none while the pair stands still. Where the
  // stars' time runs backwards the rate turns round and its square stays
  const climbGap = paired ? Math.sqrt(apartSq) : 0
  if (paired) {
    const rateSq = pairTurn[TURN_RATE] * pairTurn[TURN_RATE]
    const along = pairTurn[0] * second.x + pairTurn[1] * second.y + pairTurn[2] * second.z
    const slowing = 0.5 * pairTurn[TURN_CLOSING] * pairTurn[TURN_RATE]
    for (let c = 0; c < 3; c++) {
      const toSecond = c === 0 ? second.x : c === 1 ? second.y : second.z
      const across = toSecond - pairTurn[c] * along
      const round = c === 0 ? pairTurn[1] * second.z - pairTurn[2] * second.y : c === 1 ? pairTurn[2] * second.x - pairTurn[0] * second.z :
        pairTurn[0] * second.y - pairTurn[1] * second.x
      const fall = rateSq * across + slowing * round + 3 * pairTurn[TURN_CLOSING] * pairTurn[TURN_CLOSING] * toSecond
      climbLine[c] = toSecond / climbGap
      climbFalls[c] = pairTurn[SECOND_SHARE] * fall
      climbFalls[3 + c] = -pairTurn[FIRST_SHARE] * fall
    }
    climbSizes[0] = mass
    climbSizes[1] = secondRadius
  }

  for (let i = 0; i < count; i++) {
    // Each hole's tides reach the star where its r_t lies, R (M_hole / M_star)^(1/3) of what a pass has left of
    // it, while no pass round that hole is being decided
    const share = orbiters.starShare[i]
    const own = share < 1 ? orbiters.starReach[i] / Math.cbrt(share) : 1
    const passing = orbiters.passing[i]
    starTides[0] = tidal * own
    starTides[1] = tidalSecond * own
    surfaces[2] = passing & 1 ? orbiters.tearAt[2 * i] : LOSS_REACH * starTides[0]
    surfaces[3] = passing & 2 ? orbiters.tearAt[2 * i + 1] : LOSS_REACH * starTides[1]
    // The star as the frame leaves it: its place from the main hole and its velocity
    let px = x[i]
    let py = y[i]
    let pz = z[i]
    let ux = vx[i]
    let uy = vy[i]
    let uz = vz[i]
    // What it met (0 nothing, 1 the main body's surface, 2 the second hole's, 3 the main hole's tides, 4 the second
    // hole's)
    let meeting = 0
    let escaped = false
    // A star inside a floor of the pair's metric as the frame starts goes on there by that hole's own law (ownStar),
    // from the 4-velocity in its frame the frame before left where it ended inside that floor; one that comes to a
    // floor within the frame, from where and when it met it (`hand`, the hole, and the share of the frame)
    const keptIn = orbiters.ownHole[i]
    orbiters.ownHole[i] = -1
    // and its clock on the root its path carried from the frame before (E49)
    starClock[0] = onPair ? orbiters.clockKept[i] : 0
    starClock[1] = 0
    let hand = -1
    let handShare = 0
    if (onPair) {
      tried[0] = px
      tried[1] = py
      tried[2] = pz
      hand = floorHeld()
    }
    if (hand < 0) {
      starNow[0] = px
      starNow[1] = py
      starNow[2] = pz
      starNow[3] = ux
      starNow[4] = uy
      starNow[5] = uz
      const met = flyStar(orbiters, i, bodies, secondMoves, tuning)
      escaped = met < 0
      meeting = Math.max(met, 0)
      // (a hole's floor met: inside it the hole's own law goes on from there)
      if (meeting > 0 && meeting <= 2 && floorOwn[meeting - 1] > 0) {
        hand = meeting - 1
        handShare = starMetAt[6]
      }
      px = starNow[0]
      py = starNow[1]
      pz = starNow[2]
      ux = starNow[3]
      uy = starNow[4]
      uz = starNow[5]
    }
    orbiters.clockKept[i] = onPair ? starClock[0] : 0
    // Inside a hole's floor of the pair's metric the hole's own law moves it on to the frame's end, or till the hole
    // takes it (ownStar, E66)
    if (hand >= 0 && !escaped) {
      ownIn[0] = px
      ownIn[1] = py
      ownIn[2] = pz
      ownIn[3] = ux
      ownIn[4] = uy
      ownIn[5] = uz
      ownIn[6] = handShare
      const met = ownStar(orbiters, i, hand, handShare === 0 && keptIn === hand, tuning)
      escaped = met < 0
      meeting = Math.max(met, 0)
      px = ownOut[0]
      py = ownOut[1]
      pz = ownOut[2]
      ux = ownOut[3]
      uy = ownOut[4]
      uz = ownOut[5]
    }
    // What is read from here on is read where the frame ends
    if (secondMoves) {
      flight[TO] = 1
      placeBodies()
    }
    // (one within a body of a star system is that body's)
    if (others !== null && meeting === 0 && !escaped) {
      othersAt[0] = px
      othersAt[1] = py
      othersAt[2] = pz
      escaped = others.takes(othersAt)
    }
    // A star a hole's tides tore whole is gone (passFate), and a new star takes its place
    if (meeting > 0 || escaped) {
      // What crosses the main hole's radius of no return lights the photon ring where the camera sees it go
      // in, round the hole as the ring is drawn
      if (ringEnergy && meeting === 1) {
        const seenX = turn[0] * px + turn[1] * py + turn[2] * pz
        const seenY = turn[3] * px + turn[4] * py + turn[5] * pz
        depositRingEnergy(ringEnergy, seenX, seenY, flare)
        depositRingEnergy(ringEnergy, seenX - seenY * flareSpread, seenY + seenX * flareSpread, flareSide)
        depositRingEnergy(ringEnergy, seenX + seenY * flareSpread, seenY - seenX * flareSpread, flareSide)
      }
      spawnOrbiter(orbiters, i, size, eccentricity, inclination, equator, palette, spun ? spin : 0, ax, ay, az, mass, tuning)
      if (spun && ownSpeeds) carryStar(orbiters, i, bodies, tuning, true)
      px = x[i]
      py = y[i]
      pz = z[i]
    } else {
      x[i] = px
      y[i] = py
      z[i] = pz
      vx[i] = ux
      vy[i] = uy
      vz[i] = uz
      age[i] += dt
    }
    const climb = Math.sqrt(px * px + py * py + pz * pz)
    const secondX = px - second.x
    const secondY = py - second.y
    const secondZ = pz - second.z
    const secondClimb = paired ? Math.sqrt(secondX * secondX + secondY * secondY + secondZ * secondZ) : 0
    // A pass is over once the star is outside the reach of the tides on what it left of itself again, or has
    // turned in again from its orbit's farthest: one pericentre a pass, so a star whose orbit stays within that
    // reach, as what a pass left may swell to, has its next pass decided anew
    const passed = orbiters.passing[i]
    if (passed > 0) {
      const left = LOSS_REACH * (orbiters.starShare[i] < 1 ? orbiters.starReach[i] / Math.cbrt(orbiters.starShare[i]) : 1)
      if (passed & 1) {
        const out = (px * (ux - bodySpeed[0]) + py * (uy - bodySpeed[1]) + pz * (uz - bodySpeed[2])) * way
        if (climb > tidal * left || (passed & OUTBOUND && out < 0)) endPass(orbiters, i, 0)
        else if (out > 0) orbiters.passing[i] |= OUTBOUND
      }
      if (passed & 2) {
        const out = (secondX * (ux - bodySpeed[3]) + secondY * (uy - bodySpeed[4]) + secondZ * (uz - bodySpeed[5])) * way
        if (!(paired && secondClimb <= tidalSecond * left) || (passed & OUTBOUND << 1 && out < 0)) endPass(orbiters, i, 1)
        else if (out > 0) orbiters.passing[i] |= OUTBOUND << 1
      }
    }

    // A new stretch begins where the star was drawn last; a star that has just appeared begins at itself
    const drawn = drawnX[i] === drawnX[i]
    if (fresh || !drawn) {
      fromX[i] = drawn ? drawnX[i] : px
      fromY[i] = drawn ? drawnY[i] : py
      fromZ[i] = drawn ? drawnZ[i] : pz
    }
    drawnX[i] = px
    drawnY[i] = py
    drawnZ[i] = pz
    const o = i * STRETCH_FLOATS
    row[o] = fromX[i]
    row[o + 1] = fromY[i]
    row[o + 2] = fromZ[i]
    row[o + 3] = dimmed
    row[o + 4] = px
    row[o + 5] = py
    row[o + 6] = pz
    row[o + 7] = opacity * (age[i] < fadeIn ? age[i] / fadeIn : 1)
    rowColors[o + 8] = color[i]
    // The light it leaves with, which the orbit program shifts (docs/scene/light.md, "One shift of light"): the
    // climb out of each hole's well, 1 - rs / r, in a growing space the hole's well (holeWell), and round a
    // spinning hole the square of the rate of a clock that does not turn against space there (kerrLapse), which
    // its angle from the axis changes too; and its motion as the picture shows it (backwards where the stars'
    // time runs so), as the observer at rest beside each hole that does not spin counts it (heldStill) and the one
    // who turns with space beside each that does (kerrSeen, F40), whose own speed against the far camera's frame
    // shifts its light by the way it leaves (framed in the orbit program). Where the stars' time runs backwards the
    // picture is of the time reversed, round holes moving and turning the other way, so that observer's speed turns
    // round with the motion. Round a pair the climb is out of the pair's metric, as the step's (pairLapse, F34): the
    // two wells' product with the terms the two share, below.
    // Round a pair on its metric that moves or spins (seenLit) its distance from each hole is the one in that hole's
    // own frame, and its motion its 4-velocity (c T, U) in the pair's coordinates where the frame ends read in each
    // hole's own frame (pairSeen of pair_metric.ts, F47, the field's bodies' law: SPACE_OWN_END_GLSL and pairSeen of
    // step_light.ts): outside a floor U = u + F T, u its own speed in the stars' frame and F that frame's velocity, the
    // main hole's, T the pair's metric's there (pairMotion); inside one from the u' and dt' / dtau it keeps in the
    // hole's frame (ownStar's ownKept and ownTime), U = labSpeedOf and T = gamma (dt' / dtau + beta . u' / c). pairSeen
    // takes the two frames by the fourth power of each well's depth and reads the observer's turn round a spinning
    // moving hole along the way the light leaves in the camera's frame: the simplification over pairSeen of
    // step_light.ts, its three facts dated there, the stars' as the field's. Elsewhere the main hole's motion about the
    // pair's centre is added to the star's (Galileo's sum, as the step adds a hole's off the metric), counted beside
    // each hole in the step's order: the main hole, then the second
    let mainX = px
    let mainY = py
    let mainZ = pz
    let fromSecondX = secondX
    let fromSecondY = secondY
    let fromSecondZ = secondZ
    let time = 1
    if (seenLit) {
      layPair()
      for (let k = 0; k < BODIES; k++) {
        const boost = seenBoosts[k]
        for (let c = 0; c < 3; c++) ownLab[c] = pairField[PAIR_SPEEDS + 3 * k + c]
        pairBoostBy(ownLab, 1, boost)
        ownLab[0] = px - bodyAt[3 * k]
        ownLab[1] = py - bodyAt[3 * k + 1]
        ownLab[2] = pz - bodyAt[3 * k + 2]
        ownPlace(ownLab, boost, seenFroms[k])
      }
      const inFloor = orbiters.ownHole[i]
      if (inFloor >= 0) {
        const boost = seenBoosts[inFloor]
        const own = orbiters.ownTime[i]
        for (let c = 0; c < 3; c++) seenKept[c] = orbiters.ownKept[3 * i + c]
        labSpeedOf(seenKept, own, boost, 1, seenU)
        time = boost[3] * (own + boost[0] * seenKept[0] + boost[1] * seenKept[1] + boost[2] * seenKept[2])
      } else {
        pairBody[0] = px
        pairBody[1] = py
        pairBody[2] = pz
        pairBody[3] = vx[i]
        pairBody[4] = vy[i]
        pairBody[5] = vz[i]
        // (its clock on the root its path is on: E49)
        pairMotion(pairField, pairBody, pairOut, orbiters.clockKept[i])
        time = 1 / Math.max(pairOut[3], 1e-9)
        for (let c = 0; c < 3; c++) seenU[c] = pairBody[3 + c] + pairField[PAIR_FRAME_SPEED + c] * time
      }
      mainX = seenFroms[0][0]
      mainY = seenFroms[0][1]
      mainZ = seenFroms[0][2]
      fromSecondX = seenFroms[1][0]
      fromSecondY = seenFroms[1][1]
      fromSecondZ = seenFroms[1][2]
    }
    const mainAway = Math.sqrt(mainX * mainX + mainY * mainY + mainZ * mainZ)
    const secondAway = paired ? Math.sqrt(fromSecondX * fromSecondX + fromSecondY * fromSecondY + fromSecondZ * fromSecondZ) : 0
    const mainWell = spun
      ? kerrLapse(mainAway / mass, (mainX * ax + mainY * ay + mainZ * az) / mainAway, spin)
      : bodyLift[0] > 0 ? holeWell(mainAway / mass, bodyLift[0]) : Math.max(1 - mass / mainAway, 0)
    const secondWell = !paired
      ? 1
      : secondSpun
        ? kerrLapse(secondAway / secondRadius, (fromSecondX * bodyLaw[1][3] + fromSecondY * bodyLaw[1][4] + fromSecondZ * bodyLaw[1][5]) / secondAway, secondSpin)
        : Math.max(1 - secondRadius / secondAway, 0)
    shownFrame[0] = 0
    shownFrame[1] = 0
    shownFrame[2] = 0
    if (seenLit) {
      // The picture's: the time reversed where the stars' runs backwards, U and the holes' velocities turned round, T
      // kept (the axes were turned as the frame started)
      for (let c = 0; c < 3; c++) {
        seenU[c] *= way
        seenBoosts[0][c] *= way
        seenBoosts[1][c] *= way
      }
      pairSeen(seenU, time, seenFroms, seenBoosts, seenShadows, seenLifts, seenSpins, seenAxes, 1, seenU, shownMotion, shownFrame)
    } else {
      // The second hole's motion beside the main one as the picture shows it, and the main hole's own, its share
      const shownX = way * bodySpeed[3]
      const shownY = way * bodySpeed[4]
      const shownZ = way * bodySpeed[5]
      const mainShare = pairTurn[SECOND_SHARE]
      shownMotion[0] = way * vx[i] - mainShare * shownX
      shownMotion[1] = way * vy[i] - mainShare * shownY
      shownMotion[2] = way * vz[i] - mainShare * shownZ
      if (!spun) heldStill(shownMotion, px, py, pz, mainWell, -mainShare * shownX, -mainShare * shownY, -mainShare * shownZ)
      else kerrSeen(shownMotion, px, py, pz, mass, way * ax, way * ay, way * az, spin, -mainShare * shownX, -mainShare * shownY, -mainShare * shownZ, shownFrame)
      if (paired) {
        const secondShare = 1 - mainShare
        if (!secondSpun) heldStill(shownMotion, secondX, secondY, secondZ, secondWell, secondShare * shownX, secondShare * shownY, secondShare * shownZ)
        else {
          kerrSeen(shownMotion, secondX, secondY, secondZ, secondRadius, way * bodyLaw[1][3], way * bodyLaw[1][4], way * bodyLaw[1][5], secondSpin,
            secondShare * shownX, secondShare * shownY, secondShare * shownZ, shownFrame)
        }
      }
    }
    if (spun || secondSpun) orbiters.framedTill = dimmed + 1
    const lit = LIGHT_NUMBERS * i
    // Round a pair the climb is out of the pair's metric, as the field's (pairLapse, F34): the wells' product with the
    // terms the two share and the holes' accelerations', -(r_s / 2)(n . w) / c^2 of each, n by its place in that hole's
    // frame as its wells take it
    let lapse = mainWell * secondWell
    if (paired) {
      climbFroms[0][0] = mainX
      climbFroms[0][1] = mainY
      climbFroms[0][2] = mainZ
      climbFroms[1][0] = fromSecondX
      climbFroms[1][1] = fromSecondY
      climbFroms[1][2] = fromSecondZ
      const carried = -0.5 * (mass * (mainX * climbFalls[0] + mainY * climbFalls[1] + mainZ * climbFalls[2]) / Math.max(mainAway, 0.000001) +
        secondRadius * (fromSecondX * climbFalls[3] + fromSecondY * climbFalls[4] + fromSecondZ * climbFalls[5]) / Math.max(secondAway, 0.000001))
      lapse = pairLapse(lapse, carried, climbFroms[0], climbFroms[1], climbLine, climbGap, climbSizes)
    }
    // A star system's bodies send the holes round, beside whose centre all of this was counted, and have wells of their own
    if (others !== null) {
      othersAt[0] = px
      othersAt[1] = py
      othersAt[2] = pz
      lapse *= others.seen(othersAt, shownMotion)
    }
    const climbed = 0.5 * Math.log2(lapse)
    if (fresh || !drawn) {
      for (let k = 0; k < LIGHT_NUMBERS; k++) {
        fromLight[lit + k] = drawn ? drawnLight[lit + k] : k < 3 ? shownMotion[k] : k === 3 ? climbed : shownFrame[k - 4]
      }
    }
    drawnLight[lit] = shownMotion[0]
    drawnLight[lit + 1] = shownMotion[1]
    drawnLight[lit + 2] = shownMotion[2]
    drawnLight[lit + 3] = climbed
    drawnLight[lit + 4] = shownFrame[0]
    drawnLight[lit + 5] = shownFrame[1]
    drawnLight[lit + 6] = shownFrame[2]
    rowColors[o + STRETCH_LIGHT] = halves(fromLight[lit], fromLight[lit + 1])
    rowColors[o + STRETCH_LIGHT + 1] = halves(fromLight[lit + 2], fromLight[lit + 3])
    rowColors[o + STRETCH_LIGHT + 2] = halves(drawnLight[lit], drawnLight[lit + 1])
    rowColors[o + STRETCH_LIGHT + 3] = halves(drawnLight[lit + 2], drawnLight[lit + 3])
    rowColors[o + STRETCH_FRAME] = halves(fromLight[lit + 4], fromLight[lit + 5])
    rowColors[o + STRETCH_FRAME + 1] = halves(fromLight[lit + 6], drawnLight[lit + 4])
    rowColors[o + STRETCH_FRAME + 2] = halves(drawnLight[lit + 5], drawnLight[lit + 6])
  }

  return count
}

// What a frame of the stars hands the renderer (FrameInput of particle_renderer.ts holds it)
export interface StarsLaid {
  orbitCount: number
  orbitRowNew: boolean
  orbitDimmed: number
  orbitFramed: boolean
  // Each hole's spin as the stars move round it, the main one's and from 4 the second's (starKerr of line_shaders.ts)
  orbitSpin: Float32Array
  orbitX: number
  orbitY: number
  orbitUnit: number
}

// What the scene keeps of the stars from one frame to the next (its `own`)
export interface StarsOwn {
  starIndexMade: number
  tearings: number
}

/**
 * Steps a frame of the orbiting stars and a torn star's debris, a stage of advance (scene.ts) calls it on a frame
 * that moves the scene: their tuning and the second hole as the stars' unit takes them, the stars themselves
 * (stepOrbiters), a star torn this frame handed to the step (`settings`) and what the renderer draws them by.
 * Lengths of the scene are CSS pixels, `dt` seconds, `speed` the flight as kickOrbiters takes it.
 */
export function stepTheStars (
  frame: StarsLaid, own: StarsOwn, orbiters: Orbiters, orbitTuning: OrbitTuning, starIndexTable: Float64Array, starBodies: StarBody[],
  pair: StarsPair, settings: StepSettings, state: SimulationSettings, world: StarsWorld, palette: PaletteSampler,
  equator: ArrayLike<number>, seenTurn: ArrayLike<number>, dt: number, speed: number,
  mainSceneX: number, mainSceneY: number, mainSceneZ: number, companionSceneX: number, companionSceneY: number, companionSceneZ: number,
  shadowRadius: number, mainTaken: number, secondTaken: number, holeGrowth: number, massShare: number, lighter: number, starPush: number,
  holeX: number, holeY: number, drawn: StarDraw | null
) {
  // The orbiting stars circle the hole at its full size and light up as it forms. The renderer keeps
  // the stretches they fly and draws the traces from them, around the hole as it is this frame
  // A star is torn where its size and mass say (tidal_debris.ts): Tidal Radius times its r_t round each hole,
  // the star's radius and mass a power of ten of the main hole's Schwarzschild radius and mass, carried
  // into the stars' unit, the hole as it has grown; Debris Spread times nature's spread of its debris's
  // energy. Its table of mass is solved anew when Star Index changes
  orbitTuning.starRadius = Math.pow(10, state.orbitStarRadius) / pair.growth
  orbitTuning.starMass = Math.pow(10, state.orbitStarMass) / pair.growth
  orbitTuning.starTable = starIndexTable
  if (state.orbitStarIndex !== own.starIndexMade && state.orbitTidal > 0 && state.orbitCount > 0) {
    own.starIndexMade = state.orbitStarIndex
    starTable(state.orbitStarIndex, starIndexTable)
  }
  // They move by Kerr's law round the spin the field feels, about its axis as it stands in the scene (x
  // right, y down, z away), and are born near the equator. They are taken at the surface of no return
  // the field is taken at (noReturn in units.ts), pulled by the mass of what stands there (a planet's
  // own; round a lone hole in a growing space the comoving camera's lighter hole the step pulls with, F41, so
  // their well, lift and push are that hole's), as much of it as has formed, as the field is, and move by Far
  // Clock of a far camera's clock. The
  // second hole pulls them by the same law from where it stands off the main one, round its own spin, in
  // their unit, the Schwarzschild radius of the main hole as it has grown, at its full size as they are;
  // its mass, and with it its Schwarzschild radius, is what the main one has not taken of it yet (`pair.left`),
  // so the two weigh together what the pair weighs less what its waves have carried away, all the way into one
  // (leaveMass). It takes them at its own surface of no return, which no planet in the main hole's stead moves.
  // Each is a row of the bodies' list (StarBody), the main one at the stars' origin
  const starUnit = SHADOW_RADII / pair.growth
  const first = starBodies[0]
  first.mass = massShare * lighter * holeGrowth
  first.x = 0
  first.y = 0
  first.z = 0
  first.radius = first.mass
  first.taken = mainTaken * holeGrowth
  first.spinX = settings.spinRight
  first.spinY = -settings.spinUp
  first.spinZ = -settings.spinToward
  const second = starBodies[1]
  second.mass = pair.left / pair.growth
  second.x = (companionSceneX - mainSceneX) * starUnit
  second.y = (companionSceneY - mainSceneY) * starUnit
  second.z = (companionSceneZ - mainSceneZ) * starUnit
  second.radius = second.mass
  second.taken = secondTaken * second.radius
  second.spinX = settings.companionSpinRight
  second.spinY = -settings.companionSpinUp
  second.spinZ = -settings.companionSpinToward
  // A change of the flight pushes them as it pushes the field, in the world's speed of light, scene units
  // per 60 Hz frame at the hole's depth; they keep time by it, Orbit Speed times
  kickOrbiters(orbiters, speed, settings.light * settings.holeDepth / settings.focal)
  frame.orbitCount = stepOrbiters(
    orbiters, state.orbitCount, state.orbitSize, state.orbitEccentricity, state.orbitSpeed, dt,
    shadowRadius, starBodies, equator, world.light,
    holeGrowth * state.orbitBrightness, state.orbitTrail, palette, settings.ringEnergy, orbitTuning, seenTurn,
    state.gravityFarClock, settings.holeLift, starPush, drawn
  )
  // A star torn this frame, or one that waited for it (leaveDebris), whole or in part: Debris Share of the field times the share of the star the pass
  // took becomes its debris, from its outer layers, on its orbit (field_step.ts), placed by its own table of
  // mass, sent to the step when it is not the last sent: Star Index's, or what an earlier pass left of it
  if (orbiters.torn && state.orbitTidalShare > 0) {
    const torn = orbiters.tornAt
    let sameTable = true
    for (let j = 0; j < STAR_TABLE; j++) sameTable = sameTable && settings.starTable[j] === Math.fround(orbiters.tornTable[j])
    if (!sameTable) {
      settings.starTable.set(orbiters.tornTable)
      settings.starTableMade++
    }
    settings.burst = state.orbitTidalShare * torn[12]
    settings.burstLost = torn[12]
    settings.burstX = torn[0]
    settings.burstY = torn[1]
    settings.burstZ = torn[2]
    settings.burstVX = torn[3]
    settings.burstVY = torn[4]
    settings.burstVZ = torn[5]
    settings.burstRadius = torn[13]
    settings.burstIndex = torn[14]
    settings.burstBodyVX = torn[6]
    settings.burstBodyVY = torn[7]
    settings.burstBodyVZ = torn[8]
    settings.burstKickX = torn[9]
    settings.burstKickY = torn[10]
    settings.burstKickZ = torn[11]
    settings.burstSeed = ++own.tearings % 65536
    settings.gasMatter = 1
  }
  frame.orbitRowNew = orbiters.rowNew
  frame.orbitDimmed = orbiters.dimmed
  frame.orbitFramed = orbiters.dimmed <= orbiters.framedTill
  // The main hole's spin as the stars move round it (stepOrbiters' own: with gravity on and a mass to pull them),
  // its axis turned round where their time runs backwards, as their motion's is: Kerr's ray of each image takes it
  // (starKerr of line_shaders.ts, F40)
  const starSpin = massShare * holeGrowth > 0 && orbitTuning.gravity > 0
    ? Math.sqrt(settings.spinRight * settings.spinRight + settings.spinUp * settings.spinUp + settings.spinToward * settings.spinToward)
    : 0
  const starAxis = starSpin > 0 ? (state.orbitSpeed * dt < 0 ? -1 : 1) / starSpin : 0
  frame.orbitSpin[0] = settings.spinRight * starAxis
  frame.orbitSpin[1] = -settings.spinUp * starAxis
  frame.orbitSpin[2] = -settings.spinToward * starAxis
  frame.orbitSpin[3] = starSpin
  // The second hole's the same way, as the stars move round it (layBody's: a mass to pull them, gravity on, and none
  // while the two stand in one place)
  const secondChi = second.mass > 0 && orbitTuning.gravity > 0 && (second.x !== 0 || second.y !== 0 || second.z !== 0)
    ? Math.sqrt(second.spinX * second.spinX + second.spinY * second.spinY + second.spinZ * second.spinZ)
    : 0
  const secondAxis = secondChi > 0 ? (state.orbitSpeed * dt < 0 ? -1 : 1) / secondChi : 0
  frame.orbitSpin[4] = second.spinX * secondAxis
  frame.orbitSpin[5] = second.spinY * secondAxis
  frame.orbitSpin[6] = second.spinZ * secondAxis
  frame.orbitSpin[7] = secondChi
  frame.orbitX = holeX
  frame.orbitY = holeY
  frame.orbitUnit = shadowRadius / SHADOW_RADII
}

// The pair as the stars take it (Pair of companion.ts): its growth and what the second hole still holds of its mass
export interface StarsPair {
  growth: number
  left: number
}

// The world's speed of light as the stars take it (World of units.ts)
export interface StarsWorld {
  light: number
}
