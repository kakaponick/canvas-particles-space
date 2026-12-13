// The traced disc, for the composite shader: discRay and discRadius of disc_trace.ts in GLSL ES 1.00, the
// same steps under the same names, so one is checked against the other. What each step is and why it is
// written the way it is, is told there; the comments here say only what the GPU adds.
//
// Round a hole that spins the same is discKerr, kerrDiscCrossings of disc_kerr.ts, and discShift is that of
// disc_trace.ts.
//
// It is pasted into the composite fragment shader after KERR_GLSL, whose kerrSin and kerrCos (series, good
// to float precision within a quarter turn) it takes in place of the GPU's own sin and cos, and whose kerrAim
// gives a spinning hole's ray its numbers, and after the lens (composite_lens.ts), whose traceRoots gives a
// ray that turns its roots with no arcsine of the GPU; the shader already has PI, nature's constants
// (CRITICAL_IMPACT, SHADOW_RADII) and carlsonRF. Every loop has a fixed count: DISC_MEANS steps of the chain of
// means, DISC_CROSSINGS crossings, DISC_KERR_STEPS steps of a spinning hole's ray.
import { DISC_COLD } from './disc_heat'
import { DISC_KERR_CROSSINGS, DISC_KERR_STEPS, DISC_KERR_STRIDE } from './disc_kerr'
import { DISC_CROSSINGS, DISC_MEANS } from './disc_trace'

// A thin disc's heat (discHeat), one text for the traced disc here and for matter in orbit and on the sheet in
// the field's step (LIGHT_GLSL of step_light.ts): each shader has SHADOW_RADII. The traced disc hands it a
// distance in Schwarzschild radii and a shadow SHADOW_RADII of them; each caller hands the disc's inner edge
// and the log2 of its hottest ring's flux, which the main thread works out when the edge changes
// (discHeatPeak in disc_heat.ts, where the law is told)
export const DISC_HEAT_GLSL = `  // Disc Heat: how hot the gas of a thin disc is at "dist" from a hole whose shadow is "shadow" across, in
  // doublings of the disc's hottest (0 there, below 0 everywhere else), for a disc whose inner edge, the last
  // stable orbit of its gas, is "last" Schwarzschild radii out (3 round a hole that does not spin, nearer for
  // a disc going round with a spin and farther for one against it: kerr_orbit.ts, lastOrbit) and whose
  // hottest ring's flux is 2^peak. Novikov and Thorne's disc, its flux in Page and Thorne's closed form
  // (disc_heat.ts, discFlux): 0 at the inner edge, none from inside it, where the gas plunges with no torque
  // on it; the heat goes as the flux's fourth root. x is sqrt(r / M), a the spin of the equator's disc with
  // that inner edge, x1 the largest root of x^3 - 3 x + 2 a from the GPU's acos and cos with a step of
  // Newton's method after them, and the other two from it. discLogRest is ln(1 + y) - y (logRest)
  float discLogRest (float y) {
    if (abs(y) < 0.1) return y * y * (-0.5 + y * (1.0 / 3.0 + y * (-0.25 + y * (0.2 + y * (-1.0 / 6.0 + y * (1.0 / 7.0 + y * (-0.125 + y / 9.0)))))));
    return log(1.0 + y) - y;
  }

  float discHeat (float dist, float shadow, float last, float peak) {
    float x0 = sqrt(2.0 * last);
    float x = sqrt(2.0 * dist * SHADOW_RADII / shadow);
    if (x <= x0) return ${DISC_COLD.toFixed(1)};
    float a = clamp(x0 * (4.0 - sqrt(max(3.0 * x0 * x0 - 2.0, 0.0))) / 3.0, -1.0, 1.0);
    float x1 = 2.0 * cos(acos(-a) / 3.0);
    x1 -= (x1 * (x1 * x1 - 3.0) + 2.0 * a) / max(3.0 * x1 * x1 - 3.0, 1e-3);
    float spread = sqrt(max(12.0 - 3.0 * x1 * x1, 0.0));
    float x2 = 0.5 * (spread - x1);
    float x3 = -0.5 * (spread + x1);
    // The bracket as its rate at the edge, 0 there, times x - x0, and what each logarithm keeps past its first
    // order (logRest of disc_heat.ts), which floats keep near the edge
    float gap = x - x0;
    float edge = (x0 * x0 * x0 * x0 - 6.0 * x0 * x0 + 8.0 * a * x0 - 3.0 * a * a) / (x0 * (x0 * x0 * x0 - 3.0 * x0 + 2.0 * a));
    float bracket = edge * gap - 1.5 * a * discLogRest(gap / x0) - 0.5 * (
      (x1 - a) * discLogRest(gap / (x0 - x1)) + (x2 - a) * discLogRest(gap / (x0 - x2)) + (x3 - a) * discLogRest(gap / (x0 - x3)));
    float flux = bracket / (x * x * x * x * (x - x1) * (x - x2) * (x - x3));
    return max(0.25 * (log2(max(flux, 1e-30)) - peak), ${DISC_COLD.toFixed(1)});
  }`

