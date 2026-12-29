// The scene's state in numbers, for whoever checks a law without reading it off pixels: the world's lengths
// and its one speed of light (the frame's world, units.ts), the pair, every orbiting star, and the field as the
// graphics card holds it.
// scene.measure makes it on demand from what the last step left, and window.space.measure() hands it to an
// agent. No frame asks for it, so it allocates, and the field's records it is given were read back from the
// card for it (`read` in field_feedback.ts). scripts/laws/measure.mjs holds its arithmetic, on records
// written by hand.
//
// Lengths round the hole are in Schwarzschild radii of the main hole and speeds in the speed of light, the
// orbiting stars' own unit (orbiters.ts), so G M is a half; `world` says how many CSS pixels each is. A star system's
// bodies count in the hole's before it grew (system_motion.ts). `life` says what those radii are in kilometres and seconds.
import { REFERENCE_FPS, SHADOW_RADII, horizonRadius, type World } from './units'
import { lifeOf, type Life } from './life_size'
import { kerrHeld } from './kerr_orbit'
import type { StepSettings } from './particle_simulation'
import type { Orbiters } from './orbiters'
import type { Pair } from './companion'
import { steadDepth } from './hole_stead'
import { STEAD_SECOND, TAKEN_BODY, TAKEN_NONE, type StarSystem, type SystemHoles } from './system_motion'
import { readStarSystem, type SystemStead } from './star_system'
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
// Round a spinning hole a turning point is looked for in steps of this share of the distance, inward to the
// horizon and outward, before halvings close on it: a band of forbidden motion narrower than a step between
// a star and its turning point would be stepped over, which no orbit Carter's radial sum gives a star has
const KERR_STEP = 0.99
// How far out a star's farthest turning point is looked for, in Schwarzschild radii: past the far end of the
// widest orbit (Orbit Size's top at its spread and eccentricity, 10 900) a thousand times over
const KERR_FARTHEST = 1e7
// A blast's front counts what stands within this share of its radius past it too: what it sweeps up rides its surface
// (blastSweep in step_blast.ts), a float's rounding to either side of it, which is some 1e-7 of the radius
export const FRONT_SURFACE = 1e-4

export interface WorldMeasure {
  // The radius of the main hole's shadow as it stands (formed, grown by a merger) and its Schwarzschild
  // radius, in CSS pixels at the hole's distance
  shadow: number
  rs: number
  // The hole's G M, c^2 r_s / 2, CSS pixels cubed a second squared: the stars' and the pair's, and the field's
  // at Gravity 1
  gm: number
  // The speed of light, in CSS pixels a second: the one everything that keeps time reads (world.light), the
  // field, the stars, the pair, the blast's fronts, the ringdowns and the horizon's turn, each at a pace of 1
  light: number
}

export interface LifeMeasure {
  // What the scene's units are in life, by the hole's mass (Black Hole Mass) or by what stands in its place and has a mass
  // or a size of its own (life_size.ts): whose they are, and its mass in suns
  of: Life['of']
  suns: number
  // The kilometres of a Schwarzschild radius and of the shadow's, of the hole formed whole and before a merger grew it
  rsKm: number
  shadowKm: number
  // The seconds light takes over a Schwarzschild radius, and the seconds of life that pass in one of the scene's
  crossing: number
  pace: number
}

export interface LensMeasure {
  // Where the scene's camera, which the lens sees through, stands from the main hole, in its Schwarzschild
  // radii: as far as the frame draws the hole, 0 while there is none or it is behind the camera
  camera: number
  // The shadow's radius where that camera sees it, in CSS pixels on the plane square to the hole's
  // direction: F tan(asin(CRITICAL_IMPACT u sqrt(1 - u))) at a focal length of F, u = 1 / camera
  shadow: number
  // The Einstein ring the lens draws, in that shadow's radii (a film's "einsteinRadius"): 0 while the lens is
  // off, and Lens Formed's share of it while it forms
  einstein: number
  // The same of the second hole: where the camera stands from it in its own Schwarzschild radii, its shadow
  // where that camera sees it, in CSS pixels on the plane square to its direction, and its Einstein ring, the
  // ray's from where it stands, in that shadow's radii. 0 while there is no second hole before the camera
  secondCamera: number
  secondShadow: number
  secondEinstein: number
}

