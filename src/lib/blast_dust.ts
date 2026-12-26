// The dust round a blast as clouds in space (Dust Volume): a shell the star shed, dark till the blast's light has reached
// a grain and the grain's has come on to the camera. The volume's twin of the sheet's echo (blast_echo.ts), drawn into
// a supernova's two layers (supernova_pass.ts) so that a hole's lens bends what lies behind the blast.
//
// - Light that turns at a place P comes later than the blast's own by |P| + |P - E| - |E| (E the camera), so what is seen
//   lit at one moment is an ellipsoid with the blast and the camera at its foci. A ray from the camera, a focus, meets it
//   once (turnsAt), and the march spends its fine steps there: a short flash is seen as a cut through the dust, as sharp
//   as the dust is, and a long one as a layer.
// - The dust is a stirred scalar: one noise whose folds are of every size, the finer the fainter, read where each grain stood
//   before eddies of four sizes carried it (dustMapFragment follows them back). No size of fold is laid by itself: a pattern
//   of one size stands out as stripes or as fur.
// - The shape is laid once into volumes and read by the march: the cloud, and how much of it lies between the star and each place
//   (the flash and the star left behind reach a grain through it, red before blue). Folds finer than the cloud's texel the march
//   reads from the same noise.
// - The dust's light falls off as the flash spreads, and is thrown forward (Henyey and Greenstein's law).
//
// Simplifications, each by the operator's standing word of 09.12.2026:
// - Taken 26.12.2026: the dust's shape is a closed form, a shell with hollows stirred by eddies drawn from noise, in the
//   stead of the gas's own equations. Left out are the wind that blew the hollows as a flow, its pressure on the lips and
//   the time it took: the cloud stands still while the flash crosses it, some years beside the thousands it took to form.
//   It holds while Matter Clears Dust has not swept it. Nature's law is hydrodynamics in three dimensions, hours of the card.
// - Taken 25.12.2026: the light's way is straight here. Left out are the hole's pull on the flash and on the grain's light, a
//   delay of some ln(4 r1 r2 / b^2) r_s, which the sheet keeps (Dust Volume 0). It stops holding within some 5 shadow radii
//   of a hole's edge, where the ring stands off by more than its own width. Nature's law here is a trace a step, some thirty
//   of the sheet's.
// - Taken 26.12.2026: a grain throws the light once. Left out is light thrown twice and more, which fills dark lanes and
//   blurs the front. It holds while the clouds are thin, so not at the far end of Dust Dims Behind. Nature's law is a
//   march from every step over all directions, some hundreds of steps each.

import { SCREEN_DIMMED } from './nebula'
import { SUPERNOVA_NOISE_GLSL, SUPERNOVA_VOLUME } from './supernova_glsl'
import { declareRows, type UniformRows } from './uniform_rows'

/** Texels a side of the map of how the gas was stirred, and of the cloud laid from it */
export const DUST_MAP = 128
export const DUST_CLOUD = 288
/** and of the shade the cloud throws, from the star out */
export const DUST_SHADE = 128
const SHADE_STEPS = 32
/** The cloud's cube, over the shell's radius: a side of it */
const CLOUD_SIDE = 2.2

export const DUST_ROWS = {
  // The camera's axis on the target, device pixels, the focal length and the target's height
  dustView: ['axis.x', 'axis.y', 'focal', 'height'],
  // The blast from the camera, in the scene's axes and short sides, and the light's way since the blast
  dustPlace: ['x', 'y', 'z', 'light'],
  // The light's way over an afterglow, over the swell, the share of the glow that stays, how far the dust has been swept away
  dustGlow: ['decay', 'swell', 'floor', 'swept'],
  // The echo's light, the distance it falls to a half by, how much of it is thrown forward, the share swept
  dustLight: ['power', 'reach', 'forward', 'sweep'],
  // The shell's radius, short sides, how much it dims what lies behind, the light the stars give it
  dustShell: ['radius', 'dims', 'starlight'],
  // How fast the flash's colour cools beside its light, the share of the dust left in the hollows, how far the finest
  // folds are drawn out round the star, how much thicker they are than the dust between
  dustTone: ['cools', 'haze', 'threads', 'comb']
} as const satisfies UniformRows

