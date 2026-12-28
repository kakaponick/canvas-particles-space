// The programs of two galaxies that meet (galaxies_meet.ts says the laws and what they leave out; galaxies_meet_pass.ts runs them):
//
// - meetLay sets a star down in its own galaxy as it is today: its place by the disc's and the bulge's laws, its speed the one that keeps it there;
// - meetStep moves every star by one step in the pull of both;
// - meetStar draws a star as a round spot, as wide as the crowd it stands for, its light the same from any distance over the sky it covers;
// - meetJoin puts the light on a photograph's scale, the field's trails over it.
//
// A star is a texel of two layers: its place with whose and what it is (galaxy + 2 x kind), its speed half a step on with its own number of
// chance. Lengths are kiloparsecs, times millions of years.
import { BALL_WIDE, DISC_HIGH, DISC_WIDE, GALAXIES, MEET_ROW, MEET_STEP, SPINS, TAKEN } from './galaxies_meet'
import { GALAXY_PATTERN } from './galaxy'
import { KPC_MYR_PER_KM_S } from './units'
import { declareRows, type UniformRows } from './uniform_rows'

export const MEET_ROWS = {
  // The Milky Way's middle and how far the two are one; Andromeda's and how many times as heavy as measured both are
  meetFirst: ['at.x', 'at.y', 'at.z', 'one'],
  meetSecond: ['at.x', 'at.y', 'at.z', 'heavy'],
  // What brakes each, and the number its stars are drawn by
  meetBrakeA: ['by.x', 'by.y', 'by.z', 'seed'],
  meetBrakeB: ['by.x', 'by.y', 'by.z'],
  // How fast each middle goes, the clock, and how long since the two are one
  meetGoesA: ['by.x', 'by.y', 'by.z', 'clock'],
  meetGoesB: ['by.x', 'by.y', 'by.z', 'since'],
  // The camera: its place and focal length, its right, down and ahead, where straight ahead stands; how far past the last step the frame is
  meetEye: ['at.x', 'at.y', 'at.z', 'focal'],
  meetRight: ['to.x', 'to.y', 'to.z', 'middleX'],
  meetDown: ['to.x', 'to.y', 'to.z', 'middleY'],
  meetAhead: ['to.x', 'to.y', 'to.z', 'past'],
  // The picture in CSS pixels, device pixels a CSS one, the light of a star
  meetPicture: ['width', 'height', 'ratio', 'light'],
  // The arms' strength, the spots' width, the curve's two numbers
  meetLook: ['arms', 'point', 'lifts', 'scale'],
  // The colours, the light of the field's trails, whether the layer drawn into keeps the picture's bottom first
  meetOld: ['tint.r', 'tint.g', 'tint.b', 'trail'],
  meetYoung: ['tint.r', 'tint.g', 'tint.b', 'flips'],
  meetHydrogen: ['tint.r', 'tint.g', 'tint.b']
} as const satisfies UniformRows

const float = (value: number) => Number.isInteger(value) ? value.toFixed(1) : String(value)
const vec = (values: readonly number[]) => `vec3(${values.map(value => value.toFixed(6)).join(', ')})`
const each = (key: keyof typeof GALAXIES[0]) => `vec2(${GALAXIES.map(one => float(one[key])).join(', ')})`

const HEAD = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
${declareRows(MEET_ROWS)}
  uniform sampler2DArray u_meetStars;
  const float TAU = 6.283185307;
