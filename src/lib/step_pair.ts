// The field of two holes, still or moving, as the step's loop moves a body by it where both pull (stepSpace in
// step_space.ts; docs/scene.md's second hole file, "The field of two holes"): the geodesic of their metric, exact near
// either hole alone, still or moving, and first post-Newtonian in what the two share.
// - Space: each hole's Schwarzschild space laid together, delta + sum of r_s / (r - r_s) n n.
// - Lapse squared L = -g_00: the product of the holes' own, (1 - r_s1 / r1)(1 - r_s2 / r2), with Einstein, Infeld and
//   Hoffmann's interaction of a test body with two masses, r_s1 r_s2 / (2 r12) (1 / r1 + 1 / r2), and the term the
//   space's gauge asks of the two together, -r_s1 r_s2 / 2 (n1 . n2)(1 / r1^2 + 1 / r2^2), without which Einstein's
//   equations fail at that order (scripts/laws/pair.mjs).
// - A moving hole carries its own field, Lorentz-boosted to its velocity, and adds -(r_s / 2)(n . w) / c^2 of its
//   acceleration w to what the two share (step_pair_boost.ts): to first order in v the shift -(r_s / r)(v + (n . v) n)
//   / c, the gravitomagnetic field, and the lapse's -(r_s / r)(v^2 + (n . v)^2 / 2) / c^2.
// - A body moves on the metric's exact geodesic, so it keeps what the metric keeps: a still pair's energy, E = -p_t,
//   and round a circular pair, whose field turns rigidly with it, E - Omega J (the helical symmetry); each hole's own
//   term summed keeps neither.
// - It is Newton's pull of each hole at Pull Falloff 2, Relativity 1 and Gravity 1, where the step's law near a hole is
//   Schwarzschild's; past them the step keeps each hole's own term.
// - Where a hole spins (at Frame Drag 1 and Drag Falloff 0, nature's) each hole's own field is Kerr's, laid together
//   the same way. Where a hole spins or moves, the loop keeps a body's speed beside space's own (pairWhirled of
//   step_pair_whirl.ts, which pairWhirl hands the pair).
// - Twin: pair_metric.ts for the laws, held together by scripts/mirrors/rows.mjs.
import { PAIR_BOOST_GLSL } from './step_pair_boost'
import { PAIR_KERR_GLSL } from './step_pair_kerr'
import { PAIR_WHIRL_GLSL } from './step_pair_whirl'
import { PAIR_HOLDS_GLSL } from './step_space_pair'
// "size": a hole's Schwarzschild radius as its pull gives it, 2 G M / c^2. "floor": the nearest a distance from it is
// taken, its field held as it stands there: its capture radius, never below PAIR_FLOOR of its size (units.ts says why;
// orbiters.ts floors the stars' so too). At Event Horizon 0 the capture radius is 0, and unfloored a body within r_s is
// kicked to up to 1e14 c or NaN. A body inside a floor leaves the metric for that hole's own law (Kerr's round a
// spinning hole), round a moving or spinning pair in the hole's own frame (pairOwnFloor, step_space_pair.ts).

