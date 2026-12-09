// Motion: the laws the step's loops push a particle by (field_step.ts joins them; stepSpace and stepSheet
// call them). Newton's pull of a hole and how it falls with distance, the speed of light that
// follows from it, relativity's term, a circular orbit's speed, the rate of a body's own clock, Kerr's law
// round a hole that spins (its constants, its pull, its turn of space, its clocks), where a move meets a
// horizon, Inertia and the push a change of the flight gives; then Expansion, space growing between the
// flight's matter.
// Each is a function of the step's numbers (s_<name>) and of what it is given, and keeps nothing: a law that
// holds for any body is written here once, for a hole whose shadow's radius it is handed
import { LAST_ORBIT, LEAST_CAPTURE, PHOTON_SPHERE, SHADOW_RADII } from './units'

// The most pieces a particle that keeps its speed is stepped in off the sheet for each 60 Hz frame its step
// is long (a bound the shader's time holds: a frame of frameScale 6 takes 48), and the share of its
// distance from the nearer hole a piece may carry it in its own time (the step's precision, which a model of
// the step in Node reads too: scripts/laws/step_model.mjs)
export const FIELD_STEPS = 8
export const FIELD_PIECE = 0.1

// A hole's own measure, which the step and the gas's census both read: Schwarzschild radii in the radius of
// the shadow and the nearest a horizon takes as a share of its radius (units.ts), the speed of light that
// follows from the field's gravity, a body's energy round a hole that does not spin and its constants round
// one that does (Kerr's, kerrHeld), the turn of space round a spinning hole, and whether matter is bound to a
// hole
export const HOLE_GLSL = `  const float SHADOW_RADII = ${SHADOW_RADII};
  const float LEAST_CAPTURE = ${LEAST_CAPTURE};

  // The speed of light per 60 Hz frame, in the unit "unitScale" turns CSS pixels into. It follows from the
  // field's own gravity: the shadow is SHADOW_RADII Schwarzschild radii across and c^2 = 2 GM / r_s. The
  // scene hands the pull over as Gravity times the one the orbiting stars' speed of light gives a hole
  // of this size (advance in scene.ts), so at Gravity 1 the field's light and clock are theirs, at any
  // size of the frame. 0 while gravity is off or pushes
  float lightIn (float unitScale) {
    return sqrt(max(2.0 * SHADOW_RADII * s_gravityStrength * s_holeRadius, 0.0)) * unitScale;
  }

  // The energy per mass of a body "from" a hole whose shadow is "shadow" across, "dist" away, moving at
  // "velocity" by its own clock beside space as it turns there, with light's speed "light", squared, as one
  // who turns with space counts it: alpha gamma, the lapse times its Lorentz factor, which round a hole that
  // does not spin is all of it. On a Schwarzschild hole's geodesic (alpha gamma)^2 = (1 - r_s / r)
  // (1 + u_t^2) + u_r^2, u_t its speed round the hole and u_r along the radius, in the speed of light;
  // 1 - r_s / r is held at 0 inside the horizon
  float energySq (vec3 from, float dist, float shadow, vec3 velocity, float light) {
    float lapse = max(1.0 - shadow / (SHADOW_RADII * max(dist, 0.000001)), 0.0);
    float along = 0.0;
    float aroundSq = 0.0;
    if (light > 0.0) {
      vec3 u = velocity / light;
      along = dot(u, from) / max(dist, 0.000001);
      aroundSq = max(dot(u, u) - along * along, 0.0);
    }
    return lapse * (1.0 + aroundSq) + along * along;
  }

  // ---- Kerr's law: matter round a hole that spins (kerr_orbit.ts is its twin, word for word) ----
  // Lengths in the hole's Schwarzschild radii and speeds in light's, so GM = 1/2 and the hole's a = spin / 2,
  // spin its a / M. A place is the hole's Boyer-Lindquist r, theta and phi about the spin's axis laid out
  // flat, and a body's motion is w: along the radius dr / ds, across it its momentum about the middle over r
  // and about the axis over its distance from the axis, s being its time ds = (r^2 / Sigma) dtau. In s the
  // geodesic is w moving the place straight, the pull (kerrPull) and a turn about the axis (kerrTurn), with
  // the body's constants (kerrHeld) held while a piece is taken; at no spin, Schwarzschild's (wellPull)

  // The horizon of a hole of this spin, in Schwarzschild radii, M (1 + sqrt(1 - chi^2)) (units.ts)
  float kerrHorizon (float spin) {
    return 0.5 * (1.0 + sqrt(max(1.0 - spin * spin, 0.0)));
  }

  // How fast space turns "r" from a hole of this spin and "cosTheta" from its axis as a cosine, radians for
  // each r_s / c of a far camera's clock: omega = 2 G M a r / A, Lense-Thirring's 2 G J / (c^2 r^3) far out
  // and the hole's own turn at its horizon. The turn of what has no angular momentum about the axis
  float spaceTurn (float r, float cosTheta, float spin) {
    float a = 0.5 * spin;
    float r2 = r * r;
    float delta = r2 - r + a * a;
    return a * r / ((r2 + a * a) * (r2 + a * a) - a * a * delta * (1.0 - cosTheta * cosTheta));
  }

  // A body's constants, "at" from the hole moving at "w" (the hole's units), round a spin about the unit
  // "axis": its energy per mass E, its angular momentum about the axis L, Carter's K and Q. E = omega L +
  // sqrt(D) / A, which has a root for any w outside the horizon. A place nearer than LEAST_CAPTURE of the
  // horizon is taken as there, along its radius, by this and the laws below (only with no horizon)
  vec4 kerrHeld (vec3 at, vec3 w, vec3 axis, float spin) {
    float a = 0.5 * spin;
    float a2 = a * a;
    float placed = length(at);
    float r = max(placed, LEAST_CAPTURE * kerrHorizon(spin));
    float r2 = r * r;
    float up = dot(at, axis) / placed;
    float cosSq = up * up;
    float sigma = r2 + a2 * cosSq;
    float delta = r2 - r + a2;
    float big = (r2 + a2) * (r2 + a2) - a2 * delta * (1.0 - cosSq);
    vec3 turned = cross(at, w) * (r / placed);
    float ell = dot(turned, axis);
    float ellSq = dot(turned, turned);
    float along = dot(at, w) / placed;
    float d = big * (r2 * r2 * along * along + delta * (sigma + ellSq)) - a2 * delta * ell * ell * (sigma + r);
    float energy = (a * r * ell + sqrt(max(d, 0.0))) / big;
    float q = ellSq - ell * ell + a2 * cosSq * (1.0 - energy * energy);
    return vec4(energy, ell, q + (ell - a * energy) * (ell - a * energy), q);
  }

  // Whether a body "from" a hole whose shadow is "shadow" across, moving at "velocity" by its own clock (w,
  // the step's speed), is bound to the hole: its energy per mass under 1, what it would have at rest
  // infinitely far. Round a hole that does not spin that energy is alpha gamma (energySq), and round one
  // spinning at "spin" (its axis times its chi) Kerr's E (kerrHeld), which is alpha gamma and the turn of
  // space times its angular momentum about the axis, omega L (Bardeen, Press and Teukolsky 1972). What is not
  // bound flies off for good. With no light (no pull) it is all taken as bound, as matter in orbit was before
  // the jets' field could throw any out
  bool boundTo (vec3 from, vec3 velocity, float shadow, float light, vec3 spin) {
    if (light <= 0.0) return true;
    float size = length(spin);
    if (size > 0.0) return kerrHeld(from * (SHADOW_RADII / shadow), velocity / light, spin / size, size).x < 1.0;
    return energySq(from, length(from), shadow, velocity, light) < 1.0;
  }
`

