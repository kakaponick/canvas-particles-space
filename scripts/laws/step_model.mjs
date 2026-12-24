// A model of the field's step in Node, for the flight's matter round one hole or two: stepSpace
// (src/lib/step_space.ts) and the birth at the far end (rebirth, src/lib/step_birth.ts) written out again in
// doubles, for a law that holds what the step makes of a field over many steps against what the main thread
// makes of it at once (birth.mjs: the newborn's past carried by their fall, newborn_fall.ts).
//
// Here: the pull falling by Pull Falloff out to Gravity Reach (pullAt), relativity's term (wellPull), Far
// Clock's pace where a piece starts and at its middle (ownClock, and the speed's alone beyond the reach), the far
// time taken in s along the tortoise radius by the pace's slope (ownSpan, E35),
// Inertia and the flight, the pieces and their leapfrog, the horizon that takes what a move carries within
// its sphere (horizonMet), and what leaves past the camera, past the far end going away or out of the
// column's side going away, made anew at the far end with the step's tries outside the sphere of the horizon
// that took it and a look of its own. A second hole pulls, slows clocks and takes as the main one does, from
// its own place, its shadow its mass and its reach the main one's in the ratio of their shadows (E13b); where
// both pull at Pull Falloff 2, Relativity 1 and Gravity 1 a body moves on their metric's geodesic, the pair
// moving through the frame as the step's pairAt moves it (E17), and where a hole spins, at Frame Drag 1 and Drag
// Falloff 0, on the metric with each hole's own field Kerr's (E18), its speed kept beside space's own and each
// piece riding space's velocity where it opens (pairWhirled and step_space_whirl.ts, E33); off that metric, or
// within one hole's reach, each spinning hole moves the flight's matter by the step's spinning branch with its own
// constants, pull, turn and clock, s counted at their Sigma / r^2 together and a still hole's pull in s beside them
// (E51: round a pair of 18 px whose main hole spins 0.47 at Relativity 0, and both at 0.5 and 0.5 with Far Clock 1, three
// particles ten frames as the card's step stepped them within 1.6e-4 of a place some 20 from a hole and 7e-6 of a speed,
// 12.12.2026).
// Not here, and refused: a spin round a pair for matter in orbit or on the sheet; matter in a shape or from a torn
// star, which a field of the flight alone never holds; and the light a particle leaves, which moves nothing. Orbital Force is
// here (E21): a medium moving with the flight and turning about the swirl's axis, which draws the flight's
// matter toward its speed (kickOver), beside the pair's pull as pairClosed takes it, each piece split about the
// stream's turn as the step splits it (streamKick, streamMove, streamTurn and streamShare of step_stream.ts,
// E23), so a circle the stream holds stays and under a strong draw a cycle ends where the stream's own law ends
// it, at its own pieces as at four times; `turn: false` steps it without the turn, the leapfrog alone, which a
// law holds the turn against. At Orbital Force 0, 40, 100, -300 and -1 000 and Inertia 1, 0.5 and
// 0 the model stepped three particles ten frames as the card's step did (`node scripts/lab.mjs step --records`)
// within 2.7e-6 of a speed and the printout's seven digits of a place (11.12.2026).
// A particle a law leaves behind is traced at `fine` 1, 4 and 16: a number that moves with the pieces is theirs,
// one that holds at every fineness the law's, and the twin's geodesic followed by RK4 from the same state says
// whether the twin keeps it (E18 found a clock's wrong root inside a spin's ergosphere so). But `fine` cuts the
// piece and raises FIELD_STEPS alike, so a body rushed past its bound is thrown the same at every fineness:
// run's `rushes` names it (a fall into a spin of 0.998 read 169 and 210 off at fine 4 and 16 so, its geodesic
// 1e-12).
//
// Expansion is here (E13g): the flight's matter carried from the field's middle and its own speed dragged as
// 1 / a (hubbleDrag), leaving and made anew as the step's expand has it. Its numbers are doubles, and a body on
// a balance the shrinking makes it leave stays on it while its own speed is exactly 0 (shrinking, no pull, born
// at rest beside the flight), where the card's rounding of the drag's boosts sends it on: read such a scene by
// its field, not by its first particles leaving.
//
// Matter in orbit round one hole (Orbit Birth, E13c) is here: born in its band by orbitBirth (step_birth.ts) at
// the speed of the circle through its place (circularSpeed of step_laws.ts), it keeps all its speed, feels
// the pull at any distance, loses its speed round the hole to Orbit Drag by the radians it turns, and is made
// anew past Jet Length and past the camera or the far end, as stepSpace has it. Not here, and refused with
// it: a second hole, the gas (Collisions, Pressure) and the jets' field.
//
// Matter on the sheet round one hole (Particles on Sheet, E13d) is here too: its place and speed in the main
// hole's equator in the hole's radii, born in its band by sheetBorn, stepped by sheetFall's pieces (SHEET_STEPS
// and SHEET_PIECE of step_sheet.ts, which `fine` does not cut), taken at the well's bottom, losing its speed
// round the hole to Orbit Drag by the frames' radians and made anew past SHEET_ESCAPE Disc Reaches. Not here,
// and refused with it: a second hole.
//
// Round a spinning hole (E13e): matter in orbit by stepSpace's spinning branch (stepOrbitKerr) and matter on the
// sheet by sheetFall's (stepSheetKerr), each from the step's laws' twins in kerr_orbit.ts (kerrHeld, kerrPull,
// kerrTurn, kerrClock), with its piece's constants held from where it opens to where it closes, and born at the
// speed the step's orbitSpeed gives. In space a piece's turn about the axis is its rate where the piece's clock is
// read times its s there, for each frame of the far camera's, and the turn's speed bounds the piece by the
// distance, the body's own motion by the room along the radius and by the geometric mean of room and distance any
// way (stepSpace); on the sheet the turn is the half its start gave and the half its end gives, and a
// piece is bounded by its room whole (sheetFall). The flight's matter round one spinning hole (E22) by the same
// branch in
// stepFlight, beside Inertia, the flight and the stream, whose rate, push and turn s counts as the step's sPace
// does; at Orbital Force 40 and -300, Inertia 1 and 0.5, Swirl Speed 1.3, Relativity 0.5 and 1, Far Clock 1, Frame
// Drag 2, Drag Falloff 1 and a spin tilted off the swirl's axis, three particles ten frames as the card's step
// stepped them (`node scripts/lab.mjs step --records`) within 7e-5 of a place and 2.3e-6 of a speed (11.12.2026).
// Round a pair where a hole spins the flight's matter is here at any knobs (above).
// A past run in passes is here too (run's redrawSpan; redrawStands, redrawStand and redrawWaits of step_birth.ts): the
// flight's matter marked as waiting is born at its own step of each pass, waits again where its cycle ends and
// stands once a pass ends with it still going, which leaves the stream's own state where no meridian plane holds.
//
// Its pieces are the step's (FIELD_PIECE and FIELD_STEPS of step_laws.ts) cut `fine` times finer: at 1 the
// model reads the step's own precision, and a law reads the step's law where finer pieces no longer move what
// it holds. Its chances are its own, drawn as the card draws its own from the particle's number, the step's
// and the seed (step_chance.ts): the same laws, other draws.
//
// A number the card's field reads wrong (a fastest past light's thousands, a float that is no number) is found
// here a frame at a time: a scene from sceneOf (stand_in.mjs) advanced a sixtieth each frame, the model laid anew
// from each frame's step (a pair moves), the first particles born as birth.mjs's laws bear them, and each body
// past a speed named with its distance from both holes and its history; `fine` 4 and 16 then tell the pieces'
// share from the law's. So E36 was found (11.12.2026): bodies at 1.12 r_s of a moving hole, gaining 2.5 times
// their speed a frame at every fineness.

// A run of KEPT_FROM steps of a body and more is kept by the model's code and by every number it reads (keptWork of
// scripts/laws_kept.mjs), so a law's past is run once for all the changes that leave the step's laws and the scene's
// numbers alone; one that tells a law of each body as it goes (`born`, `took`, ...) is run each time.
import { fieldsNamed, keptWork } from '../laws_kept.mjs'

// A tenth of a second and more of the model's work
const KEPT_FROM = 20000

// A record: place (x, y, z and the speed share) and drift (the speed kept, x, y, z, and alpha)
export const RECORD = 8
// Round a pair a kept u whose clock is on the other root of the coordinates' has its alpha above this, alpha + ROOT_WORD
// (E49, alphaOf of step_expansion.ts: an alpha is 1 at most)
export const ROOT_WORD = 2

// A number in [0, 1) from a word, as the card draws one (drawn in step_chance.ts)
function drawn (word) {
  word >>>= 0
  word = Math.imul(((word >>> (((word >>> 28) + 4) >>> 0)) ^ word) >>> 0, 277803737) >>> 0
  word = ((word >>> 22) ^ word) >>> 0
  return (word >>> 8) / 16777216
}

// A number the sheet's fall names in its text, read from step_sheet.ts itself: read off the whole step's, the model's
// kept runs (KEPT_FROM) went with every shader joined beside it
const sheetNumber = (m, name) => Number(m.step_sheet.SHEET_STEP_GLSL.match(new RegExp(`const (?:int|float) ${name} = ([0-9.]+);`))[1])

/**
 * The model for `step` (StepSettings as the scene fills them; `scene.frame.step`) and a birth disc of
 * `spawnRadius`, Speed Variance `speedVariance`. `m` is the laws' bundle. With `past` it steps the newborn's past as
 * the card does, a pair standing still where the frame placed it (settleStepNumbers): the frame's step moves it
 * through the frame's arc, which each step of a past would sweep again. A law that runs a past round a pair here
 * passes it, and steps the frames after with the frame's own numbers: run with one set of numbers for both, the
 * pair's field changes under no body as the frame begins, where the card's does (E53). A run of steps of another
 * length than the frame's round a pair that moves, without it, throws (E58). A law that takes its step from the
 * scene's first frame runs a still pair either way, a restart being a cut for the holes' speeds (E53, E57).
 */