// What the cloud is laid from, its lengths in the shell's radii
export const CLOUD_ROWS = {
  // How deep the shell is, the hollows' size
  cloudShape: ['depth', 'hollows'],
  // A side of the turbulence's tile, the noise below which there is no dust, a cloud's edge in the noise, the curl
  cloudGas: ['tile', 'level', 'edge', 'curl'],
  // How far the folds are drawn out into threads, how much thicker they are than the dust between, how much of the finer
  // folds stands beside the wider
  cloudFolds: ['threads', 'contrast', 'rough']
} as const satisfies UniformRows

// The steps of a ray: through the dust the flash seen now has left, through what it lights, and through what waits for it
const LEFT_STEPS = 24
const LIT_STEPS = 56
const DARK_STEPS = 16

// How the gas was stirred: the way from each place back to where its dust stood before. It repeats, a side of it four of
// the clouds' size
export const dustMapFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform float u_slice;
  uniform float u_salt;
  out vec4 laid;
${SUPERNOVA_NOISE_GLSL}
  // The gas's own way at a place: the cross product of two fields' slopes, which gathers and thins no dust anywhere
  vec3 stir (vec3 at, uint salt) {
    vec3 sum = vec3(0.0);
    int cells = 2;
    // Eddies of four sizes, the small ones slower for their size, so that a fold is drawn out long before it is crumpled
    const vec4 SWIFT = vec4(0.40, 0.70, 0.22, 0.07);
    for (int i = 0; i < 4; i++) {
      float k = float(cells);
      sum += SWIFT[i] / k * cross(noised(at * k, cells, salt + uint(2 * i)).yzw, noised(at * k + 0.5, cells, salt + uint(2 * i + 1)).yzw);
      cells *= 2;
    }
    return sum;
  }
  void main () {
    vec3 here = vec3(gl_FragCoord.xy, u_slice + 0.5) / ${DUST_MAP}.0;
    uint salt = uint(u_salt) + 101u;
    vec3 at = here;
    // Three flows one after another, each followed back in time: a flow that never changed would only wind its threads up
    const float STEP = 0.12;
    for (int flow = 0; flow < 3; flow++) {
      uint own = salt + 11u * uint(flow);
      for (int i = 0; i < 9; i++) {
        vec3 half_ = at - 0.5 * STEP * stir(at, own);
        at -= STEP * stir(half_, own);
      }
    }
    laid = vec4(at - here, 1.0);
  }
