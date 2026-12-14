// The newborn's past under Orbital Force with no flight, round one hole whose spin, if any, lies along the swirl's
// axis (E22; docs/scene/birth.md, "The stream's own state"). The stream's drag (kickOver in step_laws.ts) holds a
// body round the hole for turns before the horizon takes it or it leaves, and every body made anew is born at rest
// at the far end and falls nearly as the last did, so a field carried on the card from its first births stays in
// step with itself for thousands of falls before it reads as the stream. The field whose past is whole is the
// stream's stationary state, and that has a closed form: each newborn goes up in it, worked out here on the main
// thread, and the card runs none of its past. Where the spin's axis or the swirl's is off the line of flight no
// meridian plane holds: there, and round a second hole (E47; where a hole spins, E51), the card runs the past in passes
// that leave the same state, and this module lays the far end's births alone, in three dimensions, for the
// passes' numbers ("In three dimensions" and "Round a pair", below; streamKind says which); where those births
// settle on rings the stream holds, it places each newborn on one, and the card runs no passes ("Rings in three
// dimensions", below).
//
// The law: the step's (stepSpace, kickOver, pullAt, wellPull, ownClock). By its own clock a body's speed goes
// as dv / dtau = -a v + b (F + rate (w - v)), F the pull with relativity's term, w the stream's speed round the
// swirl's axis (Swirl Speed of the pull's circular speed), rate Orbital Force / 50 of the circular orbit's rate,
// a = -ln Inertia and b = a / (1 - Inertia) (0 and 1 at Inertia 1); its place moves at v times the pace of its
// clock (Far Clock's share of ownClock). Round a spin along that axis the step's spinning branch: F Kerr's pull with
// the body's constants where it stands (kerrHeld, kerrPull; spunPull of step_kerr.ts), the clock Kerr's (kerrClock),
// the hole's turn of the place and the speed kept about its axis (kerrTurn), and s, which runs at Sigma / r^2 of its
// own time, the time the speeds and the place move in, the stream's rate and push counted in it. The pull, the
// stream and a spin turn about the swirl's axis through the hole, so a body's distance from that axis, its height
// along it and its angular momentum about it move by themselves, and its angle round the axis follows them (the
// hole's meridian plane); the hole's turn is an angle alone. In pieces (carry): the law solved exactly over half
// the piece for the push where it starts, then over the whole for the push halfway (an exponential midpoint, of
// the second order however hard the stream draws); at Inertia 0, where nothing is kept, the move at the speed the
// pull gives halfway. A circle is a point of that plane that stays, so a piece need not follow a body round the
// hole: it is held to FINE of the time the body takes to cross its distance from the hole or the axis, and of the
// time the pull and the stream turn it back by.
//
// The stream's state. A body's cycle runs from its birth at the far end, at rest, to the step in which a
// horizon takes it or it leaves the field, and the step makes it anew at the far end: every cycle starts as the
// last did, from a draw of the birth disc. Where every cycle ends (no ring draws matter in, ringsOf) a field
// carried that way for ever is the stationary state of that renewal: a body stands in a cycle drawn with weight
// its length, at an age drawn evenly over it. Drawn so exactly here, with no table of cycles: a birth and an age
// of k steps are drawn evenly, the age up to the longest cycle the far end's births take (SWIRL_NODES of them,
// MARGIN over the longest), and the body is carried k steps from that birth; a birth whose cycle ends first is
// drawn again (SWIRL_TRIES at most). Where circles hold matter for good, at Relativity 0, Swirl Speed 1 and
// Inertia 1, the stream's drag balances the pull on every circle of the swirl's plane, and a body the stream
// sets on one stays: a newborn whose own fall settles on a circle keeps it, and any other ends, after enough
// births, on a circle one of the far end's births settles on (drawn among the births the nodes found
// settling); on its circle at an angle drawn evenly round the axis, as an endless past leaves it. Where a ring
// draws matter in (below Inertia 1, the balance going from out to in along the radius) the same with rings: a
// newborn whose own fall settles stays on its ring, any other ends on a ring the far end's births settle on, by
// the share of the disc each takes, and each stands on its ring itself, where the balance is nothing.
//
// Checked (scripts/laws/birth.mjs, "Under Orbital Force with no flight"): a body carried so against the step's
// model; the field placed so against the stationary field the model's own bodies make, and against itself
// carried on by the model; a ring's basin against the model's far-end births.
import { PAIR_FLOOR, SHADOW_RADII, horizonRadius } from './units'
import { PAIR_FIELD, PAIR_FIELD_CARRY, PAIR_FLOORS, PAIR_LIGHT, PAIR_PLACES, PAIR_ROW, PAIR_SIZES, PAIR_SPIN, kerrBeside, kerrMotion, pairField, pairFieldTime,
  pairMotion, pairOwnTime, pairWhirled } from './pair_metric'
import { SETTLE_SCALE, bornSpeed, edgePull, fieldLight, type PaletteSampler, type ParticleField, type SpawnSettings, type StepSettings } from './particle_simulation'
import { bornLook } from './newborn_fall'
import { fieldRoom } from './step_laws'
import { ORBIT_FORCE_UNIT } from './step_bounds'
import { COLOR_KEPT } from './step_record'
import { kerrClock, kerrHeld, kerrPull, kerrTurn } from './kerr_orbit'
import { STREAMS, streamWord, streamWordBy } from './step_chance'

// The share of a piece's bounds a piece takes: the time a body takes to cross its distance from the hole, or
// from the axis toward which it moves, at the faster of its speed and the speed the push gives it over that
// distance, and the time the pull and the stream turn it back by. A far-end birth's cycle reads within 0.4% of
// its cycle at 1/128 at Orbital Force -1 000 and within 0.1% at Inertia 0.5 (10.12.2026), and within 0.2% of
// the step's model at four times its pieces (scripts/laws/birth.mjs); halving it doubles the placing's work
const FINE = 1 / 32
// Where rings hold (ringsOf) the far end's births are laid at this share of FINE: whether one settles decides
// whether the whole field goes to a ring, and a birth near the edge of a ring's basin took the other fate at FINE
// (Inertia 0.5, Orbital Force 1 000, Swirl Speed 2.5, Size 5, a fifth of the disc out: at FINE its fall near the
// axis lagged the step's model 0.29% and it plunged where the model set it on the ring; 0.07% and 0.015% at a half
// and a quarter of FINE, both setting it on the ring, 11.12.2026). Laid once a placing, 128 births
const NODE_FINE = 1 / 4
// The share of FINE a carry takes now
let fineness = 1
// The share of its room a piece takes along the radius while Far Clock slows its clock (fieldRoom, the bound of
// the step's own pieces): its pace falls to nothing at the horizon, and bounded by its distance alone a piece
// took the last of a fall whole, four steps late in a cycle of 240 where a horizon takes at 1.001 of its radius.
// At an eighth the cycle's end reads within a fifth of a frame of the model's and the placing does 3% to 19%
// more of the law's evaluations; at a thirty-second, up to 2.3 times as many (11.12.2026)
const ROOM_FINE = 1 / 8
// The far end's births laid to find the longest cycle (its distance from the hole's axis, evenly from the
// nearest to the farthest), and the longest drawn over it: a cycle the nodes miss that is longer than that is
// drawn as no longer
export const SWIRL_NODES = 128
const MARGIN = 1.5
// The draws of a birth and an age before the last is taken whatever its cycle: at MARGIN, a cycle within 3% of
// the others is kept two draws in three
const SWIRL_TRIES = 64
// The draws of a birth that settles on a circle (where circles hold) before a node's is taken
const CIRCLE_TRIES = 256
// Where circles hold: a body is on its circle once its speed is the stream's and its height off the swirl's
// plane nothing, each within this share
const CIRCLE_HELD = 1e-4
// The most pieces a body is carried: past it a body that circles is taken as settled
const PIECES_MOST = 2 ** 24
// The work a piece costs, in the law's evaluations (orbitSpent in orbit_age.ts): two pushes, two paces
const PIECE_WORK = 4
// The places along the radius the circles' balance is read at (ringsOf)
const RING_SAMPLES = 32

// The law's numbers, in place (a number handed to a function or returned by one the engine does not fold into
// its caller is a box made at each call: docs/render.md, "The per-frame path allocates nothing")
const LAW_NUMBERS = 55
const law = new Float64Array(LAW_NUMBERS)
// The same, worked out for a frame's question (streamKind), which leaves a placing under way alone
const asked = new Float64Array(LAW_NUMBERS)
const K = 0 // the pull is K r^-n
const N = 1
const HORIZON = 2 // the radius whose lapse is 0
const CAPTURE = 3
const REACH = 4
const LIGHT = 5
const CLOCK = 6
const HOLE_X = 7
const HOLE_Y = 8
const HOLE_Z = 9
const FAR = 10
const DISC = 11
const VARIANCE = 12
const EDGE_SQ = 13 // the column's farthest place from the hole, squared, past which what goes away leaves
const SCALE = 14 // Orbital Force / 50, signed
const SWIRL = 15 // Swirl Speed
const AXIS = 16 // the swirl's axis along z, +1 or -1
const INERTIA = 17
const A = 18 // -ln Inertia
const B = 19 // the push's share, a / (1 - Inertia)
const RELATIVITY = 20
const HELD = 21 // 1 where every circle holds matter for good
const LONGEST = 22 // the longest age drawn, steps
const SETTLING = 23 // the share of the birth disc whose births settle on a circle, where circles hold
const SPIN = 24 // the hole's spin chi, along the line of flight; 0 where it turns nothing (no pull, no light)
const SPIN_Z = 25 // its axis along z, +1 or -1 (the step's spinFirst, whose z is -Spin Toward)
const DRAG = 26 // Frame Drag
const DRAG_FALLOFF = 27
const HEAVY = 28 // the hole's shadow, the measure of its mass
const RINGS = 29 // 1 where rings of the swirl's plane hold matter (ringsOf), every circle (HELD) or some
// In three dimensions (carrySpace): the swirl's unit axis and the spin's in the scene's axes (the step's swirl and
// spinFirst), the spin's chi whatever its axis (0 where it turns nothing), the share of a pass's draws the stream
// keeps (layStream), and 1 where a far-end birth's cycle did not end
const SWIRL_X = 30
const SWIRL_Y = 31
const SWIRL_Z = 32
const SPIN_X = 33
const SPIN_Y = 34
const SPIN_ALONG = 35
const SPUN = 36
const KEPT = 37
const UNENDING = 38
// Round a second hole (E47): 1 where it stands, its place from the main hole, its pull's
// K, its Schwarzschild radius as its shadow measures it, its capture radius and its reach (stepSpace's second,
// secondRadius, secondCapture and secondReach), and 1 where both pull by their metric's geodesic (exactPair)
const PAIRED = 39
const SECOND_X = 40
const SECOND_Y = 41
const SECOND_Z = 42
const SECOND_K = 43
const SECOND_HORIZON = 44
const SECOND_CAPTURE = 45
const SECOND_REACH = 46
const EXACT = 47
// Round a pair where a hole spins (E51): the second hole's chi and its unit axis in the scene's axes (stepSpace's
// spinSecond; the main hole's are SPUN and SPIN_X..SPIN_ALONG), and 1 where both pull by their metric with a spin
// in it, where the speed a body keeps is counted beside space's own (stepSpace's whirled pieces)
const SECOND_SPUN = 48
const SECOND_AX = 49
const SECOND_AY = 50
const SECOND_AZ = 51
const WHIRLED = 52
// A newborn's look (bornLook): Speed Tail and Glow Floor
const TAIL = 53
const GLOW = 54

// The body carried, in the hole's meridian plane: its distance from the swirl's axis and height along it from
// the hole, its speeds along them, its angular momentum about the axis (the way the axis turns), its angle
// round it, and the far camera's time since its birth, frames
const body = new Float64Array(7)
const R = 0
const H = 1
const VR = 2
const VH = 3
const L = 4
const ANGLE = 5
const T = 6
// What moves its speeds where it stands: the push on its speeds along the axis's distance and height and on
// its angular momentum (the pull, the turn's push and the stream, as kickOver gives them over b), the rate
// the stream draws at, and round a spin how fast s runs against its own clock, Sigma / r^2 (the step's sPace),
// in which the stream's rate and push are counted
const push = new Float64Array(5)
const RATE = 3
const SPACE = 4
// Round a spin, Kerr's terms as the step's twins of kerr_orbit.ts give them: the body's constants where it
// stands (kerrHeld), its pull's shares, the hole's turn of its place and its clocks
const held = new Float64Array(4)
const shares = new Float64Array(3)
const turnOf = new Float64Array(2)
const clockOf = new Float64Array(2)
// The law solved over a span (solved): the moves of the distance, the height and the angular momentum's
// integral, then the speeds and angular momentum at its end
const moved = new Float64Array(6)
// How a carry ends
const RAN = 0
const ENDED = 1
const CIRCLED = 2

// The nodes: each far-end birth's cycle in steps (Infinity where it settles on a circle), and the share of the
// birth disc in its cell, laid a slice of work at a time
const nodeCycle = new Float64Array(SWIRL_NODES)
const nodeShare = new Float64Array(SWIRL_NODES)
// Where rings hold (ringsOf), the ring each node's birth settles on, -1 where it does not
const nodeRing = new Int32Array(SWIRL_NODES)
let nodesLaid = 0
let nodeLow = 0
let nodeHigh = 0
let spent = 0
let laid = 0
const born = new Float32Array(3)
// A newborn's chances, a word of its own
const word = new Uint32Array(1)

/** The work the stream's state has taken to lay and place, in the law's evaluations, a count that only grows. */
export const swirlSpent = () => spent
/** Which laying of the stream's nodes the module holds, a count that only grows. */
export const swirlLaid = () => laid
/** The longest age a newborn is drawn at, steps, once the far end's births are laid (laySwirl). */
export const swirlLongest = () => law[LONGEST]
/** The cycle of the far end's birth at node j, steps: Infinity where it settles on a circle (laySwirl). */
export const swirlCycle = (j: number) => nodeCycle[j]

function chance () {
  let w = streamWord(STREAMS.next, word[0])
  word[0] = w
  w = Math.imul(((w >>> ((w >>> 28) + 4)) ^ w) >>> 0, 277803737) >>> 0
  w = ((w >>> 22) ^ w) >>> 0
  return (w >>> 8) / 16777216
}

