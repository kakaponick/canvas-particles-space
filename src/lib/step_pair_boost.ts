// A hole of the pair that moves carries its own field (E36): near it the metric is the hole's own, Kerr's or
// Schwarzschild's in its own frame (pairKerr of step_pair_kerr.ts), Lorentz-boosted to its velocity, a part of the
// step's text that step_pair.ts joins between the field's own and pairPull. pairBoosted moves a body by it where a
// hole moves or spins (pairPull and pairPace take it where a hole moves, pairSpun and pairSpunPace are it), and
// pairWhirled of step_pair_whirl.ts writes the same for the speed beside space's own. Light for the blast's echo
// moves by it in light's limit (blast_echo_moving.ts). pair_metric.ts writes it again (its header says the law,
// "A hole that moves carries its own field"), scripts/mirrors/rows.mjs holds the two together, and
// scripts/laws/pair.mjs that a body can move with a moving hole wherever it can round the boosted hole.

export const PAIR_BOOST_GLSL = `  // Within a pair's static frame in a growing space (E38) the growth's term of the lapse squared, -(H R / c)^2, R the
  // distance from that frame's centre, to the order the pair's own metric is taken: x (H / c)^2 in the scene's units,
  // y and z the shares the main hole's and the second's places take in that centre (their masses' shares about the
  // pair's centre, or 1 for the hole whose own turnaround radius holds the body); 0 elsewhere. stepSpace sets it as a
  // body's frame opens (step_space_carry.ts), and the pair's lapse takes it (pairShared, pairPull, pairPace), so every
  // other loop and program, which never sets it, keeps the metric with no growth.
  // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
  // taken as recommended), 14.12.2026, E38 of docs/physics_plan.md: the growth's term stands in the lapse alone. What it
  // leaves out: its term in the space, Kottler's g_rr = 1 / (1 - r_s / r - (H r / c)^2) beside each hole's
  // Schwarzschild stretch, the radial length longer by some (H r / c)^2 / (1 - r_s / r) of itself. Where it stops
  // holding: it grows with the growth and toward a grown horizon, worked out, not measured, some 4% of the radial
  // length (9% of g_rr) 1.1 r_s from the main hole of the default pair at Expansion 3, and nothing at Expansion 0. What nature's
  // law would cost: a third stretch about the frame's centre in the space's rows (spaceSolve's two become a 3 by 3
  // solve, pairWhirled's rows a term more), some dozens of operations a piece within the frame
  vec3 pairGrown = vec3(0.0);

  // The gradient of the still lapse squared through hole "n", r from it and "size" across: its own lapse times
  // the other's ("other" its f), Einstein, Infeld and Hoffmann's "shared" term and the gauge's "across" term,
  // with the radii's cosine k and the sum of their inverse squares, less its part along the line "line" from the
  // main hole to the second ("sign" -1 for the main hole, 1 for the second)
  vec3 pairOwn (vec3 n, vec3 otherN, float r, float size, float other, float shared, float across, float k, float inverseSq, vec3 line, float sign) {
    return n * ((other * size - shared) / (r * r) + across * 2.0 * k / (r * r * r)) - (otherN - k * n) * (across * inverseSq / r) +
      (line - 3.0 * dot(line, n) * n) * (sign * across / (r * r * r));
  }

  // dt / dtau of a body moving at "velocity" by its own clock, or dt / dl of light by its affine parameter, where
  // L = -g_00 is "lapseSq" and the shift "shift": g u u = -"rest", L c^2 T^2 - 2 T (B . v) - "free" = 0, "free" the
  // body's c^2 (0 for light) and v h v. Its root is free / (sqrt(D) - B . v), which holds inside a spin's ergosphere
  // too, where L is below 0 and only what the turn of space carries round moves (B . v below 0); where B . v is
  // above 0 it is written (B . v + sqrt(D)) / (L c^2), so neither form takes a number from one nearly as big. Held
  // at L 1e-6 where B . v is above 0 and L is not, and at 1e6 where the root is none, a body at rest in the
  // ergosphere, which no body is
  float pairRoot (float lapseSq, vec3 shift, vec3 velocity, float free, float lightSq) {
    float along = dot(shift, velocity);
    if (along > 0.0) {
      float lapse = max(lapseSq, 0.000001);
      return (along + sqrt(along * along + lapse * lightSq * free)) / (lapse * lightSq);
    }
    return free / max(sqrt(max(along * along + lapseSq * lightSq * free, 0.0)) - along, 0.000001 * lightSq);
  }

  // A hole of the pair moving at "v" with acceleration "w", where the body stands "from" it in the coordinates:
  // its boost, beta = v / c and gamma, into "boost", their rates per c t (beta' = w / c^2) into "rate", kappa =
  // gamma^2 / (gamma + 1) and its rate into "kappas", M' from into "drift" (M = 1 + kappa beta beta takes a place
  // to the hole's frame, x' = M from), and its still field where the body stands in its own frame (pairKerr's,
  // its floor read there)
  void pairHole (vec3 from, vec3 v, vec3 w, float size, float least, vec3 spin, float light, out vec4 boost, out vec4 rate, out vec2 kappas,
    out vec3 drift, out vec3 n, out float r, out vec3 kerr, out vec3 m, out vec3 lapse, out vec4 parts, out vec4 byR, out vec4 byJ) {
    vec3 beta = v / light;
    vec3 betaRate = w / (light * light);
    float bd = dot(beta, betaRate);
    float gamma = inversesqrt(1.0 - min(dot(beta, beta), 0.999999));
    float kappa = gamma * gamma / (gamma + 1.0);
    float gammaRate = gamma * gamma * gamma * bd;
    boost = vec4(beta, gamma);
    rate = vec4(betaRate, gammaRate);
    kappas = vec2(kappa, gamma * gamma * gamma * gamma * (gamma + 2.0) / ((gamma + 1.0) * (gamma + 1.0)) * bd);
    float along = dot(beta, from);
    drift = kappas.y * along * beta + kappa * (along * betaRate + dot(betaRate, from) * beta);
    pairKerr(from + kappa * along * beta, size, least, spin, n, r, kerr, m, lapse, parts, byR, byJ);
  }

  // Lambda y, the boost "boost" (kappa "kappa") on the 4-vector y = (y^0, its three), and Lambda's rate on it
  vec4 pairBoostOn (vec4 y, vec4 boost, float kappa) {
    float along = dot(boost.xyz, y.yzw);
    return vec4(boost.w * (y.x - along), y.yzw + boost.xyz * (kappa * along - boost.w * y.x));
  }

  vec4 pairBoostRate (vec4 y, vec4 boost, vec4 rate, vec2 kappas) {
    vec3 grown = boost.w * rate.xyz + rate.w * boost.xyz;
    float along = dot(boost.xyz, y.yzw);
    return vec4(rate.w * y.x - dot(grown, y.yzw), kappas.y * along * boost.xyz + kappas.x * (along * rate.xyz + dot(rate.xyz, y.yzw) * boost.xyz) - grown * y.x);
  }

  // H' y of a hole's still field (pairKerr's): H'_00 = 1 - F, H'_0i = -phi m, H'_ij = P n n + W + V m m
  vec4 pairStillOn (vec4 y, vec3 n, vec3 m, float lapse, vec4 parts) {
    float my = dot(m, y.yzw);
    return vec4((1.0 - lapse) * y.x - parts.w * my, (parts.x * dot(n, y.yzw)) * n + parts.y * y.yzw + (parts.z * my - parts.w * y.x) * m);
  }

  // What a hole's own part takes of -g_00 past its still 1 - F, (Lambda H' Lambda)_00 - (1 - F) =
  // gamma^2 (beta^2 (1 - F) + 2 phi (m . beta) + beta K' beta), K' = P n n + W + V m m: the lapse squared is
  // F1 F2 less both, as near a horizon, where 1 - F is nearly 1, a float keeps it
  float pairExcess (vec4 boost, vec3 n, vec3 m, float lapse, vec4 parts) {
    float bb = dot(boost.xyz, boost.xyz);
    float bn = dot(n, boost.xyz);
    float bm = dot(m, boost.xyz);
    return boost.w * boost.w * (bb * (1.0 - lapse) + 2.0 * parts.w * bm + parts.x * bn * bn + parts.y * bb + parts.z * bm * bm);
  }

  // A hole's own part of the shift B (c (Lambda H' Lambda)_0i) and of the space h ((Lambda H' Lambda)_ij), added
  // into "shift" and the rows "hx", "hy", "hz". H' = (1 - F) e0 e0 - phi (e0 m + m e0) + P n n + W (1 - e0 e0) +
  // V m m on the boost's own vectors, Lambda (1 - e0 e0) Lambda = eta + l0 l0: with l0 = Lambda e0 = (gamma,
  // -gamma beta), ln = Lambda (0, n) and lm = Lambda (0, m) it is (1 - F + W) l0 l0 - phi (l0 lm + lm l0) +
  // P ln ln + W eta + V lm lm, outer products of three vectors in place of a boost on each row
  void pairOwnField (vec4 boost, float kappa, vec3 n, vec3 m, float lapse, vec4 parts, float light, inout vec3 shift, inout vec3 hx,
    inout vec3 hy, inout vec3 hz) {
    float bn = dot(boost.xyz, n);
    float bm = dot(boost.xyz, m);
    vec3 l0 = -boost.w * boost.xyz;
    vec3 ln = n + kappa * bn * boost.xyz;
    vec3 lm = m + kappa * bm * boost.xyz;
    float tn = -boost.w * bn;
    float tm = -boost.w * bm;
    float a = 1.0 - lapse + parts.y;
    shift += light * (a * boost.w * l0 - parts.w * (boost.w * lm + tm * l0) + parts.x * tn * ln + parts.z * tm * lm);
    vec3 c0 = a * l0 - parts.w * lm;
    vec3 cm = parts.z * lm - parts.w * l0;
    vec3 cn = parts.x * ln;
    hx += c0 * l0.x + cm * lm.x + cn * ln.x + vec3(parts.y, 0.0, 0.0);
    hy += c0 * l0.y + cm * lm.y + cn * ln.y + vec3(0.0, parts.y, 0.0);
    hz += c0 * l0.z + cm * lm.z + cn * ln.z + vec3(0.0, 0.0, parts.y);
  }

  // Lambda H' Lambda y, a hole's own part of the metric on y
  vec4 pairOwnOn (vec4 y, vec4 boost, float kappa, vec3 n, vec3 m, float lapse, vec4 parts) {
    return pairBoostOn(pairStillOn(pairBoostOn(y, boost, kappa), n, m, lapse, parts), boost, kappa);
  }

  // G' = grad'(H' U U / 2) of a hole's still field in its own frame, U held
  vec3 pairStillSlope (vec4 U, vec3 n, float r, vec3 kerr, vec3 m, vec3 lapse, vec4 parts, vec4 byR, vec4 byJ) {
    vec3 u = U.yzw;
    float along = dot(n, u);
    float round = dot(m, u);
    vec3 crossed = cross(u, kerr);
    vec4 weights = vec4(along * along, dot(u, u), round * round, 0.0);
    vec3 space = n * dot(byR, weights) + kerr * dot(byJ, weights) + 2.0 * parts.x * along * (u - along * n) / r + 2.0 * parts.z * round * crossed;
    return -0.5 * U.x * U.x * (n * lapse.y + kerr * lapse.z) - U.x * ((n * byR.w + kerr * byJ.w) * round + parts.w * crossed) + 0.5 * space;
  }

  // D'(d, y) - (0, G'(U')) of a hole's still field in its own frame: D' = (d . grad') H' y, the field's rate on y
  // as the body meets it, d = u' + "carried", and G' = grad'(H' U' U' / 2) with U' = "own" = (y'^0, u') held, into
  // "slope"; "gone" is U' - y in space, and "norm" the body's own eta(U', U') + H'(U', U') on this hole alone, which
  // the pair's norm gives without this hole's terms (pairBoosted, pairWhirled), less what "leaning" says. Near a
  // horizon the part along n holds P' (n . u')^2 / 2 + F' (y'^0)^2 / 2, thousands each where the sum is tens, and
  // the float y'^0 is off by its last digit: with G = Delta / Sigma = 1 / (1 + P + W) it is written P' G X / 2 +
  // (y'^0)^2 ((F - G)' - W' G^2) / 2 on paper, X = (1 + P + W)(n . u')^2 - G (y'^0)^2 = norm - (1 + W)|n x u'|^2 -
  // V (m . u')^2 + 2 phi y'^0 (m . u') - (q / Sigma)(y'^0)^2, F - G = -q / Sigma and q = a^2 - j^2 / r^2 = |m|^2 /
  // r^2, which is 0 without a spin, so a float holds what is left and not the two it was the difference of.
  // "leaning" is P' G / 2, the rate of the part along n by "norm"
  vec4 pairStillMoved (vec3 carried, vec4 own, vec4 y, vec3 gone, vec3 n, float r, vec3 kerr, vec3 m, vec3 lapse, vec4 parts, vec4 byR, vec4 byJ,
    float norm, out vec3 slope, out float leaning) {
    vec3 u = own.yzw;
    vec3 ys = y.yzw;
    vec3 d = u + carried;
    float along = dot(n, u);
    float round = dot(m, u);
    float alongY = dot(n, ys);
    float gap = dot(n, gone);
    float nc = dot(n, carried);
    float kd = dot(kerr, d);
    vec4 rate = byR * (along + nc) + byJ * kd;
    vec4 weights = vec4(along * along, dot(u, u), round * round, 0.0);
    float spaced = parts.x * along / r;
    float turning = parts.z * round - own.x * parts.w;
    float slopeN = -0.5 * own.x * own.x * lapse.y - own.x * byR.w * round + 0.5 * dot(byR, weights) - spaced * along;
    float slopeK = -0.5 * own.x * own.x * lapse.z - own.x * byJ.w * round + 0.5 * dot(byJ, weights);
    slope = n * slopeN + kerr * slopeK + u * spaced + cross(u, kerr) * turning;
    vec3 across = cross(n, u);
    float acrossSq = dot(across, across);
    float rr = r * r;
    float jj = rr * dot(n, kerr) * dot(n, kerr);
    float sigma = rr + jj / rr;
    float tilt = dot(m, m) / (rr * sigma);
    float radial = 1.0 / (1.0 + parts.x + parts.y);
    leaning = 0.5 * byR.x * radial;
    float apart = norm - (1.0 + parts.y) * acrossSq - parts.z * weights.z + 2.0 * parts.w * own.x * round - tilt * own.x * own.x;
    float bent = tilt * (2.0 * r - 2.0 * jj / (rr * r)) / sigma - 2.0 * jj / (rr * r * sigma) - byR.y * radial * radial;
    float coefN = leaning * apart + 0.5 * own.x * own.x * bent - byR.x * (along * gap - nc * alongY) + byJ.x * kd * alongY + own.x * byR.w * round -
      0.5 * byR.y * weights.y - 0.5 * byR.z * weights.z + parts.x * (acrossSq - dot(u, gone) + dot(carried, ys) + 2.0 * (along * gap - nc * alongY)) / r;
    vec3 turned = cross(kerr, d);
    float roundY = dot(m, ys);
    return vec4(-((along + nc) * lapse.y + kd * lapse.z) * y.x - rate.w * roundY - parts.w * dot(turned, ys),
      n * coefN - kerr * slopeK + d * (parts.x * alongY / r) - u * spaced + ys * rate.y + m * (rate.z * roundY + parts.z * dot(turned, ys) - y.x * rate.w) +
      turned * (parts.z * roundY - y.x * parts.w) + cross(kerr, u) * turning);
  }

  // What a hole's own part asks of a body moving at U = (c T, u): Q_l = Gamma_l(alpha beta) U U, Lambda Q' of its
  // still field's in its own frame with the rate of its boost (x^0 = c t, Q_0 in .x); "norm" as pairStillMoved
  // takes it, Q's rate by it into "leans" and this hole's H(U, U) into "heldOn"
  vec4 pairHoleSymbols (vec4 U, vec4 boost, vec4 rate, vec2 kappas, vec3 drift, vec3 n, float r, vec3 kerr, vec3 m, vec3 lapse, vec4 parts, vec4 byR,
    vec4 byJ, float norm, out vec4 leans, out float heldOn) {
    vec4 own = pairBoostOn(U, boost, kappas.x);
    vec4 held = pairStillOn(own, n, m, lapse.x, parts);
    heldOn = dot(own, held);
    vec4 turning = pairBoostRate(U, boost, rate, kappas);
    vec3 slope;
    float leaning;
    vec4 z = pairStillMoved(U.x * drift, own, own, vec3(0.0), n, r, kerr, m, lapse, parts, byR, byJ, norm, slope, leaning) +
      pairStillOn(U.x * turning, n, m, lapse.x, parts);
    leans = leaning * pairBoostOn(vec4(0.0, n), boost, kappas.x);
    vec4 q = pairBoostOn(z, boost, kappas.x) + U.x * pairBoostRate(held, boost, rate, kappas);
    q.x -= dot(drift, slope) + dot(turning, held);
    return q;
  }

  // A hole's own part of the rate of p = h w as a body moving at U meets the field, w its speed beside space's own:
  // the Lagrangian's slope grad(g U U / 2) with U held, M G', less the space's rate on w, (U . grad)(Lambda H'
  // Lambda) on (0, w); "gone" is U - (0, w), (c T, -b T). "norm" as pairStillMoved takes it, the rate by it into
  // "leans" and this hole's H(U, U) into "heldOn"
  vec3 pairHoleWhirl (vec4 U, vec3 w, vec4 gone, vec4 boost, vec4 rate, vec2 kappas, vec3 drift, vec3 n, float r, vec3 kerr, vec3 m, vec3 lapse,
    vec4 parts, vec4 byR, vec4 byJ, float norm, out vec3 leans, out float heldOn) {
    vec4 own = pairBoostOn(U, boost, kappas.x);
    vec4 y = pairBoostOn(vec4(0.0, w), boost, kappas.x);
    heldOn = dot(own, pairStillOn(own, n, m, lapse.x, parts));
    vec3 slope;
    float leaning;
    vec4 z = pairStillMoved(U.x * drift, own, y, pairBoostOn(gone, boost, kappas.x).yzw, n, r, kerr, m, lapse, parts, byR, byJ, norm, slope, leaning) +
      pairStillOn(U.x * pairBoostRate(vec4(0.0, w), boost, rate, kappas), n, m, lapse.x, parts);
    leans = -leaning * (n + kappas.x * dot(boost.xyz, n) * boost.xyz);
    vec3 s = -z.yzw;
    return s + kappas.x * dot(boost.xyz, s) * boost.xyz + boost.w * boost.xyz * z.x -
      U.x * pairBoostRate(pairStillOn(y, n, m, lapse.x, parts), boost, rate, kappas).yzw;
  }

  // What the two holes share in the coordinates' frame, L_I, with its gradient and its rate per c t: the product
  // of their own parts of -g_00, "held" (each A = (Lambda H' Lambda)_00, pairHeldOf) with their gradients
  // "heldGrad1" and "heldGrad2" and rates "heldRates" in the coordinates; Einstein, Infeld and Hoffmann's interaction; the gauge's
  // term; and each moving hole's -(r_s / 2)(n . w) / c^2, the lab's distances no nearer than their floors. What it
  // returns is L_I less the product, which the lapse squared takes as (F1 - excess1)(F2 - excess2)
  float pairShared (vec3 at, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall, vec3 firstJerk,
    vec3 secondJerk, vec4 sizes, float light, vec2 held, vec3 heldGrad1, vec3 heldGrad2, vec2 heldRates, out vec3 gradient, out float rate) {
    float lightSq = light * light;
    vec3 d1 = at - first;
    vec3 d2 = at - second;
    vec3 n1 = d1 / max(length(d1), 0.000001);
    vec3 n2 = d2 / max(length(d2), 0.000001);
    float r1 = max(length(d1), sizes.z);
    float r2 = max(length(d2), sizes.w);
    vec3 apart = first - second;
    float gap = max(length(apart), 0.000001);
    float shared = sizes.x * sizes.y / (2.0 * gap);
    float across = 0.5 * sizes.x * sizes.y;
    float k = dot(n1, n2);
    float inverseSq = 1.0 / (r1 * r1) + 1.0 / (r2 * r2);
    vec3 line = -apart / gap;
    vec3 lineRate = (secondSpeed - firstSpeed - line * dot(line, secondSpeed - firstSpeed)) / gap;
    vec3 through1 = pairOwn(n1, n2, r1, 0.0, 0.0, shared, across, k, inverseSq, line, -1.0) - 0.5 * sizes.x / (lightSq * r1) * (firstFall - n1 * dot(n1, firstFall));
    vec3 through2 = pairOwn(n2, n1, r2, 0.0, 0.0, shared, across, k, inverseSq, line, 1.0) - 0.5 * sizes.y / (lightSq * r2) * (secondFall - n2 * dot(n2, secondFall));
    // and the growth's term about the static frame's centre, which moves with the holes (pairGrown)
    vec3 grown = at - pairGrown.y * first - pairGrown.z * second;
    gradient = held.y * heldGrad1 + held.x * heldGrad2 + through1 + through2 - 2.0 * pairGrown.x * grown;
    rate = (2.0 * pairGrown.x * dot(grown, pairGrown.y * firstSpeed + pairGrown.z * secondSpeed) - shared * dot(apart, firstSpeed - secondSpeed) / (gap * gap) * (1.0 / r1 + 1.0 / r2) + across * (dot(n2, lineRate) / (r2 * r2) -
      dot(n1, lineRate) / (r1 * r1)) - dot(firstSpeed, through1) - dot(secondSpeed, through2) - 0.5 * (sizes.x * dot(n1, firstJerk) +
      sizes.y * dot(n2, secondJerk)) / lightSq + held.y * heldRates.x + held.x * heldRates.y) / light;
    return shared * (1.0 / r1 + 1.0 / r2) - across * (k * inverseSq + dot(line, n1) / (r1 * r1) - dot(line, n2) / (r2 * r2)) -
      0.5 * (sizes.x * dot(n1, firstFall) + sizes.y * dot(n2, secondFall)) / lightSq - pairGrown.x * dot(grown, grown);
  }

  // A hole's own part of -g_00, A = (Lambda H' Lambda)_00 = l0 H' l0 with l0 = Lambda e0 = (gamma, -gamma beta),
  // returned as 1 - F and its boost's "excess" (pairExcess), with its gradient in the coordinates, 2 M G'(l0), into
  // "heldGrad" and its rate per t, 2 c (Lambda' e0) . (H' l0) + 2 G'(l0) . dx' / dt, into "heldRate", dx' / dt =
  // -gamma v + c M' from. The two holes' parts multiply, as their still lapses do, so beside the other hole each
  // keeps its own lapse's zero, its horizon, where it stands alone
  float pairHeldOf (vec4 boost, vec4 rate, vec2 kappas, vec3 drift, vec3 n, float r, vec3 kerr, vec3 m, vec3 lapse, vec4 parts, vec4 byR, vec4 byJ,
    float excess, float light, out vec3 heldGrad, out float heldRate) {
    vec4 l0 = vec4(boost.w, -boost.w * boost.xyz);
    vec3 slope = pairStillSlope(l0, n, r, kerr, m, lapse, parts, byR, byJ);
    heldGrad = 2.0 * (slope + kappas.x * dot(boost.xyz, slope) * boost.xyz);
    heldRate = 2.0 * light * (dot(pairBoostRate(vec4(1.0, 0.0, 0.0, 0.0), boost, rate, kappas), pairStillOn(l0, n, m, lapse.x, parts)) +
      dot(slope, drift - boost.w * boost.xyz));
    return 1.0 - lapse.x + excess;
  }

  // The acceleration of a body "at" moving at "velocity" by its own clock where a hole of the pair moves or spins
  // ("firstSpin" and "secondSpin" chi along each one's axis), the holes as pairPull takes them: the geodesic's
  // -h^-1 Q - b (c Q_0 - b . Q) / (c^2 N^2), Q_mu each hole's own part's (pairHoleSymbols) and what they share,
  // L_I's: Q_0 = -U^0 (u . grad L_I) - U^0^2 L_I' / 2, Q_i = U^0^2 grad(L_I) / 2. "rest" is c^2 for a body and 0
  // for light, whose clock by its affine parameter is then "time"; else its dt / dtau. Each hole's part is worked
  // out in a loop to "two", 2, a count the compiler is not told, so Kerr's terms are written out once
  vec3 pairBoosted (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstJerk, vec3 secondJerk, vec3 firstSpin, vec3 secondSpin, vec4 sizes, float light, float rest, int two, out float time) {
    float lightSq = light * light;
    float lapseSq = 1.0;
    vec3 shift = vec3(0.0);
    vec3 hx = vec3(1.0, 0.0, 0.0);
    vec3 hy = vec3(0.0, 1.0, 0.0);
    vec3 hz = vec3(0.0, 0.0, 1.0);
    vec2 held;
    vec3 heldGrad1;
    vec3 heldGrad2;
    vec2 heldRates;
    for (int k = 0; k < two; k++) {
      bool one = k == 0;
      vec4 boost; vec4 rate; vec2 kappas; vec3 drift; vec3 n; float r; vec3 kerr; vec3 m; vec3 lapse; vec4 parts; vec4 byR; vec4 byJ;
      pairHole(at - (one ? first : second), one ? firstSpeed : secondSpeed, one ? firstFall : secondFall, one ? sizes.x : sizes.y, one ? sizes.z : sizes.w,
        one ? firstSpin : secondSpin, light, boost, rate, kappas, drift, n, r, kerr, m, lapse, parts, byR, byJ);
      float excess = pairExcess(boost, n, m, lapse.x, parts);
      lapseSq *= lapse.x - excess;
      pairOwnField(boost, kappas.x, n, m, lapse.x, parts, light, shift, hx, hy, hz);
      vec3 heldGrad;
      float heldRate;
      float part = pairHeldOf(boost, rate, kappas, drift, n, r, kerr, m, lapse, parts, byR, byJ, excess, light, heldGrad, heldRate);
      if (one) {
        held.x = part; heldGrad1 = heldGrad; heldRates.x = heldRate;
      } else {
        held.y = part; heldGrad2 = heldGrad; heldRates.y = heldRate;
      }
    }
    vec3 gradient;
    float rate;
    float shared = pairShared(at, first, second, firstSpeed, secondSpeed, firstFall, secondFall, firstJerk, secondJerk, sizes,
      light, held, heldGrad1, heldGrad2, heldRates, gradient, rate);
    lapseSq += shared;
    time = pairRoot(lapseSq, shift, velocity, rest + dot(velocity, hx * velocity.x + hy * velocity.y + hz * velocity.z), lightSq);
    vec4 U = vec4(light * time, velocity);
    vec4 q = vec4(-U.x * dot(velocity, gradient) - 0.5 * U.x * U.x * rate, 0.5 * U.x * U.x * gradient);
    // g U U = -rest: each hole's own eta(U, U) + H(U, U) is -rest less the other's H(U, U) and the product's
    // -(A1 A2 + L_I) (U^0)^2, -g_00 being (1 - A1)(1 - A2) + L_I; Q is linear in it, so the other's part is laid
    // on once both are known
    float norm = -rest + (held.x * held.y + shared) * U.x * U.x;
    vec4 firstLeans;
    float firstOn;
    for (int k = 0; k < two; k++) {
      bool one = k == 0;
      vec4 boost; vec4 rate; vec2 kappas; vec3 drift; vec3 n; float r; vec3 kerr; vec3 m; vec3 lapse; vec4 parts; vec4 byR; vec4 byJ;
      pairHole(at - (one ? first : second), one ? firstSpeed : secondSpeed, one ? firstFall : secondFall, one ? sizes.x : sizes.y, one ? sizes.z : sizes.w,
        one ? firstSpin : secondSpin, light, boost, rate, kappas, drift, n, r, kerr, m, lapse, parts, byR, byJ);
      vec4 leans;
      float heldOn;
      q += pairHoleSymbols(U, boost, rate, kappas, drift, n, r, kerr, m, lapse, parts, byR, byJ, norm, leans, heldOn);
      if (one) {
        firstLeans = leans; firstOn = heldOn;
      } else {
        q -= firstLeans * heldOn + leans * firstOn;
      }
    }
    vec3 b = pairSolve(shift, hx, hy, hz);
    return -pairSolve(q.yzw, hx, hy, hz) - b * ((light * q.x - dot(b, q.yzw)) / (lightSq * max(lapseSq + dot(b, shift) / lightSq, 0.000001)));
  }

  // The rate of a far camera's clock at which the body's own runs where a hole moves or spins, 1 / (dt / dtau) of the
  // metric pairBoosted moves a body by, each hole's part worked out in a loop to "two", 2, as there
  float pairBoostedPace (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstSpin, vec3 secondSpin, vec4 sizes, float light, int two) {
    // (F1 - excess1)(F2 - excess2), each F in its hole's own frame less what its boost adds (pairExcess)
    float lapseSq = 1.0;
    vec3 shift = vec3(0.0);
    float stretched = dot(velocity, velocity);
    vec2 held;
    vec3 gradient;
    vec2 heldRates;
    for (int k = 0; k < two; k++) {
      bool one = k == 0;
      vec4 boost; vec4 rate; vec2 kappas; vec3 drift; vec3 n; float r; vec3 kerr; vec3 m; vec3 lapse; vec4 parts; vec4 byR; vec4 byJ;
      pairHole(at - (one ? first : second), one ? firstSpeed : secondSpeed, one ? firstFall : secondFall, one ? sizes.x : sizes.y, one ? sizes.z : sizes.w,
        one ? firstSpin : secondSpin, light, boost, rate, kappas, drift, n, r, kerr, m, lapse, parts, byR, byJ);
      float excess = pairExcess(boost, n, m, lapse.x, parts);
      lapseSq *= lapse.x - excess;
      shift += light * pairOwnOn(vec4(1.0, 0.0, 0.0, 0.0), boost, kappas.x, n, m, lapse.x, parts).yzw;
      stretched += dot(velocity, pairOwnOn(vec4(0.0, velocity), boost, kappas.x, n, m, lapse.x, parts).yzw);
      if (one) held.x = 1.0 - lapse.x + excess;
      else held.y = 1.0 - lapse.x + excess;
    }
    float rate;
    lapseSq += pairShared(at, first, second, firstSpeed, secondSpeed, firstFall, secondFall, vec3(0.0), vec3(0.0), sizes, light, held, vec3(0.0), vec3(0.0),
      vec2(0.0), gradient, rate);
    return 1.0 / pairRoot(lapseSq, shift, velocity, light * light + stretched, light * light);
  }

  // pairBoosted's acceleration of a body where a hole spins, still or moving
  vec3 pairSpun (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstJerk, vec3 secondJerk, vec3 firstSpin, vec3 secondSpin, vec4 sizes, float light, int two) {
    float time;
    return pairBoosted(at, velocity, first, second, firstSpeed, secondSpeed, firstFall, secondFall, firstJerk, secondJerk, firstSpin, secondSpin, sizes,
      light, light * light, two, time);
  }

  // pairBoostedPace where a hole spins
  float pairSpunPace (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstSpin, vec3 secondSpin, vec4 sizes, float light, int two) {
    return pairBoostedPace(at, velocity, first, second, firstSpeed, secondSpeed, firstFall, secondFall, firstSpin, secondSpin, sizes, light, two);
  }
`
