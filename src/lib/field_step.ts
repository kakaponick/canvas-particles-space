// The step of the particle field, on the graphics card. A particle's state lives in a buffer there and a
// vertex shader with transform feedback writes the next state into a second one: where the particle now
// stands, the speed it keeps, and the stroke it draws this frame, which the particle program reads straight
// from that buffer. The main thread hands over the step's numbers and is done: no loop over the particles
// runs in JavaScript.
// The laws are the two loops this shader took over, the flat one and the one in space (3D): the flight
// towards the camera, the pull of the holes within Gravity Reach with relativity's term (wellPull), the
// orbital force, the turn of space round a spinning hole (spaceTurn), the speed Inertia keeps, the clock of
// a far camera (ownClock), capture at the horizon and rebirth beyond it, the light a capture leaves in the
// photon ring, the stroke's width and opacity and the reveal behind a blast's matter front. A step is a kick, then a move:
// the pull is taken where the particle stands and the speed it leaves moves it (stepSpace says why). A new
// law of the particles is a few lines of stepFlat and of stepSpace. A third loop, stepSheet, moves what lives on the sheet
// (Particles on Sheet): matter in the main hole's equator, drawn on the sheet's surface where it stands. A
// fourth, stepShape, holds what a shape takes (Shape): matter told where to go, drawn to its place in the
// shape by a spring.
// A random number is drawn from the particle's own number and the step's, so the same seed and the same
// steps give the same field on the same machine.
import { RING_BINS } from './ring_energy'
import type { PaletteSampler, StepSettings } from './particle_simulation'
import { SHADOW_RADII } from './orbiters'
import { SHAPE_CURVE, SHAPE_SIDE } from './shape_spec'

// A particle's record in the buffer, in floats: its state (place and speed multiplier; kept speed and
// alpha; pulse phase, the claim a shape has on it and colour), then what it draws this frame (the stroke's ends, its width,
// its opacity, whose sign is the side of the black holes its start is on: below 0 in front of them, the
// share of the way along it crosses to the other side, 0 when it does not, and how far its light is shifted,
// the doublings of its frequency times Doppler Tint) and the light it leaves in the ring (where round the
// hole, how much). The speed share of a particle born in orbit is 0 (it does not fly), and of one torn from
// a star below 0
export const FIELD_FLOATS = 22
export const FIELD_STRIDE = FIELD_FLOATS * 4

// Where in the record the colour's four bytes, the stroke, its style and the ring's light lie, in bytes
export const FIELD_COLOR_OFFSET = 40
export const FIELD_SEGMENT_OFFSET = 44
export const FIELD_STYLE_OFFSET = 60
export const FIELD_DEPOSIT_OFFSET = 76
// What the feedback writes, in the record's order
export const FIELD_VARYINGS = ['v_place', 'v_drift', 'v_look', 'v_segment', 'v_style', 'v_deposit']
// The most colours of the palette the card samples from
export const FIELD_PALETTE = 16
// A colour's bytes are kept in a float; this byte on top keeps that float an ordinary number, which a card
// passes on bit for bit
export const COLOR_KEPT = 0x40000000

// The step's numbers the shader reads, in the order they are handed over: the settings of the step by
// their own names, then what is worked out from them once a step. They go up four to a vec4 (u_step): a
// card keeps a whole vec4 for each element of an array of floats, so as floats they took four times the
// room, and four times the bytes sent every step
const STEP_KEYS = [
  'frameScale', 'time', 'speed', 'width', 'height', 'focal', 'vanishX', 'vanishY', 'holeX', 'holeY', 'holeRadius', 'captureRadius',
  'captureX', 'captureY', 'spinRight', 'spinUp', 'spinToward', 'companionX', 'companionY', 'companionRadius',
  'companionCapture', 'companionSpinRight', 'companionSpinUp', 'companionSpinToward', 'companionFed', 'ringCaptureEnergy', 'ringSkimReach', 'ringSkimEnergy', 'gravityReach', 'holeDepth', 'inertia', 'farClock', 'heat', 'expansion', 'farRedshift', 'magnet', 'magnetTurn', 'magnetShape', 'magnetReach', 'magnetLever', 'magnetHeight', 'jetLength',
  'gravityDepth', 'lineWidth', 'minLineWidth', 'gravityStrength', 'orbitalStrength', 'gravityFalloff', 'gravityBell', 'dragFalloff', 'dragSight', 'swirlX', 'swirlY', 'swirlZ', 'farZ', 'depthFade',
  'pulseSpeedMultiplier', 'pulseIntensity', 'baseBrightness', 'minOpacity', 'maxOpacity', 'speedGlow', 'speedKnee', 'revealRadius', 'revealX',
  'revealY', 'revealFeather', 'opacityScale', 'threeD', 'holeWorldX', 'holeWorldY', 'holeWorldZ', 'companionWorldX',
  'companionWorldY', 'companionWorldZ', 'endFade', 'frontAway', 'frontDepth', 'frontReach', 'holeSeen', 'companionSeen', 'holeFront', 'companionFront',
  'frontLetGo', 'frontPower', 'rayImage', 'rayReach', 'spinShape', 'spinTurn', 'redshift', 'lightSpread', 'sizeSpread', 'rideStretch', 'sheetOrbit',
  'relativity', 'orbitShare', 'orbitRadius', 'orbitSpread', 'orbitThick', 'orbitScatter', 'orbitSecond', 'orbitEscape', 'orbitSense', 'viscosity',
  'holeVelX', 'holeVelY', 'holeVelZ', 'companionVelX', 'companionVelY', 'companionVelZ', 'doppler', 'beam', 'shiftTint',
  'burst', 'burstX', 'burstY', 'burstZ', 'burstVX', 'burstVY', 'burstVZ', 'burstSpread', 'burstSeed'
] as const satisfies readonly (keyof StepSettings)[]
const DERIVED_KEYS = ['hasHole', 'ringFed', 'revealing', 'inertial', 'spawnRadius', 'speedVariance'] as const
const STEP_NAMES: readonly string[] = [...STEP_KEYS, ...DERIVED_KEYS]
// The vec4s they fill, the last one padded with zeros
export const STEP_VECTOR_COUNT = Math.ceil(STEP_NAMES.length / 4)

const finite = (value: number) => (Number.isFinite(value) ? value : 0)

/**
 * Writes a step's numbers into `out`, which holds STEP_VECTOR_COUNT vec4s, for the shader. A black hole that
 * is not there arrives as NaN coordinates, and an opening that reveals nothing as an infinite radius: both
 * are said as flags.
 */
export function fillStepNumbers (out: Float32Array, settings: StepSettings, spawnRadius: number, speedVariance: number) {
  for (let i = 0; i < STEP_KEYS.length; i++) out[i] = finite(settings[STEP_KEYS[i]])
  const flat = settings.holeX === settings.holeX && settings.holeY === settings.holeY
  const inSpace = settings.holeWorldX === settings.holeWorldX && settings.holeWorldY === settings.holeWorldY && settings.holeWorldZ === settings.holeWorldZ
  let slot = STEP_KEYS.length
  out[slot++] = settings.holeRadius > 0 && (settings.threeD > 0 ? inSpace : flat) ? 1 : 0
  out[slot++] = settings.ringEnergy ? 1 : 0
  out[slot++] = settings.revealRadius < Infinity ? 1 : 0
  // Whether the field keeps any of the speed the holes give it (Inertia above 0)
  out[slot++] = settings.inertia > 0 && settings.frameScale > 0 ? 1 : 0
  out[slot++] = spawnRadius
  out[slot++] = speedVariance
}

/**
 * Writes the palette for the shader: for each colour its three bytes and the weight summed up to it.
 * Returns how many colours were written.
 */
export function fillPalette (out: Float32Array, palette: PaletteSampler) {
  const count = Math.min(palette.colors.length, FIELD_PALETTE)
  for (let i = 0; i < count; i++) {
    const packed = palette.colors[i]
    out[i * 4] = packed & 255
    out[i * 4 + 1] = packed >>> 8 & 255
    out[i * 4 + 2] = packed >>> 16 & 255
    out[i * 4 + 3] = palette.cumulativeWeights[i]
  }
  return count
}

// The bins a side of the census of the field round a shape (field_feedback.ts), and how many of the
// curve's cells each holds, as the bits of a key below its bin's: a bin is a square of 16 cells a side
export const SHAPE_CENSUS_SIDE = 64
const CENSUS_SHIFT = Math.round(Math.log2(SHAPE_CURVE * SHAPE_CURVE / (SHAPE_CENSUS_SIDE * SHAPE_CENSUS_SIDE)))

// A number in [0, 1) drawn from a word, one text for the field's step and the census
const DRAWN_GLSL = `  // A number in [0, 1) drawn from a word
  float drawn (uint word) {
    word = ((word >> ((word >> 28u) + 4u)) ^ word) * 277803737u;
    word = (word >> 22u) ^ word;
    return float(word >> 8u) / 16777216.0;
  }
`

// Each number by its name in the shader: a component of its vec4
const STEP_DEFINES = STEP_NAMES.map((name, slot) => `#define s_${name} u_step[${slot >> 2}].${'xyzw'[slot & 3]}`).join('\n')

// What a shape claims, one text for the field's step and the census of the field round the shape
// (field_feedback.ts): where the shape stands, and which particles stand within its reach and where along its
// curve. It reads the step's numbers (s_<name>), u_pose and u_shape
const SHAPE_SPOT_GLSL = `
  // A particle's own number in [0, 1), the same in every step: the share of the field below which the shape
  // holds it, the multiple of its number by a power of the plastic number, so any share of the field's
  // numbers is spread as evenly as numbers come
  float ownShape () {
    return float((uint(gl_VertexID) * 2447445414u) >> 8u) / 16777216.0;
  }

  // The share of the way from A to B this particle has gone at Morph "morph": each starts at a moment of its
  // own, spread over Stagger of the morph, and covers its way in the rest
  float shapeMine (float morph) {
    float stagger = u_shape[0].z;
    if (stagger <= 0.0) return morph;
    float moment = drawn(uint(gl_VertexID) * 2146121005u + 2221713035u);
    return clamp((morph - moment * stagger) / max(1.0 - stagger, 0.0001), 0.0, 1.0);
  }

  // Whether the shape holds a particle that has gone this share of the way: an empty slot is the field,
  // which keeps what has gone less than half way from an empty A, or more than half way to an empty B
  bool shapeHolds (float mine) {
    return mine < 0.5 ? u_shape[4].x > 0.0 : u_shape[4].y > 0.0;
  }

  // The cells a side of the Hilbert curve the shapes' places are laid along (shape_spread.ts), and the bins
  // a side of the census, each the square of the curve's cells whose keys share all but their last
  // CENSUS_SHIFT bits, numbered along the curve
  const int SHAPE_CURVE = ${SHAPE_CURVE};
  const int CENSUS_SIDE = ${SHAPE_CENSUS_SIDE};
  const int CENSUS_SHIFT = ${CENSUS_SHIFT};
  // A claim a shape has on a particle is this plus its rank along the shape's curve, which lies in [0, 1):
  // the field's particles hold 0 there
  const float CLAIMED = 1.0;

  // The shape in the scene as the camera of the pose given row by row faces it: where its middle stands, and
  // a unit of its height across it, down it and toward its far side, the columns of "frame". It is laid on
  // the screen at Depth of the black hole's, which is where it stands in the flat mode and for the 3D camera
  // at rest, and in 3D Face Camera turns it to face the camera as it stands
  void shapeFrame (vec4 pose0, vec4 pose1, vec4 pose2, out vec3 middle, out mat3 frame) {
    float depth = s_holeDepth * u_shape[5].x;
    float toScene = depth / s_focal;
    float unit = u_shape[1].z * toScene;
    middle = vec3((u_shape[1].xy - vec2(s_vanishX, s_vanishY)) * toScene, depth);
    vec3 across = vec3(u_shape[2].x, u_shape[2].y, 0.0) * unit;
    vec3 down = vec3(-u_shape[2].y, u_shape[2].x, 0.0) * unit;
    vec3 away = vec3(0.0, 0.0, unit);
    float face = s_threeD > 0.5 ? u_shape[1].w : 0.0;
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
    float unit = u_shape[1].z * s_holeDepth * u_shape[5].x / s_focal;
    if (abs(determinant(frame)) <= 0.001 * unit * unit * unit) return 0.0;
    vec3 seenMiddle;
    mat3 seenFrame;
    seenShape(middle, frame, seenMiddle, seenFrame);
    vec4 onShape = ontoShape(seenAt(p), seenMiddle, seenFrame);
    if (onShape.w <= 0.0) return 0.0;
    vec3 spot = inverse(seenFrame) * (onShape.xyz - seenMiddle);
    float reach = u_shape[6].x;
    float wide = u_shape[4].x > 0.0 ? u_shape[6].y : u_shape[6].z;
    vec2 box = vec2(0.5 * wide, 0.5);
    float apart = length(max(abs(spot.xy) - box, 0.0));
    if (apart >= reach) return 0.0;
    float side = max(wide, 1.0);
    key = curveKey(clamp(ivec2((clamp(spot.xy, -box, box) / side + 0.5) * float(SHAPE_CURVE)), 0, SHAPE_CURVE - 1));
    return 1.0 - smoothstep(0.0, reach, apart);
  }
`

// The cells a side of the map of the gas of matter in orbit (field_feedback.ts), and the distance from the
// main hole its innermost ring of cells starts at, in the hole's radii. The map is laid over the hole's
// equator by the angle round the hole and the logarithm of the distance, a cell as long as it is wide: a
// share 2 pi / GAS_SIDE of its distance from the hole, a twentieth, which is a thin disc's height over its
// radius and how far a collision carries momentum. It reaches from inside the horizon to e^(2 pi) times
// that, 160 radii. Finer cells hold too few particles each for a mean (a count the arithmetic holds), and
// the map is made anew every frame, which the frame's time holds
export const GAS_SIDE = 128
const GAS_INNER = 0.3

