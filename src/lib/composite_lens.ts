// The composite pass's lens, where the ray through a pixel comes from once the holes have bent it: the Ray Traced sweep
// round a hole that does not spin and the ray past one that does (kerr_glsl.ts), followed for each hole from the
// scene's camera (tracedLook). composite_shader.ts joins these into the fragment shader; laws: docs/scene.md, "The
// lens"

import { KERR_GLSL } from './kerr_glsl'
import { RING_BEND_GLSL } from './ring_modes'
import type { UniformRows } from './uniform_rows'

// The lens's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const LENS_ROWS = {
  // The sky's centre on the picture and the focal length the camera sees it through, then the radius of its
  // sphere, CSS pixels
  skyLens: ['centre.x', 'centre.y', 'focal', 'radius'],
  // Ray Traced lens: 1 / the camera's distance in Schwarzschild radii (0 = no lens), pixels of tan(angle) from the
  // hole, share of the bend shown
  trace: ['camera', 'scale', 'share', ''],
  // The camera that moves with the growth: the hole's H r_s / c (below 0 in a shrinking space; 0 = static: no growth, a
  // spin or a pair) and 1 / the growth's own horizon in its r_s (growthHorizon of lens_trace.ts)
  traceGrowth: ['growth', 'horizon'],
  // The hole's spin a/M (0 = none), cosine and sine of its axis's angle to the line to the camera, turn of
  // the axis on screen from up toward the left
  spin: ['a', 'cos', 'sin', 'turn'],
  // The second hole's lens, as the main one's trace: 1 / the camera's distance in its Schwarzschild radii, pixels
  // of tan(angle) from it, share of the bend shown
  companionTrace: ['camera', 'scale', 'share', ''],
  // Two holes, each seen through the other's rays: how far the farther stands behind the nearer over its own distance,
  // along the nearer's way, above 0 where the second is the nearer and below 0 where the first is; which one's shadow
  // covers the other's ring (-1 the first's .. 1 the second's); how far either side of its middle each one's numbers
  // below are read, tans, below 0 for the nearer
  pairDepth: ['behind', 'nearer', 'mainRoom', 'secondRoom'],
  // How the second's rays move the first (layBent of pair_sight.ts), by the tan of a pixel's angle from the second's
  // direction: the middle it is laid about, there how far it moves the place times that tan, its slope and its curve;
  // and how the first's rays move the second
  mainBent: ['middle', 'level', 'slope', 'curve'],
  secondBent: ['middle', 'level', 'slope', 'curve']
} as const satisfies UniformRows

// Declared before the sky's text, which reads the bent ray
export const LENS_GLOBALS = `  // The direction the bent ray comes from, in the camera's frame, and 1 where the camera's picture cannot hold
  // it (90 degrees and more off its axis), where the sky is read along it rather than at a point of the picture
  vec3 lensLook;
  float lensBehind;
  // 1 where the ray through the pixel fell into the second hole (companionMoved)
  float secondFell;`