// The law's numbers for `step` into `into`, with a birth disc of `disc` scene units and Speed Variance
// `variance`
function setLaw (into: Float64Array, step: StepSettings, disc: number, variance: number) {
  const unit = step.holeDepth / step.focal
  const radius = step.holeRadius * unit
  const heavy = radius * step.holeMass
  const n = step.gravityFalloff
  into[N] = n
  into[K] = edgePull(step) * unit / step.holeMass * Math.pow(heavy, n)
  into[HORIZON] = heavy / SHADOW_RADII
  into[CAPTURE] = step.captureRadius * unit
  into[REACH] = step.gravityReach * unit
  into[LIGHT] = fieldLight(step) * unit
  into[CLOCK] = step.gravityFarClock
  into[HOLE_X] = step.holeWorldX
  into[HOLE_Y] = step.holeWorldY
  into[HOLE_Z] = step.holeWorldZ
  into[FAR] = step.farZ
  into[DISC] = disc
  into[VARIANCE] = variance
  into[TAIL] = step.speedVarianceTail
  into[GLOW] = step.particleGlowLeast
  const aside = Math.sqrt(step.holeWorldX * step.holeWorldX + step.holeWorldY * step.holeWorldY) + disc
  const along = Math.max(step.holeWorldZ, step.farZ - step.holeWorldZ)
  into[EDGE_SQ] = aside * aside + along * along
  into[SCALE] = step.orbitalStrength * ORBIT_FORCE_UNIT
  into[SWIRL] = step.orbitalSwirlSpeed
  into[AXIS] = step.swirlZ > 0 ? 1 : -1
  const inertia = Math.min(Math.max(step.gravityInertia, 0), 1)
  into[INERTIA] = inertia
  into[A] = inertia >= 1 || inertia <= 0 ? 0 : -Math.log(inertia)
  into[B] = into[A] > 0 ? into[A] / (1 - inertia) : 1
  into[RELATIVITY] = step.gravityRelativity
  // A spin along the line of flight (spinsAlong), as the step turns it: none with no pull or no light
  const spin = step.gravityStrength > 0 && into[LIGHT] > 0 ? Math.abs(step.spinToward) : 0
  into[SPIN] = spin
  into[SPIN_Z] = step.spinToward > 0 ? -1 : 1
  into[DRAG] = step.frameDrag
  into[DRAG_FALLOFF] = step.frameDragFalloff
  into[HEAVY] = heavy
  // Every circle holds where the stream's speed is the circle's and nothing but Newton's pull pulls: a spin
  // turns nothing at Relativity 0 and Frame Drag 0
  const plain = spin === 0 || (step.gravityRelativity === 0 && step.frameDrag === 0)
  into[HELD] = inertia >= 1 && step.gravityRelativity === 0 && step.orbitalSwirlSpeed === 1 && plain ? 1 : 0
  into[RINGS] = 0
  // The axes as they stand in the scene (stepSpace's swirl and spinFirst), for a body carried in three dimensions
  into[SWIRL_X] = step.swirlX
  into[SWIRL_Y] = step.swirlY
  into[SWIRL_Z] = step.swirlZ
  const spun = Math.sqrt(step.spinRight * step.spinRight + step.spinUp * step.spinUp + step.spinToward * step.spinToward)
  into[SPUN] = step.gravityStrength > 0 && into[LIGHT] > 0 ? spun : 0
  into[SPIN_X] = spun > 0 ? step.spinRight / spun : 0
  into[SPIN_Y] = spun > 0 ? -step.spinUp / spun : 0
  into[SPIN_ALONG] = spun > 0 ? -step.spinToward / spun : 0
  into[KEPT] = 0
  into[UNENDING] = 0
  // A second hole, as stepSpace has it: Newton's pull from its shadow (pullAt), its reach the main one's in the
  // ratio of their shadows
  const second = step.companionRadius > 0 && Number.isFinite(step.companionWorldX) && Number.isFinite(step.companionWorldY) &&
    Number.isFinite(step.companionWorldZ)
  const shadow = step.companionRadius * unit
  into[PAIRED] = second ? 1 : 0
  into[SECOND_X] = second ? step.companionWorldX - step.holeWorldX : 0
  into[SECOND_Y] = second ? step.companionWorldY - step.holeWorldY : 0
  into[SECOND_Z] = second ? step.companionWorldZ - step.holeWorldZ : 0
  into[SECOND_K] = second ? edgePull(step) * unit * radius * Math.pow(shadow, n - 1) : 0
  into[SECOND_HORIZON] = shadow / SHADOW_RADII
  into[SECOND_CAPTURE] = step.companionCapture * unit
  into[SECOND_REACH] = into[REACH] * step.companionRadius / Math.max(step.holeRadius, 0.000001)
  // The second hole's spin as the step turns it (spinSecond, none with no pull or no light)
  const secondSpun = Math.sqrt(step.companionSpinRight ** 2 + step.companionSpinUp ** 2 + step.companionSpinToward ** 2)
  into[SECOND_SPUN] = second && step.gravityStrength > 0 && into[LIGHT] > 0 ? secondSpun : 0
  into[SECOND_AX] = secondSpun > 0 ? step.companionSpinRight / secondSpun : 0
  into[SECOND_AY] = secondSpun > 0 ? -step.companionSpinUp / secondSpun : 0
  into[SECOND_AZ] = secondSpun > 0 ? -step.companionSpinToward / secondSpun : 0
  // Both pull by their metric at Pull Falloff 2, Relativity 1 and Gravity 1, and where one spins at Frame Drag 1 and
  // Drag Falloff 0 (stepSpace's exactPair); inside either floor, PAIR_FLOOR of its horizon, the hole's own law moves
  // a body, Kerr's round a spin, and its horizon takes it at its capture radius, where its light is lost (floorOf,
  // as stepSpace's floor's loop: E31, E66)
  const spins = into[SPUN] + into[SECOND_SPUN]
  into[EXACT] = second && step.gravityRelativity === 1 && n === 2 && step.gravityStrength === 1 && into[LIGHT] > 0 &&
    (spins === 0 || (step.frameDrag === 1 && step.frameDragFalloff === 0)) ? 1 : 0
  into[WHIRLED] = into[EXACT] > 0 && spins > 0 ? 1 : 0
}

// The pair as pair_metric.ts reads it, the main hole at the origin, standing still as the past has it
// (settleStepNumbers): each hole 2 G M / c^2 across by its pull, read no nearer than its capture radius nor
// PAIR_FLOOR of its horizon (stepSpace's pairSizes), and each one's spin, chi along its axis (E51)
const pairHoles = new Float64Array(PAIR_ROW)
function layPair () {
  pairHoles.fill(0)
  pairHoles[PAIR_PLACES + 3] = law[SECOND_X]
  pairHoles[PAIR_PLACES + 4] = law[SECOND_Y]
  pairHoles[PAIR_PLACES + 5] = law[SECOND_Z]
  const lightSq = law[LIGHT] * law[LIGHT]
  pairHoles[PAIR_SIZES] = 2 * law[K] / lightSq
  pairHoles[PAIR_SIZES + 1] = 2 * law[SECOND_K] / lightSq
  pairHoles[PAIR_FLOORS] = Math.max(law[CAPTURE], PAIR_FLOOR * pairHoles[PAIR_SIZES] * horizonRadius(law[SPUN]))
  pairHoles[PAIR_FLOORS + 1] = Math.max(law[SECOND_CAPTURE], PAIR_FLOOR * pairHoles[PAIR_SIZES + 1] * horizonRadius(law[SECOND_SPUN]))
  pairHoles[PAIR_LIGHT] = law[LIGHT]
  pairHoles[PAIR_SPIN] = law[SPUN] * law[SPIN_X]
  pairHoles[PAIR_SPIN + 1] = law[SPUN] * law[SPIN_Y]
  pairHoles[PAIR_SPIN + 2] = law[SPUN] * law[SPIN_ALONG]
  pairHoles[PAIR_SPIN + 3] = law[SECOND_SPUN] * law[SECOND_AX]
  pairHoles[PAIR_SPIN + 4] = law[SECOND_SPUN] * law[SECOND_AY]
  pairHoles[PAIR_SPIN + 5] = law[SECOND_SPUN] * law[SECOND_AZ]
}

// Frame Drag's share at `away` from the hole (dragAt of step_kerr.ts)
function dragAt (of: Float64Array, away: number) {
  return of[DRAG_FALLOFF] === 0 ? of[DRAG] : of[DRAG] * Math.pow(of[HEAVY] / Math.max(away, of[HORIZON]), of[DRAG_FALLOFF])
}

// Round a spin, the body's constants `r` from the axis and `h` along it from the hole, moving at `vr` and `vh`
// with angular momentum `l`, into `held` (kerrHeld, the body set at the meridian's angle 0: its speed round the
// axis l / r the way the swirl's axis turns, which is the way z turns times AXIS)
function holdAt (of: Float64Array, r: number, h: number, vr: number, vh: number, l: number) {
  const rs = of[HORIZON]
  const light = of[LIGHT]
  const round = r > 0 ? l / r * of[AXIS] : 0
  kerrHeld(r / rs, 0, h / rs, vr / light, round / light, vh / light, 0, 0, of[SPIN_Z], of[SPIN], held)
}

// Round a spin, the pull on the body whose constants `held` holds, along its distance from the axis and its
// height, into `kerrOut` (spunPull of step_kerr.ts with Frame Drag's push where the step keeps its speed), and
// s's pace there, Sigma / r^2 at Relativity's share
const kerrOut = new Float64Array(3)
function spunAt (of: Float64Array, r: number, h: number, away: number, circling: number) {
  const rs = of[HORIZON]
  kerrPull(r / rs, 0, h / rs, 0, 0, of[SPIN_Z], of[SPIN], held, shares)
  const drag = of[INERTIA] > 0 ? dragAt(of, away) * (1 + of[DRAG_FALLOFF] / 3) : 0
  const share = 1 + of[RELATIVITY] * shares[0] + drag * shares[1]
  const along = away * of[RELATIVITY] * shares[2]
  kerrOut[0] = -r * share * circling
  kerrOut[1] = -(h * share + of[SPIN_Z] * along) * circling
  const lean = 0.5 * of[SPIN] * rs * h * of[SPIN_Z] / (away * away)
  kerrOut[2] = 1 + of[RELATIVITY] * lean * lean
}

// What circles of the swirl's plane hold (ringsOf): none, so every body's cycle ends; every circle (HELD); rings
// the stream sets matter on, each where the balance goes from out to in; or none the stream's state places
const RINGS_NONE = 0
const RINGS_EVERY = 1
const RINGS_SOME = 2
const RINGS_UNPLACED = 3

// The balance on a circle of the swirl's plane `r` from the hole under the numbers `of`: a body there goes at the
// share the stream leaves it of the stream's speed, beta s v_c, beta = b rate / (a + b rate), and the pull with
// relativity's term, or Kerr's round a spin with the constants of that circle, holds it there only where v^2 / r
// = b F. Above 0 the body is pushed out, below 0 drawn in. In the swirl's plane s runs as its own time
function balanceAt (of: Float64Array, r: number) {
  const g = of[K] * Math.pow(r, -of[N])
  const rate = Math.abs(of[SCALE]) * Math.sqrt(g / r)
  const beta = of[B] * rate / (of[A] + of[B] * rate)
  const speedSq = beta * beta * of[SWIRL] * of[SWIRL] * g * r
  if (of[SPIN] > 0) {
    holdAt(of, r, 0, 0, 0, Math.sign(of[SCALE]) * Math.sqrt(speedSq) * r)
    spunAt(of, r, 0, r, g / r)
    return speedSq / r + of[B] * kerrOut[0]
  }
  const well = of[LIGHT] > 0 ? 1 + 3 * of[RELATIVITY] * speedSq / (of[LIGHT] * of[LIGHT]) : 1
  return speedSq / r - of[B] * g * well
}

/**
 * What circles of the swirl's plane hold matter under the numbers `of` (balanceAt), read from the capture
 * radius to the column's farthest place: where every circle holds (HELD), RINGS_EVERY; where the balance goes
 * from out to in, a ring that draws in what passes near it, RINGS_SOME; where it keeps its sign or goes from in
 * to out alone (a ring that flings away what passes near it), RINGS_NONE, every body's cycle ending; where it
 * is nothing at a place, RINGS_UNPLACED. At Inertia 0 nothing keeps a speed round a circle.
 */
function ringsOf (of: Float64Array, record = false) {
  if (of[HELD] > 0) return RINGS_EVERY
  if (of[INERTIA] <= 0) return RINGS_NONE
  const low = of[CAPTURE]
  const high = Math.sqrt(of[EDGE_SQ])
  let sign = 0
  let rings = RINGS_NONE
  let before = low
  if (record) ringCount = 0
  for (let j = 0; j <= RING_SAMPLES; j++) {
    const r = low * Math.pow(high / low, j / RING_SAMPLES)
    const balance = balanceAt(of, r)
    const now = balance > 0 ? 1 : balance < 0 ? -1 : 0
    if (now === 0) return RINGS_UNPLACED
    if (sign > 0 && now < 0) {
      rings = RINGS_SOME
      if (record && ringCount < RINGS_MOST) {
        ringRadius[ringCount] = ringRoot(before, r)
        ringCount++
      }
    }
    sign = now
    before = r
  }
  return rings
}

// The rings that draw matter in (ringsOf, the placing's own numbers): how many, and each one's radius, where its
// balance is nothing to a double's precision (ringRoot); RINGS_MOST at most, past which a ring the stream sets
// matter on is drawn as the nearest of them
const RINGS_MOST = 8
const ringRadius = new Float64Array(RINGS_MOST)
let ringCount = 0

// The radius between `low` and `high` where the balance goes from out to in, by halving
function ringRoot (low: number, high: number) {
  for (let k = 0; k < 64 && high - low > 1e-15 * high; k++) {
    const middle = 0.5 * (low + high)
    if (balanceAt(law, middle) > 0) low = middle
    else high = middle
  }
  return 0.5 * (low + high)
}

// The ring nearest `r` from the hole
function ringNear (r: number) {
  let k = 0
  for (let j = 1; j < ringCount; j++) if (Math.abs(ringRadius[j] - r) < Math.abs(ringRadius[k] - r)) k = j
  return k
}

// Stands the body on ring `k` in the swirl's plane, going round at the share the stream leaves it of the stream's
// speed there (balanceAt), at the angle it has
function onRing (k: number) {
  const r = ringRadius[k]
  const g = law[K] * Math.pow(r, -law[N])
  const rate = Math.abs(law[SCALE]) * Math.sqrt(g / r)
  const beta = law[B] * rate / (law[A] + law[B] * rate)
  body[R] = r
  body[H] = 0
  body[VR] = 0
  body[VH] = 0
  body[L] = Math.sign(law[SCALE]) * beta * law[SWIRL] * Math.sqrt(g * r) * r
}

// The share of an axis's size across the line of flight below which it lies along it: the sine and cosine of
// the scene's angles leave some 1e-16 of a unit across it at Spin Tilt 180, which moves nothing a double holds
const ACROSS_LEAST = 1e-12
const along = (x: number, y: number, z: number) => Math.abs(x) <= ACROSS_LEAST * Math.abs(z) && Math.abs(y) <= ACROSS_LEAST * Math.abs(z)

// How the newborn's past is carried under Orbital Force with no flight (streamKind): not as the stream's state;
// placed in it on the main thread, in the hole's meridian plane; or run on the card in passes that leave it
export const STREAM_NONE = 0
export const STREAM_PLACED = 1
export const STREAM_REDRAWN = 2

/**
 * How the stream's state carries the newborn's past here: the flight's matter with no flight (Base Speed 0) under
 * Orbital Force round a hole that pulls, no Expansion, none in a shape, no gas (matter in orbit under Collisions
 * or Pressure, whose push the step gives the flight's matter too), the field within Gravity Reach, the birth disc
 * clear of the capture radius, a capture outside the radius whose lapse is 0 (round a spin its horizon). With the
 * swirl's axis the line of flight and a spin's axis too it is placed on the main thread (STREAM_PLACED), where the
 * balance on the swirl's circles is nowhere nothing but where every circle holds (ringsOf); with either axis off
 * that line, and round a second hole (pairCarried, E47 and E51), the card runs it in passes
 * (STREAM_REDRAWN; prepareStream says whether every cycle ends there). Elsewhere STREAM_NONE.
 */
export function streamKind (step: StepSettings, spawn: SpawnSettings) {
  if (step.orbitalStrength === 0 || step.speed !== 0 || !(step.gravityStrength > 0)) return STREAM_NONE
  const unit = step.holeDepth / step.focal
  const placed = Number.isFinite(step.holeWorldX) && Number.isFinite(step.holeWorldY) && Number.isFinite(step.holeWorldZ)
  if (!(step.holeRadius > 0) || !placed || !(unit > 0) || !(step.farZ > 0) || !(step.holeWorldZ > 0)) return STREAM_NONE
  if (!(step.gravityInertia >= 0) || step.expansion !== 0 || step.shape.held > 0) return STREAM_NONE
  if ((step.fieldCollisions > 0 || step.fieldPressure > 0) && step.fieldOrbit > 0) return STREAM_NONE
  const plane = along(step.spinRight, step.spinUp, step.spinToward) && step.swirlZ !== 0 && along(step.swirlX, step.swirlY, step.swirlZ)
  setLaw(asked, step, spawn.radius, spawn.speedVariance)
  if (step.companionRadius > 0 && !pairCarried(step, spawn)) return STREAM_NONE
  // (round a spin its horizon, inside which Kerr's clock has no meaning)
  const spin = plane ? asked[SPIN] : asked[SPUN]
  const horizon = asked[HORIZON] * (spin > 0 ? horizonRadius(spin) : 1)
  if (!(asked[CAPTURE] > horizon * (1 + 1e-6)) || !(asked[EDGE_SQ] < asked[REACH] * asked[REACH])) return STREAM_NONE
  const holeAside = Math.sqrt(step.holeWorldX * step.holeWorldX + step.holeWorldY * step.holeWorldY)
  const deep = step.farZ - step.holeWorldZ
  if (!(Math.max(holeAside - spawn.radius, 0) ** 2 + deep * deep > asked[CAPTURE] * asked[CAPTURE])) return STREAM_NONE
  if (!plane || asked[PAIRED] > 0) return STREAM_REDRAWN
  return ringsOf(asked) !== RINGS_UNPLACED ? STREAM_PLACED : STREAM_NONE
}

