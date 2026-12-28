// A close pair whose neighbour feeds the body it goes round, in numbers: how large it may be, where its gas spills over and which
// way it falls. The neighbour is a body of the star system's list with the face of one ('donor' of star_system.ts): its place, its
// motion, its mass, its Radius, its heat and its light are the row's, and it pulls as every row does (system_motion.ts). donor_glsl.ts
// draws it, donor_pass.ts sends it.
//
// - The pair's frame turns with it: the body fed at 0, the neighbour's middle at (1, 0, 0), the orbit's axis z, lengths
//   in the distance between the two as they are seen.
// - A star at rest there is shaped by Roche's potential, both pulls and the frame's turning: W = m1 / |p| + m2 / |p -
//   d| + ((x - m2)^2 + y^2) / 2, m1 + m2 = 1. The largest it may be, its lobe, reaches the saddle between the two (Lagrange's
//   first point), a drop whose gas runs over at the tip.
// - So a neighbour is as large as the smaller of its Radius and its lobe (lobeShare). One whose Radius is the larger fills the lobe
//   and feeds, what is past it being the gas that runs over; one whose Radius is the smaller is drawn out by the tide within
//   the lobe and loses nothing (feeding). On an ellipse the lobe goes with the distance: the gas runs as the two are near.
// - From the first point gas falls by both pulls, the turning and Coriolis's force (Lubow and Shu 1975): streamPath steps it by
//   Runge and Kutta and gives the stream's angle at even radii.
//
// Simplifications, on the operator's standing word (09.12.2026, a decision is taken as recommended), the first two taken
// 26.12.2026, the rest 28.12.2026:
// - The disc, the stream's thickness and the gas on the field's lines are laid, not solved. Places, heats and speeds
//   follow closed laws (Shakura and Sunyaev's T ~ r^-3/4, Kepler's turn, a dipole's lines); eddies are noise carried by
//   that turn. Left out: the disc's viscosity and its tides as a flow. It stops holding where a disc is no thin one,
//   Thickness past some 0.1, whose gas drifts inward as it turns; where Disc Size passes 0.7 of the way, a disc the
//   neighbour's tide would warp; and in time, a disc's own outbursts. Nature's: hydrodynamics, a simulation in three
//   dimensions a frame.
// - Rays through the pair bend by the body fed alone, as one that does not spin (Schwarzschild's). It stops holding
//   within some 3 r_s of a hole at Black Hole Spin past a half, where Kerr's drag moves the inner edge's image by some
//   tenths of r_s; beside a neighbour as heavy as a hole, which the sky alone shows (system_lens.ts); and for a pair that goes
//   round a hole itself, seen behind that hole. Nature's: Kerr's geodesic, some twice the march's arithmetic a step, and one
//   ray through every mass, a pull a body and step more.
// - The neighbour turns as it goes round and has settled into the potential of the moment, on an ellipse too. It leaves out
//   the tide's lag and the waves it raises. It stops holding past an Eccentricity of some 0.2, by the nearest place. Nature's: the
//   star's own oscillations, a hydrodynamic run.
// - To what it pulls, touches and shades it is a ball of its volume. It stops holding within some of its radii of its tip, whose field
//   parts from a ball's by some 5%. Nature's: the potential of a drawn-out star, a sum over its body for each particle.

import { SHADOW_RADII } from './units'
import type { SimulationSettings } from './simulation_presets'
import { SYSTEM_MOST, type SystemBody } from './star_system'
import type { StarSystem, SystemHoles } from './system_motion'
import type { SystemFrame } from './system_light'

/** Whom a body of the list feeds, beside the place of one it goes round: no one, or what stands at the centre. */
export const FEEDS_NONE = -2
export const FEEDS_CENTRE = -1

/** Even radii, from the first point in to PATH_IN of its distance, the stream's angle is kept at */
export const PATH_POINTS = 16
// Share of the first point's distance the stream is followed in to: inside its turning point it is the disc's
const PATH_IN = 0.3

