// A shape the field gathers into (Shape): its own numbers, which go up in u_shape and are named here once
// (SHAPE), and the loop of a particle a shape holds, stepShape, which field_step.ts joins. Which particles a
// shape takes, and where along its curve, is step_claim.ts
import type { ShapeStep } from './particle_simulation'
import { SHAPE_SIDE } from './shape_spec'
import { packed } from './step_numbers'

// A shape's numbers, u_shape, as the step and the census of the field round the shape read them, in the
// order they go up
const SHAPE = packed('u_shape', 'shape', [
  // The share of the field it holds (0: none), how far from A to B, how far the particles take turns at it,
  // how far a particle's place in B leaves its share of the way
  'held', 'morph', 'stagger', 'shuffle',
  // Its middle on the screen and CSS pixels to its height there, how far it faces the 3D camera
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
  // The share it held and how far from A to B it stood at the step before, and the share it holds at Shape 1
  // (Shape Share)
  'heldBefore', 'morphBefore', 'share'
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
}

// The loop of what a shape holds. It reads what a shape claims (SHAPE_SPOT_GLSL of step_claim.ts, which
// declares u_shape) and seenStroke (step_stroke.ts)
export const SHAPE_GLSL = `  uniform highp sampler2D u_shapePoints;  // the places of A in its first half of rows, of B in its second
  // The shape's places a row of their texture (shape_table.ts)
  const int SHAPE_SIDE = ${SHAPE_SIDE};
  // The nearest a particle the shape holds comes to the flat camera, as a share of the black hole's depth:
  // a spring that runs past its place toward the camera would draw it ever larger and at 0 nowhere
  const float SHAPE_NEAREST = 0.05;

  // ---- A shape the field gathers into (Shape) ----
  // A share of the field round a shape, chosen by each particle's own number, leaves the field's laws for a
  // place in the shape (Shape A, Shape B) and is pulled there as toward a hole, the pull falling with
  // distance by Pull Falloff, until within its core a damped spring settles it. The shape claims a particle
  // where it stands as it comes to hold it, and only within Reach of it as the viewer sees it (shapeSpot,
  // main): its rank along the shape's curve
  // (shape_table.ts lays the places along a Hilbert curve) is its own spot's, so the shape takes the matter
  // nearest it and each particle the place nearest along the curve to where it stood. Its place is
  // scattered over the square of the shape that place stands for and by Spread, and a morph moves it from
  // its place in A to its place in B. It runs a small circle round its place (Stir) that the pull does not
  // see, since what stands still draws nothing; let go, it goes back to the field's laws where it stands,
  // with its speed share kept, and its claim with it.

  // The place of rank "rank" (0 to 1) along a shape's curve, slot 0 for A and 1 for B, in the shape's height
  vec2 shapePlace (float rank, float count, int slot) {
    int index = min(int(rank * count), int(count) - 1);
    return texelFetch(u_shapePoints, ivec2(index % SHAPE_SIDE, index / SHAPE_SIDE + slot * SHAPE_SIDE), 0).xy;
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
    float rankA = look.y - CLAIMED;
    float rankB = fract(rankA + shape_shuffle * drawn(id * 3812015801u + 1759714725u));
    uint word = id * 1597334677u + 3266489917u;
    vec2 inCell = vec2(nextOf(word), nextOf(word)) - 0.5;
    vec3 scatter = (vec3(nextOf(word), nextOf(word), nextOf(word)) + vec3(nextOf(word), nextOf(word), nextOf(word)) - 1.0) * shape_spread;
    // Its circle: Stir and Stir Rate, each spread round its own by its Spread, clockwise on the screen below
    // Stir Clockwise
    float circle = shape_stir * (1.0 + shape_stirSpread * (2.0 * nextOf(word) - 1.0));
    float pace = shape_stirRate * (1.0 + shape_stirRateSpread * (2.0 * nextOf(word) - 1.0)) * (nextOf(word) < shape_clockwise ? 1.0 : -1.0);
    float phase = nextOf(word);
    vec2 local = vec2(0.0);
    if (shape_countA > 0.0) local = shapePlace(rankA, shape_countA, 0) + inCell * shape_cellA;
    if (shape_countB > 0.0) {
      vec2 inB = shapePlace(rankB, shape_countB, 1) + inCell * shape_cellB;
      local = shape_countA > 0.0 ? mix(local, inB, mine) : inB;
    }
    local += scatter.xy;
    vec3 middle;
    mat3 frame;
    shapeFrame(u_pose[0], u_pose[1], u_pose[2], middle, frame);
    vec3 was = place.xyz;
    vec3 speed = drift.xyz;
    bool inSpace = s_threeD > 0.5;
    // A shape that faces a camera that moves carries its particles along: where a particle stood in the
    // frame the camera before faced and its speed are carried into the frame this one faces, so the spring
    // sees only the particle's own motion in the shape and the shape keeps up with the camera
    vec3 carried = was;
    // A unit of the shape's height in the scene, at its depth
    float unit = shape_scale * s_holeDepth * shape_depth / s_focal;
    if (inSpace && shape_face > 0.0) {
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
    vec3 home = middle + frame * vec3(local, scatter.z);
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
    float apart = onShape.w > 0.0 ? length(onShape.xyz - seenAt(home)) : length(off);
    if (apart > core) rate *= pow(core / apart, 0.5 * (s_gravityFalloff + 1.0));
    float decay = exp(-zeta * rate * t);
    float ringing = rate * sqrt(max(1.0 - zeta * zeta, 0.0));
    float swing = cos(ringing * t);
    float sinOver = ringing * t > 0.0001 ? sin(ringing * t) / ringing : t;
    vec3 nextOff = decay * (off * swing + (speed + zeta * rate * off) * sinOver);
    speed = decay * (speed * swing - (zeta * rate * speed + rate * rate * off) * sinOver);
    vec3 at = home + nextOff + circleNow;
    if (!inSpace && at.z < SHAPE_NEAREST * s_holeDepth) {
      at.z = SHAPE_NEAREST * s_holeDepth;
      speed.z = max(speed.z, 0.0);
    }
    place.xyz = at;
    drift.xyz = speed;

    vec2 vanish = vec2(s_vanishX, s_vanishY);
    if (!inSpace) {
      vec2 start = was.xy * (s_focal / was.z) + vanish;
      vec2 end = at.xy * (s_focal / at.z) + vanish;
      did.moved = end != start;
      did.start = start;
      did.end = end;
      did.farShare = at.z / s_farZ;
      did.shown = 1.0;
      did.own = length(end - start);
      did.fromBlast = length(end - vec2(s_revealX, s_revealY));
      return;
    }
    // In 3D as stepSpace sees a particle, its own move counted from where it was carried to
    vec3 seenTo;
    if (!seenStroke(was, carried, at, did, seenTo)) return;
    float worldPerPixel = s_holeDepth / s_focal;
    did.farShare = min(seenTo.z / s_farZ, 1.0);
    did.shown = 1.0;
    vec3 blast = vec3((vec2(s_revealX, s_revealY) - vanish) * worldPerPixel, s_holeDepth);
    did.fromBlast = length(at - blast) / worldPerPixel;
  }
`