export function stepModel (m, step, { spawnRadius, speedVariance }, { fine = 1, seed = 1, turn: turns = true, past = false } = {}) {
  // The step's numbers as the model is laid from them; it reads others as it runs, when the scene may have moved them
  const laid = { ...step }
  const { SHADOW_RADII } = m.units
  const { FIELD_STEPS, fieldRoom, pieceSpan, ownSpan, farSpan, ORBIT_FORCE_UNIT, VISCOUS_KEEP, BIRTH_OFF_CAPTURE, BIRTH_CAPTURE_PAD, BIRTH_OFF_WELL, BIRTH_BAND_LEAST, SPEED_LEAST, SPEED_MOST, speedTail } = m.step_laws
  const { dragSpan } = m.step_kerr
  const { handOver } = m.base_speed
  // Where Far Clock slows a body's clock, a piece's far time is taken in s by its pace's slope (ownSpan)
  const tortoise = step.gravityFarClock > 0
  const { RESPAWN_TRIES } = m.step_birth
  // The step's streams of random numbers (STREAMS of step_chance.ts), each word made as the card makes it
  const { STREAMS, streamWord, streamWordBy } = m.step_chance
  // A spin moves matter on the sheet here, by Kerr's law in the equator of its part along the sheet's normal (E13e),
  // matter in orbit and the flight's matter round one hole by the step's spinning branch (stepOrbitKerr, and
  // stepFlight's, E22), and the flight's matter round a pair, where both holes at nature's knobs pull it by the
  // metric's whirl (spunPair, E18) and elsewhere by each spinning hole's own branch (E51)
  const spinning = Math.hypot(step.spinRight, step.spinUp, step.spinToward, step.companionSpinRight, step.companionSpinUp, step.companionSpinToward) > 0
  const spunPair = spinning && step.companionRadius > 0 && step.ride + step.fieldOrbit === 0 && step.gravityFalloff === 2 && step.gravityRelativity === 1 &&
    step.gravityStrength === 1 && step.frameDrag === 1 && step.frameDragFalloff === 0
  if (spinning && step.companionRadius > 0 && step.ride + step.fieldOrbit > 0) {
    throw new Error('the step\'s model has a spin round one hole, or for the flight\'s matter of a pair')
  }
  if (step.shapeHeld > 0) throw new Error('the step\'s model holds the flight\'s matter, matter in orbit and on the sheet alone')
  const sheets = step.ride > 0 && step.gravityStrength > 0 && step.holeRadius > 0
  if (sheets && (step.companionRadius > 0 || step.fieldViscosity < 0)) throw new Error('the step\'s model holds matter on the sheet round one hole')
  const orbits = step.fieldOrbit > 0 && step.gravityStrength > 0 && step.holeRadius > 0
  if (orbits && (step.companionRadius > 0 || step.jetField !== null || step.fieldCollisions > 0 || step.fieldPressure > 0)) {
    throw new Error('the step\'s model holds matter in orbit round one hole, with no gas and no jets\' field')
  }
  const most = FIELD_STEPS * fine
  const unit = step.holeDepth / step.focal
  const hole = [step.holeWorldX, step.holeWorldY, step.holeWorldZ]
  const hasHole = step.holeRadius > 0 && hole.every(Number.isFinite)
  const radius = step.holeRadius * unit
  const heavy = radius * step.holeMass
  const reach = step.gravityReach * unit
  const light = m.particle_simulation.fieldLight(step) * unit
  const edge = m.particle_simulation.edgePull(step)
  const capture = step.captureRadius * unit
  // The holes, the main one first: each one's place, the shadow of a hole as heavy as what stands there, its
  // reach and the sphere it takes what reaches (stepSpace's centres, shadows, reaches and captures)
  const second = [step.companionWorldX, step.companionWorldY, step.companionWorldZ]
  // and a still hole's well in a growing space, by how far its turnaround radius stands past the photon sphere
  // (stepSpace's lifts, E32)
  // and a lone spinning hole's, Kerr and de Sitter's, whose static frame holds a body within its turnaround radius on
  // the axis (kerrClock's grown, GROWN of kerr_orbit.ts; E38): the model takes that frame's clock there and the carried
  // space's stand-in past it and on the sheet (kerrClock's `still` false), and models neither the hand-over nor the
  // frame's pull and turn
  const spunGrown = [step.spinGrowth ?? 0, step.spinReach ?? 0, step.spinTop ?? 1, step.spinCapture ?? 0]
  const grownOf = spunGrown[0] > 0 ? spunGrown : undefined
  const stillIn = (x, y, z) => Math.hypot(x, y, z) < spunGrown[1]
  const holes = [{ at: [...hole], shadow: heavy, reach, capture, lift: step.holeLift }]
  if (hasHole && step.companionRadius > 0 && second.every(Number.isFinite)) {
    holes.push({
      at: [...second], shadow: step.companionRadius * unit, reach: reach * step.companionRadius / Math.max(step.holeRadius, 1e-6),
      capture: step.companionCapture * unit, lift: 0
    })
  }
  const n = step.gravityFalloff
  // Two holes at Pull Falloff 2, Relativity 1 and Gravity 1, and where one spins Frame Drag 1 and Drag Falloff 0:
  // within both reaches a body moves on the geodesic of their metric (pairMotion of pair_metric.ts, the step's
  // pairPull and pairPace, or pairWhirled), each hole's spin chi along its axis as the step has it
  const exactPair = holes.length === 2 && n === 2 && step.gravityRelativity === 1 && step.gravityStrength === 1 && light > 0 && (!spinning || spunPair)
  const spinsOf = [[step.spinRight, -step.spinUp, -step.spinToward], [step.companionSpinRight, -step.companionSpinUp, -step.companionSpinToward]]
  // Each hole's spin as the step reads it, where a pull and light are (stepSpace's spins), for the room of a piece
  for (const [k, h] of holes.entries()) h.spin = step.gravityStrength > 0 && light > 0 ? Math.hypot(...spinsOf[k]) : 0
  const pair = {
    first: holes[0].at, second: holes[holes.length - 1].at, sizes: holes.map(h => 2 * edge * unit * (radius / h.shadow) * h.shadow * h.shadow / (light * light)),
    floors: holes.map(h => h.capture), speeds: [[0, 0, 0], [0, 0, 0]], falls: [[0, 0, 0], [0, 0, 0]], jerks: [[0, 0, 0], [0, 0, 0]], spins: spinsOf
  }
  // Each hole's floor: its capture radius, no nearer than PAIR_FLOOR of its horizon (stepSpace's pairSizes)
  pair.floors = pair.floors.map((floor, k) => Math.max(floor, m.units.PAIR_FLOOR * pair.sizes[k] * m.units.horizonRadius(Math.hypot(...spinsOf[k]))))
  // The sphere each takes a body at: its capture radius, spinning or not, inside a floor of the pair's metric the
  // hole's own law moving the body (stepSpace's captures, E66)
  for (const h of holes) h.takes = h.capture
  // The row pairMotion reads, laid again whenever the pair moves
  pair.row = m.pair_metric.pairRow(pair, light)
  const pairOut = new Float64Array(4)
  // Inside the floor of a hole of a pair that moves or spins a body moves by that hole's own law in its own frame
  // (E67, E66, stepSpace's ownHole: step_space_pair.ts), Kerr's round a spinning hole: the hole that holds it
  // (ownFloor, -1 for none), the hole's boost, the body's place there and where its last move there started, and
  // vectors to work in
  const { pairBoostBy, ownPlace, labPlace, ownSpeedOf, labSpeedOf, ownPace, kerrBeside, kerrMotion, pairRootOther, ownRootOther } = m.pair_metric
  // The alpha itself (alphaOf of step_expansion.ts, ROOT_WORD's)
  const alphaOf = w => w < 0 ? -1 - w : w >= ROOT_WORD ? w - ROOT_WORD : w
  const ownBoost = [0, 0, 0, 1]
  const ownAt = [0, 0, 0]
  const ownFrom = [0, 0, 0]
  const ownWork = [0, 0, 0]
  const ownMotion = [0, 0, 0]
  const boostWork = [0, 0, 0, 1]
  function ownFloor (x, y, z) {
    if (!spinning && !pairStirs) return -1
    for (let k = 0; k < 2; k++) {
      pairBoostBy(pair.speeds[k], light, boostWork)
      ownPlace([x - holes[k].at[0], y - holes[k].at[1], z - holes[k].at[2]], boostWork, ownWork)
      if (ownWork[0] * ownWork[0] + ownWork[1] * ownWork[1] + ownWork[2] * ownWork[2] < pair.floors[k] * pair.floors[k]) return k
    }
    return -1
  }
  // The square of the distance from hole k to x, y, z in its own frame
  function ownDistSq (x, y, z, k) {
    pairBoostBy(pair.speeds[k], light, boostWork)
    ownPlace([x - holes[k].at[0], y - holes[k].at[1], z - holes[k].at[2]], boostWork, ownWork)
    return ownWork[0] * ownWork[0] + ownWork[1] * ownWork[1] + ownWork[2] * ownWork[2]
  }
  // A pair moves through the frame (pairTurn and pairAt of step_pair.ts): each round of a particle's step takes
  // the holes where they stand then, from the frame's start, and the exact pair's field their speeds there;
  // `midPair` is the pair at a piece's middle, for its clock
  const holeSpeeds = past ? [[0, 0, 0], [0, 0, 0]] : [[step.holeVelX, step.holeVelY, step.holeVelZ], [step.companionVelX, step.companionVelY, step.companionVelZ]]
  const pairMoves = holes.length === 2
  // Whether a hole of the pair moves: then, as where one spins, the speed a body keeps is counted beside space's
  // own (pairWhirls of step_pair.ts, E36)
  const pairStirs = pairMoves && holeSpeeds.some(speed => speed.some(c => c !== 0))
  const midPair = { ...pair, first: [0, 0, 0], second: [0, 0, 0] }
  // Where the pair stands a time before a frame's end, and its row, are the same whichever particle or round
  // asks: a piece's start and its clock's first round ask at one moment, its two later rounds at another, and
  // every particle whose step is one piece at the frame's start, its middle and its end. So each moment of a
  // frame's length is laid once and kept, PLACED_MOST of them: laid anew for each asking, a pair's field took
  // 57 microseconds a particle's step, 25 times one hole's, and one law of birth.mjs half of `pnpm test`
  const PLACED_MOST = 512
  const placedAt = new Map()
  let placedScale = NaN
  // A still pair (a past's, or one the frame hands no speed) stands where it stands at every moment of the frame,
  // bit for bit: with no drift and no turn pairAt hands back the same places whatever the moment. So it is laid
  // once: laid for each moment a particle's pieces asked, it missed the kept moments at nearly every asking and
  // took 55% of a past round a pair (329 s of 3 000 bodies' 4 120 steps round a pair of Size 0.5, 13.12.2026)
  function placePair (into, scale, asked) {
    if (scale !== placedScale) {
      placedAt.clear()
      placedScale = scale
    }
    const before = pairStirs ? asked : 0
    const kept = placedAt.get(before)
    const placed = kept ?? m.pair_metric.pairAt(hole, second, holeSpeeds[0], holeSpeeds[1], [holes[0].shadow, holes[1].shadow], scale, before)
    for (let c = 0; c < 3; c++) {
      into.first[c] = placed.first[c]
      into.second[c] = placed.second[c]
    }
    into.speeds = placed.speeds
    into.falls = placed.falls
    into.jerks = placed.jerks
    if (!kept) {
      placed.row = m.pair_metric.pairRow(into, light)
      if (placedAt.size >= PLACED_MOST) placedAt.clear()
      placedAt.set(before, placed)
    }
    into.row = placed.row
  }
  // Matter in orbit: whether particle i is (ownOrbit of step_chance.ts), the swirl's axis its band lies across,
  // and the distance past which it is made anew (Jet Length)
  const inOrbit = i => orbits && drawn(streamWord(STREAMS.orbit, i)) < step.fieldOrbit
  const swirl = [step.swirlX, step.swirlY, step.swirlZ]
  const jetReach = step.jetLength * radius
  const { pairMotion, pairWhirled, pairField, pairOwnTime, PAIR_FIELD, PAIR_FIELD_CARRY, PAIR_FIELD_TURN, PAIR_FIELD_LAPSE } = m.pair_metric
  // A spinning pair's field where a round stands and at a piece's middle, and what a whirled piece works with
  // (stepSpace's whirled pieces, step_space_whirl.ts): the turn its ride took it by and the ride's rate of turn,
  // space's own velocity where it opened, the speed beside space's own as the opening kick leaves it, at the
  // move's middle and its own velocity there, and three numbers to hand a twin
  const fieldAt = new Float64Array(PAIR_FIELD)
  const fieldMid = new Float64Array(PAIR_FIELD)
  const rode = [0, 0, 0]
  const turnedBy = [0, 0, 0]
  const rides = [0, 0, 0]
  const beside = [0, 0, 0]
  const halfway = [0, 0, 0]
  const going = [0, 0, 0]
  const spot = [0, 0, 0]
  const keptAs = [0, 0, 0]
  const there = [0, 0, 0]
  // The flight and the rest of the push, as a closing kick's pull is asked them
  const shutFlow = [0, 0, 0]
  const shutRest = [0, 0, 0]
  // v turned in place by `angle` about the unit axis (ax, ay, az) (turnAbout of step_laws.ts)
  function turnBy (v, ax, ay, az, angle) {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    const d = ax * v[0] + ay * v[1] + az * v[2]
    const cx = ay * v[2] - az * v[1]
    const cy = az * v[0] - ax * v[2]
    const cz = ax * v[1] - ay * v[0]
    v[0] = v[0] * c + cx * s + ax * d * (1 - c)
    v[1] = v[1] * c + cy * s + ay * d * (1 - c)
    v[2] = v[2] * c + cz * s + az * d * (1 - c)
  }
  const farZ = step.farZ
  const flight = step.speed
  const inertia = step.gravityInertia
  // Expansion (expanded, hubbleDrag and expand of step_laws.ts): the flight's matter carried from the field's
  // middle, on the camera's line at the hole's depth, by e^(Expansion frames) a step before its loop, the speed it
  // keeps beside its flight scaled by the inverse; out past the far end or the birth disc's side while space
  // grows, and within EXPANSE_MIDDLE of Field Depth of the middle, or past the far end or the side going from the
  // middle, while it shrinks; made anew then at every depth alike (rebirth)
  const expansion = step.expansion
  const { EXPANSE_SIDE, EXPANSE_MIDDLE } = m.step_laws
  const { NEAREST_BIRTH } = m.step_birth
  const { flightKick, hubbleDrag } = m.base_speed
  const dragged = new Float64Array(3)
  const handed = new Float64Array(3)
  // The column's farthest place from the hole, past which what goes away leaves
  const edgeSq = (Math.hypot(hole[0], hole[1]) + spawnRadius) ** 2 + Math.max(hole[2], farZ - hole[2]) ** 2

  // wellOf, pullAt, wellPull and ownClock of step_laws.ts, for a hole whose shadow is `shadow` across, its well's
  // `lift` (holeWell of units.ts, 1 - r_s / r at no growth)
  const wellOf = (dist, shadow, lift) => lift > 0 ? m.units.holeWell(SHADOW_RADII * Math.max(dist, 1e-6) / shadow, lift) : Math.max(1 - shadow / (SHADOW_RADII * Math.max(dist, 1e-6)), 0)
  // shellPace of step_expansion.ts (shellPace of units.ts, its twin): McVittie's comoving observer's clock, moving
  // out at H R by its own (E56, E60), against the far clock round a lone still hole in a growing space; the well
  // elsewhere
  const shellPace = (dist, shadow, lift) => lift > 0 ? m.units.shellPace(SHADOW_RADII * Math.max(dist, 1e-6) / shadow, lift) : wellOf(dist, shadow, lift)
  // comoving of step_expansion.ts: McVittie's comoving frame `dist` from a lone still hole (E61), its clock's pace against
  // the far one, the far clock's own observer's speed against it along the radius (out), s and H R / c
  const comovingOf = (dist, shadow, lift) => {
    const r = SHADOW_RADII * Math.max(dist, 1e-6) / shadow
    const turn = m.units.PHOTON_SPHERE + lift
    const pace = shellPace(dist, shadow, lift)
    const s = Math.sqrt(Math.max(1 - 1 / r, 1e-6))
    const flow = Math.sign(expansion) * r / Math.sqrt(2 * turn * turn * turn)
    return [pace, -(r < turn ? flow / s : Math.sign(expansion) * Math.sqrt(Math.max(1 - pace * pace, 0))), s, flow]
  }
  // comovingClock of step_expansion.ts: a body's clock moving at v, its part along the way out `along`, in that frame
  const comovingClock = (frame, along, vx, vy, vz) => {
    const uu = light > 0 ? (vx * vx + vy * vy + vz * vz) / (light * light) : 0
    return frame[0] / (Math.sqrt(1 + uu) - frame[1] * (light > 0 ? along / light : 0))
  }
  // Whether the body of the step stands in that frame this frame (stepFlight)
  let comoved = false
  const pullAt = (dist, shadow) => {
    const ratioSq = shadow * shadow / Math.max(dist * dist, 1e-6)
    // At Pull Falloff 2 the power is 1, and x to the power 1 is x itself, bit for bit (Math.pow's own rule)
    return edge * unit * (radius / shadow) * (n === 2 ? ratioSq : Math.pow(ratioSq, 0.5 * n))
  }
  const wellPull = (momentumSq, dist) => step.gravityRelativity <= 0 || light <= 0 ? 1 : 1 + 3 * step.gravityRelativity * momentumSq / Math.max(light * light * dist * dist, 1e-6)
  function ownClock (ox, oy, oz, dist, vx, vy, vz, shadow, lift = 0) {
    const lapse = wellOf(dist, shadow, lift)
    let along = 0
    let aroundSq = 0
    if (light > 0) {
      const ux = vx / light
      const uy = vy / light
      const uz = vz / light
      along = (ux * ox + uy * oy + uz * oz) / Math.max(dist, 1e-6)
      aroundSq = Math.max(ux * ux + uy * uy + uz * uz - along * along, 0)
    }
    // Within a growing space's turnaround radius the radial term over g_tt's top (wellTop, E40)
    const turn = m.units.PHOTON_SPHERE + lift
    const top = lift > 0 && SHADOW_RADII * dist < turn * shadow ? lift / turn : 1
    return lapse / Math.sqrt(Math.max(lapse * (1 + aroundSq) + along * along / top, 1e-6))
  }
  // The pace of its clock at x, y, z moving at vx, vy, vz (Far Clock's share of it): each hole's that pulls the
  // piece (`by`, a flag to a hole), taken no nearer than the sphere that takes what reaches it, and the speed's
  // alone beyond every hole's reach; on the pair's metric (`paired`) its clock
  function paceAt (x, y, z, vx, vy, vz, by, there, paired) {
    if (step.gravityFarClock <= 0) return 1
    if (comoved) {
      const ox = x - holes[0].at[0]
      const oy = y - holes[0].at[1]
      const oz = z - holes[0].at[2]
      const away = Math.max(Math.hypot(ox, oy, oz), 1e-12)
      const frame = comovingOf(away, holes[0].shadow, holes[0].lift)
      return 1 + (comovingClock(frame, (vx * ox + vy * oy + vz * oz) / away, vx, vy, vz) - 1) * step.gravityFarClock
    }
    if (paired) {
      pairMotion(there.row, [x, y, z, vx, vy, vz], pairOut)
      return 1 + (pairOut[3] - 1) * step.gravityFarClock
    }
    let pace = 1
    let pulled = false
    for (let k = 0; k < holes.length; k++) {
      if (!by[k]) continue
      pulled = true
      const ox = x - holes[k].at[0]
      const oy = y - holes[k].at[1]
      const oz = z - holes[k].at[2]
      const away = Math.max(Math.sqrt(Math.max(ox * ox + oy * oy + oz * oz, 1)), holes[k].takes)
      pace *= 1 + (ownClock(ox, oy, oz, away, vx, vy, vz, holes[k].shadow, holes[k].lift) - 1) * step.gravityFarClock
    }
    const moving = light > 0 ? 1 + (1 / Math.sqrt(1 + (vx * vx + vy * vy + vz * vz) / (light * light)) - 1) * step.gravityFarClock : 1
    // Each hole's clock counts the slowing the speed alone gives: where both pull, it is taken once
    if (pulled) return by[0] && by[1] && light > 0 ? pace / moving : pace
    return moving
  }
  // paceAt in a moving hole's frame (E67, stepSpace's clock where ownHole is one): the hole's own clock there where the move
  // there is `reach` along, its far camera's pace gamma (dt' + beta . dx' / c) (ownPace); the other's as paceAt has it, at
  // that place laid back in the coordinates from x, y, z, where the round stands
  function ownPaceAt (x, y, z, vx, vy, vz, reach, by, own) {
    if (step.gravityFarClock <= 0) return 1
    let pace = 1
    labPlace([vx * reach, vy * reach, vz * reach], ownBoost, ownWork)
    for (let k = 0; k < holes.length; k++) {
      if (!by[k]) continue
      const ox = k === own ? ownAt[0] + vx * reach : x + ownWork[0] - holes[k].at[0]
      const oy = k === own ? ownAt[1] + vy * reach : y + ownWork[1] - holes[k].at[1]
      const oz = k === own ? ownAt[2] + vz * reach : z + ownWork[2] - holes[k].at[2]
      const away = Math.max(Math.sqrt(Math.max(ox * ox + oy * oy + oz * oz, 1)), holes[k].takes)
      const clock = ownClock(ox, oy, oz, away, vx, vy, vz, holes[k].shadow, holes[k].lift)
      pace *= 1 + ((k === own ? ownPace(clock, [vx, vy, vz], ownBoost, light) : clock) - 1) * step.gravityFarClock
    }
    const moving = light > 0 ? 1 + (1 / Math.sqrt(1 + (vx * vx + vy * vy + vz * vz) / (light * light)) - 1) * step.gravityFarClock : 1
    return by[0] && by[1] && light > 0 ? pace / moving : pace
  }
  // How far along the move from a to b it first comes within hole k's capture radius, or -1 (horizonMet)
  function horizonMet (ax, ay, az, bx, by, bz, k) {
    const { at: centre, takes: capture } = holes[k]
    const mx = bx - ax
    const my = by - ay
    const mz = bz - az
    const ox = centre[0] - ax
    const oy = centre[1] - ay
    const oz = centre[2] - az
    const moveSq = mx * mx + my * my + mz * mz
    const line = moveSq > 0 ? (ox * mx + oy * my + oz * mz) / moveSq : 0
    const along = Math.min(Math.max(line, 0), 1)
    if ((ox - mx * along) ** 2 + (oy - my * along) ** 2 + (oz - mz * along) ** 2 >= capture * capture) return -1
    const passes = (ox - mx * line) ** 2 + (oy - my * line) ** 2 + (oz - mz * line) ** 2
    return moveSq > 0 ? Math.max(line - Math.sqrt(Math.max(capture * capture - passes, 0) / moveSq), 0) : 0
  }
  // inertiaOver of step_laws.ts: the share of its own speed a kick of `span` frames keeps, and the push's
  const keptOver = span => inertia >= 1 ? 1 : inertia <= 0 ? 0 : Math.pow(inertia, span)
  const pushOver = span => inertia >= 1 ? span : inertia <= 0 ? 1 : (1 - Math.pow(inertia, span)) / (1 - inertia)
  // The stream's turn in a piece (streamKick and streamMove of step_stream.ts, E23): the piece is split about the
  // turn w (a vector, radians a frame about its axis), the move at a speed that turns at w and the kicks at the
  // law less that turn, each solved exactly, so a circle the stream holds is a point the piece leaves as it found
  // it. Into `streamed`: the speed after a kick of `span` with the drag `g`, the push's share `b`, the push
  // (px, py, pz) and the flight (0, 0, flowZ); then for a move of `span`, the move and the speed it leaves
  const streamed = new Float64Array(6)
  // sin(a) / a and (1 - cos a) / a by their series below a radian (turnOf of step_stream.ts), into `turnOf`
  const turnOf = new Float64Array(2)
  function turnShares (a) {
    if (a >= 1) {
      turnOf[0] = Math.sin(a) / a
      turnOf[1] = (1 - Math.cos(a)) / a
      return
    }
    const sq = a * a
    turnOf[0] = 1 - sq / 6 * (1 - sq / 20 * (1 - sq / 42 * (1 - sq / 72)))
    turnOf[1] = a / 2 * (1 - sq / 12 * (1 - sq / 30 * (1 - sq / 56 * (1 - sq / 90))))
  }
  function streamKick (span, g, b, wx, wy, wz, vx, vy, vz, px, py, pz, flowZ) {
    const turn = Math.hypot(wx, wy, wz)
    const nx = wx / turn
    const ny = wy / turn
    const nz = wz / turn
    // What it is beside the flight, and the push that drives that: b push less the turn of the flight
    const dx = vx
    const dy = vy
    const dz = vz - flowZ
    const qx = b * px - wy * flowZ
    const qy = b * py + wx * flowZ
    const qz = b * pz
    const zr = g * span
    const zi = turn * span
    // I = (1 - e^-z) / z times span, z = (g + i turn) span: its series where z is small
    let ir
    let ii
    if (zr * zr + zi * zi < 0.01) {
      // 1 - z/2 (1 - z/3 (1 - z/4 (1 - z/5)))
      let sr = 1 - zr / 5
      let si = -zi / 5
      for (const k of [4, 3, 2]) {
        const tr = (zr * sr - zi * si) / k
        const ti = (zr * si + zi * sr) / k
        sr = 1 - tr
        si = -ti
      }
      ir = sr * span
      ii = si * span
    } else {
      const keep = Math.exp(-zr)
      turnShares(zi)
      const re = 1 - keep + keep * turnOf[1] * zi
      const im = keep * turnOf[0] * zi
      const norm = zr * zr + zi * zi
      ir = (re * zr + im * zi) / norm * span
      ii = (im * zr - re * zi) / norm * span
    }
    const keep = Math.exp(-zr)
    turnShares(zi)
    const c = 1 - turnOf[1] * zi
    const s = turnOf[0] * zi
    const dAlong = nx * dx + ny * dy + nz * dz
    const qAlong = nx * qx + ny * qy + nz * qz
    const gained = zr < 1e-3 ? span * (1 - 0.5 * zr) : (1 - keep) / g
    // e^(-g span) turned back by the turn, and the integral of the push so turned
    const out = (d, q, dCross, qCross, n) => keep * (n * dAlong + (d - n * dAlong) * c - dCross * s) +
      n * qAlong * gained + (q - n * qAlong) * ir + qCross * ii
    streamed[0] = out(dx, qx, ny * dz - nz * dy, ny * qz - nz * qy, nx)
    streamed[1] = out(dy, qy, nz * dx - nx * dz, nz * qx - nx * qz, ny)
    streamed[2] = out(dz, qz, nx * dy - ny * dx, nx * qy - ny * qx, nz) + flowZ
  }
  function streamMove (span, wx, wy, wz, vx, vy, vz) {
    const turn = Math.hypot(wx, wy, wz)
    const nx = wx / turn
    const ny = wy / turn
    const nz = wz / turn
    const angle = turn * span
    if (!(angle > 0)) {
      streamed.set([vx * span, vy * span, vz * span, vx, vy, vz])
      return
    }
    turnShares(angle)
    const sinc = turnOf[0]
    const cosc = turnOf[1]
    const c = 1 - cosc * angle
    const s = sinc * angle
    const along = nx * vx + ny * vy + nz * vz
    const cx = ny * vz - nz * vy
    const cy = nz * vx - nx * vz
    const cz = nx * vy - ny * vx
    streamed[0] = span * (nx * along + (vx - nx * along) * sinc + cx * cosc)
    streamed[1] = span * (ny * along + (vy - ny * along) * sinc + cy * cosc)
    streamed[2] = span * (nz * along + (vz - nz * along) * sinc + cz * cosc)
    streamed[3] = nx * along + (vx - nx * along) * c + cx * s
    streamed[4] = ny * along + (vy - ny * along) * c + cy * s
    streamed[5] = nz * along + (vz - nz * along) * c + cz * s
  }

  // Matter in orbit round a spin (stepSpace of step_space.ts, its spin's branch, one hole): Kerr's law from
  // kerr_orbit.ts, the twins of the step's kerrHeld, kerrPull, kerrTurn and kerrClock, its speed all kept. A piece
  // opens with the body's constants as the kick before left it; its clock is Far Clock's share of Kerr's and s
  // runs at Sigma / r^2 of its own time (sPace); it closes with its turn about the axis, the turn's rate where the
  // clock was read at its middle with those constants, times its s, and with their pull
  const spinVec = [step.spinRight, -step.spinUp, -step.spinToward]
  const spinSize = Math.hypot(...spinVec)
  const spinAxis = spinVec.map(c => spinSize > 0 ? c / spinSize : 0)
  const holeRs = heavy / SHADOW_RADII
  const oHeld = new Float64Array(4)
  const oShares = new Float64Array(3)
  const oTurn = new Float64Array(2)
  const oClock = new Float64Array(2)
  const kerrO = m.kerr_orbit
  const dragAtO = (away, shadow) => step.frameDragFalloff === 0 ? step.frameDrag : step.frameDrag * Math.pow(shadow / Math.max(away, shadow / SHADOW_RADII), step.frameDragFalloff)
  const pulled = [0, 0, 0]
  // spunPull of step_kerr.ts, into `pulled`
  function spunPullO (fx, fy, fz, away, push) {
    kerrO.kerrPull(fx / holeRs, fy / holeRs, fz / holeRs, spinAxis[0], spinAxis[1], spinAxis[2], spinSize, oHeld, oShares)
    const newton = pullAt(away, heavy) / away
    const share = 1 + step.gravityRelativity * oShares[0] + push * oShares[1]
    const along = away * step.gravityRelativity * oShares[2]
    pulled[0] = -(fx * share + spinAxis[0] * along) * newton
    pulled[1] = -(fy * share + spinAxis[1] * along) * newton
    pulled[2] = -(fz * share + spinAxis[2] * along) * newton
  }
  // sPace's Sigma / r^2 of the step: 1 + Relativity (a cos theta / r)^2
  const sPaceAt = (fx, fy, fz, away) => {
    const lean = 0.5 * spinSize * holeRs * (fx * spinAxis[0] + fy * spinAxis[1] + fz * spinAxis[2]) / (away * away)
    return 1 + step.gravityRelativity * lean * lean
  }
  // turnAbout of step_laws.ts, of v in place
  function turnAbout (v, angle) {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    const [ax, ay, az] = spinAxis
    const d = ax * v[0] + ay * v[1] + az * v[2]
    const cx = ay * v[2] - az * v[1]
    const cy = az * v[0] - ax * v[2]
    const cz = ax * v[1] - ay * v[0]
    v[0] = v[0] * c + cx * s + ax * d * (1 - c)
    v[1] = v[1] * c + cy * s + ay * d * (1 - c)
    v[2] = v[2] * c + cz * s + az * d * (1 - c)
  }
  // The flight's matter round a pair where a hole spins off the pair's metric, or within one hole's reach (E51): each
  // spinning hole by the step's spinning branch, its own constants, pull, turn and clock (stepSpace's held, opened,
  // turning and the clock's middle), the main hole's the numbers above
  const spunOf = holes.map((h, k) => {
    const size = k === 0 ? spinSize : Math.hypot(...spinsOf[1])
    return { size, axis: k === 0 ? spinAxis : spinsOf[1].map(c => size > 0 ? c / size : 0), rs: h.shadow / SHADOW_RADII, held: k === 0 ? oHeld : new Float64Array(4) }
  })
  // spunPull of step_kerr.ts for hole k, into `pulled`
  function spunPullK (k, fx, fy, fz, away, push) {
    const { axis, size, rs, held } = spunOf[k]
    kerrO.kerrPull(fx / rs, fy / rs, fz / rs, axis[0], axis[1], axis[2], size, held, oShares)
    const newton = pullAt(away, holes[k].shadow) / away
    const share = 1 + step.gravityRelativity * oShares[0] + push * oShares[1]
    const along = away * step.gravityRelativity * oShares[2]
    pulled[0] = -(fx * share + axis[0] * along) * newton
    pulled[1] = -(fy * share + axis[1] * along) * newton
    pulled[2] = -(fz * share + axis[2] * along) * newton
  }
  const sPaceK = (k, fx, fy, fz, away) => {
    const { axis, size, rs } = spunOf[k]
    const lean = 0.5 * size * rs * (fx * axis[0] + fy * axis[1] + fz * axis[2]) / (away * away)
    return 1 + step.gravityRelativity * lean * lean
  }
  const oAt = [0, 0, 0]
  const oKept = [0, 0, 0]
  // A body's constants round a spinning hole as it leaves its floor (E66)
  const frameHeld = new Float64Array(4)
  // The speed a birth in orbit at p, away from the hole, going round along r starts at round the spin: the step's
  // orbitSpeed (the miss of its pull from holding it, orbitMiss, brought to 0 by the secant method from Kerr's
  // circle for the spin as the orbit's plane has it), here to the doubles' precision
  function orbitSpeedAt (px, py, pz, rx, ry, rz, away) {
    const push = dragAtO(away, heavy) * (1 + step.frameDragFalloff / 3)
    const miss = v => {
      kerrO.kerrHeld(px / holeRs, py / holeRs, pz / holeRs, rx * v / light, ry * v / light, rz * v / light, spinAxis[0], spinAxis[1], spinAxis[2], spinSize, oHeld)
      spunPullO(px, py, pz, away, push)
      return v * v + pulled[0] * px + pulled[1] * py + pulled[2] * pz
    }
    const tilt = ((py * rz - pz * ry) * spinAxis[0] + (pz * rx - px * rz) * spinAxis[1] + (px * ry - py * rx) * spinAxis[2]) / away
    const newton = away * pullAt(away, heavy)
    const flat = Math.sqrt(newton / Math.max(1 - 3 * step.gravityRelativity * newton / (light * light), 0.1))
    const guess = flat + step.gravityRelativity * light * (kerrO.circleSpeed(away / holeRs, spinSize * tilt) - kerrO.circleSpeed(away / holeRs, 0))
    let before = guess
    let missBefore = miss(before)
    let now = guess * 1.01
    for (let round = 0; round < 40; round++) {
      const m1 = miss(now)
      if (m1 === missBefore) break
      const next = Math.min(Math.max(now - m1 * (now - before) / (m1 - missBefore), 0.5 * guess), 2 * guess)
      before = now
      missBefore = m1
      now = next
      if (Math.abs(now - before) <= 1e-14 * now) break
    }
    return now
  }
  function stepOrbitKerr (records, o, scale) {
    oAt[0] = records[o] - hole[0]
    oAt[1] = records[o + 1] - hole[1]
    oAt[2] = records[o + 2] - hole[2]
    oKept[0] = records[o + 4]
    oKept[1] = records[o + 5]
    oKept[2] = records[o + 6]
    let fromX = oAt[0]
    let fromY = oAt[1]
    let fromZ = oAt[2]
    let closing = 0
    let spanS = 0
    let opened = false
    let turning = 0
    let lived = 0
    let left = scale
    const pieces = Math.ceil(most * Math.max(scale, 1))
    for (let i = 0; i <= pieces; i++) {
      ran = i + 1
      // The horizon takes what the move carried within its sphere
      const mx = oAt[0] - fromX
      const my = oAt[1] - fromY
      const mz = oAt[2] - fromZ
      const moveSq = mx * mx + my * my + mz * mz
      const along = moveSq > 0 ? Math.min(Math.max(-(fromX * mx + fromY * my + fromZ * mz) / moveSq, 0), 1) : 0
      if ((fromX + mx * along) ** 2 + (fromY + my * along) ** 2 + (fromZ + mz * along) ** 2 < capture * capture) {
        takenBy = 0
        return 2
      }
      if (opened) {
        turnAbout(oAt, turning)
        turnAbout(oKept, turning)
      }
      const away = Math.sqrt(Math.max(oAt[0] * oAt[0] + oAt[1] * oAt[1] + oAt[2] * oAt[2], 1))
      const sPace = sPaceAt(oAt[0], oAt[1], oAt[2], away)
      if (opened) {
        spunPullO(oAt[0], oAt[1], oAt[2], away, dragAtO(away, heavy) * (1 + step.frameDragFalloff / 3))
        for (let c = 0; c < 3; c++) oKept[c] += pulled[c] * closing
      }
      if (left <= 0) break
      kerrO.kerrHeld(oAt[0] / holeRs, oAt[1] / holeRs, oAt[2] / holeRs, oKept[0] / light, oKept[1] / light, oKept[2] / light, spinAxis[0], spinAxis[1], spinAxis[2], spinSize, oHeld)
      const drag = dragAtO(away, heavy)
      spunPullO(oAt[0], oAt[1], oAt[2], away, drag * (1 + step.frameDragFalloff / 3))
      const ox = pulled[0]
      const oy = pulled[1]
      const oz = pulled[2]
      kerrO.kerrTurn(oAt[0] / holeRs, oAt[1] / holeRs, oAt[2] / holeRs, spinAxis[0], spinAxis[1], spinAxis[2], spinSize, oHeld, oTurn)
      const rate = (drag * oTurn[0] + step.gravityRelativity * oTurn[1]) * (light / holeRs)
      const cx = spinAxis[1] * oAt[2] - spinAxis[2] * oAt[1]
      const cy = spinAxis[2] * oAt[0] - spinAxis[0] * oAt[2]
      const cz = spinAxis[0] * oAt[1] - spinAxis[1] * oAt[0]
      const turnSpeed = Math.abs(rate) * Math.hypot(cx, cy, cz)
      let chunk = left
      let guess = 0
      let clockX = 1
      let clockY = 1
      // The piece's middle is found twice while a clock changes, and once for the turn where none does; while Far
      // Clock slows the clock, the last round reads it at the middle of the piece's far time (stepFlight's rounds)
      const rounds = step.gravityFarClock > 0 || step.gravityRelativity > 0 ? 2 : 1
      let middle = 0
      let paceStart = 1
      let slope = 0
      let ownBound = Infinity
      for (let k = 0; k <= rounds; k++) {
        const vx = oKept[0] + ox * 0.5 * guess
        const vy = oKept[1] + oy * 0.5 * guess
        const vz = oKept[2] + oz * 0.5 * guess
        const reach = tortoise && k > 0 && k === rounds ? ownSpan(0.5 * chunk, paceStart, slope) : 0.5 * guess
        const tx = oAt[0] + vx * reach
        const ty = oAt[1] + vy * reach
        const tz = oAt[2] + vz * reach
        const tAway = Math.max(Math.hypot(tx, ty, tz), 1)
        clockX = 1
        if (step.gravityFarClock > 0) {
          kerrO.kerrClock(tx / holeRs, ty / holeRs, tz / holeRs, spinAxis[0], spinAxis[1], spinAxis[2], spinSize, oHeld, oClock, grownOf, stillIn(tx / holeRs, ty / holeRs, tz / holeRs))
          clockX = 1 + (oClock[0] - 1) * step.gravityFarClock
        }
        clockY = sPaceAt(tx, ty, tz, tAway)
        // The turn's rate where the clock is read, with the constants the piece opened with
        if (k === rounds) {
          kerrO.kerrTurn(tx / holeRs, ty / holeRs, tz / holeRs, spinAxis[0], spinAxis[1], spinAxis[2], spinSize, oHeld, oTurn)
          middle = (dragAtO(tAway, heavy) * oTurn[0] + step.gravityRelativity * oTurn[1]) * (light / holeRs)
        }
        if (k === 0) {
          // Its room is the spinning hole's along the radius, and across it the geometric mean of that and its
          // distance; its turn about the axis asks none
          const room = fieldRoom(away, capture, holeRs, spinSize, step.gravityFarClock)
          const along = (oKept[0] * oAt[0] + oKept[1] * oAt[1] + oKept[2] * oAt[2]) / away
          paceStart = Math.max(clockX / clockY, 1e-20)
          ownBound = pieceSpan(along, Math.hypot(oKept[0], oKept[1], oKept[2]), Math.hypot(ox, oy, oz), room, Math.sqrt(room * away), away, turnSpeed, 1) / fine
          const bound = ownBound / paceStart
          if (i < pieces - 1) chunk = Math.min(left, bound)
          else if (left > bound) rushed = true
          guess = chunk * paceStart
        } else if (tortoise) {
          slope = reach > 0 ? (clockX / clockY - paceStart) / reach : 0
          if (i < pieces - 1) chunk = Math.min(chunk, farSpan(ownBound, paceStart, slope))
          guess = ownSpan(chunk, paceStart, slope)
        } else guess = chunk * clockX / clockY
      }
      spanS = guess
      fromX = oAt[0]
      fromY = oAt[1]
      fromZ = oAt[2]
      oKept[0] += ox * 0.5 * spanS
      oKept[1] += oy * 0.5 * spanS
      oKept[2] += oz * 0.5 * spanS
      oAt[0] += oKept[0] * spanS
      oAt[1] += oKept[1] * spanS
      oAt[2] += oKept[2] * spanS
      closing = 0.5 * spanS
      turning = middle * (clockX / clockY) * chunk
      opened = true
      lived += spanS * clockY
      left -= chunk
    }
    const z = oAt[2] + hole[2]
    if (z <= 0 || (z > farZ && oKept[2] > 0)) return 1
    const awayEnd = Math.hypot(oAt[0], oAt[1], oAt[2])
    if (step.fieldViscosity > 0 && awayEnd > 1e-6) {
      const radial = (oKept[0] * oAt[0] + oKept[1] * oAt[1] + oKept[2] * oAt[2]) / awayEnd
      const ax = oKept[0] - oAt[0] / awayEnd * radial
      const ay = oKept[1] - oAt[1] / awayEnd * radial
      const az = oKept[2] - oAt[2] / awayEnd * radial
      const turned = Math.hypot(ax, ay, az) / awayEnd * lived
      const share = Math.max(1 - step.fieldViscosity * turned, VISCOUS_KEEP)
      oKept[0] = oAt[0] / awayEnd * radial + ax * share
      oKept[1] = oAt[1] / awayEnd * radial + ay * share
      oKept[2] = oAt[2] / awayEnd * radial + az * share
    }
    if (awayEnd > jetReach) return 1
    records[o] = oAt[0] + hole[0]
    records[o + 1] = oAt[1] + hole[1]
    records[o + 2] = z
    records[o + 4] = oKept[0]
    records[o + 5] = oKept[1]
    records[o + 6] = oKept[2]
    return 0
  }

  // The hole that took the record last stepped, for its rebirth
  let takenBy = 0
  // Whether the record last stepped took its last piece past its bound, as the step's rushed records it
  let rushed = false
  // The speed of the record last stepped against space's own observer, gamma v / c = sqrt((N T)^2 - 1), where it
  // ended the frame counted beside space's own (whirl); -1 where it did not
  let spaceSpeed = -1
  // The motion the light of the record last stepped reads round a pair that moves or spins (F47, stepSpace's lit and
  // pairSeen of step_light.ts), in light's speed in the camera's frame, the turn of the observers beside a spinning
  // hole (`frame`, framed's), and whether it read them
  const seenMotion = [0, 0, 0]
  const seenFrame = [0, 0, 0]
  let seenLit = false
  // (its 4-velocity's T in the pair's coordinates where it ended the frame counted beside space's own: whirl)
  let seenTime = -1
  // The w the record last stepped ended the frame with, counted beside space's own (whirl), and the w its first round
  // made of its u, and whether it had each (E49: `whirls` of run)
  const wEnd = [0, 0, 0]
  const wOpen = [0, 0, 0]
  let wEnded = false
  let wOpened = false
  // Whether the record being stepped is a newborn's at its first step, made where the pair stood still (the step's
  // s_newbornFrom): where a moving pair whirls it its first round makes w of its momentum (pairWhirled's `fresh`, E53)
  let newborn = false
  // The own time the last step of the flight's matter counted (its clock's, summed over its pieces)
  let livedLast = 0
  // The rounds the loop of the record last stepped ran: its pieces and the round that closes the last
  let ran = 0
  const byHole = [false, false]
  // The kick that closes a piece and the one that opens the next: the shares kickOver gives
  const shut = new Float64Array(3)
  // Each hole's Newton pull over the distance where a round stands, 0 where it does not reach
  const circlings = new Float64Array(2)
  const open = new Float64Array(3)
  const moving = [0, 0, 0]
  // Steps the record at `o` by a frame of `scale`: 0, or 1 where it left the field, 2 where a horizon took it
  // (the one takenBy names)
  // stepFlight's helpers that read or write the body's place and speed are functions of the model's, handed them,
  // never closures inside stepFlight: a variable a closure holds lives in a context object V8 reads and writes on
  // every use: 17 scenes of 300 bodies, up to 400 steps each, took 14.3 and 14.4 s so, 13.6 s now, the same bits,
  // the two run in turn (16.12.2026)
  //
  // Space's carry and Hubble's drag over `share` of a frame of `scale`, on the place and the speed kept laid in
  // `carried` (x, y, z, then the speed), written back there: read where it stands, at the pace of light along each
  // hole's radius there (shellPace), Far Clock's share of it, the holes at `first` and `other`; the drag by the clock
  // of the comoving frame it keeps its speed in round a lone still hole, gamma times its own (E61); `flowZ` the
  // flight's, `lift` the main hole's well's
  const carried = new Float64Array(6)
  function carryBy (share, first, other, scale, flowZ, inertial, lift) {
    let x = carried[0]
    let y = carried[1]
    let z = carried[2]
    const kx = carried[3]
    const ky = carried[4]
    const kz = carried[5]
    let pace = 1
    for (let k = 0; k < (hasHole ? holes.length : 0); k++) {
      const at = k === 0 ? first : other
      pace *= shellPace(Math.hypot(x - at[0], y - at[1], z - at[2]), holes[k].shadow, holes[k].lift)
    }
    let drag = 1
    if (comoved) {
      const ox = x - first[0]
      const oy = y - first[1]
      const oz = z - first[2]
      const away = Math.max(Math.hypot(ox, oy, oz), 1e-12)
      const ownZ = flightKick(kx, ky, kz, -flowZ, 0, light)
      const clock = comovingClock(comovingOf(away, heavy, lift), (kx * ox + ky * oy + ownZ * oz) / away, kx, ky, ownZ)
      drag = 1 + (Math.sqrt(1 + (kx * kx + ky * ky + ownZ * ownZ) / (light * light)) * clock - 1) * step.gravityFarClock
    }
    const grow = Math.exp(expansion * scale * share * (1 - step.gravityFarClock + pace * step.gravityFarClock))
    x *= grow
    y *= grow
    z = step.holeDepth + (z - step.holeDepth) * grow
    carried[0] = x
    carried[1] = y
    carried[2] = z
    if (inertial) {
      hubbleDrag(kx, ky, kz, -flowZ, Math.exp(-expansion * scale * share * drag), light, dragged)
      carried[3] = dragged[0]
      carried[4] = dragged[1]
      carried[5] = dragged[2]
    }
  }
  // A kick of `span` frames of the flight's matter (or matter in orbit, `orbiting`) under Inertia and Orbital Force's
  // medium at `rate` (kickOver of step_laws.ts): the share of the speed kept, the flight's, and the push's, the
  // medium's rate times its speed with it
  function kickBy (orbiting, span, rate, out) {
    if (rate <= 0) {
      out[0] = orbiting ? 1 : keptOver(span)
      out[1] = 1 - out[0]
      out[2] = orbiting ? span : pushOver(span)
      return out
    }
    if (!orbiting && inertia <= 0) return out.fill(1 / (1 + rate)).fill(0, 0, 1).fill(1, 1, 2)
    const a = orbiting || inertia >= 1 ? 0 : -Math.log(inertia)
    const b = a > 0 ? a / (1 - inertia) : 1
    const g = a + b * rate
    out[0] = Math.exp(-g * span)
    const gained = g * span < 1e-3 ? span * (1 - 0.5 * g * span) : (1 - out[0]) / g
    out[1] = 1 - out[0]
    out[2] = b * gained
    return out
  }
  // The drag and the push's share of a kick under the medium at `rate` (kickOver), for the stream's turn
  const drawOf = (orbiting, rate) => (orbiting || inertia >= 1 ? 0 : -Math.log(inertia)) + (orbiting || inertia >= 1 ? 1 : -Math.log(inertia) / (1 - inertia)) * rate
  const shareOf = orbiting => orbiting || inertia >= 1 ? 1 : -Math.log(inertia) / (1 - inertia)
  // The most of its own time a piece may take under Inertia's drag as the pull changes along it, the pull falling by
  // Pull Falloff's powers and Relativity's two more (dragSpan of step_kerr.ts, E64), none at Inertia 1
  const dragBound = (orbiting, along, fast, pull, nearest, rate) => orbiting || inertia >= 1 || inertia <= 0 ? 1e18
    : dragSpan(along, fast, pull, nearest, step.gravityFalloff + (step.gravityRelativity > 0 ? 2 : 0), drawOf(orbiting, rate), shareOf(orbiting), light)
  // The speed the kick that opens a piece of `span` leaves, into `into`: the kick (kickBy, with the medium's `rate`) at
  // the speed kept and the pull (g) and the medium's turn (a) where the piece starts, or the stream's turn where it
  // turns (`turning`, about w)
  function openPiece (span, into, orbiting, turning, rate, kx, ky, kz, gx, gy, gz, ax, ay, az, flowZ, wx, wy, wz) {
    if (!turning) {
      kickBy(orbiting, span, rate, open)
      into[0] = kx * open[0] + (gx + ax) * open[2]
      into[1] = ky * open[0] + (gy + ay) * open[2]
      into[2] = kz * open[0] + flowZ * open[1] + (gz + az) * open[2]
      return
    }
    streamKick(span, drawOf(orbiting, rate), shareOf(orbiting), wx, wy, wz, kx, ky, kz, gx + ax, gy + ay, gz + az, flowZ)
    into[0] = streamed[0]
    into[1] = streamed[1]
    into[2] = streamed[2]
  }

  // A particle's step of `scale` frames (stepFlight), the pair placed back where it stands now after it, where
  // its birth and its leaving read it
  function stepOne (records, o, scale, slot) {
    const how = stepFlight(records, o, scale, slot)
    if (pairMoves) {
      for (let c = 0; c < 3; c++) {
        holes[0].at[c] = hole[c]
        holes[1].at[c] = second[c]
      }
    }
    return how
  }

  function stepFlight (records, o, scale, slot) {
    // What its slot now is not (Orbit Birth changed, or a newborn of the flight in a slot of orbit) is made anew
    const orbiting = records[o + 3] <= 0
    if (records[o + 3] > 0 ? inOrbit(slot) : !inOrbit(slot)) return 1
    if (orbiting && spinSize > 0) return stepOrbitKerr(records, o, scale)
    const flowZ = orbiting ? 0 : -flight * Math.max(records[o + 3], 0)
    const inertial = inertia > 0 || orbiting
    // Orbital Force: a medium moving with the flight and turning about the swirl's axis through each hole at
    // Swirl Speed of the pull's circular rate there, drawing the flight's matter toward its speed at Orbital
    // Force / 50 of that rate (stepSpace)
    const orbitScale = orbiting ? 0 : step.orbitalStrength * ORBIT_FORCE_UNIT
    // (its kicks, kickBy, drawOf, shareOf and dragBound, are the model's, handed `orbiting`)
    // The turn of the piece open (wx, wy, wz), its closing kick's, and whether one is
    let wx = 0
    let wy = 0
    let wz = 0
    let livedAll = 0
    // Round one hole that spins, the step's spinning branch (stepSpace, E22): a piece opens with the body's
    // constants as the kick before left it (oHeld), and closes with their pull and the turn of the place and the
    // speed kept about the spin's axis; s runs at Sigma / r^2 of its own time (sPace), and the stream's rate, its
    // push and its turn are counted in s as the step counts them. `spanS` is the open piece's length in s,
    // `spinTurn` the half of its turn its start gave
    // Round a pair each spinning hole opens and turns its own (E51): `opened` and `spinTurns` per hole
    const spunFlight = !orbiting && hasHole && holes.some(h => h.spin > 0)
    let spunOpen = false
    const opened = [false, false]
    let spanS = 0
    const spinTurns = [0, 0]
    const middle = [0, 0]
    const spinAt = [0, 0, 0]
    const spinKept = [0, 0, 0]
    // Where both holes of a spinning pair pull it (stepSpace's whirled pieces, E33), the speed it keeps is counted
    // beside space's own, w = u + b T (`whirl`: the speed kept is w); `rode` is the turn the open piece's ride
    // took it by, a vector, and `turnedBy` that ride's rate of turn
    let whirl = false
    rode.fill(0)
    turnedBy.fill(0)
    let x = records[o]
    let y = records[o + 1]
    let z = records[o + 2]
    let kx = inertial ? records[o + 4] : 0
    let ky = inertial ? records[o + 5] : 0
    let kz = inertial ? records[o + 6] : flowZ
    let fromX = x
    let fromY = y
    let fromZ = z
    // Expansion carries it and drags its speed beside its flight, half the frame before the loop and half after it
    // (expand of step_expansion.ts, Strang's split about the pieces, E63), the loop's first round asking whether the
    // first half's carry crossed a horizon
    let carriedOut = false
    // Within a lone still hole's turnaround radius its static frame holds what keeps its speed (stepSpace, E40):
    // no carry, the growth's push H^2 r, the speed handed over as it crosses from McVittie's comoving observer, whose
    // speed is the carry unslowed (E56), the frame on alpha's sign
    const lift = holes[0].lift
    const still = lift > 0 && step.gravityStrength > 0 && inertial && Math.hypot(x - hole[0], y - hole[1], z - hole[2]) < (m.units.PHOTON_SPHERE + lift) * heavy / SHADOW_RADII
    const pushed = still ? expansion * expansion : 0
    if (lift > 0 && inertial && still !== (records[o + 7] < 0)) {
      const rs = heavy / SHADOW_RADII
      handOver([kx / light, ky / light, kz / light], [(x - hole[0]) / rs, (y - hole[1]) / rs, (z - hole[2]) / rs],
        [expansion * x / light, expansion * y / light, expansion * (z - step.holeDepth) / light], lift, step.gravityFarClock, still, handed)
      kx = handed[0] * light
      ky = handed[1] * light
      kz = handed[2] * light
      const alpha = alphaOf(records[o + 7])
      records[o + 7] = still ? -1 - alpha : alpha
    }
    // Past it, or in a frame the static one does not hold, it keeps its speed in McVittie's comoving frame (E61): Hubble's
    // drag by that frame's clock, gamma times its own, Far Clock's share of it (expand)
    comoved = hasHole && lift > 0 && !still
    const carries = expansion !== 0 && !still && (!orbiting || lift > 0)
    // Space's carry and Hubble's drag over half the frame (carryBy, on the place and the speed kept laid into `carried`
    // and read back)
    if (carries) {
      const ownX = kx
      const ownY = ky
      const ownZ = flightKick(kx, ky, kz, -flowZ, 0, light)
      carried[0] = x
      carried[1] = y
      carried[2] = z
      carried[3] = kx
      carried[4] = ky
      carried[5] = kz
      carryBy(0.5, hole, second, scale, flowZ, inertial, lift)
      x = carried[0]
      y = carried[1]
      z = carried[2]
      kx = carried[3]
      ky = carried[4]
      kz = carried[5]
      const away = ownX * x + ownY * y + ownZ * (z - step.holeDepth)
      const side = z > farZ || x * x + y * y > (EXPANSE_SIDE * spawnRadius) ** 2
      if (expansion > 0) carriedOut = side && !orbiting
      else carriedOut = !orbiting && (x * x + y * y + (z - step.holeDepth) ** 2 < (EXPANSE_MIDDLE * farZ) ** 2 || (side && inertial && away > 0))
    }
    // No piece is open before the first: its closing kick leaves the speed as it is
    let closeSpan = -1
    let left = scale
    const pieces = Math.ceil(most * Math.max(scale, 1))
    if (pairMoves) placePair(pair, scale, scale)
    // Whether it keeps its speed in a moving hole's own frame, on alpha's sign (stepSpace's ownHole)
    let owned = holes.length === 2 && inertial && records[o + 7] < 0
    // and the root of the coordinates' clock its u is on, which the round that makes w of it reads (E49, stepSpace's
    // first round): the frame before's, or the one it leaves a moving hole's floor on
    let rootIn = records[o + 7] >= ROOT_WORD
    let ownHole = 0
    if (owned) {
      ownHole = (x - holes[1].at[0]) ** 2 + (y - holes[1].at[1]) ** 2 + (z - holes[1].at[2]) ** 2 < (x - holes[0].at[0]) ** 2 + (y - holes[0].at[1]) ** 2 + (z - holes[0].at[2]) ** 2 ? 1 : 0
      pairBoostBy(pair.speeds[ownHole], light, ownBoost)
      ownPlace([x - holes[ownHole].at[0], y - holes[ownHole].at[1], z - holes[ownHole].at[2]], ownBoost, ownAt)
    }
    for (let c = 0; c < 3; c++) ownFrom[c] = ownAt[c]
    const stood = [[0, 0, 0], [0, 0, 0]]
    for (let i = 0; i <= pieces; i++) {
      ran = i + 1
      for (let k = 0; k < holes.length; k++) for (let c = 0; c < 3; c++) stood[k][c] = holes[k].at[c]
      if (pairMoves) placePair(pair, scale, left)
      if (owned) {
        pairBoostBy(pair.speeds[ownHole], light, ownBoost)
        labPlace(ownAt, ownBoost, ownWork)
        x = holes[ownHole].at[0] + ownWork[0]
        y = holes[ownHole].at[1] + ownWork[1]
        z = holes[ownHole].at[2] + ownWork[2]
      }
      if (hasHole) {
        // The horizon the move met first takes it, the move as it ran past the hole that moved meanwhile
        let met = -1
        const ridden = Math.hypot(rode[0], rode[1], rode[2])
        for (let k = 0; k < holes.length; k++) {
          // (in a moving hole's frame the other's, which no move inside a floor comes near, is not read)
          if (owned && k !== ownHole) continue
          let along
          if (owned) {
            const centre = holes[k].at
            along = horizonMet(centre[0] + ownFrom[0], centre[1] + ownFrom[1], centre[2] + ownFrom[2], centre[0] + ownAt[0], centre[1] + ownAt[1], centre[2] + ownAt[2], k)
          } else if (ridden > 0) {
            // A whirled piece rode space's rigid motion round the hole, which keeps its distance: the move is
            // tested from where that turn alone would have put its start
            spot[0] = fromX - stood[k][0]
            spot[1] = fromY - stood[k][1]
            spot[2] = fromZ - stood[k][2]
            turnBy(spot, rode[0] / ridden, rode[1] / ridden, rode[2] / ridden, ridden)
            along = horizonMet(holes[k].at[0] + spot[0], holes[k].at[1] + spot[1], holes[k].at[2] + spot[2], x, y, z, k)
          } else along = horizonMet(fromX + holes[k].at[0] - stood[k][0], fromY + holes[k].at[1] - stood[k][1], fromZ + holes[k].at[2] - stood[k][2], x, y, z, k)
          if (along >= 0 && (met < 0 || along < met)) {
            met = along
            takenBy = k
          }
        }
        if (met >= 0) return 2
      }
      if (carriedOut) return 1
      // A spinning hole turns the place and the speed kept by the whole of the piece's turn, its rate where the
      // piece's clock was read with the constants it opened with, times its s
      for (let k = 0; k < holes.length; k++) {
        if (!opened[k]) continue
        const centre = holes[k].at
        const [tx, ty, tz] = spunOf[k].axis
        const angle = spinTurns[k]
        if (owned && k === ownHole) {
          // (in the hole's own frame inside its floor, E66)
          turnBy(ownAt, tx, ty, tz, angle)
          labPlace(ownAt, ownBoost, spinAt)
        } else {
          spinAt[0] = x - centre[0]
          spinAt[1] = y - centre[1]
          spinAt[2] = z - centre[2]
          turnBy(spinAt, tx, ty, tz, angle)
        }
        x = centre[0] + spinAt[0]
        y = centre[1] + spinAt[1]
        z = centre[2] + spinAt[2]
        if (inertial) {
          spinKept[0] = kx
          spinKept[1] = ky
          spinKept[2] = kz
          turnBy(spinKept, tx, ty, tz, angle)
          kx = spinKept[0]
          ky = spinKept[1]
          kz = spinKept[2]
        }
      }
      let fx = 0
      let fy = 0
      let fz = 0
      // (the spinning holes' closing pulls, which s does not count again: E51)
      let cx = 0
      let cy = 0
      let cz = 0
      let rate = 0
      let sPace = 1
      circlings[0] = 0
      circlings[1] = 0
      let ax = 0
      let ay = 0
      let az = 0
      let nearest = 1e18
      let room = 1e18
      let wide = 1e18
      let roomX = 0
      let roomY = 0
      let roomZ = 0
      byHole[0] = false
      byHole[1] = false
      // The floor of a hole of a pair that moves or spins that holds it, in that hole's frame; leaving it, its speed is
      // the coordinates' u again, from u' and dt' / dtau there, round a spinning hole those of the w it kept (E67, E66,
      // stepSpace's ownNow)
      const floorOf = exactPair && inertial ? ownFloor(x, y, z) : -1
      if (owned && floorOf !== ownHole) {
        let own
        ownMotion[0] = kx
        ownMotion[1] = ky
        ownMotion[2] = kz
        if (holes[ownHole].spin > 0) {
          const { axis, size, rs } = spunOf[ownHole]
          kerrO.kerrHeld(ownAt[0] / rs, ownAt[1] / rs, ownAt[2] / rs, kx / light, ky / light, kz / light, axis[0], axis[1], axis[2], size, frameHeld)
          kerrMotion(ownAt, [kx, ky, kz], frameHeld[0], axis, size, rs, light, ownMotion)
          kerrO.kerrClock(ownAt[0] / rs, ownAt[1] / rs, ownAt[2] / rs, axis[0], axis[1], axis[2], size, frameHeld, oClock, grownOf, stillIn(ownAt[0] / rs, ownAt[1] / rs, ownAt[2] / rs))
          own = 1 / oClock[0]
          rootIn = ownRootOther(ownAt, [kx, ky, kz], frameHeld[0], size, rs, ownBoost, light)
        } else {
          own = 1 / ownClock(ownAt[0], ownAt[1], ownAt[2], Math.hypot(ownAt[0], ownAt[1], ownAt[2]), kx, ky, kz, holes[ownHole].shadow)
          const rs = holes[ownHole].shadow / SHADOW_RADII
          rootIn = ownRootOther(ownAt, [kx, ky, kz], (1 - rs / Math.max(Math.hypot(ownAt[0], ownAt[1], ownAt[2]), rs)) * own, 0, rs, ownBoost, light)
        }
        labSpeedOf(ownMotion, own, ownBoost, light, ownWork)
        kx = ownWork[0]
        ky = ownWork[1]
        kz = ownWork[2]
        owned = false
      }
      const entering = !owned && floorOf >= 0
      if (entering) {
        ownHole = floorOf
        pairBoostBy(pair.speeds[ownHole], light, ownBoost)
        ownPlace([x - holes[ownHole].at[0], y - holes[ownHole].at[1], z - holes[ownHole].at[2]], ownBoost, ownAt)
      }
      const ownNow = owned || entering
      // (and outside both floors, read in each hole's own frame, inside which a body moves by that hole's own law beside
      // the other's pull, E31, E67 and E66: stepSpace's pairOwnFloor)
      // (every hole, in a loop of its own: an arrow here would hold the place in a context, as carryBy says)
      let paired = !ownNow && exactPair && !orbiting
      for (let k = 0; paired && k < holes.length; k++) {
        const h = holes[k]
        const distSq = (x - h.at[0]) ** 2 + (y - h.at[1]) ** 2 + (z - h.at[2]) ** 2
        paired = distSq < h.reach * h.reach && ownDistSq(x, y, z, k) >= pair.floors[k] * pair.floors[k]
      }
      const whirled = paired && (spunPair || pairStirs)
      rode.fill(0)
      for (let k = 0; hasHole && k < holes.length; k++) {
        const ownIt = ownNow && k === ownHole
        const ox = ownIt ? ownAt[0] : x - holes[k].at[0]
        const oy = ownIt ? ownAt[1] : y - holes[k].at[1]
        const oz = ownIt ? ownAt[2] : z - holes[k].at[2]
        const distSq = ox * ox + oy * oy + oz * oz
        if (!orbiting && distSq >= holes[k].reach * holes[k].reach) continue
        const away = Math.sqrt(Math.max(distSq, 1))
        byHole[k] = true
        nearest = Math.min(nearest, away)
        // Its room round this hole, whose field is read no nearer than its capture radius or, in the pair's
        // metric, the pair's floor (fieldRoom): its width any way the geometric mean of that and its distance, and
        // along the radius the room round a spinning hole and the distance round a still one; in the pair's metric
        // the room, and any way round a spinning hole (stepSpace's space, wide and toward)
        let roomHere = fieldRoom(away, paired ? pair.floors[k] : holes[k].takes, holes[k].shadow / SHADOW_RADII, holes[k].spin, step.gravityFarClock)
        wide = Math.min(wide, paired ? (holes[k].spin > 0 ? roomHere : away) : Math.sqrt(roomHere * away))
        if (!paired && !(holes[k].spin > 0)) roomHere = away
        if (roomHere < room) {
          room = roomHere
          roomX = ox / away
          roomY = oy / away
          roomZ = oz / away
        }
        const momentumSq = (oy * kz - oz * ky) ** 2 + (oz * kx - ox * kz) ** 2 + (ox * ky - oy * kx) ** 2
        const pull = pullAt(away, holes[k].shadow) * wellPull(momentumSq, away) / away
        if (orbitScale !== 0) {
          const circling = pullAt(away, holes[k].shadow) / away
          rate += Math.abs(orbitScale) * Math.sqrt(circling)
          const turn = orbitScale * step.orbitalSwirlSpeed * circling
          circlings[k] = circling
          ax += (swirl[1] * oz - swirl[2] * oy) * turn
          ay += (swirl[2] * ox - swirl[0] * oz) * turn
          az += (swirl[0] * oy - swirl[1] * ox) * turn
        }
        if (paired) continue
        // Inside a spinning hole's floor, in its frame, s's pace and the pull that closes the piece are its own
        // (E66); the other's pull is Schwarzschild's there (stepSpace's floor's loop), and the round it comes in by
        // takes none of a spinning other's, as the loop before hands it on
        if (ownIt) {
          if (holes[k].spin > 0) {
            sPace *= sPaceK(k, ox, oy, oz, away)
            if (opened[k] && !entering) {
              spunPullK(k, ox, oy, oz, away, dragAtO(away, holes[k].shadow) * (1 + step.frameDragFalloff / 3))
              cx += pulled[0]
              cy += pulled[1]
              cz += pulled[2]
            }
          }
          continue
        }
        if (spunFlight && holes[k].spin > 0 && !owned) {
          if (entering) continue
          // Kerr's pull with the constants the piece opened with, which closes it, and the push of turning space
          sPace *= sPaceK(k, ox, oy, oz, away)
          if (opened[k]) {
            spunPullK(k, ox, oy, oz, away, inertial ? dragAtO(away, holes[k].shadow) * (1 + step.frameDragFalloff / 3) : 0)
            cx += pulled[0]
            cy += pulled[1]
            cz += pulled[2]
          }
          continue
        }
        if (comoved && k === 0) {
          // In McVittie's comoving frame, Kottler's geodesic in its own lengths (comovingPull of step_expansion.ts)
          const frame = comovingOf(away, holes[0].shadow, holes[0].lift)
          const keptSq = kx * kx + ky * ky + kz * kz
          const radial = pullAt(away, holes[0].shadow) / away * (1 + step.gravityRelativity * ((1 + (light > 0 ? keptSq / (light * light) : 0)) / frame[2] - 1))
          const bend = step.gravityRelativity * (1 - frame[2]) / Math.max(away, 1e-6)
          const along = (kx * ox + ky * oy + kz * oz) / away
          const f = step.gravityFarClock
          fx -= ox * pull * (1 - f) + f * (ox * radial + bend * (keptSq * ox / away - along * kx))
          fy -= oy * pull * (1 - f) + f * (oy * radial + bend * (keptSq * oy / away - along * ky))
          fz -= oz * pull * (1 - f) + f * (oz * radial + bend * (keptSq * oz / away - along * kz))
          continue
        }
        fx -= ox * (pull - pushed)
        fy -= oy * (pull - pushed)
        fz -= oz * (pull - pushed)
      }
      // What is no pull of a spinning hole is counted in s, per its own time
      rate *= sPace
      ax *= sPace
      ay *= sPace
      az *= sPace
      if (spunFlight) {
        fx = fx * sPace + cx
        fy = fy * sPace + cy
        fz = fz * sPace + cz
      }
      if (closeSpan < 0) shut.fill(0).fill(1, 0, 1)
      else kickBy(orbiting, closeSpan, rate, shut)
      if (whirled || whirl || entering) {
        // Where a hole of the pair spins, the pair's field where the round stands and the rate of w in it
        // (pairWhirled of step_pair_whirl.ts), at the speed the closing kick leaves; the speed kept is made w as
        // it comes into both holes' reach, and its own speed again as it leaves
        spot[0] = x
        spot[1] = y
        spot[2] = z
        keptAs[0] = kx
        keptAs[1] = ky
        keptAs[2] = kz
        shutFlow[2] = flowZ
        shutRest[0] = fx + ax
        shutRest[1] = fy + ay
        shutRest[2] = fz + az
        pairWhirled(pair.row, spot, keptAs, (whirled || entering) && inertial && !whirl, shut, shutFlow, shutRest, turnedBy, whirled ? 2 : 0, fieldAt, pairOut, newborn && i === 0,
          rootIn ? -1 : 0)
        if (i === 0 && whirled && inertial && !whirl) {
          for (let c = 0; c < 3; c++) wOpen[c] = keptAs[c]
          wOpened = true
        }
        if (!whirled) {
          const time = pairOwnTime(fieldAt, light, keptAs, 0)
          for (let c = 0; c < 3; c++) keptAs[c] -= fieldAt[PAIR_FIELD_CARRY + c] * time
          // coming into a floor, its 4-velocity (c T, u) in that hole's frame (E67), and round a spinning hole Kerr's w
          // from them (E66)
          if (entering) {
            const ownTime = ownBoost[3] * (time - (ownBoost[0] * keptAs[0] + ownBoost[1] * keptAs[1] + ownBoost[2] * keptAs[2]) / light)
            ownSpeedOf(keptAs, time, ownBoost, light, keptAs)
            if (holes[ownHole].spin > 0) {
              const { axis, size, rs } = spunOf[ownHole]
              kerrBeside(ownAt, keptAs, ownTime, axis, size, rs, light, keptAs)
            }
          }
        }
        kx = keptAs[0]
        ky = keptAs[1]
        kz = keptAs[2]
        whirl = whirled && inertial
        fx += pairOut[0]
        fy += pairOut[1]
        fz += pairOut[2]
      } else if (paired) {
        // The pull asks the speed the closing kick leaves: taken at that speed, found by one round from the speed
        // before it, beside the rest of the force (pairClosed of step_pair.ts)
        const rx = fx + ax
        const ry = fy + ay
        const rz = fz + az
        let px = 0
        let py = 0
        let pz = 0
        for (let round = 0; round < 2; round++) {
          const gx = round === 0 ? kx : kx * shut[0] + (rx + px) * shut[2]
          const gy = round === 0 ? ky : ky * shut[0] + (ry + py) * shut[2]
          const gz = round === 0 ? kz : kz * shut[0] + flowZ * shut[1] + (rz + pz) * shut[2]
          pairMotion(pair.row, [x, y, z, gx, gy, gz], pairOut)
          px = pairOut[0]
          py = pairOut[1]
          pz = pairOut[2]
        }
        fx += px
        fy += py
        fz += pz
      }
      // The hole's own pull in its frame, by its own clock, at the speed kept there; the other's beside it, less the
      // hole's own fall, which its frame shares (E67, stepSpace's ownHole)
      // Round a spinning hole its pull is Kerr's, the piece it came in by closed with its constants as it comes in, and
      // the fall is counted in s (E66, stepSpace's floor's loop)
      owned = ownNow
      rootIn = false
      if (owned) {
        const away = Math.max(Math.hypot(ownAt[0], ownAt[1], ownAt[2]), 1)
        const fall = pair.falls[ownHole]
        if (holes[ownHole].spin > 0) {
          if (entering) {
            const { axis, size, rs, held } = spunOf[ownHole]
            kerrO.kerrHeld(ownAt[0] / rs, ownAt[1] / rs, ownAt[2] / rs, kx / light, ky / light, kz / light, axis[0], axis[1], axis[2], size, held)
            spunPullK(ownHole, ownAt[0], ownAt[1], ownAt[2], away, dragAtO(away, holes[ownHole].shadow) * (1 + step.frameDragFalloff / 3))
            fx += pulled[0]
            fy += pulled[1]
            fz += pulled[2]
          }
          fx -= fall[0] * sPace
          fy -= fall[1] * sPace
          fz -= fall[2] * sPace
        } else {
          const momentumSq = (ownAt[1] * kz - ownAt[2] * ky) ** 2 + (ownAt[2] * kx - ownAt[0] * kz) ** 2 + (ownAt[0] * ky - ownAt[1] * kx) ** 2
          const pull = pullAt(away, holes[ownHole].shadow) * wellPull(momentumSq, away) / away
          fx -= ownAt[0] * pull + fall[0]
          fy -= ownAt[1] * pull + fall[1]
          fz -= ownAt[2] * pull + fall[2]
        }
      }
      if (!whirled) turnedBy.fill(0)
      if (left <= 0 && !inertial) break
      if (closeSpan >= 0 && wx * wx + wy * wy + wz * wz > 0) {
        streamKick(closeSpan, drawOf(orbiting, rate), shareOf(orbiting), wx, wy, wz, kx, ky, kz, fx + ax, fy + ay, fz + az, flowZ)
        kx = streamed[0]
        ky = streamed[1]
        kz = streamed[2]
      } else {
        kx = kx * shut[0] + (fx + ax) * shut[2]
        ky = ky * shut[0] + (fy + ay) * shut[2]
        kz = kz * shut[0] + flowZ * shut[1] + (fz + az) * shut[2]
      }
      if (left <= 0) break
      // The stream's turn of the piece it opens, from the speed the closing kick left (streamTurn of
      // step_stream.ts): per hole the body's own rate round the swirl's axis through it as a share of the stream's
      // there, within 0 and 1, times the share of its speed across the axis that goes round it to the power
      // 48; the swirl's axis times the holes' shares weighed as their draws are
      let spin = 0
      for (let k = 0; k < holes.length; k++) {
        if (!(circlings[k] > 0)) continue
        const ox = x - holes[k].at[0]
        const oy = y - holes[k].at[1]
        const oz = z - holes[k].at[2]
        const distSq = ox * ox + oy * oy + oz * oz
        const up = swirl[0] * ox + swirl[1] * oy + swirl[2] * oz
        const aside = Math.max(distSq - up * up, 1e-12)
        const own = (swirl[0] * (oy * kz - oz * ky) + swirl[1] * (oz * kx - ox * kz) + swirl[2] * (ox * ky - oy * kx)) / aside
        const stream = Math.sign(orbitScale) * step.orbitalSwirlSpeed * Math.sqrt(circlings[k])
        const along = swirl[0] * kx + swirl[1] * ky + swirl[2] * kz
        const across = kx * kx + ky * ky + kz * kz - along * along
        if (stream === 0 || !(across > 0)) continue
        const outward = kx * (ox - swirl[0] * up) + ky * (oy - swirl[1] * up) + kz * (oz - swirl[2] * up)
        const round = Math.max(1 - outward * outward / (aside * across), 0)
        const r2 = round * round
        const r4 = r2 * r2
        const r8 = r4 * r4
        const r16 = r8 * r8
        spin += orbitScale * step.orbitalSwirlSpeed * circlings[k] * Math.min(Math.max(own / stream, 0), 1) * (r16 * r16 * r16)
      }
      // (per s round a spinning hole: the rate is counted in s already, the turn's spin per its own time)
      const turning = turns && inertial && rate > 0 && spin !== 0
      wx = turning ? swirl[0] * spin * sPace * sPace / rate : 0
      wy = turning ? swirl[1] * spin * sPace * sPace / rate : 0
      wz = turning ? swirl[2] * spin * sPace * sPace / rate : 0
      // A spinning hole opens the next piece with the body's constants as the kick left it: its pull, which the
      // opening kick takes, and the speed its turn carries the body round at where the piece starts, which bounds
      // the piece by the distance
      let gx = fx
      let gy = fy
      let gz = fz
      let spinRate = 0
      let turnSpeed = 0
      spunOpen = false
      if (spunFlight) {
        gx -= cx
        gy -= cy
        gz -= cz
      }
      // (inside a floor the hole's own alone, in its frame: E66)
      for (let k = 0; k < holes.length; k++) {
        opened[k] = spunFlight && byHole[k] && holes[k].spin > 0 && !paired && (!owned || k === ownHole)
        if (!opened[k]) continue
        spunOpen = true
        const { axis, size, rs, held } = spunOf[k]
        const ox = owned ? ownAt[0] : x - holes[k].at[0]
        const oy = owned ? ownAt[1] : y - holes[k].at[1]
        const oz = owned ? ownAt[2] : z - holes[k].at[2]
        const away = Math.max(Math.hypot(ox, oy, oz), 1)
        const drag = dragAtO(away, holes[k].shadow)
        kerrO.kerrHeld(ox / rs, oy / rs, oz / rs, kx / light, ky / light, kz / light, axis[0], axis[1], axis[2], size, held)
        spunPullK(k, ox, oy, oz, away, inertial ? drag * (1 + step.frameDragFalloff / 3) : 0)
        gx += pulled[0]
        gy += pulled[1]
        gz += pulled[2]
        kerrO.kerrTurn(ox / rs, oy / rs, oz / rs, axis[0], axis[1], axis[2], size, held, oTurn)
        spinRate = (drag * oTurn[0] + step.gravityRelativity * oTurn[1]) * (light / rs)
        turnSpeed += Math.abs(spinRate) * Math.hypot(axis[1] * oz - axis[2] * oy, axis[2] * ox - axis[0] * oz, axis[0] * oy - axis[1] * ox)
      }
      // A whirled piece opens with the pull the closing kick took, which was less the turn of the piece it closed,
      // less its own ride's turn in its place: the turn of space where it starts, at which space's own velocity
      // there, -b, the ride, turns
      let ownTime = 1
      if (whirled) {
        keptAs[0] = kx
        keptAs[1] = ky
        keptAs[2] = kz
        ownTime = pairOwnTime(fieldAt, light, keptAs, 0)
        for (let c = 0; c < 3; c++) spot[c] = turnedBy[c] - fieldAt[PAIR_FIELD_TURN + c]
        gx += ownTime * (spot[1] * kz - spot[2] * ky)
        gy += ownTime * (spot[2] * kx - spot[0] * kz)
        gz += ownTime * (spot[0] * ky - spot[1] * kx)
        for (let c = 0; c < 3; c++) {
          turnedBy[c] = fieldAt[PAIR_FIELD_TURN + c]
          rides[c] = -fieldAt[PAIR_FIELD_CARRY + c]
        }
      }
      // The piece's far time, and its own time in it at the pace of its clock where the move at the speed the
      // opening kick leaves is halfway, found in rounds as the step finds it: where the piece starts, whose pace
      // bounds the piece, then twice at its middle while Far Clock is on (or round a spin, with relativity's
      // share, while s's pace changes), each from the own time the round before gave. `lived` is the time the
      // kicks and the move take: its own, or round a spin its time s, 1 / sPace of its own
      let span = left
      let lived = 0
      let pace = 1
      // The middle is found once for a spinning hole's turn where no clock changes
      const rounds = step.gravityFarClock > 0 || (step.gravityRelativity > 0 && spunOpen) ? 2 : (spunOpen ? 1 : 0)
      middle.fill(0)
      if (whirled) {
        // A whirled piece (step_space_whirl.ts): its clock where it starts bounds it, its own motion by its room
        // and the ride by the distance (pieceSpan, w the speed it reads); then the
        // middle of its move is found, once, and twice while Far Clock makes its own time the clock's: half the
        // ride from where it starts, w turned with it and by half the stream's turn, and half the move at its own
        // velocity there, w less what space's velocity differs from the ride's by. The last round moves it by the
        // field the round before read, and takes the ride's other half from where the move ends
        let time = ownTime
        pace = 1 + (1 / time - 1) * step.gravityFarClock
        if (inertial) {
          const bound = Math.min(pieceSpan(kx * roomX + ky * roomY + kz * roomZ, Math.hypot(kx, ky, kz), Math.hypot(gx, gy, gz), room, wide, nearest,
            Math.hypot(rides[0], rides[1], rides[2]) * time, pace),
          dragBound(orbiting, kx * roomX + ky * roomY + kz * roomZ, Math.hypot(kx, ky, kz), Math.hypot(gx, gy, gz), nearest, rate) / pace) / fine
          if (i < pieces - 1) span = Math.min(left, bound)
          else if (left > bound) rushed = true
        }
        lived = span * pace
        const middles = step.gravityFarClock > 0 ? 2 : 1
        const [tx, ty, tz] = turnedBy
        let ridden = 0
        let rx = x
        let ry = y
        let rz = z
        for (let round = 0; round <= middles; round++) {
          openPiece(0.5 * lived, beside, orbiting, turning, rate, kx, ky, kz, gx, gy, gz, ax, ay, az, flowZ, wx, wy, wz)
          ridden = lived * time
          streamMove(0.5 * ridden, tx, ty, tz, rides[0], rides[1], rides[2])
          rx = x + streamed[0]
          ry = y + streamed[1]
          rz = z + streamed[2]
          streamMove(0.5 * ridden, tx, ty, tz, beside[0], beside[1], beside[2])
          for (let c = 0; c < 3; c++) beside[c] = streamed[3 + c]
          streamMove(0.5 * lived, wx, wy, wz, beside[0], beside[1], beside[2])
          for (let c = 0; c < 3; c++) halfway[c] = streamed[3 + c]
          if (round === 0) for (let c = 0; c < 3; c++) going[c] = halfway[c]
          if (round < middles) {
            streamMove(0.5 * lived, -wx, -wy, -wz, going[0], going[1], going[2])
            streamMove(0.5 * lived, wx, wy, wz, streamed[3], streamed[4], streamed[5])
            there[0] = rx + streamed[0]
            there[1] = ry + streamed[1]
            there[2] = rz + streamed[2]
            placePair(midPair, scale, left - 0.5 * span)
            pairField(midPair.row, there, fieldMid)
          }
          time = pairOwnTime(fieldMid, light, halfway, 0)
          const dx = there[0] - x
          const dy = there[1] - y
          const dz = there[2] - z
          going[0] = halfway[0] - (fieldMid[PAIR_FIELD_CARRY] + rides[0] + ty * dz - tz * dy) * time
          going[1] = halfway[1] - (fieldMid[PAIR_FIELD_CARRY + 1] + rides[1] + tz * dx - tx * dz) * time
          going[2] = halfway[2] - (fieldMid[PAIR_FIELD_CARRY + 2] + rides[2] + tx * dy - ty * dx) * time
          if (round < middles) {
            pace = 1 + (1 / time - 1) * step.gravityFarClock
            lived = span * pace
          }
        }
        fromX = x
        fromY = y
        fromZ = z
        streamMove(0.5 * lived, -wx, -wy, -wz, going[0], going[1], going[2])
        streamMove(lived, wx, wy, wz, streamed[3], streamed[4], streamed[5])
        x = rx + streamed[0]
        y = ry + streamed[1]
        z = rz + streamed[2]
        streamMove(lived, wx, wy, wz, beside[0], beside[1], beside[2])
        for (let c = 0; c < 3; c++) beside[c] = streamed[3 + c]
        streamMove(0.5 * ridden, tx, ty, tz, rides[0] + ty * (z - fromZ) - tz * (y - fromY), rides[1] + tz * (x - fromX) - tx * (z - fromZ), rides[2] + tx * (y - fromY) - ty * (x - fromX))
        x += streamed[0]
        y += streamed[1]
        z += streamed[2]
        streamMove(0.5 * ridden, tx, ty, tz, beside[0], beside[1], beside[2])
        if (inertial) {
          kx = streamed[3]
          ky = streamed[4]
          kz = streamed[5]
        }
        rode[0] = tx * ridden
        rode[1] = ty * ridden
        rode[2] = tz * ridden
        closeSpan = 0.5 * lived
        spanS = lived
        livedAll += span * pace
        left -= span
        continue
      }
      // The pace of s against the far camera's time where the piece starts and where the round reads it, s's pace
      // against its own time there, the pace's slope along s, and the most s its own motion allows
      let paceStart = 1
      let paceHere = 1
      let sOverHere = 1
      let slope = 0
      let ownBound = Infinity
      for (let round = 0; round <= rounds; round++) {
        openPiece(0.5 * lived, moving, orbiting, turning, rate, kx, ky, kz, gx, gy, gz, ax, ay, az, flowZ, wx, wy, wz)
        const [mx, my, mz] = moving
        if (pairMoves) placePair(midPair, scale, left - (lived > 0 ? 0.5 * span : 0))
        // Where the round reads its clock, in s from where the piece starts: the middle of its move, and while Far
        // Clock slows the clock, at the last round the middle of its far time, where the turn is read with it
        const reach = tortoise && round > 0 && round === rounds ? ownSpan(0.5 * span, paceStart, slope) : 0.5 * lived
        const tx = x + mx * reach
        const ty = y + my * reach
        const tz = z + mz * reach
        let sOver = 1
        if (owned && spunOpen) {
          // Inside a spinning hole's floor, in its frame (E66): its clock Kerr's with the piece's constants, s's pace
          // its Sigma / r^2 and at the last round its turn's rate, its far camera's pace that of its frame at the motion
          // its w gives (kerrMotion, ownPace); the other's ownClock where that place stands in the coordinates, the
          // speed's own slowing taken once (step_space_clock.ts, own)
          const { axis, size, rs, held } = spunOf[ownHole]
          const ox = ownAt[0] + mx * reach
          const oy = ownAt[1] + my * reach
          const oz = ownAt[2] + mz * reach
          const tAway = Math.max(Math.hypot(ox, oy, oz), 1)
          sOver = sPaceK(ownHole, ox, oy, oz, tAway)
          if (round === rounds) {
            kerrO.kerrTurn(ox / rs, oy / rs, oz / rs, axis[0], axis[1], axis[2], size, held, oTurn)
            middle[ownHole] = (dragAtO(tAway, holes[ownHole].shadow) * oTurn[0] + step.gravityRelativity * oTurn[1]) * (light / rs)
          }
          pace = 1
          if (step.gravityFarClock > 0) {
            kerrO.kerrClock(ox / rs, oy / rs, oz / rs, axis[0], axis[1], axis[2], size, held, oClock, grownOf, stillIn(ox / rs, oy / rs, oz / rs))
            kerrMotion([ox, oy, oz], moving, held[0], axis, size, rs, light, ownMotion)
            pace = 1 + (ownPace(oClock[0], ownMotion, ownBoost, light) - 1) * step.gravityFarClock
            const other = 1 - ownHole
            if (byHole[other]) {
              labPlace([ox, oy, oz], ownBoost, ownWork)
              const px = holes[ownHole].at[0] + ownWork[0] - holes[other].at[0]
              const py = holes[ownHole].at[1] + ownWork[1] - holes[other].at[1]
              const pz = holes[ownHole].at[2] + ownWork[2] - holes[other].at[2]
              const pAway = Math.max(Math.sqrt(Math.max(px * px + py * py + pz * pz, 1)), holes[other].takes)
              pace *= 1 + (ownClock(px, py, pz, pAway, ownMotion[0], ownMotion[1], ownMotion[2], holes[other].shadow, holes[other].lift) - 1) * step.gravityFarClock
              if (light > 0) pace /= 1 + (1 / Math.sqrt(1 + (ownMotion[0] ** 2 + ownMotion[1] ** 2 + ownMotion[2] ** 2) / (light * light)) - 1) * step.gravityFarClock
            }
          }
        } else if (spunOpen) {
          // Each hole that pulls the piece: a spinning one's clock Kerr's with the constants it opened the piece
          // with, s's pace its Sigma / r^2, and at the last round its turn's rate; a still one's ownClock; where
          // both pull, the speed's own slowing taken once (step_space_clock.ts)
          pace = 1
          for (let k = 0; k < holes.length; k++) {
            if (!byHole[k]) continue
            const centre = pairMoves ? (k === 0 ? midPair.first : midPair.second) : holes[k].at
            const ox = tx - centre[0]
            const oy = ty - centre[1]
            const oz = tz - centre[2]
            const tAway = Math.max(Math.hypot(ox, oy, oz), 1)
            if (opened[k]) {
              const { axis, size, rs, held } = spunOf[k]
              if (step.gravityFarClock > 0) {
                kerrO.kerrClock(ox / rs, oy / rs, oz / rs, axis[0], axis[1], axis[2], size, held, oClock, grownOf, stillIn(ox / rs, oy / rs, oz / rs))
                pace *= 1 + (oClock[0] - 1) * step.gravityFarClock
              }
              sOver *= sPaceK(k, ox, oy, oz, tAway)
              // The turn's rate where the clock is read, with the constants the piece opened with
              if (round === rounds) {
                kerrO.kerrTurn(ox / rs, oy / rs, oz / rs, axis[0], axis[1], axis[2], size, held, oTurn)
                middle[k] = (dragAtO(tAway, holes[k].shadow) * oTurn[0] + step.gravityRelativity * oTurn[1]) * (light / rs)
              }
            } else if (step.gravityFarClock > 0) {
              pace *= 1 + (ownClock(ox, oy, oz, Math.max(tAway, holes[k].takes), mx, my, mz, holes[k].shadow, holes[k].lift) - 1) * step.gravityFarClock
            }
          }
          if (step.gravityFarClock > 0 && byHole[0] && byHole[1] && light > 0) pace /= 1 + (1 / Math.sqrt(1 + (mx * mx + my * my + mz * mz) / (light * light)) - 1) * step.gravityFarClock
        } else if (owned) pace = ownPaceAt(x, y, z, mx, my, mz, reach, byHole, ownHole)
        else pace = paceAt(tx, ty, tz, mx, my, mz, byHole, pairMoves ? midPair : pair, paired)
        paceHere = pace / sOver
        sOverHere = sOver
        if (round === 0) {
          paceStart = Math.max(paceHere, 1e-20)
          if (inertial && nearest < 1e17) {
            ownBound = Math.min(pieceSpan(kx * roomX + ky * roomY + kz * roomZ, Math.hypot(kx, ky, kz), Math.hypot(gx, gy, gz), room, wide, nearest, turnSpeed, 1),
              dragBound(orbiting, kx * roomX + ky * roomY + kz * roomZ, Math.hypot(kx, ky, kz), Math.hypot(gx, gy, gz), nearest, rate)) / fine
            const bound = ownBound / paceStart
            if (i < pieces - 1) span = Math.min(left, bound)
            else if (left > bound) rushed = true
          }
          lived = span * paceStart
        } else if (tortoise) {
          slope = reach > 0 ? (paceHere - paceStart) / reach : 0
          if (inertial && nearest < 1e17 && i < pieces - 1) span = Math.min(span, farSpan(ownBound, paceStart, slope))
          lived = ownSpan(span, paceStart, slope)
        } else lived = span * paceHere
      }
      openPiece(0.5 * lived, moving, orbiting, turning, rate, kx, ky, kz, gx, gy, gz, ax, ay, az, flowZ, wx, wy, wz)
      let [mx, my, mz] = moving
      fromX = x
      fromY = y
      fromZ = z
      let dx = mx * lived
      let dy = my * lived
      let dz = mz * lived
      if (turning) {
        streamMove(lived, wx, wy, wz, mx, my, mz)
        dx = streamed[0]
        dy = streamed[1]
        dz = streamed[2]
        mx = streamed[3]
        my = streamed[4]
        mz = streamed[5]
      }
      // In McVittie's comoving frame the scene sees s + beta H R / c of the move along the radius, read where the move is
      // halfway (comovingMove)
      if (comoved && step.gravityFarClock > 0) {
        const ox = x + 0.5 * dx - holes[0].at[0]
        const oy = y + 0.5 * dy - holes[0].at[1]
        const oz = z + 0.5 * dz - holes[0].at[2]
        const away = Math.max(Math.hypot(ox, oy, oz), 1e-12)
        const frame = comovingOf(away, holes[0].shadow, holes[0].lift)
        const stretch = step.gravityFarClock * (frame[2] + frame[1] * frame[3] - 1) * (dx * ox + dy * oy + dz * oz) / (away * away)
        dx += stretch * ox
        dy += stretch * oy
        dz += stretch * oz
      }
      for (let c = 0; c < 3; c++) ownFrom[c] = ownAt[c]
      if (owned) {
        ownAt[0] += dx
        ownAt[1] += dy
        ownAt[2] += dz
        labPlace([dx, dy, dz], ownBoost, ownWork)
        dx = ownWork[0]
        dy = ownWork[1]
        dz = ownWork[2]
      }
      x += dx
      y += dy
      z += dz
      if (inertial) {
        kx = mx
        ky = my
        kz = mz
      }
      closeSpan = 0.5 * lived
      spanS = lived
      spinTurns[0] = middle[0] * paceHere * span
      spinTurns[1] = middle[1] * paceHere * span
      livedAll += lived * sOverHere
      left -= span
    }
    livedLast = livedAll
    // What it keeps beside space's own is its own speed again where the frame ends, the root its clock is on kept (E49)
    let rootOther = false
    if (whirl) {
      keptAs[0] = kx
      keptAs[1] = ky
      keptAs[2] = kz
      const time = pairOwnTime(fieldAt, light, keptAs, 0)
      rootOther = pairRootOther(fieldAt, light, keptAs, 0, time)
      for (let c = 0; c < 3; c++) wEnd[c] = keptAs[c]
      wEnded = true
      spaceSpeed = Math.sqrt(Math.max(time * time * fieldAt[PAIR_FIELD_LAPSE] - 1, 0))
      seenTime = time
      kx -= fieldAt[PAIR_FIELD_CARRY] * time
      ky -= fieldAt[PAIR_FIELD_CARRY + 1] * time
      kz -= fieldAt[PAIR_FIELD_CARRY + 2] * time
    }
    // The other half of the frame's carry and drag, read where the pieces left it, the holes where the frame ends (E63)
    if (carries) {
      carried[0] = x
      carried[1] = y
      carried[2] = z
      carried[3] = kx
      carried[4] = ky
      carried[5] = kz
      carryBy(0.5, holes[0].at, holes[holes.length - 1].at, scale, flowZ, inertial, lift)
      x = carried[0]
      y = carried[1]
      z = carried[2]
      kx = carried[3]
      ky = carried[4]
      kz = carried[5]
    }
    let outside = z <= 0 || (z > farZ && kz > 0)
    if (orbiting && !outside) {
      // Orbit Drag takes its speed round the hole by the radians it turned, and past Jet Length it is made anew
      const ox = x - hole[0]
      const oy = y - hole[1]
      const oz = z - hole[2]
      const away = Math.sqrt(ox * ox + oy * oy + oz * oz)
      if (step.fieldViscosity > 0 && away > 1e-6) {
        const radial = (kx * ox + ky * oy + kz * oz) / away
        const ax = kx - ox / away * radial
        const ay = ky - oy / away * radial
        const az = kz - oz / away * radial
        const turned = Math.hypot(ax, ay, az) / away * livedAll
        const share = Math.max(1 - step.fieldViscosity * turned, VISCOUS_KEEP)
        kx = ox / away * radial + ax * share
        ky = oy / away * radial + ay * share
        kz = oz / away * radial + az * share
      }
      if (away > jetReach) outside = true
    }
    if (hasHole && !orbiting && expansion === 0) {
      const ox = x - hole[0]
      const oy = y - hole[1]
      const oz = z - hole[2]
      if (ox * ox + oy * oy + oz * oz > edgeSq && ox * kx + oy * ky + oz * kz > 0) outside = true
    }
    // leftSpace of step_expansion.ts: while space shrinks at Far Clock 1, what the frame brought no nearer the horizon's
    // middle rides the horizon, which takes it once it stands past it or, past the turnaround radius, once its light sent
    // back in reaches the far clock's own observer there under LEAST_CLIMB (E56, E63): from the Hubble radius from the
    // middle, or round a lone still hole where Kottler's g_tt is 0, from the hole (E61)
    if (!orbiting && expansion < 0 && step.gravityFarClock >= 1) {
      const lift = hasHole ? holes[0].lift : 0
      const centre = lift > 0 ? hole : [0, 0, step.holeDepth]
      const horizon = lift > 0 ? m.units.spaceHorizon(lift) * heavy / SHADOW_RADII : light / -expansion
      const ox = x - centre[0]
      const oy = y - centre[1]
      const oz = z - centre[2]
      const far = ox * ox + oy * oy + oz * oz
      const turn = lift > 0 ? (m.units.PHOTON_SPHERE + lift) * heavy / SHADOW_RADII : 0
      let dim = false
      if (far > turn * turn && light > 0) {
        const away = Math.sqrt(far)
        const beta = lift > 0 ? comovingOf(away, heavy, lift)[1] : 0
        const out = (kx * ox + ky * oy + kz * oz) / (away * light)
        dim = (Math.sqrt(1 + (kx * kx + ky * ky + kz * kz) / (light * light)) + out) * Math.sqrt((1 - beta) / (1 + beta)) >= 1 / m.units.LEAST_CLIMB
      }
      if ((far >= horizon * horizon || dim) && far >= (records[o] - centre[0]) ** 2 + (records[o + 1] - centre[1]) ** 2 + (records[o + 2] - centre[2]) ** 2) outside = true
    }
    if (outside) return 1
    // Its light round a pair that moves or spins reads its 4-velocity (c T, u) in the pair's coordinates in the holes'
    // own frames (F47, SPACE_OWN_END_GLSL of step_space_pair.ts and SPACE_LIGHT_GLSL of step_space_light.ts): inside a
    // floor from its speed in the frame and the hole's own clock, round a spinning hole those of the Kerr's w it kept
    // there (E66), outside one from the pair's T where the frame ends
    if (holes.length === 2 && (owned || (whirl && seenTime >= 0))) {
      let time = seenTime
      const u = [kx, ky, kz]
      const lab = [x, y, z]
      if (owned) {
        let own
        ownMotion[0] = kx
        ownMotion[1] = ky
        ownMotion[2] = kz
        if (holes[ownHole].spin > 0) {
          const { axis, size, rs } = spunOf[ownHole]
          kerrO.kerrHeld(ownAt[0] / rs, ownAt[1] / rs, ownAt[2] / rs, kx / light, ky / light, kz / light, axis[0], axis[1], axis[2], size, frameHeld)
          kerrMotion(ownAt, [kx, ky, kz], frameHeld[0], axis, size, rs, light, ownMotion)
          kerrO.kerrClock(ownAt[0] / rs, ownAt[1] / rs, ownAt[2] / rs, axis[0], axis[1], axis[2], size, frameHeld, oClock, grownOf, stillIn(ownAt[0] / rs, ownAt[1] / rs, ownAt[2] / rs))
          own = 1 / oClock[0]
        } else own = 1 / ownClock(ownAt[0], ownAt[1], ownAt[2], Math.hypot(ownAt[0], ownAt[1], ownAt[2]), kx, ky, kz, holes[ownHole].shadow)
        labSpeedOf(ownMotion, own, ownBoost, light, u)
        time = ownBoost[3] * (own + (ownBoost[0] * ownMotion[0] + ownBoost[1] * ownMotion[1] + ownBoost[2] * ownMotion[2]) / light)
        labPlace(ownAt, ownBoost, lab)
        for (let c = 0; c < 3; c++) lab[c] += holes[ownHole].at[c]
      }
      const boosts = [0, 1].map(k => pairBoostBy(pair.speeds[k], light, [0, 0, 0, 1]))
      const froms = [0, 1].map(k => ownPlace([lab[0] - holes[k].at[0], lab[1] - holes[k].at[1], lab[2] - holes[k].at[2]], boosts[k], [0, 0, 0]))
      seenFrame.fill(0)
      m.pair_metric.pairSeen(u, time, froms, boosts, [holes[0].shadow, holes[1].shadow], [holes[0].lift, holes[1].lift], holes.map(h => h.spin),
        spunOf.map(s => s.axis), light, u.map(c => c / light), seenMotion, seenFrame)
      seenLit = true
    }
    records[o] = x
    records[o + 1] = y
    records[o + 2] = z
    if (inertial) {
      records[o + 4] = kx
      records[o + 5] = ky
      records[o + 6] = kz
    }
    // and the frame it keeps it in, a moving hole's own (E67), on alpha's sign where no still hole's frame is
    // and else the root of the coordinates' clock it is on (E49)
    if (!(lift > 0)) {
      const alpha = alphaOf(records[o + 7])
      records[o + 7] = owned ? -1 - alpha : alpha + (rootOther ? ROOT_WORD : 0)
    }
    return 0
  }

  // Makes the record at `o` anew at the far end (rebirth), `how` 2 where a horizon took it (hole `k`'s), with the
  // chances of particle `i` at step `tick`
  function rebirth (records, o, how, i, tick, k) {
    const { at: centre, capture } = holes[k]
    let word = (Math.imul(i + 1, STREAMS.chance.times) ^ (Math.imul(tick + 1, STREAMS.chance.mix) + STREAMS.chance.plus + seed)) >>> 0
    const chance = () => {
      word = streamWord(STREAMS.next, word)
      return drawn(word)
    }
    let bornZ = flight < 0 ? Math.max(chance() * -flight * 6, 1) : farZ
    const endZ = bornZ
    if (expansion !== 0) bornZ = NEAREST_BIRTH + (farZ - NEAREST_BIRTH) * chance()
    // Within a still hole's turnaround radius space carries nothing (E40): one drawn there comes from the far end
    const turn = expansion !== 0 && holes[0].lift > 0 && step.gravityStrength > 0 ? (m.units.PHOTON_SPHERE + holes[0].lift) * heavy / SHADOW_RADII : 0
    let deep = bornZ - centre[2]
    let ax = 0
    let ay = 0
    let placed = false
    for (let attempt = 0; attempt < RESPAWN_TRIES; attempt++) {
      const angle = chance() * 2 * Math.PI
      const r = spawnRadius * Math.sqrt(chance())
      ax = Math.cos(angle) * r
      ay = Math.sin(angle) * r
      if (turn > 0 && Math.hypot(ax - hole[0], ay - hole[1], bornZ - hole[2]) < turn) {
        bornZ = endZ
        deep = bornZ - centre[2]
      }
      if (how < 2 || (ax - centre[0]) ** 2 + (ay - centre[1]) ** 2 + deep * deep >= capture * capture) {
        placed = true
        break
      }
    }
    if (!placed) {
      const angle = chance() * 2 * Math.PI
      const outer = Math.max(spawnRadius, capture * 2)
      const r = Math.sqrt(capture * capture + (outer * outer - capture * capture) * chance())
      ax = centre[0] + Math.cos(angle) * r
      ay = centre[1] + Math.sin(angle) * r
    }
    // its colour
    chance()
    const alpha = step.particleGlowLeast + chance() * (1 - step.particleGlowLeast)
    // its phase
    chance()
    const u = chance()
    const share = 1 + speedVariance * (SPEED_LEAST + speedTail(u, step.speedVarianceTail) * (SPEED_MOST - SPEED_LEAST))
    if (onSheet(i)) {
      sheetBirth(records, o, chance, alpha)
      return
    }
    if (inOrbit(i)) {
      orbitBirth(records, o, chance, alpha)
      return
    }
    records[o] = ax
    records[o + 1] = ay
    records[o + 2] = bornZ
    records[o + 3] = share
    records[o + 4] = 0
    records[o + 5] = 0
    records[o + 6] = -flight * share
    records[o + 7] = alpha
  }

  // A birth in orbit (orbitBirth of step_birth.ts) round the main hole, which does not spin here: in the band
  // evenly by area, held outside the capture, lifted off the equator by up to Orbit Thickness of its distance,
  // round the swirl's axis the way it turns at the speed of the circle through its place scattered by Orbit
  // Scatter, plus the hole's own speed
  function orbitBirth (records, o, chance, alpha) {
    const inner = Math.max(step.fieldOrbitRadius - 0.5 * step.fieldOrbitSpread, 0)
    const outer = Math.max(step.fieldOrbitRadius + 0.5 * step.fieldOrbitSpread, inner)
    const radii = Math.sqrt(inner * inner + (outer * outer - inner * inner) * chance())
    const dist = Math.max(radii * step.holeRadius, step.captureRadius * BIRTH_OFF_CAPTURE + BIRTH_CAPTURE_PAD)
    const angle = chance() * 2 * Math.PI
    const lift = step.fieldOrbitThick * dist * (chance() + chance() - 1)
    const scatter = 1 + step.fieldOrbitScatter * (2 * chance() - 1)
    const [sx, sy, sz] = swirl
    const pick = Math.abs(sx) < 0.9 ? [1, 0, 0] : [0, 1, 0]
    let fx = sy * pick[2] - sz * pick[1]
    let fy = sz * pick[0] - sx * pick[2]
    let fz = sx * pick[1] - sy * pick[0]
    const fl = Math.hypot(fx, fy, fz)
    fx /= fl
    fy /= fl
    fz /= fl
    const cx = sy * fz - sz * fy
    const cy = sz * fx - sx * fz
    const cz = sx * fy - sy * fx
    const c = Math.cos(angle) * dist
    const s = Math.sin(angle) * dist
    const px = (fx * c + cx * s - sx * lift) * unit
    const py = (fy * c + cy * s - sy * lift) * unit
    const pz = (fz * c + cz * s - sz * lift) * unit
    const away = Math.hypot(px, py, pz)
    // round = normalize(cross(-from, swirl)) * orbitSense
    let rx = -(py * sz - pz * sy)
    let ry = -(pz * sx - px * sz)
    let rz = -(px * sy - py * sx)
    const rl = Math.hypot(rx, ry, rz)
    rx *= step.orbitSense / rl
    ry *= step.orbitSense / rl
    rz *= step.orbitSense / rl
    const pull = pullAt(away, heavy)
    const newton = away * pull
    const term = light > 0 ? 3 * step.gravityRelativity * newton / (light * light) : 0
    // Round a spin, the speed that holds Carter's R still at its birth (orbitSpeed of step_kerr.ts; kerrSpeed of
    // orbit_age.ts, to the doubles' precision)
    const speed = (spinSize > 0 ? orbitSpeedAt(px, py, pz, rx, ry, rz, away) : Math.sqrt(newton / Math.max(1 - term, 0.1))) * scatter
    records[o] = hole[0] + px
    records[o + 1] = hole[1] + py
    records[o + 2] = hole[2] + pz
    records[o + 3] = 0
    records[o + 4] = rx * speed + step.holeVelX
    records[o + 5] = ry * speed + step.holeVelY
    records[o + 6] = rz * speed + step.holeVelZ
    // Its speed is beside the hole: in a growing space kept so, in the hole's static frame (E40)
    records[o + 7] = step.holeLift > 0 ? -1 - alpha : alpha
  }

  // Matter on the sheet (stepSheet and sheetFall of step_sheet.ts) round one hole that does not spin: its place
  // and speed in the main hole's equator in the hole's radii, the pull and Far Clock's pace in that measure, the
  // well's bottom that takes it, Orbit Drag by the frames' radians and the escape that makes it anew
  const onSheet = i => sheets && drawn(streamWord(STREAMS.sheet, i)) < step.ride
  const SHEET_SHARE = -2
  // The most pieces of a 60 Hz frame, the share of its room a piece carries it and the least of its distance its
  // room round a spin is (SHEET_STEPS, SHEET_PIECE and SHEET_ROOM of the step's text)
  const SHEET_STEPS = sheets ? sheetNumber(m, 'SHEET_STEPS') : 0
  const SHEET_PIECE = sheets ? sheetNumber(m, 'SHEET_PIECE') : 0
  const SHEET_ROOM = sheets ? sheetNumber(m, 'SHEET_ROOM') : 0
  const R = Math.max(step.holeRadius, 1e-6)
  const sheetLight = m.particle_simulation.fieldLight(step) / R
  const sheetPull = r => edge / R / step.holeMass * Math.pow(step.holeMass / Math.max(r, 1e-6), n)
  const bottom = sheets ? m.orbit_age.sheetBottom(step) : 0
  const escape = m.orbit_age.SHEET_ESCAPE * Math.max(step.gridRideReach, 3)
  // Round the spin's part along the sheet's normal (sheetSpin, sheetFall of step_sheet.ts): Kerr's law in its
  // equator, from kerr_orbit.ts, the twins of the step's kerrHeld, kerrPull, kerrTurn and kerrClock. Each piece
  // opens with the body's constants as the kick before left it, which its pull, its turn about the normal and its
  // clock read, and closes with the turn and the pull of those constants
  const normal = step.sheet.equator
  const sheetSpin = step.spinRight * normal[6] - step.spinUp * normal[7] - step.spinToward * normal[8]
  const kerr = m.kerr_orbit
  const sheetRs = step.holeMass / SHADOW_RADII
  const axisZ = sheetSpin < 0 ? -1 : 1
  const sheetSpinSize = Math.abs(sheetSpin)
  const kHeld = new Float64Array(4)
  const kShares = new Float64Array(3)
  const kTurn = new Float64Array(2)
  const kClock = new Float64Array(2)
  // Frame Drag's share of the turn of space, steepened by Drag Falloff (dragAt of step_kerr.ts)
  const dragAt = (away, shadow) => step.frameDragFalloff === 0 ? step.frameDrag : step.frameDrag * Math.pow(shadow / Math.max(away, shadow / SHADOW_RADII), step.frameDragFalloff)
  // spunPull of step_kerr.ts in the plane (its part along the axis lies across it), into `force`
  const force = [0, 0]
  function spunPull (x, y, away, push) {
    kerr.kerrPull(x / sheetRs, y / sheetRs, 0, 0, 0, axisZ, sheetSpinSize, kHeld, kShares)
    const newton = sheetPull(away) / away
    const share = 1 + step.gravityRelativity * kShares[0] + push * kShares[1]
    force[0] = -x * share * newton
    force[1] = -y * share * newton
  }
  function stepSheetKerr (records, o, scale) {
    let x = records[o]
    let y = records[o + 1]
    let vx = records[o + 4]
    let vy = records[o + 5]
    let fromX = x
    let fromY = y
    let closing = 0
    let span = 0
    let opened = false
    let turning = 0
    let left = scale
    const pieces = Math.ceil(SHEET_STEPS * Math.max(scale, 1))
    for (let i = 0; i <= pieces; i++) {
      const mx = x - fromX
      const my = y - fromY
      const moveSq = mx * mx + my * my
      const along = moveSq > 0 ? Math.min(Math.max(-(fromX * mx + fromY * my) / moveSq, 0), 1) : 0
      if ((fromX + mx * along) ** 2 + (fromY + my * along) ** 2 < bottom * bottom) return 2
      // The turn the piece owes: the half its start gave and the half its end gives, with the constants it opened with
      if (opened) {
        const away = Math.hypot(x, y)
        kerr.kerrTurn(x / sheetRs, y / sheetRs, 0, 0, 0, axisZ, sheetSpinSize, kHeld, kTurn)
        const angle = axisZ * (turning + (dragAt(away, step.holeMass) * kTurn[0] + step.gravityRelativity * kTurn[1]) * (sheetLight / sheetRs) * 0.5 * span)
        const c = Math.cos(angle)
        const s = Math.sin(angle)
        const nx = x * c - y * s
        const ny = x * s + y * c
        x = nx
        y = ny
        const wx = vx * c - vy * s
        const wy = vx * s + vy * c
        vx = wx
        vy = wy
      }
      const near = Math.max(Math.hypot(x, y), 1e-6)
      if (opened) {
        spunPull(x, y, near, dragAt(near, step.holeMass) * (1 + step.frameDragFalloff / 3))
        vx += force[0] * closing
        vy += force[1] * closing
      }
      if (left <= 0) break
      // The next piece opens with the constants the kick left
      kerr.kerrHeld(x / sheetRs, y / sheetRs, 0, vx / sheetLight, vy / sheetLight, 0, 0, 0, axisZ, sheetSpinSize, kHeld)
      const drag = dragAt(near, step.holeMass)
      spunPull(x, y, near, drag * (1 + step.frameDragFalloff / 3))
      const fx = force[0]
      const fy = force[1]
      kerr.kerrTurn(x / sheetRs, y / sheetRs, 0, 0, 0, axisZ, sheetSpinSize, kHeld, kTurn)
      const rate = (drag * kTurn[0] + step.gravityRelativity * kTurn[1]) * (sheetLight / sheetRs)
      const turnSpeed = Math.abs(rate) * near
      // Its room: its distance from the horizon, no less than SHEET_ROOM of its distance from the hole
      const room = Math.max(near - sheetRs * m.units.horizonRadius(sheetSpinSize), SHEET_ROOM * near)
      let piece = left
      span = 0
      for (let j = 0; j <= (step.gravityFarClock > 0 ? 2 : 0); j++) {
        const ux = vx + fx * 0.5 * span
        const uy = vy + fy * 0.5 * span
        const tx = x + ux * 0.5 * span
        const ty = y + uy * 0.5 * span
        let pace = 1
        if (step.gravityFarClock > 0) {
          kerr.kerrClock(tx / sheetRs, ty / sheetRs, 0, 0, 0, axisZ, sheetSpinSize, kHeld, kClock, grownOf, false)
          pace = 1 + (kClock[0] - 1) * step.gravityFarClock
        }
        if (j === 0) {
          const fast = Math.max(Math.hypot(vx, vy), Math.sqrt(Math.hypot(fx, fy) * near), turnSpeed)
          const bound = SHEET_PIECE * room / Math.max(fast * pace, 1e-6)
          if (i < pieces - 1) piece = Math.min(left, bound)
        }
        span = piece * pace
      }
      vx += fx * 0.5 * span
      vy += fy * 0.5 * span
      fromX = x
      fromY = y
      x += vx * span
      y += vy * span
      closing = 0.5 * span
      turning = rate * 0.5 * span
      opened = true
      left -= piece
    }
    const r = Math.hypot(x, y)
    if (r > escape) return 1
    if (step.fieldViscosity > 0 && r > 1e-6) {
      const radial = (vx * x + vy * y) / r
      const ax = vx - x / r * radial
      const ay = vy - y / r * radial
      const share = Math.max(1 - step.fieldViscosity * Math.hypot(ax, ay) / r * scale, VISCOUS_KEEP)
      vx = x / r * radial + ax * share
      vy = y / r * radial + ay * share
    }
    records[o] = x
    records[o + 1] = y
    records[o + 4] = vx
    records[o + 5] = vy
    return 0
  }
  function stepSheet (records, o, scale) {
    if (sheetSpin !== 0) return stepSheetKerr(records, o, scale)
    let x = records[o]
    let y = records[o + 1]
    let vx = records[o + 4]
    let vy = records[o + 5]
    let fromX = x
    let fromY = y
    let closing = 0
    let left = scale
    const pieces = Math.ceil(SHEET_STEPS * Math.max(scale, 1))
    for (let i = 0; i <= pieces; i++) {
      // The well's bottom takes what the last move carried within it
      const mx = x - fromX
      const my = y - fromY
      const moveSq = mx * mx + my * my
      const along = moveSq > 0 ? Math.min(Math.max(-(fromX * mx + fromY * my) / moveSq, 0), 1) : 0
      if ((fromX + mx * along) ** 2 + (fromY + my * along) ** 2 < bottom * bottom) return 2
      const r = Math.max(Math.hypot(x, y), 1e-6)
      const momentum = x * vy - y * vx
      const pull = sheetPull(r) * (step.gravityRelativity <= 0 || sheetLight <= 0 ? 1 : 1 + 3 * step.gravityRelativity * momentum * momentum / Math.max(sheetLight * sheetLight * r * r, 1e-6)) / r
      // and in a growing space the growth's push, H^2 r, a 60 Hz frame (stepSheet, E40)
      const sheetPush = step.holeLift > 0 ? expansion * expansion : 0
      const fx = -x * (pull - sheetPush)
      const fy = -y * (pull - sheetPush)
      vx += fx * closing
      vy += fy * closing
      if (left <= 0) break
      let piece = left
      let span = 0
      for (let j = 0; j <= (step.gravityFarClock > 0 ? 2 : 0); j++) {
        const ux = vx + fx * 0.5 * span
        const uy = vy + fy * 0.5 * span
        const tx = x + ux * 0.5 * span
        const ty = y + uy * 0.5 * span
        const away = Math.hypot(tx, ty)
        const pace = step.gravityFarClock > 0 ? 1 + (ownClock(tx, ty, 0, Math.max(away, bottom), ux * R * unit, uy * R * unit, 0, step.holeMass, step.holeLift) - 1) * step.gravityFarClock : 1
        if (j === 0) {
          const fast = Math.max(Math.hypot(vx, vy), Math.sqrt(Math.hypot(fx, fy) * r))
          const bound = SHEET_PIECE * r / Math.max(fast * pace, 1e-6)
          if (i < pieces - 1) piece = Math.min(left, bound)
        }
        span = piece * pace
      }
      vx += fx * 0.5 * span
      vy += fy * 0.5 * span
      fromX = x
      fromY = y
      x += vx * span
      y += vy * span
      closing = 0.5 * span
      left -= piece
    }
    const r = Math.hypot(x, y)
    if (r > escape) return 1
    if (step.fieldViscosity > 0 && r > 1e-6) {
      const radial = (vx * x + vy * y) / r
      const ax = vx - x / r * radial
      const ay = vy - y / r * radial
      const share = Math.max(1 - step.fieldViscosity * Math.hypot(ax, ay) / r * scale, VISCOUS_KEEP)
      vx = x / r * radial + ax * share
      vy = y / r * radial + ay * share
    }
    records[o] = x
    records[o + 1] = y
    records[o + 4] = vx
    records[o + 5] = vy
    return 0
  }
  // A birth on the sheet (sheetBorn and orbitBirth of step_birth.ts): evenly in radius over its band, round
  // the hole the way Orbital Force turns at Sheet Orbit of the circle's speed, scattered by Orbit Scatter
  function sheetBirth (records, o, chance, alpha) {
    const inner = Math.max(step.sheetLastOrbit / SHADOW_RADII, bottom * BIRTH_OFF_WELL)
    const outer = Math.max(step.gridRideReach, inner * BIRTH_BAND_LEAST)
    const r = inner + (outer - inner) * chance()
    const angle = chance() * 2 * Math.PI
    const scatter = 1 + step.fieldOrbitScatter * (2 * chance() - 1)
    const ox = Math.cos(angle)
    const oy = Math.sin(angle)
    const newton = r * sheetPull(r)
    const term = sheetLight > 0 ? 3 * step.gravityRelativity * newton / (sheetLight * sheetLight) : 0
    // Round a spin, Kerr's circle in its equator (orbitSpeed of step_kerr.ts), going with the spin where the birth
    // turns the way it does: round the normal's other way at Orbit Sense 1
    const circle = sheetSpin !== 0 ? sheetLight * kerr.circleSpeed(r / sheetRs, sheetSpin * -step.orbitSense) : Math.sqrt(newton / Math.max(1 - term, 0.1))
    const speed = circle * step.gridRideOrbit * scatter
    records[o] = ox * r
    records[o + 1] = oy * r
    records[o + 2] = 0
    records[o + 3] = SHEET_SHARE
    records[o + 4] = oy * step.orbitSense * speed
    records[o + 5] = -ox * step.orbitSense * speed
    records[o + 6] = 0
    records[o + 7] = alpha
  }

  // Where among a past's steps particle i is born in orbit (ownBirth of step_chance.ts)
  const ownBirth = i => drawn(streamWord(STREAMS.birth, i))
  // The marks of a past run in passes on the flight's speed share, and the shares they stand below and from
  // (step_birth.ts)
  const { STREAM_WAITS, STREAM_KEPT, STREAM_WAITS_BELOW, STREAM_KEPT_FROM } = m.step_birth

  const model = {
    // Runs `steps` steps of `scale` frames over the first `count` records, their numbers from `tick` on. With
    // `spread`, as in a past: matter of the flight in a slot of orbit stands until its own step of the `spread`
    // steps numbered from `spreadFrom` on (orbitWaits of step_birth.ts). With `redrawSpan`, as in a past run in
    // passes (redrawStands, redrawStand and redrawWaits of step_birth.ts): `redrawPasses` passes of that many steps from the
    // step numbered `redrawFrom` on, in which the flight's matter marked as waiting is born at its own step of
    // each pass, waits again where its cycle ends, and stands once a pass ends with it still going; the last
    // step takes the marks away. `born`, when given, is told the number of each particle made anew, `rushes` of
    // each whose step of the flight or of orbit round a spin took its last piece past its bound (the step's
    // rushed), and `took` of each one stepped and the rounds its loop ran, its pieces and the round that closes
    // the last: what a card pays for a group of its threads is the most among them. The records from `newbornFrom`
    // on are newborn at the first step, made where the pair stood still (the frame's step after a past: the step's
    // s_newbornFrom, 0 for a field made anew). `space`, when given, is told each one's speed against space's own
    // observer, gamma v / c, where it ends a step counted beside space's own round a pair (w h w = (gamma v)^2);
    // `lived` of the own time each one of the flight that its step kept counted, over the step's far time; `seen` of
    // the motion its light reads where it ends a step round a pair that moves or spins (F47: pairSeen of
    // pair_metric.ts, in light's speed in the camera's frame) and the turn of the observers beside a spinning hole
    // (framed's `frame`), two arrays the model writes again, where it reads them; `whirls` of the w each one's first
    // round made of its u and the w it ended the step with, where it counted its speed beside space's own (null where
    // not), two arrays the model writes again (E49). With
    // `from`, the records from that one to `count` alone: a body is stepped by its own record, number, step and seed,
    // so its steps are the same bits whichever others are run beside it
    run (records, count, steps, scale, tick = 0, { spreadFrom = 0, spread = 0, born = null, rushes = null, took = null, space = null, lived = null, redrawFrom = 0, redrawSpan = 0, redrawPasses = 0, newbornFrom = Infinity, from = 0, seen = null, whirls = null } = {}) {
      // Steps of another length than the frame's round a pair that moves are a past the card never steps: its past
      // stands the pair still (`past`), and a frame moves it by the frame's own length (E58)
      if (pairStirs && scale !== step.frameScale) throw new Error(`the step's model ran ${scale} frames a step round a moving pair, whose frame is ${step.frameScale}: a past round a pair is run with \`past\``)
      for (let s = 0; s < steps; s++) {
        for (let i = from, o = from * RECORD; i < count; i++, o += RECORD) {
          newborn = s === 0 && i >= newbornFrom
          if (spread > 0 && records[o + 3] > 0 && (onSheet(i) || inOrbit(i)) && tick + s - spreadFrom + 1 < ownBirth(i) * spread) continue
          if (redrawSpan > 0 && records[o + 3] > 0 && !onSheet(i) && !inOrbit(i)) {
            const since = tick + s - redrawFrom
            const pass = Math.floor(since / redrawSpan)
            const at = since - pass * redrawSpan
            const lastPass = pass + 1 >= redrawPasses
            const last = lastPass && at + 1 === redrawSpan
            // Still going as the next pass opens, it is kept
            if (records[o + 3] >= STREAM_WAITS_BELOW && records[o + 3] < STREAM_KEPT_FROM && at === 0 && pass > 0) records[o + 3] *= STREAM_KEPT
            if (records[o + 3] >= STREAM_KEPT_FROM) {
              if (last) records[o + 3] *= STREAM_WAITS
              continue
            }
            if (records[o + 3] < STREAM_WAITS_BELOW) {
              // Its own step of the pass, drawn anew each pass (redrawStep), from the pass numbered from the seed times
              // the golden ratio's word, as the card's u_redrawFrom (stepOnce of field_feedback.ts). Numbered from the
              // pass plus the seed, seed s + 1 drew the passes of seed s one pass on: seeds 1 to 6 left 1 800 bodies
              // in 1 260 states, and the six added read a field's noise as 1.36 times its spread (E55, 12.12.2026)
              const own = Math.min(Math.floor(drawn(streamWordBy(STREAMS.redraw, i, streamWord(STREAMS.seed, seed) + redrawFrom + pass)) * redrawSpan), redrawSpan - 1)
              if (last || at === own) {
                rebirth(records, o, 1, i, tick + s, 0)
                if (born) born(i)
              }
              continue
            }
            rushed = false
            ran = 0
            const how = stepOne(records, o, scale, i)
            if (how > 0 && !lastPass) records[o + 3] *= STREAM_WAITS
            else if (how > 0) {
              rebirth(records, o, how, i, tick + s, how === 2 ? takenBy : 0)
              if (born) born(i)
            }
            if (rushed && rushes) rushes(i)
            if (took) took(i, ran)
            continue
          }
          // A slot of the sheet is the sheet's before it is in orbit; what its slot is not is made anew
          const sheetPlace = records[o + 3] === SHEET_SHARE
          rushed = false
          ran = 0
          spaceSpeed = -1
          seenLit = false
          seenTime = -1
          wEnded = false
          wOpened = false
          const how = onSheet(i) !== sheetPlace ? 1 : sheetPlace ? stepSheet(records, o, scale) : stepOne(records, o, scale, i)
          if (how > 0) {
            rebirth(records, o, how, i, tick + s, how === 2 ? takenBy : 0)
            if (born) born(i)
          }
          if (rushed && rushes) rushes(i)
          if (took) took(i, ran)
          if (space && how === 0 && spaceSpeed >= 0) space(i, spaceSpeed)
          if (seen && how === 0 && seenLit) seen(i, seenMotion, seenFrame)
          if (whirls && how === 0) whirls(i, wOpened ? wOpen : null, wEnded ? wEnd : null)
          if (lived && how === 0 && !sheetPlace) lived(i, livedLast / scale)
        }
      }
    }
  }

  const { run } = model
  return {
    // As the model's own run, a long one read from a kept run where one stands
    run (records, count, steps, scale, tick = 0, how = {}) {
      const { spreadFrom = 0, spread = 0, redrawFrom = 0, redrawSpan = 0, redrawPasses = 0, newbornFrom = Infinity, from = 0, ...told } = how
      if ((count - from) * steps < KEPT_FROM || Object.keys(told).length > 0 || !(records instanceof Float64Array)) return run(records, count, steps, scale, tick, how)
      const numbers = {
        laid: fieldsNamed('step_model', laid), step: fieldsNamed('step_model', step), spawnRadius, speedVariance, fine, seed, turns, past,
        count, steps, scale, tick, spreadFrom, spread, redrawFrom, redrawSpan, redrawPasses, newbornFrom, from
      }
      keptWork('step_model', numbers, [records.subarray(from * RECORD, count * RECORD)], () => run(records, count, steps, scale, tick, how))
    },
    // Runs the records from `from` to `count` until each has been made anew once, `most` steps at most, and tells in
    // `bornAt` (an Int32Array over all of them) the steps each had taken by then, 0 for one still going: the records
    // of those still going are left as they stand after `most`. Kept as a long run is
    runUntilBorn (records, count, most, scale, bornAt, { from = 0 } = {}) {
      const numbers = {
        laid: fieldsNamed('step_model', laid), step: fieldsNamed('step_model', step), spawnRadius, speedVariance, fine, seed, turns, past, count, most, scale, from, untilBorn: true
      }
      keptWork('step_model', numbers, [records.subarray(from * RECORD, count * RECORD), bornAt.subarray(from, count)], () => {
        let left = count - from
        for (let s = 0; s < most && left > 0; s++) {
          run(records, count, 1, scale, s, {
            from, born: i => {
              if (bornAt[i] > 0) return
              bornAt[i] = s + 1
              left--
            }
          })
        }
      })
    }
  }
}
