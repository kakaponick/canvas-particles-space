// The star cluster's programs (star_cluster.ts says the law, star_cluster_pass.ts draws them):
//
// - the stars (clusterStarVertexShaderSource): a quad a star by its number alone, its place, light and heat drawn from the
//   population's tables, its picture the telescope's point (telescopeStar);
// - the dust (clusterDustFragmentShaderSource): each pixel's ray through the cloud the cluster stands in, lit by its
//   brightest stars, and the share of the light behind that it lets by;
// - the join (clusterJoinFragmentShaderSource): the light of the stars too faint to be drawn, the whole on the picture's
//   scale, the field's trails over it.
//
// Lengths are the radius that holds half the cluster's stars as seen, light the faintest drawn star's. GLSL ES 3.00

import { PARTED_GLSL } from './galaxy_shaders'
import { SKY_ROWS, TELESCOPE_GLSL, TELESCOPE_READS } from './composite_sky'
import { DUST_FORWARD, dustDims } from './nebula'
import { SHIFT_GLSL } from './shift_light'
import { CLUSTER_KINDS } from './star_cluster'
import { SUPERNOVA_NOISE_GLSL, SUPERNOVA_VOLUME, supernovaVolumeFragment } from './supernova_glsl'
import { declareRows, declareSent, type UniformRows } from './uniform_rows'

export const CLUSTER_ROWS = {
  // The camera's place in the cluster's frame; the focal length with the zoom, CSS pixels
  clusterEye: ['at.x', 'at.y', 'at.z', 'focal'],
  // The camera's right, down and ahead there; where straight ahead stands on the picture as it is drawn, CSS pixels
  clusterRight: ['to.x', 'to.y', 'to.z', 'middleX'],
  clusterDown: ['to.x', 'to.y', 'to.z', 'middleY'],
  clusterAhead: ['to.x', 'to.y', 'to.z', 'seed'],
  // The stars: how many; the tables' points for each e-fold of a rank; the light of one of the faintest at a distance of 1;
  // the light under which nothing of a star is seen
  clusterLight: ['stars', 'ranks', 'exposure', 'least'],
  // The share of the stars in clumps, how far the heavy ones have sunk
  clusterCrowd: ['clumps', 'segregation'],
  // The heat of a body the picture shows white, and how deep its colours are against the telescope's own
  clusterTint: ['white', 'deep'],
  // The picture's curve: what the light is multiplied by, one over the curve at white; the field's trails; device pixels a CSS one
  clusterCurve: ['lifts', 'scale', 'trail', 'ratio'],
  // King's law for the stars too faint to be drawn: one over the core squared, the curve's value at the edge, the light of
  // all of them over a square of the core's side, the heat of the faintest drawn
  clusterKing: ['core', 'edge', 'light', 'kelvin'],
  // The cloud of dust: its depth over a unit of way in its middle, one over its reach squared, the share of it in threads,
  // where in the turbulence it is cut from
  clusterCloud: ['depth', 'reach', 'streaks', 'from'],
  // The light it throws: a star's over the square of the way to the dust, and how much bluer
  clusterThrown: ['light', 'blue'],
  // Where the centre, the cluster's own middle, parts it, as the galaxy's (galaxyPart and galaxyCentre of galaxy_shaders.ts)
  clusterPart: ['side', 'which', 'bends']
} as const satisfies UniformRows

const HEAD = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
`

const vec3 = (values: readonly number[]) => `vec3(${values.map(value => value.toFixed(4)).join(', ')})`

// The middle wavelengths, nanometres, of the filters a star's colour is taken through (starTint), shown red, green and blue
const FILTER_WAVES = [814, 555, 435]

// The telescope the stars are seen through and what it reads, and a star's colour through it, of a luminance of 1
const SEEN_GLSL = `${declareSent(TELESCOPE_READS)}
${declareRows({ starLook: SKY_ROWS.starLook })}
${TELESCOPE_GLSL}

  vec3 seenTint (float kelvin) {
    vec3 tint = starTint(kelvin, u_clusterTint_white, u_clusterTint_deep);
    return tint / dot(tint, LUMA);
  }
