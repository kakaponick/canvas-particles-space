// What a shape claims of the field (Shape): where the shape stands and which particles stand within its
// reach, one text for the step and the census (SHAPE_SPOT_GLSL); the rank a claimed particle takes along
// the shape's curve (claimRank), which field_step.ts joins; and the passes that count the field before a
// step that may claim (takeCensus in field_feedback.ts): the census, its rows and the tally. What a shape
// holds is moved by stepShape (step_shape.ts), which also names the shape's numbers (u_shape)
import { SHAPE_CURVE } from './shape_spec'
import { DRAWN_GLSL } from './step_chance'
import { STEP_NUMBERS_GLSL } from './step_numbers'
import { KINDS_GLSL } from './step_record'
import { SHAPE_NUMBERS_GLSL } from './step_shape'

// The bins a side of the census of the field round a shape (field_feedback.ts), and how many of the
// curve's cells each holds, as the bits of a key below its bin's: a bin is a square of 16 cells a side
export const SHAPE_CENSUS_SIDE = 64
const CENSUS_SHIFT = Math.round(Math.log2(SHAPE_CURVE * SHAPE_CURVE / (SHAPE_CENSUS_SIDE * SHAPE_CENSUS_SIDE)))

// What a shape claims, one text for the field's step and the census of the field round the shape
// (field_feedback.ts): where the shape stands, and which particles stand within its reach and where along its
// curve. It declares u_shape, its numbers by their names (shape_<name>), and reads the step's numbers
// (s_<name>) and u_pose
export const SHAPE_SPOT_GLSL = `
${SHAPE_NUMBERS_GLSL}
  // A particle's own number in [0, 1), the same in every step: the share of the field below which the shape
  // holds it, the multiple of its number by a power of the plastic number, so any share of the field's
  // numbers is spread as evenly as numbers come
  float ownShape () {
    return float((uint(gl_VertexID) * 2447445414u) >> 8u) / 16777216.0;
  }

  // The share of the way from A to B this particle has gone at Morph "morph": each starts at a moment of its
  // own, spread over Stagger of the morph, and covers its way in the rest
  float shapeMine (float morph) {
    float stagger = shape_stagger;
    if (stagger <= 0.0) return morph;
    float moment = drawn(uint(gl_VertexID) * 2146121005u + 2221713035u);
    return clamp((morph - moment * stagger) / max(1.0 - stagger, 0.0001), 0.0, 1.0);
  }

  // Whether the shape holds a particle that has gone this share of the way: an empty slot is the field,
  // which keeps what has gone less than half way from an empty A, or more than half way to an empty B
  bool shapeHolds (float mine) {
    return mine < 0.5 ? shape_countA > 0.0 : shape_countB > 0.0;
  }

  // The cells a side of the Hilbert curve the shapes' places are laid along (shape_spread.ts), and the bins
  // a side of the census, each the square of the curve's cells whose keys share all but their last
  // CENSUS_SHIFT bits, numbered along the curve
  const int SHAPE_CURVE = ${SHAPE_CURVE};
  const int CENSUS_SIDE = ${SHAPE_CENSUS_SIDE};
  const int CENSUS_SHIFT = ${CENSUS_SHIFT};

  // The shape in the scene as the camera of the pose given row by row faces it: where its middle stands, and
  // a unit of its height across it, down it and toward its far side, the columns of "frame". It is laid on
  // the screen at Depth of the black hole's, which is where it stands in the flat mode and for the 3D camera
  // at rest, and in 3D Face Camera turns it to face the camera as it stands
  void shapeFrame (vec4 pose0, vec4 pose1, vec4 pose2, out vec3 middle, out mat3 frame) {
    float depth = s_holeDepth * shape_depth;
    float toScene = depth / s_focal;
    float unit = shape_scale * toScene;
    middle = vec3((vec2(shape_centerX, shape_centerY) - vec2(s_vanishX, s_vanishY)) * toScene, depth);
    vec3 across = vec3(shape_turnCos, shape_turnSin, 0.0) * unit;
    vec3 down = vec3(-shape_turnSin, shape_turnCos, 0.0) * unit;
    vec3 away = vec3(0.0, 0.0, unit);
    float face = s_threeD > 0.5 ? shape_face : 0.0;
    if (face > 0.0) {
      // The camera sees a point p at q = A (p - c) + b, c the pivot at the hole's depth, so what it sees
      // where the camera at rest would (q = p) stands at c + A^T (p - b)
      vec3 seen = middle - vec3(pose0.w, pose1.w, pose2.w);
      vec3 faced = vec3(0.0, 0.0, s_holeDepth) + pose0.xyz * seen.x + pose1.xyz * seen.y + pose2.xyz * seen.z;
      middle = mix(middle, faced, face);
      across = mix(across, pose0.xyz * across.x + pose1.xyz * across.y, face);
      down = mix(down, pose0.xyz * down.x + pose1.xyz * down.y, face);
      away = mix(away, pose2.xyz * away.z, face);
    }
    frame = mat3(across, down, away);
  }

  // The place along the Hilbert curve over SHAPE_CURVE cells a side of the cell given, as shape_spread.ts
  // lays the shapes' places along it (hilbertIndex there)
  int curveKey (ivec2 cell) {
    int x = cell.x;
    int y = cell.y;
    int key = 0;
    for (int s = SHAPE_CURVE / 2; s > 0; s /= 2) {
      int rx = (x & s) > 0 ? 1 : 0;
      int ry = (y & s) > 0 ? 1 : 0;
      key += s * s * ((3 * rx) ^ ry);
      if (ry == 0) {
        if (rx == 1) {
          x = SHAPE_CURVE - 1 - x;
          y = SHAPE_CURVE - 1 - y;
        }
        int swap = x;
        x = y;
        y = swap;
      }
    }
    return key;
  }

  // Where the camera sees a point of the scene, the camera at the origin looking along z: in 3D through the
  // pose, q = A (p - c) + b with c the pivot at the hole's depth; the flat mode's scene is its camera's
  vec3 seenAt (vec3 p) {
    if (s_threeD < 0.5) return p;
    vec3 d = p - vec3(0.0, 0.0, s_holeDepth);
    return vec3(dot(u_pose[0].xyz, d), dot(u_pose[1].xyz, d), dot(u_pose[2].xyz, d)) + vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w);
  }

  // The shape's middle and frame as the camera sees them, in its own space
  void seenShape (vec3 middle, mat3 frame, out vec3 seenMiddle, out mat3 seenFrame) {
    seenMiddle = seenAt(middle);
    seenFrame = frame;
    if (s_threeD > 0.5) seenFrame = transpose(mat3(u_pose[0].xyz, u_pose[1].xyz, u_pose[2].xyz)) * frame;
  }

  // Where the viewer sees a point, "seen" in the camera's space, on the plane of the shape seen at
  // "seenMiddle" with "seenFrame": the point of that plane on the camera's ray through it; w is 0 for a point
  // behind the camera or a ray that does not reach the plane
  vec4 ontoShape (vec3 seen, vec3 seenMiddle, mat3 seenFrame) {
    vec3 facing = cross(seenFrame[0], seenFrame[1]);
    float along = dot(facing, seen);
    if (seen.z <= 0.0 || abs(along) <= 0.000001) return vec4(0.0);
    float onto = dot(facing, seenMiddle) / along;
    return onto > 0.0 ? vec4(seen * onto, 1.0) : vec4(0.0);
  }

  // How far the shape that gathers (A, or B while A is the field) reaches a particle at "p", as the share of
  // Shape times Shape Share it claims there. It is reckoned where the particle is seen on the shape, its
  // camera's ray carried to the shape's plane, so a particle at any depth that the viewer sees by the shape
  // is near it: all of it over the shape's box, thinning with the distance from the box there to none at
  // Reach, as a pull fades, so no edge of the field stands lit round the shape; 0 beyond, and behind the
  // camera. "key" is its spot's place along the shape's curve, laid onto the box's rim from outside it
  float shapeSpot (vec3 p, out int key) {
    key = 0;
    vec3 middle;
    mat3 frame;
    shapeFrame(u_pose[0], u_pose[1], u_pose[2], middle, frame);
    // A frame turned only part of the way to a camera behind it can fold flat: it claims nothing
    float unit = shape_scale * s_holeDepth * shape_depth / s_focal;
    if (abs(determinant(frame)) <= 0.001 * unit * unit * unit) return 0.0;
    vec3 seenMiddle;
    mat3 seenFrame;
    seenShape(middle, frame, seenMiddle, seenFrame);
    vec4 onShape = ontoShape(seenAt(p), seenMiddle, seenFrame);
    if (onShape.w <= 0.0) return 0.0;
    vec3 spot = inverse(seenFrame) * (onShape.xyz - seenMiddle);
    float reach = shape_reach;
    float wide = shape_countA > 0.0 ? shape_wideA : shape_wideB;
    vec2 box = vec2(0.5 * wide, 0.5);
    float apart = length(max(abs(spot.xy) - box, 0.0));
    if (apart >= reach) return 0.0;
    float side = max(wide, 1.0);
    key = curveKey(clamp(ivec2((clamp(spot.xy, -box, box) / side + 0.5) * float(SHAPE_CURVE)), 0, SHAPE_CURVE - 1));
    return 1.0 - smoothstep(0.0, reach, apart);
  }
`

