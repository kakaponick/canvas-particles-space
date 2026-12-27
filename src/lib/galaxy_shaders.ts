// The galaxy's GLSL ES 3.00 programs (law: galaxy.ts; drawn by galaxy_pass.ts):
//
// - tiles (galaxyTileFragmentShaderSource): turbulence of the disc's gas, three square repeating patterns laid once for
//   a seed: two make the map, a finer third is read at the pixel;
// - map (galaxyMapFragmentShaderSource): the disc from above in rings, what stands over each place of its plane; relaid
//   when the galaxy's clock or shape moves;
// - shade (galaxyShadeFragmentShaderSource): the dust the middle's light meets on its way to each place; laid with the
//   map;
// - march (galaxyMarchFragmentShaderSource): each pixel's ray through disc, bar and halo: light given, and taken by
//   dust;
// - stars (galaxyStarVertexShaderSource): clusters, hydrogen clouds and brightest stars, each a light of its own;
// - join (galaxyJoinFragmentShaderSource): the galaxy's light on the screen's scale, the field's trails over it.
//
// Lengths are kiloparsecs in the galaxy's own frame: x and y its plane, turning with its arms, z its north. Times are
// millions of years.

import { GALAXY_CORE, GALAXY_COROTATION, GALAXY_SPEED, GALAXY_PATTERN } from './galaxy'
import { dustDims, SCREEN_DIMMED } from './nebula'
import { SCREEN_GAMMA } from './shift_light'
import { declareRows, type UniformRows } from './uniform_rows'

/** The disc's map: rows are rings from the middle out, columns places round */
export const GALAXY_MAP_WIDTH = 4096
export const GALAXY_MAP_HEIGHT = 2048
/** The shade: rows are rings, columns places round; each layer holds four of the slopes it is laid along */
export const GALAXY_SHADE_WIDTH = 512
export const GALAXY_SHADE_HEIGHT = 128
export const GALAXY_SHADE_LAYERS = 4
/** Texels across a tile of the disc's gas */
export const GALAXY_TILE = 2048
/** Where the map ends, kiloparsecs: past every light of the disc */
export const GALAXY_EDGE = 25
/** The most stars drawn one by one */
export const GALAXY_STARS_MOST = 400000

export const GALAXY_ROWS = {
  // Camera's place in the galaxy's frame; focal length, device pixels
  galaxyEye: ['at.x', 'at.y', 'at.z', 'focal'],
  // The camera's right, down and ahead in the galaxy's frame; where straight ahead stands on the picture, device pixels
  galaxyRight: ['to.x', 'to.y', 'to.z', 'middleX'],
  galaxyDown: ['to.x', 'to.y', 'to.z', 'middleY'],
  galaxyAhead: ['to.x', 'to.y', 'to.z', 'steps'],
  // The layers' zoom: its fixed point, device pixels, and factor
  galaxyZoom: ['centre.x', 'centre.y', 'zoom', 'seed'],
  // Clock; arm count; wind, the cotangent of their pitch; how far they stand out
  galaxyWave: ['clock', 'arms', 'wind', 'strength'],
  // How far the arms break up; the bar's length and light against the Milky Way's; the bulge's light
  galaxyShape: ['ragged', 'barLength', 'bar', 'bulge'],
  // Lights of the middle, young stars, hydrogen; the dust's depth
  galaxyLight: ['core', 'young', 'hydrogen', 'dust'],
  // Width of the logarithm of the gas's density; dust's scattered light and how far forward it goes
  galaxyGas: ['width', 'scatter', 'forward', 'reddens'],
  // Disc thickness against nature's; the single stars' number and light
  galaxyBody: ['thick', 'stars', 'starLight', 'brightness'],
  // To the screen's scale: the light the curve bends at, 1 / curve at white; the field's trails; 1 / light at white
  galaxyCurve: ['bend', 'scale', 'trail', 'glare'],
  // Where the centre parts the galaxy: its place in the galaxy's frame, and the Schwarzschild radius of the hole there, kiloparsecs, 0
  // with none or no lens
  galaxyCentre: ['at.x', 'at.y', 'at.z', 'bends'],
  // Which side of the centre is gathered: 0 both, 1 before it, 2 beyond it; and which part the join lays: 0 all of it, under the
  // trails; into the bodies' layers, whose first row is the picture's foot, 1 what lies beyond, 2 what lies before, 3 all of it
  galaxyPart: ['side', 'which'],
  // Light front from the middle: distance gone, depth of the light behind it, strength, how much of its light's extra
  // way to the camera delays it
  galaxyFront: ['reach', 'depth', 'strength', 'delay'],
  galaxyOld: ['colour.r', 'colour.g', 'colour.b', ''],
  galaxyYoung: ['colour.r', 'colour.g', 'colour.b', ''],
  galaxyHydrogen: ['colour.r', 'colour.g', 'colour.b', ''],
  // The front's colour; dim: the share of the visible dust depth it meets on its way out
  galaxyFlash: ['colour.r', 'colour.g', 'colour.b', 'dim']
} as const satisfies UniformRows

// A telescope's picture: Hubble's F814W, F555W and F435W, dimming against its green
const TELESCOPE_DIMMED = [dustDims(806), dustDims(536), dustDims(433)].map((times, _, all) => times / all[1])

const number = (value: number) => Number.isInteger(value) ? value.toFixed(1) : String(value)
const vec3 = (values: readonly number[]) => `vec3(${values.map(value => value.toFixed(4)).join(', ')})`

const HEAD = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
`

/**
 * A body the centre parts, a galaxy or a cluster, along the camera's rays: a ray goes straight to where it passes the centre
 * nearest, and past it on by the angle the hole there turns light by.
 *
 * A simplification (the operator's standing word of 09.12.2026, taken 28.12.2026): the whole turn is taken at that one place, by the
 * first four terms of a still hole's series (Keeton and Petters 2005). Left out: the turn's length along the way, the last of the
 * series, a spin's drag and a second hole's pull. It is 0.1 % short of the angle at four shadow radii, 2 % at two
 * and 7 % at 1.5; within that it stops holding, where the shadow's ring stands. Nature's is each ray stepped through the hole's field, 48 steps more
 * a pixel, about 1 ms of an RTX 3070 at 1080p.
 */
export const PARTED_GLSL = `
  // The angle a ray is turned by that passes a hole at "near" of its Schwarzschild radii, one over
  float turnedPast (float near) {
    float m = 0.5 * min(near, 0.385);
    return m * (4.0 + m * (11.7810 + m * (42.6667 + m * 170.0884)));
  }
  // The ray past the centre: where along it that begins, its direction from there on, and the camera it would have come from
  float pastCentre (inout vec3 eye, inout vec3 way, vec4 centre) {
    vec3 to = centre.xyz - eye;
    float along = dot(to, way);
    vec3 miss = to - along * way;
    float near = length(miss);
    if (centre.w > 0.0 && near > 0.0) {
      float angle = turnedPast(centre.w / near);
      vec3 at = eye + along * way;
      way = normalize(way * cos(angle) + miss * (sin(angle) / near));
      eye = at - along * way;
    }
    return along;
  }
  // A star "off" the camera, beyond the centre: where its brighter image is seen, and in "swells" how much brighter
  vec3 seenPast (vec3 eye, vec3 off, vec4 centre, inout float swells) {
    vec3 to = centre.xyz - eye;
    float lens = length(to);
    vec3 ahead = to / lens;
    float far = dot(off, ahead);
    vec3 aside = off - far * ahead;
    float wide = length(aside);
    if (centre.w <= 0.0 || far <= lens || wide <= 0.0) return off;
    float ring2 = 2.0 * centre.w * (far - lens) / (lens * far);
    float beta = max(wide / far, 1e-7);
    float root = sqrt(beta * beta + 4.0 * ring2);
    swells *= min(0.5 * (1.0 + (beta * beta + 2.0 * ring2) / (beta * root)), 50.0);
    // What the turn there is over the first term's, which the ring is told by, taken as so much more way aside
    float near = 2.0 * centre.w / (lens * (beta + root));
    beta += (turnedPast(near) - 2.0 * near) * (far - lens) / far;
    return far * (ahead + aside / wide * 0.5 * (beta + sqrt(beta * beta + 4.0 * ring2)));
  }
`


export const galaxyScreenVertexShaderSource = `#version 300 es
  in vec2 a_position;

  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

// Shared by the map, shade, march and star programs
const FRAME_GLSL = `${declareRows(GALAXY_ROWS)}

  const float TAU = 6.28318530718;
  const float EDGE = ${number(GALAXY_EDGE)};
  // Map rings by asinh(r / RINGS): even within RINGS, logarithmic past it
  const float RINGS = 1.0;
  const float RING_SPAN = ${number(Math.asinh(GALAXY_EDGE))};
  // Rotation curve: 220 km/s (here kiloparsecs a million years), flat past the bar, which carries what is inside it
  // round; PATTERN: the arms turn with the stars ${GALAXY_COROTATION} kiloparsecs out
  const float SPEED = ${number(GALAXY_SPEED)};
  const float CORE = ${number(GALAXY_CORE)};
  const float PATTERN = ${number(GALAXY_PATTERN)};
  // Layer heights, each the h of sech^2(z/h): twice the length it dies away over far from the plane. Old stars 300
  // parsecs, thick disc 900 (Juric and others 2008), some of the bright ones' younger and so nearer the plane
  const float OLD_HEIGHT = 0.46;
  const float THICK_HEIGHT = 1.6;
  // Stars born in the last thousand million years, half the disc's visible light, stand no higher than 100 parsecs
  // (Bovy and others 2012): the dust among them can hide them whole
  const float THICK = 0.18;
  const float THIN_HEIGHT = 0.15;
  const float THIN = 0.5;
  // Young stars and dust lie in thinner sheets, which rise and sink about the plane (the map); THROWN of the gas, blown
  // off them, stands higher
  const float YOUNG_SHEET = 0.060;
  const float DUST_SHEET = 0.075;
  const float THROWN_HEIGHT = 0.45;
  const float THROWN = 0.42;

  // Angular speed at radius r, radians a million years. Twin on the main thread: galaxyTurning in galaxy.ts
  float turning (float r) {
    return SPEED / sqrt(r * r + CORE * CORE);
  }

  // Dust dimming of red, green, blue against green: reddens 0 the eye's, 1 a telescope's
  vec3 dimming () {
    return max(mix(${vec3(SCREEN_DIMMED.map(times => times / SCREEN_DIMMED[1]))}, ${vec3(TELESCOPE_DIMMED)}, u_galaxyGas_reddens), 0.0);
  }

  // Against the arms, which stand still in the galaxy's frame
  float drifting (float r) {
    return turning(r) - PATTERN;
  }

  // Young stars' radial profile, the disc's edge in it
  float making (float r) {
    return exp(-r / 4.4) / (1.0 + exp((r - 15.0) / 1.5));
  }

  vec2 turned (vec2 p, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }
`

