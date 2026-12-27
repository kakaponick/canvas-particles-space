// A shape the field gathers into (Shape): its own numbers, which go up in u_shape and are named here once
// (SHAPE), and the loop of a particle a shape holds, stepShape, which field_step.ts joins. Which particles a
// shape takes, and where along its curve, is step_claim.ts
import { FLOW_METRES_OFF, metresOnScreen } from './flows'
import type { SimulationSettings } from './simulation_presets'
import { SHAPE_SIDE, type ShapeTable } from './shape_spec'
import { STREAMS, streamGlsl } from './step_chance'
import { packed } from './step_numbers'

// A shape the field gathers into, as a step reads it: the scene lays it (layShape) and hands it to the step's
// runner beside the step's own numbers. The step takes it
// in vec4s of its own (u_shape) rather than in its numbers, which a card keeps a whole vec4 apiece
export interface ShapeStep {
  // The share of the field held by the shape this step (Shape times Shape Share; 0 leaves the rest unread)
  held: number
  // How many particles the field has, which a shape of places in space hands its places out by (placeRank in
  // step_claim.ts)
  field: number
  // The share it holds at Shape 1 (Shape Share), which a gather comes to hold
  share: number
  // The two shapes' places (shape_table.ts), null for the field
  a: ShapeTable | null
  b: ShapeTable | null
  // How far from A to B, how far the particles take turns at it, and how far each one's place in B leaves
  // its share of the way along the shape
  morph: number
  stagger: number
  shuffle: number
  // The shape's middle on the screen and CSS pixels to its height there, at the black hole's depth; the
  // cosine and sine of its turn
  centerX: number
  centerY: number
  scale: number
  turnCos: number
  turnSin: number
  // The spring that draws a particle to its place: its own rate in radians per 60 Hz frame and its damping
  // ratio (1: no overshoot)
  rate: number
  damping: number
  // A particle's scatter round its place, the radius of its circle and that circle's turns a second, the
  // first two in the shape's height; the scene's clock at the step before, where the circle was then
  spread: number
  stir: number
  stirRate: number
  timeBefore: number
  // How far it turns to face the camera as the camera stands
  face: number
  // Its depth as a share of the black hole's; how far a particle's circle and its pace spread round Stir
  // and Stir Rate, as shares of them; the share of the particles that circle clockwise on the screen
  depth: number
  stirSpread: number
  stirRateSpread: number
  clockwise: number
  // How far round its box the shape claims particles, and the core of its pull, beyond which the pull falls
  // with distance as a hole's does, both in its height
  reach: number
  core: number
}

export function createShapeStep (): ShapeStep {
  return {
    held: 0,
    field: 0,
    share: 0,
    a: null,
    b: null,
    morph: 0,
    stagger: 0,
    shuffle: 0,
    centerX: 0,
    centerY: 0,
    scale: 1,
    turnCos: 1,
    turnSin: 0,
    rate: 0,
    damping: 1,
    spread: 0,
    stir: 0,
    stirRate: 0,
    timeBefore: 0,
    face: 0,
    depth: 1,
    stirSpread: 0,
    stirRateSpread: 0,
    clockwise: 0.5,
    reach: 1,
    core: 1
  }
}

// A shape's spring rate times Gather: a particle that sets out at rest stands within 2% of its place once
// Gather is over, with no bounce ((1 + 6) e^-6)
const SHAPE_SETTLE = 6

/**
 * Lays the shape a frame's step takes from the settings (a stage of advance in scene.ts calls it): `a` and `b`
 * the places the slots show (null for none), laid on the screen at the black hole's depth, its height a share
 * of the frame's or, with Metres on, so many metres of a frame Frame Size wide, and its particles drawn to
 * their places by a spring that settles in Gather.
 */
