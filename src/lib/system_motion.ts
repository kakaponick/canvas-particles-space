// How the bodies of a star system move (Star System, star_system.ts): the stars, planets and moons round the hole, a pair's
// centre of mass, or with no hole round the list's first body, each pulled by all the others and the centre by them.
//
// - The holes move a body as they move an orbiting star, by one law (docs/scene/step.md, "One law of gravity for the
//   field and the stars"): on the pair's own metric where both pull at nature's knobs (pairMotion of pair_metric.ts), else
//   by each hole's own (bodyPull of orbiters.ts, Kerr's turn and clock of kerr_orbit.ts), and in a growing space by the
//   push a star of a lone still hole feels. A body of no mass flies as a star set off beside it does.
// - The bodies pull each other by the same bodyPull, Newton's pull and relativity's term of their motion about each other,
//   each worked out in the frame of the body that pulls, which falls round the hole and moves (pullIn): its lengths along
//   the radius longer than the coordinates' (S below), its own motion's boost, the camera's clock, its own well in the pull
//   (pullInWell). So a planet deep in the hole's well keeps its moon as it would far from it, and an orbit's closest approach
//   turns by 6 pi G (M + m) / (c^2 a (1 - e^2)) a round whatever the two weigh, which is the first post-Newtonian law's own.
// - What goes round the holes falls with them, so a body farther out leaves there its tide alone; what stands farther out
//   than a body rests in the scene while the holes go round it (farShare, drawAt).
// - The centre moves by what the bodies pull it with: their common centre of mass rests where the scene's black hole
//   stands (the pivot), so a heavy body sends the hole round it. One that only passes is not counted into that centre: the
//   hole stands at the pivot before it, and drifts off as the passage leaves it.
// - Bodies whose surfaces touch are one from then on, of both masses, both volumes and their common motion; one that
//   meets a hole's surface of no return is the hole's. None is smaller than a body that holds itself up may be (LEAST_BODY).
//
// A simplification, taken as the operator asked for it («до двух релятивистских и сколько угодно ньютоновских»,
// 26.12.2026). What it leaves out: the first post-Newtonian terms of three bodies together beyond that frame (r_s d / r^2
// of the pull of two bodies d apart r from the hole, their own r_s / d of a third one's) and the bodies' spins; a body's
// well in the far camera's clock of what moves beside it, (r_s / r) (v / c)^2 of it, its pull alone holding the well; the
// bodies' pull on the two holes' orbit about each other, which is the pair's own closed form (companion.ts); the tides,
// so a body keeps its shape whatever tears at it; and what a hole gains by a body it takes, Black Hole Size being its
// mass. Where it stops holding: bodies of the hole's own mass within some 10 of its Schwarzschild radii of each other or
// of a pair, a star inside its tidal radius, and beside a body as dense as a neutron star, where a fall on it is seen 11%
// too fast 3 of its own r_s off, 1% at 10 and 0.1% at 30. What nature's law would cost: Einstein, Infeld and Hoffmann's
// equations for all of them in the pair's coordinates, some tens of microseconds a frame on the main thread for five
// bodies, and the pair's orbit integrated with them; the bodies read at each of a piece's three clocks in the field's
// step, where they are read once; a torn body's gas is a hydrodynamic run.
//
// Lengths are in the main hole's Schwarzschild radii before it grew (with no hole, of the hole Lattice Unit, No Hole
// stands for), masses in that hole's, speeds in light's, so G M is a half. A body's place is counted from the centre and
// its speed is its own, dx / d tau by a clock the holes' wells slow and the bodies' do not (round a spinning hole off the
// pair's metric Kerr's w, as a star's), in the scene's three directions (x right, y down, z away). The centre's own place
// comes of theirs: their common centre of mass moves
// in a straight line, so no error of the steps ever sets the system adrift.
//
// The steps are Dormand and Prince's fifth-order pair, each as long as its error allows (STEP_ERROR), so the same
// system in frames of any length flies the same. Nothing is allocated in a frame; laying a new list allocates.
import { bodyPull, ownPace, potential, pullStrength, sphereMet, turningMomentum, type OrbitTuning, type StarDraw } from './orbiters'
import { kerrClock, kerrHeld, kerrTurn } from './kerr_orbit'
import {
  PAIR_FALLS, PAIR_FLOORS, PAIR_JERKS, PAIR_LIGHT, PAIR_PLACES, PAIR_ROW, PAIR_SIZES, PAIR_SPEEDS, PAIR_SPIN, pairMotion
} from './pair_metric'
import { DEGREE, LEAST_BODY, LEAST_CLIMB, PAIR_FLOOR, PHOTON_SPHERE, SHADOW_RADII, holeWell, horizonRadius } from './units'
import { PRINCE_ERRORS, PRINCE_STAGES, PRINCE_TIMES, PRINCE_WEIGHTS, princeNext } from './quadrature'
import { tiltPlane } from './companion'
import { FEEDS_CENTRE, FEEDS_NONE, lobeShare } from './donor'
import { SYSTEM_MOST, readStarSystem, sameOrbits, type SystemBody } from './star_system'
import type { SimulationSettings } from './simulation_presets'

// The error a step may make, as a share of the distance to the nearest body and of the speed that distance is fallen at
const STEP_ERROR = 1e-10
// The steps of a 60 Hz frame at most: past them what is left of its time waits for the next (StarSystem.owed), so a
// close pass of heavy bodies slows the system for a moment and never the page. Frame time holds the number: 400 steps
// of five bodies take some 6 ms
const STEPS_MOST = 400
// The nearest a body's own clock is let run toward a horizon, as orbiters.ts holds it
const LEAST_PACE = 1e-9
const HOLES = 2
// The numbers of a body's own frame (frames below): four a hole, then its velocity, then where the centre stands in it
export const FRAME_FLOATS = 4 * HOLES + 6
export const FRAME_SPEED = 4 * HOLES
export const FRAME_CENTRE = 4 * HOLES + 3

/**
 * What took a body: it is there (0), a hole (1 the main, 2 the second), or a body it touched (3 and that body's place). Below 0
 * is one that stands in a hole's stead (-1 the main's, -2 the second's): the hole is its mass, its place and its pull, so here
 * it is no body of its own.
 */
export const TAKEN_NONE = 0
export const TAKEN_BODY = 3
export const STEAD_MAIN = -1
export const STEAD_SECOND = -2

/**
 * What stands at the system's centre this frame, filled in place by laySystemHoles: each hole's mass (0: none), its place
 * from their centre of mass, its spin (chi along its axis, in the scene's directions) and the radius it takes a body at,
 * whether it has a size for a body to stand in its stead (1), or is itself the list's first row (STANDS_FIRST), and the push of a growing space (H r_s / c)^2 with its well's lift, round a lone hole that does not spin.
 */
export interface SystemHoles {
  masses: Float64Array
  places: Float64Array
  spins: Float64Array
  taken: Float64Array
  steads: Uint8Array
  push: number
  lift: number
}
export const createSystemHoles = (): SystemHoles => ({
  masses: new Float64Array(HOLES), places: new Float64Array(3 * HOLES), spins: new Float64Array(3 * HOLES), taken: new Float64Array(HOLES),
  steads: new Uint8Array(HOLES), push: 0, lift: 0
})

/**
 * What the bodies pull matter with through a frame, laid as it ends (layPulls) for the orbiting stars (createStarDraw) and the
 * field's step (step_system.ts): `count` of those that are there, each one's mass, radius, place in the list, place from
 * the centre as the frame began and how far it moved from the centre over it, its own frame (frames) and how the centre's
 * velocity changes for it. `mainFrom` is the main hole's place from the centre as the frame began, `mainMove` how far it
 * moved over it, `mainSpeed` its velocity as the frame ends.
 */
export interface SystemPulls {
  count: number
  far: number
  mass: Float64Array
  radius: Float64Array
  body: Int8Array
  from: Float64Array
  move: Float64Array
  frames: Float64Array
  falls: Float64Array
  mainFrom: Float64Array
  mainMove: Float64Array
  mainSpeed: Float64Array
}

/** The system as it stands, all of it carried from one frame to the next. */
export interface StarSystem {
  // The list it was laid from, as written: '' while there is none
  written: string
  count: number
  // Whether the holes are its centre, or (no hole) its first body
  holes: boolean
  // Each body's mass and radius, the entry of the list whose look it wears (a merged body wears the heavier's), and what
  // took it (TAKEN_NONE while it is there)
  mass: Float64Array
  radius: Float64Array
  look: Int8Array
  taken: Int8Array
  // The radius each would have were it no neighbour star, which its lobe holds in (layLobes), and whom each such one of the list
  // feeds: the place of the body it goes round, FEEDS_CENTRE, or FEEDS_NONE
  full: Float64Array
  feeds: Int8Array
  // Which holes it was laid with a stead at (SystemHoles)
  steads: Uint8Array
  // Each one's place from the centre and its speed, whether that is Kerr's w (keptSpin); and where it stood as the
  // frame began and how fast it moves as the frame ends by the far camera's clock, both from the centre
  place: Float64Array
  speed: Float64Array
  keptSpin: boolean
  was: Float64Array
  moving: Float64Array
  // The centre's place from the pivot and its velocity as the frame ends, and its place as the frame began; and what the
  // centre of mass of them all does, in a straight line: where it stood as the clock began, and its velocity
  centre: Float64Array
  centreMoving: Float64Array
  centreWas: Float64Array
  base: Float64Array
  drift: Float64Array
  // The centre through the scene this frame, a merger's kick with it: how far it went and its velocity as the frame ends;
  // the change of that velocity no pull gave (a kick, a body a hole took, a list laid anew), and whether the list was laid
  // this frame and how far its centre leapt as it was
  moved: Float64Array
  goes: Float64Array
  jump: Float64Array
  leapt: Float64Array
  laidNow: boolean
  // The time since it was laid, the time a frame left for the next (STEPS_MOST), the length of the next step (0: not yet known)
  clock: number
  owed: number
  step: number
  // The centre's mass and the kick a merger gave it as the last frame had them, and where the second hole stood from
  // the main one, once known
  heavy: number
  kick: Float64Array
  apartWas: Float64Array
  apartKnown: boolean
  // Counts the times it was laid, so a reader of the frame before knows a cut from a motion
  laid: number
  pulls: SystemPulls
  // The length its places are counted in, CSS pixels at the pivot's distance (moveStarSystem)
  unit: number
}

