// The step of the particle field, on the graphics card. A particle's state lives in a buffer there and a
// vertex shader with transform feedback writes the next state into a second one: where the particle now
// stands, the speed it keeps, and the stroke it draws this frame, which the particle program reads straight
// from that buffer. The main thread hands over the step's numbers and is done: no loop over the particles
// runs in JavaScript.
// The laws are the two loops this shader took over, the flat one and the one in space (3D): the flight
// towards the camera, the pull of the holes within Gravity Reach, the orbital force, the spin's drag, the
// speed Inertia keeps, capture at the horizon and rebirth beyond it, the light a capture leaves in the
// photon ring, the stroke's width and opacity and the reveal of the opening. A new law of the particles is
// a few lines of stepFlat and of stepSpace. A third loop, stepSheet, moves what lives on the sheet
// (Particles on Sheet): matter in the main hole's equator, drawn on the sheet's surface where it stands. A
// fourth, stepShape, holds what a shape takes (Shape): matter told where to go, drawn to its place in the
// shape by a spring.
// A random number is drawn from the particle's own number and the step's, so the same seed and the same
// steps give the same field on the same machine.
import { RING_BINS } from './ring_energy'
import { fillInertiaStep, type PaletteSampler, type StepSettings } from './particle_simulation'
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
  'companionCapture', 'companionSpinRight', 'companionSpinUp', 'companionSpinToward', 'companionFed', 'ringCaptureEnergy', 'ringSkimReach', 'ringSkimEnergy', 'gravityReach', 'holeDepth',
  'gravityDepth', 'lineWidth', 'minLineWidth', 'gravityStrength', 'orbitalStrength', 'gravityFalloff', 'gravityBell', 'dragFalloff', 'dragSight', 'swirlX', 'swirlY', 'swirlZ', 'farZ', 'depthFade',
  'pulseSpeedMultiplier', 'pulseIntensity', 'baseBrightness', 'minOpacity', 'maxOpacity', 'speedGlow', 'speedKnee', 'revealRadius', 'revealX',
  'revealY', 'revealFeather', 'opacityScale', 'threeD', 'holeWorldX', 'holeWorldY', 'holeWorldZ', 'companionWorldX',
  'companionWorldY', 'companionWorldZ', 'endFade', 'frontAway', 'frontDepth', 'frontReach', 'holeSeen', 'companionSeen', 'holeFront', 'companionFront',
  'frontLetGo', 'frontPower', 'frontBend', 'frontBetween', 'holeEinstein', 'companionEinstein', 'spinShape', 'spinTurn', 'redshift', 'lightSpread', 'sizeSpread', 'rideStretch', 'sheetOrbit',
  'relativity', 'orbitShare', 'orbitRadius', 'orbitSpread', 'orbitThick', 'orbitScatter', 'orbitSecond', 'orbitEscape', 'orbitSense', 'viscosity',
  'holeVelX', 'holeVelY', 'holeVelZ', 'companionVelX', 'companionVelY', 'companionVelZ', 'doppler', 'beam', 'shiftTint',
  'burst', 'burstX', 'burstY', 'burstZ', 'burstVX', 'burstVY', 'burstVZ', 'burstSpread', 'burstSeed'
] as const satisfies readonly (keyof StepSettings)[]
const DERIVED_KEYS = ['hasHole', 'ringFed', 'revealing', 'inertial', 'keep', 'gain', 'velocityGain', 'spawnRadius', 'speedVariance'] as const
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
  const inertia = fillInertiaStep(settings.inertia, settings.frameScale)
  let slot = STEP_KEYS.length
  out[slot++] = settings.holeRadius > 0 && (settings.threeD > 0 ? inSpace : flat) ? 1 : 0
  out[slot++] = settings.ringEnergy ? 1 : 0
  out[slot++] = settings.revealRadius < Infinity ? 1 : 0
  out[slot++] = inertia.inertial ? 1 : 0
  out[slot++] = inertia.keep
  out[slot++] = inertia.gain
  out[slot++] = inertia.velocityGain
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
  // How fast the space round a spinning hole carries a particle, against how fast the hole pulls it in
  const float DRAG_SHARE = 0.5;
  // A kept speed below a hundredth of a scene unit a second (squared, per 60 Hz frame) is let go
  const float SPEED_FLOOR_SQ = ${((0.01 / 60) ** 2).toExponential(6)};
  // The nearest the camera a particle flying away from it is made anew, in scene units: a place at depth 0
  // has no picture
  const float NEAREST_BIRTH = 1.0;
  // Schwarzschild radii in the radius of the shadow, sqrt(27) / 2, as the orbiting stars count them
  const float SHADOW_RADII = ${SHADOW_RADII};
  // The pull is held this many Schwarzschild radii clear of the Schwarzschild radius, where the
  // Paczynski-Wiita potential has no end (orbiters.ts holds the stars the same)
  const float MIN_CLEARANCE = 0.15;
  // The fastest a particle is taken to move for its light, as a share of the speed of light: past it the
  // Doppler factor has no end
  const float MOST_BETA = 0.98;
  // The speed share that marks a particle living on the sheet (stepSheet): its place is then where it stands
  // in the main hole's equator, in the hole's radii, and its speed is in those radii per 60 Hz frame
  const float SHEET_PLACE = -2.0;
  // The most pieces a frame of a particle on the sheet is stepped in (a bound the shader's time holds), and
  // the share of its distance from the nearer hole a piece may carry it: near the hole an orbit takes a few
  // frames, and longer pieces cut its curve into a polygon and fling what passes close out of the field
  const int SHEET_STEPS = 24;
  const float SHEET_PIECE = 0.04;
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
  // distance from the opening's blast, both in CSS pixels
  bool moved;
  vec4 strokeEnds;
  vec2 strokeAway;
  vec3 rideFrom;
  vec3 rideTo;
  vec2 strokeLook;
  vec2 strokeMeasure;
  // The particle lives on the sheet (stepSheet): its stroke lies on the surface whole
  bool sheetLaid;

  // How the pull falls with distance, from the square of radius / distance: that square itself at Pull
  // Falloff 2, Newton's law, and the power the knob names otherwise
  float pullFall (float ratioSq) {
    return s_gravityFalloff == 2.0 ? ratioSq : pow(ratioSq, 0.5 * s_gravityFalloff);
  }

  // The spin's drag as a share of the pull, from radius / distance: DRAG_SHARE at one radius, falling Drag
  // Falloff powers of the distance faster than the pull
  float dragFall (float ratio) {
    return DRAG_SHARE * (s_dragFalloff == 1.0 ? ratio : pow(ratio, s_dragFalloff));
  }

  // What the pull at "dist" from a hole whose shadow is "shadow" across (the same unit) is multiplied by
  // for Relativity: the Paczynski-Wiita potential the orbiting stars move in, -GM / (r - r_s), whose pull is
  // Newton's times (r / (r - r_s))^2. It puts the last stable orbit at three Schwarzschild radii (1.15
  // shadow radii) and the plunge inside it where relativity puts them; Relativity takes that share of r_s
  float wellPull (float dist, float shadow) {
    if (s_relativity <= 0.0) return 1.0;
    float schwarzschild = shadow / SHADOW_RADII;
    float clear = max(dist - s_relativity * schwarzschild, MIN_CLEARANCE * schwarzschild);
    float ratio = dist / clear;
    return ratio * ratio;
  }

  // The pull a hole whose shadow is "shadow" gives at "dist" (the same unit) per 60 Hz frame, in that unit:
  // the law the step pushes by, which a particle born in orbit takes its speed from. "unitScale" turns CSS
  // pixels at the hole's distance into that unit (1 in the flat step)
  float pullAt (float dist, float shadow, float unitScale) {
    return s_gravityStrength * 0.6 * unitScale * pullFall(shadow * shadow / max(dist * dist, 0.000001)) * wellPull(dist, shadow);
  }

  // The speed of light in the unit of "shadow" per 60 Hz frame, from the field's own gravity: with the
  // shadow 2.6 Schwarzschild radii across, c^2 = 2 GM / r_s, and GM what Gravity gives, 0.6 Gravity times
  // the square of the shadow's radius (in CSS pixels; "unitScale" turns them into the unit). So a particle
  // on the last stable orbit moves at 0.6 of the speed of light, as the potential gives (relativity: 0.5)
  float lightSpeed (float shadow, float unitScale) {
    return sqrt(max(2.0 * 0.6 * SHADOW_RADII * s_gravityStrength * unitScale * shadow, 0.0));
  }

  // The doublings of its frequency the light of a particle moving at "velocity" is seen shifted by, toward
  // the eye along "toEye" (a unit direction), with the speed of light "light" in the same unit: the Doppler
  // factor g = sqrt(1 - beta^2) / (1 - beta . n), raised to Doppler. Light that comes in g times bluer
  // comes in g^Beaming times brighter, which the caller lights it by
  float dopplerShift (vec3 velocity, vec3 toEye, float light) {
    if (light <= 0.0) return 0.0;
    float betaSq = min(dot(velocity, velocity) / (light * light), MOST_BETA * MOST_BETA);
    float along = clamp(dot(velocity, toEye) / light, -MOST_BETA, MOST_BETA);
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

  // The share of its light a particle at "dist" from a hole whose shadow is "shadow" across (the same unit)
  // keeps on its way out of the hole's well: (1 - r_s / r)^2 for a body at rest there, to the power of
  // Redshift. The shadow's radius is 2.6 Schwarzschild radii, nature's
  float wellLight (float dist, float shadow) {
    return pow(max(1.0 - shadow / (2.6 * max(dist, 0.000001)), 0.0), 2.0 * s_redshift);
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

  // How the 3D camera sees a particle that went from "from" to "at" in this step: its stroke from where it
  // stood, through the camera of the frame before, to where it stands, through this one, cut where it
  // crosses the near plane; and its own move on the screen, from "ownFrom" to where it stands, both through
  // the camera of this frame, so a camera that turns or moves lights nothing that stands still (where either
  // is nearer than the near plane, the stroke's own length stands in for it). Writes the stroke's ends and
  // distances and gives where the particle stands as this camera sees it; false for a stroke that is not
  // seen or has no length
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
    if (end == start) return false;
    if (own < 0.0) own = length(end - start);
    moved = true;
    strokeEnds = vec4(start, end);
    strokeAway = vec2(seenFrom.z, seenTo.z) / (pivot / s_focal);
    return true;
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
  // by the law the flight's matter in orbit moves by: the Paczynski-Wiita pull (wellPull), whose last stable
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

  // The pull at "at" (the hole's radii) in radii per 60 Hz frame squared: the main hole's and the second's,
  // the same law the flight's matter in orbit feels, in its own measure
  vec2 sheetPull (vec2 at, vec2 second, float secondRadius) {
    float toRadii = s_gravityStrength * 0.6 / max(s_holeRadius, 0.000001);
    float r = max(length(at), 0.000001);
    vec2 pull = -at / r * (toRadii * pullFall(1.0 / (r * r)) * wellPull(r, 1.0));
    if (secondRadius > 0.0) {
      vec2 toSecond = second - at;
      float d = max(length(toSecond), 0.000001);
      pull += toSecond / d * (toRadii * pullFall(secondRadius * secondRadius / (d * d)) * wellPull(d, secondRadius));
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
    float circular = sqrt(length(sheetPull(at, vec2(0.0), 0.0)) * r);
    float scatter = 1.0 + s_orbitScatter * (2.0 * chance() - 1.0);
    // The flat orbital force turns a particle toward (-toHole.y, toHole.x), as orbitBirth sets it going
    vec2 along = vec2(outward.y, -outward.x) * s_orbitSense;
    place = vec4(at, 0.0, SHEET_PLACE);
    drift = vec4(along * (circular * s_sheetOrbit * scatter), 0.0, alpha);
  }

  // The loop on the sheet: the particle moves in the equator by the pull of the holes in pieces each short
  // beside its distance from the nearer hole, never faster than light,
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
      float light = MOST_BETA * lightSpeed(1.0, 1.0 / max(s_holeRadius, 0.000001));
      float left = s_frameScale;
      for (int i = 0; i < SHEET_STEPS; i++) {
        if (left <= 0.0) break;
        float near = length(at);
        if (secondRadius > 0.0) near = min(near, length(at - second));
        vec2 pull = sheetPull(at, second, secondRadius);
        float fast = max(length(speed), sqrt(length(pull) * max(near, 0.000001)));
        float piece = i == SHEET_STEPS - 1 ? left : min(left, SHEET_PIECE * near / max(fast, 0.000001));
        speed += pull * piece;
        float fastest = length(speed);
        if (fastest > light) speed *= light / fastest;
        at += speed * piece;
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
    sheetLaid = true;
    // Seen straight on at the hole's distance, which stroke() lays on the surface
    strokeEnds = vec4(hole + from, hole + to);
    rideFrom = vec3(from, 0.0);
    rideTo = vec3(to, 0.0);
    // Light from near the hole climbs out of its well, by the particle's own distance
    float light = 1.0;
    if (hasHole && s_redshift > 0.0) {
      light = wellLight(r, 1.0);
      if (secondRadius > 0.0) light *= wellLight(length(at - second), secondRadius);
    }
    // and is shifted by its own motion, seen from the sheet's camera: the side of the disc coming toward the
    // camera bluer and brighter, the side going away redder and dimmer
    if (s_doppler > 0.0 && hasHole && s_gravityStrength > 0.0) {
      vec3 velocity = u_sheetU.xyz * speed.x + u_sheetV.xyz * speed.y;
      vec3 place3 = u_sheetU.xyz * (to.x * u_ride.z) + u_sheetV.xyz * (to.y * u_ride.z) + u_sheetO.xyz;
      float shift = dopplerShift(velocity, -normalize(place3), lightSpeed(1.0, 1.0 / max(s_holeRadius, 0.000001)));
      light *= exp2(s_beam * shift);
      strokeShift = shift * s_shiftTint;
    }
    strokeLook = vec2(0.0, light);
    strokeMeasure = vec2(length(to - from), length(hole + to - vec2(s_revealX, s_revealY)));
  }

  // A particle born in orbit (Orbit Birth): in the band Orbit Radius and Orbit Spread lay round the main
  // hole, or round the second by Around Second, evenly by area, in the main hole's equator (the plane
  // across the swirl's axis; the screen in the flat step) lifted off it by up to Orbit Thickness of its
  // radius, moving round the hole the way Orbital Force turns at the speed of a circular orbit in the pull
  // the step pushes by, sqrt(pull x distance), scattered by Orbit Scatter, plus the speed of the hole it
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
      float speed = sqrt(pullAt(away, shadow * worldPerPixel, worldPerPixel) * away) * scatter;
      place = vec4(centre + offset, 0.0);
      drift = vec4(normalize(cross(-offset, swirl)) * (speed * s_orbitSense) + carried, alpha);
    } else {
      vec2 centre = second ? vec2(s_companionX, s_companionY) : vec2(s_holeX, s_holeY);
      vec2 carried = second ? vec2(s_companionVelX, s_companionVelY) : vec2(s_holeVelX, s_holeVelY);
      vec2 outward = vec2(cos(angle), sin(angle));
      float speed = sqrt(pullAt(dist, shadow, 1.0) * dist) * scatter;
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
    float light = lightSpeed(shadow, worldPerPixel);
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
  // did, and "fromBlast" its distance from the opening's blast, both in CSS pixels. An end of a stroke nearer
  // the camera than the nearer black hole (s_frontAway, 0 in the flat mode) is in front of the holes, and
  // within Front Depth behind that it stays in front while the share seen through the lens there is below
  // the particle's own (ownShare). The renderer draws what is in front into the layer the lens does not
  // bend: the opacity is written below 0 when the start is in front, and a stroke whose two ends are on two
  // sides crosses to the other layer where the boundary passes between them. An end in front that Front
  // Bend or Between Bend takes is drawn where the nearer lens shows it (behindShares in BEHIND_GLSL)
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

    // Only particles within reach of the explosion are drawn (the opening's shockwave)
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
    opacity *= pow(max(reference / (reference + s_speedKnee), 0.000001), s_speedGlow);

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
      vec4 bend = vec4(s_frontBend, s_frontBetween, s_holeEinstein, s_companionEinstein);
      vec2 spin = vec2(s_spinShape, s_spinTurn);
      vec3 first = behindShares(away.x, start, mainHole, secondHole, band, bend, spin);
      vec3 last = behindShares(away.y, end, mainHole, secondHole, band, bend, spin);
      // Below 0 at an end in front; between two ends on two sides the boundary is where this passes 0
      float ownSide = max(ownShare(), 0.000001);
      float before = first.x - ownSide;
      float after = last.x - ownSide;
      front = before < 0.0;
      if (front != (after < 0.0)) cut = clamp(before / (before - after), 0.001, 0.999);
      // A stroke any of which is in front is drawn where the nearer lens shows it, an end behind bent as the
      // other end is, so a stroke that crosses does not reach from the one place to the other
      if (min(before, after) < 0.0) {
        start = bentBy(start, before < 0.0 ? first : last, mainHole, secondHole, bend);
        end = bentBy(end, after < 0.0 ? last : first, mainHole, secondHole, bend);
      }
    }
    segment = vec4(start, end);
    style = vec4(lineWidth, front ? -opacity : opacity, cut, strokeShift);
  }

  // The flat loop: the holes pull a particle where it lands on the screen, inside a layer of depth round
  // the black hole, and the event horizon takes whatever covers the hole at any depth
  void stepFlat () {
    vec2 vanish = vec2(s_vanishX, s_vanishY);
    vec2 at = place.xy;
    float startZ = place.z;
    vec2 start = at * (s_focal / startZ) + vanish;

    // Matter in orbit and from a torn star does not fly, keeps all its speed and feels no Orbital Force
    bool orbiting = place.w <= 0.0;
    float pz = startZ - s_speed * s_frameScale * max(place.w, 0.0);
    // Flying away, it is made anew once it passes the far end of the field
    if (s_speed < 0.0 && pz > s_farZ) {
      reborn = 1;
      return;
    }
    // A particle the holes set moving drifts on with what it kept of that speed; along the line of sight
    // only while spin lying in the screen pushes it there (Drag Along Sight)
    bool inertial = s_inertial > 0.5 || orbiting;
    float keep = orbiting ? 1.0 : s_keep;
    float gain = orbiting ? s_frameScale : s_gain;
    float velocityGain = orbiting ? 1.0 : s_velocityGain;
    bool sight = s_dragSight > 0.0;
    vec2 kept = vec2(0.0);
    float keptZ = 0.0;
    if (inertial) {
      kept = drift.xy * keep;
      at += kept * s_frameScale;
      if (sight) {
        keptZ = drift.z * keep;
        pz += keptZ * s_frameScale;
      }
    }
    if (pz <= 0.0) {
      reborn = 1;
      return;
    }

    float endScale = s_focal / pz;
    vec2 end = at * endScale + vanish;
    bool hasHole = s_hasHole > 0.5;
    vec2 hole = vec2(s_holeX, s_holeY);
    // Gravity acts within a depth band round the hole's plane, a compact bell, (1 - u^2 / 4)^p with p Layer
    // Softness (3), that is zero beyond two scales; the horizon takes a particle at any depth
    float depthBand = max(s_gravityDepth, 0.000001);
    bool banded = pz > s_holeDepth - depthBand * 2.0 && pz < s_holeDepth + depthBand * 2.0;
    float depthOffset = (pz - s_holeDepth) / depthBand;
    float bell = max(1.0 - depthOffset * depthOffset * 0.25, 0.000001);
    float depthWeight = s_gravityBell == 3.0 ? bell * bell * bell : pow(bell, s_gravityBell);
    // Gravity does not depend on the flight speed
    float pullScale = s_gravityStrength * 0.6 * s_frameScale;
    float radiusSq = s_holeRadius * s_holeRadius;
    float orbitScale = orbiting ? 0.0 : s_orbitalStrength * 0.02;
    // Matter in orbit feels the holes at any distance: the reach is the flight's cut
    float reachSq = orbiting ? 3.0e38 : s_gravityReach * s_gravityReach;

    if (hasHole) {
      vec2 toHole = hole - end;
      float distSq = dot(toHole, toHole);
      if (distSq < reachSq) {
        // The capture circle stands off the hole's centre only for a spinning hole
        vec2 toCapture = vec2(s_captureX, s_captureY) - end;
        if (dot(toCapture, toCapture) < s_captureRadius * s_captureRadius) {
          if (s_ringFed > 0.5) deposit = vec3(-toHole, s_ringCaptureEnergy);
          reborn = 2;
          horizonAt = vec3(vec2(s_captureX, s_captureY) - vanish, 0.0);
          horizonRadius = s_captureRadius;
          return;
        }
        if (banded) {
          float skim = s_holeRadius * s_ringSkimReach;
          if (s_ringFed > 0.5 && distSq < skim * skim) deposit = vec3(-toHole, s_ringSkimEnergy * s_frameScale * depthWeight);

          // Pull and orbit are screen pixels a frame, turned back into scene units at this depth. Frame
          // dragging turns space about the spin's axis Drag Falloff powers of the distance more steeply
          // than the pull falls: the share toward the camera turns the particles in the screen, the share
          // that lies in the screen sweeps those nearer than the hole's plane one way and those beyond it
          // the other, and carries those on one side of its axis toward the camera and those on the other
          // away, as far as Drag Along Sight lets it
          float clampedSq = max(distSq, 1.0);
          float invDistance = inversesqrt(clampedSq);
          float pull = pullScale * pullFall(radiusSq / clampedSq) * wellPull(sqrt(clampedSq), s_holeRadius) * depthWeight;
          float drag = dragFall(s_holeRadius * invDistance);
          float orbit = pull * (orbitScale + s_spinToward * drag);
          float across = pull * depthOffset * drag * clampedSq * invDistance;
          float toScene = pz / s_focal * invDistance;
          vec2 push = vec2(toHole.x * pull - toHole.y * orbit - across * s_spinUp, toHole.y * pull + toHole.x * orbit - across * s_spinRight) * toScene;
          if (inertial) {
            kept += push * velocityGain;
            push *= gain;
          }
          at += push;
          if (sight && (s_spinRight != 0.0 || s_spinUp != 0.0)) {
            float pushZ = -(s_spinRight * toHole.y + s_spinUp * toHole.x) * pull * drag * s_dragSight * toScene;
            if (inertial) {
              keptZ += pushZ * velocityGain;
              pushZ *= gain;
            }
            pz += pushZ;
            if (pz <= 0.0) {
              reborn = 1;
              return;
            }
            endScale = s_focal / pz;
          }
          end = at * endScale + vanish;
        }
      }
    }

    // The second black hole takes, pulls and drags particles the same way, and the light they leave lands in
    // its own ring: a deposit below 0 is the second hole's
    if (hasHole && s_companionRadius > 0.0) {
      vec2 companion = vec2(s_companionX, s_companionY);
      vec2 toHole = companion - end;
      float distSq = dot(toHole, toHole);
      float share = s_companionRadius / s_holeRadius;
      bool companionFed = s_ringFed > 0.5 && s_companionFed > 0.5;
      if (distSq < reachSq * share * share) {
        if (distSq < s_companionCapture * s_companionCapture) {
          if (companionFed) deposit = vec3(-toHole, -s_ringCaptureEnergy);
          reborn = 2;
          horizonAt = vec3(companion - vanish, 0.0);
          horizonRadius = s_companionCapture;
          return;
        }
        if (banded) {
          float skim = s_companionRadius * s_ringSkimReach;
          if (companionFed && distSq < skim * skim) deposit = vec3(-toHole, -s_ringSkimEnergy * s_frameScale * depthWeight);
          float clampedSq = max(distSq, 1.0);
          float invDistance = inversesqrt(clampedSq);
          float pull = pullScale * pullFall(s_companionRadius * s_companionRadius / clampedSq) * wellPull(sqrt(clampedSq), s_companionRadius) * depthWeight;
          // Its spin drags them as the main hole's does, in the screen and across its plane
          float drag = dragFall(s_companionRadius * invDistance);
          float orbit = pull * (orbitScale + s_companionSpinToward * drag);
          float across = pull * depthOffset * drag * clampedSq * invDistance;
          float toScene = pz / s_focal * invDistance;
          vec2 push = vec2(toHole.x * pull - toHole.y * orbit - across * s_companionSpinUp, toHole.y * pull + toHole.x * orbit - across * s_companionSpinRight) * toScene;
          if (inertial) {
            kept += push * velocityGain;
            push *= gain;
          }
          at += push;
          // and carries the two sides of its axis toward and away from the camera, as the main hole's does
          if (sight && (s_companionSpinRight != 0.0 || s_companionSpinUp != 0.0)) {
            float pushZ = -(s_companionSpinRight * toHole.y + s_companionSpinUp * toHole.x) * pull * drag * s_dragSight * toScene;
            if (inertial) {
              keptZ += pushZ * velocityGain;
              pushZ *= gain;
            }
            pz += pushZ;
            if (pz <= 0.0) {
              reborn = 1;
              return;
            }
            endScale = s_focal / pz;
          }
          end = at * endScale + vanish;
        }
      }
    }

    // Matter in orbit loses angular momentum to Viscosity, round the nearer hole: its speed round that hole
    // falls by Viscosity of itself for each radian it turns, so it spirals in over 1 / (2 pi Viscosity)
    // turns, as gas in a disc does. Matter that flies off past Orbit Escape is made anew
    if (orbiting && hasHole) {
      vec2 second = vec2(s_companionX, s_companionY);
      bool nearSecond = s_companionRadius > 0.0 && dot(end - second, end - second) < dot(end - hole, end - hole);
      vec2 centre = nearSecond ? second : hole;
      if (s_viscosity > 0.0) {
        vec2 outward = at - (centre - vanish) * (pz / s_focal);
        float away = length(outward);
        if (away > 0.000001) {
          outward /= away;
          float radial = dot(kept, outward);
          vec2 around = kept - outward * radial;
          float turned = length(around) / away * s_frameScale;
          kept = outward * radial + around * max(1.0 - s_viscosity * turned, 0.5);
        }
      }
      if (length(end - hole) > s_orbitEscape * s_holeRadius) {
        reborn = 1;
        return;
      }
    }

    place.xyz = vec3(at, pz);
    if (inertial) {
      bool keeps = dot(kept, kept) + keptZ * keptZ > SPEED_FLOOR_SQ;
      drift.xy = keeps ? kept : vec2(0.0);
      if (sight) drift.z = keeps ? keptZ : 0.0;
    }

    // A particle that did not move draws nothing
    moved = end != start;
    strokeEnds = vec4(start, end);
    // Light from near a hole is seen dimmed by its climb out of the well, by the distance on the screen: the
    // flat mode sees the field as if in the hole's plane
    float light = 1.0;
    if (hasHole && s_redshift > 0.0) {
      light = wellLight(length(hole - end), s_holeRadius);
      if (s_companionRadius > 0.0) light *= wellLight(length(vec2(s_companionX, s_companionY) - end), s_companionRadius);
    }
    // Its light shifted by its own motion, seen from the camera, which the flat step puts at the origin of
    // the scene looking down its depth: a disc in the screen moves across the sight, so it is only dimmed
    // (the transverse shift), and what Drag Along Sight moves in depth turns bluer coming and redder going
    if (s_doppler > 0.0 && inertial && hasHole && s_gravityStrength > 0.0) {
      float shift = dopplerShift(vec3(kept, keptZ) * (s_focal / pz), -normalize(vec3(at, pz)), lightSpeed(s_holeRadius, 1.0));
      light *= exp2(s_beam * shift);
      strokeShift = shift * s_shiftTint;
    }
    strokeLook = vec2(pz / s_farZ, light);
    strokeMeasure = vec2(length(end - start), length(end - vec2(s_revealX, s_revealY)));
  }

  // The loop in space: the black holes are points, gravity pulls along the true distance and ends at the
  // sphere of Gravity Reach, the orbital force turns particles round the swirl's axis (the line of flight,
  // turned toward the spin's axis by Swirl Follows Spin), the horizon is a sphere, and the camera sees each
  // particle through its pose now and its pose in the frame before
  void stepSpace () {
    float pivot = s_holeDepth;
    float worldPerPixel = pivot / s_focal;
    vec2 vanish = vec2(s_vanishX, s_vanishY);
    vec3 at = place.xyz;
    vec3 was = at;

    // Matter in orbit and from a torn star does not fly, keeps all its speed and feels no Orbital Force
    bool orbiting = place.w <= 0.0;
    at.z -= s_speed * s_frameScale * max(place.w, 0.0);
    if (at.z <= 0.0 || (s_speed < 0.0 && at.z > s_farZ)) {
      reborn = 1;
      return;
    }

    bool inertial = s_inertial > 0.5 || orbiting;
    float gain = orbiting ? s_frameScale : s_gain;
    float velocityGain = orbiting ? 1.0 : s_velocityGain;
    vec3 kept = vec3(0.0);
    if (inertial) {
      kept = drift.xyz * (orbiting ? 1.0 : s_keep);
      at += kept * s_frameScale;
    }

    bool hasHole = s_hasHole > 0.5;
    vec3 hole = vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ);
    // Lengths round the black hole arrive in CSS pixels at its depth; there they are this many scene units
    float radius = s_holeRadius * worldPerPixel;
    // Matter in orbit feels the holes at any distance: the reach is the flight's cut
    float reach = orbiting ? 1.0e18 : s_gravityReach * worldPerPixel;
    float pullScale = s_gravityStrength * 0.6 * s_frameScale * worldPerPixel;
    float orbitScale = orbiting ? 0.0 : s_orbitalStrength * 0.02;
    vec3 swirl = vec3(s_swirlX, s_swirlY, s_swirlZ);

    if (hasHole) {
      vec3 toHole = hole - at;
      float distSq = dot(toHole, toHole);
      if (distSq < reach * reach) {
        // The light lands on the ring where the particle is seen round the hole
        vec3 ringAt = vec3(-dot(u_pose[0].xyz, toHole), -dot(u_pose[1].xyz, toHole), 0.0);
        float capture = s_captureRadius * worldPerPixel;
        if (distSq < capture * capture) {
          if (s_ringFed > 0.5) deposit = vec3(ringAt.xy, s_ringCaptureEnergy);
          reborn = 2;
          horizonAt = hole;
          horizonRadius = capture;
          return;
        }
        float skim = radius * s_ringSkimReach;
        if (s_ringFed > 0.5 && distSq < skim * skim) deposit = vec3(ringAt.xy, s_ringSkimEnergy * s_frameScale);

        // Pull along the distance, orbit round the swirl's axis through the hole, and space carried round
        // the spin's axis, which stands in the scene (its y runs down and its z away from the camera)
        float clampedSq = max(distSq, 1.0);
        float away = sqrt(clampedSq);
        float pull = pullScale * pullFall(radius * radius / clampedSq) * wellPull(away, radius) / away;
        float orbit = pull * orbitScale;
        vec3 push = toHole * pull + cross(toHole, swirl) * orbit;
        push -= cross(vec3(s_spinRight, -s_spinUp, -s_spinToward), toHole) * (pull * dragFall(radius / away));
        if (inertial) {
          kept += push * velocityGain;
          push *= gain;
        }
        at += push;
      }
    }

    if (hasHole && s_companionRadius > 0.0) {
      vec3 companion = vec3(s_companionWorldX, s_companionWorldY, s_companionWorldZ);
      vec3 toHole = companion - at;
      float distSq = dot(toHole, toHole);
      float share = s_companionRadius / s_holeRadius;
      if (distSq < reach * reach * share * share) {
        bool companionFed = s_ringFed > 0.5 && s_companionFed > 0.5;
        vec3 ringAt = vec3(-dot(u_pose[0].xyz, toHole), -dot(u_pose[1].xyz, toHole), 0.0);
        float capture = s_companionCapture * worldPerPixel;
        if (distSq < capture * capture) {
          if (companionFed) deposit = vec3(ringAt.xy, -s_ringCaptureEnergy);
          reborn = 2;
          horizonAt = companion;
          horizonRadius = capture;
          return;
        }
        float companionRadius = s_companionRadius * worldPerPixel;
        float skim = companionRadius * s_ringSkimReach;
        if (companionFed && distSq < skim * skim) deposit = vec3(ringAt.xy, -s_ringSkimEnergy * s_frameScale);
        float clampedSq = max(distSq, 1.0);
        float away = sqrt(clampedSq);
        float pull = pullScale * pullFall(companionRadius * companionRadius / clampedSq) * wellPull(away, companionRadius) / away;
        float orbit = pull * orbitScale;
        vec3 push = toHole * pull + cross(toHole, swirl) * orbit;
        push -= cross(vec3(s_companionSpinRight, -s_companionSpinUp, -s_companionSpinToward), toHole) * (pull * dragFall(companionRadius / away));
        if (inertial) {
          kept += push * velocityGain;
          push *= gain;
        }
        at += push;
      }
    }

    // Matter in orbit loses angular momentum to Viscosity round the nearer hole (the flat step says how),
    // and matter that flies off past Orbit Escape is made anew
    if (orbiting && hasHole) {
      vec3 second = vec3(s_companionWorldX, s_companionWorldY, s_companionWorldZ);
      bool nearSecond = s_companionRadius > 0.0 && dot(at - second, at - second) < dot(at - hole, at - hole);
      if (s_viscosity > 0.0) {
        vec3 outward = at - (nearSecond ? second : hole);
        float away = length(outward);
        if (away > 0.000001) {
          outward /= away;
          float radial = dot(kept, outward);
          vec3 around = kept - outward * radial;
          float turned = length(around) / away * s_frameScale;
          kept = outward * radial + around * max(1.0 - s_viscosity * turned, 0.5);
        }
      }
      if (length(at - hole) > s_orbitEscape * radius) {
        reborn = 1;
        return;
      }
    }

    place.xyz = at;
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
      shown *= wellLight(length(at - hole), radius);
      if (s_companionRadius > 0.0) shown *= wellLight(length(at - vec3(s_companionWorldX, s_companionWorldY, s_companionWorldZ)), s_companionRadius * worldPerPixel);
    }
    // and shifted by its own motion as the camera sees it: the side of an orbit coming toward the camera
    // bluer and brighter, the side going away redder and dimmer, and all of it dimmed by the transverse shift
    if (s_doppler > 0.0 && inertial && hasHole && s_gravityStrength > 0.0) {
      vec3 seenVelocity = vec3(dot(u_pose[0].xyz, kept), dot(u_pose[1].xyz, kept), dot(u_pose[2].xyz, kept));
      float shift = dopplerShift(seenVelocity, -normalize(seenTo), lightSpeed(radius, worldPerPixel));
      shown *= exp2(s_beam * shift);
      strokeShift = shift * s_shiftTint;
    }
    strokeLook = vec2(min(seenTo.z / s_farZ, 1.0), shown);
    // The opening reveals the field by the true distance from the blast, which happened at the hole's depth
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
