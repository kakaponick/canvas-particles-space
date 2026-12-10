// Matter in orbit's own past (E13c, docs/scene.md, "Matter in orbit is born at its age"). A share of the field
// is born in orbit (Orbit Birth, orbitBirth in step_birth.ts): in its band round the main hole, at the speed of
// the circle through its place scattered by Orbit Scatter, lifted off the equator by Orbit Thickness. A stream
// gives birth all along, so what the camera finds of it has lived every age: born all at once, it went round
// in step for good, a ring that breathed in and out with no end (Viscosity 0, Orbit Spread 0, Thickness 0.5:
// its counts by height 8 to 18 standard deviations apart at any two times on the step's model, 10.12.2026).
//
// Where the step moves it by gravity alone, round one hole that neither spins nor moves, with no gas and no
// jets' field (Viscosity 0, orbitPlaced), the main thread places it at its age (placeOrbit): its orbit, a plane
// one under the step's own law (the pull falling by Pull Falloff, relativity's term, Far Clock's pace), is a
// one-dimensional integral between its turning points, and it stands at an age even over its turn, with the
// turn of its long axis even too where the orbit does not close. What a horizon takes or Jet Length makes anew
// is made anew in its band at once, so a slot that can be born on an orbit that stays ends on one; where none
// stays (Pull Falloff 3 and up, where no circle is stable), a slot holds each orbit as long as it lasts, at an
// age even over that span. Elsewhere the card carries it (orbitSpan): its births spread over the past's steps
// (orbitWaits in step_birth.ts), for ORBIT_SPANS of its own longest time.
import { edgePull, fieldLight, type ParticleField, type StepSettings } from './particle_simulation'
import { COLOR_KEPT, SHEET_SHARE } from './step_record'
import { PHOTON_SPHERE, SHADOW_RADII } from './units'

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
const SAMPLES = 1024
// The grid a class's share of births that stay is read over (stayShare), and the least share drawn from
const GRID = 32
const LIFTS = 5
const STAY_LEAST = 0.05
// The e-folds of its going off a circle that does not stay take a birth from a single float's rounding of its
// place, 2^-24 of it, to its own size: ln 2^24
const ROUNDING = 24 * Math.LN2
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
export const ownOrbit = (i: number, share: number) => drawn(Math.imul(i, 2246822519) + 374761393) < share

// The numbers the class's kind and span were last worked out from, which a field grown at the same numbers
// finds again without working them out (a count dragged up adds newborn frame after frame)
const KEYS = 27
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
  if (!(step.orbitShare > 0) || !(step.gravityStrength > 0) || !(step.holeRadius > 0) || !placed) return ORBIT_NONE
  // A spin, a second hole, the gas and the jets' field each move it by a law the step alone holds
  const spinning = step.spinRight !== 0 || step.spinUp !== 0 || step.spinToward !== 0
  if (spinning || step.companionRadius > 0 || step.jetField !== null || step.gasCollisions > 0 || step.gasPressure > 0) return ORBIT_WHOLE
  const now = [step.holeDepth, step.focal, step.holeRadius, step.holeMass, step.gravityFalloff, step.gravityStrength, step.light,
    step.relativity, step.farClock, step.captureRadius, step.jetLength, step.orbitRadius, step.orbitSpread, step.orbitThick,
    step.orbitScatter, step.orbitSense, step.orbitShare, step.holeWorldX, step.holeWorldY, step.holeWorldZ, step.swirlX,
    step.swirlY, step.swirlZ, step.farZ, step.viscosity, Math.hypot(step.holeVelX, step.holeVelY, step.holeVelZ), edgePull(step)]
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
  const viscosity = step.viscosity
  prepareOrbits(step)
  const placed = yield * orbitPlaced(step)
  const longest = placed ? 0 : yield * orbitTime(viscosity)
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
// Where the class's matter is made anew going out: Jet Length in space, SHEET_ESCAPE Disc Reaches on the sheet
let jetReach = 0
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
// 1 where it stays, 0 where it does not, GONE where Jet Length makes it anew where it is born
const STAYS = 2
const GONE = -1
const OUT = 3
const MOMENTUM = 4