// Whether the passes carry the past round the second hole of `step` (asked laid for it): one that stands
// somewhere, its capture outside its horizon (round a spin, Kerr's), and the birth disc clear of it. Where a hole
// spins (E51) a body keeps a speed: at Inertia 0, where the step moves it at what the pull and the stream give it
// alone, a spinning pair's past stays the falls
function pairCarried (step: StepSettings, spawn: SpawnSettings) {
  if (!(asked[PAIRED] > 0)) return false
  if (asked[SPUN] + asked[SECOND_SPUN] > 0 && !(asked[INERTIA] > 0)) return false
  if (!(asked[SECOND_CAPTURE] > asked[SECOND_HORIZON] * (asked[SECOND_SPUN] > 0 ? horizonRadius(asked[SECOND_SPUN]) : 1) * (1 + 1e-6))) return false
  const aside = Math.sqrt(step.companionWorldX * step.companionWorldX + step.companionWorldY * step.companionWorldY)
  const deep = step.farZ - step.companionWorldZ
  return Math.max(aside - spawn.radius, 0) ** 2 + deep * deep > asked[SECOND_CAPTURE] * asked[SECOND_CAPTURE]
}

// The push and the rate on a body `r` from the axis and `h` along it from the hole, moving at `vr` and `vh`
// with angular momentum `l` (pullAt, wellPull with the angular momentum the body keeps, the swirl of
// stepSpace), within Gravity Reach; and the rate it may be turned back at, which the piece is held to
function pushAt (r: number, h: number, vr: number, vh: number, l: number) {
  const distSq = r * r + h * h
  push[0] = 0
  push[1] = 0
  push[2] = 0
  push[RATE] = 0
  push[SPACE] = 1
  // The turn's push, l^2 / r^3, is the body's own and no push the stream draws over b
  const turning = r > 0 ? l * l / (law[B] * r * r * r) : 0
  if (!(distSq < law[REACH] * law[REACH])) {
    push[0] = turning
    return
  }
  const away = Math.sqrt(Math.max(distSq, 1))
  const g = law[K] * Math.pow(away, -law[N])
  if (law[SPIN] > 0) {
    // Round a spin Kerr's pull with the body's constants where it stands, and the stream's rate and push
    // counted in s, as the step counts them
    const circling = g / away
    holdAt(law, r, h, vr, vh, l)
    spunAt(law, r, h, away, circling)
    const pace = kerrOut[2]
    push[0] = kerrOut[0] + turning
    push[1] = kerrOut[1]
    push[2] = law[SCALE] * law[SWIRL] * circling * r * r * pace
    push[RATE] = Math.abs(law[SCALE]) * Math.sqrt(circling) * pace
    push[SPACE] = pace
    return
  }
  let well = 1
  if (law[RELATIVITY] > 0 && law[LIGHT] > 0 && law[INERTIA] > 0) {
    // |place x speed|^2 with the speed round the axis l / r
    const round = r > 0 ? l / r : 0
    const across = h * vr - r * vh
    const momentumSq = h * h * round * round + across * across + l * l
    well = 1 + 3 * law[RELATIVITY] * momentumSq / Math.max(law[LIGHT] * law[LIGHT] * away * away, 1e-6)
  }
  const pull = g * well / away
  const circling = g / away
  push[0] = -r * pull + turning
  push[1] = -h * pull
  // The stream's push round the axis, Orbital Force / 50 times Swirl Speed times g / d times r, times r for
  // the angular momentum
  push[2] = law[SCALE] * law[SWIRL] * circling * r * r
  push[RATE] = Math.abs(law[SCALE]) * Math.sqrt(circling)
}

// The pace of its clock against the far camera's, Far Clock's share of it (ownClock, and the speed's alone
// beyond Gravity Reach), taken no nearer than the capture radius
function paceAt (r: number, h: number, vr: number, vh: number, l: number) {
  if (law[CLOCK] <= 0) return 1
  const light = law[LIGHT]
  const round = r > 0 ? l / r : 0
  const speedSq = vr * vr + vh * vh + round * round
  const distSq = r * r + h * h
  if (!(distSq < law[REACH] * law[REACH])) {
    return light > 0 ? 1 + (1 / Math.sqrt(1 + speedSq / (light * light)) - 1) * law[CLOCK] : 1
  }
  if (law[SPIN] > 0) {
    // Kerr's clock with the body's constants where it stands (kerrClock)
    const rs = law[HORIZON]
    holdAt(law, r, h, vr, vh, l)
    kerrClock(r / rs, 0, h / rs, 0, 0, law[SPIN_Z], law[SPIN], held, clockOf)
    return 1 + (clockOf[0] - 1) * law[CLOCK]
  }
  const away = Math.max(Math.sqrt(Math.max(distSq, 1)), law[CAPTURE])
  const lapse = Math.max(1 - law[HORIZON] / away, 0)
  let along = 0
  let aroundSq = 0
  if (light > 0) {
    along = (vr * r + vh * h) / (light * away)
    aroundSq = Math.max(speedSq / (light * light) - along * along, 0)
  }
  const own = lapse / Math.sqrt(Math.max(lapse * (1 + aroundSq) + along * along, 1e-6))
  return 1 + (own - 1) * law[CLOCK]
}

// The push's change a frame of the body's own clock over a piece, from where it starts to halfway (carry)
const change = new Float64Array(3)

// The law over `span` frames of its own clock from the body's speeds and angular momentum, with the push and
// rate in `push` held (kickOver's law, solved exactly for them): each keeps exp(-g span) of itself, g = a + b
// rate, and gains b push (1 - exp(-g span)) / g, and the place moves by the integral of that (`moved`). With
// `changing`, `push` is the push halfway and `change` its change: the speeds gain besides b change (lag -
// span gained / 2), exact for a push that changes evenly, so that where the stream draws hard a body leaves the
// piece at the speed the push at its end draws it toward, not halfway's
function solved (span: number, changing = false) {
  const g = law[A] + law[B] * push[RATE]
  const gs = g * span
  const keep = Math.exp(-gs)
  // (1 - keep) / g and (span - (1 - keep) / g) / g, by their series where g span is small
  const gained = gs < 1e-3 ? span * (1 - gs * (0.5 - gs / 6)) : (1 - keep) / g
  const lag = gs < 1e-3 ? span * span * (0.5 - gs * (1 / 6 - gs / 24)) : (span - gained) / g
  const b = law[B]
  moved[0] = body[VR] * gained + b * push[0] * lag
  moved[1] = body[VH] * gained + b * push[1] * lag
  moved[2] = body[L] * gained + b * push[2] * lag
  moved[3] = body[VR] * keep + b * push[0] * gained
  moved[4] = body[VH] * keep + b * push[1] * gained
  moved[5] = body[L] * keep + b * push[2] * gained
  if (!changing) return
  const late = b * (gs < 1e-3 ? span * span * gs * (1 / 12 - gs / 24) : lag - 0.5 * span * gained)
  moved[3] += change[0] * late
  moved[4] += change[1] * late
  moved[5] += change[2] * late
}

// At Inertia 0, where nothing is kept, the speeds the pull and the stream give a body at r and h (kickOver at
// Inertia 0: (F + rate w) / (1 + rate)), into the body; round a spin, whose pull asks the body's constants, once
// more at the speeds the first gives
function paced (r: number, h: number) {
  for (let round = 0; round < (law[SPIN] > 0 ? 2 : 1); round++) {
    if (round === 0) pushAt(r, h, 0, 0, 0)
    else pushAt(r, h, body[VR], body[VH], body[L])
    const share = 1 / (1 + push[RATE])
    body[VR] = push[0] * share
    body[VH] = push[1] * share
    body[L] = push[2] * share
  }
}

// Round a spin, the hole's turn of a body `r` from the axis and `h` along it over `span` of s, with the constants
// `held` holds (kerrTurn, as the step turns the place and the speed kept about the spin's axis), in the meridian's
// angle: the spin's axis along z one way or the other, the angle the swirl's way. Nothing beyond Gravity Reach
function spunTurn (r: number, h: number, span: number) {
  if (!(law[SPIN] > 0) || !(r * r + h * h < law[REACH] * law[REACH])) return 0
  const rs = law[HORIZON]
  kerrTurn(r / rs, 0, h / rs, 0, 0, law[SPIN_Z], law[SPIN], held, turnOf)
  const away = Math.max(Math.sqrt(r * r + h * h), 1)
  return (dragAt(law, away) * turnOf[0] + law[RELATIVITY] * turnOf[1]) * (law[LIGHT] / rs) * span * law[AXIS] * law[SPIN_Z]
}

// How far along the move from (r, h) by (mr, mh) in the meridian plane it first comes within the capture
// radius, or -1 (horizonMet)
function captured (r: number, h: number, mr: number, mh: number) {
  const capture = law[CAPTURE]
  const moveSq = mr * mr + mh * mh
  const line = moveSq > 0 ? -(r * mr + h * mh) / moveSq : 0
  const along = Math.min(Math.max(line, 0), 1)
  if ((r + mr * along) ** 2 + (h + mh * along) ** 2 >= capture * capture) return -1
  const passes = (r + mr * line) ** 2 + (h + mh * line) ** 2
  return moveSq > 0 ? Math.max(line - Math.sqrt(Math.max(capture * capture - passes, 0) / moveSq), 0) : 0
}

// How far along the move from (r, h) by (mr, mh) it has left the field, or -1: past the camera's plane, past
// the far end going away, or past the column's farthest place going away (stepSpace), going at the body's
// speeds at the move's end
function leaving (r: number, h: number, mr: number, mh: number) {
  const z = law[HOLE_Z] + h + mh
  if (z <= 0) return mh < 0 ? Math.min(Math.max((law[HOLE_Z] + h) / -mh, 0), 1) : 1
  if (z > law[FAR] && body[VH] > 0) return mh > 0 ? Math.min(Math.max((law[FAR] - law[HOLE_Z] - h) / mh, 0), 1) : 1
  const er = r + mr
  const eh = h + mh
  if (er * er + eh * eh > law[EDGE_SQ] && er * body[VR] + eh * body[VH] > 0) {
    // Where the move crosses the sphere: a t^2 + b t + c = 0 from inside
    const a = mr * mr + mh * mh
    const b = 2 * (r * mr + h * mh)
    const c = r * r + h * h - law[EDGE_SQ]
    if (c >= 0 || !(a > 0)) return 0
    return Math.min(Math.max((-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a), 0), 1)
  }
  return -1
}

// Whether the body is on its circle, where circles hold: its speed the share the stream leaves it of the
// stream's, beta s v_c (balanceAt), and its height off the swirl's plane nothing, within CIRCLE_HELD; and on a
// ring, the balance there nothing within RING_HELD of the pull
const RING_HELD = 4 * CIRCLE_HELD
function onCircle () {
  const r = body[R]
  const h = body[H]
  const distSq = r * r + h * h
  const away = Math.sqrt(Math.max(distSq, 1))
  const g = law[K] * Math.pow(away, -law[N])
  const rate = Math.abs(law[SCALE]) * Math.sqrt(g / away)
  const beta = law[B] * rate / (law[A] + law[B] * rate)
  const stream = Math.sign(law[SCALE]) * beta * law[SWIRL] * Math.sqrt(g / away) * r
  if (!(Math.abs(stream) > 0)) return false
  const off = (body[VR] * body[VR] + body[VH] * body[VH] + (body[L] / r - stream) ** 2) / (stream * stream)
  if (!(off < CIRCLE_HELD * CIRCLE_HELD && h * h < CIRCLE_HELD * CIRCLE_HELD * distSq)) return false
  if (law[HELD] > 0) return true
  // b times the push along the radius is the balance (balanceAt), the turn's push l^2 / r^3 in it
  pushAt(r, h, body[VR], body[VH], body[L])
  return Math.abs(push[0]) < RING_HELD * g
}

/**
 * Carries the body in `body` on by the law until the far camera's time since its birth is `until` frames, or
 * it ends: RAN, or ENDED where a horizon takes it or it leaves the field (body[T] the time it did), or, with
 * `circles`, CIRCLED once it is on a circle that holds it.
 */
function carry (until: number, circles: boolean) {
  const damped = law[INERTIA] <= 0
  for (let p = 0; body[T] < until; p++) {
    if (p >= PIECES_MOST) return circles ? CIRCLED : RAN
    spent += PIECE_WORK
    const r = body[R]
    const h = body[H]
    if (damped) paced(r, h)
    else pushAt(r, h, body[VR], body[VH], body[L])
    const away = Math.sqrt(Math.max(r * r + h * h, 1))
    const round = r > 0 ? body[L] / r : 0
    // The fastest it goes over the piece: its speed, or what the push gives it over its distance, which the
    // drag holds below the speed it draws toward, b |push| / (a + b rate)
    const speed = Math.sqrt(body[VR] * body[VR] + body[VH] * body[VH])
    const pushed = Math.sqrt(push[0] * push[0] + push[1] * push[1])
    const draw = law[A] + law[B] * push[RATE]
    const freely = Math.sqrt(pushed * away)
    // (at Inertia 0 the speed it has: it keeps none to gain on)
    const fast = damped ? speed : Math.max(speed, draw > 0 ? Math.min(freely, law[B] * pushed / draw) : freely)
    // Its own time to cross its distance from the hole, or toward the axis its distance from it
    let bound = fast > 0 ? away / fast : Infinity
    if (body[VR] < 0 && r > 0) bound = Math.min(bound, r / -body[VR])
    // and along the radius ROOM_FINE of its room, the distance from the horizon round a spin and while Far Clock
    // slows its clock
    const radial = Math.abs(body[VR] * r + body[VH] * h) / away
    if (radial > 0) bound = Math.min(bound, ROOM_FINE / FINE * fieldRoom(away, law[CAPTURE], law[HORIZON], law[SPIN], law[CLOCK]) / radial)
    // The rate the pull and the turn bring it back at, held below by the stream's draw where that is the
    // faster: the pull's g / d and the turn's 3 (l / r^2)^2
    const turnRate = r > 0 ? round / r : 0
    const back = Math.sqrt(pushed / away + 3 * turnRate * turnRate)
    if (back > 0 && !damped) bound = Math.min(bound, Math.max(back, draw) / (back * back))
    // (in s round a spin, which runs at 1 / sPace of its own time, as its speeds are counted)
    const sPace = push[SPACE]
    const start = paceAt(r, h, body[VR], body[VH], body[L])
    const left = until - body[T]
    const span = bound < Infinity && start > 0 ? Math.min(left, fineness * FINE * bound * sPace / start) : left
    if (!(span < Infinity)) return RAN
    let mr = 0
    let mh = 0
    let turned = 0
    if (damped) {
      // Where the move is halfway at the speed it starts with, the pace of its clock and the speed there
      const half = 0.5 * span * start / sPace
      const hr = Math.abs(r + body[VR] * half)
      const hh = h + body[VH] * half
      const own = span * paceAt(hr, hh, body[VR], body[VH], body[L])
      paced(hr, hh)
      const lived = own / push[SPACE]
      mr = body[VR] * lived
      mh = body[VH] * lived
      turned = (hr > 0 ? body[L] * lived / (hr * hr) : 0) + spunTurn(hr, hh, lived)
    } else {
      // The law solved over half the piece with the push where it starts, which gives the place and speeds
      // halfway; the pace of its clock there gives the piece's own time, and the law solved over it with the
      // push halfway gives the move and the speeds at its end
      solved(0.5 * span * start / sPace)
      const hr = Math.abs(r + moved[0])
      const hh = h + moved[1]
      const own = span * paceAt(hr, hh, moved[3], moved[4], moved[5])
      change[0] = push[0]
      change[1] = push[1]
      change[2] = push[2]
      pushAt(hr, hh, moved[3], moved[4], moved[5])
      const lived = own / push[SPACE]
      const halfway = 0.5 * lived
      change[0] = (push[0] - change[0]) / halfway
      change[1] = (push[1] - change[1]) / halfway
      change[2] = (push[2] - change[2]) / halfway
      solved(lived, true)
      mr = moved[0]
      mh = moved[1]
      turned = (hr > 0 ? moved[2] / (hr * hr) : 0) + spunTurn(hr, hh, lived)
      body[VR] = moved[3]
      body[VH] = moved[4]
      body[L] = moved[5]
    }
    const met = captured(r, h, mr, mh)
    if (met >= 0) {
      body[T] += met * span
      return ENDED
    }
    body[R] = r + mr
    body[H] = h + mh
    body[ANGLE] += turned
    // Through the axis, as only a body with no angular momentum goes: it goes on, out the other side
    if (body[R] < 0) {
      body[R] = -body[R]
      body[VR] = -body[VR]
      body[ANGLE] += Math.PI
    }
    const out = leaving(r, h, mr, mh)
    if (out >= 0) {
      body[T] += out * span
      return ENDED
    }
    body[T] += span
    if (circles && onCircle()) return CIRCLED
  }
  return RAN
}

