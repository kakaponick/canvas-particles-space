// Matter in orbit's own past (E13c, docs/scene.md, "Matter in orbit is born at its age"). A share of the field
// is born in orbit (Orbit Birth, orbitBirth in step_birth.ts): in its band round the main hole, at the speed of
// the circle through its place scattered by Orbit Scatter, lifted off the equator by Orbit Thickness. A stream
// gives birth all along, so what the camera finds of it has lived every age: born all at once, it went round
// in step for good, a ring that breathed in and out with no end (Orbit Drag 0, Orbit Spread 0, Thickness 0.5:
// its counts by height 8 to 18 standard deviations apart at any two times on the step's model, 10.12.2026).
//
// Where the step moves it by gravity alone, round one hole that neither spins nor moves, with no gas
// (Orbit Drag 0, orbitPlaced), the main thread places it at its age (placeOrbit): its orbit, a plane
// one under the step's own law (the pull falling by Pull Falloff, relativity's term, Far Clock's pace), is a
// one-dimensional integral between its turning points, and it stands at an age even over its turn, with the
// turn of its long axis even too where the orbit does not close. What a horizon takes or Orbit Reach makes anew
// is made anew in its band at once, so a slot that can be born on an orbit that stays ends on one; where none
// stays (Pull Falloff 3 and up, where no circle is stable), a slot holds each orbit as long as it lasts, at an
// age even over that span. Elsewhere the card carries it (orbitSpan): its births spread over the past's steps
// (orbitWaits in step_birth.ts), for ORBIT_SPANS of its own longest time.
//
// Round a spin (E13e), at nature's knobs (kerrExact), the step moves it on Kerr's geodesic, whose radial and
// polar motions separate in Mino's time by Carter's constant: its turning points are trace's on Carter's R, its
// polar swing a closed form, and it is placed on its torus at an even far time (kerrPlaced) where every birth
// of its class stays, and carried for its longest time otherwise (kerrOrbitTime), the turn of its plane about
// the spin's axis among them; matter on the sheet the same in the equator of the spin's part along its normal
// (Q = 0), by the one-dimensional integrals above with Kerr's R, turn and clock. Off nature's knobs the step
// mixes Kerr's terms in by shares, which keep no such constant, and both keep the falls.
import {
  edgePull, fieldLight, ROUNDING, type ParticleField, type StepSettings, SETTLE_SCALE, settleFalls, settleSteps, type SpawnSettings
} from './particle_simulation'
import { COLOR_KEPT, SHEET_SHARE } from './step_record'
import { PHOTON_SPHERE, SHADOW_RADII } from './units'
import { BIRTH_BAND_LEAST, BIRTH_CAPTURE_PAD, BIRTH_OFF_CAPTURE, BIRTH_OFF_WELL } from './step_bounds'
import { circleSpeed, kerrHeld, orbitMotion, orbitRate } from './kerr_orbit'
import { kerrSheetTaken } from './sheet_kerr'
import { STREAMS, streamWord } from './step_chance'
import { fallCarries } from './newborn_fall'
import { STREAM_NONE, STREAM_PLACED, STREAM_REDRAWN, streamKind } from './newborn_swirl'
import type { FieldInput } from './field_feedback'

// What matter in orbit's past is (orbitKind): none in the field, placed at its age on the main thread, carried
// by the card for its own span, or the whole of the field's past
export const ORBIT_NONE = 0
export const ORBIT_PLACED = 1
export const ORBIT_CARRIED = 2
export const ORBIT_WHOLE = 3
// Still being worked out (orbitKind and sheetKind with a budget of work): ask again with the same numbers
export const ORBIT_PENDING = 4

// The card carries matter in orbit's births over this many of its longest times (orbitTime): measured on the
// step's model (scripts/laws/birth.mjs)
export const ORBIT_SPANS = 1
// Nodes of an orbit's integral between its turning points, by tanh-sinh's rule (r = (a + b) / 2 + (b - a) / 2
// tanh(pi / 2 sinh t), t over [-NODE_REACH, NODE_REACH]), which reads a turning point's square root and the long
// while a birth near a circle that does not stay hovers there alike: the first node lies 1e-9 of the way from
// an end. CELLS is the count of cells between nodes
const NODES = 97
const NODE_REACH = 3.4
const CELLS = NODES - 1
// Births drawn before a slot of a class that can stay takes one that stays, and births a class that cannot
// is weighed over
const TRIES = 65536
// How near its start, in shares of its radius, a fall from rest is read off its first way (sweep)
const FROM_REST = 1e-6
const SAMPLES = 1024
// The grid a class's share of births that stay is read over (stayShare), and the least share drawn from
const GRID = 32
const LIFTS = 5
const STAY_LEAST = 0.05
// The widest step in the log of the radius a search for an orbit's turning point takes: a barrier narrower
// than a hundredth of its radius, where a birth's energy lies within some 1e-4 of the barrier's top, is
// stepped over
const SEARCH_STEP = 0.01

// A number in [0, 1) from a word, as the card draws one (drawn in step_chance.ts)
function drawn (word: number) {
  word >>>= 0
  word = Math.imul(((word >>> (((word >>> 28) + 4) >>> 0)) ^ word) >>> 0, 277803737) >>> 0
  word = ((word >>> 22) ^ word) >>> 0
  return (word >>> 8) / 16777216
}

/** Whether particle `i` is matter in orbit at a share of `share` (ownOrbit in step_chance.ts). */
export const ownOrbit = (i: number, share: number) => drawn(streamWord(STREAMS.orbit, i)) < share

// The numbers the class's kind and span were last worked out from, which a field grown at the same numbers
// finds again without working them out (a count dragged up adds newborn frame after frame)
const KEYS = 32
const asked = new Float64Array(KEYS).fill(NaN)
let kind = ORBIT_NONE
let span = 0

/**
 * What matter in orbit's past is at `step`, the frame's numbers: one of ORBIT_NONE to ORBIT_WHOLE, and with
 * ORBIT_CARRIED the far time it is carried over (orbitSpan). Asked as newborn go up, never by a frame that has
 * none: it lays the numbers placeOrbit reads, and draws SAMPLES births where they are placed.
 */
export function orbitKind (step: StepSettings, work = Infinity) {
  const placed = Number.isFinite(step.holeWorldX) && Number.isFinite(step.holeWorldY) && Number.isFinite(step.holeWorldZ)
  if (!(step.fieldOrbit > 0) || !(step.gravityStrength > 0) || !(step.holeRadius > 0) || !placed) return ORBIT_NONE
  // A second hole, the gas and a growing space (the growth's push and carry, E40) each move it by a
  // law the step alone holds, and so does a spin off nature's knobs; at them Kerr's integrals place it (E13e)
  const spinning = step.spinRight !== 0 || step.spinUp !== 0 || step.spinToward !== 0
  if (step.companionRadius > 0 || step.fieldCollisions > 0 || step.fieldPressure > 0 || step.holeLift > 0) return ORBIT_WHOLE
  if (spinning && !kerrExact(step)) return ORBIT_WHOLE
  const now = [step.holeDepth, step.focal, step.holeRadius, step.holeMass, step.gravityFalloff, step.gravityStrength, step.light,
    step.gravityRelativity, step.gravityFarClock, step.captureRadius, step.orbitReach, step.fieldOrbitRadius, step.fieldOrbitSpread, step.fieldOrbitThick,
    step.fieldOrbitScatter, step.orbitSense, step.fieldOrbit, step.holeWorldX, step.holeWorldY, step.holeWorldZ, step.swirlX,
    step.swirlY, step.swirlZ, step.farZ, step.fieldViscosity, Math.hypot(step.holeVelX, step.holeVelY, step.holeVelZ), edgePull(step),
    step.spinRight, step.spinUp, step.spinToward, step.frameDrag, step.frameDragFalloff]
  let same = true
  for (let k = 0; k < KEYS; k++) {
    if (asked[k] !== now[k]) same = false
    asked[k] = now[k]
  }
  if (same && orbitDone) return kind
  if (!same || jobClass !== 0 || cls !== 0) {
    orbitDone = false
    job = orbitJob(step)
    jobClass = 0
  }
  if (!drive(work)) return ORBIT_PENDING
  orbitDone = true
  return kind
}

// Matter in orbit's kind and span worked out, an orbit traced at a time (drive)
function * orbitJob (step: StepSettings): Generator<void, void, void> {
  const viscosity = step.fieldViscosity
  prepareOrbits(step)
  const placed = ka > 0 ? yield * kerrOrbitPlaced(step) : yield * orbitPlaced(step)
  const longest = placed ? 0 : ka > 0 ? yield * kerrOrbitTime(viscosity) : yield * orbitTime(viscosity)
  kind = placed ? ORBIT_PLACED : ORBIT_CARRIED
  span = placed ? 0 : ORBIT_SPANS * longest
}

// The kind being worked out (orbitJob, sheetJob), one class at a time, and the class it is for (-1: none). Asked
// with a budget, a job goes on for that much of the law's evaluations (orbitSpent) and stops after the orbit it
// is tracing, so a frame waits on it no longer than its slice; the next ask with the same numbers takes it on
// from there, and one with other numbers, or for the other class, begins anew. Whether each class's kind and
// span are those of the numbers last asked
let job: Generator<void, void, void> | null = null
let jobClass = -1
let orbitDone = false
let sheetDone = false
function drive (work: number) {
  const from = spent
  for (;;) {
    if (job === null || job.next().done) {
      job = null
      jobClass = -1
      return true
    }
    if (spent - from >= work) return false
  }
}

/** The far time, 60 Hz frames, the card carries matter in orbit over where orbitKind last gave ORBIT_CARRIED. */
export const orbitSpan = () => span

