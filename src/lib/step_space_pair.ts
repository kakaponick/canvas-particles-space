// The crossing between the pair's metric and each hole's own law in the field's loop in space (stepSpace,
// step_space.ts; the second hole's file of docs/scene.md, "The field of two holes"): blocks of stepSpace's text, which step_space.ts
// and step_space_clock.ts join where they stand, so the step's text is the one the loop would hold whole, and the
// functions a round of the loop asks, pairOwnFloor and a moving hole's own frame, which step_pair.ts joins after pairWhirls.
// The pair's metric is read no nearer than its floor, PAIR_FLOOR of each horizon (units.ts, which says why
// precision holds it there). Inside either floor a body moves by the hole's own law, its pull by its own clock,
// which knows no horizon, and its far clock by the tortoise radius (ownClock, ownSpan), with the other's pull beside
// it as round a pair off nature's knobs, until the horizon takes it where its light is lost (leastCapture): so a
// fall from the floor takes the far camera's time of the hole's own geodesic. Round a still pair that law stands
// in the coordinates, whose frame is the holes' (E31), and its speed needs no carrying across the sphere: both laws
// keep the place's rate by the body's own clock in the same coordinates. Round a moving pair the metric near a hole
// alone is the hole's own boosted to its velocity (E36), whose geodesic in the hole's own frame is Schwarzschild's,
// so inside a moving hole's floor, read in that frame, the body moves there (E67): its place in the frame, carried
// with the hole, its speed kept its own u' there, its 4-velocity (c T, u) boosted in as it crosses, T the pair's
// own (pairOwnTime), and out again with the hole's own clock, its far clock gamma (dt' + beta . dx' / c), and the
// other's pull beside it less the hole's own fall, which the frame shares. Near the horizon the coordinates' u
// grows as gamma beta c dt' / dtau and two speeds of the frame give one u (-g_00 is below 0 within beta^2 r_s of a
// horizon), so the speed is kept in the frame from frame to frame, the sign of its alpha saying so (drift.w below
// 0, which round a pair says nothing else: no still hole of a growing space stands in one). A body that keeps no
// speed of its own (Inertia below 1) moves inside a moving floor by the hole's own law in the coordinates, as round a pair off nature's knobs.
// Round a pair one of whose holes spins (E66) the same holds inside either floor, a still hole's frame being the
// coordinates': near a spinning hole alone the metric is Kerr's, whose geodesic is the step's Kerr law, so inside
// its floor the body moves by that law in the hole's frame (its constants, pull, turn about the axis and clock,
// step_kerr.ts), keeping Kerr's w there, which its u' and dt' / dtau give as it crosses (kerrBeside) and give back
// as it leaves (kerrMotion, kerrClock), and the hole takes it where its light is lost (leastCapture, its capture
// radius), not at the floor. Held at the floor, Kerr's field kept bodies circling there where Kerr has no circle
// that holds (5 of 1 500 first particles round a second hole spinning at 0.998).
// The other hole's pull inside a floor is Schwarzschild's, its spin's terms left out: a simplification, taken on
// the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is taken as recommended),
// 13.12.2026, E66 of docs/physics_plan.md. What it leaves out: the other hole's turn of space and its spin's share
// of its pull at the body, some 3 a v / d of that pull (a its Kerr a, v the body's speed, d its distance, in its
// r_s and light's speed), the pull itself (r / d)^2 of the own hole's at r from that one: worked out, not measured,
// some 1e-4 of the own pull at the floor at the default Distance 8 (21 r_s) with the other hole at 0.998. Where it
// stops holding: as Distance falls toward the holes' meeting, below some 2 radii, where the pair's metric is past
// its own order too. What nature's law would cost: the other hole's constants, held and turned, carried through
// the floor's loop beside the own hole's, a second copy of Kerr's law in that loop's text and its cold compile.

import { SPACE_OWN_CLOCK_GLSL } from './step_space_clock'