// The gas of matter in orbit, one text for the field's step and the census of the gas: where a particle
// stands in the map, and the share of the way to the mean its collisions take it in a frame. It reads the
// step's numbers (s_<name>) and u_gas
const GAS_GLSL = `
  const int GAS_SIDE = ${GAS_SIDE};
  const float GAS_INNER = ${GAS_INNER};
  const float GAS_CELL = 6.2831853 / float(GAS_SIDE);
  // The least mass the pressure divides by, one particle: a floor against a division by zero in the empty cells
  const float GAS_ONE = 1.0;

  // The main hole's equator, which the map lies in: in space the plane across the axis the swirl turns
  // about, where matter is born in orbit (orbitBirth), flat the screen
  void gasPlane (out vec3 right, out vec3 up) {
    right = vec3(1.0, 0.0, 0.0);
    up = vec3(0.0, 1.0, 0.0);
    if (s_threeD < 0.5) return;
    vec3 swirl = vec3(s_swirlX, s_swirlY, s_swirlZ);
    right = normalize(cross(swirl, abs(swirl.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
    up = cross(swirl, right);
  }

  // The speed shares of the gas lie above this and up to 0: 0 is matter born in orbit and -1 a torn star's
  // debris; below it are what lives on the sheet and what the magnetic field holds on one of its lines
  const float GAS_LEAST = -1.5;

  // Whether matter that stands "from" off the main hole is its gas: with a second hole "toSecond" off the
  // main one, only what is nearer the main hole. What circles the second hole stays a cloud of test
  // particles: a map laid round the main hole knows nothing of a disc that turns about another centre
  bool gasOfMain (vec3 from, vec3 toSecond) {
    return !(s_companionRadius > 0.0 && dot(from - toSecond, from - toSecond) < dot(from, from));
  }

  // Where a particle of the record "at" stands off the main hole and how it moves beside it with the speed
  // "speed" it keeps, as the loops see it: in space by its place in the scene, flat by where it is seen on
  // the screen, in CSS pixels. "shadow" is the radius of the hole's shadow and "toSecond" the second hole
  // off the main one, in that unit, and "seenScale" turns the record's own unit into it
  void gasStand (vec4 at, vec3 speed, out vec3 from, out vec3 velocity, out vec3 toSecond, out float shadow, out float seenScale) {
    if (s_threeD > 0.5) {
      vec3 hole = vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ);
      from = at.xyz - hole;
      velocity = speed - vec3(s_holeVelX, s_holeVelY, s_holeVelZ);
      toSecond = vec3(s_companionWorldX, s_companionWorldY, s_companionWorldZ) - hole;
      shadow = s_holeRadius * s_holeDepth / s_focal;
      seenScale = 1.0;
    } else {
      seenScale = s_focal / max(at.z, 0.000001);
      vec2 hole = vec2(s_holeX, s_holeY);
      from = vec3(at.xy * seenScale + vec2(s_vanishX, s_vanishY) - hole, 0.0);
      velocity = vec3(speed.xy * seenScale - vec2(s_holeVelX, s_holeVelY), 0.0);
      toSecond = vec3(vec2(s_companionX, s_companionY) - hole, 0.0);
      shadow = s_holeRadius;
    }
  }

  // Where in the map a place of the equator "spot" (the hole's radii) lies, in cells from the map's corner:
  // across by the angle round the hole, up by the logarithm of the distance. Below 0 outside the map
  vec2 gasCell (vec2 spot) {
    float ring = log(max(length(spot), 0.000001) / GAS_INNER) / GAS_CELL;
    if (!(ring >= 0.0 && ring < float(GAS_SIDE))) return vec2(-1.0);
    return vec2(fract(atan(spot.y, spot.x) / 6.2831853) * float(GAS_SIDE), ring);
  }

  // The angular speed of a circular orbit in Newton's pull "radii" hole radii from the main hole, in radians
  // per 60 Hz frame, and its square: the pull the step pushes by (pullAt) over the distance, under the root
  float gasTurnSq (float radii) {
    float ratioSq = 1.0 / max(radii * radii, 0.000001);
    float fall = s_gravityFalloff == 2.0 ? ratioSq : pow(ratioSq, 0.5 * s_gravityFalloff);
    return max(s_gravityStrength * fall / max(radii * s_holeRadius, 0.000001), 0.0);
  }
  float gasTurn (float radii) {
    return sqrt(gasTurnSq(radii));
  }

  // The share of the way to the mean speed of the gas round it a particle goes in this frame: its speed
  // relaxes at Collisions times the orbit's angular speed there, so 1 - e^(-Collisions Omega t), the same at
  // any frame rate
  float gasShare (float radii) {
    return 1.0 - exp(-u_gas.x * gasTurn(radii) * s_frameScale);
  }
`

export const fieldStepFragmentShaderSource = `#version 300 es
  precision lowp float;
  out vec4 color;
  void main () {
    color = vec4(0.0);
  }
`