`

export const MEET_PULL_GLSL = `
  const float PULL = ${float(4.30091e4 * KPC_MYR_PER_KM_S * KPC_MYR_PER_KM_S)};
  const vec2 HALO = ${each('halo')}, HALO_SIZE = ${each('haloSize')}, DISC = ${each('disc')}, DISC_SIZE = ${each('discSize')}, BULGE = ${each('bulge')}, BULGE_SIZE = ${each('bulgeSize')};
  vec3 spinOf (int k) { return k == 0 ? ${vec(SPINS[0])} : ${vec(SPINS[1])}; }
  // The pull of galaxy k at "d" from its middle: Hernquist's halo and bulge, Miyamoto and Nagai's disc, a ball once "one" is 1
  vec3 pullOf (int k, vec3 d, float one, float heavy) {
    vec3 spin = spinOf(k);
    float r2 = dot(d, d), r = sqrt(r2 + 0.001), z = dot(d, spin), deep = sqrt(z * z + ${float(DISC_HIGH * DISC_HIGH)});
    float a = HALO_SIZE[k] + r, b = BULGE_SIZE[k] + r, wide = ${float(DISC_WIDE)} * DISC_SIZE[k] + deep, ball = ${float(BALL_WIDE)} * DISC_SIZE[k];
    float flat_ = r2 - z * z + wide * wide, round_ = r2 + ball * ball;
    vec3 sum = -(HALO[k] / (a * a) + BULGE[k] / (b * b)) / r * d;
    sum -= DISC[k] * mix((d + (z * wide / deep - z) * spin) / (flat_ * sqrt(flat_)), d / (round_ * sqrt(round_)), one);
    return PULL * heavy * sum;
  }
`

const AXES_GLSL = `
  void axesOf (vec3 spin, out vec3 one, out vec3 two) {
    one = normalize(cross(spin, vec3(0.3, 0.8, 0.52)));
    two = cross(spin, one);
  }
`

export const meetLayFragment = `${HEAD}${MEET_PULL_GLSL}${AXES_GLSL}
  layout(location = 0) out vec4 place;
  layout(location = 1) out vec4 speed;
  uvec4 state;
  // Random numbers from whole numbers (Jarzynski and Olano 2020, pcg4d), four a call
  vec4 draws () {
    state = state * 1664525u + 1013904223u;
    state.x += state.y * state.w; state.y += state.z * state.x; state.z += state.x * state.y; state.w += state.y * state.z;
    state ^= state >> 16u;
    state.x += state.y * state.w; state.y += state.z * state.x; state.z += state.x * state.y; state.w += state.y * state.z;
    return (vec4(state >> 8u) + 0.5) / 16777216.0;
  }
  vec4 bells (vec4 u) { return vec4(sqrt(-2.0 * log(u.x)) * vec2(cos(TAU * u.y), sin(TAU * u.y)), sqrt(-2.0 * log(u.z)) * vec2(cos(TAU * u.w), sin(TAU * u.w))); }
  void main () {
    int star = int(gl_FragCoord.y) * ${MEET_ROW} + int(gl_FragCoord.x);
    state = uvec4(star, int(u_meetBrakeA_seed), 7, 1913);
    // Andromeda holds three stars of five, by its light
    int k = star % 5 < 3 ? 1 : 0;
    vec4 a = draws(), b = draws(), c = bells(draws()), e = draws();
    vec3 spin = spinOf(k), one, two, d, v;
    axesOf(spin, one, two);
    float bulge = k == 0 ? 0.14 : 0.2;
    int kind = a.x < bulge ? 0 : a.x < 0.62 ? 1 : a.x < 0.965 ? 2 : 3;
    if (kind == 0) {
      // Hernquist's bulge, each way as fast as its pull holds there
      float u = 0.84 * sqrt(a.y), r = BULGE_SIZE[k] * u / (1.0 - u), up = 2.0 * b.x - 1.0;
      vec3 way = vec3(sqrt(1.0 - up * up) * vec2(cos(TAU * b.y), sin(TAU * b.y)), up);
      d = r * vec3(way.xy, way.z * 0.8);
      v = c.xyz * sqrt(length(pullOf(k, d, 0.0, u_meetSecond_heavy)) * r / 4.5);
    } else {
      // An exponential disc, its stars on circles but for a tenth of their speed; young stars reach farther out and lie flat
      float size = DISC_SIZE[k] * (kind == 1 ? 1.0 : 1.15), R = -size * log(a.y * a.z);
      if (R > 5.5 * size) R = 5.0 * size * a.w;
      float turn = TAU * b.x, calm = kind == 1 ? 1.0 : 0.4;
      vec3 out_ = cos(turn) * one + sin(turn) * two, on = cos(turn) * two - sin(turn) * one;
      d = R * out_ + spin * (c.w * 0.3 * calm);
      float round_ = sqrt(max(-dot(pullOf(k, d, 0.0, u_meetSecond_heavy), out_) * R, 0.0));
      v = round_ * ((0.985 + 0.07 * calm * c.x) * on + 0.1 * calm * c.y * out_ + 0.04 * calm * c.z * spin);
    }
    place = vec4(d + (k == 0 ? u_meetFirst_at : u_meetSecond_at), float(k + 2 * kind));
    speed = vec4(v + (k == 0 ? u_meetGoesA_by : u_meetGoesB_by), e.x);
  }