export function createStarSystem (): StarSystem {
  const three = () => new Float64Array(3)
  const each = () => new Float64Array(3 * SYSTEM_MOST)
  return {
    written: '', count: 0, holes: false, mass: new Float64Array(SYSTEM_MOST), radius: new Float64Array(SYSTEM_MOST), look: new Int8Array(SYSTEM_MOST),
    taken: new Int8Array(SYSTEM_MOST), full: new Float64Array(SYSTEM_MOST), feeds: new Int8Array(SYSTEM_MOST).fill(FEEDS_NONE), steads: new Uint8Array(HOLES), place: each(), speed: each(), keptSpin: false, was: each(), moving: each(), centre: three(), centreMoving: three(),
    centreWas: three(), base: three(), drift: three(), moved: three(), goes: three(), jump: three(), leapt: three(), laidNow: false, clock: 0, owed: 0, step: 0, heavy: 0, kick: three(), apartWas: three(), apartKnown: false, laid: 0,
    pulls: {
      count: 0, far: 0, mass: new Float64Array(SYSTEM_MOST), radius: new Float64Array(SYSTEM_MOST), body: new Int8Array(SYSTEM_MOST), from: each(), move: each(),
      frames: new Float64Array(FRAME_FLOATS * SYSTEM_MOST), falls: each(), mainFrom: three(), mainMove: three(), mainSpeed: three()
    },
    unit: 0
  }
}

/** What `steads` (SystemHoles) says where the main body is no hole but the list's first row, with its own mass */
export const STANDS_FIRST = 2
/** Which hole of `steads` (SystemHoles) row `i` of the list stands in the stead of: STEAD_MAIN, STEAD_SECOND, or TAKEN_NONE for one on its orbit. */
export const steadOf = (list: readonly SystemBody[], i: number, steads: ArrayLike<number>) =>
  steads[0] === STANDS_FIRST ? (i === 0 ? STEAD_MAIN : TAKEN_NONE)
    : list[i].stead === 'main' && steads[0] > 0 ? STEAD_MAIN : list[i].stead === 'second' && steads[1] > 0 ? STEAD_SECOND : TAKEN_NONE

/** How far a body's surface lies from its middle as the list lays it, r_s of the hole: no nearer than one that holds itself up may have it. */
export const bodyRadius = (body: SystemBody) => Math.max(body.radius * SHADOW_RADII, LEAST_BODY * body.mass)

/** The place in `list` of what a body goes round, FEEDS_CENTRE for what stands at the centre: `holed` where that is a hole or what stands in its stead, else the first body. */
function goesRound (list: readonly SystemBody[], i: number, holed: boolean, steads: ArrayLike<number>) {
  const { round } = list[i]
  const named = round === '' ? -1 : list.findIndex(body => body.name === round)
  return named >= 0 && steadOf(list, named, steads) === TAKEN_NONE ? named : holed ? FEEDS_CENTRE : 0
}

// Whom each neighbour star of the list feeds: one that stands at the centre itself goes round none
function layFeeds (system: StarSystem, list: readonly SystemBody[]) {
  for (let i = 0; i < list.length; i++) {
    const own = list[i].face === 'donor' && steadOf(list, i, system.steads) === TAKEN_NONE && (system.holes || i > 0)
    system.feeds[i] = own ? goesRound(list, i, system.holes, system.steads) : FEEDS_NONE
    // (one that took another in keeps the size of both)
    if (system.look[i] === i && system.mass[i] === list[i].mass) system.full[i] = bodyRadius(list[i])
  }
}

/**
 * Whom body `i` feeds as the system stands (FEEDS_NONE for no one): what its look goes round, while that is there and both weigh. A
 * neighbour star with no one to feed is a star as any other.
 */
export function fedBy (system: StarSystem, i: number) {
  const fed = system.feeds[system.look[i]]
  if (fed === FEEDS_NONE || system.taken[i] !== TAKEN_NONE || !(system.mass[i] > 0) || fed === i) return FEEDS_NONE
  return fed === FEEDS_CENTRE || (system.taken[fed] === TAKEN_NONE && system.mass[fed] > 0) ? fed : FEEDS_NONE
}

// Holds each neighbour star in its lobe, which goes with the distance to what it feeds: what a Radius has past it runs over
function layLobes (system: StarSystem, heavy: number) {
  for (let i = 0; i < system.count; i++) {
    if (system.taken[i] !== TAKEN_NONE) continue
    const fed = fedBy(system, i)
    let radius = system.full[i]
    if (fed !== FEEDS_NONE) {
      let away = 0
      for (let c = 0; c < 3; c++) away += (now[6 * i + c] - (fed < 0 ? 0 : now[6 * fed + c])) ** 2
      const lobe = lobeShare(system.mass[i] / (fed < 0 ? heavy : system.mass[fed])) * Math.sqrt(away)
      radius = Math.min(radius, Math.max(lobe, LEAST_BODY * system.mass[i]))
    }
    system.radius[i] = radius
  }
}

/** Forgets the system, so the next frame lays it from its list again. */
export function clearStarSystem (system: StarSystem) {
  system.written = ''
  system.count = 0
  system.pulls.count = 0
  system.centre.fill(0)
  system.centreMoving.fill(0)
  system.centreWas.fill(0)
  system.kick.fill(0)
  system.moved.fill(0)
  system.goes.fill(0)
  system.jump.fill(0)
  system.leapt.fill(0)
  system.laidNow = false
  system.apartKnown = false
}

// ---- The centre's own law ----

// The bodies of the centre while a frame is stepped: how many of them there are, each one's law for bodyPull (its mass,
// its Schwarzschild radius, its spin and the unit axis it spins about), the radius it takes a body at, and where it
// stands and how it moves at the moment a pull is taken
let holes = 0
const holeLaw = [new Float64Array(6), new Float64Array(6)]
const holeTaken = new Float64Array(HOLES)
const holeAt = new Float64Array(3 * HOLES)
const holeSpeed = new Float64Array(3 * HOLES)
// The line from the main hole to the second as the frame ends, its length as it began over that at its end, the axis it
// turns about and how far it turned over the frame; the frame's length
const line = new Float64Array(3)
const turnAxis = new Float64Array(3)
const lineMove = new Float64Array(3)
const GAP = 0
const ANGLE = 1
const FRAME = 2
let pairMoves = false
// Whether a body moves on the pair's own metric, and whether its speed is Kerr's w
let onPair = false
let spinning = false
const row = new Float64Array(PAIR_ROW)
const pairBody = new Float64Array(6)
const pairOut = new Float64Array(4)
const pulled = new Float64Array(3)
const held = new Float64Array(4)
const turned = new Float64Array(2)
const clocks = new Float64Array(2)
const otherLaw = new Float64Array(6)

// The holes where they stand at the share `share` of the frame, and how fast each moves: their line turned about the
// frame's own axis and its length between the frame's two ends, each hole at the other's share of the mass from their
// centre, as companion.ts lays them
function placeHoles (share: number) {
  if (holes < 2) {
    holeAt.fill(0)
    holeSpeed.fill(0)
    return
  }
  const angle = pairMoves ? lineMove[ANGLE] * (share - 1) : 0
  const gap = pairMoves ? 1 + (lineMove[GAP] - 1) * (1 - share) : 1
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const rate = pairMoves ? lineMove[ANGLE] / lineMove[FRAME] : 0
  const closing = pairMoves ? (1 - lineMove[GAP]) / lineMove[FRAME] : 0
  const ax = turnAxis[0]
  const ay = turnAxis[1]
  const az = turnAxis[2]
  const x = line[0]
  const y = line[1]
  const z = line[2]
  const along = (ax * x + ay * y + az * z) * (1 - cos)
  const lx = (x * cos + (ay * z - az * y) * sin + ax * along) * gap
  const ly = (y * cos + (az * x - ax * z) * sin + ay * along) * gap
  const lz = (z * cos + (ax * y - ay * x) * sin + az * along) * gap
  const vx = rate * (ay * lz - az * ly) + lx / gap * closing
  const vy = rate * (az * lx - ax * lz) + ly / gap * closing
  const vz = rate * (ax * ly - ay * lx) + lz / gap * closing
  const second = holeLaw[0][0] / (holeLaw[0][0] + holeLaw[1][0])
  const first = second - 1
  holeAt[0] = first * lx
  holeAt[1] = first * ly
  holeAt[2] = first * lz
  holeAt[3] = second * lx
  holeAt[4] = second * ly
  holeAt[5] = second * lz
  holeSpeed[0] = first * vx
  holeSpeed[1] = first * vy
  holeSpeed[2] = first * vz
  holeSpeed[3] = second * vx
  holeSpeed[4] = second * vy
  holeSpeed[5] = second * vz
  if (!onPair) return
  // On the pair's metric: its row where they stand, each accelerated as on a circle at the turn's rate, as the stars'
  // row lays them (layPair of orbiters.ts)
  for (let k = 0; k < HOLES; k++) {
    const o = 3 * k
    const out = ax * holeAt[o] + ay * holeAt[o + 1] + az * holeAt[o + 2]
    for (let c = 0; c < 3; c++) {
      row[PAIR_PLACES + o + c] = holeAt[o + c]
      row[PAIR_SPEEDS + o + c] = holeSpeed[o + c]
      row[PAIR_FALLS + o + c] = -rate * rate * (holeAt[o + c] - turnAxis[c] * out)
    }
    const f = PAIR_FALLS + o
    row[PAIR_JERKS + o] = rate * (ay * row[f + 2] - az * row[f + 1])
    row[PAIR_JERKS + o + 1] = rate * (az * row[f] - ax * row[f + 2])
    row[PAIR_JERKS + o + 2] = rate * (ax * row[f + 1] - ay * row[f])
  }
}

