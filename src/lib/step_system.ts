// The bodies of a star system in the field's step (Star System; system_motion.ts says how they move, docs/scene/
// star_system.md the whole): what they pull the field's matter with, what their surfaces take, and how fast the holes
// they pull go. Every line of it stands behind the gate STEP_SYSTEM: a scene with no list has none of it in its text.
//
// The frame. Bodies of any weight send the holes round, so under the gate the loop in space runs beside the holes' centre:
// a place is counted from where the centre stands as the frame ends, and the speed a record keeps is the matter's own
// beside it: boosted by V, the centre's velocity. There the holes' laws hold as round holes at rest (Kerr's constants, the
// pair's metric about its own centre), matter in orbit goes with its hole, and no error of a conversion adds up from frame
// to frame. What the scene knows of matter is turned at its edges alone: the flight's matter is born at the flight so
// boosted (rebirth), its light is carried back into the scene (systemSeen), its world line is the scene's (lineOf), and a
// change of V no pull gave is taken from it whole (systemJump).
//
// The push is each body's pull less the fall of the centre it pulls (drawAt and pullIn of system_motion.ts, its twins: the
// mirror row systemPush and the law "The field's step moves matter among the bodies as the module does" of
// scripts/laws/system.mjs).
//
// What the frame leaves of relativity, a simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md,
// "Working here": a decision is taken as recommended), 26.12.2026: the places and the time of the two frames are Newton's
// (y = x - X, one clock), the speeds alone Einstein's. What it leaves out: V v / c^2 of the speed v of what moves in the
// scene, and V^2 / 2 c^2 of a length along V. Where it stops holding: a companion as heavy as the hole within some 50 r_s
// (V past 0.07 c), where matter at 0.3 c is drawn some 2% of its speed off. What nature's law would cost: each particle
// stepped to a moment of its own by V x / c^2, which the stroke, the images' delays and the holes' places would read.
//
// What a newborn's past leaves of the bodies, a simplification, taken on the operator's standing word of 09.12.2026
// (CLAUDE.md, "Working here": a decision is taken as recommended), 26.12.2026: they stand still through it where the frame
// begins, as a pair does (settleStepNumbers), and so does the centre. What it leaves out: the gaps and the streams a
// body's rounds have cut into matter in orbit by the first frame. Where it stops holding: a body that goes round inside
// the matter, over a past as long as its orbit. What nature's law would cost: the system followed back over the past on
// the main thread, some 20 ms a thousand frames of five bodies, and its track, a texture read at every piece.
import { SYSTEM_MOST } from './star_system'
import { CENTRE, FALL, HEAD, LEAST_PACE, MORE, MOVE, NEAR, PLACE, ROWS, SPEED } from './step_system_rows'

// How far off, in pixels, the bodies' push held over the light's delay may leave an image: half of what the world line's
// third order may (step_seen.ts)
const PAST_HELD = 0.25