// The shade's coordinates: rings by asinh(r / SHADE_NEAR), ways out of the middle by asinh(slope / SLOPE_NEAR), closest
// along the plane
const SHADE_SLOPES = 4 * GALAXY_SHADE_LAYERS
const SHADE_GLSL = `  const float SHADE_NEAR = 0.15;
  const float SHADE_SPAN = ${number(Math.asinh(GALAXY_EDGE / 0.15))};
  const float SLOPE_NEAR = 0.026;
  const float SLOPE_SPAN = ${number(Math.asinh(3 / 0.026))};
  const float SLOPE_LAST = ${number(SHADE_SLOPES - 1)};
`

// Hashes of whole numbers (Jarzynski and Olano, "Hash Functions for GPU Rendering", 2020), the same on every card
const HASH_GLSL = `  uvec3 hash3 (uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    return v;
  }

  vec3 draw3 (uvec3 v) {
    return vec3(hash3(v)) * (1.0 / 4294967296.0);
  }
`

export const galaxyTileFragmentShaderSource = `${HEAD}
  uniform vec4 u_tile; // which tile, the seed, one over its texels
  uniform vec2 u_tileGas; // the nebula's Roughness and Filaments: the share of its contrast a finer layer keeps, the share of the layers in sheets
  out vec4 light;

  const float TAU = 6.28318530718;

${HASH_GLSL}
  // Gradient noise of mean 0 and width 1 on a lattice of "period" cells across the tile, "p" in them
  float waves (vec2 p, float period, uint salt) {
    vec2 cell = floor(p);
    vec2 f = p - cell;
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    float corner[4];
    for (int k = 0; k < 4; k++) {
      vec2 off = vec2(float(k & 1), float(k >> 1));
      vec2 at = mod(cell + off, period);
      float way = TAU * draw3(uvec3(uvec2(at), salt + uint(u_tile.y) * 97u)).x;
      corner[k] = dot(vec2(cos(way), sin(way)), f - off);
    }
    return 4.6358 * mix(mix(corner[0], corner[1], u.x), mix(corner[2], corner[3], u.x), u.y);
  }

  // Swing of the logarithm of the gas's density, width 1: the nebula's law (nebulaSwing in nebula.ts), octaves each
  // "kept" as strong, those past the first folded into sheets by the share "sheets". Past "thin" cells a tile, clouds
  // are smaller than the disc is thick: a column holds many, whose swings cancel, so each finer octave loses a further
  // root of a half
  float swing (vec2 q, float first, int octaves, float kept, float sheets, float thin, uint salt) {
    float sum = 0.0;
    float size = 1.0;
    float all = 0.0;
    float f = first;
    for (int k = 0; k < octaves; k++) {
      float v = waves(q * f, f, salt + uint(k));
      if (k > 0) v = mix(v, (exp(-2.0 * abs(v)) - 0.3363) * 3.632, sheets);
      sum += size * v;
      all += size * size;
      size *= f >= thin ? kept * 0.70711 : kept;
      f *= 2.0;
    }
    return sum / sqrt(all);
  }

  // Dust threads from a noise's folds: 0 between them, about 1 along one
  float threads (vec2 q, float first, uint salt) {
    float sum = 0.0;
    float size = 1.0;
    float f = first;
    for (int k = 0; k < 4; k++) {
      uint s = salt + 40u * uint(k);
      vec2 bend = vec2(swing(q, 2.0 * f, 4, 0.62, 0.0, 1e9, s), swing(q, 2.0 * f, 4, 0.62, 0.0, 1e9, s + 10u));
      float fold = abs(waves(q * f + 0.10 * bend, f, s + 20u));
      float wide = max(floor(0.5 * f), 2.0);
      float shown = smoothstep(-0.7, 1.1, waves(q * wide, wide, s + 30u));
      sum += size * shown * pow(max(1.0 - 0.6 * fold, 0.0), 7.0);
      size *= 0.78;
      f *= 2.0;
    }
    return sum;
  }

  // Ridged multifractal (Ebert and others, "Texturing and Modeling", 2003): each finer fold is let in where the one
  // before stood high, so a thread branches and open places stay open. The higher "steep", the thinner a thread
  float web (vec2 q, float first, float steep, uint salt) {
    float sum = 0.0;
    float held = 1.0;
    float size = 1.0;
    float f = first;
    for (int k = 0; k < 8; k++) {
      float fold = max(1.0 - steep * abs(waves(q * f, f, salt + uint(k))), 0.0);
      fold *= fold * held;
      sum += size * fold;
      held = min(2.0 * fold, 1.0);
      size *= u_tileGas.x;
      f *= 2.0;
    }
    return sum;
  }

  // Glowing knots round new stars (filled heart, broken shell; few wide and bright, many small): .x the knots, .y the
  // clusters that light them
  vec2 knots (vec2 q, float cells, uint salt) {
    vec2 at = q * cells;
    vec2 cell = floor(at);
    vec2 sum = vec2(0.0);
    for (int k = 0; k < 9; k++) {
      vec2 one = cell + vec2(float(k % 3) - 1.0, float(k / 3) - 1.0);
      uvec2 name = uvec2(mod(one, cells));
      vec3 a = draw3(uvec3(name, salt + uint(u_tile.y) * 97u));
      vec3 b = draw3(uvec3(name, salt + 7u + uint(u_tile.y) * 97u));
      vec3 c = draw3(uvec3(name, salt + 13u + uint(u_tile.y) * 97u));
      if (b.x > 0.36) continue;
      float radius = 0.05 + 0.40 * pow(a.z, 5.0);
      vec2 off = (at - one - 0.2 - 0.6 * a.xy) / radius;
      vec2 turn = vec2(cos(TAU * c.x), sin(TAU * c.x));
      off = vec2(dot(off, turn) * (1.0 + 0.4 * c.y), dot(off, vec2(-turn.y, turn.x)) / (1.0 + 0.2 * c.y));
      float away = length(off);
      float side = 0.5 + 0.5 * cos(atan(off.y, off.x) - TAU * b.y);
      float bright = min(0.35 * pow(1.0 - b.z, -0.8), 9.0) * (0.6 + 2.2 * a.z * a.z);
      sum.x += (exp(-1.6 * away * away) + 1.6 * exp(-9.0 * away * away) + 1.1 * c.z * side * exp(-9.0 * (away - 1.3) * (away - 1.3))) * bright;
      sum.y += exp(-3.0 * away * away) * step(0.35, b.z);
    }
    return sum;
  }

  // Grain of the stars too many to draw one by one: one in each cell of two texels, few bright, many faint
  float sand (vec2 texel, uint salt) {
    vec2 at = texel * 0.5;
    vec2 cell = floor(at);
    float sum = 0.0;
    for (int k = 0; k < 9; k++) {
      vec2 one = cell + vec2(float(k % 3) - 1.0, float(k / 3) - 1.0);
      vec3 a = draw3(uvec3(uvec2(mod(one, ${number(GALAXY_TILE / 2)})), salt + uint(u_tile.y) * 97u));
      vec2 off = 2.0 * (at - one - a.xy);
      sum += min(pow(1.0 - a.z, -0.75), 30.0) * exp(-1.8 * dot(off, off));
    }
    return sum;
  }

  void main () {
    vec2 q = gl_FragCoord.xy * u_tile.z;
    if (u_tile.x > 1.5) {
      // Tile 2, finer than the map, read at the pixel, each channel told against its own mean: r the dust's web, g
      // glowing hydrogen's knots, b the young stars' patches, a the grain of the stars too many to draw
      vec2 bent = vec2(swing(q, 4.0, 6, 0.62, 0.0, 1e9, 1511u), swing(q, 4.0, 6, 0.62, 0.0, 1e9, 1523u));
      vec2 rough = vec2(swing(q, 32.0, 5, 0.75, 0.0, 1e9, 1531u), swing(q, 32.0, 5, 0.75, 0.0, 1e9, 1543u));
      vec2 w = q + 0.020 * bent + 0.0024 * rough;
      float patchy = swing(q, 3.0, 4, 0.7, 0.0, 1e9, 1553u);
      // Each region its own mix: "own" of threads (thin or broad) against billows, "deep" of depth against haze
      float own = 0.5 + 0.5 * tanh(1.2 * swing(q + 0.01 * bent, 5.0, 4, 0.7, 0.0, 1e9, 1637u));
      float deep = 0.5 + 0.5 * tanh(1.2 * swing(q + 0.01 * bent, 8.0, 4, 0.7, 0.0, 1e9, 1657u));
      float steep = mix(0.65, 1.45, own);
      float thread = (0.9 * web(w, 6.0, steep, 1567u) + 0.8 * web(w.yx + 0.41, 13.0, steep, 1579u)) * (0.6 + 0.4 * steep);
      // A thread thins and breaks along its way
      thread *= 0.25 + 0.95 * smoothstep(-1.1, 1.0, swing(q + 0.004 * rough, 19.0, 4, 0.7, 0.0, 1e9, 1693u));
      float billow = swing(q + 0.012 * bent + 0.0012 * rough, 9.0, 7, 0.62, 0.25, 1e9, 1669u);
      float grit = swing(w, 40.0, 5, 0.8, 0.5, 1e9, 1597u);
      vec2 lit = knots(q + 0.0018 * rough, 32.0, 1601u) + 0.5 * knots(q + 0.0012 * rough + 0.37, 71.0, 1607u);
      light = vec4(
        min(exp(mix(0.7, 2.2, deep) * mix(0.55, 1.0, own) * thread + mix(0.75, 0.15, own) * billow + 0.2 * patchy + 0.15 * grit - mix(1.2, 3.0, deep)), 10.0),
        lit.x * exp(1.1 * grit - 0.6) * exp(1.3 * swing(q, 7.0, 4, 0.7, 0.0, 1e9, 1621u) - 0.8),
        exp(0.85 * swing(q + 0.008 * bent, 6.0, 8, 0.72, 0.0, 1e9, 1613u) - 0.36) + 5.0 * lit.y,
        sand(gl_FragCoord.xy, 1619u)
      );
      return;
    }
    // Tile 0 holds the widest clouds, tile 1 the nearer ones; "thin" cells of a tile are as wide as the disc is thick,
    // some 200 parsecs
    bool first = u_tile.x < 0.5;
    float thin = first ? 45.0 : 18.0;
    uint salt = first ? 0u : 500u;
    vec2 bend = vec2(swing(q, 5.0, 4, 0.6, 0.0, 1e9, salt + 11u), swing(q, 5.0, 4, 0.6, 0.0, 1e9, salt + 23u));
    vec2 fine = vec2(swing(q, 24.0, 3, 0.6, 0.0, 1e9, salt + 31u), swing(q, 24.0, 3, 0.6, 0.0, 1e9, salt + 43u));
    vec2 w = q + 0.012 * bend + 0.0022 * fine;
    // r the clouds' swing, g their threads, b the gas sheet's height there, a the widest swells
    light = vec4(
      swing(w, 4.0, 9, u_tileGas.x, u_tileGas.y, thin, salt + 53u),
      threads(q, first ? 4.0 : 5.0, salt + 1000u),
      swing(w.yx + 0.37, first ? 6.0 : 5.0, 5, 0.65, 0.0, 1e9, salt + 89u),
      swing(q, 2.0, 3, 0.55, 0.0, 1e9, salt + 103u)
    );
  }
`

