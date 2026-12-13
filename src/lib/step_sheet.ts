// Particles on Sheet: the matter in the main hole's equator, drawn on the sheet's surface. Its well, place,
// pull, fall, birth and loop (stepSheet, which field_step.ts joins), the equator in the scene (u_equator), and
// the push a change of the flight gives what keeps its speed (flightPush), worked out once for both loops. The
// sheet is RIDE_GLSL of sheet_glsl.ts (SHEET_ROWS, RIDE_ROWS); fillRide packs u_ride, the flows' program's too
import { RIDE_ROWS } from './sheet_glsl'
import { fill4 } from './gl_uniforms'

// The floats u_ride takes
export const RIDE_FLOATS = RIDE_ROWS.ride.length

/** Writes u_ride into `out`: the share of the field on the sheet (0: none), the half thickness of the riders' slab. */
export function fillRide (out: Float32Array, share: number, slab: number) {
  fill4(out, RIDE_ROWS.ride, 'share', share, 'slab', slab, '', 0, '', 0)
}

export const SHEET_STEP_GLSL = `  // The main hole's equator in the scene (placeSheet in space_grid.ts): the two directions a place on the
  // sheet runs along, then the way its well goes down, which is the first turned toward the second
  uniform vec3 u_equator[3];
  // The most pieces a particle on the sheet is stepped in for each 60 Hz frame its step is long (a bound the
  // shader's time holds: a frame of frameScale 6 takes 576, run only by a particle that needs them), and the
  // share of its room a piece may carry it in its own time: its distance from the nearer hole, round a spinning
  // one from the horizon but no less than SHEET_ROOM of its distance, bounds of precision whose numbers
  // docs/scene/sheet_matter.md gives ("One law with matter in orbit").
  // At Far Clock 0 a cut for frame time, by the standing word (10.12.2026, kept 11.12.2026, E33): it leaves out a
  // fall's last pieces near a fast spin, rushed (a plunge from 0.998's last stable orbit 9.5% off its energy), within
  // 1 r_s of a spin of 0.9 and more; nature's 2 048 a frame took the step 10.7 ms at 200 000 (RTX 3070), this 1.5
  const int SHEET_STEPS = 96;
  const float SHEET_PIECE = 0.04;
  const float SHEET_ROOM = 0.4;
  // A particle on the sheet that flies this many times Disc Reach from the hole is made anew
  const float SHEET_ESCAPE = 1.6;

  // ---- Particles on Sheet: matter that lives in the main hole's equator ----
  // A particle on the sheet has a place in the equator and a speed there, in the main hole's radii, and moves
  // by the law the flight's matter in orbit moves by: round a hole that does not spin Newton's pull with
  // relativity's term (wellPull), whose last stable orbit stands at three Schwarzschild radii and inside which
  // matter plunges; round one that spins Kerr's law in its equator (sheetFall); a second hole's pull; and
  // Orbit Drag, which takes its angular momentum so that it spirals in. It is drawn on the sheet where the
  // sheet's own measure puts it: the sheet stands where light passing the hole at a distance is seen and lies
  // as deep as time is slowed at the nearest that light comes (dent() in sheet_glsl.ts), so a body at r
  // stands where light whose nearest approach is r is seen, b = r / sqrt(1 - r_s / r), and lies as deep as
  // its own clock is slowed. Its last stable orbit is then a ring on the wall of the throat, and inside it
  // the plunge runs down the wall to the throat's bottom at the photon sphere, where the shadow takes it.
  // Round a hole spinning along the sheet's normal (u_sheetShape_spin) the sheet is Kerr's equator, measured by
  // light going round with the spin, its bottom inside every circle Kerr keeps matter on (sheet_kerr.ts).

  // The main hole's well on the sheet in the hole's radii: the share of the hole's radius its throat stands
  // at (Well Width), and the distance from the hole inside which the well's bottom takes a particle: the
  // photon sphere of the hole the well is drawn for, round a spin the circle light runs round with it or the
  // sphere of no return where that lies farther out (kerrSheetTaken), or the surface of a star in its stead
  vec2 sheetWell () {
    float width = u_sheetWell_throat / max(s_holeRadius, 0.000001);
    float bottom = PHOTON_SPHERE / SHADOW_RADII;
    if (u_sheetWell_star >= 1.0) {
      // The star's radius is the nearest approach of light seen grazing its surface (sheetDent)
      float x = 1.0 / u_sheetWell_star;
      bottom = 1.0 / SHADOW_RADII / (x / (3.0 * cos(acos(-x) / 3.0)));
    } else if (u_sheetShape_spin > 0.0) {
      bottom = kerrSheetTaken(u_sheetShape_spin) / SHADOW_RADII;
    }
    return vec2(width, bottom * width);
  }

  // Where the sheet draws a body at "at" (the hole's radii, in the equator): the place of the plane, CSS pixels
  // seen straight on at the hole's distance, where light whose nearest approach is that distance is seen,
  // round a spin light going round with it (kerrSheetSeen)
  vec2 sheetSpot (vec2 at, float width) {
    float r = length(at);
    if (r <= 0.000001) return vec2(0.0);
    float own = max(r / width, PHOTON_SPHERE / SHADOW_RADII);
    float seen = u_sheetShape_spin > 0.0 ? kerrSheetSeen(r / width * SHADOW_RADII, u_sheetShape_spin) : own / sqrt(max(1.0 - 1.0 / (SHADOW_RADII * own), 0.000001));
    return at * (seen * width * s_holeRadius / r);
  }

  // The pull of a hole that does not spin, "from" it (the hole's radii, in the equator), on what moves at
  // "speed" there, in radii per 60 Hz frame squared: Newton's with relativity's term (wellPull), the law the
  // flight's matter in orbit feels, in the sheet's own measure, for a hole whose shadow is "mass" radii across
  // (its mass) and the speed of light "light" in it
  vec2 holePull (vec2 from, vec2 speed, float mass, float light) {
    float r = max(length(from), 0.000001);
    float momentum = from.x * speed.y - from.y * speed.x;
    return -from / r * (pullAt(r, mass, 1.0 / max(s_holeRadius, 0.000001)) * wellPull(momentum * momentum, r, light));
  }

  // The part of a hole's spin "spin" (its axis times its chi, as the step's numbers lay it in the scene) that
  // stands along the sheet's normal: the spin of the equator matter on the sheet moves in, above 0 turning the
  // sheet's first direction toward its second (sheetFall)
  float sheetSpin (vec3 spin) {
    return dot(spin, u_equator[2]);
  }

  // A change of the flight from "flown" to the step's own (scene units a 60 Hz frame, as s_speed) is the
  // acceleration of the frame the camera and the holes share, and it pushes what keeps a speed of its own
  // (flightKick): worked out here, the one place flightKick is written out, for both loops that keep one,
  // which main calls it for before the loop runs (a card's compiler writes a function out again wherever it
  // is called). Matter in space takes the push whole, into the speed its record keeps. Matter on the sheet
  // (its speed in the hole's radii a 60 Hz frame along the equator's two directions) takes the part of the
  // push flightKick gives a body moving so in the scene that lies in the sheet's plane: the push stands along
  // the line of flight, the scene's z, so each of the plane's two directions takes the push times its own z,
  // none while the equator faces the line of flight (a hole with no spin, or Swirl Follows Spin 0) and nearly
  // all of it while the spin's axis lies across the line of sight.
  // The part across the plane is left out: a simplification, taken on 09.12.2026 by the operator's standing
  // word (CLAUDE.md, "Working here": a decision is taken as recommended). What it leaves out: nature tilts
  // each orbit out of the plane by that part over the orbit's speed and warps the disc, and with no spin it
  // is the whole push. Where it stops holding: a step of Base Speed from 1.5 to 3 (0.044 c) would tilt an
  // orbit at 4 r_s (0.45 c) by 6 degrees and one at 13 r_s, Disc Reach's default, by 12, and a push past an
  // orbit's speed would scatter the disc. What nature's law would cost: a third coordinate and speed in the
  // sheet's record and places off the sheet's surface, which the sheet, a diagram of the equator alone, has
  // none for: tilted matter would leave the sheet for the space loop
  void flightPush (bool onSheet, float flown) {
    vec3 alongX = u_equator[0];
    vec3 alongY = u_equator[1];
    // A radius of the hole in scene units: its shadow's radius in CSS pixels at the hole's depth
    float radius = max(s_holeRadius * s_holeDepth / max(s_focal, 0.000001), 0.000001);
    // The speed in the scene, the flights and light's speed, on the sheet in the hole's radii
    vec3 moving = onSheet ? alongX * drift.x + alongY * drift.y : drift.xyz;
    float from = onSheet ? flown / radius : flown;
    float to = onSheet ? s_speed / radius : s_speed;
    vec3 kicked = flightKick(moving, from, to, lightIn(onSheet ? 1.0 / max(s_holeRadius, 0.000001) : s_holeDepth / s_focal));
    if (onSheet) {
      vec3 push = kicked - moving;
      drift.xy += vec2(dot(push, alongX), dot(push, alongY));
    } else {
      drift.xyz = kicked;
    }
  }

  // A frame of a particle on the sheet falling in the holes' pull: its place "at" and its speed in the
  // equator, in the hole's radii, moved as the space loop moves matter in orbit (stepSpace says the law, and
  // why each step of it stands where it does). Each piece is a half kick, the move and a half kick with the
  // pull where the move ended, which opens the next piece (a leapfrog), and its own time carries the particle
  // no farther than SHEET_PIECE of its distance from the nearer hole; a frame takes SHEET_STEPS pieces at
  // most for each 60 Hz frame it is long, the last what is left of it (rushed: the 60 Hz frames that took
  // past its bound). Its speed is the one its own clock counts, with no bound: past light's where nature has
  // it so (matter that plunges from the last stable orbit meets the photon sphere at 1.2 c), while the far
  // camera, whose clock Far Clock slows the step by, never sees it outrun light. The well's bottom "bottom"
  // and the second hole's throat take what a move carries within them, as a horizon takes it in space
  // (horizonMet), and put it where the move met the circle. Which took it: 0 none, 1 the main hole's well, 2
  // the second hole's throat.
  // Round a hole that spins, "spin" and "secondSpin" of the two (sheetSpin), the law is Kerr's geodesic in
  // the hole's equator, from the functions the space loop moves matter by (step_kerr.ts, kerr_orbit.ts): the
  // body's constants (kerrHeld) held through each piece, the pull along the radius (spunPull, which in the
  // equator has no part along the axis), the turn of the place and the speed about the hole (kerrTurn) and its
  // clock (kerrClock). In the equator s is the body's own time, so a piece is in its own time as before. Its
  // last stable orbit is the spin's in its equator: 1.16 r_s going with a spin of 0.9, 0.62 with 0.998, 4.36 and
  // 4.50 against them (s_sheetLastOrbit).
  // The spin's part along the sheet's normal alone moves it: a simplification, taken on 09.12.2026 by the
  // operator's standing word (CLAUDE.md, "Working here": a decision is taken as recommended). What it leaves
  // out: the spin's part that lies in the sheet's plane, which in nature turns each orbit's plane about the
  // spin's axis (Lense-Thirring's turn of the node, 2 G J / (c^2 r^3) far out) and pulls along that axis, so
  // matter leaves the sheet's plane and the disc warps. Where it stops holding: wherever the sheet, which faces
  // the swirl's axis, does not face the spin's, that is Spin Tilt not 0 while Swirl Follows Spin falls short
  // of turning the swirl's axis onto the spin's (its share, Swirl Follows Spin times the spin to Follow Curve,
  // below 1): at Spin 0.9 and Spin Tilt 80, 0.106 of the spin lies in the plane at Swirl Follows Spin 1 (the
  // sheet's normal 6.1 degrees from the spin's axis) and 0.985 of it at 0 (80 degrees). In nature an orbit 4 r_s
  // out turns about the spin's axis a radian in 3.7 s of a far camera's clock at the default size (2 G J /
  // (c^2 r^3)), and so leaves the sheet's plane by up to twice that angle. What nature's law would cost: a
  // third coordinate and speed in the sheet's record and places off the sheet's surface, which the sheet, a
  // diagram of the equator alone, has none for: tilted matter would leave the sheet for the space loop, as for
  // the flight's push across it
  int sheetFall (inout vec2 at, inout vec2 speed, float bottom, vec2 second, float secondRadius, float spin, float secondSpin) {
    float toRadii = 1.0 / max(s_holeRadius, 0.000001);
    float light = lightIn(toRadii);
    float left = s_frameScale;
    int taken = 0;
    int pieces = int(ceil(float(SHEET_STEPS) * max(s_frameScale, 1.0)));
    // The holes, the main one first, which each loop below runs over to "holes", a number the compiler is not
    // told, so it writes their laws out once (stepSpace says why); a hole's shadow, its mass, is "mass" radii
    int holes = secondRadius > 0.0 ? 2 : 1;
    // Where the last move started, and the own time of the half kick that closes it and of the piece; and per
    // spinning hole while a piece is open, the body's constants the piece opened with and the half of its turn
    // about the hole its start gave
    vec2 moveFrom = at;
    float closing = 0.0;
    float span = 0.0;
    bool opened = false;
    vec4 heldMain = vec4(0.0);
    vec4 heldSecond = vec4(0.0);
    float turningMain = 0.0;
    float turningSecond = 0.0;
    for (int i = 0; i <= pieces; i++) {
      float metMain = horizonMet(vec3(moveFrom, 0.0), vec3(at, 0.0), vec3(0.0), bottom);
      float metSecond = secondRadius > 0.0 ? horizonMet(vec3(moveFrom, 0.0), vec3(at, 0.0), vec3(second, 0.0), secondRadius) : -1.0;
      if (metMain >= 0.0 || metSecond >= 0.0) {
        bool byFirst = metSecond < 0.0 || (metMain >= 0.0 && metMain <= metSecond);
        taken = byFirst ? 1 : 2;
        at = mix(moveFrom, at, byFirst ? metMain : metSecond);
        break;
      }
      // A spinning hole turns the place and the speed by the whole of the piece's turn, the half its start gave
      // and the half its end gives with the constants it opened with, about the sheet's normal
      for (int k = 0; k < holes; k++) {
        float spun = k == 0 ? spin : secondSpin;
        if (!opened || spun == 0.0) continue;
        vec2 centre = k == 0 ? vec2(0.0) : second;
        float mass = k == 0 ? s_holeMass : secondRadius;
        float schwarzschild = mass / SHADOW_RADII;
        vec3 axis = vec3(0.0, 0.0, sign(spun));
        vec3 from = vec3(at - centre, 0.0);
        vec2 turn = kerrTurn(from / schwarzschild, axis, abs(spun), k == 0 ? heldMain : heldSecond);
        float angle = (k == 0 ? turningMain : turningSecond) + (dragAt(length(from), mass) * turn.x + s_gravityRelativity * turn.y) * (light / schwarzschild) * 0.5 * span;
        vec3 swept = turnAbout(from, axis, angle);
        at = centre + swept.xy;
        speed = turnAbout(vec3(speed, 0.0), axis, angle).xy;
      }
      // What the holes do to it where it stands: a hole that does not spin pulls by Schwarzschild's term, and in a
      // growing space the growth pushes out by H^2 r (E40), the same at both kicks; one that spins by Kerr's, with the constants the piece opened with, which closes
      // it, and with it the push its turning space gives what goes round with the turn or against it
      vec2 force = vec2(0.0);
      vec2 closeForce = vec2(0.0);
      float near = 1.0e18;
      // and the room a piece has, which bounds it below (SHEET_PIECE says why)
      float room = 1.0e18;
      for (int k = 0; k < holes; k++) {
        float spun = k == 0 ? spin : secondSpin;
        vec2 centre = k == 0 ? vec2(0.0) : second;
        float mass = k == 0 ? s_holeMass : secondRadius;
        vec2 from = at - centre;
        near = min(near, length(from));
        room = min(room, spun == 0.0 ? length(from) : max(length(from) - mass / SHADOW_RADII * kerrHorizon(abs(spun)), SHEET_ROOM * length(from)));
        if (spun == 0.0) {
          force += holePull(from, speed, mass, light) + (s_holeLift > 0.0 ? s_expansion * s_expansion : 0.0) * from;
        } else if (opened) {
          float away = max(length(from), 0.000001);
          closeForce += spunPull(vec3(from, 0.0), away, vec3(0.0, 0.0, sign(spun)), abs(spun), k == 0 ? heldMain : heldSecond, mass / SHADOW_RADII, dragAt(away, mass) * (1.0 + s_frameDragFalloff / 3.0), pullAt(away, mass, toRadii) / away).xy;
        }
      }
      speed += (force + closeForce) * closing;
      if (left <= 0.0) break;
      // The next piece opens as the kick left it: round a spinning hole the body's constants, its pull and the
      // turn the piece's start gives
      vec2 openForce = vec2(0.0);
      float turnSpeed = 0.0;
      float rateMain = 0.0;
      float rateSecond = 0.0;
      for (int k = 0; k < holes; k++) {
        float spun = k == 0 ? spin : secondSpin;
        vec2 centre = k == 0 ? vec2(0.0) : second;
        float mass = k == 0 ? s_holeMass : secondRadius;
        vec2 from = at - centre;
        if (spun == 0.0) continue;
        float schwarzschild = mass / SHADOW_RADII;
        vec3 axis = vec3(0.0, 0.0, sign(spun));
        float away = max(length(from), 0.000001);
        vec3 there = vec3(from, 0.0) / schwarzschild;
        vec4 held = kerrHeld(there, vec3(speed, 0.0) / light, axis, abs(spun));
        if (k == 0) heldMain = held;
        else heldSecond = held;
        float drag = dragAt(away, mass);
        openForce += spunPull(vec3(from, 0.0), away, axis, abs(spun), held, schwarzschild, drag * (1.0 + s_frameDragFalloff / 3.0), pullAt(away, mass, toRadii) / away).xy;
        vec2 turn = kerrTurn(there, axis, abs(spun), held);
        float rate = (drag * turn.x + s_gravityRelativity * turn.y) * (light / schwarzschild);
        if (k == 0) rateMain = rate;
        else rateSecond = rate;
        turnSpeed += abs(rate) * away;
      }
      // The piece it takes, of the far camera's time, and its own time in it, at the pace of its clock (Far
      // Clock) where its move is halfway, found as stepSpace finds it (and says why): where the piece starts,
      // whose pace bounds it, then twice at its middle, no nearer a hole that does not spin than what takes there
      float piece = left;
      span = 0.0;
      int rounds = s_gravityFarClock > 0.0 ? 2 : 0;
      for (int j = 0; j <= rounds; j++) {
        vec2 moving = speed + (force + openForce) * (0.5 * span);
        vec2 there = at + moving * (0.5 * span);
        float clocks = 1.0;
        if (s_gravityFarClock > 0.0) {
          for (int k = 0; k < holes; k++) {
            float spun = k == 0 ? spin : secondSpin;
            float mass = k == 0 ? s_holeMass : secondRadius;
            vec2 from = there - (k == 0 ? vec2(0.0) : second);
            if (spun == 0.0) clocks *= ownClock(vec3(from, 0.0), max(length(from), k == 0 ? bottom : secondRadius), mass, vec3(moving, 0.0), light, k == 0 ? s_holeLift : 0.0);
            else clocks *= kerrClock(vec3(from, 0.0) / (mass / SHADOW_RADII), vec3(0.0, 0.0, sign(spun)), abs(spun), k == 0 ? heldMain : heldSecond).x;
          }
        }
        float pace = s_gravityFarClock > 0.0 ? mix(1.0, clocks, s_gravityFarClock) : 1.0;
        // The room over the faster of its own speed and the turn's: the operator's word of 11.12.2026 (E33, under the
        // standing word of 09.12.2026), a trade of pieces for what the laws read (docs/scene/sheet_matter.md says it)
        if (j == 0) {
          float fast = max(max(length(speed), sqrt(length(force + openForce) * max(near, 0.000001))), turnSpeed);
          float bound = SHEET_PIECE * room / max(fast * pace, 0.000001);
          if (i < pieces - 1) piece = min(left, bound);
          else rushed = max(left - bound, 0.0);
        }
        span = piece * pace;
      }
      speed += (force + openForce) * (0.5 * span);
      moveFrom = at;
      at += speed * span;
      closing = 0.5 * span;
      turningMain = rateMain * 0.5 * span;
      turningSecond = rateSecond * 0.5 * span;
      opened = true;
      left -= piece;
    }
    return taken;
  }

  // The loop on the sheet: the particle, pushed already by a change of the flight in its plane (flightPush,
  // which main calls), falls in the equator by the pull of the holes (sheetFall), loses angular momentum to Orbit Drag, is taken
  // wherever a move reaches the well's bottom (or a second hole's throat) and made anew, and its stroke is
  // laid on the surface from where the sheet drew it to where it draws it now. What became of it and that
  // stroke it writes into "did"
  void stepSheet (inout Stepped did) {
    vec2 well = sheetWell();
    bool hasHole = s_hasHole > 0.5;
    vec2 at = place.xy;
    vec2 was = at;
    vec2 speed = drift.xy;
    float toRadii = 1.0 / max(s_holeRadius, 0.000001);
    vec2 second = u_sheetWell2_at * toRadii;
    float secondRadius = hasHole && s_companionRadius > 0.0 && u_sheetWell2_depth > 0.0 ? s_companionRadius / max(s_holeRadius, 0.000001) : 0.0;
    // The holes' spins along the sheet's normal, the equator's (sheetFall)
    float spin = sheetSpin(vec3(s_spinRight, -s_spinUp, -s_spinToward));
    float secondSpin = secondRadius > 0.0 ? sheetSpin(vec3(s_companionSpinRight, -s_companionSpinUp, -s_companionSpinToward)) : 0.0;
    // Which took it: 1 the main hole's well, 2 the second hole's throat
    int taken = 0;
    if (hasHole && s_gravityStrength > 0.0) taken = sheetFall(at, speed, well.y, second, secondRadius, spin, secondSpin);
    else at += speed * s_frameScale;
    float r = length(at);
    vec2 hole = vec2(s_holeX, s_holeY);
    if (hasHole && taken > 0) {
      if (s_ringFed > 0.5) {
        vec2 seen = u_sheetU_to.xy * at.x + u_sheetV_to.xy * at.y;
        bool byMain = taken == 1;
        deposit = vec3(seen, byMain ? s_ringFeedCapture : -s_ringFeedCapture);
        if (!byMain && s_companionFed < 0.5) deposit = vec3(0.0);
      }
      did.reborn = 2;
      return;
    }
    if (r > SHEET_ESCAPE * max(s_gridRideReach, 3.0)) {
      did.reborn = 1;
      return;
    }
    // Orbit Drag round the nearer hole, as matter in orbit loses it in the other two loops
    if (s_fieldViscosity > 0.0 && r > 0.000001) {
      vec2 centre = secondRadius > 0.0 && length(at - second) < r ? second : vec2(0.0);
      vec2 outward = at - centre;
      float away = length(outward);
      if (away > 0.000001) {
        outward /= away;
        float radial = dot(speed, outward);
        vec2 around = speed - outward * radial;
        float turned = length(around) / away * s_frameScale;
        speed = outward * radial + around * max(1.0 - s_fieldViscosity * turned, 0.5);
      }
    }
    place.xy = at;
    drift.xy = speed;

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
    // What lives on the sheet is a disc's gas, as hot as a disc is at its distance from the nearer hole, whose
    // inner edge is its last stable orbit there
    if (hasHole && s_fieldOrbitHeat > 0.0) {
      bool bySecond = secondRadius > 0.0 && length(at - second) < r;
      light *= heated(discHeat(bySecond ? length(at - second) : r, bySecond ? secondRadius : s_holeMass, bySecond ? s_companionSheetLastOrbit : s_sheetLastOrbit, bySecond ? s_companionSheetHeatPeak : s_sheetHeatPeak), did.heat);
      did.hot = true;
    }
    // and is shifted by its own motion, seen from the sheet's camera: the side of the disc coming toward the
    // camera bluer and brighter, the side going away redder and dimmer; the speed it keeps, as the observer at
    // rest beside it counts it by each hole that does not spin (heldStill) and the one who turns with space by
    // each that does (kerrSeen), whose own turn shifts the light by the way it leaves (framed): the turn of
    // space that carried it is that observer's, and no motion of its own (F28)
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
`
