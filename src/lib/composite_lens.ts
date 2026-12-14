// The composite pass's lens: where the ray through a pixel comes from once the holes have bent it. The
// second hole's bend, the Ray Traced sweep round a hole that does not spin and the ray past one that does
// (kerr_glsl.ts). composite_shader.ts joins these into the pass's fragment shader; the laws are in
// docs/scene.md, "The lens"

import { KERR_GLSL } from './kerr_glsl'
import { RING_BEND_GLSL } from './ring_modes'
import type { UniformRows } from './uniform_rows'

// The lens's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const LENS_ROWS = {
  // Ray Traced lens: 1 / the camera's distance in Schwarzschild radii (0 = no lens), pixels of 2 tan(angle /
  // 2) from the hole, share of the bend shown
  trace: ['camera', 'scale', 'share', ''],
  // The camera that moves with the growth (F41): the hole's growth H r_s / c (0 = a static camera, no growth, a
  // shrinking space, a spin or a pair) and 1 / the growth's own horizon in its r_s (growthHorizon of lens_trace.ts)
  traceGrowth: ['growth', 'horizon'],
  // The hole's spin a/M (0 = none), cosine and sine of its axis's angle to the line to the camera, turn of
  // the axis on screen from up toward the left
  spin: ['a', 'cos', 'sin', 'turn'],
  // The second hole's lens: the radius it pulls no harder inside, in its shadow's radii
  companionLens: ['core', ''],
  // Two holes at different depths: the share of the second one's bend the first is seen through (the second
  // the nearer), the share of the first one's bend the second is seen through (the second the farther), which
  // stands in front (-1 the first .. 1 the second); zeros side by side
  pairDepth: ['throughSecond', 'throughMain', 'nearer']
} as const satisfies UniformRows

// The lens's camera as the pass knows it, declared before the sky's text, which reads the bent ray
export const LENS_GLOBALS = `  // The direction the bent ray comes from, in the camera's frame, and 1 where the camera's picture cannot hold
  // it (90 degrees and more off its axis), where the sky is read along it rather than at a point of the picture
  vec3 lensLook;
  float lensBehind;`

