// The composite pass's lens: where the ray through a pixel comes from once the holes have bent it. The
// stylized lens, the second hole's bend, the Ray Traced sweep round a hole that does not spin and the ray
// past one that does (kerr_glsl.ts). composite_shader.ts joins these into the pass's fragment shader; the
// laws are in docs/scene.md, "The lens"

import { KERR_GLSL } from './kerr_glsl'
import type { UniformRows } from './uniform_rows'

// The lens's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const LENS_ROWS = {
  // Ray Traced lens: 1 / the camera's distance in Schwarzschild radii (0 = the stylized lens), pixels of 2
  // tan(angle / 2) from the hole, share of the bend shown
  trace: ['camera', 'scale', 'share', ''],
  // The hole's spin a/M (0 = none), cosine and sine of its axis's angle to the line to the camera, turn of
  // the axis on screen from up toward the left
  spin: ['a', 'cos', 'sin', 'turn'],
  // The second hole's lens: the radius it pulls no harder inside, in its shadow's radii; 0 a point mass .. 1 the stylized
  // lens
  companionLens: ['core', 'style'],
  // Two holes at different depths: the share of the second one's bend the first is seen through (the second
  // the nearer), the share of the first one's bend the second is seen through (the second the farther), which
  // stands in front (-1 the first .. 1 the second); zeros side by side
  pairDepth: ['throughSecond', 'throughMain', 'nearer']
} as const satisfies UniformRows

export const LENS_GLSL = `  // The stylized lens round a hole whose Einstein ring is einstein pixels: where it takes the ray seen at
  // rel from the hole, dist away as the lens measures it, and its pull there (bend)
  vec2 stylizedLens (vec2 rel, float dist, float einstein, out float bend) {
    float ratio = einstein / max(dist, 0.0001);
    bend = ratio * ratio;
    if (u_falloff != 2.0) bend *= pow(u_falloffPivot / max(dist, 0.0001), u_falloff - 2.0);
    bend = min(bend, u_maxBend);
    if (bend * dist * (1.0 + abs(u_swirl)) <= 0.01) return rel;
    // The original canvas scaled the picture around the hole by the cosine of the pull: a bubble whose
    // distortion dies off with the cube of the distance, rippling into nested rings inside the ring; a
    // power of the pull there (Bubble) keeps it nearer the ring and folds more rings, or spreads it.
    // A point mass, r * (1 - pull), bends rays far across the screen instead, and inside the ring it
    // turns negative: the ray comes from the other side of the hole, which is the mirrored second
    // image a real lens shows there. u_lensReach blends the two; both are zero at the ring, so the
    // ring stays where it is
    float wave = cos(0.5 * PI * (u_lensBubble == 1.0 ? bend : pow(bend, u_lensBubble)));
    vec2 lensed = rel * mix(wave, 1.0 - bend, u_lensReach);
    // Every ray at the ring comes from the single point right behind the hole, which would smear a
    // few pixels into a flat milky band. Rays stop short of that point, so the ring shows real detail
    float sourceRadius = length(lensed);
    float lensCore = u_lensCore * einstein;
    lensed *= sqrt(sourceRadius * sourceRadius + lensCore * lensCore) / max(sourceRadius, 0.0001);
    // The pull at the shadow's edge grows with the square of the lens radius. The twist follows it
    // only up to a limit, so a wider lens is a bigger bubble, not a tighter spiral
    float twist = u_swirl * min(bend, u_twistLimit);
    float c = cos(twist);
    float s = sin(twist);
    return vec2(c * lensed.x - s * lensed.y, s * lensed.x + c * lensed.y);
  }

  // Where the second black hole moves the ray seen at a point this far from it: in towards it by E^2 / r,
  // as a point mass does, held in at Lens Core of its shadow's radius; Lens Style blends in the stylized
  // lens's shape at its own Einstein ring
  vec2 companionBend (vec2 fromCompanion) {
    float closest = u_companionLens_core * u_companion_radius;
    vec2 shift = -fromCompanion * (u_companion_einstein * u_companion_einstein / max(dot(fromCompanion, fromCompanion), closest * closest));
    if (u_companionLens_style > 0.0) {
      float pull;
      shift = mix(shift, stylizedLens(fromCompanion, length(fromCompanion), u_companion_einstein, pull) - fromCompanion, u_companionLens_style);
    }
    return shift;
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
  // until it is off to infinity, for a ray that leaves the camera theta from the direction of the hole. Its
  // orbit obeys (du/dphi)^2 = 1/b^2 - u^2 + u^3; the roots u1 < 0 < u2 <= u3 are written so that none is the
  // small difference of two large numbers (traceRoots), and u2 is the closest the ray comes. The same sweep,
  // explained, is traceSweep in lens_trace.ts. A ray aimed inside the photon sphere is taken just outside it:
  // the shadow covers it
  float traceSweep (float theta, float u) {
    float b = sin(theta) / (u * sqrt(1.0 - u));
    bool inward = theta < 0.5 * PI;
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
      float cotangent = cos(theta) / sin(theta);
      float left = u * u * (1.0 - u) * cotangent * cotangent / ((u - u1) * (u2 + gap - u));
      float near = 2.0 * sqrt(left) * carlsonRF(vec3((u - u1) * gap, spread * gap, (gap + left) * spread));
      return away + (inward ? near : -near);
    }
    // Facing away from the hole below the photon sphere's b, the ray only climbs out: four Gauss-Legendre points
    return 0.5 * u * (0.3478548 * (traceClimb(b, u * 0.0694318) + traceClimb(b, u * 0.9305682)) +
      0.6521452 * (traceClimb(b, u * 0.3300095) + traceClimb(b, u * 0.6699905)));
  }`

