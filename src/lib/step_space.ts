// The loop of the field's step, stepSpace, which field_step.ts joins: the holes are points of the scene and
// the camera sees each particle through its pose, which with 3D off is the pose with no turn. A law of the
// particles stands here. It is handed what the frame found of the gas (Gas of step_gas.ts) and a Stepped to
// fill (step_record.ts). The light the particle leaves in a ring and the light of its stroke are two blocks of
// its text that step_space_light.ts holds, the time a piece takes one that step_space_clock.ts holds, and the piece
// of a body both holes of a spinning pair pull one that step_space_whirl.ts holds, joined where they stand, and
// the end of a frame in the step of the newborn's past one that step_space_past.ts holds
import { SPACE_CLOCK_GLSL } from './step_space_clock'
import { SPACE_WHIRL_GLSL } from './step_space_whirl'
import { SPACE_LIGHT_GLSL, SPACE_RING_GLSL } from './step_space_light'
import { SPACE_PAST_GLSL } from './step_space_past'

// The loop's text: the frame's, or with `past` the step of the newborn's past's, whose frame ends by
// step_space_past.ts and goes on to the next step
export const spaceGlsl = (past: boolean) => `  // The loop in space: the black holes are points, gravity pulls along the true distance and ends at the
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
    bool outside = false;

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
    // Space grows between the flight's matter (Expansion), which carries it, at the pace of light along each hole's radius there
    // (Far Clock's share of it), and drags its speed before the loop (expand): what it left the field by is made anew, unless a horizon took it.
    // A lone still hole's well in the growing space (holeWell, by how far its turnaround radius stands past the photon sphere; none round a spin or a pair, E38) stands in its clocks and its light
    float lifts[2] = float[2](s_holeLift, 0.0);
    // Within its turnaround radius a lone still hole that pulls holds what keeps its speed in its static frame, which the growth pushes
    // out by H^2 r and does not carry (E40), handed over as it crosses (handOver, the frame on alpha's sign); past it space carries
    // matter in orbit too. A hole that pushes (Gravity 0 or below) has no turnaround radius and holds nothing: space carries all round it
    bool still = false;
    float pushed = 0.0;
    if (s_holeLift > 0.0 && inertial) {
      still = s_gravityStrength > 0.0 && length(at - hole) < (PHOTON_SPHERE + s_holeLift) * heavy / SHADOW_RADII;
      pushed = still ? s_expansion * s_expansion : 0.0;
      if (still != (drift.w < 0.0)) {
        drift.xyz = handOver(drift.xyz, at - hole, s_expansion * (at - vec3(0.0, 0.0, s_holeDepth)), heavy, s_holeLift, lightIn(worldPerPixel), still);
        drift.w = still ? -1.0 - alphaOf(drift.w) : alphaOf(drift.w);
      }
    }
    if (s_expansion != 0.0 && !still && (!orbiting || s_holeLift > 0.0)) {
      bool left = expand(at, drift.xyz, s_speed * max(place.w, 0.0),
        mix(1.0, (hasHole ? shellPace(at - hole, heavy, lifts[0]) : 1.0) * (hasSecond ? shellPace(at - second, secondRadius, lifts[1]) : 1.0), s_farClock), hole, heavy, hasHole ? lifts[0] : 0.0);
      outside = left && !orbiting;
    }
    // Matter in orbit feels the holes at any distance: the reach is the flight's cut
    float reach = orbiting ? 1.0e18 : s_gravityReach * worldPerPixel;
    float secondReach = orbiting ? 1.0e18 : reach * s_companionRadius / max(s_holeRadius, 0.000001);
    float orbitScale = orbiting ? 0.0 : s_orbitalStrength * 0.02;
    vec3 swirl = vec3(s_swirlX, s_swirlY, s_swirlZ);
    float light = lightIn(worldPerPixel);
    // The flight is the motion of the camera's and the holes' frame through the matter, so a change of it since
    // the field's last step is that frame's acceleration: what keeps its speed feels it at once as the same push,
    // the flight's matter, matter in orbit, a torn star's and what the magnetic field holds alike, already in the
    // speed its record keeps (flightPush, which main calls before the loop); at Inertia 0 it is the new flight's
    vec3 kept = inertial ? drift.xyz : flow;
    // The holes as a list, the main one first: each pulls from its place as a hole whose shadow, the measure of its
    // mass, is that wide, out to its reach, and spins at its chi about its axis as the axis stands in the scene (its
    // y runs down and its z away from the camera). With gravity off or pushing nothing spins: the turn of space is
    // the pull's, as Frame Drag's gate has it. A loop over them runs to "holes", a number the compiler is not told:
    // a loop of a count it knows it writes out once a pass, and each pass of the four below took a copy of Kerr's
    // law, which doubled what the card's compiler worked through (docs/step_cost.md, "Kerr's law written out once")
    int holes = hasSecond ? 2 : 1;
    vec3 spinFirst = vec3(s_spinRight, -s_spinUp, -s_spinToward);
    vec3 spinSecond = vec3(s_companionSpinRight, -s_companionSpinUp, -s_companionSpinToward);
    // A pair moves through the frame: each round takes the holes where they stand then (pairAt), from the frame's
    // start, and the exact pair's field takes their speeds and accelerations there, and their spins
    PairTurn turn = pairTurn(hole, second, vec3(s_holeVelX, s_holeVelY, s_holeVelZ), vec3(s_companionVelX, s_companionVelY, s_companionVelZ), spinFirst, spinSecond, vec2(heavy, secondRadius), s_frameScale);
    Pair pair = pairAt(turn, s_frameScale);
    vec3 centres[2] = vec3[2](hasSecond ? pair.first : hole, pair.second);
    float shadows[2] = float[2](heavy, secondRadius);
    float reaches[2] = float[2](reach, secondReach);
    bool turns = s_gravityStrength > 0.0 && light > 0.0;
    float spins[2] = float[2](turns ? length(spinFirst) : 0.0, turns && hasSecond ? length(spinSecond) : 0.0);
    vec3 axes[2] = vec3[2](spins[0] > 0.0 ? spinFirst / spins[0] : vec3(0.0), spins[1] > 0.0 ? spinSecond / spins[1] : vec3(0.0));
    // The jets' field round the main hole holds matter in orbit where the simulation's flow carries it (jetHolds),
    // in the hole's own frame, about the axis the disc turns about, the way it turns: "tied" is whether it held this
    // particle at the piece before. Its table counts lengths in the hole's G M / c^2, half its Schwarzschild radius
    bool magnetic = jet_on > 0.0 && orbiting && hasHole;
    bool tied = magnetic && place.w <= LINE_PLACE;
    vec3 holeSpeed = vec3(s_holeVelX, s_holeVelY, s_holeVelZ);
    vec3 jetAxis = swirl * s_orbitSense;
    float gravitational = 0.5 * heavy / SHADOW_RADII;

    // The frame is stepped in pieces, each a half kick, the move at the speed it leaves, and a half kick with the pull where the move
    // ended, which is the pull the next piece starts from: so each round of the loop works the pull out once, closes the piece before
    // and opens the next, and a round after the last piece only closes it. The pull is along the radius and leaves the angular momentum
    // as it was, so relativity's factor, worked out with the pull, serves both kicks. What keeps its speed takes pieces whose own time
    // carries it no farther than FIELD_PIECE of the geometric mean of its distance from the hole and its room (fieldRoom: its distance
    // from the horizon round a spinning hole and round a still one while Far Clock slows its clock, else its distance), so a close pass
    // is a curve and not a polygon that flings it out: a chord's sagitta, (chord)^2 / 8 r, stays the same share of the room near a
    // horizon as far out. Round a spinning hole the room bounds its move along the radius too, over which the hole's turn of it grows as
    // 1 / Delta (in the pair's metric the room bounds it any way). The bound is on its own time, in which it moves, and the far time a
    // piece takes is that time over its clock's pace, taken in the tortoise radius (ownSpan: step_space_clock.ts), so a fall ends in the
    // far camera's time with no room to bound it: far time bounded as its own cut a frame short. A frame takes FIELD_STEPS pieces at
    // most for each 60 Hz frame it is long (pieces), so a longer frame, of which the card draws fewer a second, is stepped as finely,
    // and the last piece takes what is left of it (rushed tells how much past its bound); what keeps no speed takes the frame whole.
    // Away from every hole's reach its clock is slowed by its speed alone, which Gravity Reach does not cut (special relativity): the
    // far camera's time passes sqrt(1 + u^2) times its own, so a speed u by its own clock carries it u / sqrt(1 + u^2) of light's way
    // a frame, never as far; ownClock says the same within a reach. So at Far Clock 1 no particle outruns light.
    // Round a hole that spins the law is Kerr's geodesic (step_kerr.ts, kerr_orbit.ts): in the time s, ds =
    // (r^2 / Sigma) dtau, the speed kept moves the place straight, the hole pulls along its radius and along its
    // axis, and turns the place and the speed kept together about its axis, a transport that is no force and gives
    // nothing angular momentum to keep. All three ask the body's constants (kerrHeld), which a piece holds from
    // where it opens to where it closes: so held, the pull is a potential's and the leapfrog keeps Carter's torus.
    // A piece closes with the constants it opened with, and the next opens with those of the body as the closing
    // kick left it; one set of constants for both kicks of a round made the step a first order one. The orbiting
    // stars keep the same order of things, which pnpm test holds to the geodesic followed directly as a leapfrog
    // of the second order (scripts/laws/kerr_matter.mjs). A hole that does not spin pulls by Schwarzschild's term
    // alone (wellPull), which needs no constants, so one pull serves a round's two kicks. Frame Drag multiplies the
    // hole's turn of space and the push it gives what moves through it, Drag Falloff steepens both by its powers of
    // the distance (0 nature's), and Relativity takes its share of the rest the spin adds and of Schwarzschild's.
    // "carried" is how far the turn of space took the particle, for its light, and "lived" the time its own clock counted
    float capture = s_captureRadius * worldPerPixel;
    float secondCapture = s_companionCapture * worldPerPixel;
    // Two holes at Pull Falloff 2, Relativity 1 and Gravity 1, and where one spins at Frame Drag 1 and Drag Falloff 0: within both
    // reaches a body moves on the geodesic of their metric (pairClosed, step_pair.ts), each hole 2 G M / c^2 across by its pull, read no
    // nearer than its capture radius nor PAIR_FLOOR of its horizon (units.ts): held nearer, and one that spins takes a body there (captures)
    bool exactPair = hasSecond && s_relativity == 1.0 && s_gravityFalloff == 2.0 && s_gravityStrength == 1.0 && light > 0.0 &&
      (spins[0] + spins[1] == 0.0 || (s_frameDrag == 1.0 && s_dragFalloff == 0.0));
    vec2 pairRs = vec2(2.0 * pullAt(1.0, heavy, worldPerPixel), 2.0 * pullAt(1.0, secondRadius, worldPerPixel)) / max(light * light, 0.000001);
    vec4 pairSizes = vec4(pairRs, max(vec2(capture, secondCapture), PAIR_FLOOR * pairRs * vec2(kerrHorizon(spins[0]), kerrHorizon(spins[1]))));
    float captures[2] = float[2](exactPair && spins[0] > 0.0 ? pairSizes.z : capture, exactPair && spins[1] > 0.0 ? pairSizes.w : secondCapture);
    vec3 carried = vec3(0.0);
    float lived = 0.0;
    bool nearMain = false;
    bool nearSecond = false;
    int taken = 0;
    float left = s_frameScale;
    // Where the last move started, Expansion's carry in the first round, and the half kick that closes it
    vec3 moveFrom = was;
    float closeSpan = -1.0;
    // Per spinning hole while a piece is open: whether the hole opened it, the body's constants it opened with,
    // and the piece's turn about the hole's axis; and the piece's length in s
    bool opened[2] = bool[2](false, false);
    vec4 held[2] = vec4[2](vec4(0.0), vec4(0.0));
    float turning[2] = float[2](0.0, 0.0);
    float spanS = 0.0;
    vec3 turnOpen = vec3(0.0);
    // Where both holes of a spinning pair pull it the speed it keeps is counted beside space's own, w = u + b T
    // (pairWhirled; "beside" says that kept is w), and a piece rides space's velocity where it opens, a rigid
    // motion turning at "turnedBy", which took it round by "rode"; the pair's field where the round stands: b,
    // N^2, the turn of space and the space's rows
    bool beside = false;
    vec3 rode = vec3(0.0), turnedBy = vec3(0.0), carry = vec3(0.0), turnHere = vec3(0.0), hx = vec3(0.0), hy = vec3(0.0), hz = vec3(0.0);
    float lapse = 1.0;
    int pieces = int(ceil(float(FIELD_STEPS) * max(s_frameScale, 1.0)));
    for (int i = 0; i <= pieces; i++) {
      // A horizon takes what the last move carried within it, as it ran past the hole that moved meanwhile: the
      // nearest the move came to its centre, so nothing steps over one, and it is put where the move met its sphere
      vec3 stood[2] = centres;
      if (hasSecond) { pair = pairAt(turn, left); centres = vec3[2](pair.first, pair.second); }
      // (a whirled piece rode space's rigid motion round the hole, which keeps its distance: its move is tested
      // from where that turn alone would have put its start)
      bool rodeIt = rode != vec3(0.0);
      vec3 fromMain = rodeIt ? centres[0] + turnAbout(moveFrom - stood[0], normalize(rode), length(rode)) : moveFrom + centres[0] - stood[0];
      vec3 fromSecond = rodeIt ? centres[1] + turnAbout(moveFrom - stood[1], normalize(rode), length(rode)) : moveFrom + centres[1] - stood[1];
      rode = vec3(0.0);
      float metMain = hasHole ? horizonMet(fromMain, at, centres[0], captures[0]) : -1.0;
      float metSecond = hasSecond ? horizonMet(fromSecond, at, centres[1], captures[1]) : -1.0;
      if (metMain >= 0.0 || metSecond >= 0.0) {
        bool byFirst = metSecond < 0.0 || (metMain >= 0.0 && metMain <= metSecond);
        taken = byFirst ? 1 : 2;
        at = mix(rodeIt ? (byFirst ? fromMain : fromSecond) : moveFrom, at, byFirst ? metMain : metSecond);
        break;
      }

      // A spinning hole turns the place and the speed kept by the whole of the piece's turn (turning, which the
      // piece's clock found where it read its pace). A turn about an axis through the hole and the straight move
      // commute, so the turn is taken here, once the move was tested against the horizons, as near the hole as it
      // leaves it
      for (int k = 0; k < holes; k++) {
        if (!opened[k]) continue;
        vec3 from = at - centres[k];
        vec3 swept = turnAbout(from, axes[k], turning[k]);
        carried += swept - from;
        at = centres[k] + swept;
        if (inertial) kept = turnAbout(kept, axes[k], turning[k]);
      }

      // Where the jets' field holds it (sigma above 1, or below it the table's gas that leaves for good, or
      // past the table's reach on a line it held it to), the field moves it at the gas's speed there, by the
      // far camera's clock, with nothing of its own: the table's speed holds the pull, the turn of space and
      // the field's push already. A piece carries it no farther than FIELD_PIECE of its distance from the
      // hole. Matter nearer a second hole is that hole's
      if (magnetic) {
        vec3 from = at - centres[0];
        vec3 own = kept - holeSpeed;
        vec3 moving;
        bool nearerSecond = hasSecond && dot(at - centres[1], at - centres[1]) < dot(from, from);
        if (!nearerSecond && jetHolds(from, jetAxis, gravitational, light, tied, own, moving)) {
          tied = true;
          nearMain = true;
          kept = own + holeSpeed;
          beside = false;
          if (left <= 0.0) break;
          moving += holeSpeed;
          float piece = left;
          float bound = FIELD_PIECE * length(from) / max(length(moving), 0.000001);
          if (i < pieces - 1) piece = min(left, bound);
          else rushed = max(left - bound, 0.0);
          moveFrom = at;
          at += moving * piece;
          // What it lets go of keeps the speed it had, with no half kick owed it, and no piece of a spinning
          // hole is open
          closeSpan = -1.0;
          opened[0] = false;
          opened[1] = false;
          lived += piece;
          left -= piece;
          continue;
        }
        tied = false;
      }

      // What the holes do to it where it stands: the pull along the distance and Orbital Force's medium, moving
      // with the flight and turning round the swirl's axis at s_swirlSpeed of the pull's circular rate, drawing a
      // body toward it at Orbital Force / 50 of that rate (kickOver), the same at both kicks; a spinning hole's pull with the constants the piece opened with,
      // which closes it, and with it the push its turning space gives what moves through it, out for what goes
      // round with the turn and in for what goes against it; and round a spinning hole how fast s runs against
      // its own clock, Sigma / r^2 (sPace), which what is no pull of a spinning hole ("force") is counted in,
      // being per the particle's own time
      vec3 force = vec3(0.0);
      float swirlRate = 0.0;
      vec3 swirlAim = vec3(0.0);
      float circlings[2] = float[2](0.0, 0.0);
      vec3 closeForce = vec3(0.0);
      float sPace = 1.0;
      float nearest = 1.0e18, room = 1.0e18, wide = 1.0e18; vec3 toward = vec3(0.0);
      bool by[2] = bool[2](false, false);
      bool paired = exactPair && dot(at - centres[0], at - centres[0]) < reach * reach && dot(at - centres[1], at - centres[1]) < secondReach * secondReach;
      for (int k = 0; k < holes; k++) {
        if (k == 0 ? !hasHole : !hasSecond) continue;
        vec3 from = at - centres[k];
        float distSq = dot(from, from);
        if (distSq >= reaches[k] * reaches[k]) continue;
        float away = sqrt(max(distSq, 1.0));
        by[k] = true;
        float space = fieldRoom(away, paired ? (k == 0 ? pairSizes.z : pairSizes.w) : captures[k], shadows[k] / SHADOW_RADII, spins[k], s_farClock);
        wide = min(wide, paired ? (spins[k] > 0.0 ? space : away) : sqrt(space * away)); if (!paired && spins[k] <= 0.0) space = away;
        nearest = min(nearest, away); if (space < room) { room = space; toward = from / away; }
        // Each hole's own term takes the angular momentum about it, which a second hole's pull turns, and keeps
        // no energy round two: the exact pair takes the metric's geodesic in its place (below), and with it a spin's
        // law (Kerr's in the metric, E18); a pair off nature's knobs keeps it
        vec3 momentum = cross(from, kept);
        float pull = pullAt(away, shadows[k], worldPerPixel) * wellPull(dot(momentum, momentum), away, light) / away;
        if (orbitScale != 0.0) streamOf(from, pullAt(away, shadows[k], worldPerPixel) / away, orbitScale, swirl, swirlRate, swirlAim, circlings[k]);
        if (spins[k] > 0.0 && !paired) {
          float lean = 0.5 * spins[k] * (shadows[k] / SHADOW_RADII) * dot(from, axes[k]) / (away * away);
          sPace *= 1.0 + s_relativity * lean * lean;
          float push = inertial ? dragAt(away, shadows[k]) * (1.0 + s_dragFalloff / 3.0) : 0.0;
          if (opened[k]) closeForce += spunPull(from, away, axes[k], spins[k], held[k], shadows[k] / SHADOW_RADII, push, pullAt(away, shadows[k], worldPerPixel) / away);
        } else if (!paired) force -= lifts[k] > 0.0 && !still ? comovingPull(from, away, kept, pullAt(away, shadows[k], worldPerPixel) / away, pull, comoving(from, shadows[k], lifts[k]), light) : from * (pull - pushed);
      }
      swirlRate *= sPace;
      swirlAim *= sPace;
      vec3 shut = closeSpan < 0.0 ? vec3(1.0, 0.0, 0.0) : kickOver(closeSpan, orbiting, swirlRate);
      // Where a hole of the pair spins or moves, the pair's field where the round stands and the rate of w in it: the speed
      // kept is made w as it comes into both holes' reach (at its first round by its momentum where the pair stood, made or last stepped there), and u again as it leaves
      bool whirled = paired && pairWhirls(pair);
      if (whirled || beside) {
        vec3 pull = pairWhirl(at, kept, whirled && inertial && !beside, i == 0 && (s_pairStood > 0.5 || float(gl_VertexID) >= s_newbornFrom), shut, flow,
          force + swirlAim, turnedBy, pair, pairSizes, light, holes, whirled ? holes : 0, carry, lapse, turnHere, hx, hy, hz);
        if (!whirled) kept -= carry * pairOwnTime(kept, hx, hy, hz, lapse, light);
        beside = whirled && inertial;
        force += pull;
      } else if (paired) force += pairClosed(at, kept, shut, flow, force + swirlAim, pair, pairSizes, light, holes);
      if (!whirled) turnedBy = vec3(0.0);
      bool byMain = by[0];
      bool bySecond = by[1];
      if (outside || (left <= 0.0 && !inertial)) break;

      // Gas pushes from where it is dense to where it is thin (Pressure)
      if (byMain && gas.grade != vec2(0.0)) force += gasPush(gas, at - centres[0], radius);
      nearMain = nearMain || byMain;
      nearSecond = nearSecond || bySecond;

      // The half kick that closes the piece before, with the pull where it ended; what it keeps of its speed
      // beside the flight's, the flight makes up (Inertia below 1)
      kept = closeSpan < 0.0 ? kept * shut.x + flow * shut.y + (force * sPace + closeForce + swirlAim) * shut.z :
        streamKick(kept, flow, force * sPace + closeForce + swirlAim, closeSpan, orbiting, swirlRate, turnOpen);
${past ? SPACE_PAST_GLSL : '      if (left <= 0.0) break;\n'}      // The stream's turn of the piece this round opens, per its time s (step_stream.ts)
      turnOpen = inertial && swirlRate > 0.0 ? streamTurn(at, centres, circlings, holes, orbitScale, swirl, kept, swirlRate) * (sPace * sPace) : vec3(0.0);

      // A spinning hole opens the next piece with the body's constants as the kick left it: its pull, and the
      // speed its turn carries the body round at where the piece starts, which bounds the piece
      vec3 openForce = vec3(0.0);
      float turnSpeed = 0.0;
      for (int k = 0; k < holes; k++) {
        opened[k] = by[k] && spins[k] > 0.0 && !paired;
        if (!opened[k]) continue;
        vec3 from = at - centres[k];
        float away = max(length(from), 1.0);
        float schwarzschild = shadows[k] / SHADOW_RADII;
        float drag = dragAt(away, shadows[k]);
        vec3 there = from / schwarzschild;
        held[k] = kerrHeld(there, kept / light, axes[k], spins[k]);
        openForce += spunPull(from, away, axes[k], spins[k], held[k], schwarzschild, inertial ? drag * (1.0 + s_dragFalloff / 3.0) : 0.0, pullAt(away, shadows[k], worldPerPixel) / away);
        vec2 turn = kerrTurn(there, axes[k], spins[k], held[k]);
        turnSpeed += abs(drag * turn.x + s_relativity * turn.y) * (light / schwarzschild) * length(cross(axes[k], from));
      }

${SPACE_WHIRL_GLSL}${SPACE_CLOCK_GLSL}      // The half kick that opens it, then the move at the speed that kick leaves; what keeps no speed is moved
      // by the flight and the push alone (Inertia 0)
      vec3 moving = streamKick(kept, flow, force * sPace + openForce + swirlAim, 0.5 * spanS, orbiting, swirlRate, turnOpen);
      moveFrom = at;
      at += comovingMove(streamMove(moving, turnOpen, spanS), at - centres[0], shadows[0], hasHole && !still ? lifts[0] : 0.0);
      if (inertial) kept = moving;
      closeSpan = 0.5 * spanS;
      turning[0] = middle[0] * piece;
      turning[1] = middle[1] * piece;
      lived += span;
      left -= piece;
    }
    // What it kept beside space's own is its own speed again where the frame ends
    if (beside) kept -= carry * pairOwnTime(kept, hx, hy, hz, lapse, light);
    // What its speed carried out of the field is made anew too, unless a horizon took it on the way: past the
    // camera, or past the far end going away (a flight away from the camera, matter a hole flung back)
    if (at.z <= 0.0 || (at.z > s_farZ && kept.z > 0.0)) outside = true;
    // and out of its side, or through a shrinking space's horizon (leftSpace); expand says what else left under Expansion
    if (!orbiting && leftSpace(at, hole, kept, hasHole, heavy)) outside = true;
    if (outside && taken == 0) {
      did.reborn = 1;
      return;
    }

${SPACE_RING_GLSL}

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
    // However slow, the speed is kept: a body at rest in a pull falls. A floor that let go of a speed under a
    // hundredth of a unit a second froze what stood where the pull gives less than that a frame, and by the
    // frame's length: the far end of Size 44 at Depth 0 stood still at 60 Hz and fell at 10 Hz (docs/scene.md,
    // "The field is born as the stream")
    if (inertial) drift.xyz = kept;

    // Its stroke, from where it stood through the camera of the frame before to where it stands through this
    // one, and its own move on the screen
    vec3 seenTo;
    if (!seenStroke(was, at, did, seenTo)) return;

${SPACE_LIGHT_GLSL}
  }
`