export const SYSTEM_GLSL = `#if STEP_SYSTEM
  // ---- The bodies of a star system (step_system.ts) ----
${HEAD.glsl}  uniform vec4 u_systemBodies[${ROWS * SYSTEM_MOST}];
  #define systemRow(j, r) u_systemBodies[(j) * ${ROWS} + (r)]
  #define systemCentre vec3(system_centreX, system_centreY, system_centreZ)
  #define systemMoved vec3(system_movedX, system_movedY, system_movedZ)
  #define systemGoes vec3(system_goesX, system_goesY, system_goesZ)
  #define systemTurns vec3(system_turnsX, system_turnsY, system_turnsZ)
  #define systemJump vec3(system_jumpX, system_jumpY, system_jumpZ)
  #define systemLeapt vec3(system_leaptX, system_leaptY, system_leaptZ)

  // The centre's mean velocity over the frame, and its velocity as the frame began
  vec3 systemWent () {
    return s_frameScale > 0.0 ? systemMoved / s_frameScale : systemGoes;
  }
  vec3 systemBegan () {
    return 2.0 * systemWent() - systemGoes;
  }

  // A body's velocity over the frame beside the centre, "moves" how far it goes over it
  vec3 systemMoves (vec3 moves) {
    return s_frameScale > 0.0 ? moves / s_frameScale : vec3(0.0);
  }

  // The pull of a body of Schwarzschild radius "size" on one "from" it moving at "w" in its own frame, its own well in it
  // (pullInWell of system_motion.ts, its twin)
  vec3 systemWell (vec3 from, vec3 w, float size, float gravity, float light) {
    float inAway = inversesqrt(max(dot(from, from), 1.0e-12));
    float root = sqrt(max(1.0 - size * inAway, ${LEAST_PACE}));
    float well = 1.0 + s_gravityFarClock * (root - 1.0);
    float shadow = SHADOW_RADII * size;
    vec3 across = cross(from, w) * (inAway / light);
    float newton = gravity * light * light / (2.0 * SHADOW_RADII * shadow) * pullFall(shadow * shadow * inAway * inAway);
    return w * (dot(from, w) * s_gravityFarClock * 0.5 * size * inAway * inAway * inAway / (root * well)) -
      from * (inAway * newton * (well * well + 3.0 * max(s_gravityRelativity, 0.0) * dot(across, across)));
  }

  // The pull of a body of Schwarzschild radius "size" on matter "apart" from it that moves at "speed" beside the centre, by
  // the matter's own clock, less the share "beside" of what it pulls one with at the centre that moves alike (pullIn of
  // system_motion.ts, its twin): worked out in the body's own frame, "goes" its velocity there, "first" and "second" each
  // hole's unit way and the stretch of lengths there, "centre" the unit way to the centre and the pull there at rest,
  // "more" that pull's parts of the speed across and along
  vec3 systemDraw (vec3 apart, vec3 speed, float beside, float size, vec3 goes, vec4 first, vec4 second, vec4 centre, vec2 more, float gravity, float light) {
    float far = s_gravityFarClock / (light * light);
    vec3 x = apart + first.xyz * (first.w * dot(first.xyz, apart));
    x += second.xyz * (second.w * dot(second.xyz, x));
    vec3 w = speed + first.xyz * (first.w * dot(first.xyz, speed));
    w += second.xyz * (second.w * dot(second.xyz, w));
    float gamma = sqrt(1.0 + far * dot(goes, goes));
    float fold = far / (gamma + 1.0);
    float across = dot(goes, w);
    float time = sqrt(1.0 + far * dot(w, w));
    x += goes * (fold * dot(goes, x));
    vec3 own = w + goes * (fold * across - time);
    float along = dot(centre.xyz, own);
    vec3 side = cross(centre.xyz, own);
    vec3 pulled = systemWell(x, own, size, gravity, light) + beside * (centre.xyz * (centre.w + more.x * dot(side, side)) - own * (more.y * along));
    pulled += goes * (fold * dot(goes, pulled) + far * dot(pulled, own) / (gamma * time - far * across));
    pulled -= second.xyz * (second.w / (1.0 + second.w) * dot(second.xyz, pulled));
    return pulled - first.xyz * (first.w / (1.0 + first.w) * dot(first.xyz, pulled));
  }

  // What all of them add to the motion of matter at "at" moving at "kept" beside the centre, by its own clock, where the
  // share "gone" of the frame has them (drawAt of system_motion.ts, its twin). What stands farther out than a body, or past
  // its reach, rests in the scene and is carried back by the centre's own fall for it (farShare). How near they stand bounds
  // the piece it takes next, as the holes do ("nearest", "room", "toward", "wide" of stepSpace): a body turns what passes it at v
  // by r_s c^2 / (v^2 r) of a radian, and a piece errs by its share of the distance squared of that turn, so one that turns it
  // little stands as far as the turn's root says. "changes" gains how fast their pull changes along its way at the most, and
  // "took" says its move from "from", which began at the share "goneFrom", came to the surface of one. "freely": no reach cuts
  // it (matter in orbit)
  vec3 systemPush (vec3 from, vec3 at, vec3 kept, float goneFrom, float gone, bool freely, float light, inout float nearest, inout float room,
    inout float wide, inout vec3 toward, inout float changes, out bool took) {
    vec3 off = at - systemCentre;
    vec3 offFrom = from - systemCentre;
    float offSq = max(dot(off, off), 1.0e-12);
    float back = 1.0 + s_gravityFarClock * dot(kept, kept) / (light * light);
    vec3 push = vec3(0.0);
    took = false;
    for (int j = 0; j < int(system_count); j++) {
      vec4 began = systemRow(j, ${PLACE});
      vec4 moves = systemRow(j, ${MOVE});
      vec3 apart = off - began.xyz - moves.xyz * gone;
      took = took || horizonMet(offFrom - began.xyz - moves.xyz * goneFrom, apart, vec3(0.0), moves.w) >= 0.0;
      if (began.w <= 0.0) continue;
      float away = max(length(apart), 0.000001);
      vec3 passing = kept - systemMoves(moves.xyz);
      float clear = away * max(1.0, sqrt(away * dot(passing, passing) / began.w) / light);
      nearest = min(nearest, clear);
      wide = min(wide, clear);
      if (clear < room) { room = clear; toward = apart / away; }
      vec4 goes = systemRow(j, ${SPEED});
      vec4 fall = systemRow(j, ${FALL});
      vec4 more = systemRow(j, ${MORE});
      bool within = freely || away < more.y;
      float rests = within ? offSq / (offSq + goes.w) : 1.0;
      push -= fall.xyz * (rests * back);
      if (!within) continue;
      vec3 draws = systemDraw(apart, kept, 1.0 - rests, began.w, goes.xyz, systemRow(j, ${NEAR}), systemRow(j, ${NEAR + 1}), systemRow(j, ${CENTRE}),
        vec2(fall.w, more.x), system_gravity, light);
      push += draws;
      changes += length(draws) / away * length(passing);
    }
    return push;
  }

  // A motion counted beside the centre (u in light's speed, as the observer at rest there has it) as the scene has it: a boost
  // by "goes", the centre's velocity in light's (labSpeedOf's, one frame carried by another; systemSeen of system_motion.ts, its twin)
  vec3 systemSeen (vec3 motion, vec3 goes) {
    float gamma = inversesqrt(max(1.0 - dot(goes, goes), 0.000001));
    return motion + goes * (gamma * gamma / (gamma + 1.0) * dot(goes, motion) + gamma * sqrt(1.0 + dot(motion, motion)));
  }

#endif
`

