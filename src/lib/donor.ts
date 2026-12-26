// A close pair whose neighbour feeds the body at the hole's place (Neighbour Star, `donor` above 0), in numbers: where
// its gas spills over, and the way it falls. donor_glsl.ts draws it, donor_pass.ts sends it.
//
// - The pair's own frame turns with it: the body at the hole's place at 0, the neighbour's middle at (1, 0, 0), the
//   orbit's axis z, every length in the distance between them (Neighbour Distance).
// - What a star at rest in that frame is shaped by is Roche's potential, both pulls and the frame's turning:
//   W = m1 / |p| + m2 / |p - d| + ((x - m2)^2 + y^2) / 2, m1 + m2 = 1. A star that has swollen to the surface through the
//   saddle between the two (Lagrange's first point) is drawn out into a drop, and its gas runs over at the drop's tip.
// - From there it falls as anything thrown in that frame does, by both pulls, the frame's turning and Coriolis's force
//   (Lubow and Shu 1975): streamPath steps that by Runge and Kutta and gives the stream's angle at even radii.
//
// Two simplifications, on the operator's standing word (09.12.2026, a decision is taken as recommended), taken 26.12.2026:
// - The disc, the stream's thickness and the gas on the field's lines are laid, not solved. Their places, heats and speeds
//   follow closed laws (Shakura and Sunyaev's T ~ r^-3/4, Kepler's turn, a dipole's lines); their eddies are noise carried
//   by that turn. Left out are the disc's viscosity and its tides as a flow. It stops holding where a disc is no thin one,
//   Thickness past some 0.1, whose gas drifts inward as it turns; where Disc Size passes 0.7 of the way, a disc its
//   neighbour's tide would warp; and in time, a disc's own outbursts. Nature's: hydrodynamics, a simulation in three
//   dimensions a frame.
// - The rays bend by a body that does not spin (Schwarzschild's), and the neighbour's own mass bends none. It stops holding
//   within some 3 r_s of a hole at Black Hole Spin past a half, where Kerr's drag moves the inner edge's image by some
//   tenths of r_s; a star's bend is under 1e-5. Nature's: Kerr's geodesic, some twice the march's arithmetic a step.

import type { SimulationSettings } from './simulation_presets'
import { starFrame } from './star_surface'
import { DEGREE, SHADOW_RADII } from './units'

/** The points the stream's angle is kept at, evenly spaced in radius from the first point in to PATH_IN of it */
export const PATH_POINTS = 16
// How near the body the stream is followed, as a share of the first point's distance: inside its turning point it is the disc's
const PATH_IN = 0.3

const pullAlong = (x: number, m2: number) => -(1 - m2) / (x * x) + m2 / ((1 - x) * (1 - x)) + x - m2

/** Where Lagrange's first point lies between the two, from the body fed, for a neighbour `ratio` times its mass. */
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

/** How far the neighbour's surface stands over its middle, along the orbit's axis: its pole. */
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

/** The angle the stream has come round to at PATH_POINTS even radii, from the first point in to PATH_IN of it, into `into`. */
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

export interface DonorFrame {
  // The neighbour's share of both masses, its first point, the potential there and the pull at its pole
  share: number
  first: number
  level: number
  pole: number
  path: Float32Array
}

export const createDonorFrame = (): DonorFrame => ({ share: 0, first: 0.5, level: 0, pole: 1, path: new Float32Array(PATH_POINTS) })

/** Lays the pair of a mass ratio into `frame`, once a ratio; allocates nothing while it holds. */
export function layDonorShape (ratio: number, frame: DonorFrame) {
  const m2 = ratio / (1 + ratio)
  if (frame.share === m2) return
  frame.share = m2
  frame.first = firstPoint(ratio)
  frame.level = rocheWell(frame.first, 0, 0, m2)
  const high = polarRadius(frame.level, m2)
  const slant = Math.hypot(1, high) ** 3
  frame.pole = Math.hypot((1 - m2) * (1 / slant - 1), (1 - m2) * high / slant + m2 / (high * high))
  streamPath(ratio, frame.path)
}