// The scene's numbers for its births in orbit, as orbitBirth reads them, laid by prepareOrbits; and its law's,
// which the sheet's class (prepareSheet) lays in its own measure: the two classes keep their law's numbers
// apart (LAWS), and each of the functions below that reads them takes the class's first (use)
let cls = 0
let unit = 0
let radiusPx = 0
let n = 2
// The pull at r is A r^-n (pullAt), in scene units per 60 Hz frame squared
let A = 0
let light = 0
let rel = 0
let clockShare = 0
let rs = 0
let capture = 0
// Where the class's matter is made anew going out: Orbit Reach in space, SHEET_ESCAPE Disc Reaches on the sheet
let madeAnew = 0
let inner = 0
let outer = 0
let lowest = 0
let thick = 0
let scatter = 0
let sense = 1
let closed = false
const hole = new Float64Array(3)
const swirl = new Float64Array(3)
const first = new Float64Array(3)
const across = new Float64Array(3)
// The share of births whose orbit stays, and the longest span of one that does not, over SAMPLES births
let staying = 0
let longest = 0
// A birth: its place from the hole and the way round, scene units, and its speed
const born = new Float64Array(7)
// An orbit from a turning point: its inner and outer radius, whether it stays, which way it first goes, its
// angular momentum, and the cumulative far time and angle over the cells between them
const path = new Float64Array(5)
const times = new Float64Array(NODES)
const angles = new Float64Array(NODES)
const radii = new Float64Array(NODES)
const LO = 0
const HI = 1
// 1 where it stays, 0 where it does not, GONE where Orbit Reach makes it anew where it is born
const STAYS = 2
const GONE = -1
const OUT = 3
const MOMENTUM = 4

// A class's law, kept while the other's is laid: n, A, light, rel, clockShare, rs, capture, madeAnew, closed,
// staying, longest
const LAW = 14
const laws = [new Float64Array(LAW), new Float64Array(LAW)]
function keep () {
  laws[cls].set([n, A, light, rel, clockShare, rs, capture, madeAnew, closed ? 1 : 0, staying, longest, ka, kRs, kAxis])
}
function use (c: number) {
  if (c === cls) return
  cls = c
  const law = laws[c]
  n = law[0]
  A = law[1]
  light = law[2]
  rel = law[3]
  clockShare = law[4]
  rs = law[5]
  capture = law[6]
  madeAnew = law[7]
  closed = law[8] === 1
  staying = law[9]
  longest = law[10]
  ka = law[11]
  kRs = law[12]
  kAxis = law[13]
}

// Round a hole that spins (E13e), at nature's knobs (Pull Falloff 2, Relativity 1, Gravity 1, Frame Drag 1, Drag
// Falloff 0), the step moves matter on Kerr's geodesic (step_kerr.ts, kerr_orbit.ts), and the sheet's in the
// equator of the spin's part along its normal: Carter's R in the Schwarzschild radius r_s = kRs of the class's
// unit, a = ka, half that spin (0: no spin, the law above), about the normal's way kAxis. There s, ds = (r^2 /
// Sigma) dtau, is a body's own time in its equator, and (dr/ds)^2 = R(r) / r^4, R = P^2 - Delta (r^2 + K), P = E
// (r^2 + a^2) - a L, Delta = r^2 - r + a^2; it turns about the axis at (a P / Delta - a E + L) / r^2; its clock
// runs at r^2 Delta / (A E - a r L) of a far camera's, A = (r^2 + a^2)^2 - a^2 Delta (kerrClock), at Far Clock's
// share. A birth's constants (kerrHeld) are kE, kL and kK, and kSign the way it goes round the axis
let ka = 0
let kRs = 1
let kAxis = 1
let kE = 1
let kL = 0
let kK = 0
let kSign = 1
const kHeld = new Float64Array(4)
// How far Carter's R at g stands over the birth's, which is its turning point (R 0 there): R is E^2 - 1 of g^4, g^3, kB
// of g^2 and K of g, so the difference has g - g0 as a factor, and written so it keeps its digits. Taken as carter(g)
// less carter(g0) it lost all of them round a planet, 10^7 r_s from its middle: two numbers of 10^28 apart by 10^12
// (E^2 - 1 and the turn balance the pull there to a part in 10^16), and a circle read as one that never stays or ends
let kBorn = 0
let kW = 0
let kB = 0
function layCarter (g: number) {
  const own = kE * ka * ka - ka * kL
  kBorn = g
  kB = 2 * kE * own - ka * ka - kK
  // E^2 - 1 as R(g0) = 0 gives it
  kW = -(((g + kB) * g + kK) * g + own * own - ka * ka * kK) / (g * g * g * g)
}
function carterOver (g: number) {
  const g0 = kBorn
  return (g - g0) * (kW * (g + g0) * (g * g + g0 * g0) + g * g + g * g0 + g0 * g0 + kB * (g + g0) + kK)
}
// The constants of a birth r0 out in the class's plane, going round at v0 the way the class's births go. The
// plane is round about the hole, so the way is born[]'s, whatever radius it was drawn at, or a scan's (stayShare)
// before any: out along the plane's first direction, round the way Orbit Sense turns (sheetBorn)
function kerrBirth (r0: number, v0: number) {
  spent++
  if (cls === 0) {
    // In space, from the birth's own place and way round (bornFrom), about the spin's axis
    const w = light > 0 ? v0 / light : 0
    kerrHeld(born[0] / kRs, born[1] / kRs, born[2] / kRs, born[3] * w, born[4] * w, born[5] * w, kAxis3[0], kAxis3[1], kAxis3[2], 2 * ka, kHeld)
    kE = kHeld[0]
    kL = kHeld[1]
    kK = kHeld[2]
    kQ = kHeld[3]
    kSign = 1
    layCarter(r0 / kRs)
    return
  }
  const g = r0 / kRs
  const reach = Math.hypot(born[0], born[1])
  const ux = reach > 0 ? born[0] / reach : 1
  const uy = reach > 0 ? born[1] / reach : 0
  const wx = reach > 0 ? born[3] : 0
  const wy = reach > 0 ? born[4] : -sense
  const w = light > 0 ? v0 / light : 0
  kerrHeld(ux * g, uy * g, 0, wx * w, wy * w, 0, 0, 0, kAxis, 2 * ka, kHeld)
  kE = kHeld[0]
  kL = kHeld[1]
  kK = kHeld[2]
  kSign = kL < 0 ? -1 : 1
  layCarter(g)
}

/** Lays the numbers of `step` its births in orbit are drawn and placed by. */
export function prepareOrbits (step: StepSettings) {
  cls = 0
  unit = step.holeDepth / step.focal
  radiusPx = step.holeRadius
  const radius = step.holeRadius * unit
  const heavy = radius * step.holeMass
  n = step.gravityFalloff
  A = edgePull(step) * unit * radius * Math.pow(heavy, n - 1)
  light = fieldLight(step) * unit
  rel = light > 0 ? Math.max(step.gravityRelativity, 0) : 0
  clockShare = light > 0 ? step.gravityFarClock : 0
  rs = heavy / SHADOW_RADII
  capture = step.captureRadius * unit
  madeAnew = step.orbitReach * radius
  inner = Math.max(step.fieldOrbitRadius - 0.5 * step.fieldOrbitSpread, 0)
  outer = Math.max(step.fieldOrbitRadius + 0.5 * step.fieldOrbitSpread, inner)
  lowest = step.captureRadius * BIRTH_OFF_CAPTURE + BIRTH_CAPTURE_PAD
  thick = step.fieldOrbitThick
  scatter = step.fieldOrbitScatter
  sense = step.orbitSense
  // Round a spin at nature's knobs (orbitKind asks), Kerr's law about its axis as the step lays it in the scene
  const size = Math.hypot(step.spinRight, step.spinUp, step.spinToward)
  ka = size > 0 ? 0.5 * size : 0
  kRs = rs
  if (size > 0) {
    kAxis3[0] = step.spinRight / size
    kAxis3[1] = -step.spinUp / size
    kAxis3[2] = -step.spinToward / size
  }
  closed = n === 2 && rel === 0 && ka === 0
  hole[0] = step.holeWorldX
  hole[1] = step.holeWorldY
  hole[2] = step.holeWorldZ
  swirl[0] = step.swirlX
  swirl[1] = step.swirlY
  swirl[2] = step.swirlZ
  // first = normalize(cross(swirl, x or y)), across = cross(swirl, first), as orbitBirth lays its plane
  const px = Math.abs(swirl[0]) < 0.9 ? 1 : 0
  const py = 1 - px
  first[0] = -swirl[2] * py
  first[1] = swirl[2] * px
  first[2] = swirl[0] * py - swirl[1] * px
  const fl = Math.hypot(first[0], first[1], first[2]) || 1
  first[0] /= fl
  first[1] /= fl
  first[2] /= fl
  across[0] = swirl[1] * first[2] - swirl[2] * first[1]
  across[1] = swirl[2] * first[0] - swirl[0] * first[2]
  across[2] = swirl[0] * first[1] - swirl[1] * first[0]
  staying = 0
  longest = 0
  keep()
}

// The pull's potential and relativity's term's, per mass, for angular momentum squared L2
const potential = (r: number) => n === 2 ? -A / r : n === 1 ? A * Math.log(r) : A * Math.pow(r, 1 - n) / (1 - n)
const termPotential = (r: number, L2: number) =>
  rel > 0 ? -3 * rel * L2 * A * (n === 2 ? 1 / (r * r * r) : Math.pow(r, -1 - n)) / (light * light * (n + 1)) : 0