// What a picture reads of them (step_picture.ts): their pull on the line its images are drawn along, the wells its light
// climbs out of, and their push along the stepped past
export const SYSTEM_SEEN_GLSL = `#if STEP_SYSTEM
  // Their pull on a body at "at" moving at "speed" where the frame ends, in the far camera's time, into the world line of
  // its images (holePull of step_retarded.ts for each): the scene's own, with nothing taken for the centre's fall, since
  // the line is counted in the scene
  vec3 systemHolds (vec3 at, vec3 speed, float light) {
    vec3 pull = vec3(0.0);
    for (int j = 0; j < int(system_count); j++) {
      vec4 began = systemRow(j, ${PLACE});
      if (began.w <= 0.0) continue;
      vec3 moves = systemRow(j, ${MOVE}).xyz;
      vec3 apart = at - systemCentre - began.xyz - moves;
      if (isFlight(place) && dot(apart, apart) >= systemRow(j, ${MORE}).y * systemRow(j, ${MORE}).y) continue;
      vec3 beside = speed - systemMoves(moves);
      float away = max(length(apart), 0.000001);
      vec3 along = apart / away;
      float q = min(system_gravity * began.w / away, 0.99);
      float radial = dot(beside, along) / light;
      vec3 side = beside / light - along * radial;
      pull += (light * light * q / away) * (along * (-0.5 * (1.0 - q) + 1.5 * radial * radial / (1.0 - q) - dot(side, side)) + side * (radial / (1.0 - q)));
    }
    return pull;
  }

  // How much of a clock's pace, squared, the wells of all of them leave at "at" where the frame ends, which light climbs
  // out of beside the holes' (systemWells of system_motion.ts, its twin)
  float systemWells (vec3 at) {
    float climb = 1.0;
    for (int j = 0; j < int(system_count); j++) {
      vec4 began = systemRow(j, ${PLACE});
      vec4 moves = systemRow(j, ${MOVE});
      climb *= max(1.0 - began.w / max(length(at - systemCentre - began.xyz - moves.xyz), max(moves.w, 0.000001)), LEAST_CLIMB);
    }
    return climb;
  }

  // A vector of the scene in the camera's frame and back, and a place of the camera's measure in the scene
  vec3 systemTurned (vec3 way) {
    return vec3(dot(u_pose[0].xyz, way), dot(u_pose[1].xyz, way), dot(u_pose[2].xyz, way));
  }
  vec3 systemUnturned (vec3 way) {
    return u_pose[0].xyz * way.x + u_pose[1].xyz * way.y + u_pose[2].xyz * way.z;
  }
  vec3 systemPlace (vec3 at) {
    return systemUnturned(at * (s_holeDepth / s_focal) - vec3(u_pose[0].w, u_pose[1].w, u_pose[2].w)) + vec3(0.0, 0.0, s_holeDepth);
  }

  // Where the centre stood "back" frames before the frame's end from where it stands there, the camera's measure: the stepped
  // past of a body's images (step_past.ts) is counted beside the centre, and its light left it in the scene
  vec3 systemWay (float back) {
    return systemTurned(back * (0.5 * back * systemTurns - systemGoes)) * (s_focal / s_holeDepth);
  }

  // What the stepped past of a body's images (step_past.ts) has of them where its cursor stands, in the camera's measure: their
  // push, how near the nearest is and which way ("nearest", "room" and "wide", then "toward" of systemPush), and whether they
  // are read again where each piece closes, which the next one opens at. Read at both ends of every piece, whatever they
  // did there, they took the card as long as the rest of the step
  vec3 pastHeld = vec3(0.0);
  vec3 pastNear = vec3(1.0e18);
  vec3 pastToward = vec3(0.0);
  bool pastAmong = false;

  // Reads them at "at" for a past that keeps "w", "back" frames before the frame's end, each body where its way through the
  // frame, run on, has it, and gives how fast their push changes along its way
  float systemReads (vec3 at, vec3 w, float back) {
    float unit = s_holeDepth / s_focal;
    float gone = s_frameScale > 0.0 ? 1.0 - back / s_frameScale : 1.0;
    vec3 there = systemPlace(at);
    float nearest = 1.0e18, room = 1.0e18, wide = 1.0e18, changes = 0.0;
    vec3 toward = vec3(0.0);
    bool took;
    vec3 push = systemPush(there, there, systemUnturned(w) * unit, gone, gone, !isFlight(place), s_light * unit, nearest, room, wide, toward, changes, took);
    pastHeld = systemTurned(push) / unit;
    pastNear = vec3(nearest, room, wide) / unit;
    pastToward = systemTurned(toward);
    return changes / unit;
  }

  // Opens the past at "at": held over the delay "back", their push puts the image off by what it changes along the way there,
  // its rate times back^3 / 6, "seenBy" pixels a unit of that measure at the body's depth
  void systemOpens (vec3 at, vec3 w, float back, float seenBy) {
    pastAmong = systemReads(at, w, 0.0) * back * back * back * seenBy > 6.0 * ${PAST_HELD.toFixed(2)};
  }
#endif
`