// The frame's laws, laid before it is stepped: the centre's bodies, their turn over the frame, and which law moves a body
function layCentre (system: StarSystem, at: SystemHoles, tuning: OrbitTuning, elapsed: number) {
  holes = 0
  spinning = false
  if (system.holes) {
    for (let k = 0; k < HOLES; k++) {
      const mass = at.masses[k]
      if (!(mass > 0)) break
      const law = holeLaw[k]
      const sx = at.spins[3 * k]
      const sy = at.spins[3 * k + 1]
      const sz = at.spins[3 * k + 2]
      const spin = tuning.gravity > 0 ? Math.sqrt(sx * sx + sy * sy + sz * sz) : 0
      law[0] = mass
      law[1] = mass
      law[2] = spin
      law[3] = spin > 0 ? sx / spin : 0
      law[4] = spin > 0 ? sy / spin : 0
      law[5] = spin > 0 ? sz / spin : 0
      holeTaken[k] = at.taken[k]
      if (spin > 0) spinning = true
      holes++
    }
  } else {
    // With no hole the first body stands at the centre, and what reaches its surface becomes one with it (touching)
    const law = holeLaw[0]
    law.fill(0)
    law[0] = system.mass[0]
    law[1] = system.mass[0]
    holeTaken[0] = 0
    holes = 1
  }
  pairMoves = false
  onPair = false
  if (holes === HOLES) {
    const was = system.apartWas
    for (let c = 0; c < 3; c++) line[c] = at.places[3 + c] - at.places[c]
    const gap = Math.sqrt(line[0] * line[0] + line[1] * line[1] + line[2] * line[2])
    if (!(gap > 0)) {
      // The two in one place are one hole of both masses
      holeLaw[0][0] += holeLaw[1][0]
      holeLaw[0][1] = holeLaw[0][0]
      holes = 1
      system.apartKnown = false
      return
    }
    const gapWas = Math.sqrt(was[0] * was[0] + was[1] * was[1] + was[2] * was[2])
    const nx = was[1] * line[2] - was[2] * line[1]
    const ny = was[2] * line[0] - was[0] * line[2]
    const nz = was[0] * line[1] - was[1] * line[0]
    const sine = Math.sqrt(nx * nx + ny * ny + nz * nz)
    const moved = Math.sqrt((line[0] - was[0]) ** 2 + (line[1] - was[1]) ** 2 + (line[2] - was[2]) ** 2)
    // A line that moved faster than light is a cut, and the pair stands where it stands now through the frame
    pairMoves = system.apartKnown && elapsed !== 0 && gapWas > 0 && moved < Math.abs(elapsed)
    if (pairMoves) {
      turnAxis[0] = sine > 0 ? nx / sine : 0
      turnAxis[1] = sine > 0 ? ny / sine : 0
      turnAxis[2] = sine > 0 ? nz / sine : 0
      lineMove[GAP] = gapWas / gap
      lineMove[ANGLE] = sine > 0 ? Math.atan2(sine, was[0] * line[0] + was[1] * line[1] + was[2] * line[2]) : 0
      lineMove[FRAME] = elapsed
    } else {
      turnAxis.fill(0)
    }
    was.set(line)
    system.apartKnown = true
    // The pair's own metric moves a star where both pull at nature's knobs, and so a body (stepOrbiters' onPair)
    onPair = tuning.gravity === 1 && tuning.gravityFalloff === 2 && tuning.gravityRelativity === 1 &&
      (!spinning || (tuning.frameDrag === 1 && tuning.frameDragFalloff === 0))
    if (onPair) {
      row.fill(0)
      row[PAIR_LIGHT] = 1
      for (let k = 0; k < HOLES; k++) {
        const law = holeLaw[k]
        row[PAIR_SIZES + k] = law[1]
        // No nearer than its floor, where a body is the hole's: its light there is a thousandth of what it was (PAIR_FLOOR)
        holeTaken[k] = Math.max(holeTaken[k], PAIR_FLOOR * horizonRadius(law[2]) * law[1])
        row[PAIR_FLOORS + k] = holeTaken[k]
        for (let c = 0; c < 3; c++) row[PAIR_SPIN + 3 * k + c] = law[2] * law[3 + c]
      }
    }
  } else {
    system.apartKnown = false
  }
}

// Kerr's turn round spinning hole `k` of a body at (x, y, z) from it with the constants `held`: radians a unit of its s,
// Frame Drag's share of space's own turn and Relativity's of the rest (turnRate of orbiters.ts)
function turnOf (k: number, x: number, y: number, z: number, tuning: OrbitTuning) {
  const law = holeLaw[k]
  const size = law[1]
  kerrTurn(x / size, y / size, z / size, law[3], law[4], law[5], law[2], held, turned)
  const away = Math.sqrt(x * x + y * y + z * z)
  const drag = tuning.frameDragFalloff === 0 ? tuning.frameDrag : tuning.frameDrag * Math.pow(SHADOW_RADII * size / Math.max(away, size), tuning.frameDragFalloff)
  return (drag * turned[0] + tuning.gravityRelativity * turned[1]) / size
}

// ---- The rates of the whole system ----

const SIZE = 6 * SYSTEM_MOST
// Each body's clock against the camera's (Far Clock's share of it), how far the nearest that pulls it stands and what they
// all pull it with, as the rates were last worked out: what weighs nothing bounds no step, wherever it stands
const pace = new Float64Array(SYSTEM_MOST)
const nearest = new Float64Array(SYSTEM_MOST)
const strain = new Float64Array(SYSTEM_MOST)
// The frame's own: Far Clock, a growing space's push and its well's lift, and the first body that moves (1 with no hole)
const frame = new Float64Array(3)
// Each body's own frame, which its pull on the others is worked out in: per hole the unit way from it and how much longer
// than the coordinates' a length along it is there, 1 / sqrt(1 - r_s / r) less 1, at Far Clock's share; then its velocity
// in the frame of who stands still there; then where the centre stands in its own
const frames = new Float64Array(FRAME_FLOATS * SYSTEM_MOST)
// How fast the centre's velocity changes for each body, which what rests in the scene is carried back by
const falls = new Float64Array(3 * SYSTEM_MOST)
// What the holes give each body by the camera's clock, three numbers each, and how far it stands from the centre, squared
const given = new Float64Array(3 * SYSTEM_MOST)
const range = new Float64Array(SYSTEM_MOST)
const FAR = 0
const PUSH = 1
const LIFT = 2
let first = 0

// The vector `at` read in the lengths of who stands still at body `j` (S, the root of the space's metric there), in place;
// and back
function stretch (frames: ArrayLike<number>, j: number, at: Float64Array) {
  for (let k = 0; k < HOLES; k++) {
    const o = FRAME_FLOATS * j + 4 * k
    const longer = frames[o + 3]
    if (longer === 0) continue
    const along = longer * (frames[o] * at[0] + frames[o + 1] * at[1] + frames[o + 2] * at[2])
    at[0] += along * frames[o]
    at[1] += along * frames[o + 1]
    at[2] += along * frames[o + 2]
  }
}
function unstretch (frames: ArrayLike<number>, j: number, at: Float64Array) {
  for (let k = HOLES - 1; k >= 0; k--) {
    const o = FRAME_FLOATS * j + 4 * k
    const longer = frames[o + 3]
    if (longer === 0) continue
    const along = longer / (1 + longer) * (frames[o] * at[0] + frames[o + 1] * at[1] + frames[o + 2] * at[2])
    at[0] -= along * frames[o]
    at[1] -= along * frames[o + 1]
    at[2] -= along * frames[o + 2]
  }
}

// Lays the frame of body `j` of `state` (frames)
function layFrame (j: number, state: Float64Array) {
  const o = FRAME_FLOATS * j
  const p = 6 * j
  for (let k = 0; k < HOLES; k++) {
    if (k >= holes) {
      frames[o + 4 * k + 3] = 0
      continue
    }
    const h = 3 * k
    const fx = state[p] - holeAt[h]
    const fy = state[p + 1] - holeAt[h + 1]
    const fz = state[p + 2] - holeAt[h + 2]
    const away = Math.max(Math.sqrt(fx * fx + fy * fy + fz * fz), 1e-12)
    const size = holeLaw[k][1]
    frames[o + 4 * k] = fx / away
    frames[o + 4 * k + 1] = fy / away
    frames[o + 4 * k + 2] = fz / away
    frames[o + 4 * k + 3] = frame[FAR] * (1 / Math.sqrt(Math.max(1 - size / Math.max(away, holeTaken[k]), 1e-6)) - 1)
  }
  for (let c = 0; c < 3; c++) {
    velocity[c] = state[p + 3 + c]
    apart[c] = -state[p + c]
  }
  stretch(frames, j, velocity)
  stretch(frames, j, apart)
  const speedSq = velocity[0] * velocity[0] + velocity[1] * velocity[1] + velocity[2] * velocity[2]
  const onPlace = frame[FAR] / (Math.sqrt(1 + frame[FAR] * speedSq) + 1) * (velocity[0] * apart[0] + velocity[1] * apart[1] + velocity[2] * apart[2])
  for (let c = 0; c < 3; c++) {
    frames[o + FRAME_SPEED + c] = velocity[c]
    frames[o + FRAME_CENTRE + c] = apart[c] + velocity[c] * onPlace
  }
}

/**
 * The pull of a body `mass` heavy on one at (x, y, z) from it that moves at (wx, wy, wz) there, into `out`: bodyPull with
 * what the body's own well does to a clock. The speed a body of the system, a star and the field's matter keep is by a clock
 * the holes' wells slow and the bodies' do not, w = N u with N^2 = 1 - r_s / r, so a planet and the moon in its well fall
 * round the hole alike, and the well stands in the pull: d w / d tau' = N^2 A(w / N) + w (w . grad) ln N, the camera's clock
 * at Far Clock's share. Counted in the moon's own pace instead, the hole pulled a moon 1 - N^2 less than its planet, which
 * threw one 0.3 r_s from a planet of 0.01 off within 40 turns 14 r_s from the hole.
 */
function pullInWell (mass: number, far: number, tuning: OrbitTuning, x: number, y: number, z: number, wx: number, wy: number, wz: number, out: Float64Array) {
  const away = Math.max(Math.sqrt(x * x + y * y + z * z), 1e-12)
  const root = Math.sqrt(Math.max(1 - mass / away, LEAST_PACE))
  const well = 1 + far * (root - 1)
  otherLaw[0] = mass
  otherLaw[1] = mass
  bodyPull(x, y, z, wx / well, wy / well, wz / well, otherLaw, held, tuning, out)
  const along = far * mass / (2 * away * away * away * root * well) * (x * wx + y * wy + z * wz)
  out[0] = out[0] * well * well + wx * along
  out[1] = out[1] * well * well + wy * along
  out[2] = out[2] * well * well + wz * along
}

