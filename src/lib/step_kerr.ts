// Kerr's law round a spinning hole as the step's loops push matter by it (stepSpace in step_space.ts, sheetFall in
// step_sheet.ts): its pull, turn, clocks, circle, the speed matter born in orbit starts at, and how long a piece of the
// step may be.
// - HOLE_GLSL in step_laws.ts holds the rest of a hole's own measure, which the gas's census reads too: its horizon,
//   its turn of space, a body's constants (kerrHorizon, spaceTurn, kerrHeld)
// - LAWS_GLSL joins this text after what it reads (the laws of a hole that does not spin) and before what reads it

// The share of light's speed a piece under Inertia's drag may leave the speed off by (dragSpan). Under Inertia below 1
// a piece's kicks solve the drag for a pull held over each (kickOver) while the pull changes along the piece: by its
// own clock dv / dtau = -g v + b F(tau), and of a change F' of the pull a piece S long the leapfrog takes S^2 (1 -
// e^(-g S / 2)) / (g S) where the equation takes S^2 (1 / (g S) - (1 - e^(-g S)) / (g S)^2), b g S^3 F' / 24 more a
// piece to the first order in g S, which bounds it from above at any g S; none at Inertia 1 (g 0). The speed keeps
// e^(-g) of itself a unit of its time, so the term adds up over 1 / g, or over F / F', the time the pull changes by
// itself in, where that is shorter: pieces S long leave the speed b S^2 min(g F, F') / 24 off. Unbounded, in the past's
// steps of six frames a fall dragged at Inertia 0.9 met the horizon at 0.7046 c where the fall worked out gives 0.7038
// and pieces four times finer 0.7037, and stood at that speed down to 1.001 of the horizon by the far camera's clock
// (scripts/laws/birth.mjs)
export const DRAG_BIAS = 0.0001

/**
 * Twin of dragSpan of the step's text, which says why: the most own time (s round a spinning hole) a piece may take
 * under a drag of `drag` a unit of it, `share` the push's share b; the body moves at `fast`, `along` of it on the unit
 * from the nearest hole, `nearest` away, pulled by `pull`; `power`: the powers of the distance the pull falls by;
 * `light`: light's speed
 */
export function dragSpan (along: number, fast: number, pull: number, nearest: number, power: number, drag: number, share: number, light: number) {
  if (drag <= 0 || light <= 0) return 1e18
  const change = pull * Math.sqrt(Math.max(fast * fast - along * along, 0) + power * power * along * along) / Math.max(nearest, 1e-6)
  const bias = share * Math.min(drag * pull, change)
  return bias > 0 ? Math.sqrt(24 * DRAG_BIAS * light / bias) : 1e18
}

