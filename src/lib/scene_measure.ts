// The scene's state in numbers, for whoever checks a law without reading it off pixels: the world's lengths
// and its speed of light, the pair, every orbiting star, and the field as the graphics card holds it.
// scene.measure makes it on demand from what the last step left, and window.space.measure() hands it to an
// agent. No frame asks for it, so it allocates, and the field's records it is given were read back from the
// card for it (`read` in field_feedback.ts). scripts/laws/measure.mjs holds its arithmetic, on records
// written by hand.
//
// Lengths round the hole are in Schwarzschild radii of the main hole and speeds in the speed of light, the
// orbiting stars' own unit (orbiters.ts), so G M is a half; `world` says how many CSS pixels each is.
import { LIGHT_SPEED, REFERENCE_FPS, SHADOW_RADII } from './units'
import type { StepSettings } from './particle_simulation'
import type { Orbiters } from './orbiters'
import type { Pair } from './companion'
import {
  FIELD_CLAIM_FLOAT, FIELD_DRIFT_FLOAT, FIELD_FLOATS, FIELD_KINDS, FIELD_PLACE_FLOAT, FIELD_RUSHED_FLOAT, FIELD_SHARE_FLOAT, fieldKind, type FieldKind
} from './step_record'

// The bins of the field's distances, even steps of the logarithm between the two ends asked for
export const DISTANCE_BINS = 32
// The ends they run between when none are asked for, in Schwarzschild radii: from the horizon to past the far
// end of the field round the smallest hole the page draws
const NEAREST_BIN = 1
const FARTHEST_BIN = 10000
// A turning point of a star's radial motion is found to this share of its size: halvings of a bracket, as
// many as a double's digits take
const HALVINGS = 64
// A circle's two turning points are one, where the sum that has them as its zeros only touches zero: within
// this share of its terms' sizes it is taken to touch
const TOUCHING = 1e-9
// The brackets tried for the turning point farthest out, each twice as far as the one before
const DOUBLINGS = 200

export interface WorldMeasure {
  // The radius of the main hole's shadow as it stands (formed, grown by a merger) and its Schwarzschild
  // radius, in CSS pixels at the hole's distance
  shadow: number
  rs: number
  // The speed of light, in CSS pixels a second: the one the orbiting stars and the pair count in at a pace
  // of 1, and the field at Gravity 1
  light: number
}

export interface PairMeasure {
  // The second hole's radius, in the main hole's radii before it grew: 0 while there is none
  size: number
  // The gap between the two centres in those radii, as the pair's waves have closed it
  gap: number
  // The second hole's angle from the main one in the pair's plane, radians, and its rate, radians a second
  phase: number
  omega: number
  // How far the two have become one, 0 to 1; how many times its size the main hole has grown by it; the
  // spin of the hole they leave, a/M
  merged: number
  growth: number
  spin: number
}

export interface StarMeasure {
  // Its distance from the main hole in Schwarzschild radii, and its speed by its own clock in the speed of light
  distance: number
  speed: number
  // Its energy and its angular momentum per mass round the main hole alone, in c^2 and in r_s c. The energy is
  // the one its radial motion keeps, u_r^2 / 2 - GM / r + L^2 / (2 r^2) - GM L^2 / r^3, below 0 while it is bound
  energy: number
  momentum: number
  // Where that energy turns its radial motion back, in Schwarzschild radii: null inward for a star that falls
  // in, outward for one that leaves
  nearest: number | null
  farthest: number | null
}

export interface DistanceMeasure {
  // The two ends of the bins, in Schwarzschild radii of the main hole
  from: number
  to: number
  // For each kind, how many particles stand in each of DISTANCE_BINS even steps of the logarithm of the
  // distance from `from` to `to`, and how many nearer than `from` and at `to` or farther
  counts: Record<FieldKind, number[]>
  nearer: Record<FieldKind, number>
  farther: Record<FieldKind, number>
}