/**
 * The pull of body `j` of the system, `mass` heavy, on one `apart` from it that moves at `velocity` by its own clock (the
 * coordinates' own, three numbers each, written over), into `pulled`, by that clock: bodyPull in the body's own frame. A
 * place at one moment of the camera's stands in the frame of a body moving at U (its own speed there) at x' = X + U (U . X)
 * / (gamma + 1), X its place in the lengths there; a speed w at w + U (U . w) / (gamma + 1) - U gamma_w; and what pulls it
 * there, A', pulls it here with A' + U (U . A') / (gamma + 1) + U A'_0, A'_0 = A' . w' / w'_0 the rate of its own time.
 * Light's square is 1 / Far Clock (`far`): where every body keeps time by its own clock their frames are the
 * coordinates'. The share `beside` of what it would pull one with that stood at the centre and moved alike is taken away:
 * what goes round the holes falls with them, so of a far body only the tide is left there, whatever the speed (taken at rest
 * at the centre, a body 800 r_s off sent a circle of 20 r_s round the hole to an eccentricity of 0.08, its tide to 0.004).
 * The step's bodies pull by the same function (systemDraw of step_system.ts, the mirror row systemPush).
 */
export function pullIn (
  frames: ArrayLike<number>, j: number, mass: number, far: number, tuning: OrbitTuning, apart: Float64Array, velocity: Float64Array, beside: number, pulled: Float64Array
) {
  const o = FRAME_FLOATS * j + FRAME_SPEED
  stretch(frames, j, apart)
  stretch(frames, j, velocity)
  const ux = frames[o]
  const uy = frames[o + 1]
  const uz = frames[o + 2]
  const gamma = Math.sqrt(1 + far * (ux * ux + uy * uy + uz * uz))
  const fold = far / (gamma + 1)
  const onPlace = fold * (ux * apart[0] + uy * apart[1] + uz * apart[2])
  const across = ux * velocity[0] + uy * velocity[1] + uz * velocity[2]
  const x = apart[0] + ux * onPlace
  const y = apart[1] + uy * onPlace
  const z = apart[2] + uz * onPlace
  const time = Math.sqrt(1 + far * (velocity[0] * velocity[0] + velocity[1] * velocity[1] + velocity[2] * velocity[2]))
  const onSpeed = fold * across - time
  const wx = velocity[0] + ux * onSpeed
  const wy = velocity[1] + uy * onSpeed
  const wz = velocity[2] + uz * onSpeed
  pullInWell(mass, far, tuning, x, y, z, wx, wy, wz, pulled)
  if (beside > 0) {
    const c = FRAME_FLOATS * j + FRAME_CENTRE
    pullInWell(mass, far, tuning, frames[c], frames[c + 1], frames[c + 2], wx, wy, wz, centred)
    pulled[0] -= beside * centred[0]
    pulled[1] -= beside * centred[1]
    pulled[2] -= beside * centred[2]
  }
  const back = fold * (ux * pulled[0] + uy * pulled[1] + uz * pulled[2]) + far * (pulled[0] * wx + pulled[1] * wy + pulled[2] * wz) / (gamma * time - far * across)
  pulled[0] += ux * back
  pulled[1] += uy * back
  pulled[2] += uz * back
  unstretch(frames, j, pulled)
}
const apart = new Float64Array(3)
const velocity = new Float64Array(3)
const centred = new Float64Array(3)
// Each body's speed as the frame began (layPulls)
const speedWas = new Float64Array(3 * SYSTEM_MOST)

/**
 * How much of what is `from` from the centre rests in the scene and not beside the holes, a body standing `off` from it (both
 * squared): what goes round the holes within the body falls with them, by its pull there (pullIn's `beside`, 1 less this);
 * what stands farther out is carried back by the centre's own fall. The two are one by Newton's law, and part by some r_s / r
 * of it, the centre's place coming of the bodies' own (placeCentre), and by more where the system's clock is not the
 * matter's.
 */
export const farShare = (from: number, off: number) => (from > 0 ? from / (from + off) : 0)

/**
 * The rates of `state` (each body's place and speed from the centre) by the camera's clock, at the share `share` of the
 * frame, into `out` from `to`: every body moved by the holes, by as much of that as the centre is moved back with, and by
 * each other body less what that one pulls the centre with, so of two that stand side by side only the tide is left.
 */
function rates (system: StarSystem, share: number, state: Float64Array, tuning: OrbitTuning, out: Float64Array, to: number) {
  const { count, mass, taken } = system
  const far = frame[FAR]
  placeHoles(share)
  let heavy = 0
  for (let k = 0; k < holes; k++) heavy += holeLaw[k][0]
  for (let i = first; i < count; i++) {
    const o = 6 * i
    if (taken[i] !== TAKEN_NONE) {
      out.fill(0, to + o, to + o + 6)
      continue
    }
    const x = state[o]
    const y = state[o + 1]
    const z = state[o + 2]
    const ux = state[o + 3]
    const uy = state[o + 4]
    const uz = state[o + 5]
    let near = Infinity
    let gx = 0
    let gy = 0
    let gz = 0
    let mx = ux
    let my = uy
    let mz = uz
    // How fast its own clock runs, and how much of its s a unit of the camera's time is
    let own = 1
    let sigma = 1
    for (let k = 0; k < holes; k++) {
      const h = 3 * k
      near = Math.min(near, Math.sqrt((x - holeAt[h]) ** 2 + (y - holeAt[h + 1]) ** 2 + (z - holeAt[h + 2]) ** 2))
    }
    nearest[i] = near
    if (onPair) {
      for (let c = 0; c < 6; c++) pairBody[c] = state[o + c]
      pairMotion(row, pairBody, pairOut)
      own = 1 + far * (pairOut[3] - 1)
      sigma = own
      gx = pairOut[0]
      gy = pairOut[1]
      gz = pairOut[2]
    } else {
      // Each hole's own law, as stepOrbiters sums them: a hole that does not spin pulls by the body's own time, one that
      // spins by Kerr's s, which runs at Sigma / r^2 of it
      let run = 1
      let clock = 1
      let sx = 0
      let sy = 0
      let sz = 0
      for (let k = 0; k < holes; k++) {
        const law = holeLaw[k]
        const h = 3 * k
        const size = law[1]
        const spin = law[2]
        const fx = x - holeAt[h]
        const fy = y - holeAt[h + 1]
        const fz = z - holeAt[h + 2]
        const wx = ux - holeSpeed[h]
        const wy = uy - holeSpeed[h + 1]
        const wz = uz - holeSpeed[h + 2]
        const away = Math.max(Math.sqrt(fx * fx + fy * fy + fz * fz), 1e-12)
        let pass = 1
        if (spin > 0) {
          const ax = law[3]
          const ay = law[4]
          const az = law[5]
          kerrHeld(fx / size, fy / size, fz / size, wx, wy, wz, ax, ay, az, spin, held)
          bodyPull(fx, fy, fz, 0, 0, 0, law, held, tuning, pulled)
          const rate = turnOf(k, fx, fy, fz, tuning)
          sx += pulled[0] + rate * (ay * wz - az * wy)
          sy += pulled[1] + rate * (az * wx - ax * wz)
          sz += pulled[2] + rate * (ax * wy - ay * wx)
          mx += rate * (ay * fz - az * fy)
          my += rate * (az * fx - ax * fz)
          mz += rate * (ax * fy - ay * fx)
          const lean = 0.5 * spin * size * (fx * ax + fy * ay + fz * az) / (away * away)
          run *= 1 + tuning.gravityRelativity * lean * lean
          if (far > 0) {
            kerrClock(fx / size, fy / size, fz / size, ax, ay, az, spin, held, clocks)
            pass = Math.max(clocks[0], LEAST_PACE)
          }
        } else {
          bodyPull(fx, fy, fz, wx, wy, wz, law, held, tuning, pulled)
          gx += pulled[0]
          gy += pulled[1]
          gz += pulled[2]
          const lift = k === 0 ? frame[LIFT] : 0
          if (far > 0 && size > 0) {
            const at = Math.max(away, holeTaken[k])
            const climb = Math.max(lift > 0 ? holeWell(at / size, lift) : 1 - size / at, LEAST_PACE)
            const along = (fx * wx + fy * wy + fz * wz) / away
            const alongSq = along * along
            const turn = (PHOTON_SPHERE + lift) * size
            pass = ownPace(climb, lift > 0 && away < turn ? alongSq * turn / (lift * size) : alongSq, Math.max(wx * wx + wy * wy + wz * wz - alongSq, 0))
          }
        }
        clock *= 1 + far * (pass - 1)
      }
      // Two holes' clocks count the slowing of its speed twice (paceAt of orbiters.ts)
      if (holes === HOLES) clock /= 1 + far * (1 / Math.sqrt(1 + ux * ux + uy * uy + uz * uz) - 1)
      // A growing space's push away from a lone still hole
      gx += frame[PUSH] * x
      gy += frame[PUSH] * y
      gz += frame[PUSH] * z
      own = clock
      sigma = clock / run
      gx = gx * run + sx
      gy = gy * run + sy
      gz = gz * run + sz
    }
    pace[i] = own
    range[i] = x * x + y * y + z * z
    given[3 * i] = gx * sigma
    given[3 * i + 1] = gy * sigma
    given[3 * i + 2] = gz * sigma
    out[to + o] = mx * sigma
    out[to + o + 1] = my * sigma
    out[to + o + 2] = mz * sigma
  }
  // Each heavy one's own frame, and how the centre's velocity changes for it: as much as the body's does by the holes' pull,
  // by the masses (placeCentre); a centre of no mass falls with its pull
  for (let j = first; j < count; j++) {
    if (taken[j] !== TAKEN_NONE || !(mass[j] > 0)) continue
    layFrame(j, state)
    if (!(heavy > 0)) {
      for (let c = 0; c < 3; c++) {
        apart[c] = -state[6 * j + c]
        velocity[c] = 0
      }
      pullIn(frames, j, mass[j], far, tuning, apart, velocity, 0, pulled)
    }
    for (let c = 0; c < 3; c++) falls[3 * j + c] = heavy > 0 ? -mass[j] / heavy * given[3 * j + c] * pace[j] : pulled[c]
  }
  for (let i = first; i < count; i++) {
    if (taken[i] !== TAKEN_NONE) continue
    const o = 6 * i
    // What the holes give it, and as much of it again as the body weighs of the centre, which it pulls the other way
    const back = heavy > 0 ? 1 + mass[i] / heavy : 1
    const own = pace[i]
    let gx = given[3 * i] * back
    let gy = given[3 * i + 1] * back
    let gz = given[3 * i + 2] * back
    // Each other body's pull on it, by the same law, by its own time, whose rate the scene's fall goes by twice
    const timeSq = 1 + far * (state[o + 3] * state[o + 3] + state[o + 4] * state[o + 4] + state[o + 5] * state[o + 5])
    for (let j = first; j < count; j++) {
      if (j === i || taken[j] !== TAKEN_NONE || !(mass[j] > 0)) continue
      const p = 6 * j
      for (let c = 0; c < 3; c++) {
        apart[c] = state[o + c] - state[p + c]
        velocity[c] = state[o + 3 + c]
      }
      nearest[i] = Math.min(nearest[i], Math.sqrt(apart[0] * apart[0] + apart[1] * apart[1] + apart[2] * apart[2]))
      const rests = farShare(range[i], range[j])
      pullIn(frames, j, mass[j], far, tuning, apart, velocity, 1 - rests, pulled)
      gx += (pulled[0] - rests * timeSq * falls[3 * j]) * own
      gy += (pulled[1] - rests * timeSq * falls[3 * j + 1]) * own
      gz += (pulled[2] - rests * timeSq * falls[3 * j + 2]) * own
    }
    out[to + o + 3] = gx
    out[to + o + 4] = gy
    out[to + o + 5] = gz
    strain[i] = Math.sqrt(gx * gx + gy * gy + gz * gz)
  }
}