// main: the ray bent by the main hole, then by the second
export const LENS_MAIN = `    // The ray reaches the first black hole where the nearer second one has bent it to
    samplePx += companionShift * u_pairDepth_throughSecond;
    vec2 beforeLens = samplePx;

    // The lens maps the background behind the hole into a ring of radius E, where the pull (E / r)^2
    // is 1. Falloff pivots around
    // u_falloffPivot: closer than that a higher power pulls harder. With the pivot a screen away the
    // lens and its dark zone grow with falloff; with the pivot at the ring only their shape changes
    float bend = 0.0;
    if (u_einstein > 0.0 && u_trace_camera > 0.0) {
      // Ray Traced: the ray through this pixel is followed round a black hole that does not spin, and the
      // scene is read from the direction it comes from, in the same stereographic projection. Inside the
      // shadow every ray falls in and the shadow covers it. The Einstein ring, the mirrored image inside it
      // and the thinner rings of light that went round the hole once or more all come out of the sweep
      float ratio = u_einstein / max(dist, 0.0001);
      bend = ratio * ratio;
      if (dist > shadowEdge) {
        float theta = 2.0 * atan(dist / u_trace_scale);
        if (u_spin_a > 0.0) {
          // A spinning hole: the ray no longer keeps to one plane, so it is followed in both of the
          // camera's angles, chi measured from the axis's right toward its up, and the scene is read from
          // the direction it escapes to (kerrRayFrom). The angles go in and come out as sines and cosines
          // worked out from lengths, never through the GPU's own atan, sin and cos, which cost the ray a
          // hundred times its precision
          float slope = dist / u_trace_scale;
          vec2 psi = vec2(2.0 * slope, 1.0 - slope * slope) / (1.0 + slope * slope);
          vec2 fromHole = samplePx - u_hole;
          vec2 across = vec2(fromHole.x, -fromHole.y) / max(length(fromHole), 0.0001);
          vec2 axis = vec2(cos(u_spin_turn), sin(u_spin_turn));
          vec2 chi = vec2(across.y * axis.x - across.x * axis.y, across.x * axis.x + across.y * axis.y);
          vec3 escape;
          vec2 source = vec2(0.0);
          if (kerrRayFrom(psi, chi, vec4(u_spin_a, u_spin_cos, u_spin_sin, u_trace_camera), escape)) {
            // tan(angle / 2) = sideways / (1 + forward), and the sideways part's own direction, turned back
            // to the screen, whose y runs down
            float reach = u_trace_scale * min(1.0 / max(1.0 + escape.z, 0.000001), TRACE_FAR / max(length(escape.xy), 0.000001));
            source = reach * vec2(escape.x * axis.x - escape.y * axis.y, -(escape.x * axis.y + escape.y * axis.x));
          } else {
            fallen = 1.0;
          }
          samplePx += (u_hole + source - samplePx) * u_trace_share;
        } else {
          float source = clamp(tan(0.5 * (PI - traceSweep(theta, u_trace_camera))), -TRACE_FAR, TRACE_FAR);
          samplePx += (samplePx - u_hole) * (u_trace_scale * source / dist - 1.0) * u_trace_share;
        }
      }
    } else if (u_einstein > 0.0) {
      samplePx = u_hole + stylizedLens(samplePx - u_hole, dist, u_einstein, bend);
    }

    // The second black hole bends the ray as a point mass does, on top of the first. Farther than the first,
    // it is seen where the first one's lens shows it, moved by the share of that lens's bend it lies behind;
    // nearer, its bend was worked out first and what the first was not seen through is added here
    float companionDist = 0.0;
    // Its shadow's edge in this direction: round, or the outline of its own spin, as the main hole's
    float companionEdge = u_companion_radius;
    vec2 fromCompanion = vec2(0.0);
    if (u_companion_radius > 0.0) {
      fromCompanion = frag + (samplePx - beforeLens) * u_pairDepth_throughMain - u_companion_centre;
      companionDist = length(fromCompanion);
      if (u_companionSpin_a > 0.0) {
        float around = (atan(-fromCompanion.y, fromCompanion.x) - u_companionSpin_turn) / (2.0 * PI);
        companionEdge *= texture2D(u_shadowShape, vec2(around + 0.5 / SHADOW_SAMPLES, 0.75)).r;
      }
      if (u_companion_einstein > 0.0) {
        if (u_pairDepth_throughSecond <= 0.0) companionShift = companionBend(fromCompanion);
        samplePx += companionShift * (1.0 - u_pairDepth_throughSecond);
      }
    }`

// main: the light the lens's pull takes round the shadow
export const ABSORB_MAIN = `    // Light is lost in proportion to the lens's pull. Subtracting takes faint light first, so a dark
    // zone opens around the shadow and grows with absorption, lens radius and falloff
    if (bend > 0.0 && u_absorption > 0.0) color = max(color - 0.5 * bend * u_absorption, 0.0);`