/**
 * The speed of a circular orbit at `dist` from a hole whose Newton's pull there is `pull`, with the speed of
 * light `light` and Relativity's share `relativity`: v^2 = r g / (1 - 3 r g / c^2), held near the photon
 * sphere (circularSpeed in step_laws.ts, its twin).
 */
export function circularSpeed (dist: number, pull: number, light: number, relativity: number) {
  const newton = dist * pull
  const share = light > 0 ? 3 * relativity * newton / (light * light) : 0
  return Math.sqrt(newton / Math.max(1 - share, 0.1))
}

// The speed of the circle through r in the scene's pull
const circleAt = (r: number) => ka > 0 ? light * circleSpeed(r / kRs, 2 * ka * kPrograde) : circularSpeed(r, A * Math.pow(r, -n), light, rel)
// Whether the class's births go round the way the spin turns (+1) or against it (-1)
let kPrograde = 1

// ---- Matter in orbit round a spin (E13e): Kerr's geodesic in space, at nature's knobs ----
// Off the equator r keeps its law in the step's time s (ds = r^2 dlambda, Mino's lambda): (dr/ds)^2 = R / r^4,
// so trace finds its turning points as on the sheet. u = cos theta, from the spin's axis kAxis3, swings
// between -umax and umax by Carter's Theta, (du/dlambda)^2 = (1 - u^2) Q - u^2 (beta (1 - u^2) + L^2), beta =
// a^2 (1 - E^2): with u = umax sin chi, chi runs on as dlambda = dchi / sqrt(C - B sin^2 chi), umax^2 = z, the
// lesser root of beta z^2 - (Q + L^2 + beta) z + Q, C = Q + L^2 + beta - beta z and B = beta z. Round the axis
// it turns at a P / Delta - a E + L / (1 - u^2) a lambda, and a far camera's clock runs dt / dlambda = Sigma /
// mix(1, Sigma Delta / (A E - a r L), Far Clock), the step's (kerrClock, the s of its pieces). A birth's Q is kQ
const kAxis3 = new Float64Array([0, 0, 1])
let kQ = 0

// The speed matter born in orbit at born[]'s place starts at round a spin, along its way round (orbitSpeed of
// step_kerr.ts at nature's knobs): the speed whose constants hold Carter's R still at its birth, R'(r0) = 0, a
// circle, or off the equator a spherical orbit, by the secant method from Kerr's circle for the spin as the
// orbit's plane has it, to the doubles' precision (the step's four rounds, to a float's)
function kerrSpeed () {
  spent += 8
  return kerrOrbitSpeed(born[0], born[1], born[2], born[3], born[4], born[5], kAxis3[0], kAxis3[1], kAxis3[2], 2 * ka, kRs, light)
}

const speedHeld = new Float64Array(4)
/**
 * The speed matter born in orbit at `x`..`z` from a hole spinning at `spin` about the unit axis `ax`..`az`,
 * going round along the unit `rx`..`rz` across the radius, starts at, in the units of the place and of light
 * `light`, the hole's Schwarzschild radius `rs` (orbitSpeed of step_kerr.ts at nature's knobs, its twin): the
 * speed whose constants hold Carter's R still at the birth, R'(r) = 4 E r P - (2 r - 1)(r^2 + K) - 2 r Delta = 0,
 * which is a circle, or off the equator a spherical orbit; by the secant method from Kerr's circle for the spin
 * as the orbit's plane has it, to the doubles' precision.
 */
export function kerrOrbitSpeed (x: number, y: number, z: number, rx: number, ry: number, rz: number, ax: number, ay: number, az: number, spin: number, rs: number, light: number) {
  const r0 = Math.hypot(x, y, z)
  const g = r0 / rs
  const a = 0.5 * spin
  const slope = (v: number) => {
    const w = v / light
    kerrHeld(x / rs, y / rs, z / rs, rx * w, ry * w, rz * w, ax, ay, az, spin, speedHeld)
    const E = speedHeld[0]
    const P = E * (g * g + a * a) - a * speedHeld[1]
    return 4 * E * g * P - (2 * g - 1) * (g * g + speedHeld[2]) - 2 * g * (g * g - g + a * a)
  }
  const tilt = ((y * rz - z * ry) * ax + (z * rx - x * rz) * ay + (x * ry - y * rx) * az) / r0
  const guess = light * circleSpeed(g, spin * tilt)
  let before = guess
  let now = guess * 1.01
  let missBefore = slope(before)
  for (let round = 0; round < 40; round++) {
    const miss = slope(now)
    if (miss === missBefore) break
    const next = Math.min(Math.max(now - miss * (now - before) / (miss - missBefore), 0.5 * guess), 2 * guess)
    before = now
    missBefore = miss
    now = next
    if (Math.abs(now - before) <= 1e-14 * now) break
  }
  return now
}

// A far camera's dt / dlambda at g out and u = cos theta, the birth's constants
function farRate (g: number, u: number) {
  const g2 = g * g
  const a2 = ka * ka
  const u2 = u * u
  const sigma = g2 + a2 * u2
  const delta = g2 - g + a2
  const big = (g2 + a2) * (g2 + a2) - a2 * delta * (1 - u2)
  return sigma / (1 + (sigma * delta / (big * kE - ka * g * kL) - 1) * clockShare)
}

// Mino's lambda from path's inner radius out to each node (tanh-sinh, as sweep), into times, the nodes' radii
// into radii: half the radial period is times[CELLS]. Carter's R is held off 0 by a billionth of what the turn
// asks, as sweep holds a turning point it stepped over
function kerrRadial () {
  const lo = path[LO]
  const half = 0.5 * (path[HI] - lo)
  const h = 2 * NODE_REACH / CELLS
  let lam = 0
  for (let k = 0; k < NODES; k++) {
    const t = -NODE_REACH + k * h
    const s = 0.5 * Math.PI * Math.sinh(t)
    const x = Math.tanh(s)
    const ch = Math.cosh(s)
    const gap = 1 / (ch * ch * (1 + Math.abs(x)))
    const rr = x < 0 ? lo + half * gap : path[HI] - half * gap
    radii[k] = rr
    const g = rr / kRs
    spent++
    const R = Math.max(carterOver(g), 1e-9 * (kL * kL + kQ) * g * g, 1e-300)
    times[k] = lam
    lam += half * h * 0.5 * Math.PI * Math.cosh(t) / (ch * ch) / kRs / Math.sqrt(R)
  }
  times[CELLS] = lam
}

// The radius at Mino's lambda `lam` from the inner turning point (kerrRadial's table)
function radiusAt (lam: number) {
  let lo = 0
  let hi = CELLS
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (times[mid] <= lam) lo = mid
    else hi = mid
  }
  const span = times[hi] - times[lo]
  const f = span > 0 ? Math.min(Math.max((lam - times[lo]) / span, 0), 1) : 0
  const from = lo === 0 ? path[LO] : radii[lo]
  const to = hi === CELLS ? path[HI] : radii[hi]
  return from + (to - from) * f
}

// Its polar motion: umax^2 (zPolar), C and B, and Mino's lambda over chi from 0 to each of POLAR cells of a
// whole turn (the midpoint's rule, which over a whole period of a smooth integrand is exact to the doubles)
const POLAR = 64
const polarLam = new Float64Array(POLAR + 1)
let zPolar = 0
let cPolar = 1
let bPolar = 0
function kerrPolar () {
  const beta = ka * ka * (1 - kE * kE)
  const s = kQ + kL * kL + beta
  zPolar = kQ > 0 ? Math.min(2 * kQ / (s + Math.sqrt(Math.max(s * s - 4 * beta * kQ, 0))), 1) : 0
  bPolar = beta * zPolar
  cPolar = s - bPolar
  const h = 2 * Math.PI / POLAR
  let lam = 0
  for (let j = 0; j < POLAR; j++) {
    polarLam[j] = lam
    const sin = Math.sin((j + 0.5) * h)
    lam += h / Math.sqrt(Math.max(cPolar - bPolar * sin * sin, 1e-300))
  }
  polarLam[POLAR] = lam
}
// chi at Mino's lambda `lam` into the polar turn
function chiAt (lam: number) {
  let lo = 0
  let hi = POLAR
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (polarLam[mid] <= lam) lo = mid
    else hi = mid
  }
  const span = polarLam[hi] - polarLam[lo]
  const f = span > 0 ? Math.min(Math.max((lam - polarLam[lo]) / span, 0), 1) : 0
  return (lo + f) * 2 * Math.PI / POLAR
}