export interface FieldMeasure {
  // The particles the card holds, which the last step moved, and the steps the field has made since it was
  // made anew
  particles: number
  steps: number
  // The steps of the newborn's past still to run before the field moves on (scene.past, docs/scene.md "The
  // field is born as the stream"); the particles counted here are those through theirs. 0 once all are
  past: number
  // How many of them are of each kind (fieldKind in step_record.ts); together they are `particles`
  kinds: Record<FieldKind, number>
  // The share of them whose last step took all the pieces it may (FIELD_STEPS for each 60 Hz frame it was
  // long) with time left, which the last piece took whole, longer in the particle's own time than its
  // distance from the nearer hole allows (stepSpace): 0 while every piece was short enough
  rushed: number
  // Their distances from the main hole, as the loop that moves each counts them: the true distance, on the
  // sheet the distance in the equator. Null while there is no hole
  distances: DistanceMeasure | null
  // The angular momentum of matter in orbit round the main hole about the swirl's axis, summed, each particle
  // a unit of mass, in r_s c; above 0 the way Orbital Force turns. Null while there is no hole
  momentum: number | null
  // The fastest speed a particle keeps in space (of the flight, in orbit, a torn star's, on a line), in the
  // main hole's frame, in the speed of light: the u its own clock counts, which has no limit, and which a far
  // camera at Far Clock 1 sees carry it u / sqrt(1 + u^2) of light's way at most. Matter that falls from rest
  // far away meets the horizon at about 1 (Newton's v^2 = c^2 r_s / r there). At Inertia 0 the flight's
  // record holds the speed it was born with. Null while there is no hole
  fastest: number | null
  // The mean speed toward the camera of the flight's matter, by its own clock, in the speed of light: at
  // Inertia 1 the flight each was born at times its share, with the push of every change of the flight
  // since (flightKick in step_laws.ts) and what the holes gave it. Null while nothing flies
  flight: number | null
}

export interface SceneMeasure {
  // Seconds the scene has run
  time: number
  world: WorldMeasure
  pair: PairMeasure
  stars: StarMeasure[]
  field: FieldMeasure
}

// What a star's radial motion is allowed by: energy less the potential of orbiters.ts, times 2 r^3, so its
// sign is theirs and its zeros are the turning points. 2 E r^3 + r^2 - L^2 r + L^2
const allowed = (r: number, energy: number, momentumSq: number) => ((2 * energy * r + 1) * r - momentumSq) * r + momentumSq

// The zero of `allowed` between `low` and `high`, where it has one sign at one end and the other at the other
function turningBetween (low: number, high: number, energy: number, momentumSq: number) {
  const rising = allowed(high, energy, momentumSq) > 0
  for (let i = 0; i < HALVINGS; i++) {
    const middle = 0.5 * (low + high)
    if (allowed(middle, energy, momentumSq) > 0 === rising) high = middle
    else low = middle
  }
  return 0.5 * (low + high)
}

