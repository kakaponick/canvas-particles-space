// Particles on Sheet: the matter that lives in the main hole's equator and is drawn on the sheet's
// surface. Its well, its place on the sheet, its pull, its birth and its loop, stepSheet, which
// field_step.ts joins. The sheet itself is RIDE_GLSL of sheet_glsl.ts, which declares the sheet's
// uniforms; the numbers of u_ride are named here once (RIDE) for the step, which reads three of them
import { packed } from './step_numbers'

// Particles on Sheet's own numbers, u_ride, in the order they go up: the share of the field that lives on
// the sheet, and of the way a flow is laid on it (0: none); the half thickness of the slab whose particles
// ride; the plane's units in a CSS pixel; how far the sheet is seen by the scene's own camera (0 to 1)
const RIDE = packed('u_ride', 'ride', ['share', 'depth', 'unit', 'seen'])
// The floats u_ride takes
export const RIDE_FLOATS = RIDE.floats
// Each of them by its name in the step (ride_<name>), for after the text that declares u_ride
export const RIDE_NAMES_GLSL = `${RIDE.defines}\n`

/** Writes Particles on Sheet's numbers into `out`, RIDE_FLOATS floats, for u_ride. */
export function fillRide (out: Float32Array, share: number, depth: number, unit: number, seen: number) {
  out[RIDE.slot.share] = share
  out[RIDE.slot.depth] = depth
  out[RIDE.slot.unit] = unit
  out[RIDE.slot.seen] = seen
}