// Places slot `i` of matter in orbit round a spin at its age, into kerrState (its place from the hole and its
// speed, the scene's units): a birth of the class, every one of which stays (kerrOrbitPlaced), on its torus at an
// even far time: its radial and polar phases even in Mino's lambda and kept at dt / dlambda of their most, and
// its turn about the spin's axis even, which the turn of its plane about that axis (Lense-Thirring's, and the
// rest of Kerr's) evens over the ages
const kerrState = new Float64Array(6)
const motion = new Float64Array(3)
function kerrPlaced (i: number, seed: number) {
  word = placedWord(i, seed)
  let r0 = 0
  for (let tries = 0; tries < TRIES; tries++) {
    drawBirth()
    r0 = Math.hypot(born[0], born[1], born[2])
    trace(r0, born[6])
    if (path[STAYS] === 1) break
  }
  kerrPolar()
  const circle = path[LO] === path[HI]
  if (!circle) kerrRadial()
  const halfR = circle ? 0 : times[CELLS]
  const umax = Math.sqrt(zPolar)
  let most = 0
  for (let k = 0; k <= CELLS; k += 8) {
    const g = (circle ? r0 : k === CELLS ? path[HI] : radii[k]) / kRs
    for (let q = 0; q <= 4; q++) most = Math.max(most, farRate(g, umax * q / 4))
  }
  most *= 1.05
  let r = r0
  let going = true
  let chi = 0
  for (let tries = 0; tries < TRIES; tries++) {
    if (!circle) {
      const lam = chance() * 2 * halfR
      going = lam < halfR
      r = radiusAt(going ? lam : 2 * halfR - lam)
    }
    chi = chiAt(chance() * polarLam[POLAR])
    if (chance() * most <= farRate(r / kRs, umax * Math.sin(chi))) break
  }
  const u = umax * Math.sin(chi)
  const phi = chance() * 2 * Math.PI
  // The plane across the axis: e1 = normalize(axis x (x or y)), e2 = axis x e1
  const ax = kAxis3[0]
  const ay = kAxis3[1]
  const az = kAxis3[2]
  const px = Math.abs(ax) < 0.9 ? 1 : 0
  const py = 1 - px
  let e1x = -az * py
  let e1y = az * px
  let e1z = ax * py - ay * px
  const e1l = Math.hypot(e1x, e1y, e1z)
  e1x /= e1l
  e1y /= e1l
  e1z /= e1l
  const e2x = ay * e1z - az * e1y
  const e2y = az * e1x - ax * e1z
  const e2z = ax * e1y - ay * e1x
  const across = Math.sqrt(Math.max(1 - u * u, 0))
  const c = Math.cos(phi) * across
  const s = Math.sin(phi) * across
  const x = (e1x * c + e2x * s + ax * u) * r
  const y = (e1y * c + e2y * s + ay * u) * r
  const z = (e1z * c + e2z * s + az * u) * r
  kHeld[0] = kE
  kHeld[1] = kL
  kHeld[2] = kK
  kHeld[3] = kQ
  // Out along the radius on the way from the inner turning point; away from the axis while u falls
  orbitMotion(x / kRs, y / kRs, z / kRs, ax, ay, az, 2 * ka, kHeld, going ? 1 : -1, Math.cos(chi) > 0 ? -1 : 1, motion)
  kerrState[0] = x
  kerrState[1] = y
  kerrState[2] = z
  kerrState[3] = motion[0] * light
  kerrState[4] = motion[1] * light
  kerrState[5] = motion[2] * light
}

// Whether matter in orbit round a spin can be placed (kerrPlaced): Orbit Drag 0, a hole that does not move, every
// birth of its band on an orbit that stays (traced over its band's radii, lifts, scatter's ends and middle and
// sixteen angles round it, and SAMPLES births drawn), and every orbit within the field: no farther from the hole
// than the camera's plane or the far end, as its plane turns about the spin's axis
function * kerrOrbitPlaced (step: StepSettings): Generator<void, boolean, void> {
  if (step.fieldViscosity !== 0) return false
  if (step.holeVelX !== 0 || step.holeVelY !== 0 || step.holeVelZ !== 0) return false
  let reach = 0
  for (let k = 0; k <= 32; k++) {
    for (const lift of [-1, 0, 1]) {
      for (const us of scatter > 0 ? [0, 0.5, 1] : [0.5]) {
        for (let q = 0; q < 16; q++) {
          bornFrom(k / 32, q * Math.PI / 8, lift, us)
          trace(Math.hypot(born[0], born[1], born[2]), born[6])
          if (path[STAYS] !== 1) return false
          reach = Math.max(reach, path[HI])
          yield
        }
      }
    }
  }
  word = 0x9e3779b9
  for (let k = 0; k < SAMPLES; k++) {
    drawBirth()
    trace(Math.hypot(born[0], born[1], born[2]), born[6])
    if (path[STAYS] !== 1) return false
    reach = Math.max(reach, path[HI])
    yield
  }
  if (!(hole[2] - reach > 0) || !(hole[2] + reach < step.farZ)) return false
  staying = 1
  keep()
  return true
}

// The far times of the birth path holds that stays, 60 Hz frames, into periods: its radial turn, its polar turn
// and the turn of its plane about the spin's axis, 2 pi / ||Omega_phi| - Omega_theta|, each from Mino's
// frequencies and the far clock's mean over its torus (Gamma)
const periods = new Float64Array(3)
function kerrPeriods (r0: number) {
  kerrPolar()
  const circle = path[LO] === path[HI]
  if (!circle) kerrRadial()
  const halfR = circle ? 0 : times[CELLS]
  const umax = Math.sqrt(zPolar)
  // Gamma and the radial part of the turn about the axis, over the radial nodes by lambda and the polar cells
  let gamma = 0
  let weight = 0
  let phiR = 0
  for (let k = 0; k < (circle ? 1 : CELLS); k++) {
    const g = (circle ? r0 : radii[k]) / kRs
    const dl = circle ? 1 : times[k + 1] - times[k]
    const P = kE * (g * g + ka * ka) - ka * kL
    phiR += (ka * P / (g * g - g + ka * ka) - ka * kE) * dl
    for (let j = 0; j < POLAR; j += 4) {
      const w = dl * (polarLam[j + 1] - polarLam[j])
      gamma += farRate(g, umax * Math.sin((j + 0.5) * 2 * Math.PI / POLAR)) * w
      weight += w
    }
  }
  gamma /= weight
  phiR /= circle ? 1 : halfR
  // The polar part, L / (1 - u^2) over the polar turn, chi taken through tan chi = tan psi / sqrt(1 - z), on
  // which it is smooth however near the axis the orbit passes
  let phiT = 0
  const lamT = polarLam[POLAR]
  if (kL !== 0 && zPolar < 1) {
    const root = Math.sqrt(1 - zPolar)
    let sum = 0
    for (let j = 0; j < 32; j++) {
      const chi = Math.atan(Math.tan((j + 0.5) * Math.PI / 64) / root)
      const sin = Math.sin(chi)
      sum += 1 / Math.sqrt(Math.max(cPolar - bPolar * sin * sin, 1e-300))
    }
    phiT = 4 * kL / root * sum * (Math.PI / 64) / lamT
  }
  const unit = kRs / Math.max(light, 1e-12)
  const omegaPhi = (phiR + phiT) / gamma
  const omegaTheta = 2 * Math.PI / (lamT * gamma)
  periods[0] = circle ? 0 : 2 * halfR * gamma * unit
  periods[1] = lamT * gamma * unit
  periods[2] = 2 * Math.PI / Math.max(Math.abs(Math.abs(omegaPhi) - omegaTheta), 1e-300) * unit
}

/**
 * The longest time of matter in orbit round a spin (kerrPeriods), 60 Hz frames: over SAMPLES births each one's
 * radial and polar turn where it stays and the turn of its plane about the spin's axis where nothing winds it in
 * first (Orbit Drag 0, or 1 / (2 pi Orbit Drag) turns), or how long it lasts where it does not; a circle that does
 * not stay, ROUNDING e-folds of its going off; the turn of the circle going with the spin at the band's outer
 * edge, and Orbit Drag's winding; and where some stay and some do not, the births a slot takes to come on one that
 * stays, ln SAMPLES over the share that stays of the longest that does not.
 */
function * kerrOrbitTime (viscosity: number): Generator<void, number, void> {
  const edge = Math.max(outer * radiusPx, lowest) * unit * Math.sqrt(1 + thick * thick)
  const unitTime = kRs / Math.max(light, 1e-12)
  const turn = 2 * Math.PI / orbitRate(edge / kRs, 2 * ka) * unitTime
  const wound = viscosity > 0 ? turn / (2 * Math.PI * viscosity) : Infinity
  let longest = Math.max(turn, Number.isFinite(wound) ? wound : 0)
  let lasts = 0
  let stays = 0
  word = 0x7f4a7c15
  for (let k = 0; k < SAMPLES; k++) {
    drawBirth()
    const r0 = Math.hypot(born[0], born[1], born[2])
    trace(r0, born[6])
    let own = 0
    if (path[STAYS] === GONE) own = 0
    else if (path[STAYS] === 1) {
      stays++
      kerrPeriods(r0)
      own = Math.max(periods[0], periods[1], Math.min(periods[2], wound))
    } else if (path[LO] === path[HI]) {
      // R grows as kappa^2 (r - r0)^2 off a circle that does not stay, kappa^2 half R'' a lambda
      const g = r0 / kRs
      const h = 1e-3 * g
      const curve = (carterOver(g + h) + carterOver(g - h)) / (h * h)
      own = ROUNDING / Math.sqrt(Math.max(0.5 * curve, 1e-300)) * farRate(g, 0) * unitTime
      lasts = Math.max(lasts, own)
    } else {
      // How long it lasts, its lambda to the end at the most of the far clock's rate along it
      kerrPolar()
      kerrRadial()
      let most = 0
      for (let q = 0; q <= CELLS; q += 8) most = Math.max(most, farRate(radii[q] / kRs, 0), farRate(radii[q] / kRs, Math.sqrt(zPolar)))
      own = times[CELLS] * most * unitTime
      lasts = Math.max(lasts, own)
    }
    if (own > longest) longest = own
    yield
  }
  const share = stays / SAMPLES
  if (viscosity === 0 && share > 0 && share < 1) longest = Math.max(longest, lasts * Math.log(SAMPLES) / share)
  return longest
}

// How fast a birth's place turns about the hole along the way it goes round, radians a frame of its time s, at r
// on its orbit with angular momentum L: L / r^2, and round a spin Kerr's (aP / Delta - aE + L) / r^2
function turnRate (r: number, L: number) {
  if (!(ka > 0)) return L / (r * r)
  const g = r / kRs
  const P = kE * (g * g + ka * ka) - ka * kL
  const delta = g * g - g + ka * ka
  return kSign * (light / kRs) * (ka * P / delta - ka * kE + kL) / (g * g)
}

