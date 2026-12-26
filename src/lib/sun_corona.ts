// The text of a near star's passes but its white face's (sun_glsl.ts): what the far ultraviolet and an eclipse show of it,
// all of it by the one field of sun.ts. sun_pass.ts makes and draws them.
//
// - The reach (sunReachFragment): the field at each place of the surface and whether its line comes back down or runs out
//   past the source surface, a cube laid when the field changes. Coronal holes stand where it runs out.
// - The skin (sunSkinFragment): the surface in one wavelength, a cube laid when the field or the wavelength changes: the
//   network, the mottling drawn out along the field's way over the surface, the patches of the regions, bright points.
// - The lines (sunLineFragment): field lines followed from their feet, a step a draw, each draw reading the last one's
//   places: two arrays of textures take turns, so none is read while it is drawn. Laid when the field changes.
// - The strands (sunStrandVertex): each line as a ribbon a hair wide whose light adds to the rest, since the corona is
//   thin: loops, the fans over a spot, the plumes of the poles, an eclipse's rays. With them go the cool threads of the
//   prominences, which shine past the limb in 304 and stand dark before the face as filaments in every line.
// - The far picture (sunFarFragment): the skin, the corona's even glow summed along the ray, the strands, and the colours
//   the observatory shows that wavelength in. Or the eclipse: the Moon, and the corona about it.
//
// Simplifications (the operator's standing word, 09.12.2026, taken 26.12.2026):
// - The gas is laid on the field, not worked out: how bright a line is, and over which part of it, is a chance's, its fall
//   with the height a set one, and the skin is noise drawn out along the field. It holds for how such a star looks, at no
//   setting for what one place of it does; nature's law is the gas's heat and flow along every line, a simulation of days.
// - Prominences stand where chance puts them, not over the line where the field turns over: the picture is wrong where a
//   region's own line is looked at closely. Nature's law would search that line on the reach's cube, a pass more a field.

import { REGION_CHARGES, SUN_REGIONS } from './sun'
import { SUN_CELLS_GLSL, SUN_FIELD_GLSL, SUN_VIEW_GLSL } from './sun_glsl'
import { SUPERNOVA_NOISE_GLSL } from './supernova_glsl'
import { declareRows, type UniformRows } from './uniform_rows'

/** Texels a side of a face of the reach's cube, and of the skin's */
export const SUN_REACH = 160
export const SUN_SKIN = 1024
/** Lines a side of their textures, and the places of each */
export const SUN_LINES_SIDE = 128
export const SUN_LINE_POINTS = 80
/** The threads of the prominences, drawn after the lines: so many prominences of so many threads */
export const SUN_PROMINENCES = 9
export const PROMINENCE_THREADS = 150

export const SUN_FAR_ROWS = {
  // Which light: 1 to 3 the lines at 171, 193 and 304 angstrom, 4 an eclipse; how much of the skin's contrast, how dark
  // the holes, how dark the filaments
  sunLine: ['seen', 'network', 'holes', 'cool'],
  // The strands' light, how many lines, the even glow's light, how high it reaches in radii
  sunGlow: ['loops', 'count', 'corona', 'height'],
  // The picture's range, the eclipse's sky, how far its rays stand out
  sunShow: ['range', 'sky', 'rays', 'pixel']
} as const satisfies UniformRows

const FACE_GLSL = `
  vec3 faceWay (vec2 at, int face) {
    if (face == 0) return vec3(1.0, -at.y, -at.x);
    if (face == 1) return vec3(-1.0, -at.y, at.x);
    if (face == 2) return vec3(at.x, 1.0, at.y);
    if (face == 3) return vec3(at.x, -1.0, -at.y);
    if (face == 4) return vec3(at.x, -at.y, 1.0);
    return vec3(-at.x, -at.y, -1.0);
  }
`

// One step along the field: the line's own way, by the midpoint, as long as the field is even there
const STEP_GLSL = `
  vec3 followed (vec3 at, float side) {
    float high = length(at) - 1.0;
    float step_ = clamp(0.17 * (high + 0.020), 0.0022, 0.110 + 0.35 * max(high + 1.0 - u_sunMore_source, 0.0));
    vec3 way = normalize(sunField(at)) * side;
    way = normalize(sunField(at + 0.5 * step_ * way)) * side;
    return at + step_ * way;
  }
`

export const sunReachFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform float u_slice;
  out vec4 laid;
${SUN_VIEW_GLSL}
${SUN_FIELD_GLSL}
${FACE_GLSL}
${STEP_GLSL}
  void main () {
    vec3 at = normalize(faceWay(2.0 * gl_FragCoord.xy / ${SUN_REACH}.0 - 1.0, int(u_slice)));
    vec3 b = sunField(at);
    float side = sign(dot(b, at));
    vec3 p = at;
    float open = 0.0;
    for (int i = 0; i < 56; i++) {
      p = followed(p, side);
      float r = length(p);
      if (r < 1.0) break;
      if (r > 0.98 * u_sunMore_source) { open = 1.0; break; }
    }
    laid = vec4(b, open);
  }
