// Motion: the laws the step's loops push a particle by (field_step.ts joins them; stepSpace and stepSheet
// call them). Newton's pull of a hole and how it falls with distance, the world's speed of light, relativity's
// term, a circular orbit's speed, the rate of a body's own clock, Kerr's law
// round a hole that spins (its constants and its turn of space here, its pull, its turn of a body and its
// clocks in step_kerr.ts, whose text LAWS_GLSL joins where it stands), where a move meets a horizon, Inertia
// and the push a change of the flight gives; then Expansion, space growing between the flight's matter, whose
// text step_expansion.ts holds; then a body's pull, turn of space and what it takes by its index (step_bodies.ts).
// Each is a function of the step's numbers (s_<name>) and of what it is given, and keeps nothing: a law that
// holds for any body is written here once, for a hole whose shadow's radius it is handed
import { KERR_GLSL } from './step_kerr'
import { GROWN_GLSL } from './step_kerr_grown'
import { PAIR_GLSL } from './step_pair'
import { EXPANSION_GLSL } from './step_expansion'
import { STREAM_GLSL } from './step_stream'
import { BOUNDS_GLSL } from './step_bounds'
import { BODY_LAWS_GLSL } from './step_bodies'
import { LAST_ORBIT, LEAST_CLIMB, PAIR_FLOOR, PHOTON_SPHERE, SHADOW_RADII, horizonRadius, leastRoom } from './units'
// The step's units and bounds, for the modules and the step's model that read them here (step_bounds.ts)
export { BIRTH_BAND_LEAST, BIRTH_CAPTURE_PAD, BIRTH_OFF_CAPTURE, BIRTH_OFF_WELL, EXPANSE_MIDDLE, EXPANSE_SIDE, ORBIT_FORCE_UNIT, SPEED_LEAST, SPEED_MOST, VISCOUS_KEEP, speedTail } from './step_bounds'

// The most pieces a particle that keeps its speed is stepped in off the sheet for each 60 Hz frame its step
// is long (a bound the shader's time holds: a frame of frameScale 6 takes 768, run only by a particle that
// needs them), and the share of its room a piece may carry it in its own time (pieceSpan: the geometric mean of
// its room and its distance any way, the room along the radius round a spin; fieldRoom), the step's precision,
// which a model of the step in Node reads too (scripts/laws/step_model.mjs). Near a fast spin's
// horizon the room takes a fall into 0.998 up to 77 pieces a 60 Hz frame, and one in 60 000 steps of the past
// more than 96; at 8, 64 and 96 a body that needed more was rushed, its last piece what was left of the frame,
// and thrown at a hundred c or more (scripts/laws/birth.mjs, "Near a spinning hole of a pair")
export const FIELD_STEPS = 128
export const FIELD_PIECE = 0.1

/**
 * The room a piece of the field's step has round a hole `away` from it, of Schwarzschild radius `rs` and spin
 * `spin`, its field read no nearer than `held`, `slowed` above 0 where a far camera's clock slows its own.
 * fieldRoom of the step's text, which says why
 */
export function fieldRoom (away: number, held: number, rs: number, spin: number, slowed: number) {
  return spin > 0 || slowed > 0 ? Math.max(Math.max(away, held) - rs * horizonRadius(spin), rs * leastRoom(spin)) : away
}

// The most of the far camera's time a piece of the field's step may take (pieceSpan of the step's text, which
// says why): `along` the body's speed along the radius from the hole of least room, `fast` its speed and `pull`
// the pull on it, by its own time, `pace` that time in the far camera's
export function pieceSpan (along: number, fast: number, pull: number, room: number, wide: number, nearest: number, turnSpeed: number, pace: number) {
  const quick = Math.max(fast, Math.sqrt(pull * nearest))
  return FIELD_PIECE * Math.min(room / Math.max(Math.abs(along) * pace, 1e-6), wide / Math.max(quick * pace, 1e-6), nearest / Math.max(turnSpeed * pace, 1e-6))
}