// How many times the law has been asked for a speed (radialSq) since the module was loaded: the work of placing,
// which a frame's slice of it is counted in (orbitSpent; send in field_feedback.ts)
let spent = 0
/** The work placing has done so far, in the law's evaluations: a count that only grows. */
export const orbitSpent = () => spent

// Its speed squared from the radius at r, on the orbit that turns at r0 with angular momentum squared L2
function radialSq (r: number, r0: number, L2: number) {
  spent++
  if (ka > 0) {
    const g = r / kRs
    return light * light * carterOver(g) / (g * g * g * g)
  }
  return 2 * (potential(r0) - potential(r)) + 2 * (termPotential(r0, L2) - termPotential(r, L2)) + L2 * (1 / (r0 * r0) - 1 / (r * r))
}

// Far Clock's pace at r for a speed from the radius squared ur2 and round it ut2, in light's (ownClock)
function pace (r: number, ur2: number, ut2: number) {
  if (!(clockShare > 0)) return 1
  if (ka > 0) {
    const g = Math.max(r, capture) / kRs
    const delta = g * g - g + ka * ka
    const big = (g * g + ka * ka) * (g * g + ka * ka) - ka * ka * delta
    return 1 + (g * g * delta / (big * kE - ka * g * kL) - 1) * clockShare
  }
  const lapse = Math.max(1 - rs / Math.max(r, capture), 0)
  return 1 + (lapse / Math.sqrt(Math.max(lapse * (1 + ut2) + ur2, 1e-6)) - 1) * clockShare
}

// The circle's turn at r by the far camera's clock, 60 Hz frames
function circleTime (r: number) {
  const v = circleAt(r)
  if (ka > 0) {
    // Round a spin, the circle's own constants (born[] says the way round, as the class's births go)
    kerrBirth(r, v)
    return 2 * Math.PI / Math.abs(turnRate(r, 0)) / pace(r, 0, 0)
  }
  return 2 * Math.PI * r / v / pace(r, 0, light > 0 ? v * v / (light * light) : 0)
}

// Draws a birth in orbit (orbitBirth) into `born` with `chance`: in space, or on the sheet (sheetDrawn)
function drawBirth () {
  if (cls === 1) {
    const ua = chance()
    const angle = chance() * Math.PI * 2
    bornFrom(ua, angle, 0, chance())
    return
  }
  const ua = chance()
  const angle = chance() * Math.PI * 2
  const lift = chance() + chance() - 1
  bornFrom(ua, angle, lift, chance())
}

// A birth into `born` from the numbers it is drawn from: its place in its band `ua`, its angle, its lift in
// [-1, 1] (in space) and its scatter `us`, each in [0, 1)
function bornFrom (ua: number, angle: number, height: number, us: number) {
  if (cls === 1) {
    sheetFrom(ua, angle, us)
    return
  }
  const radii = Math.sqrt(inner * inner + (outer * outer - inner * inner) * ua)
  const dist = Math.max(radii * radiusPx, lowest)
  const lift = thick * dist * height
  const spread = 1 + scatter * (2 * us - 1)
  const c = Math.cos(angle) * dist
  const s = Math.sin(angle) * dist
  const x = (first[0] * c + across[0] * s - swirl[0] * lift) * unit
  const y = (first[1] * c + across[1] * s - swirl[1] * lift) * unit
  const z = (first[2] * c + across[2] * s - swirl[2] * lift) * unit
  // round = normalize(cross(-from, swirl)) * Orbit Sense
  let rx = -(y * swirl[2] - z * swirl[1])
  let ry = -(z * swirl[0] - x * swirl[2])
  let rz = -(x * swirl[1] - y * swirl[0])
  const rl = Math.hypot(rx, ry, rz) || 1
  rx *= sense / rl
  ry *= sense / rl
  rz *= sense / rl
  born[0] = x
  born[1] = y
  born[2] = z
  born[3] = rx
  born[4] = ry
  born[5] = rz
  born[6] = (ka > 0 ? kerrSpeed() : circleAt(Math.hypot(x, y, z))) * spread
}

// The orbit from a turning point at r0 moving round at v0 into `path`: the other end it reaches, the capture
// or Orbit Reach where it goes on to them, and whether it stays between two turning points
function trace (r0: number, v0: number) {
  const L2 = r0 * r0 * v0 * v0
  path[MOMENTUM] = r0 * v0
  path[LO] = r0
  path[HI] = r0
  if (!(r0 < madeAnew)) {
    path[STAYS] = GONE
    return
  }
  let out = 1
  let circle = false
  if (ka > 0) {
    // Round a spin: its constants, and Carter's R either side of its birth, which is a turning point of it
    kerrBirth(r0, v0)
    const up = radialSq(r0 * (1 + 1e-7), r0, L2)
    const down = radialSq(r0 * (1 - 1e-7), r0, L2)
    out = up > down ? 1 : -1
    circle = Math.abs(up - down) <= 1e-3 * Math.abs(up + down)
  } else {
    // Which way it first goes: out where the pull and the term pull less than the turn needs
    const pulled = A * Math.pow(r0, -n) * (1 + (rel > 0 ? 3 * rel * L2 / (light * light * r0 * r0) : 0))
    const slope = L2 / (r0 * r0 * r0) - pulled
    out = slope > 0 ? 1 : -1
    circle = Math.abs(slope) <= 1e-12 * pulled
  }
  path[OUT] = out
  // A circle: the turn's two radii are one, where it stays if its neighbours are turning points on either side
  if (circle) {
    path[LO] = r0
    path[HI] = r0
    path[STAYS] = radialSq(r0 * (1 + 1e-4), r0, L2) < 0 && radialSq(r0 * (1 - 1e-4), r0, L2) < 0 ? 1 : 0
    return
  }
  // Outward to Orbit Reach, inward to the capture: the first radius where its speed from the radius is gone
  const end = out > 0 ? madeAnew : capture
  const most = Math.abs(Math.log(end / r0))
  let before = 0
  let turn = -1
  // Steps in the log of the radius growing from a billionth by thirds to SEARCH_STEP, then SEARCH_STEP each, so
  // a turning point beside a circle and the band relativity's barrier leaves are both found
  for (let x = 1e-9; ; x = x < SEARCH_STEP ? x * 1.3 : x + SEARCH_STEP) {
    const at = Math.min(x, most)
    if (radialSq(r0 * Math.exp(out * at), r0, L2) < 0) {
      let lo = before
      let hi = at
      for (let k = 0; k < 48; k++) {
        const mid = 0.5 * (lo + hi)
        if (radialSq(r0 * Math.exp(out * mid), r0, L2) < 0) hi = mid
        else lo = mid
      }
      turn = r0 * Math.exp(out * lo)
      break
    }
    if (at >= most) break
    before = at
  }
  const other = turn > 0 ? turn : end
  path[STAYS] = turn > 0 ? 1 : 0
  path[LO] = Math.min(r0, other)
  path[HI] = Math.max(r0, other)
}

// The far time and the angle swept from path's inner radius out to each node (radii), cumulative: each node's
// share is laid on the cell it opens, so the last node's sum is the whole
function sweep (r0: number) {
  const a = path[LO]
  const b = path[HI]
  const half = 0.5 * (b - a)
  const L = path[MOMENTUM]
  const L2 = L * L
  const c2 = light * light
  const h = 2 * NODE_REACH / CELLS
  // A fall from rest (Sheet Orbit 0) has no speed round to be held off 0 by, and its first nodes lie within a
  // rounding of its start, where its speed squared reads 0: there it grows as the way fallen, so it is read off a
  // millionth of its radius on (FROM_REST)
  const near = L2 === 0 ? Math.min(FROM_REST * r0, b - a) : 0
  const gathers = near > 0 ? radialSq(r0 + path[OUT] * near, r0, 0) / near : 0
  let time = 0
  let angle = 0
  for (let k = 0; k < NODES; k++) {
    const t = -NODE_REACH + k * h
    const u = 0.5 * Math.PI * Math.sinh(t)
    const x = Math.tanh(u)
    const ch = Math.cosh(u)
    // 1 - |x| worked out without its cancellation near an end
    const gap = 1 / (ch * ch * (1 + Math.abs(x)))
    const rr = x < 0 ? a + half * gap : b - half * gap
    radii[k] = rr
    const dr = half * h * 0.5 * Math.PI * Math.cosh(t) / (ch * ch)
    // Held off 0 by a billionth of its speed round squared: a turning point a search stepped over gives a long
    // time, not one past every clock's
    const fallen = near > 0 ? (x < 0) === (path[OUT] > 0) ? half * gap : b - a - half * gap : 0
    const vr2 = fallen < near ? gathers * fallen : Math.max(radialSq(rr, r0, L2), 1e-9 * L2 / (rr * rr), 1e-300)
    const own = dr / Math.sqrt(vr2)
    const clock = light > 0 ? pace(rr, vr2 / c2, L2 / (rr * rr * c2)) : 1
    times[k] = time
    angles[k] = angle
    time += own / clock
    angle += turnRate(rr, L) * own
  }
  // The whole, on the last node
  times[CELLS] = time
  angles[CELLS] = angle
}