export const galaxyMapFragmentShaderSource = `${HEAD}
${FRAME_GLSL}
${HASH_GLSL}
  uniform sampler2DArray u_galaxyTiles;
  // r dust depth seen from above, in the green; g young stars' light; b where new stars light their gas; a height of
  // the gas and young stars' sheet there, kiloparsecs
  out vec4 over;

  // A pattern the disc carries: born unsheared, sheared by the disc's turn as it ages, then gone; two generations half
  // a life apart stand at once, so it never winds up. "size": kiloparsecs a tile; "youngest": the age it shows at
  vec4 carried (vec2 p, float r, float layer, float size, float life, float youngest, uint salt) {
    vec4 sum = vec4(0.0);
    float all = 0.0;
    float at = u_galaxyWave_clock / life + float(salt) * 0.37;
    for (int k = 0; k < 2; k++) {
      float lived = at + 0.5 * float(k);
      float born = floor(lived);
      float age = lived - born;
      float weight = 1.0 - abs(2.0 * age - 1.0);
      vec3 off = draw3(uvec3(uint(int(born) + 100000), uint(k), salt + uint(u_galaxyZoom_seed) * 31u));
      vec2 stood = turned(p, -drifting(r) * (youngest + age * life) + TAU * off.z);
      sum += weight * texture(u_galaxyTiles, vec3(stood / size + off.xy, layer));
      all += weight * weight;
    }
    return sum / sqrt(all);
  }

  void main () {
    float r = RINGS * sinh(gl_FragCoord.y / ${number(GALAXY_MAP_HEIGHT)} * RING_SPAN);
    float round = gl_FragCoord.x / ${number(GALAXY_MAP_WIDTH)} * TAU;
    vec2 p = r * vec2(cos(round), sin(round));

    float ragged = u_galaxyShape_ragged;
    // Wide swells that bend and thin the arms: the wave's own unevenness, standing in its frame
    vec4 swell = texture(u_galaxyTiles, vec3(p / 21.0 + 0.31, 0.0));
    vec4 swellFine = texture(u_galaxyTiles, vec3(p.yx / 8.3 + 0.73, 0.0));
    float barEnd = 4.3 * max(u_galaxyShape_barLength, 0.05);

    vec4 wide = carried(p, r, 0.0, 9.0, 100.0, 16.0, 1u);
    vec4 near = carried(p, r, 1.0, 3.6, 40.0, 6.0, 2u);

    // past: how far past the wave's crest, as a share of the way to the next arm. The gas meets the crest, is pressed
    // into a lane and makes the stars that light the arm past it
    float arms = max(u_galaxyWave_arms, 1.0);
    float phase = arms * (round + log(max(r, 0.2) / barEnd) * u_galaxyWave_wind);
    phase += ragged * (0.65 * swell.a + 0.55 * swellFine.a + 0.20 * wide.r);
    float turns = phase / TAU;
    float past = fract(turns);
    float which = mod(floor(turns), arms);
    // Every second arm is weaker, as the Milky Way's are; the change between unlike arms is spread across the gap
    float major = arms > 2.5 ? mix(1.0, 0.55, mod(which, 2.0)) : 1.0;
    float next = arms > 2.5 ? mix(1.0, 0.55, mod(which + 1.0, 2.0)) : 1.0;
    float strong = mix(major, next, smoothstep(0.62, 0.94, past));
    // and each fades and gathers along its way
    strong *= clamp(1.0 + ragged * (0.6 * swellFine.r + 0.4 * swell.r), 0.08, 2.2);
    // Stars are born from the bar's end out; the gas is pressed there too, and with no bar to sweep it, on into the middle
    float reaches = smoothstep(0.55 * barEnd, 1.05 * barEnd, r);
    strong *= u_galaxyWave_strength;
    float pressed = strong * mix(smoothstep(0.2, 1.2, r), reaches, min(u_galaxyShape_bar, 1.0));
    strong *= reaches;

    float before = 1.0 - past;
    float lane = exp(-past / 0.10) + exp(-before / 0.06);
    float lit = (1.0 - exp(-past / 0.09)) * exp(-past / 0.22) * 2.4 + 0.3 * exp(-before / 0.06);
    float ridge = exp(-abs(past - 0.05) / 0.04);

    // Gas: thinner inside the bar, ringed round its ends; reaches 1.4 times as far as the young stars (Xilouris and
    // others 1999), so edge on it stands before them
    float sweep = smoothstep(0.45 * barEnd, 1.05 * barEnd, r);
    float disc = 0.80 * exp(-r / 6.2) * mix(mix(0.55, 0.42, min(u_galaxyShape_bar, 1.0)), 1.0, sweep) / (1.0 + exp((r - 17.0) / 1.6));
    // Lognormal turbulence (gasWidth), threads over the clouds; round the middle the disc's turn has long smeared both
    // out
    float calm = smoothstep(0.7, 2.4, r);
    float cloud = (0.75 * wide.r + 0.55 * near.r) * mix(0.35, 1.0, calm);
    float spread = 0.42 * u_galaxyGas_width;
    float clouds = exp(spread * cloud - 0.5 * spread * spread);
    float threads = mix(0.45, wide.g + 0.9 * near.g, calm);
    // Dust depth from above: some 3.5 toward the middle, 1 at the Sun (Popescu and others 2011)
    float gas = 5.4 * disc * (0.42 + 1.8 * pressed * lane) * (0.22 * clouds + 2.6 * u_galaxyGas_width * threads * threads * mix(1.0, clouds, 0.5));

    // The bar's two dust lanes along its leading sides, ending in a ring round the middle
    float barLane = 0.0;
    if (u_galaxyShape_bar > 0.0) {
      float way = sign(p.x) * p.y;
      float bent = 0.14 * barEnd * (1.0 - 0.55 * abs(p.x) / barEnd) + 0.10 * near.a;
      float off = (way - bent) / (0.10 + 0.03 * abs(p.x));
      barLane = exp(-off * off) * smoothstep(1.05 * barEnd, 0.75 * barEnd, abs(p.x)) * smoothstep(0.15, 0.8, abs(p.x));
      float ringed = (r - 0.30 - 0.05 * near.a) / 0.10;
      barLane += 0.6 * exp(-ringed * ringed);
      barLane *= min(u_galaxyShape_bar, 2.0) * (0.25 * clouds + 1.5 * threads) * 2.0;
    }

    // Young stars: behind the crest with the gas, a few between the arms where its clouds gather
    float made = making(r) * mix(0.03, 1.0, sweep);
    float gathered = exp(0.62 * wide.r + 0.20 * near.r - 0.22);
    float young = made * (0.10 + 0.14 * clamp(wide.r + 0.2, 0.0, 3.0) + 1.75 * strong * lit) * gathered;
    // Lit gas comes in heaps with gaps, half at the crest, half all along the arm
    float heaps = 2.4 * smoothstep(0.1, 1.5, 0.7 * near.r + 0.8 * near.a);
    float birth = strong * (0.5 * ridge + 0.45 * lit) * gathered * heaps;
    // The sheet's own ripples, and past 6 kiloparsecs the Milky Way's warp: up on one side, down on the other
    float bends = ragged * min(u_galaxyWave_strength, 1.0) * 0.010 * pow(max(r - 6.0, 0.0), 1.3) * sin(round - 0.6);
    over = vec4(gas + barLane, young, birth, 0.062 * (0.95 * wide.b + 0.35 * near.b) + bends);
  }
`

// Dust depth, in the green, from the galaxy's middle to a place. A ray from the middle climbs evenly, so its azimuth
// and slope name it, and the depth to a ring is the sum of the rings' before it. A texel sums sixteen slopes at once,
// for disc thickness 1 (one "thick" times as high has a ray's depth at slope / thick). The sum starts at SOURCE, the
// middle's own stars (45 parsecs): no dust before them
export const galaxyShadeFragmentShaderSource = `${HEAD}
${FRAME_GLSL}
${SHADE_GLSL}
  uniform sampler2DArray u_galaxyMap;
  layout(location = 0) out vec4 shade0;
  layout(location = 1) out vec4 shade1;
  layout(location = 2) out vec4 shade2;
  layout(location = 3) out vec4 shade3;

  const int ROWS = ${GALAXY_SHADE_HEIGHT};
  const float SOURCE = 0.045;

  // Density of a sech^2 layer of height "h" at four heights. A ring's midpoint stands for it: a ray climbs a twentieth
  // of its height across one
  vec4 layers (vec4 z, float h) {
    vec4 up = exp(clamp(abs(z) / h, 0.0, 20.0));
    vec4 both = up + 1.0 / up;
    return 2.0 / (h * both * both);
  }

  vec4 slopes (float first) {
    return SLOPE_NEAR * sinh((2.0 * (vec4(0.0, 1.0, 2.0, 3.0) + first) / SLOPE_LAST - 1.0) * SLOPE_SPAN);
  }

  void main () {
    float round = gl_FragCoord.x / ${number(GALAXY_SHADE_WIDTH)};
    float last = SHADE_NEAR * sinh(gl_FragCoord.y / float(ROWS) * SHADE_SPAN);
    vec4 way[4];
    vec4 sum[4];
    for (int k = 0; k < 4; k++) {
      way[k] = slopes(float(4 * k));
      sum[k] = vec4(0.0);
    }
    float r0 = SOURCE;
    for (int ring = 0; ring < ROWS; ring++) {
      if (r0 >= last) break;
      float r1 = min(SHADE_NEAR * sinh(float(ring + 1) / float(ROWS) * SHADE_SPAN), last);
      if (r1 <= r0) continue;
      float deep = r1 - r0;
      vec4 over = 0.5 * (textureLod(u_galaxyMap, vec3(round, asinh((r0 + 0.25 * deep) / RINGS) / RING_SPAN, 0.0), 3.0)
        + textureLod(u_galaxyMap, vec3(round, asinh((r0 + 0.75 * deep) / RINGS) / RING_SPAN, 0.0), 3.0));
      for (int k = 0; k < 4; k++) {
        vec4 z = way[k] * (r0 + 0.5 * deep);
        sum[k] += over.r * deep * ((1.0 - THROWN) * layers(z - over.a, DUST_SHEET) + THROWN * layers(z, THROWN_HEIGHT));
      }
      r0 = r1;
    }
    shade0 = sum[0];
    shade1 = sum[1];
    shade2 = sum[2];
    shade3 = sum[3];
  }
`