// Stands the body at (x, y, z) of the scene moving at (vx, vy, vz), newly born
function standAt (x: number, y: number, z: number, vx: number, vy: number, vz: number) {
  const ox = x - law[HOLE_X]
  const oy = y - law[HOLE_Y]
  const r = Math.sqrt(ox * ox + oy * oy)
  const angle = Math.atan2(oy * law[AXIS], ox)
  const c = r > 0 ? ox / r : 1
  const s = r > 0 ? oy / r : 0
  body[R] = r
  body[H] = z - law[HOLE_Z]
  body[VR] = vx * c + vy * s
  body[VH] = vz
  // Its angular momentum about the axis, the way the axis turns
  body[L] = (ox * vy - oy * vx) * law[AXIS]
  body[ANGLE] = angle
  body[T] = 0
}

// Stands the body at the far end at (x, y), at rest, newly born
const atFarEnd = (x: number, y: number) => standAt(x, y, law[FAR], 0, 0, 0)

/**
 * Readies the stream's state for `step`, the frame's numbers, with a birth disc of `disc` scene units and Speed
 * Variance `variance` (where streamKind gave STREAM_PLACED): lays the far end's births for `work` of the law's evaluations
 * (laySwirl), all of them where none is given. Whether all are laid.
 */
export function prepareSwirl (step: StepSettings, disc: number, variance: number, work = Infinity) {
  laid++
  setLaw(law, step, disc, variance)
  const rings = ringsOf(law, true)
  law[RINGS] = rings === RINGS_EVERY || rings === RINGS_SOME ? 1 : 0
  const aside = Math.sqrt(law[HOLE_X] * law[HOLE_X] + law[HOLE_Y] * law[HOLE_Y])
  nodeLow = Math.max(aside - disc, 0)
  nodeHigh = aside + disc
  nodesLaid = 0
  return laySwirl(work)
}

/**
 * Lays the far end's births for `work` of the law's evaluations at most, from where the last call stopped: each
 * birth's cycle in steps, a node at a time. Whether all are, and with them the longest age drawn and, where
 * circles hold, the share of the disc whose births settle on one.
 */
export function laySwirl (work = Infinity) {
  const before = spent
  fineness = law[RINGS] > 0 && law[HELD] === 0 ? NODE_FINE : 1
  while (nodesLaid < SWIRL_NODES && spent - before < work) {
    const j = nodesLaid
    atFarEnd(law[HOLE_X] + nodeLow + (nodeHigh - nodeLow) * (j + 0.5) / SWIRL_NODES, law[HOLE_Y])
    const how = carry(Infinity, law[RINGS] > 0)
    nodeCycle[j] = how === ENDED ? Math.floor(body[T] / SETTLE_SCALE) + 1 : Infinity
    nodeRing[j] = how === ENDED || law[HELD] > 0 ? -1 : ringNear(body[R])
    nodesLaid++
  }
  fineness = 1
  if (nodesLaid < SWIRL_NODES) return false
  let longest = 1
  let settling = 0
  for (let j = 0; j < SWIRL_NODES; j++) {
    nodeShare[j] = cellShare(j)
    if (nodeCycle[j] < Infinity) longest = Math.max(longest, nodeCycle[j])
    else settling += nodeShare[j]
  }
  law[LONGEST] = Math.ceil(MARGIN * longest)
  law[SETTLING] = settling
  return true
}

// The share of the birth disc whose distance from the hole's axis lies in node j's cell
function cellShare (j: number) {
  const disc = law[DISC]
  const aside = Math.sqrt(law[HOLE_X] * law[HOLE_X] + law[HOLE_Y] * law[HOLE_Y])
  const cells = 64
  let share = 0
  const low = nodeLow + (nodeHigh - nodeLow) * j / SWIRL_NODES
  const width = (nodeHigh - nodeLow) / SWIRL_NODES
  for (let c = 0; c < cells; c++) {
    const r = low + width * (c + 0.5) / cells
    share += arc(r, aside, disc) * r * width / cells
  }
  return share / (Math.PI * disc * disc)
}

// The angle of the circle of radius r about the hole's axis that lies inside the birth disc, its middle `aside`
// from that axis
function arc (r: number, aside: number, disc: number) {
  if (r + aside <= disc) return 2 * Math.PI
  if (r >= aside + disc || r <= aside - disc || !(aside > 0)) return 0
  return 2 * Math.acos(Math.min(Math.max((r * r + aside * aside - disc * disc) / (2 * r * aside), -1), 1))
}

// The ring a birth of the far end that settles sets it on (where rings hold and the nodes found such births):
// one drawn among the nodes' cells that settle, by their shares of the disc
function settledRing () {
  let pick = chance() * law[SETTLING]
  let ring = 0
  for (let j = 0; j < SWIRL_NODES; j++) {
    if (nodeRing[j] < 0) continue
    ring = nodeRing[j]
    pick -= nodeShare[j]
    if (pick <= 0) break
  }
  return ring
}

// A birth of the far end that settles on a circle, carried onto it (where every circle holds and the nodes
// found such births): drawn among the nodes' cells that settle, kept where its own fall settles, CIRCLE_TRIES at
// most, then a settling node's own birth
function settledBirth () {
  for (let attempt = 0; attempt < CIRCLE_TRIES; attempt++) {
    let pick = chance() * law[SETTLING]
    let j = 0
    for (; j < SWIRL_NODES - 1; j++) {
      if (nodeCycle[j] < Infinity) continue
      pick -= nodeShare[j]
      if (pick <= 0) break
    }
    const low = nodeLow + (nodeHigh - nodeLow) * j / SWIRL_NODES
    const high = low + (nodeHigh - nodeLow) / SWIRL_NODES
    const r = Math.sqrt(low * low + (high * high - low * low) * chance())
    const angle = chance() * Math.PI * 2
    if (nodeCycle[j] < Infinity) continue
    const x = law[HOLE_X] + r * Math.cos(angle)
    const y = law[HOLE_Y] + r * Math.sin(angle)
    if (x * x + y * y > law[DISC] * law[DISC]) continue
    atFarEnd(x, y)
    if (carry(Infinity, true) === CIRCLED) return
  }
  for (let j = 0; j < SWIRL_NODES; j++) {
    if (nodeCycle[j] < Infinity) continue
    atFarEnd(law[HOLE_X] + nodeLow + (nodeHigh - nodeLow) * (j + 0.5) / SWIRL_NODES, law[HOLE_Y])
    carry(Infinity, true)
    return
  }
}

// Writes the body's place and speeds in the scene's axes into `out` from `at` on (speeds in a Float32Array,
// as a record holds them, or a Float64Array)
function bodyOut (out: Float32Array | Float64Array, at: number) {
  const angle = body[ANGLE]
  const c = Math.cos(angle)
  const s = Math.sin(angle) * law[AXIS]
  const r = body[R]
  const round = r > 0 ? body[L] / r * law[AXIS] : 0
  out[at] = law[HOLE_X] + r * c
  out[at + 1] = law[HOLE_Y] + r * s
  out[at + 2] = law[HOLE_Z] + body[H]
  out[at + 4] = body[VR] * c - round * s
  out[at + 5] = body[VR] * s + round * c
  out[at + 6] = body[VH]
}

// Writes the body into the record in `out` from `at` on: its place, and the speed it keeps (none at Inertia
// 0, where the step keeps none)
function writeBody (out: Float32Array, at: number) {
  bodyOut(out, at)
  if (law[INERTIA] > 0) return
  out[at + 4] = 0
  out[at + 5] = 0
  out[at + 6] = 0
}

/**
 * Places newborn `i` of `field` in the stream's state (prepareSwirl first, under the frame's numbers `step`)
 * and writes its record into `out` and `bits` (a view of the same floats) from `at` on: place and speed share,
 * kept speed and alpha, phase, claim and colour. `seed` is the scene's.
 */
export function placeSwirl (step: StepSettings, field: ParticleField, i: number, palette: PaletteSampler, seed: number, out: Float32Array, bits: Uint32Array, at: number) {
  word[0] = streamWordBy(STREAMS.chance, i + 1, seed | 0)
  // The newborn as the scene made it
  out[at + 3] = field.speedMultiplier[i]
  out[at + 7] = field.alpha[i]
  out[at + 8] = field.pulsePhase[i]
  out[at + 9] = 0
  bits[at + 10] = (field.color[i] & 0xffffff) | COLOR_KEPT
  if (law[RINGS] > 0) {
    // Its own fall, from where it stands at the speed it goes up with (bornSpeed): kept where it settles
    bornSpeed(step, field, i, born, 0)
    standAt(field.x[i], field.y[i], field.z[i], born[0], born[1], born[2])
    const inside = body[R] * body[R] + body[H] * body[H] <= law[CAPTURE] * law[CAPTURE]
    const settles = !inside && carry(Infinity, true) === CIRCLED
    if (settles || law[SETTLING] > 0) {
      if (law[HELD] > 0) {
        if (!settles) {
          settledBirth()
          bornLook(out, bits, at, palette, law[VARIANCE], law[TAIL], law[GLOW], chance)
        }
      } else if (settles) onRing(ringNear(body[R]))
      else {
        // Made anew at the far end until a birth settles: on a ring the far end's births settle on, drawn by the
        // share of the disc each takes
        onRing(settledRing())
        bornLook(out, bits, at, palette, law[VARIANCE], law[TAIL], law[GLOW], chance)
      }
      body[ANGLE] = chance() * Math.PI * 2
      writeBody(out, at)
      return
    }
  }
  // A birth and an age drawn evenly, kept where its cycle lasts that long
  const longest = law[LONGEST]
  for (let attempt = 0; attempt < SWIRL_TRIES; attempt++) {
    const angle = chance() * Math.PI * 2
    const r = law[DISC] * Math.sqrt(chance())
    const age = Math.floor(chance() * longest)
    atFarEnd(Math.cos(angle) * r, Math.sin(angle) * r)
    if (carry(age * SETTLE_SCALE, false) === ENDED) {
      if (attempt < SWIRL_TRIES - 1) continue
      // The last draw is taken at its birth
      atFarEnd(Math.cos(angle) * r, Math.sin(angle) * r)
    }
    bornLook(out, bits, at, palette, law[VARIANCE], law[TAIL], law[GLOW], chance)
    writeBody(out, at)
    return
  }
}

/**
 * Carries a body born at the far end at (x, y), at rest, by the law (prepareSwirl first) for `until` frames of
 * the far camera's time, or until it ends, and writes its place and speed into `out` (x, y, z, then from 4 on
 * its speed) and the time since its birth into out[7]: whether it ended, at that time. For the laws, which hold
 * a body so carried against the step's model.
 */
export function swirlCarry (x: number, y: number, until: number, out: Float64Array) {
  atFarEnd(x, y)
  const how = carry(until, false)
  bodyOut(out, 0)
  out[3] = 0
  out[7] = body[T]
  return how === ENDED
}

/**
 * Carries a body born at the far end at (x, y), at rest, by the law until a horizon takes it or it leaves, or,
 * where circles hold (ringsOf), until it settles on one, set on a ring itself (prepareSwirl first), and writes its place and speed into
 * `out` as swirlCarry does, the time since its birth into out[7]: whether it settled. For the laws, which hold the
 * rings' basin against the step's model.
 */
export function swirlFate (x: number, y: number, out: Float64Array) {
  atFarEnd(x, y)
  // (as the nodes are laid)
  fineness = law[RINGS] > 0 && law[HELD] === 0 ? NODE_FINE : 1
  const how = carry(Infinity, law[RINGS] > 0)
  fineness = 1
  // (on its ring itself, as a placing sets it)
  if (how === CIRCLED && law[HELD] === 0) onRing(ringNear(body[R]))
  bodyOut(out, 0)
  out[3] = 0
  out[7] = body[T]
  return how === CIRCLED
}

// ---- In three dimensions: the far end's births where no meridian plane holds ----
//
// Round a spin whose axis is not the swirl's, or a swirl whose axis is not the line of flight (the scene's
// default Spin Tilt and Swirl Follows Spin give both), the pull, the stream and the spin turn about no one axis:
// a body that circles takes pieces of its turn where the meridian plane's law took pieces of its distance, and
// a field placed so would hold the page for minutes (1 to 17 ms a newborn). There the card carries the past
// itself, in passes that leave the same state (redrawStands in step_birth.ts): in a pass each newborn still to
// draw is born at the far end at a step of the pass drawn evenly and falls until the pass ends, a birth and an
// age drawn evenly; one whose cycle ends first is drawn again in the next pass, and one still going stands from
// then on. The main thread lays the far end's births alone, SWIRL_NODES of them evenly over the birth disc, each
// carried by the law in the scene's three axes until its cycle ends (carrySpace), for the two numbers the
// passes take: a pass's steps, MARGIN over the longest cycle (streamSpan), and the share of its draws a pass
// keeps, the mean cycle over that span (streamKept), which gives the passes that leave no newborn undrawn
// (streamPasses). Where a birth's cycle does not end it settles on a ring, and the newborn go up on the rings
// ("Rings in three dimensions", below).
//
// The law is the one above with no axis taken out: dv / ds = -g v + b P by the exponential midpoint, P the pull
// (Kerr's with the body's constants where it stands, or Newton's with relativity's term) and the stream's rate
// times its speed round the swirl's axis, the hole's turn of the place and the speed kept about the spin's axis,
// the clocks as there. A piece is held to FINE of the time the body takes to cross its distance from the hole,
// which on a circle is that share of a radian: 80 to 4 200 pieces a birth, 0.1 to 6 ms.
// Checked (scripts/laws/birth.mjs, "carried in three dimensions"): a far-end birth's cycle against the step's
// model, within 0.5% in fourteen scenes; at Relativity 0 round a spin of 0.9 tilted 60, where circles nearly
// hold and a cycle is 6 000 steps, one birth in three 8% long and within 0.1% at a quarter of the pieces. The
// passes take the cycles' longest with MARGIN over it and their mean, so that precision is enough for them.

// The most pieces a far-end birth is carried in three dimensions: one still going then, whose turns have not come
// back to themselves ("Rings in three dimensions", below), is taken as held for good on no ring found, and the
// past stays the one without Orbital Force. A cycle of 16 scenes took 4 200 at most (11.12.2026: Relativity 0
// round a spin of 0.9 tilted 60, 6 000 steps); the bound costs some 0.2 s a birth
const SPACE_PIECES_MOST = 2 ** 18
// The pieces a far-end birth is carried before its turns are read for a ring it has settled on: longer than
// most cycles that end (80 to 4 200 pieces), so those pay nothing for the reading
const SETTLE_CHECK = 2 ** 11
// A turn comes back to itself (a closed orbit the stream holds) where its place and the speed it keeps a turn on
// lie within this share of their sizes, and the turns' coming back says it lies that near the orbit too. A cycle
// that drifts less than this a turn lasts some 200 / RING_CLOSED pieces, about SPACE_PIECES_MOST, past which the
// carry took a birth as held for good already; a closed orbit comes back within the pieces' own error, some 1e-5
const RING_CLOSED = 1e-3
// A turn whose place lies within this share of its distance of a ring's, and its speed of the ring's speed there,
// is on that ring: the ring's pieces, a thirty-second of a radian apart, lie off its curve by some 1e-4
const RING_SAME = 4 * RING_CLOSED
// The most pieces a ring's turn is laid in, some 20 turns of a circle at FINE, and the halvings of a piece that
// find where a turn ends
const TURN_PIECES_MOST = 2 ** 12
const TURN_SECANTS = 4
// What a ring keeps of each piece of its turn: the body in free (place, speed kept and the time since the turn
// began), whether that speed is w beside space's own (beside), and the floor it stood in (floorHole)
const RING_FLOATS = 9
// The work a piece costs in three dimensions, in the law's evaluations (PIECE_WORK): two pushes, each Kerr's
// constants, pull and turn, and two paces, each Kerr's constants and clock, some 1 microsecond in all where a
// piece of the meridian plane takes a third of one
const SPACE_PIECE_WORK = 12
// A piece where a spinning pair's metric pulls (`beside`), which reads the pair's field six times: counted at 12 it
// took 1 044 to 1 386 ns a unit of work where a spin's piece takes 87, and the page's slice of the far end's births held the
// main thread 100 ms (E51, 12.12.2026)
const WHIRLED_PIECE_WORK = 16 * SPACE_PIECE_WORK
// The chance that some newborn of the field is still undrawn when the last pass ends (streamPasses): it then
// goes up at its birth, as the last of SWIRL_TRIES draws does. A cut for the page's wait, taken on 11.12.2026
// under the operator's standing word (09.12.2026). It leaves out the draws past the last pass: in one field of a
// hundred, at any setting, one newborn stands at its birth where the state would have it along its cycle. No
// draw left out takes passes without end; a tenth of this chance takes three passes more, a sixth of the past
const REDRAW_LEFT = 0.01
// A carry that stopped for its budget of work, to go on from where it stands
const PAUSED = 3
// A turn that came back to itself on a ring (turnSpace)
const SETTLED = 4
// The angle between two births of the far end laid evenly over the disc (a sunflower's)
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