// The shift of light from a disc's gas (discShift of disc_trace.ts), one text for the traced disc here and for
// the flows drawn as strokes (flowLight of line_shaders.ts), which hand it the photon the way their light leaves
export const DISC_SHIFT_GLSL = `  // The shift of light from a disc's gas "r" M from the hole, for a photon of angular momentum "ell" about the
  // orbit's axis and radial momentum "pr", round the equator's spin "a" along that axis whose last stable orbit
  // is at x0^2 M: a circular orbit outside it, the plunge inside (discShift)
  float discShift (float r, float ell, float pr, float a, float x0) {
    float x = sqrt(r);
    if (x >= x0) return x * sqrt(x * (x * x * x - 3.0 * x + 2.0 * a)) / (x * x * x + a - ell);
    float scale = x0 * sqrt(x0 * (x0 * x0 * x0 - 3.0 * x0 + 2.0 * a));
    float energy = (x0 * x0 * x0 - 2.0 * x0 + a) / scale;
    float turn = (x0 * x0 * x0 * x0 - 2.0 * a * x0 + a * a) / scale;
    float outer = 1.0 + sqrt(1.0 - a * a);
    float delta = (r - outer) * (r - a * a / outer);
    if (delta <= 0.0) return 0.0;
    float time = ((r * r + a * a + 2.0 * a * a / r) * energy - 2.0 * a * turn / r) / delta;
    float around = ((1.0 - 2.0 / r) * turn + 2.0 * a * energy / r) / delta;
    // R(r) of the plunge as r (1 - E^2)(r_ms - r)^3, 1 - E^2 = 2 / (3 r_ms): its triple root at the last orbit
    float edge = x0 * x0;
    float fall = -sqrt(max(r * 2.0 / (3.0 * edge) * (edge - r) * (edge - r) * (edge - r), 0.0)) / (r * r);
    return max(1.0 / (time - pr * fall - ell * around), 0.0);
  }`