// Mean density of a sech^2 layer of height "h" between heights "from" and "to"
const LAYER_GLSL = `  float layer (float from, float to, float h) {
    float across = to - from;
    if (abs(across) < 0.02 * h) {
      float c = cosh(clamp(0.5 * (from + to) / h, -20.0, 20.0));
      return 0.5 / (h * c * c);
    }
    return 0.5 * (tanh(clamp(to / h, -20.0, 20.0)) - tanh(clamp(from / h, -20.0, 20.0))) / across;
  }
`

export const galaxyMarchFragmentShaderSource = `${HEAD}${PARTED_GLSL}
${FRAME_GLSL}
${SHADE_GLSL}
  uniform sampler2DArray u_galaxyMap;
  uniform sampler2DArray u_galaxyTiles;
  uniform sampler2DArray u_galaxyShade;
${HASH_GLSL}
  // rgb: light reaching the camera; a: the share of the light behind the galaxy its dust lets by, in the green
  out vec4 light;

  const int STEPS_MOST = 192;
  // The height the steps are closest under, and the one the gas and the young stars lie within: a hundredth of the thrown
  // dust's light past it, so no line shows where it ends
  const float FOLD = 0.10;
  const float SLAB = 1.60;
  // Steps each side of the slab; more where the ray runs along it
  const float OUTSIDE_LEAST = 4.0;
  const float OUTSIDE_MORE = 8.0;
  // A step's longest way along the disc (ALONG); it may be LEAST plus GROWS times its distance from the camera
  const float ALONG = 0.65;
  const float GROWS = 0.16;
  const float LEAST = 0.02;
  // Hydrogen's light against its new stars'; the swing of the stars' grain
  const float GLOWS = 2.0;
  const float GRAIN = 0.5;
  // The halo's grain against its light; the pixel width, kiloparsecs, past which its stars run together
  const float HALO_GRAIN = 0.8;
  const float STAR_APART = 0.009;
  // The depth across the disc past which more dust stands behind the same clouds
  const float CLOUDS = 2.3;
  // Dust depth, or young stars' light, under which a step's gas is not read finer
  const float SEEN = 0.004;
  // The power the side-view threads' density is raised to
  const float STANDS = 0.8;

${LAYER_GLSL}
  vec4 erfs (vec4 x) {
    vec4 xx = x * x;
    vec4 a = 0.147 * xx;
    return sign(x) * sqrt(1.0 - exp(-xx * (1.2732395 + a) / (1.0 + a)));
  }

  // The gas averaged over "wide" kiloparsecs, a third at least: the dust thrown off it stands high
  float overWide (vec2 p, float wide) {
    float r = length(p);
    float texels = ${number(GALAXY_MAP_WIDTH)} / TAU * max(wide, 0.33) / (r + 0.33);
    return textureLod(u_galaxyMap, vec3(atan(p.y, p.x) / TAU, asinh(r / RINGS) / RING_SPAN, 0.0), log2(max(texels, 1.0))).r;
  }

  vec4 overAt (vec2 p, vec2 way, float wide, float deep) {
    float r2 = dot(p, p) + 1e-6;
    float r = sqrt(r2);
    // The pixel's footprint on the plane over the step, in map coordinates: anisotropic filtering reads along it, at a
    // coarser level where it is longer than its reads reach
    vec2 along = way * max(deep, wide);
    vec2 aside = vec2(-way.y, way.x) * wide;
    float rings = 1.0 / (sqrt(r2 + RINGS * RINGS) * RING_SPAN * r);
    float rounds = 1.0 / (TAU * r2);
    vec2 a = vec2((p.x * along.y - p.y * along.x) * rounds, dot(p, along) * rings);
    vec2 b = vec2((p.x * aside.y - p.y * aside.x) * rounds, dot(p, aside) * rings);
    a.x = clamp(a.x, -0.2, 0.2);
    b.x = clamp(b.x, -0.2, 0.2);
    vec2 at = vec2(atan(p.y, p.x) / TAU, asinh(r / RINGS) / RING_SPAN);
    return textureGrad(u_galaxyMap, vec3(at, 0.0), a, b);
  }

  // The third tile's size, kiloparsecs, on the plane and on an upright sheet; its gas's life and first-seen age,
  // millions of years
  const float FINE = 6.0;
  const vec2 STANDING = vec2(3.6, 4.2);
  const float FINE_LIFE = 26.0;
  const float FINE_YOUNG = 6.0;
  // A knot glows as long as its hottest stars. Lanes: their spacing in e-folds of the radius, how far the gas's swells
  // bend them, how much of the web they gather
  const float KNOT_LIFE = 14.0;
  const float LANES = 0.24;
  const float BENT = 0.85;
  const float BENDS = 2.0;
  const float LANED = 0.85;

  // Gas finer than the map, over a place of the disc: dust, hydrogen's knots, young stars' patches, each against its
  // mean. "a", "b": the pixel's footprint on the disc.
  // - Lanes run with the wave: long ridges along the arms' own spirals, closer toward the middle, where they wind in.
  // - Feathers leave them across the arm, every kiloparsec or so, wider apart farther out.
  // - The web lies on both, carried as the map's gas is (carried): sheared, two generations at once. All but even
  //   between the arms, where the wave has gathered no gas; within a kiloparsec or two of the middle two or three soft
  //   bands wind in and nothing finer.
  // - Knots stand where the wave has just lit them, too briefly for the disc to shear them.
  // - "low": how far a ray takes in a stretch of the plane and not a point: a lane and a feather are no narrower than
  //   that.
  // - "combed": how far it presses the plane's finest into straight fibres: web and knots go to their mean, the upright
  //   sheets' clouds (as tall as wide) stand in for them; lanes and feathers stay.
  vec3 fineOver (vec2 p, vec2 a, vec2 b, vec4 over, vec4 even, float low, float combed) {
    float r2 = max(dot(p, p), 1e-4);
    float r = sqrt(r2);
    // Phase across the lanes, a whole number to a turn; the gas's swells, as wide against the radius everywhere, bend
    // and break them, so they join and part. A lane is a ridge, faded into its mean under a wider pixel
    float wind = max(u_galaxyWave_wind, 0.2);
    float count = max(floor(TAU / (LANES * wind) + 0.5), 1.0);
    vec2 round_ = vec2(atan(p.y, p.x), log(r));
    // A low ray evens the swells over all it runs along, or they tear the lanes into hairs
    float evened = mix(sqrt(length(a) * length(b)), length(a), low) / r;
    vec4 bends = textureLod(u_galaxyTiles, vec3(round_ * (BENDS / TAU) + 0.23, 1.0), log2(max(evened * (BENDS / TAU * ${number(GALAXY_TILE)}), 1.0)));
    float winds = round_.x + wind * round_.y;
    float inner = smoothstep(0.4, 3.5, r);
    float phase = winds * count / TAU + BENT * mix(0.35, 1.0, inner) * (0.6 * bends.a + 0.4 * bends.b + 0.18 * bends.r);
    vec2 climb = vec2(-p.y, p.x) / r2 + wind * p / r2;
    float blurs = (abs(dot(climb, a)) + abs(dot(climb, b))) * count / TAU;
    float ridge = 1.0 - abs(2.0 * fract(phase) - 1.0);
    // Each stretch of a lane is as wide as its own swell says
    float narrow = mix(2.0, 11.0, smoothstep(-1.2, 1.2, bends.b));
    // and, where a low ray takes in a stretch of the plane, no narrower than that, its dust kept
    float broad = min(narrow, 0.5 / max(blurs * low, 1e-3));
    ridge = pow(ridge, broad) * (0.55 + 0.09 * narrow) * (broad + 1.0) / (narrow + 1.0);
    float shown = smoothstep(-0.9, 0.9, bends.r - 0.6 * bends.a) * smoothstep(0.7, 0.1, blurs) * smoothstep(0.15, 0.9, r);
    // Toward the middle the gas gathers into a lane or two to an arm
    shown *= mix(0.25 + 1.1 * pow(0.5 + 0.5 * cos(max(u_galaxyWave_arms, 1.0) * winds + 2.0 * bends.a), 2.0), 1.0, inner);
    // How much gas the wave has gathered here, against the disc's own
    float held = over.r * exp(r / 6.2);
    float dense = smoothstep(0.8, 3.4, held);
    float lanes = LANED * shown * min(u_galaxyWave_strength, 1.0) * mix(0.4, 1.0, dense);
    // Feathers: ridges along spirals far more open than the arms'
    const float FEATHERS = 26.0;
    const float OPEN = 0.9;
    vec4 stirs = textureLod(u_galaxyTiles, vec3(round_ * (5.0 / TAU) + 0.61, 1.0), log2(max(evened * (5.0 / TAU * ${number(GALAXY_TILE)}), 1.0)));
    float crossways = (round_.x + OPEN * round_.y) * FEATHERS / TAU + 0.55 * bends.a + 0.35 * stirs.a + 0.12 * stirs.r;
    vec2 climbs = (vec2(-p.y, p.x) + OPEN * p) / r2;
    float takes = (abs(dot(climbs, a)) + abs(dot(climbs, b))) * FEATHERS / TAU;
    float wide = min(6.0, 0.5 / max(takes * low, 1e-3));
    float feather = pow(1.0 - abs(2.0 * fract(crossways) - 1.0), wide) * (wide + 1.0) / 7.0;
    float feathers = 0.75 * smoothstep(0.0, 1.1, stirs.b) * smoothstep(0.6, 2.2, held) * min(u_galaxyWave_strength, 1.0)
      * smoothstep(0.7, 0.1, takes);

    float slows = SPEED / pow(r2 + CORE * CORE, 1.5);
    float at = u_galaxyWave_clock / FINE_LIFE + 0.19;
    vec2 spurs = vec2(0.0);
    for (int k = 0; k < 2; k++) {
      float lived = at + 0.5 * float(k);
      float born = floor(lived);
      float age = lived - born;
      vec3 off = draw3(uvec3(uint(int(born) + 100000), uint(k), 3u + uint(u_galaxyZoom_seed) * 31u));
      float old = FINE_YOUNG + age * FINE_LIFE;
      float angle = -drifting(r) * old + TAU * off.z;
      vec2 aside = vec2(-p.y, p.x) * old * slows;
      vec2 da = turned(a + aside * dot(p, a), angle) / FINE;
      vec2 db = turned(b + aside * dot(p, b), angle) / FINE;
      spurs += (1.0 - abs(2.0 * age - 1.0)) * textureGrad(u_galaxyTiles, vec3(turned(p, angle) / FINE + off.xy, 2.0), da, db).rb;
    }
    float lit = 0.0;
    float when = u_galaxyWave_clock / KNOT_LIFE + 0.31;
    for (int k = 0; k < 2 && over.b > 0.01; k++) {
      float lived = when + 0.5 * float(k);
      float born = floor(lived);
      vec2 off = draw3(uvec3(uint(int(born) + 100000), uint(k), 5u + uint(u_galaxyZoom_seed) * 31u)).xy;
      lit += (1.0 - abs(2.0 * (lived - born) - 1.0)) * textureGrad(u_galaxyTiles, vec3(p / FINE + off, 2.0), a / FINE, b / FINE).g;
    }
    spurs /= even.rb;
    float web = mix(1.0, spurs.x, mix(0.3, 1.0, dense) * (1.0 - 0.85 * combed));
    float dust = web * (1.0 - lanes) + lanes * 6.0 * ridge * (0.45 + 0.55 * web);
    dust = dust * (1.0 - feathers) + feathers * 7.0 * feather * (0.4 + 0.6 * web);
    // With no wave to wind them they are their mean
    float wound = 0.35 + 1.75 * pow(0.5 + 0.5 * cos(clamp(u_galaxyWave_arms, 2.0, 3.0) * winds + 1.6 * bends.a + 0.7 * bends.r), 2.5);
    float bands = mix(0.6, mix(0.94, wound, min(u_galaxyWave_strength, 1.0) * (1.0 - combed)), smoothstep(0.35, 1.1, r));
    return vec3(mix(bands, dust, smoothstep(0.9, 2.0, r)), mix(lit / even.g, 1.0, 0.6 * combed), mix(1.0, spurs.y, mix(0.35, 1.0, dense) * (1.0 - 0.4 * combed)));
  }

  // The same gas seen from the side, on upright sheets three kiloparsecs apart, read where the ray goes through each
  // and blended from one to the next: a thread keeps its edge, not lost among a dozen behind it. "eye", "way": the axis
  // across the sheets first
  vec3 standing (vec3 eye, vec3 way, float at, float pixel, uint salt) {
    const float APART = 3.0;
    float s = at / APART;
    float i = floor(s);
    float next = smoothstep(0.3, 0.7, s - i);
    vec3 sum = vec3(0.0);
    for (int k = 0; k < 2; k++) {
      float share = k == 0 ? 1.0 - next : next;
      if (share <= 0.0) continue;
      float t = ((i + float(k)) * APART - eye.x) / way.x;
      vec2 met = eye.yz + t * way.yz;
      vec2 off = draw3(uvec3(uint(int(i) + k + 1000), salt, 17u)).xy;
      sum += share * textureLod(u_galaxyTiles, vec3(met / STANDING + off, 2.0), log2(max(pixel * abs(t) * ${number(GALAXY_TILE)} / STANDING.x, 1.0)) + 1.0 * smoothstep(0.12, 0.7, abs(met.y))).rgb;
    }
    return sum;
  }

  // The gas seen from the side at "at": of the two ways the sheets stand, the one that faces the ray the more
  vec3 raised (vec3 eye, vec3 way, vec3 at, float pixel) {
    float faces = smoothstep(0.3, 0.7, way.y * way.y / max(dot(way.xy, way.xy), 1e-6));
    vec3 sum = vec3(0.0);
    if (faces > 0.0) sum += faces * standing(eye.yxz, way.yxz, at.y, pixel, 5u);
    if (faces < 1.0) sum += (1.0 - faces) * standing(eye, way, at.x, pixel, 6u);
    return sum;
  }

  // Grain of the stars too many to draw, at a place of the plane it is seen on. At any distance the brightest stand out
  // by themselves, so the tile is read where a texel spans a pixel across "b" (two scales at once) and evened along "a"
  vec3 grain (vec2 p, vec2 a, vec2 b) {
    float scale = log2(max(length(b), 1e-5) * ${number(GALAXY_TILE)});
    float under = floor(scale);
    float to = exp2(-under);
    float near = textureGrad(u_galaxyTiles, vec3(p * to, 2.0), a * to, b * to).a;
    float far = textureGrad(u_galaxyTiles, vec3(p * 0.5 * to + 0.31, 2.0), a * 0.5 * to, b * 0.5 * to).a;
    // The two scales' difference tints some stars red, some blue
    return max(mix(near, far, scale - under) + (near - far) * vec3(0.13, 0.0, -0.13), 0.0);
  }

  // Dust depth from the middle to "at", in the green, off the shade
  float shaded (vec3 at) {
    float r = max(length(at.xy), 1e-4);
    float slope = at.z / (r * u_galaxyBody_thick);
    float k = clamp(asinh(slope / SLOPE_NEAR) / SLOPE_SPAN * 0.5 + 0.5, 0.0, 1.0) * SLOPE_LAST;
    float under = min(floor(k), SLOPE_LAST - 1.0);
    vec3 where = vec3(atan(at.y, at.x) / TAU, asinh(r / SHADE_NEAR) / SHADE_SPAN, floor(under * 0.25));
    vec4 low = textureLod(u_galaxyShade, where, 0.0);
    float in4 = under - 4.0 * where.z;
    vec4 high = in4 > 2.5 ? textureLod(u_galaxyShade, where + vec3(0.0, 0.0, 1.0), 0.0).rrrr : low.gbaa;
    vec4 pick = 1.0 - min(abs(in4 - vec4(0.0, 1.0, 2.0, 3.0)), 1.0);
    float climbs = slope * u_galaxyBody_thick;
    // Off the plane depth goes as 1 / slope: its logarithm is linear between two slopes
    vec2 met = log(max(vec2(dot(low, pick), dot(high, pick)), 1e-6));
    return exp(mix(met.x, met.y, k - under)) * sqrt(1.0 + climbs * climbs) / u_galaxyBody_thick * u_galaxyLight_dust;
  }

  // A place on the way between two, "part" of it done, the places close together about the galaxy's axis
  float spaced (float start, float end, float middle, float part) {
    const float WIDE = 2.5;
    return middle + WIDE * sinh(mix(asinh((start - middle) / WIDE), asinh((end - middle) / WIDE), part));
  }

  void main () {
    vec2 px = u_galaxyZoom_centre + (gl_FragCoord.xy - u_galaxyZoom_centre) / u_galaxyZoom_zoom;
    vec3 way = u_galaxyRight_to * ((px.x - u_galaxyRight_middleX) / u_galaxyEye_focal)
      + u_galaxyDown_to * ((px.y - u_galaxyDown_middleY) / u_galaxyEye_focal) + u_galaxyAhead_to;
    float size = 1.0 / length(way);
    way *= size;
    // A pixel's width per unit of distance
    float pixel = size / (u_galaxyEye_focal * u_galaxyZoom_zoom);
    // A ray along the plane climbs at least a part of a pixel: more would show as a seam under a long lens
    float climbs = min(0.0006, 0.25 * pixel);
    if (abs(way.z) < climbs) way.z = way.z < 0.0 ? -climbs : climbs;
    vec3 eye = u_galaxyEye_at;
    float past = u_galaxyPart_side > 1.5 ? pastCentre(eye, way, vec4(u_galaxyCentre_at, u_galaxyCentre_bends)) : dot(u_galaxyCentre_at - eye, way);
    if (abs(way.z) < climbs) way.z = way.z < 0.0 ? -climbs : climbs;

    // Clip to the galaxy's bounding drum
    const float TOP = 7.0;
    float wayAcross = max(dot(way.xy, way.xy), 1e-9);
    float b = dot(eye.xy, way.xy);
    float c = dot(eye.xy, eye.xy) - EDGE * EDGE;
    float root = b * b - wayAcross * c;
    light = vec4(0.0, 0.0, 0.0, 1.0);
    if (root <= 0.0) return;
    root = sqrt(root);
    float faceIn = (-sign(way.z) * TOP - eye.z) / way.z;
    float faceOut = (sign(way.z) * TOP - eye.z) / way.z;
    float from = max(max((-b - root) / wayAcross, faceIn), 0.0);
    float to = min((-b + root) / wayAcross, faceOut);
    if (u_galaxyPart_side > 1.5) from = max(from, past);
    else if (u_galaxyPart_side > 0.5) to = min(to, past);
    if (to <= from) return;

    // Old stars of the middle as a multi-Gaussian expansion (Emsellem, Monnet and Bacon 1994), each one's light over
    // any stretch of the ray exact. A: the middle itself, the bulge in two, the bar. B: the bar's long thin part, the
    // halo in three, each twice as wide as the last
    float stretch = u_galaxyShape_barLength;
    vec4 longA = 1.0 / vec4(0.045, 0.24, 0.62, 1.45 * stretch);
    vec4 wideA = 1.0 / vec4(0.045, 0.22, 0.50, 0.56);
    vec4 highA = 1.0 / vec4(0.040, 0.19, 0.42, 0.40);
    vec4 longB = 1.0 / vec4(2.35 * stretch, 1.15, 2.4, 5.0);
    vec4 wideB = 1.0 / vec4(0.58, 1.10, 2.4, 5.0);
    vec4 highB = 1.0 / vec4(0.20, 0.80, 1.7, 3.6);
    vec4 massA = vec4(24.0 * u_galaxyLight_core, 34.0 * u_galaxyShape_bulge, 7.2 * u_galaxyShape_bulge, 1.7 * u_galaxyShape_bar);
    vec4 massB = vec4(0.95 * u_galaxyShape_bar, vec3(0.16, 0.013, 0.0011) * u_galaxyShape_bulge);
    vec4 qa = way.x * way.x * longA * longA + way.y * way.y * wideA * wideA + way.z * way.z * highA * highA;
    vec4 qb = eye.x * way.x * longA * longA + eye.y * way.y * wideA * wideA + eye.z * way.z * highA * highA;
    vec4 qc = eye.x * eye.x * longA * longA + eye.y * eye.y * wideA * wideA + eye.z * eye.z * highA * highA;
    vec4 middleA = qb / qa;
    vec4 rateA = sqrt(0.5 * qa);
    vec4 gainA = massA * exp(-0.5 * max(qc - qb * middleA, 0.0)) * 0.8862269 / rateA;
    qa = way.x * way.x * longB * longB + way.y * way.y * wideB * wideB + way.z * way.z * highB * highB;
    qb = eye.x * way.x * longB * longB + eye.y * way.y * wideB * wideB + eye.z * way.z * highB * highB;
    qc = eye.x * eye.x * longB * longB + eye.y * eye.y * wideB * wideB + eye.z * eye.z * highB * highB;
    vec4 middleB = qb / qa;
    vec4 rateB = sqrt(0.5 * qa);
    vec4 gainB = massB * exp(-0.5 * max(qc - qb * middleB, 0.0)) * 0.8862269 / rateB;

    // Gas and young stars lie within a slab. A step there is a share of the height it starts from, so steps crowd where
    // the ray crosses the plane; no longer along the disc than ALONG, and near the camera a share of the way from it.
    // Outside stand the old stars alone: a few steps hold their light
    float slab = SLAB * u_galaxyBody_thick;
    float slabIn = clamp((-sign(way.z) * slab - eye.z) / way.z, from, to);
    float slabOut = clamp((sign(way.z) * slab - eye.z) / way.z, from, to);
    float fold = FOLD * u_galaxyBody_thick;
    float rise = 2.0 * asinh(SLAB / FOLD) / (u_galaxyAhead_steps * abs(way.z));
    float outside = OUTSIDE_LEAST + floor(OUTSIDE_MORE * (1.0 - smoothstep(0.12, 0.36, abs(way.z))));
    if (slabOut <= slabIn) outside *= 2.0;
    float nearest = clamp(-b / wayAcross, from, to);
    // apart: how far the ray runs along the layer, none of it to 72 degrees off the pole. combed: how much of the
    // finest gas it sees on the upright sheets, over the plane's own arms and lanes. upright: within some two degrees
    // of edge on, how much of those too, where no arm can be told from another. A galaxy seen from afar goes over at
    // once: ray by ray its far half would before its near one
    float away = length(eye);
    float slant = mix(abs(way.z), abs(eye.z) / max(away, 1e-4), smoothstep(20.0, 50.0, away));
    float apart = smoothstep(0.30, 0.15, abs(way.z));
    // From within the disc the plane under the camera is no gas to look at: the sheets alone are, to some twenty degrees over it
    float high = 1.6 * DUST_SHEET * u_galaxyBody_thick;
    float inside = smoothstep(20.0, 14.0, away) * smoothstep(4.0, 0.5, abs(eye.z) / high);
    float upright = max(1.0 - smoothstep(0.022, 0.060, slant), inside * smoothstep(0.35, 0.07, abs(way.z)));
    float combed = max(smoothstep(0.20, 0.08, slant), upright);
    float before = 0.0;
    float after = 0.0;
    vec2 wayFlat = way.xy / sqrt(wayAcross);

    // Gas, map and finer, is read once a ray, where it goes through the plane. A low ray runs long in the layer: then
    // the map is read at each step and the finer gas evened along the ray over the layer's height, so arms and lanes
    // are the plane's own at every angle, pressed together
    vec4 even = max(texelFetch(u_galaxyTiles, ivec3(0, 0, 2), ${Math.log2(GALAXY_TILE)}), 1e-4);
    float ahead = -eye.z / way.z;
    float meets = clamp(ahead, from, to);
    vec3 fine = vec3(1.0);
    vec2 crossing = eye.xy + meets * way.xy;
    vec4 over = vec4(0.0);
    // From inside the layer every ray meets the plane at the camera, at one thread and one place of the map: the finer
    // gas is then its mean, and the map is read along the ray at any angle
    float seen = smoothstep(0.0, high, ahead);
    float stepped = max(apart, 1.0 - seen);
    if (upright < 1.0 && dot(crossing, crossing) < 400.0) {
      // Close by, the layer is many pixels high: the gas is evened over only some of them until the slant combs it
      float along = (pixel * meets + apart * mix(min(high, 8.0 * pixel * meets), high, combed)) / abs(way.z);
      over = overAt(crossing, wayFlat, pixel * meets, along);
      fine = mix(vec3(1.0), fineOver(crossing, wayFlat * along, vec2(-wayFlat.y, wayFlat.x) * pixel * meets, over, even, apart, combed), seen);
    }

    vec3 DIMS = dimming();
    // blues: young stars' light reaching the camera; olds: the halo's and bulge's outskirts'
    float blues = 0.0;
    float olds = 0.0;
    vec3 through = vec3(1.0);
    vec3 sum = vec3(0.0);
    float t0 = from;
    float z0 = eye.z + from * way.z;
    vec4 doneA = erfs(rateA * (t0 + middleA));
    vec4 doneB = erfs(rateB * (t0 + middleB));
    for (int k = 0; k < STEPS_MOST; k++) {
      if (t0 >= to || through.r < 0.0015) break;
      bool within = t0 >= slabIn && t0 < slabOut;
      float t1;
      if (within) {
        float r0 = length(eye.xy + t0 * way.xy);
        float flat_ = (ALONG + 0.25 * max(r0 - 11.0, 0.0)) / sqrt(wayAcross);
        t1 = min(t0 + min(min(rise * sqrt(z0 * z0 + fold * fold), flat_), LEAST + GROWS * t0), slabOut);
      } else if (t0 < slabIn) {
        before += 1.0;
        t1 = before >= outside ? slabIn : spaced(from, slabIn, nearest, before / outside);
      } else {
        after += 1.0;
        t1 = after >= outside ? to : spaced(slabOut, to, nearest, after / outside);
      }
      if (t1 <= t0) continue;
      float z1 = eye.z + t1 * way.z;
      float deep = t1 - t0;
      vec4 nextA = erfs(rateA * (t1 + middleA));
      vec4 nextB = erfs(rateB * (t1 + middleB));
      vec4 givesA = gainA * (nextA - doneA);
      vec4 givesB = gainB * (nextB - doneB);
      doneA = nextA;
      doneB = nextB;
      vec3 gives = u_galaxyOld_colour * (dot(givesA, vec4(1.0)) + dot(givesB, vec4(1.0)));
      olds += through.g * dot(givesB.yzw, vec3(1.0));

      vec3 at = eye + 0.5 * (t0 + t1) * way;
      float r = length(at.xy);
      float cut = 1.0 / (1.0 + exp((r - 17.0) / 1.6));
      float thick = u_galaxyBody_thick;
      // The old disc, bluer outward
      float thickDisc = exp(-r / 3.3) * cut * THICK * layer(z0, z1, THICK_HEIGHT * thick) * deep;
      // Low over the plane the thick disc's stars stand in the halo's place
      olds += through.g * apart * thickDisc * 1.35;
      float oldDisc = thickDisc + exp(-r / 3.3) * cut * ((1.0 - THIN) * layer(z0, z1, OLD_HEIGHT * thick) + THIN * layer(z0, z1, THIN_HEIGHT * thick)) * deep;
      vec3 oldLight = mix(u_galaxyOld_colour, vec3(0.84, 0.89, 1.06), smoothstep(2.0, 9.0, r));
      gives += oldLight * oldDisc * 1.35;
      vec3 dims = vec3(0.0);
      if (within && r < 20.0) {
        if (stepped > 0.0) over = overAt(mix(crossing, at.xy, stepped), wayFlat, pixel * 0.5 * (t0 + t1), pixel * t1 * mix(1.0 / abs(way.z), 1.0, stepped) + sqrt(wayAcross) * deep * stepped);
        float sheet = over.a * thick;
        float bright = layer(z0 - sheet, z1 - sheet, YOUNG_SHEET * thick) * deep;
        vec3 stood = vec3(1.0);
        float lofted = THROWN * layer(z0, z1, THROWN_HEIGHT * thick) * deep;
        if (combed > 0.0 && lofted * over.r + bright * over.g > SEEN) stood = raised(eye, way, at, pixel) / even.rgb;
        // Over the arms the sheets' clouds only break up the plane's gas; edge on they are all of it. Higher over the
        // plane the clouds are fewer and wider
        vec3 broken = mix(vec3(1.0), pow(stood, vec3(0.5, 0.6, 0.4)) * vec3(1.08, 0.9, 1.04), combed);
        stood = pow(stood, vec3(STANDS * (1.0 + 0.35 * smoothstep(0.12, 0.7, abs(at.z))), 0.6, 1.4)) * vec3(1.0, 0.3, 0.6);
        vec3 here = mix(fine * broken, stood, upright);
        // The stars that light a knot blow its dust away
        here.r /= 1.0 + 0.25 * over.b * here.g;
        float youngs = over.g * here.b * bright * u_galaxyLight_young;
        gives += u_galaxyYoung_colour * youngs;
        blues += through.g * youngs;
        // Hydrogen round its new stars, which shines by the square of its density
        gives += mix(u_galaxyHydrogen_colour, vec3(0.94, 0.92, 1.0), 0.85 * here.g / (here.g + 7.0)) * (over.b * making(r) * here.g * GLOWS * bright * u_galaxyLight_hydrogen * u_galaxyLight_young);
        // A column's dust is clouds with gaps finer than the picture: however thick, it lets by what the gaps do
        float column = CLOUDS * (1.0 - exp(-over.r * here.r / CLOUDS));
        float above = lofted > SEEN ? overWide(at.xy, 0.8 * deep * sqrt(wayAcross)) : 0.0;
        // Blown-off dust stands far above where the ray crosses the plane: that spot's lanes are not its own
        float blown = CLOUDS * (1.0 - exp(-above * mix(here.r, broken.r, apart) / CLOUDS));
        float thrown = lofted * mix(blown, above * stood.r, upright);
        float depth = u_galaxyLight_dust * (column * (1.0 - THROWN) * layer(z0 - sheet, z1 - sheet, DUST_SHEET * thick) * deep + thrown);
        dims = depth * DIMS;
        // Scattering, mostly forward (Henyey and Greenstein 1941); the disc's light is taken to come from the middle,
        // where most of it is given
        float g = u_galaxyGas_forward;
        float turns = -dot(at, way) / max(length(at), 0.05);
        float sends = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * turns, 1.5);
        gives += (oldLight * exp(-r / 3.3) + u_galaxyYoung_colour * (0.30 * exp(-r / 4.4))) * dims * (u_galaxyGas_scatter * 0.16 * sends);
        // The middle lights the dust too: its Gaussian's whole light over the sphere it has spread to (inverse square)
        float away2 = dot(at, at);
        float middle = u_galaxyLight_core * 0.0012 * u_galaxyGas_scatter * sends / (away2 + 0.01);
        // Both are dimmed by the dust on their way (the shade), read only where they would show
        float met = middle > 0.0004 || u_galaxyFront_strength > 0.0 ? shaded(at) : 0.0;
        if (middle > 0.0004) gives += u_galaxyOld_colour * dims * exp(-met * DIMS) * middle;
        if (u_galaxyFront_strength > 0.0) {
          // Light front: what its light has reached throws some to the camera, as late as that path is longer than the
          // middle's
          float away = sqrt(away2);
          float late = u_galaxyFront_delay * (0.5 * (t0 + t1) - length(eye));
          float since = u_galaxyFront_reach - away - late;
          // Inverse square of the way gone, 1 at four kiloparsecs; the gas it lights shines as density squared: "clump"
          // is that against the disc's own there
          float clump = min(over.r * here.r / (0.68 * exp(-r / 6.2) + 0.01), 4.0);
          gives += u_galaxyFlash_colour * (u_galaxyFront_strength * depth * clump * 16.0 / (away2 + 0.25)
            * smoothstep(-0.25, 0.25, since) * exp(-max(since, 0.0) / u_galaxyFront_depth - met * u_galaxyFlash_dim));
        }
      }
      // The light of a step is mixed through its dust
      vec3 let_by = exp(-dims);
      vec3 out_of = mix((1.0 - let_by) / max(dims, 1e-4), vec3(1.0), step(dims, vec3(1e-4)));
      sum += through * gives * out_of;
      through *= let_by;
      t0 = t1;
      z0 = z1;
    }
    // Stars' grain: on the plane the young ones' (the old disc's is too even to show much). The halo's stands on the
    // plane through the middle that faces the camera, a share of its own light in its own colour at every angle
    float grainy = GRAIN * sqrt(min(u_galaxyBody_starLight, 4.0)) * min(u_galaxyBody_stars, 1.0);
    if (grainy > 0.0) {
      vec3 sand = vec3(0.0);
      // No grain where the ray crosses the plane past the disc (the halo alone lights there) or never, nor on a low ray
      // that crosses by the camera: one tile point would stretch into a stripe
      float onto = (1.0 - upright) * smoothstep(360.0, 200.0, dot(crossing, crossing));
      onto *= ahead > 0.0 ? mix(1.0, smoothstep(0.1, 0.4, ahead), apart) : 0.0;
      if (onto > 0.0) {
        // A tile's star is some two and a half pixels across and a slanting ray flattens it: the tile is evened along
        // the ray until round, its swing kept up to a slant of four
        float slants = 1.0 / abs(way.z);
        // Lower it would be evened away: there the tile is drawn out along the ray by powers of two, two at once. It
        // turns with the ray round the middle, so a pixel takes in as much across as at the middle's distance, but lies
        // askew where the ray passes the middle by: there the first way stays
        vec2 lies = vec2(dot(crossing, vec2(-wayFlat.y, wayFlat.x)), dot(crossing, wayFlat));
        float across = max(abs(dot(eye.xy, wayFlat)), 0.25 * meets);
        float drawn = apart * smoothstep(0.25, 0.5, across / meets) * smoothstep(1.0, 0.4, abs(lies.x) / (meets * slants));
        vec3 points = vec3(0.0);
        if (drawn < 1.0) {
          points = grain(crossing, wayFlat * pixel * meets * (2.5 * slants - 1.5), vec2(-wayFlat.y, wayFlat.x) * pixel * meets);
          points = even.a + (points - even.a) * sqrt(min(slants, 4.0));
        }
        if (drawn > 0.0) {
          float press = clamp(log2(meets * slants / across), 0.0, 6.0);
          float least = floor(press);
          vec2 wide = vec2(across * pixel, 0.0);
          vec3 pressed = mix(grain(lies * vec2(1.0, exp2(-least)), wide, wide.yx), grain(lies * vec2(1.0, exp2(-least - 1.0)), wide, wide.yx), press - least);
          points = mix(points, pressed, drawn);
        }
        sand = onto * (points / even.a - 1.0) * (u_galaxyYoung_colour * blues + (0.04 + 0.14 * smoothstep(2.0, 6.0, length(crossing))) * sum);
      }
      float middle = -dot(eye, way);
      // Within or close by the halo its stars stand all round, on no plane: no grain there. The more a pixel holds, the
      // evener they are, as the root of their number
      float far = smoothstep(12.0, 30.0, middle) * min(STAR_APART / max(middle * pixel, 1e-6), 1.0);
      if (far > 0.0) {
        vec3 side = eye + middle * way;
        // Read at another place of the tile than the disc's, or each star shows twice, a few pixels apart
        vec2 faces = vec2(dot(side, u_galaxyRight_to), dot(side, u_galaxyDown_to)) + vec2(5.17, 2.63);
        sand += far * HALO_GRAIN * (grain(faces, vec2(middle * pixel, 0.0), vec2(0.0, middle * pixel)).g / even.a - 1.0) * olds * u_galaxyOld_colour;
        // Edge on, the ray meets the disc's stars at every distance: they stand on that plane too
        if (upright > 0.0) sand += upright * far * (grain(faces, vec2(middle * pixel, 0.0), vec2(0.0, middle * pixel)) / even.a - 1.0) * (u_galaxyYoung_colour * blues + 0.74 * max(sum - olds * u_galaxyOld_colour, 0.0));
      }
      sum = max(sum + sand * grainy, 0.0);
    }
    // Half floats' limit, with room for the stars' light over it, colour kept: Core at its end exceeds it
    light = vec4(sum * min(1.0, 60000.0 / max(max(sum.r, sum.g), max(sum.b, 1.0))), through.g);
  }
`