// "ride" is RIDE_GLSL of webgl_shaders.ts, the sheet for what the card places, and "behind" BEHIND_GLSL,
// the share of a stroke behind the holes that is seen through the lens
export const fieldStepVertexShaderSource = (ride: string, behind: string) => `#version 300 es
  precision highp float;
  precision highp int;

  in vec4 a_place;   // x, y, z in scene units, the particle's own share of the flight speed
  in vec4 a_drift;   // the sideways speed the holes gave it (x, y, z per 60 Hz frame), its alpha
  in vec3 a_look;    // pulse phase, the shape's claim on it (CLAIMED plus its rank, 0 the field's), its colour's bytes

  uniform vec4 u_step[${STEP_VECTOR_COUNT}];  // the step's numbers, four to a vec4, each read by its name (s_<name>)
  uniform vec4 u_pose[3];       // 3D: the camera's pose row by row, a turn and an offset
  uniform vec4 u_poseFrom[3];   // the pose of the frame before, where a stroke starts
  uniform vec4 u_palette[${FIELD_PALETTE}];  // a colour's bytes and the weight summed up to it
  uniform vec2 u_paletteSize;   // how many colours, their whole weight
  uniform uint u_tick;          // the step's own number, mixed with the scene's seed
  uniform vec3 u_equator[3];    // Particles on Sheet in space: the main hole's equator, its two directions and the way it faces
  // A shape (stepShape): [0] the share of the field it holds (0: none), how far from A to B, how far the
  // particles take turns at it, how far a particle's place in B leaves its share of the way; [1] its middle
  // on the screen and CSS pixels to its height there, how far it faces the 3D camera; [2] its turn's cosine
  // and sine, the spring's rate in radians per 60 Hz frame and its damping; [3] the scatter and the circle's
  // radius in its height, the circle's turns a second, the scene's clock at the step before; [4] how many
  // places A and B hold (0: the field) and the side of the square each place stands for, in its height;
  // [5] its depth as a share of the hole's, the spreads of the circle's radius and its pace, the share that
  // circles clockwise; [6] Reach, the widths of A's and B's boxes, and the core of its pull, all in its
  // height; [7] the share it held and how far from A to B it stood at the step before, and the share it
  // holds at Shape 1 (Shape Share)
  uniform vec4 u_shape[8];
  uniform highp sampler2D u_shapePoints;  // the places of A in its first half of rows, of B in its second
  uniform highp sampler2D u_shapeTally;   // the census of what the shape is to claim and of the ranks it holds, summed (field_feedback.ts)
  // The gas of matter in orbit: Collisions, the rate its speed relaxes to the mean round it at, in the
  // orbit's angular speed; Pressure, its sound speed as a share of a circular orbit's speed; 1 while either
  // is above 0; unused
  uniform vec4 u_gas;
  uniform highp sampler2D u_gasMeans;     // the gas's means, a texel to a cell of its map (gasMeansFragmentShaderSource)
${ride}${behind}
  out vec4 v_place;
  out vec4 v_drift;
  out vec3 v_look;
  out vec4 v_segment;   // the stroke: where it starts and ends, CSS pixels
  out vec4 v_style;     // its width in CSS pixels, its opacity (0 draws nothing, below 0 its start is in front of the holes), the share of the way along it crosses to the other side (0: it does not), its light's shift (above 0 toward the approaching colour)
  out vec3 v_deposit;   // light for the photon ring: where round the hole it lands, how much

${STEP_DEFINES}

  const float TWO_PI = 6.2831853;
  // A stroke is cut to the picture and at least this margin round it, in CSS pixels, wide enough to hide
  // its ends
  const float MIN_CLIP_MARGIN = 4.0;
  // Strokes are cut where they pass this close in front of the 3D camera, in scene units
  const float NEAR = 1.0;
  // Random spawns at the far end tried for a captured particle before it comes back across what is seen
  // instead (a loop bound the shader's time holds)
  const int RESPAWN_TRIES = 4;
  // A kept speed below a hundredth of a scene unit a second (squared, per 60 Hz frame) is let go
  const float SPEED_FLOOR_SQ = ${((0.01 / 60) ** 2).toExponential(6)};
  // The nearest the camera a particle flying away from it is made anew, in scene units: a place at depth 0
  // has no picture
  const float NEAREST_BIRTH = 1.0;
  // Schwarzschild radii in the radius of the shadow, sqrt(27) / 2, as the orbiting stars count them
  const float SHADOW_RADII = ${SHADOW_RADII};
  // The fastest a particle is taken to move for its light, as a share of the speed of light: past it the
  // Doppler factor has no end
  const float MOST_BETA = 0.98;
  // The speed share that marks a particle living on the sheet (stepSheet): its place is then where it stands
  // in the main hole's equator, in the hole's radii, and its speed is in those radii per 60 Hz frame
  const float SHEET_PLACE = -2.0;
  // What the speed share of matter in orbit or from a torn star is lowered by while the magnetic field
  // holds it on one of its lines (magnetise), so each stays what it was when the field lets it go: at or
  // below this, the field holds it. It is made anew past Jet Length
  const float LINE_PLACE = -3.0;
  // Expansion: a particle of the flight is out of the field past this many birth discs' radii to the side,
  // and, while space shrinks, within this share of Field Depth of the middle it shrinks toward
  const float EXPANSE_SIDE = 1.0;
  const float EXPANSE_MIDDLE = 0.02;
  // The most pieces a frame of a particle on the sheet is stepped in (a bound the shader's time holds), and
  // the share of its distance from the nearer hole a piece may carry it: near the hole an orbit takes a few
  // frames, and longer pieces cut its curve into a polygon and fling what passes close out of the field
  const int SHEET_STEPS = 24;
  const float SHEET_PIECE = 0.04;
  // The most pieces a frame of a particle that keeps its speed is stepped in off the sheet (a bound the
  // shader's time holds), and the share of its distance from the nearer hole a piece may carry it
  const int FIELD_STEPS = 8;
  const float FIELD_PIECE = 0.1;
  // A particle on the sheet that flies this many times Gravity Reach from the hole is made anew
  const float SHEET_ESCAPE = 1.6;
  // The shape's places a row of their texture (shape_table.ts)
  const int SHAPE_SIDE = ${SHAPE_SIDE};
  // The nearest a particle the shape holds comes to the flat camera, as a share of the black hole's depth:
  // a spring that runs past its place toward the camera would draw it ever larger and at 0 nowhere
  const float SHAPE_NEAREST = 0.05;

  vec4 place;
  vec4 drift;
  vec3 look;
  vec4 segment;
  vec4 style;
  vec3 deposit;
  // The doublings of the frequency the particle's light is seen shifted by this step, times Doppler Tint
  float strokeShift;
  uint seed;
  // What became of the particle this step: 0 it flies on, 1 it left the field and is made anew, 2 a horizon
  // took it and it is made anew outside that horizon. The horizon: in the flat step a circle on the screen,
  // its centre from the vanishing point and its radius in CSS pixels; in space a sphere, in scene units
  int reborn;
  vec3 horizonAt;
  float horizonRadius;
  // The stroke a particle that moved is to draw, which the step leaves for stroke(): its ends on the screen,
  // how far each is from the camera, its two places round the main hole in the hole's equator (along its two
  // directions and the height off it, CSS pixels seen straight on, for the sheet), how far to the far end of
  // the field it is and the share of its opacity it is shown at, then its own move on the screen and its
  // distance from the blast, both in CSS pixels
  bool moved;
  vec4 strokeEnds;
  vec2 strokeAway;
  vec3 rideFrom;
  vec3 rideTo;
  vec2 strokeLook;
  vec2 strokeMeasure;
  // The particle lives on the sheet (stepSheet): its stroke lies on the surface whole
  bool sheetLaid;
  // The gas of matter in orbit: the change of the logarithm of its density where the frame found this
  // particle, per e-fold of the distance from the main hole and per radian round it, times Pressure squared
  // (gasMeet); 0 for what is no gas
  vec2 gasGrade;
  // The main hole's equator as the frame laid it out for the gas (gasPlane), which the loops' pieces push along
  vec3 gasRight;
  vec3 gasUp;

  // How the pull falls with distance, from the square of radius / distance: that square itself at Pull
  // Falloff 2, Newton's law, and the power the knob names otherwise
  float pullFall (float ratioSq) {
    return s_gravityFalloff == 2.0 ? ratioSq : pow(ratioSq, 0.5 * s_gravityFalloff);
  }

  // Newton's pull at "dist" from a hole whose shadow is "shadow" across, per 60 Hz frame squared, in the
  // unit "unitScale" turns CSS pixels at the hole's distance into (1 in the flat step): the law the step
  // pushes by. GM / R^2 at the edge of the main hole's shadow is s_gravityStrength, in CSS pixels, and a
  // hole's mass is its size, so a second hole half as wide pulls twice as hard at its own edge
  float pullAt (float dist, float shadow, float unitScale) {
    return s_gravityStrength * unitScale * (s_holeRadius * unitScale / shadow) * pullFall(shadow * shadow / max(dist * dist, 0.000001));
  }

  // The speed of light per 60 Hz frame, in the unit "unitScale" turns CSS pixels into. It follows from the
  // field's own gravity: the shadow is SHADOW_RADII Schwarzschild radii across and c^2 = 2 GM / r_s. The
  // scene hands the pull over as Gravity times the one the orbiting stars' speed of light gives a hole
  // of this size (advance in scene.ts), so at Gravity 1 the field's light and clock are theirs, at any
  // size of the frame. 0 while gravity is off or pushes
  float lightIn (float unitScale) {
    return sqrt(max(2.0 * SHADOW_RADII * s_gravityStrength * s_holeRadius, 0.0)) * unitScale;
  }

  // What Newton's pull is multiplied by for Relativity. By its own clock a body round a Schwarzschild hole
  // moves by -GM / r^2 (1 + 3 L^2 / (c^2 r^2)), L its angular momentum per mass round the hole, and that
  // term is the whole of relativity for it: the last stable orbit at three Schwarzschild radii, the plunge
  // inside it, the turn of an ellipse's long axis by 6 pi GM / (c^2 a (1 - e^2)) a pass, as the orbiting
  // stars move (orbiters.ts). "momentumSq" is L^2, in one unit with "dist" and the speed of light "light";
  // what keeps no speed falls as Newton has it. Relativity takes that share of the term
  float wellPull (float momentumSq, float dist, float light) {
    if (s_relativity <= 0.0 || light <= 0.0) return 1.0;
    return 1.0 + 3.0 * s_relativity * momentumSq / max(light * light * dist * dist, 0.000001);
  }

  // The speed of a circular orbit at "dist" from a hole whose Newton's pull there is "pull", which matter
  // born in orbit starts at: v^2 = r g (1 + 3 v^2 / c^2), so v^2 = r g / (1 - 3 r g / c^2), a third of
  // the speed of light squared on the last stable orbit. Held near the photon sphere, inside which no
  // orbit is a circle
  float circularSpeed (float dist, float pull, float light) {
    float newton = dist * pull;
    float share = light > 0.0 ? 3.0 * s_relativity * newton / (light * light) : 0.0;
    return sqrt(newton / max(1.0 - share, 0.1));
  }

  // The rate of a far camera's clock at which a body's own clock runs (Far Clock): d tau / dt =
  // (1 - r_s / r) / E, with E = sqrt((1 - r_s / r) (1 + u_t^2) + u_r^2) its energy per mass, u_t its speed
  // round the hole and u_r along the radius, in the speed of light. "from" runs from the hole to the body
  // and is "dist" long, round a hole whose shadow is "shadow" across. At rest it is sqrt(1 - r_s / r); at
  // the horizon it is 0, which is why a far camera never sees anything cross it
  float ownClock (vec3 from, float dist, float shadow, vec3 velocity, float light) {
    float lapse = max(1.0 - shadow / (SHADOW_RADII * max(dist, 0.000001)), 0.0);
    float along = 0.0;
    float aroundSq = 0.0;
    if (light > 0.0) {
      vec3 u = velocity / light;
      along = dot(u, from) / max(dist, 0.000001);
      aroundSq = max(dot(u, u) - along * along, 0.0);
    }
    return lapse / sqrt(max(lapse * (1.0 + aroundSq) + along * along, 0.000001));
  }

  // The turn of space round a spinning hole (Lense-Thirring) at "dist" from one whose shadow is "shadow"
  // across, in radians per 60 Hz frame for a spin of 1: 2 G J / (c^2 r^3) with J = spin G M^2 / c, which
  // is c r_s^2 / (2 r^3), and Drag Falloff powers of the distance faster than that (0 is nature's). Held at
  // the Schwarzschild radius, the most space turns
  float spaceTurn (float dist, float shadow, float light) {
    float schwarzschild = shadow / SHADOW_RADII;
    float held = max(dist, schwarzschild);
    float turn = light * schwarzschild * schwarzschild / (2.0 * held * held * held);
    return s_dragFalloff == 0.0 ? turn : turn * pow(shadow / held, s_dragFalloff);
  }

  // "v" turned by "angle" about the unit vector "axis"
  vec3 turnAbout (vec3 v, vec3 axis, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return v * c + cross(axis, v) * s + axis * (dot(axis, v) * (1.0 - c));
  }

  // Inertia over a step of "span" frames (the frame's own, or fewer by Far Clock): the share of its speed
  // a particle keeps, how many times the push moves it and how many times it adds to its speed. Per 60 Hz
  // frame the speed keeps the share Inertia and gains the push. Matter in orbit ("whole") and the field at
  // Inertia 1 keep all of it, which is free fall; at Inertia 0 the push is a step taken once and nothing
  // of it is kept, the motion the scene had before particles kept any speed
  vec3 inertiaOver (float span, bool whole) {
    if (whole || s_inertia >= 1.0) return vec3(1.0, span, 1.0);
    if (s_inertia <= 0.0) return vec3(0.0, 1.0, 0.0);
    float keep = pow(s_inertia, span);
    float gain = (1.0 - keep) / (1.0 - s_inertia);
    return vec3(keep, gain, gain / max(span, 0.000001));
  }

  // The doublings of its frequency the light of a particle moving at "velocity" is seen shifted by, toward
  // the eye along "toEye" (a unit direction), with the speed of light "light" in the same unit: the Doppler
  // factor g = sqrt(1 - beta^2) / (1 - beta . n), raised to Doppler. The speed a particle keeps is the one
  // its own clock counts, u, which has no limit; seen, it is beta = u / sqrt(1 + u^2). Light that comes in
  // g times bluer comes in g^Beaming times brighter, which the caller lights it by
  float dopplerShift (vec3 velocity, vec3 toEye, float light) {
    if (light <= 0.0) return 0.0;
    vec3 u = velocity / light;
    vec3 beta = u / sqrt(1.0 + dot(u, u));
    float betaSq = min(dot(beta, beta), MOST_BETA * MOST_BETA);
    float along = clamp(dot(beta, toEye), -MOST_BETA, MOST_BETA);
    return s_doppler * log2(sqrt(1.0 - betaSq) / (1.0 - along));
  }


${DRAWN_GLSL}
  // The next number in [0, 1) of the sequence kept in "word"
  float nextOf (inout uint word) {
    word = word * 747796405u + 2891336453u;
    return drawn(word);
  }

  // The next number in [0, 1) of this particle in this step
  float chance () {
    return nextOf(seed);
  }

  // What the climb out of a hole's well does to the light of a particle at "dist" from a hole whose shadow
  // is "shadow" across (the same unit). It keeps (1 - r_s / r)^2 of its light, for a body at rest there, to
  // the power of Redshift, which this gives; and it arrives sqrt(1 - r_s / r) times redder, to the power of
  // Redshift, so what nears a horizon reddens as it fades: those doublings of its frequency, held at four,
  // are added to the stroke's shift. The shadow's radius is 2.6 Schwarzschild radii, nature's. Both come of
  // one climb, and at Redshift 1 the light is its square, with no power taken
  float climbed (float dist, float shadow) {
    float climb = max(1.0 - shadow / (2.6 * max(dist, 0.000001)), 0.0);
    strokeShift += s_redshift * 0.5 * log2(max(climb, 0.004)) * s_shiftTint;
    float kept = climb * climb;
    if (s_redshift != 1.0) kept = pow(climb, 2.0 * s_redshift);
    return kept;
  }

  // Disc Heat: how hot the gas of a thin disc is at "dist" from a hole whose shadow is "shadow" across, in
  // doublings of the disc's hottest (0 there, below 0 everywhere else). Gas that spirals in turns the energy
  // of its fall into heat, and a disc whose inner edge, the last stable orbit r_in = 3 r_s, passes none of
  // it on stands at T ~ r^(-3/4) (1 - sqrt(r_in / r))^(1/4), hottest at 49/36 of r_in (0.48787 there).
  // Inside that ring the gas plunges faster than it cools and is taken to keep its heat. The law's powers
  // are sums of logarithms here, since what reads it wants the logarithm (heated)
  float discHeat (float dist, float shadow) {
    float x = max(dist * SHADOW_RADII / (3.0 * shadow), 49.0 / 36.0);
    return -0.75 * log2(x) + 0.25 * log2(1.0 - inversesqrt(x)) - log2(0.48787);
  }

  // What Disc Heat does to the light of matter in orbit whose heat is "doublings" of the disc's hottest: a
  // glowing body's light goes as the fourth power of its heat and its colour's frequency as the heat
  // itself, both to the power of Disc Heat, so the hottest ring keeps its own colour and the gas farther
  // out is redder and dimmer. Gives the share of the light kept and adds the doublings to the stroke's shift
  float heated (float doublings) {
    strokeShift += s_heat * doublings * s_shiftTint;
    return exp2(4.0 * s_heat * doublings);
  }

  // Numbers in [0, 1) of this particle alone, the same in every step, each from a word of its own: its own
  // light (Light Spread), its own width (Size Spread) and its own pace of pulsing (Pulse)
  float ownLight () {
    return drawn(uint(gl_VertexID) * 2654435761u + 2654435769u);
  }
  float ownWidth () {
    return drawn(uint(gl_VertexID) * 3266489917u + 668265263u);
  }
  float ownPulse () {
    return drawn(uint(gl_VertexID) * 1103515245u + 12345u);
  }

  // A number in [0, 1) of this particle alone, the same in every step: the share seen through the lens
  // past which it goes behind the holes, so in the band behind them the field thins from one layer into
  // the other and no particle flickers between the two
  float ownShare () {
    return drawn(uint(gl_VertexID) * 747796405u + 2891336453u);
  }
  // A number in [0, 1) of this particle alone, the same in every step: below Orbit Birth it is matter in
  // orbit, and among that below Around Second it orbits the second hole
  float ownOrbit () {
    return drawn(uint(gl_VertexID) * 2246822519u + 374761393u);
  }
  float ownSecond () {
    return drawn(uint(gl_VertexID) * 1597334677u + 2654435769u);
  }
  // A number in [0, 1) of this particle alone, the same in every step: below Particles on Sheet it lives on
  // the sheet
  float ownSheet () {
    return drawn(uint(gl_VertexID) * 2166136261u + 16777619u);
  }

  // Whether a stroke from "start" to "end" on the screen lies off the picture past one of its edges, by the
  // margin stroke clips to: stroke would clip all of it away, so a loop that finds it so leaves its light,
  // its shifts and its image alone
  bool offPicture (vec2 start, vec2 end) {
    float margin = max(MIN_CLIP_MARGIN, s_lineWidth * 0.5 + 2.0);
    vec2 least = min(start, end);
    vec2 most = max(start, end);
    return most.x < -margin || most.y < -margin || least.x > s_width + margin || least.y > s_height + margin;
  }

  // How the 3D camera sees a particle that went from "from" to "at" in this step: its stroke from where it
  // stood, through the camera of the frame before, to where it stands, through this one, cut where it
  // crosses the near plane; and its own move on the screen, from "ownFrom" to where it stands, both through
  // the camera of this frame, so a camera that turns or moves lights nothing that stands still (where either
  // is nearer than the near plane, the stroke's own length stands in for it). Writes the stroke's ends and
  // distances and gives where the particle stands as this camera sees it; false for a stroke that is not
  // seen, has no length or lies off the picture
  bool seenStroke (vec3 from, vec3 ownFrom, vec3 at, out vec3 seenTo, out float own) {
    float pivot = s_holeDepth;
    vec3 offset = vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w);
    vec3 fromPivot = vec3(from.xy, from.z - pivot);
    vec3 seenFrom = vec3(dot(u_poseFrom[0].xyz, fromPivot), dot(u_poseFrom[1].xyz, fromPivot), dot(u_poseFrom[2].xyz, fromPivot)) +
      vec3(u_poseFrom[0].w, u_poseFrom[1].w, u_poseFrom[2].w);
    vec3 atPivot = vec3(at.xy, at.z - pivot);
    seenTo = vec3(dot(u_pose[0].xyz, atPivot), dot(u_pose[1].xyz, atPivot), dot(u_pose[2].xyz, atPivot)) + offset;
    vec3 ownPivot = vec3(ownFrom.xy, ownFrom.z - pivot);
    vec3 seenWas = vec3(dot(u_pose[0].xyz, ownPivot), dot(u_pose[1].xyz, ownPivot), dot(u_pose[2].xyz, ownPivot)) + offset;
    own = seenWas.z >= NEAR && seenTo.z >= NEAR ? length(seenTo.xy / seenTo.z - seenWas.xy / seenWas.z) * s_focal : -1.0;
    if (seenFrom.z < NEAR || seenTo.z < NEAR) {
      if (seenFrom.z < NEAR && seenTo.z < NEAR) return false;
      float cut = (NEAR - seenFrom.z) / (seenTo.z - seenFrom.z);
      if (seenFrom.z < NEAR) seenFrom = vec3(seenFrom.xy + (seenTo.xy - seenFrom.xy) * cut, NEAR);
      else seenTo = vec3(seenFrom.xy + (seenTo.xy - seenFrom.xy) * cut, NEAR);
    }
    vec2 vanish = vec2(s_vanishX, s_vanishY);
    vec2 start = seenFrom.xy * (s_focal / seenFrom.z) + vanish;
    vec2 end = seenTo.xy * (s_focal / seenTo.z) + vanish;
    if (end == start || offPicture(start, end)) return false;
    if (own < 0.0) own = length(end - start);
    moved = true;
    strokeEnds = vec4(start, end);
    strokeAway = vec2(seenFrom.z, seenTo.z) / (pivot / s_focal);
    return true;
  }

  // Expansion: space itself grows, by the same share of every distance a second, so the flight's matter
  // moves apart and from any place the rest recedes at a speed that goes as its distance, Hubble's law.
  // It is drawn from the point the camera circles, the middle of the field at the hole's depth: "p" is
  // carried away from there by the share space grew this step (toward it while space shrinks). Matter in
  // orbit, on the sheet or in a shape is bound and keeps its size, as a galaxy does
  vec3 expanded (vec3 p) {
    vec3 middle = vec3(0.0, 0.0, s_holeDepth);
    return middle + (p - middle) * exp(s_expansion * s_frameScale);
  }

  // Whether Expansion has carried a particle out of the field: past its far end or its side while space
  // grows, into the middle while it shrinks. It is then made anew anywhere in the field (rebirth): matter
  // made evenly everywhere in a space that grows evenly keeps the field as full at every place
  bool expandedOut (vec3 p) {
    if (s_expansion > 0.0) return p.z > s_farZ || dot(p.xy, p.xy) > EXPANSE_SIDE * EXPANSE_SIDE * s_spawnRadius * s_spawnRadius;
    vec3 from = p - vec3(0.0, 0.0, s_holeDepth);
    return dot(from, from) < EXPANSE_MIDDLE * EXPANSE_MIDDLE * s_farZ * s_farZ;
  }

  // The doublings of its frequency the light of the flight's matter "away" from the camera is stretched
  // by on its way through growing space: 1 + z = 1 + Far Redshift times its share of Field Depth, Hubble's
  // law for light (z = H d / c), bluer by as much while space shrinks. Its light dims by the Doppler's
  // Beaming, as any shift's does. Gives the share of the light kept and adds the doublings to the stroke
  float stretched (float away) {
    float shift = (s_expansion > 0.0 ? -1.0 : 1.0) * log2(1.0 + s_farRedshift * clamp(away / s_farZ, 0.0, 1.0));
    strokeShift += shift * s_shiftTint;
    return exp2(s_beam * shift);
  }

  // ---- The gas of matter in orbit (Collisions, Pressure) ----
  // Matter in orbit is a cloud of test particles until these make it a gas, which has two things a cloud
  // has not. Gas at one place moves together: a particle's speed in the equator relaxes toward the mean of
  // the matter round it, its speed along the radius toward theirs and its speed round the hole toward the
  // turn they would make as one body with the angular momentum they hold. That takes nothing from the
  // angular momentum of the whole, turns the motion of streams that cross into heat, which is lost, and in a
  // disc that turns faster inside than outside it is viscosity: the inner matter is held back and falls in,
  // the outer is sped up and carries the angular momentum out, so a ring spreads both ways. And gas pushes
  // from where it is dense to where it is thin, by -c_s^2 grad(Sigma) / Sigma, c_s its sound speed and
  // Sigma the matter over a patch of the equator.
  // What the matter round a particle is, is read from a map made before the step from the records
  // themselves (takeGas in field_feedback.ts): the census adds each particle into the four cells round its
  // place, and the means are read back with the same four weights, which is what keeps the sum.
${GAS_GLSL}
  // The gas's means where a particle stands at "spot" of the equator (the hole's radii), from the four cells
  // round it by the weights the census added it with: the mean speed along the radius (radii per 60 Hz
  // frame), the mean turn round the hole (radians per frame), the change of the mass in a cell per e-fold
  // of the distance and per radian round the hole, and in "mass" that mass itself. False outside the map
  bool gasAt (vec2 spot, out vec4 means, out float mass) {
    means = vec4(0.0);
    mass = 0.0;
    vec2 cell = gasCell(spot);
    if (cell.x < 0.0) return false;
    vec2 at = cell - 0.5;
    vec2 low = floor(at);
    vec2 share = at - low;
    ivec2 corner = ivec2(low);
    for (int i = 0; i < 4; i++) {
      ivec2 nudge = ivec2(i & 1, i >> 1);
      int row = corner.y + nudge.y;
      if (row < 0 || row >= GAS_SIDE) continue;
      float weight = (nudge.x == 1 ? share.x : 1.0 - share.x) * (nudge.y == 1 ? share.y : 1.0 - share.y);
      int column = (corner.x + nudge.x + GAS_SIDE) % GAS_SIDE;
      means += weight * texelFetch(u_gasMeans, ivec2(column, row), 0);
      // The mass stands in the map's second half, and is read only for the pressure
      if (u_gas.y > 0.0) mass += weight * texelFetch(u_gasMeans, ivec2(column + GAS_SIDE, row), 0).r;
    }
    return true;
  }

  // What the gas does to a particle of it this frame, read once where the frame finds it. Collisions: its
  // speed in the equator goes the share gasShare of the way to the gas's mean there. The census weighed it
  // by that share, so each particle's change is its weight times its distance from a mean of those weights,
  // and the changes of the angular momentum add up to nothing. Pressure: the change of the logarithm of the
  // density there, times Pressure squared, which the loops push it by (gasPush). The density is the mass in
  // a cell over the cell's patch of the equator, which grows as the distance squared, so its logarithm
  // changes by the change of the mass over the mass, less 2 an e-fold. Both are read with the census's
  // weights, so a particle's own share of a cell pushes it nowhere, and the mass counts from one particle
  // up (GAS_ONE): with less than a particle round it there is no gas to push
  void gasMeet () {
    vec3 from;
    vec3 velocity;
    vec3 toSecond;
    float shadow;
    float seenScale;
    gasStand(place, drift.xyz, from, velocity, toSecond, shadow, seenScale);
    if (!gasOfMain(from, toSecond)) return;
    vec3 right;
    vec3 up;
    gasPlane(right, up);
    // The loops' pieces push along the same plane (gasPush), which is laid out here once a frame
    gasRight = right;
    gasUp = up;
    vec2 spot = vec2(dot(from, right), dot(from, up)) / shadow;
    vec4 means;
    float mass;
    if (!gasAt(spot, means, mass)) return;
    gasGrade = vec2(means.z - 2.0 * mass, means.w) * (u_gas.y * u_gas.y / (mass + GAS_ONE));
    if (u_gas.x <= 0.0) return;
    float radii = length(spot);
    vec2 away = spot / radii;
    vec3 outward = right * away.x + up * away.y;
    vec3 around = up * away.x - right * away.y;
    vec3 toMean = outward * (means.x * shadow - dot(velocity, outward)) + around * (means.y * radii * shadow - dot(velocity, around));
    drift.xyz += toMean * (gasShare(radii) / seenScale);
  }

  // Pressure: the push on a particle of the gas that stands "from" off the main hole, per 60 Hz frame
  // squared in the unit of "from" and of the shadow's radius "shadow". -c_s^2 grad(Sigma) / Sigma with the
  // sound speed Pressure times the speed of a circular orbit there, whose square over the distance is the
  // orbit's turn squared times the distance: the hole's pull there, times Pressure squared, times the
  // change of the logarithm of the density per e-fold of the distance and per radian round the hole, down
  // the density. The change is the one the frame found (gasGrade) and the plane the one it laid out (gasRight,
  // gasUp); the pull and the directions in the plane are the piece's own
  vec3 gasPush (vec3 from, float shadow) {
    vec2 spot = vec2(dot(from, gasRight), dot(from, gasUp)) / shadow;
    float radii = max(length(spot), 0.000001);
    vec2 away = spot / radii;
    vec2 push = (away * gasGrade.x + vec2(-away.y, away.x) * gasGrade.y) * (-gasTurnSq(radii) * radii * shadow);
    return gasRight * push.x + gasUp * push.y;
  }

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

${SHAPE_SPOT_GLSL}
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

  // The loop of a particle the shape holds. It is pulled to its place as by a damped spring whose motion is
  // worked out exactly over the step, so it is the same at any frame rate: from x0 off its place at speed v0,
  // after t frames it is e^(-zeta w t) (x0 cos(wd t) + (v0 + zeta w x0) sin(wd t) / wd) off it,
  // wd = w sqrt(1 - zeta^2). Within the core w is the rate Gather gives; beyond it w falls so the pull, w^2
  // times the distance, falls as a hole's does with Pull Falloff, and the step takes w as it stands at the
  // step's start. The flight, the holes and the horizon leave it alone
  void stepShape (float mine) {
    uint id = uint(gl_VertexID);
    // Its rank is its claim's; in B it is moved along the curve by up to Shuffle of it
    float rankA = look.y - CLAIMED;
    float rankB = fract(rankA + u_shape[0].w * drawn(id * 3812015801u + 1759714725u));
    uint word = id * 1597334677u + 3266489917u;
    vec2 inCell = vec2(nextOf(word), nextOf(word)) - 0.5;
    vec3 scatter = (vec3(nextOf(word), nextOf(word), nextOf(word)) + vec3(nextOf(word), nextOf(word), nextOf(word)) - 1.0) * u_shape[3].x;
    // Its circle: Stir and Stir Rate, each spread round its own by its Spread, clockwise on the screen below
    // Stir Clockwise
    float circle = u_shape[3].y * (1.0 + u_shape[5].y * (2.0 * nextOf(word) - 1.0));
    float pace = u_shape[3].z * (1.0 + u_shape[5].z * (2.0 * nextOf(word) - 1.0)) * (nextOf(word) < u_shape[5].w ? 1.0 : -1.0);
    float phase = nextOf(word);
    vec2 local = vec2(0.0);
    if (u_shape[4].x > 0.0) local = shapePlace(rankA, u_shape[4].x, 0) + inCell * u_shape[4].z;
    if (u_shape[4].y > 0.0) {
      vec2 inB = shapePlace(rankB, u_shape[4].y, 1) + inCell * u_shape[4].w;
      local = u_shape[4].x > 0.0 ? mix(local, inB, mine) : inB;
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
    float unit = u_shape[1].z * s_holeDepth * u_shape[5].x / s_focal;
    if (inSpace && u_shape[1].w > 0.0) {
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
    float turnWas = TWO_PI * fract(pace * u_shape[3].w + phase);
    vec3 circleNow = (frame[0] * cos(turnNow) + frame[1] * sin(turnNow)) * circle;
    vec3 circleWas = (frame[0] * cos(turnWas) + frame[1] * sin(turnWas)) * circle;

    vec3 off = carried - circleWas - home;
    float t = s_frameScale;
    float rate = u_shape[2].z;
    float zeta = u_shape[2].w;
    // Beyond the core the pull falls as (core / distance)^falloff of the spring's at the core, the distance
    // taken where the viewer sees the particle on the shape's plane, as the shape reaches it (shapeSpot): one
    // far behind its place but seen on it comes up out of the depth at the spring's pace
    float core = u_shape[6].w * unit;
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
      moved = end != start;
      strokeEnds = vec4(start, end);
      strokeLook = vec2(at.z / s_farZ, 1.0);
      strokeMeasure = vec2(length(end - start), length(end - vec2(s_revealX, s_revealY)));
      return;
    }
    // In 3D as stepSpace sees a particle, its own move counted from where it was carried to
    vec3 seenTo;
    float own;
    if (!seenStroke(was, carried, at, seenTo, own)) return;
    float worldPerPixel = s_holeDepth / s_focal;
    strokeLook = vec2(min(seenTo.z / s_farZ, 1.0), 1.0);
    vec3 blast = vec3((vec2(s_revealX, s_revealY) - vanish) * worldPerPixel, s_holeDepth);
    strokeMeasure = vec2(own, length(at - blast) / worldPerPixel);
  }

  // ---- Particles on Sheet: matter that lives in the main hole's equator ----
  // A particle on the sheet has a place in the equator and a speed there, in the main hole's radii, and moves
  // by the law the flight's matter in orbit moves by: Newton's pull with relativity's term (wellPull), whose last stable
  // orbit stands at three Schwarzschild radii and inside which matter plunges, a second hole's pull, and
  // Viscosity, which takes its angular momentum so that it spirals in. It is drawn on the sheet where the
  // sheet's own measure puts it: the sheet stands where light passing the hole at a distance is seen and lies
  // as deep as time is slowed at the nearest that light comes (dent() in webgl_shaders.ts), so a body at r
  // stands where light whose nearest approach is r is seen, b = r / sqrt(1 - r_s / r), and lies as deep as
  // its own clock is slowed. Its last stable orbit is then a ring on the wall of the throat, and inside it
  // the plunge runs down the wall to the throat's bottom at the photon sphere, where the shadow takes it.

  // The main hole's well on the sheet in the hole's radii: the share of the hole's radius its throat stands
  // at (Well Width), and the distance from the hole inside which the well's bottom takes a particle: the
  // photon sphere of the hole the well is drawn for, or the surface of a star in its stead
  vec2 sheetWell () {
    float width = u_sheetWell.x / max(u_ride.z * s_holeRadius, 0.000001);
    float bottom = 1.5 / SHADOW_RADII;
    if (u_sheetWell.w >= 1.0) {
      // The star's radius is the nearest approach of light seen grazing its surface (sheetDent)
      float x = 1.0 / u_sheetWell.w;
      bottom = 1.0 / SHADOW_RADII / (x / (3.0 * cos(acos(-x) / 3.0)));
    }
    return vec2(width, bottom * width);
  }

  // Where the sheet draws a body at "at" (the hole's radii, in the equator): the place of the plane, CSS pixels
  // seen straight on at the hole's distance, where light whose nearest approach is that distance is seen
  vec2 sheetSpot (vec2 at, float width) {
    float r = length(at);
    if (r <= 0.000001) return vec2(0.0);
    float own = max(r / width, 1.5 / SHADOW_RADII);
    float seen = own / sqrt(max(1.0 - 1.0 / (SHADOW_RADII * own), 0.000001));
    return at * (seen * width * s_holeRadius / r);
  }

  // The pull at "at" (the hole's radii) on what moves at "speed" there, in radii per 60 Hz frame squared:
  // the main hole's and the second's, the same law the flight's matter in orbit feels, in its own measure,
  // with the speed of light "light" in it
  vec2 sheetPull (vec2 at, vec2 speed, vec2 second, float secondRadius, float light) {
    float toRadii = 1.0 / max(s_holeRadius, 0.000001);
    float r = max(length(at), 0.000001);
    float momentum = at.x * speed.y - at.y * speed.x;
    vec2 pull = -at / r * (pullAt(r, 1.0, toRadii) * wellPull(momentum * momentum, r, light));
    if (secondRadius > 0.0) {
      vec2 from = at - second;
      float d = max(length(from), 0.000001);
      float about = from.x * speed.y - from.y * speed.x;
      pull -= from / d * (pullAt(d, secondRadius, toRadii) * wellPull(about * about, d, light));
    }
    return pull;
  }

  // A particle born on the sheet: evenly in radius, so as much more crowded toward the hole as a disc fed from
  // outside is, between the last stable orbit (or just outside the well's
  // bottom, if that is wider) and Gravity Reach, moving round the hole the way Orbital Force turns at Sheet
  // Orbit of a circular orbit's speed there, scattered by Orbit Scatter. At Sheet Orbit 1 it circles and
  // Viscosity winds it in; below 1 it falls in on an ellipse, at 0 straight down the well
  void sheetBirth (float alpha) {
    vec2 well = sheetWell();
    float inner = max(3.0 / SHADOW_RADII, well.y * 1.2);
    float outer = max(s_gravityReach / max(s_holeRadius, 0.000001), inner * 1.5);
    float r = mix(inner, outer, chance());
    float angle = chance() * TWO_PI;
    vec2 outward = vec2(cos(angle), sin(angle));
    vec2 at = outward * r;
    float light = lightIn(1.0 / max(s_holeRadius, 0.000001));
    float circular = circularSpeed(r, length(sheetPull(at, vec2(0.0), vec2(0.0), 0.0, light)), light);
    float scatter = 1.0 + s_orbitScatter * (2.0 * chance() - 1.0);
    // The flat orbital force turns a particle toward (-toHole.y, toHole.x), as orbitBirth sets it going
    vec2 along = vec2(outward.y, -outward.x) * s_orbitSense;
    place = vec4(at, 0.0, SHEET_PLACE);
    drift = vec4(along * (circular * s_sheetOrbit * scatter), 0.0, alpha);
  }

  // The loop on the sheet: the particle moves in the equator by the pull of the holes in pieces each short
  // beside its distance from the nearer hole, in its own time (Far Clock), its speed held under light's,
  // loses angular momentum to Viscosity, is taken at the well's bottom (or a second hole's throat) and made
  // anew, and its stroke is laid on the surface from where the sheet drew it to where it draws it now
  void stepSheet () {
    vec2 well = sheetWell();
    bool hasHole = s_hasHole > 0.5;
    vec2 at = place.xy;
    vec2 was = at;
    vec2 speed = drift.xy;
    float toRadii = 1.0 / max(u_ride.z * s_holeRadius, 0.000001);
    vec2 second = u_sheetWell2.xy * toRadii;
    float secondRadius = hasHole && s_companionRadius > 0.0 && u_sheetWell2.w > 0.0 ? s_companionRadius / max(s_holeRadius, 0.000001) : 0.0;
    bool taken = false;
    if (hasHole && s_gravityStrength > 0.0) {
      float light = lightIn(1.0 / max(s_holeRadius, 0.000001));
      float left = s_frameScale;
      for (int i = 0; i < SHEET_STEPS; i++) {
        if (left <= 0.0) break;
        float near = length(at);
        if (secondRadius > 0.0) near = min(near, length(at - second));
        vec2 pull = sheetPull(at, speed, second, secondRadius, light);
        float fast = max(length(speed), sqrt(length(pull) * max(near, 0.000001)));
        float piece = i == SHEET_STEPS - 1 ? left : min(left, SHEET_PIECE * near / max(fast, 0.000001));
        // The piece in the particle's own time, by Far Clock
        float span = piece;
        if (s_farClock > 0.0) {
          float pace = ownClock(vec3(at, 0.0), length(at), 1.0, vec3(speed, 0.0), light);
          if (secondRadius > 0.0) pace *= ownClock(vec3(at - second, 0.0), length(at - second), secondRadius, vec3(speed, 0.0), light);
          span *= mix(1.0, pace, s_farClock);
        }
        speed += pull * span;
        float fastest = length(speed);
        if (fastest > MOST_BETA * light) speed *= MOST_BETA * light / fastest;
        at += speed * span;
        left -= piece;
        if (length(at) < well.y || (secondRadius > 0.0 && length(at - second) < secondRadius)) {
          taken = true;
          break;
        }
      }
    } else {
      at += speed * s_frameScale;
    }
    float r = length(at);
    vec2 hole = vec2(s_holeX, s_holeY);
    if (hasHole && taken) {
      if (s_ringFed > 0.5) {
        vec2 seen = u_sheetU.xy * at.x + u_sheetV.xy * at.y;
        bool byMain = r < well.y;
        deposit = vec3(seen, byMain ? s_ringCaptureEnergy : -s_ringCaptureEnergy);
        if (!byMain && s_companionFed < 0.5) deposit = vec3(0.0);
      }
      reborn = 2;
      return;
    }
    if (r > SHEET_ESCAPE * max(s_gravityReach / max(s_holeRadius, 0.000001), 3.0)) {
      reborn = 1;
      return;
    }
    // Viscosity round the nearer hole, as matter in orbit loses it in the other two loops
    if (s_viscosity > 0.0 && r > 0.000001) {
      vec2 centre = secondRadius > 0.0 && length(at - second) < r ? second : vec2(0.0);
      vec2 outward = at - centre;
      float away = length(outward);
      if (away > 0.000001) {
        outward /= away;
        float radial = dot(speed, outward);
        vec2 around = speed - outward * radial;
        float turned = length(around) / away * s_frameScale;
        speed = outward * radial + around * max(1.0 - s_viscosity * turned, 0.5);
      }
    }
    place.xy = at;
    drift.xy = speed;

    vec2 from = sheetSpot(was, well.x);
    vec2 to = sheetSpot(at, well.x);
    moved = to != from;
    if (!moved) return;
    sheetLaid = true;
    // Seen straight on at the hole's distance, which stroke() lays on the surface
    strokeEnds = vec4(hole + from, hole + to);
    rideFrom = vec3(from, 0.0);
    rideTo = vec3(to, 0.0);
    // Light from near the hole climbs out of its well, by the particle's own distance
    float light = 1.0;
    if (hasHole && s_redshift > 0.0) {
      light = climbed(r, 1.0);
      if (secondRadius > 0.0) light *= climbed(length(at - second), secondRadius);
    }
    // What lives on the sheet is a disc's gas, as hot as a disc is at its distance from the nearer hole
    if (hasHole && s_heat > 0.0) {
      bool bySecond = secondRadius > 0.0 && length(at - second) < r;
      light *= heated(discHeat(bySecond ? length(at - second) : r, bySecond ? secondRadius : 1.0));
    }
    // and is shifted by its own motion, seen from the sheet's camera: the side of the disc coming toward the
    // camera bluer and brighter, the side going away redder and dimmer
    if (s_doppler > 0.0 && hasHole && s_gravityStrength > 0.0) {
      vec3 velocity = u_sheetU.xyz * speed.x + u_sheetV.xyz * speed.y;
      vec3 place3 = u_sheetU.xyz * (to.x * u_ride.z) + u_sheetV.xyz * (to.y * u_ride.z) + u_sheetO.xyz;
      float shift = dopplerShift(velocity, -normalize(place3), lightIn(1.0 / max(s_holeRadius, 0.000001)));
      light *= exp2(s_beam * shift);
      strokeShift += shift * s_shiftTint;
    }
    strokeLook = vec2(0.0, light);
    strokeMeasure = vec2(length(to - from), length(hole + to - vec2(s_revealX, s_revealY)));
  }

  // A particle born in orbit (Orbit Birth): in the band Orbit Radius and Orbit Spread lay round the main
  // hole, or round the second by Around Second, evenly by area, in the main hole's equator (the plane
  // across the swirl's axis; the screen in the flat step) lifted off it by up to Orbit Thickness of its
  // radius, moving round the hole the way Orbital Force turns at the speed of a circular orbit in the pull
  // the step pushes by (circularSpeed), scattered by Orbit Scatter, plus the speed of the hole it
  // orbits. It does not fly (its speed share is 0), keeps all its speed whatever Inertia says and feels no
  // Orbital Force, so from then on gravity alone moves it: it precesses, plunges inside the last stable
  // orbit, and round a pair it is shared, torn and passed between the two. False without a pull to orbit in
  bool orbitBirth (float alpha) {
    if (s_gravityStrength <= 0.0) return false;
    bool inSpace = s_threeD > 0.5;
    bool second = s_companionRadius > 0.0 && ownSecond() < s_orbitSecond;
    float shadow = second ? s_companionRadius : s_holeRadius;
    float capture = second ? s_companionCapture : s_captureRadius;
    float inner = max(s_orbitRadius - 0.5 * s_orbitSpread, 0.0);
    float outer = max(s_orbitRadius + 0.5 * s_orbitSpread, inner);
    float radii = sqrt(mix(inner * inner, outer * outer, chance()));
    // CSS pixels at the hole's distance, held outside the capture
    float dist = max(radii * shadow, capture * 1.05 + 0.5);
    float angle = chance() * TWO_PI;
    float lift = s_orbitThick * dist * (chance() + chance() - 1.0);
    float scatter = 1.0 + s_orbitScatter * (2.0 * chance() - 1.0);
    if (inSpace) {
      float worldPerPixel = s_holeDepth / s_focal;
      vec3 centre = second ? vec3(s_companionWorldX, s_companionWorldY, s_companionWorldZ) : vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ);
      vec3 carried = second ? vec3(s_companionVelX, s_companionVelY, s_companionVelZ) : vec3(s_holeVelX, s_holeVelY, s_holeVelZ);
      vec3 swirl = vec3(s_swirlX, s_swirlY, s_swirlZ);
      vec3 first = normalize(cross(swirl, abs(swirl.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
      vec3 across = cross(swirl, first);
      vec3 offset = ((first * cos(angle) + across * sin(angle)) * dist - swirl * lift) * worldPerPixel;
      float away = dist * worldPerPixel;
      float speed = circularSpeed(away, pullAt(away, shadow * worldPerPixel, worldPerPixel), lightIn(worldPerPixel)) * scatter;
      place = vec4(centre + offset, 0.0);
      drift = vec4(normalize(cross(-offset, swirl)) * (speed * s_orbitSense) + carried, alpha);
    } else {
      vec2 centre = second ? vec2(s_companionX, s_companionY) : vec2(s_holeX, s_holeY);
      vec2 carried = second ? vec2(s_companionVelX, s_companionVelY) : vec2(s_holeVelX, s_holeVelY);
      vec2 outward = vec2(cos(angle), sin(angle));
      float speed = circularSpeed(dist, pullAt(dist, shadow, 1.0), lightIn(1.0)) * scatter;
      // The flat orbital force turns a particle toward (-toHole.y, toHole.x), and toHole is -outward
      vec2 along = vec2(outward.y, -outward.x) * s_orbitSense;
      float toScene = s_holeDepth / s_focal;
      place = vec4((centre + outward * dist - vec2(s_vanishX, s_vanishY)) * toScene, s_holeDepth, 0.0);
      drift = vec4((along * speed + carried) * toScene, 0.0, alpha);
    }
    return true;
  }

  // Matter torn from a star (Tidal Radius): a share of the field, chosen afresh for each star, is set where
  // the star came apart, each piece scattered round its place by a twentieth of its distance and round its
  // velocity by Debris Spread of it, plus the main hole's own speed. The star's place comes in
  // Schwarzschild radii from the hole and its velocity in the speed of light, and the field's own speed of
  // light carries them over, so the debris flies on the star's orbit in the field's gravity: what the spread
  // gives more energy leaves the hole, what it gives less comes back round and falls in. Like matter in
  // orbit it does not fly and keeps all its speed (its speed share below 0) until a horizon takes it
  void burstBirth () {
    bool inSpace = s_threeD > 0.5;
    float worldPerPixel = inSpace ? s_holeDepth / s_focal : 1.0;
    float shadow = s_holeRadius * worldPerPixel;
    float light = lightIn(worldPerPixel);
    vec3 star = vec3(s_burstX, s_burstY, s_burstZ) * (shadow / SHADOW_RADII);
    vec3 velocity = vec3(s_burstVX, s_burstVY, s_burstVZ) * light;
    vec3 shake = vec3(chance(), chance(), chance()) * 2.0 - 1.0;
    vec3 kick = vec3(chance() + chance(), chance() + chance(), chance() + chance()) - 1.0;
    vec3 offset = star + shake * (0.05 * length(star));
    vec3 speed = velocity + kick * (s_burstSpread * length(velocity));
    if (inSpace) {
      place = vec4(vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ) + offset, -1.0);
      drift = vec4(speed + vec3(s_holeVelX, s_holeVelY, s_holeVelZ), drift.w);
    } else {
      float toScene = s_holeDepth / s_focal;
      place = vec4((vec2(s_holeX, s_holeY) + offset.xy - vec2(s_vanishX, s_vanishY)) * toScene, s_holeDepth, -1.0);
      drift = vec4((speed.xy + vec2(s_holeVelX, s_holeVelY)) * toScene, 0.0, drift.w);
    }
  }

  // The magnetic field round the main hole (Magnetic Field), which throws jets out of a disc's gas. It is
  // told by its lines, which stand about the swirl's axis, the disc's own: a line is where the flux
  // r^nu - |z| r^(nu - 1) is one number, r the distance from the hole and |z| the height off the equator,
  // and nu is Field Shape: at 1 the lines are parabolas that leave the equator leaning 45 degrees out and
  // close round the axis as they rise (Blandford and Znajek's field), below 1 they open toward a cone,
  // above 1 they close faster. A line is named by its foot, the distance at which it crosses the equator.
  // This is the flux at "dist" from the hole and "up" off its equator, over r^(nu - 1), and that power
  float fluxOn (float dist, float up, out float power) {
    power = s_magnetShape == 1.0 ? 1.0 : pow(dist, s_magnetShape - 1.0);
    return power * (dist - up);
  }

  // What the field does over "span" frames to matter in orbit "from" the hole (whose shadow is "shadow"
  // across), moving at "velocity" beside it: both come back changed, and "tied" says whether the field
  // holds it. "fluxBefore" is the flux it stood on before this piece's move, below 0 when it was free.
  // The field is ordered out to Field Reach in the disc: the lines whose feet lie inside it. Farther out
  // a disc's field is tangled, which is what Viscosity stands for. The disc's body is too dense for the
  // field to move, so the field takes hold of gas that stands higher off the equator than Field Height of
  // its distance from the axis on one of those lines, and lets go of what comes back down to half that
  // turning no faster than an orbit, which falls on as the disc's gas does. What it has spun up past an
  // orbit it keeps: let go there, that gas flew out across the disc in a spray.
  // What it holds it holds to its line and turns with it:
  // - a line turns as what it is rooted in. One whose foot lies inside the last stable orbit (three
  //   Schwarzschild radii) threads the hole and turns at half the rate of the horizon, which the scene
  //   hands over (s_magnetTurn, 0 for a hole that does not spin); one rooted in the disc turns at the rate
  //   of a circular orbit at its foot;
  // - the speed round the axis goes to the line's, and the speed across the line dies, both at Magnetic
  //   Field times the rate of an orbit at the foot, and the place is put back on the line it left by the
  //   share of the speed across that died. So gas is a bead on a turning wire: where the wire leans out
  //   more than 30 degrees from the axis and turns as fast as an orbit or faster, the bead is flung out
  //   along it (Blandford and Payne), and the lines carry it round toward the axis into a jet. A line that
  //   turns slower than an orbit brakes its gas instead, which slides down it into the hole: a hole that
  //   spins slowly throws no jet through its own lines;
  // - the field turns matter only as far from the axis as Field Lever times the foot (the Alfven radius,
  //   past which the matter's own inertia winds the lines up): there the speed round the axis is the most
  //   it gets, so the lever sets how fast a jet ends. Past it the lines still guide the matter.
  // The speed kept is the one its own clock counts, so a line that turns faster than light far out gives
  // a speed past light's by that clock and below it as seen
  void magnetise (inout vec3 from, inout vec3 velocity, vec3 axis, float shadow, float unitScale, float light, float span, float fluxBefore, inout bool tied) {
    float lift = dot(from, axis);
    float up = abs(lift);
    float distSq = dot(from, from);
    float acrossSq = max(distSq - up * up, 0.0);
    // The disc's body, where most of the gas is and the field has no hold: no root is taken for it
    if (!tied && up * up <= s_magnetHeight * s_magnetHeight * acrossSq) return;
    float dist = sqrt(distSq);
    float across = sqrt(acrossSq);
    float power;
    float flux = fluxOn(dist, up, power);
    float foot = s_magnetShape == 1.0 ? flux : pow(max(flux, 0.0), 1.0 / s_magnetShape);
    // On the axis there is nothing to turn about
    if (across <= 0.000001 * dist) return;
    vec3 outward = (from - axis * lift) / across;
    vec3 rise = axis * (lift < 0.0 ? -1.0 : 1.0);
    vec3 around = cross(axis, outward);
    if (!tied) {
      if (up <= s_magnetHeight * across || foot >= s_magnetReach * shadow) return;
      tied = true;
    } else if (up < 0.5 * s_magnetHeight * across && abs(dot(velocity, around)) <= circularSpeed(dist, pullAt(dist, shadow, unitScale), light)) {
      tied = false;
      return;
    }
    // The line's direction, out from the axis and up off the equator: across the flux's slope
    vec2 lean = vec2(dist * dist + (s_magnetShape - 1.0) * up * up - s_magnetShape * dist * up, across * (s_magnetShape * dist - (s_magnetShape - 1.0) * up));
    vec2 slope = vec2(lean.y, -lean.x) / (dist * dist);
    float leanLength = length(lean);
    lean = leanLength > 0.0 ? lean / leanLength : vec2(0.0, 1.0);
    vec3 line = outward * lean.x + rise * lean.y;

    float schwarzschild = shadow / SHADOW_RADII;
    float last = 3.0 * schwarzschild;
    float held = max(foot, 0.9 * last);
    float orbit = circularSpeed(held, pullAt(held, shadow, unitScale), light) / held * s_orbitSense;
    float rate = mix(s_magnetTurn * light / schwarzschild, orbit, smoothstep(0.9 * last, 1.1 * last, foot));
    float root = max(foot, schwarzschild);
    float tie = s_magnet * sqrt(pullAt(root, shadow, unitScale) / root);
    float edge = s_magnetLever * root;
    float turned = 1.0 - smoothstep(0.8 * edge, 1.2 * edge, across);
    // and just above the disc's body the gas still rubs on the disc: the field turns it the less the nearer
    // it stands to the height where the field lets go. Turned there in full, what dips back into the body
    // left it faster than an orbit and flew out across the disc
    turned *= smoothstep(0.5 * s_magnetHeight * across, 2.0 * s_magnetHeight * across, up);

    float turning = dot(velocity, around);
    float along = dot(velocity, line);
    vec3 off = velocity - around * turning - line * along;
    float keepOff = exp(-tie * span);
    velocity = line * along + off * keepOff + around * mix(rate * across, turning, exp(-tie * turned * span));
    // Back onto the line it stood on, no farther than a quarter of its distance (a floor under the slope
    // keeps the division whole on the axis)
    if (fluxBefore >= 0.0) {
      float shift = (fluxBefore - flux) / power / max(dot(slope, slope), 0.000001) * (1.0 - keepOff);
      vec2 back = slope * shift;
      float most = 0.25 * dist;
      float backLength = length(back);
      if (backLength > most) back *= most / backLength;
      from += outward * back.x + rise * back.y;
    }
  }

  // A new particle at the far end of the field: somewhere in the birth disc, with a colour of the palette
  // by its weight. One a horizon took comes back outside it, so a horizon wider than the birth disc cannot
  // swallow the whole field: a few places are tried, then it is put on the horizon's rim
  void rebirth (bool onSheet) {
    bool inSpace = s_threeD > 0.5;
    // A field that flies away from the camera (s_speed below 0) is made anew just in front of it instead, where
    // a field flying in leaves, somewhere within one step of its flight: the same field run backward
    // (a flight toward the camera draws no number here, so its field is the one it always was)
    float bornZ = s_farZ;
    if (s_speed < 0.0) bornZ = max(chance() * -s_speed * s_frameScale, NEAREST_BIRTH);
    // While space grows or shrinks (Expansion) matter is made anew at every depth of the field alike
    if (s_expansion != 0.0) bornZ = mix(NEAREST_BIRTH, s_farZ, chance());
    // What a place where it is born is multiplied by to stand beside the horizon, and how far behind the
    // horizon's centre that lies
    float spawnScale = inSpace ? 1.0 : s_focal / bornZ;
    float deep = inSpace ? bornZ - horizonAt.z : 0.0;
    vec2 at = vec2(0.0);
    bool placed = false;
    for (int attempt = 0; attempt < RESPAWN_TRIES; attempt++) {
      float angle = chance() * TWO_PI;
      float radius = s_spawnRadius * sqrt(chance());
      at = vec2(cos(angle), sin(angle)) * radius;
      vec2 away = at * spawnScale - horizonAt.xy;
      if (reborn < 2 || dot(away, away) + deep * deep >= horizonRadius * horizonRadius) {
        placed = true;
        break;
      }
    }
    // Matter does not appear at a horizon: one the far end cannot hold outside it comes back anywhere out
    // to the edge of what is seen (the frame's corners flat, the birth disc in space), evenly by area, as
    // new matter arriving from afar, and falls in from there. Put on the rim, it heaped into a ring of even
    // brightness round the shadow with a hard outer edge
    if (!placed) {
      float angle = chance() * TWO_PI;
      float outer = max(inSpace ? s_spawnRadius : 0.5 * length(vec2(s_width, s_height)), horizonRadius * 2.0);
      float radius = sqrt(mix(horizonRadius * horizonRadius, outer * outer, chance()));
      at = (horizonAt.xy + vec2(cos(angle), sin(angle)) * radius) / spawnScale;
    }

    float target = chance() * u_paletteSize.y;
    vec3 rgb = vec3(255.0);
    int colors = int(u_paletteSize.x);
    for (int i = 0; i < ${FIELD_PALETTE}; i++) {
      if (i >= colors) break;
      rgb = u_palette[i].rgb;
      if (target <= u_palette[i].w) break;
    }
    float alpha = 0.3 + chance() * 0.7;
    float phase = chance() * TWO_PI;
    // 99% of particles stay near the base speed, 1% reach up to 100x
    float r = chance();
    // Made anew, it is the field's: no shape has a claim on it
    look = vec3(phase, 0.0, uintBitsToFloat(${COLOR_KEPT}u | uint(rgb.r) | (uint(rgb.g) << 8u) | (uint(rgb.b) << 16u)));
    if (onSheet) {
      sheetBirth(alpha);
      return;
    }
    if (s_hasHole > 0.5 && s_orbitShare > 0.0 && ownOrbit() < s_orbitShare && orbitBirth(alpha)) return;
    place = vec4(at, bornZ, 1.0 + s_speedVariance * (2.0 + r * r * r * r * r * 98.0));
    drift = vec4(0.0, 0.0, 0.0, alpha);
  }

  // Liang-Barsky: narrows the share of a stroke that is kept ("span", from and to) by one edge of the
  // picture. False when nothing of the stroke is left
  bool clipAgainst (float p, float q, inout vec2 span) {
    if (p == 0.0) return q >= 0.0;
    float t = q / p;
    if (p < 0.0) {
      if (t > span.y) return false;
      span.x = max(span.x, t);
    } else {
      if (t < span.x) return false;
      span.y = min(span.y, t);
    }
    return true;
  }

  // The stroke of a particle that moved from "start" to "end" on the screen, "away" from the camera at its
  // two ends (CSS pixels seen straight on), "distanceFactor" of the way to the far end of the field. On the
  // sheet it lies where the surface does over its two places in the main hole's equator ("inFrom", "inTo"),
  // as far as it rides there. "own" is how far the particle itself moved on the screen, whatever the camera
  // did, and "fromBlast" its distance from the blast, both in CSS pixels. An end of a stroke nearer
  // the camera than the nearer black hole (s_frontAway, 0 in the flat mode) is in front of the holes, and
  // within Front Depth behind that it stays in front while the share seen through the lens there is below
  // the particle's own (ownShare). The renderer draws what is in front into the layer the lens does not
  // bend: the opacity is written below 0 when the start is in front, and a stroke whose two ends are on two
  // sides crosses to the other layer where the boundary passes between them. With Ray Image an end within
  // Image Reach of a hole is drawn in front whatever its depth, where the hole's rays show it: its primary
  // image (rayMove in BEHIND_GLSL; ray_image.ts holds the law). What a shape holds is laid on the screen
  // where the shape has it, and what lives on the sheet on a diagram's surface: the rays move neither
  void stroke (vec2 start, vec2 end, vec2 away, float distanceFactor, vec3 inFrom, vec3 inTo, float shown, float own, float fromBlast) {
    float depthFactor = 1.0 - distanceFactor * s_depthFade;
    float lineWidth = max((1.0 - distanceFactor) * s_lineWidth, s_minLineWidth);
    // Each particle is its own width, 2 to the power of Size Spread times its number between -1 and 1
    if (s_sizeSpread > 0.0) lineWidth *= exp2(s_sizeSpread * (2.0 * ownWidth() - 1.0));
    float pulse = s_pulseIntensity != 0.0
      ? 1.0 + sin(s_time * (0.5 + 1.5 * ownPulse()) * s_pulseSpeedMultiplier + look.x) * s_pulseIntensity * distanceFactor
      : 1.0;
    // and its own light, (s + 1) u^s with s three times Light Spread: the mean is kept, a few shine and most
    // are dim, so a crowd stamped brighter-of-two shows its grain instead of its brightest particle everywhere
    float spread = 3.0 * s_lightSpread;
    float lit = spread > 0.0 ? (spread + 1.0) * pow(ownLight(), spread) : 1.0;
    float opacity = max(min(depthFactor * drift.w * pulse * s_baseBrightness * lit, s_maxOpacity), s_minOpacity) * s_opacityScale * shown;

    // Only particles within reach of the explosion are drawn (the blast's matter front)
    if (s_revealing > 0.5) {
      if (fromBlast > s_revealRadius) return;
      opacity *= min((s_revealRadius - fromBlast) / max(s_revealFeather, 1.0), 1.0);
    }
    if (opacity <= 0.0) return;

    // Particles on Sheet: what lives on the sheet is drawn on its surface, whole
    if (sheetLaid) {
      float shareFrom = 1.0;
      float shareTo = 1.0;
      {
        vec3 laidFrom = underneath(inFrom.xy);
        vec3 laidTo = underneath(inTo.xy);
        // An end nearer than the sheet camera's near plane is cut back to it, the stroke with it
        float cut = rideCut(laidFrom, laidTo);
        if (cut < 0.0) return;
        if (cut > 0.0) {
          if (laidFrom.z < laidTo.z) {
            laidFrom = mix(laidFrom, laidTo, cut);
            start = mix(start, end, cut);
            away.x = mix(away.x, away.y, cut);
            shareFrom = mix(shareFrom, shareTo, cut);
          } else {
            laidTo = mix(laidFrom, laidTo, cut);
            end = mix(start, end, cut);
            away.y = mix(away.x, away.y, cut);
            shareTo = mix(shareFrom, shareTo, cut);
          }
        }
        float flown = length(end - start);
        start = laidOn(start, away.x, laidFrom, shareFrom);
        end = laidOn(end, away.y, laidTo, shareTo);
        // A stroke the sheet stretches spreads the light of its own move over its length, and one it squeezes
        // (a wall seen from above, foreshortened) crowds as many strokes into the place, so each keeps as
        // much less: the sheet's surface stays as bright as the matter on it (Ride Keeps Light)
        float laid = length(end - start);
        if (s_rideStretch > 0.0 && laid != flown) opacity *= pow(min(flown, laid) / max(max(flown, laid), 0.000001), s_rideStretch);
        // A ridden stroke stands as far away as laidOn sets it
        away = vec2(mix(away.x, mix(away.x, laidFrom.z, u_ride.w), shareFrom), mix(away.y, mix(away.y, laidTo.z, u_ride.w), shareTo));
        // Both ends of a ridden stroke are seen through the sheet as it lies now, so its length is the move
        own = mix(own, length(sheetScreen(laidTo) - sheetScreen(laidFrom)), 0.5 * (shareFrom + shareTo));
      }
    }

    // Brightness is set by the particle's own speed: the strokes are stamped with the brighter-of-two
    // blend, so overlapping stamps of a slow particle do not add up and its edge stays sharp. The speed is
    // taken per 60 Hz frame, so the result is the same at any refresh rate, and Speed Glow bends the link
    float reference = own / max(s_frameScale, 0.0001);
    float glow = max(reference / (reference + s_speedKnee), 0.000001);
    if (s_speedGlow != 1.0) glow = pow(glow, s_speedGlow);
    opacity *= glow;

    float margin = max(MIN_CLIP_MARGIN, s_lineWidth * 0.5 + 2.0);
    vec2 low = vec2(-margin);
    vec2 high = vec2(s_width, s_height) + margin;
    if (any(lessThan(start, low)) || any(greaterThan(start, high)) || any(lessThan(end, low)) || any(greaterThan(end, high))) {
      vec2 delta = end - start;
      vec2 span = vec2(0.0, 1.0);
      if (!clipAgainst(-delta.x, start.x - low.x, span) || !clipAgainst(delta.x, high.x - start.x, span) ||
        !clipAgainst(-delta.y, start.y - low.y, span) || !clipAgainst(delta.y, high.y - start.y, span)) return;
      end = start + delta * span.y;
      start += delta * span.x;
      away = mix(away.xx, away.yy, span);
    }
    bool front = false;
    float cut = 0.0;
    if (s_frontAway > 0.0) {
      vec4 mainHole = vec4(s_holeX, s_holeY, s_holeSeen, s_holeFront);
      vec4 secondHole = vec4(s_companionX, s_companionY, s_companionSeen, s_companionFront);
      vec4 band = vec4(s_frontDepth, s_frontReach, s_frontLetGo, s_frontPower);
      vec2 spin = vec2(s_spinShape, s_spinTurn);
      vec2 behind = vec2(0.0);
      vec4 shifted = vec4(0.0);
      // Each end's share seen through the lens, and with Ray Image the way the holes' rays move it and the
      // share of it that is theirs, which is drawn in front
      bool imaged = s_rayImage > 0.0 && !sheetLaid && look.y < CLAIMED;
      vec3 eye = vec3(s_vanishX, s_vanishY, s_focal);
      vec3 ray = vec3(s_rayImage, s_rayReach, s_frontLetGo);
      for (int i = 0; i < 2; i++) {
        vec2 at = i == 0 ? start : end;
        float depth = i == 0 ? away.x : away.y;
        vec3 by = vec3(0.0);
        if (imaged) {
          by = rayMove(at, depth, mainHole, secondHole, eye, ray, spin);
          if (i == 0) shifted.xy = by.xy;
          else shifted.zw = by.xy;
        }
        // An end that is the image's whole is in front whatever the lens would take of it
        float share = 0.0;
        if (by.z < 1.0) share = behindShare(depth, at, mainHole, secondHole, band, spin) * (1.0 - by.z);
        if (i == 0) behind.x = share;
        else behind.y = share;
      }
      // What passes straight behind a hole sweeps round its ring: a stroke the rays tear is not drawn
      if (imaged && rayTorn(shifted.xy, shifted.zw, max(s_holeSeen, s_companionSeen))) return;
      start += shifted.xy;
      end += shifted.zw;
      // Below 0 at an end in front; between two ends on two sides the boundary is where this passes 0
      float ownSide = max(ownShare(), 0.000001);
      float before = behind.x - ownSide;
      float after = behind.y - ownSide;
      front = before < 0.0;
      if (front != (after < 0.0)) cut = clamp(before / (before - after), 0.001, 0.999);
    }
    segment = vec4(start, end);
    style = vec4(lineWidth, front ? -opacity : opacity, cut, strokeShift);
  }

  // The flat loop: the holes pull a particle where it lands on the screen, inside a layer of depth round
  // the black hole, and the event horizon takes whatever covers the hole at any depth. A step is a kick,
  // then a move, as in space (stepSpace says why)
  void stepFlat () {
    vec2 vanish = vec2(s_vanishX, s_vanishY);
    vec2 at = place.xy;
    float startZ = place.z;
    vec2 start = at * (s_focal / startZ) + vanish;

    // Matter in orbit and from a torn star does not fly, keeps all its speed and feels no Orbital Force
    bool orbiting = place.w <= 0.0;
    float pz = startZ - s_speed * s_frameScale * max(place.w, 0.0);
    // Space grows between the flight's matter (Expansion)
    if (s_expansion != 0.0 && !orbiting) {
      vec3 grown = expanded(vec3(at, pz));
      at = grown.xy;
      pz = grown.z;
      if (expandedOut(grown)) {
        reborn = 1;
        return;
      }
    }
    // Flying in, it is made anew once it passes the camera; flying away, once it passes the far end
    if (pz <= 0.0 || (s_speed < 0.0 && pz > s_farZ)) {
      reborn = 1;
      return;
    }
    // A particle the holes set moving drifts on with what it kept of that speed
    bool inertial = s_inertial > 0.5 || orbiting;
    vec2 kept = inertial ? drift.xy : vec2(0.0);

    bool hasHole = s_hasHole > 0.5;
    bool hasSecond = hasHole && s_companionRadius > 0.0;
    vec2 hole = vec2(s_holeX, s_holeY);
    vec2 second = vec2(s_companionX, s_companionY);
    // Gravity acts within a depth band round the hole's plane, a compact bell, (1 - u^2 / 4)^p with p Layer
    // Softness (3), that is zero beyond two scales; the horizon takes a particle at any depth
    float depthBand = max(s_gravityDepth, 0.000001);
    bool banded = pz > s_holeDepth - depthBand * 2.0 && pz < s_holeDepth + depthBand * 2.0;
    float depthOffset = (pz - s_holeDepth) / depthBand;
    float bell = max(1.0 - depthOffset * depthOffset * 0.25, 0.000001);
    float depthWeight = s_gravityBell == 3.0 ? bell * bell * bell : pow(bell, s_gravityBell);
    float orbitScale = orbiting ? 0.0 : s_orbitalStrength * 0.02;
    // Matter in orbit feels the holes at any distance: the reach is the flight's cut
    float reachSq = orbiting ? 3.0e38 : s_gravityReach * s_gravityReach;
    float secondShare = s_companionRadius / max(s_holeRadius, 0.000001);
    float secondReachSq = orbiting ? 3.0e38 : reachSq * secondShare * secondShare;
    float light = lightIn(1.0);

    // The frame is stepped in pieces, each a kick and then a move, as in space (stepSpace says how they are
    // cut). "carried" is how far the turn of space took the particle, on the screen and in depth, for its
    // light, and "lived" the time its own clock counted
    vec3 carried = vec3(0.0);
    float lived = 0.0;
    bool nearMain = false;
    bool nearSecond = false;
    int taken = 0;
    float left = s_frameScale;
    for (int i = 0; i < FIELD_STEPS; i++) {
      // Where it is seen before the holes move it, and the speed it keeps there, in CSS pixels: the flat mode
      // sees the field as if in the hole's plane, so the pull, the orbital force, the push of turning space
      // on what moves through it (the share of spin toward the camera) and the rate of its own clock are all
      // taken by the distance on the screen, and fade with the layer. Gravity does not depend on the flight
      float seenScale = s_focal / pz;
      vec2 on = at * seenScale + vanish;
      vec2 seenKept = kept * seenScale;
      vec2 force = vec2(0.0);
      float pace = 1.0;
      float nearest = 1.0e18;
      bool byMain = false;
      bool bySecond = false;
      if (hasHole) {
        vec2 from = on - hole;
        float distSq = dot(from, from);
        if (distSq < reachSq) {
          byMain = true;
          if (banded) {
            float away = sqrt(max(distSq, 1.0));
            nearest = min(nearest, away);
            float momentum = from.x * seenKept.y - from.y * seenKept.x;
            float pull = pullAt(away, s_holeRadius, 1.0) * wellPull(momentum * momentum, away, light) * depthWeight / away;
            force += vec2(from.y, -from.x) * (pull * orbitScale) - from * pull;
            if (inertial && s_spinToward != 0.0) force -= from * ((3.0 + s_dragFalloff) * s_spinToward * spaceTurn(away, s_holeRadius, light) * depthWeight * momentum / (away * away));
            if (s_farClock > 0.0) pace *= mix(1.0, ownClock(vec3(from, 0.0), away, s_holeRadius, vec3(seenKept, 0.0), light), s_farClock * depthWeight);
          }
        }
      }
      if (hasSecond) {
        vec2 from = on - second;
        float distSq = dot(from, from);
        if (distSq < secondReachSq) {
          bySecond = true;
          if (banded) {
            float away = sqrt(max(distSq, 1.0));
            nearest = min(nearest, away);
            float momentum = from.x * seenKept.y - from.y * seenKept.x;
            float pull = pullAt(away, s_companionRadius, 1.0) * wellPull(momentum * momentum, away, light) * depthWeight / away;
            force += vec2(from.y, -from.x) * (pull * orbitScale) - from * pull;
            if (inertial && s_companionSpinToward != 0.0) force -= from * ((3.0 + s_dragFalloff) * s_companionSpinToward * spaceTurn(away, s_companionRadius, light) * depthWeight * momentum / (away * away));
            if (s_farClock > 0.0) pace *= mix(1.0, ownClock(vec3(from, 0.0), away, s_companionRadius, vec3(seenKept, 0.0), light), s_farClock * depthWeight);
          }
        }
      }

      // Gas pushes from where it is dense to where it is thin (Pressure)
      if (byMain && gasGrade != vec2(0.0)) force += gasPush(vec3(on - hole, 0.0), s_holeRadius).xy;

      // The piece it takes, in its own time: the kick, then the move at the speed the kick left. The push is
      // screen pixels a frame, turned back into scene units at this depth
      float piece = left;
      if (inertial && i < FIELD_STEPS - 1 && nearest < 1.0e17) {
        float fast = max(length(seenKept), sqrt(length(force) * nearest));
        piece = min(left, FIELD_PIECE * nearest / max(fast, 0.000001));
      }
      float span = piece * pace;
      vec3 inertia = inertiaOver(span, orbiting);
      vec2 push = force * (span / seenScale);
      at += kept * (inertia.x * span) + push * inertia.y;
      kept = kept * inertia.x + push * inertia.z;

      // Space round a spinning hole turns about the spin's axis and carries what is in it round; it is no
      // force, and nothing of it is kept as speed. The share of spin toward the camera turns the particles in
      // the screen, anticlockwise to the eye, and the speed they keep with them; the share that lies in the
      // screen sweeps those nearer than the hole's plane one way across the axis and those beyond it the
      // other, and carries those on one side of the axis toward the camera and those on the other away, as
      // far as Drag Along Sight lets it
      if (byMain && banded && (s_spinToward != 0.0 || s_spinRight != 0.0 || s_spinUp != 0.0)) {
        vec2 from = at * seenScale + vanish - hole;
        float away = max(length(from), 1.0);
        float angle = spaceTurn(away, s_holeRadius, light) * span * depthWeight;
        float c = cos(angle * s_spinToward);
        float s = sin(angle * s_spinToward);
        vec2 swept = vec2(from.x * c + from.y * s, from.y * c - from.x * s) - vec2(s_spinUp, s_spinRight) * (angle * depthOffset * away);
        if (inertial) kept = vec2(kept.x * c + kept.y * s, kept.y * c - kept.x * s);
        float deep = (s_spinRight * from.y + s_spinUp * from.x) * angle * s_dragSight / seenScale;
        carried += vec3(swept - from, deep);
        at = (hole + swept - vanish) / seenScale;
        pz += deep;
      }
      if (bySecond && banded && (s_companionSpinToward != 0.0 || s_companionSpinRight != 0.0 || s_companionSpinUp != 0.0)) {
        vec2 from = at * seenScale + vanish - second;
        float away = max(length(from), 1.0);
        float angle = spaceTurn(away, s_companionRadius, light) * span * depthWeight;
        float c = cos(angle * s_companionSpinToward);
        float s = sin(angle * s_companionSpinToward);
        vec2 swept = vec2(from.x * c + from.y * s, from.y * c - from.x * s) - vec2(s_companionSpinUp, s_companionSpinRight) * (angle * depthOffset * away);
        if (inertial) kept = vec2(kept.x * c + kept.y * s, kept.y * c - kept.x * s);
        float deep = (s_companionSpinRight * from.y + s_companionSpinUp * from.x) * angle * s_dragSight / seenScale;
        carried += vec3(swept - from, deep);
        at = (second + swept - vanish) / seenScale;
        pz += deep;
      }
      if (pz <= 0.0) {
        reborn = 1;
        return;
      }
      lived += span;
      left -= piece;
      nearMain = nearMain || byMain;
      nearSecond = nearSecond || bySecond;
      // A horizon takes what is seen to have reached it, at any depth; the capture circle stands off the
      // hole's centre only for a spinning hole
      vec2 seen = at * (s_focal / pz) + vanish;
      vec2 toCapture = vec2(s_captureX, s_captureY) - seen;
      if (byMain && dot(toCapture, toCapture) < s_captureRadius * s_captureRadius) {
        taken = 1;
        break;
      }
      if (bySecond && dot(second - seen, second - seen) < s_companionCapture * s_companionCapture) {
        taken = 2;
        break;
      }
      if (left <= 0.0) break;
    }
    vec2 end = at * (s_focal / pz) + vanish;

    // What a horizon took leaves light in its ring, and so does what skims one inside the layer: a deposit
    // below 0 is the second hole's
    if (nearMain) {
      vec2 toHole = hole - end;
      if (taken == 1) {
        if (s_ringFed > 0.5) deposit = vec3(-toHole, s_ringCaptureEnergy);
        reborn = 2;
        horizonAt = vec3(vec2(s_captureX, s_captureY) - vanish, 0.0);
        horizonRadius = s_captureRadius;
        return;
      }
      float skim = s_holeRadius * s_ringSkimReach;
      if (taken == 0 && banded && s_ringFed > 0.5 && dot(toHole, toHole) < skim * skim) deposit = vec3(-toHole, s_ringSkimEnergy * s_frameScale * depthWeight);
    }
    if (nearSecond) {
      vec2 toHole = second - end;
      bool companionFed = s_ringFed > 0.5 && s_companionFed > 0.5;
      if (taken == 2) {
        if (companionFed) deposit = vec3(-toHole, -s_ringCaptureEnergy);
        reborn = 2;
        horizonAt = vec3(second - vanish, 0.0);
        horizonRadius = s_companionCapture;
        return;
      }
      float skim = s_companionRadius * s_ringSkimReach;
      if (banded && companionFed && dot(toHole, toHole) < skim * skim) deposit = vec3(-toHole, -s_ringSkimEnergy * s_frameScale * depthWeight);
    }

    // Matter in orbit loses angular momentum to Viscosity, round the nearer hole: its speed round that hole
    // falls by Viscosity of itself for each radian it turns, so it spirals in over 1 / (2 pi Viscosity)
    // turns, as gas in a disc does. Matter that flies off past Orbit Escape is made anew
    if (orbiting && hasHole) {
      bool bySecond = hasSecond && dot(end - second, end - second) < dot(end - hole, end - hole);
      vec2 centre = bySecond ? second : hole;
      if (s_viscosity > 0.0) {
        vec2 outward = at - (centre - vanish) * (pz / s_focal);
        float away = length(outward);
        if (away > 0.000001) {
          outward /= away;
          float radial = dot(kept, outward);
          vec2 around = kept - outward * radial;
          float turned = length(around) / away * lived;
          kept = outward * radial + around * max(1.0 - s_viscosity * turned, 0.5);
        }
      }
      if (length(end - hole) > s_orbitEscape * s_holeRadius) {
        reborn = 1;
        return;
      }
    }

    place.xyz = vec3(at, pz);
    if (inertial) drift.xy = dot(kept, kept) > SPEED_FLOOR_SQ ? kept : vec2(0.0);

    // A particle that did not move draws nothing, and neither does one off the picture
    moved = end != start && !offPicture(start, end);
    if (!moved) return;
    strokeEnds = vec4(start, end);
    // Light from near a hole is seen dimmed by its climb out of the well, by the distance on the screen: the
    // flat mode sees the field as if in the hole's plane
    float shown = 1.0;
    if (hasHole && s_redshift > 0.0) {
      shown = climbed(length(hole - end), s_holeRadius);
      if (hasSecond) shown *= climbed(length(second - end), s_companionRadius);
    }
    // Matter in orbit is a disc's gas, as hot as a disc is at its distance from the nearer hole
    if (orbiting && hasHole && s_heat > 0.0) {
      bool cooler = hasSecond && length(second - end) < length(hole - end);
      shown *= heated(discHeat(cooler ? length(second - end) : length(hole - end), cooler ? s_companionRadius : s_holeRadius));
    }
    // Its light shifted by its own motion, the speed it keeps and the turn of space that carries it, seen
    // from the camera, which the flat step puts at the origin of the scene looking down its depth: a disc
    // in the screen moves across the sight, so it is only dimmed (the transverse shift), and what Drag Along
    // Sight carries in depth turns bluer coming and redder going
    if (s_doppler > 0.0 && hasHole && light > 0.0 && lived > 0.0 && (kept != vec2(0.0) || carried != vec3(0.0))) {
      vec3 moving = vec3(kept, 0.0) * (s_focal / pz) + vec3(carried.xy, carried.z * s_focal / pz) / lived;
      float shift = dopplerShift(moving, -normalize(vec3(at, pz)), light);
      shown *= exp2(s_beam * shift);
      strokeShift += shift * s_shiftTint;
    }
    if (s_expansion != 0.0 && s_farRedshift > 0.0 && !orbiting) shown *= stretched(pz);
    strokeLook = vec2(pz / s_farZ, shown);
    strokeMeasure = vec2(length(end - start), length(end - vec2(s_revealX, s_revealY)));
  }

  // The loop in space: the black holes are points, gravity pulls along the true distance and ends at the
  // sphere of Gravity Reach, the orbital force turns particles round the swirl's axis (the line of flight,
  // turned toward the spin's axis by Swirl Follows Spin), the horizon is a sphere, and the camera sees each
  // particle through its pose now and its pose in the frame before.
  // A step is a kick, then a move: the holes' pull is worked out where the particle stands, changes its
  // speed, and the new speed moves it. The other order, a pull taken where the old speed would have carried
  // it, points a little behind the hole for anything going round it and takes its angular momentum as a
  // friction would: a circular orbit three radii out fell in within one turn
  void stepSpace () {
    float pivot = s_holeDepth;
    float worldPerPixel = pivot / s_focal;
    vec2 vanish = vec2(s_vanishX, s_vanishY);
    vec3 at = place.xyz;
    vec3 was = at;

    // Matter in orbit and from a torn star does not fly, keeps all its speed and feels no Orbital Force
    bool orbiting = place.w <= 0.0;
    at.z -= s_speed * s_frameScale * max(place.w, 0.0);
    // Space grows between the flight's matter (Expansion)
    if (s_expansion != 0.0 && !orbiting) {
      at = expanded(at);
      if (expandedOut(at)) {
        reborn = 1;
        return;
      }
    }
    if (at.z <= 0.0 || (s_speed < 0.0 && at.z > s_farZ)) {
      reborn = 1;
      return;
    }

    bool inertial = s_inertial > 0.5 || orbiting;
    vec3 kept = inertial ? drift.xyz : vec3(0.0);

    bool hasHole = s_hasHole > 0.5;
    bool hasSecond = hasHole && s_companionRadius > 0.0;
    vec3 hole = vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ);
    vec3 second = vec3(s_companionWorldX, s_companionWorldY, s_companionWorldZ);
    // Lengths round the black hole arrive in CSS pixels at its depth; there they are this many scene units
    float radius = s_holeRadius * worldPerPixel;
    float secondRadius = s_companionRadius * worldPerPixel;
    // Matter in orbit feels the holes at any distance: the reach is the flight's cut
    float reach = orbiting ? 1.0e18 : s_gravityReach * worldPerPixel;
    float secondReach = orbiting ? 1.0e18 : reach * s_companionRadius / max(s_holeRadius, 0.000001);
    float orbitScale = orbiting ? 0.0 : s_orbitalStrength * 0.02;
    vec3 swirl = vec3(s_swirlX, s_swirlY, s_swirlZ);
    float light = lightIn(worldPerPixel);
    // The spins' axes stand in the scene (its y runs down and its z away from the camera)
    vec3 spin = vec3(s_spinRight, -s_spinUp, -s_spinToward);
    vec3 secondSpin = vec3(s_companionSpinRight, -s_companionSpinUp, -s_companionSpinToward);
    // The magnetic field round the main hole works on matter in orbit, in the hole's own frame, and
    // "tied" is whether it holds this particle on one of its lines (magnetise)
    bool magnetic = s_magnet > 0.0 && orbiting && hasHole;
    bool tied = magnetic && place.w <= LINE_PLACE;
    vec3 holeSpeed = vec3(s_holeVelX, s_holeVelY, s_holeVelZ);

    // The frame is stepped in pieces, each a kick and then a move. What keeps its speed takes pieces short
    // beside its distance from the nearer hole (FIELD_PIECE of it), as the stars' steps and the sheet's are
    // split, so a close pass is a curve and not a polygon that flings it out, and the last piece takes what
    // is left of the frame; what keeps no speed takes the frame whole. "carried" is how far the turn of
    // space took the particle, for its light, and "lived" the time its own clock counted
    float capture = s_captureRadius * worldPerPixel;
    float secondCapture = s_companionCapture * worldPerPixel;
    vec3 carried = vec3(0.0);
    float lived = 0.0;
    bool nearMain = false;
    bool nearSecond = false;
    int taken = 0;
    float left = s_frameScale;
    for (int i = 0; i < FIELD_STEPS; i++) {
      // What the holes do to it where it stands: the pull along the distance, the orbital force round the
      // swirl's axis, and the push a spinning hole's turning space gives what moves through it, out for what
      // goes round with the turn and in for what goes against it. And how fast its own clock runs there
      vec3 force = vec3(0.0);
      float pace = 1.0;
      float nearest = 1.0e18;
      bool byMain = false;
      bool bySecond = false;
      if (hasHole) {
        vec3 from = at - hole;
        float distSq = dot(from, from);
        if (distSq < reach * reach) {
          byMain = true;
          float away = sqrt(max(distSq, 1.0));
          nearest = min(nearest, away);
          vec3 momentum = cross(from, kept);
          float pull = pullAt(away, radius, worldPerPixel) * wellPull(dot(momentum, momentum), away, light) / away;
          force += cross(swirl, from) * (pull * orbitScale) - from * pull;
          if (inertial && dot(spin, spin) > 0.0) force += from * ((3.0 + s_dragFalloff) * spaceTurn(away, radius, light) * dot(spin, momentum) / (away * away));
          if (s_farClock > 0.0) pace *= mix(1.0, ownClock(from, away, radius, kept, light), s_farClock);
        }
      }
      if (hasSecond) {
        vec3 from = at - second;
        float distSq = dot(from, from);
        if (distSq < secondReach * secondReach) {
          bySecond = true;
          float away = sqrt(max(distSq, 1.0));
          nearest = min(nearest, away);
          vec3 momentum = cross(from, kept);
          float pull = pullAt(away, secondRadius, worldPerPixel) * wellPull(dot(momentum, momentum), away, light) / away;
          force += cross(swirl, from) * (pull * orbitScale) - from * pull;
          if (inertial && dot(secondSpin, secondSpin) > 0.0) force += from * ((3.0 + s_dragFalloff) * spaceTurn(away, secondRadius, light) * dot(secondSpin, momentum) / (away * away));
          if (s_farClock > 0.0) pace *= mix(1.0, ownClock(from, away, secondRadius, kept, light), s_farClock);
        }
      }

      // Gas pushes from where it is dense to where it is thin (Pressure)
      if (byMain && gasGrade != vec2(0.0)) force += gasPush(at - hole, radius);

      // The piece it takes, in its own time: the kick, then the move at the speed the kick left
      float piece = left;
      if (inertial && i < FIELD_STEPS - 1 && nearest < 1.0e17) {
        float fast = max(length(kept), sqrt(length(force) * nearest));
        piece = min(left, FIELD_PIECE * nearest / max(fast, 0.000001));
      }
      float span = piece * pace;
      // The line of the magnetic field it stands on before the move, for the field to put it back on
      float fluxBefore = -1.0;
      if (tied) {
        float power;
        fluxBefore = fluxOn(length(at - hole), abs(dot(at - hole, swirl)), power);
      }
      vec3 inertia = inertiaOver(span, orbiting);
      vec3 push = force * span;
      at += kept * (inertia.x * span) + push * inertia.y;
      kept = kept * inertia.x + push * inertia.z;

      // The magnetic field takes hold of gas above the disc, turns it with its lines and holds it to them
      if (magnetic && byMain) {
        vec3 from = at - hole;
        vec3 own = kept - holeSpeed;
        magnetise(from, own, swirl, radius, worldPerPixel, light, span, fluxBefore, tied);
        at = hole + from;
        kept = own + holeSpeed;
      }

      // Space round a spinning hole turns about the spin's axis and carries what is in it round: the place
      // turns, and the speed kept turns with it, so the turn is no force and gives nothing angular momentum
      // to keep
      if (byMain && dot(spin, spin) > 0.0) {
        vec3 from = at - hole;
        float size = length(spin);
        float angle = size * spaceTurn(length(from), radius, light) * span;
        vec3 swept = turnAbout(from, spin / size, angle);
        carried += swept - from;
        at = hole + swept;
        if (inertial) kept = turnAbout(kept, spin / size, angle);
      }
      if (bySecond && dot(secondSpin, secondSpin) > 0.0) {
        vec3 from = at - second;
        float size = length(secondSpin);
        float angle = size * spaceTurn(length(from), secondRadius, light) * span;
        vec3 swept = turnAbout(from, secondSpin / size, angle);
        carried += swept - from;
        at = second + swept;
        if (inertial) kept = turnAbout(kept, secondSpin / size, angle);
      }
      lived += span;
      left -= piece;
      nearMain = nearMain || byMain;
      nearSecond = nearSecond || bySecond;
      // A horizon takes what has reached it
      if (byMain && dot(at - hole, at - hole) < capture * capture) {
        taken = 1;
        break;
      }
      if (bySecond && dot(at - second, at - second) < secondCapture * secondCapture) {
        taken = 2;
        break;
      }
      if (left <= 0.0) break;
    }

    // What a horizon took leaves light in its ring, where the particle is seen round the hole, and so
    // does what skims one
    if (nearMain) {
      vec3 toHole = hole - at;
      vec3 ringAt = vec3(-dot(u_pose[0].xyz, toHole), -dot(u_pose[1].xyz, toHole), 0.0);
      if (taken == 1) {
        if (s_ringFed > 0.5) deposit = vec3(ringAt.xy, s_ringCaptureEnergy);
        reborn = 2;
        horizonAt = hole;
        horizonRadius = capture;
        return;
      }
      float skim = radius * s_ringSkimReach;
      if (taken == 0 && s_ringFed > 0.5 && dot(toHole, toHole) < skim * skim) deposit = vec3(ringAt.xy, s_ringSkimEnergy * s_frameScale);
    }
    if (nearSecond) {
      vec3 toHole = second - at;
      bool companionFed = s_ringFed > 0.5 && s_companionFed > 0.5;
      vec3 ringAt = vec3(-dot(u_pose[0].xyz, toHole), -dot(u_pose[1].xyz, toHole), 0.0);
      if (taken == 2) {
        if (companionFed) deposit = vec3(ringAt.xy, -s_ringCaptureEnergy);
        reborn = 2;
        horizonAt = second;
        horizonRadius = secondCapture;
        return;
      }
      float skim = secondRadius * s_ringSkimReach;
      if (companionFed && dot(toHole, toHole) < skim * skim) deposit = vec3(ringAt.xy, -s_ringSkimEnergy * s_frameScale);
    }

    // Matter in orbit loses angular momentum to Viscosity round the nearer hole (the flat step says how),
    // which is a disc's tangled field: what the ordered field holds on a line loses none. Matter that
    // flies off past Orbit Escape is made anew, and a jet past Jet Length
    if (orbiting && hasHole) {
      bool bySecond = hasSecond && dot(at - second, at - second) < dot(at - hole, at - hole);
      if (s_viscosity > 0.0 && !tied) {
        vec3 outward = at - (bySecond ? second : hole);
        float away = length(outward);
        if (away > 0.000001) {
          outward /= away;
          float radial = dot(kept, outward);
          vec3 around = kept - outward * radial;
          float turned = length(around) / away * lived;
          kept = outward * radial + around * max(1.0 - s_viscosity * turned, 0.5);
        }
      }
      if (length(at - hole) > (tied ? s_jetLength : s_orbitEscape) * radius) {
        reborn = 1;
        return;
      }
    }

    place.xyz = at;
    // What the field took hold of or let go this step
    if (tied != (place.w <= LINE_PLACE)) place.w += tied ? LINE_PLACE : -LINE_PLACE;
    if (inertial) drift.xyz = dot(kept, kept) > SPEED_FLOOR_SQ ? kept : vec3(0.0);

    // Its stroke, from where it stood through the camera of the frame before to where it stands through this
    // one, and its own move on the screen
    vec3 seenTo;
    float own;
    if (!seenStroke(was, was, at, seenTo, own)) return;

    // Straight on, the ends of the column are the far end and the camera itself, as in the flat loop; the
    // more the camera turns away from that, the more they fade, over a share of Field Depth
    float shown = 1.0;
    float endWeight = min(1.0 - u_pose[2].z, 1.0);
    if (endWeight > 0.000001 && s_endFade > 0.0) {
      float toEnd = min(s_farZ - at.z, at.z) / (s_farZ * s_endFade);
      if (toEnd < 1.0) shown = 1.0 - endWeight * (1.0 - max(toEnd, 0.0));
    }
    // Light from near a hole is seen dimmed by its climb out of the well, by the true distance
    if (hasHole && s_redshift > 0.0) {
      shown *= climbed(length(at - hole), radius);
      if (hasSecond) shown *= climbed(length(at - second), secondRadius);
    }
    // Matter in orbit is a disc's gas, as hot as a disc is at its distance from the nearer hole; what the
    // magnetic field has lifted off the disc shines by its own motion alone
    if (orbiting && !tied && hasHole && s_heat > 0.0) {
      bool cooler = hasSecond && length(at - second) < length(at - hole);
      shown *= heated(discHeat(cooler ? length(at - second) : length(at - hole), cooler ? secondRadius : radius));
    }
    // and shifted by its own motion as the camera sees it, the speed it keeps and the turn of space that
    // carries it: the side of an orbit coming toward the camera bluer and brighter, the side going away
    // redder and dimmer, and all of it dimmed by the transverse shift
    if (s_doppler > 0.0 && hasHole && light > 0.0 && lived > 0.0 && (kept != vec3(0.0) || carried != vec3(0.0))) {
      vec3 moving = kept + carried / lived;
      vec3 seenVelocity = vec3(dot(u_pose[0].xyz, moving), dot(u_pose[1].xyz, moving), dot(u_pose[2].xyz, moving));
      float shift = dopplerShift(seenVelocity, -normalize(seenTo), light);
      shown *= exp2(s_beam * shift);
      strokeShift += shift * s_shiftTint;
    }
    if (s_expansion != 0.0 && s_farRedshift > 0.0 && !orbiting) shown *= stretched(seenTo.z);
    strokeLook = vec2(min(seenTo.z / s_farZ, 1.0), shown);
    // A blast reveals the field by the true distance from it, which happened at the hole's depth
    // where the flat view shows it, in CSS pixels at that depth
    vec3 blast = vec3((vec2(s_revealX, s_revealY) - vanish) * worldPerPixel, pivot);
    strokeMeasure = vec2(own, length(at - blast) / worldPerPixel);
  }

  void main () {
    place = a_place;
    drift = a_drift;
    look = a_look;
    segment = vec4(0.0);
    style = vec4(0.0);
    strokeShift = 0.0;
    deposit = vec3(0.0);
    reborn = 0;
    moved = false;
    strokeAway = vec2(1.0);
    rideFrom = vec3(0.0);
    rideTo = vec3(0.0);
    sheetLaid = false;
    gasGrade = vec2(0.0);
    horizonAt = vec3(0.0);
    horizonRadius = 0.0;
    seed = (uint(gl_VertexID) * 2654435761u) ^ (u_tick * 2246822519u + 3266489917u);
    chance();

    bool held = s_hasHole > 0.5;
    // Particles on Sheet: this share of the field lives on the sheet, chosen by each particle's own number,
    // and passes between the sheet and the flight as it changes, made anew where it now belongs
    bool onSheet = u_ride.x > 0.0 && ownSheet() < u_ride.x;
    // A shape holds the share of the rest it is given, chosen by each particle's own number, while the morph
    // has it in a shape and not in the field
    float mine = 0.0;
    bool shaped = !onSheet && u_shape[0].x > 0.0 && ownShape() < u_shape[0].x;
    if (shaped) {
      mine = shapeMine(u_shape[0].y);
      shaped = shapeHolds(mine);
    }
    // It claims a particle where it stands as it comes to hold it: as Shape times Shape Share passes the
    // particle's own number over the share the shape reaches it by there (shapeSpot), or the morph passes its
    // share of the way. One the shape held by those at the step before with no claim was not reached then and
    // stays the field's, so the flight runs on through a shape that holds. One it does not hold is the
    // field's, and a shape that gathers again claims it anew where it then stands
    // A shape that holds as it held at the step before comes to hold nothing, and asks no particle where it
    // stands
    if (shaped && look.y < CLAIMED) {
      shaped = false;
      if (u_shape[7].x != u_shape[0].x || u_shape[7].y != u_shape[0].y) {
        int key;
        float reached = ownShape() / max(shapeSpot(place.xyz, key), 0.000001);
        bool before = reached < u_shape[7].x && shapeHolds(shapeMine(u_shape[7].y));
        shaped = reached < u_shape[0].x && !before;
        if (shaped) claimRank(key);
      }
    }
    if (!shaped) look.y = 0.0;
    if (!onSheet && !shaped && s_burst > 0.0 && held && drawn((uint(gl_VertexID) * 2891336453u) ^ (uint(s_burstSeed) * 747796405u + 1013904223u)) < s_burst) {
      // A share of the field is torn from a star this step, and draws nothing until the next
      burstBirth();
    } else {
      // Matter passes between the flight and orbit as Orbit Birth changes, made anew where it now belongs (with
      // no pull to orbit in, all of it flies); what a star left stays until a horizon takes it
      bool inOrbit = held && s_orbitShare > 0.0 && s_gravityStrength > 0.0 && ownOrbit() < s_orbitShare;
      bool sheetPlace = place.w == SHEET_PLACE;
      // Matter in orbit is a gas while Collisions or Pressure is above 0: what was born in orbit or torn from
      // a star, unless the magnetic field holds it on a line, meets the matter round it once a frame, before
      // its loop moves it
      if (u_gas.z > 0.0 && held && !onSheet && !shaped && place.w <= 0.0 && place.w > GAS_LEAST) gasMeet();
      if (onSheet != sheetPlace) reborn = 1;
      else if (onSheet) stepSheet();
      else if (shaped) stepShape(mine);
      else if (place.w > 0.0 ? inOrbit : (place.w == 0.0 && !inOrbit)) reborn = 1;
      else if (s_threeD > 0.5) stepSpace();
      else stepFlat();
      // Each loop is called in this one place: a card's compiler writes a function out again wherever it is
      // called, and the page waits for it
      if (reborn > 0) rebirth(onSheet);
      else if (moved) stroke(strokeEnds.xy, strokeEnds.zw, strokeAway, strokeLook.x, rideFrom, rideTo, strokeLook.y, strokeMeasure.x, strokeMeasure.y);
    }

    v_place = place;
    v_drift = drift;
    v_look = look;
    v_segment = segment;
    v_style = style;
    v_deposit = deposit;
    gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
  }
`