// The centre's velocity as the frame's steps begin, and what of its change over them no pull gave (settleMeetings)
const movingWas = new Float64Array(3)
const struck = new Float64Array(3)
// What the masses alone leave of the centre's fall, for each unit of the bodies' falls together
const unfallen = new Float64Array(3)
const draws = (system: StarSystem, j: number) => system.taken[j] === TAKEN_NONE && system.mass[j] > 0
const fallOf = (j: number) => Math.sqrt(falls[3 * j] * falls[3 * j] + falls[3 * j + 1] * falls[3 * j + 1] + falls[3 * j + 2] * falls[3 * j + 2])

// What the bodies pull matter with, laid as the frame ends: each one's own frame, and the centre's fall for it, where the
// middle of the frame has them, so what they pull through it is as true to it as its square; with no hole the body at the
// centre pulls too, whose frame is the centre's own. The falls together are the change of the centre's velocity over the
// `lived` of the frame's steps, each taking its share of what the masses alone leave of it (some v^2 / c^2 of it on an
// ellipse), so what rests in the scene rests there however long the bodies go round. `tried` holds the middle, which
// nothing reads after a frame
function layPulls (system: StarSystem, far: number, tuning: OrbitTuning, lived: number) {
  const { pulls } = system
  pulls.count = 0
  pulls.far = far
  for (let i = 0; i < 3 * system.count; i++) {
    const at = 6 * Math.floor(i / 3) + i % 3
    tried[at] = 0.5 * (system.was[i] + system.place[i])
    tried[at + 3] = 0.5 * (speedWas[i] + system.speed[i])
  }
  rates(system, 0.5, tried, tuning, slopes, SIZE)
  let strong = 0
  for (let j = first; j < system.count; j++) if (draws(system, j)) strong += fallOf(j)
  for (let c = 0; c < 3; c++) {
    let whole = 0
    for (let j = first; j < system.count; j++) if (draws(system, j)) whole += falls[3 * j + c]
    unfallen[c] = lived !== 0 && strong > 0 ? ((system.centreMoving[c] - movingWas[c] - struck[c]) / lived - whole) / strong : 0
  }
  for (let i = 0; i < system.count; i++) {
    if (system.taken[i] !== TAKEN_NONE) continue
    const n = pulls.count++
    const heavy = i >= first && system.mass[i] > 0
    pulls.mass[n] = system.mass[i]
    pulls.radius[n] = system.radius[i]
    pulls.body[n] = i
    for (let c = 0; c < 3; c++) {
      pulls.from[3 * n + c] = system.was[3 * i + c]
      pulls.move[3 * n + c] = system.place[3 * i + c] - system.was[3 * i + c]
      pulls.falls[3 * n + c] = heavy ? falls[3 * i + c] + unfallen[c] * fallOf(i) : 0
    }
    for (let f = 0; f < FRAME_FLOATS; f++) pulls.frames[FRAME_FLOATS * n + f] = heavy ? frames[FRAME_FLOATS * i + f] : 0
  }
  placeHoles(0)
  for (let c = 0; c < 3; c++) pulls.mainFrom[c] = holeAt[c]
  placeHoles(1)
  for (let c = 0; c < 3; c++) {
    pulls.mainMove[c] = holeAt[c] - pulls.mainFrom[c]
    pulls.mainSpeed[c] = holeSpeed[c]
  }
}

/**
 * What the system's bodies add to the motion of matter counted from the centre, `at` its place there and its speed by its
 * own clock (six numbers), at the share `share` of the frame, by that clock into `out`: each one's pull less the centre's
 * fall (pullIn, farShare). `pace` is how fast the system's clock runs against the matter's: 0 where the bodies stand still
 * and the centre with them, which then falls for nothing far off, and what goes round the holes feels their tide still.
 */
export function drawAt (pulls: SystemPulls, share: number, at: ArrayLike<number>, pace: number, tuning: OrbitTuning, out: Float64Array) {
  const from = at[0] * at[0] + at[1] * at[1] + at[2] * at[2]
  const back = pace * pace * (1 + pulls.far * (at[3] * at[3] + at[4] * at[4] + at[5] * at[5]))
  let gx = 0
  let gy = 0
  let gz = 0
  for (let j = 0; j < pulls.count; j++) {
    if (!(pulls.mass[j] > 0)) continue
    const p = 3 * j
    // How far it stands from the centre is the middle of the frame's, as its own frame and its fall are (layPulls)
    let off = 0
    for (let c = 0; c < 3; c++) {
      apart[c] = at[c] - pulls.from[p + c] - pulls.move[p + c] * share
      velocity[c] = at[3 + c]
      off += (pulls.from[p + c] + 0.5 * pulls.move[p + c]) ** 2
    }
    // (the body at a centre with no hole pulls nothing there)
    const rests = off > 0 ? farShare(from, off) : 1
    pullIn(pulls.frames, j, pulls.mass[j], pulls.far, tuning, apart, velocity, 1 - rests, pulled)
    gx += pulled[0] - rests * back * pulls.falls[p]
    gy += pulled[1] - rests * back * pulls.falls[p + 1]
    gz += pulled[2] - rests * back * pulls.falls[p + 2]
  }
  out[0] = gx
  out[1] = gy
  out[2] = gz
}

/**
 * A motion counted beside the centre, u in light's speed as who stands still there has it, as the scene has it, in place: a
 * boost by (gx, gy, gz), the centre's velocity in light's (systemSeen of step_system.ts, its twin: the mirror row systemSeen).
 */
export function systemSeen (motion: Float64Array, gx: number, gy: number, gz: number) {
  const gamma = 1 / Math.sqrt(Math.max(1 - gx * gx - gy * gy - gz * gz, 1e-6))
  const along = gamma * gamma / (gamma + 1) * (gx * motion[0] + gy * motion[1] + gz * motion[2]) +
    gamma * Math.sqrt(1 + motion[0] * motion[0] + motion[1] * motion[1] + motion[2] * motion[2])
  motion[0] += gx * along
  motion[1] += gy * along
  motion[2] += gz * along
}

/**
 * How much of a clock's pace, squared, the wells of all the bodies leave at `at` from the centre where the frame ends, which
 * light climbs out of beside the holes' (systemWells of step_system.ts, its twin: the mirror row systemWells).
 */
export function systemWells (pulls: SystemPulls, at: ArrayLike<number>) {
  let climb = 1
  for (let j = 0; j < pulls.count; j++) {
    let away = 0
    for (let c = 0; c < 3; c++) away += (at[c] - pulls.from[3 * j + c] - pulls.move[3 * j + c]) ** 2
    climb *= Math.max(1 - pulls.mass[j] / Math.max(Math.sqrt(away), pulls.radius[j], 1e-9), LEAST_CLIMB)
  }
  return climb
}

/**
 * What the orbiting stars read of the system `system` (StarDraw of orbiters.ts), made once with the scene and laid before they
 * are stepped: `grown` is how many times the main hole has grown (pair.growth), whose Schwarzschild radius the stars count
 * in, `pace` how fast the system's clock runs against theirs, and `shown` how fast against the picture's (Orbit Speed).
 */
export function createStarDraw (system: StarSystem): StarDraw & { grown: number, pace: number, shown: number } {
  const from = new Float64Array(6)
  const { pulls } = system
  const lay = (share: number, at: Float64Array, grown: number) => {
    for (let c = 0; c < 3; c++) {
      from[c] = at[c] * grown + pulls.mainFrom[c] + pulls.mainMove[c] * share
      from[3 + c] = at[3 + c]
    }
  }
  const drawn = {
    grown: 1,
    pace: 1,
    shown: 1,
    draw: (share: number, at: Float64Array, tuning: OrbitTuning, out: Float64Array) => {
      lay(share, at, drawn.grown)
      drawAt(pulls, share, from, drawn.pace, tuning, out)
      for (let c = 0; c < 3; c++) out[c] *= drawn.grown
    },
    takes: (at: Float64Array) => {
      lay(1, at, drawn.grown)
      for (let j = 0; j < pulls.count; j++) {
        let away = 0
        for (let c = 0; c < 3; c++) away += (from[c] - pulls.from[3 * j + c] - pulls.move[3 * j + c]) ** 2
        if (away < pulls.radius[j] * pulls.radius[j]) return true
      }
      return false
    },
    seen: (at: Float64Array, motion: Float64Array) => {
      lay(1, at, drawn.grown)
      systemSeen(motion, system.goes[0] * drawn.shown, system.goes[1] * drawn.shown, system.goes[2] * drawn.shown)
      return systemWells(pulls, from)
    }
  }
  return drawn
}

// ---- The steps (Dormand and Prince 1980, the fifth order's own step with the fourth's for its error) ----

const slopes = new Float64Array(PRINCE_STAGES * SIZE)
const now = new Float64Array(SIZE)
const tried = new Float64Array(SIZE)
// The first step tried, as a share of the time the most strained body falls to its nearest in
const STEP_FIRST = 0.02

// The error of the step just tried, as a multiple of what it may be
function errorOf (system: StarSystem, step: number) {
  let worst = 0
  for (let i = first; i < system.count; i++) {
    if (system.taken[i] !== TAKEN_NONE) continue
    const o = 6 * i
    const placeScale = Math.max(nearest[i], 1e-9) * STEP_ERROR
    const speedScale = Math.max(Math.sqrt(strain[i] * nearest[i]), 1e-9) * STEP_ERROR
    for (let c = 0; c < 6; c++) {
      let error = 0
      for (let s = 0; s < PRINCE_STAGES; s++) error += PRINCE_ERRORS[s] * slopes[s * SIZE + o + c]
      worst = Math.max(worst, Math.abs(error * step) / (c < 3 ? placeScale : speedScale))
    }
  }
  return worst
}

