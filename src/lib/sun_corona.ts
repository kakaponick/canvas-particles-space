// The text of a near star's passes but its white face's (sun_glsl.ts): what the far ultraviolet and an eclipse show of
// it, all by the one field of sun.ts. sun_pass.ts makes and draws them.
//
// - The reach (sunReachFragment): the field at each place of the surface and whether its line comes back down or runs
//   out past the source surface, a cube laid when the field changes. Coronal holes stand where it runs out.
// - The skin (sunSkinFragment): the surface in one wavelength, a cube laid when the field or wavelength changes: the
//   network, mottling drawn out along the field's way over the surface, the regions' patches, bright points. What stands for
//   hours, two patterns of what is gone in minutes and the bright points lie apart in it, and each frame puts them together
//   by the time (skinNow), so the threads flow, swing and come and go with nothing laid anew.
// - The lines (sunLineFragment): field lines followed from their feet, a step a draw, each reading the last one's
//   places: two arrays of textures take turns, so none is read while drawn. Laid when the field changes.
// - The strands (sunStrandVertex): each line a hair-wide ribbon whose light adds, the corona being thin: loops, the
//   fans over a spot, the poles' plumes, an eclipse's rays. With them the prominences' cool threads, which shine past
//   the limb in 304 and stand dark before the face as filaments in every line.
// - The far picture (sunFarFragment): the skin, the corona's even glow summed along the ray and the strands, in the
//   colours the observatory shows that wavelength in. Or, in white light, the corona alone, which shows once a body covers the face
//   (coronaShown of sun.ts).
//
// The strands are drawn as the camera sees the star with no hole near, into a layer of their own; the far picture is drawn on the
// lattice of the star's body, whose pixels hold the rays as the holes bend them, and reads that layer where its ray would have been
// seen straight (strandsAt).
//
// Simplifications (the operator's standing word, 09.12.2026, taken 26.12.2026):
// - The gas is laid on the field, not worked out: a line's brightness and where it is lit are chance's, its fall with
//   height a set one, and the skin is noise drawn out along the field. Holds for how such a star looks, at no setting
//   for what one place of it does; nature's law is the gas's heat and flow along every line, a simulation of days.
// - Beside a hole the strands are seen from the side the camera would see with no hole there (the same word, 28.12.2026): each keeps
//   its place on the bent picture and is not turned with it. Leaves out the turn of the ray, 2 r_s / b radians at b from the hole.
//   Stops holding where the star stands behind the hole within some ten of its shadow radii of the line through it, where the turn
//   passes ten degrees. Nature's law is each place of each line carried by the hole's rays, two million solves a frame, some 10 ms.
// - The strands and the glow go straight past the star's own mass, which bends its face alone (the same word, 28.12.2026). Leaves
//   out r_s / R of their place. Stops holding where the star is under some fifty of its Schwarzschild radii wide, which no star
//   with such a corona is. Nature's law is the same solve as above, round the star.

import {
  LINE_SWING, LOOP_MOTION, PROMINENCE_HEIGHT, REGION_CHARGES, SKIN_MOTION, SPINE_PLACES, SPINE_REACH, SPOT_WAVES, SUN_CHARGES, SUN_PROMINENCES, SUN_REGIONS
} from './sun'
import { SUN_CELLS_GLSL, SUN_FIELD_GLSL, SUN_VIEW_GLSL } from './sun_glsl'
import { SUPERNOVA_NOISE_GLSL } from './supernova_glsl'
import { BODY_FACE_GLSL, BODY_GROUND_GLSL, SYSTEM_BODY_ROWS, bodyAsideMain } from './system_shaders'
import { declareRows, type UniformRows } from './uniform_rows'

/** Texels a side of a face of the reach's cube, and of the skin's */
export const SUN_REACH = 160
export const SUN_SKIN = 1024
/** Lines a side of their textures, and the places of each */
export const SUN_LINES_SIDE = 128
export const SUN_LINE_POINTS = 96
/** Threads of each prominence, drawn after the lines */
export const PROMINENCE_THREADS = 320
/** The places of each of them, fewer than a line's: they are short */
export const THREAD_POINTS = 32

