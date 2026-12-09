// The loop of the field's step, stepSpace, which field_step.ts joins: the holes are points of the scene and
// the camera sees each particle through its pose, which with 3D off is the pose with no turn. A law of the
// particles stands here. It is handed what the frame found of the gas (Gas of step_gas.ts) and a Stepped to
// fill (step_record.ts)

export const SPACE_GLSL = `  // The loop in space: the black holes are points, gravity pulls along the true distance and ends at the
  // sphere of Gravity Reach, the orbital force turns particles round the swirl's axis (the line of flight,
  // turned toward the spin's axis by Swirl Follows Spin), the horizon is a sphere, and the camera sees each
  // particle through its pose now and its pose in the frame before.
  // A piece of the step is a half kick, the move, and a half kick (leapfrog): the holes' pull is worked out
  // where the particle stands, half of it changes its speed, the speed that leaves moves it, and the other
  // half is taken with the pull where the move ended. A pull taken where the old speed would have carried
  // it, the other way round, points a little behind the hole for anything going round it and takes its
  // angular momentum as a friction would: a circular orbit three radii out fell in within one turn. A kick
  // then a whole move kept the momentum too, and left a ring's mean radius 0.4% out over 3 000 steps
  void stepSpace (Gas gas, inout Stepped did) {
    float pivot = s_holeDepth;
    float worldPerPixel = pivot / s_focal;
    vec2 vanish = vec2(s_vanishX, s_vanishY);
    vec3 at = place.xyz;
    vec3 was = at;

    // Matter in orbit and from a torn star does not fly, keeps all its speed and feels no Orbital Force
    bool orbiting = place.w <= 0.0;
    // The flight is a speed of the particle's own, Base Speed times its speed share toward the camera, per
    // 60 Hz frame of its own clock, as every speed the step keeps is. A particle is born with it (rebirth),
    // and at Inertia 1 that is all: it keeps what it was born with, what the holes give it and the push a
    // change of the flight gives everything at once (below). Below 1
    // Inertia draws its speed toward the flight's, so what it moves at beside the flight keeps the share
    // Inertia a frame, and at 0 it moves at the flight and the push alone. Either way the flight is in the
    // speed the loop reads: its angular momentum, relativity's term, its clock and its Doppler shift
    vec3 flow = vec3(0.0, 0.0, -s_speed * max(place.w, 0.0));
    // Space grows between the flight's matter (Expansion), which carries it before the loop: what it carried
    // out of the field is made anew, unless it crossed a horizon on the way, which the loop's first round asks
    bool outside = false;
    if (s_expansion != 0.0 && !orbiting) {
      at = expanded(at);
      outside = expandedOut(at);
    }

    bool inertial = s_inertial > 0.5 || orbiting;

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
    // The flight is the motion of the camera's and the holes' frame through the matter, so a change of it
    // since the field's last step is that frame's acceleration: what keeps its speed feels it at once as the
    // same push, the flight's matter, matter in orbit, a torn star's and what the magnetic field holds alike
    // (flightKick), and at Inertia 0 the speed is the new flight's. What was made anew since that step was
    // made at a flight of its own (s_newbornFlight), the frame's from then on. Whether the flight changed is
    // asked of the step's numbers first, the same for every particle, so a step with no change takes one
    // branch: asked of each particle's own flight, it took the step 3 to 4% longer (docs/frame_cost.md)
    vec3 kept = flow;
    if (inertial) {
      kept = drift.xyz;
      if (s_flightBefore != s_speed || s_newbornFlight != s_speed) {
        float flown = float(gl_VertexID) < s_newbornFrom ? s_flightBefore : s_newbornFlight;
        if (flown != s_speed) kept = flightKick(kept, flown, s_speed, light);
      }
    }
    // The spins' axes stand in the scene (its y runs down and its z away from the camera)
    vec3 spin = vec3(s_spinRight, -s_spinUp, -s_spinToward);
    vec3 secondSpin = vec3(s_companionSpinRight, -s_companionSpinUp, -s_companionSpinToward);
    // The jets' field round the main hole holds matter in orbit where the simulation's flow carries it
    // (jetHolds), in the hole's own frame, about the axis the disc turns about, the way it turns: "tied" is
    // whether it held this particle at the piece before. Its table counts lengths in the hole's
    // gravitational radius, G M / c^2, half its Schwarzschild radius
    bool magnetic = jet_on > 0.0 && orbiting && hasHole;
    bool tied = magnetic && place.w <= LINE_PLACE;
    vec3 holeSpeed = vec3(s_holeVelX, s_holeVelY, s_holeVelZ);
    vec3 jetAxis = swirl * s_orbitSense;
    float gravitational = 0.5 * heavy / SHADOW_RADII;

    // The frame is stepped in pieces, each a half kick, the move at the speed it leaves, and a half kick with
    // the pull where the move ended, which is the pull the next piece starts from: so each round of the loop
    // works the pull out once, closes the piece before and opens the next, and a round after the last piece
    // only closes it. The pull is along the radius and leaves the angular momentum as it was, so relativity's
    // factor, worked out with the pull, serves both kicks. What keeps its speed takes pieces whose own time
    // carries it no farther than FIELD_PIECE of its distance from the nearer hole, as the stars' steps and the
    // sheet's are split, so a close pass is a curve and not a polygon that flings it out. The bound is on its
    // own time, in which it moves: near a horizon Far Clock slows that clock to a share of the far camera's,
    // and a piece of the far camera's time bounded as if it were its own cut a frame into pieces a thousand
    // times too short. A frame takes FIELD_STEPS pieces at most for each 60 Hz frame it is long (pieces), so a
    // longer frame, of which the card draws fewer a second, is stepped as finely, and the last piece takes
    // what is left of it (rushed tells how much past its bound); what keeps no speed takes the frame whole.
    // Away from every hole's reach its clock is slowed by its speed alone, which Gravity Reach does not cut
    // (special relativity): the far camera's time passes sqrt(1 + u^2) times its own, so a speed u by its own
    // clock carries it u / sqrt(1 + u^2) of light's way a frame, never as far; ownClock says the same within
    // a reach. So at Far Clock 1 no particle outruns light, whatever Base Speed asks.
    // "carried" is how far the turn of space took the particle, for its light, and "lived" the time its own
    // clock counted
    float capture = s_captureRadius * worldPerPixel;
    float secondCapture = s_companionCapture * worldPerPixel;
    vec3 carried = vec3(0.0);
    float lived = 0.0;
    bool nearMain = false;
    bool nearSecond = false;
    int taken = 0;
    float left = s_frameScale;
    // Where the last move started, Expansion's carry in the first round, and the half kick that closes it
    vec3 moveFrom = was;
    vec2 closing = vec2(1.0, 0.0);
    int pieces = int(ceil(float(FIELD_STEPS) * max(s_frameScale, 1.0)));
    for (int i = 0; i <= pieces; i++) {
      // A horizon takes what the last move carried within it: the nearest the straight move came to the
      // hole's centre, so nothing steps over one, and the particle is put where the move met its sphere
      float metMain = hasHole ? horizonMet(moveFrom, at, hole, capture) : -1.0;
      float metSecond = hasSecond ? horizonMet(moveFrom, at, second, secondCapture) : -1.0;
      if (metMain >= 0.0 || metSecond >= 0.0) {
        bool byFirst = metSecond < 0.0 || (metMain >= 0.0 && metMain <= metSecond);
        taken = byFirst ? 1 : 2;
        at = mix(moveFrom, at, byFirst ? metMain : metSecond);
        break;
      }
      if (outside || (left <= 0.0 && !inertial)) break;

      // Where the jets' field holds it (sigma above 1, or below it the table's gas that leaves for good, or
      // past the table's reach on a line it held it to), the field moves it at the gas's speed there, by the
      // far camera's clock, with nothing of its own: the table's speed holds the pull, the turn of space and
      // the field's push already. A piece carries it no farther than FIELD_PIECE of its distance from the
      // hole. Matter nearer a second hole is that hole's
      if (magnetic) {
        vec3 from = at - hole;
        vec3 own = kept - holeSpeed;
        vec3 moving;
        bool nearerSecond = hasSecond && dot(at - second, at - second) < dot(from, from);
        if (!nearerSecond && jetHolds(from, jetAxis, gravitational, light, tied, own, moving)) {
          tied = true;
          nearMain = true;
          kept = own + holeSpeed;
          if (left <= 0.0) break;
          moving += holeSpeed;
          float piece = left;
          float bound = FIELD_PIECE * length(from) / max(length(moving), 0.000001);
          if (i < pieces - 1) piece = min(left, bound);
          else rushed = max(left - bound, 0.0);
          moveFrom = at;
          at += moving * piece;
          // What it lets go of keeps the speed it had, with no half kick owed it
          closing = vec2(1.0, 0.0);
          lived += piece;
          left -= piece;
          continue;
        }
        tied = false;
      }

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
      if (s_farClock > 0.0 && !byMain && !bySecond && light > 0.0) pace = mix(1.0, inversesqrt(1.0 + dot(kept, kept) / (light * light)), s_farClock);

      // Gas pushes from where it is dense to where it is thin (Pressure)
      if (byMain && gas.grade != vec2(0.0)) force += gasPush(gas, at - hole, radius);
      nearMain = nearMain || byMain;
      nearSecond = nearSecond || bySecond;

      // The half kick that closes the piece before, with the pull where it ended; what it keeps of its speed
      // beside the flight's, the flight makes up (Inertia below 1)
      kept = kept * closing.x + flow * (1.0 - closing.x) + force * closing.y;
      if (left <= 0.0) break;

      // The piece it takes, of the far camera's time: its own clock counts pace of it, and that is the time
      // the bound holds
      float piece = left;
      if (inertial && nearest < 1.0e17) {
        float fast = max(length(kept), sqrt(length(force) * nearest));
        float bound = FIELD_PIECE * nearest / max(fast * pace, 0.000001);
        if (i < pieces - 1) piece = min(left, bound);
        else rushed = max(left - bound, 0.0);
      }
      float span = piece * pace;
      // The half kick that opens it, then the move at the speed that kick leaves; what keeps no speed is moved
      // by the flight and the push alone (Inertia 0)
      vec2 kick = inertiaOver(0.5 * span, orbiting);
      vec3 moving = kept * kick.x + flow * (1.0 - kick.x) + force * kick.y;
      moveFrom = at;
      at += moving * span;
      if (inertial) kept = moving;
      closing = kick;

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
    }
    // What its speed carried out of the field is made anew too, unless a horizon took it on the way: past the
    // camera, or past the far end going away (a flight away from the camera, matter a hole flung back)
    if (at.z <= 0.0 || (at.z > s_farZ && kept.z > 0.0)) outside = true;
    // and out of its side: farther from the main hole than any place of the column and going on away from it,
    // where the flight's matter a hole flung aside leaves the field for good. Nothing brings it back, and kept, it
    // left the stream ever thinner: past the column, 2 064 particles of the default field at its birth and 3 242
    // two minutes on (docs/scene.md, "What leaves the field is made anew"). Under Expansion its own law says what
    // has left (expandedOut): a space that shrinks brings back what goes away
    if (hasHole && !orbiting && s_expansion == 0.0) {
      vec3 fromHole = at - hole;
      // The column's farthest place from the hole: aside of it by the birth disc and the hole's own offset, along it
      // to the farther of its two ends
      vec2 farthest = vec2(length(hole.xy) + s_spawnRadius, max(hole.z, s_farZ - hole.z));
      if (dot(fromHole, fromHole) > dot(farthest, farthest) && dot(fromHole, kept) > 0.0) outside = true;
    }
    if (outside && taken == 0) {
      did.reborn = 1;
      return;
    }

    // What a horizon took leaves light in its ring, where the particle is seen round the hole, and so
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
    }

    // Matter in orbit loses angular momentum to Viscosity round the nearer hole: its speed round that hole
    // falls by Viscosity of itself for each radian it turns, so it spirals in over 1 / (2 pi Viscosity)
    // turns, as gas in a disc does, whose tangled field this is: what the jets' field holds loses none.
    // Matter in orbit and in a jet is made anew past Jet Length, the one boundary of both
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
      if (length(at - hole) > s_jetLength * radius) {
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
    // Matter in orbit that the nearer hole holds (boundTo) is a disc's gas, as hot as a disc is at its
    // distance from that hole; what the jets' field holds, and what flies off for good (a jet's matter the
    // field let go, a torn star's that escapes), shines by its own motion alone
    if (orbiting && !tied && hasHole && s_heat > 0.0) {
      bool cooler = hasSecond && length(at - second) < length(at - hole);
      vec3 off = at - (cooler ? second : hole);
      vec3 beside = kept - (cooler ? vec3(s_companionVelX, s_companionVelY, s_companionVelZ) : holeSpeed);
      float holder = cooler ? secondRadius : heavy;
      if (boundTo(off, beside, holder, light, cooler ? secondSpin : spin)) shown *= heated(discHeat(length(off), holder), did.shift);
    }
    // and shifted by its own motion as the camera sees it, the speed it keeps (the flight's with it) and the
    // turn of space that carries it: the side of an orbit coming toward the camera bluer and brighter, the
    // side going away redder and dimmer, and all of it dimmed by the transverse shift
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