// How far along the straight line from (x, y, z) to (tx, ty, tz) a point first comes within `reach` of the origin, as a
// share of it, or -1 (sphereMet of orbiters.ts)
const moveTold = new Float64Array(8)
function met (x: number, y: number, z: number, tx: number, ty: number, tz: number, reach: number) {
  if (!(reach > 0)) return -1
  moveTold[0] = x
  moveTold[1] = y
  moveTold[2] = z
  moveTold[3] = tx
  moveTold[4] = ty
  moveTold[5] = tz
  moveTold[6] = reach
  sphereMet(moveTold)
  return moveTold[7]
}

// ---- The centre's place, and what a body's end leaves ----

// The sums of the bodies' masses, and of their places and their speeds by the camera's clock, each as heavy as it is:
// the speeds from the first stage's slopes, which stand where the state does
const sums = new Float64Array(7)
function sumBodies (system: StarSystem) {
  sums.fill(0)
  for (let i = first; i < system.count; i++) {
    if (system.taken[i] !== TAKEN_NONE) continue
    const mass = system.mass[i]
    sums[6] += mass
    for (let c = 0; c < 3; c++) {
      sums[c] += mass * now[6 * i + c]
      sums[3 + c] += mass * slopes[6 * i + c]
    }
  }
}

// The centre's place and velocity, which the bodies' and the straight motion of them all give
function placeCentre (system: StarSystem) {
  sumBodies(system)
  const whole = Math.max(system.heavy + sums[6], 1e-300)
  for (let c = 0; c < 3; c++) {
    system.centre[c] = system.base[c] + system.drift[c] * system.clock - sums[c] / whole
    system.centreMoving[c] = system.drift[c] - sums[3 + c] / whole
  }
}

// The straight motion of them all laid anew, the centre staying where it stands and moving as it does: after a mass, a
// speed or a body changed
function holdCentre (system: StarSystem) {
  sumBodies(system)
  const whole = Math.max(system.heavy + sums[6], 1e-300)
  for (let c = 0; c < 3; c++) {
    system.drift[c] = system.centreMoving[c] + sums[3 + c] / whole
    system.base[c] = system.centre[c] + sums[c] / whole - system.drift[c] * system.clock
  }
}

// Ends body `i`, taken by `by`
function end (system: StarSystem, i: number, by: number) {
  system.taken[i] = by
  system.mass[i] = 0
  system.radius[i] = system.full[i] = 0
  now.fill(0, 6 * i, 6 * i + 6)
}

/**
 * What met what over the step just taken, from `tried` (where it began) to `now`: a body that came to a hole's surface of
 * no return is the hole's, which goes on with their common motion, and two bodies whose surfaces touched are one. Returns
 * whether any did.
 */
function settleMeetings (system: StarSystem, shareFrom: number, shareTo: number) {
  const { count, taken, mass, radius, look } = system
  let changed = false
  // Each hole where it stood as the step began, then as it ended
  placeHoles(shareFrom)
  for (let k = 0; k < 6; k++) holesFrom[k] = holeAt[k]
  placeHoles(shareTo)
  for (let i = first; i < count; i++) {
    if (taken[i] !== TAKEN_NONE) continue
    const o = 6 * i
    for (let k = 0; k < holes; k++) {
      const h = 3 * k
      if (met(
        tried[o] - holesFrom[h], tried[o + 1] - holesFrom[h + 1], tried[o + 2] - holesFrom[h + 2],
        now[o] - holeAt[h], now[o + 1] - holeAt[h + 1], now[o + 2] - holeAt[h + 2],
        // (a body's surface is met by the other's, a horizon by its middle)
        holeTaken[k] + (standing[k] > 0 ? radius[i] : 0)
      ) < 0) continue
      // The hole keeps their common motion, and its own mass, and so does a body in its stead
      const share = mass[i] / Math.max(system.heavy + mass[i], 1e-300)
      for (let c = 0; c < 3; c++) {
        system.centreMoving[c] += share * slopes[o + c]
        struck[c] += share * slopes[o + c]
      }
      end(system, i, 1 + k)
      changed = true
      break
    }
  }
  for (let i = 0; i < count; i++) {
    if (taken[i] !== TAKEN_NONE) continue
    for (let j = Math.max(i + 1, first); j < count; j++) {
      if (taken[j] !== TAKEN_NONE) continue
      const o = 6 * i
      const p = 6 * j
      if (met(
        tried[p] - tried[o], tried[p + 1] - tried[o + 1], tried[p + 2] - tried[o + 2], now[p] - now[o], now[p + 1] - now[o + 1], now[p + 2] - now[o + 2],
        radius[i] + radius[j]
      ) < 0) continue
      const whole = mass[i] + mass[j]
      const share = whole > 0 ? mass[j] / whole : 0.5
      if (mass[j] > mass[i]) look[i] = look[j]
      radius[i] = system.full[i] = Math.max(Math.cbrt(radius[i] ** 3 + radius[j] ** 3), LEAST_BODY * whole)
      for (let c = 0; c < 6; c++) joined[c] = share * (now[p + c] - now[o + c])
      end(system, j, TAKEN_BODY + i)
      mass[i] = whole
      if (i >= first) {
        for (let c = 0; c < 6; c++) now[o + c] += joined[c]
      } else {
        // It joined the body at the centre, which every other is counted from: the count goes on from the two's middle
        system.heavy = whole
        holeLaw[0][0] = whole
        holeLaw[0][1] = whole
        for (let other = first; other < count; other++) {
          if (taken[other] === TAKEN_NONE) for (let c = 0; c < 6; c++) now[6 * other + c] -= joined[c]
        }
        for (let c = 0; c < 3; c++) {
          system.centre[c] += joined[c]
          system.centreMoving[c] += joined[3 + c]
          struck[c] += joined[3 + c]
        }
      }
      changed = true
    }
  }
  return changed
}
const holesFrom = new Float64Array(3 * HOLES)
// Whether a body of the list stands in each hole's stead
const standing = new Uint8Array(HOLES)
const joined = new Float64Array(6)

// ---- Laying a list on its orbits ----

// A body with those that go round it, as they stand about it: their mass, their pull by Pull Falloff's law, where each
// stands and moves from it, and where their common centre of mass does
interface Laid {
  mass: number
  strength: number
  bodies: { place: number, at: number[] }[]
  middle: number[]
}

const plane = new Float64Array(9)

/**
 * Where a body of `list` stands and moves about what it goes round, whose pull with its own is `strength` r^-Pull Falloff:
 * at its phase on the ellipse, the parabola or the hyperbola of its closest approach and eccentricity, with the energy
 * and the angular momentum the law of gravity gives an orbit that turns back there (potential of orbiters.ts).
 */
function orbitOf (body: SystemBody, strength: number, tuning: OrbitTuning) {
  const { eccentricity } = body
  const power = tuning.gravityFalloff
  const relativity = Math.max(tuning.gravityRelativity, 0)
  const near = body.closest * SHADOW_RADII
  const phase = body.phase * DEGREE
  const r = near * (1 + eccentricity) / (1 + eccentricity * Math.cos(phase))
  let momentumSq: number
  let energy: number
  if (eccentricity < 1) {
    const farthest = near * (1 + eccentricity) / (1 - eccentricity)
    momentumSq = turningMomentum(near, farthest, strength, power, relativity)
    energy = potential(farthest, momentumSq, strength, power, relativity)
  } else {
    // A passage: Newton's energy of that eccentricity, G M (e - 1) / (2 r_p), and the momentum that turns it back there
    energy = 0.5 * (eccentricity - 1) * strength * Math.pow(near, 1 - power)
    const still = potential(near, 0, strength, power, relativity)
    const turning = potential(near, 1, strength, power, relativity) - still
    momentumSq = turning > 0 ? Math.max((energy - still) / turning, 0) : 2 * near * near * Math.max(energy - still, 0)
  }
  const across = Math.sqrt(momentumSq) / r
  const outward = Math.sign(Math.sin(phase)) * Math.sqrt(Math.max(2 * (energy - potential(r, momentumSq, strength, power, relativity)), 0))
  tiltPlane(body.tilt, body.node, plane)
  const angle = (body.turn + body.phase) * DEGREE
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const at = [0, 0, 0, 0, 0, 0]
  for (let c = 0; c < 3; c++) {
    const out = cos * plane[c] + sin * plane[3 + c]
    const side = cos * plane[3 + c] - sin * plane[c]
    at[c] = r * out
    at[3 + c] = outward * out + across * side
  }
  return at
}

/**
 * The place and speed `own` of a body counted from one it goes with, in the frame of that one, which moves at `at` (its
 * place and speed from what they both go round), as the coordinates have them, counted from it: pullIn's frame turned
 * back, x = S^-1 (x' - U (U . x') / (gamma (gamma + 1))), and its speed carried by U. `bent` where they go round the
 * centre, whose space is longer along the radius; `well` is how fast its clock runs in the wells of those it goes with, by
 * which its speed is kept (pullInWell).
 */
function laidFrom (own: number[], at: number[], bent: boolean, well: number) {
  const far = frame[FAR]
  if (bent) {
    tried.fill(0, 0, 6)
    for (let c = 0; c < 6; c++) tried[c] = at[c]
    layFrame(0, tried)
  }
  const u = bent ? [0, 1, 2].map(c => frames[FRAME_SPEED + c]) : at.slice(3, 6)
  const gamma = Math.sqrt(1 + far * (u[0] * u[0] + u[1] * u[1] + u[2] * u[2]))
  const kept = own.slice(3, 6).map(value => value * well)
  const time = Math.sqrt(1 + far * (kept[0] * kept[0] + kept[1] * kept[1] + kept[2] * kept[2]))
  const onPlace = -far / (gamma * (gamma + 1)) * (u[0] * own[0] + u[1] * own[1] + u[2] * own[2])
  const onSpeed = far / (gamma + 1) * (u[0] * kept[0] + u[1] * kept[1] + u[2] * kept[2]) + time
  for (let c = 0; c < 3; c++) {
    apart[c] = own[c] + u[c] * onPlace
    velocity[c] = kept[c] + u[c] * onSpeed
  }
  if (bent) {
    unstretch(frames, 0, apart)
    unstretch(frames, 0, velocity)
  }
  return [apart[0], apart[1], apart[2], velocity[0] - at[3], velocity[1] - at[4], velocity[2] - at[5]]
}