const pullAlong = (x: number, m2: number) => -(1 - m2) / (x * x) + m2 / ((1 - x) * (1 - x)) + x - m2

/**
 * How large the lobe of a body `ratio` times the mass of the one it goes round is: the radius of a ball of its volume, in the
 * distance between the two (Eggleton 1983, to 1%); 0 for one of no mass.
 */
export function lobeShare (ratio: number) {
  const cube = Math.cbrt(ratio)
  return ratio > 0 ? 0.49 * cube * cube / (0.6 * cube * cube + Math.log(1 + cube)) : 0
}

// The share of its lobe from which a star's gas begins to run over: its air is some hundredth of it high
const SPILLS = 0.98
/** How much of its stream a neighbour that fills `fill` of its lobe's radius loses: all where it fills it, none under SPILLS. */
export function feeding (fill: number) {
  const over = Math.min(Math.max((fill - SPILLS) / (1 - SPILLS), 0), 1)
  return over * over * (3 - 2 * over)
}

/** Lagrange's first point, from the body fed, for a neighbour `ratio` times its mass */
export function firstPoint (ratio: number) {
  const m2 = ratio / (1 + ratio)
  let low = 1e-3
  let high = 1 - 1e-3
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2
    if (pullAlong(middle, m2) < 0) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** Roche's potential at (x, y, z) for a neighbour of the share `m2` of both masses. */
export const rocheWell = (x: number, y: number, z: number, m2: number) =>
  (1 - m2) / Math.hypot(x, y, z) + m2 / Math.hypot(x - 1, y, z) + ((x - m2) * (x - m2) + y * y) / 2

export function polarRadius (level: number, m2: number) {
  let low = 1e-3
  let high = 0.8
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2
    if (rocheWell(1, 0, middle, m2) > level) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/** The stream's angle at PATH_POINTS radii, into `into` */
export function streamPath (ratio: number, into: Float32Array) {
  const m2 = ratio / (1 + ratio)
  const first = firstPoint(ratio)
  const m1 = 1 - m2
  // Place and speed; it leaves the point at a sound's speed, small beside the orbit's
  const at = [first - 2e-3, 0, -2e-2, 0]
  const rate = (s: readonly number[]) => {
    const [x, y, u, v] = s
    const near = Math.hypot(x, y) ** 3
    const far = Math.hypot(x - 1, y) ** 3
    return [u, v, -m1 * x / near - m2 * (x - 1) / far + x - m2 + 2 * v, -m1 * y / near - m2 * y / far + y - 2 * u]
  }
  const along = (s: readonly number[], k: readonly number[], h: number) => s.map((value, i) => value + k[i] * h)
  into[0] = 0
  let next = 1
  let radius = first
  let angle = 0
  for (let step = 0; step < 4000 && next < PATH_POINTS; step++) {
    const h = 1e-3
    const k1 = rate(at)
    const k2 = rate(along(at, k1, h / 2))
    const k3 = rate(along(at, k2, h / 2))
    const k4 = rate(along(at, k3, h))
    for (let i = 0; i < 4; i++) at[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])
    const r = Math.hypot(at[0], at[1])
    const turned = Math.atan2(at[1], at[0])
    while (next < PATH_POINTS) {
      const wanted = first * (1 - (1 - PATH_IN) * next / (PATH_POINTS - 1))
      if (r > wanted) break
      into[next++] = angle + (turned - angle) * (radius - wanted) / Math.max(radius - r, 1e-9)
    }
    // Past its nearest it climbs again, which the disc does not let it: the angle there is held
    if (r > radius && step > 100) break
    radius = r
    angle = turned
  }
  for (; next < PATH_POINTS; next++) into[next] = angle
  return into
}

// The even steps of a neighbour's radius, of its lobe's, its surface's potential is kept at, and the directions its volume is summed by
const FILLS = 24
const ACROSS = 10
const ROUND = 10

export interface DonorFrame {
  // The neighbour's share of both masses, its first point, the potential of its surface, the share of its lobe's radius it fills
  // the pull at its pole and how far it reaches on the side turned from the body fed
  share: number
  first: number
  level: number
  fill: number
  pole: number
  reach: number
  path: Float32Array
  // The potential of the surface whose ball is each of FILLS shares of the lobe's
  levels: Float64Array
}

export const createDonorFrame = (): DonorFrame => ({
  share: 0, first: 0.5, level: 0, fill: 0, pole: 1, reach: 0.4, path: new Float32Array(PATH_POINTS), levels: new Float64Array(FILLS + 1)
})

// How far the surface of the potential `level` lies from the neighbour's middle on the side turned from the body fed
function farEnd (level: number, m2: number, first: number) {
  let low = 0
  let high = 1 - first
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2
    if (rocheWell(1 + middle, 0, 0, m2) > level) low = middle
    else high = middle
  }
  return low
}