// The body carried in three dimensions: its place from the hole and the speed it keeps, along the scene's axes,
// and the far camera's time since its birth, frames (T)
const free = new Float64Array(7)
const PX = 0
const PY = 1
const PZ = 2
const UX = 3
const UY = 4
const UZ = 5
// What moves its speed where it stands (pushSpace): the push along the scene's axes, the pull and the stream's
// rate times its speed, the rate the stream draws at (RATE), s's pace against its own clock (SPACE), and the
// hole's turn of its place about the spin's axis, radians a unit of s (TURN)
const force = new Float64Array(7)
const TURN = 5
// Round a pair, the second hole's turn of the place about its own axis, radians a unit of s (E51)
const TURN_SECOND = 6
// The law solved over a span (solvedSpace): the move, then the speed at its end; and the push's change (carrySpace)
const stepped = new Float64Array(6)
const changed = new Float64Array(3)
// The pieces the birth being carried has taken, the most it may take before carrySpace stops it (CIRCLED), and
// whether one stands part carried (layStream), its turns read for a ring (`turning`)
let piecesTaken = 0
let pieceEnd = SPACE_PIECES_MOST
let nodeOpen = false
let turning = false

// The push and the rate on a body at (x, y, z) from the hole keeping (ux, uy, uz), within Gravity Reach (pushAt
// in three dimensions: stepSpace's force, closeForce and swirlAim, the last two counted in s)
function pushSpace (x: number, y: number, z: number, ux: number, uy: number, uz: number) {
  force[0] = 0
  force[1] = 0
  force[2] = 0
  force[RATE] = 0
  force[SPACE] = 1
  force[TURN] = 0
  force[TURN_SECOND] = 0
  if (law[PAIRED] > 0) {
    pushPair(x, y, z, ux, uy, uz)
    return
  }
  const distSq = x * x + y * y + z * z
  if (!(distSq < law[REACH] * law[REACH])) return
  const away = Math.sqrt(Math.max(distSq, 1))
  const circling = law[K] * Math.pow(away, -law[N]) / away
  let pace = 1
  if (law[SPUN] > 0) {
    const rs = law[HORIZON]
    const light = law[LIGHT]
    const ax = law[SPIN_X]
    const ay = law[SPIN_Y]
    const az = law[SPIN_ALONG]
    kerrHeld(x / rs, y / rs, z / rs, ux / light, uy / light, uz / light, ax, ay, az, law[SPUN], held)
    kerrPull(x / rs, y / rs, z / rs, ax, ay, az, law[SPUN], held, shares)
    const drag = dragAt(law, away)
    const share = 1 + law[RELATIVITY] * shares[0] + (law[INERTIA] > 0 ? drag * (1 + law[DRAG_FALLOFF] / 3) : 0) * shares[1]
    const along = away * law[RELATIVITY] * shares[2]
    force[0] = -(x * share + ax * along) * circling
    force[1] = -(y * share + ay * along) * circling
    force[2] = -(z * share + az * along) * circling
    const lean = 0.5 * law[SPUN] * rs * (x * ax + y * ay + z * az) / (away * away)
    pace = 1 + law[RELATIVITY] * lean * lean
    kerrTurn(x / rs, y / rs, z / rs, ax, ay, az, law[SPUN], held, turnOf)
    force[TURN] = (drag * turnOf[0] + law[RELATIVITY] * turnOf[1]) * (light / rs)
  } else {
    let well = 1
    if (law[RELATIVITY] > 0 && law[LIGHT] > 0 && law[INERTIA] > 0) {
      const cx = y * uz - z * uy
      const cy = z * ux - x * uz
      const cz = x * uy - y * ux
      well = 1 + 3 * law[RELATIVITY] * (cx * cx + cy * cy + cz * cz) / Math.max(law[LIGHT] * law[LIGHT] * away * away, 1e-6)
    }
    const pull = circling * well
    force[0] = -x * pull
    force[1] = -y * pull
    force[2] = -z * pull
  }
  // The stream's rate times its speed, round the swirl's axis at Swirl Speed of the circular rate (streamOf)
  const aim = law[SCALE] * law[SWIRL] * circling * pace
  force[0] += (law[SWIRL_Y] * z - law[SWIRL_Z] * y) * aim
  force[1] += (law[SWIRL_Z] * x - law[SWIRL_X] * z) * aim
  force[2] += (law[SWIRL_X] * y - law[SWIRL_Y] * x) * aim
  force[RATE] = Math.abs(law[SCALE]) * Math.sqrt(circling) * pace
  force[SPACE] = pace
}

// Round two holes, stepSpace's loop over them (E47): each within its reach pulls by Newton's law with relativity's
// term for the angular momentum about it (wellPull), and its stream turns round the swirl's axis through it, the
// two streams' rates and pushes added (streamOf); where both pull at Pull Falloff 2, Relativity 1 and Gravity 1 the
// pull is their metric's geodesic (pairClosed, pairMotion of pair_metric.ts) in place of each hole's own term.
// Where a hole spins (E51), as the step has it: off the metric each spinning hole pulls by Kerr's law with the
// body's constants where it stands (kerrHeld, kerrPull; spunPull of step_kerr.ts) and turns its place about its
// axis (kerrTurn, into TURN or TURN_SECOND), s runs at the product of their Sigma / r^2 (sPace), and the still
// holes' pulls, the streams' rates and their pushes are counted in s; on the metric (WHIRLED) the speed kept is
// w, beside space's own, and its rate is pairWhirled's (step_pair_whirl.ts): the carry says which as a piece opens
// (`beside`) and holds it through the piece. Each spinning hole's constants are read where the body stands, where
// the step holds those a piece opened with: both are the geodesic's, to the piece's order. A far-end birth's cycle
// ended within a step of the step's model's in all twelve births of four spinning pairs (262 to 364 steps), and
// within 15 of some 30 000 at Inertia 0.5, 1 at four times the pieces (12.12.2026; scripts/laws/birth.mjs)
const pairBody = new Float64Array(6)
const motion = new Float64Array(4)
// Whether the speed in free is w, the speed beside space's own, w = u + b T (stepSpace's beside)
let beside = false
// The spinning pair's field where it was last read (pairField), and the rate of w there (pairWhirled)
const whirlField = new Float64Array(PAIR_FIELD)
const whirlRate = new Float64Array(3)
const whirlAt = new Float64Array(3)
const whirlKept = new Float64Array(3)
const NOTHING = new Float64Array(3)
function pushPair (x: number, y: number, z: number, ux: number, uy: number, uz: number) {
  const sx = x - law[SECOND_X]
  const sy = y - law[SECOND_Y]
  const sz = z - law[SECOND_Z]
  const mainSq = x * x + y * y + z * z
  const secondSq = sx * sx + sy * sy + sz * sz
  const byMain = mainSq < law[REACH] * law[REACH]
  const bySecond = secondSq < law[SECOND_REACH] * law[SECOND_REACH]
  const paired = law[WHIRLED] > 0 ? beside : law[EXACT] > 0 && byMain && bySecond && floorOf(x, y, z) < 0
  const light = law[LIGHT]
  let rate = 0
  let sPace = 1
  // The still holes' pulls and the streams' pushes, per its own time, which s counts below
  let px = 0
  let py = 0
  let pz = 0
  let ax = 0
  let ay = 0
  let az = 0
  for (let k = 0; k < 2; k++) {
    if (k === 0 ? !byMain : !bySecond) continue
    const fx = k === 0 ? x : sx
    const fy = k === 0 ? y : sy
    const fz = k === 0 ? z : sz
    const away = Math.sqrt(Math.max(k === 0 ? mainSq : secondSq, 1))
    const circling = law[k === 0 ? K : SECOND_K] * Math.pow(away, -law[N]) / away
    const spin = law[k === 0 ? SPUN : SECOND_SPUN]
    if (!paired && spin > 0) {
      const rs = law[k === 0 ? HORIZON : SECOND_HORIZON]
      const sax = law[k === 0 ? SPIN_X : SECOND_AX]
      const say = law[k === 0 ? SPIN_Y : SECOND_AY]
      const saz = law[k === 0 ? SPIN_ALONG : SECOND_AZ]
      kerrHeld(fx / rs, fy / rs, fz / rs, ux / light, uy / light, uz / light, sax, say, saz, spin, held)
      kerrPull(fx / rs, fy / rs, fz / rs, sax, say, saz, spin, held, shares)
      const drag = dragOf(away, rs)
      const share = 1 + law[RELATIVITY] * shares[0] + (law[INERTIA] > 0 ? drag * (1 + law[DRAG_FALLOFF] / 3) : 0) * shares[1]
      const along = away * law[RELATIVITY] * shares[2]
      force[0] -= (fx * share + sax * along) * circling
      force[1] -= (fy * share + say * along) * circling
      force[2] -= (fz * share + saz * along) * circling
      const lean = 0.5 * spin * rs * (fx * sax + fy * say + fz * saz) / (away * away)
      sPace *= 1 + law[RELATIVITY] * lean * lean
      kerrTurn(fx / rs, fy / rs, fz / rs, sax, say, saz, spin, held, turnOf)
      force[k === 0 ? TURN : TURN_SECOND] = (drag * turnOf[0] + law[RELATIVITY] * turnOf[1]) * (light / rs)
    } else if (!paired) {
      let well = 1
      if (law[RELATIVITY] > 0 && light > 0 && law[INERTIA] > 0) {
        const cx = fy * uz - fz * uy
        const cy = fz * ux - fx * uz
        const cz = fx * uy - fy * ux
        well = 1 + 3 * law[RELATIVITY] * (cx * cx + cy * cy + cz * cz) / Math.max(light * light * away * away, 1e-6)
      }
      px -= fx * circling * well
      py -= fy * circling * well
      pz -= fz * circling * well
    }
    const aim = law[SCALE] * law[SWIRL] * circling
    ax += (law[SWIRL_Y] * fz - law[SWIRL_Z] * fy) * aim
    ay += (law[SWIRL_Z] * fx - law[SWIRL_X] * fz) * aim
    az += (law[SWIRL_X] * fy - law[SWIRL_Y] * fx) * aim
    rate += Math.abs(law[SCALE]) * Math.sqrt(circling)
  }
  force[0] += (px + ax) * sPace
  force[1] += (py + ay) * sPace
  force[2] += (pz + az) * sPace
  force[RATE] = rate * sPace
  force[SPACE] = sPace
  if (paired && beside) {
    whirlAt[0] = x
    whirlAt[1] = y
    whirlAt[2] = z
    whirlKept[0] = ux
    whirlKept[1] = uy
    whirlKept[2] = uz
    pairWhirled(pairHoles, whirlAt, whirlKept, false, NOTHING, NOTHING, NOTHING, NOTHING, 1, whirlField, whirlRate)
    force[0] += whirlRate[0]
    force[1] += whirlRate[1]
    force[2] += whirlRate[2]
  } else if (paired) {
    pairStand(x, y, z, ux, uy, uz)
    force[0] += motion[0]
    force[1] += motion[1]
    force[2] += motion[2]
  }
}

// Frame Drag's share `away` from a hole whose Schwarzschild radius is `rs` (dragAt of step_kerr.ts)
function dragOf (away: number, rs: number) {
  return law[DRAG_FALLOFF] === 0 ? law[DRAG] : law[DRAG] * Math.pow(rs * SHADOW_RADII / Math.max(away, rs), law[DRAG_FALLOFF])
}

// Where both holes of a spinning pair pull (WHIRLED), dt / dtau of the body at (x, y, z) keeping w (whirlKept), the
// field there in whirlField (pairOwnTime)
function whirlTime (x: number, y: number, z: number) {
  whirlAt[0] = x
  whirlAt[1] = y
  whirlAt[2] = z
  pairField(pairHoles, whirlAt, whirlField)
  return pairOwnTime(whirlField, law[LIGHT], whirlKept, 0)
}

// The speed in free made w as it comes into both reaches of a spinning pair's metric, or its own speed u again as
// it leaves them (stepSpace's beside, pairWhirled's `own`): w = u + b T, T read from u (pairFieldTime) going in and
// from w (pairOwnTime) going out, b and T where it stands
function besideAt (x: number, y: number, z: number, into: boolean) {
  whirlAt[0] = x
  whirlAt[1] = y
  whirlAt[2] = z
  for (let c = 0; c < 3; c++) whirlKept[c] = free[UX + c]
  pairField(pairHoles, whirlAt, whirlField)
  const time = into ? pairFieldTime(whirlField, law[LIGHT], whirlKept, 0) : pairOwnTime(whirlField, law[LIGHT], whirlKept, 0)
  const sign = into ? 1 : -1
  for (let c = 0; c < 3; c++) free[UX + c] += sign * whirlField[PAIR_FIELD_CARRY + c] * time
  beside = into
  return time
}

// The hole of a pair on its metric (EXACT) inside whose floor, PAIR_FLOOR of its horizon (pairHoles' floors), the body
// at (x, y, z) stands, or -1: there the hole's own law moves it beside the other's pull (pushSpace off the metric, as
// stepSpace's floor's loop does round the still pair the past stands in: E31, E66), Kerr's round a spin, whose
// horizon takes it at its capture radius, where its light is lost
function floorOf (x: number, y: number, z: number) {
  if (!(law[EXACT] > 0)) return -1
  const sx = x - law[SECOND_X]
  const sy = y - law[SECOND_Y]
  const sz = z - law[SECOND_Z]
  if (x * x + y * y + z * z < pairHoles[PAIR_FLOORS] * pairHoles[PAIR_FLOORS]) return 0
  return sx * sx + sy * sy + sz * sz < pairHoles[PAIR_FLOORS + 1] * pairHoles[PAIR_FLOORS + 1] ? 1 : -1
}

// The hole whose floor the body stood in as its last piece opened (floorOf), -1 for none
let floorHole = -1
const floorAt = new Float64Array(3)
const floorAxis = new Float64Array(3)

// Round a spinning hole `k` of a pair the speed kept inside its floor is Kerr's w, which the step's Kerr law keeps
// (pushSpace's spinning branch): made from its own speed u and dt / dtau `time` coming in from the metric
// (kerrBeside), and its own speed again going out to it (kerrMotion, with its energy where it stands: kerrHeld), as
// stepSpace's floor's loop crosses (E66). Nothing round a hole that does not spin, whose own law keeps u as the
// metric does
function floorSpeed (x: number, y: number, z: number, k: number, into: boolean, time: number) {
  const spin = law[k === 0 ? SPUN : SECOND_SPUN]
  if (!(spin > 0)) return
  const rs = law[k === 0 ? HORIZON : SECOND_HORIZON]
  const light = law[LIGHT]
  floorAt[0] = k === 0 ? x : x - law[SECOND_X]
  floorAt[1] = k === 0 ? y : y - law[SECOND_Y]
  floorAt[2] = k === 0 ? z : z - law[SECOND_Z]
  floorAxis[0] = law[k === 0 ? SPIN_X : SECOND_AX]
  floorAxis[1] = law[k === 0 ? SPIN_Y : SECOND_AY]
  floorAxis[2] = law[k === 0 ? SPIN_ALONG : SECOND_AZ]
  for (let c = 0; c < 3; c++) whirlKept[c] = free[UX + c]
  if (into) kerrBeside(floorAt, whirlKept, time, floorAxis, spin, rs, light, whirlKept)
  else {
    kerrHeld(floorAt[0] / rs, floorAt[1] / rs, floorAt[2] / rs, whirlKept[0] / light, whirlKept[1] / light, whirlKept[2] / light, floorAxis[0], floorAxis[1],
      floorAxis[2], spin, held)
    kerrMotion(floorAt, whirlKept, held[0], floorAxis, spin, rs, light, whirlKept)
  }
  for (let c = 0; c < 3; c++) free[UX + c] = whirlKept[c]
}

// The pair's geodesic at (x, y, z) from the main hole keeping (ux, uy, uz), into `motion`: its acceleration by its
// own clock, then the pace of its clock against the far camera's
function pairStand (x: number, y: number, z: number, ux: number, uy: number, uz: number) {
  pairBody[0] = x
  pairBody[1] = y
  pairBody[2] = z
  pairBody[3] = ux
  pairBody[4] = uy
  pairBody[5] = uz
  pairMotion(pairHoles, pairBody, motion)
}