`

export const meetStepFragment = `${HEAD}${MEET_PULL_GLSL}
  layout(location = 0) out vec4 place;
  layout(location = 1) out vec4 speed;
  void main () {
    ivec2 star = ivec2(gl_FragCoord.xy);
    place = texelFetch(u_meetStars, ivec3(star, 0), 0);
    speed = texelFetch(u_meetStars, ivec3(star, 1), 0);
    vec3 a = place.xyz - u_meetFirst_at, b = place.xyz - u_meetSecond_at;
    vec3 pull = pullOf(0, a, u_meetFirst_one, u_meetSecond_heavy) + pullOf(1, b, u_meetFirst_one, u_meetSecond_heavy);
    // Its own galaxy is braked with it
    bool first = int(place.w) % 2 == 0;
    vec3 own = first ? a : b;
    pull += (first ? u_meetBrakeA_by : u_meetBrakeB_by) * exp(-0.5 * dot(own, own) / ${float(TAKEN * TAKEN)});
    speed.xyz += pull * ${float(MEET_STEP)};
    place.xyz += speed.xyz * ${float(MEET_STEP)};
  }
`

export const meetStarVertex = `${HEAD}${AXES_GLSL}${MEET_PULL_GLSL}
  flat out vec3 v_light;
  flat out float v_sharp; // the spot's half width over its spread
  void main () {
    ivec2 at = ivec2(gl_VertexID % ${MEET_ROW}, gl_VertexID / ${MEET_ROW});
    vec4 place = texelFetch(u_meetStars, ivec3(at, 0), 0), speed = texelFetch(u_meetStars, ivec3(at, 1), 0);
    int k = int(place.w) % 2, kind = int(place.w) / 2;
    vec3 star = place.xyz + speed.xyz * u_meetAhead_past, off = star - u_meetEye_at;
    float deep = dot(off, u_meetAhead_to);
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 1.0;
    v_light = vec3(0.0);
    v_sharp = 3.0;
    if (deep < 0.05) return;
    vec2 px = vec2(u_meetRight_middleX, u_meetDown_middleY) + u_meetEye_focal / deep * vec2(dot(off, u_meetRight_to), dot(off, u_meetDown_to));
    vec2 seen = 2.0 * px / vec2(u_meetPicture_width, u_meetPicture_height) - 1.0;
    if (max(abs(seen.x), abs(seen.y)) > 1.1) return;

    // The wave a star that still goes round in its disc passes through: its crest lights the young
    vec3 spin = spinOf(k), one, two, own = star - (k == 0 ? u_meetFirst_at : u_meetSecond_at), goes = speed.xyz - (k == 0 ? u_meetGoesA_by : u_meetGoesB_by);
    axesOf(spin, one, two);
    vec2 flat_ = vec2(dot(own, one), dot(own, two));
    float R = length(flat_), fast = length(goes) + 1e-6, outward = dot(goes, flat_.x * one + flat_.y * two) / (max(R, 0.01) * fast), rising = dot(goes, spin) / fast;
    float held = exp(-(outward * outward + rising * rising) / 0.03) * (1.0 - u_meetFirst_one) * smoothstep(1.0, 3.0, R);
    float size = DISC_SIZE[k], phase = 2.0 * (atan(flat_.y, flat_.x) - ${float(GALAXY_PATTERN)} * u_meetGoesA_clock * (k == 0 ? 1.0 : 0.75) + log(max(R, 0.01) / size) * (k == 0 ? 2.7 : 3.4));
    // bent and broken as arms are
    phase += 0.9 * sin(0.9 * R + 3.0 * float(k)) + 0.5 * sin(2.3 * R + atan(flat_.y, flat_.x));
    float wave = (kind == 1 ? 0.35 : kind == 2 ? 1.7 : 2.6) * u_meetLook_arms * held, crest = exp(wave * cos(phase)) / (1.0 + wave * wave * (0.25 + wave * wave / 64.0));

    float chance = speed.w, spread = 0.45, light = 1.0;
    vec3 tint = u_meetOld_tint;
    if (kind == 0) { spread = 0.22; light = 0.9; tint *= vec3(1.06, 0.93, 0.74); }
    else if (kind == 1) light = 0.85;
    else {
      // Few bright and many faint; a crowd dies out as no gas is left to make another
      float lives = exp(-u_meetGoesB_since / (kind == 2 ? 500.0 : 120.0));
      spread = kind == 2 ? mix(0.32, 0.14, chance) : 0.13;
      light = kind == 2 ? 0.35 + 2.6 * pow(chance, 5.0) : 1.1 * held * chance * min(u_meetLook_arms, 1.0);
      tint = kind == 2 ? mix(u_meetOld_tint, u_meetYoung_tint, lives) : u_meetHydrogen_tint;
      light *= kind == 2 ? 0.35 + 0.65 * lives : lives;
    }
    if (kind > 0) light *= crest;
    float scale = u_meetEye_focal * u_meetPicture_ratio / deep, wide = clamp(spread * scale * u_meetLook_point, 0.75, 12.0);
    v_light = tint * (light * u_meetPicture_light * scale * scale / (wide * wide));
    // Down to a hundredth of a step of the picture it is not drawn
    if (max(v_light.r, max(v_light.g, v_light.b)) * u_meetLook_lifts < 1e-5) return;
    gl_Position = vec4(seen, 0.0, 1.0);
    gl_PointSize = 2.0 * ceil(2.6 * wide) + 1.0;
    v_sharp = 0.5 * gl_PointSize / wide;
  }
