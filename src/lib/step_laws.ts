// Motion: the laws the step's loops (stepSpace, stepSheet) push a particle by, joined by field_step.ts.
// - here: Newton's pull, light's speed, relativity's term, orbits, clocks, horizons, Inertia, the push a change of the
//   flight gives, and of Kerr the constants and the turn of space
// - Kerr's pull, turn of a body and clocks are in step_kerr.ts, whose text LAWS_GLSL joins where it stands; Expansion
//   in step_expansion.ts; a body's laws by its index in step_bodies.ts
// - each law is a function of the step's numbers (s_<name>) and of what it is given, and keeps nothing: one that holds
//   for any body is written once, for a hole whose shadow's radius it is handed
import { KERR_GLSL } from './step_kerr'
import { GROWN_GLSL } from './step_kerr_grown'
import { PAIR_GLSL } from './step_pair'
import { EXPANSION_GLSL } from './step_expansion'
import { STREAM_GLSL } from './step_stream'
import { BOUNDS_GLSL } from './step_bounds'
import { BODY_LAWS_GLSL } from './step_bodies'
import { LAST_ORBIT, LEAST_CLIMB, PAIR_FLOOR, PHOTON_SPHERE, SHADOW_RADII, horizonRadius, leastRoom } from './units'
// The step's units and bounds, for the modules and the step's model that read them here (step_bounds.ts)
export { BIRTH_BAND_LEAST, BIRTH_CAPTURE_PAD, BIRTH_OFF_CAPTURE, BIRTH_OFF_WELL, EXPANSE_LEAST, EXPANSE_MIDDLE, EXPANSE_SIDE, ORBIT_FORCE_UNIT, SPEED_LEAST, SPEED_MOST, VISCOUS_KEEP, speedTail } from './step_bounds'

// The most pieces a particle that keeps its speed is stepped in off the sheet for each 60 Hz frame of its step (a bound
// the shader's time holds: a frame of frameScale 6 takes 768, run only by a particle that needs them), and the share of
// its room a piece may carry it in its own time (pieceSpan: the geometric mean of room and distance any way, the room
// along the radius round a spin; fieldRoom), the step's precision, which the Node model of the step reads too
// (scripts/laws/step_model.mjs).
// Near a fast spin's horizon the room takes a fall into 0.998 up to 77 pieces a 60 Hz frame, and one in 60 000 steps of
// the past more than 96; with FIELD_STEPS at 8, 64 or 96 a body needing more is rushed, its last piece what is left of
// the frame, and thrown at a hundred c or more (scripts/laws/birth.mjs, "Near a spinning hole of a pair")
export const FIELD_STEPS = 128
export const FIELD_PIECE = 0.1

/**
 * Twin of fieldRoom of the step's text, which says why: the room round a hole `away` from it, of Schwarzschild radius
 * `rs` and spin `spin`, its field read no nearer than `held`; `slowed` above 0 where a far camera's clock slows its own
 */
export function fieldRoom (away: number, held: number, rs: number, spin: number, slowed: number) {
  return spin > 0 || slowed > 0 ? Math.max(Math.max(away, held) - rs * horizonRadius(spin), rs * leastRoom(spin)) : away
}

// Twin of pieceSpan of the step's text, which says why: `along` the body's speed along the radius from the hole of
// least room, `fast` its speed and `pull` the pull on it, by its own time; `pace` that time in the far camera's
export function pieceSpan (along: number, fast: number, pull: number, room: number, wide: number, nearest: number, turnSpeed: number, pace: number) {
  const quick = Math.max(fast, Math.sqrt(pull * nearest))
  return FIELD_PIECE * Math.min(room / Math.max(Math.abs(along) * pace, 1e-6), wide / Math.max(quick * pace, 1e-6), nearest / Math.max(turnSpeed * pace, 1e-6))
}