`

export const sunSkinFragment = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler3D;
  precision highp samplerCube;
  uniform float u_slice;
  out vec4 laid;
${SUN_VIEW_GLSL}
${declareRows(SUN_FAR_ROWS)}
  uniform sampler3D u_sunNoise;
  uniform samplerCube u_sunReach;
${FACE_GLSL}
${SUPERNOVA_NOISE_GLSL}
${SUN_CELLS_GLSL}
  vec4 grainAt (vec3 p, float level) { return textureLod(u_sunNoise, p + 0.13 * u_sunMore_seed, level); }

  // The way threads lie at a place: along the field over the surface where a region's is strong, elsewhere along the
  // small fields of the network, which turn from one cell to the next
  vec3 lie (vec3 at) {
    vec3 b = textureLod(u_sunReach, at, 0.0).xyz;
    vec3 way = 1.6 * b / (length(b) + 14.0) + 3.4 * (grainAt(at * 1.9, 2.0).xyw - 0.5);
    way -= at * dot(at, way);
    return way / max(length(way), 1e-3);
  }

  // The small regions of the quiet star, a few hundred over it, each two knots of light with an arc or two between, its
  // strength a chance: most hardly seen, one in ten bright
  float smallRegions (vec3 at) {
    vec3 p = at * 6.4;
    ivec3 base = ivec3(floor(p));
    float sum = 0.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec3 cell = base + ivec3(x, y, z);
      uint salt = uint(u_sunMore_seed) + 77u;
      vec4 a = chance(uvec4(cell + 512, salt)), b = chance(uvec4(cell + 512, salt + 1u));
      vec3 site = (vec3(cell) + a.xyz) / 6.4;
      if (abs(length(site) - 1.0) > 0.05) continue;
      site = normalize(site);
      vec3 off = at - site, east = normalize(cross(vec3(0.13, 1.0, 0.09), site)), north = cross(site, east);
      float turn = 6.2831853 * b.x, wide = 0.008 + 0.022 * b.y * b.y;
      vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * vec2(dot(off, east), dot(off, north)) / wide;
      if (dot(q, q) > 9.0) continue;
      float strong = 0.06 + 0.85 * pow(a.w, 4.0);
      // Knots at both ends, unequal, and arcs that bow to one side
      float knots = exp(-7.0 * dot(q - vec2(0.9, 0.0), q - vec2(0.9, 0.0))) + (0.3 + 0.6 * b.z) * exp(-9.0 * dot(q + vec2(0.9, 0.0), q + vec2(0.9, 0.0)));
      float bow = 1.0 - q.x * q.x, arcs = 0.0;
      for (int i = 0; i < 3; i++) {
        float d = q.y - bow * (0.25 + 0.45 * float(i) * b.w);
        arcs += (0.55 - 0.15 * float(i)) * exp(-16.0 * d * d);
      }
      sum += strong * (knots + arcs * smoothstep(-0.1, 0.4, bow) + 0.45 * exp(-0.8 * dot(q, q)));
    }
    return min(sum, 0.8) * (0.45 + 1.1 * grainAt(at * 7.3, 0.0).w);
  }

  void main () {
    vec3 at = normalize(faceWay(2.0 * gl_FragCoord.xy / ${SUN_SKIN}.0 - 1.0, int(u_slice)));
    vec4 reach = textureLod(u_sunReach, normalize(at + 0.34 * (grainAt(at * 0.8, 1.0).xyw - 0.5) + 0.10 * (grainAt(at * 3.1, 1.0).xyw - 0.5)), 3.4);
    float gauss = length(textureLod(u_sunReach, normalize(at + 0.018 * (grainAt(at * 6.1, 1.0).xyw - 0.5)), 0.5).xyz);
    // Noise at three sizes, each drawn out along the threads' way: its mean along a stretch of a line through the place
    float fine = 0.0, middle = 0.0, broad = 0.0, phase = 0.0, all = 0.0;
    // The hot corona's streaks are long, the threads of the carpet and the network short, each longer in some places. None
    // is shorter than three grains of the noise, whose own lattice would show as beads
    float longer = (u_sunLine_seen > 1.5 && u_sunLine_seen < 2.5 ? 0.0016 : 0.00062) * mix(1.0, 2.8, smoothstep(0.35, 0.68, grainAt(at * 1.6 + 0.9, 1.0).x));
    for (int side = -1; side <= 1; side += 2) {
      vec3 p = at;
      for (int i = 0; i < 16; i++) {
        float w = 1.0 - float(i) / 17.0;
        fine += w * grainAt(p * 9.1, 0.0).w;
        middle += w * grainAt(p * 4.1 + 0.4, 0.0).w;
        broad += w * grainAt(p * 2.7 + 0.7, 0.0).x;
        phase += w * grainAt(p * 2.3 + 0.2, 1.0).y;
        all += w;
        p = normalize(p + lie(p) * (float(side) * longer));
      }
    }
    fine = 3.0 * (fine / all - 0.5);
    middle = 2.6 * (middle / all - 0.5);
    broad = 2.0 * (broad / all - 0.5);
    float cloud = grainAt(at * 0.75 + 0.3, 0.0).x - 0.5;
    float patchy = grainAt(at * 2.2 + 0.6, 0.0).x - 0.5;
    // A region's patch: where its field is strong, its edge broken
    float flecks = grainAt(at * 8.1, 0.0).w - 0.5;
    float plage = smoothstep(16.0, 170.0, gauss * max(1.0 + 3.0 * patchy + 2.2 * middle + 1.4 * broad + 2.6 * flecks, 0.0));
    float hazy = smoothstep(3.0, 70.0, gauss * (1.0 + 1.5 * cloud));
    // A hole is the core of an open place, lobed and soft at its edge
    float ragged = 1.0 * (grainAt(at * 1.7 + 0.6, 1.0).x - 0.5) + 2.1 * (grainAt(at * 0.75 + 0.3, 1.0).x - 0.5) + 0.16 * middle + 0.10 * fine;
    float open = smoothstep(1.06, 1.42, reach.w + ragged);
    // The bright points: small arcs of the network's own poles, more light at the middle of each
    vec4 dots = grainAt(at * 2.9 + 0.15, 0.0), knot = grainAt(at * 9.7 + 0.15, 0.0);
    float point_ = smoothstep(0.70, 0.86, dots.w) * (0.45 + 1.1 * smoothstep(0.40, 0.70, knot.x + 0.25 * middle));
    // The long threads of cool gas that lie along the borders between fields of the two signs
    float hair = smoothstep(0.0060, 0.0015, abs(grainAt(at * 0.21 + 0.022 * (grainAt(at * 1.7, 1.5).xyw - 0.5) + 0.21, 4.0).x - 0.5 + 0.0016 * middle)) *
      smoothstep(0.47, 0.55, grainAt(at * 0.9 + 0.4, 2.0).y);
    float light;
    if (u_sunLine_seen < 1.5) {
      // Nearly a million degrees: a mottled carpet of short threads, dark ones laid across it
      float near = smoothstep(9.0, 70.0, gauss * (1.0 + 1.5 * patchy));
      float small = grainAt(at * 8.3 + 0.35, 0.6).w - 0.5, blots = grainAt(at * 3.7 + 0.55, 0.6).w - 0.5;
      light = 0.335 + 0.11 * small + 0.12 * fine + 0.17 * blots + 0.12 * middle * (0.6 + near) + 0.13 * broad + 0.19 * cloud + 0.17 * patchy + 0.10 * hazy + 0.09 * plage;
      // A few long dark channels, their edges frayed by threads
      vec3 bent = at * 0.62 + 0.05 * (grainAt(at * 2.1, 1.0).xyw - 0.5);
      float channel = abs(grainAt(bent, 2.0).y - 0.5 + 0.03 * middle);
      light -= 0.15 * smoothstep(0.050, 0.0, channel) * smoothstep(0.44, 0.58, grainAt(at * 0.9 + 0.8, 1.0).x) * (0.90 + 0.5 * smoothstep(-0.4, 0.4, -fine));
      light += 0.10 * point_ + 0.55 * smallRegions(at);
      light -= 0.09 * hair * u_sunLine_cool;
      light = mix(light, 0.60 * light, open * u_sunLine_holes);
    } else if (u_sunLine_seen < 2.5) {
      // A million and a half: the hot corona's haze in long soft streaks, black where the field runs out
      light = 0.295 + 0.12 * fine + 0.16 * middle + 0.33 * broad + 0.42 * cloud + 0.26 * patchy + 0.15 * hazy + 0.05 * plage;
      light = mix(light, 0.030 + 0.07 * middle + 0.05 * fine, open * min(u_sunLine_holes, 1.0));
      light += 0.20 * point_ * smoothstep(0.42, 0.66, grainAt(at * 1.3 + 0.7, 0.0).x) + 0.48 * smallRegions(at);
    } else {
      // Helium at fifty thousand: the network of the chromosphere, bright grains along the edges of cells
      // Cells thirty thousand kilometers wide, a day old each, flows from whose middles sweep the field to their borders
      vec3 swept = at / 0.043 + 1.5 * (grainAt(at * 3.3, 1.0).xyw - 0.5) + 0.7 * (grainAt(at * 9.0, 0.5).xyw - 0.5);
      Cells cell = cellsAt(swept, 0.5, uint(u_sunMore_seed) + 59u, 4.0, 2.0);
      float border = smoothstep(0.86, 0.46, cell.leads) * smoothstep(0.34, 0.62, grainAt(at * 2.6 + 0.15, 0.5).x + 0.35 * (cell.lit - 0.5) + 0.18 * smoothstep(2.0, 40.0, gauss));
      float busy = smoothstep(5.0, 75.0, gauss * max(1.0 + 1.8 * patchy + 1.3 * middle + 1.0 * broad + 1.4 * flecks, 0.0));
      // Here a fine dark sand, there broad threads
      float coarse = smoothstep(0.42, 0.60, grainAt(at * 1.1 + 0.3, 1.0).x);
      float sand = 0.30 * (grainAt(at * 8.3 + 0.35, 0.3).w - 0.5) + 0.46 * (grainAt(at * 4.7 + 0.55, 0.3).w - 0.5);
      flecks = mix(flecks, 1.2 * (grainAt(at * 4.1 + 0.6, 0.3).w - 0.5), coarse);
      light = 0.375 + mix(1.0, 0.5, coarse) * sand + mix(0.14, 0.07, coarse) * fine + mix(0.07, 0.18, coarse) * middle + mix(0.05, 0.15, coarse) * broad + 0.19 * cloud + 0.13 * patchy + 0.09 * hazy + 0.20 * busy * (1.0 + 1.1 * middle + 0.9 * fine);
      light -= 0.15 * busy * smoothstep(0.05, 0.55, -(middle + 0.8 * fine + 0.5 * broad));
      light += 0.07 * (border - 0.35) + border * (0.01 + 0.10 * smoothstep(0.36, 0.72, 0.5 + flecks + 0.25 * middle)) * (1.0 - 0.7 * busy) * (0.5 + 1.2 * hazy);
      // Wide calm places between the regions, dark, their network faint
      float calm = smoothstep(0.49, 0.61, grainAt(at * 0.36 + 0.55, 2.0).x) * (1.0 - busy) * (1.0 - 0.6 * hazy);
      light = mix(light, 0.325 + 0.60 * (light - 0.375), calm);
      light -= 0.18 * hair * u_sunLine_cool;
      light += 0.16 * min(smallRegions(at), 1.0);
      light = mix(light, 0.80 * light, open * u_sunLine_holes);
      light = min(light, 0.56) + 0.16 * (1.0 - exp(-max(light - 0.56, 0.0) / 0.16));
      light = max(light, 0.14 + 0.38 * light);
    }
    laid = vec4(clamp(0.33 + (light - 0.33) * u_sunLine_network, 0.0, 1.25) * 0.8, phase / all, plage, hazy);
  }
`

