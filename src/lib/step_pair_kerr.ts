// The field of two holes where either spins, as the step's loop moves a body by it where both pull (pairClosed
// and pairClock of step_pair.ts pick it; docs/scene/companion.md, "The field of two holes"): the metric of
// step_pair.ts with each hole's own field Kerr's in place of Schwarzschild's, laid together as that metric lays
// Schwarzschild's. Each hole's own field is Kerr's in Boyer and Lindquist's coordinates, r the distance from the
// hole and theta the angle from its axis, as the step's Kerr law has it (step_kerr.ts): its space (Sigma / Delta)
// n n + (Sigma / r^2)(1 - n n) + (Sigma + r_s r) / (Sigma r^4) m m, m = a x r n with a Kerr's a along the axis
// (chi r_s / 2), its lapse squared F = 1 - r_s r / Sigma, multiplied with the other's, and its turn of space, the
// shift -c r_s m / (Sigma r); at no spin these are Schwarzschild's. So near either hole alone, still, it is Kerr's
// metric, and the step's Kerr law there; what the two share is first post-Newtonian, Einstein, Infeld and
// Hoffmann's interaction and the gauge's term, which a spin moves only at higher orders. A hole that moves carries
// its own field with it, adds the motion's terms of step_pair.ts and its turn of space boosted, 2 v . B / c^2 in
// the lapse squared: spin and orbit's term, of the order the turn of space pulls at, which the Lorentz boost of
// Kerr's metric gives (without it the spin's part of a moving hole's g_00 parted from the boost's at first order
// in v). A body moves on the metric's exact geodesic, so round a still pair it keeps its energy, E = -p_t. The
// step's loop follows that geodesic written for the speed beside space's own (pairWhirled, step_pair_whirl.ts);
// pairSpun and pairSpunPace, the same by the body's own speed, are what the blast's echo is made of in light's limit
// (blast_echo_moving.ts) and what the mirrors hold light and the twin to.
// pair_metric.ts writes it again for the laws, and scripts/mirrors/rows.mjs holds the two together.

