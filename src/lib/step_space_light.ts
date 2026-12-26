// The light of a particle of the field's loop in space (stepSpace, step_space.ts), two blocks of its text
// that step_space.ts joins where they stand, so the step's text is the one the loop would hold whole: what a
// horizon's take and a skim leave in the photon ring, and the light of its stroke. They read the loop's own
// names (the holes' list, where the particle stands and what it keeps, what took it) and the laws of light
// (step_light.ts), and keep none of their own.
import { SPACE_SYSTEM_CLIMB_GLSL } from './step_system'

// What a horizon took, and what skims one, leaves in the hole's photon ring, where the ring sees it; a take
// ends the particle's step there, made anew at the horizon
export const SPACE_RING_GLSL = `    // What a horizon took leaves light in its ring, where the particle is seen round the hole, and so
    // does what skims one
    if (nearMain || taken == 1) {
      vec3 toHole = hole - at;
      vec3 ringAt = vec3(-dot(u_pose[0].xyz, toHole), -dot(u_pose[1].xyz, toHole), 0.0);
      if (taken == 1) {
        if (s_ringFed > 0.5) deposit = ringLight(ringAt.xy, s_ringFeedCapture, false);
        did.reborn = 2;
        did.horizonAt = hole;
        did.horizonRadius = capture;
        return;
      }
      float skim = radius * s_ringFeedReach;
      if (taken == 0 && s_ringFed > 0.5 && dot(toHole, toHole) < skim * skim) deposit = ringLight(ringAt.xy, s_ringFeedSkim * s_frameScale, false);
    }
    if (nearSecond || taken == 2) {
      vec3 toHole = second - at;
      bool secondFed = s_ringFed > 0.5 && b_fed(1) > 0.5;
      vec3 ringAt = vec3(-dot(u_pose[0].xyz, toHole), -dot(u_pose[1].xyz, toHole), 0.0);
      if (taken == 2) {
        if (secondFed) deposit = ringLight(ringAt.xy, s_ringFeedCapture, true);
        did.reborn = 2;
        did.horizonAt = second;
        did.horizonRadius = secondCapture;
        return;
      }
      float skim = secondRadius * s_ringFeedReach;
      if (secondFed && dot(toHole, toHole) < skim * skim) deposit = ringLight(ringAt.xy, s_ringFeedSkim * s_frameScale, true);
    }`