`

export const meetStarFragment = `#version 300 es
  precision highp float;
  flat in vec3 v_light;
  flat in float v_sharp;
  out vec4 light;
  void main () {
    vec2 off = (2.0 * gl_PointCoord - 1.0) * v_sharp;
    light = vec4(v_light * exp(-0.5 * dot(off, off)), 0.0);
  }
`

export const meetJoinFragment = `${HEAD}
  uniform sampler2D u_trails;
  out vec4 joined;
  void main () {
    ivec2 texel = ivec2(gl_FragCoord.xy), from = texel;
    if (u_meetYoung_flips > 0.0) from.y = textureSize(u_meetStars, 0).y - 1 - from.y;
    // A photograph's scale: asinh of the light, its colour kept (Lupton and others 2004), but for what is near white
    vec3 all = min(texelFetch(u_meetStars, ivec3(from, 0), 0).rgb, 65504.0);
    float whole = max(dot(all, vec3(0.2126, 0.7152, 0.0722)), 1e-9), lit = asinh(whole * u_meetLook_lifts) * u_meetLook_scale;
    vec3 shown = mix(lit * all / whole, asinh(all * u_meetLook_lifts) * u_meetLook_scale, smoothstep(0.45, 1.0, lit));
    joined = vec4(pow(shown, vec3(SCREEN_GAMMA)) + clamp(texelFetch(u_trails, texel, 0).rgb, 0.0, 65504.0) * u_meetOld_trail, 1.0);
  }
`.replace('SCREEN_GAMMA', '2.2')