// The pair's field as functions of plain values, each its own text: the step joins them in PAIR_GLSL below, and
// blast_echo_moving.ts takes a hole's place and the pull's parts for the pull on a blast's light round a pair that
// moves or spins (LIGHT_PULL_GLSL)
export const PAIR_HOLE_GLSL = `  // A hole of the pair "before" the frame's end, standing at "own" now: moved back by the centre's "drift" and by
  // "share" (its share of the mass, signed toward the line's end it stands at) of the line "apart"'s turn
  // "turned" and of its closing (gapClosing), the line e^(closing before) as long then; its speed, its acceleration and
  // that one's rate there, each the line's own rate of change at its share, over the drift: rate (axis x) of a circle and,
  // of a line that closes as Peters has it, its rate as its length to the -4 while Kepler's quickens as its length to the
  // -3/2: -closing of the line in the speed, -closing / 2 of the way round and -3 closing^2 of the line in the acceleration,
  // 3/2 closing of the circle's acceleration in that one's rate. A still pair stands exactly where it stands.
  // A simplification, the operator's yes under the standing word of 09.12.2026, taken 27.12.2026. What it leaves out: how
  // the two rates quicken within the frame, for which their means stand, and the ceiling light sets a closing (closingSpan
  // of companion.ts) in its acceleration. Where it stops holding: near the merger, the holes' speed off by 1.5% and their
  // acceleration by 3% at 3.2 r_s apart at Inspiral 1, by a tenth and 45% in the last frame before they meet, at Inspiral 30
  // by 1.5% and 7% at 8 r_s, by 17% and more than the whole at 3.7.
  // What nature's law would cost: the pair's clock read in each round of each body's step (clockHoles of pair_clock.ts)
  vec3 pairHoleAt (vec3 own, vec3 drift, vec3 apart, vec4 turned, float closing, float share, float before, out vec3 speed, out vec3 fall, out vec3 jerk) {
    vec3 line = turnAbout(apart, turned.xyz, -turned.w * before) * (closing == 0.0 ? 1.0 : exp(closing * before));
    vec3 round = cross(turned.xyz, line) * turned.w;
    vec3 circle = cross(turned.xyz, round) * turned.w;
    speed = drift + share * (round - closing * line);
    fall = share * (circle - closing * (0.5 * round + 3.0 * closing * line));
    jerk = share * (cross(turned.xyz, circle) * turned.w + 1.5 * closing * circle);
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

  // dt / dtau of a body moving at "velocity" by its own clock; L = -g_00 is "lapseSq", B the "shift", "stretched" its v
  // h v. g u u = -c^2: L c^2 T^2 - 2 T (B . v) - (c^2 + v h v) = 0. The root (c^2 + v h v) / (sqrt(D) - B . v) holds in
  // a spin's ergosphere too, where L is below 0 and only what the turn of space carries round moves (B . v below 0);
  // where B . v is above 0 it is written (B . v + sqrt(D)) / (L c^2), so neither form subtracts nearly equal numbers. L
  // held at 1e-6 where B . v is above 0 and L is not, the root at 1e6 where there is none (a body at rest in the
  // ergosphere, which no body is)
  float pairTime (float lapseSq, vec3 shift, vec3 velocity, float stretched, float light) {
    float lightSq = light * light;
    float along = dot(shift, velocity);
    if (along > 0.0) {
      float lapse = max(lapseSq, 0.000001);
      return (along + sqrt(along * along + lapse * lightSq * (lightSq + stretched))) / (lapse * lightSq);
    }
    return (lightSq + stretched) / max(sqrt(max(along * along + lapseSq * lightSq * (lightSq + stretched), 0.0)) - along, 0.000001 * lightSq);
  }

  // pairTime's root, or with "other" the other one that runs forward (pairTime's where there is none). Where L and B .
  // v are both below 0 (beside a moving hole along its motion, out to 1.066 r_s at 0.21 c) both roots, (B . v +-
  // sqrt(D)) / (L c^2), are above 0, told apart by L c^2 T - B . v = -c U_0: a body come from outside is on pairTime's,
  // with -U_0 above 0. They meet where U_0 is 0, where a path crosses onto the other; a path keeps the root it is on
  // (the record's word, alphaOf)
  float pairRoot (float lapseSq, vec3 shift, vec3 velocity, float stretched, float light, bool other) {
    float along = dot(shift, velocity);
    if (!other || lapseSq >= 0.0 || along >= 0.0) return pairTime(lapseSq, shift, velocity, stretched, light);
    float lightSq = light * light;
    return (along - sqrt(max(along * along + lapseSq * lightSq * (lightSq + stretched), 0.0))) / min(lapseSq * lightSq, -0.000001 * lightSq);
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

  // The acceleration by its own clock of a body "at" moving at "velocity", between holes at "first" and "second" with
  // their speeds, accelerations and jerks; sizes.xy their sizes, sizes.zw their floors. Where a hole moves it is
  // pairBoosted's (step_pair_boost.ts), each hole's part worked out in a loop to "two" (2, a count the compiler is not
  // told); where neither does, the static metric's geodesic, -h^-1 (Gamma of the space on v v + c^2 grad(L) / 2 (dt /
  // dtau)^2)
  vec3 pairPull (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstJerk, vec3 secondJerk, vec4 sizes, float light, int two) {
    if (dot(firstSpeed, firstSpeed) + dot(secondSpeed, secondSpeed) + dot(firstFall, firstFall) + dot(secondFall, secondFall) > 0.0) {
      float time;
      return pairBoosted(at, velocity, first, second, firstSpeed, secondSpeed, firstFall, secondFall, firstJerk, secondJerk, vec3(0.0), vec3(0.0), sizes,
        light, light * light, two, time);
    }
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
    vec3 line = -apart / gap;
    // The lapse squared and its gradient, with the growth's term within a pair's static frame in a growing space
    // (pairGrowth)
    vec3 growthGrad;
    float growthRate;
    float growth = pairGrowth(at, first, second, vec3(0.0), vec3(0.0), n1, n2, r1, r2, sizes, vec2(f1, f2), n1 * (-sizes.x / (r1 * r1)),
      n2 * (-sizes.y / (r2 * r2)), vec2(0.0), growthGrad, growthRate);
    float lapseSq = f1 * f2 + shared * (1.0 / r1 + 1.0 / r2) - across * (k * inverseSq + dot(line, n1) / (r1 * r1) - dot(line, n2) / (r2 * r2)) -
      growth;
    vec3 gradient = pairOwn(n1, n2, r1, sizes.x, f2, shared, across, k, inverseSq, line, -1.0) + pairOwn(n2, n1, r2, sizes.y, f1, shared, across, k, inverseSq,
      line, 1.0) - growthGrad;
    float along1 = dot(n1, velocity);
    float along2 = dot(n2, velocity);
    float speedSq = dot(velocity, velocity);
    float time = pairTime(lapseSq, vec3(0.0), velocity, speedSq + a1 * along1 * along1 + a2 * along2 * along2, light);
    // Q
    float still1;
    float still2;
    vec3 held = time * time * (0.5 * lightSq * gradient) +
      pairHeld(n1, r1, sizes.x, a1, -a1 / (r1 - sizes.x), firstSpeed, velocity, speedSq, time, still1) +
      pairHeld(n2, r2, sizes.y, a2, -a2 / (r2 - sizes.y), secondSpeed, velocity, speedSq, time, still2);
    return -spaceSolve(held, n1, n2, a1, a2);
  }`