/** The radius of the ball as large as what the surface of the potential `level` round a neighbour of the share `m2` holds */
export function surfaceRadius (level: number, m2: number, first: number, across = ACROSS, round = ROUND) {
  let volume = 0
  // (a half and a half of it are alike, either side of the orbit's plane and of the line between the two)
  for (let i = 0; i < across; i++) {
    const z = (i + 0.5) / across
    for (let j = 0; j < round; j++) {
      const turn = Math.PI * (j + 0.5) / round
      const x = Math.sqrt(1 - z * z) * Math.cos(turn)
      const y = Math.sqrt(1 - z * z) * Math.sin(turn)
      let low = 0
      let high = 1 - first
      for (let k = 0; k < 24; k++) {
        const reach = (low + high) / 2
        if (rocheWell(1 + reach * x, reach * y, reach * z, m2) > level) low = reach
        else high = reach
      }
      volume += low ** 3
    }
  }
  return Math.cbrt(volume / (across * round))
}

// Near its middle a surface is a ball's by the star's own pull, W = m2 / r and a constant: so between two of the kept potentials
// 1 / r runs evenly
function levelAt (frame: DonorFrame, fill: number) {
  const at = Math.min(Math.max(fill, 1 / FILLS), 1) * FILLS
  const k = Math.min(Math.floor(at), FILLS - 1)
  const over = (1 / k - 1 / at) / (1 / k - 1 / (k + 1))
  return frame.levels[k] + (frame.levels[k + 1] - frame.levels[k]) * over
}

/**
 * Lays the pair of a mass ratio into `frame`, once a ratio, its neighbour `fill` of its lobe's radius large; allocates nothing while
 * both hold.
 */
export function layDonorShape (ratio: number, fill: number, frame: DonorFrame) {
  const m2 = ratio / (1 + ratio)
  if (frame.share === m2 && frame.fill === fill) return
  if (frame.share !== m2) {
    frame.share = m2
    frame.first = firstPoint(ratio)
    const whole = rocheWell(frame.first, 0, 0, m2)
    const lobe = surfaceRadius(whole, m2, frame.first)
    frame.levels[FILLS] = whole
    for (let k = FILLS - 1; k > 0; k--) {
      let low = frame.levels[k + 1]
      let high = low + m2 / lobe * (FILLS / k) * 1.5
      for (let i = 0; i < 24; i++) {
        const middle = (low + high) / 2
        if (surfaceRadius(middle, m2, frame.first) > lobe * k / FILLS) low = middle
        else high = middle
      }
      frame.levels[k] = (low + high) / 2
    }
    streamPath(ratio, frame.path)
  }
  frame.fill = fill
  frame.level = levelAt(frame, fill)
  const high = polarRadius(frame.level, m2)
  const slant = Math.hypot(1, high) ** 3
  frame.reach = farEnd(frame.level, m2, frame.first)
  frame.pole = Math.hypot((1 - m2) * (1 / slant - 1), (1 - m2) * high / slant + m2 / (high * high))
}