// What stands about the centre, or about the body at `place` of the list, with all that goes round them: from the
// nearest out, each round the middle of all inside it, and those that only pass last; each orbit in the frame of what
// it goes round
function layAbout (list: readonly SystemBody[], place: number, root: number, masses: ArrayLike<number>, tuning: OrbitTuning, bound: boolean): Laid {
  const laid: Laid = { mass: 0, strength: 0, bodies: [], middle: [0, 0, 0, 0, 0, 0] }
  if (place < 0) {
    for (let k = 0; k < HOLES; k++) {
      laid.mass += masses[k]
      laid.strength += pullStrength(masses[k], tuning)
    }
  } else {
    laid.mass = list[place].mass
    laid.strength = pullStrength(laid.mass, tuning)
    laid.bodies.push({ place, at: [0, 0, 0, 0, 0, 0] })
  }
  const about = list.map((_, index) => index).filter(index => {
    if (index === root || index === place) return false
    const round = list[index].round
    if (steadOf(list, index, laidSteads) !== TAKEN_NONE) return false
    // (what goes round one in a hole's stead goes round the centre)
    const named = round === '' ? root : list.findIndex(body => body.name === round)
    const above = named >= 0 && steadOf(list, named, laidSteads) !== TAKEN_NONE ? root : named
    return above === place && (!bound || list[index].eccentricity < 1)
  }).sort((one, other) => Number(list[one].eccentricity >= 1) - Number(list[other].eccentricity >= 1) || list[one].closest - list[other].closest)
  for (const index of about) {
    const body = layAbout(list, index, root, masses, tuning, false)
    const at = orbitOf(list[index], laid.strength + body.strength, tuning)
    const whole = laid.mass + body.mass
    const share = whole > 0 ? body.mass / whole : 0
    // The orbit is their middle's round the middle of all inside it, and those that go with it are laid from that middle
    const middle = laid.middle.map((value, c) => value + at[c])
    for (const one of body.bodies) {
      const well = body.bodies.reduce((pace, other) => {
        const away = Math.hypot(one.at[0] - other.at[0], one.at[1] - other.at[1], one.at[2] - other.at[2])
        return other === one ? pace : pace * (1 + frame[FAR] * (Math.sqrt(Math.max(1 - list[other.place].mass / away, LEAST_PACE)) - 1))
      }, 1)
      const from = laidFrom(one.at.map((value, c) => value - body.middle[c]), middle, place === root, well)
      laid.bodies.push({ place: one.place, at: middle.map((value, c) => value + from[c]) })
    }
    laid.middle = laid.middle.map((value, c) => value + share * at[c])
    laid.mass = whole
    laid.strength += body.strength
  }
  return laid
}

// The holes that have a stead as the list is laid (SystemHoles)
let laidSteads: ArrayLike<number> = new Uint8Array(HOLES)

// Lays the list `written` anew on its orbits, the centre where the bodies that stay with it put it
function layOrbits (system: StarSystem, written: string, at: SystemHoles, tuning: OrbitTuning) {
  const list = readStarSystem(written)
  system.written = written
  system.count = list.length
  system.laid++
  system.holes = at.masses[0] > 0
  system.clock = 0
  system.owed = 0
  system.step = 0
  system.keptSpin = false
  system.apartKnown = false
  system.taken.fill(TAKEN_NONE)
  system.steads.set(at.steads)
  laidSteads = system.steads
  for (let i = 0; i < SYSTEM_MOST; i++) {
    system.look[i] = i
    if (i < list.length) system.taken[i] = steadOf(list, i, system.steads)
    system.mass[i] = i < list.length && system.taken[i] === TAKEN_NONE ? list[i].mass : 0
    system.radius[i] = system.full[i] = i < list.length ? bodyRadius(list[i]) : 0
  }
  if (list.length === 0) return
  const root = system.holes ? -1 : 0
  first = root + 1
  // Gravity off holds no orbit: the bodies set off as nature's would, and fly straight on
  const law = tuning.gravity > 0 ? tuning : { ...tuning, gravity: 1 }
  layCentre(system, at, tuning, 0)
  placeHoles(1)
  const stay = layAbout(list, root, root, at.masses, law, true)
  const all = layAbout(list, root, root, at.masses, law, false)
  now.fill(0)
  for (const { place, at: orbit } of all.bodies) for (let c = 0; c < 6; c++) now[6 * place + c] = orbit[c]
  system.heavy = system.holes ? at.masses[0] + at.masses[1] : list[0].mass
  rates(system, 1, now, tuning, slopes, 0)
  // The middle of those that stay stands at the pivot and rests there, by the camera's clock
  const staying = new Set(stay.bodies.map(body => body.place))
  const whole = Math.max(stay.mass, 1e-300)
  for (let c = 0; c < 3; c++) {
    let place = 0
    let speed = 0
    for (let i = first; i < list.length; i++) {
      if (!staying.has(i)) continue
      place += list[i].mass * now[6 * i + c]
      speed += list[i].mass * slopes[6 * i + c]
    }
    system.centre[c] = -place / whole
    system.centreMoving[c] = -speed / whole
  }
  holdCentre(system)
  write(system)
  system.was.set(system.place)
  system.centreWas.set(system.centre)
}

// The state out of the steps' arrays, and in
function write (system: StarSystem) {
  for (let i = 0; i < system.count; i++) {
    for (let c = 0; c < 3; c++) {
      system.place[3 * i + c] = now[6 * i + c]
      system.speed[3 * i + c] = now[6 * i + 3 + c]
      system.moving[3 * i + c] = i < first || system.taken[i] !== TAKEN_NONE ? 0 : slopes[6 * i + c]
    }
  }
}
function read (system: StarSystem) {
  // (the body at the centre is what the others are counted from)
  tried.fill(0, 0, 6 * first)
  for (let i = 0; i < system.count; i++) {
    for (let c = 0; c < 3; c++) {
      now[6 * i + c] = system.place[3 * i + c]
      now[6 * i + 3 + c] = system.speed[3 * i + c]
    }
  }
}

// The rounds the way back from a body's own speed to Kerr's w takes (KERR_ROUNDS of orbiters.ts)
const KERR_ROUNDS = 6
// Carries every body between its own speed and Kerr's w (carrySpeed of orbiters.ts), where a knob or a second hole
// changes the law it moves by
function carrySpeeds (system: StarSystem, tuning: OrbitTuning, toOwn: boolean) {
  placeHoles(1)
  for (let i = first; i < system.count; i++) {
    if (system.taken[i] !== TAKEN_NONE) continue
    const o = 6 * i
    let run = 1
    for (let k = 0; k < holes; k++) {
      const law = holeLaw[k]
      if (!(law[2] > 0)) continue
      const h = 3 * k
      const fx = now[o] - holeAt[h]
      const fy = now[o + 1] - holeAt[h + 1]
      const fz = now[o + 2] - holeAt[h + 2]
      const lean = 0.5 * law[2] * law[1] * (fx * law[3] + fy * law[4] + fz * law[5]) / Math.max(fx * fx + fy * fy + fz * fz, 1e-24)
      run *= 1 + tuning.gravityRelativity * lean * lean
    }
    const ux = now[o + 3] * (toOwn ? 1 : run)
    const uy = now[o + 4] * (toOwn ? 1 : run)
    const uz = now[o + 5] * (toOwn ? 1 : run)
    let wx = ux
    let wy = uy
    let wz = uz
    for (let round = 0; round < (toOwn ? 1 : KERR_ROUNDS); round++) {
      let tx = 0
      let ty = 0
      let tz = 0
      for (let k = 0; k < holes; k++) {
        const law = holeLaw[k]
        if (!(law[2] > 0)) continue
        const h = 3 * k
        const size = law[1]
        const fx = now[o] - holeAt[h]
        const fy = now[o + 1] - holeAt[h + 1]
        const fz = now[o + 2] - holeAt[h + 2]
        kerrHeld(fx / size, fy / size, fz / size, wx - holeSpeed[h], wy - holeSpeed[h + 1], wz - holeSpeed[h + 2], law[3], law[4], law[5], law[2], held)
        const rate = turnOf(k, fx, fy, fz, tuning)
        tx += rate * (law[4] * fz - law[5] * fy)
        ty += rate * (law[5] * fx - law[3] * fz)
        tz += rate * (law[3] * fy - law[4] * fx)
      }
      wx = toOwn ? (ux + tx) / run : ux - tx
      wy = toOwn ? (uy + ty) / run : uy - ty
      wz = toOwn ? (uz + tz) / run : uz - tz
    }
    now[o + 3] = wx
    now[o + 4] = wy
    now[o + 5] = wz
  }
}

/**
 * Moves the system `elapsed` of its time (r_s / c, backwards below 0) round what stands at its centre, by the knobs of
 * `tuning` and `farClock` of the far camera's clock, laying it first where `written` lays other orbits than it flies.
 * `kick` is the velocity a merger of the holes has given the one they left (none before it), which the bodies do not
 * share: they see their centre leave at it, for the share `kickedFor` of the frame. Leaves where each stood as the frame
 * began and stands as it ends.
 */