// The radius, the angle swept and the speed from the radius after far time `t` from path's inner radius
// toward its outer, into `at`
const at = new Float64Array(3)
function along (t: number, r0: number) {
  const a = path[LO]
  const b = path[HI]
  let lo = 0
  let hi = CELLS
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (times[mid] <= t) lo = mid
    else hi = mid
  }
  const span = times[hi] - times[lo]
  const f = span > 0 ? Math.min(Math.max((t - times[lo]) / span, 0), 1) : 0
  // The cell runs from node lo's radius to node hi's, the path's ends beyond the first and the last
  const from = lo === 0 ? a : radii[lo]
  const to = hi === CELLS ? b : radii[hi]
  const r = from + (to - from) * f
  at[0] = r
  at[1] = angles[lo] + (angles[hi] - angles[lo]) * f
  const L = path[MOMENTUM]
  at[2] = Math.sqrt(Math.max(radialSq(r, r0, L * L), 0))
}

// Whether the births of the class can each be placed: every orbit they can be born on keeps within the field
// (the camera's plane and the far end, which make anew what reaches them by a turn of its plane no integral
// gives), and at Orbit Scatter 0 every circle of the band stays, since one that does not the card leaves only
// by its rounding
function * orbitPlaced (step: StepSettings): Generator<void, boolean, void> {
  if (step.fieldViscosity !== 0) return false
  if (step.holeVelX !== 0 || step.holeVelY !== 0 || step.holeVelZ !== 0) return false
  let reach = 0
  const tilt = Math.sqrt(1 + thick * thick)
  for (let k = 0; k <= 32; k++) {
    const r0 = Math.max((inner + (outer - inner) * k / 32) * radiusPx, lowest) * unit
    for (const far of [r0, r0 * tilt]) {
      const v = circleAt(far)
      trace(far, v * (1 + scatter))
      reach = Math.max(reach, path[STAYS] === 1 ? path[HI] : madeAnew)
      trace(far, v * (1 - scatter))
      reach = Math.max(reach, path[STAYS] === 1 ? path[HI] : far)
      if (scatter === 0) {
        trace(far, v)
        if (path[STAYS] === 0 && path[LO] === path[HI]) return false
      }
      yield
    }
  }
  // An orbit keeps to its plane, which leans off the swirl's equator by no more than its birth's lift does: so
  // it reaches no farther along the line of sight than its radius times the sine of the plane's most lean from
  // the camera's
  const lean = Math.min(Math.acos(Math.min(Math.abs(swirl[2]), 1)) + Math.atan(thick), Math.PI / 2)
  const deep = reach * Math.sin(lean)
  if (!(hole[2] - deep > 0) || !(hole[2] + deep < step.farZ)) return false
  return yield * weigh()
}

/**
 * The longest time of the class at the numbers prepareOrbits laid, by the far camera's clock in 60 Hz frames:
 * the longest of SAMPLES births' own, each its turn between its turning points where it stays and otherwise the
 * time it lasts until a horizon takes it or Orbit Reach makes it anew (a circle that does not stay, which the
 * card leaves by its rounding, ROUNDING e-folds of its going off); the turn of the circle at its band's outer
 * edge; and the time Orbit Drag `viscosity` takes to wind it in from there, 1 / (2 pi Orbit Drag) of those turns.
 */
function * orbitTime (viscosity: number): Generator<void, number, void> {
  const edge = cls === 1 ? sheetOuter : Math.max(outer * radiusPx, lowest) * unit * Math.sqrt(1 + thick * thick)
  const turn = circleTime(edge)
  let longest = turn
  // The longest a birth lasts that does not stay: a class of which a share under STAY_LEAST stays settles as
  // its slots are born on one of those, ln SAMPLES / staying births each
  let lasts = 0
  word = 0x7f4a7c15
  for (let k = 0; k < SAMPLES; k++) {
    drawBirth()
    const r0 = Math.hypot(born[0], born[1], born[2])
    trace(r0, born[6])
    let own = 0
    if (path[STAYS] === GONE) own = 0
    else if (path[LO] === path[HI]) {
      if (path[STAYS] === 1) own = circleTime(r0)
      else {
        // ṙ grows as lambda (r - r0) off a circle that does not stay, lambda^2 its speed squared's curvature
        const L2 = path[MOMENTUM] * path[MOMENTUM]
        const h = 1e-3 * r0
        const curve = (radialSq(r0 + h, r0, L2) + radialSq(r0 - h, r0, L2)) / (h * h)
        own = ROUNDING / Math.sqrt(Math.max(0.5 * curve, 1e-300)) / pace(r0, 0, light > 0 ? born[6] * born[6] / (light * light) : 0)
      }
    } else {
      sweep(r0)
      own = (path[STAYS] === 1 ? 2 : 1) * times[CELLS]
      if (path[STAYS] === 0) lasts = Math.max(lasts, own)
    }
    if (own > longest) longest = own
    yield
  }
  const share = viscosity > 0 ? 0 : yield * stayShare()
  if (share > 0 && share < STAY_LEAST) longest = Math.max(longest, lasts * Math.log(SAMPLES) / share)
  return Math.max(longest, viscosity > 0 ? turn / (2 * Math.PI * viscosity) : 0)
}

// ---- Matter on the sheet (Particles on Sheet, E13d): the same law in the main hole's equator, in its radii ----

// A particle on the sheet that flies this many times Disc Reach from the hole is made anew (SHEET_ESCAPE in
// step_sheet.ts): held by memory, not a look (G9), as the field's particles are a fixed number, and one flown past
// where the sheet is drawn is one the picture loses
export const SHEET_ESCAPE = 1.6

// The sheet's band (sheetBorn in step_birth.ts) and Sheet Orbit, in the hole's radii
let sheetInner = 0
let sheetOuter = 0
let sheetOrbit = 1

/** Whether particle `i` lives on the sheet at a share of `share` (ownSheet in step_chance.ts). */
export const ownSheet = (i: number, share: number) => drawn(streamWord(STREAMS.sheet, i)) < share

/**
 * The radius inside which the main hole's well on the sheet takes a particle, in the hole's radii (sheetWell
 * in step_sheet.ts): the photon sphere of the hole the well is drawn for, round a spin along the sheet's
 * normal the circle light runs round with it, or the sphere of no return where that lies farther out
 * (kerrSheetTaken), at the share of the hole's radius the throat
 * stands at (Well Width); a star's surface in its stead, where it stands at or above 1.
 */
export function sheetBottom (step: StepSettings) {
  const width = step.sheet.throat / Math.max(step.holeRadius, 1e-6)
  let bottom = PHOTON_SPHERE / SHADOW_RADII
  if (step.sheet.star >= 1) {
    const x = 1 / step.sheet.star
    bottom = 1 / SHADOW_RADII / (x / (3 * Math.cos(Math.acos(-x) / 3)))
  } else if (step.sheet.spin > 0) {
    bottom = kerrSheetTaken(step.sheet.spin) / SHADOW_RADII
  }
  return bottom * width
}

/** The part of the main hole's spin along the sheet's normal, which moves matter on the sheet (sheetSpin in step_sheet.ts). */
export function sheetSpinOf (step: StepSettings) {
  const normal = step.sheet.equator
  return step.spinRight * normal[6] - step.spinUp * normal[7] - step.spinToward * normal[8]
}

/**
 * Whether a spinning hole moves matter by Kerr's geodesic itself: at nature's knobs, Pull Falloff 2, Relativity 1,
 * Gravity 1, Frame Drag 1 and Drag Falloff 0 (spunPull, kerrTurn in step_kerr.ts), with light to measure it by.
 * Off them the step mixes Kerr's terms in by shares, which keep no Carter's constant, and no integral places it.
 */
export function kerrExact (step: StepSettings) {
  return step.gravityFalloff === 2 && step.gravityRelativity === 1 && step.gravityStrength === 1 && step.frameDrag === 1 && step.frameDragFalloff === 0 && fieldLight(step) > 0
}

/** Lays the numbers of `step` its births on the sheet are drawn and placed by, in the hole's radii. */
export function prepareSheet (step: StepSettings) {
  cls = 1
  n = step.gravityFalloff
  // pullAt(r, mass, 1 / R) of the step: edgePull / R (1 / mass) (mass / r)^n
  A = edgePull(step) / Math.max(step.holeRadius, 1e-6) * Math.pow(step.holeMass, n - 1)
  light = fieldLight(step) / Math.max(step.holeRadius, 1e-6)
  rel = light > 0 ? Math.max(step.gravityRelativity, 0) : 0
  clockShare = light > 0 ? step.gravityFarClock : 0
  rs = step.holeMass / SHADOW_RADII
  capture = sheetBottom(step)
  madeAnew = SHEET_ESCAPE * Math.max(step.gridRideReach, 3)
  // Round the spin's part along the sheet's normal, Kerr's law in its equator (sheetFall), whose births go round
  // the way Orbital Force turns: about the normal's other way at Orbit Sense 1 (sheetBorn)
  const spin = sheetSpinOf(step)
  ka = 0.5 * Math.abs(spin)
  kRs = rs
  kAxis = spin < 0 ? -1 : 1
  kPrograde = -step.orbitSense * kAxis > 0 ? 1 : -1
  closed = n === 2 && rel === 0 && ka === 0
  sheetInner = Math.max(step.sheetLastOrbit / SHADOW_RADII, capture * BIRTH_OFF_WELL)
  sheetOuter = Math.max(step.gridRideReach, sheetInner * BIRTH_BAND_LEAST)
  sheetOrbit = step.gridRideOrbit
  scatter = step.fieldOrbitScatter
  sense = step.orbitSense
  staying = 0
  longest = 0
  keep()
}