// The light the step's captures leave in the photon rings: each lands in the bin of its direction round the
// hole, the main hole's in the first row and the second hole's (a deposit below 0) in the second. The
// composite pass spreads a bin over its neighbours when it reads a ring
export const ringDepositVertexShaderSource = `#version 300 es
  precision highp float;

  in vec3 a_deposit;      // where round the hole the light lands, how much (0 = none; below 0 round the second hole)
  uniform float u_phase;  // radians the ring's pattern has turned
  out float v_amount;

  void main () {
    v_amount = abs(a_deposit.z);
    gl_PointSize = 1.0;
    if (a_deposit.z == 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float turns = (atan(a_deposit.y, a_deposit.x) - u_phase) / 6.2831853;
    float bin = min(floor(fract(turns) * ${RING_BINS}.0), ${RING_BINS - 1}.0);
    gl_Position = vec4((bin + 0.5) / ${RING_BINS}.0 * 2.0 - 1.0, a_deposit.z > 0.0 ? -0.5 : 0.5, 0.0, 1.0);
  }
`

export const ringDepositFragmentShaderSource = `#version 300 es
  precision highp float;

  in float v_amount;
  out vec4 light;

  void main () {
    light = vec4(v_amount);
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
  uniform vec4 u_step[${STEP_VECTOR_COUNT}];
  uniform vec4 u_pose[3];
  uniform vec4 u_shape[8];

${STEP_DEFINES}
  // The speed share that marks a particle living on the sheet, whose place is in the hole's equator
  const float SHEET_PLACE = -2.0;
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
      if (own >= u_shape[0].x || !shapeHolds(shapeMine(u_shape[0].y))) return;
      index = min(int(fract(a_look.y) * float(CENSUS_SIDE * CENSUS_SIDE)), CENSUS_SIDE * CENSUS_SIDE - 1);
      v_counts = vec2(0.0, 1.0);
    } else {
      int key;
      float reached = own / max(shapeSpot(a_place.xyz, key), 0.000001);
      bool before = reached < u_shape[7].x && shapeHolds(shapeMine(u_shape[7].y));
      // A morph that gathers from an empty A comes to hold everything; otherwise what holds now
      bool holds = u_shape[4].y > 0.0 || shapeHolds(shapeMine(u_shape[0].y));
      if (before || !holds || reached >= u_shape[7].z) return;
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

// The census of the gas of matter in orbit (Collisions, Pressure), taken before the step from the records
// as they stand. Each particle of the main hole's gas is a point two cells across laid over the four cells
// round its place in the map, and adds to each, by how near the cell's middle it stands: one (its mass),
// and, weighed by the share of the way to the mean its collisions take it this frame (gasShare) times its
// distance squared, its speed along the radius, its speed round the hole over its distance, and one. So a
// cell's second and third sums over its fourth are the gas's mean speed along the radius and the turn its
// matter would make as one body with the angular momentum it holds. The map has a spare column at each end
// of the angle, where the points at the seam land; the means fold them back
export const gasCensusVertexShaderSource = `#version 300 es
  precision highp float;
  precision highp int;

  in vec4 a_place;
  in vec4 a_drift;
  in vec3 a_look;
  uniform vec4 u_step[${STEP_VECTOR_COUNT}];
  uniform vec4 u_gas;   // as the step reads it