export const LENS_GLSL = `  // The lens's pixel-to-ray rule, one text for every ray the composite follows from a camera (the lens, the
  // second hole's, the traced disc's discLight, a shadow's horizonAim, the ring's bend, the blast's echo): a pixel
  // "slope" focal lengths from a hole's direction, on the plane square to it, is seen at the angle of that tangent, psi
  // = (sin theta, cos theta) from lengths, never through the GPU's own sin and cos
  vec2 slopeAngle (float slope) {
    return vec2(slope, 1.0) / sqrt(1.0 + slope * slope);
  }

  // The pixel's way round a spinning hole's axis, chi = (sine, cosine) measured from the axis's right toward its
  // up: "side" its direction on the screen from the hole (y down), "axis" the cosine and sine of the axis's turn
  // on screen from up toward the left
  vec2 spinAngle (vec2 side, vec2 axis) {
    vec2 across = vec2(side.x, -side.y);
    return vec2(across.y * axis.x - across.x * axis.y, across.x * axis.x + across.y * axis.y);
  }

  // The scene's camera, the sky's (skyRay): centre u_skyLens_centre, focal length u_skyLens_focal, CSS pixels. A point
  // of the picture, device pixels, as a direction in the camera's frame, x right, y down
  vec3 cameraRay (vec2 devicePx) {
    return vec3(devicePx / u_pixelRatio - u_skyLens_centre, u_skyLens_focal);
  }

  // A point of the picture, device pixels, on the plane square to the hole's direction (u_holeAhead), device
  // pixels from the hole
  vec2 seenFromHole (vec2 devicePx) {
    vec3 ray = cameraRay(devicePx);
    return u_skyLens_focal * u_pixelRatio * vec2(dot(ray, u_holeRight), dot(ray, u_holeDown)) / max(dot(ray, u_holeAhead), 0.0001);
  }

  // The sine and cosine of a point of the picture's angle from a body's direction "ahead", 0 to pi, "right" and
  // "down" square to it
  vec2 bodyAngle (vec2 devicePx, vec3 ahead, vec3 right, vec3 down) {
    vec3 ray = cameraRay(devicePx);
    vec2 across = vec2(dot(ray, right), dot(ray, down));
    return vec2(length(across), dot(ray, ahead)) / length(ray);
  }

  // The point of the picture, device pixels, a direction in the camera's frame is seen at; one past what the
  // picture holds is taken TRACE_FAR focal lengths out along its way across the picture
  vec2 lookPoint (vec3 look) {
    float ahead = max(look.z, length(look.xy) / TRACE_FAR);
    return (u_skyLens_centre + u_skyLens_focal * look.xy / max(ahead, 0.000001)) * u_pixelRatio;
  }

  // The same, and the sky read by the direction itself where the picture cannot hold it (lensBehind)
  vec2 cameraPoint (vec3 look) {
    lensLook = look;
    lensBehind = look.z < length(look.xy) / TRACE_FAR ? 1.0 : 0.0;
    return lookPoint(look);
  }

  // seenFromHole for the second hole (u_companionAhead): its shadow, ring, grid and bend are measured there as the main
  // hole's are, so off the camera's axis it is drawn as a perspective camera draws a sphere, longer along the way from
  // the frame's middle than across it
  vec2 seenFromCompanion (vec2 devicePx) {
    vec3 ray = cameraRay(devicePx);
    return u_skyLens_focal * u_pixelRatio * vec2(dot(ray, u_companionRight), dot(ray, u_companionDown)) / max(dot(ray, u_companionAhead), 0.0001);
  }

  // How far, device pixels, the rays of the other hole of a pair move the light of a pixel "seen" from its place at the
  // depth of this one: the pixel "from" on the plane square to the other's direction (ahead, right and down), at the
  // tan s of its angle there, shows the place at s - P(s) / s, P as pair_sight.ts lays it about this hole ("bent",
  // read "room" either side). For the nearer of the two ("room" below 0) P falls as s^2 inside that, as the weak field's
  // does toward the direction of the one behind it: held as it stands there it showed the nearer a second time, small and
  // turned over, in the middle of the farther's shadow
  vec2 bentBeside (vec2 seen, vec2 from, vec3 ahead, vec3 right, vec3 down, vec4 bent, float room) {
    if (bent.y <= 0.0) return vec2(0.0);
    vec2 slope = from / (u_skyLens_focal * u_pixelRatio);
    float at = max(length(slope), 0.00001);
    float reach = abs(room);
    float off = clamp(at - bent.x, -reach, reach);
    float over = room < 0.0 ? max(at, bent.x - reach) : at;
    slope *= 1.0 - max(bent.y + off * (bent.z + off * bent.w), 0.0) / (over * over);
    return lookPoint(ahead + slope.x * right + slope.y * down) - seen;
  }

  // The same for the farther hole of the two, seen past the nearer one's own shadow too: beside its middle by the law
  // above, and past 1.6 times "room" by the ray traced round the nearer ("moved", how far it moves the sky's light),
  // times the share of the bend a place "behind" of its own distance behind the nearer takes, (z + sqrt(z^2 + b^2)) / 2
  // of that distance, b the pixel's way beside: there stand the farther's other images, thin along the nearer's shadow
  vec2 bentBehind (vec2 seen, vec2 from, vec3 ahead, vec3 right, vec3 down, vec4 bent, float room, vec2 moved, float behind) {
    float at = length(from) / (u_skyLens_focal * u_pixelRatio);
    float beside = at * (1.0 - behind);
    float past = smoothstep(1.0, 1.6, abs(at - bent.x) / max(room, 0.00001));
    vec2 far = moved * min(0.5 * (behind + sqrt(behind * behind + beside * beside)), 1.0);
    return past >= 1.0 ? far : mix(bentBeside(seen, from, ahead, right, down, bent, room), far, past);
  }

  // Where a static camera 1 / u r_s from a still hole growing at g would see the path the growth's moving camera there
  // sees at psi (sine and cosine from the hole's direction): comovingRay of lens_trace.ts, s sin, g / u + s cos, s =
  // sqrt(1 - u); psi at no growth. The traced disc, the Horizon Grid and a ringing hole's bend follow that path as the
  // static camera's
  vec2 comovingStill (vec2 psi, float u, float g) {
    if (g == 0.0) return psi;
    float s = sqrt(1.0 - u);
    vec2 still = vec2(s * psi.x, g / u + s * psi.y);
    return still / max(length(still), 0.000001);
  }

${RING_BEND_GLSL}

  // The escape direction look (camera's frame) turned by weight of a ringing hole's quadrupole bend (ringBend): toward
  // the hole's direction in the ray's plane, and across that plane. The quadrupole comes in the camera's right, down
  // and ahead and is read in the hole's frame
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

  // Carlson's R_F(x, y, z) by duplication: seven steps hold float precision even beside the photon sphere, where it
  // runs off to infinity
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

  // kerr_glsl.ts: kerrRay(psi, chi, hole, out dir) past a spinning hole, and the arctangent, sine and cosine to a
  // float's last digits the roots below are built on
  ${KERR_GLSL}

  // dphi/du of a ray climbing out through 1 / v
  float traceClimb (float b, float v) {
    return b / sqrt(1.0 - b * b * v * v * (1.0 - v));
  }

  // The roots u1 < 0 < u2 <= u3 of the orbit of a ray with b above the photon sphere's, and gap = u3 - u2, as
  // traceSweep in lens_trace.ts takes them from the angle 2 asin(b_c / b). The GPU's asin is a short polynomial good
  // only to 0.00007 (asin(0) is 0.0000675), an error as large as the whole of that angle for a ray far from the hole,
  // so, as in the Kerr ray, no inverse trigonometry of the GPU is used, nor its sin and cos. With beta = asin(b_c / b)
  // / 3 and gamma = acos(b_c / b) / 3, adding to pi / 6: u1 = -4/3 sin(beta) sin(pi/6 + gamma), u2 = 4/3 sin(beta)
  // cos(gamma), gap = 4/sqrt(3) sin(gamma) cos(gamma). beta is small far from the hole and gamma beside the photon
  // sphere, so the smaller of the two is kerrAtan of its half angle's tangent, each written as no difference, and the
  // other pi / 6 less it, at least pi / 12; kerrSin and kerrCos (series) give the sines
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

  // Radians a ray travels round a hole that does not spin, from the camera at 1 / u Schwarzschild radii to infinity,
  // for a ray leaving it theta from the hole's direction, psi = (sin theta, cos theta). Its orbit obeys (du/dphi)^2 =
  // 1/b^2 - u^2 + u^3; the roots u1 < 0 < u2 <= u3 are written so that none is a small difference of two large numbers
  // (traceRoots), and u2 is the closest the ray comes. Explained at traceSweep in lens_trace.ts. A ray aimed inside the
  // photon sphere is taken just outside it: the shadow covers it. psi is worked out from lengths, never through the
  // GPU's sin and cos, good to some 1e-7 radians whatever the angle: of the 2.65e-5 a ray just outside the shadow
  // leaves at from a camera 100 000 r_s away, 0.36%, which near the photon sphere's b would move the sweep by 0.2
  // radians
  float traceSweep (vec2 psi, float u) {
    float b = psi.x / (u * sqrt(1.0 - u));
    bool inward = psi.y > 0.0;
    // At the photon sphere's b the sweep's integral has no end: a ray at or inside it is taken a hair outside (1.00001
    // is precision's), under the shadow
    if (inward) b = max(b, CRITICAL_IMPACT * 1.00001);
    if (b > CRITICAL_IMPACT) {
      float u1;
      float u2;
      float gap;
      traceRoots(b, u1, u2, gap);
      float spread = u2 - u1;
      float away = 2.0 * sqrt(u2) * carlsonRF(vec3(-u1 * gap, spread * gap, (gap + u2) * spread));
      // u2 - u from the orbit's equation at the camera, not as a difference: a ray leaving square to the hole is at its
      // closest already, where the difference is lost in the rounding of floats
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

  // The camera that moves with the growth (comovingSweep in lens_trace.ts says why): radians its ray at psi = (sin
  // theta, cos theta) from the hole's direction sweeps round a still hole growing at u_traceGrowth_growth, from the
  // camera at 1 / u to its sky, the growth's horizon at 1 / u_traceGrowth_horizon. Its path is Schwarzschild's of b'
  // (Islam 1983), which leaves the camera at the static direction s sin(theta), g D + s cos(theta) (comovingRay),
  // Kottler's energy E = s + g D cos(theta). Over the roots of that path (traceRoots), F(x) = the integral from 1 / x
  // to the nearest point, 2 sqrt(u2 - x) R_F((x - u1) gap, spread gap, (gap + u2 - x) spread), as traceSweep's "near";
  // the sweep is F(u) + F(h) for a ray that passes the hole inward, F(h) - F(u) for one that leaves outward (the camera
  // within the growth's horizon), F(u) - F(h) for E at or below 0 (the camera past it, the ray reaching it from
  // outside), which lens_trace.ts writes as traceSweep less the leg from the horizon on. How far the ray still has to
  // fall at the horizon, u2 - h, comes from the orbit's equation there, (u2 - h)(h - u1)(u3 - h) = (E / L)^2, as at the
  // camera, and never as a difference. Below the photon sphere's b' the ray turns nowhere: its span by traceSpan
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
    // As in traceSweep, a ray aimed inside the photon sphere is taken just outside it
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
  }
  // The direction in the camera's frame a ray comes from once a hole has bent it: every body's lens is this law from
  // the scene's camera, that body's camera 1 / u of its Schwarzschild radii away. The ray leaves at psi = (sin theta,
  // cos theta) from the hole's direction "ahead", toward "side" on the plane square to it (right and down); "spin" is
  // the hole's a/M, the cosine and sine of its axis's angle to the line to the camera and the axis's turn on screen
  // from up toward the left; "growth" the hole's while the camera moves with the growth (0 for the static camera);
  // "share" Lens Formed's share of the bend. "fell" is made 1 where the ray falls in
  vec3 tracedLook (vec2 psi, float theta, vec2 side, vec3 ahead, vec3 right, vec3 down, vec4 spin, float u, float growth, float share, inout float fell) {
#ifdef SPUN
    if (spin.x > 0.0) {
      // A spinning hole: the ray leaves its plane, so it is followed in both of the camera's angles, chi measured from
      // the axis's right toward its up, and the scene is read from the direction it escapes to (kerrRayFrom). The
      // angles go in and come out as sines and cosines from lengths: the GPU's own atan, sin and cos would cost the ray
      // a hundred times its precision
      vec2 axis = vec2(cos(spin.w), sin(spin.w));
      vec2 chi = spinAngle(side, axis);
      vec3 escape;
      vec3 look = ahead;
      if (kerrRayFrom(psi, chi, vec4(spin.xyz, u), escape)) {
        // Forward along the hole's direction, the sideways part turned back to the picture (y down)
        vec2 sideways = vec2(escape.x * axis.x - escape.y * axis.y, -(escape.x * axis.y + escape.y * axis.x));
        look = escape.z * ahead + sideways.x * right + sideways.y * down;
      } else fell = 1.0;
      vec3 own = psi.y * ahead + psi.x * (side.x * right + side.y * down);
      return mix(own, look, share);
    }
#endif
    // The angle from the hole's direction the ray comes from. Round a lone still hole in a growing space, by the camera
    // that moves with the growth, its sky the growth's horizon; in a shrinking space (growth below 0), by the camera
    // that moves in with it, within that horizon
    float sweep = growth != 0.0 ? comovingSweep(psi, u) : traceSweep(psi, u);
    float cameFrom = mix(theta, PI - sweep, share);
    return cos(cameFrom) * ahead + sin(cameFrom) * (side.x * right + side.y * down);
  }

  // How far, device pixels, the second hole's lens moves the ray seen at the picture's point "seen", fromCompanion on
  // its plane (seenFromCompanion): followed round it as the main hole's is (tracedLook), with its own camera's distance
  // and spin, the sky read by direction where the bent ray leaves the picture. From 90 degrees on the plane holds no
  // place and the angle comes from the ray itself, as in the main lens. secondFell is made 1 where the ray falls in
  vec2 companionMoved (vec2 fromCompanion, vec2 seen) {
    float slope = length(fromCompanion) / u_companionTrace_scale;
    float theta = atan(slope);
    vec2 psi = slopeAngle(slope);
    if (dot(cameraRay(seen), u_companionAhead) <= 0.0001) {
      psi = bodyAngle(seen, u_companionAhead, u_companionRight, u_companionDown);
      theta = atan(psi.x, psi.y);
    }
    vec2 side = fromCompanion / max(length(fromCompanion), 0.0001);
    vec3 look = tracedLook(psi, theta, side, u_companionAhead, u_companionRight, u_companionDown,
      vec4(u_companionSpin_a, u_companionSpin_cos, u_companionSpin_sin, u_companionSpin_turn), u_companionTrace_camera, 0.0, u_companionTrace_share, secondFell);
    if (look.z < length(look.xy) / TRACE_FAR) {
      lensLook = look;
      lensBehind = 1.0;
    }
    return lookPoint(look) - seen;
  }`