// The rank of a claim, read from the census's tally
export const CLAIM_GLSL = `  uniform highp sampler2D u_shapeTally;   // the census of what the shape is to claim and of the ranks it holds, summed (field_feedback.ts)

  // The tally of the census (field_feedback.ts) at its index "index": in x and y how many of what the shape
  // is still to claim stand before that bin along the curve and in it, in z and w how many of the particles
  // it holds have their ranks before that share of the ranks and in it
  vec4 tallyAt (int index) {
    return texelFetch(u_shapeTally, ivec2(index % CENSUS_SIDE, index / CENSUS_SIDE), 0);
  }

  // The rank of a particle the shape claims with its spot at "key" along the curve: its share of the way
  // along the curve among what the shape is still to claim, as this frame's census counted it, within its
  // bin a share of its own, laid over the ranks the particles it holds leave free, in their order. So what a
  // shape claims fills its places evenly however the field round it lies and whatever it held before, a
  // narrow field, one a hole has thinned, one a shape let go of a moment ago, each the free place nearest
  // along the curve to its spot
  void claimRank (int key) {
    int bin = key >> CENSUS_SHIFT;
    vec4 here = tallyAt(bin);
    vec4 last = tallyAt(CENSUS_SIDE * CENSUS_SIDE - 1);
    float coming = last.x + last.y;
    float whole = coming + last.z + last.w;
    float within = drawn(uint(gl_VertexID) * 2654435761u + 40503u);
    // With nothing counted, the spot's own share of the curve
    float rank = (float(key) + 0.5) / float(SHAPE_CURVE * SHAPE_CURVE);
    if (coming > 0.0) {
      // How many of what is to come stand before it along the curve...
      float along = here.x + here.y * within;
      // ...and the rank below which as many ranks are free, the ranks held spread evenly within each bin of
      // them: free below r is r times the whole the shape will hold less what it holds below r
      float low = 0.0;
      float high = 1.0;
      for (int i = 0; i < 16; i++) {
        float middle = 0.5 * (low + high);
        float scaled = middle * float(CENSUS_SIDE * CENSUS_SIDE);
        int index = min(int(scaled), CENSUS_SIDE * CENSUS_SIDE - 1);
        vec4 ranks = tallyAt(index);
        float free = middle * whole - (ranks.z + ranks.w * (scaled - float(index)));
        if (free < along) low = middle;
        else high = middle;
      }
      rank = 0.5 * (low + high);
    }
    look.y = CLAIMED + clamp(rank, 0.0, 0.9999);
  }
`