export const LAWS_GLSL = `  // Nature's constants (units.ts): the last stable orbit round a hole that does not spin and the photon
  // sphere in Schwarzschild radii, and a hole's own measure (HOLE_GLSL), Schwarzschild radii in the radius of
  // the shadow as the orbiting stars count them
${HOLE_GLSL}
  const float LAST_ORBIT = ${LAST_ORBIT.toFixed(1)};
  const float PHOTON_SPHERE = ${PHOTON_SPHERE.toFixed(1)};
  // The most pieces a particle that keeps its speed is stepped in off the sheet for each 60 Hz frame its step
  // is long (a bound the shader's time holds: a frame of frameScale 6 takes 48), and the share of its
  // distance from the nearer hole a piece may carry it in its own time
  const int FIELD_STEPS = ${FIELD_STEPS};
  const float FIELD_PIECE = ${FIELD_PIECE};
  // Expansion: a particle of the flight is out of the field past this many birth discs' radii to the side,
  // and, while space shrinks, within this share of Field Depth of the middle it shrinks toward
  const float EXPANSE_SIDE = 1.0;
  const float EXPANSE_MIDDLE = 0.02;

  // How the pull falls with distance, from the square of radius / distance: that square itself at Pull
  // Falloff 2, Newton's law, and the power the knob names otherwise
  float pullFall (float ratioSq) {
    return s_gravityFalloff == 2.0 ? ratioSq : pow(ratioSq, 0.5 * s_gravityFalloff);
  }

  // Newton's pull at "dist" from a hole whose shadow is "shadow" across, per 60 Hz frame squared, in the
  // unit "unitScale" turns CSS pixels at the hole's distance into: the law the step
  // pushes by. GM / R^2 at the edge of the main hole's shadow is s_gravityStrength, in CSS pixels, and a
  // hole's mass is its size, so a second hole half as wide pulls twice as hard at its own edge
  float pullAt (float dist, float shadow, float unitScale) {
    return s_gravityStrength * unitScale * (s_holeRadius * unitScale / shadow) * pullFall(shadow * shadow / max(dist * dist, 0.000001));
  }

  // What Newton's pull is multiplied by for Relativity. By its own clock a body round a Schwarzschild hole
  // moves by -GM / r^2 (1 + 3 L^2 / (c^2 r^2)), L its angular momentum per mass round the hole, and that
  // term is the whole of relativity for it: the last stable orbit at three Schwarzschild radii, the plunge
  // inside it, the turn of an ellipse's long axis by 6 pi GM / (c^2 a (1 - e^2)) a pass, as the orbiting
  // stars move (orbiters.ts). "momentumSq" is L^2, in one unit with "dist" and the speed of light "light";
  // what keeps no speed falls as Newton has it. Relativity takes that share of the term
  float wellPull (float momentumSq, float dist, float light) {
    if (s_relativity <= 0.0 || light <= 0.0) return 1.0;
    return 1.0 + 3.0 * s_relativity * momentumSq / max(light * light * dist * dist, 0.000001);
  }

  // The speed of a circular orbit at "dist" from a hole whose Newton's pull there is "pull", which matter
  // born in orbit starts at: v^2 = r g (1 + 3 v^2 / c^2), so v^2 = r g / (1 - 3 r g / c^2), a third of
  // the speed of light squared on the last stable orbit. Held near the photon sphere, inside which no
  // orbit is a circle
  float circularSpeed (float dist, float pull, float light) {
    float newton = dist * pull;
    float share = light > 0.0 ? 3.0 * s_relativity * newton / (light * light) : 0.0;
    return sqrt(newton / max(1.0 - share, 0.1));
  }

  // The rate of a far camera's clock at which a body's own clock runs (Far Clock): d tau / dt =
  // (1 - r_s / r) / E, with E its energy per mass (energySq). "from" runs from the hole to the body and is
  // "dist" long, round a hole whose shadow is "shadow" across. At rest it is sqrt(1 - r_s / r); at the
  // horizon it is 0, which is why a far camera never sees anything cross it
  float ownClock (vec3 from, float dist, float shadow, vec3 velocity, float light) {
    float lapse = max(1.0 - shadow / (SHADOW_RADII * max(dist, 0.000001)), 0.0);
    return lapse / sqrt(max(energySq(from, dist, shadow, velocity, light), 0.000001));
  }

  // Kerr's law goes on (HOLE_GLSL holds its horizon, its turn of space and a body's constants, kerrHeld).
  // Kerr's pull on a body "at" from the hole with the constants "held", as shares of Newton's G M / r^2:
  // x the part along the radius beyond Newton's own with the spin squared or none (Relativity's), y the part
  // along the radius that changes sign with the spin, the push the turning of space gives what goes round
  // with it or against it (Frame Drag's), z the part along the axis, toward the equator for what is bound.
  // The pull is -(G M / r^2) ((1 + x + y) at / r + z axis)
  vec3 kerrPull (vec3 at, vec3 axis, float spin, vec4 held) {
    float a = 0.5 * spin;
    float a2 = a * a;
    float placed = length(at);
    float r = max(placed, LEAST_CAPTURE * kerrHorizon(spin));
    float r2 = r * r;
    float cosTheta = dot(at, axis) / placed;
    float bound = 1.0 - held.x * held.x;
    float odd = -2.0 * a * held.x * held.y;
    return vec3(
      3.0 * (held.z - odd) / r2 - 4.0 * a2 * held.w / (r2 * r) - 2.0 * a2 * bound * (1.0 + 2.0 * cosTheta * cosTheta) / r,
      3.0 * odd / r2,
      2.0 * a2 * bound * cosTheta / r
    );
  }

  // How fast the hole turns a body "at" from it with the constants "held" round its axis, radians for each
  // r_s / c of s: x the turn of space itself, the frame that does not turn against space carried round at
  // omega for the time it keeps (Frame Drag's), y the rest of the hole's turn of its place (Relativity's)
  vec2 kerrTurn (vec3 at, vec3 axis, float spin, vec4 held) {
    float a = 0.5 * spin;
    float placed = length(at);
    float r = max(placed, LEAST_CAPTURE * kerrHorizon(spin));
    float delta = r * r - r + a * a;
    float space = a * (held.x - spaceTurn(r, dot(at, axis) / placed, spin) * held.y) / (r * delta);
    return vec2(space, a * (r * held.x - a * held.y) / (r * r * delta) - space);
  }

  // The pace of the clocks a body "at" from the hole with the constants "held" is moved by: x its own
  // against a far camera's, dtau / dt = Sigma Delta / (A E - 2 G M a r L), (1 - r_s / r) / E at no spin
  // (ownClock), and y its own against s, dtau / ds = Sigma / r^2
  vec2 kerrClock (vec3 at, vec3 axis, float spin, vec4 held) {
    float a = 0.5 * spin;
    float a2 = a * a;
    float placed = length(at);
    float r = max(placed, LEAST_CAPTURE * kerrHorizon(spin));
    float r2 = r * r;
    float up = dot(at, axis) / placed;
    float cosSq = up * up;
    float sigma = r2 + a2 * cosSq;
    float delta = r2 - r + a2;
    float big = (r2 + a2) * (r2 + a2) - a2 * delta * (1.0 - cosSq);
    return vec2(sigma * delta / (big * held.x - a * r * held.y), sigma / r2);
  }

  // The square of the rate of a clock that does not turn against space "r" from a hole of this spin and
  // "cosTheta" from its axis, against a far camera's: alpha^2 = Sigma Delta / A, 1 - r_s / r at no spin. Its
  // light climbs out of the well by alpha. 0 at the horizon and inside it
  float kerrLapse (float r, float cosTheta, float spin) {
    float a = 0.5 * spin;
    float a2 = a * a;
    float r2 = r * r;
    float cosSq = cosTheta * cosTheta;
    float delta = r2 - r + a2;
    return max((r2 + a2 * cosSq) * delta / ((r2 + a2) * (r2 + a2) - a2 * delta * (1.0 - cosSq)), 0.0);
  }

  // The speed round the hole a body on a circular orbit "r" out in the equator keeps (w's part round the
  // axis, L / r, in the speed of light), round a hole of this spin (negative: going against its turn):
  // sqrt(G M / (r - 3 G M)) at no spin. Inside the photon orbit, the speed of one a tenth of the way out
  float kerrCircle (float r, float spin) {
    float a = 0.5 * spin;
    float root = sqrt(0.5);
    float rootR = sqrt(r);
    float free = max(r * rootR - 1.5 * rootR + 2.0 * a * root, 0.1 * r * rootR);
    return root * (r * r - 2.0 * a * root * rootR + a * a) / (pow(r, 1.75) * sqrt(free));
  }

  // Frame Drag's share of a spinning hole's turn of space "away" from it, its shadow "shadow" across: Frame
  // Drag itself, steepened by Drag Falloff powers of the distance (0 is nature's), held at the Schwarzschild
  // radius
  float dragAt (float away, float shadow) {
    return s_dragFalloff == 0.0 ? s_frameDrag : s_frameDrag * pow(shadow / max(away, shadow / SHADOW_RADII), s_dragFalloff);
  }

  // The pull a hole spinning at "spin" about the unit "axis" gives a body "from" it, "away" long, with the
  // constants "held", Newton's pull there per unit of distance being "newton" (pullAt over the distance) and
  // its Schwarzschild radius "schwarzschild": Kerr's (kerrPull), Relativity's share of its part along the
  // radius that does not change sign with the spin and of its part along the axis, and "push" of the part that
  // does, the push the turning of space gives what moves through it: Frame Drag's share (dragAt), a third of
  // Drag Falloff more, as a turn that falls one power faster pushes, or 0 for what keeps no speed
  vec3 spunPull (vec3 from, float away, vec3 axis, float spin, vec4 held, float schwarzschild, float push, float newton) {
    vec3 spun = kerrPull(from / schwarzschild, axis, spin, held);
    return -(from * (1.0 + s_relativity * spun.x + push * spun.y) + axis * (away * s_relativity * spun.z)) * newton;
  }

  // How far the pull along the radius misses holding a body at its distance: the square of "speed", its
  // speed along the unit "round" across the radius, less what the pull (spunPull) gives along the radius
  // times the distance. 0 on a circle, or round a spinning hole off its equator on a spherical orbit
  float orbitMiss (vec3 from, float away, vec3 round, float speed, float light, vec3 axis, float spin, float schwarzschild, float push, float newton) {
    vec4 held = kerrHeld(from / schwarzschild, round * (speed / light), axis, spin);
    return speed * speed + dot(spunPull(from, away, axis, spin, held, schwarzschild, push, newton), from);
  }

  // The speed matter born in orbit starts at, "from" a hole and "away" from it, going round along the unit
  // "round" across the radius, where Newton's pull is "pull": the speed the pull the step pushes by holds at
  // that distance (|w|^2 = -pull . from). Round a hole that does not spin that is circularSpeed. Round a hole
  // spinning at "spin" about "axis", whose Schwarzschild radius is "schwarzschild" and Frame Drag's push
  // "push", it is Kerr's circle in the equator, and off it the spherical orbit through that place (R = R' = 0,
  // Carter's radial function and its slope): the speed's own constants take part in the pull, so it is found
  // by the secant method from Kerr's circle in the equator for the spin as the orbit's plane has it
  // (kerrCircle), a few percent off at most, which four rounds bring to what a float holds. Held within half
  // and twice that, where the pull holds nothing on a circle (inside the photon orbit, or a Frame Drag so
  // strong its push outweighs the pull). The miss is worked out at one call, the guess's in the loop's first
  // pass: a card's compiler writes a function out again at each of its calls, and the guess's own call
  // before the loop wrote Kerr's law out a second time (docs/frame_cost.md, "Kerr's law written out once")
  float orbitSpeed (vec3 from, float away, vec3 round, float pull, float light, vec3 axis, float spin, float schwarzschild, float push) {
    float speed = circularSpeed(away, pull, light);
    if (spin == 0.0 || light <= 0.0) return speed;
    float r = away / schwarzschild;
    float newton = pull / away;
    float guess = speed + s_relativity * light * (kerrCircle(r, spin * dot(axis, cross(from, round)) / away) - kerrCircle(r, 0.0));
    float before = guess;
    float missBefore = 0.0;
    float now = guess;
    for (int i = 0; i <= 4; i++) {
      float miss = orbitMiss(from, away, round, now, light, axis, spin, schwarzschild, push, newton);
      if (i == 0) {
        missBefore = miss;
        now = guess * 1.01;
        continue;
      }
      if (miss == missBefore) break;
      float next = clamp(now - miss * (now - before) / (miss - missBefore), 0.5 * guess, 2.0 * guess);
      before = now;
      missBefore = miss;
      now = next;
    }
    return now;
  }

  // "v" turned by "angle" about the unit vector "axis"
  vec3 turnAbout (vec3 v, vec3 axis, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return v * c + cross(axis, v) * s + axis * (dot(axis, v) * (1.0 - c));
  }

  // How far along the straight move from "from" to "to" it first comes within "reach" of "centre", as a share
  // of the move, or -1 when it does not: a horizon takes what a move carries within it, wherever along the
  // move, so nothing steps over one. The nearest the move comes to the centre is one dot product and a clamp,
  // and only a move that comes that near takes a root, to go back to where it met the sphere. Every loop
  // that a horizon takes from tests its moves by it (stepSpace, stepSheet)
  float horizonMet (vec3 from, vec3 to, vec3 centre, float reach) {
    vec3 move = to - from;
    vec3 off = centre - from;
    float moveSq = dot(move, move);
    float along = moveSq > 0.0 ? clamp(dot(off, move) / moveSq, 0.0, 1.0) : 0.0;
    vec3 miss = off - move * along;
    float inside = reach * reach - dot(miss, miss);
    if (inside <= 0.0) return -1.0;
    return moveSq > 0.0 ? max(along - sqrt(inside / moveSq), 0.0) : 0.0;
  }

  // Inertia over a kick of "span" frames (half a piece, which Far Clock may shorten): the share of its speed
  // beside the flight's a particle keeps (the flight makes up the rest), and how many times the push per
  // 60 Hz frame adds to it. Per 60 Hz frame that speed keeps the share Inertia and gains the push, so two half
  // kicks give what one whole kick would. Matter in orbit ("whole") and the field at Inertia 1 keep all of
  // it, which is free fall; at Inertia 0 the speed is the flight's and the push alone, a step taken once and
  // nothing of it kept, the motion the scene had before particles kept any speed
  vec2 inertiaOver (float span, bool whole) {
    if (whole || s_inertia >= 1.0) return vec2(1.0, span);
    if (s_inertia <= 0.0) return vec2(0.0, 1.0);
    float keep = pow(s_inertia, span);
    return vec2(keep, (1.0 - keep) / (1.0 - s_inertia));
  }

  // sinh(p - q) of two rapidities given by their sinh, p and q: sinh p cosh q - cosh p sinh q, worked out as
  // (p - q) (p + q) / sinh(p + q) where p and q have one sign, so two near ones give their small difference
  // and not that of two near large numbers
  float sinhApart (float p, float q) {
    float pCosh = sqrt(1.0 + p * p);
    float qCosh = sqrt(1.0 + q * q);
    return p * q > 0.0 ? (p - q) * (p + q) / (p * qCosh + pCosh * q) : p * qCosh - pCosh * q;
  }

  // The flight is the motion of the frame the camera and the holes share through the matter, and a change of
  // it from "from" to "to" (the speed toward the camera matter at rest in the flight's frame had and has, as
  // a body's own clock counts it) is that frame speeding up or slowing: everything that moves in it and is
  // not held to it feels the same push at once, as an accelerated frame's push is the same for every body.
  // The speeds add as relativity adds them: "u", a speed its own clock counts, is boosted along the line of
  // flight by the change of the flight's rapidity, d, so its own rapidity along the line, z, goes to z - d and
  // the speed across the line stays: u_z = c a sinh z, a = sqrt(1 + u_across^2 / c^2), goes to c a sinh(z -
  // d). With no speed of light ("light" 0, gravity off) the speeds add as Newton has them. Each sinh of a
  // difference of rapidities is sinhApart's: so a body at rest in a flight near light's that stops comes to
  // rest, and not to the difference of two numbers each gamma^2 times its speed.
  // The push changes speeds and moves no place: a simplification, taken on 09.12.2026 by the operator's
  // standing word (CLAUDE.md, "Working here": a decision is taken as recommended), for now, since the scene
  // draws matter where it stands now and not where its light shows it, and the true picture of a fast flight
  // (light that takes its time, and aberration) is F4 of docs/physics_plan.md, after D1. What it leaves out:
  // relativity of simultaneity. The new frame's present is the old one tilted, so a body at depth z would be
  // found where it stands the change of the flight's speed, in light's, times z / c later (sooner on a
  // slow-down), and the field would be shortened along the flight by the change's gamma. Where it stops
  // holding: the hole stands 44 light-frames from the camera at 16:9 and the far end of the default field
  // 148, so a step of Base Speed from 1.5 to 3 (0.044 c) would move the far end's present by 6.6 frames
  // (gamma 1.001), and a step toward light's speed by up to 147 frames with a shortening of 8.5 (1.5 to
  // 300). What nature's law would cost: in the frame of a change each particle stepped through that much more
  // of its own time, up to 150 steps at once (some 0.45 s of the integrated card at 24 000 particles), and on
  // a slow-down back in time, which a forward step cannot do without the field's history, 23 floats a
  // particle a frame (330 MB for 150 frames at 24 000 particles, 2.8 GB at 200 000), to undo what a horizon
  // took; the stars, the pair and the clocks at the hole's depth would move by the hole's own shift
  vec3 flightKick (vec3 u, float from, float to, float light) {
    if (light <= 0.0) return vec3(u.xy, u.z - (to - from));
    float turn = sinhApart(to / light, from / light);
    float across = sqrt(1.0 + dot(u.xy, u.xy) / (light * light));
    return vec3(u.xy, light * across * sinhApart(u.z / (light * across), turn));
  }

  // Expansion: space itself grows, by the same share of every distance a second, so the flight's matter
  // moves apart and from any place the rest recedes at a speed that goes as its distance, Hubble's law.
  // It is drawn from the point the camera circles, the middle of the field at the hole's depth: "p" is
  // carried away from there by the share space grew this step (toward it while space shrinks). Matter in
  // orbit, on the sheet or in a shape is bound and keeps its size, as a galaxy does
  vec3 expanded (vec3 p) {
    vec3 middle = vec3(0.0, 0.0, s_holeDepth);
    return middle + (p - middle) * exp(s_expansion * s_frameScale);
  }

  // Whether Expansion has carried a particle out of the field: past its far end or its side while space
  // grows, into the middle while it shrinks. It is then made anew anywhere in the field (rebirth): matter
  // made evenly everywhere in a space that grows evenly keeps the field as full at every place
  bool expandedOut (vec3 p) {
    if (s_expansion > 0.0) return p.z > s_farZ || dot(p.xy, p.xy) > EXPANSE_SIDE * EXPANSE_SIDE * s_spawnRadius * s_spawnRadius;
    vec3 from = p - vec3(0.0, 0.0, s_holeDepth);
    return dot(from, from) < EXPANSE_MIDDLE * EXPANSE_MIDDLE * s_farZ * s_farZ;
  }
`