`

/** Star `i`: its kind and place. The tables are star_cluster.ts's */
export const CLUSTER_STAR_GLSL = `${SUPERNOVA_NOISE_GLSL}
  const int POINTS = ${CLUSTER_KINDS};
  uniform vec4 u_clusterKinds[${CLUSTER_KINDS}];
  uniform vec4 u_clusterMore[${CLUSTER_KINDS}];

  vec3 wayOf (vec2 h) {
    float z = 2.0 * h.x - 1.0;
    float round_ = 6.28318530718 * h.y;
    return vec3(sqrt(max(1.0 - z * z, 0.0)) * vec2(cos(round_), sin(round_)), z);
  }

  // The way out of King's law that holds a share of the stars
  float kingRadius (float share) {
    float at = (share < 0.5 ? pow(0.25 * share, 0.33333333) : 1.0 - sqrt(0.5 * (1.0 - share))) * float(POINTS - 1);
    float low = min(floor(at), float(POINTS - 2));
    int j = int(low);
    return mix(u_clusterMore[j].x, u_clusterMore[j + 1].x, at - low);
  }

  // Star "i"'s light over the faintest's and its heat, both from its rank by brightness (the brightest first), each
  // star somewhere within its own rank
  vec2 starKind (int i, vec4 a, out float mass) {
    float rank = float(i) + a.x;
    float at = min(log(1.0 + rank) * u_clusterLight_ranks, float(POINTS - 1));
    float low = min(floor(at), float(POINTS - 2));
    int j = int(low);
    vec4 kind = mix(u_clusterKinds[j], u_clusterKinds[j + 1], at - low);
    mass = mix(u_clusterMore[j].y, u_clusterMore[j + 1].y, at - low);
    return vec2(exp(kind.x), a.y < kind.w ? kind.z * exp(0.12 * (a.z - 0.5)) : kind.y * (1.0 + 0.06 * (a.z - 0.5)));
  }

  vec3 starPlace (int i, vec4 b, float mass, uint seed) {
    vec3 way = wayOf(b.xy);
    vec4 c = chance(uvec4(uint(i), 2u, seed, 5u));
    // Equipartition: a heavy star moves slower and keeps nearer the middle, by the root of its mass
    float out_ = kingRadius(b.z) * pow(mass, -0.5 * u_clusterCrowd_segregation);
    vec3 at = way * out_;
    if (c.x < u_clusterCrowd_clumps) {
      // The clumps a young cluster is born in: the first hold the most stars
      uint one = uint(9.0 * c.y * c.y);
      vec4 d = chance(uvec4(one, 7u, seed, 11u));
      vec4 e = chance(uvec4(one, 8u, seed, 11u));
      at = wayOf(d.xy) * (0.25 + 1.1 * d.z) + at * mix(0.14, 0.42, e.x * e.x);
    }
    return at;
  }
`

/** Texels along the volume of turbulence the dust is cut from, laid by the supernova's own text (supernova_glsl.ts) */
export const CLUSTER_VOLUME = 128
export const clusterVolumeFragmentShaderSource = supernovaVolumeFragment.split(`${SUPERNOVA_VOLUME}.0`).join(`${CLUSTER_VOLUME}.0`)

/** The matrix, by columns, that turns a vector about an axis by an angle (Rodrigues) */
function turnAbout (axis: [number, number, number], angle: number) {
  const long = Math.hypot(...axis)
  const [x, y, z] = axis.map(part => part / long)
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const k = 1 - c
  return [c + x * x * k, x * y * k + z * s, x * z * k - y * s, x * y * k - z * s, c + y * y * k, y * z * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k]
}

const CLOUD_GLSL = `  precision highp sampler3D;
  uniform sampler3D u_clusterNoise;
  // How much the dust dims each of the telescope's three colours against the green
  const vec3 DIMS = ${vec3(FILTER_WAVES.map(dustDims))};

  // The dust's depth over a unit of way at a place, its threads smoothed out: a cloud with no edge, in soft veils
  float cloudAt (vec3 p) {
    float falls = exp(-1.5 * dot(p, p) * u_clusterCloud_reach);
    vec3 from = u_clusterCloud_from * vec3(0.137, 0.271, 0.419);
    vec4 wide = textureLod(u_clusterNoise, p * 0.10 + from, 2.0);
    vec4 near = textureLod(u_clusterNoise, p * 0.42 + from.zxy + 0.13 * wide.wxy, 1.0);
    return u_clusterCloud_depth * falls * exp(7.0 * (wide.y - 0.5) + 9.0 * (near.x - 0.5) - 1.1);
  }