// The census of a shape that gathers, in two counts of one bin to a texel. Each particle the shape is still
// to claim adds one to the first count, in the bin of its spot along the curve: one it does not hold, which
// it did not pass over at the step before, and which it claims by the time the share it holds reaches Shape
// Share, as the step claims (main there), from its own number and how far the shape reaches it. Each it
// holds and goes on holding adds one to the second, in the bin of its rank. The claims rank themselves by
// both (claimRank): what is to come, in the order of the curve, over the ranks what is held leaves free. A
// census of the field round the shape that weighed each particle by how far the shape reaches it held only
// while a particle's own number has nothing to do with where it stands: once a shape has let go of what it
// held, that stands together, its numbers low, and such a gather crowded some places and left others empty
export const shapeCensusVertexShaderSource = `#version 300 es
  precision highp float;
  precision highp int;

  in vec4 a_place;
  in vec3 a_look;
${STEP_NUMBERS_GLSL}
  uniform vec4 u_pose[3];
${KINDS_GLSL}
  out vec2 v_counts;  // one in the count it adds to: what is to come, or what is held
${DRAWN_GLSL}
${SHAPE_SPOT_GLSL}
  void main () {
    gl_PointSize = 1.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    // On the sheet by where it lives rather than by Particles on Sheet's share, which only a change of that
    // share while a shape gathers tells apart
    if (a_place.w == SHEET_PLACE) return;
    float own = ownShape();
    int index;
    if (a_look.y >= CLAIMED) {
      // Held, unless the step lets it go
      if (own >= shape_held || !shapeHolds(shapeMine(shape_morph))) return;
      index = min(int(fract(a_look.y) * float(CENSUS_SIDE * CENSUS_SIDE)), CENSUS_SIDE * CENSUS_SIDE - 1);
      v_counts = vec2(0.0, 1.0);
    } else {
      int key;
      float reached = own / max(shapeSpot(a_place.xyz, key), 0.000001);
      bool before = reached < shape_heldBefore && shapeHolds(shapeMine(shape_morphBefore));
      // A morph that gathers from an empty A comes to hold everything; otherwise what holds now
      bool holds = shape_countB > 0.0 || shapeHolds(shapeMine(shape_morph));
      if (before || !holds || reached >= shape_share) return;
      index = key >> CENSUS_SHIFT;
      v_counts = vec2(1.0, 0.0);
    }
    gl_Position = vec4((vec2(index % CENSUS_SIDE, index / CENSUS_SIDE) + 0.5) / float(CENSUS_SIDE) * 2.0 - 1.0, 0.0, 1.0);
  }
`