export const galaxyStarVertexShaderSource = `${HEAD}${PARTED_GLSL}
${FRAME_GLSL}
${HASH_GLSL}
  uniform sampler2DArray u_galaxyMap;
  uniform vec2 u_resolution;
  uniform float u_pixelRatio;
  out vec2 v_at;
  flat out vec3 v_light;
  // Where in the gas's pattern a hydrogen cloud is cut from; x < 0: a point of light
  flat out vec3 v_cloud;

  // A young star's own colour: one in ten a red supergiant, the rest deep blue to white
  vec3 starry (float own) {
    return own > 0.9 ? vec3(1.25, 0.72, 0.42) : u_galaxyYoung_colour * mix(vec3(0.92, 0.98, 1.06), vec3(1.2, 1.1, 0.92), own * own * 1.2);
  }

  float bell (float a, float b) {
    return sqrt(-2.0 * log(max(1.0 - a, 1e-7))) * cos(TAU * b);
  }

  vec4 overAt (vec2 p, float level) {
    return textureLod(u_galaxyMap, vec3(atan(p.y, p.x) / TAU, asinh(length(p) / RINGS) / RING_SPAN, 0.0), level);
  }

  void main () {
    // Lights in families of 32, in order: a cluster's glow, two hydrogen clouds, 16 stars of the cluster, 6 blue giants
    // of the field, 7 red old stars
    int light = gl_VertexID >> 2;
    int one = light & 31;
    uint family = uint(light >> 5);
    vec2 corner = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2.0 - 1.0;
    uint seed = uint(u_galaxyZoom_seed) * 131u;
    vec3 a = draw3(uvec3(uint(light), 1u, seed));
    vec3 b = draw3(uvec3(uint(light), 2u, seed));
    vec3 c = draw3(uvec3(uint(light), 3u, seed));
    v_light = vec3(0.0);
    v_cloud = vec3(-1.0);
    v_at = corner;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);

    float thick = u_galaxyBody_thick;
    vec3 at;
    vec3 colour;
    // A star's light over a square kiloparsec, or a wide light's own brightness and width
    float shines = 0.0;
    float glows = 0.0;
    float width = 0.0;
    vec4 over;
    // Dust before a cluster seen from the side, against the mean
    float veil = 1.0;
    if (one < 19 && one != 2) {
      vec3 g = draw3(uvec3(family, 11u, seed));
      vec3 h = draw3(uvec3(family, 12u, seed));
      // Two of three stand by fours, in a complex half a kiloparsec wide
      vec3 heap = draw3(uvec3(family >> 2, 13u, seed));
      bool heaped = draw3(uvec3(family >> 2, 14u, seed)).x < 0.67;
      if (heaped) { vec3 own = g; g = heap; heap = own; }
      float r = -3.4 * log(max(g.x * g.y, 1e-6));
      if (r > 19.0) return;
      vec2 middle = turned(vec2(r, 0.0), TAU * g.z + drifting(r) * u_galaxyWave_clock);
      if (heaped) middle += 0.2 * vec2(bell(heap.x, heap.y), bell(heap.z, h.z));
      over = overAt(middle, 2.0);
      veil = 0.25 + 1.9 * fract(h.y * 13.0);
      // It shines where stars are being made, and goes out as the arm passes on
      float made = over.g / (making(r) * mix(0.03, 1.0, smoothstep(1.9, 4.5, r)) + 1e-4) * 0.36;
      float there = smoothstep(h.x, h.x + 0.12, pow(made, 1.5));
      if (there <= 0.0) return;
      float power = min(pow(1.0 - h.y, -0.6), 8.0) * there;
      float spread = 0.025 + 0.22 * h.z * h.z * h.z;
      if (one == 0) {
        at = vec3(middle, over.a * thick);
        glows = 0.055 * power * sqrt(making(r) / 0.32);
        width = 1.4 * spread;
        colour = u_galaxyYoung_colour;
      } else if (one == 1) {
        // Hydrogen its hottest stars light, beside it where the gas still is
        middle += spread * vec2(bell(a.x, a.y), bell(b.x, b.y));
        over = overAt(middle, 1.0);
        glows = 0.60 * smoothstep(0.10, 0.9, over.b) * min(power, 2.5) * u_galaxyLight_hydrogen;
        width = (0.018 + 0.036 * a.z * a.z) * min(sqrt(power), 1.8);
        at = vec3(middle, over.a * thick);
        colour = u_galaxyHydrogen_colour;
        v_cloud = vec3(c.xy, 0.0);
      } else {
        // As many of its stars as it is strong
        if (float(one - 3) > 3.0 + 4.0 * power) return;
        middle += turned(spread * vec2(bell(b.x, b.y) * (0.4 + 0.6 * a.x), bell(c.x, c.y) * (0.6 + 1.0 * h.z)), TAU * h.y * 7.0);
        at = vec3(middle, (over.a + 0.4 * spread * bell(a.x, a.y)) * thick);
        shines = 1.1e-4 * min(pow(1.0 - a.z, -0.85), 40.0) * there;
        colour = starry(c.z);
      }
      glows *= u_galaxyLight_young;
      shines *= u_galaxyLight_young;
    } else if (one == 2) {
      float r = -3.4 * log(max(a.x * a.y, 1e-6));
      if (r > 19.0) return;
      vec2 middle = turned(vec2(r, 0.0), TAU * a.z + drifting(r) * u_galaxyWave_clock);
      over = overAt(middle, 1.0);
      float there = smoothstep(b.x, b.x + 0.1, 3.0 * over.b);
      if (there <= 0.0) return;
      float power = min(pow(1.0 - b.y, -0.55), 4.0);
      glows = 0.42 * there * min(power, 2.5) * u_galaxyLight_hydrogen;
      width = (0.015 + 0.040 * b.z * b.z) * sqrt(power);
      at = vec3(middle, over.a * thick);
      colour = u_galaxyHydrogen_colour;
      v_cloud = vec3(c.xy, 0.0);
    } else {
      bool blue = one < 25;
      float r = -(blue ? 3.4 : 3.1) * log(max(a.x * a.y, 1e-6));
      if (r > 20.0) return;
      vec2 middle = turned(vec2(r, 0.0), TAU * a.z + drifting(r) * u_galaxyWave_clock);
      over = overAt(middle, blue ? 1.0 : 2.0);
      // Cut a thousandth short of the layer's end, so the last stars leave no edge
      float tall = atanh(clamp(1.998 * b.x - 0.999, -0.999, 0.999));
      if (blue) {
        float made = over.g / (making(r) * mix(0.03, 1.0, smoothstep(1.9, 4.5, r)) + 1e-4) * 0.45;
        shines = 0.8e-4 * min(pow(1.0 - b.y, -0.85), 40.0) * smoothstep(b.z, b.z + 0.15, made) * u_galaxyLight_young;
        at = vec3(middle, over.a * thick + 0.06 * thick * tall);
        colour = starry(c.z);
      } else {
        shines = 1.3e-5 * min(pow(1.0 - b.y, -0.75), 24.0);
        at = vec3(middle, OLD_HEIGHT * thick * tall);
        colour = u_galaxyOld_colour * mix(vec3(1.0), vec3(1.15, 0.86, 0.62), c.z);
      }
    }
    shines *= u_galaxyBody_starLight;
    if (shines + glows <= 0.0) return;

    vec3 off = at - u_galaxyEye_at;
    float ahead = dot(off, u_galaxyAhead_to);
    if (ahead < 0.01) return;
    float far2 = dot(off, off);
    vec3 seen = off;
    if (u_galaxyPart_side > 0.0) {
      // Which side of the centre it stands on, along its own ray
      bool beyond = dot(off, off) > dot(u_galaxyCentre_at - u_galaxyEye_at, off);
      if (beyond != (u_galaxyPart_side > 1.5)) return;
      if (beyond) seen = seenPast(u_galaxyEye_at, off, vec4(u_galaxyCentre_at, u_galaxyCentre_bends), shines);
      ahead = dot(seen, u_galaxyAhead_to);
      if (ahead < 0.01) return;
    }
    vec2 px = vec2(dot(seen, u_galaxyRight_to), dot(seen, u_galaxyDown_to)) * (u_galaxyEye_focal / ahead) + vec2(u_galaxyRight_middleX, u_galaxyDown_middleY);
    px = u_galaxyZoom_centre + (px - u_galaxyZoom_centre) * u_galaxyZoom_zoom;

    // Dust to the camera: the column read where the light crosses the sheet (for a high star seen from low, far from
    // its own place); of the sheet it stands in, only the camera's side
    float slope = off.z / sqrt(far2);
    float height = at.z - over.a * thick;
    float side = 0.5 * (1.0 + (slope < 0.0 ? -1.0 : 1.0) * tanh(height / (DUST_SHEET * thick)));
    float crossed = clamp(height / (abs(off.z) < 1e-4 ? 1e-4 : off.z), 0.0, 1.0);
    vec2 through = at.xy - crossed * off.xy;
    float column = dot(through, through) < 400.0 ? overAt(through, 2.0).r : 0.0;
    float depth = column * u_galaxyLight_dust * min(side / max(abs(slope), 0.03), 12.0) * mix(veil, 1.0, smoothstep(0.07, 0.3, abs(slope)));
    colour *= exp(-depth * dimming());

    // A star spreads over the lens's point, never under a pixel; a wide light keeps its brightness, and under the
    // point's width its total light
    float focal = u_galaxyEye_focal * u_galaxyZoom_zoom;
    float point = max(0.55 * u_pixelRatio, 0.55);
    float wide2 = width * width * focal * focal / far2;
    float sigma = sqrt(point * point + wide2);
    float peak = shines * focal * focal / (far2 * TAU * point * point) + glows * wide2 / (sigma * sigma);
    vec3 shown = colour * peak;
    float most = max(shown.r, max(shown.g, shown.b));
    const float LEAST = 0.0015;
    if (most < LEAST) return;
    float reach = v_cloud.x < 0.0 ? sigma * min(sqrt(2.0 * log(most / LEAST)), 9.0) : 2.6 * sigma;
    reach += 0.7;
    v_light = shown;
    v_cloud.z = clamp(wide2 / (point * point) * 0.15 - 0.2, 0.0, 1.0);
    v_at = corner * reach / sigma;
    vec2 to = px + corner * reach;
    gl_Position = vec4(to / u_resolution * 2.0 - 1.0, 0.0, 1.0);
  }
`

