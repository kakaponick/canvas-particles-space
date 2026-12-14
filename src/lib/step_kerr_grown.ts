// Kerr and de Sitter's law round a lone spinning hole in a growing space, in the hole's static frame (E38 of
// docs/physics_plan.md): the step's Kerr pieces as they are within its turnaround radius on the axis, where a body
// keeps its speed beside the hole and space carries nothing (step_space_carry.ts hands it over as it crosses). The
// law and its derivation are kerr_orbit.ts's, its twin function for function (GROWN, grownHeld, grownTurn,
// grownClock, and kerrPull's terms of the growth); HOLE_GLSL of step_laws.ts joins this text above kerrHeld, which
// reads it, as kerrPull, kerrTurn and kerrClock of step_kerr.ts do

export const GROWN_GLSL = `  // The growth's push (H r_s / c)^2 while the body the step moves keeps its speed in a lone spinning hole's static
  // frame in a growing space, else 0: stepSpace sets it as a frame of a body opens (step_space_carry.ts), and Kerr's
  // pieces read it (kerrHeld, kerrPull, kerrTurn, kerrClock), so every other loop, which never sets it, keeps Kerr's
  float grownFrame = 0.0;

  // Kerr and de Sitter's metric (Carter 1968) at a body "at" from the hole, in its Schwarzschild radii, round a spin
  // of "spin" about the unit "axis", with the push grownFrame: x the radius, held no nearer than the sphere the grown
  // horizon takes at (s_spinCapture), y the cosine of its angle from the axis, z Delta_r = (r^2 + a^2)(1 - push r^2) -
  // r and w Delta_theta = 1 + push a^2 cos^2 theta. Kerr's Delta and 1 at push 0
  vec4 grownPlace (vec3 at, vec3 axis, float spin) {
    float a2 = 0.25 * spin * spin;
    float placed = length(at);
    float r = max(placed, s_spinCapture);
    float up = dot(at, axis) / placed;
    return vec4(r, up, (r * r + a2) * (1.0 - grownFrame * r * r) - r, 1.0 + grownFrame * a2 * up * up);
  }

  // A body's constants "at" from the hole moving at "w" in that frame (grownHeld of kerr_orbit.ts, which says why):
  // Xi E, Xi L, Carter's K and K - (Xi L - a Xi E)^2. Xi E solves the mass shell, its root (a F l + sqrt(A (Delta_theta
  // (r^4 w_r^2 + Delta_r Sigma) + Delta_r |x cross w|^2) - a^2 l^2 Delta_r (Delta_theta Sigma + F))) / A, l = Xi L, A =
  // Delta_theta (r^2 + a^2)^2 - Delta_r a^2 sin^2 theta and F = push (r^2 + a^2) Sigma + r, with no difference of near
  // numbers; K = (|x cross w|^2 + a^2 (Xi E)^2 sin^2 theta - 2 a Xi E l) / Delta_theta + a^2 cos^2 theta
  vec4 grownHeld (vec3 at, vec3 w, vec3 axis, float spin) {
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
  }

  // Its pull with the constants "held" (grownHeld's), as kerrPull's shares of Newton's G M / r^2: Kerr's with Xi E for
  // E, and V's terms of the spin and the growth, push a^2 (K (1 + cos^2 theta) - a^2 cos^4 theta) / (2 r^2), along the
  // radius and the axis. The growth's own push, H^2 r, is spunPull's, which no share of Relativity takes
  vec3 grownPull (vec3 at, vec3 axis, float spin, vec4 held) {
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
  }

  // Its turn with the constants "held", radians for each r_s / c of s (grownTurn of kerr_orbit.ts): x the turn of
  // space, omega = a F / A, for the time t the body keeps (Frame Drag's), y the rest of dphi / ds beyond the flat
  // layout's own (Relativity's)
  vec2 grownTurn (vec3 at, vec3 axis, float spin, vec4 held) {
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
  }

  // The pace of its clocks with the constants "held" (grownClock of kerr_orbit.ts): x its own against the camera's, a
  // clock at rest at the turnaround radius on the axis, Sigma Delta_r Delta_theta / ((Xi E A - a F Xi L) root(top))
  // (s_spinTop), the root of kerrLapse's at rest on the axis; y its own against s, Sigma / r^2
  vec2 grownClock (vec3 at, vec3 axis, float spin, vec4 held) {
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
    return vec2(sigma * place.z * place.w / ((big * held.x - a * frame * held.y) * sqrt(s_spinTop)), sigma / r2);
  }

`
