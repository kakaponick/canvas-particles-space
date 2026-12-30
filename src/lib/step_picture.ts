// What one camera sees of the matter a step moved: the step's second program (pictureStepSource of field_step.ts), which
// reads a particle's record before the step and after it and writes that camera's picture of it (PICTURE_RECORD_GLSL of
// step_record.ts). It moves nothing: what the step did beside the two records, it told (told, rushed, the age's marks).
// - seenParticle: a particle in space or in a shape. The line its images are drawn along (lineOf) from its two places and
//   the holes as the frame's end has them, worked out here from the numbers the step had: kept in the record instead,
//   its pull and the pull's rate were nine floats more a particle and saved nothing (docs/step_cost.md, "What sets it");
//   then its stroke (seenStroke) and its light (step_space_light.ts)
// - seenOnSheet: one that lives on the sheet
// - takenLight: the light a horizon's take leaves in that hole's ring
// main hands what they fill (Stepped) to stroke (step_stroke.ts)
import { SPACE_LIGHT_GLSL, SPACE_RING_GLSL } from './step_space_light'
import { SPACE_SYSTEM_FROM_GLSL, SPACE_SYSTEM_LINE_GLSL } from './step_system'

export const PICTURE_GLSL = `  // Where a way of the scene points on the picture, right and down
  vec2 seenAcross (vec3 way) {
    return vec2(dot(u_pose[0].xyz, way), dot(u_pose[1].xyz, way));
  }

  // What a horizon took leaves light in its ring, where the particle met it as the camera sees it round the hole ("told":
  // from the hole's middle; on the sheet its place in the equator)
  vec3 takenLight (bool second) {
    if (s_ringFed <= 0.5 || (second && b_fed(1) <= 0.5)) return vec3(0.0);
    return ringLight(isSheet(place) ? u_sheetU_to.xy * a_told.x + u_sheetV_to.xy * a_told.y : seenAcross(a_told.xyz), s_ringFeedCapture, second);
  }

#if STEP_SHEET
  // Where the sheet draws a body at "at" (the hole's radii, in the equator): the place of the plane, CSS pixels seen
  // straight on at the hole's distance, where light whose nearest approach is that distance is seen
  vec2 sheetSpot (vec2 at, float width) {
    float r = length(at);
    if (r <= 0.000001) return vec2(0.0);
    float own = max(r / width, PHOTON_SPHERE / SHADOW_RADII);
    float seen = u_sheetShape_spin > 0.0 ? kerrSheetSeen(r / width * SHADOW_RADII, u_sheetShape_spin) : own / sqrt(max(1.0 - 1.0 / (SHADOW_RADII * own), 0.000001));
    return at * (seen * width * s_holeRadius / r);
  }

  // What lives on the sheet, as the step left it there (stepSheet)
  void seenOnSheet (inout Stepped did) {
    vec2 well = sheetWell();
    bool hasHole = s_hasHole > 0.5;
    vec2 was = a_was.xy;
    vec2 at = place.xy;
    vec2 speed = drift.xy;
    float r = length(at);
    float toRadii = 1.0 / max(s_holeRadius, 0.000001);
    vec2 second = u_sheetWell2_at * toRadii;
    float secondRadius = hasHole && b_size(1) > 0.0 && u_sheetWell2_depth > 0.0 ? b_size(1) / max(s_holeRadius, 0.000001) : 0.0;
    float spin = sheetSpin(bodySpin(0));
    float secondSpin = secondRadius > 0.0 ? sheetSpin(bodySpin(1)) : 0.0;
    vec2 hole = vec2(s_holeX, s_holeY);
    vec2 from = sheetSpot(was, well.x);
    vec2 to = sheetSpot(at, well.x);
    // Drawn whether it moved or stood: one that stood draws its disc
    did.drawn = true;
    did.sheetLaid = true;
    // Seen straight on at the hole's distance, which stroke() lays on the surface
    did.start = hole + from;
    did.end = hole + to;
    did.rideFrom = vec3(from, 0.0);
    did.rideTo = vec3(to, 0.0);
    // Light from near the hole climbs out of its well, by the particle's own distance: round a hole that spins as a clock
    // that does not turn against space keeps time in its equator (kerrLapse); round two out of the pair's metric (pairLapse)
    float light = 1.0;
    if (hasHole && s_gravityRedshift > 0.0) {
      float climb = spin != 0.0 ? kerrLapse(r * SHADOW_RADII / s_holeMass, 0.0, abs(spin)) : wellOf(r, s_holeMass, s_holeLift);
      float apart = length(at - second);
      if (secondRadius > 0.0) climb = pairLapse(climb * (secondSpin != 0.0 ? kerrLapse(apart * SHADOW_RADII / secondRadius, 0.0, abs(secondSpin)) : wellOf(apart, secondRadius, 0.0)), 0.0,
          vec3(at, 0.0), vec3(at - second, 0.0), vec3(second / max(length(second), 0.000001), 0.0), length(second), vec2(s_holeMass, secondRadius) / SHADOW_RADII);
      light = climbedBy(climb, did.shift);
    }
    // What lives on the sheet is a disc's gas: a disc's heat at its distance from the nearer hole, its inner edge that
    // hole's ISCO
    if (hasHole && s_fieldOrbitHeat > 0.0) {
      bool bySecond = secondRadius > 0.0 && length(at - second) < r;
      light *= heated(discHeat(bySecond ? length(at - second) : r, bySecond ? secondRadius : s_holeMass, b_sheetLastOrbit(bySecond ? 1 : 0), b_sheetHeatPeak(bySecond ? 1 : 0)), did.heat);
      did.hot = true;
    }
    // and is shifted by its own motion, seen from the sheet's camera: the speed it keeps, as the observer at rest
    // beside it counts it by each hole that does not spin (heldStill) and the one who turns with space by each that
    // does (kerrSeen), whose own turn shifts the light by the way it leaves (framed): the turn of space that carried it
    // is that observer's, and no motion of its own
    if (s_particleDoppler > 0.0 && hasHole) {
      vec3 motion = vec3(speed / lightIn(toRadii), 0.0);
      vec3 frame = vec3(0.0);
      if (spin == 0.0) motion = heldStill(motion, vec3(at, 0.0), wellOf(r, s_holeMass, s_holeLift), vec3(0.0));
      else motion = kerrSeen(motion, vec3(at, 0.0), s_holeMass / SHADOW_RADII, vec3(0.0, 0.0, sign(spin)), abs(spin), vec3(0.0), frame);
      if (secondRadius > 0.0 && secondSpin == 0.0) motion = heldStill(motion, vec3(at - second, 0.0), wellOf(length(at - second), secondRadius, 0.0), vec3(0.0));
      else if (secondRadius > 0.0) motion = kerrSeen(motion, vec3(at - second, 0.0), secondRadius / SHADOW_RADII, vec3(0.0, 0.0, sign(secondSpin)), abs(secondSpin), vec3(0.0), frame);
      vec3 toEye = -normalize(u_sheetU_to * to.x + u_sheetV_to * to.y + u_sheetO_at);
      float shift = s_particleDoppler * (motionShift(u_sheetU_to * motion.x + u_sheetV_to * motion.y, toEye) + framed(u_sheetU_to * frame.x + u_sheetV_to * frame.y, toEye));
      light *= shiftLight(shift, s_particleBeam);
      did.shift += shift;
    }
    did.shown = light;
    did.fromBlast = length(hole + to - vec2(s_revealX, s_revealY));
  }
#endif

  // What flies, goes round or is held by a shape, from where it stood before the step to where the step left it. The names
  // are the loop's that moved it (stepSpace), read again from the numbers it had: the holes where the frame ends
  void seenParticle (inout Stepped did) {
    float pivot = s_holeDepth;
    float worldPerPixel = pivot / s_focal;
    vec3 was = a_was.xyz;
    vec3 at = place.xyz;
#if STEP_SHAPE
    bool shaped = isClaimed(look);
#else
    const bool shaped = false;
#endif
    bool orbiting = !isFlight(place);
    bool inertial = s_inertial > 0.5 || orbiting;
    bool hasHole = s_hasHole > 0.5;
#if STEP_PAIR
    bool hasSecond = hasHole && b_size(1) > 0.0;
    // (a count the compiler is not told, so it writes a hole's laws out once: stepSpace)
    int holes = hasSecond ? 2 : 1;
#else
    const bool hasSecond = false;
    const int holes = 1;
#endif
    vec3 hole = bodyAt(0);
    vec3 second = bodyAt(1);
    float heavy = bodyShadow(0, worldPerPixel);
    float secondRadius = bodyShadow(1, worldPerPixel);
    float light = lightIn(worldPerPixel);
    // The speed it keeps: at Inertia 0 the flight's own, beside a star system's centre
    vec3 flow = vec3(0.0, 0.0, -s_speed * flightShare(place));
#if STEP_SYSTEM
    flow -= systemWent();
#endif
    vec3 kept = inertial ? drift.xyz : flow;
    vec3 spinFirst = bodySpin(0);
    vec3 spinSecond = bodySpin(1);
    vec3 centres[2] = vec3[2](hole, second);
#if STEP_PAIR
    Pair pair = pairAt(pairTurn(hole, second, bodyVel(0), bodyVel(1), spinFirst, spinSecond, vec2(heavy, secondRadius), s_frameScale), 0.0);
    if (hasSecond) centres = vec3[2](pair.first, pair.second);
#endif
    float shadows[2] = float[2](heavy, secondRadius);
    float reach = orbiting ? 1.0e18 : s_gravityReach * worldPerPixel;
    float reaches[2] = float[2](reach, orbiting ? 1.0e18 : reach * b_size(1) / max(s_holeRadius, 0.000001));
    float lifts[2] = float[2](hasSecond ? s_pairMainLift : s_holeLift, hasSecond ? s_pairSecondLift : 0.0);
    bool turns = s_gravityStrength > 0.0 && light > 0.0;
    float spins[2] = float[2](turns ? length(spinFirst) : 0.0, turns && hasSecond ? length(spinSecond) : 0.0);
    vec3 axes[2] = vec3[2](spins[0] > 0.0 ? spinFirst / spins[0] : vec3(0.0), spins[1] > 0.0 ? spinSecond / spins[1] : vec3(0.0));
    // Whether a lone hole's static frame in a growing space held its speed through the frame, on alpha's sign (alphaOf):
    // the growth's push there, below 0 where space carries it (step_space_carry.ts); round a spinning hole Kerr and de
    // Sitter's
    bool still = inertial && drift.w < 0.0;
    float pushed = hasHole && s_holeLift > 0.0 ? (still ? s_expansion * s_expansion : -1.0) : 0.0;
    grownFrame = 0.0;
    if (s_spinGrowth > 0.0 && hasHole && still) {
      grownFrame = s_spinGrowth;
      grownCapture = s_spinCapture;
      grownTop = s_spinTop;
    }
    // Round a pair that moves or spins its 4-velocity (c T, u) in the coordinates, as the step told it
#if STEP_PAIR
    bool lit = a_told.w < 0.0;
#else
    const bool lit = false;
#endif
    vec3 litSpeed = a_told.xyz;
    float litTime = -a_told.w;

    if (!shaped) {
${SPACE_RING_GLSL}${SPACE_SYSTEM_FROM_GLSL}      // The world line it came along, whose places its images are drawn at where their light left them (lineOf), and its age
      // while it may be young (born in place, in orbit or torn from a star: seenStroke)
      // (at Inertia 0 the pull is a speed and bends no line: its past is stepped, pastDrifts of step_past.ts)
      lineOf(was, at, s_frameScale, kept, centres[0], centres[1], vec2(hasHole ? shadows[0] : 0.0, hasSecond ? shadows[1] : 0.0) *
        (inertial ? s_gravityStrength / SHADOW_RADII : 0.0), vec2(reaches[0], reaches[1]), light, did);
      if (orbiting) did.lineAge = a_look.w;
${SPACE_SYSTEM_LINE_GLSL}    }

    // Its stroke, from where it stood through the camera of the frame before to where it stands through this
    // one, and its own move on the screen
    vec3 seenTo;
    if (!seenStroke(was, at, did, seenTo)) return;
#if STEP_SHAPE
    // What a shape holds shines as it is, moved by the shape's own spring
    if (shaped) {
      did.farShare = min(seenTo.z / s_farZ, 1.0);
      did.shown = 1.0;
      did.fromBlast = length(at - blastAt(worldPerPixel, pivot)) / worldPerPixel;
      return;
    }
#endif

    // Its light round a pair's spinning hole reads Kerr's law, which no pair's static frame takes (E38).
    // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
    // taken as recommended), 14.12.2026, E38: round a spinning hole of a pair in a growing space its light climbs by
    // Kerr's lapse (kerrLapse), and its matter's motion is read in Kerr's frame (kerrBeside, boundTo), not Kerr and de
    // Sitter's of its own growth over its top at its own turnaround radius. Where it stops holding: exact at Expansion 0
    // and at Spin 0 (a still hole's lift takes Kottler's); the top, 1 - 3 r_s / (2 R_t) on the axis, puts the clocks some
    // 0.81 of each other near the hole at the default pair's 4.4 r_s at Expansion 3, worked out, not measured. What
    // nature's law would cost: kerrLapse handed the hole's index and grownLapse its push, reach and top (a reach more a
    // hole in the step's numbers), a few operations a light read
${SPACE_LIGHT_GLSL}
  }
`