export const sunLineFragment = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
  uniform float u_slice;
  uniform sampler2DArray u_sunBefore;
  out vec4 laid;
${SUN_VIEW_GLSL}
${SUN_FIELD_GLSL}
${SUPERNOVA_NOISE_GLSL}
${STEP_GLSL}
  // Two bells across a way
  vec2 bells (vec2 even) { return sqrt(-2.0 * log(max(even.x, 1e-6))) * vec2(cos(6.2831853 * even.y), sin(6.2831853 * even.y)); }
  void main () {
    ivec2 at = ivec2(gl_FragCoord.xy);
    int point = int(u_slice);
    if (point > 0) {
      vec4 last = texelFetch(u_sunBefore, ivec3(at, (point - 1) / 2), 0);
      float r = length(last.xyz);
      // A line that has come down, or gone out of the picture, stands still
      if ((point > 3 && r < 1.0001) || r > 6.0) { laid = last; return; }
      vec3 next = followed(last.xyz, sign(last.w));
      float n = length(next);
      if (n < 1.0) next = last.xyz + (next - last.xyz) * clamp((r - 1.0) / max(r - n, 1e-6), 0.0, 1.0);
      laid = vec4(next, last.w + sign(last.w) * distance(next, last.xyz));
      return;
    }
    int id = at.y * ${SUN_LINES_SIDE} + at.x;
    uint salt = uint(u_sunMore_seed) + 301u;
    // Sixteen threads to a bundle, their feet close about one place
    int bundle = id / 16;
    vec4 one = chance(uvec4(bundle, 1, 2, salt)), two = chance(uvec4(bundle, 3, 4, salt)), own = chance(uvec4(id, 5, 6, salt));
    vec3 foot;
    vec4 pole = vec4(0.0);
    // Five in eight stand on the regions' poles, close about each; the rest anywhere
    if (bundle % 8 < 5) {
      int region = int(one.x * ${SUN_REGIONS}.0) * ${REGION_CHARGES};
      float pick = one.y;
      pole = u_sunCharges[region + (pick < 0.20 ? 0 : pick < 0.29 ? 1 : pick < 0.40 ? 2 : pick < 0.58 ? 3 : pick < 0.76 ? 4 : pick < 0.88 ? 5 : 6)];
    }
    if (pole.w != 0.0) {
      vec3 up = normalize(pole.xyz);
      vec3 side = normalize(cross(up, vec3(0.31, 0.77, -0.56)));
      float deep = 1.0 - length(pole.xyz);
      vec2 off = bells(two.xy) * max(1.3 * deep, 0.030);
      off += 0.0075 * bells(own.xy);
      foot = normalize(up + side * off.x + cross(up, side) * off.y);
    } else {
      float y = 2.0 * two.x - 1.0, turn = 6.2831853 * two.y;
      foot = vec3(sqrt(1.0 - y * y) * cos(turn), y, sqrt(1.0 - y * y) * sin(turn));
      foot = normalize(foot + 0.9 * (own.xyz - 0.5));
    }
    float rise = dot(sunField(foot), foot);
    // The length it starts with says whose it is: a region's, or the quiet star's
    laid = vec4(foot * 1.0005, (rise < 0.0 ? -1.0 : 1.0) * (pole.w != 0.0 ? 1e-4 : 4e-4));
  }