`

/** Where the dust's sheets lie and how much of it a way through them meets, run by scripts/laws/star_cluster.mjs too */
export const CLUSTER_SHEETS_GLSL = `  // Sheets a unit of the folds' field
  const float SHEETS = 2.0;
  // Half a sheet's thickness, of the way to the next
  const float THICK = 0.1;

  // The slow swells that fold the sheets and bend the field, some 1 either way: waves on waves, so they run smooth however
  // near they are seen
  vec3 swells (vec3 p) {
    vec3 at = p * 0.95 + u_clusterCloud_from * vec3(1.31, 2.17, 0.73);
    vec3 wide = sin(at.yzx + 1.3 * sin(0.71 * at.zxy + 0.9));
    return 0.62 * wide + 0.34 * sin(2.3 * at.zxy + 1.6 * wide.yzx);
  }

  // The dust's share in threads lies in thin folded sheets, one within another: the levels of a field of swells alone, so
  // they face every way alike and no side of the cloud is their edge. A whole number on a sheet's middle; the folds are as
  // wide as the cloud, with finer ones on them, or a sheet seen edge-on is a plain ribbon
  float sheetAt (vec3 p) {
    vec3 at = 0.8 * sqrt(u_clusterCloud_reach) * p;
    return dot(swells(at + 26.0) + 0.08 * swells(3.3 * at.zxy + 4.0), vec3(1.1, -0.9, 1.0)) * SHEETS;
  }

  // The sheets' dust from the first of them to a level, the cloud's own on the mean: each is a layer THICK of the way to
  // the next to either side, thinning off to nothing. The difference between two places over the levels between them is the dust on
  // the way, whole at any slant, along a sheet too
  float sheeted (float level) {
    float nearest = floor(level + 0.5);
    return nearest - 0.5 + smoothstep(-THICK, THICK, level - nearest);
  }`

// A turn by 2.4 radians about an axis 55 degrees off the first star's threads, by columns
const THREADS_TURN = turnAbout([0.62, 0.36, 0.7], 2.4).map(x => x.toFixed(7)).join(', ')

/** The brightest stars, which light the dust: each its place, its light and its colour's red and blue over the green */
export const CLUSTER_LAMPS = 8

export const clusterDustVertexShaderSource = `${HEAD}
${declareRows(CLUSTER_ROWS)}
  in vec2 a_position;
  flat out vec4 v_lamp[${CLUSTER_LAMPS}];
  flat out vec4 v_hue[${CLUSTER_LAMPS / 2}];

