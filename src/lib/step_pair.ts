// The field of two holes, still or moving, as the step's loop moves a body by it where both pull
// (stepSpace in step_space.ts; docs/scene/companion.md, "The field of two holes"): the geodesic of their metric at
// first post-Newtonian order in what they share and in what their motion adds, exact near either hole alone where
// it stands still. Its space is each hole's Schwarzschild space laid together, delta + sum of r_s / (r - r_s) n n.
// Its lapse squared, L = -g_00, is the product of the holes' own, (1 - r_s1 / r1)(1 - r_s2 / r2), with Einstein,
// Infeld and Hoffmann's interaction of a test body with two masses, r_s1 r_s2 / (2 r12) (1 / r1 + 1 / r2), and the
// term the space's gauge asks of the two together, -r_s1 r_s2 / 2 (n1 . n2)(1 / r1^2 + 1 / r2^2), without which
// Einstein's equations fail at that order (scripts/laws/pair.mjs); and of each hole that moves at v with
// acceleration w, -(r_s / r)(v^2 + (n . v)^2 / 2) / c^2 - (r_s / 2)(n . w) / c^2. Its shift, g_0i, is each moving
// hole's -(r_s / r)(v + (n . v) n) / c, the gravitomagnetic field: the harmonic gauge's -4 G M v / (c^3 r) in the
// space's gauge, which is a moving hole's Schwarzschild metric boosted. A body moves on the metric's exact
// geodesic, so it keeps what the metric keeps: a still pair's energy, E = -p_t, and round a circular pair, whose
// field turns rigidly with it, E - Omega J (the helical symmetry), where each hole's own term summed kept neither.
// It is Newton's pull of each hole at Pull Falloff 2, Relativity 1 and Gravity 1, where the step's law near a hole
// is Schwarzschild's; past them the step keeps each hole's own term. Where a hole spins (at Frame Drag 1 and Drag
// Falloff 0, nature's) each hole's own field is Kerr's, laid together as Schwarzschild's are here, and the loop
// keeps a body's speed beside space's own there (pairWhirled of step_pair_whirl.ts, which pairWhirl hands the pair).
// pair_metric.ts writes it again for the laws, and scripts/mirrors/rows.mjs holds the two together.
import { PAIR_KERR_GLSL } from './step_pair_kerr'
import { PAIR_WHIRL_GLSL } from './step_pair_whirl'
// A hole's "size" here is its Schwarzschild radius as its pull gives it, 2 G M / c^2, and its "floor" the
// nearest a distance from it is taken: its capture radius, and never nearer than PAIR_FLOOR of its size (units.ts,
// which says why), nearer than which its field is held as it stands there (at Event Horizon 0 the capture radius is
// 0, and a body that came within r_s was kicked to up to 1e14 c or NaN; orbiters.ts holds the stars' floors so too).

// The pair's field as functions of plain values, each a text of its own: the step joins them below where they
// stood, and the light of a blast round a pair that moves or spins takes a hole's place and the pull's parts for
// a pull of its own (LIGHT_PULL_GLSL, blast_echo_moving.ts)
export const PAIR_HOLE_GLSL = `  // A hole of the pair "before" the frame's end, standing at "own" now: moved back by the centre's "drift" and by
  // "share" (its share of the mass, signed toward the line's end it stands at) of the line "apart"'s turn
  // "turned"; its speed, its acceleration and that one's rate there, each the line's own rate of change at
  // its share, rate (axis x), over the drift. A still pair stands exactly where it stands
  vec3 pairHoleAt (vec3 own, vec3 drift, vec3 apart, vec4 turned, float share, float before, out vec3 speed, out vec3 fall, out vec3 jerk) {
    vec3 line = turnAbout(apart, turned.xyz, -turned.w * before);
    vec3 round = cross(turned.xyz, line) * turned.w;
    fall = share * cross(turned.xyz, round) * turned.w;
    jerk = cross(turned.xyz, fall) * turned.w;
    speed = drift + share * round;
    return own - drift * before + share * (line - apart);
  }`

