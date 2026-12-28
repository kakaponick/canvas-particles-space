// What a growing space takes of the lapse of a pair's metric within the pair's static frame (E38): pairGrown, that frame
// as the loop sets it, and pairGrowth, the term with its gradient and its rate. A part of the step's text, which
// step_pair_boost.ts joins before the metric's own (pairShared), and step_pair.ts's pairPull and pairPace read.

export const PAIR_GROWTH_GLSL = `  // Within a pair's static frame in a growing space (E38) the growth's term of the lapse squared, -(H R / c)^2, R the
  // distance from that frame's centre, to the order the pair's own metric is taken. x is (H / c)^2 in the scene's
  // units, y and z the shares the main and second holes' places take in that centre (their masses' shares about the
  // pair's centre, or 1 for the hole whose own turnaround radius holds the body); 0 elsewhere. stepSpace sets it as a
  // body's frame opens (step_space_carry.ts) and the pair's lapse takes it (pairShared, pairPull, pairPace): every
  // other loop and program never sets it and keeps the metric with no growth.
  // A simplification, 14.12.2026, on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision
  // is taken as recommended): the growth's term stands in the lapse alone.
  // - Leaves out: its term in the space, Kottler's g_rr = 1 / (1 - r_s / r - (H r / c)^2) beside each hole's
  //   Schwarzschild stretch, the radial length longer by some (H r / c)^2 / (1 - r_s / r) of itself.
  // - Stops holding: it grows with the growth and toward a grown horizon; worked out, not measured, some 4% of the
  //   radial length (9% of g_rr) 1.1 r_s from the main hole of the default pair at Expansion 3, nothing at Expansion 0.
  // - Nature's law would cost: a third stretch about the frame's centre in the space's rows (spaceSolve's two become a
  //   3 by 3 solve, pairWhirled's rows a term more), some dozens of operations a piece within the frame.
  vec3 pairGrown = vec3(0.0);

  // The growth's term, what the lapse squared loses by it: (H / c)^2 G, G = R^2 f1 f2 + r_s1 r1 f2 + r_s2 r2 f1, with
  // "rest" f1 and f2, each hole's own lapse squared, "restGrad1", "restGrad2" and "restRates" what those lose along the
  // place and a unit of t. One hole's about itself is Kottler's exactly, R^2 (1 - r_s / R) + r_s R = R^2; far from both it
  // is R^2; and at a hole's horizon, however far that stands from the frame's centre, (H r_s / c)^2 of the other's f, so
  // the horizon stands where Kottler's does. R^2 alone, laid on the lapse whole, held the hole's own clock back by what
  // the frame's centre sees of it: the default pair's lapse at Expansion 1 ended at 1.07 r_s, outside the floor the
  // metric is read to (PAIR_FLOOR, 1.05), and what fell there left at gammas of 1e9 to 1e13. Its difference from R^2 is
  // of the metric's own cross order, r_s / r times (H R / c)^2
  float pairGrowth (vec3 at, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 n1, vec3 n2, float r1, float r2, vec4 sizes, vec2 rest,
    vec3 restGrad1, vec3 restGrad2, vec2 restRates, out vec3 gradient, out float rate) {
    gradient = vec3(0.0);
    rate = 0.0;
    if (pairGrown.x <= 0.0) return 0.0;
    vec3 grown = at - pairGrown.y * first - pairGrown.z * second;
    float farSq = dot(grown, grown);
    float both = rest.x * rest.y;
    float by1 = farSq * rest.y + sizes.y * r2;
    float by2 = farSq * rest.x + sizes.x * r1;
    vec3 along1 = sizes.x * rest.y * n1;
    vec3 along2 = sizes.y * rest.x * n2;
    gradient = pairGrown.x * (2.0 * both * grown - by1 * restGrad1 - by2 * restGrad2 + along1 + along2);
    rate = -pairGrown.x * (2.0 * both * dot(grown, pairGrown.y * firstSpeed + pairGrown.z * secondSpeed) + by1 * restRates.x + by2 * restRates.y +
      dot(along1, firstSpeed) + dot(along2, secondSpeed));
    return pairGrown.x * (farSq * both + sizes.x * r1 * rest.y + sizes.y * r2 * rest.x);
  }`