// What measure() says of the lens while there is no scene to read it from
export const NO_LENS: LensMeasure = { camera: 0, shadow: 0, einstein: 0, secondCamera: 0, secondShadow: 0, secondEinstein: 0 }

export interface PulsarMeasure {
  // A pulsar's radio beams (pulsar_beam.ts; Radio Beams above 0): the light cylinder's radius and the height the radio
  // leaves at, in the star's radii, and the angle from its axis a beam's edge heads to, degrees
  cylinder: number
  height: number
  opening: number
  // The share of its middle's light the nearer beam sends the camera: a pulse as it comes to 1
  flux: number
}

// What measure() says of the beams while none are drawn
export const NO_PULSAR: PulsarMeasure = { cylinder: 0, height: 0, opening: 0, flux: 0 }

export interface PairMeasure {
  // The second hole's radius, in the main hole's radii before it grew: 0 while there is none
  size: number
  // The gap between the two centres in those radii, as the pair's waves have closed it, and the Orbit Floor the
  // pair turns no faster inside, where its 2 Omega is the ringing's frequency at the peak at Orbit Floor 1
  gap: number
  floor: number
  // The second hole's angle from the main one in the pair's plane, radians (once the two are one, the angle they
  // met at), and its rate, radians a second
  phase: number
  omega: number
  // Seconds since the two became one, by the Merger Clock while it runs and by the scene's from their merger
  // otherwise: what the hole they leave rings and flies by. -1 while they are apart
  since: number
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
  // the one its radial motion keeps, u_r^2 / 2 - GM / r + L^2 / (2 r^2) - GM L^2 / r^3, below 0 while it is
  // bound; round a spinning hole (E^2 - 1) / 2 of Kerr's energy per mass E (kerrHeld in kerr_orbit.ts), and the
  // angular momentum sqrt(L^2 + Q) of Kerr's L and Carter's Q, which are those at no spin
  energy: number
  momentum: number
  // Where that energy turns its radial motion back, in Schwarzschild radii (round a spinning hole the zeros of
  // Carter's radial sum): null inward for a star that falls in, outward for one that leaves
  nearest: number | null
  farthest: number | null
}

export interface SystemBodyMeasure {
  name: string
  // Its mass in the main hole's masses and its radius in that hole's Schwarzschild radii, before it grew (with no hole, those
  // of the hole Lattice Unit, No Hole stands for): 0 once something took it
  mass: number
  radius: number
  // The same in suns and in kilometres; its mass null where the measure is a real Earth of the Mass 0
  suns: number | null
  radiusKm: number
  // Its place from the pivot in those radii (x right, y down, z away from the camera), its distance from the system's centre
  // and its speed there by its own clock, in the speed of light
  place: [number, number, number]
  distance: number
  distanceKm: number
  speed: number
  // What took it: a hole ('black hole', 'second black hole') or the name of the body it touched; null while it is there
  taken: string | null
  // The hole in whose place it stands, whose place, mass and speed it then has, its radius that of its surface: 'main', 'second',
  // or 'orbit' for one on an orbit of its own
  stead: SystemStead
}

