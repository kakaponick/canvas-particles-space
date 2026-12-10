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
import { COLOR_KEPT } from './step_record'
import { SHADOW_RADII } from './units'

// What matter in orbit's past is (orbitKind): none in the field, placed at its age on the main thread, carried
// by the card for its own span, or the whole of the field's past
export const ORBIT_NONE = 0
export const ORBIT_PLACED = 1
export const ORBIT_CARRIED = 2
export const ORBIT_WHOLE = 3

// The card carries matter in orbit's births over this many of its longest times (orbitTime): measured on the
// step's model (scripts/laws/birth.mjs)
export const ORBIT_SPANS = 1
// Cells of an orbit's integral between its turning points, a midpoint each on the angle the radius runs by
// (r = a + (b - a)(1 - cos t) / 2, under which the integrand is smooth at a turning point): its turn's time is
// read within some 1e-5 of itself
const CELLS = 64
// Births drawn before a slot of a class that can stay takes one that stays, and births a class that cannot
// is weighed over
const TRIES = 65536
const SAMPLES = 1024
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
export function orbitKind (step: StepSettings) {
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
  if (same) return kind
  prepareOrbits(step)
  kind = orbitPlaced(step) ? ORBIT_PLACED : ORBIT_CARRIED
  span = kind === ORBIT_CARRIED ? ORBIT_SPANS * orbitTime(step.viscosity) : 0
  return kind
}

/** The far time, 60 Hz frames, the card carries matter in orbit over where orbitKind last gave ORBIT_CARRIED. */
export const orbitSpan = () => span

// The scene's numbers for its births in orbit, as orbitBirth reads them, laid by prepareOrbits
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
const times = new Float64Array(CELLS + 1)
const angles = new Float64Array(CELLS + 1)
const LO = 0
const HI = 1
// 1 where it stays, 0 where it does not, GONE where Jet Length makes it anew where it is born
const STAYS = 2
const GONE = -1
const OUT = 3
const MOMENTUM = 4

/** Lays the numbers of `step` its births in orbit are drawn and placed by. */
export function prepareOrbits (step: StepSettings) {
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

// Its speed squared from the radius at r, on the orbit that turns at r0 with angular momentum squared L2
const radialSq = (r: number, r0: number, L2: number) =>
  2 * (potential(r0) - potential(r)) + 2 * (termPotential(r0, L2) - termPotential(r, L2)) + L2 * (1 / (r0 * r0) - 1 / (r * r))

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

// Draws a birth in orbit (orbitBirth) into `born` with `chance`
function drawBirth () {
  const radii = Math.sqrt(inner * inner + (outer * outer - inner * inner) * chance())
  const dist = Math.max(radii * radiusPx, lowest)
  const angle = chance() * Math.PI * 2
  const lift = thick * dist * (chance() + chance() - 1)
  const spread = 1 + scatter * (2 * chance() - 1)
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

// The far time and the angle swept, cumulative over the cells from path's inner radius to its outer
function sweep (r0: number) {
  const a = path[LO]
  const b = path[HI]
  const L = path[MOMENTUM]
  const L2 = L * L
  const c2 = light * light
  times[0] = 0
  angles[0] = 0
  for (let j = 0; j < CELLS; j++) {
    const t = (j + 0.5) * Math.PI / CELLS
    const r = a + (b - a) * 0.5 * (1 - Math.cos(t))
    const dr = (b - a) * 0.5 * Math.sin(t) * Math.PI / CELLS
    // Held off 0 by a billionth of its speed round squared: a turning point a search stepped over gives a long
    // time, not one past every clock's
    const vr2 = Math.max(radialSq(r, r0, L2), 1e-9 * L2 / (r * r), 1e-300)
    const own = dr / Math.sqrt(vr2)
    const clock = light > 0 ? pace(r, vr2 / c2, L2 / (r * r * c2)) : 1
    times[j + 1] = times[j] + own / clock
    angles[j + 1] = angles[j] + L / (r * r) * own
  }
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
  // The cell's edges lie at angles lo and hi of the radius's angle
  const theta = (lo + f) * Math.PI / CELLS
  const r = a + (b - a) * 0.5 * (1 - Math.cos(theta))
  at[0] = r
  at[1] = angles[lo] + (angles[hi] - angles[lo]) * f
  const L = path[MOMENTUM]
  at[2] = Math.sqrt(Math.max(radialSq(r, r0, L * L), 0))
}

// Whether the births of the class can each be placed: every orbit they can be born on keeps within the field
// (the camera's plane and the far end, which make anew what reaches them by a turn of its plane no integral
// gives), and at Orbit Scatter 0 every circle of the band stays, since one that does not the card leaves only
// by its rounding
function orbitPlaced (step: StepSettings) {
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
    }
  }
  // An orbit keeps to its plane, which leans off the swirl's equator by no more than its birth's lift does: so
  // it reaches no farther along the line of sight than its radius times the sine of the plane's most lean from
  // the camera's
  const lean = Math.min(Math.acos(Math.min(Math.abs(swirl[2]), 1)) + Math.atan(thick), Math.PI / 2)
  const deep = reach * Math.sin(lean)
  if (!(hole[2] - deep > 0) || !(hole[2] + deep < step.farZ)) return false
  // The share of births that stay, and the longest span of one that does not
  word = 0x9e3779b9
  staying = 0
  longest = 0
  for (let k = 0; k < SAMPLES; k++) {
    drawBirth()
    const r0 = Math.hypot(born[0], born[1], born[2])
    trace(r0, born[6])
    if (path[STAYS] === 1) staying++
    else {
      sweep(r0)
      longest = Math.max(longest, times[CELLS])
    }
  }
  staying /= SAMPLES
  return true
}

/**
 * The longest time of the class at the numbers prepareOrbits laid, by the far camera's clock in 60 Hz frames:
 * the longest of SAMPLES births' own, each its turn between its turning points where it stays and otherwise the
 * time it lasts until a horizon takes it or Jet Length makes it anew (a circle that does not stay, which the
 * card leaves by its rounding, ROUNDING e-folds of its going off); the turn of the circle at its band's outer
 * edge; and the time Viscosity `viscosity` takes to wind it in from there, 1 / (2 pi Viscosity) of those turns.
 */
function orbitTime (viscosity: number) {
  const tilt = Math.sqrt(1 + thick * thick)
  const edge = Math.max(outer * radiusPx, lowest) * unit * tilt
  const turn = circleTime(edge)
  let longest = turn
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
    }
    if (own > longest) longest = own
  }
  return Math.max(longest, viscosity > 0 ? turn / (2 * Math.PI * viscosity) : 0)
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
  word = (Math.imul(i + 1, 3266489917) ^ (Math.imul(seed | 0, 668265263) + 374761393)) >>> 0
  let r0 = 0
  // A class that can stay ends on an orbit that stays: what a horizon takes or Jet Length makes anew is born
  // again in its band, until it is born on one. One that cannot holds each orbit for as long as it lasts
  for (let tries = 0; tries < TRIES; tries++) {
    drawBirth()
    r0 = Math.hypot(born[0], born[1], born[2])
    trace(r0, born[6])
    if (path[STAYS] === 1) break
    if (staying > 0 || path[STAYS] === GONE) continue
    sweep(r0)
    if (!(longest > 0) || chance() * longest < times[CELLS]) break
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

