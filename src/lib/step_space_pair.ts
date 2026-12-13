// The crossing between the pair's metric and each hole's own law in the field's loop in space (stepSpace,
// step_space.ts; docs/scene/companion.md, "The field of two holes"): a block of stepSpace's text before its loop,
// which step_space.ts joins where it stands, so the step's text is the one the loop would hold whole, and the test a
// round of the loop makes, pairHolds, which step_pair.ts joins after pairWhirls.
//
// The pair's metric is read no nearer than its floor, PAIR_FLOOR of each horizon (units.ts, which says why
// precision holds it there). Round a still pair a body inside either floor moves by the hole's own law, its pull by
// its own clock, which knows no horizon, and its far clock by the tortoise radius (ownClock, ownSpan), with the
// other's pull beside it as round a pair off nature's knobs, until the horizon takes it where its light is lost
// (leastCapture): so a fall from the floor takes the far camera's time of the hole's own geodesic (E31). Its speed
// needs no carrying across the sphere: both laws keep the place's rate by the body's own clock in the same
// coordinates. A spinning hole of a pair takes a body at its floor still (E66), and inside the floor of a moving
// hole its field is held as it stands there (E67).

// The block before the loop: the capture radii, whether the pair's metric holds (exactPair), each hole's size and
// floor (pairSizes) and the sphere each takes a body at (captures)
export const SPACE_PAIR_GLSL = `    float capture = s_captureRadius * worldPerPixel;
    float secondCapture = s_companionCapture * worldPerPixel;
    // Two holes at Pull Falloff 2, Relativity 1 and Gravity 1, and where one spins at Frame Drag 1 and Drag Falloff 0: within both
    // reaches a body moves on the geodesic of their metric (pairClosed, step_pair.ts), each hole 2 G M / c^2 across by its pull, read no
    // nearer than its capture radius nor PAIR_FLOOR of its horizon (units.ts): held nearer, and one that spins takes a body there (captures)
    bool exactPair = hasSecond && s_relativity == 1.0 && s_gravityFalloff == 2.0 && s_gravityStrength == 1.0 && light > 0.0 &&
      (spins[0] + spins[1] == 0.0 || (s_frameDrag == 1.0 && s_dragFalloff == 0.0));
    vec2 pairRs = vec2(2.0 * pullAt(1.0, heavy, worldPerPixel), 2.0 * pullAt(1.0, secondRadius, worldPerPixel)) / max(light * light, 0.000001);
    vec4 pairSizes = vec4(pairRs, max(vec2(capture, secondCapture), PAIR_FLOOR * pairRs * vec2(kerrHorizon(spins[0]), kerrHorizon(spins[1]))));
    float captures[2] = float[2](exactPair && spins[0] > 0.0 ? pairSizes.z : capture, exactPair && spins[1] > 0.0 ? pairSizes.w : secondCapture);
`

export const PAIR_HOLDS_GLSL = `  // Whether a body "at" moves on the pair's metric: within both reaches ("reaches", squared), and round a still pair
  // outside both floors (sizes.z and sizes.w), inside which it moves by that hole's own law beside the other's pull
  bool pairHolds (vec3 at, Pair pair, vec4 sizes, vec2 reaches) {
    vec3 d1 = at - pair.first;
    vec3 d2 = at - pair.second;
    float r1 = dot(d1, d1);
    float r2 = dot(d2, d2);
    return r1 < reaches.x && r2 < reaches.y && (pairWhirls(pair) || (r1 >= sizes.z * sizes.z && r2 >= sizes.w * sizes.w));
  }
`