// main: the ray bent by the main hole, then by the second
export const LENS_MAIN = `    // The ray reaches the first black hole where the second one's rays have it at that hole's depth
    samplePx += mainMoved;
    vec2 beforeLens = samplePx;

    // The lens maps the background behind the hole into a ring of radius E, where the pull (E / r)^2 is 1,
    // which Light Absorption reads
    float bend = 0.0;
    if (u_einstein > 0.0 && LENS_TRACED) {
      // tracedLook follows the ray, and the scene is read from the direction it comes from, through the same camera.
      // Inside the shadow every ray falls in, under the shadow. The Einstein ring, the mirrored image inside it and the
      // thinner rings of light that went round once or more all come out of the sweep
      float ratio = u_einstein / max(dist, 0.0001);
      bend = ratio * ratio;
      if (dist > shadowEdge) {
        // The pixel's angle from the hole: its place on the plane square to the hole's direction is F tan(theta), sine
        // and cosine from lengths, not the GPU's (traceSweep). From 90 degrees on the plane holds no place
        // (seenFromHole takes the ray's depth no nearer than 0.0001), and a frame reaching that far from a hole off its
        // axis would be bent as at 90: there the angle, 0 to pi, comes from the ray itself (bodyAngle)
        float slope = dist / u_trace_scale;
        float theta = atan(slope);
        vec2 psi = slopeAngle(slope);
        if (dot(cameraRay(beforeLens), u_holeAhead) <= 0.0001) {
          psi = bodyAngle(beforeLens, u_holeAhead, u_holeRight, u_holeDown);
          theta = atan(psi.x, psi.y);
        }
        vec2 side = offset / max(length(offset), 0.0001);
        vec3 look = tracedLook(psi, theta, side, u_holeAhead, u_holeRight, u_holeDown, vec4(u_spin_a, u_spin_cos, u_spin_sin, u_spin_turn),
          u_trace_camera, u_traceGrowth_growth, u_trace_share, fallen);
        // A ringing hole's quadrupole turns the way out further, by Lens Formed's share too, far from the shadow
        // (ringLet), unless the ray fell in
        if (ringLet > 0.0 && fallen == 0.0) look = ringBent(look, psi, side, ringLet * u_trace_share);
        samplePx = cameraPoint(look);
      }
    }

    // The second hole bends the ray on top of the first (companionMoved), each its whole bend of the sky's light.
    // Farther than the first, it is seen where the first's rays show it (bentBehind); nearer, it was measured and its
    // bend worked out before the first's. Each is measured on the plane square to its direction (seenFromCompanion)
    float companionDist = 0.0;
    float companionStep = px;
    // Its shadow's edge in this direction: round, or the outline of its own spin, as the main hole's (shadowEdgeOf)
    float companionEdge = u_companion_radius;
    vec2 fromCompanion = companionPlace;
    if (u_companion_radius > 0.0) {
      vec2 mainShift = samplePx - beforeLens;
      if (u_pairDepth_behind < 0.0) {
        vec2 seenAt = frag + bentBehind(frag, seenFromHole(frag), u_holeAhead, u_holeRight, u_holeDown, u_secondBent, u_pairDepth_secondRoom, mainShift, -u_pairDepth_behind);
        fromCompanion = seenFromCompanion(seenAt);
        if (u_companion_einstein > 0.0) companionShift = companionMoved(fromCompanion, seenAt);
      }
      companionDist = length(fromCompanion);
      companionEdge = shadowEdgeOf(fromCompanion, u_companion_radius, u_companionSpin_a, u_companionSpin_turn, 0.75);
      companionStep = max(px, length(vec2(dFdx(companionDist), dFdy(companionDist))));
      samplePx = frag + mainShift + companionShift;
    }`

// main: the light the lens's pull takes round the shadow
export const ABSORB_MAIN = `    // Light is lost in proportion to the lens's pull. Subtracting takes faint light first, so a dark
    // zone opens around the shadow and grows with absorption, lens radius and falloff: a look, taken in screen numbers,
    // so the light is converted to them and back
    if (bend > 0.0 && u_lensingAbsorption > 0.0) color = screenLight(pow(color, vec3(1.0 / SCREEN_GAMMA)) - 0.5 * bend * u_lensingAbsorption);`