export const LENS_GLSL = `  // The scene's camera, which the lens sees through (D2 of docs/physics_plan.md): the sky's (skyRay), its
  // centre u_skyLens_centre and focal length u_skyLens_focal, CSS pixels. A point of the picture, device
  // pixels, as a direction in the camera's frame, x to the right and y down
  vec3 cameraRay (vec2 devicePx) {
    return vec3(devicePx / u_pixelRatio - u_skyLens_centre, u_skyLens_focal);
  }

  // A point of the picture, device pixels, on the plane square to the hole's direction (u_holeAhead), device
  // pixels from the hole
  vec2 seenFromHole (vec2 devicePx) {
    vec3 ray = cameraRay(devicePx);
    return u_skyLens_focal * u_pixelRatio * vec2(dot(ray, u_holeRight), dot(ray, u_holeDown)) / max(dot(ray, u_holeAhead), 0.0001);
  }

  // The sine and cosine of a point of the picture's angle from the hole's direction, 0 to pi
  vec2 holeAngle (vec2 devicePx) {
    vec3 ray = cameraRay(devicePx);
    vec2 across = vec2(dot(ray, u_holeRight), dot(ray, u_holeDown));
    return vec2(length(across), dot(ray, u_holeAhead)) / length(ray);
  }

  // The point of the picture, device pixels, a direction in the camera's frame is seen at; one past what the
  // picture holds is taken TRACE_FAR focal lengths out along its way across the picture, and read on the sky
  // by its direction (lensBehind)
  vec2 cameraPoint (vec3 look) {
    float across = length(look.xy);
    float ahead = max(look.z, across / TRACE_FAR);
    lensLook = look;
    lensBehind = look.z < ahead ? 1.0 : 0.0;
    return (u_skyLens_centre + u_skyLens_focal * look.xy / max(ahead, 0.000001)) * u_pixelRatio;
  }

  // The same of the second hole (D6, 10.12.2026): a point of the picture, device pixels, on the plane square
  // to its direction (u_companionAhead), device pixels from it, where its shadow, its ring, its grid and its
  // bend are measured as the main hole's are, so one off the camera's axis is drawn as a perspective camera
  // draws a sphere there, longer along the way from the frame's middle than across it
  vec2 seenFromCompanion (vec2 devicePx) {
    vec3 ray = cameraRay(devicePx);
    return u_skyLens_focal * u_pixelRatio * vec2(dot(ray, u_companionRight), dot(ray, u_companionDown)) / max(dot(ray, u_companionAhead), 0.0001);
  }

  // The point of the picture, device pixels, at which a point of that plane is seen
  vec2 companionPoint (vec2 place) {
    vec3 look = u_companionAhead + (place.x * u_companionRight + place.y * u_companionDown) / (u_skyLens_focal * u_pixelRatio);
    return (u_skyLens_centre + u_skyLens_focal * look.xy / max(look.z, 0.000001)) * u_pixelRatio;
  }

  // Where the second black hole moves the ray seen at a point of its plane: in towards it by E^2 / r, as a
  // point mass does, held in at Lens Core of its shadow's radius. E is the ray's ring from where it stands
  // (B1), so the ring stands right; the strong-field bend near its shadow, its higher images and the bend's
  // next term are left out, with no yes: G2 of docs/physics_plan.md repairs it, tracing each body's lens as
  // the main one's is
  vec2 companionBend (vec2 fromCompanion) {
    float closest = u_companionLens_core * u_companion_radius;
    return -fromCompanion * (u_companion_einstein * u_companion_einstein / max(dot(fromCompanion, fromCompanion), closest * closest));
  }

  // How far on the picture, device pixels, the second hole's bend moves the ray seen at the point seen of the
  // picture, which is fromCompanion on its plane: the bend on the plane, carried back through the camera. A
  // hundred focal lengths out, 89.4 degrees from the hole, the bend moves the ray by some 1e-5 of a pixel, and
  // from 90 degrees on the plane holds no point (seenFromCompanion takes its depth no nearer than 0.0001), so
  // there it moves nothing
  vec2 companionMoved (vec2 fromCompanion, vec2 seen) {
    float reach = 100.0 * u_skyLens_focal * u_pixelRatio;
    if (dot(fromCompanion, fromCompanion) > reach * reach) return vec2(0.0);
    return companionPoint(fromCompanion + companionBend(fromCompanion)) - seen;
  }

  // The direction (sine and cosine from the hole's) at which a static camera 1 / u r_s from a still hole growing at g
  // would see the path the camera that moves with the growth there sees at psi: comovingRay of lens_trace.ts, s sin,
  // g / u + s cos, s = sqrt(1 - u); psi itself at no growth (F41). The traced disc, the Horizon Grid and a ringing
  // hole's bend follow that path as the static camera's
  vec2 comovingStill (vec2 psi, float u, float g) {
    if (g <= 0.0) return psi;
    float s = sqrt(1.0 - u);
    vec2 still = vec2(s * psi.x, g / u + s * psi.y);
    return still / max(length(still), 0.000001);
  }

${RING_BEND_GLSL}

  // The way a ray escapes, look in the camera's frame, turned by weight of the bend a ringing hole's
  // quadrupole gives it (ringBend): toward the hole's direction within its plane, and across that plane. The
  // quadrupole comes in the camera's right, down and ahead and is read in the hole's own frame
  vec3 ringBent (vec3 look, vec2 psi, vec2 side, float weight) {
    // I's rows, and I times each of the hole's own directions
    vec3 Ix = vec3(u_ringBend_xx, u_ringBendRest_xy, u_ringBendRest_xz);
    vec3 Iy = vec3(u_ringBendRest_xy, u_ringBend_yy, u_ringBendRest_yz);
    vec3 Iz = vec3(u_ringBendRest_xz, u_ringBendRest_yz, u_ringBend_zz);
    vec3 Ir = vec3(dot(Ix, u_holeRight), dot(Iy, u_holeRight), dot(Iz, u_holeRight));
    vec3 Id = vec3(dot(Ix, u_holeDown), dot(Iy, u_holeDown), dot(Iz, u_holeDown));
    vec3 Ia = vec3(dot(Ix, u_holeAhead), dot(Iy, u_holeAhead), dot(Iz, u_holeAhead));
    vec2 turn = weight * ringBend(comovingStill(psi, u_trace_camera, u_traceGrowth_growth), u_trace_camera, side, vec3(dot(Ir, u_holeRight), dot(Id, u_holeDown), dot(Ia, u_holeAhead)),
      vec3(dot(Ir, u_holeDown), dot(Ir, u_holeAhead), dot(Id, u_holeAhead)));
    vec3 outward = side.x * u_holeRight + side.y * u_holeDown;
    vec3 across = side.x * u_holeDown - side.y * u_holeRight;
    float outPart = dot(look, outward);
    float aheadPart = dot(look, u_holeAhead);
    vec3 away = (aheadPart * outward - outPart * u_holeAhead) / max(length(vec2(outPart, aheadPart)), 0.000001);
    return normalize(look - turn.x * away + turn.y * across);
  }

  // Carlson's symmetric elliptic integral R_F(x, y, z), by duplication: seven steps hold to float precision
  // even beside the photon sphere, where it runs off to infinity
  float carlsonRF (vec3 v) {
    for (int i = 0; i < 7; i++) {
      vec3 root = sqrt(v);
      v = 0.25 * (v + root.x * (root.y + root.z) + root.y * root.z);
    }
    float mean = (v.x + v.y + v.z) / 3.0;
    vec3 d = 1.0 - v / mean;
    float e2 = d.x * d.y - d.z * d.z;
    float e3 = d.x * d.y * d.z;
    return (1.0 + (e2 / 24.0 - 0.1 - 3.0 * e3 / 44.0) * e2 + e3 / 14.0) / sqrt(mean);
  }

  // The ray past a spinning hole (kerr_glsl.ts): kerrRay(psi, chi, hole, out dir), and the arctangent, sine
  // and cosine to a float's last digits that the roots below are built on
  ${KERR_GLSL}

  // dphi/du of a ray climbing out through 1 / v
  float traceClimb (float b, float v) {
    return b / sqrt(1.0 - b * b * v * v * (1.0 - v));
  }

  // The roots u1 < 0 < u2 <= u3 of the orbit of a ray whose impact parameter b is above the photon sphere's,
  // as traceSweep in lens_trace.ts takes them from the angle 2 asin(b_c / b), with gap = u3 - u2. The GPU's
  // asin is a short polynomial good to 0.00007 (asin(0) is 0.0000675), which is the whole of that angle for a
  // ray that passes far from the hole; so, as in the Kerr ray, no inverse trigonometric function of the GPU
  // is used, nor its sin and cos. With beta = asin(b_c / b) / 3 and gamma = acos(b_c / b) / 3, which add up
  // to pi / 6: u1 = -4/3 sin(beta) sin(pi/6 + gamma), u2 = 4/3 sin(beta) cos(gamma) and gap = 4/sqrt(3)
  // sin(gamma) cos(gamma). beta is small far from the hole and gamma beside the photon sphere, so the smaller
  // of the two is kerrAtan of its half angle's tangent, each written as no difference, and the other pi / 6
  // less it, a twelfth of a turn at least; kerrSin and kerrCos (series) give the sines
  void traceRoots (float b, out float u1, out float u2, out float gap) {
    float root = sqrt((b - CRITICAL_IMPACT) * (b + CRITICAL_IMPACT));
    // tan(asin(b_c / b) / 2) and tan(acos(b_c / b) / 2)
    float halfAsin = CRITICAL_IMPACT / (b + root);
    float halfAcos = root / (b + CRITICAL_IMPACT);
    float least = 2.0 / 3.0 * kerrAtan(min(halfAsin, halfAcos));
    float beta = halfAsin < halfAcos ? least : PI / 6.0 - least;
    float gamma = halfAsin < halfAcos ? PI / 6.0 - least : least;
    float sinBeta = kerrSin(beta);
    float sinGamma = kerrSin(gamma);
    float cosGamma = kerrCos(gamma);
    u1 = -4.0 / 3.0 * sinBeta * (0.5 * cosGamma + 0.8660254 * sinGamma);
    u2 = 4.0 / 3.0 * sinBeta * cosGamma;
    gap = 2.3094011 * sinGamma * cosGamma;
  }

  // Radians a ray travels round a black hole that does not spin, from the camera at 1 / u Schwarzschild radii
  // until it is off to infinity, for a ray that leaves the camera theta from the direction of the hole,
  // handed as psi = (sin theta, cos theta). Its orbit obeys (du/dphi)^2 = 1/b^2 - u^2 + u^3; the roots
  // u1 < 0 < u2 <= u3 are written so that none is the small difference of two large numbers (traceRoots), and
  // u2 is the closest the ray comes. The same sweep, explained, is traceSweep in lens_trace.ts. A ray aimed
  // inside the photon sphere is taken just outside it: the shadow covers it. The angle comes as its sine and
  // cosine worked out from lengths, never through the GPU's sin and cos, which are good to some 1e-7 radians
  // whatever the angle: of the 2.65e-5 a ray just outside the shadow leaves at from a camera 100 000 r_s away,
  // 0.36%, which near the photon sphere's b moved the sweep by 0.2 radians
  float traceSweep (vec2 psi, float u) {
    float b = psi.x / (u * sqrt(1.0 - u));
    bool inward = psi.y > 0.0;
    if (inward) b = max(b, CRITICAL_IMPACT * 1.00001);
    if (b > CRITICAL_IMPACT) {
      float u1;
      float u2;
      float gap;
      traceRoots(b, u1, u2, gap);
      float spread = u2 - u1;
      float away = 2.0 * sqrt(u2) * carlsonRF(vec3(-u1 * gap, spread * gap, (gap + u2) * spread));
      // How far the ray still has to fall, u2 - u, from the orbit's equation at the camera rather than as a
      // difference: a ray leaving square to the hole is at its closest already, and the difference is lost
      // there in the rounding of floats
      float cotangent = psi.y / psi.x;
      float left = u * u * (1.0 - u) * cotangent * cotangent / ((u - u1) * (u2 + gap - u));
      float near = 2.0 * sqrt(left) * carlsonRF(vec3((u - u1) * gap, spread * gap, (gap + left) * spread));
      return away + (inward ? near : -near);
    }
    // Facing away from the hole below the photon sphere's b, the ray only climbs out: four Gauss-Legendre points
    return 0.5 * u * (0.3478548 * (traceClimb(b, u * 0.0694318) + traceClimb(b, u * 0.9305682)) +
      0.6521452 * (traceClimb(b, u * 0.3300095) + traceClimb(b, u * 0.6699905)));
  }

  // Radians a ray of b below the photon sphere's sweeps between 1 / "low" and 1 / "high" Schwarzschild radii, on
  // no turn: traceSweep's four Gauss-Legendre points over that span
  float traceSpan (float b, float low, float high) {
    float span = high - low;
    return 0.5 * span * (0.3478548 * (traceClimb(b, low + span * 0.0694318) + traceClimb(b, low + span * 0.9305682)) +
      0.6521452 * (traceClimb(b, low + span * 0.3300095) + traceClimb(b, low + span * 0.6699905)));
  }

  // The camera that moves with the growth (F41 of docs/physics_plan.md; comovingSweep in lens_trace.ts says why):
  // radians its ray at psi = (sin theta, cos theta) from the hole's direction sweeps round a still hole growing at
  // u_traceGrowth_growth, from the camera at 1 / u to its sky, the growth's horizon at 1 / u_traceGrowth_horizon.
  // Its path is Schwarzschild's of b' (Islam 1983), which leaves the camera at the static direction s sin(theta),
  // g D + s cos(theta) (comovingRay), Kottler's energy E = s + g D cos(theta). Over the roots of that path
  // (traceRoots), F(x) = the integral from 1 / x to the nearest point, 2 sqrt(u2 - x) R_F((x - u1) gap, spread gap,
  // (gap + u2 - x) spread), as traceSweep's "near"; the sweep is F(u) + F(h) for a ray that passes the hole inward,
  // F(h) - F(u) for one that leaves outward (the camera within the growth's horizon), F(u) - F(h) for E at or below
  // 0 (the camera past it, the ray reaching it from outside), which lens_trace.ts writes as traceSweep less the leg
  // from the horizon on. How far the ray still has to fall at the horizon, u2 - h, comes from the orbit's equation
  // there, (u2 - h)(h - u1)(u3 - h) = (E / L)^2, as at the camera, and never as a difference. Below the photon
  // sphere's b' the ray turns nowhere: its span by traceSpan
  float comovingSweep (vec2 psi, float u) {
    float g = u_traceGrowth_growth;
    float h = u_traceGrowth_horizon;
    float s = sqrt(1.0 - u);
    float away = g / u;
    vec2 seen = vec2(s * psi.x, away + s * psi.y);
    seen /= length(seen);
    float energy = s + away * psi.y;
    bool inward = energy > 0.0 && seen.y > 0.0;
    float b = seen.x / (u * s);
    // (E / L)^2, L = sin(theta) / u
    float rest = energy * u / max(psi.x, 0.000001);
    rest *= rest;
    // A ray aimed inside the photon sphere is taken just outside it, as traceSweep takes it: the shadow covers it
    if (inward && b <= CRITICAL_IMPACT * 1.00001) {
      b = CRITICAL_IMPACT * 1.00001;
      rest = max(1.0 / (b * b) - g * g, 0.0);
    }
    if (b > CRITICAL_IMPACT) {
      float u1;
      float u2;
      float gap;
      traceRoots(b, u1, u2, gap);
      float spread = u2 - u1;
      float leftHorizon = rest / ((h - u1) * (u2 + gap - h));
      float atHorizon = 2.0 * sqrt(leftHorizon) * carlsonRF(vec3((h - u1) * gap, spread * gap, (gap + leftHorizon) * spread));
      float cotangent = seen.y / seen.x;
      float left = u * u * (1.0 - u) * cotangent * cotangent / ((u - u1) * (u2 + gap - u));
      float atCamera = 2.0 * sqrt(left) * carlsonRF(vec3((u - u1) * gap, spread * gap, (gap + left) * spread));
      if (energy <= 0.0) return atCamera - atHorizon;
      return inward ? atCamera + atHorizon : atHorizon - atCamera;
    }
    return energy <= 0.0 ? traceSpan(b, u, h) : traceSpan(b, h, u);
  }`

