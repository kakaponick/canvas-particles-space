// The text of a supernova's passes but its knots' (supernova_knots.ts): the noise its shapes are cut from, the maps
// laid once from it, and the march along each pixel's ray (supernova_pass.ts makes and draws them; supernova.ts gives
// the blast's numbers).
//
// - Three maps are laid once for a seed, none of them a frame's: a volume of turbulence that repeats
//   (supernovaVolumeFragment), a cube of how the forward shock's sheet is folded along each direction
//   (supernovaSheetFragment), and the knots.
// - The march (supernovaMarchFragment) follows the ray through the ejecta in their own speeds, where their shape
//   never changes, from the near side to the far one: the opaque fireball, whose surface is the depth its light
//   gets out from, the glow of the decays, the haze of the shocked gas, and the wind of a pulsar.
// - The shock's sheets are thinner than a step, so each step takes the sheet's light between its two ends whole, as
//   the integral of the sheet's own profile over the distance from the front it runs across. A sheet seen edge on
//   shines by the length of the ray in it, which draws the bright rim and every fold as a filament, as in the Veil.
// - What lies well past the ray's nearest point to the middle is written apart from the rest, so a hole's lens bends
//   the far part alone: a lens moves what it bends by how far behind it that lies, so gas beside a hole, no farther
//   behind it than some of its distance from it (BESIDE), is hardly moved and is drawn with the near part.

import { BLACK_BODY_GLSL } from './black_body'
import { FLASH_KELVIN } from './supernova'
import { declareRows, type UniformRows } from './uniform_rows'

/** Texels a side of the turbulence's volume and of a face of the sheets' cube */
export const SUPERNOVA_VOLUME = 128
export const SUPERNOVA_SHEETS = 1024

export const SUPERNOVA_ROWS = {
  // Where the picture's rays start: the camera's axis on the target, device pixels, the focal length, and the height
  snView: ['axis.x', 'axis.y', 'focal', 'height'],
  // The explosion's middle from the camera, in the scene's axes and the forward shock's radii, and that radius in pixels at the middle
  snPlace: ['x', 'y', 'z', 'pixels'],
  // The ejecta's free edge, the reverse shock, the contact with the swept gas, how old the shock is
  snShock: ['edge', 'reverse', 'contact', 'aged'],
  // The photosphere's speed, its heat, the ejecta's depth, the decays' glow
  snLight: ['photosphere', 'kelvin', 'depth', 'glow'],
  // 1 the star, 2 the blast; how far the star's breakout is, or how much of its own shape the blast has; the shocked
  // ejecta's light; the whole's brightness
  snStage: ['stage', 'grown', 'shocked', 'bright'],
  // How far the sheets fold, their light, the haze's, the ejecta's lumps
  snGas: ['folds', 'sheets', 'haze', 'lumps'],
  // A pulsar wind's light and reach, how lopsided the blast is, and the shocks' own time
  snWind: ['light', 'reach', 'lopsided', 'age']
} as const satisfies UniformRows

// The blast's shape by direction, as a multiple of the mean: stretched along one way, fuller on a side, and with it the
// reverse shock's, deeper where the blast met denser gas
export const SUPERNOVA_SHAPE_GLSL = `
  float shapeOf (vec3 way) {
    float a = dot(way, vec3(0.62, -0.58, 0.53));
    float b = dot(way, vec3(-0.35, -0.80, -0.49));
    float c = dot(way, vec3(0.86, 0.31, -0.41));
    return 1.0 + u_snWind_lopsided * (0.13 * (a * a - 0.33) + 0.07 * b - 0.06 * c * a + 0.035 * sin(5.0 * c + 3.0 * b));
  }
  float reverseOf (vec3 way) {
    float a = dot(way, vec3(0.24, 0.90, 0.36));
    float b = dot(way, vec3(-0.81, 0.17, 0.56));
    return u_snShock_reverse * (1.0 + u_snWind_lopsided * (0.10 * a - 0.07 * b * a + 0.05 * sin(4.0 * b - 2.0 * a)));
  }
`

// While the fireball is opaque nothing behind it is seen, so all of the gas is drawn with the near part: a hole's lens
// would lift the light of its hidden side round it, where nature's fireball is a billion times wider than its hole
export const SUPERNOVA_UNPARTED_GLSL = `
  float unparted () { return 2.0 * smoothstep(0.02, 0.30, u_snLight_photosphere); }
`

export const SUPERNOVA_VERTEX = `#version 300 es
  in vec2 a_position;
  void main () { gl_Position = vec4(a_position, 0.0, 1.0); }
`

