// The whirl between two holes where either spins or moves: what the step's loop keeps of a body's speed where both
// pull, and its rate there (the law is over pairWhirled). A part of the step's text, which step_pair.ts joins after the
// field's own.
// - Each hole's own field boosted, built on step_pair_boost.ts's parts.
// - The loop's whirled pieces are step_space_whirl.ts's.
// - Twin: pairWhirled of pair_metric.ts for the laws, held together by scripts/mirrors/rows.mjs; scripts/laws/pair.mjs
//   holds its rate to the geodesic pairMotion follows.

export const PAIR_WHIRL_GLSL = `  // dt / dtau of a body whose speed beside space's own is "beside", w = u + b T = h^-1 p, where the space's rows
  // are "hx", "hy" and "hz" and N^2 = L + b . B / c^2 is "lapse": sqrt(c^2 + w h w) / (c N). N^2 is above 0 down to
  // the horizon, so it holds inside a spin's ergosphere as it stands; held at N^2 1e-6
  float pairOwnTime (vec3 beside, vec3 hx, vec3 hy, vec3 hz, float lapse, float light) {
    return sqrt(light * light + dot(beside, hx * beside.x + hy * beside.y + hz * beside.z)) / (light * sqrt(max(lapse, 0.000001)));
  }

  // Whether the clock of a body keeping w ("beside") is on the coordinates' other root (pairRoot): -c U_0 = c^2 N^2 T -
  // B . w below 0, B = h b; b is "carry", N^2 "lapse", T "time". Read where the frame ends and kept in the record
  // (alphaOf), by which the next frame makes w of u
  bool pairRootOther (vec3 beside, vec3 carry, vec3 hx, vec3 hy, vec3 hz, float lapse, float time, float light) {
    return light * light * lapse * time < dot(hx * carry.x + hy * carry.y + hz * carry.z, beside);
  }

  // The same of a body leaving a moving hole's floor (step_space_pair.ts), by that hole's own field boosted: in its
  // frame -U_0' = c E' and U_i' = p', the body's energy and covariant momentum by its own clock; in the coordinates
  // -U_0 = gamma (c E' + beta . p'). "w" is its w round a hole spinning at "spin" (u' at none), "at" from the hole,
  // "schwarzschild" r_s, "energy" E', "boost" the hole's; p' is w with its part along the radius r^2 / Delta of w's,
  // Sigma / Delta dr / dtau (kerrBeside lays w so).
  // A simplification, 13.12.2026, on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision
  // is taken as recommended).
  // - Leaves out: the other hole's lapse and shift at the body and what the two share, some r_s2 / d of the own hole's
  //   terms (1 / 21 at the default Distance 8, worked out, not measured), so the word may differ from the pair's
  //   metric's only where -U_0 is within that share of 0, where the two roots lie within it of each other.
  // - Stops holding: as Distance falls toward the holes' meeting.
  // - Nature's law would cost: the pair's field read at the floor before the loop, pairWhirl's text written out a
  //   second time in the step, and its cold compile.
  bool ownRootOther (vec3 at, vec3 w, float energy, float spin, float schwarzschild, vec4 boost, float light) {
    float placed = max(length(at), 0.000001);
    vec3 n = at / placed;
    float r = placed / schwarzschild;
    float a = 0.5 * spin;
    return light * energy + dot(boost.xyz, w + n * (dot(n, w) * (r * r / max(r * r - r + a * a, 0.000001) - 1.0))) < 0.0;
  }

  // p = h u of a body by its own clock where a pair that spins neither hole stands still: its static space, the
  // identity stretched by A = r_s / (r - r_s) along each hole's radius, r read no nearer than the hole's floor; sizes
  // as pairPull's
  vec3 pairStillMomentum (vec3 at, vec3 velocity, vec3 first, vec3 second, vec4 sizes) {
    vec3 d1 = at - first;
    vec3 d2 = at - second;
    vec3 n1 = d1 / max(length(d1), 0.000001);
    vec3 n2 = d2 / max(length(d2), 0.000001);
    float r1 = max(length(d1), sizes.z);
    float r2 = max(length(d2), sizes.w);
    return velocity + n1 * (sizes.x / (r1 - sizes.x) * dot(n1, velocity)) + n2 * (sizes.y / (r2 - sizes.y) * dot(n2, velocity));
  }

  // The field of two holes where either spins or moves, and what it asks of a body "at" whose speed beside space's own
  // is "kept". Space's own velocity is -b, b = h^-1 B: round a spinning hole the turn of space, c phi J x r / (1 + W +
  // V m^2), Kerr's omega about its axis; with a moving hole, what it carries along. By its own clock the body moves at
  // u = w - b T, and T grows without bound at a horizon: the whirl, 5 to 35 c round a spin of 0.998 and more, is in u
  // and not in w, which stays of light's order down to the horizon. So the step keeps w and takes space's own velocity
  // as a motion of its own, the piece's ride (step_space_whirl.ts). Here is w's rate where the body stands, less the
  // turn "turned" the ride gives it:
  //   dw / dtau = h^-1 (F - (dh / dtau) w) - T turned x w
  // - F is the rate of p = h w, the Lagrangian's slope grad(g U U) / 2 with U = (c T, u) held: each hole's own part M
  //   G' and their share -c^2 T^2 grad(L_I) / 2 (a moving pair's field changing under the body asks no more of it: that
  //   rate is the energy's). dh / dtau is the space's rate as the body meets it, each hole carrying its field
  //   (pairHoleWhirl gives both).
  // - It is pairPull's geodesic written for w, -h^-1 Q + T (u . grad) b + T^2 db/dt less the turn, with no term in dT /
  //   dtau, the one that grows as 1 / N^4.
  // - "rounds" (2; 0 where only the field is asked, a piece's middle): as in pairClosed the pull is taken at the speed
  //   the closing kick leaves, from "kept" carried by "closing" (kickOver) with the flight "flow" and the rest of the
  //   push "rest".
  // - "own": "kept" comes as u, and is made w.
  // - "fresh": u is a newborn's, made where the pair stood still through its past (settleStepNumbers), and a moving
  //   pair's lapse and shift give it no root where -g_00 is below 0 and B . u above it. It keeps its momentum as the
  //   pair sets off, w = h^-1 p, the one root the moving space gives it: p = h u where neither hole spins
  //   (pairStillMomentum), p = h u + B T of the still pair's field where one does.
  // - "other": u's clock is on the coordinates' other root (pairRoot), the one the frame before ended it on or it left
  //   a moving hole's floor on.
  // - Out: "carry" b, "lapse" N^2, "turn" the turn of space (each hole's own, summed), "hx", "hy", "hz" the space's
  //   rows.
  // - "two" is 2, a count the compiler is not told, so Kerr's terms are written out once (docs/step_cost.md, "The
  //   step's cold compile").
  vec3 pairWhirled (vec3 at, inout vec3 kept, bool own, bool fresh, bool other, vec3 closing, vec3 flow, vec3 rest, vec3 turned, vec3 first, vec3 second, vec3 firstSpeed,
    vec3 secondSpeed, vec3 firstFall, vec3 secondFall, vec3 firstSpin, vec3 secondSpin, vec4 sizes, float light, int two, int rounds, out vec3 carry,
    out float lapse, out vec3 turn, out vec3 hx, out vec3 hy, out vec3 hz) {
    float lightSq = light * light;
    // A fresh body round a moving pair where a hole spins keeps the momentum of the still pair's space, which has a
    // shift of its own: that field is laid first (the holes' speeds and falls 0), p = h u + B T taken in it, T by its
    // root, and the moving pair's after it. The fields laid, 1 or 2, are a count the compiler is not told, so each
    // hole's field is written out once, as for "two"
    bool spinless = dot(firstSpin, firstSpin) + dot(secondSpin, secondSpin) == 0.0;
    bool still = own && fresh && !spinless && dot(firstSpeed, firstSpeed) + dot(secondSpeed, secondSpeed) + dot(firstFall, firstFall) + dot(secondFall, secondFall) > 0.0;
    float stillLapse;
    vec3 stillShift;
    vec3 stillStretched;
    float lapseSq;
    vec3 shift;
    vec2 held;
    vec3 heldGrad1;
    vec3 heldGrad2;
    vec3 gradient;
    float shared;
    for (int laid = still ? 0 : 1; laid < 2; laid++) {
      bool moving = laid == 1;
      vec3 firstMoves = moving ? firstSpeed : vec3(0.0);
      vec3 secondMoves = moving ? secondSpeed : vec3(0.0);
      vec3 firstFalls = moving ? firstFall : vec3(0.0);
      vec3 secondFalls = moving ? secondFall : vec3(0.0);
      // Each hole's own part, boosted: the lapse squared ((F - pairExcess) of each, multiplied), the shift and the
      // space; and its turn of space
      lapseSq = 1.0;
      shift = vec3(0.0);
      turn = vec3(0.0);
      hx = vec3(1.0, 0.0, 0.0);
      hy = vec3(0.0, 1.0, 0.0);
      hz = vec3(0.0, 0.0, 1.0);
      for (int k = 0; k < two; k++) {
        bool one = k == 0;
        vec4 boost; vec4 rate; vec2 kappas; vec3 drift; vec3 n; float r; vec3 kerr; vec3 m; vec3 lapsed; vec4 parts; vec4 byR; vec4 byJ;
        pairHole(at - (one ? first : second), one ? firstMoves : secondMoves, one ? firstFalls : secondFalls, one ? sizes.x : sizes.y, one ? sizes.z : sizes.w,
          one ? firstSpin : secondSpin, light, boost, rate, kappas, drift, n, r, kerr, m, lapsed, parts, byR, byJ);
        float excess = pairExcess(boost, n, m, lapsed.x, parts);
        lapseSq *= lapsed.x - excess;
        pairOwnField(boost, kappas.x, n, m, lapsed.x, parts, light, shift, hx, hy, hz);
        turn += kerr * (light * parts.w / (1.0 + parts.y + parts.z * dot(m, m)));
        vec3 heldGrad;
        float heldRate;
        float part = pairHeldOf(boost, rate, kappas, drift, n, r, kerr, m, lapsed, parts, byR, byJ, excess, light, heldGrad, heldRate);
        if (one) {
          held.x = part; heldGrad1 = heldGrad;
        } else {
          held.y = part; heldGrad2 = heldGrad;
        }
      }
      // What the two share, and its gradient (its rate asks nothing here)
      float sharedRate;
      shared = pairShared(at, first, second, firstMoves, secondMoves, firstFalls, secondFalls, vec3(0.0), vec3(0.0), sizes, light, held,
        heldGrad1, heldGrad2, vec2(0.0), gradient, sharedRate);
      lapseSq += shared;
      if (!moving) {
        stillLapse = lapseSq;
        stillShift = shift;
        stillStretched = hx * kept.x + hy * kept.y + hz * kept.z;
      }
    }
    carry = pairSolve(shift, hx, hy, hz);
    lapse = lapseSq + dot(carry, shift) / lightSq;
    if (own && fresh && (spinless || still)) kept = pairSolve(spinless ? pairStillMomentum(at, kept, first, second, sizes) :
      stillStretched + stillShift * pairTime(stillLapse, stillShift, kept, dot(kept, stillStretched), light), hx, hy, hz);
    else if (own) kept += carry * pairRoot(lapseSq, shift, kept, dot(kept, hx * kept.x + hy * kept.y + hz * kept.z), light, other);
    vec3 pull = vec3(0.0);
    for (int pass = 0; pass < rounds; pass++) {
      vec3 beside = pass == 0 ? kept : kept * closing.x + flow * closing.y + (rest + pull) * closing.z;
      float time = pairOwnTime(beside, hx, hy, hz, lapse, light);
      vec4 U = vec4(light * time, beside - carry * time);
      vec3 push = -0.5 * U.x * U.x * gradient;
      // Each hole's own eta(U, U) + H(U, U) as pairBoosted takes it, the other's part laid on once both are known
      float norm = -lightSq + (held.x * held.y + shared) * U.x * U.x;
      vec3 firstLeans;
      float firstOn;
      for (int k = 0; k < two; k++) {
        bool one = k == 0;
        vec4 boost; vec4 rate; vec2 kappas; vec3 drift; vec3 n; float r; vec3 kerr; vec3 m; vec3 lapsed; vec4 parts; vec4 byR; vec4 byJ;
        pairHole(at - (one ? first : second), one ? firstSpeed : secondSpeed, one ? firstFall : secondFall, one ? sizes.x : sizes.y, one ? sizes.z : sizes.w,
          one ? firstSpin : secondSpin, light, boost, rate, kappas, drift, n, r, kerr, m, lapsed, parts, byR, byJ);
        vec3 leans;
        float heldOn;
        push += pairHoleWhirl(U, beside, vec4(light, -carry) * time, boost, rate, kappas, drift, n, r, kerr, m, lapsed, parts, byR, byJ, norm, leans, heldOn);
        if (one) {
          firstLeans = leans; firstOn = heldOn;
        } else {
          push -= firstLeans * heldOn + leans * firstOn;
        }
      }
      pull = pairSolve(push, hx, hy, hz) - time * cross(turned, beside);
    }
    return pull;
  }
`
