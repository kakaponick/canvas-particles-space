// The crossing between the pair's metric and each hole's own law in the field's loop in space (stepSpace,
// step_space.ts; docs/scene/companion.md, "The field of two holes"): blocks of stepSpace's text, which step_space.ts
// and step_space_clock.ts join where they stand, so the step's text is the one the loop would hold whole, and the
// functions a round of the loop asks, pairOwnFloor and a moving hole's own frame, which step_pair.ts joins after
// pairWhirls.
//
// The pair's metric is read no nearer than its floor, PAIR_FLOOR of each horizon (units.ts, which says why
// precision holds it there). Inside either floor a body moves by the hole's own law, its pull by its own clock,
// which knows no horizon, and its far clock by the tortoise radius (ownClock, ownSpan), with the other's pull beside
// it as round a pair off nature's knobs, until the horizon takes it where its light is lost (leastCapture): so a
// fall from the floor takes the far camera's time of the hole's own geodesic. Round a still pair that law stands
// in the coordinates, whose frame is the holes' (E31), and its speed needs no carrying across the sphere: both laws
// keep the place's rate by the body's own clock in the same coordinates. Round a moving pair the metric near a hole
// alone is the hole's own boosted to its velocity (E36), whose geodesic in the hole's own frame is Schwarzschild's,
// so inside a moving hole's floor, read in that frame, the body moves there (E67): its place in the frame, carried
// with the hole, its speed kept its own u' there, its 4-velocity (c T, u) boosted in as it crosses, T the pair's
// own (pairOwnTime), and out again with the hole's own clock, its far clock gamma (dt' + beta . dx' / c), and the
// other's pull beside it less the hole's own fall, which the frame shares. Near the horizon the coordinates' u
// grows as gamma beta c dt' / dtau and two speeds of the frame give one u (-g_00 is below 0 within beta^2 r_s of a
// horizon), so the speed is kept in the frame from frame to frame, the sign of its alpha saying so (drift.w below
// 0, which round a pair says nothing else: no still hole of a growing space stands in one). A body that keeps no
// speed of its own (Inertia below 1) moves inside a moving floor by the hole's own law in the coordinates, as
// round a pair off nature's knobs. A spinning hole of a pair takes a body at its floor still (E66).

// The block before the loop: the capture radii, whether the pair's metric holds (exactPair), each hole's size and
// floor (pairSizes) and the sphere each takes a body at (captures); and the moving hole in whose own frame it moves
// (ownHole, -1 for none). While it moves there its place "at" is its place in that frame, from the hole, and where
// its last move started (moveFrom) too: so it carries nothing more through the loop, and a round lays its place in
// the coordinates where it asks for it (pairLab)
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
    // (in a moving hole's own frame where it kept its speed there: E67)
    int ownHole = hasSecond && inertial && drift.w < 0.0 ? (dot(at - centres[1], at - centres[1]) < dot(at - centres[0], at - centres[0]) ? 1 : 0) : -1;
    if (ownHole >= 0) at = ownPlace(at - centres[ownHole], ownBoostOf(pair, ownHole, light));
`

// The horizon a move in a moving hole's frame met, read in that frame; the other's, which no move inside a floor
// comes near, is not read
export const SPACE_OWN_MET_GLSL = `      if (ownHole >= 0) {
        float met = horizonMet(moveFrom, at, vec3(0.0), captures[ownHole]);
        metMain = ownHole == 0 ? met : -1.0;
        metSecond = ownHole == 1 ? met : -1.0;
      }
`

// The hole's frame the round's place stands in (ownNow, -1 for none), and whether it moves on the pair's metric
// (paired): leaving the frame, its place and speed are the coordinates' again, u by the hole's own dt' / dtau;
// coming in (entering), its place is the frame's at once, so the whole round reads one place, and its speed is
// handed over where the pair's field gives its T. The round reads the pair once (pair, at its start): the place in
// the coordinates (labAt) and the hole's boost (ownBoost) are laid here for the rest of the round. (A call that the
// defaults do not ask stands in an if, never as an arm of a ?:, which Direct3D works out both arms of)
export const SPACE_OWN_FLOOR_GLSL = `      bool paired = false;
      int ownNow = -1;
      vec3 labAt = at;
      if (ownHole >= 0) labAt = pairLab(at, pair, ownHole, light);
      if (exactPair) ownNow = pairOwnFloor(labAt, pair, pairSizes, vec2(reach * reach, secondReach * secondReach), light, inertial, paired);
      if (ownHole >= 0 && ownNow != ownHole) {
        kept = labSpeedOf(kept, 1.0 / ownClock(at, length(at), shadows[ownHole], kept, light, 0.0), ownBoostOf(pair, ownHole, light), light);
        at = labAt;
        ownHole = -1;
      }
      bool entering = ownNow >= 0 && ownHole < 0;
      vec4 ownBoost = vec4(0.0, 0.0, 0.0, 1.0);
      if (ownNow >= 0) ownBoost = ownBoostOf(pair, ownNow, light);
      if (entering) at = ownPlace(at - centres[ownNow], ownBoost);