${STEP_DEFINES}
  // The least claim a shape has on a particle
  const float CLAIMED = 1.0;
  out vec4 v_sums;   // what it adds to a cell at whose middle it stands
  out vec2 v_at;     // where it stands in the map, in texels from the target's corner
${GAS_GLSL}
  void main () {
    gl_PointSize = 2.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    // Matter born in orbit and a torn star's debris, which stepFlat and stepSpace move: not the flight,
    // what the magnetic field holds on a line, what lives on the sheet or what a shape holds
    if (a_place.w > 0.0 || a_place.w <= GAS_LEAST || a_look.y >= CLAIMED) return;
    vec3 from;
    vec3 velocity;
    vec3 toSecond;
    float shadow;
    float seenScale;
    gasStand(a_place, a_drift.xyz, from, velocity, toSecond, shadow, seenScale);
    if (!gasOfMain(from, toSecond)) return;
    vec3 right;
    vec3 up;
    gasPlane(right, up);
    vec2 spot = vec2(dot(from, right), dot(from, up)) / shadow;
    vec2 cell = gasCell(spot);
    if (cell.x < 0.0) return;
    float radii = length(spot);
    vec2 away = spot / radii;
    vec2 speed = vec2(dot(velocity, right), dot(velocity, up)) / shadow;
    float weight = gasShare(radii) * radii * radii;
    v_sums = vec4(1.0, weight * dot(speed, away), weight * (away.x * speed.y - away.y * speed.x) / radii, weight);
    v_at = cell + vec2(1.0, 0.0);
    gl_Position = vec4(v_at / vec2(float(GAS_SIDE + 2), float(GAS_SIDE)) * 2.0 - 1.0, 0.0, 1.0);
  }