// Twins of ownSpan and farSpan of the step's text, which say why: `start` the pace (s a unit of far time) where a piece
// opens, `slope` its change a unit of s; farSpan gives 1e18 where the pace would reach nothing first
export function ownSpan (piece: number, start: number, slope: number) {
  const x = Math.min(slope * piece, 40)
  return start * piece * (x === 0 ? 1 : Math.expm1(x) / x)
}
export function farSpan (own: number, start: number, slope: number) {
  const x = slope * own / start
  if (x <= -1) return 1e18
  return own / start * (x === 0 ? 1 : Math.log1p(x) / x)
}
// A hole's own measure, which the step and the gas's census both read; nature's constants from units.ts
export const HOLE_GLSL = `  const float SHADOW_RADII = ${SHADOW_RADII};
  const float LEAST_CLIMB = ${LEAST_CLIMB};
  const float PAIR_FLOOR = ${PAIR_FLOOR};
  const float PHOTON_SPHERE = ${PHOTON_SPHERE.toFixed(1)};

  // Light's speed per 60 Hz frame, "unitScale" the unit a CSS pixel makes: the world's (s_light, world.light in
  // units.ts), which the orbiting stars, the pair, the blast's fronts and the ringdowns keep time by, at any Gravity
  // and with no hole, so the field's clocks, its Doppler shift and the push of a change of flight are Einstein's
  // everywhere. Twin: fieldLight in particle_simulation.ts
  float lightIn (float unitScale) {
    return s_light * unitScale;
  }

  // The pull at the edge of the main hole's shadow, CSS pixels per 60 Hz frame squared: Gravity x nature's G M / R^2
  // for a hole that size. A hole's mass is its size: G M = c^2 r_s / 2, r_s = R / SHADOW_RADII, c the world's light. R
  // is held at a pixel, a floor against a division by zero while a hole forms; below 0 it pushes. Twin: edgePull in
  // particle_simulation.ts
  float edgePull () {
    return s_gravityStrength * s_light * s_light / (2.0 * SHADOW_RADII * max(s_holeRadius, 1.0));
  }

  // The well of a hole that does not spin, "r" r_s from it in a growing space whose turnaround radius stands "lift"
  // past the photon sphere: Kottler's g_tt = 1 - 1 / r - (H r / c)^2 over its value at that radius, 1 past it, 0 at the
  // horizon and inside, written with no difference of near numbers; 1 - r_s / r at no growth (lift 0). Twin: holeWell
  // of units.ts, which says why
  float holeWell (float r, float lift) {
    if (lift <= 0.0) return max(1.0 - 1.0 / r, 0.0);
    float turn = PHOTON_SPHERE + lift;
    if (r >= turn) return 1.0;
    float x = r / turn;
    return max(1.0 - (1.0 - x) * (1.0 - x) * (x + 2.0) / (2.0 * x * lift), 0.0);
  }

  // holeWell "dist" from a hole of shadow radius "shadow": the squared rate of a clock at rest there against a far
  // camera's, 1 - r_s / r at "lift" 0. The main hole's s_holeLift is above 0 for a lone still hole alone (a spinning
  // one's well is Kerr and de Sitter's, kerrLapse); round a pair stepSpace gives its holes s_pairMainLift and
  // s_pairSecondLift, the sheet and step_past.ts give both 0
  float wellOf (float dist, float shadow, float lift) {
    float well = max(1.0 - shadow / (SHADOW_RADII * max(dist, 0.000001)), 0.0);
    if (lift <= 0.0) return well;
    return holeWell(SHADOW_RADII * max(dist, 0.000001) / shadow, lift);
  }

  // What a body's radial energy term is counted against, "dist" from the hole: within its turnaround radius the top of
  // Kottler's g_tt, lift over the radius, Kottler's static space being that much shorter along the radius there than
  // the scene's, against the turnaround radius's clock; 1 past it and at no growth
  float wellTop (float dist, float shadow, float lift) {
    if (lift <= 0.0) return 1.0;
    float turn = PHOTON_SPHERE + lift;
    return SHADOW_RADII * dist < turn * shadow ? lift / turn : 1.0;
  }

  // (alpha gamma)^2: the squared energy per mass of a body as the ZAMO counts it, the lapse times its Lorentz factor,
  // all of it round a hole that does not spin. The body is "from" the hole, "dist" away, moving at "velocity" by its
  // own clock beside space as it turns there. On a Schwarzschild hole's geodesic (alpha gamma)^2 = (1 - r_s / r) (1 +
  // u_t^2) + u_r^2, u_t its speed round the hole and u_r along the radius, in light's; in a growing space the well
  // (wellOf) stands for 1 - r_s / r and u_r^2 is over the well's top (wellTop); the lapse is held at 0 inside the
  // horizon
  float energySq (vec3 from, float dist, float shadow, vec3 velocity, float light, float lift) {
    float lapse = wellOf(dist, shadow, lift);
    float along = 0.0;
    float aroundSq = 0.0;
    if (light > 0.0) {
      vec3 u = velocity / light;
      along = dot(u, from) / max(dist, 0.000001);
      aroundSq = max(dot(u, u) - along * along, 0.0);
    }
    // wellTop's inverse, worked out once a frame (s_holeStretch; s_holeTurn 0 with no growth, which only a lone still
    // hole takes): Direct3D flattens a branch here, so one comparison and no division
    return lapse * (1.0 + aroundSq) + along * along * (SHADOW_RADII * dist < s_holeTurn * shadow ? s_holeStretch : 1.0);
  }

  // ---- Kerr's law: matter round a hole that spins (kerr_orbit.ts is its twin, word for word) ----
  // Lengths in the hole's r_s and speeds in light's, so GM = 1/2 and a = spin / 2, spin its a / M. A place is the
  // hole's Boyer-Lindquist r, theta and phi about the spin's axis laid out flat. A body's motion is w: along the radius
  // dr / ds, across it its momentum about the middle over r and about the axis over its distance from the axis, s being
  // its time, ds = (r^2 / Sigma) dtau. In s the geodesic is w moving the place straight, the pull (kerrPull) and a turn
  // about the axis (kerrTurn), with the body's constants (kerrHeld) held while a piece is taken; at no spin,
  // Schwarzschild's (wellPull)

  // The horizon, M (1 + sqrt(1 - chi^2)), in r_s (units.ts)
  float kerrHorizon (float spin) {
    return 0.5 * (1.0 + sqrt(max(1.0 - spin * spin, 0.0)));
  }

  // The nearest a horizon of this spin takes what falls to it, in r_s: where a climb out of the well leaves LEAST_CLIMB
  // on the spin's axis (twin: leastCapture of units.ts, which says why). Kerr's terms hold r there
  float leastCapture (float spin) {
    return kerrHorizon((1.0 - LEAST_CLIMB) * spin) / (1.0 - LEAST_CLIMB);
  }

  // leastCapture's distance outside the horizon, in r_s, with no difference of near numbers: a float keeps seven digits
  // of each radius and would leave four of their difference (twin: leastRoom of units.ts)
  float leastRoom (float spin) {
    float kept = 1.0 - LEAST_CLIMB;
    return 0.5 * (LEAST_CLIMB / kept + LEAST_CLIMB * (2.0 - LEAST_CLIMB) / (kept * kept) /
      (sqrt(max(1.0 - kept * kept * spin * spin, 0.0)) / kept + sqrt(max(1.0 - spin * spin, 0.0))));
  }

  // The room a piece of the field's step has "away" from a hole of r_s "rs", its field read no nearer than "held"
  // (capture radius, a pair's floor). Round a spinning hole, or a still one in the pair's metric while a far camera's
  // clock slows its own ("slowed"): the distance from the horizon, over which Kerr's field in Boyer-Lindquist r changes
  // (a body's turn about the axis grows as 1 / Delta). Else the distance: a still hole alone needs no room, its far
  // clock taken through the pace's slope (ownSpan). Twin: fieldRoom of step_laws.ts
  float fieldRoom (float away, float held, float rs, float spin, float slowed) {
    return spin > 0.0 || slowed > 0.0 ? max(max(away, held) - rs * kerrHorizon(spin), rs * leastRoom(spin)) : away;
  }

  // omega = 2 G M a r / A, how fast space turns (what has no angular momentum about the axis) "r" from a hole of this
  // spin, "cosTheta" the cosine from its axis, radians per r_s / c of a far camera's clock: Lense-Thirring's 2 G J /
  // (c^2 r^3) far out, the hole's own turn at its horizon
  float spaceTurn (float r, float cosTheta, float spin) {
    float a = 0.5 * spin;
    float r2 = r * r;
    float delta = r2 - r + a * a;
    return a * r / ((r2 + a * a) * (r2 + a * a) - a * a * delta * (1.0 - cosTheta * cosTheta));
  }

${GROWN_GLSL}  // A body's constants, "at" from the hole moving at "w" (the hole's units), round a spin about the unit
  // "axis": x energy per mass E, y angular momentum about the axis L, z Carter's K, w Q. E = omega L + sqrt(D) / A,
  // which has a root for any w outside the horizon. A place nearer than the nearest a horizon takes (leastCapture) is
  // taken as there, along its radius, by this and the laws below (only with no horizon). In a lone spinning hole's
  // static frame in a growing space, Kerr and de Sitter's (grownHeld)
  vec4 kerrHeld (vec3 at, vec3 w, vec3 axis, float spin) {
    if (grownFrame > 0.0) return grownHeld(at, w, axis, spin);
    float a = 0.5 * spin;
    float a2 = a * a;
    float placed = length(at);
    float r = max(placed, leastCapture(spin));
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

  // Whether a body "from" a hole of shadow radius "shadow", moving at "velocity" by its own clock (w, the step's
  // speed), is bound to it: energy per mass under 1, that of one at rest infinitely far; what is not bound flies off
  // for good. Round a hole that does not spin the energy is alpha gamma (energySq), round one spinning at "spin" (its
  // axis times its chi) Kerr's E (kerrHeld), alpha gamma plus omega L (Bardeen, Press and Teukolsky 1972). With no pull
  // (Gravity at 0 or below) all is taken as bound, nothing throwing any out, and the turn of space is gated on the pull
  // as Frame Drag is. In a growing space nothing past the turnaround radius is bound (wellOf's "lift"), nor past a lone
  // spinning hole's on its axis (s_spinReach), within which, in its static frame, bound is Xi E under its value at rest
  // there, the root of s_spinTop, as the camera's clock counts it
  bool boundTo (vec3 from, vec3 velocity, float shadow, float light, vec3 spin, float lift) {
    if (s_gravityStrength <= 0.0 || light <= 0.0) return true;
    float size = length(spin);
#if STEP_SPIN
    if (size > 0.0) return kerrHeld(from * (SHADOW_RADII / shadow), velocity / light, spin / size, size).x < (grownFrame > 0.0 ? sqrt(grownTop) : 1.0) &&
      (s_spinGrowth <= 0.0 || SHADOW_RADII * length(from) < s_spinReach * shadow);
#endif
    return energySq(from, length(from), shadow, velocity, light, lift) < 1.0;
  }
`