// The turning points of a star at `r` with this energy and angular momentum squared: the two zeros of
// `allowed` its radial motion runs between, nearest then farthest, null where it has none. The sum is a
// cubic, monotonic between the places its slope is 0, so each stretch between two of them holds one zero at most
function turningPoints (r: number, energy: number, momentumSq: number): [number | null, number | null] {
  // Where the slope 6 E r^2 + 2 r - L^2 is 0, above 0 and in order
  const flat: number[] = []
  const root = 1 + 6 * energy * momentumSq
  if (root >= 0) {
    const first = momentumSq / (1 + Math.sqrt(root))
    if (first > 0) flat.push(first)
    if (energy < 0) flat.push(-(1 + Math.sqrt(root)) / (6 * energy))
  }
  // The sum at such a place, 0 where it only touches zero
  const touched = (at: number) => {
    const value = allowed(at, energy, momentumSq)
    const size = Math.abs(2 * energy * at * at * at) + at * at + momentumSq * at + momentumSq
    return Math.abs(value) <= TOUCHING * size ? 0 : value
  }
  const zeros: number[] = []
  let low = 0
  let lowValue = momentumSq
  for (const high of flat) {
    const highValue = touched(high)
    if (lowValue !== 0 && highValue !== 0 && lowValue > 0 !== highValue > 0) zeros.push(turningBetween(low, high, energy, momentumSq))
    if (highValue === 0) zeros.push(high, high)
    low = high
    lowValue = highValue
  }
  // Past the last of them the sum runs off the way its leading term goes
  const endsAbove = energy >= 0
  if (lowValue !== 0 && lowValue > 0 !== endsAbove) {
    let high = Math.max(2 * low, 1)
    for (let i = 0; i < DOUBLINGS && allowed(high, energy, momentumSq) > 0 !== endsAbove; i++) high *= 2
    if (allowed(high, energy, momentumSq) > 0 === endsAbove) zeros.push(turningBetween(low, high, energy, momentumSq))
  }
  // The sum is above 0 from the centre to the first zero and changes sign at each, so the star's motion is
  // allowed where an even number of them lie inside it. Rounding may leave a star at a turning point a hair
  // on its wrong side: it is then taken to stand at that point
  let inside = 0
  while (inside < zeros.length && zeros[inside] < r) inside++
  if (inside % 2 === 1) {
    const below = zeros[inside - 1]
    const above = inside < zeros.length ? zeros[inside] : Infinity
    inside += r - below <= above - r ? -1 : 1
  }
  return [inside > 0 ? zeros[inside - 1] : null, inside < zeros.length ? zeros[inside] : null]
}

function measureStars (orbiters: Orbiters): StarMeasure[] {
  const stars: StarMeasure[] = []
  for (let i = 0; i < orbiters.count; i++) {
    const x = orbiters.x[i]
    const y = orbiters.y[i]
    const z = orbiters.z[i]
    const vx = orbiters.vx[i]
    const vy = orbiters.vy[i]
    const vz = orbiters.vz[i]
    const distance = Math.hypot(x, y, z)
    const momentumSq = (y * vz - z * vy) ** 2 + (z * vx - x * vz) ** 2 + (x * vy - y * vx) ** 2
    const along = distance > 0 ? (x * vx + y * vy + z * vz) / distance : 0
    // The potential of orbiters.ts, with G M a half
    const energy = 0.5 * along * along - 0.5 / distance + momentumSq * (distance - 1) / (2 * distance * distance * distance)
    const [nearest, farthest] = turningPoints(distance, energy, momentumSq)
    stars.push({ distance, speed: Math.hypot(vx, vy, vz), energy, momentum: Math.sqrt(momentumSq), nearest, farthest })
  }
  return stars
}

const byKind = <T> (make: () => T) => Object.fromEntries(FIELD_KINDS.map(kind => [kind, make()])) as Record<FieldKind, T>