// The light of its stroke: the column's ends fading as the camera turns from them, the climb out of each
// hole's well, a disc's heat, the shift of its own motion and of Expansion, and how far it stands from a blast
export const SPACE_LIGHT_GLSL = `    // Straight on, the ends of the column are the far end and the camera itself; the more the camera turns
    // away from that, the more they fade, over a share of Field Depth
    float shown = 1.0;
    float endWeight = min(1.0 - u_pose[2].z, 1.0);
    if (endWeight > 0.000001 && s_threeDEndFade > 0.0) {
      float toEnd = min(s_farZ - at.z, at.z) / (s_farZ * s_threeDEndFade);
      if (toEnd < 1.0) shown = 1.0 - endWeight * (1.0 - max(toEnd, 0.0));
    }
    // A body of a pair that moves or spins read in the holes' own frames (lit: SPACE_OWN_END_GLSL of
    // step_space_pair.ts, F47): its place from each hole in that hole's frame
    vec3 litFrom[2] = vec3[2](vec3(0.0), vec3(0.0));
#if STEP_PAIR
    if (lit) {
      for (int k = 0; k < holes; k++) litFrom[k] = ownPlace(at - centres[k], ownBoostOf(pair, k, light));
    }
#endif
    // Light from near a hole is seen dimmed by its climb out of the well, by the true distance (round a pair that
    // moves or spins its distance in that hole's own frame: E67, E66, F47), and round a spinning hole by its angle
    // from the axis too, as a clock that does not turn against space keeps time there; round a pair out of the pair's
    // metric, the wells' product with the terms the two share (pairLapse, F34)
    // Where its past is stepped (step_past.ts, F43) each image's light climbs from where that light left the body, the
    // cursor's place as seenStroke solved the image (did.pastPlace, did.secondPlace), where its Doppler is taken too
    // (pastSeen): the primary's climb goes into its shift and light here, the second's to the stroke as the doublings
    // it climbs by past the primary's (did.secondClimb). Taken where the frame ends, a stepped image's light climbed
    // out of the well of a place it had not reached when that light left, its Doppler of the place it had (15.12.2026,
    // mended 16.12.2026). Round a pair that moves or spins nothing is stepped (lit), and both stay where the frame ends
    bool pastClimbs = did.retarded && pastOn && !lit;
    if (hasHole && s_gravityRedshift > 0.0) {
      // Both images' climbs in one loop of a count the compiler is not told, so it writes the wells out once
      int climbs = pastClimbs && did.secondSolved ? 2 : 1;
      float primaryClimb = 0.0;
      for (int image = 0; image < climbs; image++) {
        // Each hole's place from it, in the scene's frame and units: where the frame ends, or where the light left
        vec3 froms[2] = vec3[2](at - centres[0], at - centres[1]);
        for (int k = 0; k < holes; k++) {
          if (lit) froms[k] = litFrom[k];
          if (!pastClimbs) continue;
          vec3 seen = (image == 0 ? did.pastPlace : did.secondPlace) - pastCentre[k];
          froms[k] = (u_pose[0].xyz * seen.x + u_pose[1].xyz * seen.y + u_pose[2].xyz * seen.z) * pastScale();
        }
        float climb = 1.0;
        for (int k = 0; k < holes; k++) {
          vec3 from = froms[k];
          float dist = length(from);
#if STEP_SPIN
          if (spins[k] > 0.0) {
            float schwarzschild = shadows[k] / SHADOW_RADII;
            climb *= kerrLapse(dist / schwarzschild, dot(from, axes[k]) / max(dist, 0.000001), spins[k]);
          } else if (k == 0 && (pastClimbs ? pastGrown && !pastWithin(from) : pushed < 0.0)) {
#else
          if (k == 0 && (pastClimbs ? pastGrown && !pastWithin(from) : pushed < 0.0)) {
#endif
            // carried with the growth (F41): its clock is McVittie's comoving frame's, pace of the far one (comoving),
            // not a clock at rest's, as the camera that moves with the growth counts its own (cameraClimb in scene.ts);
            // where the light left, the frame the stepped past was in there (pastWithin, as pastSeen reads it)
            float pace = comoving(from).x;
            climb *= pace * pace;
          } else {
            climb *= wellOf(dist, shadows[k], lifts[k]);
          }
        }
        // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
        // taken as recommended), 13.12.2026, F34 of docs/physics_plan.md: round a pair one of whose holes spins the wells'
        // product is each hole's own, alpha^2 of the observer who turns with space beside it (kerrLapse), as kerrSeen counts
        // the body's motion by that observer. What it leaves out: the cross terms of the two holes' turns of space in the
        // pair's own N^2 = L + b . B / c^2 (pairField's), some 2 (a1 r_s1 / r1^2)(a2 r_s2 / r2^2) of the lapse squared (a
        // each hole's Kerr a), and the spins' terms in what the two share. Where it stops holding: only where both holes
        // spin; worked out, not measured, some 5e-5 of the lapse squared 10 r_s from each of two holes at 0.998, growing
        // as the square of the nearness to both. What nature's law would cost: the pair's whirled field (pairWhirled's b,
        // B and N^2) laid once more where the frame ends for every lit particle round a spinning pair, its text in the
        // step's cold compile
#if STEP_PAIR
        if (holes == 2) {
          vec3 line = centres[1] - centres[0];
          float gap = length(line);
          vec3 from1 = froms[0];
          vec3 from2 = froms[1];
          float carried = -0.5 * (shadows[0] * dot(from1, pair.firstFall) / max(length(from1), 0.000001) +
            shadows[1] * dot(from2, pair.secondFall) / max(length(from2), 0.000001)) / (SHADOW_RADII * max(light * light, 0.000001));
          climb = pairLapse(climb, carried, from1, from2, line / max(gap, 0.000001), gap, vec2(shadows[0], shadows[1]) / SHADOW_RADII);
        }
#endif
        // the doublings it climbs by, the primary's taken into its light and shift
        float climbed = 0.0;
        float climbLight = climbedBy(climb, climbed);
        if (image == 0) {
          shown *= climbLight;
          did.shift += climbed;
          primaryClimb = climbed;
        } else {
          did.secondClimb = climbed - primaryClimb;
        }
      }
    }
${SPACE_SYSTEM_CLIMB_GLSL}    // Matter in orbit that the nearer hole holds (boundTo) is a disc's gas, as hot as a disc is at its
    // distance from that hole; what flies off for good (a torn star's that escapes) shines by its own motion
    // alone
    if (orbiting && hasHole && s_fieldOrbitHeat > 0.0) {
      bool cooler = hasSecond && length(at - second) < length(at - hole);
      vec3 off = at - (cooler ? second : hole);
      vec3 beside = kept - bodyVel(cooler ? 1 : 0);
      // (round a pair that moves or spins its place and speed in that hole's own frame, round a spinning hole Kerr's
      // w there, which boundTo reads, from u' and dt' / dtau: kerrBeside; F47)
#if STEP_PAIR
      if (lit) {
        int nearer = cooler ? 1 : 0;
        vec4 boost = ownBoostOf(pair, nearer, light);
        off = litFrom[nearer];
        beside = ownSpeedOf(litSpeed, litTime, boost, light);
        if (spins[nearer] > 0.0) beside = kerrBeside(off, beside, ownTimeOf(litSpeed, litTime, boost, light), axes[nearer], spins[nearer],
          shadows[nearer] / SHADOW_RADII, light);
      }
#endif
      float holder = cooler ? secondRadius : heavy;
      if (boundTo(off, beside, holder, light, cooler ? spinSecond : spinFirst, cooler ? 0.0 : s_holeLift)) {
        shown *= heated(discHeat(length(off), holder, b_lastOrbit(cooler ? 1 : 0), b_heatPeak(cooler ? 1 : 0)), did.heat);
        did.hot = true;
      }
    }
    // and shifted by its own motion, the speed it keeps (the flight's with it; round a pair that moves or spins its
    // 4-velocity read in each hole's own frame, pairSeen, below), as the observer at rest beside it counts it
    // (heldStill), the one the climb above is taken by: by each hole that does not spin, along that
    // hole's radius (in McVittie's comoving frame round a lone still hole, the far clock's own observer,
    // comovingSeen), and by each that spins, the observer who turns with space (kerrSeen), whose own turn
    // shifts the light by the way it leaves (framed): the turn of space that carried the body is that
    // observer's, and no motion of the body's (F28). The side of an orbit coming toward the
    // camera bluer and brighter, the side going away redder and dimmer, all of it dimmed by the transverse
    // shift, and a fall into a horizon seen from outside reddened to (1 - r_s / r) / (2 E) with the climb,
    // whatever way it falls. Along the straight line to the camera here; the stroke turns it onto the ray of
    // each image Ray Image draws (rayShift in stroke, step_stroke.ts), from the motion it hands on.
    // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a
    // decision is taken as recommended), 11.12.2026, F21 of docs/physics_plan.md. What it leaves out: below
    // Ray Image 1 the bend of the ray the light leaves along, by the share 1 - Ray Image, all of it at Ray
    // Image 0, the default, where no image is solved; the second image, which Ray Image 0 draws none of; and
    // the sheet's particles, a diagram no image draws (stepSheet). Where it stops holding: within some 10 r_s
    // of a hole, outside the shadow's disc on the picture, g stands up to 25% off the ray's for a fall from
    // rest 3 r_s beside the hole and 12% for matter on a circular orbit at 6 r_s, 150 degrees round from the
    // camera's way (29 and 12 r_s off), 6% at 10 r_s; within 1% only in front of the hole or far from it.
    // What nature's law would cost: the primary image's solve for every particle a frame at Ray Image 0, one
    // of the four Ray Image takes (imageShift), where a frame with Ray Image off is to take no more time
    // than before
#if STEP_SYSTEM
    // (the bodies of a star system move matter with no hole too, and send the frame it is counted in)
    if (s_particleDoppler > 0.0 && light > 0.0 && lived > 0.0 &&
      (system_count > 0.0 || (hasHole && (lit || kept != vec3(0.0) || spins[0] + spins[1] > 0.0)))) {
#else
    if (s_particleDoppler > 0.0 && hasHole && light > 0.0 && lived > 0.0 && (lit || kept != vec3(0.0) || spins[0] + spins[1] > 0.0)) {
#endif
      vec3 motion = kept / light;
      vec3 frame = vec3(0.0);
      // Round a pair that moves or spins, its 4-velocity in the holes' own frames, as the observers beside them count
      // it (pairSeen of step_light.ts, F47), the coordinates' u where no well counts
#if STEP_PAIR
      if (lit) {
        motion = pairSeen(litSpeed, litTime, litFrom[0], litFrom[1], ownBoostOf(pair, 0, light), ownBoostOf(pair, 1, light),
          vec2(shadows[0], shadows[1]), vec2(lifts[0], lifts[1]), vec2(spins[0], spins[1]), axes[0], axes[1], light, litSpeed / light, frame);
      } else {
#endif
        for (int k = 0; k < holes; k++) {
          vec3 from = at - centres[k];
          vec3 holeMoves = bodyVel(k) / light;
#if STEP_SPIN
          if (spins[k] > 0.0) motion = kerrSeen(motion, from, shadows[k] / SHADOW_RADII, axes[k], spins[k], holeMoves, frame);
          else motion = k == 0 && pushed < 0.0 ? comovingSeen(motion, from, comoving(from)) : heldStill(motion, from, wellOf(length(from), shadows[k], lifts[k]), holeMoves);
#else
          motion = k == 0 && pushed < 0.0 ? comovingSeen(motion, from, comoving(from)) : heldStill(motion, from, wellOf(length(from), shadows[k], lifts[k]), holeMoves);
#endif
        }
#if STEP_PAIR
      }
#endif
#if STEP_SYSTEM
      // (counted beside the holes' centre, which the bodies send round: into the scene, where the camera rests)
      motion = systemSeen(motion, systemGoes / light);
#endif
      did.motion = vec3(dot(u_pose[0].xyz, motion), dot(u_pose[1].xyz, motion), dot(u_pose[2].xyz, motion));
      did.frame = vec3(dot(u_pose[0].xyz, frame), dot(u_pose[1].xyz, frame), dot(u_pose[2].xyz, frame));
      // Where its past is stepped (step_past.ts, F43) the motion its light left with: the cursor stands where the
      // primary image's light left once seenStroke solved it (pastSeen, which seenStroke read there), and the stroke
      // takes the second's likewise
      if (did.retarded && pastOn && !lit) {
        did.motion = did.pastMotion;
        did.frame = did.pastFrame;
        pastShifted = true;
      }
      vec3 toEye = -normalize(seenTo);
      did.doppler = s_particleDoppler * (motionShift(did.motion, toEye) + framed(did.frame, toEye));
      shown *= shiftLight(did.doppler, s_particleBeam);
      did.shift += did.doppler;
    }
    // and stretched by the growth over the time its light took to come (stretched, E9), the flight's matter and matter
    // in orbit alike: bound matter keeps its size as space grows, but its light crosses the same growing space to the
    // camera. The time is the one its image's place was taken back by (seenStroke left it in lightLeft, counted from the frames every body shares, s_focal / s_light), no
    // less than the straight line's from where it is drawn, which a delay held at its line's reach (lineReach) falls short of.
    // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
    // taken as recommended), 13.12.2026, E9 of docs/physics_plan.md: the light is stretched as the camera that moves with
    // the growth sees it. What it leaves out: where F41 keeps the static camera (a spin, a pair, a planet,
    // a neutron star, and no hole), that camera's own motion against the carry at its place, H D toward the field's middle
    // D away, which blues the field ahead by up to gamma (1 + H D / c). Where it stops holding: 0.16 doublings at Expansion
    // 0.15 a second at the default depth, worked out (c 2 025 scene units a second at 1080p, D 1 500), and past H D / c = 1,
    // Expansion 1.35 there, no static camera stands at all. What nature's law would cost: a dot product a particle, but the
    // static camera's own motion first, which the composite's lens, the lines and the scene's drawn motion do not take
    // either (E38 for a spin and a pair); past the growth's horizon of a shrinking space the camera sees the field
    // straight, as no hole in front of it (skyOnly, left as it is in docs/physics_plan.md)
    if (s_expansion != 0.0 && s_expansionRedshift > 0.0) {
      float came = length(seenTo) / light;
      // With a world line the time its light took, solved, no less than the straight line's; by McVittie's clock round
      // a still hole in a shrinking space (imageGrowth below 0) the solved time alone, since there the place stood
      // farther when its light left than that light went. In a growing space the light goes farther than the place
      // stood, and the line's floor stays: it holds a solve that ended below 0 from bluing the light. No light took
      // less than no time
      if (did.retarded) came = imageGrowth < 0.0 ? max(lightLeft.x + s_focal / s_light, 0.0) : max(lightLeft.x + s_focal / s_light, came);
      shown *= stretched(came, did.shift);
    }
    // (none of the way for a place behind the camera, whose second image alone is drawn: seenStroke)
    did.farShare = clamp(seenTo.z / s_farZ, 0.0, 1.0);
    did.shown = shown;
    // A blast reveals the field by the true distance from it, which happened at the hole's depth where the
    // camera at rest shows it, in CSS pixels at that depth
    did.fromBlast = length(at - blastAt(vanish, worldPerPixel, pivot)) / worldPerPixel;`