// A class's law, kept while the other's is laid: n, A, light, rel, clockShare, rs, capture, jetReach, closed,
// staying, longest
const LAW = 11
const laws = [new Float64Array(LAW), new Float64Array(LAW)]
function keep () {
  laws[cls].set([n, A, light, rel, clockShare, rs, capture, jetReach, closed ? 1 : 0, staying, longest])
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
  jetReach = law[7]
  closed = law[8] === 1
  staying = law[9]
  longest = law[10]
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
  rel = light > 0 ? Math.max(step.relativity, 0) : 0
  clockShare = light > 0 ? step.farClock : 0
  rs = heavy / SHADOW_RADII
  capture = step.captureRadius * unit
  jetReach = step.jetLength * radius
  inner = Math.max(step.orbitRadius - 0.5 * step.orbitSpread, 0)
  outer = Math.max(step.orbitRadius + 0.5 * step.orbitSpread, inner)
  lowest = step.captureRadius * 1.05 + 0.5
  thick = step.orbitThick
  scatter = step.orbitScatter
  sense = step.orbitSense
  closed = n === 2 && rel === 0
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
const circleAt = (r: number) => circularSpeed(r, A * Math.pow(r, -n), light, rel)

// How many times the law has been asked for a speed (radialSq) since the module was loaded: the work of placing,
// which a frame's slice of it is counted in (orbitSpent; send in field_feedback.ts)
let spent = 0
/** The work placing has done so far, in the law's evaluations: a count that only grows. */
export const orbitSpent = () => spent

// Its speed squared from the radius at r, on the orbit that turns at r0 with angular momentum squared L2
function radialSq (r: number, r0: number, L2: number) {
  spent++
  return 2 * (potential(r0) - potential(r)) + 2 * (termPotential(r0, L2) - termPotential(r, L2)) + L2 * (1 / (r0 * r0) - 1 / (r * r))
}

// Far Clock's pace at r for a speed from the radius squared ur2 and round it ut2, in light's (ownClock)
function pace (r: number, ur2: number, ut2: number) {
  if (!(clockShare > 0)) return 1
  const lapse = Math.max(1 - rs / Math.max(r, capture), 0)
  return 1 + (lapse / Math.sqrt(Math.max(lapse * (1 + ut2) + ur2, 1e-6)) - 1) * clockShare
}

// The circle's turn at r by the far camera's clock, 60 Hz frames
function circleTime (r: number) {
  const v = circleAt(r)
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
  born[6] = circleAt(Math.hypot(x, y, z)) * spread
}

// The orbit from a turning point at r0 moving round at v0 into `path`: the other end it reaches, the capture
// or Jet Length where it goes on to them, and whether it stays between two turning points
function trace (r0: number, v0: number) {
  const L2 = r0 * r0 * v0 * v0
  path[MOMENTUM] = r0 * v0
  path[LO] = r0
  path[HI] = r0
  if (!(r0 < jetReach)) {
    path[STAYS] = GONE
    return
  }
  // Which way it first goes: out where the pull and the term pull less than the turn needs
  const pulled = A * Math.pow(r0, -n) * (1 + (rel > 0 ? 3 * rel * L2 / (light * light * r0 * r0) : 0))
  const slope = L2 / (r0 * r0 * r0) - pulled
  const out = slope > 0 ? 1 : -1
  path[OUT] = out
  // A circle: the turn's two radii are one, where it stays if its neighbours are turning points on either side
  if (Math.abs(slope) <= 1e-12 * pulled) {
    path[LO] = r0
    path[HI] = r0
    path[STAYS] = radialSq(r0 * (1 + 1e-4), r0, L2) < 0 && radialSq(r0 * (1 - 1e-4), r0, L2) < 0 ? 1 : 0
    return
  }
  // Outward to Jet Length, inward to the capture: the first radius where its speed from the radius is gone
  const end = out > 0 ? jetReach : capture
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
    const vr2 = Math.max(radialSq(rr, r0, L2), 1e-9 * L2 / (rr * rr), 1e-300)
    const own = dr / Math.sqrt(vr2)
    const clock = light > 0 ? pace(rr, vr2 / c2, L2 / (rr * rr * c2)) : 1
    times[k] = time
    angles[k] = angle
    time += own / clock
    angle += L / (rr * rr) * own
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
  if (step.viscosity !== 0) return false
  if (step.holeVelX !== 0 || step.holeVelY !== 0 || step.holeVelZ !== 0) return false
  let reach = 0
  const tilt = Math.sqrt(1 + thick * thick)
  for (let k = 0; k <= 32; k++) {
    const r0 = Math.max((inner + (outer - inner) * k / 32) * radiusPx, lowest) * unit
    for (const far of [r0, r0 * tilt]) {
      const v = circleAt(far)
      trace(far, v * (1 + scatter))
      reach = Math.max(reach, path[STAYS] === 1 ? path[HI] : jetReach)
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
 * time it lasts until a horizon takes it or Jet Length makes it anew (a circle that does not stay, which the
 * card leaves by its rounding, ROUNDING e-folds of its going off); the turn of the circle at its band's outer
 * edge; and the time Viscosity `viscosity` takes to wind it in from there, 1 / (2 pi Viscosity) of those turns.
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
// step_sheet.ts)
export const SHEET_ESCAPE = 1.6

// The sheet's band (sheetBorn in step_birth.ts) and Sheet Orbit, in the hole's radii
let sheetInner = 0
let sheetOuter = 0
let sheetOrbit = 1

/** Whether particle `i` lives on the sheet at a share of `share` (ownSheet in step_chance.ts). */
export const ownSheet = (i: number, share: number) => drawn(Math.imul(i, 2166136261) + 16777619) < share

/**
 * The radius inside which the main hole's well on the sheet takes a particle, in the hole's radii (sheetWell
 * in step_sheet.ts): the photon sphere of the hole the well is drawn for, at the share of the hole's radius
 * the throat stands at (Well Width); a star's surface in its stead, where it stands at or above 1.
 */
export function sheetBottom (step: StepSettings) {
  const width = step.sheet.throat / Math.max(step.holeRadius, 1e-6)
  let bottom = PHOTON_SPHERE / SHADOW_RADII
  if (step.sheet.star >= 1) {
    const x = 1 / step.sheet.star
    bottom = 1 / SHADOW_RADII / (x / (3 * Math.cos(Math.acos(-x) / 3)))
  }
  return bottom * width
}

/** Lays the numbers of `step` its births on the sheet are drawn and placed by, in the hole's radii. */
export function prepareSheet (step: StepSettings) {
  cls = 1
  n = step.gravityFalloff
  // pullAt(r, mass, 1 / R) of the step: edgePull / R (1 / mass) (mass / r)^n
  A = edgePull(step) / Math.max(step.holeRadius, 1e-6) * Math.pow(step.holeMass, n - 1)
  light = fieldLight(step) / Math.max(step.holeRadius, 1e-6)
  rel = light > 0 ? Math.max(step.relativity, 0) : 0
  clockShare = light > 0 ? step.farClock : 0
  rs = step.holeMass / SHADOW_RADII
  capture = sheetBottom(step)
  jetReach = SHEET_ESCAPE * Math.max(step.sheetReach, 3)
  closed = n === 2 && rel === 0
  sheetInner = Math.max(step.sheetLastOrbit / SHADOW_RADII, capture * 1.2)
  sheetOuter = Math.max(step.sheetReach, sheetInner * 1.5)
  sheetOrbit = step.sheetOrbit
  scatter = step.orbitScatter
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
  if (step.viscosity !== 0 || step.sheet.star >= 1) return false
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
  const spinning = step.spinRight !== 0 || step.spinUp !== 0 || step.spinToward !== 0
  if (spinning || step.companionRadius > 0) return ORBIT_WHOLE
  const now = [step.holeRadius, step.holeMass, step.gravityFalloff, step.gravityStrength, step.light, step.relativity, step.farClock,
    step.sheet.throat, step.sheet.star, step.sheetReach, step.sheetLastOrbit, step.sheetOrbit, step.orbitScatter, step.orbitSense,
    step.ride, step.viscosity, edgePull(step), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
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
  const viscosity = step.viscosity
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
function chance () {
  word = (Math.imul(word, 747796405) + 2891336453) >>> 0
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
  word = (Math.imul(i + 1, 3266489917) ^ (Math.imul(seed | 0, 668265263) + 374761393 + cls)) >>> 0
  let r0 = 0
  // A class that can stay ends on an orbit that stays: what a horizon takes or Jet Length makes anew is born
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