`

export const sunStrandVertex = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
  precision highp sampler3D;
  uniform sampler2DArray u_sunEven;
  uniform sampler2DArray u_sunOdd;
  uniform sampler3D u_sunNoise;
  uniform vec2 u_sunTarget;
${SUN_VIEW_GLSL}
${declareRows(SUN_FAR_ROWS)}
${SUPERNOVA_NOISE_GLSL}
  out vec3 v_seen;      // the place in the picture's axes, the star's radii
  out float v_across;   // from one edge of the ribbon to the other, -1 to 1
  flat out float v_cool;
  out float v_light;
  const float FULL = 6.2831853;
  int id;
  vec4 placeAt (int point) {
    ivec3 at = ivec3(id % ${SUN_LINES_SIDE}, id / ${SUN_LINES_SIDE}, point / 2);
    return (point & 1) == 0 ? texelFetch(u_sunEven, at, 0) : texelFetch(u_sunOdd, at, 0);
  }
  // A line's place high up in an eclipse: the mean over its neighbours. At the source surface the field turns to the radial at
  // once where it is weakest, as no wind turns it, and a streamer's points would each show a corner there
  vec3 eased (int point) {
    vec3 at = placeAt(point).xyz;
    float share = u_sunLine_seen > 3.5 ? smoothstep(1.35, 2.1, length(at)) : 0.0;
    if (share <= 0.0) return at;
    vec3 sum = 0.28 * at;
    sum += 0.22 * (placeAt(max(point - 2, 0)).xyz + placeAt(min(point + 2, ${SUN_LINE_POINTS - 1})).xyz);
    sum += 0.14 * (placeAt(max(point - 4, 0)).xyz + placeAt(min(point + 4, ${SUN_LINE_POINTS - 1})).xyz);
    return mix(at, sum, share);
  }
  vec3 seenFrom (vec3 star) { return vec3(dot(star, u_sunRight), dot(star, u_sunUp), dot(star, u_sunToward)); }

  // A thread of a prominence: gas held up along a line of the surface where the field turns over, most of it lying along that
  // line, some of it running down to the surface in barbs
  vec3 heldGas (int which, float along, out float light) {
    int group = which / ${PROMINENCE_THREADS};
    uint salt = uint(u_sunMore_seed) + 920u;
    vec4 a = chance(uvec4(group, 1, 5, salt)), b = chance(uvec4(group, 2, 6, salt));
    vec4 c = chance(uvec4(which, 3, 7, salt)), d = chance(uvec4(which, 4, 8, salt));
    float latitude = (group % 2 == 0 ? 1.0 : -1.0) * (0.25 + 0.75 * a.x), longitude = FULL * (float(group) + 0.6 * a.y) / ${SUN_PROMINENCES}.0;
    vec3 up = vec3(cos(latitude) * sin(longitude), sin(latitude), cos(latitude) * cos(longitude));
    vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), up)), north = cross(up, east);
    float lean = (a.z - 0.5) * 2.2;
    vec3 spine = east * cos(lean) + north * sin(lean), over = cross(up, spine);
    float span = 0.07 + 0.17 * a.w, tall = 0.050 + 0.090 * b.x * b.x;
    // A torn curtain. Six threads in ten are arcs, each with feet and a height of its own, seen over a part of its length;
    // the rest hang from the crests and run down to the surface
    float place = 0.85 * (2.0 * c.x - 1.0), crest = (0.30 + 0.70 * c.y) * (1.0 - 0.6 * place * place) * (0.75 + 0.25 * sin(5.0 * place + FULL * b.y));
    float u, high;
    if (c.z < 0.6) {
      float open = 0.30 + 0.90 * d.x * d.x, t = mix(0.35 * d.z, 1.0 - 0.35 * d.w, along) * 2.0 - 1.0;
      u = place + 0.5 * open * t;
      high = tall * crest * (1.0 - t * t);
    } else {
      float t = mix(0.25 * d.z, 1.0, along);
      u = place + (d.x - 0.5) * 0.7 * t * t;
      high = tall * crest * (1.0 - t * t);
    }
    // Flows that bend neighbours alike, the more the higher they stand
    vec3 curl = textureLod(u_sunNoise, vec3(0.30 * u + 0.37 * float(group), 1.6 * high, 0.05 * d.y), 2.0).xyw - 0.5;
    u += 1.6 * curl.x * high / span;
    high *= 1.0 + 0.9 * curl.y;
    float aside = 0.012 * (d.y - 0.5) + 0.12 * span * sin(2.3 * u + FULL * b.z) + 0.35 * curl.z * high;
    // Its threads stream to and fro
    high += 0.05 * high * sin(FULL * (1.7 * u + d.w) + 0.9 * u_sunStar_lives);
    float torn = smoothstep(0.36, 0.60, textureLod(u_sunNoise, vec3(0.45 * u + 0.37 * float(group), 3.0 * high, 0.5), 1.5).x + 0.12 * exp(-high / 0.02));
    light = smoothstep(0.0, 0.25, along) * smoothstep(1.0, 0.75, along) * torn * (0.20 + 1.3 * pow(c.w, 3.0)) * (0.45 + 0.75 * exp(-2.2 * high / tall)) * step(0.12, b.w);
    return normalize(up + spine * (u * span) + over * aside) * (1.0 + max(high, 0.0) + 0.001);
  }

  void main () {
    int lines = int(u_sunGlow_count);
    int which = gl_InstanceID - lines;
    int point = gl_VertexID / 2;
    float side = float(gl_VertexID % 2) * 2.0 - 1.0;
    v_across = side;
    v_cool = which >= 0 ? 1.0 : 0.0;
    vec3 here, ahead, behind;
    float wide;
    if (which >= 0) {
      float light, unused;
      float along = float(point) / ${SUN_LINE_POINTS - 1}.0;
      here = heldGas(which, along, light);
      ahead = heldGas(which, along + 0.02, unused);
      behind = here;
      v_light = light;
      // Seven in ten are soft and broad, the gas between the fine ones
      float soft = step(0.45, fract(float(which) * 0.618034));
      wide = mix(0.0013, 0.0042, soft);
      v_light *= mix(0.80, 0.30, soft);
    } else {
      // The lines are strewn over their texture, so any count of them takes a share of every kind
      id = gl_InstanceID;
      vec4 now = placeAt(point);
      vec4 foot = placeAt(0), end = placeAt(${SUN_LINE_POINTS - 1});
      here = eased(point);
      ahead = eased(min(point + 1, ${SUN_LINE_POINTS - 1}));
      behind = eased(max(point - 1, 0));
      float high = max(length(here) - 1.0, 0.0);
      vec4 own = chance(uvec4(id, 11, 12, uint(u_sunMore_seed) + 41u)), more = chance(uvec4(id, 13, 14, uint(u_sunMore_seed) + 43u));
      bool region = abs(foot.w) < 2e-4;
      vec4 shared_ = chance(uvec4(id / 16, 15, 16, uint(u_sunMore_seed) + 47u));
      float down = 1.0 - step(0.98 * u_sunMore_source, length(end.xyz));
      float whole_ = abs(end.w);
      // Threads come in bundles: neighbours at the foot shine alike
      float bundle = textureLod(u_sunNoise, foot.xyz * 5.0 + 0.4, 0.0).w;
      // Each fills with hot gas, cools through this line's heat and drains, in a time of its own
      float beat = 0.55 + 0.45 * sin(FULL * (own.x + u_sunStar_lives * (0.05 + 0.07 * own.y)));
      float light;
      if (u_sunLine_seen > 3.5) {
        // An eclipse: light scattered by electrons, whose number falls with the height as Baumbach and Allen found it, many
        // times fewer on the lines that run out than under those that close
        float r = 1.0 + high;
        light = (1.55 / pow(r, 6.0) + 2.99 / pow(r, 16.0)) / 4.576;
        // A line that had to bend far to get out skirts a streamer, and holds most of the open corona's gas
        float bent = 1.0 - dot(normalize(foot.xyz), normalize(end.xyz));
        // The slow wind's share of the gas, which thins the least: a hole has a fifth of what stands about a streamer
        float edge = smoothstep(0.02, 0.30, bent);
        light += 0.0079 / pow(r, 1.5) * mix(mix(0.10, 1.25, edge), 0.5, down);
        light *= mix(0.45 + 1.2 * edge * smoothstep(0.95, 0.45, bent), 0.42, down);
        light *= (0.12 + 1.9 * pow(own.z, 3.0)) * (0.22 + 1.5 * smoothstep(0.42, 0.62, textureLod(u_sunNoise, foot.xyz * 1.9 + 0.4, 0.0).x)) * (region ? mix(1.0, 0.25, down) : 1.0);
        // Most of them broad and soft, some fine
        // The closed gas under a streamer is even, the open one all rays
        float fan = 0.0036 + 0.030 * pow(more.y, 3.0) + 0.030 * edge * more.z * more.z;
        fan = mix(fan, 0.030 + 0.070 * more.y, down);
        // Its gas spreads as it goes: from half a radius up a ray widens, and past two radii out it is one with its neighbours
        fan = mix(fan, max(fan, 0.020 + 0.022 * more.z), (1.0 - down) * smoothstep(0.45, 1.5, high));
        wide = fan * (1.0 + 1.5 * high) * (0.7 + 0.6 * own.w);
        light *= 0.0050 / fan;
        // A fine ray is lost among its neighbours a radius or so out, sooner or later by chance; what goes on is broad
        // But the lines that skirt a streamer go on, side by side, as its long points
        float point_ = smoothstep(0.03, 0.14, bent) * smoothstep(0.66, 0.40, bent);
        light *= mix(exp(-pow(high / (0.45 + 1.1 * more.x * more.x + 60.0 * max(fan - 0.012, 0.0) + (1.0 + 6.0 * more.w) * point_), 2.0)) * mix(1.0, smoothstep(0.80, 0.55, bent), smoothstep(0.8, 1.6, high)), 1.0, down);
      } else {
        // A bundle's threads are soft and faint, a few of them fine; how bright it is, it is as a whole
        float soft = step(0.10, more.x);
        float strong = (region ? 0.05 + 3.2 * pow(shared_.x, 6.0) : 0.30 + 0.45 * shared_.x) * (0.45 + 0.85 * own.z * own.z) * beat;
        float fade = u_sunLine_seen < 1.5 ? 0.045 + 0.10 * shared_.y * shared_.y : (u_sunLine_seen < 2.5 ? 0.070 + 0.08 * shared_.y : 0.010);
        // A short loop may shine high up, a long line only at its lower end, as its gas thins with height
        float arch = down * smoothstep(0.55, 0.12, whole_) * step(0.35, shared_.w);
        light = strong * mix(exp(-high / fade), 0.35 + 0.65 * exp(-high / fade), arch);
        // It is lit over a part of its length, about one of its feet more often than not
        float along = abs(now.w) / max(whole_, 1e-4);
        float middle = shared_.z < 0.5 ? 0.8 * shared_.z : 1.0 - 0.8 * (1.0 - shared_.z);
        middle += 0.16 * (own.w - 0.5);
        light *= mix(1.0, 0.06 + 0.94 * smoothstep(0.30 + 0.50 * own.y, 0.05, abs(along - middle)), down);
        light *= 0.55 + 0.9 * textureLod(u_sunNoise, vec3(own.xy, 0.0) + vec3(0.0, 0.0, 0.8 * abs(now.w)), 0.0).x;
        // A lone long thread is no loop of a region's
        light *= mix(1.0, smoothstep(0.03, 0.08, whole_), down);
        if (region) light *= smoothstep(0.65, 0.30, whole_);
        // The plumes stand in clumps, with gaps between them
        else light *= 0.15 + 1.6 * smoothstep(0.42, 0.64, textureLod(u_sunNoise, foot.xyz * 1.9 + 0.4, 0.0).x);
        // Its foot stands in the bright skin of its patch, not on top of it
        light *= smoothstep(0.0, 0.010, high) * 0.5 + 0.5;
        light *= region ? mix(0.24, 0.125, soft) : mix(0.0, u_sunLine_seen < 1.5 ? 0.13 : 0.09, soft) * mix(u_sunLine_seen < 1.5 ? 1.0 : 0.16, 1.0, down);
        light *= mix(1.0, smoothstep(0.0, 0.01, whole_ - abs(now.w)), down);
        // Over the face a quiet thread is lost in the skin's own light
        if (!region) light *= mix(0.12, 1.0, smoothstep(0.90, 1.02, length(seenFrom(here).xy)));
        wide = (region ? mix(0.0024, 0.0062, soft) : 0.0105) * (1.0 + 3.0 * high) * (0.6 + 0.8 * more.y) * (u_sunLine_seen > 1.5 && u_sunLine_seen < 2.5 ? 1.9 : 1.0);
      }
      v_light = light;
      // Loops sway: a wave runs up each, the wider the higher it stands
      float sway = 0.045 * high / (1.0 + 2.0 * high) * sin(FULL * (more.z + 0.11 * u_sunStar_lives) + 6.0 * abs(now.w));
      vec3 aside = normalize(more.xyw - 0.5 + 1e-3);
      if (u_sunLine_seen < 3.5) { here += aside * sway; ahead += aside * sway; behind += aside * sway; }
    }
    // Its way is taken from the places on both sides, so a ribbon that turns back in the picture turns about no one point
    vec3 seen = seenFrom(here), stretch = seenFrom(ahead) - seenFrom(behind);
    vec2 run = stretch.xy;
    float flat_ = max(length(run), 1e-6);
    // A stretch seen aslant holds the light of its whole length. Seen end on it has no way across the picture to be a
    // ribbon along: there it goes out, and the stretches on both sides cover its place
    float slant = flat_ / max(length(stretch), 1e-6);
    v_light *= min(1.0 / max(slant, 0.1), 3.2 * slant);
    vec2 across = vec2(-run.y, run.x) / flat_;
    // Never thinner than a pixel, its light then spread over it
    float drawn = v_light < 1e-5 ? 0.0 : max(wide, 0.75 * u_sunShow_pixel);
    v_light *= drawn > 0.0 ? wide / drawn : 0.0;
    v_seen = seen;
    vec2 at = vec2(u_sunView_x, u_sunView_height - u_sunView_y) + (seen.xy + across * side * drawn) * u_sunView_radius;
    gl_Position = vec4(at / u_sunTarget * 2.0 - 1.0, 0.0, 1.0);
  }
`

