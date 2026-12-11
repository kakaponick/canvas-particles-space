// The whirl between two holes where either spins (E33): what the step's loop keeps of a body's speed where both
// pull, and its rate there (pairWhirled, which says the law), a part of the step's text that step_pair.ts joins after
// the field's own (step_pair_kerr.ts, whose pairKerr, pairCarried, pairTurning and pairSolve it is made of, with
// pairOwn, pairMoving and pairTime of step_pair.ts). The loop's whirled pieces are step_space_whirl.ts's.
// pair_metric.ts writes it again for the laws (pairWhirled there), scripts/mirrors/rows.mjs holds the two together,
// and scripts/laws/pair.mjs holds its rate to the geodesic pairMotion follows.

export const PAIR_WHIRL_GLSL = `  // What hole "n" (pairKerr's) moving at "v" gives the momentum of a body moving at "u" ("speedSq" its square) by
  // its own clock, "time" its dt / dtau, beside the lapse's part: the gradient, u held, of T B . u for its motion's
  // shift and its turn of space, and of u K u / 2 for its space
  vec3 pairPushed (vec3 n, float r, float size, vec3 kerr, vec3 m, vec4 parts, vec4 byR, vec4 byJ, vec3 v, vec3 u, float speedSq, float time,
    float light) {
    float along = dot(n, u);
    float round = dot(m, u);
    float q = dot(n, v);
    vec4 weights = vec4(along * along, speedSq, round * round, 0.0);
    vec3 crossed = cross(u, kerr);
    vec3 slope = n * dot(byR, weights) + kerr * dot(byJ, weights) + 2.0 * parts.x * along * (u - along * n) / r + 2.0 * parts.z * round * crossed;
    return time * (size / (r * r) * (n * (dot(v, u) + 3.0 * q * along) - v * along - q * u) - light * ((n * byR.w + kerr * byJ.w) * round + parts.w * crossed)) +
      0.5 * slope;
  }

  // dt / dtau of a body whose speed beside space's own is "beside", w = u + b T = h^-1 p, where the space's rows
  // are "hx", "hy" and "hz" and N^2 = L + b . B / c^2 is "lapse": sqrt(c^2 + w h w) / (c N). N^2 is above 0 down to
  // the horizon, so it holds inside a spin's ergosphere as it stands; held at N^2 1e-6
  float pairOwnTime (vec3 beside, vec3 hx, vec3 hy, vec3 hz, float lapse, float light) {
    return sqrt(light * light + dot(beside, hx * beside.x + hy * beside.y + hz * beside.z)) / (light * sqrt(max(lapse, 0.000001)));
  }

  // The field of two holes where either spins, and what it asks of a body "at" it whose speed beside space's own
  // is "kept" (E33). Space's own velocity is -b, b = h^-1 B: round a spinning hole the turn of space, c phi J x r /
  // (1 + W + V m^2), Kerr's omega about its axis, and with a moving hole what it carries along. A body's speed by
  // its own clock is u = w - b T, and near a horizon T grows without bound: the whirl, 5 to 35 c round a spin of
  // 0.998 and more, is in u and not in w, which stays a speed of the order of light's down to the horizon. So the
  // step keeps w and takes space's own velocity as a motion of its own, the piece's ride (step_space_whirl.ts);
  // here is the rate of w where the body stands, less the turn "turned" that ride gives it:
  //   dw / dtau = h^-1 (F - (dh / dtau) w) - T turned x w
  // F the rate of the momentum p = h w, the Lagrangian's slope where the body stands with u and T held,
  // -c^2 T^2 grad(L) / 2 + T grad(B . u) + grad(u h u) / 2 (a moving pair's field changing under the body asks no
  // more of it: that rate is the energy's), and dh / dtau the space's rate as the body meets it, each hole's
  // ((u - T v) . grad) K, the hole carrying its space. It is the geodesic pairPull follows, written for w: -h^-1 Q +
  // T (u . grad) b + T^2 db/dt less the turn, with no term in dT / dtau, which is the one that grows as 1 / N^4.
  // The pull asks the speed the closing kick leaves, as pairClosed's does: "rounds" of it, 2, from "kept" carried
  // by "closing" (kickOver) with the flight "flow" and the rest of the push "rest"; 0 where only the field is
  // asked (a piece's middle). "own" says that "kept" comes as u, which is then made w. Into "carry" b, "lapse"
  // N^2, "turn" the turn of space (each hole's own, summed) and "hx", "hy", "hz" the space's rows. Each hole's
  // part is worked out in a loop to "two", 2, a count the compiler is not told, so Kerr's terms are written out
  // once and not for each hole (docs/frame_cost.md, "The step's cold compile")
  vec3 pairWhirled (vec3 at, inout vec3 kept, bool own, vec3 closing, vec3 flow, vec3 rest, vec3 turned, vec3 first, vec3 second, vec3 firstSpeed,
    vec3 secondSpeed, vec3 firstFall, vec3 secondFall, vec3 firstSpin, vec3 secondSpin, vec4 sizes, float light, int two, int rounds, out vec3 carry,
    out float lapse, out vec3 turn, out vec3 hx, out vec3 hy, out vec3 hz) {
    float lightSq = light * light;
    vec3 n1; float r1; vec3 kerr1; vec3 m1; vec3 lapse1; vec4 parts1; vec4 byR1; vec4 byJ1;
    vec3 n2; float r2; vec3 kerr2; vec3 m2; vec3 lapse2; vec4 parts2; vec4 byR2; vec4 byJ2;
    for (int k = 0; k < two; k++) {
      vec3 n; float r; vec3 kerr; vec3 m; vec3 lapsed; vec4 parts; vec4 byR; vec4 byJ;
      pairKerr(at - (k == 0 ? first : second), k == 0 ? sizes.x : sizes.y, k == 0 ? sizes.z : sizes.w, k == 0 ? firstSpin : secondSpin, n, r, kerr, m,
        lapsed, parts, byR, byJ);
      if (k == 0) { n1 = n; r1 = r; kerr1 = kerr; m1 = m; lapse1 = lapsed; parts1 = parts; byR1 = byR; byJ1 = byJ; }
      else { n2 = n; r2 = r; kerr2 = kerr; m2 = m; lapse2 = lapsed; parts2 = parts; byR2 = byR; byJ2 = byJ; }
    }
    vec3 apart = first - second;
    float gap = max(length(apart), 0.000001);
    float shared = sizes.x * sizes.y / (2.0 * gap);
    float across = 0.5 * sizes.x * sizes.y;
    float cosine = dot(n1, n2);
    float inverseSq = 1.0 / (r1 * r1) + 1.0 / (r2 * r2);
    vec3 line = -apart / gap;
    // The still lapse squared, the product of the holes' own with the interaction and the gauge's term; through
    // each hole its gradient, its turn of space and motion, and its space
    float lapseSq = lapse1.x * lapse2.x + shared * (1.0 / r1 + 1.0 / r2) - across * (cosine * inverseSq + dot(line, n1) / (r1 * r1) - dot(line, n2) / (r2 * r2));
    vec3 gradient = vec3(0.0);
    vec3 shift = vec3(0.0);
    turn = vec3(0.0);
    hx = vec3(1.0, 0.0, 0.0);
    hy = vec3(0.0, 1.0, 0.0);
    hz = vec3(0.0, 0.0, 1.0);
    for (int k = 0; k < two; k++) {
      bool one = k == 0;
      vec3 n = one ? n1 : n2;
      vec3 kerr = one ? kerr1 : kerr2;
      vec3 m = one ? m1 : m2;
      vec3 slopes = one ? lapse1 : lapse2;
      vec4 parts = one ? parts1 : parts2;
      vec3 v = one ? firstSpeed : secondSpeed;
      vec3 through = pairOwn(n, one ? n2 : n1, one ? r1 : r2, 0.0, 0.0, shared, across, cosine, inverseSq, line, one ? -1.0 : 1.0) +
        (one ? lapse2.x : lapse1.x) * (n * slopes.y + kerr * slopes.z);
      vec3 w = one ? firstFall : secondFall;
      vec3 grown; float turnRate; vec3 turning; vec3 turningRate;
      lapseSq += pairTurning(m, kerr, parts.w, n * (one ? byR1.w : byR2.w) + kerr * (one ? byJ1.w : byJ2.w), v, w, light, grown, turnRate, turning, turningRate);
      vec3 more; float moreRate; vec3 moving; vec3 movingRate;
      lapseSq += pairMoving(n, one ? r1 : r2, one ? sizes.x : sizes.y, v, w, vec3(0.0), through + grown, lightSq, more, moreRate, moving, movingRate);
      gradient += through + grown + more;
      shift += turning + moving;
      turn += kerr * (light * parts.w / (1.0 + parts.y + parts.z * dot(m, m)));
      hx += vec3(parts.y, 0.0, 0.0) + n * (parts.x * n.x) + m * (parts.z * m.x);
      hy += vec3(0.0, parts.y, 0.0) + n * (parts.x * n.y) + m * (parts.z * m.y);
      hz += vec3(0.0, 0.0, parts.y) + n * (parts.x * n.z) + m * (parts.z * m.z);
    }
    carry = pairSolve(shift, hx, hy, hz);
    lapse = lapseSq + dot(carry, shift) / lightSq;
    if (own) kept += carry * pairTime(lapseSq, shift, kept, dot(kept, hx * kept.x + hy * kept.y + hz * kept.z), light);
    vec3 pull = vec3(0.0);
    for (int pass = 0; pass < rounds; pass++) {
      vec3 beside = pass == 0 ? kept : kept * closing.x + flow * closing.y + (rest + pull) * closing.z;
      float time = pairOwnTime(beside, hx, hy, hz, lapse, light);
      vec3 u = beside - carry * time;
      float speedSq = dot(u, u);
      vec3 push = -0.5 * lightSq * time * time * gradient;
      for (int k = 0; k < two; k++) {
        bool one = k == 0;
        vec3 v = one ? firstSpeed : secondSpeed;
        push += pairPushed(one ? n1 : n2, one ? r1 : r2, one ? sizes.x : sizes.y, one ? kerr1 : kerr2, one ? m1 : m2, one ? parts1 : parts2,
          one ? byR1 : byR2, one ? byJ1 : byJ2, v, u, speedSq, time, light) -
          pairCarried(one ? n1 : n2, one ? r1 : r2, one ? kerr1 : kerr2, one ? m1 : m2, one ? parts1 : parts2, one ? byR1 : byR2, one ? byJ1 : byJ2,
            u - time * v, beside);
      }
      pull = pairSolve(push, hx, hy, hz) - time * cross(turned, beside);
    }
    return pull;
  }
`