// Where stepSpace enters the frame, before its loop: the place counted beside the centre, from which nothing moves by the
// centre's own way, and the change of the centre's velocity no pull gave taken from the speed kept. The flight's matter
// made through its past this frame was made beside a centre at rest, and takes its velocity whole; matter in orbit goes
// with its hole where the list was laid anew
export const SPACE_SYSTEM_GLSL = `#if STEP_SYSTEM
    // Beside the holes' centre (step_system.ts, "The frame")
    float systemGone = 0.0;
    was += systemMoved + (orbiting ? systemLeapt : vec3(0.0));
    at = was;
    flow -= systemWent();
    if (!orbiting || system_jumpHeld > 0.5) {
      float light = lightIn(worldPerPixel);
      vec3 jump = !orbiting && float(gl_VertexID) >= s_newbornFrom ? systemBegan() : systemJump;
      if (light > 0.0 && jump != vec3(0.0)) drift.xyz = systemSeen(drift.xyz / light, -jump / light) * light;
    }
#endif
`

// After its loop: what came to a body's surface is the body's, and made anew
export const SPACE_SYSTEM_END_GLSL = `#if STEP_SYSTEM
    if (taken == 3) {
      did.reborn = LEFT;
      return;
    }
#endif
`

// Its world line is the scene's, which the centre goes through (seenParticle, step_picture.ts): counted beside the centre
// as the step moved it, from "was" carried with the centre, then given the centre's own way, and its stroke starts where
// it stood in the scene
export const SPACE_SYSTEM_FROM_GLSL = `#if STEP_SYSTEM
      was += systemMoved + (orbiting ? systemLeapt : vec3(0.0));
#endif
`
export const SPACE_SYSTEM_LINE_GLSL = `#if STEP_SYSTEM
      did.lineSpeed += systemWent();
      was -= systemMoved;
#endif
`

// The climb of its light out of the bodies' wells, each image's from where it left (SPACE_LIGHT_GLSL's own, after the holes')
export const SPACE_SYSTEM_CLIMB_GLSL = `#if STEP_SYSTEM
    if (s_gravityRedshift > 0.0) {
      float primaryClimb = 0.0;
      int climbs = pastClimbs && did.secondSolved ? 2 : 1;
      for (int image = 0; image < climbs; image++) {
        float climbed = 0.0;
        float kept = climbedBy(systemWells(pastClimbs ? systemPlace(image == 0 ? did.pastPlace : did.secondPlace) : at), climbed);
        if (image == 0) {
          shown *= kept;
          did.shift += climbed;
          primaryClimb = climbed;
        } else did.secondClimb += climbed - primaryClimb;
      }
    }
#endif
`