// The time s a piece of `piece` of the far camera's time takes, its pace (s a unit of far time) `start` where it
// opens and changing by `slope` a unit of s, and the far time an own span `own` takes so, 1e18 where the pace would
// reach nothing first (ownSpan and farSpan of the step's text, which say why)
export function ownSpan (piece: number, start: number, slope: number) {
  const x = Math.min(slope * piece, 40)
  return start * piece * (x === 0 ? 1 : Math.expm1(x) / x)
}
export function farSpan (own: number, start: number, slope: number) {
  const x = slope * own / start
  if (x <= -1) return 1e18
  return own / start * (x === 0 ? 1 : Math.log1p(x) / x)
}
// A hole's own measure, which the step and the gas's census both read: Schwarzschild radii in the radius of
// the shadow, the least a climb leaves before the picture loses a body and the photon sphere (units.ts), the speed of light and
// the pull at the shadow's edge, the well of a hole that does not spin in a growing space, a body's energy
// round such a hole and its constants round one that does (Kerr's, kerrHeld), the turn of space round a spinning hole, and whether matter is bound to a
// hole
export const HOLE_GLSL = `  const float SHADOW_RADII = ${SHADOW_RADII};
  const float LEAST_CLIMB = ${LEAST_CLIMB};
  const float PAIR_FLOOR = ${PAIR_FLOOR};
  const float PHOTON_SPHERE = ${PHOTON_SPHERE.toFixed(1)};

  // The speed of light per 60 Hz frame, in the unit "unitScale" turns CSS pixels into: the world's (s_light,
  // world.light in units.ts), the one the orbiting stars, the pair, the blast's fronts and the ringdowns keep
  // time by, at any Gravity and with no hole: the field's clocks, its Doppler shift and the push of a change of
  // flight are Einstein's everywhere (fieldLight in particle_simulation.ts is its twin)
  float lightIn (float unitScale) {
    return s_light * unitScale;
  }

  // The pull at the edge of the main hole's shadow, CSS pixels per 60 Hz frame squared: Gravity times nature's
  // G M / R^2 for a hole that size, G M = c^2 r_s / 2 and r_s = R / SHADOW_RADII, so c^2 / (2 SHADOW_RADII R)
  // with c the world's light. A hole's mass is its size. The radius is held at a pixel, a floor against a
  // division by nothing while a hole forms; below 0 it pushes (edgePull in particle_simulation.ts is its twin)
  float edgePull () {
    return s_gravityStrength * s_light * s_light / (2.0 * SHADOW_RADII * max(s_holeRadius, 1.0));
  }

  // The well of a hole that does not spin "r" Schwarzschild radii from it in a growing space, whose turnaround
  // radius stands "lift" past the photon sphere: Kottler's g_tt = 1 - 1 / r - (H r / c)^2 over its value at the
  // turnaround radius, and 1 past that radius, 0 at the horizon and inside it, written with no difference of near
  // numbers; 1 - r_s / r at no growth, lift 0 (holeWell of units.ts, its twin, says why)
  float holeWell (float r, float lift) {
    if (lift <= 0.0) return max(1.0 - 1.0 / r, 0.0);
    float turn = PHOTON_SPHERE + lift;
    if (r >= turn) return 1.0;
    float x = r / turn;
    return max(1.0 - (1.0 - x) * (1.0 - x) * (x + 2.0) / (2.0 * x * lift), 0.0);
  }

  // That well "dist" from a hole whose shadow is "shadow" across: the square of the rate a clock at rest there
  // runs at against a far camera's, 1 - r_s / r at no growth ("lift" 0, s_holeLift for the main hole
  // alone, 0 while it spins, whose well is Kerr and de Sitter's (kerrLapse), and for a hole of a pair, whose growth
  // waits: E38 of docs/physics_plan.md)
  float wellOf (float dist, float shadow, float lift) {
    float well = max(1.0 - shadow / (SHADOW_RADII * max(dist, 0.000001)), 0.0);
    if (lift <= 0.0) return well;
    return holeWell(SHADOW_RADII * max(dist, 0.000001) / shadow, lift);
  }

  // What the radial term of a body's energy is counted against "dist" from that hole: within its turnaround radius
  // the top of Kottler's g_tt, lift over the radius, Kottler's static space being as much shorter along the radius
  // there, against the turnaround radius's clock, as the scene's (E40); 1 past it and at no growth
  float wellTop (float dist, float shadow, float lift) {
    if (lift <= 0.0) return 1.0;
    float turn = PHOTON_SPHERE + lift;
    return SHADOW_RADII * dist < turn * shadow ? lift / turn : 1.0;
  }

  // The energy per mass of a body "from" a hole whose shadow is "shadow" across, its well's "lift", "dist" away,
  // moving at "velocity" by its own clock beside space as it turns there, with light's speed "light", squared, as
  // one who turns with space counts it: alpha gamma, the lapse times its Lorentz factor, which round a hole that
  // does not spin is all of it. On a Schwarzschild hole's geodesic (alpha gamma)^2 = (1 - r_s / r)
  // (1 + u_t^2) + u_r^2, u_t its speed round the hole and u_r along the radius, in the speed of light, and in a
  // growing space the well (wellOf) stands for 1 - r_s / r and u_r^2 is over the well's top (wellTop), Kottler's
  // static frame against the turnaround radius's clock; held at 0 inside the horizon
  float energySq (vec3 from, float dist, float shadow, vec3 velocity, float light, float lift) {
    float lapse = wellOf(dist, shadow, lift);
    float along = 0.0;
    float aroundSq = 0.0;
    if (light > 0.0) {
      vec3 u = velocity / light;
      along = dot(u, from) / max(dist, 0.000001);
      aroundSq = max(dot(u, u) - along * along, 0.0);
    }
    // Over the well's top within the turnaround radius (wellTop), its inverse worked out a frame at a time
    // (s_holeStretch, s_holeTurn, 0 with no growth, which only a lone still hole takes): Direct3D flattens a
    // branch here, so it divides by nothing and asks one comparison
    return lapse * (1.0 + aroundSq) + along * along * (SHADOW_RADII * dist < s_holeTurn * shadow ? s_holeStretch : 1.0);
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

  // The nearest a horizon of this spin takes what falls to it, in Schwarzschild radii: where a climb out of the
  // well leaves LEAST_CLIMB on the spin's axis (leastCapture of units.ts, which says why). Kerr's terms hold r there
  float leastCapture (float spin) {
    return kerrHorizon((1.0 - LEAST_CLIMB) * spin) / (1.0 - LEAST_CLIMB);
  }

  // How far that sphere stands outside the horizon, in Schwarzschild radii, with no difference of near numbers:
  // a float keeps seven digits of each radius and would leave four of their difference (leastRoom of units.ts)
  float leastRoom (float spin) {
    float kept = 1.0 - LEAST_CLIMB;
    return 0.5 * (LEAST_CLIMB / kept + LEAST_CLIMB * (2.0 - LEAST_CLIMB) / (kept * kept) /
      (sqrt(max(1.0 - kept * kept * spin * spin, 0.0)) / kept + sqrt(max(1.0 - spin * spin, 0.0))));
  }

  // The room a piece of the field's step has round a hole "away" from it, of Schwarzschild radius "rs", its field
  // read no nearer than "held" (its capture radius, a pair's floor): its distance from the horizon round a spinning
  // hole, over which Kerr's field in Boyer and Lindquist's r changes (a body's turn about the axis grows as 1 / Delta),
  // and in the pair's metric round a still one while a far camera's clock slows its own ("slowed"), no less than the
  // nearest a horizon takes leaves; else its distance (step_laws.ts). A still hole alone needs none: its far clock is
  // taken through the pace's slope (ownSpan)
  float fieldRoom (float away, float held, float rs, float spin, float slowed) {
    return spin > 0.0 || slowed > 0.0 ? max(max(away, held) - rs * kerrHorizon(spin), rs * leastRoom(spin)) : away;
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

${GROWN_GLSL}  // A body's constants, "at" from the hole moving at "w" (the hole's units), round a spin about the unit
  // "axis": its energy per mass E, its angular momentum about the axis L, Carter's K and Q. E = omega L +
  // sqrt(D) / A, which has a root for any w outside the horizon. A place nearer than the nearest a horizon
  // takes (leastCapture) is taken as there, along its radius, by this and the laws below (only with no horizon).
  // In a lone spinning hole's static frame in a growing space, Kerr and de Sitter's (grownHeld: E38)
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

  // Whether a body "from" a hole whose shadow is "shadow" across, moving at "velocity" by its own clock (w,
  // the step's speed), is bound to the hole: its energy per mass under 1, what it would have at rest
  // infinitely far. Round a hole that does not spin that energy is alpha gamma (energySq), and round one
  // spinning at "spin" (its axis times its chi) Kerr's E (kerrHeld), which is alpha gamma and the turn of
  // space times its angular momentum about the axis, omega L (Bardeen, Press and Teukolsky 1972). What is not
  // bound flies off for good. With no pull (Gravity at 0 or below) it is all taken as bound, as matter in orbit
  // was before the jets' field could throw any out, and the turn of space is gated on the pull as Frame Drag is.
  // In a growing space (its well's "lift", wellOf) nothing past the turnaround radius is bound, nor past a lone
  // spinning hole's on its axis (s_spinReach, Kerr and de Sitter's: E38), within which, in its static frame, Xi E
  // is under its value at rest there, the root of s_spinTop, as the camera's clock counts it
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

// A vector turned about an axis, which the pair's motion asks: the step's, and the light of a blast round a pair
// that moves (blast_echo_moving.ts)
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
  // The most pieces a particle that keeps its speed is stepped in off the sheet for each 60 Hz frame its step
  // is long (a bound the shader's time holds: a frame of frameScale 6 takes 48), and the share of its
  // distance from the nearer hole a piece may carry it in its own time
  const int FIELD_STEPS = ${FIELD_STEPS};
  const float FIELD_PIECE = ${FIELD_PIECE};
  // The expanse, Orbital Force's unit and the least a frame's Viscosity leaves (step_bounds.ts, which says why)
${BOUNDS_GLSL}
  // How the pull falls with distance, from the square of radius / distance: that square itself at Pull
  // Falloff 2, Newton's law, and the power the knob names otherwise
  float pullFall (float ratioSq) {
    return s_gravityFalloff == 2.0 ? ratioSq : pow(ratioSq, 0.5 * s_gravityFalloff);
  }

  // Newton's pull at "dist" from a hole whose shadow is "shadow" across, per 60 Hz frame squared, in the
  // unit "unitScale" turns CSS pixels at the hole's distance into: the law the step
  // pushes by. GM / R^2 at the edge of the main hole's shadow is edgePull, in CSS pixels, and a hole's mass
  // is its size, so a second hole half as wide pulls twice as hard at its own edge
  float pullAt (float dist, float shadow, float unitScale) {
    return edgePull() * unitScale * (s_holeRadius * unitScale / shadow) * pullFall(shadow * shadow / max(dist * dist, 0.000001));
  }

  // What Newton's pull is multiplied by for Relativity. By its own clock a body round a Schwarzschild hole
  // moves by -GM / r^2 (1 + 3 L^2 / (c^2 r^2)), L its angular momentum per mass round the hole, and that
  // term is the whole of relativity for it: the last stable orbit at three Schwarzschild radii, the plunge
  // inside it, the turn of an ellipse's long axis by 6 pi GM / (c^2 a (1 - e^2)) a pass, as the orbiting
  // stars move (orbiters.ts). "momentumSq" is L^2, in one unit with "dist" and the speed of light "light";
  // what keeps no speed falls as Newton has it. Relativity takes that share of the term
  float wellPull (float momentumSq, float dist, float light) {
    if (s_gravityRelativity <= 0.0 || light <= 0.0) return 1.0;
    return 1.0 + 3.0 * s_gravityRelativity * momentumSq / max(light * light * dist * dist, 0.000001);
  }

  // The speed of a circular orbit at "dist" from a hole whose Newton's pull there is "pull", which matter
  // born in orbit starts at: v^2 = r g (1 + 3 v^2 / c^2), so v^2 = r g / (1 - 3 r g / c^2), a third of
  // the speed of light squared on the last stable orbit. Held near the photon sphere, inside which no
  // orbit is a circle. Relativity's share is handed in ("relativity", s_gravityRelativity), so its twin
  // (circularSpeed of orbit_age.ts) is held to it with no step's numbers (scripts/mirrors/rows.mjs). The floor
  // 0.1 is precision's, not a look: at and inside the photon sphere 1 - share reaches 0 and below (G9)
  float circularSpeed (float dist, float pull, float light, float relativity) {
    float newton = dist * pull;
    float share = light > 0.0 ? 3.0 * relativity * newton / (light * light) : 0.0;
    return sqrt(newton / max(1.0 - share, 0.1));
  }

  // The rate of a far camera's clock at which a body's own clock runs (Far Clock): d tau / dt =
  // (1 - r_s / r) / E, with E its energy per mass (energySq). "from" runs from the hole to the body and is
  // "dist" long, round a hole whose shadow is "shadow" across, its well's "lift", whose well (wellOf) stands for
  // 1 - r_s / r. At rest it is the root of the well; at the horizon it is 0, which is why a far camera never sees
  // anything cross it
  float ownClock (vec3 from, float dist, float shadow, vec3 velocity, float light, float lift) {
    float lapse = wellOf(dist, shadow, lift);
    return lapse / sqrt(max(energySq(from, dist, shadow, velocity, light, lift), 0.000001));
  }

${KERR_GLSL}
${TURN_GLSL}
${PAIR_GLSL}

  // How far along the straight move from "from" to "to" it first comes within "reach" of "centre", as a share
  // of the move, or -1 when it does not: a horizon takes what a move carries within it, wherever along the
  // move, so nothing steps over one. The nearest the move comes to the centre is one dot product and a clamp,
  // and only a move that comes that near takes a root, to go back along its line from where the line comes
  // nearest to where it meets the sphere: from the line's nearest point, not the move's, which for a move that
  // ends inside while still closing in is its end, and put the meeting outside the sphere. Every loop that a
  // horizon takes from tests its moves by it (stepSpace, stepSheet)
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

  // Inertia over a kick of "span" frames (half a piece, which Far Clock may shorten): the share of its speed
  // beside the flight's a particle keeps (the flight makes up the rest), and how many times the push per
  // 60 Hz frame adds to it. Per 60 Hz frame that speed keeps the share Inertia and gains the push, so two half
  // kicks give what one whole kick would. Matter in orbit ("whole") and the field at Inertia 1 keep all of
  // it, which is free fall; at Inertia 0 the speed is the flight's and the push alone, a step taken once and
  // nothing of it kept, the motion the scene had before particles kept any speed
  vec2 inertiaOver (float span, bool whole) {
    if (whole || s_gravityInertia >= 1.0) return vec2(1.0, span);
    if (s_gravityInertia <= 0.0) return vec2(0.0, 1.0);
    float keep = pow(s_gravityInertia, span);
    return vec2(keep, (1.0 - keep) / (1.0 - s_gravityInertia));
  }

  // A kick of "span" frames under Inertia and Orbital Force's medium (E21): the stream the flight's matter
  // falls in, moving with the flight and turning round the swirl's axis at w beside it, which draws a body
  // toward its own speed at "rate" a 60 Hz frame, as gas drags a grain. By its own clock d v / d tau =
  // a (flow - v) + b (F + rate (flow + w - v)), a = -ln Inertia the flight's draw and b = a / (1 - Inertia) the
  // push's share (1 at Inertia 1). Exact for a pull and a medium held over the kick: v keeps exp(-g span),
  // g = a + b rate, the flight makes up the rest, and it gains b (F + rate w) (1 - exp(-g span)) / g; so x is
  // the share kept, y the flight's and z the push's, rate w with it. At rate 0 it is inertiaOver; at Inertia 0
  // a step taken once, flow + (F + rate w) / (1 + rate). Since it draws toward the medium's
  // speed, it does work on a body only while the body is slower: no energy without end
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
  // d). With no speed of light ("light" 0, a frame not yet laid) the speeds add as Newton has them. Each
  // sinh of a difference of rapidities is sinhApart's: so a body at rest in a flight near light's that stops
  // comes to rest, and not to the difference of two numbers each gamma^2 times its speed.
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

${EXPANSION_GLSL}${BODY_LAWS_GLSL}`