`

// The hole's own pull in its frame, by its own clock, at the speed kept there, once that speed is its own; the
// other's stands beside it in "force", less the hole's own fall
export const SPACE_OWN_PULL_GLSL = `      ownHole = ownNow;
      if (ownHole >= 0) {
        float away = max(length(at), 1.0);
        vec3 momentum = cross(at, kept);
        force -= at * (pullAt(away, shadows[ownHole], worldPerPixel) * wellPull(dot(momentum, momentum), away, light) / away) +
          (ownHole == 0 ? pair.firstFall : pair.secondFall);
      }
`

// Where the frame ends: the place in a moving hole's frame is the place in the coordinates again (ownAt keeps the
// frame's, for its light), and the hole's speed is read for its light
export const SPACE_OWN_END_GLSL = `    // Its place in a moving hole's frame (E67) is its place in the coordinates again where the frame ends, and the
    // hole's speed is read for its light
    vec3 ownAt = at;
    vec3 ownSpeed = vec3(0.0);
    if (ownHole >= 0) {
      Pair ended = pairAt(turn, left);
      at = pairLab(at, ended, ownHole, light);
      ownSpeed = ownHole == 0 ? ended.firstSpeed : ended.secondSpeed;
    }
`

export const PAIR_HOLDS_GLSL = `  // A hole's boost at the velocity "v": beta = v / c in .xyz and gamma in .w, beta^2 held at 0.999999, a gamma of
  // 1 000, which precision holds (pairHole's the same): a float's 1 - beta^2 nearer light's speed is its last digits
  vec4 pairBoostBy (vec3 v, float light) {
    vec3 beta = v / light;
    return vec4(beta, inversesqrt(1.0 - min(dot(beta, beta), 0.999999)));
  }

  // The boost of hole "k" of the pair
  vec4 ownBoostOf (Pair pair, int k, float light) {
    return pairBoostBy(k == 0 ? pair.firstSpeed : pair.secondSpeed, light);
  }

  // A place "from" a hole at one time of the coordinates, in the hole's own frame (x' = from + kappa (beta . from)
  // beta, kappa = gamma^2 / (gamma + 1), as pairHole reads its field), and a place there back in the coordinates
  vec3 ownPlace (vec3 from, vec4 boost) {
    return from + boost.xyz * (boost.w * boost.w / (boost.w + 1.0) * dot(boost.xyz, from));
  }

  vec3 labPlace (vec3 own, vec4 boost) {
    return own - boost.xyz * (boost.w / (boost.w + 1.0) * dot(boost.xyz, own));
  }

  // A place "at" in the coordinates: in the frame of the pair's moving hole "k", its place there from the hole
  // back in the coordinates; with no such hole (k below 0) as it stands
  vec3 pairLab (vec3 at, Pair pair, int k, float light) {
    return k < 0 ? at : (k == 0 ? pair.first : pair.second) + labPlace(at, ownBoostOf(pair, k, light));
  }

  // A body's 4-velocity (c T, u) in a hole's own frame: its speed u' there; and u' with the hole's own dt' / dtau
  // ("own") back in the coordinates
  vec3 ownSpeedOf (vec3 u, float time, vec4 boost, float light) {
    return u + boost.xyz * (boost.w * boost.w / (boost.w + 1.0) * dot(boost.xyz, u) - boost.w * light * time);
  }

  vec3 labSpeedOf (vec3 u, float own, vec4 boost, float light) {
    return u + boost.xyz * (boost.w * boost.w / (boost.w + 1.0) * dot(boost.xyz, u) + boost.w * light * own);
  }

  // The pace of the far camera's clock at which a body's own runs in a moving hole's frame: its clock "clock" there
  // (ownClock, dtau / dt'), moving at "u" there, and dt = gamma (dt' + beta . dx' / c)
  float ownPace (float clock, vec3 u, vec4 boost, float light) {
    return clock / (boost.w * (1.0 + clock * dot(boost.xyz, u) / light));
  }

  // Which hole of a pair that moves and spins neither holds a body "at" that keeps its speed ("inertial") inside its
  // floor (sizes.z and sizes.w), read in that hole's own frame, or -1; and whether the body moves on the pair's
  // metric ("holds"): within both reaches ("reaches", squared), and where no hole spins outside both floors, read
  // so (a still hole's frame is the coordinates'), inside which it moves by that hole's own law beside the other's
  // pull
  int pairOwnFloor (vec3 at, Pair pair, vec4 sizes, vec2 reaches, float light, bool inertial, out bool holds) {
    vec3 d1 = at - pair.first;
    vec3 d2 = at - pair.second;
    vec3 o1 = ownPlace(d1, pairBoostBy(pair.firstSpeed, light));
    vec3 o2 = ownPlace(d2, pairBoostBy(pair.secondSpeed, light));
    bool spun = dot(pair.firstSpin, pair.firstSpin) + dot(pair.secondSpin, pair.secondSpin) > 0.0;
    bool inside1 = dot(o1, o1) < sizes.z * sizes.z;
    bool inside2 = dot(o2, o2) < sizes.w * sizes.w;
    holds = dot(d1, d1) < reaches.x && dot(d2, d2) < reaches.y && (spun || !(inside1 || inside2));
    if (spun || !inertial || !pairWhirls(pair)) return -1;
    return inside1 ? 0 : (inside2 ? 1 : -1);
  }
`