// Random numbers from whole numbers (Jarzynski and Olano 2020, pcg4d), the same on every card, and gradient noise
// with its slope (Quilez), whose lattice repeats at "period" where one is given
export const SUPERNOVA_NOISE_GLSL = `
  uvec4 pcg (uvec4 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
    v ^= v >> 16u;
    v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
    return v;
  }
  vec4 chance (uvec4 v) { return vec4(pcg(v)) * 2.3283064365386963e-10; }
  vec3 slopeAt (ivec3 cell, int period, uint salt) {
    if (period > 0) cell = ((cell % period) + period) % period;
    return chance(uvec4(cell + 512, salt)).xyz * 2.0 - 1.0;
  }
  // (value, slope), the value within some 0.7 of 0
  vec4 noised (vec3 p, int period, uint salt) {
    ivec3 i = ivec3(floor(p));
    vec3 f = fract(p);
    vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec3 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
    vec3 ga = slopeAt(i, period, salt), gb = slopeAt(i + ivec3(1, 0, 0), period, salt);
    vec3 gc = slopeAt(i + ivec3(0, 1, 0), period, salt), gd = slopeAt(i + ivec3(1, 1, 0), period, salt);
    vec3 ge = slopeAt(i + ivec3(0, 0, 1), period, salt), gf = slopeAt(i + ivec3(1, 0, 1), period, salt);
    vec3 gg = slopeAt(i + ivec3(0, 1, 1), period, salt), gh = slopeAt(i + ivec3(1, 1, 1), period, salt);
    float va = dot(ga, f), vb = dot(gb, f - vec3(1, 0, 0)), vc = dot(gc, f - vec3(0, 1, 0)), vd = dot(gd, f - vec3(1, 1, 0));
    float ve = dot(ge, f - vec3(0, 0, 1)), vf = dot(gf, f - vec3(1, 0, 1)), vg = dot(gg, f - vec3(0, 1, 1)), vh = dot(gh, f - vec3(1, 1, 1));
    float k1 = vb - va, k2 = vc - va, k3 = ve - va, k4 = va - vb - vc + vd, k5 = va - vc - ve + vg, k6 = va - vb - ve + vf;
    float k7 = -va + vb + vc - vd + ve - vf - vg + vh;
    float v = va + u.x * k1 + u.y * k2 + u.z * k3 + u.x * u.y * k4 + u.y * u.z * k5 + u.z * u.x * k6 + u.x * u.y * u.z * k7;
    vec3 g = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.z * (ge - ga) + u.x * u.y * (ga - gb - gc + gd) + u.y * u.z * (ga - gc - ge + gg) +
      u.z * u.x * (ga - gb - ge + gf) + u.x * u.y * u.z * (-ga + gb + gc - gd + ge - gf - gg + gh) +
      du * (vec3(k1, k2, k3) + u.yzx * vec3(k4, k5, k6) + u.zxy * vec3(k6, k4, k5) + u.yzx * u.zxy * k7);
    return vec4(v, g);
  }
`

// The turbulence's volume, a slice a draw: two fields of five octaves from a quarter of the side down, one of their
// sheets (the mean of |noise|), and a fine one
export const supernovaVolumeFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform float u_slice;
  uniform float u_salt;
  out vec4 laid;
${SUPERNOVA_NOISE_GLSL}
  void main () {
    vec3 p = vec3(gl_FragCoord.xy, u_slice + 0.5) / ${SUPERNOVA_VOLUME}.0;
    uint salt = uint(u_salt);
    vec4 sum = vec4(0.0);
    float share = 0.5, total = 0.0;
    int cells = 4;
    for (int i = 0; i < 5; i++) {
      vec3 at = p * float(cells);
      sum.x += share * noised(at, cells, salt + uint(i)).x;
      sum.y += share * noised(at + 0.37, cells, salt + 17u + uint(i)).x;
      sum.z += share * abs(noised(at + 0.71, cells, salt + 31u + uint(i)).x);
      total += share;
      share *= 0.58;
      cells *= 2;
    }
    share = 0.5;
    float fineTotal = 0.0;
    cells = 16;
    for (int i = 0; i < 2; i++) {
      sum.w += share * noised(p * float(cells), cells, salt + 47u + uint(i)).x;
      fineTotal += share;
      share *= 0.6;
      cells *= 2;
    }
    laid = vec4(0.5 + 0.95 * sum.xy / total, 2.2 * sum.z / total, 0.5 + 0.9 * sum.w / fineTotal);
  }