// The block before the loop: the capture radii, whether the pair's metric holds (exactPair), each hole's size and
// floor (pairSizes) and the sphere each takes a body at (captures, its capture radius, spinning or not: E66); and
// the hole of a pair that moves or spins in whose own frame it moves (ownHole, -1 for none). While it moves there its place "at" is its place in that frame, from the hole, and where
// its last move started (moveFrom) too, and its rounds are the floor's loop's (SPACE_OWN_LOOP_GLSL), after the loop
// of every other body, which holds of the frame only the round a body comes in by (E68): a body that starts the
// frame there skips that loop, and one that comes into a floor leaves it at the round it crosses
// (SPACE_OWN_HAND_GLSL). Where a body no longer stands inside its floor as the frame starts (a setting changed since
// the frame before) it moves in the coordinates from there; inside the floor's loop it stays in the frame till the
// frame ends, as no geodesic of the hole's leaves a floor inside its sphere of light, 1.5 of its horizon.
// What a loop's text reads after the loop stands live through all of it, so the floor's loop reads nothing the loop
// before leaves dead: the defaults' step at E67, which spread the frame's text through that loop, took 1.124 of
// the step before it, and fxc's most live inside the loop 390 components against 384; the floor's loop so
// written, 387 and 1.037 (docs/step_cost.md, E67's floor)
export const SPACE_PAIR_GLSL = `    float capture = s_captureRadius * worldPerPixel;
    float secondCapture = b_capture(1) * worldPerPixel;
    // Two holes at Pull Falloff 2, Relativity 1 and Gravity 1, and where one spins at Frame Drag 1 and Drag Falloff 0: within both
    // reaches a body moves on the geodesic of their metric (pairClosed, step_pair.ts), each hole 2 G M / c^2 across by its pull, read no
    // nearer than its capture radius nor PAIR_FLOOR of its horizon (units.ts): held nearer, and inside a floor the hole's own law moves it
    bool exactPair = hasSecond && s_gravityRelativity == 1.0 && s_gravityFalloff == 2.0 && s_gravityStrength == 1.0 && light > 0.0 &&
      (spins[0] + spins[1] == 0.0 || (s_frameDrag == 1.0 && s_frameDragFalloff == 0.0));
    vec2 pairRs = vec2(2.0 * pullAt(1.0, heavy, worldPerPixel), 2.0 * pullAt(1.0, secondRadius, worldPerPixel)) / max(light * light, 0.000001);
    vec4 pairSizes = vec4(pairRs, max(vec2(capture, secondCapture), PAIR_FLOOR * pairRs * vec2(kerrHorizon(spins[0]), kerrHorizon(spins[1]))));
    float captures[2] = float[2](capture, secondCapture);
    // (in a hole's own frame where it kept its speed there: E67, E66)
    int ownHole = hasSecond && inertial && drift.w < 0.0 ? (dot(at - centres[1], at - centres[1]) < dot(at - centres[0], at - centres[0]) ? 1 : 0) : -1;
    if (ownHole >= 0) at = ownPlace(at - centres[ownHole], ownBoostOf(pair, ownHole, light));
    if (ownHole >= 0) {
      vec3 labAt = pairLab(at, pair, ownHole, light);
      bool paired = false;
      int ownNow = -1;
      if (exactPair) ownNow = pairOwnFloor(labAt, pair, pairSizes, vec2(reach * reach, secondReach * secondReach), light, inertial, paired);
      if (ownNow != ownHole) {
        // Its speed in the coordinates from u' and dt' / dtau in the frame; round a spinning hole those of the w it kept
        // there (kerrMotion, and kerrClock's pace with its constants: E66)
        float schwarzschild = shadows[ownHole] / SHADOW_RADII;
        vec3 own = kept;
        vec4 constants = vec4(0.0);
        float time;
        if (spins[ownHole] > 0.0) {
          constants = kerrHeld(at / schwarzschild, kept / light, axes[ownHole], spins[ownHole]);
          own = kerrMotion(at, kept, constants.x, axes[ownHole], spins[ownHole], schwarzschild, light);
          time = 1.0 / kerrClock(at / schwarzschild, axes[ownHole], spins[ownHole], constants).x;
        } else time = 1.0 / ownClock(at, length(at), shadows[ownHole], kept, light, 0.0);
        // and the root of the coordinates' clock it leaves on, which its first round reads off its alpha (E49)
        drift.w = alphaOf(drift.w) + (ownRootOther(at, kept, spins[ownHole] > 0.0 ? constants.x : (1.0 - schwarzschild / max(length(at), schwarzschild)) * time,
          spins[ownHole], schwarzschild, ownBoostOf(pair, ownHole, light), light) ? ROOT_WORD : 0.0);
        kept = labSpeedOf(own, time, ownBoostOf(pair, ownHole, light), light);
        at = labAt;
        ownHole = -1;
      }
    }
`