// The settings the pass takes as they are, by the store's keys
export const DONOR_LOOK = [
  'donorHeated', 'donorSpots', 'donorStream', 'donorDisc', 'donorDiscHeat', 'donorDiscThick', 'donorDiscLumps'
] as const
type DonorKey = typeof DONOR_LOOK[number] | 'donorDiscSize' | 'donorDiscInner' | 'donorFall' | 'donorFlow'
export type DonorSettings = Pick<SimulationSettings, DonorKey | 'lensingFormed' | 'systemBrightness'> & { lensingEnabled: boolean }

/** What a frame hands the pass of one pair: its shape, its look, and how it lies before the camera */
export interface DonorLaid {
  // The place of the neighbour in the list
  body: number
  frame: DonorFrame
  look: Record<typeof DONOR_LOOK[number], number>
  // The light of the star and of all that is drawn, and the star's heat at its poles
  light: number
  kelvin: number
  // The distance between the two, in the system's unit, and the body fed from the camera (right, down, ahead) in that distance
  apart: number
  fed: Float64Array
  // Which side of the centre it is laid on whole, -1 behind and 1 before; 0 where it feeds the centre itself, which parts it
  side: number
  // The body's Schwarzschild radius in that distance, and the same while the lens is on (0 = its light goes straight)
  well: number
  bend: number
  // The disc's edges, in that distance
  inner: number
  outer: number
  // How far the disc's inner edge has turned, radians, which every eddy runs by
  clock: number
  // The gas that falls on the magnetic poles: its light
  fall: number
  // How much of its gas runs over: the stream's now, and the disc's, which is fed as the two are nearest
  spills: number
  held: number
  // The pair's axes a row each, toward the neighbour, a quarter turn on and the orbit's, and the north magnetic pole:
  // right, down and ahead as the camera sees them
  turn: Float64Array
  magnet: Float64Array
}

/** The pairs of a frame, `count` of them */
export interface DonorsLaid {
  count: number
  each: DonorLaid[]
}

function createDonorLaid (): DonorLaid {
  const look = {} as DonorLaid['look']
  for (const key of DONOR_LOOK) look[key] = 0
  return {
    body: 0, frame: createDonorFrame(), look, light: 0, kelvin: 0, apart: 1, fed: new Float64Array(3), side: 0, well: 0, bend: 0, inner: 0.1, outer: 0.3, clock: 0, fall: 0,
    spills: 0, held: 0, turn: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), magnet: new Float64Array([0, 1, 0])
  }
}
export const createDonorsLaid = (): DonorsLaid => ({ count: 0, each: Array.from({ length: SYSTEM_MOST }, createDonorLaid) })

// The least heat a neighbour is drawn at, kelvin: a body of none is drawn as dim as the coolest that glows
const LEAST_HEAT = 1000
// The farthest from two holes the disc round both begins, in the distance between them: nearer, their turning throws the gas out
// (Artymowicz and Lubow 1994)
const CLEARED = 2

/**
 * Lays the frame's pairs (a stage of advance, scene.ts, after the bodies are laid): each neighbour of the list, which `frame` has told
 * by its face, and the body it goes round as their light shows them, so the drop, the stream and the disc are one pair at one time.
 */