// Shared by the step's pair motion and the light of a blast round a pair that moves (blast_echo_moving.ts)
export const TURN_GLSL = `  // "v" turned by "angle" about the unit vector "axis"
  vec3 turnAbout (vec3 v, vec3 axis, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return v * c + cross(axis, v) * s + axis * (dot(axis, v) * (1.0 - c));
  }`

export const LAWS_GLSL = `  // Nature's constants (units.ts): the last stable orbit round a hole that does not spin in Schwarzschild
  // radii, and a hole's own measure (HOLE_GLSL), Schwarzschild radii in the radius of
  // the shadow as the orbiting stars count them
${HOLE_GLSL}
  const float LAST_ORBIT = ${LAST_ORBIT.toFixed(1)};
  // The pieces' bounds (FIELD_STEPS, FIELD_PIECE: step_laws.ts says why)
  const int FIELD_STEPS = ${FIELD_STEPS};
  const float FIELD_PIECE = ${FIELD_PIECE};
  // step_bounds.ts's numbers, which says why
${BOUNDS_GLSL}
  // The pull's fall, from (radius / distance)^2: Pull Falloff 2 is Newton's law
  float pullFall (float ratioSq) {
    return s_gravityFalloff == 2.0 ? ratioSq : pow(ratioSq, 0.5 * s_gravityFalloff);
  }

  // Newton's pull at "dist" from a hole of shadow radius "shadow", per 60 Hz frame squared, in the unit "unitScale"
  // turns CSS pixels at the hole's distance into: the law the step pushes by. edgePull is GM / R^2 at the main hole's
  // shadow edge, in CSS pixels; a hole's mass is its size, so a second hole half as wide pulls twice as hard at its own
  // edge
  float pullAt (float dist, float shadow, float unitScale) {
    return edgePull() * unitScale * (s_holeRadius * unitScale / shadow) * pullFall(shadow * shadow / max(dist * dist, 0.000001));
  }

  // Relativity's factor on Newton's pull, s_gravityRelativity's share of the term. By its own clock a body round a
  // Schwarzschild hole moves by -GM / r^2 (1 + 3 L^2 / (c^2 r^2)), L its angular momentum per mass round the hole, the
  // whole of relativity for it: the last stable orbit at 3 r_s, the plunge inside it, the turn of an ellipse's long
  // axis by 6 pi GM / (c^2 a (1 - e^2)) a pass, as the orbiting stars move (orbiters.ts). "momentumSq" is L^2, in one
  // unit with "dist" and "light"; what keeps no speed falls as Newton has it
  float wellPull (float momentumSq, float dist, float light) {
    if (s_gravityRelativity <= 0.0 || light <= 0.0) return 1.0;
    return 1.0 + 3.0 * s_gravityRelativity * momentumSq / max(light * light * dist * dist, 0.000001);
  }

  // A circular orbit's speed, which matter born in orbit starts at, where Newton's pull at "dist" is "pull": v^2 = r g
  // (1 + 3 v^2 / c^2), so v^2 = r g / (1 - 3 r g / c^2), a third of c^2 on the last stable orbit. Relativity's share is
  // handed in ("relativity", s_gravityRelativity), so its twin, circularSpeed of orbit_age.ts, is held to it with no
  // step's numbers (scripts/mirrors/rows.mjs). The floor 0.1 is precision's, not a look: held near the photon sphere,
  // inside which no orbit is a circle and 1 - share reaches 0 and below
  float circularSpeed (float dist, float pull, float light, float relativity) {
    float newton = dist * pull;
    float share = light > 0.0 ? 3.0 * relativity * newton / (light * light) : 0.0;
    return sqrt(newton / max(1.0 - share, 0.1));
  }

  // Far Clock: the rate of a body's own clock by a far camera's, d tau / dt = (1 - r_s / r) / E, E its energy per mass
  // (energySq), the well (wellOf) standing for 1 - r_s / r. "from" is the hole to the body, "dist" long. At rest it is
  // the root of the well; at the horizon 0, so a far camera never sees anything cross it
  float ownClock (vec3 from, float dist, float shadow, vec3 velocity, float light, float lift) {
    float lapse = wellOf(dist, shadow, lift);
    return lapse / sqrt(max(energySq(from, dist, shadow, velocity, light, lift), 0.000001));
  }

${KERR_GLSL}
${TURN_GLSL}
${PAIR_GLSL}

  // The share of the straight move "from" to "to" at which it first comes within "reach" of "centre", or -1: a horizon
  // takes what a move carries within it anywhere along it, so nothing steps over one. The move's nearest point is a dot
  // product and a clamp; only a move coming that near takes a root, back along its line from the line's nearest point
  // to the sphere (not from the move's, which for a move ending inside while still closing in is its end, and would put
  // the meeting outside the sphere). Every loop a horizon takes from tests its moves by it (stepSpace, stepSheet)
  float horizonMet (vec3 from, vec3 to, vec3 centre, float reach) {
    vec3 move = to - from;
    vec3 off = centre - from;
    float moveSq = dot(move, move);
    float line = moveSq > 0.0 ? dot(off, move) / moveSq : 0.0;
    vec3 miss = off - move * clamp(line, 0.0, 1.0);
    if (dot(miss, miss) >= reach * reach) return -1.0;
    vec3 passes = off - move * line;
    return moveSq > 0.0 ? max(line - sqrt(max(reach * reach - dot(passes, passes), 0.0) / moveSq), 0.0) : 0.0;
  }

  // Inertia over a kick of "span" frames (half a piece, which Far Clock may shorten): x the share of its speed beside
  // the flight's a particle keeps (the flight makes up the rest), y how many times the push per 60 Hz frame is added. A
  // 60 Hz frame keeps the share Inertia and gains the push, so two half kicks give what one whole kick would. Matter in
  // orbit ("whole") and Inertia 1 keep all of it, free fall; at Inertia 0 the speed is the flight's and the push alone,
  // nothing of it kept
  vec2 inertiaOver (float span, bool whole) {
    if (whole || s_gravityInertia >= 1.0) return vec2(1.0, span);
    if (s_gravityInertia <= 0.0) return vec2(0.0, 1.0);
    float keep = pow(s_gravityInertia, span);
    return vec2(keep, (1.0 - keep) / (1.0 - s_gravityInertia));
  }

  // A kick of "span" frames under Inertia and Orbital Force's medium: the stream the flight's matter falls in, moving
  // with the flight and turning round the swirl's axis at w beside it, which draws a body toward its own speed at
  // "rate" a 60 Hz frame, as gas drags a grain. By its own clock d v / d tau = a (flow - v) + b (F + rate (flow + w -
  // v)), a = -ln Inertia the flight's draw, b = a / (1 - Inertia) the push's share (1 at Inertia 1). Exact for a pull
  // and a medium held over the kick: v keeps exp(-g span), g = a + b rate, the flight makes up the rest, and it gains b
  // (F + rate w) (1 - exp(-g span)) / g. Returns x the share kept, y the flight's, z the push's, rate w with it. At
  // rate 0 it is inertiaOver; at Inertia 0 a step taken once, flow + (F + rate w) / (1 + rate). Drawing toward the
  // medium's speed, it works on a body only while the body is slower: no energy without end
  vec3 kickOver (float span, bool whole, float rate) {
    vec2 plain = inertiaOver(span, whole);
    if (rate <= 0.0) return vec3(plain.x, 1.0 - plain.x, plain.y);
    if (!whole && s_gravityInertia <= 0.0) return vec3(0.0, 1.0, 1.0 / (1.0 + rate));
    float a = whole || s_gravityInertia >= 1.0 ? 0.0 : -log(s_gravityInertia);
    float b = a > 0.0 ? a / (1.0 - s_gravityInertia) : 1.0;
    float g = a + b * rate;
    float keep = exp(-g * span);
    float gained = g * span < 0.001 ? span * (1.0 - 0.5 * g * span) : (1.0 - keep) / g;
    return vec3(keep, 1.0 - keep, b * gained);
  }
${STREAM_GLSL}

  // sinh(P - Q) of rapidities P, Q given by p = sinh P and q = sinh Q. Where they have one sign it is worked out as
  // (p^2 - q^2) / sinh(P + Q), so two near ones give their small difference and not that of two near large numbers
  float sinhApart (float p, float q) {
    float pCosh = sqrt(1.0 + p * p);
    float qCosh = sqrt(1.0 + q * q);
    return p * q > 0.0 ? (p - q) * (p + q) / (p * qCosh + pCosh * q) : p * qCosh - pCosh * q;
  }

  // The push a change of the flight gives. The flight is the motion of the frame the camera and the holes share through
  // the matter; a change of it from "from" to "to" (the speed toward the camera that matter at rest in it had and has,
  // by a body's own clock) is that frame speeding up or slowing: everything that moves in it and is not held to it
  // feels the same push at once. Speeds add as relativity adds them: "u", by the body's own clock, is boosted along the
  // line of flight by the change d of the flight's rapidity, so its rapidity z along the line goes to z - d and the
  // speed across the line stays: u_z = c a sinh z, a = sqrt(1 + u_across^2 / c^2), goes to c a sinh(z - d). With no
  // speed of light ("light" 0, a frame not yet laid) they add as Newton has them. Each sinh of a difference is
  // sinhApart's, so a body at rest in a flight near light's that stops comes to rest, not to the difference of two
  // numbers each gamma^2 times its speed.
  // A simplification, taken 09.12.2026 by the operator's standing word, for now: the push changes speeds and moves no
  // place, since the scene draws matter where it stands now and not where its light shows it, the true picture of a
  // fast flight (light that takes its time, and aberration) being later work. Left out: relativity of simultaneity. The
  // new frame's present is the old one tilted, so a body at depth z would be found where it stands the change of the
  // flight's speed, in light's, times z / c later (sooner on a slow-down), and the field would be shortened along the
  // flight by the change's gamma. Stops holding: the hole stands 44 light-frames from the camera at 16:9 and the far
  // end of the default field 148, so a step of Base Speed from 1.5 to 3 (0.044 c) would move the far end's present by
  // 6.6 frames (gamma 1.001), and a step toward light's speed (1.5 to 300) by up to 147 frames with a shortening of
  // 8.5. Nature's law would cost: in the frame of a change each particle stepped through that much more of its own
  // time, up to 150 steps at once (some 0.45 s of the integrated card at 24 000 particles), and on a slow-down back in
  // time, which a forward step cannot do without the field's history, 23 floats a particle a frame (330 MB for 150
  // frames at 24 000 particles, 2.8 GB at 200 000), to undo what a horizon took; the stars, the pair and the clocks at
  // the hole's depth would move by the hole's own shift
  vec3 flightKick (vec3 u, float from, float to, float light) {
    if (light <= 0.0) return vec3(u.xy, u.z - (to - from));
    float turn = sinhApart(to / light, from / light);
    float across = sqrt(1.0 + dot(u.xy, u.xy) / (light * light));
    return vec3(u.xy, light * across * sinhApart(u.z / (light * across), turn));
  }

${EXPANSION_GLSL}${BODY_LAWS_GLSL}`
