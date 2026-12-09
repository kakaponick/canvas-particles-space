// Particles on Sheet: the matter that lives in the main hole's equator and is drawn on the sheet's
// surface. Its well, its place on the sheet, its pull, its fall, its birth and its loop, stepSheet, which
// field_step.ts joins, and the equator as it stands in the scene (u_equator), which only it reads; and the
// push a change of the flight gives what keeps its speed (flightPush), in the sheet's plane and in space
// alike, which main works out once for both loops. The sheet itself is RIDE_GLSL of sheet_glsl.ts, which declares the sheet's
// uniforms and u_ride's; the step reads them by the names their rows give (SHEET_ROWS, RIDE_ROWS), and
// fillRide packs u_ride by its row, which the flows' program is sent by too
import { RIDE_ROWS } from './sheet_glsl'
import { fill4 } from './gl_uniforms'

// The floats u_ride takes
export const RIDE_FLOATS = RIDE_ROWS.ride.length

/**
 * Writes Particles on Sheet's own numbers into `out`, RIDE_FLOATS floats, for u_ride: the share of the field
 * that lives on the sheet (0: none) and the half thickness of the slab whose particles ride.
 */
export function fillRide (out: Float32Array, share: number, slab: number) {
  fill4(out, RIDE_ROWS.ride, 'share', share, 'slab', slab, '', 0, '', 0)
}