export const PAIR_KERR_GLSL = `  // One hole's own field where a body stands "from" it, Kerr's in Boyer and Lindquist's r: "size" its r_s,
  // "least" the nearest a distance is taken, "spin" chi along its axis. Into "n" the unit from it, "r" the
  // distance, "kerr" Kerr's a along the axis, "m" = kerr x r n, "lapse" its lapse squared F = 1 - r_s r / Sigma
  // with F's slopes by r and by j = kerr . x, whose gradients are n and kerr; "parts" its space's P = Sigma (r_s
  // r - a^2) / (Delta r^2) along n n, W = j^2 / r^4 everywhere and V = (1 + r_s r / Sigma) / r^4 along m m, and
  // its shift's phi = r_s / (Sigma r), the shift being -c phi m; "byR" and "byJ" their slopes
  void pairKerr (vec3 from, float size, float least, vec3 spin, out vec3 n, out float r, out vec3 kerr, out vec3 m, out vec3 lapse,
    out vec4 parts, out vec4 byR, out vec4 byJ) {
    float placed = max(length(from), 0.000001);
    n = from / placed;
    r = max(placed, least);
    kerr = 0.5 * size * spin;
    float j = r * dot(n, kerr);
    float a2 = dot(kerr, kerr);
    float rr = r * r;
    float r4 = rr * rr;
    float sigma = rr + j * j / rr;
    float delta = rr - size * r + a2;
    float sigmaR = 2.0 * r - 2.0 * j * j / (rr * r);
    float sigmaJ = 2.0 * j / rr;
    float h = size * r / sigma;
    float hR = size / sigma - h * sigmaR / sigma;
    float hJ = -h * sigmaJ / sigma;
    float g = (size * r - a2) / (delta * rr);
    float gR = (size - g * ((2.0 * r - size) * rr + 2.0 * r * delta)) / (delta * rr);
    m = cross(kerr, n) * r;
    lapse = vec3(1.0 - h, -hR, -hJ);
    parts = vec4(sigma * g, j * j / r4, (1.0 + h) / r4, size / (sigma * r));
    byR = vec4(sigmaR * g + sigma * gR, -4.0 * j * j / (r4 * r), hR / r4 - 4.0 * (1.0 + h) / (r4 * r), -parts.w * (sigma + r * sigmaR) / (sigma * r));
    byJ = vec4(sigmaJ * g, 2.0 * j / r4, hJ / r4, -parts.w * sigmaJ / sigma);
  }

  // (d . grad)(K u) of a hole's space K = P n n + W + V m m (pairKerr) where a body moving at "u" stands, u held:
  // with "d" the body's own velocity the space's Gamma beside half the gradient of u K u, with the hole's the rate
  // its space falls at where the body stands as the hole carries it
  vec3 pairCarried (vec3 n, float r, vec3 kerr, vec3 m, vec4 parts, vec4 byR, vec4 byJ, vec3 d, vec3 u) {
    float along = dot(n, u);
    float round = dot(m, u);
    float nd = dot(n, d);
    vec4 rate = byR * nd + byJ * dot(kerr, d);
    vec3 turned = cross(kerr, d);
    return n * (rate.x * along + parts.x * (dot(d, u) - 2.0 * nd * along) / r) + d * (parts.x * along / r) + u * rate.y +
      m * (rate.z * round + parts.z * dot(turned, u)) + turned * (parts.z * round);
  }

  // The space "y" is h of, with h's rows (h is its own transpose) "x", "y" and "z": h^-1 y by the cross products
  vec3 pairSolve (vec3 y, vec3 hx, vec3 hy, vec3 hz) {
    vec3 cx = cross(hy, hz);
    return (cx * y.x + cross(hz, hx) * y.y + cross(hx, hy) * y.z) / dot(hx, cx);
  }

  // What a spinning hole's turn of space adds where a body stands, the hole moving at "v" with acceleration "w":
  // the shift -c phi m and its rate as the hole carries it ("shift", "shiftRate"), and the shift boosted into the
  // lapse squared, 2 v . B / c^2 = -2 phi (v . m) / c, returned, with its gradient ("grown") and its rate beside the
  // carry ("rate")
  float pairTurning (vec3 m, vec3 kerr, float phi, vec3 slope, vec3 v, vec3 w, float light, out vec3 grown, out float rate, out vec3 shift,
    out vec3 shiftRate) {
    float vm = dot(v, m);
    grown = -2.0 * (vm * slope + phi * cross(v, kerr)) / light;
    rate = -2.0 * phi * dot(w, m) / light;
    shift = -light * phi * m;
    shiftRate = light * (dot(v, slope) * m + phi * cross(kerr, v));
    return -2.0 * phi * vm / light;
  }

  // What hole "n" (pairKerr's) moving at "v" asks of a body moving at "velocity" ("speedSq" its square) by its own
  // clock, "time" its dt / dtau: its space's Gamma on u u, the rate of its space where it stands, the curl of its
  // motion's shift and of its turn of space on u, with the hole's part of c Q_0 into "still"
  vec3 pairSpunHeld (vec3 n, float r, float size, vec3 kerr, vec3 m, vec4 parts, vec4 byR, vec4 byJ, vec3 v, vec3 velocity, float speedSq,
    float time, float light, out float still) {
    vec3 rate = pairCarried(n, r, kerr, m, parts, byR, byJ, v, velocity);
    float along = dot(n, velocity);
    float round = dot(m, velocity);
    float q = dot(n, v);
    vec4 weights = vec4(along * along, speedSq, round * round, 0.0);
    vec3 slope = n * dot(byR, weights) + kerr * dot(byJ, weights) + 2.0 * parts.x * along * (velocity - along * n) / r +
      2.0 * parts.z * round * cross(velocity, kerr);
    vec3 phiSlope = n * byR.w + kerr * byJ.w;
    float uPhi = dot(velocity, phiSlope);
    still = -size * q / (r * r) * (speedSq - 3.0 * along * along) - light * uPhi * round + 0.5 * dot(velocity, rate);
    return pairCarried(n, r, kerr, m, parts, byR, byJ, velocity, velocity) - 0.5 * slope - time * rate -
      time * 2.0 * size / (r * r) * (n * dot(v, velocity) - v * along) - time * light * (uPhi * m + 2.0 * parts.w * cross(kerr, velocity) - round * phiSlope);
  }

  // pairPull's acceleration where a hole spins, "firstSpin" and "secondSpin" chi along each one's axis (none: it is
  // pairPull's, which costs less): Q_mu, the symbols of the first kind on the four-velocity, with each hole's own
  // field Kerr's, and the geodesic's -h^-1 Q - b (c Q_0 - b . Q) / (c^2 N^2). Each hole's part is worked out in a
  // loop to "two", 2, a count the compiler is not told, so Kerr's terms are written out once and not for each hole:
  // written out for each, the step's cold compile took 1.41 of master's (docs/frame_cost.md, "The step's cold
  // compile")
  vec3 pairSpun (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstJerk, vec3 secondJerk, vec3 firstSpin, vec3 secondSpin, vec4 sizes, float light, int two) {
    float lightSq = light * light;
    vec3 n1; float r1; vec3 kerr1; vec3 m1; vec3 lapse1; vec4 parts1; vec4 byR1; vec4 byJ1;
    vec3 n2; float r2; vec3 kerr2; vec3 m2; vec3 lapse2; vec4 parts2; vec4 byR2; vec4 byJ2;
    for (int k = 0; k < two; k++) {
      vec3 n; float r; vec3 kerr; vec3 m; vec3 lapse; vec4 parts; vec4 byR; vec4 byJ;
      pairKerr(at - (k == 0 ? first : second), k == 0 ? sizes.x : sizes.y, k == 0 ? sizes.z : sizes.w, k == 0 ? firstSpin : secondSpin, n, r, kerr, m,
        lapse, parts, byR, byJ);
      if (k == 0) { n1 = n; r1 = r; kerr1 = kerr; m1 = m; lapse1 = lapse; parts1 = parts; byR1 = byR; byJ1 = byJ; }
      else { n2 = n; r2 = r; kerr2 = kerr; m2 = m; lapse2 = lapse; parts2 = parts; byR2 = byR; byJ2 = byJ; }
    }
    vec3 apart = first - second;
    float gap = max(length(apart), 0.000001);
    float shared = sizes.x * sizes.y / (2.0 * gap);
    float across = 0.5 * sizes.x * sizes.y;
    float cosine = dot(n1, n2);
    float inverseSq = 1.0 / (r1 * r1) + 1.0 / (r2 * r2);
    vec3 line = -apart / gap;
    vec3 lineRate = (secondSpeed - firstSpeed - line * dot(line, secondSpeed - firstSpeed)) / gap;
    // The still lapse squared, the product of the holes' own with the interaction and the gauge's term, and its
    // rate; through each hole its gradient, its turn of space and motion, and its space
    float lapseSq = lapse1.x * lapse2.x + shared * (1.0 / r1 + 1.0 / r2) - across * (cosine * inverseSq + dot(line, n1) / (r1 * r1) - dot(line, n2) / (r2 * r2));
    float rate = -shared * dot(apart, firstSpeed - secondSpeed) / (gap * gap) * (1.0 / r1 + 1.0 / r2) +
      across * (dot(n2, lineRate) / (r2 * r2) - dot(n1, lineRate) / (r1 * r1));
    vec3 gradient = vec3(0.0);
    vec3 shift = vec3(0.0);
    vec3 shiftRate = vec3(0.0);
    vec3 hx = vec3(1.0, 0.0, 0.0);
    vec3 hy = vec3(0.0, 1.0, 0.0);
    vec3 hz = vec3(0.0, 0.0, 1.0);
    for (int k = 0; k < two; k++) {
      bool one = k == 0;
      vec3 n = one ? n1 : n2;
      vec3 kerr = one ? kerr1 : kerr2;
      vec3 m = one ? m1 : m2;
      vec3 lapse = one ? lapse1 : lapse2;
      vec4 parts = one ? parts1 : parts2;
      vec3 v = one ? firstSpeed : secondSpeed;
      vec3 w = one ? firstFall : secondFall;
      vec3 own = pairOwn(n, one ? n2 : n1, one ? r1 : r2, 0.0, 0.0, shared, across, cosine, inverseSq, line, one ? -1.0 : 1.0) +
        (one ? lapse2.x : lapse1.x) * (n * lapse.y + kerr * lapse.z);
      vec3 grown; float turn; vec3 turning; vec3 turningRate;
      lapseSq += pairTurning(m, kerr, parts.w, n * (one ? byR1.w : byR2.w) + kerr * (one ? byJ1.w : byJ2.w), v, w, light, grown, turn, turning, turningRate);
      vec3 more; float moreRate; vec3 moving; vec3 movingRate;
      lapseSq += pairMoving(n, one ? r1 : r2, one ? sizes.x : sizes.y, v, w, one ? firstJerk : secondJerk, own + grown, lightSq, more, moreRate, moving,
        movingRate);
      gradient += own + grown + more;
      rate += moreRate + turn;
      shift += turning + moving;
      shiftRate += turningRate + movingRate;
      hx += vec3(parts.y, 0.0, 0.0) + n * (parts.x * n.x) + m * (parts.z * m.x);
      hy += vec3(0.0, parts.y, 0.0) + n * (parts.x * n.y) + m * (parts.z * m.y);
      hz += vec3(0.0, 0.0, parts.y) + n * (parts.x * n.z) + m * (parts.z * m.z);
    }
    float speedSq = dot(velocity, velocity);
    float time = pairTime(lapseSq, shift, velocity, dot(velocity, hx * velocity.x + hy * velocity.y + hz * velocity.z), light);
    // Q, and c Q_0
    vec3 held = time * time * (shiftRate + 0.5 * lightSq * gradient);
    float still = -0.5 * lightSq * time * time * rate - lightSq * time * dot(velocity, gradient);
    for (int k = 0; k < two; k++) {
      bool one = k == 0;
      float part;
      held += pairSpunHeld(one ? n1 : n2, one ? r1 : r2, one ? sizes.x : sizes.y, one ? kerr1 : kerr2, one ? m1 : m2, one ? parts1 : parts2,
        one ? byR1 : byR2, one ? byJ1 : byJ2, one ? firstSpeed : secondSpeed, velocity, speedSq, time, light, part);
      still += part;
    }
    vec3 b = pairSolve(shift, hx, hy, hz);
    return -pairSolve(held, hx, hy, hz) - b * ((still - dot(b, held)) / (lightSq * max(lapseSq + dot(b, shift) / lightSq, 0.000001)));
  }

  // pairPace where a hole spins: 1 / (dt / dtau) of the metric pairSpun moves a body by, each hole's part worked out
  // in a loop to "two", 2, as pairSpun's is
  float pairSpunPace (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstSpin, vec3 secondSpin, vec4 sizes, float light, int two) {
    float gap = max(length(second - first), 0.000001);
    vec3 line = (second - first) / gap;
    // Each hole's part: its lapse in the product, the interaction, the gauge's term along the line, its motion's
    // and its turn of space's, the shift and u h u
    float lapses = 1.0;
    float lapseSq = 0.0;
    float inverseSq = 0.0;
    vec3 shift = vec3(0.0);
    float stretched = dot(velocity, velocity);
    vec3 nFirst;
    vec3 nSecond;
    for (int k = 0; k < two; k++) {
      bool one = k == 0;
      vec3 n; float r; vec3 kerr; vec3 m; vec3 lapse; vec4 parts; vec4 byR; vec4 byJ;
      float size = one ? sizes.x : sizes.y;
      pairKerr(at - (one ? first : second), size, one ? sizes.z : sizes.w, one ? firstSpin : secondSpin, n, r, kerr, m, lapse, parts, byR, byJ);
      vec3 v = one ? firstSpeed : secondSpeed;
      float q = dot(n, v);
      float along = dot(n, velocity);
      float round = dot(m, velocity);
      lapses *= lapse.x;
      inverseSq += 1.0 / (r * r);
      lapseSq += sizes.x * sizes.y / (2.0 * gap * r) - 0.5 * sizes.x * sizes.y * (one ? 1.0 : -1.0) * dot(line, n) / (r * r) -
        (size / r * (dot(v, v) + 0.5 * q * q) + 0.5 * size * dot(n, one ? firstFall : secondFall)) / (light * light) - 2.0 * parts.w * dot(v, m) / light;
      shift += -size / r * (v + q * n) - light * parts.w * m;
      stretched += parts.y * dot(velocity, velocity) + parts.x * along * along + parts.z * round * round;
      if (one) nFirst = n;
      else nSecond = n;
    }
    lapseSq += lapses - 0.5 * sizes.x * sizes.y * dot(nFirst, nSecond) * inverseSq;
    return 1.0 / pairTime(lapseSq, shift, velocity, stretched, light);
  }
`
