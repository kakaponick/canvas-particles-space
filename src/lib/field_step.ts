// The step of the particle field, on the graphics card: two vertex shaders, each writing by transform feedback. The
// matter's (matterStepSource) takes a particle's record to its next: where it stands, the speed it keeps, its age. A
// picture's (pictureStepSource) reads the two and writes the stroke one camera sees, which the particle program reads
// straight from its buffer (docs/render.md, "The step is two programs"). No loop over the particles runs in JavaScript.
// This file is the step's door and its join. The text of each law is a part, a module of its own whose GLSL
// is joined here in the order the shaders need, as RIDE_GLSL of sheet_glsl.ts and BEHIND_GLSL of
// behind_glsl.ts are handed in; the matter's main, here, picks the loop a particle takes. A part holds what is its own: its
// functions, its constants, the uniforms only it reads, the names of its packed uniform's numbers and the
// function that packs them. What the page reads of the step it imports from here.
//
// The table of the field's laws (field_laws.ts): a push beside the holes' is a row there, its line in every loop below
// that moves matter or follows it back, and what each way of the newborn's past makes of it.
//
// Motion
//   step_laws.ts     pullAt, lightIn, wellPull, circularSpeed, ownClock, spaceTurn, kerrHeld, horizonMet (whether
//                    a move crosses a horizon), inertiaOver, kickOver (Inertia and Orbital Force's medium over a
//                    kick), flightKick (the push a change of the flight gives); holeWell and wellOf (a still hole's
//                    well in a growing space)
//   step_bounds.ts   the step's units and bounds (the expanse, Orbital Force's unit, Viscosity's least), joined
//                    into step_laws.ts's text
//   step_bodies.ts   a body of the bodies' table by its index k: its measure (bodyShadow, bodyCapture), its pull
//                    (bodyPull), its turn of space as a piece opens (bodyTurn) and what it takes (bodyTakes), which
//                    each loop over the holes calls, joined into step_laws.ts's text last
//   step_expansion.ts expanded, shellPace, comoving, comovingClock, comovingPull and comovingMove (McVittie's
//                    comoving frame past a still hole's turnaround radius), handOver, expandHalf and expand, hubbleDrag,
//                    leftAside and leftSpace (what left the field out of its side or through a shrinking space's horizon):
//                    Expansion, joined into step_laws.ts's text last
//   step_kerr.ts     kerrPull, spunPull, kerrTurn, kerrClock, kerrLapse, kerrCircle, dragAt, orbitSpeed: Kerr's
//                    law round a spinning hole, joined into step_laws.ts's text where it stands
//   step_kerr_grown.ts grownFrame, grownFor, grownHeld, grownPull, grownTurn, grownClock, grownBeside, grownMotion: Kerr
//                    and de Sitter's law in a spinning hole's static frame in a growing space, a lone one's or a pair's
//                    (E38), joined into step_laws.ts's text above kerrHeld
//   step_pair.ts     pairPull, pairPace, pairAt, pairClosed, pairClock: the field of two holes, still or moving,
//                    and where a pair stands through the frame, joined into step_laws.ts's text after Kerr's
//   step_pair_kerr.ts pairKerr, pairSolve: each hole's own still field, Kerr's or Schwarzschild's,
//                    joined into step_pair.ts's text before pairPull
//   step_pair_growth.ts pairGrowth: what a growing space takes of a pair's lapse, joined before step_pair_boost.ts's text
//   step_pair_boost.ts pairBoosted, pairBoostedPace, pairSpun, pairSpunPace: the field of two holes where one moves
//                    or spins, each hole's own boosted to its velocity, joined after step_pair_kerr.ts's text
//   step_pair_whirl.ts pairWhirled: the rate, in that field, of the speed a body keeps beside space's own, which the
//                    loop moves it by where a hole spins, joined into step_pair.ts's text after it
//   step_stream.ts   streamOf, streamKick, streamMove: Orbital Force's medium and the stream's turn a piece is
//                    split about, joined into step_laws.ts's text after kickOver
//   step_space.ts    stepSpace, the field's loop: the holes are points of the scene, the horizon a sphere
//   step_space_clock.ts  the time a piece of stepSpace takes and a spinning hole's turn of it, read where its move
//                    is halfway: a block of stepSpace's text joined into step_space.ts's text where it stands
//   step_space_whirl.ts  the piece of a body both holes of a spinning pair pull, which rides space's own velocity:
//                    a block of stepSpace's text joined into step_space.ts's text where it stands
//   step_space_carry.ts  Expansion before stepSpace's loop and after it, two blocks of its text joined into
//                    step_space.ts's text where they stand
//   step_space_pair.ts  the pair's metric in stepSpace and a moving hole's own frame inside its floor (E67): the
//                    block before its loop, two of a round and the floor's own loop after it (E68), joined into
//                    step_space.ts's text where they stand, and pairOwnFloor and the frame's boosts, joined into
//                    step_pair.ts's text
//   step_sheet.ts    stepSheet, the loop of what lives on the sheet (Particles on Sheet), its well (sheetWell),
//                    its fall (sheetFall), u_ride and u_equator; flightPush, the push a change of the flight gives
//                    what keeps its speed on the sheet and in space, which main works out once for both loops
//   step_gas.ts      gasMeet and gasPush (Collisions, Pressure), the passes that make the gas's map, u_gas
//   step_system.ts   the bodies of a star system: systemPush, what they pull matter with beside the holes' centre and what
//                    their surfaces take, systemHolds, systemOpens and systemReads, the same for the images' line and stepped past,
//                    systemWells and systemSeen, their part of its light, and four blocks of stepSpace's text joined into
//                    step_space.ts's and step_space_light.ts's where they stand
//   step_blast.ts    blastAt, where the blast stands, and blastSweep: a blast's matter front takes along what it
//                    overtakes (E10), a block of stepSpace's text joined into step_space.ts's text where its loop ends
//   step_birth.ts    rebirth, orbitBirth, sheetBorn and burstBirth: a particle made anew, and the palette it is
//                    coloured from; orbitWaits, the step of a past a birth in orbit waits for (u_orbitFrom,
//                    u_orbitSpan); redrawStands, redrawStand, redrawWaits and redrawFirst, the passes of a past
//                    that leave the stream's own state (u_redrawFrom, u_redrawSpan, u_redrawPasses)
//   step_chance.ts   chance, the random numbers of a step, and a particle's own numbers (ownShare, ownOrbit,
//                    ownBirth)
// Light, the picture's from here to its strokes
//   step_light.ts    heldStill and motionShift, climbed, comovingSeen, pairSeen (a pair's that moves or spins, in the holes'
//                    own frames), discHeat and heated, stretched
//   step_space_light.ts  the light a particle in space leaves in a ring and the light of its stroke, two blocks of
//                    seenParticle's text joined into step_picture.ts's text where they stand
// Picture
//   step_picture.ts  seenParticle, seenOnSheet and takenLight: what the camera sees of what the matter's program did
//   step_mcvittie.ts McVittie's comoving line and clock for the images while the camera moves with the growth:
//                    comovingPast, sliceLead, growthReach, cameraSpan (before step_past.ts)
//   step_past.ts     pastStep, the body's geodesic stepped back over its light's delay in the step's own law, and
//                    pastSeen, its motion when the light left (PAST_GLSL, before step_retarded.ts's text); seeLine, the
//                    world line in the camera's measure, which opens the stepped past where the third order would not
//                    hold, and imagingHole (LINE_SEEN_GLSL, after it)
//   step_retarded.ts lineOf, the world line a body came along, and retardedEnds: each image's ends where the
//                    body stood when their light left it (the light's time of light_time.ts, joined after BEHIND_GLSL)
//   step_ball.ts     ballOver and earthLit, what of matter the ball at the centre hides and what the Earth's shadow darkens, u_ball, and the block of
//                    seenStroke that asks them, joined into step_seen.ts's text where it stands
//   step_disc.ts     footprint and discOf, a particle's disc by its depth, and offPicture and clipAgainst, the
//                    picture's edges
//   step_seen.ts     seenStroke, the camera's view of a move, where each image stood when its light left, both
//                    images in one call of the retarded solve
//   step_stroke.ts   stroke: width, opacity, the sheet, the layer
//   step_ring.ts     the pass that adds what a capture leaves to the photon rings' light
// The show
//   step_claim.ts    what a shape claims (shapeSpot, claimRank, shapeTakes, which main asks), and the passes of its census
//   step_shape.ts    stepShape, the loop of what a shape holds, u_shape
// What it is handed and what it writes
//   step_numbers.ts  the step's numbers, s_<name> (STEP_KEYS, fillStepNumbers), the bodies' table, each hole's
//                    numbers read by body, b_<name>(k) (BODY_TABLE, BODIES), and packed, the one list a packed
//                    uniform's numbers are named by
//   step_record.ts   a particle's record in the buffer; its kinds (KINDS_GLSL: isFlight, isOrbit, isDebris, isSheet,
//                    isGas, flightShare, the stream's marks, a shape's claim, the signs of a stroke's opacity and of
//                    a ring's light), the one block that reads and writes them, joined with the record before every
//                    part; Fate, what a loop hands on, and Stepped, what a picture's functions do
//
// The laws are those of the field's loop, stepSpace: the field is a volume of the scene, seen by the camera
// through its pose, with the flight towards the camera, the pull of the
// holes within Gravity Reach with relativity's term (wellPull), the orbital force, the turn of space round a
// spinning hole (spaceTurn), the speed Inertia keeps, the clock of a far camera (ownClock), capture wherever
// a move reaches the horizon's sphere (horizonMet) and rebirth beyond it, the light a capture leaves in the
// photon ring, the stroke's width and opacity and the reveal behind a blast's matter front. A piece of the
// step is a half kick, the move and a half kick with the pull where it ended (stepSpace says why). A new
// push on the particles is a function of its part and a row of field_laws.ts, whose lines the loops join; a law that
// is no push, a few lines of stepSpace and its row, by its past alone. A second loop, stepSheet,
// moves what lives on the sheet, and a third, stepShape, what a shape holds.
// A loop keeps nothing in the shader's globals but the particle's own record: why it is made anew it writes into
// the Fate main hands it, and main hands that on to rebirth.
// A random number is drawn from the particle's own number and the step's, so the same seed and the same
// steps give the same field on the same machine.
import { ANGLE_GLSL } from './behind_glsl'
import { BIRTH_GLSL } from './step_birth'
import { BLAST_GLSL } from './step_blast'
import { CHANCE_GLSL, DRAWN_GLSL, STREAMS, streamGlslBy } from './step_chance'
import { BALL_GLSL } from './step_ball'
import { CLAIM_GLSL, SHAPE_SPOT_GLSL } from './step_claim'
import { DISC_GLSL } from './step_disc'
import { GAS_STEP_GLSL } from './step_gas'
import { LAWS_GLSL } from './step_laws'
import { LIGHT_GLSL } from './step_light'
import { LIGHT_TIME_GATED } from './light_time'
import { MATTER_NUMBERS_GLSL, STEP_NUMBERS_GLSL } from './step_numbers'
import { AGED_GLSL, PICTURE_READS_GLSL, PICTURE_RECORD_GLSL, PICTURE_SEEN_GLSL, RECORD_GLSL, SIDES_GLSL } from './step_record'
import { PAST_GLSL } from './step_past'
import { PICTURE_GLSL } from './step_picture'
import { RETARDED_STEPPED_GLSL } from './step_retarded'
import { MCVITTIE_PAST_GLSL } from './step_mcvittie'
import { SHAPE_GLSL } from './step_shape'
import { SHEET_LAID_GLSL, SHEET_STEP_GLSL, SHEET_WELLS_GLSL } from './step_sheet'
import { spaceGlsl } from './step_space'
import { LINE_SEEN_GLSL, SEEN_GLSL } from './step_seen'
import { STROKE_GLSL } from './step_stroke'
import { SYSTEM_GLSL, SYSTEM_SEEN_GLSL } from './step_system'
import { GATE_ZEROS_GLSL, STEP_ALL, gatedText } from './step_gates'