export const SHEET_STEP_GLSL = `  // The main hole's equator in the scene (placeSheet in space_grid.ts): the two directions a place on the
  // sheet runs along, then the way its well goes down
  uniform vec3 u_equator[3];
  // The most pieces a particle on the sheet is stepped in for each 60 Hz frame its step is long (a bound the
  // shader's time holds: a frame of frameScale 6 takes 144), and the share of its distance from the nearer
  // hole a piece may carry it in its own time: near the hole an orbit takes a few frames, and longer pieces
  // cut its curve into a polygon and fling what passes close out of the field
  const int SHEET_STEPS = 24;
  const float SHEET_PIECE = 0.04;
  // A particle on the sheet that flies this many times Disc Reach from the hole is made anew
  const float SHEET_ESCAPE = 1.6;

  // ---- Particles on Sheet: matter that lives in the main hole's equator ----
  // A particle on the sheet has a place in the equator and a speed there, in the main hole's radii, and moves
  // by the law the flight's matter in orbit moves by: Newton's pull with relativity's term (wellPull), whose last stable
  // orbit stands at three Schwarzschild radii and inside which matter plunges, a second hole's pull, and
  // Viscosity, which takes its angular momentum so that it spirals in. It is drawn on the sheet where the
  // sheet's own measure puts it: the sheet stands where light passing the hole at a distance is seen and lies
  // as deep as time is slowed at the nearest that light comes (dent() in sheet_glsl.ts), so a body at r
  // stands where light whose nearest approach is r is seen, b = r / sqrt(1 - r_s / r), and lies as deep as
  // its own clock is slowed. Its last stable orbit is then a ring on the wall of the throat, and inside it
  // the plunge runs down the wall to the throat's bottom at the photon sphere, where the shadow takes it.

  // The main hole's well on the sheet in the hole's radii: the share of the hole's radius its throat stands
  // at (Well Width), and the distance from the hole inside which the well's bottom takes a particle: the
  // photon sphere of the hole the well is drawn for, or the surface of a star in its stead
  vec2 sheetWell () {
    float width = u_sheetWell_throat / max(s_holeRadius, 0.000001);
    float bottom = PHOTON_SPHERE / SHADOW_RADII;
    if (u_sheetWell_star >= 1.0) {
      // The star's radius is the nearest approach of light seen grazing its surface (sheetDent)
      float x = 1.0 / u_sheetWell_star;
      bottom = 1.0 / SHADOW_RADII / (x / (3.0 * cos(acos(-x) / 3.0)));
    }
    return vec2(width, bottom * width);
  }

  // Where the sheet draws a body at "at" (the hole's radii, in the equator): the place of the plane, CSS pixels
  // seen straight on at the hole's distance, where light whose nearest approach is that distance is seen
  vec2 sheetSpot (vec2 at, float width) {
    float r = length(at);
    if (r <= 0.000001) return vec2(0.0);
    float own = max(r / width, PHOTON_SPHERE / SHADOW_RADII);
    float seen = own / sqrt(max(1.0 - 1.0 / (SHADOW_RADII * own), 0.000001));
    return at * (seen * width * s_holeRadius / r);
  }

  // The pull at "at" (the hole's radii) on what moves at "speed" there, in radii per 60 Hz frame squared:
  // the main hole's and the second's, the same law the flight's matter in orbit feels, in its own measure,
  // with the speed of light "light" in it
  vec2 sheetPull (vec2 at, vec2 speed, vec2 second, float secondRadius, float light) {
    float toRadii = 1.0 / max(s_holeRadius, 0.000001);
    float r = max(length(at), 0.000001);
    float momentum = at.x * speed.y - at.y * speed.x;
    vec2 pull = -at / r * (pullAt(r, s_holeMass, toRadii) * wellPull(momentum * momentum, r, light));
    if (secondRadius > 0.0) {
      vec2 from = at - second;
      float d = max(length(from), 0.000001);
      float about = from.x * speed.y - from.y * speed.x;
      pull -= from / d * (pullAt(d, secondRadius, toRadii) * wellPull(about * about, d, light));
    }
    return pull;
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

  // A particle born on the sheet: evenly in radius, so as much more crowded toward the hole as a disc fed from
  // outside is, between the last stable orbit (or just outside the well's
  // bottom, if that is wider) and Disc Reach, moving round the hole the way Orbital Force turns at Sheet
  // Orbit of a circular orbit's speed there, scattered by Orbit Scatter. At Sheet Orbit 1 it circles and
  // Viscosity winds it in; below 1 it falls in on an ellipse, at 0 straight down the well
  void sheetBirth (float alpha) {
    vec2 well = sheetWell();
    float inner = max(LAST_ORBIT / SHADOW_RADII, well.y * 1.2);
    float outer = max(s_sheetReach, inner * 1.5);
    float r = mix(inner, outer, chance());
    float angle = chance() * TWO_PI;
    vec2 outward = vec2(cos(angle), sin(angle));
    vec2 at = outward * r;
    float light = lightIn(1.0 / max(s_holeRadius, 0.000001));
    float circular = circularSpeed(r, length(sheetPull(at, vec2(0.0), vec2(0.0), 0.0, light)), light);
    float scatter = 1.0 + s_orbitScatter * (2.0 * chance() - 1.0);
    // Orbital Force turns a particle about the swirl's axis, toward (from.y, -from.x) in the equator's two
    // directions, as orbitBirth sets it going
    vec2 along = vec2(outward.y, -outward.x) * s_orbitSense;
    place = vec4(at, 0.0, SHEET_PLACE);
    drift = vec4(along * (circular * s_sheetOrbit * scatter), 0.0, alpha);
  }

  // A frame of a particle on the sheet falling in the holes' pull: its place "at" and its speed in the
  // equator, in the hole's radii, moved as the space loop moves matter in orbit. Each piece is a half kick,
  // the move and a half kick with the pull where the move ended, which opens the next piece (a leapfrog:
  // docs/scene.md, "A step is a half kick, the move and a half kick"), and its own time carries the particle
  // no farther than SHEET_PIECE of its distance from the nearer hole; a frame takes SHEET_STEPS pieces at
  // most for each 60 Hz frame it is long, the last what is left of it (rushed: the 60 Hz frames that took
  // past its bound). Its speed is the one its own clock counts, with no bound: past light's where nature has
  // it so (matter that plunges from the last stable orbit meets the photon sphere at 1.2 c), while the far
  // camera, whose clock Far Clock slows the step by, never sees it outrun light. The well's bottom "bottom"
  // and the second hole's throat take what a move carries within them, as a horizon takes it in space
  // (horizonMet), and put it where the move met the circle. Which took it: 0 none, 1 the main hole's well, 2
  // the second hole's throat
  int sheetFall (inout vec2 at, inout vec2 speed, float bottom, vec2 second, float secondRadius) {
    float light = lightIn(1.0 / max(s_holeRadius, 0.000001));
    float left = s_frameScale;
    int taken = 0;
    int pieces = int(ceil(float(SHEET_STEPS) * max(s_frameScale, 1.0)));
    // Where the last move started, and the own time of the half kick that closes it
    vec2 moveFrom = at;
    float closing = 0.0;
    for (int i = 0; i <= pieces; i++) {
      float metMain = horizonMet(vec3(moveFrom, 0.0), vec3(at, 0.0), vec3(0.0), bottom);
      float metSecond = secondRadius > 0.0 ? horizonMet(vec3(moveFrom, 0.0), vec3(at, 0.0), vec3(second, 0.0), secondRadius) : -1.0;
      if (metMain >= 0.0 || metSecond >= 0.0) {
        bool byFirst = metSecond < 0.0 || (metMain >= 0.0 && metMain <= metSecond);
        taken = byFirst ? 1 : 2;
        at = mix(moveFrom, at, byFirst ? metMain : metSecond);
        break;
      }
      float near = length(at);
      if (secondRadius > 0.0) near = min(near, length(at - second));
      vec2 pull = sheetPull(at, speed, second, secondRadius, light);
      speed += pull * closing;
      if (left <= 0.0) break;
      // How fast its own clock runs here beside the far camera's (Far Clock): the piece below is of the far
      // camera's time, and its own clock counts pace of it
      float pace = 1.0;
      if (s_farClock > 0.0) {
        pace = ownClock(vec3(at, 0.0), length(at), s_holeMass, vec3(speed, 0.0), light);
        if (secondRadius > 0.0) pace *= ownClock(vec3(at - second, 0.0), length(at - second), secondRadius, vec3(speed, 0.0), light);
        pace = mix(1.0, pace, s_farClock);
      }
      float fast = max(length(speed), sqrt(length(pull) * max(near, 0.000001)));
      float bound = SHEET_PIECE * near / max(fast * pace, 0.000001);
      float piece = left;
      if (i < pieces - 1) piece = min(left, bound);
      else rushed = max(left - bound, 0.0);
      float span = piece * pace;
      speed += pull * (0.5 * span);
      moveFrom = at;
      at += speed * span;
      closing = 0.5 * span;
      left -= piece;
    }
    return taken;
  }

  // The loop on the sheet: the particle, pushed already by a change of the flight in its plane (flightPush,
  // which main calls), falls in the equator by the pull of the holes (sheetFall), loses angular momentum to Viscosity, is taken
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
    // Which took it: 1 the main hole's well, 2 the second hole's throat
    int taken = 0;
    if (hasHole && s_gravityStrength > 0.0) taken = sheetFall(at, speed, well.y, second, secondRadius);
    else at += speed * s_frameScale;
    float r = length(at);
    vec2 hole = vec2(s_holeX, s_holeY);
    if (hasHole && taken > 0) {
      if (s_ringFed > 0.5) {
        vec2 seen = u_sheetU_to.xy * at.x + u_sheetV_to.xy * at.y;
        bool byMain = taken == 1;
        deposit = vec3(seen, byMain ? s_ringCaptureEnergy : -s_ringCaptureEnergy);
        if (!byMain && s_companionFed < 0.5) deposit = vec3(0.0);
      }
      did.reborn = 2;
      return;
    }
    if (r > SHEET_ESCAPE * max(s_sheetReach, 3.0)) {
      did.reborn = 1;
      return;
    }
    // Viscosity round the nearer hole, as matter in orbit loses it in the other two loops
    if (s_viscosity > 0.0 && r > 0.000001) {
      vec2 centre = secondRadius > 0.0 && length(at - second) < r ? second : vec2(0.0);
      vec2 outward = at - centre;
      float away = length(outward);
      if (away > 0.000001) {
        outward /= away;
        float radial = dot(speed, outward);
        vec2 around = speed - outward * radial;
        float turned = length(around) / away * s_frameScale;
        speed = outward * radial + around * max(1.0 - s_viscosity * turned, 0.5);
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
    // Light from near the hole climbs out of its well, by the particle's own distance
    float light = 1.0;
    if (hasHole && s_redshift > 0.0) {
      light = climbed(r, s_holeMass, did.shift);
      if (secondRadius > 0.0) light *= climbed(length(at - second), secondRadius, did.shift);
    }
    // What lives on the sheet is a disc's gas, as hot as a disc is at its distance from the nearer hole
    if (hasHole && s_heat > 0.0) {
      bool bySecond = secondRadius > 0.0 && length(at - second) < r;
      light *= heated(discHeat(bySecond ? length(at - second) : r, bySecond ? secondRadius : s_holeMass, LAST_ORBIT), did.shift);
    }
    // and is shifted by its own motion, seen from the sheet's camera: the side of the disc coming toward the
    // camera bluer and brighter, the side going away redder and dimmer
    if (s_doppler > 0.0 && hasHole && s_gravityStrength > 0.0) {
      vec3 velocity = u_sheetU_to * speed.x + u_sheetV_to * speed.y;
      vec3 place3 = u_sheetU_to * to.x + u_sheetV_to * to.y + u_sheetO_at;
      float shift = dopplerShift(velocity, -normalize(place3), lightIn(1.0 / max(s_holeRadius, 0.000001)));
      light *= exp2(s_beam * shift);
      did.shift += shift * s_shiftTint;
    }
    did.shown = light;
    did.fromBlast = length(hole + to - vec2(s_revealX, s_revealY));
  }
`