// Whether the round's place is inside the floor of a hole of a pair that moves or spins (ownHole, -1 for none), and
// whether it moves on the pair's metric (paired). Coming in (entering), the round's place stays the coordinates' until
// the floor's loop takes it up: the hole's own place in its frame is laid where the holes' loop reads it, and its
// speed is handed over where the pair's field gives its T (the whirl's block of the loop), the hole's boost read again
// there, its dt' / dtau left in lapse, which the loop's text reads after it only for a body beside space's own, for
// the floor's loop to make Kerr's w of round a spinning hole (E66), so the round carries nothing of the frame through
// the pair's field. (A call that the defaults do not ask stands in an if, never as an arm of a ?:, which Direct3D works out both arms of)
export const SPACE_OWN_FLOOR_GLSL = `      bool paired = false;
      if (exactPair) ownHole = pairOwnFloor(at, pair, pairSizes, vec2(reach * reach, secondReach * secondReach), light, inertial, paired);
      bool entering = ownHole >= 0;
`

// Come into a floor, it leaves the loop with the round's push (the other hole's pull at the speed it came with),
// its place the coordinates', and the floor's loop goes on from this round. The round and the push ride in what the
// loop's text reads after it already, so they hold no more of the card through the loop: the round in "taken",
// below 0 (-1 - the round), and the push in "carry", the pair's b, which a body that keeps its speed in a hole's frame no longer asks
export const SPACE_OWN_HAND_GLSL = `      if (entering) {
        taken = -1 - i;
        carry = force;
        break;
      }
`