export const PAIR_PULL_GLSL = `  // The space, the identity stretched by a1 and a2 along n1 and n2, solved for "y": h z = y
  vec3 spaceSolve (vec3 y, vec3 n1, vec3 n2, float a1, float a2) {
    float k = dot(n1, n2);
    float y1 = dot(n1, y);
    float y2 = dot(n2, y);
    float whole = (1.0 + a1) * (1.0 + a2) - a1 * a2 * k * k;
    return y - (n1 * (a1 * y1 * (1.0 + a2) - a1 * k * a2 * y2) + n2 * (a2 * y2 * (1.0 + a1) - a2 * k * a1 * y1)) / whole;
  }

  // dt / dtau of a body moving at "velocity" by its own clock where L = -g_00 is "lapseSq", the shift "shift" and
  // "stretched" its v h v: g u u = -c^2 solved, L c^2 T^2 - 2 T (B . v) - (c^2 + v h v) = 0. Its root is (c^2 + v h v)
  // / (sqrt(D) - B . v), which holds inside a spin's ergosphere too, where L is below 0 and only what the turn of
  // space carries round moves (B . v below 0); where B . v is above 0 it is written (B . v + sqrt(D)) / (L c^2), so
  // neither form takes a number from one nearly as big. Held at L 1e-6 where B . v is above 0 and L is not, and at
  // 1e6 where the root is none, a body at rest in the ergosphere, which no body is
  float pairTime (float lapseSq, vec3 shift, vec3 velocity, float stretched, float light) {
    float lightSq = light * light;
    float along = dot(shift, velocity);
    if (along > 0.0) {
      float lapse = max(lapseSq, 0.000001);
      return (along + sqrt(along * along + lapse * lightSq * (lightSq + stretched))) / (lapse * lightSq);
    }
    return (lightSq + stretched) / max(sqrt(max(along * along + lapseSq * lightSq * (lightSq + stretched), 0.0)) - along, 0.000001 * lightSq);
  }

  // The gradient of the still lapse squared through hole "n", r from it and "size" across: its own lapse times
  // the other's ("other" its f), Einstein, Infeld and Hoffmann's "shared" term and the gauge's "across" term,
  // with the radii's cosine k and the sum of their inverse squares, less its part along the line "line" from the
  // main hole to the second ("sign" -1 for the main hole, 1 for the second)
  vec3 pairOwn (vec3 n, vec3 otherN, float r, float size, float other, float shared, float across, float k, float inverseSq, vec3 line, float sign) {
    return n * ((other * size - shared) / (r * r) + across * 2.0 * k / (r * r * r)) - (otherN - k * n) * (across * inverseSq / r) +
      (line - 3.0 * dot(line, n) * n) * (sign * across / (r * r * r));
  }

  // What hole "n" (r from it, "size" across) moving at "v" with acceleration "w" and its rate "jerk" adds where
  // the body stands: to the lapse squared, returned; to its gradient ("own") and rate ("rate", beside the
  // carry of the gradient "grown" with the hole); the shift and its rate
  float pairMoving (vec3 n, float r, float size, vec3 v, vec3 w, vec3 jerk, vec3 grown, float lightSq, out vec3 own, out float rate,
    out vec3 shift, out vec3 shiftRate) {
    float q = dot(n, v);
    float vSq = dot(v, v);
    float nw = dot(n, w);
    own = size / (lightSq * r * r) * (n * (vSq + 1.5 * q * q) - q * v) - 0.5 * size / (lightSq * r) * (w - n * nw);
    rate = -dot(v, grown + own) - size / (lightSq * r) * (2.0 * dot(v, w) + q * nw) - 0.5 * size / lightSq * dot(n, jerk);
    shift = -size / r * (v + q * n);
    shiftRate = size / (r * r) * n * (vSq - 3.0 * q * q) - size / r * (w + nw * n);
    return -size / r * (vSq + 0.5 * q * q) / lightSq - 0.5 * size * nw / lightSq;
  }

  // What hole "n" (r from it, "size" across, its space's stretch and slope) asks of a body moving at "velocity"
  // ("speedSq" its square) by its own clock, "time" its dt / dtau: the space's own Gamma on v v; and where the
  // hole moves at "v", the space's rate where it stands, -(v . grad)(A n n) v, and the shift's curl on v, with
  // the hole's part of c Q_0 into "still"
  vec3 pairHeld (vec3 n, float r, float size, float stretch, float slope, vec3 v, vec3 velocity, float speedSq, float time, out float still) {
    float along = dot(n, velocity);
    float q = dot(n, v);
    float vu = dot(v, velocity);
    still = -size * q / (r * r) * (speedSq - 3.0 * along * along) + 0.5 * (slope * q * along * along + 2.0 * stretch * along * (vu - q * along) / r);
    return n * (0.5 * slope * along * along + stretch * (speedSq - along * along) / r) +
      time * (n * (2.0 * stretch * q * along / r - slope * q * along - stretch * vu / r) - v * (stretch * along / r)) -
      time * 2.0 * size / (r * r) * (n * vu - v * along);
  }

  // The acceleration of a body "at" moving at "velocity" by its own clock, light's speed "light", between holes
  // at "first" and "second" that move at "firstSpeed" and "secondSpeed" with accelerations "firstFall" and
  // "secondFall" changing at "firstJerk" and "secondJerk": sizes.x and sizes.y their sizes, sizes.z and sizes.w
  // their floors. The geodesic's d2x / dtau2 = -Gamma^i(alpha beta) u u = -h^-1 Q - b (c Q_0 - b . Q) / (c^2 N^2),
  // Q_mu the symbols of the first kind on the four-velocity, b = h^-1 B and N^2 = L + b . B / c^2; where neither
  // hole moves Q_0 and B are none and it is the static metric's, -h^-1 (Gamma of the space on v v + c^2 grad(L) / 2
  // (dt / dtau)^2)
  vec3 pairPull (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstJerk, vec3 secondJerk, vec4 sizes, float light) {
    float lightSq = light * light;
    vec3 d1 = at - first;
    vec3 d2 = at - second;
    vec3 n1 = d1 / max(length(d1), 0.000001);
    vec3 n2 = d2 / max(length(d2), 0.000001);
    float r1 = max(length(d1), sizes.z);
    float r2 = max(length(d2), sizes.w);
    // Each space's stretch along its radius, A = r_s / (r - r_s), and its slope; each lapse squared
    float a1 = sizes.x / (r1 - sizes.x);
    float a2 = sizes.y / (r2 - sizes.y);
    float f1 = 1.0 - sizes.x / r1;
    float f2 = 1.0 - sizes.y / r2;
    vec3 apart = first - second;
    float gap = max(length(apart), 0.000001);
    float shared = sizes.x * sizes.y / (2.0 * gap);
    float across = 0.5 * sizes.x * sizes.y;
    float k = dot(n1, n2);
    float inverseSq = 1.0 / (r1 * r1) + 1.0 / (r2 * r2);
    // The line from the main hole to the second and its rate
    vec3 line = -apart / gap;
    vec3 lineRate = (secondSpeed - firstSpeed - line * dot(line, secondSpeed - firstSpeed)) / gap;
    // The lapse squared, its gradient and its rate where the body stands; the shift and its rate
    float lapseSq = f1 * f2 + shared * (1.0 / r1 + 1.0 / r2) - across * (k * inverseSq + dot(line, n1) / (r1 * r1) - dot(line, n2) / (r2 * r2));
    vec3 own1 = pairOwn(n1, n2, r1, sizes.x, f2, shared, across, k, inverseSq, line, -1.0);
    vec3 own2 = pairOwn(n2, n1, r2, sizes.y, f1, shared, across, k, inverseSq, line, 1.0);
    vec3 gradient = own1 + own2;
    float rate = -shared * dot(apart, firstSpeed - secondSpeed) / (gap * gap) * (1.0 / r1 + 1.0 / r2) +
      across * (dot(n2, lineRate) / (r2 * r2) - dot(n1, lineRate) / (r1 * r1));
    vec3 shift = vec3(0.0);
    vec3 shiftRate = vec3(0.0);
    bool moves = dot(firstSpeed, firstSpeed) + dot(secondSpeed, secondSpeed) > 0.0;
    if (moves) {
      vec3 more1;
      vec3 more2;
      float rate1;
      float rate2;
      vec3 shift1;
      vec3 shift2;
      vec3 shiftRate1;
      vec3 shiftRate2;
      lapseSq += pairMoving(n1, r1, sizes.x, firstSpeed, firstFall, firstJerk, own1, lightSq, more1, rate1, shift1, shiftRate1) +
        pairMoving(n2, r2, sizes.y, secondSpeed, secondFall, secondJerk, own2, lightSq, more2, rate2, shift2, shiftRate2);
      gradient += more1 + more2;
      rate += rate1 + rate2;
      shift = shift1 + shift2;
      shiftRate = shiftRate1 + shiftRate2;
    }
    float along1 = dot(n1, velocity);
    float along2 = dot(n2, velocity);
    float speedSq = dot(velocity, velocity);
    float time = pairTime(lapseSq, shift, velocity, speedSq + a1 * along1 * along1 + a2 * along2 * along2, light);
    // Q, and c Q_0
    float still1;
    float still2;
    vec3 held = time * time * (shiftRate + 0.5 * lightSq * gradient) +
      pairHeld(n1, r1, sizes.x, a1, -a1 / (r1 - sizes.x), firstSpeed, velocity, speedSq, time, still1) +
      pairHeld(n2, r2, sizes.y, a2, -a2 / (r2 - sizes.y), secondSpeed, velocity, speedSq, time, still2);
    vec3 pull = -spaceSolve(held, n1, n2, a1, a2);
    if (!moves) return pull;
    float still = -0.5 * lightSq * time * time * rate - lightSq * time * dot(velocity, gradient) + still1 + still2;
    vec3 b = spaceSolve(shift, n1, n2, a1, a2);
    return pull - b * ((still - dot(b, held)) / (lightSq * max(lapseSq + dot(b, shift) / lightSq, 0.000001)));
  }`