export const SUN_FAR_ROWS = {
  // Which light: 1 to 3 the lines at 171, 193 and 304 angstrom, 4 the white corona, 5 the field's lines by themselves; how much of the skin's contrast, how dark
  // the holes, how dark the filaments
  sunLine: ['seen', 'network', 'holes', 'cool'],
  // The strands' light, how many lines, the even glow's light, how high it reaches in radii
  sunGlow: ['loops', 'count', 'corona', 'height'],
  // The picture's range, how much of the white corona shows, how far its rays stand out, a pixel in the star's radii
  sunShow: ['range', 'shown', 'rays', 'pixel'],
  // The field's lines shown by themselves: how strong they are drawn, the waves on them, the share of a wave that turns back,
  // how far the lines swing, times nature's
  sunFieldShow: ['lines', 'waves', 'turned', 'sway'],
  // What moves in the ultraviolet, times nature's: the skin's threads, its flashes' light, the light of the waves on the loops
  sunLive: ['stir', 'sparks', 'waves', '']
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

// A midpoint step along the field's line, as long as the field is even there
const STEP_GLSL = `
  vec3 followed (vec3 at, float side) {
    float high = length(at) - 1.0;
    float step_ = clamp(0.17 * (high + 0.020), 0.0022, 0.110 + 0.35 * max(high + 1.0 - u_sunMore_source, 0.0)) * (1.0 + 0.5 * min(10.0 * high, 1.0));
    vec3 from = normalize(sunField(at)) * side, way = normalize(sunField(at + 0.5 * step_ * from)) * side;
    // Where the line bends the step is shorter, so that no more than some 7 degrees are turned at one place: high up a loop turns
    // over in a few steps, and where the field is weak a line turns at once
    float bend = length(way - from);
    if (bend > 0.06) {
      step_ *= max(0.06 / bend, 0.1);
      way = normalize(sunField(at + 0.5 * step_ * from)) * side;
    }
    return at + step_ * way;
  }
`

// The way the skin's threads lie at a place: along the field over the surface where a region's is strong, else along the network's
// small fields, turning from cell to cell. The skin is laid by it and what runs along its threads goes by it
const LIE_GLSL = `
  vec4 grainAt (vec3 p, float level) { return textureLod(u_sunNoise, p + 0.13 * u_sunMore_seed, level); }
  vec3 lie (vec3 at) {
    vec3 b = textureLod(u_sunReach, at, 0.0).xyz;
    vec3 way = 1.6 * b / (length(b) + 14.0) + 3.4 * (grainAt(at * 1.9, 2.0).xyw - 0.5);
    way -= at * dot(at, way);
    return way / max(length(way), 1e-3);
  }
`

// heldField of sun.ts: the upright field at the height prominences are held at, last, and how it climbs along the surface
const HELD_FIELD_GLSL = `
  vec4 heldPull (vec3 away, vec3 at, float charge) {
    float square = dot(away, away), up = dot(away, at);
    return charge * inversesqrt(square) / square * vec4((${(1 / (1 + PROMINENCE_HEIGHT)).toFixed(7)} - 3.0 * up / square) * (away - up * at), up);
  }
  vec4 heldField (vec3 at) {
    const float HIGH = ${(1 + PROMINENCE_HEIGHT).toFixed(4)};
    float source = u_sunMore_source, held = 1.0 / (source * source * source);
    vec4 sum = u_sunMore_dipole * (2.0 / (HIGH * HIGH * HIGH) + held) / (2.0 + held) * vec4((vec3(0.0, 1.0, 0.0) - at.y * at) / HIGH, at.y);
    for (int i = 0; i < ${SUN_CHARGES}; i++) {
      vec4 one = u_sunCharges[i];
      float image = source * source / dot(one.xyz, one.xyz);
      sum += heldPull(HIGH * at - one.xyz, at, one.w) + heldPull(HIGH * at - image * one.xyz, at, -one.w * sqrt(image));
    }
    return sum;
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
${SUN_FIELD_GLSL}
${HELD_FIELD_GLSL}
${LIE_GLSL}
  // The quiet star's small regions, a few hundred: two knots of light with an arc or two between, strength by chance,
  // most hardly seen, one in ten bright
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

  // What of the skin stands for hours: how far each of these is here
  float cloud, patchy, near, hazy, plage, open, busy, border, coarse, calm, channel, hair;
  // What is gone in minutes: noise at three sizes drawn out along the threads' way, and blots at two
  struct Threads { float fine, middle, broad, small, blots; };
  const Threads NONE = Threads(0.0, 0.0, 0.0, 0.0, 0.0);

  // The light of the skin in the wavelength shown
  float skinLight (Threads one, float points) {
    float light;
    if (u_sunLine_seen < 1.5) {
      // Nearly a million degrees: a mottled carpet of short threads, dark ones laid across it
      light = 0.335 + 0.11 * one.small + 0.12 * one.fine + 0.17 * one.blots + 0.12 * one.middle * (0.6 + near) + 0.13 * one.broad + 0.19 * cloud + 0.17 * patchy + 0.10 * hazy + 0.09 * plage;
      light -= 0.15 * channel * (0.90 + 0.5 * smoothstep(-0.4, 0.4, -one.fine));
      light += points - 0.09 * hair * u_sunLine_cool;
      return mix(light, 0.60 * light, open * u_sunLine_holes);
    }
    if (u_sunLine_seen < 2.5) {
      // A million and a half: the hot corona's haze in long soft streaks, black where the field runs out
      light = 0.295 + 0.12 * one.fine + 0.16 * one.middle + 0.33 * one.broad + 0.42 * cloud + 0.26 * patchy + 0.15 * hazy + 0.05 * plage;
      light = mix(light, 0.030 + 0.07 * one.middle + 0.05 * one.fine, open * min(u_sunLine_holes, 1.0));
      return light + points;
    }
    // Helium at fifty thousand: here a fine dark sand, there broad threads
    float sand = 0.30 * one.small + 0.46 * one.blots, flecks = one.small;
    light = 0.375 + mix(1.0, 0.5, coarse) * sand + mix(0.14, 0.07, coarse) * one.fine + mix(0.07, 0.18, coarse) * one.middle + mix(0.05, 0.15, coarse) * one.broad + 0.19 * cloud + 0.13 * patchy + 0.09 * hazy + 0.20 * busy * (1.0 + 1.1 * one.middle + 0.9 * one.fine);
    light -= 0.15 * busy * smoothstep(0.05, 0.55, -(one.middle + 0.8 * one.fine + 0.5 * one.broad));
    light += 0.07 * (border - 0.35) + border * (0.01 + 0.10 * smoothstep(0.36, 0.72, 0.5 + flecks + 0.25 * one.middle)) * (1.0 - 0.7 * busy) * (0.5 + 1.2 * hazy);
    light = mix(light, 0.325 + 0.60 * (light - 0.375), calm);
    light += points - 0.18 * hair * u_sunLine_cool;
    light = mix(light, 0.80 * light, open * u_sunLine_holes);
    light = min(light, 0.56) + 0.16 * (1.0 - exp(-max(light - 0.56, 0.0) / 0.16));
    return max(light, 0.14 + 0.38 * light);
  }

  void main () {
    vec3 at = normalize(faceWay(2.0 * gl_FragCoord.xy / ${SUN_SKIN}.0 - 1.0, int(u_slice)));
    vec4 reach = textureLod(u_sunReach, normalize(at + 0.34 * (grainAt(at * 0.8, 1.0).xyw - 0.5) + 0.10 * (grainAt(at * 3.1, 1.0).xyw - 0.5)), 3.4);
    float gauss = length(textureLod(u_sunReach, normalize(at + 0.018 * (grainAt(at * 6.1, 1.0).xyw - 0.5)), 0.5).xyz);
    // How far off the line is where the field turns from out to in, over which cool gas is held; beside it the threads lie along it
    vec4 held = heldField(at);
    float steep = length(held.xyz), off = held.w / max(steep, 1e-6);
    vec3 along = cross(at, held.xyz) / max(steep, 1e-6);
    float lined = exp(-pow(off / 0.022, 2.0));
    // Two patterns of threads, cut from two parts of the noise: what is seen at a time is a turn between them (sunFarFragment), so no
    // two are alike. Each is noise drawn out along the threads' way: its mean along a stretch of a line through the place
    Threads one = NONE, two = NONE;
    float all = 0.0;
    // Long streaks for the hot corona, short threads for the carpet and network, longer in places; none under three
    // grains of the noise, or its lattice shows as beads
    float longer = (u_sunLine_seen > 1.5 && u_sunLine_seen < 2.5 ? 0.0016 : 0.00062) * mix(1.0, 2.8, smoothstep(0.35, 0.68, grainAt(at * 1.6 + 0.9, 1.0).x));
    for (int side = -1; side <= 1; side += 2) {
      vec3 p = at;
      for (int i = 0; i < 16; i++) {
        float w = 1.0 - float(i) / 17.0;
        one.fine += w * grainAt(p * 9.1, 0.0).w;
        two.fine += w * grainAt(p * 9.1 + 0.53, 0.0).w;
        one.middle += w * grainAt(p * 4.1 + 0.4, 0.0).w;
        two.middle += w * grainAt(p * 4.1 + 0.87, 0.0).w;
        vec2 broad = grainAt(p * 2.7 + 0.7, 0.0).xy;
        one.broad += w * broad.x;
        two.broad += w * broad.y;
        all += w;
        vec3 way = lie(p);
        way = mix(way, along * (dot(way, along) < 0.0 ? -1.0 : 1.0), 0.85 * lined);
        p = normalize(p + way * (float(side) * longer));
      }
    }
    // Read a little bent, or the edges of blots and clouds run straight along the noise's texels
    vec3 bent = at + 0.022 * (grainAt(at * 3.9 + 0.2, 0.0).xyw - 0.5) + 0.010 * (grainAt(at * 9.3 + 0.7, 0.0).xyw - 0.5);
    vec4 blots = u_sunLine_seen < 2.5 ? vec4(8.3, 0.6, 3.7, 0.6) : vec4(8.3, 0.3, 4.7, 0.3);
    one = Threads(3.0 * (one.fine / all - 0.5), 2.6 * (one.middle / all - 0.5), 2.0 * (one.broad / all - 0.5), grainAt(bent * blots.x + 0.35, blots.y).w - 0.5, grainAt(bent * blots.z + 0.55, blots.w).w - 0.5);
    two = Threads(3.0 * (two.fine / all - 0.5), 2.6 * (two.middle / all - 0.5), 2.0 * (two.broad / all - 0.5), grainAt(bent * blots.x + 0.81, blots.y).w - 0.5, grainAt(bent * blots.z + 0.12, blots.w).w - 0.5);
    cloud = grainAt(bent * 0.75 + 0.3, 0.0).x - 0.5;
    patchy = grainAt(at * 2.2 + 0.6, 0.0).x - 0.5;
    // A region's patch: where its field is strong, its edge broken
    float flecks = grainAt(at * 8.1, 0.0).w - 0.5;
    plage = smoothstep(16.0, 170.0, gauss * max(1.0 + 3.0 * patchy + 2.2 * one.middle + 1.4 * one.broad + 2.6 * flecks, 0.0));
    hazy = smoothstep(3.0, 70.0, gauss * (1.0 + 1.5 * cloud));
    near = smoothstep(9.0, 70.0, gauss * (1.0 + 1.5 * patchy));
    // A hole is the core of an open place, lobed and soft at its edge
    float ragged = 1.0 * (grainAt(at * 1.7 + 0.6, 1.0).x - 0.5) + 2.1 * (grainAt(at * 0.75 + 0.3, 1.0).x - 0.5) + 0.16 * one.middle + 0.10 * one.fine;
    open = smoothstep(1.06, 1.42, reach.w + ragged);
    // The long dark channel over that line and the threads of cool gas in it, frayed, in places alone
    float frayed = off + 0.011 * one.middle + 0.006 * one.fine;
    channel = exp(-pow(frayed / 0.017, 2.0)) * smoothstep(0.44, 0.58, grainAt(at * 0.9 + 0.8, 1.0).x) * (1.0 - 0.8 * near);
    hair = exp(-pow(frayed / 0.007, 2.0)) * smoothstep(0.47, 0.55, grainAt(at * 0.9 + 0.4, 2.0).y);
    busy = border = coarse = calm = 0.0;
    if (u_sunLine_seen > 2.5) {
      // The chromosphere's network, bright grains along the edges of cells thirty thousand kilometres wide, a day old each, whose
      // flows from the middles sweep the field to the borders
      vec3 swept = at / 0.043 + 1.5 * (grainAt(at * 3.3, 1.0).xyw - 0.5) + 0.7 * (grainAt(at * 9.0, 0.5).xyw - 0.5);
      Cells cell = cellsAt(swept, 0.5, uint(u_sunMore_seed) + 59u, 4.0, 2.0);
      border = smoothstep(0.86, 0.46, cell.leads) * smoothstep(0.34, 0.62, grainAt(at * 2.6 + 0.15, 0.5).x + 0.35 * (cell.lit - 0.5) + 0.18 * smoothstep(2.0, 40.0, gauss));
      busy = smoothstep(5.0, 75.0, gauss * max(1.0 + 1.8 * patchy + 1.3 * one.middle + 1.0 * one.broad + 1.4 * flecks, 0.0));
      coarse = smoothstep(0.42, 0.60, grainAt(at * 1.1 + 0.3, 1.0).x);
      // Wide calm places between the regions, dark, their network faint
      calm = smoothstep(0.49, 0.61, grainAt(at * 0.36 + 0.55, 2.0).x) * (1.0 - busy) * (1.0 - 0.6 * hazy);
    }
    // The bright points: small arcs of the network's own poles, more light at the middle of each
    vec4 dots = grainAt(at * 2.9 + 0.15, 0.0), knot = grainAt(at * 9.7 + 0.15, 0.0);
    float point_ = smoothstep(0.70, 0.86, dots.w) * (0.45 + 1.1 * smoothstep(0.40, 0.70, knot.x + 0.25 * one.middle));
    float small = smallRegions(at);
    float points = u_sunLine_seen < 1.5 ? 0.10 * point_ + 0.55 * small : (u_sunLine_seen < 2.5 ?
      0.20 * point_ * smoothstep(0.42, 0.66, grainAt(at * 1.3 + 0.7, 0.0).x) + 0.48 * small : 0.16 * small);
    // What stands, what each pattern of threads adds to it, and the bright points' light
    float stands = skinLight(NONE, 0.0);
    laid = vec4(stands, skinLight(one, 0.0) - stands, skinLight(two, 0.0) - stands, skinLight(NONE, points) - stands);
  }
`

export const sunLineFragment = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
  uniform float u_slice;
  uniform sampler2DArray u_sunBefore;
  uniform float u_sunStands[${SUN_REGIONS}];
  out vec4 laid;
${SUN_VIEW_GLSL}
${declareRows({ sunLine: SUN_FAR_ROWS.sunLine })}
${SUN_FIELD_GLSL}
${SUPERNOVA_NOISE_GLSL}
${STEP_GLSL}
  // Box-Muller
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
    if (u_sunLine_seen > 4.5) {
      // The field shown by itself: as many lines from a place as it has flux. A charge takes its share by its strength, and a
      // charge "deep" under the surface sends the share u of its flux through the circle deep * sqrt(1 / (1 - u)^2 - 1) wide
      float all = 0.0, sum = 0.0;
      for (int i = 0; i < ${SUN_REGIONS * REGION_CHARGES}; i++) all += abs(u_sunCharges[i].w);
      for (int i = 0; i < ${SUN_REGIONS * REGION_CHARGES}; i++) {
        sum += abs(u_sunCharges[i].w);
        if (sum >= own.x * all) { pole = u_sunCharges[i]; break; }
      }
      vec3 up = normalize(pole.xyz + vec3(0.0, 0.0, 1e-6)), side = normalize(cross(up, vec3(0.31, 0.77, -0.56)));
      float in_ = 1.0 - 0.96 * own.y, turn = 6.2831853 * own.z;
      foot = normalize(up + (1.0 - length(pole.xyz)) * sqrt(1.0 / (in_ * in_) - 1.0) * (side * cos(turn) + cross(up, side) * sin(turn)));
      laid = vec4(foot * 1.00002, (dot(sunField(foot), foot) < 0.0 ? -1.0 : 1.0) * 1e-6);
      return;
    }
    // Five in eight stand on the regions' poles, close about each, a region's as many of its own as it has of its grown
    // flux, whose lines they are; the rest anywhere
    int region = int(one.x * ${SUN_REGIONS}.0);
    if (bundle % 8 < 5 && one.z < u_sunStands[region]) {
      float pick = one.y;
      pole = u_sunCharges[region * ${REGION_CHARGES} + (pick < 0.20 ? 0 : pick < 0.29 ? 1 : pick < 0.40 ? 2 : pick < 0.58 ? 3 : pick < 0.76 ? 4 : pick < 0.88 ? 5 : 6)];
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

// A spot's waves at a line's foot: the sum of what its neighbouring sources send, each as late as it is far, as a turning
// arrow whose x is the swing now and whose y is a quarter of a wave later. `lean`: the cosine the period is longer by
const WAVES_MET_GLSL = `
  vec2 wavesMet (vec3 foot, float lean) {
    float time = u_sunStar_lives / ${SPOT_WAVES.packet.toFixed(4)}, pace = 6.2831853 * lean / ${SPOT_WAVES.period.toFixed(4)};
    vec3 at = foot / (u_sunCell_size * ${SPOT_WAVES.sources.toFixed(1)}) - 0.5;
    vec3 cell = floor(at), into = at - cell;
    vec2 met = vec2(0.0);
    // Two trains of each source, one rising as the other dies
    for (int train = 0; train < 2; train++) {
      float of = floor(time + 0.5 * float(train)), gone = time + 0.5 * float(train) - of;
      vec2 sum = vec2(0.0);
      float all = 0.0;
      for (int i = 0; i < 8; i++) {
        vec3 corner = vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)), share = mix(1.0 - into, into, corner);
        vec4 own = chance(uvec4(ivec4(cell + corner, 2.0 * of + float(train)) + 4096));
        // Its place on the surface; it stands under it
        vec3 off = foot - normalize((cell + corner + own.xyz) * u_sunCell_size * ${SPOT_WAVES.sources.toFixed(1)});
        float far = length(vec2(length(off) / u_sunCell_size, ${SPOT_WAVES.deep.toFixed(4)}));
        float loud = share.x * share.y * share.z, turn = pace * (gone * ${SPOT_WAVES.packet.toFixed(4)} - far / ${SPOT_WAVES.under.toFixed(4)}) + 6.2831853 * own.w;
        sum += loud * vec2(cos(turn), sin(turn));
        all += loud * loud;
      }
      met += sin(3.1415927 * gone) * sum / sqrt(all);
    }
    return met;
  }
`

// The swing of a wave some way up its line, granules' widths. Under the height it turns at, what goes up and what comes back add
// up; the light is the gas's speed, which is one from both sides there. `rate`: how far it turns in one of the granules' widths
// under that height and over it; `turns`: how far up the line that height is
const WAVE_UP_GLSL = `
  float waveUp (vec2 met, vec2 rate, float turns, float up, float back) {
    if (up > turns) { float far = rate.x * turns + rate.y * (up - turns); return dot(met, vec2(cos(far), sin(far))); }
    vec2 go = vec2(rate.x * up, rate.x * (2.0 * turns - up));
    return (dot(met, vec2(cos(go.x), sin(go.x))) + back * dot(met, vec2(cos(go.y), sin(go.y)))) / (1.0 + back);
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
  uniform vec2 u_resolution;
  uniform vec4 u_sunSpines[${SUN_PROMINENCES * SPINE_PLACES}];
${declareRows({ bodyAt: SYSTEM_BODY_ROWS.bodyAt, bodyEye: SYSTEM_BODY_ROWS.bodyEye })}
${SUN_VIEW_GLSL}
${declareRows(SUN_FAR_ROWS)}
${SUPERNOVA_NOISE_GLSL}
  out vec3 v_from;      // the place from the star's middle and from the camera, along the camera's axes, the star's radii
  out vec3 v_place;
  out float v_across;   // from one edge of the ribbon to the other, -1 to 1
  flat out float v_cool;
  out float v_light;
  out float v_out;      // how far the line is one the field comes out by here, 1, or goes in by, 0
  // The field shown by itself: how far up the line, granules' widths; the waves at its two feet; the cosines of its lean there; its
  // whole length, 0 for one that comes down nowhere
  out float v_up;
  flat out vec4 v_met;
  flat out vec3 v_line;
  const float FULL = 6.2831853;
${WAVES_MET_GLSL}
  int id;
  vec4 placeAt (int point) {
    ivec3 at = ivec3(id % ${SUN_LINES_SIDE}, id / ${SUN_LINES_SIDE}, point / 2);
    return (point & 1) == 0 ? texelFetch(u_sunEven, at, 0) : texelFetch(u_sunOdd, at, 0);
  }
  // A line's place, high up in an eclipse the mean over its neighbours: at the source surface the field turns radial at
  // once where weakest, as no wind turns it, and a streamer's points would each show a corner there
  vec3 eased (int point) {
    vec3 at = placeAt(point).xyz;
    float share = u_sunLine_seen > 3.5 && u_sunLine_seen < 4.5 ? smoothstep(1.35, 2.1, length(at)) : 0.0;
    if (share <= 0.0) return at;
    vec3 sum = 0.28 * at;
    sum += 0.22 * (placeAt(max(point - 2, 0)).xyz + placeAt(min(point + 2, ${SUN_LINE_POINTS - 1})).xyz);
    sum += 0.14 * (placeAt(max(point - 4, 0)).xyz + placeAt(min(point + 4, ${SUN_LINE_POINTS - 1})).xyz);
    return mix(at, sum, share);
  }
  // How many of its places a line takes: past the last it stands still
  int endOf (float whole) {
    int low = 0, top = ${SUN_LINE_POINTS - 1};
    for (int i = 0; i < 7 && low < top; i++) { int middle = (low + top) / 2; if (abs(placeAt(middle).w) < whole) low = middle + 1; else top = middle; }
    return top;
  }
  // A line's place and length between two of its points, and its way there: a cubic through them, each point's way the mean of the
  // two beside it, the nearer the more, as their steps are of unlike lengths
  vec4 bentAt (float along, int last, out vec3 way) {
    int point = clamp(int(along), 0, max(last - 1, 0));
    vec4 a = placeAt(max(point - 1, 0)), b = placeAt(point), c = placeAt(min(point + 1, last)), d = placeAt(min(point + 2, last));
    float t = along - float(point), before = abs(b.w - a.w), here = max(abs(c.w - b.w), 1e-7), after = abs(d.w - c.w);
    vec3 chord = c.xyz - b.xyz;
    vec3 from = before > 0.0 ? ((b.xyz - a.xyz) * here * here / before + chord * before) / (before + here) : chord;
    vec3 to = after > 0.0 ? ((d.xyz - c.xyz) * here * here / after + chord * after) / (after + here) : chord;
    float u = 1.0 - t;
    way = 6.0 * t * u * chord + u * (1.0 - 3.0 * t) * from + t * (3.0 * t - 2.0) * to;
    return vec4(b.xyz + t * t * (3.0 - 2.0 * t) * chord + t * u * (u * from - t * to), mix(b.w, c.w, t));
  }
  // From the star's own directions to the camera's
  vec3 seenFrom (vec3 star) { return star.x * u_bodyTurn[0] + star.y * u_bodyTurn[1] + star.z * u_bodyTurn[2]; }
  // How far off the star's middle the camera's ray to a place passes it
  float missOf (vec3 from, vec3 place) { return length(cross(from, place)) / max(length(place), 0.000001); }

  // A place of a prominence's spine, "u" halves of its body's length from the middle: a curve through the places kept, the way it
  // goes there, and last how far it is a place the spine reaches
  vec4 spineAt (int group, float u, out vec3 way) {
    float along = clamp((u / ${SPINE_REACH.toFixed(1)} * 0.5 + 0.5) * ${(SPINE_PLACES - 1).toFixed(1)}, 0.0, ${(SPINE_PLACES - 1).toFixed(1)} - 0.001);
    int place = int(along), first = group * ${SPINE_PLACES};
    float t = along - float(place);
    vec4 a = u_sunSpines[first + max(place - 1, 0)], b = u_sunSpines[first + place];
    vec4 c = u_sunSpines[first + place + 1], d = u_sunSpines[first + min(place + 2, ${SPINE_PLACES - 1})];
    vec3 from = 0.5 * (c.xyz - a.xyz), to = 0.5 * (d.xyz - b.xyz), chord = c.xyz - b.xyz;
    float left = 1.0 - t;
    way = 6.0 * t * left * chord + left * (1.0 - 3.0 * t) * from + t * (3.0 * t - 2.0) * to;
    return vec4(b.xyz + t * t * (3.0 - 2.0 * t) * chord + t * left * (left * from - t * to), mix(b.w, c.w, t));
  }

  // A thread of a prominence: cool gas held over the line where the field turns from out to in. Its threads are the field's own
  // lines there, short, and lie across the spine by a third of a right turn or so, all of one prominence the same way: to the right north of the
  // equator, to the left south of it (Martin 1998)
  vec3 heldGas (int which, float along, out float light) {
    int group = which / ${PROMINENCE_THREADS};
    uint salt = uint(u_sunMore_seed) + 920u;
    vec4 a = chance(uvec4(group, 1, 5, salt)), b = chance(uvec4(group, 2, 6, salt));
    vec4 c = chance(uvec4(which, 3, 7, salt)), d = chance(uvec4(which, 4, 8, salt)), e = chance(uvec4(which, 9, 10, salt));
    int first = group * ${SPINE_PLACES};
    vec3 middle = u_sunSpines[first + ${SPINE_PLACES >> 1}].xyz;
    // The body's half length, by the places kept: they are a step of it apart
    float span = distance(middle, u_sunSpines[first + ${(SPINE_PLACES >> 1) + 1}].xyz) * ${((SPINE_PLACES - 1) / (2 * SPINE_REACH)).toFixed(5)};
    span = max(span, distance(middle, u_sunSpines[first + ${(SPINE_PLACES >> 1) - 1}].xyz) * ${((SPINE_PLACES - 1) / (2 * SPINE_REACH)).toFixed(5)});
    light = 0.0;
    if (span < 0.01) return vec3(0.0, 1.001, 0.0);
    float tall = 0.050 + 0.090 * b.x * b.x;
    // A torn curtain. Six threads in ten are low arcs over the spine, each with feet and a height of its own, seen over a part of its length;
    // the rest hang from the crests and run down to the surface at its sides, its barbs
    float place = 0.85 * (2.0 * c.x - 1.0), crest = (0.30 + 0.70 * c.y) * (1.0 - 0.6 * place * place) * (0.75 + 0.25 * sin(5.0 * place + FULL * b.y));
    float lean = (middle.y < 0.0 ? 1.0 : -1.0) * (0.40 + 0.35 * e.x), went, high, aside = 0.010 * (e.y + e.z - 1.0);
    if (c.z < 0.6) {
      float open = min((0.15 + 0.45 * d.x * d.x) * span, 0.040), t = mix(0.35 * d.z, 1.0 - 0.35 * d.w, along) * 2.0 - 1.0;
      went = open * t;
      high = tall * crest * (1.0 - t * t);
    } else {
      float t = mix(0.25 * d.z, 1.0, along);
      went = (d.x < 0.5 ? -1.0 : 1.0) * (0.012 + 0.030 * abs(2.0 * d.x - 1.0)) * t * t;
      high = tall * crest * (1.0 - t * t);
    }
    float u = place + went * cos(lean) / span;
    aside += went * sin(lean);
    // Flows that bend neighbours alike, the more the higher they stand
    vec3 curl = textureLod(u_sunNoise, vec3(0.30 * u + 0.37 * float(group), 1.6 * high, 0.05 * d.y), 2.0).xyw - 0.5;
    u += 1.6 * curl.x * high / span;
    high *= 1.0 + 0.9 * curl.y;
    aside += 0.35 * curl.z * high;
    high += 0.05 * high * sin(FULL * (1.7 * u + d.w) + 0.9 * u_sunStar_lives);
    float torn = smoothstep(0.36, 0.60, textureLod(u_sunNoise, vec3(0.45 * u + 0.37 * float(group), 3.0 * high, 0.5), 1.5).x + 0.12 * exp(-high / 0.02));
    // Its gas streams along the threads, neighbours either way
    float flows = (d.y < 0.5 ? -1.0 : 1.0) * ${SKIN_MOTION.flow.toFixed(6)} * u_sunLive_stir * u_sunStar_lives;
    torn *= 0.45 + 1.1 * smoothstep(0.40, 0.60, textureLod(u_sunNoise, vec3(3.0 * fract((went - flows) / 3.0), e.w, 0.5 * d.y), 0.0).x);
    vec3 spine;
    vec4 held = spineAt(group, u, spine);
    vec3 up = normalize(held.xyz), over = cross(up, spine / max(length(spine), 1e-6));
    light = smoothstep(0.0, 0.25, along) * smoothstep(1.0, 0.75, along) * torn * (0.20 + 1.3 * pow(c.w, 3.0)) * (0.45 + 0.75 * exp(-2.2 * high / tall)) * smoothstep(0.3, 1.0, held.w);
    return normalize(up + over * aside) * (1.0 + max(high, 0.0) + 0.001);
  }

  void main () {
    // The star's middle from the camera, in its radii
    vec3 middle_ = u_bodyAt_place / u_bodyAt_radius;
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
      float along = float(point) / ${THREAD_POINTS - 1}.0;
      here = heldGas(which, along, light);
      ahead = heldGas(which, along + 0.02, unused);
      behind = here;
      v_light = light;
      // More than half are soft and broad, the gas between the fine ones
      float soft = step(0.45, fract(float(which) * 0.618034));
      wide = mix(0.0022, 0.0062, soft);
      v_light *= mix(0.30, 0.12, soft);
      // Before the face the fine ones are lost among the rest
      v_out = mix(0.4, 1.0, soft);
    } else {
      // The lines are strewn over their texture, so any count of them takes a share of every kind
      id = gl_InstanceID;
      vec4 now, foot = placeAt(0), end = placeAt(${SUN_LINE_POINTS - 1});
      int last = ${SUN_LINE_POINTS - 1};
      if (u_sunLine_seen > 3.5 && u_sunLine_seen < 4.5) {
        now = placeAt(point);
        here = eased(point);
        ahead = eased(min(point + 1, last));
        behind = eased(max(point - 1, 0));
      } else {
        // All its corners go to the part it takes, so a loop of half as many places has two to each
        last = endOf(abs(end.w));
        vec3 way;
        now = bentAt(float(point * last) / ${SUN_LINE_POINTS - 1}.0, last, way);
        here = now.xyz;
        behind = here - 0.5 * way;
        ahead = here + 0.5 * way;
      }
      float high = max(length(here) - 1.0, 0.0);
      vec4 own = chance(uvec4(id, 11, 12, uint(u_sunMore_seed) + 41u)), more = chance(uvec4(id, 13, 14, uint(u_sunMore_seed) + 43u));
      bool region = abs(foot.w) < 2e-4;
      vec4 shared_ = chance(uvec4(id / 16, 15, 16, uint(u_sunMore_seed) + 47u));
      float down = 1.0 - step(0.98 * u_sunMore_source, length(end.xyz));
      float whole_ = abs(end.w);
      // Threads come in bundles: neighbours at the foot shine alike
      float bundle = textureLod(u_sunNoise, foot.xyz * 5.0 + 0.4, 0.0).w;
      // Each bundle is heated, fills with hot gas, cools through this line's heat and drains, in a time of its own, its threads one
      // soon after another; how far through that it is, and how bright at its height
      float cycle = fract(shared_.y * 7.0 + 0.16 * own.x + u_sunStar_lives / mix(${LOOP_MOTION.cycle[0].toFixed(3)}, ${LOOP_MOTION.cycle[1].toFixed(3)}, shared_.w));
      float beat = 0.10 + 0.75 * smoothstep(0.0, 0.20, cycle) * smoothstep(1.0, 0.45, cycle);
      float light;
      v_out = now.w > 0.0 ? 1.0 : 0.0;
      if (u_sunLine_seen > 4.5) {
        // The field shown by itself: every line alike, its light and its waves' the fragment's
        float gone = abs(now.w), size = u_sunCell_size;
        if (down > 0.5) v_out = mix(v_out, 1.0 - v_out, smoothstep(0.30, 0.70, gone / max(whole_, 1e-6)));
        v_up = gone / size;
        v_line = vec3(max(dot(normalize(placeAt(3).xyz - foot.xyz), normalize(foot.xyz)), 0.45), 1.0, down * whole_ / size);
        v_met = vec4(0.0);
        if (u_sunFieldShow_waves > 0.0) {
          v_met.xy = wavesMet(foot.xyz, v_line.x);
          if (down > 0.5) {
            v_line.y = max(dot(normalize(placeAt(max(last - 2, 0)).xyz - end.xyz), normalize(end.xyz)), 0.45);
            v_met.zw = wavesMet(end.xyz, v_line.y);
          }
        }
        light = smoothstep(1.0, 0.85, gone / max(whole_, 1e-6) * (1.0 - down)) * mix(1.0, 0.35, smoothstep(0.05, 0.6, whole_));
        wide = size * 0.13;
        // It swings as a string held at both ends, level and across its own plane; one that comes down nowhere hands the swing on
        if (u_sunFieldShow_sway > 0.0) {
          float long_ = whole_ / size, period = down > 0.5 ? ${LINE_SWING.slow.toExponential(4)} * long_ : ${LINE_SWING.open.toFixed(4)};
          vec3 about = down > 0.5 ? 0.5 * (foot.xyz + end.xyz) : foot.xyz;
          vec4 chanced = textureLod(u_sunNoise, about / (size * 90.0), 2.0);
          vec3 level = cross(foot.xyz, down > 0.5 ? end.xyz : foot.xyz + 0.1 * (chanced.yzw - 0.5)) * (foot.w < 0.0 ? -1.0 : 1.0);
          float time = u_sunStar_lives / ${LINE_SWING.packet.toFixed(4)} + 2.0 * chanced.x, swing = 0.0;
          for (int train = 0; train < 2; train++) {
            float of = floor(time + 0.5 * float(train)), into = time + 0.5 * float(train) - of;
            float late = down > 0.5 ? 0.0 : v_up * ${(LINE_SWING.slow / 2).toExponential(4)};
            swing += sin(0.5 * FULL * into) * sin(FULL * ((into * ${LINE_SWING.packet.toFixed(4)} - late) / period + fract(0.618034 * (2.0 * of + float(train)))));
          }
          float held = down > 0.5 ? sin(0.5 * FULL * gone / max(whole_, 1e-6)) : 1.0 - exp(-v_up / ${LINE_SWING.least.toFixed(3)});
          float shorter = min(long_ / ${LINE_SWING.least.toFixed(3)}, 1.0);
          vec3 moved = level / max(length(level), 1e-6) * (u_sunFieldShow_sway * ${LINE_SWING.wide.toFixed(4)} * size * shorter * shorter * held * swing);
          here += moved; ahead += moved; behind += moved;
        }
      } else if (u_sunLine_seen > 3.5) {
        // An eclipse: light scattered by electrons, their number falling with height as Baumbach and Allen found, many
        // times fewer on lines that run out than under those that close
        float r = 1.0 + high;
        light = (1.55 / pow(r, 6.0) + 2.99 / pow(r, 16.0)) / 4.576;
        // A line that bent far to get out skirts a streamer and holds most of the open corona's gas
        float bent = 1.0 - dot(normalize(foot.xyz), normalize(end.xyz));
        // The slow wind's share of the gas, which thins the least: most on the open lines that skirt a streamer (edge,
        // 1.25), little in a hole (0.10), between the two on the closed gas (down, 0.5)
        float edge = smoothstep(0.02, 0.30, bent);
        light += 0.0079 / pow(r, 1.5) * mix(mix(0.10, 1.25, edge), 0.5, down);
        light *= mix(0.45 + 1.2 * edge * smoothstep(0.95, 0.45, bent), 0.42, down);
        light *= (0.12 + 1.9 * pow(own.z, 3.0)) * (0.22 + 1.5 * smoothstep(0.42, 0.62, textureLod(u_sunNoise, foot.xyz * 1.9 + 0.4, 0.0).x)) * (region ? mix(1.0, 0.25, down) : 1.0);
        // Most broad and soft, some fine; the closed gas under a streamer is even, the open one all rays
        float fan = 0.0036 + 0.030 * pow(more.y, 3.0) + 0.030 * edge * more.z * more.z;
        fan = mix(fan, 0.030 + 0.070 * more.y, down);
        // A ray's gas spreads: it widens from half a radius up, and past two radii out is one with its neighbours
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
        // How far up it a place is from the nearer foot: the gas comes up from there, and as it cools the top is dark first
        float up_ = mix(abs(now.w), min(abs(now.w), whole_ - abs(now.w)), down);
        if (region) {
          float share_ = up_ / max(0.5 * whole_, 1e-4);
          light *= mix(1.0, smoothstep(-0.25, 0.10, 7.0 * cycle - share_), down);
          light *= mix(1.0, 1.35 * exp(-2.2 * share_), down * smoothstep(0.50, 0.95, cycle));
        }
        // Waves of sound run up from its feet
        if (u_sunLive_waves > 0.0) {
          float every = mix(${LOOP_MOTION.waveEvery[0].toFixed(4)}, ${LOOP_MOTION.waveEvery[1].toFixed(4)}, shared_.x);
          light *= max(1.0 + u_sunLive_waves * ${LOOP_MOTION.waveLight.toFixed(3)} * exp(-up_ / ${LOOP_MOTION.fades.toFixed(5)}) * sin(FULL * ((u_sunStar_lives - up_ / ${LOOP_MOTION.speed.toFixed(5)}) / every + shared_.z)), 0.0);
        }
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
        if (!region) light *= mix(0.12, 1.0, smoothstep(0.90, 1.02, missOf(seenFrom(here), seenFrom(here) + middle_)));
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
    vec3 place = seen + middle_;
    // The way it runs across the picture, times its distance
    vec2 run = stretch.xy - place.xy * (stretch.z / (abs(place.z) < 0.000001 ? 0.000001 : place.z));
    float flat_ = max(length(run), 1e-6);
    // A stretch seen aslant holds its whole length's light; seen end on it has no way across the picture to be a ribbon
    // along: it goes out, its neighbours covering its place
    float slant = flat_ / max(length(stretch), 1e-6);
    v_light *= min(1.0 / max(slant, 0.1), 3.2 * slant);
    vec2 across = vec2(-run.y, run.x) / flat_;
    // Never thinner than a pixel, its light then spread over it
    float drawn = v_light < 1e-5 ? 0.0 : max(wide, 0.75 * max(place.z, 0.0) / u_bodyEye_focal);
    if (u_sunLine_seen < 4.5) v_light *= drawn > 0.0 ? wide / drawn : 0.0;
    v_from = seen;
    v_place = place;
    // What is behind the camera the card cuts by the depth, one at the camera's own plane before it is drawn over the picture
    vec2 at = u_bodyEye_vanish * place.z + u_bodyEye_focal * (place.xy + across * side * drawn);
    gl_Position = vec4(at / u_resolution * 2.0 - place.z, 0.0, place.z);
  }
`

// Red: a strand's light; green, blue: a cool thread's, before the face and past the limb
export const sunStrandFragment = `#version 300 es
  precision highp float;
  in vec3 v_from;
  in vec3 v_place;
  in float v_across;
  flat in float v_cool;
  in float v_light;
  in float v_out;
  in float v_up;
  flat in vec4 v_met;
  flat in vec3 v_line;
  out vec4 lit;
${declareRows(SUN_FAR_ROWS)}
${WAVE_UP_GLSL}
  // A line's light by the way up it. A wave is worked out here, as one is shorter than the way between two of a line's points
  float fieldLight () {
    float base = 0.42 + 0.30 * exp(-v_up / 12.0);
    if (u_sunFieldShow_waves <= 0.0) return base;
    const vec2 rate = vec2(${(2 * Math.PI / (SPOT_WAVES.speed * SPOT_WAVES.period)).toFixed(4)}, ${(2 * Math.PI / (SPOT_WAVES.above * SPOT_WAVES.period)).toFixed(4)});
    vec2 up = vec2(v_up, max(v_line.z - v_up, 0.0)), turns = ${SPOT_WAVES.turns.toFixed(4)} / v_line.xy;
    // How strong it still is, the farther the weaker, and what of it a pixel can show
    vec2 left = exp(-up / 26.0);
    if (v_line.z <= 0.0) left.y = 0.0;
    float pixel = fwidth(v_up);
    vec2 turned = pixel * v_line.xy * mix(vec2(rate.x), vec2(rate.y), step(turns, up)), shown = left * exp(-0.25 * turned * turned);
    float swing = shown.x * waveUp(v_met.xy, rate * v_line.x, turns.x, up.x, u_sunFieldShow_turned);
    if (v_line.z > 0.0) swing += shown.y * waveUp(v_met.zw, rate * v_line.y, turns.y, up.y, u_sunFieldShow_turned);
    float some = 1.0 - (1.0 - left.x) * (1.0 - left.y);
    float crest = pow(clamp(0.5 + 0.5 * swing / max(some, 1e-4), 0.0, 1.15), 3.0);
    return base * (1.0 - 0.82 * u_sunFieldShow_waves * some) + 1.9 * u_sunFieldShow_waves * some * crest;
  }
  void main () {
    // How far off the star's middle this ray passes it, squared, and whether it comes to the strand past there
    vec3 to = normalize(v_place);
    float along = dot(v_from, to);
    float out_ = max(dot(v_from, v_from) - along * along, 0.0);
    if (out_ < 1.0 && along > 0.0) discard;
    float light = v_light * exp(-3.5 * v_across * v_across);
    // What stands behind the star comes out from its edge over two pixels, not by whole ones
    if (along > 0.0) light *= smoothstep(1.0, 1.0 + 4.0 * u_sunShow_pixel, out_);
    if (u_sunLine_seen > 4.5) { light *= fieldLight(); lit = vec4(light * v_out, light * (1.0 - v_out), 0.0, 0.0); return; }
    lit = vec4(light * (1.0 - v_cool), light * v_cool * v_out * step(out_, 1.0), light * v_cool * step(1.0, out_), 0.0);
  }
`

export const sunFarFragment = BODY_FACE_GLSL + BODY_GROUND_GLSL + `
  precision highp sampler3D;
  precision highp samplerCube;
  precision highp sampler2DArray;
${SUN_VIEW_GLSL}
${declareRows(SUN_FAR_ROWS)}
  uniform sampler3D u_sunNoise;
  uniform samplerCube u_sunReach;
  uniform samplerCube u_sunSkin;
  uniform sampler2DArray u_sunGlowing;
  uniform vec2 u_resolution;

  // The way "at" turned as the turn that brings the way "from" to the way "to" turns it, the short way
  vec3 turnedWith (vec3 at, vec3 from, vec3 to) {
    vec3 both = from + to;
    return at + to * (2.0 * dot(from, at)) - both * (dot(both, at) / max(1.0 + dot(from, to), 0.000001));
  }
${SUPERNOVA_NOISE_GLSL}
${LIE_GLSL}
  // What is seen of the skin's threads: two generations of them, half a life apart, each borne along the threads from its birth to
  // its end, so no pattern is torn. Where each is read, how far it stands off the mean, their squares a sum of 1, and its cut: how much
  // of each of the two patterns laid it takes, a turn between them that is new at every birth
  struct Skin { vec3 first, second; vec2 cutFirst, cutSecond; float knots; vec3 way; };
  Skin skinNow (vec3 star) {
    Skin skin;
    // Smooth, or a step of the noise parts two neighbours by half a life along a straight edge
    vec4 slow = grainAt(star * 1.3 + 0.2, 3.5), wide = grainAt(star * 1.7 + 0.6, 3.0);
    // Neighbours come and go at times of their own
    vec2 clock = u_sunStar_lives / ${SKIN_MOTION.lives.toFixed(4)} + 5.0 * slow.x + vec2(0.0, 0.5), born = floor(clock), age = clock - born - 0.5;
    vec2 seen = 1.0 - 2.0 * abs(age);
    seen /= length(seen);
    // A little over a right turn from each birth to the next, so the two on their way at once never undo each other
    vec2 birth = 2.0 * born - vec2(0.0, 1.0), turn = 6.2831853 * fract(birth * 0.2731);
    skin.cutFirst = seen.x * vec2(cos(turn.x), sin(turn.x));
    skin.cutSecond = seen.y * vec2(cos(turn.y), sin(turn.y));
    skin.way = lie(star);
    // Gas runs one way here and the other there, and the threads swing across
    vec3 runs = skin.way * (u_sunLive_stir * ${(SKIN_MOTION.flow * SKIN_MOTION.lives).toFixed(6)} * clamp(12.0 * (wide.y - 0.5), -1.0, 1.0));
    vec3 swings = cross(star, skin.way) * (u_sunLive_stir * ${SKIN_MOTION.sway.toFixed(6)} * sin(6.2831853 * (u_sunStar_lives / ${SKIN_MOTION.swayEvery.toFixed(4)} + 4.0 * wide.x)));
    // Each is cut a little aside of the one before, so none is seen again, as one piece, or it would tear where the threads turn; but
    // not over a region, whose threads all run from its poles
    float free = 0.020 * (1.0 - smoothstep(12.0, 60.0, length(textureLod(u_sunReach, star, 2.0).xyz)));
    skin.first = swings - runs * age.x + free * (fract(birth.x * vec3(0.7548777, 0.5698403, 0.6180340)) - 0.5);
    skin.second = swings - runs * age.y + free * (fract(birth.y * vec3(0.7548777, 0.5698403, 0.6180340)) - 0.5);
    // The bright points flicker
    vec2 part = seen * seen;
    vec3 at = star * 2.1;
    skin.knots = 0.45 + 1.1 * smoothstep(0.32, 0.68, part.x * grainAt(at + fract(born.x * vec3(0.7548777, 0.5698403, 0.6180340)), 1.0).x + part.y * grainAt(at + fract(born.y * vec3(0.7548777, 0.5698403, 0.6180340) + 0.31), 1.0).x);
    return skin;
  }
  float skinAt (Skin skin, vec3 star, float level) {
    vec4 stands = textureLod(u_sunSkin, star, level);
    // Two laid together are smoother than one by itself, and are given back its contrast
    return stands.r + 1.25 * (dot(textureLod(u_sunSkin, star + skin.first, level).gb, skin.cutFirst) + dot(textureLod(u_sunSkin, star + skin.second, level).gb, skin.cutSecond)) + stands.a * skin.knots;
  }
  // The quiet star's flashes: a small arc of light along the threads in a cube of space the surface cuts, lit at a time of its own,
  // up at once and slowly down. Most are faint. "foot": a pixel there
  float sparksAt (vec3 star, vec3 way, float foot) {
    float seen = smoothstep(${(1.4 * SKIN_MOTION.flashLong[1]).toFixed(5)}, ${(0.5 * SKIN_MOTION.flashLong[1]).toFixed(5)}, foot);
    if (seen <= 0.0) return 0.0;
    vec3 p = star / ${SKIN_MOTION.apart.toFixed(4)};
    ivec3 cell = ivec3(floor(p));
    float clock = u_sunStar_lives / ${SKIN_MOTION.every.toFixed(4)} + chance(uvec4(cell + 512, uint(u_sunMore_seed) + 601u)).x, born = floor(clock);
    vec4 one = chance(uvec4(cell + 512, uint(int(born) + 4096) * 7u + uint(u_sunMore_seed))), two = chance(uvec4(cell + 512, uint(int(born) + 4096) * 7u + uint(u_sunMore_seed) + 3u));
    float gone = (clock - born) * ${SKIN_MOTION.every.toFixed(4)}, lasts = mix(${SKIN_MOTION.flashLives[0].toFixed(5)}, ${SKIN_MOTION.flashLives[1].toFixed(5)}, two.x);
    if (gone > lasts) return 0.0;
    float half_ = max(mix(${SKIN_MOTION.flashLong[0].toFixed(6)}, ${SKIN_MOTION.flashLong[1].toFixed(6)}, two.y * two.y), foot), thick = max(0.4 * half_, 0.7 * foot);
    // It stands far enough in its cube to end inside it
    vec3 off = star - (vec3(cell) + 0.5 + 0.4 * (one.xyz - 0.5)) * ${SKIN_MOTION.apart.toFixed(4)}, wall = min(p - vec3(cell), vec3(cell) + 1.0 - p);
    seen *= smoothstep(0.0, 0.18, min(wall.x, min(wall.y, wall.z)));
    // One a little over the surface or under it is seen on it
    if (abs(dot(off, star) - dot(star, star) + 1.0) > ${SKIN_MOTION.deep.toFixed(6)}) return 0.0;
    off -= star * dot(off, star);
    float run = dot(off, way);
    float across = max(dot(off, off) - run * run, 0.0);
    float t = gone / lasts;
    return seen * (0.10 + 1.1 * pow(one.w, 5.0)) * exp(-run * run / (half_ * half_) - across / (thick * thick)) * smoothstep(0.0, 0.18, t) * smoothstep(1.0, 0.25, t);
  }

  // Where on the strands' layer the ray is seen that passes the star "aside" of its middle: where it is drawn, or beside a hole where
  // it would be with none: the straight ray that passes the star as far off its middle, on the side the bent one does once it is turned
  // to come along the line to it
  vec2 strandsAt (vec3 aside, vec3 way) {
    if (u_bodyMain_radius <= 0.0 && u_bodySecond_radius <= 0.0) return gl_FragCoord.xy;
    float away = length(u_bodyAt_place);
    vec3 line = u_bodyAt_place / away;
    vec3 side = turnedWith(aside, way, -line);
    float sine = min(length(side) * u_bodyAt_radius / (u_sunStar_swell * away), 1.0);
    vec3 ray = line * sqrt(1.0 - sine * sine) + side * (sine / max(length(side), 0.000001));
    return u_bodyEye_vanish + u_bodyEye_focal * ray.xy / max(ray.z, 0.000001);
  }

  // The colours SDO shows each line in, by its light alone (the AIA's tables, aia_lct of SolarSoft): "red temperature"
  // climbs red first, then green, then blue
  vec3 observatory (float v) {
    v = clamp(v, 0.0, 1.0);
    vec3 warm = vec3(min(v * 1.449, 1.0), max((v - 0.4706) / 0.5294, 0.0), max((v - 0.7451) / 0.2549, 0.0));
    if (u_sunLine_seen < 1.5) return vec3(warm.r, v, warm.b);
    if (u_sunLine_seen < 2.5) return vec3(sqrt(v), v, v * v);
    return warm;
  }

  // The even glow along the ray that passes "aside" of the star's middle, near side or behind: gas thinning with height, more over
  // regions, little over holes; what the threads do not draw one by one. The camera may stand in it
  float haze (vec3 aside, vec3 way, float missSq) {
    // Helium's cool gas lies lower than the hot corona
    float height = u_sunGlow_height * (u_sunLine_seen > 2.5 ? 0.5 : 1.0);
    float reach = sqrt(max(pow(1.0 + 6.0 * height, 2.0) - missSq, 0.0));
    if (reach <= 0.0) return 0.0;
    // The star hides what is behind it, over the depth of its own edge
    float miss = sqrt(missSq), past = smoothstep(0.990, 1.006, miss);
    float from = past <= 0.0 ? sqrt(1.0 - missSq) : -reach;
    reach = min(reach, -dot(u_bodyAt_place, way) * u_sunStar_swell / u_bodyAt_radius);
    if (reach <= from) return 0.0;
    float sum = 0.0;
    const int STEPS = 16;
    float step_ = (reach - from) / float(STEPS);
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    for (int i = 0; i < STEPS; i++) {
      float z = from + step_ * (float(i) + 0.25 + 0.5 * jitter);
      vec3 p = aside + way * z;
      float r = max(length(p), 1.0);
      vec3 star = onStar(normalize(p));
      vec4 below = textureLod(u_sunReach, star, 2.5);
      float strong = length(below.xyz);
      sum += (z < 0.0 ? past : 1.0) * max(exp(-(r - 1.0) / height) - 0.0025, 0.0) * (1.0 - 0.55 * below.w) * (u_sunLine_seen > 2.5 ? 0.45 + 3.2 * smoothstep(3.0, 50.0, strong) : 0.55 + 0.9 * smoothstep(4.0, 90.0, strong));
    }
    return sum * step_;
  }

  // Past the picture's edge none is known
  vec4 glowAt (vec2 at, float level) {
    vec2 share = at / u_resolution, off = abs(share - 0.5) - 0.5;
    return textureLod(u_sunGlowing, vec3(share, 0.0), level) * step(max(off.x, off.y), 0.0);
  }
  // The strands' light under a wide bell, with no trace of the smaller mip levels' texels. The white corona's alone: the
  // levels are made for it
  float smoothed (vec2 at, float level) {
    float sum = 0.0, wide = exp2(level) * 0.75;
    for (int i = 0; i < 12; i++) {
      float turn = 2.3999632 * float(i), out_ = wide * sqrt((float(i) + 0.5) / 12.0) * 1.6;
      sum += glowAt(at + out_ * vec2(cos(turn), sin(turn)), level).r;
    }
    return sum / 12.0;
  }

  // The white corona, some millionth of the face's light: what is left of the star once a body covers its face
  vec3 whiteCorona (vec3 side, float miss, float pixel, vec2 place) {
    // Its place on the picture about the star, for the noise that ripples it
    vec3 toMiddle = normalize(u_bodyAt_place), right = normalize(vec3(toMiddle.z, 0.0, -toMiddle.x));
    vec2 way = vec2(dot(side, right), -dot(side, cross(toMiddle, right)));
    float level = clamp(log2(0.075 / pixel), 1.0, 8.0);
    float broad = max(smoothed(place, level), 1e-6);
    float sharp = glowAt(place, 0.0).r;
    float ray = sharp / broad;
    // A picture of it is many exposures laid together, each part against the light about it, so the corona's
    // thousandfold fall fits one frame and the rays stand out
    float level_ = pow(broad, 1.0 / (3.0 * u_sunShow_range));
    float v = level_ * (1.0 + u_sunShow_rays * 0.34 * (ray - 1.0) / (1.0 + 0.45 * abs(ray - 1.0)));
    // Far out the rays keep a ripple across them: waves of denser gas a few hundredths of a radius long
    if (miss > 1.1) {
      float bent = textureLod(u_sunNoise, vec3(way * 0.6, 0.35 * miss), 1.0).x - 0.5;
      float ripple = textureLod(u_sunNoise, vec3(way * 0.50 * miss, 1.55 * miss + 0.9 * bent), 0.0).w - 0.5;
      float wisp = textureLod(u_sunNoise, vec3(way * 1.10 * miss + 0.4, 0.70 * miss + 0.5 * bent), 0.0).w - 0.5;
      v *= 1.0 + u_sunShow_rays * smoothstep(1.1, 2.0, miss) * (0.24 * ripple + 0.20 * wisp);
    }
    v *= 0.8 * u_sunGlow_corona;
    v = v / (1.0 + 0.42 * v);
    vec3 screen = max(v, 0.0) * vec3(1.055, 0.975, 0.958);
    // The thin red line of the chromosphere, which a body that covers the face lays bare where its edge falls short of it, and the
    // prominences
    screen += vec3(0.62, 0.17, 0.30) * smoothstep(0.46, 0.68, textureLod(u_sunNoise, vec3(way, 0.3) * 1.9, 0.0).x) * exp(-pow((miss - 1.004) / 0.006, 2.0));
    screen += vec3(1.0, 0.36, 0.42) * min(0.5 * glowAt(place, 0.0).b, 0.55);
    // It ends with the lattice's ball
    return pow(screen, vec3(2.2)) * smoothstep(1.0 - pixel, 1.0 + pixel, miss) * smoothstep(u_sunStar_swell, 0.75 * u_sunStar_swell, miss);
  }

  void lay (vec3 sent, float cover, float share) {
    sent = min(sent * share, vec3(MOST));
    cover *= share;
    bool behind = u_bodyLook_behind > 0.5 || (cover <= 0.0 && u_sunStar_veils > 0.5);
    light = vec4(behind ? -(sent + 0.00001 * cover) : sent, cover);
    parted = vec4(behind ? cover : 0.0, cover, 0.0, cover);
  }

  void main () {
${bodyAsideMain('u_sunStar_swell')}
    if (u_bodyEye_rayImage < 1.0) share *= mix(besideShadow(v_main) * besideShadow(v_second), 1.0, u_bodyEye_rayImage);
    float missSq = dot(aside, aside), miss = sqrt(missSq);
    float pixel = min(sqrt(most), 1.0 / LEAST);
    vec3 side = aside / max(miss, 0.000001);
    vec2 place = strandsAt(aside, way);
    if (u_sunLine_seen > 4.5) {
      // A drawing over the picture, so it hides what it lies on: each line in the hue of the way the field goes there
      vec4 lines = glowAt(place, 0.0);
      float both = lines.r + lines.g, cover = (1.0 - exp(-4.0 * both)) * u_sunFieldShow_lines * smoothstep(u_sunStar_swell, 0.75 * u_sunStar_swell, miss);
      vec3 hue = (lines.r * FIELD_OUT + lines.g * FIELD_IN) / max(both, 1e-6);
      // A wave's crest is lit through to white
      lay(mix(hue, vec3(1.0), 0.85 * smoothstep(0.75, 1.7, both)) * cover, cover, share);
      return;
    }
    if (u_sunLine_seen > 3.5) {
      // The face's own light, scattered by the gas, and so shifted as the face's is
      lay(whiteCorona(side, miss, pixel, place) * (u_sunShow_shown * u_bodyFace_light * exp2(u_bodyLook_beam * v_seen.x)), 0.0, share);
      return;
    }
    // All of it ends with the lattice's ball
    float ends = smoothstep(u_sunStar_swell, 0.75 * u_sunStar_swell, miss);
    vec4 strands = glowAt(place, 0.0) * ends;
    vec3 rim = onStar(side);
    // The chromosphere's own height, in 304 a fringe of spicules
    float fringe = 0.0;
    if (u_sunLine_seen > 2.5) {
      float hairs = textureLod(u_sunNoise, rim * 6.3, 0.7).w, tufts = textureLod(u_sunNoise, rim * 1.7, 0.0).x;
      fringe = 0.003 + 0.016 * smoothstep(0.38, 0.72, tufts) * (0.35 + 0.65 * smoothstep(0.3, 0.8, hairs));
    }
    float edge = 1.0 + 0.004 + fringe;
    float cover = smoothstep(edge + pixel + 0.002, edge - pixel - 0.006 - 0.3 * fringe, miss);
    float glow = haze(aside, way, missSq) / u_sunGlow_height * u_sunGlow_corona * ends;
    // Past the limb the glow is no even veil: columns of denser gas stand in it
    if (miss > 0.97) {
      float wide = textureLod(u_sunNoise, rim * 0.42 + 0.25, 1.5).x - 0.5, middle = textureLod(u_sunNoise, rim * 1.25 + 0.25 + 0.10 * (miss - 1.0), 0.0).x - 0.5;
      float narrow = textureLod(u_sunNoise, rim * 3.1 + 0.2 * (miss - 1.0), 1.0).x - 0.5;
      glow *= mix(1.0, clamp(1.0 + 3.0 * wide + 1.5 * middle + 0.7 * narrow, 0.12, 2.4), smoothstep(0.985, 1.03, miss));
    }
    float lit = 0.0;
    const float BEND = 1.7;
    if (cover > 0.0) {
      float mu;
      vec3 star = onStar(bodyGround(side, min(miss, 0.9999), way, mu));
      // A pixel near the limb spans a long way of the surface in from the limb and a short one along it: it is the mean of
      // places over that way, each read as fine as the short one, so the skin's pattern goes on to the very edge
      float level = log2(max(${(SUN_SKIN / 2).toFixed(1)} * bodyPixel(most, miss, u_sunStar_swell), 1.0));
      Skin skin = skinNow(star);
      float v = skinAt(skin, star, level);
      if (mu < 0.75) {
        for (int i = -3; i <= 3; i++) {
          if (i == 0) continue;
          float slant;
          v += skinAt(skin, onStar(bodyGround(side, min(miss + pixel * 0.22 * float(i), 0.99995), way, slant)), level);
        }
        v /= 7.0;
      }
      if (u_sunLive_sparks > 0.0) v += u_sunLive_sparks * 0.42 * smoothstep(0.15, 0.5, mu) * sparksAt(star, skin.way, bodyPixel(most, miss, u_sunStar_swell));
      v = clamp(0.33 + (v - 0.33) * u_sunLine_network, 0.0, 1.25);
      lit = pow(max(v, 0.0), BEND);
      // Thin gas over the face adds up toward the limb, evenly to its very edge, where the glow past it takes over
      lit *= 1.0 + (u_sunLine_seen > 2.5 ? 0.10 : 0.22) * pow(1.0 - mu, 3.0);
      lit *= exp(-0.75 * u_sunLine_cool * min(strands.g, 1.4));
      lit *= cover * (u_sunLine_seen > 2.5 ? 1.0 : 1.0 - 0.55 * smoothstep(0.992, 1.006, miss));
    }
    float shown_ = 1.0;
    float over = u_sunLine_seen < 1.5 ? 0.066 : (u_sunLine_seen < 2.5 ? 0.105 : 0.015);
    lit += over * glow;
    // A faint strand under the plate's level is lost with the glow, a bright loop is not
    if (u_sunLine_seen > 1.5 && u_sunLine_seen < 2.5) shown_ = mix(1.0, max(smoothstep(0.03, 0.12, over * glow), smoothstep(0.10, 0.35, strands.r)), 1.0 - cover);
    lit += (u_sunLine_seen > 2.5 ? 0.06 : (u_sunLine_seen > 1.5 ? 0.27 : 1.0)) * u_sunGlow_loops * strands.r * shown_;
    if (u_sunLine_seen > 2.5) lit += u_sunLine_cool * 0.42 * (1.0 - exp(-1.3 * strands.b));
    else lit *= exp(-0.22 * u_sunLine_cool * min(strands.b, 1.0) * (1.0 - cover));
    // A plate of the hot corona is shown from a level up, so its glow ends in a ragged edge
    if (u_sunLine_seen > 1.5 && u_sunLine_seen < 2.5) {
      lit = max(lit - mix(0.062, 0.040, cover), 0.0);
      // Over the face the level is a toe, so the dark of a hole has no hard edge
      lit *= lit / (lit + mix(0.085, 0.050, cover));
    }
    // The brightest loops are held at the plate's own white
    float top = u_sunLine_seen > 1.5 ? 0.16 : 0.42;
    lit = min(lit, 0.55) + top * (1.0 - exp(-max(lit - 0.55, 0.0) / top));
    float v = pow(max(lit, 0.0), 1.0 / (BEND * u_sunShow_range));
    // Its picture is a plate's, so the shift of its light and its Light move it along the plate's own colours
    v *= pow(u_bodyFace_light * exp2(u_bodyLook_beam * v_seen.x), 0.4545);
    lay(pow(observatory(v), vec3(2.2)), cover, share);
  }
`