export { FIELD_PALETTE, PALETTE_SIZE_FLOATS, STREAM_KEPT_FROM, STREAM_WAITS, STREAM_WAITS_BELOW, fillPalette, fillPaletteSize } from './step_birth'
export {
  SHAPE_CENSUS_SIDE, shapeCensusFragmentShaderSource, shapeCensusVertexShaderSource, shapeRowsFragmentShaderSource,
  shapeTallyFragmentShaderSource
} from './step_claim'
export {
  GAS_FLOATS, GAS_SIDE, fillGas, gasCensusFragmentShaderSource, gasCensusVertexShaderSource, gasMeansFragmentShaderSource
} from './step_gas'
export { STEP_SLOTS, STEP_VECTOR_COUNT, fillStepNumbers, flightStepNumbers, settleStepNumbers } from './step_numbers'
export {
  COLOR_KEPT, FIELD_AGE_FLOAT, FIELD_COLOR_OFFSET, FIELD_FLOATS, FIELD_STRIDE, FIELD_TOLD_OFFSET, FIELD_VARYINGS, GROWN, PICTURE_DEPOSIT_OFFSET, PICTURE_FLOATS, PICTURE_HEAT_OFFSET, PICTURE_LEFT_AT_OFFSET,
  PICTURE_LIGHT_LEFT_OFFSET, PICTURE_SECOND_LEFT_AT_OFFSET, PICTURE_SECOND_LIGHT_OFFSET, PICTURE_SECOND_OFFSET, PICTURE_SEGMENT_OFFSET, PICTURE_STRIDE, PICTURE_STYLE_OFFSET, PICTURE_VARYINGS,
  fieldStepFragmentShaderSource
} from './step_record'
export { ringDepositFragmentShaderSource, ringDepositVertexShaderSource } from './step_ring'
export { SHAPE_FLOATS, fillShape } from './step_shape'
export { RIDE_FLOATS, fillRide } from './step_sheet'