// The floor's loop: the rounds of a body inside the floor of a hole of a pair that moves or spins, in that hole's own
// frame (E67, E66), after the loop of every other body (SPACE_PAIR_GLSL says why). In the step of the newborn's past
// it ends the frame as the frame's step does, and main takes the next step (step_space_past.ts goes on in the loop
// only from the coordinates: carried on from a floor, the place in the frame was tested and stroked as the
// coordinates', and kept so where the pair stands again as the step starts, which main lays in the frame anew, E68).
// A round is the loop's own as it runs there: the horizon it meets, read in the frame (the other's, which no move
// inside a floor comes near, is not read); each hole's pull and Orbital Force's medium where it stands, the other's at
// its place in the coordinates; the hole's own pull, by its own clock at the speed kept there, the other's beside it
// less the hole's own fall, which the frame shares; the gas, the kicks, the stream's turn and the clock
// (SPACE_OWN_CLOCK_GLSL). The pair's metric is not read. Round a spinning hole its own law is the step's Kerr law in
// the frame, as round a hole alone (step_space.ts): a piece opens with the body's constants as the kick before left
// it (ownHeld), closes with their pull, and turns the place and the speed kept about the axis by its turn
// (ownTurning); s runs at Sigma / r^2 of its own time (sPace), in which what is no pull of the hole's is counted; its
// speed kept is Kerr's w, made from u' and dt' / dtau as it comes in (kerrBeside), whose constants close the piece it
// came in by. A round handed on from the loop before takes up its push and its place in the coordinates.
// Round a hole spinning past some 0.96 the floor lies outside the prograde circle of its light (0.558 r_s against
// 0.536 at 0.998), and a body that came in prograde can climb out of the floor within the frame; it moves by the
// hole's own law in its frame till the frame ends, as every body of this loop does, and on the pair's metric from the
// next. A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision
// is taken as recommended), 13.12.2026, E66 of docs/physics_plan.md. What it leaves out: for the rest of that frame,
// the terms the pair's metric shares beyond each hole's own (Einstein, Infeld and Hoffmann's, some r_s1 r_s2 / (r d)
// of the lapse) and the other's spin, where the body stands just outside the floor and the own hole's field is all
// but the whole. Where it stops holding: a spin past 0.96 of a hole of a pair on its metric, a body that turns
// between the prograde circle of light and the floor. What nature's law would cost: the floor tested at each round
// of this loop and the body handed back to the pair's metric, a third loop after this one, holding the pair's whirl
// written again, or this loop's text spread back through the loop of every other body, which E68 took out of it for
// the defaults' 1.124 of the step
export const SPACE_OWN_LOOP_GLSL = `    if (ownHole >= 0) {
      bool handed = taken < 0;
      int from = handed ? -1 - taken : 0;
      taken = 0;
      moveFrom = at;
      opened = bool[2](false, false);
      // Round a spinning hole (E66): its Schwarzschild radius and axis, and while a piece is open whether the hole
      // opened it, the constants it opened with and its turn
      bool spunOwn = spins[ownHole] > 0.0;
      float schwarzschild = shadows[ownHole] / SHADOW_RADII;
      vec3 axis = axes[ownHole];
      bool ownOpened = false;
      vec4 ownHeld = vec4(0.0);
      float ownTurning = 0.0;
      for (int i = from; i <= pieces; i++) {
        if (!handed) {
          pair = pairAt(turn, left);
          centres = vec3[2](pair.first, pair.second);
          float met = horizonMet(moveFrom, at, vec3(0.0), captures[ownHole]);
          if (met >= 0.0) {
            taken = ownHole + 1;
            at = pairLab(mix(moveFrom, at, met), pair, ownHole, light);
            ownHole = -1;
            break;
          }
          if (magnetic) tied = false;
          // (the turn of the piece about the axis, once the move was tested against the horizon)
          if (ownOpened) {
            at = turnAbout(at, axis, ownTurning);
            kept = turnAbout(kept, axis, ownTurning);
          }
        }
        vec4 ownBoost = ownBoostOf(pair, ownHole, light);
        vec3 labAt = at;
        if (handed) at = ownPlace(at - centres[ownHole], ownBoost);
        else labAt = pairLab(at, pair, ownHole, light);
        if (handed && spunOwn) {
          kept = kerrBeside(at, kept, lapse, axis, spins[ownHole], schwarzschild, light);
          ownHeld = kerrHeld(at / schwarzschild, kept / light, axis, spins[ownHole]);
          ownOpened = true;
        }
        vec3 force = vec3(0.0);
        vec3 closeForce = vec3(0.0);
        float swirlRate = 0.0;
        vec3 swirlAim = vec3(0.0);
        float circlings[2] = float[2](0.0, 0.0);
        float sPace = 1.0;
        float nearest = 1.0e18, room = 1.0e18, wide = 1.0e18; vec3 toward = vec3(0.0);
        bool by[2] = bool[2](false, false);
        for (int k = 0; k < holes; k++) {
          bool ownIt = k == ownHole;
          vec3 from = ownIt ? at : labAt - centres[k];
          float distSq = dot(from, from);
          if (distSq >= reaches[k] * reaches[k]) continue;
          float away = sqrt(max(distSq, 1.0));
          by[k] = true;
          float space = fieldRoom(away, captures[k], shadows[k] / SHADOW_RADII, spins[k], s_gravityFarClock);
          wide = min(wide, sqrt(space * away)); if (spins[k] <= 0.0) space = away;
          nearest = min(nearest, away); if (space < room) { room = space; toward = from / away; }
          if (orbitScale != 0.0) streamOf(from, pullAt(away, shadows[k], worldPerPixel) / away, orbitScale, swirl, swirlRate, swirlAim, circlings[k]);
          if (ownIt) continue;
          vec3 momentum = cross(from, kept);
          float pull = pullAt(away, shadows[k], worldPerPixel) * wellPull(dot(momentum, momentum), away, light) / away;
          force -= k == 0 && pushed < 0.0 ? comovingPull(from, away, kept, pullAt(away, shadows[k], worldPerPixel) / away, pull, comoving(from), light) : from * (pull - pushed);
        }
        if (handed) force = carry;
        handed = false;
        // The hole's own pull: round a spinning hole Kerr's with the constants the piece opened with, which closes it,
        // and the push of its turning space, s's pace its Sigma / r^2; else Schwarzschild's by its own clock
        {
          float away = max(length(at), 1.0);
          if (spunOwn) {
            float lean = 0.5 * spins[ownHole] * schwarzschild * dot(at, axis) / (away * away);
            sPace = 1.0 + s_gravityRelativity * lean * lean;
            if (ownOpened) closeForce = spunPull(at, away, axis, spins[ownHole], ownHeld, schwarzschild, dragAt(away, shadows[ownHole]) *
              (1.0 + s_frameDragFalloff / 3.0), pullAt(away, shadows[ownHole], worldPerPixel) / away);
          } else {
            vec3 momentum = cross(at, kept);
            force -= at * (pullAt(away, shadows[ownHole], worldPerPixel) * wellPull(dot(momentum, momentum), away, light) / away);
          }
          force -= ownHole == 0 ? pair.firstFall : pair.secondFall;
        }
        swirlRate *= sPace;
        swirlAim *= sPace;
        vec3 shut = closeSpan < 0.0 ? vec3(1.0, 0.0, 0.0) : kickOver(closeSpan, orbiting, swirlRate);
        bool byMain = by[0];
        bool bySecond = by[1];
        if (outside) break;
        if (byMain && gas.grade != vec2(0.0)) force += gasPush(gas, labAt - centres[0], radius);
        nearMain = nearMain || byMain;
        nearSecond = nearSecond || bySecond;
        kept = closeSpan < 0.0 ? kept * shut.x + flow * shut.y + (force * sPace + closeForce + swirlAim) * shut.z :
          streamKick(kept, flow, force * sPace + closeForce + swirlAim, closeSpan, orbiting, swirlRate, turnOpen);
        if (left <= 0.0) break;
        turnOpen = inertial && swirlRate > 0.0 ? streamTurn(labAt, centres, circlings, holes, orbitScale, swirl, kept, swirlRate) * (sPace * sPace) : vec3(0.0);
        // A spinning hole opens the next piece with the body's constants as the kick left it: its pull, and the speed
        // its turn carries the body round at where the piece starts, which bounds the piece
        vec3 openForce = vec3(0.0);
        float turnSpeed = 0.0;
        ownOpened = spunOwn;
        if (spunOwn) {
          float away = max(length(at), 1.0);
          float drag = dragAt(away, shadows[ownHole]);
          vec3 there = at / schwarzschild;
          ownHeld = kerrHeld(there, kept / light, axis, spins[ownHole]);
          openForce = spunPull(at, away, axis, spins[ownHole], ownHeld, schwarzschild, drag * (1.0 + s_frameDragFalloff / 3.0), pullAt(away, shadows[ownHole], worldPerPixel) / away);
          vec2 spinTurn = kerrTurn(there, axis, spins[ownHole], ownHeld);
          turnSpeed = abs(drag * spinTurn.x + s_gravityRelativity * spinTurn.y) * (light / schwarzschild) * length(cross(axis, at));
        }
${SPACE_OWN_CLOCK_GLSL.replace(/^ {6}/gm, '        ')}        vec3 moving = streamKick(kept, flow, force * sPace + openForce + swirlAim, 0.5 * spanS, orbiting, swirlRate, turnOpen);
        moveFrom = at;
        at += comovingMove(streamMove(moving, turnOpen, spanS), at - centres[0], pushed < 0.0);
        kept = moving;
        closeSpan = 0.5 * spanS;
        ownTurning = middle[0] * piece;
        lived += span;
        left -= piece;
      }
    }
`