export const galaxyStarFragmentShaderSource = `${HEAD}
  uniform sampler2DArray u_galaxyTiles;
  in vec2 v_at;
  flat in vec3 v_light;
  flat in vec3 v_cloud;
  out vec4 light;

  void main () {
    float away = dot(v_at, v_at);
    float shape = exp(-0.5 * away);
    if (v_cloud.x >= 0.0) {
      // Hydrogen shines as density squared: a cloud seen wide enough shows the gas's web, bright knots and arcs
      // thinning to nothing
      vec2 at = v_cloud.xy + v_at * 0.021;
      vec4 gas = texture(u_galaxyTiles, vec3(at, 2.0));
      vec2 bend = texture(u_galaxyTiles, vec3(v_cloud.yx + v_at * 0.009, 1.0)).rb;
      float r2 = dot(v_at + 0.55 * bend, v_at + 0.55 * bend);
      float ragged = exp(-0.62 * r2) * min(0.18 + 0.9 * gas.r * gas.b, 3.5);
      shape = mix(shape, ragged, v_cloud.z);
    }
    light = vec4(v_light * shape, 0.0);
  }
`

export const galaxyJoinFragmentShaderSource = `${HEAD}
${declareRows({ galaxyCurve: GALAXY_ROWS.galaxyCurve, galaxyBody: GALAXY_ROWS.galaxyBody, galaxyPart: GALAXY_ROWS.galaxyPart })}
  uniform sampler2DArray u_galaxyRays; // the light of the rays and, in alpha, what they let by; where the centre parts it, of what lies beyond, and in the second layer of what lies before
  uniform sampler2D u_trails;
  out vec4 joined;

  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

  void main () {
    ivec2 texel = ivec2(gl_FragCoord.xy);
    if (u_galaxyPart_which > 0.5) texel.y = textureSize(u_galaxyRays, 0).y - 1 - texel.y;
    vec4 light = min(texelFetch(u_galaxyRays, ivec3(texel, 0), 0), 65504.0);
    // A galaxy's middle is ten thousand times as bright as its edge: pictures take the asinh of its light (Lupton and
    // others 2004), colours kept but in the brightest, which fill a plate in every band and go white
    // Parted, both together, as one ray through them brings them
    bool parted = u_galaxyPart_which > 0.5 && u_galaxyPart_which < 2.5;
    vec4 nearer = vec4(0.0, 0.0, 0.0, 1.0);
    float lets = light.a;
    if (parted) {
      nearer = min(texelFetch(u_galaxyRays, ivec3(texel, 1), 0), 65504.0);
      light = vec4(nearer.rgb + light.rgb * nearer.a, nearer.a * light.a);
    }
    float all = max(dot(light.rgb, LUMA), 1e-7);
    float shown = asinh(all / u_galaxyCurve_bend) * u_galaxyCurve_scale * u_galaxyBody_brightness;
    // Past eight times white the light goes on linear, for the bloom to take (the lens spreads it): asinh alone would
    // leave a quasar no brighter than its bulge
    float over = max(all * u_galaxyCurve_glare - 8.0, 0.0) * u_galaxyBody_brightness;
    vec3 colour = mix(light.rgb / all, vec3(1.0), 0.8 * smoothstep(0.78, 1.05, shown)) * (over + pow(shown, ${number(SCREEN_GAMMA)}));
    vec3 trails = clamp(texelFetch(u_trails, texel, 0).rgb, 0.0, 65504.0) * u_galaxyCurve_trail;
    if (parted) {
      // Each part takes its share of the light the curve shows for both, so the two laid one over the other are the whole
      vec3 before = colour * clamp(dot(nearer.rgb, LUMA) / all, 0.0, 1.0);
      if (u_galaxyPart_which > 1.5) {
        colour = before;
        lets = nearer.a;
      } else colour = (colour - before) / max(nearer.a, 0.001);
    }
    joined = vec4(colour + trails, lets);
  }
`