`

// The stirring at a place, through a cubic spline: the card's own straight lines between texels stand out as even
// stripes once the folds are drawn out over them. "level" 3 is the widest eddies alone
const STIRRED_GLSL = `
  vec3 stirredAt (vec3 at, int level) {
    float side = float(${DUST_MAP} >> level);
    vec3 texel = at * side - 0.5;
    vec3 f = fract(texel), whole = texel - f;
    vec3 f2 = f * f, f3 = f2 * f;
    vec3 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0;
    vec3 g0 = w0 + w1, g1 = 1.0 - g0;
    vec3 a = (whole - 0.5 + w1 / g0) / side, b = (whole + 1.5 + w3 / g1) / side;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      bvec3 far = bvec3((i & 1) > 0, (i & 2) > 0, (i & 4) > 0);
      vec3 share = mix(g0, g1, far);
      sum += share.x * share.y * share.z * textureLod(u_dustMap, mix(a, b, far), float(level)).xyz;
    }
    return sum;
  }`

// What the cloud and its shade both read: the hollows the star's wind blew, and how far the gas was carried
const SHAPED_GLSL = `
${SUPERNOVA_NOISE_GLSL}
${STIRRED_GLSL}
  vec4 drawn[8];
  // The way from the star to the middle of its hollow: the wind ran farthest where it met the least dust
  vec3 aside;
  void drawShape (float drawnBy) {
    uint salt = uint(drawnBy) + 211u;
    for (int i = 0; i < 8; i++) drawn[i] = chance(uvec4(uint(i), 3u, 5u, salt));
    aside = normalize(drawn[2].xyz - 0.5);
  }
  // The shell is nearly round: a few slow waves bend it, smooth, so no edge of it runs straight
  vec3 bentAt (vec3 at) {
    return at + 0.085 * sin(2.3 * at.yzx + 6.283 * drawn[0].xyz) + 0.045 * sin(4.7 * at.zxy + 6.283 * drawn[1].xyz);
  }
  // How far a place lies outside the hollows: the one the star stands in, wider than it is far from its middle, so that
  // the star is near its rim, the star's own, and smaller ones that open into them
  float outside (vec3 at, out float clump) {
    float open = u_cloudShape_hollows;
    float near_ = exp(-14.0 * (length(at - 0.55 * open * aside) - 0.75 * open)) * step(0.01, open) + exp(-14.0 * (length(at) - (1.0 - u_cloudShape_depth)));
    for (int i = 4; i < 8; i++) {
      vec3 middle = normalize(drawn[i].xyz - 0.5) * (0.45 + 0.35 * drawn[i].w);
      near_ += exp(-14.0 * (length(at - middle) - open * (0.12 + 0.28 * drawn[i - 1].w))) * step(0.01, open);
    }
    float off = -log(near_) / 14.0;
    // A clump too thick for the wind stands in the hollow, its head to the star and its tail away from it
    vec3 to = normalize(aside + 1.5 * (drawn[3].yzw - 0.5));
    float along = clamp(dot(at, to), open * (0.40 + 0.25 * drawn[0].w), 1.0);
    clump = open < 0.01 ? -1.0 : open * (0.27 + 0.10 * drawn[1].w) - length(at - to * along);
    return max(off, clump);
  }
  // How far the gas was carried, by its eddies of every size, most where the wind meets the dust; the hollows are bent by the
  // widest alone
  vec3 carriedAt (vec3 bent, out float off, out float clump) {
    vec3 at = bent / u_cloudGas_tile + drawn[0].xyz;
    float far_ = u_cloudGas_curl * u_cloudGas_tile;
    off = outside(bent + 0.35 * far_ * stirredAt(at, 3), clump);
    return (0.3 + 0.7 * exp(-max(off, 0.0) / 0.16)) * far_ * stirredAt(at, 0);
  }
  // The dust's folds: one noise of five octaves, the finer the fainter, read where the gas stood before its eddies carried it
  // and drawn out round the star, so a fold is a sheet of the shell
  vec4 foldsAt (vec3 before, float level) {
    float rb = max(length(before), 1e-4);
    return textureLod(u_snVolume, 1.3 / (1.0 + 4.0 * u_cloudFolds_threads) * before / rb + vec3(0.48, -0.60, 0.64) * (1.9 * rb) + drawn[1].xyz, level);
  }`

// How much dust there is at each place of the shell, a slice a draw: laid when a setting that shapes it moves, and read by
// the march once a step. Its coarser levels are the dust averaged, for steps longer than its folds
export const dustCloudFragment = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler3D;
  uniform float u_slice;
  uniform float u_salt;
${declareRows(CLOUD_ROWS)}
  uniform sampler3D u_snVolume;
  uniform sampler3D u_dustMap;
  out vec4 laid;
${SHAPED_GLSL}
  void main () {
    vec3 here = (vec3(gl_FragCoord.xy, u_slice + 0.5) / ${DUST_CLOUD}.0 - 0.5) * ${CLOUD_SIDE.toFixed(1)};
    drawShape(u_salt);
    vec3 bent = bentAt(here);
    float r = length(bent);
    if (r > 1.09) { laid = vec4(0.0); return; }
    float off, clump;
    vec3 before = bent + carriedAt(bent, off, clump);
    vec4 folds = foldsAt(before, 1.6), wide = foldsAt(before, 3.0);
    // The shells the star shed one after another: the widest folds of all, nested round it, each a third of the way about
    vec3 calm = mix(bent, before, 0.4);
    float rc = max(length(calm), 1e-4);
    vec4 arcs = textureLod(u_snVolume, 0.22 * calm / rc + vec3(0.48, -0.60, 0.64) * (1.4 * rc) + drawn[7].xyz, 1.0);
    vec4 broad = textureLod(u_snVolume, bent * 0.45 / u_cloudGas_tile + drawn[0].xyz, 1.0);
    vec3 out_ = bent / max(r, 1e-4);
    // Which side of the star it is: sharp where the wind has run far, and on the star's near side, where the dust is thicker
    // and the wind still blows, it thins out softly
    float facing = dot(out_, aside);
    float soft = smoothstep(0.35, -0.75, facing);
    // The hollow's edge is torn along the same folds, deeply at a few places
    float torn = max(smoothstep(0.52, 0.68, broad.y), smoothstep(-0.05, 0.05, clump));
    float island = smoothstep(-0.12, 0.0, clump) * step(r, 0.75);
    float ragged = off + 0.05 * (broad.x - 0.5) + (0.10 + 0.28 * torn + 0.60 * island) * (folds.x - 0.5) + 0.7 * island * (wide.x - 0.5);
    // never thinner than two texels of the cloud, or it would be read as a string of beads
    float edge = smoothstep(0.0, max(mix(0.035, 0.08, soft), 4.0 * length(vec2(dFdx(ragged), dFdy(ragged)))), ragged);
    float outer = smoothstep(1.03, 0.58, r + 0.25 * (broad.y - 0.5) + 0.35 * (wide.w - 0.5) + 0.20 * (folds.y - 0.5));
    // What the wind drove before it is piled up at the lip, here thick and there hardly at all
    float pile = 0.25 + 1.5 * smoothstep(0.40, 0.64, textureLod(u_snVolume, bent * 0.22 / u_cloudGas_tile + drawn[6].xyz, 2.0).y);
    float piled = 0.20 + pile * (1.2 * exp(-max(ragged, 0.0) / 0.05) + 0.55 * exp(-max(ragged, 0.0) / 0.20));
    piled = mix(piled, 0.35, island);
    float cloud = smoothstep(u_cloudGas_level, u_cloudGas_level + u_cloudGas_edge, 0.6 * broad.x + 0.4 * wide.y + 0.12 * exp(-max(off, 0.0) / 0.16));
    // Dust that is stirred is spread as the exponent of a noise is: thin between, and many times as thick in a few folds
    float steep = 16.0 * u_cloudFolds_contrast;
    // Where two flows press on one another the dust stands in a thin dense sheet: the noise's creases are its bright threads
    float fold = 0.85 * (folds.x - 0.5) + u_cloudFolds_rough * 0.75 * (0.45 - folds.z) + 1.1 * (arcs.x - 0.5);
    float thick = exp(steep * fold - 0.012 * steep * steep);
    // The last the star shed before stands off from it all, a thin shell of its own over a part of the sky
    float last = 0.035 * exp(-pow((r + 0.10 * (broad.x - 0.5) + 0.22 * (wide.x - 0.5) - 0.95) / 0.012, 2.0)) * smoothstep(0.3, 1.0, dot(out_, normalize(drawn[4].xyz - 0.5))) * smoothstep(0.38, 0.62, wide.z);
    laid = vec4(edge * thick * (outer * piled * exp(-0.7 * facing) * (0.22 + 0.78 * cloud) + last), 0.0, 0.0, 1.0);
  }
`

