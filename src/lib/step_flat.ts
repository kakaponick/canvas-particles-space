// The flat loop of the field's step, stepFlat, which field_step.ts joins: the field as the flat camera
// sees it, the holes in the screen's plane. A law of the particles stands here and in step_space.ts. It is
// handed what the frame found of the gas (Gas of step_gas.ts) and a Stepped to fill (step_record.ts)

export const FLAT_GLSL = `  // The flat loop: the holes pull a particle where it lands on the screen, inside a layer of depth round
  // the black hole, and the event horizon takes whatever covers the hole at any depth. A step is a kick,
  // then a move, as in space (stepSpace says why)
  void stepFlat (Gas gas, inout Stepped did) {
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
        did.reborn = 1;
        return;
      }
    }
    // Flying in, it is made anew once it passes the camera; flying away, once it passes the far end
    if (pz <= 0.0 || (s_speed < 0.0 && pz > s_farZ)) {
      did.reborn = 1;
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
    // What stands at the main hole pulls, slows clocks and shifts light as a hole of its own mass, whose
    // shadow would be this wide (a planet's: s_holeMass of the hole's)
    float heavy = s_holeRadius * s_holeMass;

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
            float pull = pullAt(away, heavy, 1.0) * wellPull(momentum * momentum, away, light) * depthWeight / away;
            force += vec2(from.y, -from.x) * (pull * orbitScale) - from * pull;
            if (inertial && s_spinToward != 0.0) force -= from * ((3.0 + s_dragFalloff) * s_spinToward * spaceTurn(away, heavy, light) * depthWeight * momentum / (away * away));
            if (s_farClock > 0.0) pace *= mix(1.0, ownClock(vec3(from, 0.0), away, heavy, vec3(seenKept, 0.0), light), s_farClock * depthWeight);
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
      if (byMain && gas.grade != vec2(0.0)) force += gasPush(gas, vec3(on - hole, 0.0), s_holeRadius).xy;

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
        float angle = spaceTurn(away, heavy, light) * span * depthWeight;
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
        did.reborn = 1;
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
        did.reborn = 2;
        did.horizonAt = vec3(vec2(s_captureX, s_captureY) - vanish, 0.0);
        did.horizonRadius = s_captureRadius;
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
        did.reborn = 2;
        did.horizonAt = vec3(second - vanish, 0.0);
        did.horizonRadius = s_companionCapture;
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
        did.reborn = 1;
        return;
      }
    }

    place.xyz = vec3(at, pz);
    if (inertial) drift.xy = dot(kept, kept) > SPEED_FLOOR_SQ ? kept : vec2(0.0);

    // A particle that did not move draws nothing, and neither does one off the picture
    did.moved = end != start && !offPicture(start, end);
    if (!did.moved) return;
    did.start = start;
    did.end = end;
    // Light from near a hole is seen dimmed by its climb out of the well, by the distance on the screen: the
    // flat mode sees the field as if in the hole's plane
    float shown = 1.0;
    if (hasHole && s_redshift > 0.0) {
      shown = climbed(length(hole - end), s_holeRadius, did.shift);
      if (hasSecond) shown *= climbed(length(second - end), s_companionRadius, did.shift);
    }
    // Matter in orbit is a disc's gas, as hot as a disc is at its distance from the nearer hole
    if (orbiting && hasHole && s_heat > 0.0) {
      bool cooler = hasSecond && length(second - end) < length(hole - end);
      shown *= heated(discHeat(cooler ? length(second - end) : length(hole - end), cooler ? s_companionRadius : s_holeRadius), did.shift);
    }
    // Its light shifted by its own motion, the speed it keeps and the turn of space that carries it, seen
    // from the camera, which the flat step puts at the origin of the scene looking down its depth: a disc
    // in the screen moves across the sight, so it is only dimmed (the transverse shift), and what Drag Along
    // Sight carries in depth turns bluer coming and redder going
    if (s_doppler > 0.0 && hasHole && light > 0.0 && lived > 0.0 && (kept != vec2(0.0) || carried != vec3(0.0))) {
      vec3 moving = vec3(kept, 0.0) * (s_focal / pz) + vec3(carried.xy, carried.z * s_focal / pz) / lived;
      float shift = dopplerShift(moving, -normalize(vec3(at, pz)), light);
      shown *= exp2(s_beam * shift);
      did.shift += shift * s_shiftTint;
    }
    if (s_expansion != 0.0 && s_farRedshift > 0.0 && !orbiting) shown *= stretched(pz, did.shift);
    did.farShare = pz / s_farZ;
    did.shown = shown;
    did.own = length(end - start);
    did.fromBlast = length(end - vec2(s_revealX, s_revealY));
  }
`
