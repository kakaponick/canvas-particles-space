// The loop of the field's step, stepSpace, which field_step.ts joins: the holes are points of the scene and
// the camera sees each particle through its pose, which with 3D off is the pose with no turn. A law of the
// particles stands here. It is handed what the frame found of the gas (Gas of step_gas.ts) and a Stepped to
// fill (step_record.ts)

export const SPACE_GLSL = `  // The loop in space: the black holes are points, gravity pulls along the true distance and ends at the
  // sphere of Gravity Reach, the orbital force turns particles round the swirl's axis (the line of flight,
  // turned toward the spin's axis by Swirl Follows Spin), the horizon is a sphere, and the camera sees each
  // particle through its pose now and its pose in the frame before.
  // A step is a kick, then a move: the holes' pull is worked out where the particle stands, changes its
  // speed, and the new speed moves it. The other order, a pull taken where the old speed would have carried
  // it, points a little behind the hole for anything going round it and takes its angular momentum as a
  // friction would: a circular orbit three radii out fell in within one turn
  void stepSpace (Gas gas, inout Stepped did) {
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
        did.reborn = 1;
        return;
      }
    }
    if (at.z <= 0.0 || (s_speed < 0.0 && at.z > s_farZ)) {
      did.reborn = 1;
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
    // What stands at the main hole pulls, slows clocks and shifts light as a hole of its own mass, whose
    // shadow would be this wide (a planet's: s_holeMass of the hole's)
    float heavy = radius * s_holeMass;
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
          float pull = pullAt(away, heavy, worldPerPixel) * wellPull(dot(momentum, momentum), away, light) / away;
          force += cross(swirl, from) * (pull * orbitScale) - from * pull;
          if (inertial && dot(spin, spin) > 0.0) force += from * ((3.0 + s_dragFalloff) * spaceTurn(away, heavy, light) * dot(spin, momentum) / (away * away));
          if (s_farClock > 0.0) pace *= mix(1.0, ownClock(from, away, heavy, kept, light), s_farClock);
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
      if (byMain && gas.grade != vec2(0.0)) force += gasPush(gas, at - hole, radius);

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
        float angle = size * spaceTurn(length(from), heavy, light) * span;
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
        did.reborn = 2;
        did.horizonAt = hole;
        did.horizonRadius = capture;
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
        did.reborn = 2;
        did.horizonAt = second;
        did.horizonRadius = secondCapture;
        return;
      }
      float skim = secondRadius * s_ringSkimReach;
      if (companionFed && dot(toHole, toHole) < skim * skim) deposit = vec3(ringAt.xy, -s_ringSkimEnergy * s_frameScale);
    }

    // Matter in orbit loses angular momentum to Viscosity round the nearer hole: its speed round that hole
    // falls by Viscosity of itself for each radian it turns, so it spirals in over 1 / (2 pi Viscosity)
    // turns, as gas in a disc does, whose tangled field this is: what the ordered field holds on a line
    // loses none. Matter that flies off past Orbit Escape is made anew, and a jet past Jet Length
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
        did.reborn = 1;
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
    if (!seenStroke(was, was, at, did, seenTo)) return;

    // Straight on, the ends of the column are the far end and the camera itself; the more the camera turns
    // away from that, the more they fade, over a share of Field Depth
    float shown = 1.0;
    float endWeight = min(1.0 - u_pose[2].z, 1.0);
    if (endWeight > 0.000001 && s_endFade > 0.0) {
      float toEnd = min(s_farZ - at.z, at.z) / (s_farZ * s_endFade);
      if (toEnd < 1.0) shown = 1.0 - endWeight * (1.0 - max(toEnd, 0.0));
    }
    // Light from near a hole is seen dimmed by its climb out of the well, by the true distance
    if (hasHole && s_redshift > 0.0) {
      shown *= climbed(length(at - hole), heavy, did.shift);
      if (hasSecond) shown *= climbed(length(at - second), secondRadius, did.shift);
    }
    // Matter in orbit is a disc's gas, as hot as a disc is at its distance from the nearer hole; what the
    // magnetic field has lifted off the disc shines by its own motion alone
    if (orbiting && !tied && hasHole && s_heat > 0.0) {
      bool cooler = hasSecond && length(at - second) < length(at - hole);
      shown *= heated(discHeat(cooler ? length(at - second) : length(at - hole), cooler ? secondRadius : heavy), did.shift);
    }
    // and shifted by its own motion as the camera sees it, the speed it keeps and the turn of space that
    // carries it: the side of an orbit coming toward the camera bluer and brighter, the side going away
    // redder and dimmer, and all of it dimmed by the transverse shift
    if (s_doppler > 0.0 && hasHole && light > 0.0 && lived > 0.0 && (kept != vec3(0.0) || carried != vec3(0.0))) {
      vec3 moving = kept + carried / lived;
      vec3 seenVelocity = vec3(dot(u_pose[0].xyz, moving), dot(u_pose[1].xyz, moving), dot(u_pose[2].xyz, moving));
      float shift = dopplerShift(seenVelocity, -normalize(seenTo), light);
      shown *= exp2(s_beam * shift);
      did.shift += shift * s_shiftTint;
    }
    if (s_expansion != 0.0 && s_farRedshift > 0.0 && !orbiting) shown *= stretched(seenTo.z, did.shift);
    did.farShare = min(seenTo.z / s_farZ, 1.0);
    did.shown = shown;
    // A blast reveals the field by the true distance from it, which happened at the hole's depth where the
    // camera at rest shows it, in CSS pixels at that depth
    vec3 blast = vec3((vec2(s_revealX, s_revealY) - vanish) * worldPerPixel, pivot);
    did.fromBlast = length(at - blast) / worldPerPixel;
  }
`
