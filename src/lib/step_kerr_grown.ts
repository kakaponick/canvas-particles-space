// Kerr and de Sitter's law round a lone spinning hole in a growing space, in the hole's static frame (E38 of
// docs/physics_plan.md): the step's Kerr pieces as they are within its turnaround radius on the axis, where a body
// keeps its speed beside the hole and space carries nothing (step_space_carry.ts hands it over as it crosses). The
// law and its derivation are kerr_orbit.ts's, its twin function for function (GROWN, grownHeld, grownTurn,
// grownClock, and kerrPull's terms of the growth); HOLE_GLSL of step_laws.ts joins this text above kerrHeld, which
// reads it, as kerrPull, kerrTurn and kerrClock of step_kerr.ts do. Round a pair the same pieces hold for a spinning
// hole within the pair's static frame, each hole's own push read in (grownFor), and a body's w there is had from its u
// and back as Kerr's is (grownBeside, grownMotion, which kerrBeside and kerrMotion of step_space_pair.ts hand on to)

export const GROWN_GLSL = `  // The growth's push (H r_s / c)^2 while the body the step moves keeps its speed in a lone spinning hole's static
  // frame in a growing space, else 0: stepSpace sets it as a frame of a body opens (step_space_carry.ts), and Kerr's
  // pieces read it (kerrHeld, kerrPull, kerrTurn, kerrClock), so every other loop, which never sets it, keeps Kerr's
  float grownFrame = 0.0;
  // and the sphere its grown horizon takes at and the top of its well on the axis (s_spinCapture, s_spinTop round a lone
  // hole), with it
  float grownCapture = 0.0;
  float grownTop = 1.0;
  // Round a pair within its static frame in a growing space each hole's own (grownPair): x its push (H r_s / c)^2 by
  // its own mass, 0 for a hole that does not spin, y that sphere and z that top, its well's at its own turnaround radius
  // on its axis (s_pairMainSpun, s_pairSecondSpun); stepSpace sets them as a body's frame opens there
  // (step_space_carry.ts), and grownFor(k) makes hole k's the pieces' before a loop reads them round it, so a spinning
  // hole of a pair takes Kerr and de Sitter's pieces there as a lone one does. The growth's own push, about the frame's
  // centre, is the loop's (pairGrown), not spunPull's
  bool grownPair = false;
  vec3 grownHoles[2] = vec3[2](vec3(0.0, 0.0, 1.0), vec3(0.0, 0.0, 1.0));

  void grownFor (int k) {
    if (!grownPair) return;
    grownFrame = grownHoles[k].x;
    grownCapture = grownHoles[k].y;
    grownTop = grownHoles[k].z;
  }

  // Kerr and de Sitter's metric (Carter 1968) at a body "at" from the hole, in its Schwarzschild radii, round a spin
  // of "spin" about the unit "axis", with the push grownFrame: x the radius, held no nearer than the sphere the grown
  // horizon takes at (grownCapture), y the cosine of its angle from the axis, z Delta_r = (r^2 + a^2)(1 - push r^2) -
  // r and w Delta_theta = 1 + push a^2 cos^2 theta. Kerr's Delta and 1 at push 0
  vec4 grownPlace (vec3 at, vec3 axis, float spin) {
#if STEP_GROW
    float a2 = 0.25 * spin * spin;
    float placed = length(at);
    float r = max(placed, grownCapture);
    float up = dot(at, axis) / placed;
    return vec4(r, up, (r * r + a2) * (1.0 - grownFrame * r * r) - r, 1.0 + grownFrame * a2 * up * up);
#else
    return vec4(0.0);
#endif
  }

  // A body's constants "at" from the hole moving at "w" in that frame (grownHeld of kerr_orbit.ts, which says why):
  // Xi E, Xi L, Carter's K and K - (Xi L - a Xi E)^2. Xi E solves the mass shell, its root (a F l + sqrt(A (Delta_theta
  // (r^4 w_r^2 + Delta_r Sigma) + Delta_r |x cross w|^2) - a^2 l^2 Delta_r (Delta_theta Sigma + F))) / A, l = Xi L, A =
  // Delta_theta (r^2 + a^2)^2 - Delta_r a^2 sin^2 theta and F = push (r^2 + a^2) Sigma + r, with no difference of near
  // numbers; K = (|x cross w|^2 + a^2 (Xi E)^2 sin^2 theta - 2 a Xi E l) / Delta_theta + a^2 cos^2 theta
  vec4 grownHeld (vec3 at, vec3 w, vec3 axis, float spin) {
#if STEP_GROW
    float a = 0.5 * spin;
    float a2 = a * a;
    vec4 place = grownPlace(at, axis, spin);
    float r = place.x;
    float r2 = r * r;
    float cosSq = place.y * place.y;
    float sigma = r2 + a2 * cosSq;
    float sum = r2 + a2;
    float big = place.w * sum * sum - a2 * place.z * (1.0 - cosSq);
    float frame = grownFrame * sum * sigma + r;
    float placed = length(at);
    vec3 turned = cross(at, w) * (r / placed);
    float ell = dot(turned, axis);
    float ellSq = dot(turned, turned);
    float along = dot(at, w) / placed;
    float d = big * (place.w * (r2 * r2 * along * along + place.z * sigma) + place.z * ellSq) - a2 * place.z * ell * ell * (place.w * sigma + frame);
    float energy = (a * frame * ell + sqrt(max(d, 0.0))) / big;
    float k = (ellSq + a2 * energy * energy * (1.0 - cosSq) - 2.0 * a * energy * ell) / place.w + a2 * cosSq;
    return vec4(energy, ell, k, k - (ell - a * energy) * (ell - a * energy));
#else
    return vec4(0.0);
#endif
  }

  // Its pull with the constants "held" (grownHeld's), as kerrPull's shares of Newton's G M / r^2: Kerr's with Xi E for
  // E, and V's terms of the spin and the growth, push a^2 (K (1 + cos^2 theta) - a^2 cos^4 theta) / (2 r^2), along the
  // radius and the axis. The growth's own push, H^2 r, is spunPull's, which no share of Relativity takes
  vec3 grownPull (vec3 at, vec3 axis, float spin, vec4 held) {
#if STEP_GROW
    float a = 0.5 * spin;
    float a2 = a * a;
    vec4 place = grownPlace(at, axis, spin);
    float r = place.x;
    float r2 = r * r;
    float cosTheta = place.y;
    float cosSq = cosTheta * cosTheta;
    float bound = 1.0 - held.x * held.x;
    float odd = -2.0 * a * held.x * held.y;
    return vec3(
      3.0 * (held.z - odd) / r2 - 4.0 * a2 * held.w / (r2 * r) - 2.0 * a2 * bound * (1.0 + 2.0 * cosSq) / r +
        2.0 * grownFrame * a2 * (held.z * (1.0 + 2.0 * cosSq) - 3.0 * a2 * cosSq * cosSq) / r,
      3.0 * odd / r2,
      2.0 * a2 * cosTheta * (bound - grownFrame * (held.z - 2.0 * a2 * cosSq)) / r
    );
#else
    return vec3(0.0);
#endif
  }

  // Its turn with the constants "held", radians for each r_s / c of s (grownTurn of kerr_orbit.ts): x the turn of
  // space, omega = a F / A, for the time t the body keeps (Frame Drag's), y the rest of dphi / ds beyond the flat
  // layout's own (Relativity's)
  vec2 grownTurn (vec3 at, vec3 axis, float spin, vec4 held) {
#if STEP_GROW
    float a = 0.5 * spin;
    float a2 = a * a;
    vec4 place = grownPlace(at, axis, spin);
    float r = place.x;
    float r2 = r * r;
    float cosSq = place.y * place.y;
    float sum = r2 + a2;
    float big = place.w * sum * sum - a2 * place.z * (1.0 - cosSq);
    float frame = grownFrame * sum * (r2 + a2 * cosSq) + r;
    float xi = 1.0 + grownFrame * a2;
    float space = xi * a * frame * (held.x - a * frame * held.y / big) / (r2 * place.z * place.w);
    return vec2(space, a * (xi * (held.x * sum - a * held.y) / place.z - (xi * held.x - grownFrame * a * held.y) / place.w) / r2 - space);
#else
    return vec2(0.0);
#endif
  }

  // The pace of its clocks with the constants "held" (grownClock of kerr_orbit.ts): x its own against the camera's, a
  // clock at rest at the turnaround radius on the axis, Sigma Delta_r Delta_theta / ((Xi E A - a F Xi L) root(top))
  // (grownTop), the root of kerrLapse's at rest on the axis; y its own against s, Sigma / r^2
  vec2 grownClock (vec3 at, vec3 axis, float spin, vec4 held) {
#if STEP_GROW
    float a = 0.5 * spin;
    float a2 = a * a;
    vec4 place = grownPlace(at, axis, spin);
    float r = place.x;
    float r2 = r * r;
    float cosSq = place.y * place.y;
    float sigma = r2 + a2 * cosSq;
    float sum = r2 + a2;
    float big = place.w * sum * sum - a2 * place.z * (1.0 - cosSq);
    float frame = grownFrame * sum * sigma + r;
    return vec2(sigma * place.z * place.w / ((big * held.x - a * frame * held.y) * sqrt(grownTop)), sigma / r2);
#else
    return vec2(0.0);
#endif
  }

  // A body's w in that frame from its u = dx / dtau and dt / dtau "time" by the camera's clock (kerrBeside's twin, read
  // round a moving hole of a pair in its own frame: step_space_pair.ts), and back, its u from w with its Xi E "energy"
  // (kerrMotion's). Along the radius and theta w is Sigma / r^2 of u, as Kerr's; round the axis Xi p_phi / (r sin theta),
  // p_phi = g_tphi dt / dtau + g_phiphi dphi / dtau, g_phiphi = A sin^2 theta / (Xi^2 Sigma) and g_tphi = -a F sin^2 theta
  // / (Xi^2 Sigma), and the camera's dt is root(top) / Xi of Boyer and Lindquist's (grownClock), so
  //   w = (Sigma / r^2) u + a^2 (Xi Sigma + r) / (Xi Sigma r^2) (m . u) m - a F c T / (Sigma r root(top)) m,
  //   u = (r^2 / Sigma) (w + (push a^2 (m . w) / Delta_theta + Xi a (F Xi E c / r - Delta_theta a (m . w)) / (Delta_theta
  //   Delta_r)) m),
  // m = axis x n, as long as sin theta (A - Xi Sigma^2 = a^2 sin^2 theta (Xi Sigma + r), and (Delta_r - Delta_theta a^2
  // sin^2 theta) A + a^2 F^2 sin^2 theta = Sigma^2 Delta_r Delta_theta, the metric's t-phi block): neither divides by
  // sin theta. Kerr's at push 0
  vec3 grownBeside (vec3 at, vec3 u, float time, vec3 axis, float spin, float schwarzschild, float light) {
#if STEP_GROW
    float placed = max(length(at), 0.000001);
    vec3 n = at / placed;
    float r = placed / schwarzschild;
    float a = 0.5 * spin;
    float a2 = a * a;
    float up = dot(n, axis);
    float rr = r * r;
    float sigma = rr + a2 * up * up;
    float xi = 1.0 + grownFrame * a2;
    float frame = grownFrame * (rr + a2) * sigma + r;
    vec3 m = cross(axis, n);
    return u * (sigma / rr) + m * (a2 * (xi * sigma + r) / (xi * sigma * rr) * dot(m, u) - a * frame * light * time / (sigma * r * sqrt(grownTop)));
#else
    return vec3(0.0);
#endif
  }

  vec3 grownMotion (vec3 at, vec3 w, float energy, vec3 axis, float spin, float schwarzschild, float light) {
#if STEP_GROW
    float placed = max(length(at), 0.000001);
    vec3 n = at / placed;
    float r = placed / schwarzschild;
    float a = 0.5 * spin;
    float a2 = a * a;
    float up = dot(n, axis);
    float rr = r * r;
    float sigma = rr + a2 * up * up;
    float sum = rr + a2;
    float deltaR = sum * (1.0 - grownFrame * rr) - r;
    float deltaT = 1.0 + grownFrame * a2 * up * up;
    float xi = 1.0 + grownFrame * a2;
    float frame = grownFrame * sum * sigma + r;
    vec3 m = cross(axis, n);
    float across = dot(m, w);
    return (rr / sigma) * (w + m * (grownFrame * a2 * across / deltaT + xi * a * (frame * energy * light / r - deltaT * a * across) / (deltaT * deltaR)));
#else
    return vec3(0.0);
#endif
  }

`