export const KERR_GLSL = `  // Kerr's law goes on (HOLE_GLSL holds its horizon, its turn of space and a body's constants, kerrHeld).
  // Kerr's pull on a body "at" from the hole with the constants "held", as shares of Newton's G M / r^2: -(G M / r^2)
  // ((1 + x + y) at / r + z axis).
  // - x: along the radius beyond Newton's own, with the spin squared or none (Relativity's)
  // - y: along the radius, changing sign with the spin, the push the turning of space gives what goes round with it or
  //   against it (Frame Drag's)
  // - z: along the axis, toward the equator for what is bound
  // In a lone spinning hole's static frame in a growing space, Kerr and de Sitter's (grownPull, step_kerr_grown.ts)
  vec3 kerrPull (vec3 at, vec3 axis, float spin, vec4 held) {
    if (grownFrame > 0.0) return grownPull(at, axis, spin, held);
    float a = 0.5 * spin;
    float a2 = a * a;
    float placed = length(at);
    float r = max(placed, leastCapture(spin));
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

  // The hole's turn of a body "at" from it with the constants "held", round its axis, radians per r_s / c of s: x the
  // turn of space, the ZAMO carried round at omega for the time the body keeps (Frame Drag's); y the rest of the turn
  // of its place (Relativity's). In a lone spinning hole's static frame in a growing space, Kerr and de Sitter's
  // (grownTurn)
  vec2 kerrTurn (vec3 at, vec3 axis, float spin, vec4 held) {
    if (grownFrame > 0.0) return grownTurn(at, axis, spin, held);
    float a = 0.5 * spin;
    float placed = length(at);
    float r = max(placed, leastCapture(spin));
    float delta = r * r - r + a * a;
    float space = a * (held.x - spaceTurn(r, dot(at, axis) / placed, spin) * held.y) / (r * delta);
    return vec2(space, a * (r * held.x - a * held.y) / (r * r * delta) - space);
  }

  // Kerr and de Sitter's alpha^2 (Carter 1968), the squared rate of the ZAMO's clock "r" from the hole, "cosTheta" from
  // its axis, against the camera's, round a lone spinning hole in a growing space (s_spinGrowth above 0): alpha^2 =
  // Delta_r Delta_theta Sigma / (Xi^2 A), A = Delta_theta (r^2 + a^2)^2 - Delta_r a^2 sin^2 theta, over its value at
  // the turnaround radius on the axis (s_spinReach), Delta_r / (Xi^2 (r^2 + a^2)) there, so Xi^2 falls out (s_spinTop:
  // spunGrowth of units.ts says why). Read no farther out than that radius, past which the hole holds nothing: 1 there
  // on the axis, off it what it is at that radius. 0 at the horizon (Delta_r 0) and inside, held under 1. At no growth
  // kerrLapse is Kerr's and never reads this
  float grownLapse (float r, float cosTheta, float spin) {
#if STEP_GROW
    float a2 = 0.25 * spin * spin;
    float x = min(r, s_spinReach);
    float x2 = x * x;
    float cosSq = cosTheta * cosTheta;
    float sum = x2 + a2;
    float deltaR = sum * (1.0 - s_spinGrowth * x2) - x;
    float deltaT = 1.0 + s_spinGrowth * a2 * cosSq;
    float big = deltaT * sum * sum - deltaR * a2 * (1.0 - cosSq);
    return clamp((x2 + a2 * cosSq) * deltaT * deltaR / (big * s_spinTop), 0.0, 1.0);
#else
    return 1.0;
#endif
  }

  // The pace of the clocks a body "at" from the hole with the constants "held" is moved by: x its own against a far
  // camera's, dtau / dt = Sigma Delta / (A E - 2 G M a r L), (1 - r_s / r) / E at no spin (ownClock); y its own against
  // s, dtau / ds = Sigma / r^2.
  // Round a lone spinning hole in a growing space: in its static frame, within its turnaround radius on the axis, Kerr
  // and de Sitter's own dt / dtau (grownClock); in the space the growth carries past that radius, and on the sheet, x
  // is alpha / gamma, Kerr's alpha^2 = Sigma Delta / A taken out and Kerr and de Sitter's put in (grownLapse), gamma
  // the body's Lorentz factor by Kerr's constants against the ZAMO's clock.
  // A stand-in, taken 14.12.2026 on the operator's standing word of 09.12.2026. Left out: past a lone spinning hole's
  // turnaround radius, the comoving frame a body of a growing space keeps its speed in round it (a spinning hole's twin
  // of the McVittie frame round a still one, with no metric in closed form), so its pull and turn stay Kerr's in the
  // space the growth carries and its clock Kerr's gamma under Kerr and de Sitter's alpha. Stops holding: exact at
  // Expansion 0, at Spin 0 (no hole takes it) and within the turnaround radius; past it Kerr's terms beyond Newton's
  // are of r_s / R and (a / R)^2 and the growth's of (H R / c)^2: small past Expansion 1.2's 8 r_s round the default
  // hole, of Newton's own size past the 1.5 r_s of the most growth (not measured: the operator's word of 13.12.2026, no
  // tests). Nature's law would cost: that frame's clock, pull and move solved for Kerr and de Sitter's metric in
  // McVittie's way, a solve per frame on the main thread and McVittie's three functions again with the spin's terms in
  // every piece past the radius
  vec2 kerrClock (vec3 at, vec3 axis, float spin, vec4 held) {
    if (grownFrame > 0.0) return grownClock(at, axis, spin, held);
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
    float own = sigma * delta / (big * held.x - a * r * held.y);
    if (s_spinGrowth > 0.0) own *= sqrt(grownLapse(r, up, spin) * big / max(sigma * delta, 0.000001));
    return vec2(own, sigma / r2);
  }

  // alpha^2 = Sigma Delta / A, the squared rate of the ZAMO's clock "r" from a hole, "cosTheta" from its axis, against
  // a far camera's; 1 - r_s / r at no spin. Light climbs out of the well by alpha. 0 at the horizon and inside it. In a
  // growing space, Kerr and de Sitter's (grownLapse)
  float kerrLapse (float r, float cosTheta, float spin) {
    if (s_spinGrowth > 0.0) return grownLapse(r, cosTheta, spin);
    float a = 0.5 * spin;
    float a2 = a * a;
    float r2 = r * r;
    float cosSq = cosTheta * cosTheta;
    float delta = r2 - r + a2;
    return max((r2 + a2 * cosSq) * delta / ((r2 + a2) * (r2 + a2) - a2 * delta * (1.0 - cosSq)), 0.0);
  }

  // The most of the far camera's time a piece of the field's step may take, "pace" the body's own time in it (s round a
  // spinning hole; 1 for the most of that time). The body, moving at "kept", goes no farther than
  // - FIELD_PIECE of the least room (fieldRoom) along the radius from that hole ("toward", unit)
  // - FIELD_PIECE of "wide" any way, counting what "pull" would speed it over its distance from the nearest hole
  //   ("nearest")
  // and turns about a spinning hole's axis ("turnSpeed", the arc a time) by no more than FIELD_PIECE of a radian: a
  // rotation about the axis, along which Kerr's field is the same, so it asks no room. Twin: pieceSpan of step_laws.ts
  float pieceSpan (vec3 kept, float pull, vec3 toward, float room, float wide, float nearest, float turnSpeed, float pace) {
    float quick = max(length(kept), sqrt(pull * nearest));
    return FIELD_PIECE * min(min(room / max(abs(dot(kept, toward)) * pace, 0.000001), wide / max(quick * pace, 0.000001)),
      nearest / max(turnSpeed * pace, 0.000001));
  }

  // Inertia's drag on what is not in orbit ("whole") over a kick, by the medium at "rate": x its rate g a unit of
  // the kick's time, y the push's share b (kickOver's), and 0 at Inertia 1 and 0, where no kick takes the drag a
  // pull changes under
  vec2 dragOf (bool whole, float rate) {
    if (whole || s_gravityInertia >= 1.0 || s_gravityInertia <= 0.0) return vec2(0.0, 1.0);
    float a = -log(s_gravityInertia);
    float b = a / (1.0 - s_gravityInertia);
    return vec2(a + b * rate, b);
  }

  // The most own time (s round a spinning hole) a piece may take under a drag of "drag" a unit of it, "share" the
  // push's share: a piece S long leaves the speed share S^2 min(drag pull, the pull's change) / 24 off, held to
  // DRAG_BIAS of light's speed "light" (DRAG_BIAS's comment says why; dragSpan of TS is its twin). The body moves at
  // "kept", "toward" the unit from the nearest hole, "nearest" away, pulled by "pull".
  // A stand-in, taken 13.12.2026 on the operator's standing word of 09.12.2026: the pull's change along the piece is
  // read as the nearest hole's, falling by "power" powers of the distance along the radius at the body's speed along
  // it, and turned at its speed across it over the distance. Left out: the change of a second hole's pull, of Kerr's
  // terms past Newton's, of the pair's metric and of the stream's push along the piece. Stops holding: where the second
  // hole pulls as hard as the nearest (between a pair's holes), and within a few Schwarzschild radii of a fast spin,
  // where Kerr's terms are of Newton's size; the room (pieceSpan) still bounds the piece there. Nature's would cost:
  // the change read from the whole pull the round works out where a piece closes against where it opened, a vector and
  // a float kept across rounds, and for a frame's first piece, with none before it, the pull of the frame before in the
  // record, three floats more of its 34 (docs/step_cost.md, its bandwidth at 200 000)
  float dragSpan (vec3 kept, float pull, vec3 toward, float nearest, float power, float drag, float share, float light) {
    if (drag <= 0.0 || light <= 0.0) return 1.0e18;
    float along = dot(kept, toward);
    float change = pull * sqrt(max(dot(kept, kept) - along * along, 0.0) + power * power * along * along) / max(nearest, 0.000001);
    float bias = share * min(drag * pull, change);
    return bias > 0.0 ? sqrt(24.0 * ${DRAG_BIAS} * light / bias) : 1.0e18;
  }

  // The s a piece of "piece" of the far camera's time takes, the pace of s against it "start" where the piece opens,
  // changing by "slope" a unit of s. By a far camera's clock a body nears a horizon as its pace falls, the room left
  // shrinking by the same share in equal times, so a pace falling along s falls along the far time as p = start
  // e^(slope t), and s = start piece (e^x - 1) / x, x = slope piece: the tortoise radius's law, r* = r + r_s ln(r / r_s
  // - 1) round a still hole, along which every fall nears a horizon at light's speed, evenly. So the room no longer
  // bounds a piece for the clock's sake, and a fall's last stretch takes a piece or two a frame, where a room bound
  // takes ten for each e-fold of its room. (e^x - 1) / x is its series below half an e-fold, to x^6, good to 2e-7: a
  // card's exp2 and log2 keep no digit of a difference under a float's step, and Kahan's (e^x - 1) / ln(e^x) read 1.19
  // at x = 1e-7 on the RTX 3070, the compiler having taken ln(e^x) for x. Twin: ownSpan of step_laws.ts
  float ownSpan (float piece, float start, float slope) {
    float x = min(slope * piece, 40.0);
    if (x < -20.0) return start * piece / -x;
    float share = abs(x) < 0.5 ? 1.0 + x * (0.5 + x * (1.0 / 6.0 + x * (1.0 / 24.0 + x * (1.0 / 120.0 + x * (1.0 / 720.0 + x / 5040.0))))) :
      (exp(x) - 1.0) / x;
    return start * piece * share;
  }

  // The far time a span "own" of s takes: own / start x ln(1 + y) / y, y = slope own / start; 1e18 where the pace falls
  // to nothing first, as at a horizon, which no span of the far camera's time reaches. ln(1 + y) / y is its series
  // below a tenth, to y^6, good to 2e-8: a card's log2 is good to an absolute 2^-23 only (ln(u) / (u - 1) read 0.683 at
  // u = 0.99999988, where it is 1). Twin: farSpan of step_laws.ts
  float farSpan (float own, float start, float slope) {
    float y = slope * own / start;
    if (y <= -1.0) return 1.0e18;
    float share = abs(y) < 0.1 ? 1.0 + y * (-0.5 + y * (1.0 / 3.0 + y * (-0.25 + y * (0.2 + y * (-1.0 / 6.0 + y / 7.0))))) :
      log(1.0 + y) / y;
    return own / start * share;
  }

  // w's part round the axis, L / r, in light's speed, of a circular equatorial orbit "r" out (spin negative: going
  // against the turn); sqrt(G M / (r - 3 G M)) at no spin. Inside the photon orbit, the speed of one a tenth of the way
  // out
  float kerrCircle (float r, float spin) {
    float a = 0.5 * spin;
    float root = sqrt(0.5);
    float rootR = sqrt(r);
    float free = max(r * rootR - 1.5 * rootR + 2.0 * a * root, 0.1 * r * rootR);
    return root * (r * r - 2.0 * a * root * rootR + a * a) / (pow(r, 1.75) * sqrt(free));
  }

  // Frame Drag's share of the turn of space "away" from a spinning hole of shadow radius "shadow": Frame Drag steepened
  // by Drag Falloff powers of the distance (0 is nature's), held at the Schwarzschild radius
  float dragAt (float away, float shadow) {
    return s_frameDragFalloff == 0.0 ? s_frameDrag : s_frameDrag * pow(shadow / max(away, shadow / SHADOW_RADII), s_frameDragFalloff);
  }

  // A spinning hole's pull on a body "from" it, "away" long, with the constants "held"; "newton" is Newton's pull per
  // unit of distance (pullAt over it), "schwarzschild" its r_s. Kerr's (kerrPull), with Relativity's share of its
  // radial part that keeps its sign with the spin and of its axial part, and "push" of the part that changes sign, the
  // push the turning of space gives what moves through it: Frame Drag's share (dragAt), a third of Drag Falloff more,
  // as a turn that falls one power faster pushes, or 0 for what keeps no speed. In a lone spinning hole's static frame
  // in a growing space the growth pushes out by H^2 r too (grownFrame), as Kottler's frame round a still hole does
  // (stepSpace's "pushed"); in a pair's the loop pushes about the frame's centre (pairGrown)
  vec3 spunPull (vec3 from, float away, vec3 axis, float spin, vec4 held, float schwarzschild, float push, float newton) {
    vec3 spun = kerrPull(from / schwarzschild, axis, spin, held);
    vec3 grown = grownFrame > 0.0 && !grownPair ? from * (s_expansion * s_expansion) : vec3(0.0);
    return grown - (from * (1.0 + s_gravityRelativity * spun.x + push * spun.y) + axis * (away * s_gravityRelativity * spun.z)) * newton;
  }

  // Kerr's leapfrog, its pieces written once for every loop that steps matter round a spinning hole: space's
  // (stepSpace, a moving hole's own frame in step_space_pair.ts, the clock that finds a piece's turn in
  // step_space_clock.ts) and the sheet's equator (sheetFall), in its plane. Their arguments: a body "from" a hole
  // spinning at "spin" about the unit "axis", "away" from it (the caller's floor held), its shadow radius "shadow" in
  // the unit "unit" turns CSS pixels into (pullAt), light "light" a frame in it.
  // kerrRate: how fast the hole turns the place and the kept speed about its axis, by the constants "held": Frame
  // Drag's share of the turn of space and Relativity's of the orbit's own (kerrTurn), radians a unit of the piece's
  // time
  float kerrRate (vec3 from, float away, vec3 axis, float spin, vec4 held, float shadow, float light) {
    float schwarzschild = shadow / SHADOW_RADII;
    vec2 turn = kerrTurn(from / schwarzschild, axis, spin, held);
    return (dragAt(away, shadow) * turn.x + s_gravityRelativity * turn.y) * (light / schwarzschild);
  }

  // The pull that closes a piece, by the constants it opened with, and while "pushes" the push its turning space
  // gives what moves through it (spunPull)
  vec3 kerrClose (vec3 from, float away, vec3 axis, float spin, vec4 held, float shadow, float unit, bool pushes) {
    return spunPull(from, away, axis, spin, held, shadow / SHADOW_RADII, pushes ? dragAt(away, shadow) * (1.0 + s_frameDragFalloff / 3.0) : 0.0,
      pullAt(away, shadow, unit) / away);
  }

  // A piece opened as the kick left the body, moving at "kept": its constants, into "held", which the piece holds
  // to its close, and the pull they give (kerrClose)
  vec3 kerrOpen (vec3 from, float away, vec3 kept, vec3 axis, float spin, float shadow, float unit, float light, bool pushes, out vec4 held) {
    held = kerrHeld(from / (shadow / SHADOW_RADII), kept / light, axis, spin);
    return kerrClose(from, away, axis, spin, held, shadow, unit, pushes);
  }

  // How far the radial pull misses holding a body at its distance: speed^2 + spunPull . from, "speed" along the unit
  // "round" across the radius. 0 on a circle, or on a spherical orbit off a spinning hole's equator
  float orbitMiss (vec3 from, float away, vec3 round, float speed, float light, vec3 axis, float spin, float schwarzschild, float push, float newton) {
    vec4 held = kerrHeld(from / schwarzschild, round * (speed / light), axis, spin);
    return speed * speed + dot(spunPull(from, away, axis, spin, held, schwarzschild, push, newton), from);
  }

  // The speed matter born in orbit starts at, "from" a hole, "away" from it, going round along the unit "round" across
  // the radius, "pull" Newton's pull there: what the step's pull holds at that distance (|w|^2 = -pull . from). Round a
  // hole that does not spin, circularSpeed. Round one spinning at "spin" about "axis" ("schwarzschild" its r_s, "push"
  // Frame Drag's), Kerr's circle in the equator, and off it the spherical orbit through that place (R = R' = 0,
  // Carter's radial function and its slope). The speed's own constants take part in the pull, so it is found by the
  // secant method from Kerr's circle in the equator for the spin as the orbit's plane has it (kerrCircle), a few
  // percent off at most, which four rounds bring to what a float holds; held within half and twice that where the pull
  // holds nothing on a circle (inside the photon orbit, or a Frame Drag so strong its push outweighs the pull).
  // The miss is worked out at one call, the guess's in the loop's first pass: a card's compiler writes a function out
  // again at each of its calls, so a call of its own before the loop writes Kerr's law out twice (docs/step_cost.md,
  // "Kerr's law written out once")
  float orbitSpeed (vec3 from, float away, vec3 round, float pull, float light, vec3 axis, float spin, float schwarzschild, float push) {
    float speed = circularSpeed(away, pull, light, s_gravityRelativity);
#if STEP_SPIN
    if (spin == 0.0 || light <= 0.0) return speed;
    float r = away / schwarzschild;
    float newton = pull / away;
    float guess = speed + s_gravityRelativity * light * (kerrCircle(r, spin * dot(axis, cross(from, round)) / away) - kerrCircle(r, 0.0));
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
#else
    return speed;
#endif
  }
`