export interface SystemMeasure {
  // Where the bodies' centre stands from the pivot, in the same radii, and how fast it moves, in the speed of light: the
  // hole's, or a pair's centre of mass, moved by the bodies' pull
  centre: [number, number, number]
  centreSpeed: number
  bodies: SystemBodyMeasure[]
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

export interface DebrisMeasure {
  // The particles a torn star's debris is (Debris Share's, of every star torn while they live)
  particles: number
  // Their energy about the main hole, each a unit of mass, as an orbiting star's (StarMeasure.energy): the mean,
  // the standard deviation, half the distance between the least and the most, and the share of them bound (below 0)
  mean: number
  deviation: number
  halfWidth: number
  bound: number
}

export interface FieldMeasure {
  // The particles the card holds, which the last step moved, and the steps the field has made since it was
  // made anew
  particles: number
  steps: number
  // The steps of the newborn's past still to run before the field moves on (scene.past, docs/scene.md "The
  // field is born as the stream"); the particles counted here are those through theirs. 0 once all are
  past: number
  // Where the last frame's camera shows the disc the flight begins in (Spawn X, Spawn Y, Spawn Radius, Field Depth away;
  // start_sight.ts): its middle and its rim's half width across, CSS pixels. Null while it is behind the camera or cut by
  // its plane
  start: { x: number, y: number, radius: number } | null
  // How many of them are of each kind (fieldKind in step_record.ts); together they are `particles`
  kinds: Record<FieldKind, number>
  // The share of them whose last step took all the pieces it may (FIELD_STEPS for each 60 Hz frame it was
  // long) with time left, which the last piece took whole, longer in the particle's own time than its
  // room allows (fieldRoom, stepSpace): 0 while every piece was short enough
  rushed: number
  // How many of them hold a place or a speed that is no number (NaN or past a float's range), which no step
  // of nature's writes: a defect of the step, counted apart. Every number below reads the other particles
  // alone, so one such record neither turns a sum into NaN nor reads as nearer the hole than any bin (a NaN
  // or an Infinity crosses JSON as null, which a fastest of `null` would read as no hole)
  unfinite: number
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
  // The energy of a torn star's debris (tidal_debris.ts): null while there is no hole or no debris
  debris: DebrisMeasure | null
  // Within a blast's matter front (blastSweep in step_blast.ts): null while no front is out
  blast: BlastMeasure | null
}

export interface BlastMeasure {
  // The front's radius, in Schwarzschild radii of the main hole (in CSS pixels at the hole's depth with no hole)
  front: number
  // How many particles in space (not on the sheet, not held by a shape) stand within it or on it (FRONT_SURFACE),
  // and their mean speed out
  // from the blast's place, by their own clocks, in the speed of light: 0 in a still field, the front's own speed
  // where Matter Push 1 took all of them along
  within: number
  outward: number | null
}

export interface SceneMeasure {
  // Seconds the scene has run
  time: number
  world: WorldMeasure
  // Null before the first frame, which no settings lay
  life: LifeMeasure | null
  lens: LensMeasure
  pulsar: PulsarMeasure
  pair: PairMeasure
  stars: StarMeasure[]
  // The star system's bodies (Star System); null while there is none
  system: SystemMeasure | null
  field: FieldMeasure
  // Asked for alone (scene.measure's `light`): the trails' mean light in a patch of the frame, in linear light,
  // each colour alike, behind the holes and in front of them (readLight in particle_renderer.ts)
  light?: { behind: number, front: number }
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

// Carter's radial sum round a hole spinning at `spin`, with G M a half: R = (E (r^2 + a^2) - a L)^2 - Delta
// (r^2 + (L - a E)^2 + Q), a = spin / 2, Delta = r^2 - r + a^2. Its sign is a star's radial motion's and its
// zeros are its turning points; at the horizon, where Delta is 0, it is never below 0
function carterRadial (r: number, a: number, E: number, L: number, Q: number) {
  const P = E * (r * r + a * a) - a * L
  return P * P - (r * r - r + a * a) * (r * r + (L - a * E) * (L - a * E) + Q)
}

// The zero of carterRadial between `allowed`, where the motion is, and `forbidden`, where it is not. Rounding
// may leave a star at a turning point a hair on its wrong side: halvings then close on its own place
function kerrTurning (allowed: number, forbidden: number, a: number, E: number, L: number, Q: number) {
  for (let i = 0; i < HALVINGS; i++) {
    const middle = 0.5 * (allowed + forbidden)
    if (carterRadial(middle, a, E, L, Q) >= 0) allowed = middle
    else forbidden = middle
  }
  return 0.5 * (allowed + forbidden)
}

// The turning points of a star at `r` round a hole spinning at `spin`, of Kerr's constants E, L and Q: the
// zeros of carterRadial its radial motion runs between, nearest then farthest; null inward for a star nothing
// turns back before the horizon, outward for one nothing turns back before KERR_FARTHEST
function kerrTurningPoints (r: number, spin: number, E: number, L: number, Q: number): [number | null, number | null] {
  const a = 0.5 * spin
  const horizon = horizonRadius(spin)
  let nearest: number | null = null
  for (let above = r; above > horizon;) {
    const below = Math.max(above * KERR_STEP, horizon)
    if (carterRadial(below, a, E, L, Q) < 0) {
      nearest = kerrTurning(above, below, a, E, L, Q)
      break
    }
    above = below
  }
  let farthest: number | null = null
  for (let inside = r; inside < KERR_FARTHEST;) {
    const outside = inside / KERR_STEP
    if (carterRadial(outside, a, E, L, Q) < 0) {
      farthest = kerrTurning(inside, outside, a, E, L, Q)
      break
    }
    inside = outside
  }
  return [nearest, farthest]
}

// The main hole's spin as the stars and the field feel it (as scene.ts hands it to stepOrbiters): its chi, then
// the unit axis
function spinOf (step: StepSettings) {
  const spin = Math.hypot(step.spinRight, step.spinUp, step.spinToward)
  return spin > 0 ? [spin, step.spinRight / spin, -step.spinUp / spin, -step.spinToward / spin] : [0, 0, 0, 0]
}

/**
 * The energy of a unit of mass at `x`..`z` Schwarzschild radii from the main hole, moving at `vx`..`vz` (its
 * proper velocity, Kerr's w round a spin, in c), as an orbiting star's is reckoned: round a hole that does not
 * spin (`spin` 0) the energy in the potential of orbiters.ts, (E^2 - 1) / 2 of Schwarzschild's E, G M a half;
 * round one that spins (E^2 - 1) / 2 of Kerr's E about the unit axis `ax`..`az`. Kerr's constants land in
 * `held`. NaN at the centre.
 */
export function energyAt (
  x: number, y: number, z: number, vx: number, vy: number, vz: number, spin: number, ax: number, ay: number, az: number, held: Float64Array
) {
  const distance = Math.hypot(x, y, z)
  if (!(distance > 0)) return NaN
  if (spin > 0) {
    kerrHeld(x, y, z, vx, vy, vz, ax, ay, az, spin, held)
    return 0.5 * (held[0] * held[0] - 1)
  }
  const momentumSq = (y * vz - z * vy) ** 2 + (z * vx - x * vz) ** 2 + (x * vy - y * vx) ** 2
  const along = (x * vx + y * vy + z * vz) / distance
  return 0.5 * along * along - 0.5 / distance + momentumSq * (distance - 1) / (2 * distance * distance * distance)
}

// The stars as the step moves them: round a spinning main hole by Kerr's law about its spin as the stars are
// stepped (stepOrbiters, handed the step's spin as scene.ts hands it), and otherwise by the geodesic of a hole
// that does not spin
function measureStars (orbiters: Orbiters, step: StepSettings): StarMeasure[] {
  const stars: StarMeasure[] = []
  const [spin, ax, ay, az] = spinOf(step)
  const held = new Float64Array(4)
  for (let i = 0; i < orbiters.count; i++) {
    const x = orbiters.x[i]
    const y = orbiters.y[i]
    const z = orbiters.z[i]
    const vx = orbiters.vx[i]
    const vy = orbiters.vy[i]
    const vz = orbiters.vz[i]
    const distance = Math.hypot(x, y, z)
    const energy = energyAt(x, y, z, vx, vy, vz, spin, ax, ay, az, held)
    if (spin > 0 && distance > 0) {
      const [E, L, , Q] = held
      const [nearest, farthest] = kerrTurningPoints(distance, spin, E, L, Q)
      stars.push({ distance, speed: Math.hypot(vx, vy, vz), energy, momentum: Math.sqrt(Math.max(L * L + Q, 0)), nearest, farthest })
      continue
    }
    const momentumSq = (y * vz - z * vy) ** 2 + (z * vx - x * vz) ** 2 + (x * vy - y * vx) ** 2
    const [nearest, farthest] = turningPoints(distance, energy, momentumSq)
    stars.push({ distance, speed: Math.hypot(vx, vy, vz), energy, momentum: Math.sqrt(momentumSq), nearest, farthest })
  }
  return stars
}

// The star system as its last step left it (system_motion.ts)
function measureSystem (system: StarSystem, holes: SystemHoles, life: Life | null): SystemMeasure | null {
  if (system.count === 0) return null
  const list = readStarSystem(system.written)
  const three = (at: ArrayLike<number>, o = 0): [number, number, number] => [at[o], at[o + 1], at[o + 2]]
  const centre = three(system.centre)
  const { masses } = holes
  const mainSpeed = Math.hypot(...three(system.pulls.mainSpeed))
  const km = life?.km ?? 0
  const inLife = (mass: number, radius: number, distance: number) =>
    ({ suns: life && life.unitSuns > 0 ? mass * life.unitSuns : null, radiusKm: radius * km, distanceKm: distance * km })
  const bodies = list.map((body, i): SystemBodyMeasure => {
    const by = system.taken[i]
    if (by < 0) {
      const k = by === STEAD_SECOND ? 1 : 0
      const size = k === 1 ? masses[1] / masses[0] : 1
      const [x, y, z] = three(holes.places, 3 * k)
      const radius = size / steadDepth(body.radius, size)
      return {
        name: body.name, mass: masses[k], radius, ...inLife(masses[k], radius, Math.hypot(x, y, z)), place: [centre[0] + x, centre[1] + y, centre[2] + z], distance: Math.hypot(x, y, z),
        speed: k === 0 ? mainSpeed : mainSpeed * masses[0] / masses[1], taken: null, stead: k === 0 ? 'main' : 'second'
      }
    }
    const [x, y, z] = three(system.place, 3 * i)
    return {
      name: body.name,
      mass: system.mass[i],
      radius: system.radius[i],
      ...inLife(system.mass[i], system.radius[i], Math.hypot(x, y, z)),
      place: [centre[0] + x, centre[1] + y, centre[2] + z],
      distance: Math.hypot(x, y, z),
      speed: Math.hypot(...three(system.speed, 3 * i)),
      taken: by === TAKEN_NONE ? null : by >= TAKEN_BODY ? list[by - TAKEN_BODY].name : by === 1 ? 'black hole' : 'second black hole',
      stead: 'orbit'
    }
  })
  return { centre, centreSpeed: Math.hypot(...three(system.centreMoving)), bodies }
}

/**
 * The debris's energy from each of its particles' (energyAt): their count, mean, standard deviation, half the
 * distance between the least and the most, and the share below 0. Null for none.
 */
export function debrisOf (energies: ArrayLike<number>): DebrisMeasure | null {
  const particles = energies.length
  if (particles === 0) return null
  let sum = 0
  let least = Infinity
  let most = -Infinity
  let bound = 0
  for (let i = 0; i < particles; i++) {
    const energy = energies[i]
    sum += energy
    least = Math.min(least, energy)
    most = Math.max(most, energy)
    if (energy < 0) bound++
  }
  const mean = sum / particles
  let squares = 0
  for (let i = 0; i < particles; i++) squares += (energies[i] - mean) ** 2
  return { particles, mean, deviation: Math.sqrt(squares / particles), halfWidth: 0.5 * (most - least), bound: bound / particles }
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
  const [spin, ax, ay, az] = spinOf(step)
  const constants = new Float64Array(4)
  const energies: number[] = []
  let momentum = 0
  let fastest = 0
  let rushed = 0
  let unfinite = 0
  let toward = 0
  let flying = 0
  // The blast's place, where the step has it (blastAt in step_blast.ts), and its front, in scene units
  const blastX = (step.revealX - step.vanishX) * worldPerPixel
  const blastY = (step.revealY - step.vanishY) * worldPerPixel
  const blastZ = step.holeDepth
  const blasted = step.blastFront > 0
  let within = 0
  let outward = 0
  for (let i = 0; i < particles; i++) {
    const o = i * FIELD_FLOATS
    const kind = fieldKind(records[o + FIELD_SHARE_FLOAT], records[o + FIELD_CLAIM_FLOAT])
    kinds[kind]++
    if (records[o + FIELD_RUSHED_FLOAT] > 0) rushed++
    const x = records[o + FIELD_PLACE_FLOAT]
    const y = records[o + FIELD_PLACE_FLOAT + 1]
    const z = records[o + FIELD_PLACE_FLOAT + 2]
    const vx = records[o + FIELD_DRIFT_FLOAT]
    const vy = records[o + FIELD_DRIFT_FLOAT + 1]
    const vz = records[o + FIELD_DRIFT_FLOAT + 2]
    // A place or a speed that is no number is counted apart, and read by nothing else
    if (!Number.isFinite(x + y + z + vx + vy + vz)) {
      unfinite++
      continue
    }
    if (kind === 'flight') {
      toward -= vz / (lightStep * worldPerPixel)
      flying++
    }
    if (blasted && kind !== 'sheet' && kind !== 'shape') {
      const awayX = x - blastX
      const awayY = y - blastY
      const awayZ = z - blastZ
      const away = Math.hypot(awayX, awayY, awayZ)
      if (away > 0 && away <= step.blastFront * (1 + FRONT_SURFACE)) {
        within++
        outward += (awayX * vx + awayY * vy + awayZ * vz) / (away * lightStep * worldPerPixel)
      }
    }
    if (!distances) continue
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
      if (kind === 'debris') {
        const energy = energyAt(fromX, fromY, fromZ, ownX, ownY, ownZ, spin, ax, ay, az, constants)
        if (Number.isFinite(energy)) energies.push(energy)
      }
    }
    if (!(distance >= near)) distances.nearer[kind]++
    else if (!(distance < far)) distances.farther[kind]++
    else distances.counts[kind][Math.min(Math.floor(Math.log(distance / near) * binsPerLog), DISTANCE_BINS - 1)]++
  }
  return {
    particles, steps, past: 0, start: null, kinds, rushed: particles > 0 ? rushed / particles : 0, unfinite, distances, momentum: distances ? momentum : null, fastest: distances ? fastest : null,
    flight: flying > 0 ? toward / flying : null,
    debris: distances ? debrisOf(energies) : null,
    blast: blasted ? { front: step.blastFront / (radius > 0 ? radius : worldPerPixel), within, outward: within > 0 ? outward / within : null } : null
  }
}

/**
 * The scene in numbers. `world` is the one the last frame was laid in (layWorld in units.ts), copied here;
 * `step` is what the field's last step was handed, `steps` how many it has made, and `records` what it left on
 * the card, FIELD_FLOATS floats a particle; the field's distances are counted in bins from `from` to `to`
 * Schwarzschild radii. `state` is the settings the last frame stood under. The field's `past` is 0 here, the scene's to set.
 */
export function measureScene (
  time: number, laid: World, step: StepSettings, pair: Pair, orbiters: Orbiters, steps: number, records: Float32Array,
  from = NEAREST_BIN, to = FARTHEST_BIN, lens: LensMeasure = NO_LENS, pulsar: PulsarMeasure = NO_PULSAR, system: { flown: StarSystem, holes: SystemHoles } | null = null,
  state: Parameters<typeof lifeOf>[0] | null = null
): SceneMeasure {
  const life = state && lifeOf(state)
  const world: WorldMeasure = { shadow: laid.shadow, rs: laid.rs, gm: laid.gm, light: laid.light }
  return {
    time,
    world,
    life: life && { of: life.of, suns: life.suns, rsKm: life.km, shadowKm: life.km * SHADOW_RADII, crossing: life.crossing, pace: life.pace },
    lens: { ...lens },
    pulsar: { ...pulsar },
    // A hole alone keeps the spin the last pair would have left, which is no spin of anything
    pair: { size: pair.companion, gap: pair.gap, floor: pair.floor / SHADOW_RADII, phase: pair.phase, omega: pair.omega, since: pair.since, merged: pair.merged, growth: pair.growth, spin: pair.companion > 0 ? pair.spin : 0 },
    stars: measureStars(orbiters, step),
    system: system && measureSystem(system.flown, system.holes, life),
    field: measureField(step, world, steps, records, from, to)
  }
}