// How much dust lies between the star and each place of the shell, in the cloud's density times the shell's radius, and
// how far the gas has carried the place: a slice a draw, laid after the cloud
export const dustShadeFragment = `#version 300 es
  precision highp float;
  precision highp sampler3D;
  precision highp int;
  uniform float u_slice;
${declareRows(CLOUD_ROWS)}
  uniform float u_salt;
  uniform sampler3D u_snVolume;
  uniform sampler3D u_dustCloud;
  uniform sampler3D u_dustMap;
  out vec4 laid;
${SHAPED_GLSL}
  void main () {
    vec3 here = (vec3(gl_FragCoord.xy, u_slice + 0.5) / ${DUST_SHADE}.0 - 0.5) * ${CLOUD_SIDE.toFixed(1)};
    float sum = 0.0;
    for (int i = 0; i < ${SHADE_STEPS}; i++) {
      sum += textureLod(u_dustCloud, here * ((float(i) + 0.5) / ${SHADE_STEPS}.0) / ${CLOUD_SIDE.toFixed(1)} + 0.5, 2.0).r;
    }
    drawShape(u_salt);
    float off, clump;
    vec3 bent = bentAt(here);
    laid = vec4(bent - here + carriedAt(bent, off, clump), sum * length(here) / ${SHADE_STEPS}.0);
  }
`