// A hole's clock that does not spin at (x, y, z) from it, moving at (ux, uy, uz): ownClock of step_laws.ts, read
// no nearer than `capture`
function ownPace (x: number, y: number, z: number, ux: number, uy: number, uz: number, horizon: number, capture: number) {
  const light = law[LIGHT]
  const away = Math.max(Math.sqrt(Math.max(x * x + y * y + z * z, 1)), capture)
  const lapse = Math.max(1 - horizon / away, 0)
  let along = 0
  let aroundSq = 0
  if (light > 0) {
    along = (ux * x + uy * y + uz * z) / (light * away)
    aroundSq = Math.max((ux * ux + uy * uy + uz * uz) / (light * light) - along * along, 0)
  }
  return lapse / Math.sqrt(Math.max(lapse * (1 + aroundSq) + along * along, 1e-6))
}

// The pace of its clock round two holes (step_space_clock.ts): each hole's within its reach, Far Clock's share of
// each, its speed's slowing counted once where both are; round a spinning hole off the metric Kerr's clock with the
// body's constants where it stands (kerrClock, E51); where both pull by their metric, the metric's, and where a hole
// of it spins the clock of w (pairOwnTime)
function pairPace (x: number, y: number, z: number, ux: number, uy: number, uz: number) {
  const light = law[LIGHT]
  const clock = law[CLOCK]
  if (law[WHIRLED] > 0 && beside) {
    whirlKept[0] = ux
    whirlKept[1] = uy
    whirlKept[2] = uz
    return 1 + (1 / whirlTime(x, y, z) - 1) * clock
  }
  const alone = light > 0 ? 1 + (1 / Math.sqrt(1 + (ux * ux + uy * uy + uz * uz) / (light * light)) - 1) * clock : 1
  const sx = x - law[SECOND_X]
  const sy = y - law[SECOND_Y]
  const sz = z - law[SECOND_Z]
  const byMain = x * x + y * y + z * z < law[REACH] * law[REACH]
  const bySecond = sx * sx + sy * sy + sz * sz < law[SECOND_REACH] * law[SECOND_REACH]
  if (!byMain && !bySecond) return alone
  if (byMain && bySecond && law[EXACT] > 0 && law[WHIRLED] === 0 && floorOf(x, y, z) < 0) {
    pairStand(x, y, z, ux, uy, uz)
    return 1 + (motion[3] - 1) * clock
  }
  let pace = 1
  for (let k = 0; k < 2; k++) {
    if (k === 0 ? !byMain : !bySecond) continue
    const fx = k === 0 ? x : sx
    const fy = k === 0 ? y : sy
    const fz = k === 0 ? z : sz
    const rs = law[k === 0 ? HORIZON : SECOND_HORIZON]
    const spin = law[k === 0 ? SPUN : SECOND_SPUN]
    if (spin > 0) {
      const sax = law[k === 0 ? SPIN_X : SECOND_AX]
      const say = law[k === 0 ? SPIN_Y : SECOND_AY]
      const saz = law[k === 0 ? SPIN_ALONG : SECOND_AZ]
      kerrHeld(fx / rs, fy / rs, fz / rs, ux / light, uy / light, uz / light, sax, say, saz, spin, held)
      kerrClock(fx / rs, fy / rs, fz / rs, sax, say, saz, spin, held, clockOf)
      pace *= 1 + (clockOf[0] - 1) * clock
    } else pace *= 1 + (ownPace(fx, fy, fz, ux, uy, uz, rs, law[k === 0 ? CAPTURE : SECOND_CAPTURE]) - 1) * clock
  }
  return byMain && bySecond && light > 0 ? pace / alone : pace
}

// The pace of its clock against the far camera's, Far Clock's share of it (paceAt in three dimensions)
function paceSpace (x: number, y: number, z: number, ux: number, uy: number, uz: number) {
  if (law[CLOCK] <= 0) return 1
  if (law[PAIRED] > 0) return pairPace(x, y, z, ux, uy, uz)
  const light = law[LIGHT]
  const speedSq = ux * ux + uy * uy + uz * uz
  const distSq = x * x + y * y + z * z
  if (!(distSq < law[REACH] * law[REACH])) {
    return light > 0 ? 1 + (1 / Math.sqrt(1 + speedSq / (light * light)) - 1) * law[CLOCK] : 1
  }
  if (law[SPUN] > 0) {
    const rs = law[HORIZON]
    const ax = law[SPIN_X]
    const ay = law[SPIN_Y]
    const az = law[SPIN_ALONG]
    kerrHeld(x / rs, y / rs, z / rs, ux / light, uy / light, uz / light, ax, ay, az, law[SPUN], held)
    kerrClock(x / rs, y / rs, z / rs, ax, ay, az, law[SPUN], held, clockOf)
    return 1 + (clockOf[0] - 1) * law[CLOCK]
  }
  const away = Math.max(Math.sqrt(Math.max(distSq, 1)), law[CAPTURE])
  const lapse = Math.max(1 - law[HORIZON] / away, 0)
  let along = 0
  let aroundSq = 0
  if (light > 0) {
    along = (ux * x + uy * y + uz * z) / (light * away)
    aroundSq = Math.max(speedSq / (light * light) - along * along, 0)
  }
  const own = lapse / Math.sqrt(Math.max(lapse * (1 + aroundSq) + along * along, 1e-6))
  return 1 + (own - 1) * law[CLOCK]
}

// The law over `span` of s from the body's speed with the push and rate in `force` held (solved in three
// dimensions), into `stepped`; with `changing`, `force` is the push halfway and `changed` its change
function solvedSpace (span: number, changing = false) {
  const g = law[A] + law[B] * force[RATE]
  const gs = g * span
  const keep = Math.exp(-gs)
  const gained = gs < 1e-3 ? span * (1 - gs * (0.5 - gs / 6)) : (1 - keep) / g
  const lag = gs < 1e-3 ? span * span * (0.5 - gs * (1 / 6 - gs / 24)) : (span - gained) / g
  const b = law[B]
  const late = !changing ? 0 : b * (gs < 1e-3 ? span * span * gs * (1 / 12 - gs / 24) : lag - 0.5 * span * gained)
  for (let c = 0; c < 3; c++) {
    stepped[c] = free[UX + c] * gained + b * force[c] * lag
    stepped[3 + c] = free[UX + c] * keep + b * force[c] * gained + (changing ? changed[c] * late : 0)
  }
}

// At Inertia 0 the speed the pull and the stream give a body at (x, y, z), into the body (paced in three
// dimensions)
function pacedSpace (x: number, y: number, z: number) {
  for (let round = 0; round < (law[SPUN] > 0 ? 2 : 1); round++) {
    if (round === 0) pushSpace(x, y, z, 0, 0, 0)
    else pushSpace(x, y, z, free[UX], free[UY], free[UZ])
    const share = 1 / (1 + force[RATE])
    free[UX] = force[0] * share
    free[UY] = force[1] * share
    free[UZ] = force[2] * share
  }
}

// How far along the move from (x, y, z) by (mx, my, mz) it first comes within the capture radius, or -1
// (horizonMet)
function metSpace (x: number, y: number, z: number, mx: number, my: number, mz: number, capture = law[CAPTURE]) {
  const moveSq = mx * mx + my * my + mz * mz
  const line = moveSq > 0 ? -(x * mx + y * my + z * mz) / moveSq : 0
  const along = Math.min(Math.max(line, 0), 1)
  const nx = x + mx * along
  const ny = y + my * along
  const nz = z + mz * along
  if (nx * nx + ny * ny + nz * nz >= capture * capture) return -1
  const px = x + mx * line
  const py = y + my * line
  const pz = z + mz * line
  return moveSq > 0 ? Math.max(line - Math.sqrt(Math.max(capture * capture - (px * px + py * py + pz * pz), 0) / moveSq), 0) : 0
}

// Turns the three numbers of the body from `o` on about the spin's axis by `angle` (turnAbout)
// (with `second`, about the second hole's axis through it: E51)
function turnFree (o: number, angle: number, second = false) {
  const ax = law[second ? SECOND_AX : SPIN_X]
  const ay = law[second ? SECOND_AY : SPIN_Y]
  const az = law[second ? SECOND_AZ : SPIN_ALONG]
  const cx = second && o === PX ? law[SECOND_X] : 0
  const cy = second && o === PX ? law[SECOND_Y] : 0
  const cz = second && o === PX ? law[SECOND_Z] : 0
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const vx = free[o] - cx
  const vy = free[o + 1] - cy
  const vz = free[o + 2] - cz
  const along = (ax * vx + ay * vy + az * vz) * (1 - c)
  free[o] = cx + vx * c + (ay * vz - az * vy) * s + ax * along
  free[o + 1] = cy + vy * c + (az * vx - ax * vz) * s + ay * along
  free[o + 2] = cz + vz * c + (ax * vy - ay * vx) * s + az * along
}

// ---- Round a pair: the exponential midpoint turning with the stream ----
//
// Round two holes the streams turn about two axes and no meridian plane holds. The exponential midpoint above
// holds the push along a piece as a straight line in time, which a body the stream carries round sees turn: a body
// the streams nearly hold drifted in by that error alone, and under a strong draw at Relativity 0 (Orbital Force
// 1 000, Size 0.1) its cycles ended 25% to 39% before the step's model's, which hold within 2% from its own
// pieces to sixteen times finer, and 7% short at four times its pieces (12.12.2026). The step's own split about
// the stream's turn (a half kick, the move, a half kick: step_stream.ts) kept the circles but not the drag, and
// below Inertia 1 its pieces ended a cycle 3% late, an error of the first order in the piece (0.73% at four
// times, 0.18% at sixteen).
// So round a pair a piece takes the push as turning at the stream's turn w where it opens (streamTurn,
// streamShare: each hole's share of its stream's rate, weighed as its draw is, as the step reads it), the push
// taken halfway and turned back to where the piece opens. The law with a push that turns at w is solved
// exactly: in the frame turning with it the speed u goes as u' = -(g + w x) u + q, so u = e^(-(g + w x) t) (u0 -
// u_inf) + u_inf with u_inf = (g + w x)^-1 q, and the speed and the move in the scene's frame are v = e^(-g t)
// (u0 - u_inf) + R(w t) u_inf and its integral, the second a helix's chord (streamMove's). So a circle a stream
// holds is a point the piece leaves as it found it, and with no turn the piece is the midpoint above.

// The piece's turn, radians a frame about its axis
const turnBy = new Float64Array(3)
const sinCos = new Float64Array(2)

// sin(a) / a and (1 - cos a) / a by their series below a radian (turnOf of step_stream.ts), into sinCos
function turnShares (a: number) {
  if (a >= 1) {
    sinCos[0] = Math.sin(a) / a
    sinCos[1] = (1 - Math.cos(a)) / a
    return
  }
  const sq = a * a
  sinCos[0] = 1 - sq / 6 * (1 - sq / 20 * (1 - sq / 42 * (1 - sq / 72)))
  sinCos[1] = a / 2 * (1 - sq / 12 * (1 - sq / 30 * (1 - sq / 56 * (1 - sq / 90))))
}

// The share of the stream's turn round a hole (fx, fy, fz) away a piece turns a body keeping (vx, vy, vz) at
// (streamShare): its own rate round the swirl's axis as a share of the stream's there, `stream`, held within 0
// and 1, times the share of its speed across the axis that goes round it to the 48th power
function streamShare (fx: number, fy: number, fz: number, vx: number, vy: number, vz: number, stream: number) {
  if (stream === 0) return 0
  const sx = law[SWIRL_X]
  const sy = law[SWIRL_Y]
  const sz = law[SWIRL_Z]
  const up = sx * fx + sy * fy + sz * fz
  const aside = Math.max(fx * fx + fy * fy + fz * fz - up * up, 1e-12)
  const own = (sx * (fy * vz - fz * vy) + sy * (fz * vx - fx * vz) + sz * (fx * vy - fy * vx)) / aside
  const along = sx * vx + sy * vy + sz * vz
  const across = vx * vx + vy * vy + vz * vz - along * along
  if (across <= 0) return 0
  const outward = vx * (fx - sx * up) + vy * (fy - sy * up) + vz * (fz - sz * up)
  let round = Math.max(1 - outward * outward / (aside * across), 0)
  round *= round
  round *= round
  round *= round
  const round16 = round * round
  return Math.min(Math.max(own / stream, 0), 1) * round16 * round16 * round16
}

// The turn a piece opening at (x, y, z) from the main hole keeping (vx, vy, vz) takes, into turnBy (streamTurn):
// the swirl's axis times each hole's share within its reach, weighed as its draw is, over `rate`, the draws' sum
function streamTurn (x: number, y: number, z: number, vx: number, vy: number, vz: number, rate: number) {
  turnBy[0] = 0
  turnBy[1] = 0
  turnBy[2] = 0
  if (!(rate > 0)) return
  let spin = 0
  for (let k = 0; k < 2; k++) {
    const fx = k === 0 ? x : x - law[SECOND_X]
    const fy = k === 0 ? y : y - law[SECOND_Y]
    const fz = k === 0 ? z : z - law[SECOND_Z]
    const distSq = fx * fx + fy * fy + fz * fz
    const reach = law[k === 0 ? REACH : SECOND_REACH]
    if (!(distSq < reach * reach)) continue
    const away = Math.sqrt(Math.max(distSq, 1))
    const circling = law[k === 0 ? K : SECOND_K] * Math.pow(away, -law[N]) / away
    const stream = Math.sign(law[SCALE]) * law[SWIRL] * Math.sqrt(circling)
    spin += law[SCALE] * law[SWIRL] * circling * streamShare(fx, fy, fz, vx, vy, vz, stream)
  }
  turnBy[0] = law[SWIRL_X] * spin / rate
  turnBy[1] = law[SWIRL_Y] * spin / rate
  turnBy[2] = law[SWIRL_Z] * spin / rate
}

// The law over `span` from the body's speed in free, the push b q turning at turnBy from where the piece opens and
// the drag at force's rate held, solved exactly, into stepped: the move, then the speed at its end. With no turn,
// solvedSpace's
const steady = new Float64Array(3)
function solvedTurned (span: number, qx: number, qy: number, qz: number) {
  const g = law[A] + law[B] * force[RATE]
  const gs = g * span
  const keep = Math.exp(-gs)
  const gained = gs < 1e-3 ? span * (1 - gs * (0.5 - gs / 6)) : (1 - keep) / g
  const lag = gs < 1e-3 ? span * span * (0.5 - gs * (1 / 6 - gs / 24)) : (span - gained) / g
  const omega = Math.sqrt(turnBy[0] * turnBy[0] + turnBy[1] * turnBy[1] + turnBy[2] * turnBy[2])
  const v0x = free[UX]
  const v0y = free[UY]
  const v0z = free[UZ]
  if (!(omega > 0)) {
    stepped[0] = v0x * gained + qx * lag
    stepped[1] = v0y * gained + qy * lag
    stepped[2] = v0z * gained + qz * lag
    stepped[3] = v0x * keep + qx * gained
    stepped[4] = v0y * keep + qy * gained
    stepped[5] = v0z * keep + qz * gained
    return
  }
  const nx = turnBy[0] / omega
  const ny = turnBy[1] / omega
  const nz = turnBy[2] / omega
  // Along the turn's axis the push does not turn: the plain law there
  const vAlong = nx * v0x + ny * v0y + nz * v0z
  const qAlong = nx * qx + ny * qy + nz * qz
  const moveAlong = vAlong * gained + qAlong * lag
  const speedAlong = vAlong * keep + qAlong * gained
  // Across it the steady speed in the turning frame, (g + w x)^-1 q: (g q - omega n x q) / (g^2 + omega^2)
  const px = qx - nx * qAlong
  const py = qy - ny * qAlong
  const pz = qz - nz * qAlong
  const inNorm = 1 / (g * g + omega * omega)
  steady[0] = (g * px - omega * (ny * pz - nz * py)) * inNorm
  steady[1] = (g * py - omega * (nz * px - nx * pz)) * inNorm
  steady[2] = (g * pz - omega * (nx * py - ny * px)) * inNorm
  // The steady speed carried round at w: its helix's chord and where it has turned to
  const angle = omega * span
  turnShares(angle)
  const sinc = sinCos[0]
  const cosc = sinCos[1]
  const c = 1 - cosc * angle
  const s = sinc * angle
  for (let k = 0; k < 3; k++) {
    const n = k === 0 ? nx : k === 1 ? ny : nz
    const v0 = k === 0 ? v0x : k === 1 ? v0y : v0z
    const a = steady[k]
    const turned = k === 0 ? ny * steady[2] - nz * steady[1] : k === 1 ? nz * steady[0] - nx * steady[2] : nx * steady[1] - ny * steady[0]
    const across = v0 - n * vAlong - a
    stepped[k] = n * moveAlong + across * gained + span * (a * sinc + turned * cosc)
    stepped[3 + k] = n * speedAlong + across * keep + a * c + turned * s
  }
}