// main: the ray bent by the main hole, then by the second
export const LENS_MAIN = `    // The ray reaches the first black hole where the nearer second one has bent it to
    samplePx += companionShift * u_pairDepth_throughSecond;
    vec2 beforeLens = samplePx;

    // The lens maps the background behind the hole into a ring of radius E, where the pull (E / r)^2 is 1,
    // which Light Absorption reads
    float bend = 0.0;
    if (u_einstein > 0.0 && u_trace_camera > 0.0) {
      // The ray through this pixel is followed round a black hole that does not spin, from the scene's camera,
      // and the scene is read from the direction it comes from, seen through the same camera. Inside the shadow
      // every ray falls in and the shadow covers it. The Einstein ring, the mirrored image inside it and the
      // thinner rings of light that went round the hole once or more all come out of the sweep
      float ratio = u_einstein / max(dist, 0.0001);
      bend = ratio * ratio;
      if (dist > shadowEdge) {
        // The pixel's angle from the hole: its place on the plane square to the hole's direction is F tan(theta),
        // its sine and cosine worked out from lengths, never through the GPU's own sin and cos (traceSweep). The
        // plane holds no place from 90 degrees on, where seenFromHole takes the ray's depth no nearer than
        // 0.0001, and a frame that reaches that far from a hole off its axis was bent there as if the ray stood
        // at 90: there the angle, 0 to pi, comes from the ray itself (holeAngle)
        float slope = dist / u_trace_scale;
        float theta = atan(slope);
        vec2 psi = vec2(slope, 1.0) / sqrt(1.0 + slope * slope);
        if (dot(cameraRay(beforeLens), u_holeAhead) <= 0.0001) {
          psi = holeAngle(beforeLens);
          theta = atan(psi.x, psi.y);
        }
        vec2 side = offset / max(length(offset), 0.0001);
        vec3 look;
        if (u_spin_a > 0.0) {
          // A spinning hole: the ray no longer keeps to one plane, so it is followed in both of the
          // camera's angles, chi measured from the axis's right toward its up, and the scene is read from
          // the direction it escapes to (kerrRayFrom). The angles go in and come out as sines and cosines
          // worked out from lengths, never through the GPU's own atan, sin and cos, which cost the ray a
          // hundred times its precision
          vec2 across = vec2(side.x, -side.y);
          vec2 axis = vec2(cos(u_spin_turn), sin(u_spin_turn));
          vec2 chi = vec2(across.y * axis.x - across.x * axis.y, across.x * axis.x + across.y * axis.y);
          vec3 escape;
          if (kerrRayFrom(psi, chi, vec4(u_spin_a, u_spin_cos, u_spin_sin, u_trace_camera), escape)) {
            // Forward along the hole's direction, and the sideways part turned back to the picture, whose y
            // runs down
            vec2 sideways = vec2(escape.x * axis.x - escape.y * axis.y, -(escape.x * axis.y + escape.y * axis.x));
            look = escape.z * u_holeAhead + sideways.x * u_holeRight + sideways.y * u_holeDown;
          } else {
            fallen = 1.0;
            look = u_holeAhead;
          }
          vec3 own = psi.y * u_holeAhead + psi.x * (side.x * u_holeRight + side.y * u_holeDown);
          look = mix(own, look, u_trace_share);
        } else {
          // The angle from the hole's direction the ray comes from, shown by Lens Formed's share of the bend: in a
          // growing space round a lone still hole by the camera that moves with the growth, its sky the growth's
          // horizon (F41)
          float sweep = u_traceGrowth_growth > 0.0 ? comovingSweep(psi, u_trace_camera) : traceSweep(psi, u_trace_camera);
          float cameFrom = mix(theta, PI - sweep, u_trace_share);
          look = cos(cameFrom) * u_holeAhead + sin(cameFrom) * (side.x * u_holeRight + side.y * u_holeDown);
        }
        // A ringing hole's quadrupole turns the way out further, by Lens Formed's share too, far from the shadow
        // (ringLet), unless the ray fell in
        if (ringLet > 0.0 && fallen == 0.0) look = ringBent(look, psi, side, ringLet * u_trace_share);
        samplePx = cameraPoint(look);
      }
    }

    // The second black hole bends the ray as a point mass does, on top of the first. Farther than the first,
    // it is seen where the first one's lens shows it, moved by the share of that lens's bend it lies behind;
    // nearer, its bend was worked out first and what the first was not seen through is added here. Each is
    // measured on the plane square to its direction (seenFromCompanion)
    float companionDist = 0.0;
    // Its shadow's edge in this direction: round, or the outline of its own spin, as the main hole's
    float companionEdge = u_companion_radius;
    vec2 fromCompanion = companionPlace;
    if (u_companion_radius > 0.0) {
      // Seen through the main hole's lens it is measured again where that lens shows it; else where main()
      // measured it
      vec2 seenAt = frag + (samplePx - beforeLens) * u_pairDepth_throughMain;
      if (u_pairDepth_throughMain > 0.0) fromCompanion = seenFromCompanion(seenAt);
      companionDist = length(fromCompanion);
      if (u_companionSpin_a > 0.0) {
        float around = (atan(-fromCompanion.y, fromCompanion.x) - u_companionSpin_turn) / (2.0 * PI);
        companionEdge *= texture2D(u_shadowShape, vec2(around + 0.5 / SHADOW_SAMPLES, 0.75)).r;
      }
      if (u_companion_einstein > 0.0) {
        if (u_pairDepth_throughSecond <= 0.0) companionShift = companionMoved(fromCompanion, seenAt);
        samplePx += companionShift * (1.0 - u_pairDepth_throughSecond);
      }
    }`

// main: the light the lens's pull takes round the shadow
export const ABSORB_MAIN = `    // Light is lost in proportion to the lens's pull. Subtracting takes faint light first, so a dark
    // zone opens around the shadow and grows with absorption, lens radius and falloff: a look, taken from the
    // screen's numbers, so the light is made them and back
    if (bend > 0.0 && u_lensingAbsorption > 0.0) color = screenLight(pow(color, vec3(1.0 / SCREEN_GAMMA)) - 0.5 * bend * u_lensingAbsorption);`