export const PAIR_PACE_GLSL = `  // The rate of a far camera's clock at which the body's own runs there, d tau / dt = 1 / T, which near either
  // hole alone, still, is ownClock's
  float pairPace (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec4 sizes, float light) {
    float lightSq = light * light;
    vec3 d1 = at - first;
    vec3 d2 = at - second;
    vec3 n1 = d1 / max(length(d1), 0.000001);
    vec3 n2 = d2 / max(length(d2), 0.000001);
    float r1 = max(length(d1), sizes.z);
    float r2 = max(length(d2), sizes.w);
    float along1 = dot(n1, velocity);
    float along2 = dot(n2, velocity);
    float q1 = dot(n1, firstSpeed);
    float q2 = dot(n2, secondSpeed);
    float gap = max(length(second - first), 0.000001);
    vec3 line = (second - first) / gap;
    float lapseSq = (1.0 - sizes.x / r1) * (1.0 - sizes.y / r2) + sizes.x * sizes.y / (2.0 * gap) * (1.0 / r1 + 1.0 / r2) -
      0.5 * sizes.x * sizes.y * (dot(n1, n2) * (1.0 / (r1 * r1) + 1.0 / (r2 * r2)) + dot(line, n1) / (r1 * r1) - dot(line, n2) / (r2 * r2)) -
      sizes.x / r1 * (dot(firstSpeed, firstSpeed) + 0.5 * q1 * q1) / lightSq - 0.5 * sizes.x * dot(n1, firstFall) / lightSq -
      sizes.y / r2 * (dot(secondSpeed, secondSpeed) + 0.5 * q2 * q2) / lightSq - 0.5 * sizes.y * dot(n2, secondFall) / lightSq;
    vec3 shift = -sizes.x / r1 * (firstSpeed + q1 * n1) - sizes.y / r2 * (secondSpeed + q2 * n2);
    float stretched = dot(velocity, velocity) + sizes.x / (r1 - sizes.x) * along1 * along1 + sizes.y / (r2 - sizes.y) * along2 * along2;
    return 1.0 / pairTime(lapseSq, shift, velocity, stretched, light);
  }`

