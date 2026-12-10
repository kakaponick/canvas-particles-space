// The field of two holes that do not spin, as the step's loop moves a body by it where both pull (stepSpace
// in step_space.ts; docs/scene.md, "The field of two still holes"): the geodesic of a static metric whose space is each
// hole's Schwarzschild space laid together, delta + sum of r_s / (r - r_s) n n, and whose lapse squared is the
// product of the holes' own, (1 - r_s1 / r1)(1 - r_s2 / r2), with Einstein, Infeld and Hoffmann's static
// interaction of a test body with two masses, r_s1 r_s2 / (2 r12) (1 / r1 + 1 / r2). No static solution of two
// holes exists without a strut between them; this is exact near either hole alone, where it is the step's own
// law (Schwarzschild's geodesic by the body's own clock, wellPull), and first post-Newtonian in what the two
// share. A static metric keeps the body's energy, E^2 = lapse^2 (1 + v h v / c^2), which each hole's own term
// summed did not: the other hole turned the angular momentum it is taken with, and a close pair held bodies
// that came in unbound for good. It is Newton's pull of each hole at Pull Falloff 2, Relativity 1 and Gravity 1,
// where the step's law near a hole is Schwarzschild's; past them the step keeps each hole's own term.
// pair_metric.ts writes it again for the laws, and scripts/mirrors/rows.mjs holds the two together.
// A hole's "size" here is its Schwarzschild radius as its pull gives it, 2 G M / c^2, and its "floor" the
// nearest a distance from it is taken, its capture radius, outside its horizon.

export const PAIR_GLSL = `  // The acceleration of a body "at" moving at "velocity" by its own clock, light's speed "light", between
  // holes at "first" and "second": sizes.x and sizes.y their sizes, sizes.z and sizes.w their floors. The
  // geodesic's d2x / dtau2 = -h^-1 (Gamma of the space on v v + c^2 grad(lapse^2) / 2 (dt / dtau)^2), h the space, with
  // (dt / dtau)^2 = (1 + v h v / c^2) / lapse^2
  vec3 pairPull (vec3 at, vec3 velocity, vec3 first, vec3 second, vec4 sizes, float light) {
    vec3 d1 = at - first;
    vec3 d2 = at - second;
    vec3 n1 = d1 / max(length(d1), 0.000001);
    vec3 n2 = d2 / max(length(d2), 0.000001);
    float r1 = max(length(d1), sizes.z);
    float r2 = max(length(d2), sizes.w);
    float lightSq = light * light;
    float speedSq = dot(velocity, velocity);
    float along1 = dot(n1, velocity);
    float along2 = dot(n2, velocity);
    // Each space's stretch along its radius, a = r_s / (r - r_s), and its slope
    float a1 = sizes.x / (r1 - sizes.x);
    float a2 = sizes.y / (r2 - sizes.y);
    float slope1 = -a1 / (r1 - sizes.x);
    float slope2 = -a2 / (r2 - sizes.y);
    float f1 = 1.0 - sizes.x / r1;
    float f2 = 1.0 - sizes.y / r2;
    float shared = sizes.x * sizes.y / (2.0 * max(length(first - second), 0.000001));
    float lapseSq = f1 * f2 + shared * (1.0 / r1 + 1.0 / r2);
    float stretched = speedSq + a1 * along1 * along1 + a2 * along2 * along2;
    // What the space bends and the lapse's slope ask, along each radius: c1 n1 + c2 n2
    float time = 0.5 * lightSq * (1.0 + stretched / lightSq) / max(lapseSq, 0.000001);
    float c1 = 0.5 * slope1 * along1 * along1 + a1 * (speedSq - along1 * along1) / r1 + time * (sizes.x * f2 - shared) / (r1 * r1);
    float c2 = 0.5 * slope2 * along2 * along2 + a2 * (speedSq - along2 * along2) / r2 + time * (sizes.y * f1 - shared) / (r2 * r2);
    // The space, the identity stretched along the two radii, keeps their plane: its acceleration p n1 + q n2
    // solves (1 + a1) p + a1 k q = -c1 and a2 k p + (1 + a2) q = -c2, k the radii's cosine
    float k = dot(n1, n2);
    float whole = (1.0 + a1) * (1.0 + a2) - a1 * a2 * k * k;
    return (n1 * (a1 * k * c2 - (1.0 + a2) * c1) + n2 * (a2 * k * c1 - (1.0 + a1) * c2)) / whole;
  }

  // The pull a body "at" is given where a piece closes, beside the rest of what pushes it ("rest"): it asks
  // the speed the closing kick leaves ("kept" carried by "closing", as stepSpace's kick carries it, kickOver:
  // the flight "flow" making up what Inertia lets go), so it is taken at that speed, found by one round from the speed
  // before the kick. Taken at the speed before it, the step's energy E^2 moved as its pieces did, 4 times less
  // at pieces 4 times finer, a close pair's by up to 0.5 in 40 steps; one round more moves it as their square,
  // 13 times less, by 0.04 at the step's own pieces, as one hole's does (0.05)
  vec3 pairClosed (vec3 at, vec3 kept, vec3 closing, vec3 flow, vec3 rest, vec3 first, vec3 second, vec4 sizes, float light) {
    vec3 pull = vec3(0.0);
    for (int turn = 0; turn < 2; turn++) {
      vec3 speed = turn == 0 ? kept : kept * closing.x + flow * closing.y + (rest + pull) * closing.z;
      pull = pairPull(at, speed, first, second, sizes, light);
    }
    return pull;
  }

  // The rate of a far camera's clock at which the body's own runs there, d tau / dt = lapse / sqrt(1 + v h v /
  // c^2), which near either hole alone is ownClock's
  float pairPace (vec3 at, vec3 velocity, vec3 first, vec3 second, vec4 sizes, float light) {
    vec3 d1 = at - first;
    vec3 d2 = at - second;
    float r1 = max(length(d1), sizes.z);
    float r2 = max(length(d2), sizes.w);
    float along1 = dot(d1, velocity) / max(length(d1), 0.000001);
    float along2 = dot(d2, velocity) / max(length(d2), 0.000001);
    float shared = sizes.x * sizes.y / (2.0 * max(length(first - second), 0.000001));
    float lapseSq = (1.0 - sizes.x / r1) * (1.0 - sizes.y / r2) + shared * (1.0 / r1 + 1.0 / r2);
    float stretched = dot(velocity, velocity) + sizes.x / (r1 - sizes.x) * along1 * along1 + sizes.y / (r2 - sizes.y) * along2 * along2;
    return sqrt(max(lapseSq, 0.0)) / sqrt(1.0 + stretched / (light * light));
  }
`