// A piece of `span` of the far camera's time round a pair from (x, y, z), the body's speed in free and the push
// where it stands in force, its clock's pace there `start`: the push's turn where it opens, the law over half the
// piece for the push there, its clock and the push read where that leaves it, and the law over the whole for the
// push halfway turned back by the turn to where it opens. The move into stepped, the speed it ends at into free;
// its own time
// Round a spinning hole off the metric the law runs in s, `sPace` (Sigma / r^2) where the piece opens and the push's
// where it is read halfway; where a spinning pair's metric pulls (`beside`) the speed solved for is w, and the place
// moves at w less b T, space's own velocity there, taken where the piece opens for its first half and halfway for
// the whole (E51)
const ride = new Float64Array(3)
function pairPiece (x: number, y: number, z: number, span: number, start: number, sPace = 1) {
  streamTurn(x, y, z, free[UX], free[UY], free[UZ], force[RATE])
  // (the turn a unit of s: the step's streamTurn times sPace^2, its rate counted in s already)
  if (sPace !== 1) for (let c = 0; c < 3; c++) turnBy[c] *= sPace * sPace
  const b = law[B]
  const half = 0.5 * span * start / sPace
  if (beside) {
    for (let c = 0; c < 3; c++) whirlKept[c] = free[UX + c]
    const time = whirlTime(x, y, z)
    for (let c = 0; c < 3; c++) ride[c] = whirlField[PAIR_FIELD_CARRY + c] * time
  }
  solvedTurned(half, b * force[0], b * force[1], b * force[2])
  const hx = x + stepped[0] - (beside ? ride[0] * half : 0)
  const hy = y + stepped[1] - (beside ? ride[1] * half : 0)
  const hz = z + stepped[2] - (beside ? ride[2] * half : 0)
  const mine = span * paceSpace(hx, hy, hz, stepped[3], stepped[4], stepped[5])
  if (beside) {
    for (let c = 0; c < 3; c++) whirlKept[c] = stepped[3 + c]
    const time = whirlTime(hx, hy, hz)
    for (let c = 0; c < 3; c++) ride[c] = whirlField[PAIR_FIELD_CARRY + c] * time
  }
  pushSpace(hx, hy, hz, stepped[3], stepped[4], stepped[5])
  const lived = mine / force[SPACE]
  // The push halfway, turned back by the turn over half the piece
  const omega = Math.sqrt(turnBy[0] * turnBy[0] + turnBy[1] * turnBy[1] + turnBy[2] * turnBy[2])
  let qx = force[0]
  let qy = force[1]
  let qz = force[2]
  if (omega > 0) {
    const nx = turnBy[0] / omega
    const ny = turnBy[1] / omega
    const nz = turnBy[2] / omega
    const back = -omega * half
    const cb = Math.cos(back)
    const sb = Math.sin(back)
    const along = (nx * qx + ny * qy + nz * qz) * (1 - cb)
    const rx = qx * cb + (ny * qz - nz * qy) * sb + nx * along
    const ry = qy * cb + (nz * qx - nx * qz) * sb + ny * along
    const rz = qz * cb + (nx * qy - ny * qx) * sb + nz * along
    qx = rx
    qy = ry
    qz = rz
  }
  solvedTurned(lived, b * qx, b * qy, b * qz)
  if (beside) {
    stepped[0] -= ride[0] * lived
    stepped[1] -= ride[1] * lived
    stepped[2] -= ride[2] * lived
  }
  free[UX] = stepped[3]
  free[UY] = stepped[4]
  free[UZ] = stepped[5]
  return lived
}

/**
 * Carries the body in `free` on by the law in three dimensions until the far camera's time since its birth is
 * `until` frames, for `work` of the law's evaluations at most: RAN, ENDED where a horizon takes it or it leaves
 * the field (free[T] the time it did, to a piece), PAUSED where the work ran out, or CIRCLED once it has taken
 * `pieceEnd` pieces (SPACE_PIECES_MOST, as standSpace sets it).
 */
function carrySpace (until: number, work = Infinity) {
  const damped = law[INERTIA] <= 0
  const before = spent
  while (free[T] < until) {
    if (piecesTaken >= pieceEnd) return CIRCLED
    if (spent - before >= work) return PAUSED
    piecesTaken++
    spent += SPACE_PIECE_WORK
    const x = free[PX]
    const y = free[PY]
    const z = free[PZ]
    // (round a spinning pair's metric the speed kept is w within both reaches and outside both floors, as a piece
    // opens: E51; inside a spinning hole's floor Kerr's w, crossed from the metric's and back by floorSpeed: E66)
    if (law[WHIRLED] > 0) {
      const ix = x - law[SECOND_X]
      const iy = y - law[SECOND_Y]
      const iz = z - law[SECOND_Z]
      const floor = floorOf(x, y, z)
      const both = floor < 0 && x * x + y * y + z * z < law[REACH] * law[REACH] && ix * ix + iy * iy + iz * iz < law[SECOND_REACH] * law[SECOND_REACH]
      if (both !== beside) {
        if (beside) {
          const time = besideAt(x, y, z, false)
          if (floor >= 0) floorSpeed(x, y, z, floor, true, time)
        } else {
          if (floorHole >= 0) floorSpeed(x, y, z, floorHole, false, 0)
          besideAt(x, y, z, true)
        }
      }
      floorHole = floor
      if (beside) spent += WHIRLED_PIECE_WORK - SPACE_PIECE_WORK
    }
    if (damped) pacedSpace(x, y, z)
    else pushSpace(x, y, z, free[UX], free[UY], free[UZ])
    const ux = free[UX]
    const uy = free[UY]
    const uz = free[UZ]
    // (round a pair, the nearer hole's distance bounds the piece, as the nearest bounds the step's)
    const sx = x - law[SECOND_X]
    const sy = y - law[SECOND_Y]
    const sz = z - law[SECOND_Z]
    const away = Math.sqrt(Math.max(law[PAIRED] > 0 ? Math.min(x * x + y * y + z * z, sx * sx + sy * sy + sz * sz) : x * x + y * y + z * z, 1))
    // The fastest it goes over the piece (carry), and the hole's turn of its place besides
    const speed = Math.sqrt(ux * ux + uy * uy + uz * uz)
    const pushed = Math.sqrt(force[0] * force[0] + force[1] * force[1] + force[2] * force[2])
    const draw = law[A] + law[B] * force[RATE]
    const freely = Math.sqrt(pushed * away)
    const own = damped ? speed : Math.max(speed, draw > 0 ? Math.min(freely, law[B] * pushed / draw) : freely)
    // (and round a spinning pair's metric space's own velocity there, which the piece rides: E51)
    let rides = 0
    if (beside) {
      for (let c = 0; c < 3; c++) whirlKept[c] = free[UX + c]
      const time = whirlTime(x, y, z)
      rides = time * Math.hypot(whirlField[PAIR_FIELD_CARRY], whirlField[PAIR_FIELD_CARRY + 1], whirlField[PAIR_FIELD_CARRY + 2])
    }
    const fast = Math.max(own, Math.abs(force[TURN]) * away, Math.abs(force[TURN_SECOND]) * away) + rides
    let bound = fast > 0 ? away / fast : Infinity
    const back = Math.sqrt(pushed / away)
    if (back > 0 && !damped) bound = Math.min(bound, Math.max(back, draw) / (back * back))
    // Round a pair, along each hole's radius ROOM_FINE of its room while Far Clock slows the clock, as in the
    // hole's meridian plane: bounded by the distance alone the last of a fall into the heavier hole of Size 2 was
    // taken whole, four steps late in a cycle of 191 (12.12.2026)
    if (law[PAIRED] > 0) {
      for (let k = 0; k < 2; k++) {
        const fx = k === 0 ? x : sx
        const fy = k === 0 ? y : sy
        const fz = k === 0 ? z : sz
        const reach = Math.sqrt(Math.max(fx * fx + fy * fy + fz * fz, 1))
        const radial = Math.abs(fx * ux + fy * uy + fz * uz) / reach
        const room = fieldRoom(reach, law[k === 0 ? CAPTURE : SECOND_CAPTURE], law[k === 0 ? HORIZON : SECOND_HORIZON], law[k === 0 ? SPUN : SECOND_SPUN], law[CLOCK])
        if (radial > 0) bound = Math.min(bound, ROOM_FINE / FINE * room / radial)
      }
    }
    const sPace = force[SPACE]
    const start = paceSpace(x, y, z, ux, uy, uz)
    const left = until - free[T]
    const span = bound < Infinity && start > 0 ? Math.min(left, fineness * FINE * bound * sPace / start) : left
    if (!(span < Infinity)) return RAN
    let lived = 0
    if (law[PAIRED] > 0 && !damped) lived = pairPiece(x, y, z, span, start, sPace)
    else if (damped) {
      const half = 0.5 * span * start / sPace
      const hx = x + ux * half
      const hy = y + uy * half
      const hz = z + uz * half
      const mine = span * paceSpace(hx, hy, hz, ux, uy, uz)
      pacedSpace(hx, hy, hz)
      lived = mine / force[SPACE]
      stepped[0] = free[UX] * lived
      stepped[1] = free[UY] * lived
      stepped[2] = free[UZ] * lived
    } else {
      solvedSpace(0.5 * span * start / sPace)
      const hx = x + stepped[0]
      const hy = y + stepped[1]
      const hz = z + stepped[2]
      const mine = span * paceSpace(hx, hy, hz, stepped[3], stepped[4], stepped[5])
      changed[0] = force[0]
      changed[1] = force[1]
      changed[2] = force[2]
      pushSpace(hx, hy, hz, stepped[3], stepped[4], stepped[5])
      lived = mine / force[SPACE]
      const halfway = 0.5 * lived
      changed[0] = (force[0] - changed[0]) / halfway
      changed[1] = (force[1] - changed[1]) / halfway
      changed[2] = (force[2] - changed[2]) / halfway
      solvedSpace(lived, true)
      free[UX] = stepped[3]
      free[UY] = stepped[4]
      free[UZ] = stepped[5]
    }
    let met = metSpace(x, y, z, stepped[0], stepped[1], stepped[2])
    if (law[PAIRED] > 0) {
      const metSecond = metSpace(sx, sy, sz, stepped[0], stepped[1], stepped[2], law[SECOND_CAPTURE])
      if (metSecond >= 0 && (met < 0 || metSecond < met)) met = metSecond
    }
    if (met >= 0) {
      free[T] += met * span
      return ENDED
    }
    free[PX] = x + stepped[0]
    free[PY] = y + stepped[1]
    free[PZ] = z + stepped[2]
    const out = leftSpace(x, y, z, damped)
    if (out >= 0) {
      free[T] += out * span
      return ENDED
    }
    // The hole turns the place and the speed kept about its axis, by the turn halfway
    const angle = force[TURN] * lived
    if (angle !== 0) {
      turnFree(PX, angle)
      if (!damped) turnFree(UX, angle)
    }
    // (round a pair, the second hole's about its own: E51)
    const second = force[TURN_SECOND] * lived
    if (second !== 0) {
      turnFree(PX, second, true)
      if (!damped) turnFree(UX, second, true)
    }
    free[T] += span
  }
  return RAN
}

// How far along the move from (x, y, z) to where the body stands it has left the field, or -1 (leaving in three
// dimensions): past the camera's plane, past the far end going away, or past the column's farthest place going
// away (stepSpace, leftAside), going at the speed it keeps at the move's end; what keeps none (`damped`) goes
// away from nothing
function leftSpace (x: number, y: number, z: number, damped: boolean) {
  const mx = free[PX] - x
  const my = free[PY] - y
  const mz = free[PZ] - z
  const deep = law[HOLE_Z] + free[PZ]
  if (deep <= 0) return mz < 0 ? Math.min(Math.max((law[HOLE_Z] + z) / -mz, 0), 1) : 1
  if (damped) return -1
  if (deep > law[FAR] && free[UZ] > 0) return mz > 0 ? Math.min(Math.max((law[FAR] - law[HOLE_Z] - z) / mz, 0), 1) : 1
  const outward = free[PX] * free[UX] + free[PY] * free[UY] + free[PZ] * free[UZ]
  if (free[PX] * free[PX] + free[PY] * free[PY] + free[PZ] * free[PZ] > law[EDGE_SQ] && outward > 0) {
    // Where the move crosses the sphere: a t^2 + b t + c = 0 from inside
    const a = mx * mx + my * my + mz * mz
    const b = 2 * (x * mx + y * my + z * mz)
    const c = x * x + y * y + z * z - law[EDGE_SQ]
    if (c >= 0 || !(a > 0)) return 0
    return Math.min(Math.max((-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a), 0), 1)
  }
  return -1
}

// Stands the body at the far end at (x, y) of the scene, at rest, newly born, in three dimensions
function standSpace (x: number, y: number) {
  free[PX] = x - law[HOLE_X]
  free[PY] = y - law[HOLE_Y]
  free[PZ] = law[FAR] - law[HOLE_Z]
  free[UX] = 0
  free[UY] = 0
  free[UZ] = 0
  free[T] = 0
  piecesTaken = 0
  pieceEnd = SPACE_PIECES_MOST
  beside = false
  floorHole = -1
}

/**
 * Readies the passes of the stream's state for `step`, the frame's numbers, with a birth disc of `disc` scene
 * units and Speed Variance `variance` (streamKind gave STREAM_REDRAWN): lays the far end's births in three
 * dimensions for `work` of the law's evaluations (layStream), all of them where none is given. Whether all are
 * laid.
 */
export function prepareStream (step: StepSettings, disc: number, variance: number, work = Infinity) {
  laid++
  setLaw(law, step, disc, variance)
  if (law[PAIRED] > 0) layPair()
  nodesLaid = 0
  nodeOpen = false
  turning = false
  spaceRings = 0
  settledNodes = 0
  return layStream(work)
}

/**
 * Lays the far end's births in three dimensions for `work` of the law's evaluations at most, from where the last
 * call stopped, a birth part carried too: each one's cycle in steps, or the ring it settles on. Whether all are,
 * and with them a pass's steps (streamSpan) and the share of its draws it keeps (streamKept); or the rings the
 * newborn go up on (streamRinged, streamSpan 0); or that a birth's cycle did not end on a ring found (streamSpan 0).
 * A birth's turns are read a turn at a time, so a call may spend a turn's work over `work`.
 */
export function layStream (work = Infinity) {
  const before = spent
  while (nodesLaid < SWIRL_NODES && law[UNENDING] === 0) {
    if (!nodeOpen) {
      // Evenly over the birth disc by area: node j the square root of its share out, a golden angle on
      const r = law[DISC] * Math.sqrt((nodesLaid + 0.5) / SWIRL_NODES)
      standSpace(Math.cos(nodesLaid * GOLDEN_ANGLE) * r, Math.sin(nodesLaid * GOLDEN_ANGLE) * r)
      nodeOpen = true
      turning = false
    }
    let how: number
    if (!turning) {
      // Carried as a cycle that ends, SETTLE_CHECK pieces, then read a turn at a time
      pieceEnd = SETTLE_CHECK
      how = carrySpace(Infinity, work - (spent - before))
      pieceEnd = SPACE_PIECES_MOST
      if (how === PAUSED) return false
      if (how === CIRCLED) {
        turning = true
        closedBefore = Infinity
        continue
      }
    } else {
      if (spent - before >= work) return false
      how = turnSpace()
      if (how === RAN) continue
    }
    nodeOpen = false
    if (how === ENDED) {
      nodeCycle[nodesLaid] = Math.floor(free[T] / SETTLE_SCALE) + 1
      nodeRing[nodesLaid] = -1
    } else if (how === SETTLED) {
      nodeCycle[nodesLaid] = Infinity
      nodeRing[nodesLaid] = turnRing
      settledNodes++
    } else {
      law[UNENDING] = 1
      break
    }
    nodesLaid++
  }
  law[LONGEST] = 0
  law[KEPT] = 0
  if (law[UNENDING] > 0) return true
  // Where any birth settles on a ring every newborn goes up on one: the rest are made anew until one does
  law[RINGS] = settledNodes > 0 ? 1 : 0
  if (law[RINGS] > 0) return true
  let longest = 1
  let sum = 0
  for (let j = 0; j < SWIRL_NODES; j++) {
    longest = Math.max(longest, nodeCycle[j])
    sum += nodeCycle[j]
  }
  law[LONGEST] = Math.ceil(MARGIN * longest)
  // A birth of cycle c is kept where the steps it has fallen by the pass's end, drawn evenly up to the span,
  // are fewer than c
  law[KEPT] = Math.min(sum / SWIRL_NODES / law[LONGEST], 1)
  return true
}