`

export const gasCensusFragmentShaderSource = `#version 300 es
  precision highp float;
  in vec4 v_sums;
  in vec2 v_at;
  out vec4 sums;
  void main () {
    vec2 off = abs(gl_FragCoord.xy - v_at);
    sums = v_sums * (max(1.0 - off.x, 0.0) * max(1.0 - off.y, 0.0));
  }
`

// The gas's means, which the step reads (gasAt), in a map twice as wide as the census's. A texel of its
// first half is a cell: the mean speed along the radius, in the hole's radii per 60 Hz frame, and the mean
// turn round the hole, in radians per frame, each the census's sum over its weights; then the change of the
// cell's mass per e-fold of the distance and per radian round the hole, each the difference of the cells on
// either side, three across the way with the middle one twice. A texel of the second half is that cell's
// mass, smoothed over the nine cells round it. The change is of the mass itself and not of its logarithm,
// so that read back with the census's weights a particle's own share of the cells cancels: a ring thinner
// than a cell is not pushed by where it stands on the map
export const gasMeansFragmentShaderSource = `#version 300 es
  precision highp float;
  precision highp int;
  uniform highp sampler2D u_gasSums;
  uniform vec4 u_gas;   // as the step reads it
  out vec4 means;

  const int GAS_SIDE = ${GAS_SIDE};
  const float GAS_CELL = 6.2831853 / float(GAS_SIDE);

  // The census's sums in the cell "across" round the hole and "up" from the map's inner edge, the spare
  // columns at the seam folded in; nothing past the map's inner and outer edges
  vec4 sumsAt (int across, int up) {
    if (up < 0 || up >= GAS_SIDE) return vec4(0.0);
    int column = (across + GAS_SIDE) % GAS_SIDE;
    vec4 sums = texelFetch(u_gasSums, ivec2(column + 1, up), 0);
    if (column == 0) sums += texelFetch(u_gasSums, ivec2(GAS_SIDE + 1, up), 0);
    if (column == GAS_SIDE - 1) sums += texelFetch(u_gasSums, ivec2(0, up), 0);
    return sums;
  }

  void main () {
    ivec2 at = ivec2(gl_FragCoord.xy);
    bool second = at.x >= GAS_SIDE;
    if (second) at.x -= GAS_SIDE;
    vec4 here = sumsAt(at.x, at.y);
    // The cells round this one are read for the mass and its change, which only Pressure pushes by
    if (u_gas.y <= 0.0) {
      means = vec4(here.a > 0.0 ? here.g / here.a : 0.0, here.a > 0.0 ? here.b / here.a : 0.0, 0.0, 0.0);
      return;
    }
    float inBehind = sumsAt(at.x - 1, at.y - 1).r;
    float inside = sumsAt(at.x, at.y - 1).r;
    float inAhead = sumsAt(at.x + 1, at.y - 1).r;
    float behind = sumsAt(at.x - 1, at.y).r;
    float ahead = sumsAt(at.x + 1, at.y).r;
    float outBehind = sumsAt(at.x - 1, at.y + 1).r;
    float outside = sumsAt(at.x, at.y + 1).r;
    float outAhead = sumsAt(at.x + 1, at.y + 1).r;
    float outer = 0.25 * outBehind + 0.5 * outside + 0.25 * outAhead;
    float inner = 0.25 * inBehind + 0.5 * inside + 0.25 * inAhead;
    float front = 0.25 * inAhead + 0.5 * ahead + 0.25 * outAhead;
    float back = 0.25 * inBehind + 0.5 * behind + 0.25 * outBehind;
    if (second) {
      means = vec4(0.25 * (inner + outer + here.r) + 0.125 * (behind + ahead), 0.0, 0.0, 0.0);
      return;
    }
    means = vec4(
      here.a > 0.0 ? here.g / here.a : 0.0,
      here.a > 0.0 ? here.b / here.a : 0.0,
      (outer - inner) / (2.0 * GAS_CELL),
      (front - back) / (2.0 * GAS_CELL)
    );
  }
`