export function layDonors (
  out: DonorsLaid, own: { donorFlown: number }, state: DonorSettings, frame: SystemFrame, system: StarSystem, holes: SystemHoles, bodies: readonly SystemBody[],
  dt: number
) {
  out.count = 0
  const { seen, there, fedBy } = frame
  for (let i = 0; i < frame.shown; i++) {
    const fed = fedBy[i]
    if (fed < FEEDS_CENTRE || there[i] === 0 || (fed >= 0 && there[fed] === 0)) continue
    const at = 6 * i
    // The centre stands past the bodies' own places
    const from = 6 * (fed < 0 ? SYSTEM_MOST : fed)
    const dx = seen[at] - seen[from]
    const dy = seen[at + 1] - seen[from + 1]
    const dz = seen[at + 2] - seen[from + 2]
    const apart = Math.sqrt(dx * dx + dy * dy + dz * dz)
    const heavy = fed < 0 ? holes.masses[0] + holes.masses[1] : system.mass[fed]
    if (!(apart > 0) || !(heavy > 0)) continue
    const body = bodies[system.look[i]]
    const ratio = system.mass[i] / heavy
    const lobe = lobeShare(ratio)
    const laid = out.each[out.count++]
    laid.body = i
    laid.apart = apart
    // On an ellipse the disc is as wide as the nearest the two come lets it be, and is fed there
    const tight = Math.min(body.closest * SHADOW_RADII / apart, 1)
    const fill = Math.min(system.full[i] / (lobe * apart), 1)
    laid.spills = feeding(fill)
    laid.held = feeding(Math.min(system.full[i] / (lobe * apart * tight), 1))
    layDonorShape(ratio, fill, laid.frame)
    for (let k = 0; k < DONOR_LOOK.length; k++) laid.look[DONOR_LOOK[k]] = state[DONOR_LOOK[k]]
    laid.light = body.light * state.systemBrightness
    laid.kelvin = Math.max(body.heat, LEAST_HEAT)
    laid.side = fed < 0 ? 0 : frame.images[0].behind[fed] > 0 ? -1 : 1
    for (let c = 0; c < 3; c++) laid.fed[c] = seen[from + c] / apart
    laid.well = heavy / apart
    laid.bend = state.lensingEnabled ? laid.well * state.lensingFormed : 0
    // The gas goes round inside the first point, and the inner edge inside the outer one, over the surface of the body fed and
    // clear of two holes
    laid.outer = state.donorDiscSize * laid.frame.first * tight
    const gap = fed < 0 && holes.masses[1] > 0
      ? Math.sqrt((holes.places[3] - holes.places[0]) ** 2 + (holes.places[4] - holes.places[1]) ** 2 + (holes.places[5] - holes.places[2]) ** 2) : 0
    laid.inner = Math.min(Math.max(state.donorDiscInner * SHADOW_RADII, fed < 0 ? CLEARED * gap : system.radius[fed]) / apart, 0.8 * laid.outer)
    // The pair's axes: toward the neighbour, and the orbit's by the way the two go round each other
    const ux = seen[at + 3] - seen[from + 3]
    const uy = seen[at + 4] - seen[from + 4]
    const uz = seen[at + 5] - seen[from + 5]
    const { turn } = laid
    turn[0] = dx / apart
    turn[1] = dy / apart
    turn[2] = dz / apart
    turn[6] = dy * uz - dz * uy
    turn[7] = dz * ux - dx * uz
    turn[8] = dx * uy - dy * ux
    let round = Math.sqrt(turn[6] * turn[6] + turn[7] * turn[7] + turn[8] * turn[8])
    if (!(round > 1e-9 * apart)) {
      // Two that fall straight at each other go round no axis: any square to the line stands for it
      turn[6] = -turn[1]
      turn[7] = turn[0]
      turn[8] = 0
      round = Math.sqrt(turn[6] * turn[6] + turn[7] * turn[7])
      if (!(round > 0)) turn[7] = round = 1
    }
    for (let c = 6; c < 9; c++) turn[c] /= round
    turn[3] = turn[7] * turn[2] - turn[8] * turn[1]
    turn[4] = turn[8] * turn[0] - turn[6] * turn[2]
    turn[5] = turn[6] * turn[1] - turn[7] * turn[0]
    // The poles the gas falls on are a neutron star's, as its face has them
    const star = fed < 0 ? frame.atCentre : fed
    laid.fall = star >= 0 && bodies[star].face === 'neutron' ? state.donorFall : 0
    if (laid.fall > 0) for (let c = 0; c < 3; c++) laid.magnet[c] = frame.images[0].neutron[star].neutronTurn[3 + c]
  }
  if (out.count > 0) own.donorFlown += dt * state.donorFlow
  for (let k = 0; k < out.count; k++) out.each[k].clock = own.donorFlown
}
