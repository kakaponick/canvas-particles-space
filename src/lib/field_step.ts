// The step of the particle field, on the graphics card. A particle's state lives in a buffer there and a
// vertex shader with transform feedback writes the next state into a second one: where the particle now
// stands, the speed it keeps, and the stroke it draws this frame, which the particle program reads straight
// from that buffer. The main thread hands over the step's numbers and is done: no loop over the particles
// runs in JavaScript.
// This file is the step's door and its join. It holds the shader's head (what it is handed, its constants,
// what a loop leaves for the stroke) and its main, which picks the loop a particle takes; the text of each
// law is a part, a module of its own whose GLSL is joined here in the order the shader needs, as RIDE_GLSL
// and BEHIND_GLSL of webgl_shaders.ts are handed in. What the page reads of the step it imports from here.
//
// Motion
//   step_laws.ts     pullAt, lightIn, wellPull, circularSpeed, ownClock, spaceTurn, inertiaOver; expanded
//   step_flat.ts     stepFlat, the flat loop: the holes pull a particle where it lands on the screen
//   step_space.ts    stepSpace, the loop in space (3D): the holes are points, the horizon a sphere
//   step_sheet.ts    stepSheet, the loop of what lives on the sheet (Particles on Sheet), and its birth
//   step_gas.ts      gasMeet and gasPush (Collisions, Pressure), and the passes that make the gas's map
//   step_magnet.ts   magnetise, the magnetic field round the main hole
//   step_birth.ts    rebirth, orbitBirth and burstBirth: a particle made anew, and the palette it is coloured from
//   step_chance.ts   chance, the random numbers of a step, and a particle's own numbers (ownShare, ownOrbit)
// Light
//   step_light.ts    dopplerShift, climbed, discHeat and heated, stretched
// Picture
//   step_stroke.ts   seenStroke, the 3D camera's view of a move, and stroke: width, opacity, the sheet, the layer
//   step_ring.ts     the pass that adds what a capture leaves to the photon rings' light
// The show
//   step_claim.ts    what a shape claims (shapeSpot, claimRank), and the passes of its census
//   step_shape.ts    stepShape, the loop of what a shape holds
// What it is handed and what it writes
//   step_numbers.ts  the step's numbers, s_<name> (STEP_KEYS, fillStepNumbers)
//   step_record.ts   a particle's record in the buffer
//
// The laws are those of the two loops, the flat one and the one in space (3D): the flight towards the
// camera, the pull of the holes within Gravity Reach with relativity's term (wellPull), the orbital force,
// the turn of space round a spinning hole (spaceTurn), the speed Inertia keeps, the clock of a far camera
// (ownClock), capture at the horizon and rebirth beyond it, the light a capture leaves in the photon ring,
// the stroke's width and opacity and the reveal behind a blast's matter front. A step is a kick, then a
// move: the pull is taken where the particle stands and the speed it leaves moves it (stepSpace says why).
// A new law of the particles is a function of its part and a few lines of stepFlat and of stepSpace. A
// third loop, stepSheet, moves what lives on the sheet, and a fourth, stepShape, what a shape holds.
// A random number is drawn from the particle's own number and the step's, so the same seed and the same
// steps give the same field on the same machine.
import { LAST_ORBIT, PHOTON_SPHERE, SHADOW_RADII } from './units'
import { SHAPE_SIDE } from './shape_spec'
import { FIELD_PALETTE, ORBIT_BIRTH_GLSL, REBIRTH_GLSL } from './step_birth'
import { CHANCE_GLSL, DRAWN_GLSL, OWN_GLSL } from './step_chance'
import { CLAIM_GLSL, SHAPE_SPOT_GLSL } from './step_claim'
import { FLAT_GLSL } from './step_flat'
import { GAS_STEP_GLSL } from './step_gas'
import { EXPANSION_GLSL, LAWS_GLSL } from './step_laws'
import { LIGHT_DOPPLER_GLSL, LIGHT_STRETCH_GLSL, LIGHT_WELL_GLSL } from './step_light'
import { MAGNET_GLSL } from './step_magnet'
import { STEP_DEFINES, STEP_VECTOR_COUNT } from './step_numbers'
import { SHAPE_LOOP_GLSL, SHAPE_PLACE_GLSL } from './step_shape'
import { SHEET_STEP_GLSL } from './step_sheet'
import { SPACE_GLSL } from './step_space'
import { SEEN_GLSL, STROKE_GLSL } from './step_stroke'

export { FIELD_PALETTE, fillPalette } from './step_birth'
export {
  SHAPE_CENSUS_SIDE, shapeCensusFragmentShaderSource, shapeCensusVertexShaderSource, shapeRowsFragmentShaderSource,
  shapeTallyFragmentShaderSource
} from './step_claim'
export { GAS_SIDE, gasCensusFragmentShaderSource, gasCensusVertexShaderSource, gasMeansFragmentShaderSource } from './step_gas'
export { STEP_VECTOR_COUNT, fillStepNumbers } from './step_numbers'
export {
  COLOR_KEPT, FIELD_COLOR_OFFSET, FIELD_DEPOSIT_OFFSET, FIELD_FLOATS, FIELD_SEGMENT_OFFSET, FIELD_STRIDE, FIELD_STYLE_OFFSET,
  FIELD_VARYINGS
} from './step_record'
export { ringDepositFragmentShaderSource, ringDepositVertexShaderSource } from './step_ring'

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
  // Nature's constants (units.ts): Schwarzschild radii in the radius of the shadow, as the orbiting stars
  // count them, and the last stable orbit and the photon sphere in Schwarzschild radii
  const float SHADOW_RADII = ${SHADOW_RADII};
  const float LAST_ORBIT = ${LAST_ORBIT.toFixed(1)};
  const float PHOTON_SPHERE = ${PHOTON_SPHERE.toFixed(1)};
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

${LAWS_GLSL}
${LIGHT_DOPPLER_GLSL}

${DRAWN_GLSL}
${CHANCE_GLSL}
${LIGHT_WELL_GLSL}
${OWN_GLSL}
${SEEN_GLSL}
${EXPANSION_GLSL}
${LIGHT_STRETCH_GLSL}
${GAS_STEP_GLSL}
${SHAPE_PLACE_GLSL}
${SHAPE_SPOT_GLSL}
${CLAIM_GLSL}
${SHAPE_LOOP_GLSL}
${SHEET_STEP_GLSL}
${ORBIT_BIRTH_GLSL}
${MAGNET_GLSL}
${REBIRTH_GLSL}
${STROKE_GLSL}
${FLAT_GLSL}
${SPACE_GLSL}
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