${SHIFT_GLSL}
${SEEN_GLSL}
${CLUSTER_STAR_GLSL}
  void main () {
    uint seed = uint(u_clusterAhead_seed) * 131u;
    // Dust throws the blue more, by a power of the light's frequency
    vec3 throws = pow(${vec3(FILTER_WAVES.map(wave => FILTER_WAVES[1] / wave))}, vec3(u_clusterThrown_blue));
    vec2 hues[${CLUSTER_LAMPS}];
    for (int i = 0; i < ${CLUSTER_LAMPS}; i++) {
      vec4 a = chance(uvec4(uint(i), 0u, seed, 5u));
      vec4 b = chance(uvec4(uint(i), 1u, seed, 5u));
      float mass;
      vec2 kind = starKind(i, a, mass);
      vec3 tint = seenTint(kind.y) * throws;
      v_lamp[i] = vec4(starPlace(i, b, mass, seed), float(i) >= u_clusterLight_stars ? 0.0 : kind.x * tint.g * u_clusterThrown_light);
      hues[i] = tint.rb / tint.g;
    }
    for (int i = 0; i < ${CLUSTER_LAMPS / 2}; i++) v_hue[i] = vec4(hues[2 * i], hues[2 * i + 1]);
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

export const clusterDustFragmentShaderSource = `${HEAD}${PARTED_GLSL}
${declareRows(CLUSTER_ROWS)}
  flat in vec4 v_lamp[${CLUSTER_LAMPS}];
  flat in vec4 v_hue[${CLUSTER_LAMPS / 2}];
  // The light thrown to the camera, and the share of the green light behind that comes through
  out vec4 light;

${CLOUD_GLSL}
  const int STEPS = 20;
  // Nearer a star than this its own light has driven the dust away, and its glare hides it
  const float CLEARED = 0.03;
  // How far off the brightest star parts the threads
  const float PARTED = 0.15;
  // A thread's own thickness, which the ray runs through the longer the more aslant it meets the sheet
  const float STRAND = 0.0025;
  // The longest way inside one thread, where the ray runs along its sheet: its own bends end it
  const float ALONG_MOST = 0.02;
  // Levels to a unit of way, halved, under which a ray runs along a sheet more than through it
  const float GRAZES = 0.18;

${CLUSTER_SHEETS_GLSL}
  // Which way each star's threads run, and the way across them within their sheets, laid once a ray: the first's by the
  // Seed, the next one's the last's turned 2.4 radians about an axis aslant to both
  vec3 across[${CLUSTER_LAMPS}];
  vec3 along[${CLUSTER_LAMPS}];
  void aimThreads () {
    const mat3 ON = mat3(${THREADS_TURN});
    float turn = 6.2831853 * u_clusterCloud_from;
    mat2 aim = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
    vec3 over = vec3(aim * vec2(0.42, -0.88), -0.21);
    vec3 on = vec3(aim * vec2(0.88, 0.45), -0.13);
    for (int i = 0; i < ${CLUSTER_LAMPS}; i++) {
      across[i] = over;
      along[i] = on;
      over = ON * over;
      on = ON * on;
    }
  }

  // A place among the threads: across, along, which weave, and how fast "way" crosses them. The cloud drifts past the
  // stars it lights, and each parts it as far off as the pressure of its light holds the drift (by the root of its light):
  // round each star the threads run a way of their own in space and bend about it, as a stream about a ball, and between
  // two the ways pass into one another, by the light of each there
  vec4 combed (vec3 p, vec3 way) {
    vec4 sum = vec4(0.0);
    float all = 1e-20;
    for (int i = 0; i < ${CLUSTER_LAMPS}; i++) {
      vec3 off = p - v_lamp[i].xyz;
      float weighs = v_lamp[i].w / (dot(off, off) + 0.02);
      weighs *= weighs;
      vec2 at = vec2(dot(off, across[i]), dot(off, along[i]));
      float far2 = dot(at, at);
      at.x *= far2 / (far2 + PARTED * PARTED * v_lamp[i].w / v_lamp[0].w);
      sum += weighs * vec4(at, 0.23 * float(i), abs(dot(way, across[i])));
      all += weighs;
    }
    return sum / all;
  }

  // A sheet's threads at a place, 1 on the mean: two weaves of fine ones laid a little aslant, broader ones under both,
  // cut from the turbulence drawn out along them. "wide": a pixel's width there; "deep": the ray's way inside the sheet,
  // which runs the threads it crosses into one another. Each is read as fine as those two show. Each reading drifts
  // through the volume as it crosses the threads, so none comes back
  float threadsAt (vec3 p, vec3 way, float sheet, float wide, float deep) {
    vec3 from = u_clusterCloud_from * vec3(0.271, 0.419, 0.137) + 0.37 * sheet;
    vec4 comb = combed(p + 0.52 * swells(p + 1.7 * sheet) + 0.10 * swells(2.3 * p - 0.9 * sheet), way);
    float aslant = comb.x + 0.21 * comb.y;
    from += comb.z;
    float level = log2(max(wide, deep * comb.w) * ${CLUSTER_VOLUME}.0);
    float one = textureLod(u_clusterNoise, vec3(comb.x * 24.0, comb.y * 0.9, comb.x * 0.31) + from.yzx, max(level + 4.6, 0.0)).x;
    float other = textureLod(u_clusterNoise, vec3(aslant * 17.0, comb.y * 0.7, aslant * 0.27) + from, max(level + 4.1, 0.0)).y;
    float broad = textureLod(u_clusterNoise, vec3(comb.x * 4.7, comb.y * 0.3, comb.x * 0.23) + from.zxy, max(level + 2.2, 0.0)).x;
    return exp(2.6 * (one - 0.5) + 2.6 * (other - 0.5) + 3.4 * (broad - 0.5) - 0.1);
  }

  // Share of four stars' light a grain turns to the camera (Henyey and Greenstein 1941), forward the most. "to": along
  // the ray to where it passes each nearest; "near": how near
  vec4 turned (vec4 to, vec4 near) {
    const float G = ${DUST_FORWARD};
    vec4 bend = inversesqrt(1.0 + G * G - 2.0 * G * to * inversesqrt(to * to + near * near));
    return (1.0 - G * G) * bend * bend * bend;
  }

  void main () {
    vec2 px = gl_FragCoord.xy / u_clusterCurve_ratio;
    vec3 way = normalize(u_clusterRight_to * ((px.x - u_clusterRight_middleX) / u_clusterEye_focal)
      + u_clusterDown_to * ((px.y - u_clusterDown_middleY) / u_clusterEye_focal) + u_clusterAhead_to);
    vec3 eye = u_clusterEye_at;
    float past = u_clusterPart_side > 1.5 ? pastCentre(eye, way, vec4(vec3(0.0), u_clusterPart_bends)) : -dot(eye, way);
    // The stretch of the ray in the sphere past which too little dust is left to see
    float bound2 = 2.8 / u_clusterCloud_reach;
    float along = -dot(eye, way);
    float miss2 = dot(eye, eye) - along * along;
    light = vec4(0.0, 0.0, 0.0, 1.0);
    if (miss2 >= bound2) return;
    float half_ = sqrt(bound2 - miss2);
    float from = max(along - half_, 0.0);
    float to = along + half_;
    if (u_clusterPart_side > 1.5) from = max(from, past);
    else if (u_clusterPart_side > 0.5) to = min(to, past);
    if (to <= from) return;

    // Where the ray passes each star nearest, and how near: a star's light over a step is then exact, however near
    vec4 near1;
    vec4 near2;
    vec4 past1;
    vec4 past2;
    for (int i = 0; i < 4; i++) {
      vec3 a = v_lamp[i].xyz - eye;
      vec3 b = v_lamp[i + 4].xyz - eye;
      past1[i] = dot(a, way);
      past2[i] = dot(b, way);
      near1[i] = sqrt(max(dot(a, a) - past1[i] * past1[i], 0.0) + CLEARED * CLEARED);
      near2[i] = sqrt(max(dot(b, b) - past2[i] * past2[i], 0.0) + CLEARED * CLEARED);
    }
    vec4 give1 = vec4(v_lamp[0].w, v_lamp[1].w, v_lamp[2].w, v_lamp[3].w) / near1;
    vec4 give2 = vec4(v_lamp[4].w, v_lamp[5].w, v_lamp[6].w, v_lamp[7].w) / near2;
    vec4 red1 = vec4(v_hue[0].x, v_hue[0].z, v_hue[1].x, v_hue[1].z);
    vec4 blue1 = vec4(v_hue[0].y, v_hue[0].w, v_hue[1].y, v_hue[1].w);
    vec4 red2 = vec4(v_hue[2].x, v_hue[2].z, v_hue[3].x, v_hue[3].z);
    vec4 blue2 = vec4(v_hue[2].y, v_hue[2].w, v_hue[3].y, v_hue[3].w);

    float deep = (to - from) / float(STEPS);
    float soft = 1.0 - u_clusterCloud_streaks;
    vec3 through = vec3(1.0);
    vec3 sum = vec3(0.0);
    vec4 done1 = atan((from - past1) / near1);
    vec4 done2 = atan((from - past2) / near2);
    float under = 0.0;
    if (u_clusterCloud_streaks > 0.0) {
      aimThreads();
      under = sheetAt(eye + from * way);
    }
    // The cloud is read where one step ends and the next begins, and is even between
    float cloud = cloudAt(eye + from * way);
    for (int k = 0; k < STEPS; k++) {
      float t0 = from + float(k) * deep;
      float t = t0 + 0.5 * deep;
      float clouded = cloudAt(eye + (t0 + deep) * way);
      vec4 next1 = atan((t0 + deep - past1) / near1);
      vec4 next2 = atan((t0 + deep - past2) / near2);
      if (soft > 0.0) {
        float depth = soft * 0.5 * (cloud + clouded);
        vec4 lit1 = give1 * (next1 - done1) * turned(past1 - t, near1);
        vec4 lit2 = give2 * (next2 - done2) * turned(past2 - t, near2);
        vec3 dims = depth * deep * DIMS;
        sum += through * exp(-0.5 * dims) * depth * vec3(dot(lit1, red1) + dot(lit2, red2), dot(lit1, vec4(1.0)) + dot(lit2, vec4(1.0)), dot(lit1, blue1) + dot(lit2, blue2));
        through *= exp(-dims);
      }
      done1 = next1;
      done2 = next2;
      // The sheets are looked for twice a step, by the levels at each half's ends
      if (u_clusterCloud_streaks > 0.0) for (int half_k = 0; half_k < 2; half_k++) {
        float t1 = t0 + 0.5 * float(half_k) * deep;
        float over = sheetAt(eye + (t1 + 0.5 * deep) * way);
        float climbs = over - under;
        // Along a sheet its density itself, and never a way of no levels
        if (abs(climbs) < 1e-3) climbs = climbs < 0.0 ? -1e-3 : 1e-3;
        float share = (sheeted(under + climbs) - sheeted(under)) / climbs;
        float middle = 0.5 * (under + over);
        under = over;
        if (share <= 0.0) continue;
        // The sheet met, or the nearest, and where its middle lies, past the step's ends too: the threads of one sheet
        // are read at one place by every step in it. Where the ray runs along the sheet that place is the step's own
        // middle, come to smoothly: a bare quotient leaps from end to end there, and draws a cross in the dust
        float sheet = floor(middle + 0.5);
        float met = max(t1 + 0.5 * deep * (0.5 + (sheet - middle) * climbs / (climbs * climbs + GRAZES * GRAZES * deep * deep)), 0.0);
        float at = clamp(met, t1, t1 + 0.5 * deep);
        float depth = u_clusterCloud_streaks * mix(cloud, clouded, (at - t0) / deep) * share * 0.5 * deep;
        vec4 off1 = (at - past1) * (at - past1) + near1 * near1;
        vec4 off2 = (at - past2) * (at - past2) + near2 * near2;
        vec4 lit1 = give1 * near1 / off1 * turned(past1 - at, near1);
        vec4 lit2 = give2 * near2 / off2 * turned(past2 - at, near2);
        // Threads are cut where they show: in dust that dims by a thousandth, or throws a thousandth of white
        if (depth > 0.001 || depth * (dot(lit1, vec4(1.0)) + dot(lit2, vec4(1.0))) * u_clusterCurve_lifts > 0.001) {
          depth *= threadsAt(eye + met * way, way, sheet, met / u_clusterEye_focal, min(STRAND * SHEETS * deep / abs(climbs), ALONG_MOST));
          vec3 dims = depth * DIMS;
          sum += through * exp(-0.5 * dims) * depth * vec3(dot(lit1, red1) + dot(lit2, red2), dot(lit1, vec4(1.0)) + dot(lit2, vec4(1.0)), dot(lit1, blue1) + dot(lit2, blue2));
          through *= exp(-dims);
        }
      }
      cloud = clouded;
    }
    light = vec4(min(sum, 60000.0), through.g);
  }
`

export const clusterStarVertexShaderSource = `${HEAD}${PARTED_GLSL}
${declareRows(CLUSTER_ROWS)}
  uniform vec2 u_resolution;
  out vec2 v_off;
  flat out vec3 v_tint;
  flat out vec2 v_flux;
  flat out vec3 v_own;

${SHIFT_GLSL}
${SEEN_GLSL}
${CLUSTER_STAR_GLSL}
${CLOUD_GLSL}
  void main () {
    int i = gl_VertexID >> 2;
    vec2 corner = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2.0 - 1.0;
    uint seed = uint(u_clusterAhead_seed) * 131u;
    vec4 a = chance(uvec4(uint(i), 0u, seed, 5u));
    vec4 b = chance(uvec4(uint(i), 1u, seed, 5u));
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    v_off = vec2(0.0);
    v_tint = vec3(0.0);
    v_flux = vec2(0.0, 1.0);
    v_own = vec3(0.5);
    float mass;
    vec2 kind = starKind(i, a, mass);
    vec3 at = starPlace(i, b, mass, seed);
    vec3 off = at - u_clusterEye_at;
    float ahead = dot(off, u_clusterAhead_to);
    if (ahead < 1e-4) return;
    vec3 seen = off;
    float swells = 1.0;
    if (u_clusterPart_side > 0.0) {
      // Which side of the centre it stands on, along its own ray
      bool beyond = dot(at, off) > 0.0;
      if (beyond != (u_clusterPart_side > 1.5)) return;
      if (beyond) seen = seenPast(u_clusterEye_at, off, vec4(vec3(0.0), u_clusterPart_bends), swells);
      ahead = dot(seen, u_clusterAhead_to);
      if (ahead < 1e-4) return;
    }
    vec2 px = vec2(dot(seen, u_clusterRight_to), dot(seen, u_clusterDown_to)) * (u_clusterEye_focal / ahead) + vec2(u_clusterRight_middleX, u_clusterDown_middleY);
    frameAt = px - 0.5 * u_resolution / u_clusterCurve_ratio;
    // Capped: past what a half float holds there is only white
    float flux = min(swells * u_clusterLight_exposure * kind.x / dot(off, off), 2e4);
    vec3 tint = seenTint(kind.y);
    if (u_clusterCloud_depth > 0.0) {
      // The dust on its way, in a few steps through the cloud's own sphere
      float far = length(off);
      vec3 way = off / far;
      float along = -dot(u_clusterEye_at, way);
      float half2 = 2.8 / u_clusterCloud_reach - dot(u_clusterEye_at, u_clusterEye_at) + along * along;
      if (half2 > 0.0) {
        float from = max(along - sqrt(half2), 0.0);
        float deep = (min(along + sqrt(half2), far) - from) / 8.0;
        float depth = 0.0;
        if (deep > 0.0) for (int k = 0; k < 8; k++) depth += cloudAt(u_clusterEye_at + (from + (float(k) + 0.5) * deep) * way) * deep;
        tint *= exp(-depth * DIMS);
      }
    }
    float most = max(tint.r, max(tint.g, tint.b));
    if (flux * most < u_clusterLight_least) return;
    float reach = telescopeReach(flux * most, u_clusterLight_least);
    // A ghost ends at its rim, which stands clear of the quad's faded edge
    if (reach > starReach(flux * most, u_clusterLight_least)) reach /= 0.84;
    // As wide as its light shows, however bright and however large the frame: a cap here cut a bright halo to a square
    reach = max(reach, 2.5);
    v_tint = tint;
    v_flux = vec2(flux, reach);
    v_own = chance(uvec4(uint(i), 3u, seed, 5u)).xyz;
    v_off = corner * reach;
    vec2 to = (px + v_off) * u_clusterCurve_ratio;
    gl_Position = vec4(to / u_resolution * 2.0 - 1.0, 0.0, 1.0);
  }
`

export const clusterStarFragmentShaderSource = `${HEAD}
${declareSent(TELESCOPE_READS)}
${declareRows({ starLook: SKY_ROWS.starLook, clusterCurve: CLUSTER_ROWS.clusterCurve })}
  uniform vec2 u_resolution;
  in vec2 v_off;
  flat in vec3 v_tint;
  flat in vec2 v_flux;
  flat in vec3 v_own;
  out vec4 light;

${TELESCOPE_GLSL}
  void main () {
    // Faded at the quad's edge, so no square shows
    vec2 out_ = abs(v_off) / v_flux.y;
    float fades = 1.0 - smoothstep(0.85, 1.0, max(out_.x, out_.y));
    starOwn = v_own;
    frameAt = (gl_FragCoord.xy - 0.5 * u_resolution) / u_clusterCurve_ratio;
    light = vec4(telescopeStar(v_off, v_tint, v_flux.x) * fades, 0.0);
  }
`

export const clusterJoinVertexShaderSource = `#version 300 es
  precision highp float;
${declareRows({ clusterTint: CLUSTER_ROWS.clusterTint, clusterKing: CLUSTER_ROWS.clusterKing })}
  in vec2 a_position;
  flat out vec3 v_glow;

${SHIFT_GLSL}
${SEEN_GLSL}
  void main () {
    v_glow = seenTint(u_clusterKing_kelvin) * u_clusterKing_light;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

/** The light too faint to be drawn, along a ray from "eye" the way "way" */
export const CLUSTER_GLOW_GLSL = `  // How many stars stand along a ray, over those of the middle's square: King's law across the sky, and of a ray that starts
  // among them the share before it, by the law's near twin whose half ray is exact, (1 + (r / core)^2)^-3/2 (Hubble)
  float kingAlong (vec3 eye, vec3 way) {
    float along = dot(eye, way);
    float miss = max(dot(eye, eye) - along * along, 0.0) * u_clusterKing_core;
    float gap = max(inversesqrt(1.0 + miss) - u_clusterKing_edge, 0.0);
    float from = along * sqrt(u_clusterKing_core);
    return gap * gap * 0.5 * (1.0 - from * inversesqrt(1.0 + miss + from * from));
  }
`

export const clusterJoinFragmentShaderSource = `${HEAD}${PARTED_GLSL}
${declareRows(CLUSTER_ROWS)}
  uniform sampler2DArray u_clusterRays;
  uniform sampler2D u_trails;
  flat in vec3 v_glow;
  out vec4 joined;

${CLUSTER_GLOW_GLSL}
  void main () {
    ivec2 texel = ivec2(gl_FragCoord.xy);
    if (u_clusterPart_which > 0.5) texel.y = textureSize(u_clusterRays, 0).y - 1 - texel.y;
    vec4 light = texelFetch(u_clusterRays, ivec3(texel, 0), 0);
    vec2 px = (vec2(texel) + 0.5) / u_clusterCurve_ratio;
    vec3 way = normalize(u_clusterRight_to * ((px.x - u_clusterRight_middleX) / u_clusterEye_focal)
      + u_clusterDown_to * ((px.y - u_clusterDown_middleY) / u_clusterEye_focal) + u_clusterAhead_to);
    bool parted = u_clusterPart_which > 0.5 && u_clusterPart_which < 2.5;
    vec4 nearer = vec4(0.0, 0.0, 0.0, 1.0);
    vec3 eye = u_clusterEye_at;
    float lets = light.a;
    if (parted) {
      // The glow before the centre and past it, each on its own stretch of the ray, and both parts as one ray brings them
      vec3 on = way;
      float past = pastCentre(eye, on, vec4(vec3(0.0), u_clusterPart_bends));
      vec3 there = eye + past * on;
      nearer = texelFetch(u_clusterRays, ivec3(texel, 1), 0);
      nearer.rgb += v_glow * (kingAlong(u_clusterEye_at, way) - kingAlong(there, way)) * nearer.a;
      light.rgb = nearer.rgb + (light.rgb + v_glow * kingAlong(there, on) * light.a) * nearer.a;
    } else light.rgb += v_glow * kingAlong(eye, way) * light.a;
    vec3 all = min(light.rgb, 65504.0);
    // A photograph's scale: asinh of the light (Lupton and others 2004), each colour by itself, so what is past white
    // burns white and keeps its colour in the glow round it
    vec3 shown = asinh(all * u_clusterCurve_lifts) * u_clusterCurve_scale;
    vec3 trails = clamp(texelFetch(u_trails, texel, 0).rgb, 0.0, 65504.0) * u_clusterCurve_trail;
    vec3 colour = pow(shown, vec3(SCREEN_GAMMA));
    if (parted) {
      // Each part's share of the light the curve shows for both (galaxyJoinFragmentShaderSource)
      const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
      vec3 before = colour * clamp(dot(nearer.rgb, LUMA) / max(dot(all, LUMA), 1e-9), 0.0, 1.0);
      if (u_clusterPart_which > 1.5) {
        colour = before;
        lets = nearer.a;
      } else colour = (colour - before) / max(nearer.a, 0.001);
    }
    joined = vec4(colour + trails, lets);
  }
`.replace('SCREEN_GAMMA', '2.2')