// Where the frame ends: the place in a hole's frame is the coordinates' again, and what it kept beside space's own
// its own u. Its light reads (c T, u) in the holes' own frames (F47, pairSeen; "lit", litSpeed and litTime): inside a
// floor from u' and dt' / dtau there, round a spinning hole those of its Kerr's w (kerrMotion, kerrClock: E66), as a
// body leaving the floor takes them (SPACE_PAIR_GLSL); outside one from the pair's own T (pairOwnTime)
export const SPACE_OWN_END_GLSL = `    // Its place in a hole's frame (E67, E66) is its place in the coordinates again where the frame ends, and its
    // 4-velocity (c T, u) there is read for its light (F47)
    bool lit = false;
    float litTime = 0.0;
    vec3 litSpeed = kept;
    if (ownHole >= 0) {
      Pair ended = pairAt(turn, left);
      vec3 own = kept;
      float ownTime = 1.0;
      if (spins[ownHole] > 0.0) {
        float schwarzschild = shadows[ownHole] / SHADOW_RADII;
        vec4 constants = kerrHeld(at / schwarzschild, kept / light, axes[ownHole], spins[ownHole]);
        own = kerrMotion(at, kept, constants.x, axes[ownHole], spins[ownHole], schwarzschild, light);
        ownTime = 1.0 / kerrClock(at / schwarzschild, axes[ownHole], spins[ownHole], constants).x;
      } else ownTime = 1.0 / ownClock(at, length(at), shadows[ownHole], kept, light, 0.0);
      vec4 boost = ownBoostOf(ended, ownHole, light);
      litSpeed = labSpeedOf(own, ownTime, boost, light);
      litTime = boost.w * (ownTime + dot(boost.xyz, own) / light);
      lit = true;
      at = pairLab(at, ended, ownHole, light);
    }
    // What it kept beside space's own is its own speed again where the frame ends, the root its clock is on kept (E49)
    bool rootOther = false;
    if (beside) {
      litTime = pairOwnTime(kept, hx, hy, hz, lapse, light);
      rootOther = pairRootOther(kept, carry, hx, hy, hz, lapse, litTime, light);
      kept -= carry * litTime;
      litSpeed = kept;
      lit = true;
    }
`