// The step of the newborn's past (`steps`): main takes the steps a draw is told (u_steps) one after another,
// each the step a draw of its own would take, numbered from u_tick on, so a particle's record is read and
// written once for all of them, which is what a step costs the card (docs/past_cost.md, "The past in draws of
// many steps"). A program of its own (field_feedback.ts): a frame's step is one, and the loop round it cost a
// frame's step 7 to 23% more of the card's time on the integrated card, the same bytes written. The steps taken
// so far are main's count and the loop's (pastTaken): a body that ends a step in space goes on to the next inside
// the loop (step_space_past.ts), so it is declared before the loop's text
const PAST_STEPS_GLSL = `  uniform uint u_steps;   // the steps this draw takes, numbered from u_tick on; a program never told takes one
  uint pastTaken;
`
// The loop of that step: in a past run in passes, what stands through the draw takes none of its steps
// (redrawFirst in step_birth.ts), so what the record tells of a step is laid out before the loop
const PAST_LOOP_GLSL = `    told = vec3(0.0);
    rushed = 0.0;
    pastTaken = 0u;
#if STEP_STREAM
    pastTaken = redrawFirst(max(u_steps, 1u));
#endif
    for (; pastTaken < max(u_steps, 1u); pastTaken++) {
#if STEP_GROW
      // a step's own: kept from the step before, it gave a body no longer carried that step's other half (expandHalf)
      expandedFrom = 1.0e30;
#endif
`

