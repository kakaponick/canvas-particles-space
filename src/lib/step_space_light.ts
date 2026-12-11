// The light of a particle of the field's loop in space (stepSpace, step_space.ts), two blocks of its text
// that step_space.ts joins where they stand, so the step's text is the one the loop would hold whole: what a
// horizon's take and a skim leave in the photon ring, and the light of its stroke. They read the loop's own
// names (the holes' list, where the particle stands and what it keeps, what took it) and the laws of light
// (step_light.ts), and keep none of their own.

// What a horizon took, and what skims one, leaves in the hole's photon ring, where the ring sees it; a take
// ends the particle's step there, made anew at the horizon
export const SPACE_RING_GLSL = `    // What a horizon took leaves light in its ring, where the particle is seen round the hole, and so
    // does what skims one
    if (nearMain || taken == 1) {
      vec3 toHole = hole - at;
      vec3 ringAt = vec3(-dot(u_pose[0].xyz, toHole), -dot(u_pose[1].xyz, toHole), 0.0);
      if (taken == 1) {
        if (s_ringFed > 0.5) deposit = vec3(ringAt.xy, s_ringCaptureEnergy);
        did.reborn = 2;
        did.horizonAt = hole;
        did.horizonRadius = capture;
        return;
      }
      float skim = radius * s_ringSkimReach;
      if (taken == 0 && s_ringFed > 0.5 && dot(toHole, toHole) < skim * skim) deposit = vec3(ringAt.xy, s_ringSkimEnergy * s_frameScale);
    }
    if (nearSecond || taken == 2) {
      vec3 toHole = second - at;
      bool companionFed = s_ringFed > 0.5 && s_companionFed > 0.5;
      vec3 ringAt = vec3(-dot(u_pose[0].xyz, toHole), -dot(u_pose[1].xyz, toHole), 0.0);
      if (taken == 2) {
        if (companionFed) deposit = vec3(ringAt.xy, -s_ringCaptureEnergy);
        did.reborn = 2;
        did.horizonAt = second;
        did.horizonRadius = secondCapture;
        return;
      }
      float skim = secondRadius * s_ringSkimReach;
      if (companionFed && dot(toHole, toHole) < skim * skim) deposit = vec3(ringAt.xy, -s_ringSkimEnergy * s_frameScale);
    }`

// The light of its stroke: the column's ends fading as the camera turns from them, the climb out of each
// hole's well, a disc's heat, the shift of its own motion and of Expansion, and how far it stands from a blast
export const SPACE_LIGHT_GLSL = `    // Straight on, the ends of the column are the far end and the camera itself; the more the camera turns
    // away from that, the more they fade, over a share of Field Depth
    float shown = 1.0;
    float endWeight = min(1.0 - u_pose[2].z, 1.0);
    if (endWeight > 0.000001 && s_endFade > 0.0) {
      float toEnd = min(s_farZ - at.z, at.z) / (s_farZ * s_endFade);
      if (toEnd < 1.0) shown = 1.0 - endWeight * (1.0 - max(toEnd, 0.0));
    }
    // Light from near a hole is seen dimmed by its climb out of the well, by the true distance, and round a
    // spinning hole by its angle from the axis too, as a clock that does not turn against space keeps time there
    if (hasHole && s_redshift > 0.0) {
      for (int k = 0; k < holes; k++) {
        vec3 from = at - centres[k];
        float dist = length(from);
        if (spins[k] > 0.0) {
          float schwarzschild = shadows[k] / SHADOW_RADII;
          shown *= climbedBy(kerrLapse(dist / schwarzschild, dot(from, axes[k]) / max(dist, 0.000001), spins[k]), did.shift);
        } else {
          shown *= climbed(dist, shadows[k], lifts[k], did.shift);
        }
      }
    }
    // Matter in orbit that the nearer hole holds (boundTo) is a disc's gas, as hot as a disc is at its
    // distance from that hole; what the jets' field holds, and what flies off for good (a jet's matter the
    // field let go, a torn star's that escapes), shines by its own motion alone
    if (orbiting && !tied && hasHole && s_heat > 0.0) {
      bool cooler = hasSecond && length(at - second) < length(at - hole);
      vec3 off = at - (cooler ? second : hole);
      vec3 beside = kept - (cooler ? vec3(s_companionVelX, s_companionVelY, s_companionVelZ) : holeSpeed);
      float holder = cooler ? secondRadius : heavy;
      if (boundTo(off, beside, holder, light, cooler ? spinSecond : spinFirst, cooler ? 0.0 : s_holeLift)) {
        shown *= heated(discHeat(length(off), holder, cooler ? s_companionLastOrbit : s_lastOrbit, cooler ? s_companionHeatPeak : s_heatPeak), did.heat);
        did.hot = true;
      }
    }
    // and shifted by its own motion as the camera sees it, the speed it keeps (the flight's with it) and the
    // turn of space that carries it: the side of an orbit coming toward the camera bluer and brighter, the
    // side going away redder and dimmer, and all of it dimmed by the transverse shift
    if (s_doppler > 0.0 && hasHole && light > 0.0 && lived > 0.0 && (kept != vec3(0.0) || carried != vec3(0.0))) {
      vec3 moving = kept + carried / lived;
      vec3 seenVelocity = vec3(dot(u_pose[0].xyz, moving), dot(u_pose[1].xyz, moving), dot(u_pose[2].xyz, moving));
      float shift = dopplerShift(seenVelocity, -normalize(seenTo), light);
      shown *= shiftLight(shift, s_beam);
      did.shift += shift;
    }
    if (s_expansion != 0.0 && s_farRedshift > 0.0 && !orbiting) shown *= stretched(seenTo.z, did.shift);
    did.farShare = min(seenTo.z / s_farZ, 1.0);
    did.shown = shown;
    // A blast reveals the field by the true distance from it, which happened at the hole's depth where the
    // camera at rest shows it, in CSS pixels at that depth
    vec3 blast = vec3((vec2(s_revealX, s_revealY) - vanish) * worldPerPixel, pivot);
    did.fromBlast = length(at - blast) / worldPerPixel;`