export const PAIR_PACE_GLSL = `  // The rate of a far camera's clock at which the body's own runs there, d tau / dt = 1 / T, which near either
  // hole alone, still, is ownClock's; where a hole moves pairBoostedPace's
  float pairPace (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec4 sizes, float light, int two) {
    if (dot(firstSpeed, firstSpeed) + dot(secondSpeed, secondSpeed) + dot(firstFall, firstFall) + dot(secondFall, secondFall) > 0.0) {
      return pairBoostedPace(at, velocity, first, second, firstSpeed, secondSpeed, firstFall, secondFall, vec3(0.0), vec3(0.0), sizes, light, two);
    }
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
    vec3 growthGrad;
    float growthRate;
    lapseSq -= pairGrowth(at, first, second, vec3(0.0), vec3(0.0), n1, n2, r1, r2, sizes, vec2(1.0 - sizes.x / r1, 1.0 - sizes.y / r2), vec3(0.0),
      vec3(0.0), vec2(0.0), growthGrad, growthRate);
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
  // main hole to the second now, the axis that line turns about and its rate (pairTurned), the rate it closes at
  // (gapClosing), each hole's share of the mass, and the holes' spins
  struct PairTurn {
    vec3 first;
    vec3 second;
    vec3 drift;
    vec3 apart;
    vec4 turned;
    float closing;
    vec2 shares;
    vec3 firstSpin;
    vec3 secondSpin;
  };

  // The axis and, in .w, the rate at which the line from "first" to "second" turned over "frame", the holes having
  // averaged "firstSpeed" and "secondSpeed" over it. The rate is the angle from where the line stood to where it
  // stands, so a circular pair's is its own whatever the frame's length; by angleOf (behind_glsl.ts, an arctangent by
  // arithmetic), as a card's own atan stands the rate 0.00013 off. The old line crossed with the new is written as the
  // new line crossed with its move, which keeps a float's digits for a slow pair: the two nearly equal lines crossed
  // put a turn of 0.001 a frame 0.00002 of itself off and one of 0.0001 a frame 0.0004, its axis as far astray
  vec4 pairTurned (vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, float frame) {
    vec3 apart = second - first;
    vec3 moved = (secondSpeed - firstSpeed) * frame;
    vec3 normal = cross(apart, moved);
    float sine = length(normal);
    return vec4(sine > 0.0 ? normal / sine : vec3(0.0), frame > 0.0 ? angleOf(sine, dot(apart - moved, apart)) / frame : 0.0);
  }

  // The rate the line between them closed at over "frame", a share of its length: ln of that length at the frame's start
  // over the one now, by the frame. Of x, how much longer the line was squared, a small one goes by the series of ln(1 + x)
  // / 2 = artanh(x / (2 + x)), which holds a float's digits of a gap that closes by a millionth a frame, where a logarithm
  // of two nearly equal lengths keeps none, and gives a still pair exactly nothing
  float gapClosing (vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, float frame) {
    vec3 apart = second - first;
    vec3 moved = (secondSpeed - firstSpeed) * frame;
    float longer = dot(moved, moved - 2.0 * apart) / max(dot(apart, apart), 0.000001);
    float y = longer / (2.0 + longer);
    if (frame <= 0.0) return 0.0;
    return (abs(longer) > 0.05 ? 0.5 * log(1.0 + longer) : y * (1.0 + y * y * (0.333333333 + y * y * 0.2))) / frame;
  }

${PAIR_HOLE_GLSL}

  // The centre drifts at what the holes' momenta give, and the two turn about it at the line's rate and close at its own,
  // so a circular pair is where it was at every moment of the frame. The spins, chi along each axis, stay as they are
  PairTurn pairTurn (vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstSpin, vec3 secondSpin, vec2 masses, float frame) {
    vec2 shares = masses / max(masses.x + masses.y, 0.000001);
    return PairTurn(first, second, shares.x * firstSpeed + shares.y * secondSpeed, second - first, pairTurned(first, second, firstSpeed, secondSpeed, frame),
      gapClosing(first, second, firstSpeed, secondSpeed, frame), shares, firstSpin, secondSpin);
  }

  // The pair "before" the frame's end
  Pair pairAt (PairTurn turn, float before) {
    Pair pair;
    pair.first = pairHoleAt(turn.first, turn.drift, turn.apart, turn.turned, turn.closing, -turn.shares.y, before, pair.firstSpeed, pair.firstFall, pair.firstJerk);
    pair.second = pairHoleAt(turn.second, turn.drift, turn.apart, turn.turned, turn.closing, turn.shares.x, before, pair.secondSpeed, pair.secondFall, pair.secondJerk);
    pair.firstSpin = turn.firstSpin;
    pair.secondSpin = turn.secondSpin;
    return pair;
  }

${PAIR_KERR_GLSL}
${PAIR_BOOST_GLSL}
${PAIR_PULL_GLSL}

${PAIR_WHIRL_GLSL}  // Whether a hole of the pair spins or moves, which asks the loop's whirled pieces (pairWhirled): near a moving
  // hole, as round a spin, space's own velocity grows with the body's clock toward the horizon
  bool pairWhirls (Pair pair) {
    return dot(pair.firstSpin, pair.firstSpin) + dot(pair.secondSpin, pair.secondSpin) + dot(pair.firstSpeed, pair.firstSpeed) +
      dot(pair.secondSpeed, pair.secondSpeed) > 0.0;
  }

${PAIR_HOLDS_GLSL}
  vec3 pairWhirl (vec3 at, inout vec3 kept, bool own, bool fresh, bool other, vec3 closing, vec3 flow, vec3 rest, vec3 turned, Pair pair, vec4 sizes, float light,
    int two, int rounds, out vec3 carry, out float lapse, out vec3 turn, out vec3 hx, out vec3 hy, out vec3 hz) {
    return pairWhirled(at, kept, own, fresh, other, closing, flow, rest, turned, pair.first, pair.second, pair.firstSpeed, pair.secondSpeed, pair.firstFall, pair.secondFall,
      pair.firstSpin, pair.secondSpin, sizes, light, two, rounds, carry, lapse, turn, hx, hy, hz);
  }

  // The pull on a body "at" where a piece closes, beside the rest of what pushes it ("rest"). It depends on the speed
  // the closing kick leaves ("kept" carried by "closing" as stepSpace's kick carries it, kickOver, the flight "flow"
  // making up what Inertia lets go), so it is taken at that speed, found by one round from the speed before the kick.
  // Taken at the speed before it, the step's energy E^2 errs as the pieces do (4 times less at pieces 4 times finer; a
  // close pair's by up to 0.5 in 40 steps); with the round it errs as their square (13 times less, 0.04 at the step's
  // own pieces, as one hole's does, 0.05). "twice" is 2, a count the compiler is not told: a loop of a known count it
  // writes out once a pass, and pairPull written twice compiled slower in every round, a median 16.2 s against 15.8
  // (docs/step_cost.md, "The step's cold compile"). Where a hole spins the loop takes pairWhirled in its place
  vec3 pairClosed (vec3 at, vec3 kept, vec3 closing, vec3 flow, vec3 rest, Pair pair, vec4 sizes, float light, int twice) {
    vec3 pull = vec3(0.0);
    for (int turn = 0; turn < twice; turn++) {
      vec3 speed = turn == 0 ? kept : kept * closing.x + flow * closing.y + (rest + pull) * closing.z;
      pull = pairPull(at, speed, pair.first, pair.second, pair.firstSpeed, pair.secondSpeed, pair.firstFall, pair.secondFall, pair.firstJerk,
        pair.secondJerk, sizes, light, twice);
    }
    return pull;
  }

${PAIR_PACE_GLSL}

  // Where a hole spins a whirled piece reads its own clock instead (pairOwnTime)
  float pairClock (vec3 at, vec3 velocity, Pair pair, vec4 sizes, float light, int two) {
    return pairPace(at, velocity, pair.first, pair.second, pair.firstSpeed, pair.secondSpeed, pair.firstFall, pair.secondFall, sizes, light, two);
  }
`