export const SHEET_STEP_GLSL = `  // The most pieces a frame of a particle on the sheet is stepped in (a bound the shader's time holds), and
  // the share of its distance from the nearer hole a piece may carry it: near the hole an orbit takes a few
  // frames, and longer pieces cut its curve into a polygon and fling what passes close out of the field
  const int SHEET_STEPS = 24;
  const float SHEET_PIECE = 0.04;
  // A particle on the sheet that flies this many times Gravity Reach from the hole is made anew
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
    float width = u_sheetWell.x / max(ride_unit * s_holeRadius, 0.000001);
    float bottom = PHOTON_SPHERE / SHADOW_RADII;
    if (u_sheetWell.w >= 1.0) {
      // The star's radius is the nearest approach of light seen grazing its surface (sheetDent)
      float x = 1.0 / u_sheetWell.w;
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
    vec2 pull = -at / r * (pullAt(r, 1.0, toRadii) * wellPull(momentum * momentum, r, light));
    if (secondRadius > 0.0) {
      vec2 from = at - second;
      float d = max(length(from), 0.000001);
      float about = from.x * speed.y - from.y * speed.x;
      pull -= from / d * (pullAt(d, secondRadius, toRadii) * wellPull(about * about, d, light));
    }
    return pull;
  }

  // A particle born on the sheet: evenly in radius, so as much more crowded toward the hole as a disc fed from
  // outside is, between the last stable orbit (or just outside the well's
  // bottom, if that is wider) and Gravity Reach, moving round the hole the way Orbital Force turns at Sheet
  // Orbit of a circular orbit's speed there, scattered by Orbit Scatter. At Sheet Orbit 1 it circles and
  // Viscosity winds it in; below 1 it falls in on an ellipse, at 0 straight down the well
  void sheetBirth (float alpha) {
    vec2 well = sheetWell();
    float inner = max(LAST_ORBIT / SHADOW_RADII, well.y * 1.2);
    float outer = max(s_gravityReach / max(s_holeRadius, 0.000001), inner * 1.5);
    float r = mix(inner, outer, chance());
    float angle = chance() * TWO_PI;
    vec2 outward = vec2(cos(angle), sin(angle));
    vec2 at = outward * r;
    float light = lightIn(1.0 / max(s_holeRadius, 0.000001));
    float circular = circularSpeed(r, length(sheetPull(at, vec2(0.0), vec2(0.0), 0.0, light)), light);
    float scatter = 1.0 + s_orbitScatter * (2.0 * chance() - 1.0);
    // The flat orbital force turns a particle toward (-toHole.y, toHole.x), as orbitBirth sets it going
    vec2 along = vec2(outward.y, -outward.x) * s_orbitSense;
    place = vec4(at, 0.0, SHEET_PLACE);
    drift = vec4(along * (circular * s_sheetOrbit * scatter), 0.0, alpha);
  }

  // The loop on the sheet: the particle moves in the equator by the pull of the holes in pieces each short
  // beside its distance from the nearer hole, in its own time (Far Clock), its speed held under light's,
  // loses angular momentum to Viscosity, is taken at the well's bottom (or a second hole's throat) and made
  // anew, and its stroke is laid on the surface from where the sheet drew it to where it draws it now. What
  // became of it and that stroke it writes into "did"
  void stepSheet (inout Stepped did) {
    vec2 well = sheetWell();
    bool hasHole = s_hasHole > 0.5;
    vec2 at = place.xy;
    vec2 was = at;
    vec2 speed = drift.xy;
    float toRadii = 1.0 / max(ride_unit * s_holeRadius, 0.000001);
    vec2 second = u_sheetWell2.xy * toRadii;
    float secondRadius = hasHole && s_companionRadius > 0.0 && u_sheetWell2.w > 0.0 ? s_companionRadius / max(s_holeRadius, 0.000001) : 0.0;
    bool taken = false;
    if (hasHole && s_gravityStrength > 0.0) {
      float light = lightIn(1.0 / max(s_holeRadius, 0.000001));
      float left = s_frameScale;
      for (int i = 0; i < SHEET_STEPS; i++) {
        if (left <= 0.0) break;
        float near = length(at);
        if (secondRadius > 0.0) near = min(near, length(at - second));
        vec2 pull = sheetPull(at, speed, second, secondRadius, light);
        float fast = max(length(speed), sqrt(length(pull) * max(near, 0.000001)));
        float piece = i == SHEET_STEPS - 1 ? left : min(left, SHEET_PIECE * near / max(fast, 0.000001));
        // The piece in the particle's own time, by Far Clock
        float span = piece;
        if (s_farClock > 0.0) {
          float pace = ownClock(vec3(at, 0.0), length(at), 1.0, vec3(speed, 0.0), light);
          if (secondRadius > 0.0) pace *= ownClock(vec3(at - second, 0.0), length(at - second), secondRadius, vec3(speed, 0.0), light);
          span *= mix(1.0, pace, s_farClock);
        }
        speed += pull * span;
        float fastest = length(speed);
        if (fastest > MOST_BETA * light) speed *= MOST_BETA * light / fastest;
        at += speed * span;
        left -= piece;
        if (length(at) < well.y || (secondRadius > 0.0 && length(at - second) < secondRadius)) {
          taken = true;
          break;
        }
      }
    } else {
      at += speed * s_frameScale;
    }
    float r = length(at);
    vec2 hole = vec2(s_holeX, s_holeY);
    if (hasHole && taken) {
      if (s_ringFed > 0.5) {
        vec2 seen = u_sheetU.xy * at.x + u_sheetV.xy * at.y;
        bool byMain = r < well.y;
        deposit = vec3(seen, byMain ? s_ringCaptureEnergy : -s_ringCaptureEnergy);
        if (!byMain && s_companionFed < 0.5) deposit = vec3(0.0);
      }
      did.reborn = 2;
      return;
    }
    if (r > SHEET_ESCAPE * max(s_gravityReach / max(s_holeRadius, 0.000001), 3.0)) {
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
    did.moved = to != from;
    if (!did.moved) return;
    did.sheetLaid = true;
    // Seen straight on at the hole's distance, which stroke() lays on the surface
    did.start = hole + from;
    did.end = hole + to;
    did.rideFrom = vec3(from, 0.0);
    did.rideTo = vec3(to, 0.0);
    // Light from near the hole climbs out of its well, by the particle's own distance
    float light = 1.0;
    if (hasHole && s_redshift > 0.0) {
      light = climbed(r, 1.0, did.shift);
      if (secondRadius > 0.0) light *= climbed(length(at - second), secondRadius, did.shift);
    }
    // What lives on the sheet is a disc's gas, as hot as a disc is at its distance from the nearer hole
    if (hasHole && s_heat > 0.0) {
      bool bySecond = secondRadius > 0.0 && length(at - second) < r;
      light *= heated(discHeat(bySecond ? length(at - second) : r, bySecond ? secondRadius : 1.0), did.shift);
    }
    // and is shifted by its own motion, seen from the sheet's camera: the side of the disc coming toward the
    // camera bluer and brighter, the side going away redder and dimmer
    if (s_doppler > 0.0 && hasHole && s_gravityStrength > 0.0) {
      vec3 velocity = u_sheetU.xyz * speed.x + u_sheetV.xyz * speed.y;
      vec3 place3 = u_sheetU.xyz * (to.x * ride_unit) + u_sheetV.xyz * (to.y * ride_unit) + u_sheetO.xyz;
      float shift = dopplerShift(velocity, -normalize(place3), lightIn(1.0 / max(s_holeRadius, 0.000001)));
      light *= exp2(s_beam * shift);
      did.shift += shift * s_shiftTint;
    }
    did.shown = light;
    did.own = length(to - from);
    did.fromBlast = length(hole + to - vec2(s_revealX, s_revealY));
  }
`