`

// The forward shock's sheets by direction, a face of a cube a draw: how far two sheets stand out from the mean
// sphere, and how much gas each has met. A front lags where the gas is denser and shines brighter there
export const supernovaSheetFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform float u_slice;
  uniform float u_salt;
  out vec4 laid;
${SUPERNOVA_NOISE_GLSL}
  vec3 faceWay (vec2 at, int face) {
    if (face == 0) return vec3(1.0, -at.y, -at.x);
    if (face == 1) return vec3(-1.0, -at.y, at.x);
    if (face == 2) return vec3(at.x, 1.0, at.y);
    if (face == 3) return vec3(at.x, -1.0, -at.y);
    if (face == 4) return vec3(at.x, -at.y, 1.0);
    return vec3(-at.x, -at.y, -1.0);
  }
  float folds (vec3 way, float size, int octaves, float kept, uint salt) {
    float sum = 0.0, share = 1.0, total = 0.0;
    vec3 p = way * size;
    for (int i = 0; i < octaves; i++) {
      sum += share * noised(p, 0, salt + uint(i)).x;
      total += share;
      share *= kept;
      p = p * 2.03 + 5.1;
    }
    return sum / total * 1.6;
  }
  // Long folds: noise several times finer across a way than along it, the way turning with the bend of its place
  float ribbons (vec3 p, vec3 along, float size, int octaves, float kept, uint salt) {
    float sum = 0.0, share = 1.0, total = 0.0;
    for (int i = 0; i < octaves; i++) {
      vec3 q = p * size - along * dot(p * size, along) * 0.72;
      sum += share * noised(q, 0, salt + uint(i)).x;
      total += share;
      share *= kept;
      size *= 2.07;
      p += 0.31;
    }
    return sum / total * 1.6;
  }
  void main () {
    vec3 way = normalize(faceWay(2.0 * gl_FragCoord.xy / ${SUPERNOVA_SHEETS}.0 - 1.0, int(u_slice)));
    uint salt = uint(u_salt) + 101u;
    vec3 bent = way + 0.22 * vec3(folds(way, 2.3, 3, 0.5, salt + 1u), folds(way, 2.3, 3, 0.5, salt + 7u), folds(way, 2.3, 3, 0.5, salt + 13u));
    float broad = folds(way, 1.4, 2, 0.5, salt + 19u);
    float dents = abs(noised(bent * 4.3, 0, salt + 61u).x) * 1.5 + abs(noised(bent * 9.1, 0, salt + 67u).x) * 0.7;
    vec3 alongOne = normalize(noised(way * 0.9 + 2.0, 0, salt + 79u).yzw + 1e-3);
    float one = broad * 0.45 + 0.40 * (dents - 0.45) + 0.75 * ribbons(bent, alongOne, 4.2, 3, 0.34, salt + 23u);
    // The clouds it runs into: broad patches of them, each drawn out in threads along the folds
    float met = 0.72 * folds(way + 1.9, 1.7, 3, 0.55, salt + 37u) + 0.85 * ribbons(bent + 0.9, alongOne, 6.0, 4, 0.62, salt + 89u);
    // The old shock's two outermost sheets: wide swells, where it ran out into thin gas and hung back in thick, and long
    // low ripples on them, never a crumple, so each is seen edge on along long smooth lines
    vec3 slow = vec3(dot(way, vec3(0.36, 0.48, -0.80)), dot(way, vec3(-0.80, 0.60, 0.0)), dot(way, vec3(0.48, 0.64, 0.60))) + 0.16 * vec3(folds(way, 1.7, 2, 0.4, salt + 103u), folds(way, 1.7, 2, 0.4, salt + 107u), folds(way, 1.7, 2, 0.4, salt + 109u));
    float swell = 1.25 * folds(slow, 1.9, 2, 0.45, salt + 113u) + 0.55 * folds(slow, 3.7, 1, 0.5, salt + 127u);
    float outerOld = swell + 0.15 * folds(slow, 6.3, 2, 0.3, salt + 131u);
    float innerOld = 0.8 * swell + 0.75 * folds(slow, 2.7, 2, 0.4, salt + 137u) + 0.15 * folds(slow + 0.6, 5.7, 2, 0.3, salt + 139u) - 0.55;
    laid = vec4(one, smoothstep(-0.14, 0.68, met - 0.25 * one), outerOld, innerOld);
  }
`

/** The share of a ray's distance from the middle within which gas behind the middle still counts as beside it */
export const BESIDE = 0.8
const MARCH_STEPS = 48
const SHEET_STEPS = 48
// The steps the haze's march takes on each side of the middle
const HAZE_STEPS = 28

export const supernovaMarchFragment = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler3D;
  precision highp samplerCube;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