export const shapeCensusFragmentShaderSource = `#version 300 es
  precision highp float;
  in vec2 v_counts;
  out vec4 count;
  void main () {
    count = vec4(v_counts, 0.0, 0.0);
  }
`

// The census's rows of bins, each summed into a texel of one row, both counts
export const shapeRowsFragmentShaderSource = `#version 300 es
  precision highp float;
  uniform highp sampler2D u_census;
  out vec4 total;
  void main () {
    int row = int(gl_FragCoord.x);
    vec2 sum = vec2(0.0);
    for (int column = 0; column < ${SHAPE_CENSUS_SIDE}; column++) sum += texelFetch(u_census, ivec2(column, row), 0).rg;
    total = vec4(sum, 0.0, 0.0);
  }
`

// The tally a claim reads, a texel to a bin (tallyAt in the step): of what is to come, how many the census
// counted before the bin and in it; of what is held, how many before it and in it
export const shapeTallyFragmentShaderSource = `#version 300 es
  precision highp float;
  uniform highp sampler2D u_census;
  uniform highp sampler2D u_rows;
  out vec4 tally;
  void main () {
    ivec2 at = ivec2(gl_FragCoord.xy);
    vec2 before = vec2(0.0);
    for (int row = 0; row < ${SHAPE_CENSUS_SIDE}; row++) {
      if (row < at.y) before += texelFetch(u_rows, ivec2(row, 0), 0).rg;
    }
    for (int column = 0; column < ${SHAPE_CENSUS_SIDE}; column++) {
      if (column < at.x) before += texelFetch(u_census, ivec2(column, at.y), 0).rg;
    }
    vec2 here = texelFetch(u_census, at, 0).rg;
    tally = vec4(before.x, here.x, before.y, here.y);
  }
`