export const blastDustFragment = `#version 300 es
  precision highp float;
  precision highp sampler3D;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
${declareRows(DUST_ROWS)}
  uniform vec3 u_snRight;
  uniform vec3 u_snDown;
  uniform vec3 u_snAhead;
  uniform vec3 u_dustFresh;
  uniform vec3 u_dustOld;
  uniform vec3 u_dustCore;
  uniform sampler3D u_dustCloud;
  uniform sampler3D u_dustShade;
  uniform sampler3D u_snVolume;

  // The shell's farthest bulge over its radius
  const float BULGE = 1.18;
  // How far back in its own fading the flash's light is still followed finely
  const float GLOWS = 5.0;
  const vec3 DIMMED = vec3(${SCREEN_DIMMED.map(times => times.toFixed(4)).join(', ')});

  vec3 way, blast;
  float apart, nearest;
  // The light the ray has gathered, what it lets through of the light behind it, and the same where it passed the blast
  vec3 light, passed;
  vec4 before_;
  bool past;
  // Whether the star left behind lights dust whose way to it the blast's matter has begun to clear: past a texel of the
  // volume that holds the shade, within which there is nothing to take off
  bool coreCleared;

  // A place in the cloud's own lattice, turned off the scene's axes, and how much dust lies between it and the star
  vec3 turnedAt (vec3 at) { return vec3(dot(at, vec3(0.36, 0.48, -0.80)), dot(at, vec3(-0.80, 0.60, 0.0)), dot(at, vec3(0.48, 0.64, 0.60))); }
  float shadeAt (vec3 at) { return textureLod(u_dustShade, turnedAt(at) / (u_dustShell_radius * ${CLOUD_SIDE.toFixed(1)}) + 0.5, 0.0).a; }

  // How much dust there is at a place of the shell, averaged over a stretch "step_" of the ray, and in "shade" how much of it
  // lies between the place and the star
  float dustAt (vec3 at, float r, float step_, float pixel, out float shade) {
    float side = u_dustShell_radius * ${CLOUD_SIDE.toFixed(1)};
    vec3 turned = turnedAt(at);
    vec3 inCloud = turned / side + 0.5;
    float dust = textureLod(u_dustCloud, inCloud, max(log2(step_ / side * ${DUST_CLOUD}.0), 0.0)).r;
    float haze = u_dustTone_haze * smoothstep(1.0, 0.5, r / u_dustShell_radius);
    if (dust + haze < 1e-5) return 0.0;
    vec4 carried = textureLod(u_dustShade, inCloud, 0.0);
    shade = carried.a;
    if (dust > 1e-4) {
      // The folds finer than the cloud's texel, the same noise three octaves on and as much fainter
      vec3 before = turned / u_dustShell_radius + carried.xyz;
      float rb = max(length(before), 1e-3);
      vec3 q = 10.4 / (1.0 + 4.0 * u_dustTone_threads) * before / rb + vec3(0.48, -0.60, 0.64) * (15.2 * rb);
      // averaged over the step: the eddies press the folds closer than the shell alone lays them, up to twice, and turn them
      float across = 15.2 * (pixel + step_ * (0.4 + 2.0 * abs(dot(at, way)) / max(r, 1e-4))) / u_dustShell_radius;
      dust *= exp(u_dustTone_comb * (textureLod(u_snVolume, q, max(log2(across * ${SUPERNOVA_VOLUME}.0), 0.0)).x - 0.5));
    }
    return dust + haze;
  }

  // The glow of a grain summed over how long ago it was struck, 0 to x: it swells, dies away and keeps a floor
  float glowed (float x) {
    if (x <= 0.0) return 0.0;
    float d = u_dustGlow_decay, both = 1.0 / (1.0 / d + 1.0 / u_dustGlow_swell);
    return (1.0 - u_dustGlow_floor) * (d * (1.0 - exp(-x / d)) - both * (1.0 - exp(-x / both))) +
      u_dustGlow_floor * (x - u_dustGlow_swell * (1.0 - exp(-x / u_dustGlow_swell)));
  }

  // Its mean over a stretch, whose ends were struck "from" and "to" ago; where they were struck at one time, as all the dust
  // on the line from the blast to the camera is, the glow itself
  float glowing (float from, float to) {
    if (abs(from - to) > 0.01 * u_dustGlow_decay) return (glowed(from) - glowed(to)) / (from - to);
    float x = max(0.5 * (from + to), 0.0);
    return (1.0 - exp(-x / u_dustGlow_swell)) * mix(exp(-x / u_dustGlow_decay), 1.0, u_dustGlow_floor);
  }

  // How long ago, in the light's way, the flash seen now struck a place of the ray
  float struck (float s) { return u_dustPlace_light - (length(way * s - blast) + s - apart); }

  // Where on a ray the light turns that comes "late" after the blast's own: the ellipsoid's own equation about the camera,
  // "far_" the blast's distance and "lag" how much shorter the ray's nearest place to the blast is
  float turnsAt (float late, float far_, float lag) { return late * (late + 2.0 * far_) / (2.0 * max(late + lag, 1e-6)); }

  // A stretch of the ray, "from" to "to", its steps longer toward "from" as they stand farther from the front
  void march (float from, float to, int steps, float drawnIn) {
    if (to - from < 1e-5) return;
    float s0 = from, since0 = struck(from);
    for (int i = 0; i < steps; i++) {
      float left = 1.0 - float(i + 1) / float(steps);
      float s1 = to - (to - from) * left * mix(1.0, left, drawnIn);
      float s = 0.5 * (s0 + s1), step_ = s1 - s0;
      if (!past && s > nearest) {
        before_ = vec4(light, dot(passed, vec3(0.3333)));
        light = vec3(0.0);
        passed = vec3(1.0);
        past = true;
      }
      vec3 at = way * s - blast;
      float r = length(at);
      float since1 = struck(s1);
      float shade = 0.0;
      float density = dustAt(at, r, step_, s / u_dustView_focal, shade);
      if (density > 0.0) {
        density *= 1.0 - u_dustLight_sweep * (1.0 - smoothstep(0.92, 1.0, r / max(u_dustGlow_swept, 1e-4)));
        vec3 shine = u_dustOld * u_dustShell_starlight;
        if (since0 > 0.0) {
          // The front is thinner than a step: the step takes its glow whole, by its own integral
          float glow = glowing(since0, since1);
          float fresh = exp(-max(0.5 * (since0 + since1), 0.0) * u_dustTone_cools / u_dustGlow_decay);
          float g = u_dustLight_forward;
          float turned = -dot(at, way) / max(r, 1e-4);
          float thrown = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * turned, 1.5);
          float far_ = r / u_dustLight_reach;
          float spread = exp(-0.5 * far_ * far_) / (0.18 + far_ * far_);
          // A light that cools passes through the colours between, as a body's does: its logarithm runs straight
          vec3 tint = exp(mix(log(max(u_dustOld, 1e-3)), log(max(u_dustFresh, 1e-3)), fresh));
          // What the dust between the star and the grain lets through, red before blue
          vec3 dimmed = -DIMMED * (u_dustShell_dims * u_dustShell_radius);
          vec3 come = exp(dimmed * shade);
          shine += come * tint * (u_dustLight_power * glow * thrown * spread);
          if (coreCleared) {
            // The flash ran ahead of the blast's matter; the star left behind shines through what that has not cleared since
            come = exp(dimmed * max(shade - u_dustLight_sweep * shadeAt(at * min(0.96 * u_dustGlow_swept / max(r, 1e-4), 1.0)), 0.0));
          }
          shine += come * u_dustCore * (thrown / (r * r + 0.0002));
        }
        // Dust dims its own light too, so a thick step shows what its near side holds
        vec3 thick = DIMMED * (u_dustShell_dims * density * step_);
        vec3 through = exp(-thick);
        light += passed * shine * density * step_ * mix(vec3(1.0), (1.0 - through) / max(thick, 1e-4), step(1e-3, thick));
        passed *= through;
      }
      s0 = s1;
      since0 = since1;
    }
  }

  void main () {
    vec2 px = vec2(gl_FragCoord.x, u_dustView_height - gl_FragCoord.y);
    vec3 cam = vec3(px - u_dustView.xy, u_dustView_focal);
    way = normalize(cam.x * u_snRight + cam.y * u_snDown + cam.z * u_snAhead);
    blast = u_dustPlace.xyz;
    apart = length(blast);
    nearest = dot(blast, way);
    float missSq = max(apart * apart - nearest * nearest, 0.0);
    float outer = u_dustShell_radius * BULGE;
    float half_ = sqrt(max(outer * outer - missSq, 0.0));
    if (missSq > outer * outer || nearest + half_ <= 0.0) discard;
    float enter = max(nearest - half_, 0.0), leave = nearest + half_;
    float lag = nearest > 0.0 ? missSq / (apart + nearest) : apart - nearest;
    float now = u_dustPlace_light, then = max(now - GLOWS * u_dustGlow_decay, 0.0);
    float front = now > 0.0 ? clamp(turnsAt(now, apart, lag), enter, leave) : enter;
    float tail = clamp(turnsAt(then, apart, lag), enter, front);
    light = vec3(0.0);
    passed = vec3(1.0);
    before_ = vec4(0.0, 0.0, 0.0, 1.0);
    past = false;
    coreCleared = u_dustLight_sweep > 0.0 && u_dustCore.r + u_dustCore.g + u_dustCore.b > 0.0 && u_dustGlow_swept > ${(CLOUD_SIDE / DUST_SHADE).toFixed(4)} * u_dustShell_radius;
    march(enter, tail, ${LEFT_STEPS}, 0.0);
    march(tail, front, ${LIT_STEPS}, 0.5);
    march(front, leave, ${DARK_STEPS}, 0.0);
    vec4 last = vec4(light, dot(passed, vec3(0.3333)));
    near = past ? before_ : last;
    far = past ? last : vec4(0.0, 0.0, 0.0, 1.0);
  }
`