${declareRows(SUPERNOVA_ROWS)}
  uniform vec3 u_snRight;
  uniform vec3 u_snDown;
  uniform vec3 u_snAhead;
  uniform vec3 u_snHydrogen;
  uniform vec3 u_snOxygen;
  uniform vec3 u_snSulphur;
  uniform vec3 u_snSmoke;
  uniform sampler3D u_snVolume;
  uniform samplerCube u_snSheets;
  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
  // An old shock's sheets: how thin, and how far behind the front its gas has cooled to hydrogen's light
  const float OLD_THIN = 0.0007;
  const float COOLS = 0.0060;

${BLACK_BODY_GLSL}
${SUPERNOVA_SHAPE_GLSL}
${SUPERNOVA_UNPARTED_GLSL}
  // A body's light at "kelvin" as the picture's camera takes it: 1 at a plateau's 5800 K, the root of how much brighter
  // elsewhere, since no exposure holds a breakout and a plateau both
  vec3 hotLight (float kelvin) {
    vec3 light = blackBodyLight(kelvin);
    float bright = dot(light, LUMA) / 6.6e-5;
    return light / 6.6e-5 / sqrt(max(bright, 1e-4)) ;
  }

  // A pixel's share of a step, the same every frame
  float dither (vec2 px) { return fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715)))); }

  // The star before the blast: a cool giant's face, a few cells of its boiling across it, darker and redder to the limb
  // as its thin outer gas is cooler, in the light its own dust and wind hold round it
  void starFace (vec3 eye, vec3 way, float nearest, float missSq, inout vec4 light, float pixel) {
    float miss = sqrt(missSq);
    float cover = smoothstep(pixel, -pixel, miss - 1.0);
    float off = max(miss - 1.0, 0.0);
    vec3 glow = hotLight(3000.0) * vec3(1.0, 0.66, 0.36) * (0.10 * exp(-off / 0.07) + 0.030 * exp(-off / 0.35)) * smoothstep(2.0, 0.6, off);
    vec3 rim = (eye + way * nearest) / max(miss, 1.0);
    glow *= 0.55 + 0.9 * textureLod(u_snVolume, rim * 0.21, 0.0).r;
    vec3 face = vec3(0.0);
    if (cover > 0.0) {
      float half_ = sqrt(max(1.0 - missSq, 0.0));
      vec3 at = eye + way * (nearest - half_);
      float cosine = half_;
      vec4 wide = textureLod(u_snVolume, at * 0.34 + 0.2, 0.0);
      vec4 fine = textureLod(u_snVolume, at * 0.95 + 0.04 * wide.xyz, 0.0);
      vec4 grain = textureLod(u_snVolume, at * 2.6 + 0.05 * fine.xyz, 0.0);
      // Broad cells of rising gas, bright, with narrow lanes between them where it sinks again: the creases of |noise|
      float cells = 1.5 * (wide.b - 0.36) + 0.9 * (fine.b - 0.36) + 0.35 * (grain.b - 0.36) + 0.7 * (wide.r - 0.5);
      // The breakout: the shock comes through on the side it runs ahead on, then round the whole face, its edge ragged
      // by its fingers and soft by the depth its light diffuses out from
      float early = u_snStage_grown;
      float ahead = 0.55 * dot(at, vec3(-0.62, 0.46, -0.63)) + 0.9 * (wide.g - 0.5) + 0.35 * (fine.g - 0.5) + 0.12 * (grain.g - 0.5);
      float through = early <= 0.0 ? 0.0 : smoothstep(-0.25, 0.55, early * 1.7 - 0.75 + ahead);
      float kelvin = 3150.0 * (1.0 + 0.30 * cells) * mix(0.80, 1.0, sqrt(cosine));
      vec3 dark = 1.0 - vec3(0.55, 0.74, 0.88) * (1.0 - cosine);
      float lit = dot(blackBodyLight(kelvin), LUMA) / dot(blackBodyLight(3150.0), LUMA);
      // Its cool air's molecules, titanium's oxide first, take the blue and much of the green
      vec3 air = vec3(1.0, 0.62, 0.32);
      vec3 calm = air * dark * 2.6 * pow(lit, 0.30);
      // Where the shock is through one heat climbs from the giant's own to its flash's, by way of yellow and white. The
      // flash is far hotter than 12000 K; its colour is held there, or its glow over the giant's orange turns lilac
      float struck = through * through;
      vec3 flash = vec3(1.6 * (0.25 + 0.75 * cosine) * (0.12 + 0.60 * wide.b + 0.40 * fine.b));
      face = hotLight(mix(kelvin, ${FLASH_KELVIN}.0, struck * struck)) * mix(calm, flash, smoothstep(0.0, 0.6, struck));
    }
    light = vec4(mix(glow, face, cover), 1.0 - cover);
  }

  // A sheet's light as the integral from its front in, of exp(f / w)
  float leading (float f, float w) { return w * exp(min(f, 0.0) / w); }
  vec4 leading (vec4 f, float w) { return w * exp(min(f, vec4(0.0)) / w); }

  // The shocks' sheets along a stretch of the ray, from "from" to "to". Young, a front this fast lights no line. Old, the
  // gas behind the front cools: oxygen shines first, right behind it, and hydrogen a
  // little farther in, so every sheet seen edge on is two threads side by side, teal without and red within; and the
  // front that ran through one cloud after another is several sheets, one in another and nearly parallel
  vec3 sheets (vec3 eye, vec3 way, float from, float to) {
    vec3 light = vec3(0.0);
    if (to <= from) return light;
    float step_ = (to - from) / float(${SHEET_STEPS});
    vec4 front = vec4(0.0);
    // A sheet thinner than a pixel is drawn as wide as one, its light the same, or it breaks into dots
    float thin = max(OLD_THIN, 0.7 / u_snPlace_pixels);
    float kept = OLD_THIN / thin;
    for (int i = 0; i <= ${SHEET_STEPS}; i++) {
      float along = from + step_ * float(i);
      vec3 at = eye + way * along;
      float r = length(at);
      vec3 out3 = at / r;
      vec4 fold = texture(u_snSheets, out3);
      r /= shapeOf(out3);
      if (u_snShock_aged > 0.0) {
        vec4 dist = r - (1.0 + u_snGas_folds * vec4(fold.b, mix(fold.b, fold.a, 0.5) - 0.10, fold.a, 1.35 * fold.a - 0.35 * fold.b - 0.25));
        // A step no front crosses, or has crossed nearby, holds no light of a sheet: most steps, spared the rest
        vec4 crossed = step(min(dist, front), vec4(0.0)) * step(vec4(-COOLS - 14.4 * thin), max(dist, front));
        if (i > 0 && dot(crossed, vec4(1.0)) > 0.0) {
          vec4 teal = leading(front, thin), tealNow = leading(dist, thin);
          vec4 red = leading(front + COOLS, 1.6 * thin), redNow = leading(dist + COOLS, 1.6 * thin);
          vec4 over = dist - front;
          over = mix(over, vec4(1e-5), lessThan(abs(over), vec4(1e-5)));
          // The clouds each sheet is in: broad, their edges feathered
          vec4 gas = textureLod(u_snVolume, out3 * 0.31 + 0.17, 0.0);
          vec4 met = smoothstep(vec4(0.43, 0.45, 0.25, 0.43), vec4(0.74, 0.76, 0.54, 0.72), gas);
          met *= 0.03 + 0.97 * met;
          // What shines evenly over the whole face a photograph takes off with its sky: a sheet met squarely is left a
          // quarter of its light, one seen along itself all of it
          vec4 squarely = min(abs(over) / step_, vec4(1.0));
          met *= kept * (1.0 - 0.75 * squarely * squarely);
          // Where the shock came on the cloud lately it shines in oxygen, where long since in hydrogen
          vec4 late = smoothstep(0.40, 0.60, gas.yxwy);
          light += u_snShock_aged * step_ * (u_snOxygen * dot(abs((tealNow - teal) / over), met * (1.0 - 0.9 * late)) * 6.5 +
            u_snHydrogen * dot(abs((redNow - red) / over), met * (0.12 + 0.88 * late)) * 4.8);
        }
        front = dist;
      }
    }
    return light * 9.0;
  }

  // The haze between the shocks along a stretch of the ray: electrons near light's speed in a field the shocks stretched, so
  // smoke with no line of its own, thickest under the forward shock and thinning inward, its edge as lumpy as the gas the
  // shock met. A step takes the turbulence averaged over itself; "finer" is what the picture still shows of it
  float hazeAlong (vec3 eye, vec3 way, float from, float to, float finer) {
    if (to <= from) return 0.0;
    float step_ = (to - from) / ${HAZE_STEPS}.0;
    float level = log2(max(step_ * 0.62 * ${SUPERNOVA_VOLUME}.0, 1.0));
    float sum = 0.0;
    for (int i = 0; i < ${HAZE_STEPS}; i++) {
      vec3 at = eye + way * (from + step_ * (float(i) + 0.5));
      float r = length(at);
      vec4 broad = textureLod(u_snVolume, at * 0.19 + 0.13, 0.0);
      if (r > 1.45) continue;
      vec4 wide = textureLod(u_snVolume, at * 0.62 + 0.20 * broad.xyz, level);
      r /= shapeOf(at / max(r, 1e-4)) * (1.0 + 0.62 * (broad.r - 0.5) + 0.42 * (wide.g - 0.5));
      if (r > 1.32) continue;
      float much = 1.6 * (wide.r - 0.5) + 1.1 * (broad.g - 0.5) + 0.8 * (0.34 - wide.b);
      // The thickest is held: the field is stretched only so far
      float thick = exp(8.5 * much);
      thick /= 1.0 + 0.16 * thick;
      // Its edge is torn and bright where the shock runs into something, soft and faint elsewhere, and a little of it is
      // out past the shock: what the shock is lighting ahead of itself
      float met = smoothstep(0.50, 0.66, broad.a * 0.45 + broad.r * 0.55 + 0.25 * (wide.b - 0.34));
      float edge = mix(smoothstep(1.02, 0.78, r), smoothstep(1.0, 0.94, r), met);
      float rim = smoothstep(0.82, 0.95, r) * smoothstep(1.0, 0.965, r);
      sum += thick * (edge * (0.16 + 0.84 * smoothstep(0.52, 0.88, r)) + 3.4 * met * rim) + 0.10 * smoothstep(1.32, 1.0, r) * smoothstep(0.9, 1.05, r) * thick * thick * 0.35;
    }
    return 0.08 * sum * step_ * finer;
  }
  // The haze's gas is not one: dust-brown in places and lilac in others, patches a third of the shell wide
  vec3 hazeTint (vec3 eye, vec3 way, float nearest) {
    vec4 broad = textureLod(u_snVolume, (eye + way * nearest) * 0.26 + 0.71, 0.0);
    return mix(vec3(1.30, 0.97, 0.76), vec3(1.02, 0.90, 1.20), smoothstep(0.38, 0.62, broad.r + 0.5 * (broad.g - 0.5)));
  }
  // The haze's streaks as the picture shows them, off a bowl near where it is thickest, on the near side (-1) or the far
  // (1): a bowl and not the shell, whose rim would crowd them into a circle. The shocks drew them out along the shell, so
  // round the middle, some way askew
  float hazeStreaks (vec3 eye, vec3 way, float nearest, float missSq, float side) {
    vec3 at = eye + way * (nearest + side * 0.62 / (1.0 + 0.7 * missSq));
    vec4 wide = textureLod(u_snVolume, at * 0.48 + 0.31, 0.0);
    vec3 out3 = normalize(at + 0.9 * (wide.xyz - 0.45));
    vec3 q = at + 0.10 * wide.gra;
    q += out3 * (dot(q, out3) * 1.1);
    vec4 fine = textureLod(u_snVolume, q * 0.62, 0.4);
    vec4 thin = textureLod(u_snVolume, q * 1.9 + 0.05 * fine.gbr, 0.0);
    vec4 hair = textureLod(u_snVolume, q * 4.7 + 0.12 * thin.brg, 0.0);
    // Bubbles within, as the ejecta's nickel blew them: their walls a net, dark between
    vec4 cells = textureLod(u_snVolume, at * 0.17 + 0.03 * wide.xyz + 0.57, 0.0);
    float net = exp(-34.0 * abs(cells.w - 0.5)) * smoothstep(0.85, 0.35, missSq);
    return exp(3.2 * (wide.g - 0.5) + 3.6 * (fine.r - 0.5) + 3.0 * (thin.g - 0.5) + 2.4 * (hair.r - 0.5) + 1.6 * (0.34 - wide.b)) * (0.8 + 1.5 * net);
  }

  // The integral of smoothstep from 0 to 1, taken from the start: what a surface softer than a step holds of the step
  float held01 (float t) { return t <= 0.0 ? 0.0 : (t >= 1.0 ? t - 0.5 : t * t * t * (1.0 - 0.5 * t)); }

  void main () {
    vec2 px = vec2(gl_FragCoord.x, u_snView_height - gl_FragCoord.y);
    vec3 cam = vec3(px - u_snView.xy, u_snView_focal);
    vec3 way = normalize(cam.x * u_snRight + cam.y * u_snDown + cam.z * u_snAhead);
    vec3 eye = -u_snPlace.xyz;
    float nearest = -dot(eye, way);
    float missSq = max(dot(eye, eye) - nearest * nearest, 0.0);
    float pixel = length(eye) / length(vec2(u_snView_focal, 0.0));
    far = near = vec4(0.0, 0.0, 0.0, 1.0);
    if (u_snStage_stage < 1.5) {
      if (missSq > 9.0 || nearest < 0.0) discard;
      starFace(eye, way, nearest, missSq, near, pixel);
      near.rgb *= u_snStage_bright;
      return;
    }
    float swell = 1.0 + 0.14 * u_snWind_lopsided;
    float outer = swell * (1.0 + (1.1 + 0.4 * u_snShock_aged) * u_snGas_folds);
    // The haze's own bulges reach past the folds
    outer = max(outer, swell * 1.42 * (1.0 - u_snShock_aged) * step(1e-6, u_snGas_haze * u_snStage_shocked));
    if (missSq > outer * outer) discard;
    float jitter = dither(px);
    float half_ = sqrt(outer * outer - missSq);
    if (nearest + half_ < 0.0) discard;

    // The sheets, each half of the ray by itself: from the outermost fold in to the innermost
    float inner = max((1.0 - (1.5 + 1.0 * u_snShock_aged) * u_snGas_folds - 0.10) * (1.0 - 0.14 * u_snWind_lopsided), 0.0);
    float innerHalf = missSq < inner * inner ? sqrt(inner * inner - missSq) : 0.0;
    vec3 nearSheets = vec3(0.0), farSheets = vec3(0.0);
    if (u_snGas_sheets * u_snShock_aged > 0.0) {
      nearSheets = sheets(eye, way, max(nearest - half_, 0.0), max(nearest - innerHalf, 0.0)) * u_snGas_sheets;
      farSheets = sheets(eye, way, max(nearest + innerHalf, 0.0), max(nearest + half_, 0.0)) * u_snGas_sheets;
    }

    float haze = u_snGas_haze * u_snStage_shocked * (1.0 - u_snShock_aged);
    if (haze > 0.0) {
      vec3 smoke = u_snSmoke * hazeTint(eye, way, nearest);
      nearSheets += smoke * (haze * hazeAlong(eye, way, max(nearest - half_, 0.0), max(nearest, 0.0), hazeStreaks(eye, way, nearest, missSq, -1.0)));
      farSheets += smoke * (haze * hazeAlong(eye, way, max(nearest, 0.0), nearest + half_, hazeStreaks(eye, way, nearest, missSq, 1.0)));
    }

    // The ejecta and what is among them
    vec4 fore = vec4(0.0, 0.0, 0.0, 1.0);
    vec4 back = vec4(0.0, 0.0, 0.0, 1.0);
    float ends = min(u_snShock_edge, u_snShock_contact) + 0.03;
    float body = swell * ends;
    // Opaque gas has a surface to find; a pulsar's wind alone is smooth and takes half the steps, and nothing takes none
    int steps = u_snLight_photosphere > 0.02 || u_snLight_glow > 0.03 ? ${MARCH_STEPS} : (u_snWind_light > 0.0 ? ${MARCH_STEPS / 2} : 0);
    if (missSq < body * body && steps > 0) {
      float reach = sqrt(body * body - missSq);
      float from = max(nearest - reach, 0.0);
      float to = nearest + reach;
      float step_ = (to - from) / float(steps);
      float turn_ = nearest + ${BESIDE.toFixed(1)} * sqrt(missSq) + unparted();
      bool past = from > turn_;
      float deepOld = -1.0;
      // The camera opens as the photosphere cools, part of the way
      // Iron's lines, thicker as the gas cools, take the blue and some of the green
      vec3 veiled = mix(vec3(1.0, 0.74, 0.42), vec3(1.0), smoothstep(3900.0, 7000.0, u_snLight_kelvin));
      float exposed = pow(max(dot(hotLight(u_snLight_kelvin), LUMA), 0.05), -0.65);
      for (int i = 0; i < steps; i++) {
        float along = from + step_ * (float(i) + 0.3 + 0.4 * jitter);
        if (along > turn_ && !past) past = true;
        vec4 sum = past ? back : fore;
        if (sum.a < 0.004) { if (past) break; continue; }
        vec3 at = eye + way * along;
        float r = length(at);
        vec3 out3 = at / max(r, 1e-4);
        float shape = shapeOf(out3);
        r /= shape;
        float turned = reverseOf(out3);
        float room = max(u_snShock_contact - turned, 0.02);
        if (r > ends) continue;
        // The speed this gas left with: its own place unless the reverse shock has held it back
        float flown = r;
        if (r > turned) flown = turned - room * log(max(1.0 - (r - turned) / room, 0.02));
        vec3 speed = out3 * (flown / u_snShock_edge);
        float x = length(speed);
        vec4 wide = textureLod(u_snVolume, speed * 0.27 + 0.11, 0.0);
        // Plumes stand along the radius, so their noise runs slower that way
        vec4 fine = textureLod(u_snVolume, speed * (0.30 + 0.50 / (x + 0.45)) + 0.16 * (wide.gra - 0.5) + 0.37, 0.0);
        float lump = (wide.r - 0.5) + 0.55 * (fine.r - 0.5);
        float density = exp(5.0 * u_snGas_lumps * lump) / (1.0 + pow(x / 0.62, 9.0));
        // The fireball's surface: fingers of Rayleigh and Taylor's standing out along the radius, broad and fine
        float finger = 0.0;
        if (u_snLight_photosphere > 0.02) {
          vec4 tall = textureLod(u_snVolume, out3 * 0.80 + 0.23, 0.0);
          vec4 slim = textureLod(u_snVolume, out3 * 1.90 + 0.61 + 0.03 * tall.xyz, 0.0);
          finger = 0.55 * smoothstep(0.40, 0.78, tall.w) + 0.45 * smoothstep(0.38, 0.80, slim.w) + 0.35 * (tall.y - 0.5);
        }
        float deep = u_snLight_photosphere - x + 0.12 * u_snGas_lumps * lump + 0.24 * u_snGas_lumps * u_snStage_grown * u_snLight_photosphere * (finger - 0.32);
        float t0 = clamp((deepOld + 0.02) / 0.05, -40.0, 40.0), t1 = clamp((deep + 0.02) / 0.05, -40.0, 40.0);
        float held = abs(t1 - t0) < 1e-3 ? smoothstep(0.0, 1.0, t1) : clamp((held01(t1) - held01(t0)) / (t1 - t0), 0.0, 1.0);
        deepOld = deep;
        vec3 light = vec3(0.0);
        float opaque = 0.0;
        if (u_snLight_photosphere > 0.02) {
          float thick = min(u_snLight_depth, 1.0);
          opaque = held * mix(4.0, 46.0, thick) * density + 1.5 * thick * density * smoothstep(1.0, 0.70, x);
          // How squarely the ray meets the surface: slantwise its light comes from higher up, where the gas is cooler
          float square = abs(dot(out3, way));
          vec4 grain = textureLod(u_snVolume, speed * 1.7 + 0.10 * fine.gbr, 0.0);
          float kelvin = u_snLight_kelvin * (0.62 + 0.30 * square + 0.8 * clamp(deep, 0.0, 0.10) + 0.40 * (fine.g - 0.5) + 0.40 * (0.30 - fine.b) + 0.30 * (grain.g - 0.5) + 0.40 * (0.33 - grain.b) + 0.12 * (finger - 0.32));
          float against = dot(blackBodyLight(kelvin), LUMA) / dot(blackBodyLight(u_snLight_kelvin), LUMA);
          light += hotLight(kelvin) * veiled * exposed * pow(against, 0.42) * mix(0.33, 0.72, held) * (0.42 + 0.58 * square) * opaque;
        }
        if (u_snLight_glow > 0.0) {
          // The decays light the inner ejecta: iron's group in the middle, golden, oxygen's and hydrogen's red round it
          vec3 lines = mix(vec3(1.0, 0.50, 0.17), vec3(1.0, 0.17, 0.05), smoothstep(0.15, 0.55, x + 0.5 * (wide.g - 0.5)));
          float plume = exp(9.0 * (fine.r - 0.5) + 5.0 * (0.28 - fine.b) + 5.0 * (wide.g - 0.5));
          light += lines * (u_snLight_glow * 2.6 * density * plume * smoothstep(0.85, 0.15, x + 0.4 * (wide.r - 0.5)));
        }
        if (u_snWind_light > 0.0 && r < u_snWind_reach) {
          float w = r / u_snWind_reach + 0.4 * (wide.b - 0.33) + 0.25 * (fine.b - 0.33);
          float wisps = exp(5.0 * (fine.g - 0.5) + 3.0 * (0.30 - fine.b));
          light += u_snSmoke * (u_snWind_light * smoothstep(1.0, 0.60, w) * smoothstep(0.92, 0.66, max(r / u_snWind_reach, r / ends)) * (0.04 + 0.62 * exp(-7.0 * w * w)) * wisps);
        }
        float passed = exp(-opaque * step_);
        vec3 out_ = opaque > 1e-4 ? light / opaque * (1.0 - passed) : light * step_;
        sum.rgb += sum.a * out_;
        sum.a *= passed;
        if (past) back = sum; else fore = sum;
      }
    }
    // The near sheet stands before all of it, the far one behind
    near = vec4((nearSheets + fore.rgb) * u_snStage_bright, fore.a);
    far = vec4((back.rgb + back.a * farSheets) * u_snStage_bright, back.a);
  }
`