// A birth on the sheet (sheetBorn, orbitBirth) into `born`: in the plane's two directions, from the
// hole, evenly in radius over the band, round it the way Orbital Force turns at Sheet Orbit of the circle's
// speed, scattered by Orbit Scatter
function sheetFrom (ua: number, angle: number, us: number) {
  const r = sheetInner + (sheetOuter - sheetInner) * ua
  const spread = 1 + scatter * (2 * us - 1)
  const x = Math.cos(angle)
  const y = Math.sin(angle)
  born[0] = x * r
  born[1] = y * r
  born[2] = 0
  born[3] = y * sense
  born[4] = -x * sense
  born[5] = 0
  born[6] = circleAt(r) * sheetOrbit * spread
}

// Whether the sheet's births can each be placed: in the plane no orbit leaves the field but past the escape,
// which a turning point gives; at Orbit Scatter 0 and Sheet Orbit 1 every circle of the band stays (orbitPlaced
// says why); the share that stays and the longest span of one that does not, over SAMPLES births
function * sheetPlaced (step: StepSettings): Generator<void, boolean, void> {
  if (step.fieldViscosity !== 0 || step.sheet.star >= 1) return false
  if (scatter === 0 && sheetOrbit === 1) {
    for (let k = 0; k <= 32; k++) {
      const r0 = sheetInner + (sheetOuter - sheetInner) * k / 32
      trace(r0, circleAt(r0))
      if (path[STAYS] === 0 && path[LO] === path[HI]) return false
      yield
    }
  }
  return yield * weigh()
}

const sheetAsked = new Float64Array(KEYS).fill(NaN)
let sheetKindWas = ORBIT_NONE
let sheetSpanWas = 0

/**
 * What the sheet's matter's past is at `step` (orbitKind for the sheet): ORBIT_NONE with none on it, ORBIT_WHOLE
 * with a spin or a second hole, which the step alone moves it by, and otherwise placed at its age or carried
 * over its span (sheetSpan). Asked as newborn go up, never by a frame that has none.
 */
export function sheetKind (step: StepSettings, work = Infinity) {
  if (!(step.ride > 0) || !(step.holeRadius > 0) || !(step.gravityStrength > 0)) return ORBIT_NONE
  // A second hole's pull moves it too, and a growing space's push (E40); round a spin's part along its normal,
  // Kerr's law at nature's knobs alone has the integrals that place it (E13e)
  const spin = sheetSpinOf(step)
  if (step.companionRadius > 0 || step.holeLift > 0 || (spin !== 0 && !kerrExact(step))) return ORBIT_WHOLE
  const now = [step.holeRadius, step.holeMass, step.gravityFalloff, step.gravityStrength, step.light, step.gravityRelativity, step.gravityFarClock,
    step.sheet.throat, step.sheet.star, step.gridRideReach, step.sheetLastOrbit, step.gridRideOrbit, step.fieldOrbitScatter, step.orbitSense,
    step.ride, step.fieldViscosity, edgePull(step), spin, step.frameDrag, step.frameDragFalloff, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  let same = true
  for (let k = 0; k < KEYS; k++) {
    if (sheetAsked[k] !== now[k]) same = false
    sheetAsked[k] = now[k]
  }
  if (same && sheetDone) return sheetKindWas
  if (!same || jobClass !== 1 || cls !== 1) {
    sheetDone = false
    job = sheetJob(step)
    jobClass = 1
  }
  if (!drive(work)) return ORBIT_PENDING
  sheetDone = true
  return sheetKindWas
}

// The sheet's kind and span worked out, an orbit traced at a time (drive)
function * sheetJob (step: StepSettings): Generator<void, void, void> {
  const viscosity = step.fieldViscosity
  prepareSheet(step)
  const placed = yield * sheetPlaced(step)
  const longest = placed ? 0 : yield * orbitTime(viscosity)
  sheetKindWas = placed ? ORBIT_PLACED : ORBIT_CARRIED
  sheetSpanWas = placed ? 0 : ORBIT_SPANS * longest
}

/** The far time, 60 Hz frames, the card carries the sheet's matter over where sheetKind last gave ORBIT_CARRIED. */
export const sheetSpan = () => sheetSpanWas

/**
 * Places particle `i` of `field`, a slot of the sheet (ownSheet), at its age on its orbit in the equator, where
 * sheetKind gives ORBIT_PLACED, and writes its record's state into `out` and `bits` from `at` on, as placeOrbit
 * does: its place in the hole's radii and SHEET_SHARE, its speed in radii a 60 Hz frame.
 */
export function placeSheet (field: ParticleField, i: number, seed: number, out: Float32Array, bits: Uint32Array, o: number) {
  use(1)
  aged(i, seed)
  const r = at[0]
  const angle = at[1]
  const radial = at[2]
  const r0 = Math.hypot(born[0], born[1])
  const ex = born[0] / r0
  const ey = born[1] / r0
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  // The way round at birth is +-(ey, -ex): the angle swept turns the outward way toward it
  const ux = ex * cos + born[3] * sin
  const uy = ey * cos + born[4] * sin
  const round = path[MOMENTUM] / r
  out[o] = ux * r
  out[o + 1] = uy * r
  out[o + 2] = 0
  out[o + 3] = SHEET_SHARE
  out[o + 4] = ux * radial + (born[3] * cos - ex * sin) * round
  out[o + 5] = uy * radial + (born[4] * cos - ey * sin) * round
  out[o + 6] = 0
  out[o + 7] = field.alpha[i]
  out[o + 8] = field.pulsePhase[i]
  out[o + 9] = 0
  bits[o + 10] = (field.color[i] & 0xffffff) | COLOR_KEPT
}

// The share of the class's births whose orbit stays (staying), over a grid of what a birth is drawn from, GRID
// points of its place in its band and of its scatter each and in space LIFTS of its lift, each weighed by how
// often a birth is drawn there: a share no sample of births would find is found. Where none stays and where
// STAY_LEAST or more does, its births are placed (true): those that do not, held each for as long as it lasts,
// the longest of SAMPLES births' spans (longest); those that do, drawn until one is, some 1 / staying draws.
// Between, too few stay to draw and too many to leave out, and the card carries it (orbitTime)
function * weigh (): Generator<void, boolean, void> {
  staying = yield * stayShare()
  word = 0x9e3779b9
  longest = 0
  for (let k = 0; k < SAMPLES; k++) {
    drawBirth()
    const r0 = Math.hypot(born[0], born[1], born[2])
    trace(r0, born[6])
    if (path[STAYS] === 0 && path[LO] !== path[HI]) {
      sweep(r0)
      longest = Math.max(longest, times[CELLS])
    }
    yield
  }
  if (staying === 0) yield * layCells()
  keep()
  return staying === 0 || staying >= STAY_LEAST
}

// Where none of a class's births stays, a slot holds each birth for as long as it lasts, so it is found on one
// as often as that one is drawn times its span. Drawn whole that is a draw kept at its span's share of the
// longest, which near a circle that does not stay, whose births hover there long, kept one draw in some
// thirty. So the grid of stayShare is laid once with each cell's mass, how often a birth is drawn in it times
// the span of the one at its middle (cellMass, summed up to each cell), a cell is drawn by its mass, and a birth
// in it kept at its span's share of CELL_HEAD times the middle's: a birth that lasts longer than that is kept
// as if it lasted that long, which only a cell a circle that does not stay runs through holds
const CELL_COUNT = GRID * LIFTS * GRID
const CELL_HEAD = 2
const cellSums = [new Float64Array(CELL_COUNT), new Float64Array(CELL_COUNT)]
const cellSpans = [new Float64Array(CELL_COUNT), new Float64Array(CELL_COUNT)]
function * layCells (): Generator<void, void, void> {
  const lifts = cls === 1 || thick === 0 ? 1 : LIFTS
  const sums = cellSums[cls]
  const spans = cellSpans[cls]
  let sum = 0
  for (let c = 0; c < CELL_COUNT; c++) {
    const a = Math.floor(c / (LIFTS * GRID))
    const l = Math.floor(c / GRID) % LIFTS
    const b = c % GRID
    let mass = 0
    let lasts = 0
    if (l < lifts && (scatter > 0 || b === 0)) {
      const lift = lifts > 1 ? -1 + 2 * (l + 0.5) / lifts : 0
      bornFrom((a + 0.5) / GRID, 0, lift, scatter > 0 ? (b + 0.5) / GRID : 0.5)
      const r0 = Math.hypot(born[0], born[1], born[2])
      trace(r0, born[6])
      if (path[STAYS] === 0 && path[LO] !== path[HI]) {
        sweep(r0)
        lasts = times[CELLS]
        mass = (1 - Math.abs(lift)) * lasts
      }
      yield
    }
    spans[c] = lasts
    sum += mass
    sums[c] = sum
  }
}

// Draws a birth that none of whose class stays holds as long as it lasts, into `born`, traced and swept
function drawHeld () {
  const sums = cellSums[cls]
  const spans = cellSpans[cls]
  const lifts = cls === 1 || thick === 0 ? 1 : LIFTS
  for (let tries = 0; tries < TRIES; tries++) {
    const want = chance() * sums[CELL_COUNT - 1]
    let lo = 0
    let hi = CELL_COUNT - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (sums[mid] <= want) lo = mid + 1
      else hi = mid
    }
    const a = Math.floor(lo / (LIFTS * GRID))
    const l = Math.floor(lo / GRID) % LIFTS
    const b = lo % GRID
    let lift = 0
    if (lifts > 1) {
      // A lift in the cell as often as 1 - |lift|, against the most of that in the cell
      const low = -1 + 2 * l / lifts
      const high = -1 + 2 * (l + 1) / lifts
      lift = low + (high - low) * chance()
      const most = low < 0 && high > 0 ? 1 : 1 - Math.min(Math.abs(low), Math.abs(high))
      if (chance() * most > 1 - Math.abs(lift)) continue
    }
    bornFrom((a + chance()) / GRID, chance() * Math.PI * 2, lift, scatter > 0 ? (b + chance()) / GRID : 0.5)
    const r0 = Math.hypot(born[0], born[1], born[2])
    trace(r0, born[6])
    if (path[STAYS] !== 0 || path[LO] === path[HI]) continue
    sweep(r0)
    if (chance() * CELL_HEAD * spans[lo] < times[CELLS]) return
  }
}