// What a frame hands the dust's pass: the light's way since the blast and the matter's, short sides of the frame, and
// the dust's look
export interface BlastDust {
  on: number
  light: number
  swept: number
  decay: number
  swell: number
  floor: number
  tile: number
  level: number
  edge: number
  curl: number
  power: number
  reach: number
  forward: number
  sweep: number
  shell: number
  depth: number
  dims: number
  starlight: number
  threads: number
  contrast: number
  hollows: number
  haze: number
  seed: number
  cools: number
  rough: number
  core: number
}
export const createBlastDust = (): BlastDust => ({
  on: 0, light: 0, swept: 0, decay: 0.1, swell: 0.02, floor: 0, tile: 2, level: 0.5, edge: 0.1, curl: 1, power: 0, reach: 1, forward: 0.5, sweep: 0, shell: 0.4, depth: 0.5, dims: 0, starlight: 0,
  threads: 0, contrast: 0, hollows: 0, haze: 0, seed: 0, cools: 1, rough: 0.5, core: 0
})

export interface BlastDustSettings {
  dustVolume: number
  dustForward: number
  dustShell: number
  dustShellDepth: number
  dustDims: number
  dustStarlight: number
  dustSeed: number
  dustThreads: number
  dustContrast: number
  dustHollows: number
  dustHaze: number
  dustRoughness: number
  dustCore: number
  echoTintEase: number
  dustScale: number
  dustThreshold: number
  dustEdge: number
  dustWarp: number
  dustSweep: number
  echoDecay: number
  echoSwell: number
  echoSwellMin: number
  echoFloor: number
  echoReach: number
}