// The field from its records (step_record.ts) and the numbers the step that wrote them was handed. A record's
// place is in scene units, x and y from the vanishing point and z its depth, and its kept speed in those per
// 60 Hz frame; what lives on the sheet has both in the main hole's radii, in the equator
function measureField (step: StepSettings, world: WorldMeasure, steps: number, records: Float32Array, from: number, to: number): FieldMeasure {
  const particles = Math.floor(records.length / FIELD_FLOATS)
  const kinds = byKind(() => 0)
  // The step's own test of a hole (hasHole in step_numbers.ts): a size, and a place that is a number
  const held = world.rs > 0 && Number.isFinite(step.holeWorldX) && Number.isFinite(step.holeWorldY) && Number.isFinite(step.holeWorldZ)
  const near = from > 0 ? from : NEAREST_BIN
  const far = to > near ? to : near * FARTHEST_BIN / NEAREST_BIN
  const distances: DistanceMeasure | null = held
    ? { from: near, to: far, counts: byKind(() => new Array<number>(DISTANCE_BINS).fill(0)), nearer: byKind(() => 0), farther: byKind(() => 0) }
    : null
  const binsPerLog = DISTANCE_BINS / Math.log(far / near)
  // Scene units in a CSS pixel at the hole's distance, and the speed of light in CSS pixels per 60 Hz frame
  const worldPerPixel = step.holeDepth / step.focal
  const radius = world.rs * worldPerPixel
  const lightStep = world.light / REFERENCE_FPS
  let momentum = 0
  let fastest = 0
  let rushed = 0
  let toward = 0
  for (let i = 0; i < particles; i++) {
    const o = i * FIELD_FLOATS
    const kind = fieldKind(records[o + FIELD_SHARE_FLOAT], records[o + FIELD_CLAIM_FLOAT])
    kinds[kind]++
    if (records[o + FIELD_RUSHED_FLOAT] > 0) rushed++
    if (kind === 'flight') toward -= records[o + FIELD_DRIFT_FLOAT + 2] / (lightStep * worldPerPixel)
    if (!distances) continue
    const x = records[o + FIELD_PLACE_FLOAT]
    const y = records[o + FIELD_PLACE_FLOAT + 1]
    const z = records[o + FIELD_PLACE_FLOAT + 2]
    const vx = records[o + FIELD_DRIFT_FLOAT]
    const vy = records[o + FIELD_DRIFT_FLOAT + 1]
    const vz = records[o + FIELD_DRIFT_FLOAT + 2]
    let distance: number
    if (kind === 'sheet') {
      distance = Math.hypot(x, y) * SHADOW_RADII
    } else {
      // From the hole, in Schwarzschild radii, and in the hole's own frame in the speed of light
      const fromX = (x - step.holeWorldX) / radius
      const fromY = (y - step.holeWorldY) / radius
      const fromZ = (z - step.holeWorldZ) / radius
      distance = Math.hypot(fromX, fromY, fromZ)
      const ownX = (vx - step.holeVelX) / (lightStep * worldPerPixel)
      const ownY = (vy - step.holeVelY) / (lightStep * worldPerPixel)
      const ownZ = (vz - step.holeVelZ) / (lightStep * worldPerPixel)
      // What a shape holds keeps its spring's speed, not one of its own
      if (kind !== 'shape') fastest = Math.max(fastest, Math.hypot(ownX, ownY, ownZ))
      if (kind === 'orbit') momentum += (fromY * ownZ - fromZ * ownY) * step.swirlX + (fromZ * ownX - fromX * ownZ) * step.swirlY + (fromX * ownY - fromY * ownX) * step.swirlZ
    }
    if (!(distance >= near)) distances.nearer[kind]++
    else if (!(distance < far)) distances.farther[kind]++
    else distances.counts[kind][Math.min(Math.floor(Math.log(distance / near) * binsPerLog), DISTANCE_BINS - 1)]++
  }
  return {
    particles, steps, past: 0, kinds, rushed: particles > 0 ? rushed / particles : 0, distances, momentum: distances ? momentum : null, fastest: distances ? fastest : null,
    flight: kinds.flight > 0 ? toward / kinds.flight : null
  }
}

/**
 * The scene in numbers. `width` and `height` are the view's, in CSS pixels; `step` is what the field's last
 * step was handed, `steps` how many it has made, and `records` what it left on the card, FIELD_FLOATS floats
 * a particle; the field's distances are counted in bins from `from` to `to` Schwarzschild radii. The field's
 * `past` is 0 here, the scene's to set.
 */
export function measureScene (
  time: number, width: number, height: number, step: StepSettings, pair: Pair, orbiters: Orbiters, steps: number, records: Float32Array,
  from = NEAREST_BIN, to = FARTHEST_BIN
): SceneMeasure {
  const world: WorldMeasure = {
    shadow: step.holeRadius,
    rs: step.holeRadius / SHADOW_RADII,
    light: LIGHT_SPEED * Math.min(width, height)
  }
  return {
    time,
    world,
    // A hole alone keeps the spin the last pair would have left, which is no spin of anything
    pair: { size: pair.companion, gap: pair.gap, phase: pair.phase, omega: pair.omega, merged: pair.merged, growth: pair.growth, spin: pair.companion > 0 ? pair.spin : 0 },
    stars: measureStars(orbiters),
    field: measureField(step, world, steps, records, from, to)
  }
}