function * stayShare (): Generator<void, number, void> {
  let stays = 0
  let all = 0
  const lifts = cls === 1 || thick === 0 ? 1 : LIFTS
  for (let a = 0; a < GRID; a++) {
    const ua = (a + 0.5) / GRID
    for (let l = 0; l < lifts; l++) {
      const lift = lifts > 1 ? -1 + 2 * (l + 0.5) / lifts : 0
      // A lift is the sum of two draws, as often drawn as 1 - |lift|
      const weight = 1 - Math.abs(lift)
      const r0 = cls === 1 ? sheetInner + (sheetOuter - sheetInner) * ua
        : Math.max(Math.sqrt(inner * inner + (outer * outer - inner * inner) * ua) * radiusPx, lowest) * unit * Math.sqrt(1 + thick * thick * lift * lift)
      const circle = circleAt(r0) * (cls === 1 ? sheetOrbit : 1)
      for (let b = 0; b < (scatter > 0 ? GRID : 1); b++) {
        trace(r0, circle * (1 + scatter * (2 * (b + 0.5) / GRID - 1)))
        all += weight
        if (path[STAYS] === 1) stays += weight
        yield
      }
    }
  }
  return stays / all
}

// The chances of a birth placed or drawn: a word of its own and the card's draw from it
let word = 0
// The first word of slot `i`'s birth of the class in use for the scene's `seed`
const placedWord = (i: number, seed: number) =>
  (Math.imul(i + 1, STREAMS.placed.times) ^ (Math.imul(seed | 0, STREAMS.placed.mix) + STREAMS.placed.plus + cls)) >>> 0
function chance () {
  word = streamWord(STREAMS.next, word)
  return drawn(word)
}

/**
 * Places particle `i` of `field`, a slot of matter in orbit (ownOrbit), at its age on its orbit, as the past
 * leaves it where orbitKind gives ORBIT_PLACED (prepareOrbits first), and writes its record's state into `out`
 * and `bits` (a view of the same floats) from `at` on: place and speed share 0, kept speed and alpha, phase,
 * claim and colour, the colour, alpha and phase the scene gave it. `seed` is the scene's.
 */
export function placeOrbit (field: ParticleField, i: number, seed: number, out: Float32Array, bits: Uint32Array, o: number) {
  use(0)
  if (ka > 0) {
    kerrPlaced(i, seed)
    for (let k = 0; k < 3; k++) {
      out[o + k] = hole[k] + kerrState[k]
      out[o + 4 + k] = kerrState[3 + k]
    }
    out[o + 3] = 0
    out[o + 7] = field.alpha[i]
    out[o + 8] = field.pulsePhase[i]
    out[o + 9] = 0
    bits[o + 10] = (field.color[i] & 0xffffff) | COLOR_KEPT
    return
  }
  aged(i, seed)
  const r = at[0]
  const angle = at[1]
  const radial = at[2]
  const r0 = Math.hypot(born[0], born[1], born[2])
  const ex = born[0] / r0
  const ey = born[1] / r0
  const ez = born[2] / r0
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const ux = ex * cos + born[3] * sin
  const uy = ey * cos + born[4] * sin
  const uz = ez * cos + born[5] * sin
  const round = path[MOMENTUM] / r
  out[o] = hole[0] + ux * r
  out[o + 1] = hole[1] + uy * r
  out[o + 2] = hole[2] + uz * r
  out[o + 3] = 0
  out[o + 4] = ux * radial + (born[3] * cos - ex * sin) * round
  out[o + 5] = uy * radial + (born[4] * cos - ey * sin) * round
  out[o + 6] = uz * radial + (born[5] * cos - ez * sin) * round
  out[o + 7] = field.alpha[i]
  out[o + 8] = field.pulsePhase[i]
  out[o + 9] = 0
  bits[o + 10] = (field.color[i] & 0xffffff) | COLOR_KEPT
}

// Draws slot `i`'s birth of the class in use and its age on that orbit (placeOrbit, placeSheet): into `born` the
// birth, into `at` the radius, the angle swept from the birth's place and the speed from the radius
function aged (i: number, seed: number) {
  word = placedWord(i, seed)
  let r0 = 0
  // A class that can stay ends on an orbit that stays: what a horizon takes or Orbit Reach makes anew is born
  // again in its band, until it is born on one. One that cannot holds each orbit for as long as it lasts
  if (staying === 0 && cellSums[cls][CELL_COUNT - 1] > 0) {
    drawHeld()
    r0 = Math.hypot(born[0], born[1], born[2])
  } else {
    for (let tries = 0; tries < TRIES; tries++) {
      drawBirth()
      r0 = Math.hypot(born[0], born[1], born[2])
      trace(r0, born[6])
      if (path[STAYS] === 1 || staying === 0) break
    }
  }
  let r = r0
  let angle = 0
  let radial = 0
  if (path[LO] === path[HI]) {
    angle = chance() * Math.PI * 2
  } else {
    sweep(r0)
    const half = times[CELLS]
    const whole = angles[CELLS]
    // Far time from its birth, which is at the inner radius going out or at the outer going in
    const fromInner = (t: number) => path[OUT] > 0 ? t : half - t
    if (path[STAYS] === 1) {
      const age = chance() * 2 * half
      const going = age < half
      const t = going ? age : 2 * half - age
      along(fromInner(t), r0)
      const swept = path[OUT] > 0 ? at[1] : whole - at[1]
      angle = going ? swept : 2 * whole - swept
      radial = (going ? 1 : -1) * path[OUT] * at[2]
      // An orbit that does not close turns its long axis each pass, which over its ages is even
      if (!closed) angle += chance() * Math.PI * 2
    } else {
      along(fromInner(chance() * half), r0)
      angle = path[OUT] > 0 ? at[1] : whole - at[1]
      radial = path[OUT] * at[2]
    }
    r = at[0]
  }
  at[0] = r
  at[1] = angle
  at[2] = radial
}

// The steps of the past a class of matter asks (orbitKind, sheetKind), its span carried or the falls
function classPast (kind: number, span: number) {
  const carried = kind === ORBIT_CARRIED ? Math.ceil(span / SETTLE_SCALE) : 0
  return kind === ORBIT_WHOLE || !Number.isFinite(carried) ? settleFalls() : carried
}

// What layNewbornPast reads and writes of a frame (FieldInput of field_feedback.ts)
export type PastFrame = Pick<FieldInput,
  'fieldBorn' | 'fieldCount' | 'fieldWork' | 'fieldPending' | 'fieldSettle' | 'fieldPlaced' | 'fieldRedrawn' | 'fieldOrbitPlaced' | 'fieldSheetPlaced'>

// The newborn's past, under the step's numbers of this frame (advance's stage laySheetAndPast in scene.ts): how
// it is carried, told the frame; `held` keeps the work its classes spent. Allocates nothing
export function layNewbornPast (settings: StepSettings, spawn: SpawnSettings, frame: PastFrame, held: { kindSpent: number }) {
  // How long the step carries newborn through their past before they are first stepped or shown, under the
  // numbers gathered above: the renderer does it whenever newborn go up, a frame with no time in it too. Where
  // every newborn falls from rest toward one hole, the main thread carries them through it by the fall itself
  // as they go up (newborn_fall.ts), and under Orbital Force with no flight it places them in the stream's
  // state (newborn_swirl.ts): the card runs none of it. Where no meridian plane holds there (a spin's axis or
  // the swirl's off the line of flight) the card runs the stream's state in passes, whose steps the far end's
  // births give as the newborn go up (fieldRedrawn)
  const pastSteps = settleSteps(settings, spawn)
  const fell = fallCarries(settings, spawn, pastSteps)
  const stream = fell ? STREAM_NONE : streamKind(settings, spawn)
  const placed = fell || stream === STREAM_PLACED
  // Matter in orbit and on the sheet each ask a past of their own (orbit_age.ts), worked out only as newborn go
  // up: placed at their age on the main thread, carried by the card over their own span, or the field's whole
  // past, the falls. The field's past is the longest its classes ask. A frame of the past (settle) works them
  // out for its budget of work, one class at a time, and the newborn wait until both are (fieldPending)
  const newborn = frame.fieldBorn < frame.fieldCount
  const spentBefore = orbitSpent()
  const orbit = newborn ? orbitKind(settings, frame.fieldWork) : ORBIT_NONE
  const sheet = newborn && orbit !== ORBIT_PENDING ? sheetKind(settings, Math.max(frame.fieldWork - (orbitSpent() - spentBefore), 0)) : ORBIT_NONE
  held.kindSpent += orbitSpent() - spentBefore
  frame.fieldPending = orbit === ORBIT_PENDING || sheet === ORBIT_PENDING
  frame.fieldSettle = Math.max(placed ? 0 : pastSteps, classPast(orbit, orbitSpan()), classPast(sheet, sheetSpan()))
  frame.fieldPlaced = placed ? Math.max(pastSteps, 1) : 0
  frame.fieldRedrawn = stream === STREAM_REDRAWN
  frame.fieldOrbitPlaced = orbit === ORBIT_PLACED
  frame.fieldSheetPlaced = sheet === ORBIT_PLACED
}