/** The far end's births still to lay (prepareStream, layStream). */
export const streamToLay = () => law[UNENDING] > 0 ? 0 : SWIRL_NODES - nodesLaid
/**
 * The steps of a pass of the stream's state, once the far end's births are laid (layStream); 0 where one's cycle
 * did not end, on a ring or not.
 */
export const streamSpan = () => law[UNENDING] > 0 || law[RINGS] > 0 ? 0 : law[LONGEST]
/** Whether the newborn go up on the rings the far end's births settle on (layStream laid them all; placeStream). */
export const streamRinged = () => law[UNENDING] === 0 && law[RINGS] > 0 && nodesLaid >= SWIRL_NODES
/** The far end's births laid that settle on a ring, and the rings they settle on (layStream). */
export const streamSettled = () => settledNodes
export const streamRings = () => spaceRings
/** The share of its draws a pass keeps (layStream). */
export const streamKept = () => law[KEPT]

/**
 * The passes that leave none of `count` newborn undrawn (layStream first): each keeps the share streamKept of
 * what it draws, so after k of them a newborn is still undrawn with chance (1 - kept)^k, and the chance that any
 * of the field is falls below REDRAW_LEFT.
 */
export function streamPasses (count: number) {
  const kept = law[KEPT]
  if (!(kept > 0) || !(count > 0)) return 0
  if (kept >= 1) return 1
  return Math.max(Math.ceil(Math.log(count / REDRAW_LEFT) / -Math.log(1 - kept)), 1)
}

/**
 * Carries a body born at the far end at (x, y), at rest, by the law in three dimensions (prepareStream first)
 * for `until` frames of the far camera's time, or until it ends, and writes its place and speed into `out` (x,
 * y, z, then from 4 on its speed) and the time since its birth into out[7]: whether it ended, at that time. For
 * the laws, which hold a body so carried against the step's model, at pieces `fine` times finer.
 */
export function streamCarry (x: number, y: number, until: number, out: Float64Array, fine = 1) {
  standSpace(x, y)
  fineness = 1 / fine
  const how = carrySpace(until)
  fineness = 1
  // (its own speed, where a spinning pair's metric left it counting w: E51)
  if (beside) besideAt(free[PX], free[PY], free[PZ], false)
  out[0] = law[HOLE_X] + free[PX]
  out[1] = law[HOLE_Y] + free[PY]
  out[2] = law[HOLE_Z] + free[PZ]
  out[3] = 0
  out[4] = free[UX]
  out[5] = free[UY]
  out[6] = free[UZ]
  out[7] = free[T]
  return how === ENDED
}

// ---- Rings in three dimensions (E22) ----
//
// Where a ring holds matter round a spin whose axis is not the swirl's (Frame Drag 3 at Far Clock 0 round a spin of
// 0.9 at the default tilt), or round a pair whose main hole spins (Size 0.5, Spin 0.5 at Relativity 0: a ring 3.4 to
// 3.7 r_s from it), a far-end birth's cycle does not end, and the stream's state is no renewal's: every body made
// anew at the far end until one settles, an endless past leaves each on a ring the far end's births settle on, by
// the share of the disc each takes, at a phase drawn evenly, as the swirl's plane has it ("The stream's state",
// above). In three dimensions a ring is a closed orbit the stream holds. The pull, the stream's drag round the
// swirl's axis and the hole's turn about the spin's are a field that does not change in time, and the drag draws a
// body's speed toward the stream's at a rate of its own in every way it can go off its orbit, along it alone
// excepted: an orbit that precessed would keep a way it could go off unmoved, which only an axis the pull, the stream
// and the spin all turn about gives (the swirl's plane, where the ring is a circle), so what the drag holds comes
// back to itself a turn on, tilted and warped by the spin's turn, not precessing.
//
// So a far-end birth carried SETTLE_CHECK pieces and still going is read a turn at a time (turnSpace): a turn about
// the way its angular momentum points as the turn opens, from the half-plane through its place, ended where it
// sweeps a whole turn, the piece that crosses carried again to that half-plane by halving its span (TURN_SECANTS).
// Where a turn comes back to its opening place and speed within RING_CLOSED, and two turns' coming back says the
// orbit lies as near (their ratio rho: what is left of a coming back that shrinks by rho a turn, d rho / (1 - rho)),
// it has settled: on a ring already found, where its place and speed lie on that ring's turn (RING_SAME), or on a
// new one, whose turn's pieces are kept (each piece's opening state and its time from the turn's opening, and the
// turn's period). A birth whose cycle ends meanwhile ends; one that settles on no ring within SPACE_PIECES_MOST,
// or past RINGS_MOST rings, leaves the past the one without Orbital Force (law[UNENDING]), as before E22.
//
// A newborn goes up on a ring drawn among the far end's births that settle, evenly (they lie evenly over the disc
// by area), at a phase drawn evenly over its period: the kept piece that opens before it, carried on to it by one
// piece of the law (ringAt). The card then carries the field through the past the scene gives it, the falls, which
// on its own rings changes no state but by the step's own pieces.
//
// A stand-in, taken on 13.12.2026 under the operator's standing word (09.12.2026): each newborn is made anew at the
// far end, as the passes have it, and its own fall from where the scene made it (bornSpeed) is not carried. It
// leaves out the first births whose own fall settles on a ring: an endless past keeps each on its own ring, which
// may be another than the far end's births reach, or the same at another share, where the swirl's plane keeps them
// (placeSwirl). It stops holding wherever the scene makes the first births off the far end's plane and some of
// their falls settle; where every birth's cycle ends it is exact, the first births forgotten. Nature's law would
// carry each newborn's own fall until it ends or comes back to itself: SETTLE_CHECK to SPACE_PIECES_MOST pieces of
// some 1 microsecond, 2 ms to 0.26 s a newborn, a minute to two hours on the main thread for 24 000.

// The rings found: how many, each one's pieces and period, and their pieces' states (RING_FLOATS each,
// TURN_PIECES_MOST a ring), made the first time a ring is found
let spaceRings = 0
const ringTurn = new Int32Array(RINGS_MOST)
const ringPeriod = new Float64Array(RINGS_MOST)
let ringStates: Float64Array | null = null
// The far end's births that settle on a ring, the ring the last turn settled on, and how near the last turn of
// the birth being read came back to itself (Infinity before its first)
let settledNodes = 0
let turnRing = 0
let closedBefore = Infinity
// The body as a turn opens, as the piece that crosses its end opens, and the turn's own axes: the way its angular
// momentum points, the way to its place and the third
const turnStart = new Float64Array(RING_FLOATS)
const turnBefore = new Float64Array(RING_FLOATS)
const turnAxes = new Float64Array(9)

// Keeps the body in free, with the kind of speed it keeps and its floor, into `into` from `at` on
function keepState (into: Float64Array, at: number) {
  for (let c = 0; c < 7; c++) into[at + c] = free[c]
  into[at + 7] = beside ? 1 : 0
  into[at + 8] = floorHole
}

// Stands the body as kept from `at` on of `from`
function takeState (from: Float64Array, at: number) {
  for (let c = 0; c < 7; c++) free[c] = from[at + c]
  beside = from[at + 7] > 0
  floorHole = from[at + 8]
}

// One piece of the law, to `until` at most (carrySpace)
function onePiece (until: number) {
  const end = pieceEnd
  pieceEnd = piecesTaken + 1
  const how = carrySpace(until)
  pieceEnd = end
  return how
}

// The body's angle round the turn's axis from the half-plane the turn opened in (turnAxes)
function turnAngle () {
  const x = free[PX]
  const y = free[PY]
  const z = free[PZ]
  return Math.atan2(x * turnAxes[6] + y * turnAxes[7] + z * turnAxes[8], x * turnAxes[3] + y * turnAxes[4] + z * turnAxes[5])
}

// An angle's change brought within half a turn
function within (angle: number) {
  if (angle > Math.PI) return angle - 2 * Math.PI
  if (angle <= -Math.PI) return angle + 2 * Math.PI
  return angle
}

/**
 * Carries the body in free a turn on and reads whether it came back to itself: RAN where it has not yet (or swept
 * no whole turn within TURN_PIECES_MOST pieces), ENDED where a horizon took it or it left, SETTLED on a ring
 * (turnRing), or CIRCLED where it has taken SPACE_PIECES_MOST pieces or settled past RINGS_MOST rings.
 */
function turnSpace () {
  const x = free[PX]
  const y = free[PY]
  const z = free[PZ]
  const nx = y * free[UZ] - z * free[UY]
  const ny = z * free[UX] - x * free[UZ]
  const nz = x * free[UY] - y * free[UX]
  const size = Math.sqrt(nx * nx + ny * ny + nz * nz)
  const away = Math.sqrt(x * x + y * y + z * z)
  if (!(size > 0) || !(away > 0)) {
    // (no way round yet: carried on as a cycle)
    pieceEnd = Math.min(piecesTaken + SETTLE_CHECK, SPACE_PIECES_MOST)
    const how = carrySpace(Infinity)
    pieceEnd = SPACE_PIECES_MOST
    closedBefore = Infinity
    return how === ENDED ? ENDED : piecesTaken >= SPACE_PIECES_MOST ? CIRCLED : RAN
  }
  turnAxes[0] = nx / size
  turnAxes[1] = ny / size
  turnAxes[2] = nz / size
  turnAxes[3] = x / away
  turnAxes[4] = y / away
  turnAxes[5] = z / away
  turnAxes[6] = turnAxes[1] * turnAxes[5] - turnAxes[2] * turnAxes[4]
  turnAxes[7] = turnAxes[2] * turnAxes[3] - turnAxes[0] * turnAxes[5]
  turnAxes[8] = turnAxes[0] * turnAxes[4] - turnAxes[1] * turnAxes[3]
  const states = ringStates ?? (ringStates = new Float64Array(RINGS_MOST * TURN_PIECES_MOST * RING_FLOATS))
  // (its pieces kept where a new ring would go, whether it is one or not)
  const slot = spaceRings < RINGS_MOST ? spaceRings * TURN_PIECES_MOST * RING_FLOATS : -1
  keepState(turnStart, 0)
  const opened = free[T]
  const whole = 2 * Math.PI
  let swept = 0
  let angle = 0
  let pieces = 0
  for (;;) {
    if (piecesTaken >= SPACE_PIECES_MOST) return CIRCLED
    if (pieces >= TURN_PIECES_MOST) {
      closedBefore = Infinity
      return RAN
    }
    if (slot >= 0) {
      keepState(states, slot + pieces * RING_FLOATS)
      states[slot + pieces * RING_FLOATS + T] = free[T] - opened
    }
    keepState(turnBefore, 0)
    pieces++
    if (onePiece(Infinity) === ENDED) return ENDED
    const now = turnAngle()
    const sweptBefore = swept
    const angleBefore = angle
    swept += within(now - angle)
    angle = now
    if (swept < -Math.PI) {
      closedBefore = Infinity
      return RAN
    }
    if (swept < whole) continue
    // Where in the piece the turn ends: its span cut where the sweep is a whole turn, from where the piece opened
    let low = turnBefore[T]
    let high = free[T]
    let sweptLow = sweptBefore
    let sweptHigh = swept
    for (let k = 0; k < TURN_SECANTS; k++) {
      const at = low + (high - low) * (whole - sweptLow) / (sweptHigh - sweptLow)
      takeState(turnBefore, 0)
      if (onePiece(at) === ENDED) return ENDED
      const there = sweptBefore + within(turnAngle() - angleBefore)
      if (there < whole) {
        low = at
        sweptLow = there
      } else {
        high = at
        sweptHigh = there
      }
    }
    break
  }
  // How near it came back: its place and the speed it keeps, each against its size as the turn opened
  let place = 0
  let speed = 0
  let speedSq = 0
  for (let c = 0; c < 3; c++) {
    place += (free[PX + c] - turnStart[PX + c]) ** 2
    speed += (free[UX + c] - turnStart[UX + c]) ** 2
    speedSq += turnStart[UX + c] ** 2
  }
  const closed = (beside ? 1 : 0) !== turnStart[7] ? Infinity : Math.max(Math.sqrt(place) / away, speedSq > 0 ? Math.sqrt(speed / speedSq) : Infinity)
  const rho = closed / closedBefore
  const first = !(closedBefore < Infinity)
  closedBefore = closed
  if (first || !(closed < RING_CLOSED) || (rho < 1 && closed * rho / (1 - rho) >= RING_CLOSED)) return RAN
  for (let k = 0; k < spaceRings; k++) {
    if (onRingSpace(k)) {
      turnRing = k
      return SETTLED
    }
  }
  if (slot < 0) return CIRCLED
  ringTurn[spaceRings] = pieces
  ringPeriod[spaceRings] = free[T] - opened
  turnRing = spaceRings
  spaceRings++
  return SETTLED
}

// Whether the turn read (turnStart) lies on ring `k`: its place within RING_SAME of its distance of a chord of the
// ring's turn, and its speed of the speed there, the turn closed by its last piece back to its first
function onRingSpace (k: number) {
  const states = ringStates
  if (states === null) return false
  const base = k * TURN_PIECES_MOST * RING_FLOATS
  const pieces = ringTurn[k]
  const away = Math.sqrt(turnStart[PX] ** 2 + turnStart[PY] ** 2 + turnStart[PZ] ** 2)
  const near = RING_SAME * away
  for (let j = 0; j < pieces; j++) {
    const a = base + j * RING_FLOATS
    const b = base + ((j + 1) % pieces) * RING_FLOATS
    let along = 0
    let lengthSq = 0
    for (let c = 0; c < 3; c++) {
      const chord = states[b + PX + c] - states[a + PX + c]
      along += (turnStart[PX + c] - states[a + PX + c]) * chord
      lengthSq += chord * chord
    }
    const share = lengthSq > 0 ? Math.min(Math.max(along / lengthSq, 0), 1) : 0
    let place = 0
    let speed = 0
    let speedSq = 0
    for (let c = 0; c < 3; c++) {
      place += (turnStart[PX + c] - (states[a + PX + c] + share * (states[b + PX + c] - states[a + PX + c]))) ** 2
      const there = states[a + UX + c] + share * (states[b + UX + c] - states[a + UX + c])
      speed += (turnStart[UX + c] - there) ** 2
      speedSq += there * there
    }
    if (place < near * near && speed < RING_SAME * RING_SAME * speedSq && states[a + 7] === turnStart[7]) return true
  }
  return false
}

// Stands the body on ring `k` at `share` of its period from where its turn opened: the kept piece that opens
// before it, carried on to it
function ringAt (k: number, share: number) {
  const states = ringStates
  if (states === null) return
  const base = k * TURN_PIECES_MOST * RING_FLOATS
  const at = share * ringPeriod[k]
  let low = 0
  let high = ringTurn[k] - 1
  while (low < high) {
    const middle = (low + high + 1) >> 1
    if (states[base + middle * RING_FLOATS + T] <= at) low = middle
    else high = middle - 1
  }
  takeState(states, base + low * RING_FLOATS)
  piecesTaken = 0
  onePiece(at)
}

/**
 * Places newborn `i` on a ring the far end's births settle on (layStream laid them all and streamRinged holds) and
 * writes its record into `out` and `bits` (a view of the same floats) from `at` on: place and speed share, kept
 * speed and alpha, phase, claim and colour, the look of a birth at the far end. `seed` is the scene's.
 */
export function placeStream (i: number, palette: PaletteSampler, seed: number, out: Float32Array, bits: Uint32Array, at: number) {
  word[0] = streamWordBy(STREAMS.chance, i + 1, seed | 0)
  bornLook(out, bits, at, palette, law[VARIANCE], law[TAIL], law[GLOW], chance)
  // A birth drawn evenly among those that settle, and its ring
  let pick = Math.min(Math.floor(chance() * settledNodes), settledNodes - 1)
  let ring = 0
  for (let j = 0; j < SWIRL_NODES; j++) {
    if (nodeRing[j] < 0) continue
    ring = nodeRing[j]
    if (pick-- <= 0) break
  }
  ringAt(ring, chance())
  // (its own speed, where it counted w beside space's own or Kerr's inside a floor)
  if (beside) besideAt(free[PX], free[PY], free[PZ], false)
  else if (floorHole >= 0) floorSpeed(free[PX], free[PY], free[PZ], floorHole, false, 0)
  const kept = law[INERTIA] > 0 ? 1 : 0
  out[at] = law[HOLE_X] + free[PX]
  out[at + 1] = law[HOLE_Y] + free[PY]
  out[at + 2] = law[HOLE_Z] + free[PZ]
  out[at + 4] = free[UX] * kept
  out[at + 5] = free[UY] * kept
  out[at + 6] = free[UZ] * kept
}