// A strand's light goes into red, a cool thread's gas into green where it stands before the face and into blue past the limb
export const sunStrandFragment = `#version 300 es
  precision highp float;
  in vec3 v_seen;
  in float v_across;
  flat in float v_cool;
  in float v_light;
  out vec4 lit;
${declareRows(SUN_FAR_ROWS)}
  void main () {
    float out_ = dot(v_seen.xy, v_seen.xy);
    if (out_ < 1.0 && v_seen.z < 0.0) discard;
    float light = v_light * exp(-3.5 * v_across * v_across);
    // What stands behind the star comes out from its edge over two pixels, not by whole ones
    if (v_seen.z < 0.0) light *= smoothstep(1.0, 1.0 + 4.0 * u_sunShow_pixel, out_);
    lit = vec4(light * (1.0 - v_cool), light * v_cool * step(out_, 1.0), light * v_cool * step(1.0, out_), 0.0);
  }
`

export const sunFarFragment = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler3D;
  precision highp samplerCube;
  precision highp sampler2DArray;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
${SUN_VIEW_GLSL}
${declareRows(SUN_FAR_ROWS)}
  uniform sampler3D u_sunNoise;
  uniform samplerCube u_sunReach;
  uniform samplerCube u_sunSkin;
  uniform sampler2DArray u_sunGlowing;
  uniform vec2 u_sunTarget;

  // The colours SDO shows each line in, by its light alone (the AIA's tables, aia_lct of SolarSoft): "red temperature"
  // climbs red first, then green, then blue
  vec3 observatory (float v) {
    v = clamp(v, 0.0, 1.0);
    vec3 warm = vec3(min(v * 1.449, 1.0), max((v - 0.4706) / 0.5294, 0.0), max((v - 0.7451) / 0.2549, 0.0));
    if (u_sunLine_seen < 1.5) return vec3(warm.r, v, warm.b);
    if (u_sunLine_seen < 2.5) return vec3(sqrt(v), v, v * v);
    return warm;
  }

  // The even glow along the ray past "at", from the near side of the star or from behind it: gas thinning by the height,
  // more of it over regions, little over holes. What of it the threads do not draw one by one
  float haze (vec2 at, float missSq) {
    // Helium's cool gas lies lower than the hot corona
    float height = u_sunGlow_height * (u_sunLine_seen > 2.5 ? 0.5 : 1.0);
    float reach = sqrt(max(pow(1.0 + 6.0 * height, 2.0) - missSq, 0.0));
    if (reach <= 0.0) return 0.0;
    // The star hides what is behind it, over the depth of its own edge
    float miss = sqrt(missSq), past = smoothstep(0.990, 1.006, miss);
    float from = past <= 0.0 ? sqrt(1.0 - missSq) : -reach;
    float sum = 0.0;
    const int STEPS = 16;
    float step_ = (reach - from) / float(STEPS);
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < STEPS; i++) {
      float z = from + step_ * (float(i) + 0.25 + 0.5 * jitter);
      vec3 p = vec3(at, z);
      float r = max(length(p), 1.0);
      vec3 star = onStar(normalize(p));
      vec4 below = textureLod(u_sunReach, star, 2.5);
      float strong = length(below.xyz);
      sum += (z < 0.0 ? past : 1.0) * exp(-(r - 1.0) / height) * (1.0 - 0.55 * below.w) * (u_sunLine_seen > 2.5 ? 0.45 + 3.2 * smoothstep(3.0, 50.0, strong) : 0.55 + 0.9 * smoothstep(4.0, 90.0, strong));
    }
    return sum * step_;
  }

  vec4 glowAt (vec2 at, float level) { return textureLod(u_sunGlowing, vec3(at / u_sunTarget, 0.0), level); }
  // The strands' light smoothed over a wide bell, with no trace of the smaller levels' texels: an eclipse's alone, for
  // which those levels are made
  float smoothed (vec2 at, float level) {
    float sum = 0.0, wide = exp2(level) * 0.75;
    for (int i = 0; i < 12; i++) {
      float turn = 2.3999632 * float(i), out_ = wide * sqrt((float(i) + 0.5) / 12.0) * 1.6;
      sum += glowAt(at + out_ * vec2(cos(turn), sin(turn)), level).r;
    }
    return sum / 12.0;
  }

  void eclipse (vec2 at, float miss, float pixel) {
    // The Moon a fiftieth larger than the star, its face lit by the Earth alone
    float moon = 1.02;
    vec2 place = gl_FragCoord.xy;
    float level = clamp(log2(0.075 * u_sunView_radius), 1.0, 8.0);
    float broad = max(smoothed(place, level), 1e-6);
    float sharp = glowAt(place, 0.0).r;
    float ray = sharp / broad;
    // An eclipse's picture is many exposures laid together, each part against the light about it: the corona's fall over a
    // thousandfold is brought into one frame, and the rays stand out of it
    float level_ = pow(broad, 1.0 / (3.0 * u_sunShow_range));
    float v = level_ * (1.0 + u_sunShow_rays * 0.34 * (ray - 1.0) / (1.0 + 0.45 * abs(ray - 1.0)));
    // What stays of the rays far out is a ripple across them, waves of denser gas a few hundredths of a radius long
    if (miss > 1.1) {
      vec2 way = at / miss;
      float bent = textureLod(u_sunNoise, vec3(way * 0.6, 0.35 * miss), 1.0).x - 0.5;
      float ripple = textureLod(u_sunNoise, vec3(way * 0.50 * miss, 1.55 * miss + 0.9 * bent), 0.0).w - 0.5;
      float wisp = textureLod(u_sunNoise, vec3(way * 1.10 * miss + 0.4, 0.70 * miss + 0.5 * bent), 0.0).w - 0.5;
      v *= 1.0 + u_sunShow_rays * smoothstep(1.1, 2.0, miss) * (0.24 * ripple + 0.20 * wisp);
    }
    v *= 0.8 * u_sunGlow_corona;
    v = v / (1.0 + 0.42 * v);
    vec3 light = max(v, 0.0) * vec3(1.055, 0.975, 0.958);
    vec3 sky = u_sunShow_sky * vec3(0.112, 0.146, 0.170) * (1.0 - 0.10 * miss / 3.0);
    vec3 screen = sky + light;
    // The thin red line of the chromosphere where the Moon has just laid it bare, and the prominences
    float bare = smoothstep(0.35, 1.0, dot(at / max(miss, 1e-4), normalize(vec2(-0.45, -0.9))));
    screen += vec3(0.62, 0.17, 0.30) * bare * smoothstep(0.46, 0.68, textureLod(u_sunNoise, vec3(at / max(miss, 1e-4), 0.3) * 1.9, 0.0).x) * exp(-pow((miss - moon - 0.003) / 0.005, 2.0));
    vec4 cool = glowAt(place, 0.0);
    screen += vec3(1.0, 0.36, 0.42) * min(0.5 * cool.b, 0.55);
    float cover = smoothstep(moon + pixel, moon - pixel, miss);
    if (cover > 0.0) {
      float high = sqrt(max(1.0 - at.x * at.x / (moon * moon) - at.y * at.y / (moon * moon), 0.0));
      // Its seas and craters in the Earth's light, no face of a map's but one of their kind
      vec3 p = vec3(at / moon, high);
      float seas = smoothstep(0.40, 0.62, textureLod(u_sunNoise, p * 0.26 + vec3(0.13, 0.62, 0.35), 0.8).x + 0.10 * (textureLod(u_sunNoise, p * 1.4, 0.0).x - 0.5));
      float pits = textureLod(u_sunNoise, p * 1.9 + 0.5, 0.0).w - 0.5, bright = smoothstep(0.80, 0.95, textureLod(u_sunNoise, p * 1.1 + 0.2, 0.0).w);
      vec3 face = u_sunShow_sky * vec3(0.150, 0.163, 0.200) * (1.0 - 0.20 * seas + 0.20 * pits * (1.0 - 0.6 * seas) + 0.20 * bright);
      // The corona's own glare over its edge
      face += (0.45 + 1.1 * textureLod(u_sunNoise, vec3(at / max(miss, 1e-4), 0.7) * 0.5, 1.0).x) * (vec3(0.78, 0.80, 0.80) * 0.55 * exp(-(moon - miss) / 0.018) + vec3(0.14) * exp(-(moon - miss) / 0.08));
      screen = mix(screen, face, cover);
    }
    near = vec4(pow(max(screen, 0.0), vec3(2.2)) * u_sunStar_bright, 1.0 - cover);
  }

  void main () {
    vec2 at = discAt(gl_FragCoord.xy);
    float pixel = 1.0 / u_sunView_radius;
    float missSq = dot(at, at), miss = sqrt(missSq);
    far = near = vec4(0.0, 0.0, 0.0, 1.0);
    if (u_sunLine_seen > 3.5) { eclipse(at, miss, pixel); return; }
    vec4 strands = glowAt(gl_FragCoord.xy, 0.0);
    vec3 rim = onStar(vec3(at / max(miss, 1e-4), 0.0));
    // The chromosphere's own height, in 304 a fringe of spicules
    float fringe = 0.0;
    if (u_sunLine_seen > 2.5) {
      float hairs = textureLod(u_sunNoise, rim * 6.3, 0.7).w, tufts = textureLod(u_sunNoise, rim * 1.7, 0.0).x;
      fringe = 0.003 + 0.016 * smoothstep(0.38, 0.72, tufts) * (0.35 + 0.65 * smoothstep(0.3, 0.8, hairs));
    }
    float edge = 1.0 + 0.004 + fringe;
    float cover = smoothstep(edge + pixel + 0.002, edge - pixel - 0.006 - 0.3 * fringe, miss);
    float glow = haze(at, missSq) / u_sunGlow_height * u_sunGlow_corona;
    // Past the limb the glow is no even veil: columns of denser gas stand in it
    if (miss > 0.97) {
      float wide = textureLod(u_sunNoise, rim * 0.42 + 0.25, 1.5).x - 0.5, middle = textureLod(u_sunNoise, rim * 1.25 + 0.25 + 0.10 * (miss - 1.0), 0.0).x - 0.5;
      float narrow = textureLod(u_sunNoise, rim * 3.1 + 0.2 * (miss - 1.0), 1.0).x - 0.5;
      glow *= mix(1.0, clamp(1.0 + 3.0 * wide + 1.5 * middle + 0.7 * narrow, 0.12, 2.4), smoothstep(0.985, 1.03, miss));
    }
    float light = 0.0;
    const float BEND = 1.7;
    if (cover > 0.0) {
      float mu = sqrt(max(1.0 - missSq, 0.0));
      vec3 star = onStar(vec3(at * min(1.0, 0.9999 / max(miss, 1e-4)), mu));
      // A pixel near the limb spans a long way of the surface in from the limb and a short one along it: it is the mean of
      // places over that way, each read as fine as the short one, so the skin's pattern goes on to the very edge
      float level = log2(max(${(SUN_SKIN / 2).toFixed(1)} * pixel, 1.0));
      vec4 skin = textureLod(u_sunSkin, star, level);
      if (mu < 0.75) {
        for (int i = -3; i <= 3; i++) {
          if (i == 0) continue;
          vec2 beside = at * (min(miss + pixel * 0.22 * float(i), 0.99995) / max(miss, 1e-4));
          skin += textureLod(u_sunSkin, onStar(vec3(beside, sqrt(max(1.0 - dot(beside, beside), 0.0)))), level);
        }
        skin /= 7.0;
      }
      float v = skin.r / 0.8;
      // It is alive: light runs along the threads
      v *= 1.0 + 0.16 * sin(6.2831853 * (3.0 * skin.g + 0.13 * u_sunStar_lives));
      light = pow(max(v, 0.0), BEND);
      // Thin gas over the face adds up toward the limb, evenly to its very edge, where the glow past it takes over
      light *= 1.0 + (u_sunLine_seen > 2.5 ? 0.10 : 0.22) * pow(1.0 - mu, 3.0);
      light *= exp(-0.75 * u_sunLine_cool * min(strands.g, 1.4));
      light *= cover * (u_sunLine_seen > 2.5 ? 1.0 : 1.0 - 0.55 * smoothstep(0.992, 1.006, miss));
    }
    float shown_ = 1.0;
    float over = u_sunLine_seen < 1.5 ? 0.066 : (u_sunLine_seen < 2.5 ? 0.105 : 0.015);
    light += over * glow;
    // Past the level the plate is shown from a faint strand is lost with the glow, a bright loop is not
    if (u_sunLine_seen > 1.5 && u_sunLine_seen < 2.5) shown_ = mix(1.0, max(smoothstep(0.03, 0.12, over * glow), smoothstep(0.10, 0.35, strands.r)), 1.0 - cover);
    light += (u_sunLine_seen > 2.5 ? 0.06 : (u_sunLine_seen > 1.5 ? 0.27 : 1.0)) * u_sunGlow_loops * strands.r * shown_;
    if (u_sunLine_seen > 2.5) light += u_sunLine_cool * 0.42 * (1.0 - exp(-1.3 * strands.b));
    else light *= exp(-0.22 * u_sunLine_cool * min(strands.b, 1.0) * (1.0 - cover));
    // A plate of the hot corona is shown from a level up, so its glow ends in a ragged edge
    if (u_sunLine_seen > 1.5 && u_sunLine_seen < 2.5) {
      light = max(light - mix(0.062, 0.040, cover), 0.0);
      // Over the face the level is a toe, so the dark of a hole has no hard edge
      light *= light / (light + mix(0.085, 0.050, cover));
    }
    // The brightest loops are held at the plate's own white
    float top = u_sunLine_seen > 1.5 ? 0.16 : 0.42;
    light = min(light, 0.55) + top * (1.0 - exp(-max(light - 0.55, 0.0) / top));
    float v = pow(max(light, 0.0), 1.0 / (BEND * u_sunShow_range));
    v *= pow(u_sunStar_bright, 0.4545);
    vec3 screen = observatory(v);
    near = vec4(pow(screen, vec3(2.2)), 1.0 - cover);
  }
`