export function layShape (
  shape: ShapeStep, state: SimulationSettings, a: ShapeTable | null, b: ShapeTable | null,
  viewportWidth: number, viewportHeight: number, time: number, dt: number
) {
  shape.a = a
  shape.b = b
  shape.held = a || b ? state.shape * state.shapeShare : 0
  shape.field = state.numParticles
  shape.share = state.shapeShare
  shape.morph = state.shapeMorph
  shape.stagger = state.shapeStagger
  shape.shuffle = state.shapeShuffle
  shape.centerX = state.shapeX * viewportWidth
  shape.centerY = state.shapeY * viewportHeight
  shape.scale = state.shapeMetres > FLOW_METRES_OFF
    ? metresOnScreen(state.shapeMetres, state.frameMetres, Math.min(viewportWidth, viewportHeight))
    : state.shapeSize * viewportHeight
  const turn = state.shapeTurn * Math.PI / 180
  shape.turnCos = Math.cos(turn)
  shape.turnSin = Math.sin(turn)
  shape.rate = SHAPE_SETTLE / (state.shapeGather * 60)
  shape.damping = 1 - state.shapeBounce
  shape.spread = state.shapeSpread
  shape.stir = state.shapeStir
  shape.stirRate = state.shapeStirRate
  shape.timeBefore = time - dt
  shape.face = state.shapeFace
  shape.depth = state.shapeDepth
  shape.stirSpread = state.shapeStirSpread
  shape.stirRateSpread = state.shapeStirRateSpread
  shape.clockwise = state.shapeStirClockwise
  shape.reach = state.shapeReach
  shape.core = state.shapeCore
}

// A shape's numbers, u_shape, as the step and the census of the field round the shape read them, in the
// order they go up
const SHAPE = packed('u_shape', 'shape', [
  // The share of the field it holds (0: none), how far from A to B, how far the particles take turns at it,
  // how far a particle's place in B leaves its share of the way
  'held', 'morph', 'stagger', 'shuffle',
  // Its middle on the screen and CSS pixels to its height there, how far it faces the camera
  'centerX', 'centerY', 'scale', 'face',
  // Its turn's cosine and sine, the spring's rate in radians per 60 Hz frame and its damping
  'turnCos', 'turnSin', 'rate', 'damping',
  // The scatter and the circle's radius in its height, the circle's turns a second, the scene's clock at the
  // step before
  'spread', 'stir', 'stirRate', 'timeBefore',
  // How many places A and B hold (0: the field) and the side of the square each place stands for, in its
  // height
  'countA', 'countB', 'cellA', 'cellB',
  // Its depth as a share of the hole's, the spreads of the circle's radius and its pace, the share that
  // circles clockwise
  'depth', 'stirSpread', 'stirRateSpread', 'clockwise',
  // Reach, the widths of A's and B's boxes, and the core of its pull, all in its height
  'reach', 'wideA', 'wideB', 'core',
  // The share it held and how far from A to B it stood at the step before, the share it holds at Shape 1
  // (Shape Share), and how many particles the field has
  'heldBefore', 'morphBefore', 'share', 'field'
])
// The floats u_shape takes
export const SHAPE_FLOATS = SHAPE.floats
// u_shape as a shader that reads a shape's numbers declares it, and each number by its name (shape_<name>)
export const SHAPE_NUMBERS_GLSL = SHAPE.glsl

/**
 * Writes a shape's numbers into `out`, SHAPE_FLOATS floats, for u_shape: the shape as this step takes it,
 * and the share it held and how far from A to B it stood at the step before.
 */
export function fillShape (out: Float32Array, shape: ShapeStep, heldBefore: number, morphBefore: number) {
  const at = SHAPE.slot
  out[at.held] = shape.held
  out[at.morph] = shape.morph
  out[at.stagger] = shape.stagger
  out[at.shuffle] = shape.shuffle
  out[at.centerX] = shape.centerX
  out[at.centerY] = shape.centerY
  out[at.scale] = shape.scale
  out[at.face] = shape.face
  out[at.turnCos] = shape.turnCos
  out[at.turnSin] = shape.turnSin
  out[at.rate] = shape.rate
  out[at.damping] = shape.damping
  out[at.spread] = shape.spread
  out[at.stir] = shape.stir
  out[at.stirRate] = shape.stirRate
  out[at.timeBefore] = shape.timeBefore
  out[at.countA] = shape.a ? shape.a.count : 0
  out[at.countB] = shape.b ? shape.b.count : 0
  out[at.cellA] = shape.a ? shape.a.cell : 0
  out[at.cellB] = shape.b ? shape.b.cell : 0
  out[at.depth] = shape.depth
  out[at.stirSpread] = shape.stirSpread
  out[at.stirRateSpread] = shape.stirRateSpread
  out[at.clockwise] = shape.clockwise
  out[at.reach] = shape.reach
  out[at.wideA] = shape.a ? shape.a.aspect : 1
  out[at.wideB] = shape.b ? shape.b.aspect : 1
  out[at.core] = shape.core
  out[at.heldBefore] = heldBefore
  out[at.morphBefore] = morphBefore
  out[at.share] = shape.share
  out[at.field] = shape.field
}