// The settings the pass takes as they are, by the store's keys
export const DONOR_LOOK = [
  'donor', 'donorHeat', 'donorHeated', 'donorSpots', 'donorStream', 'donorDisc', 'donorDiscHeat', 'donorDiscThick', 'donorDiscLumps'
] as const
type DonorKey = typeof DONOR_LOOK[number] | 'donorApart' | 'donorMass' | 'donorTurn' | 'donorDiscSize' | 'donorDiscInner' | 'donorFall' | 'donorFlow'
export type DonorSettings = Pick<SimulationSettings, DonorKey | 'neutronStar' | 'lensingFormed'> & { lensingEnabled: boolean }

// What a frame hands the pass: the pair's shape, its look, and how it lies before the camera
export interface DonorLaid {
  // 0 draws nothing
  on: number
  frame: DonorFrame
  look: Record<typeof DONOR_LOOK[number], number>
  // The distance between the two, CSS pixels at the depth the camera rests at, and how much larger the hole's place is seen
  apart: number
  scale: number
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
  // The pair's axes a row each, toward the neighbour, a quarter turn on and the orbit's, and the north magnetic pole:
  // right, up and toward the camera as it sees them
  turn: Float64Array
  magnet: Float64Array
}

export function createDonorLaid (): DonorLaid {
  const look = {} as DonorLaid['look']
  for (const key of DONOR_LOOK) look[key] = 0
  return {
    on: 0, frame: createDonorFrame(), look, apart: 1, scale: 1, well: 0, bend: 0, inner: 0.1, outer: 0.3, clock: 0, fall: 0,
    turn: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), magnet: new Float64Array([0, 1, 0])
  }
}

const heading = new Float64Array(6)

/**
 * Lays the pair for the frame's pass, a stage of advance (scene.ts) calls it: `axisX`, `axisY`, `axisZ` the spin's axis, about which
 * the two go round, and `pose` the camera's; `horizon` the hole's radius, CSS pixels; `magnet` a neutron star's north pole.
 */
export function layDonor (
  laid: DonorLaid, own: { donorFlown: number }, state: DonorSettings, axisX: number, axisY: number, axisZ: number, pose: ArrayLike<number>,
  magnet: ArrayLike<number>, horizon: number, scale: number, dt: number
) {
  laid.on = state.donor > 0 && horizon > 0 && scale > 0 ? 1 : 0
  if (laid.on === 0) return
  own.donorFlown += dt * state.donorFlow
  laid.clock = own.donorFlown
  const { look, frame, turn } = laid
  for (let i = 0; i < DONOR_LOOK.length; i++) {
    const key = DONOR_LOOK[i]
    look[key] = state[key]
  }
  layDonorShape(state.donorMass, frame)
  laid.apart = state.donorApart * horizon
  laid.scale = scale
  laid.well = 1 / (SHADOW_RADII * state.donorApart)
  laid.bend = state.lensingEnabled ? laid.well * state.lensingFormed : 0
  // The gas goes round inside the first point, and the inner edge inside the outer one
  laid.outer = state.donorDiscSize * frame.first
  laid.inner = Math.min(state.donorDiscInner / state.donorApart, 0.8 * laid.outer)
  laid.fall = state.neutronStar > 0 ? state.donorFall : 0
  // The neighbour stands Neighbour Place round from the meridian a neutron star's own turn is counted from
  starFrame(axisX, axisY, axisZ, pose[0], -pose[3], -pose[6], state.donorTurn * DEGREE, 0, heading)
  for (let i = 0; i < 3; i++) turn[i] = heading[i]
  turn[3] = axisY * heading[2] - axisZ * heading[1]
  turn[4] = axisZ * heading[0] - axisX * heading[2]
  turn[5] = axisX * heading[1] - axisY * heading[0]
  turn[6] = axisX
  turn[7] = axisY
  turn[8] = axisZ
  for (let i = 0; i < 3; i++) laid.magnet[i] = magnet[i]
}