export const PAIR_HOLDS_GLSL = `  // A hole's boost at the velocity "v": beta = v / c in .xyz and gamma in .w, beta^2 held at 0.999999, a gamma of
  // 1 000, which precision holds (pairHole's the same): a float's 1 - beta^2 nearer light's speed is its last digits
  vec4 pairBoostBy (vec3 v, float light) {
    vec3 beta = v / light;
    return vec4(beta, inversesqrt(1.0 - min(dot(beta, beta), 0.999999)));
  }

  // The boost of hole "k" of the pair
  vec4 ownBoostOf (Pair pair, int k, float light) {
    return pairBoostBy(k == 0 ? pair.firstSpeed : pair.secondSpeed, light);
  }

  // A place "from" a hole at one time of the coordinates, in the hole's own frame (x' = from + kappa (beta . from)
  // beta, kappa = gamma^2 / (gamma + 1), as pairHole reads its field), and a place there back in the coordinates
  vec3 ownPlace (vec3 from, vec4 boost) {
    return from + boost.xyz * (boost.w * boost.w / (boost.w + 1.0) * dot(boost.xyz, from));
  }

  vec3 labPlace (vec3 own, vec4 boost) {
    return own - boost.xyz * (boost.w / (boost.w + 1.0) * dot(boost.xyz, own));
  }

  // A place "at" in the coordinates: in the frame of the pair's moving hole "k", its place there from the hole
  // back in the coordinates; with no such hole (k below 0) as it stands
  vec3 pairLab (vec3 at, Pair pair, int k, float light) {
    return k < 0 ? at : (k == 0 ? pair.first : pair.second) + labPlace(at, ownBoostOf(pair, k, light));
  }

  // A body's 4-velocity (c T, u) in a hole's own frame: its speed u' there; and u' with the hole's own dt' / dtau
  // ("own") back in the coordinates
  vec3 ownSpeedOf (vec3 u, float time, vec4 boost, float light) {
    return u + boost.xyz * (boost.w * boost.w / (boost.w + 1.0) * dot(boost.xyz, u) - boost.w * light * time);
  }

  vec3 labSpeedOf (vec3 u, float own, vec4 boost, float light) {
    return u + boost.xyz * (boost.w * boost.w / (boost.w + 1.0) * dot(boost.xyz, u) + boost.w * light * own);
  }

  // and its dt' / dtau there, gamma (T - beta . u / c), the time part of the boost whose space part ownSpeedOf gives (F47)
  float ownTimeOf (vec3 u, float time, vec4 boost, float light) {
    return boost.w * (time - dot(boost.xyz, u) / light);
  }

  // The pace of the far camera's clock at which a body's own runs in a moving hole's frame: its clock "clock" there
  // (ownClock, dtau / dt'), moving at "u" there, and dt = gamma (dt' + beta . dx' / c)
  float ownPace (float clock, vec3 u, vec4 boost, float light) {
    return clock / (boost.w * (1.0 + clock * dot(boost.xyz, u) / light));
  }

  // Which hole of a pair that moves or spins holds a body "at" that keeps its speed ("inertial") inside its floor
  // (sizes.z and sizes.w), read in that hole's own frame, or -1; and whether the body moves on the pair's metric
  // ("holds"): within both reaches ("reaches", squared) and outside both floors, read so (a still hole's frame is the
  // coordinates'), inside which it moves by that hole's own law beside the other's pull
  int pairOwnFloor (vec3 at, Pair pair, vec4 sizes, vec2 reaches, float light, bool inertial, out bool holds) {
    vec3 d1 = at - pair.first;
    vec3 d2 = at - pair.second;
    vec3 o1 = ownPlace(d1, pairBoostBy(pair.firstSpeed, light));
    vec3 o2 = ownPlace(d2, pairBoostBy(pair.secondSpeed, light));
    bool inside1 = dot(o1, o1) < sizes.z * sizes.z;
    bool inside2 = dot(o2, o2) < sizes.w * sizes.w;
    holds = dot(d1, d1) < reaches.x && dot(d2, d2) < reaches.y && !(inside1 || inside2);
    if (!inertial || !pairWhirls(pair)) return -1;
    return inside1 ? 0 : (inside2 ? 1 : -1);
  }

  // Kerr's metric in Boyer and Lindquist's r, laid out flat as the step's Kerr law and the pair's field lay it
  // (step_kerr.ts, step_pair_kerr.ts): a body "at" from a hole spinning at "spin" about the unit "axis",
  // "schwarzschild" its r_s, with light's speed "light". Into the w the step's Kerr law keeps (kerrHeld's: along
  // the radius dr / ds, ds = (r^2 / Sigma) dtau, and across it the covariant momenta over r, p_theta / r and
  // p_phi / (r sin theta)) from its u = dx / dtau and dt / dtau ("time"):
  //   w = (Sigma / r^2) u + a^2 (Sigma + r) / (Sigma r^2) (m . u) m - (a c T / Sigma) m,
  // m = axis x n, as long as sin theta, r and a in r_s; and back, its u from w with its energy E ("energy", kerrHeld's
  // x), u = (r^2 / Sigma) (w + a (E c - a (m . w)) / Delta m), dt / dtau being 1 / kerrClock's x. Neither divides
  // by sin theta, so the axis holds as any place does
  vec3 kerrBeside (vec3 at, vec3 u, float time, vec3 axis, float spin, float schwarzschild, float light) {
    float placed = max(length(at), 0.000001);
    vec3 n = at / placed;
    float r = placed / schwarzschild;
    float a = 0.5 * spin;
    float up = dot(n, axis);
    float rr = r * r;
    float sigma = rr + a * a * up * up;
    vec3 m = cross(axis, n);
    return u * (sigma / rr) + m * (a * a * (sigma + r) / (sigma * rr) * dot(m, u) - a * light * time / sigma);
  }

  vec3 kerrMotion (vec3 at, vec3 w, float energy, vec3 axis, float spin, float schwarzschild, float light) {
    float placed = max(length(at), 0.000001);
    vec3 n = at / placed;
    float r = placed / schwarzschild;
    float a = 0.5 * spin;
    float up = dot(n, axis);
    float rr = r * r;
    float sigma = rr + a * a * up * up;
    float delta = rr - r + a * a;
    vec3 m = cross(axis, n);
    return (rr / sigma) * (w + m * (a * (energy * light - a * dot(m, w)) / delta));
  }
`