// What both programs' texts begin with
const HEAD_GLSL = `#version 300 es
  precision highp float;
  precision highp int;

`
const TURN_GLSL = `
  const float TWO_PI = 6.2831853;

`
// The camera of a picture
const POSES_GLSL = `  uniform vec4 u_pose[3];       // the camera's pose row by row, a turn and an offset
  uniform vec4 u_poseFrom[3];   // the pose of the frame before, where a stroke starts
`

// The numbers a gate that is off writes as 0, but the camera's among them (step_numbers.ts), for the matter's program
const MATTER_ZEROS_GLSL = GATE_ZEROS_GLSL.replace(/#undef s_lensGrowth\n#define s_lensGrowth 0\.0\n/, '')

// What both programs read first
const COMMON_GLSL = `${LAWS_GLSL}
${SYSTEM_GLSL}${DRAWN_GLSL}
${CHANCE_GLSL}
`

// The matter's laws past those in the order of what each reads of those before it, the field's loop last
const matterGlsl = (steps: boolean) => `${GAS_STEP_GLSL}
#if STEP_SHAPE
${SHAPE_SPOT_GLSL}
#endif
${CLAIM_GLSL}
#if STEP_SHAPE
${SHAPE_GLSL}
#endif
${SHEET_LAID_GLSL}${SHEET_STEP_GLSL}
${BLAST_GLSL}
${BIRTH_GLSL}
${steps ? PAST_STEPS_GLSL : ''}${spaceGlsl(steps)}`

// What a picture's program reads past the matter's laws, in the order of what each reads of those before it
const SEEN_PARTS_GLSL = `${SYSTEM_SEEN_GLSL}${LIGHT_GLSL}
${MCVITTIE_PAST_GLSL}
${PAST_GLSL}
${RETARDED_STEPPED_GLSL}
${LINE_SEEN_GLSL}
${DISC_GLSL}
${BALL_GLSL}${SEEN_GLSL}
${STROKE_GLSL}`

/**
 * The step's first program: it moves the matter, takes it and bears it anew, from a particle's record to its next
 * (RECORD_GLSL of step_record.ts), and knows no camera: its text has no name for a pose, for a number of the picture
 * (MATTER_NUMBERS_GLSL) or for a ray. A frame's own step, or with `steps` the step of the newborn's past
 * (PAST_STEPS_GLSL), the frame's own text round a loop; with the laws `gates` turns on (step_gates.ts)
 */
export const matterStepSource = (steps = false, gates = STEP_ALL) => gatedText(`${HEAD_GLSL}${RECORD_GLSL}
${MATTER_NUMBERS_GLSL}
${MATTER_ZEROS_GLSL}${SHEET_WELLS_GLSL}
${ANGLE_GLSL}${TURN_GLSL}${AGED_GLSL}${COMMON_GLSL}${matterGlsl(steps)}
  void main () {
    place = a_place;
    drift = a_drift;
    look = a_look.xyz;
    age = a_look.w;
${steps ? PAST_LOOP_GLSL : ''}    told = vec3(0.0);
    rushed = 0.0;
    age = aged(age);
    uint tick = ${steps ? 'u_tick + pastTaken' : 'u_tick'};
    seed = ${streamGlslBy(STREAMS.chance, 'uint(gl_VertexID)', 'tick')};
    chance();

    bool held = s_hasHole > 0.5;
    // Particles on Sheet: this share of the field lives on the sheet, chosen by each particle's own number,
    // and passes between the sheet and the flight as it changes, made anew where it now belongs
#if STEP_SHEET
    bool onSheet = u_ride_share > 0.0 && ownSheet() < u_ride_share;
#else
    bool onSheet = false;
#endif
    // A shape holds a share of the rest, the particles it claims (shapeTakes in step_claim.ts)
    float mine;
    bool shaped = shapeTakes(onSheet, mine);
    if (!onSheet && !shaped && s_burst > 0.0 && held && drawn(${streamGlslBy(STREAMS.burst, 'uint(gl_VertexID)', 'uint(s_burstSeed)')}) < s_burst) {
      // A share of the field is torn from a star this step, and draws nothing until the next
      burstBirth();
      age = MADE;
    } else {
      // Matter passes between the flight and orbit as Orbit Birth changes, made anew where it now belongs (with
      // no pull to orbit in, all of it flies); what a star left stays until a horizon takes it
      bool inOrbit = held && s_fieldOrbit > 0.0 && s_gravityStrength > 0.0 && ownOrbit() < s_fieldOrbit;
      bool sheetPlace = isSheet(place);
      // Matter in orbit is a gas while Collisions or Pressure is above 0: what was born in orbit or torn from
      // a star meets the matter round it once a frame, before its loop moves it
      Gas gas = noGas();
      if (gas_on > 0.0 && held && !onSheet && !shaped && isGas(place)) gas = gasMeet();
      // What became of the particle, which its loop writes. The loop is handed it to fill: one that returned it took
      // the driver twice as long to compile (docs/step_cost.md)
      Fate did = Fate(FLIES, vec3(0.0), 0.0);
      // A change of the flight since the particle's last step pushes what keeps its speed: matter on the sheet,
      // and in space the field at Inertia above 0 and all it holds in orbit (flightPush). From the flight its
      // record last flew at: what was made anew since that step, at a flight of its own (s_newbornFlight).
      // Whether the flight changed is asked of the step's numbers first, the same for every particle, so a step
      // with no change takes one branch: asked of each particle's own flight, it took the step 3 to 4% longer
      // (docs/step_cost.md). Worked out here for both loops, so flightKick is written out once
      bool toSheet = onSheet && sheetPlace;
      bool toSpace = !onSheet && !sheetPlace && !shaped && !(isFlight(place) ? inOrbit : (isOrbit(place) && !inOrbit));
      if (s_flightBefore != s_speed || s_newbornFlight != s_speed) {
        float flown = float(gl_VertexID) < s_newbornFrom ? s_flightBefore : s_newbornFlight;
        if (flown != s_speed && (toSheet || (toSpace && (s_inertial > 0.5 || !isFlight(place))))) flightPush(toSheet, flown);
      }
      // In a past, matter of the flight in a slot of the sheet stands until its step of birth (orbitWaits)
      if (onSheet != sheetPlace) {
        if (!(onSheet && isFlight(place) && orbitWaits(tick))) did.reborn = LEFT;
      }
#if STEP_SHEET
      else if (onSheet) stepSheet(did);
#endif
#if STEP_SHAPE
      else if (shaped) stepShape(mine);
#endif
      // In a past, matter of the flight in a slot of orbit stands until its step of birth (orbitWaits)
      else if (isFlight(place) && inOrbit && orbitWaits(tick)) {}
      else if (isFlight(place) ? inOrbit : (isOrbit(place) && !inOrbit)) did.reborn = LEFT;
      // In a past run in passes the flight's matter (what is left above 0 here) waits its turn, goes its cycle
      // or stands kept (redrawStands, redrawStand), and one whose cycle ends waits for the next pass (redrawWaits,
      // in rebirth): nothing of a pass is live through stepSpace, so a frame's step, which runs none, pays for none
#if STEP_STREAM
      else if (u_redrawSpan > 0u && isFlight(place) && redrawStands(tick)) redrawStand(tick, did);
#endif
      else stepSpace(gas, did);
      // Each loop is called in this one place: a card's compiler writes a function out again wherever it is
      // called, and the page waits for it
      if (did.reborn != FLIES) {
        age = did.reborn == LEFT ? MADE : (did.reborn == TAKEN_BY_MAIN ? MADE_BY_MAIN : MADE_BY_SECOND);
        rebirth(onSheet, did);
      }
    }
${steps ? '    }\n' : ''}
    v_place = place;
    v_drift = drift;
    v_look = vec4(look, age);
    v_told = vec4(told, rushed);
    gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
  }
`, gates)

/**
 * The step's second program: one camera's picture of what the first did (step_picture.ts), from the matter's records
 * before the step and after it to that picture's own (PICTURE_RECORD_GLSL of step_record.ts). "ride" is RIDE_GLSL of
 * sheet_glsl.ts, the sheet for what the card places, and "behind" BEHIND_GLSL of behind_glsl.ts, the share of a stroke
 * behind the holes that is seen through the lens, after which the light time's text (light_time.ts) reads its angleOf
 */
export const pictureStepSource = (ride: string, behind: string, gates = STEP_ALL) => gatedText(`${HEAD_GLSL}${PICTURE_RECORD_GLSL}
${STEP_NUMBERS_GLSL}
${GATE_ZEROS_GLSL}${POSES_GLSL}${ride}${behind}${LIGHT_TIME_GATED}${TURN_GLSL}${COMMON_GLSL}${SEEN_PARTS_GLSL}
${SHEET_LAID_GLSL}${BLAST_GLSL}
${PICTURE_GLSL}
  void main () {
    place = a_place;
    drift = a_drift;
    look = a_look.xyz;
    lightLeft = uint(gl_VertexID) < u_afresh ? a_lightLeft : vec4(0.0);
    leftAt = inView(place.xyz);
    secondLeftAt = leftAt;
    // The camera the field's images are seen by (behind_glsl.ts): the one that moves with the growth round a lone
    // still hole in a growing space (F41), else the static one
    imageMass = s_lensMass;
    imageGrowth = s_lensGrowth;
#if STEP_PAIR
    imagePaired = s_holeSeen > 0.0 && b_row(1, 0).z > 0.0 ? 1.0 : 0.0;
#endif
    segment = vec4(0.0);
    style = vec4(0.0);
    deposit = vec3(0.0);
    secondStroke = vec4(0.0);
    secondLight = vec3(0.0);
    heat = 0.0;
    // What the step made anew draws nothing until the next, and leaves no time its light left it to seed that one's
    if (a_look.w <= MADE) {
      lightLeft = vec4(0.0);
      if (a_look.w < MADE) deposit = takenLight(a_look.w == MADE_BY_SECOND);
    }
#if STEP_STREAM
    // In a past run in passes the flight's matter that stood through the step (its marks: streamGoes) is not seen
    else if (isFlight(place) && !(streamGoes(place) && streamGoes(a_was))) {}
#endif
    else {
      Stepped did = stood();
#if STEP_SHEET
      if (isSheet(place)) seenOnSheet(did);
      else
#endif
      seenParticle(did);
      if (did.drawn) stroke(did);
      // A body still young is solved unseeded by the next step too: its primary's b stays 0 (seenStroke)
      if (did.lineAge >= 0.0) lightLeft.y = 0.0;
    }

    v_segment = segment;
    v_style = style;
    v_secondStroke = secondStroke;
    v_secondLight = secondLight;
    v_heat = heat;
    v_deposit = deposit;
    v_leftAt = leftAt;
    v_secondLeftAt = secondLeftAt;
    v_lightLeft = lightLeft;
    gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
  }
`, gates)

/**
 * The laws of both programs in one text, each part once, which the laws and the mirrors cut a function out of by its
 * name (scripts/mirrors/cut.mjs), the last of a name where two have it (holePull: the sheet's). No driver is handed it
 */
export const fieldStepVertexShaderSource = (ride: string, behind: string) => gatedText(`${HEAD_GLSL}${RECORD_GLSL}
${SIDES_GLSL}${PICTURE_READS_GLSL}${PICTURE_SEEN_GLSL}${STEP_NUMBERS_GLSL}
${GATE_ZEROS_GLSL}${POSES_GLSL}${ride}${behind}${LIGHT_TIME_GATED}${TURN_GLSL}${AGED_GLSL}${COMMON_GLSL}${SEEN_PARTS_GLSL}
${PICTURE_GLSL}
${matterGlsl(false)}`, STEP_ALL)