/**
 * Lays the dust for the frame: `echo` the echo's brightness now, `lightRadius` and `matterRadius` how far the blast's
 * light and its matter have run and `speed` the light's a second, CSS pixels, `shortSide` and `width` the frame's.
 */
export function layBlastDust (
  dust: BlastDust, state: BlastDustSettings, echo: number, lightRadius: number, matterRadius: number, speed: number, shortSide: number, width: number
) {
  // The dust is there before the flash too, dark against the sky
  dust.on = state.dustVolume > 0 && (echo > 0 || state.dustDims > 0 || state.dustStarlight > 0 || state.dustCore > 0) ? 1 : 0
  if (dust.on === 0) return
  const decay = Math.max(state.echoDecay, 0.003)
  dust.light = lightRadius / shortSide
  dust.swept = matterRadius / shortSide
  dust.decay = decay * speed / shortSide
  dust.swell = Math.max(state.echoSwell * decay + state.echoSwellMin, 0.002) * speed / shortSide
  dust.floor = state.echoFloor
  dust.tile = 4 * Math.max(state.dustScale, 1) / shortSide / Math.max(state.dustShell, 0.001)
  // The noise the clouds are cut from lies some 0.14 round a half
  dust.level = 0.30 + 0.34 * Math.min(state.dustThreshold, 0.99)
  dust.edge = Math.max(state.dustEdge, 0.01) * 0.8
  dust.curl = state.dustWarp
  // Echo Brightness is the flash's light as a whole: a shorter flash lights a thinner layer of the dust, and that much brighter
  dust.power = 0.125 * echo * state.dustVolume / Math.min(dust.decay, 0.25 * Math.max(state.dustShell, 0.02))
  dust.reach = Math.max(state.echoReach * width / shortSide, 0.01)
  dust.forward = state.dustForward
  dust.sweep = state.dustSweep
  dust.shell = state.dustShell
  dust.depth = state.dustShellDepth
  // Thin enough that light comes from the clouds' whole depth: thicker, a lit cloud is an even sheet with no folds
  dust.dims = 12 * state.dustDims * state.dustVolume
  dust.starlight = 0.5 * state.dustStarlight * state.dustVolume
  dust.threads = state.dustThreads
  dust.contrast = state.dustContrast
  dust.hollows = state.dustHollows
  dust.haze = state.dustHaze
  dust.seed = state.dustSeed
  dust.cools = 0.5 * state.echoTintEase
  dust.rough = state.dustRoughness
  dust.core = state.dustCore * state.dustVolume
}
