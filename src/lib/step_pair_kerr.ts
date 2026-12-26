// A hole's own still field, of which the field of two holes is laid where either spins or moves (docs/scene.md's second
// hole file, "The field of two holes"): Kerr's metric in Boyer and Lindquist's coordinates, r from the hole, theta from
// its axis, as step_kerr.ts has it; Schwarzschild's at no spin.
// - Space (Sigma / Delta) n n + (Sigma / r^2)(1 - n n) + (Sigma + r_s r) / (Sigma r^4) m m, m = a x r n, a Kerr's a
//   along the axis (chi r_s / 2).
// - Lapse squared F = 1 - r_s r / Sigma; the turn of space, the shift -c r_s m / (Sigma r).
// - step_pair_boost.ts boosts it to the hole's velocity and lays the two together; pairSolve is the space of two
//   solved.
// - Twin: pair_metric.ts for the laws, held together by scripts/mirrors/rows.mjs.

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

  // h^-1 y by cross products, h given by its rows (h is symmetric)
  vec3 pairSolve (vec3 y, vec3 hx, vec3 hy, vec3 hz) {
    vec3 cx = cross(hy, hz);
    return (cx * y.x + cross(hz, hx) * y.y + cross(hx, hy) * y.z) / dot(hx, cx);
  }
`