export const PAIR_GLSL = `  // A pair where it stands at a moment, by the far camera's clock: each hole's place, velocity, acceleration
  // and the acceleration's rate of change (pairAt), as the loop carries it, and its spin, chi along its axis
  struct Pair {
    vec3 first;
    vec3 second;
    vec3 firstSpeed;
    vec3 secondSpeed;
    vec3 firstFall;
    vec3 secondFall;
    vec3 firstJerk;
    vec3 secondJerk;
    vec3 firstSpin;
    vec3 secondSpin;
  };

  // The pair's motion over the frame: where the holes stand now, the drift of their centre, the line from the
  // main hole to the second now, the axis that line turns about and its rate (pairTurned), each hole's share
  // of the mass, and the holes' spins
  struct PairTurn {
    vec3 first;
    vec3 second;
    vec3 drift;
    vec3 apart;
    vec4 turned;
    vec2 shares;
    vec3 firstSpin;
    vec3 secondSpin;
  };

  // The axis and the rate, in .w, at which the line from "first" to "second" turned over the frame's "frame",
  // the holes having moved at "firstSpeed" and "secondSpeed" on the average over it: the angle from where it
  // stood to where it stands (angleOf of behind_glsl.ts, an arctangent by arithmetic: a card's own atan stood
  // the rate 0.00013 off), so a circular pair's rate is its own whatever the frame's length. The line where
  // it stood crossed with the line now is the line crossed with its move: so written, a slow pair's turn keeps
  // a float's digits, where the two lines, nearly one, crossed left a turn of 0.001 a frame 0.00002 of itself
  // off and one of 0.0001 a frame 0.0004, its axis as far astray
  vec4 pairTurned (vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, float frame) {
    vec3 apart = second - first;
    vec3 moved = (secondSpeed - firstSpeed) * frame;
    vec3 normal = cross(apart, moved);
    float sine = length(normal);
    return vec4(sine > 0.0 ? normal / sine : vec3(0.0), frame > 0.0 ? angleOf(sine, dot(apart - moved, apart)) / frame : 0.0);
  }

${PAIR_HOLE_GLSL}

  // The masses as "masses": the centre drifts at what the holes' momenta give, and the two turn about it at the
  // line's rate, a circle's motion, so a circular pair stands where it stood at every moment of the frame. The
  // spins, chi along each axis, stand as they stand
  PairTurn pairTurn (vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstSpin, vec3 secondSpin, vec2 masses, float frame) {
    vec2 shares = masses / max(masses.x + masses.y, 0.000001);
    return PairTurn(first, second, shares.x * firstSpeed + shares.y * secondSpeed, second - first, pairTurned(first, second, firstSpeed, secondSpeed, frame), shares,
      firstSpin, secondSpin);
  }

  // The pair "before" the frame's end
  Pair pairAt (PairTurn turn, float before) {
    Pair pair;
    pair.first = pairHoleAt(turn.first, turn.drift, turn.apart, turn.turned, -turn.shares.y, before, pair.firstSpeed, pair.firstFall, pair.firstJerk);
    pair.second = pairHoleAt(turn.second, turn.drift, turn.apart, turn.turned, turn.shares.x, before, pair.secondSpeed, pair.secondFall, pair.secondJerk);
    pair.firstSpin = turn.firstSpin;
    pair.secondSpin = turn.secondSpin;
    return pair;
  }

${PAIR_PULL_GLSL}

${PAIR_KERR_GLSL}
${PAIR_WHIRL_GLSL}  // Whether a hole of the pair spins, which asks the loop's whirled pieces (pairWhirled)
  bool pairSpins (Pair pair) {
    return dot(pair.firstSpin, pair.firstSpin) + dot(pair.secondSpin, pair.secondSpin) > 0.0;
  }

  // pairWhirled of the pair as the loop carries it
  vec3 pairWhirl (vec3 at, inout vec3 kept, bool own, vec3 closing, vec3 flow, vec3 rest, vec3 turned, Pair pair, vec4 sizes, float light, int two, int rounds,
    out vec3 carry, out float lapse, out vec3 turn, out vec3 hx, out vec3 hy, out vec3 hz) {
    return pairWhirled(at, kept, own, closing, flow, rest, turned, pair.first, pair.second, pair.firstSpeed, pair.secondSpeed, pair.firstFall, pair.secondFall,
      pair.firstSpin, pair.secondSpin, sizes, light, two, rounds, carry, lapse, turn, hx, hy, hz);
  }

  // The pull a body "at" is given where a piece closes, beside the rest of what pushes it ("rest"): it asks
  // the speed the closing kick leaves ("kept" carried by "closing", as stepSpace's kick carries it, kickOver:
  // the flight "flow" making up what Inertia lets go), so it is taken at that speed, found by one round from the speed
  // before the kick. Taken at the speed before it, the step's energy E^2 moved as its pieces did, 4 times less
  // at pieces 4 times finer, a close pair's by up to 0.5 in 40 steps; one round more moves it as their square,
  // 13 times less, by 0.04 at the step's own pieces, as one hole's does (0.05). "twice" is 2, a count the
  // compiler is not told: a loop of a count it knows it writes out once a pass, and pairPull written twice
  // compiled slower in every round, a median 16.2 s against 15.8 (docs/frame_cost.md, "The step's cold compile"). Where a
  // hole spins the loop takes pairWhirled in its place
  vec3 pairClosed (vec3 at, vec3 kept, vec3 closing, vec3 flow, vec3 rest, Pair pair, vec4 sizes, float light, int twice) {
    vec3 pull = vec3(0.0);
    for (int turn = 0; turn < twice; turn++) {
      vec3 speed = turn == 0 ? kept : kept * closing.x + flow * closing.y + (rest + pull) * closing.z;
      pull = pairPull(at, speed, pair.first, pair.second, pair.firstSpeed, pair.secondSpeed, pair.firstFall, pair.secondFall, pair.firstJerk,
        pair.secondJerk, sizes, light);
    }
    return pull;
  }

${PAIR_PACE_GLSL}

  // pairPace of the pair as the loop carries it; where a hole spins a whirled piece reads its own clock (pairOwnTime)
  float pairClock (vec3 at, vec3 velocity, Pair pair, vec4 sizes, float light) {
    return pairPace(at, velocity, pair.first, pair.second, pair.firstSpeed, pair.secondSpeed, pair.firstFall, pair.secondFall, sizes, light);
  }
`