export function stepStarSystem (
  system: StarSystem, written: string, elapsed: number, dt: number, farClock: number, at: SystemHoles, tuning: OrbitTuning, kick: ArrayLike<number>, kickedFor = 1
) {
  if (written === '') {
    if (system.count > 0 || system.written !== '') clearStarSystem(system)
    return
  }
  frame[FAR] = farClock
  frame[PUSH] = at.push
  frame[LIFT] = at.lift
  // Another list on the same orbits only wears another look; a hole come or gone is another centre, or a stead
  const holed = at.masses[0] > 0
  const anew = system.written === '' || system.holes !== holed || system.steads[0] !== at.steads[0] || system.steads[1] !== at.steads[1] || (system.written !== written && !sameOrbits(readStarSystem(system.written), readStarSystem(written)))
  system.jump.fill(0)
  system.leapt.fill(0)
  system.laidNow = anew
  if (anew) {
    for (let c = 0; c < 3; c++) {
      system.leapt[c] = -system.centre[c]
      system.jump[c] = -system.goes[c]
    }
    layOrbits(system, written, at, tuning)
    for (let c = 0; c < 3; c++) {
      system.kick[c] = kick[c]
      system.leapt[c] += system.centre[c]
      system.jump[c] += system.centreMoving[c] + kick[c]
    }
  }
  if (anew || system.written !== written) layFeeds(system, readStarSystem(written))
  system.written = written
  standing.fill(0)
  for (let i = 0; i < system.count; i++) if (system.taken[i] < 0) standing[-1 - system.taken[i]] = 1
  first = system.holes ? 0 : 1
  read(system)
  layCentre(system, at, tuning, elapsed)
  const keptSpin = spinning && !onPair
  if (keptSpin !== system.keptSpin) {
    carrySpeeds(system, tuning, !keptSpin)
    system.keptSpin = keptSpin
  }
  rates(system, 0, now, tuning, slopes, 0)
  // The centre's mass as it stands, and the kick it was given since the last frame
  let heavy = 0
  for (let k = 0; k < holes; k++) heavy += holeLaw[k][0]
  const kicked = kick[0] !== system.kick[0] || kick[1] !== system.kick[1] || kick[2] !== system.kick[2]
  if (heavy !== system.heavy || kicked) {
    system.heavy = heavy
    if (kicked) {
      for (let i = first; i < system.count; i++) {
        if (system.taken[i] !== TAKEN_NONE) continue
        for (let c = 0; c < 3; c++) now[6 * i + 3 + c] -= (kick[c] - system.kick[c]) / Math.max(pace[i], LEAST_PACE)
      }
      for (let c = 0; c < 3; c++) {
        system.jump[c] += kick[c] - system.kick[c]
        system.kick[c] = kick[c]
      }
      rates(system, 0, now, tuning, slopes, 0)
    }
    holdCentre(system)
  }
  layLobes(system, heavy)
  system.was.set(system.place)
  for (let i = 0; i < system.count; i++) for (let c = 0; c < 3; c++) speedWas[3 * i + c] = now[6 * i + 3 + c]
  system.centreWas.set(system.centre)
  movingWas.set(system.centreMoving)
  struck.fill(0)
  const clockWas = system.clock
  let left = elapsed + system.owed
  const whole = left
  const way = left < 0 ? -1 : 1
  const most = Math.ceil(STEPS_MOST * Math.max(dt * 60, 1))
  if (left !== 0 && !(system.step > 0)) {
    let shortest = Infinity
    for (let i = first; i < system.count; i++) if (system.taken[i] === TAKEN_NONE && strain[i] > 0) shortest = Math.min(shortest, Math.sqrt(nearest[i] / strain[i]))
    system.step = STEP_FIRST * (Number.isFinite(shortest) ? shortest : 1)
  }
  let steps = 0
  let fresh = true
  while (left !== 0 && steps < most) {
    const from = 1 - left / whole
    if (!fresh) rates(system, from, now, tuning, slopes, 0)
    fresh = false
    // Tried again shorter while its error is past what it may be
    for (; steps < most; steps++) {
      const last = system.step >= Math.abs(left)
      const step = last ? left : way * system.step
      const to = last ? 1 : from + step / whole
      for (let s = 1; s < PRINCE_STAGES; s++) {
        const weights = PRINCE_WEIGHTS[s]
        for (let n = 6 * first; n < 6 * system.count; n++) {
          let slope = 0
          for (let w = 0; w < weights.length; w++) slope += weights[w] * slopes[w * SIZE + n]
          tried[n] = now[n] + slope * step
        }
        rates(system, from + (to - from) * PRINCE_TIMES[s], tried, tuning, slopes, s * SIZE)
      }
      const error = errorOf(system, step)
      const next = princeNext(error)
      if (error > 1) {
        system.step = Math.abs(step) * Math.min(next, 1)
        continue
      }
      // Taken: `tried` holds where it began from here on, its last stage's slopes stand where it ended
      system.step = last ? Math.max(system.step, Math.abs(step) * next) : Math.abs(step) * next
      for (let n = 6 * first; n < 6 * system.count; n++) {
        const began = now[n]
        now[n] = tried[n]
        tried[n] = began
        slopes[n] = slopes[(PRINCE_STAGES - 1) * SIZE + n]
      }
      fresh = true
      system.clock += step
      left = last ? 0 : left - step
      placeCentre(system)
      if (settleMeetings(system, from, to)) {
        rates(system, to, now, tuning, slopes, 0)
        holdCentre(system)
      }
      steps++
      break
    }
  }
  system.owed = left
  if (whole === 0) placeCentre(system)
  for (let c = 0; c < 3; c++) {
    system.moved[c] = system.centre[c] - system.centreWas[c] + kick[c] * elapsed * kickedFor
    system.goes[c] = system.centreMoving[c] + kick[c]
    system.jump[c] += struck[c]
  }
  layLobes(system, system.heavy)
  write(system)
  layPulls(system, farClock, tuning, system.clock - clockWas)
}

// What the system's frame reads of the scene (scene.ts's records): the hole's size, the pair's places and clock, what stands
// at the main hole and how the pair stands
interface SystemClocks { shortSide: number, dt: number, state: SimulationSettings }
interface SystemPair {
  shadowShare: number
  mainSceneX: number
  mainSceneY: number
  mainSceneZ: number
  companionSceneX: number
  companionSceneY: number
  companionSceneZ: number
}
interface SystemPulled { lighter: number, mainTaken: number, secondTaken: number, starPush: number }
// What it moves: the holes' centre off the pivot, where a merger's kick has it (layKick), CSS pixels at the pivot's distance
export interface SystemCarried { kickedX: number, kickedY: number, kickedZ: number }

/**
 * Moves the scene's star system through the frame (stepStarSystem) and the holes' centre with it: `laid`, where a merger's
 * kick has carried them, gains what the bodies' pull has. Its unit is the main hole's Schwarzschild radius before it grew,
 * CSS pixels at the pivot's distance, handed back: with no hole that of the hole Lattice Unit, No Hole stands for, or what a flight round the
 * Earth gives it (standEarth of earth.ts). `holed`: whether a hole is the centre; `first`: whether the list's first row stands there as a hole
 * would, with `massShare` of its mass.
 */
export function moveStarSystem (
  system: StarSystem, holes: SystemHoles, laid: SystemCarried, massShare: number, clocks: SystemClocks, twoHoles: SystemPair, pair: SystemMerged, pulls: SystemPulled,
  settings: SystemSpins & { holeLift: number }, light: number, sinceMerger: number, tuning: OrbitTuning, holed = twoHoles.shadowShare > 0, first = false
) {
  const { shortSide, dt, state } = clocks
  if (state.starSystem === '') {
    if (system.written !== '') clearStarSystem(system)
    return 0
  }
  const unit = (twoHoles.shadowShare > 0 ? twoHoles.shadowShare : state.gridLatticeUnit) * shortSide / SHADOW_RADII
  laySystemHoles(
    holes, holed ? massShare * pulls.lighter : 0, pair.growth, pair.left, twoHoles.mainSceneX, twoHoles.mainSceneY, twoHoles.mainSceneZ,
    twoHoles.companionSceneX, twoHoles.companionSceneY, twoHoles.companionSceneZ, settings, pulls.mainTaken, pulls.secondTaken, pulls.starPush, settings.holeLift
  )
  // With no hole the list's first body is the centre, and none stands in a stead
  holes.steads[0] = first ? STANDS_FIRST : holes.masses[0] > 0 ? 1 : 0
  holes.steads[1] = holes.masses[0] > 0 && state.companionSize > 0 ? 1 : 0
  // The hole two leave flies at the kick by the pair's clock (layKick), which this system's counts as many times faster
  const kicks = sinceMerger > 0 && state.systemSpeed !== 0 ? Math.abs(state.companionSpeed) / state.systemSpeed : 0
  kicked[0] = pair.kickX * kicks
  kicked[1] = pair.kickY * kicks
  kicked[2] = pair.kickZ * kicks
  stepStarSystem(
    system, state.starSystem, dt * state.systemSpeed * light / unit, dt, state.gravityFarClock, holes, tuning, kicked, dt > 0 ? Math.min(Math.max(sinceMerger, 0) / dt, 1) : 1
  )
  laid.kickedX += system.centre[0] * unit
  laid.kickedY += system.centre[1] * unit
  laid.kickedZ += system.centre[2] * unit
  return unit
}
const kicked = new Float64Array(3)
interface SystemMerged { growth: number, left: number, kickX: number, kickY: number, kickZ: number }
interface SystemSpins { spinRight: number, spinUp: number, spinToward: number, companionSpinRight: number, companionSpinUp: number, companionSpinToward: number }

/**
 * Lays what stands at the system's centre: `mainMass` of the hole's mass stands at the main hole, formed or not (what a
 * hole forms of held the bodies before it), `grown` times what its size gives once it took the second in, and `secondMass` at the second (0: none); each one's place from their centre
 * in the scene, in the main hole's radii before it grew; their spins as the step takes them (x right, y up, z toward the
 * camera, chi along the axis); the radius each takes a body at, in its own Schwarzschild radii; and a growing space's
 * push and lift round the main hole (the stars', stepOrbiters'), in the grown hole's units.
 */
export function laySystemHoles (
  out: SystemHoles, mainMass: number, grown: number, secondMass: number, mainX: number, mainY: number, mainZ: number,
  secondX: number, secondY: number, secondZ: number,
  spins: SystemSpins, mainTaken: number, secondTaken: number, push: number, lift: number
) {
  out.masses[0] = mainMass * grown
  out.masses[1] = mainMass > 0 ? secondMass : 0
  out.places[0] = mainX * SHADOW_RADII
  out.places[1] = mainY * SHADOW_RADII
  out.places[2] = mainZ * SHADOW_RADII
  out.places[3] = secondX * SHADOW_RADII
  out.places[4] = secondY * SHADOW_RADII
  out.places[5] = secondZ * SHADOW_RADII
  out.spins[0] = spins.spinRight
  out.spins[1] = -spins.spinUp
  out.spins[2] = -spins.spinToward
  out.spins[3] = spins.companionSpinRight
  out.spins[4] = -spins.companionSpinUp
  out.spins[5] = -spins.companionSpinToward
  out.taken[0] = mainTaken * grown
  out.taken[1] = secondTaken * secondMass
  const still = spins.spinRight === 0 && spins.spinUp === 0 && spins.spinToward === 0 && !(out.masses[1] > 0)
  out.push = still ? push / (grown * grown) : 0
  out.lift = still ? lift : 0
}