// The loop of what a shape holds. It reads what a shape claims (SHAPE_SPOT_GLSL of step_claim.ts, which
// declares u_shape) and seenStroke (step_stroke.ts)
export const SHAPE_GLSL = `  uniform highp sampler2D u_shapePoints;  // the places of A in its first half of rows, of B in its second
  // The shape's places a row of their texture (shape_table.ts)
  const int SHAPE_SIDE = ${SHAPE_SIDE};

  // ---- A shape the field gathers into (Shape) ----
  // A share of the field round a shape, chosen by each particle's own number, leaves the field's laws for a
  // place in the shape (Shape A, Shape B) and is pulled there as toward a hole, the pull falling with
  // distance by Pull Falloff, until within its core a damped spring settles it. The shape claims a particle
  // where it stands as it comes to hold it, and only within Reach of it as the viewer sees it (shapeSpot,
  // main): its rank along the shape's curve
  // (shape_table.ts lays the places along a Hilbert curve) is its own spot's, so the shape takes the matter
  // nearest it and each particle the place nearest along the curve to where it stood. Its place is
  // scattered over the square of the shape that place stands for and by Spread, and a morph moves it from
  // its place in A to its place in B. Places in space are handed out by the particles' numbers instead, whatever
  // the camera sees (placeRank in step_claim.ts). It runs a small circle round its place (Stir) that the pull does not
  // see, since what stands still draws nothing; let go, it goes back to the field's laws where it stands,
  // with its speed share kept, and its claim with it.

  // The place of rank "rank" (0 to 1) along a shape's curve, slot 0 for A and 1 for B, in the shape's height:
  // across, down and away
  vec3 shapePlace (float rank, float count, int slot) {
    int index = min(int(rank * count), int(count) - 1);
    return texelFetch(u_shapePoints, ivec2(index % SHAPE_SIDE, index / SHAPE_SIDE + slot * SHAPE_SIDE), 0).xyz;
  }

  // The loop of a particle the shape holds. It is pulled to its place as by a damped spring whose motion is
  // worked out exactly over the step, so it is the same at any frame rate: from x0 off its place at speed v0,
  // after t frames it is e^(-zeta w t) (x0 cos(wd t) + (v0 + zeta w x0) sin(wd t) / wd) off it,
  // wd = w sqrt(1 - zeta^2). Within the core w is the rate Gather gives; beyond it w falls so the pull, w^2
  // times the distance, falls as a hole's does with Pull Falloff, and the step takes w as it stands at the
  // step's start. The flight, the holes and the horizon leave it alone. It writes its stroke into "did"
  void stepShape (float mine, inout Stepped did) {
    uint id = uint(gl_VertexID);
    // Its rank is its claim's; in B it is moved along the curve by up to Shuffle of it
    float rankA = rankOf(look);
    float rankB = fract(rankA + shape_shuffle * drawn(${streamGlsl(STREAMS.shuffle, 'id')}));
    uint word = ${streamGlsl(STREAMS.scatter, 'id')};
    vec2 inCell = vec2(nextOf(word), nextOf(word)) - 0.5;
    vec3 scatter = (vec3(nextOf(word), nextOf(word), nextOf(word)) + vec3(nextOf(word), nextOf(word), nextOf(word)) - 1.0) * shape_spread;
    // Its circle: Stir and Stir Rate, each spread round its own by its Spread, clockwise on the screen below
    // Stir Clockwise
    float circle = shape_stir * (1.0 + shape_stirSpread * (2.0 * nextOf(word) - 1.0));
    float pace = shape_stirRate * (1.0 + shape_stirRateSpread * (2.0 * nextOf(word) - 1.0)) * (nextOf(word) < shape_clockwise ? 1.0 : -1.0);
    float phase = nextOf(word);
    vec3 local = vec3(0.0);
    if (shape_countA > 0.0) local = shapePlace(rankA, shape_countA, 0) + vec3(inCell * shape_cellA, 0.0);
    if (shape_countB > 0.0) {
      vec3 inB = shapePlace(rankB, shape_countB, 1) + vec3(inCell * shape_cellB, 0.0);
      local = shape_countA > 0.0 ? mix(local, inB, mine) : inB;
    }
    local += scatter;
    vec3 middle;
    mat3 frame;
    shapeFrame(u_pose[0], u_pose[1], u_pose[2], middle, frame);
    vec3 was = place.xyz;
    vec3 speed = drift.xyz;
#if STEP_SYSTEM
    // (a record's speed is kept beside the holes' centre, step_system.ts, and the shape stands in the scene)
    speed += systemBegan();
#endif
    // A shape that faces a camera that moves carries its particles along: where a particle stood in the
    // frame the camera before faced and its speed are carried into the frame this one faces, so the spring
    // sees only the particle's own motion in the shape and the shape keeps up with the camera
    vec3 carried = was;
    // A unit of the shape's height in the scene, at its depth
    float unit = shape_scale * s_holeDepth * shape_depth / s_focal;
    if (shape_face > 0.0) {
      vec3 middleWas;
      mat3 frameWas;
      shapeFrame(u_poseFrom[0], u_poseFrom[1], u_poseFrom[2], middleWas, frameWas);
      // A frame turned only part of the way to a camera behind it can fold flat: such a one carries nothing
      if (abs(determinant(frameWas)) > 0.001 * unit * unit * unit) {
        mat3 carry = frame * inverse(frameWas);
        carried = middle + carry * (was - middleWas);
        speed = carry * speed;
      }
    }
    vec3 home = middle + frame * local;
    float turnNow = TWO_PI * fract(pace * s_time + phase);
    float turnWas = TWO_PI * fract(pace * shape_timeBefore + phase);
    vec3 circleNow = (frame[0] * cos(turnNow) + frame[1] * sin(turnNow)) * circle;
    vec3 circleWas = (frame[0] * cos(turnWas) + frame[1] * sin(turnWas)) * circle;

    vec3 off = carried - circleWas - home;
    float t = s_frameScale;
    float rate = shape_rate;
    float zeta = shape_damping;
    // Beyond the core the pull falls as (core / distance)^falloff of the spring's at the core, the distance
    // taken where the viewer sees the particle on the shape's plane, as the shape reaches it (shapeSpot): one
    // far behind its place but seen on it comes up out of the depth at the spring's pace
    float core = shape_core * unit;
    vec3 seenMiddle;
    mat3 seenFrame;
    seenShape(middle, frame, seenMiddle, seenFrame);
    vec4 onShape = ontoShape(seenAt(carried - circleWas), seenMiddle, seenFrame);
    // Places in space (a cell of 0) lie off that plane, so there the distance is the way itself
    float apart = onShape.w > 0.0 && !shapeInSpace() ? length(onShape.xyz - seenAt(home)) : length(off);
    if (apart > core) rate *= pow(core / apart, 0.5 * (s_gravityFalloff + 1.0));
    float decay = exp(-zeta * rate * t);
    float ringing = rate * sqrt(max(1.0 - zeta * zeta, 0.0));
    float swing = cos(ringing * t);
    float sinOver = ringing * t > 0.0001 ? sin(ringing * t) / ringing : t;
    vec3 nextOff = decay * (off * swing + (speed + zeta * rate * off) * sinOver);
    speed = decay * (speed * swing - (zeta * rate * speed + rate * rate * off) * sinOver);
    vec3 at = home + nextOff + circleNow;
    place.xyz = at;
    drift.xyz = speed;
#if STEP_SYSTEM
    drift.xyz -= systemGoes;
#endif

#if STEP_SEEN
    if (UNSEEN) return;
    vec2 vanish = vec2(s_vanishX, s_vanishY);
    // As stepSpace sees a particle: a particle the shape holds still draws its disc
    vec3 seenTo;
    if (!seenStroke(was, at, did, seenTo)) return;
    float worldPerPixel = s_holeDepth / s_focal;
    did.farShare = min(seenTo.z / s_farZ, 1.0);
    did.shown = 1.0;
    vec3 blast = vec3((vec2(s_revealX, s_revealY) - vanish) * worldPerPixel, s_holeDepth);
    did.fromBlast = length(at - blast) / worldPerPixel;
#endif
  }
`