export const DISC_GLSL = `
  const int DISC_MEANS = ${DISC_MEANS};
  const int DISC_CROSSINGS = ${DISC_CROSSINGS};

  // sn and cn of any argument, from the chain of means: whole half periods come off it first
  vec2 discJacobi (float t, float meanA[DISC_MEANS], float meanB[DISC_MEANS], float meanEnd) {
    float halfPeriod = PI / meanEnd;
    float halves = floor(t / halfPeriod + 0.5);
    float angle = meanEnd * (t - halfPeriod * halves);
    float sine = kerrSin(angle);
    float side = sine < 0.0 ? -1.0 : 1.0;
    float a = kerrCos(angle) / (side * max(abs(sine), 1e-20));
    float c = meanEnd * a;
    float dn = 1.0;
    for (int i = DISC_MEANS - 1; i >= 0; i--) {
      float b = meanA[i];
      a *= c;
      c *= dn;
      dn = (meanB[i] + a) / (b + a);
      a = c / b;
    }
    float sn = side / sqrt(c * c + 1.0);
    return vec2(sn, c * sn) * (mod(halves, 2.0) < 0.5 ? 1.0 : -1.0);
  }

  // The radii, in Schwarzschild radii, at which the ray that leaves the camera at "slope" (tan(theta / 2)
  // from the direction of the hole) crosses the equator, at phi0 and each half turn after it, and in "there"
  // 1 where it still is there (discRadius's 0 is 0 there), and in "rising" 1 where the light climbs out on its
  // way there to the camera, -1 where it falls (discRising). "u" is 1 / the camera's distance; "b" comes back
  // as the ray's impact parameter
  vec3 discRadii (float slope, float u, float phi0, out float b, out vec3 there, out vec3 rising) {
    float sine = 2.0 * slope / (1.0 + slope * slope);
    bool inward = slope < 1.0;
    b = max(sine / (u * sqrt(1.0 - u)), 0.0001);
    bool turns = b > CRITICAL_IMPACT;
    float u1;
    float scale;
    float complement;
    // A ray that turns: gamma, the angle it comes nearest at and the angle it is gone at
    float rate = 0.0;
    float start = 0.0;
    float end = 0.0;
    float lift = 0.0;
    if (turns) {
      float u2;
      float gap;
      traceRoots(b, u1, u2, gap);
      scale = u2 - u1;
      float away = 2.0 * sqrt(u2) * carlsonRF(vec3(-u1 * gap, scale * gap, (gap + u2) * scale));
      float cotangent = (1.0 - slope * slope) / (2.0 * slope);
      float left = u * u * (1.0 - u) * cotangent * cotangent / ((u - u1) * (u2 + gap - u));
      float near = 2.0 * sqrt(left) * carlsonRF(vec3((u - u1) * gap, scale * gap, (gap + left) * scale));
      start = inward ? near : -near;
      end = start + away;
      rate = 0.5 * sqrt(gap + scale);
      complement = gap / (gap + scale);
    } else {
      float x = 13.5 / (b * b) - 1.0;
      float grown = pow(x + sqrt((13.5 / (b * b) - 2.0) * (x + 1.0)), 1.0 / 3.0);
      u1 = (1.0 - grown - 1.0 / grown) / 3.0;
      scale = sqrt(u1 * (3.0 * u1 - 2.0));
      lift = 0.5 * (1.0 - 3.0 * u1);
      complement = 0.25 * (1.0 - u1) * (-3.0 * u1 - 1.0) / (2.0 * scale * (scale + lift));
    }
    float meanA[DISC_MEANS];
    float meanB[DISC_MEANS];
    float a = 1.0;
    float c = 1.0;
    float k = complement;
    for (int i = 0; i < DISC_MEANS; i++) {
      meanA[i] = a;
      k = sqrt(k);
      meanB[i] = k;
      c = 0.5 * (a + k);
      k *= a;
      a = c;
    }
    float meanEnd = c;
    float quarter = 0.5 * PI / meanEnd;
    if (!turns) {
      // w at the camera, and the rate w runs at: sqrt(A), against phi as the ray goes in or climbs out
      float d = u - u1;
      float cosAm = (scale - d) / (scale + d);
      float sinAm = 2.0 * sqrt(scale * d) / (scale + d);
      float part = sinAm * carlsonRF(vec3(cosAm * cosAm, complement + (1.0 - complement) * cosAm * cosAm, 1.0));
      start = cosAm >= 0.0 ? part : 2.0 * quarter - part;
      end = 2.0 * quarter;
      rate = sqrt(scale) * (inward ? 1.0 : -1.0);
    }
    // The radius is worked out whether or not the ray is still there, and "there" says which it is: the map
    // is then read the same way by every pixel, so the GPU can tell how far apart its neighbours read it and
    // take the level of detail that fits
    vec3 radii = vec3(0.0);
    there = vec3(0.0);
    rising = vec3(0.0);
    for (int i = 0; i < DISC_CROSSINGS; i++) {
      float phi = phi0 + float(i) * PI;
      rising[i] = (turns ? phi < start : inward) ? 1.0 : -1.0;
      float inverse;
      bool still;
      // One call of discJacobi, on the argument the ray's kind takes: the compiler writes a call out where it
      // stands, and this loop out for each crossing, and two calls took the traced disc's cold compile 5% longer
      // (docs/composite_cost.md, "The traced disc's variant")
      float w = start + rate * phi;
      vec2 jacobi = discJacobi(turns ? quarter - rate * (phi - start) : w, meanA, meanB, meanEnd);
      if (turns) {
        float sn = jacobi.x;
        inverse = u1 + scale * sn * sn;
        still = phi < end && inverse > 0.0;
      } else {
        float cn = jacobi.y;
        inverse = u1 + scale * (1.0 - cn) / max(1.0 + cn, 1e-20);
        still = w < end && w > 0.0 && (inward ? inverse <= 1.0 : inverse > 0.0);
      }
      radii[i] = 1.0 / max(inverse, 1e-6);
      there[i] = still ? 1.0 : 0.0;
    }
    return radii;
  }

${DISC_SHIFT_GLSL}

  const int DISC_KERR_STEPS = ${DISC_KERR_STEPS};
  const float DISC_KERR_STRIDE = ${DISC_KERR_STRIDE};

  // The rates of the ray's u and du/dtau, its point n and velocity w on the unit sphere and its drag, per unit
  // of Mino time (discRates of disc_kerr.ts): ray = (eta + lambda^2, a, lambda), poly = R / r^4's (square,
  // cube, fourth)
  void discRates (vec2 uv, vec3 n, vec3 w, vec3 ray, vec3 poly, out vec2 duv, out vec3 dn, out vec3 dw, out float dd) {
    float u = uv.x;
    float a2 = ray.y * ray.y;
    float pull = a2 * n.z;
    duv = vec2(uv.y, u * (poly.x + u * (1.5 * poly.y + 2.0 * poly.z * u)));
    dn = w;
    dw = -(ray.x + 2.0 * pull * n.z) * n + vec3(0.0, 0.0, pull);
    dd = ray.y * u * (2.0 - ray.y * ray.z * u) / max(1.0 - 2.0 * u + a2 * u * u, 1e-4);
  }

  // Hermite's cubic through y0 and y1 with rates d0 and d1 over a step h, at the share s of it, and its rate per
  // unit of that share
  float discHermite (float y0, float d0, float y1, float d1, float h, float s) {
    float s2 = s * s;
    float s3 = s2 * s;
    return (2.0 * s3 - 3.0 * s2 + 1.0) * y0 + (s3 - 2.0 * s2 + s) * h * d0 + (-2.0 * s3 + 3.0 * s2) * y1 + (s3 - s2) * h * d1;
  }

  float discHermiteRate (float y0, float d0, float y1, float d1, float h, float s) {
    float s2 = s * s;
    return (6.0 * s2 - 6.0 * s) * y0 + (3.0 * s2 - 4.0 * s + 1.0) * h * d0 + (-6.0 * s2 + 6.0 * s) * y1 + (3.0 * s2 - 2.0 * s) * h * d1;
  }

  // The crossings of the plane square to "normal" (kerrRoll's frame) by the ray of the pixel psi, chi (each as
  // sine and cosine) of the camera hole = (spin, cos(incl), sin(incl), u), nearest the camera first
  // (kerrDiscCrossings of disc_kerr.ts): the radii in M and "there", each place on the unit sphere, and the
  // photon's angular momentum about the disc's axis and its p_r as it travels forward. A crossing is kept in
  // its own variables, chosen by the count found so far, which an index of the card's ES 1.00 may not be
  void discKerr (vec2 psi, vec2 chi, vec4 hole, vec3 normal, out vec3 radii, out vec3 there, out vec3 place0,
                 out vec3 place1, out vec3 place2, out vec3 momentum, out vec3 climb) {
    float a = hole.x;
    float a2 = a * a;
    float ci = hole.y;
    float si = max(hole.z, 1e-5);
    float radial;
    vec4 aim = kerrAim(psi, chi, a, ci, si, hole.w, radial);
    float lambda = aim.x;
    float eta = aim.y;
    vec3 ray = vec3(eta + lambda * lambda, a, lambda);
    vec3 poly = vec3(a2 - lambda * lambda - eta, 2.0 * (eta + (lambda - a) * (lambda - a)), -a2 * eta);
    float reach = 1.0 / (1.0 + sqrt(1.0 - a2));
    float near = 0.5 * hole.w;
    vec2 uv = vec2(near, (psi.y < 0.0 ? -1.0 : 1.0) * sqrt(radial) * near * near);
    vec3 n = vec3(si, 0.0, ci);
    vec3 w = vec3(-aim.w * ci, -aim.z, aim.w * si);
    float drag = 0.0;
    radii = vec3(0.0);
    there = vec3(0.0);
    place0 = vec3(0.0);
    place1 = vec3(0.0);
    place2 = vec3(0.0);
    momentum = vec3(0.0);
    climb = vec3(0.0);
    int found = 0;
    vec2 duv;
    vec3 dn;
    vec3 dw;
    float dd;
    discRates(uv, n, w, ray, poly, duv, dn, dw, dd);
    for (int i = 0; i < DISC_KERR_STEPS; i++) {
      vec2 uv0 = uv;
      vec3 n0 = n;
      vec3 w0 = w;
      float drag0 = drag;
      vec2 duv0 = duv;
      vec3 dn0 = dn;
      vec3 dw0 = dw;
      float dd0 = dd;
      float fall = uv.y * uv.y / (reach * reach);
      float out2 = uv.y < 0.0 ? uv.y * uv.y / (uv.x * uv.x) : 0.0;
      float h = DISC_KERR_STRIDE / sqrt(ray.x + a2 + dd * dd + fall + out2);
      vec2 sumUV = duv;
      vec3 sumN = dn;
      vec3 sumW = dw;
      float sumD = dd;
      discRates(uv0 + 0.5 * h * duv, n0 + 0.5 * h * dn, w0 + 0.5 * h * dw, ray, poly, duv, dn, dw, dd);
      sumUV += 2.0 * duv;
      sumN += 2.0 * dn;
      sumW += 2.0 * dw;
      sumD += 2.0 * dd;
      discRates(uv0 + 0.5 * h * duv, n0 + 0.5 * h * dn, w0 + 0.5 * h * dw, ray, poly, duv, dn, dw, dd);
      sumUV += 2.0 * duv;
      sumN += 2.0 * dn;
      sumW += 2.0 * dw;
      sumD += 2.0 * dd;
      discRates(uv0 + h * duv, n0 + h * dn, w0 + h * dw, ray, poly, duv, dn, dw, dd);
      uv = uv0 + h / 6.0 * (sumUV + duv);
      n = n0 + h / 6.0 * (sumN + dn);
      w = w0 + h / 6.0 * (sumW + dw);
      drag = drag0 + h / 6.0 * (sumD + dd);
      discRates(uv, n, w, ray, poly, duv, dn, dw, dd);
      // The disc's axis turned with the drag, so the height is the point's own
      vec2 turned0 = vec2(normal.x * cos(drag0) - normal.y * sin(drag0), normal.x * sin(drag0) + normal.y * cos(drag0));
      vec2 turned1 = vec2(normal.x * cos(drag) - normal.y * sin(drag), normal.x * sin(drag) + normal.y * cos(drag));
      float h0 = dot(n0, vec3(turned0, normal.z));
      float h1 = dot(n, vec3(turned1, normal.z));
      float d0 = dot(dn0, vec3(turned0, normal.z)) + dd0 * (n0.y * turned0.x - n0.x * turned0.y);
      float d1 = dot(dn, vec3(turned1, normal.z)) + dd * (n.y * turned1.x - n.x * turned1.y);
      if (found < ${DISC_KERR_CROSSINGS} && h0 * h1 < 0.0) {
        float s = h0 / (h0 - h1);
        for (int k = 0; k < 3; k++) {
          float slope = discHermiteRate(h0, d0, h1, d1, h, s);
          if (slope != 0.0) s = clamp(s - discHermite(h0, d0, h1, d1, h, s) / slope, 0.0, 1.0);
        }
        float uc = discHermite(uv0.x, duv0.x, uv.x, duv.x, h, s);
        // du/dtau from Q(u) there, its sign the cubic's
        float vc = (discHermiteRate(uv0.x, duv0.x, uv.x, duv.x, h, s) < 0.0 ? -1.0 : 1.0) * sqrt(max(1.0 + uc * uc * (poly.x + uc * (poly.y + uc * poly.z)), 0.0));
        float dragC = discHermite(drag0, dd0, drag, dd, h, s);
        vec3 p = normalize(vec3(
          discHermite(n0.x, dn0.x, n.x, dn.x, h, s),
          discHermite(n0.y, dn0.y, n.y, dn.y, h, s),
          discHermite(n0.z, dn0.z, n.z, dn.z, h, s)));
        vec3 spun = mix(cross(n0, w0), cross(n, w), s);
        float cd = cos(dragC);
        float sd = sin(dragC);
        float about = -dot(spun, vec3(normal.x * cd - normal.y * sd, normal.x * sd + normal.y * cd, normal.z));
        vec3 place = vec3(p.x * cd + p.y * sd, -p.x * sd + p.y * cd, p.z);
        float onIt = uc > 0.0 && uc < reach ? 1.0 : 0.0;
        float radius = onIt / max(uc, 1e-6);
        float pr = vc / max(1.0 - 2.0 * uc + a2 * uc * uc, 1e-4);
        if (found == 0) {
          radii.x = radius;
          there.x = onIt;
          place0 = place;
          momentum.x = about;
          climb.x = pr;
        } else if (found == 1) {
          radii.y = radius;
          there.y = onIt;
          place1 = place;
          momentum.y = about;
          climb.y = pr;
        } else {
          radii.z = radius;
          there.z = onIt;
          place2 = place;
          momentum.z = about;
          climb.z = pr;
        }
        found++;
      }
      if (uv.x >= reach || uv.x <= 0.0 || found >= ${DISC_KERR_CROSSINGS}) break;
    }
  }

${DISC_HEAT_GLSL}
`
