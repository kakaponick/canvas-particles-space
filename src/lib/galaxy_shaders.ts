// The galaxy's programs (galaxy.ts says the law, galaxy_pass.ts draws them):
//
// - the tiles (galaxyTileFragmentShaderSource): the turbulence of the disc's gas, two square patterns that repeat, laid
//   once for a seed;
// - the map (galaxyMapFragmentShaderSource): the disc seen from above in rings, what stands over each place of its
//   plane, laid when the galaxy's clock or its shape moves;
// - the shade (galaxyShadeFragmentShaderSource): how much dust the light of the galaxy's middle meets on its way to each
//   place, laid with the map;
// - the march (galaxyMarchFragmentShaderSource): each pixel's ray through the disc, the bar and the halo, the light
//   they give and the dust that takes it;
// - the stars (galaxyStarVertexShaderSource): its clusters, its clouds of hydrogen and its brightest stars, each a light of
//   its own;
// - the join (galaxyJoinFragmentShaderSource): the galaxy's light on the screen's scale, the field's trails over it.
//
// Lengths are kiloparsecs in the galaxy's own frame: x and y its plane, turning with its arms, z its north. Times are
// millions of years. GLSL ES 3.00

import { GALAXY_CORE, GALAXY_COROTATION, GALAXY_SPEED, GALAXY_PATTERN } from './galaxy'
import { SCREEN_DIMMED } from './nebula'
import { SCREEN_GAMMA } from './shift_light'
import { declareRows, type UniformRows } from './uniform_rows'

/** Rows and columns of the disc's map: rings from the middle out, places round each */
export const GALAXY_MAP_WIDTH = 4096
export const GALAXY_MAP_HEIGHT = 2048
/** Rows and columns of the shade: rings from the middle out, places round each; the ways it is laid along, by their slope, four a layer */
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
  // The camera's place in the galaxy's frame; the focal length, device pixels
  galaxyEye: ['at.x', 'at.y', 'at.z', 'focal'],
  // The camera's right, down and ahead in the galaxy's frame; where straight ahead stands on the picture, device pixels
  galaxyRight: ['to.x', 'to.y', 'to.z', 'middleX'],
  galaxyDown: ['to.x', 'to.y', 'to.z', 'middleY'],
  galaxyAhead: ['to.x', 'to.y', 'to.z', 'steps'],
  // The zoom the layers are drawn at: its fixed point, device pixels, and the zoom
  galaxyZoom: ['centre.x', 'centre.y', 'zoom', 'seed'],
  // Its clock; the arms, how open they are (the cotangent of their pitch), how far they stand out
  galaxyWave: ['clock', 'arms', 'wind', 'strength'],
  // How far the arms break up; the bar's length against the Milky Way's, its share of its light; the bulge's light
  galaxyShape: ['ragged', 'barLength', 'bar', 'bulge'],
  // The light of its middle, of its young stars, of its hydrogen; the dust's depth
  galaxyLight: ['core', 'young', 'hydrogen', 'dust'],
  // The width of the logarithm of its gas's density; the light its dust scatters and how far forward
  galaxyGas: ['width', 'scatter', 'forward', ''],
  // The disc's thickness against nature's; the stars drawn one by one: how many, their light
  galaxyBody: ['thick', 'stars', 'starLight', 'brightness'],
  // How the light is put on the screen's scale: the light the curve bends at, one over the curve at white;
  // the field's trails; one over the light at white
  galaxyCurve: ['bend', 'scale', 'trail', 'glare'],
  // The light front from its middle: how far it has gone, how deep the light behind it, its strength, how much of the
  // way to the camera its light takes
  galaxyFront: ['reach', 'depth', 'strength', 'delay'],
  galaxyOld: ['colour.r', 'colour.g', 'colour.b', ''],
  galaxyYoung: ['colour.r', 'colour.g', 'colour.b', ''],
  galaxyHydrogen: ['colour.r', 'colour.g', 'colour.b', ''],
  // The front's light, and how much of the dust's depth in the visible it meets on its way out
  galaxyFlash: ['colour.r', 'colour.g', 'colour.b', 'dim']
} as const satisfies UniformRows

const number = (value: number) => Number.isInteger(value) ? value.toFixed(1) : String(value)
const vec3 = (values: readonly number[]) => `vec3(${values.map(value => value.toFixed(4)).join(', ')})`

const HEAD = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
`

export const galaxyScreenVertexShaderSource = `#version 300 es
  in vec2 a_position;

  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

// What the map, the march and the stars share
const FRAME_GLSL = `${declareRows(GALAXY_ROWS)}

  const float TAU = 6.28318530718;
  const float EDGE = ${number(GALAXY_EDGE)};
  // Within this radius the map's rings stand evenly, past it by the same share of the radius each
  const float RINGS = 1.0;
  const float RING_SPAN = ${number(Math.asinh(GALAXY_EDGE))};
  // The rotation curve: 220 km/s, kiloparsecs in a million years, flat past the bar, which carries what is inside it
  // round with itself; how fast the arms turn, with the stars ${GALAXY_COROTATION} kiloparsecs out
  const float SPEED = ${number(GALAXY_SPEED)};
  const float CORE = ${number(GALAXY_CORE)};
  const float PATTERN = ${number(GALAXY_PATTERN)};
  // The heights of the layers, each a sech^2: twice the length it dies away over far from the plane. The old stars' 300
  // parsecs and the thick disc's 900 (Juric and others 2008), some of the bright ones' younger and so nearer the plane
  const float OLD_HEIGHT = 0.46;
  const float THICK_HEIGHT = 1.6;
  // The young stars and the dust lie in thinner sheets, which rise and sink about the plane (the map); the gas they have
  // blown off it stands higher, a share of it all
  const float YOUNG_SHEET = 0.060;
  const float DUST_SHEET = 0.055;
  const float THROWN_HEIGHT = 0.45;
  const float THROWN = 0.42;

  // How fast matter at radius r turns, radians in a million years. Mirrored on the main thread: galaxyTurning in galaxy.ts
  float turning (float r) {
    return SPEED / sqrt(r * r + CORE * CORE);
  }

  // The same against the arms, which stand still in the galaxy's frame
  float drifting (float r) {
    return turning(r) - PATTERN;
  }

  // How young stars thin out with the radius, the disc's edge with them
  float making (float r) {
    return exp(-r / 4.4) / (1.0 + exp((r - 15.0) / 1.5));
  }

  vec2 turned (vec2 p, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }
`

// Where the shade holds what: its rings stand evenly within SHADE_NEAR of the middle and by the same share of the radius each past
// it, and its ways out of the middle by the arc sine of their slope, the closest along the plane
const SHADE_SLOPES = 4 * GALAXY_SHADE_LAYERS
const SHADE_GLSL = `  const float SHADE_NEAR = 0.15;
  const float SHADE_SPAN = ${number(Math.asinh(GALAXY_EDGE / 0.15))};
  const float SLOPE_NEAR = 0.015;
  const float SLOPE_SPAN = ${number(Math.asinh(3 / 0.015))};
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

  // The swing of the logarithm of the gas's density, of width 1: the nebula's own law (nebulaSwing in nebula.ts), layers
  // of noise each twice as fine and "kept" as strong, those past the first folded into sheets by their share. The disc
  // shows a column of its gas: of clouds smaller than it is thick (past "thin" of them a tile) a column holds many, whose
  // swings cancel, so each finer layer loses the root of a half more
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

  // Threads of dust: the folds of a noise, long and thin, on four scales, each bent by a finer noise and let in and out
  // by a wider one; 0 between them, some 1 along one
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

  void main () {
    vec2 q = gl_FragCoord.xy * u_tile.z;
    // The first tile is the widest clouds', the second the nearer ones'; "thin" cells of a tile are as wide as the disc is
    // thick, some 200 parsecs
    bool first = u_tile.x < 0.5;
    float thin = first ? 45.0 : 18.0;
    uint salt = first ? 0u : 500u;
    vec2 bend = vec2(swing(q, 5.0, 4, 0.6, 0.0, 1e9, salt + 11u), swing(q, 5.0, 4, 0.6, 0.0, 1e9, salt + 23u));
    vec2 fine = vec2(swing(q, 24.0, 3, 0.6, 0.0, 1e9, salt + 31u), swing(q, 24.0, 3, 0.6, 0.0, 1e9, salt + 43u));
    vec2 w = q + 0.012 * bend + 0.0022 * fine;
    // The clouds' swing; their threads; how high the sheet of gas stands there; the widest swells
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
  // The dust's depth over a place, seen from above, in the green; its young stars' light; where new stars light their
  // gas; how high the sheet of gas and young stars stands there, kiloparsecs
  out vec4 over;

  // A pattern the disc carries: it is born even, the disc's turn shears it as it ages, and it goes; two generations
  // half a life apart stand at once, so it never winds up. "size" kiloparsecs a tile, "youngest" the age it shows at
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
    // The wave's own unevenness stands in its frame: wide swells that bend the arms and thin them
    vec4 swell = texture(u_galaxyTiles, vec3(p / 21.0 + 0.31, 0.0));
    vec4 swellFine = texture(u_galaxyTiles, vec3(p.yx / 8.3 + 0.73, 0.0));
    float barEnd = 4.3 * max(u_galaxyShape_barLength, 0.05);

    vec4 wide = carried(p, r, 0.0, 9.0, 100.0, 16.0, 1u);
    vec4 near = carried(p, r, 1.0, 3.6, 40.0, 6.0, 2u);

    // How far round past the crest of the wave a place stands, a share of the way to the next arm: the gas meets the
    // crest, is pressed into a lane, and makes the stars that light the arm past it
    float arms = max(u_galaxyWave_arms, 1.0);
    float phase = arms * (round + log(max(r, 0.2) / barEnd) * u_galaxyWave_wind);
    phase += ragged * (0.65 * swell.a + 0.55 * swellFine.a + 0.20 * wide.r);
    float turns = phase / TAU;
    float past = fract(turns);
    float which = mod(floor(turns), arms);
    // Every second arm is the weaker, as the Milky Way's are; where two of unlike strength meet the change is let in
    // across the gap between them
    float major = arms > 2.5 ? mix(1.0, 0.55, mod(which, 2.0)) : 1.0;
    float next = arms > 2.5 ? mix(1.0, 0.55, mod(which + 1.0, 2.0)) : 1.0;
    float strong = mix(major, next, smoothstep(0.62, 0.94, past));
    // and each fades and gathers along its way
    strong *= clamp(1.0 + ragged * (0.6 * swellFine.r + 0.4 * swell.r), 0.08, 2.2);
    strong *= u_galaxyWave_strength * smoothstep(0.55 * barEnd, 1.05 * barEnd, r);

    float before = 1.0 - past;
    float lane = exp(-past / 0.10) + exp(-before / 0.06);
    float lit = (1.0 - exp(-past / 0.09)) * exp(-past / 0.22) * 2.4 + 0.3 * exp(-before / 0.06);
    float ridge = exp(-abs(past - 0.05) / 0.04);

    // The gas: thinner inside the bar, whose ends its ring stands round, and reaching out 1.4 times as far as the
    // young stars do (Xilouris and others 1999), so seen edge on it stands before them
    float sweep = smoothstep(0.45 * barEnd, 1.05 * barEnd, r);
    float disc = 0.80 * exp(-r / 6.2) * mix(0.42, 1.0, sweep) / (1.0 + exp((r - 17.0) / 1.6));
    // Turbulence spreads its density by powers of e (gasWidth), its threads over the clouds
    float cloud = 0.75 * wide.r + 0.55 * near.r;
    float spread = 0.42 * u_galaxyGas_width;
    float clouds = exp(spread * cloud - 0.5 * spread * spread);
    float threads = wide.g + 0.9 * near.g;
    // Seen from above it is some 3.5 deep toward the middle and 1 at the Sun (Popescu and others 2011)
    float gas = 3.6 * disc * (0.42 + 1.8 * strong * lane) * (0.22 * clouds + 2.6 * u_galaxyGas_width * threads * threads * mix(1.0, clouds, 0.5));

    // The bar drags its gas into two lanes along its leading sides, that end in a ring round the middle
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

    // The young stars go with the gas behind the crest, with a few between the arms where its clouds gather
    float made = making(r) * mix(0.03, 1.0, sweep);
    float gathered = exp(0.62 * wide.r + 0.20 * near.r - 0.22);
    float young = made * (0.10 + 0.14 * clamp(wide.r + 0.2, 0.0, 3.0) + 1.75 * strong * lit) * gathered;
    float birth = strong * ridge * gathered * sqrt(gathered);
    over = vec4(gas + barLane, young, birth, 0.058 * (0.95 * wide.b + 0.35 * near.b));
  }
`

// The dust between the galaxy's middle and a place, in the green: a ray from the middle climbs evenly, so it is known by the way round
// it takes and its slope, and the depth up to a ring is the sum of the rings' before it. Each texel adds them up for
// sixteen slopes at once, the disc's thickness 1 (a disc "thick" times as high holds a ray's depth at a slope "thick"
// times as low). The middle's own stars, 45 parsecs, hold no dust before them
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

  // The density of a sech^2 layer of height "h" at four heights: a ring climbs a twentieth of the height it stands at, so
  // its middle stands for it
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

// The share of a sech^2 layer of height "h" between two heights, over the way between them: its mean density there
const LAYER_GLSL = `  float layer (float from, float to, float h) {
    float across = to - from;
    if (abs(across) < 0.02 * h) {
      float c = cosh(clamp(0.5 * (from + to) / h, -20.0, 20.0));
      return 0.5 / (h * c * c);
    }
    return 0.5 * (tanh(clamp(to / h, -20.0, 20.0)) - tanh(clamp(from / h, -20.0, 20.0))) / across;
  }
`

export const galaxyMarchFragmentShaderSource = `${HEAD}
${FRAME_GLSL}
${SHADE_GLSL}
  uniform sampler2DArray u_galaxyMap;
  uniform sampler2DArray u_galaxyTiles;
  uniform sampler2DArray u_galaxyShade;
  // The light that reaches the camera, and the share of the light behind the galaxy its dust lets by, in the green
  out vec4 light;

  const int STEPS_MOST = 192;
  // The height the steps are closest under, and the one the gas and the young stars lie within: a hundredth of the thrown
  // dust's light past it, so no line shows where it ends
  const float FOLD = 0.10;
  const float SLAB = 1.60;
  // Steps on either side of that slab, and how many more where the ray runs along it
  const float OUTSIDE_LEAST = 4.0;
  const float OUTSIDE_MORE = 8.0;
  // The longest way a step takes along the disc, and by how much of the way from the camera a step may be longer than none
  const float ALONG = 0.65;
  const float GROWS = 0.16;
  const float LEAST = 0.02;
  // How much the dust dims the screen's red, green and blue against the green (V)
  const vec3 DIMS = ${vec3(SCREEN_DIMMED)};

${LAYER_GLSL}
  vec4 erfs (vec4 x) {
    vec4 xx = x * x;
    vec4 a = 0.147 * xx;
    return sign(x) * sqrt(1.0 - exp(-xx * (1.2732395 + a) / (1.0 + a)));
  }

  // The gas over a place "wide" kiloparsecs across, a third at the least, as the dust thrown off it stands high
  float overWide (vec2 p, float wide) {
    float r = length(p);
    float texels = ${number(GALAXY_MAP_WIDTH)} / TAU * max(wide, 0.33) / (r + 0.33);
    return textureLod(u_galaxyMap, vec3(atan(p.y, p.x) / TAU, asinh(r / RINGS) / RING_SPAN, 0.0), log2(max(texels, 1.0))).r;
  }

  vec4 overAt (vec2 p, vec2 way, float wide, float deep) {
    float r2 = dot(p, p) + 1e-6;
    float r = sqrt(r2);
    // The strip of the plane the pixel takes in over the step, as the map's own: the card reads along it, and takes a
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

  // The dust thrown off the plane stands in clouds and threads that rise out of it: the gas's own patterns over two
  // upright planes, of mean 1 or near it, each shifted along by the height the sheet has there, so none runs straight on
  // through the disc; each is read as coarse as the step runs along it and up
  float raised (vec3 at, vec3 way, float sheet, float wide, float deep) {
    const vec2 SIZE = 1.0 / vec2(1.9, 3.8);
    vec2 texels = max(max(vec2(wide), 0.5 * deep * abs(way.xy)) * SIZE.x, vec2(0.7 * deep * abs(way.z) * SIZE.y)) * ${number(GALAXY_TILE)};
    vec2 level = log2(max(texels, 1.0));
    vec4 a = textureLod(u_galaxyTiles, vec3(at.xz * SIZE + vec2(0.17 + 11.0 * sheet, 0.17), 1.0), level.x);
    vec4 b = textureLod(u_galaxyTiles, vec3(at.yz * SIZE + vec2(0.61 - 11.0 * sheet, 0.61), 1.0), level.y);
    // The tiles' clouds so spread average 0.75 at the defaults, their threads squared 0.24: three fifths in the one, two in
    // the other
    float spread = 0.62 * u_galaxyGas_width;
    float threads = a.g + b.g;
    return 0.80 * exp(spread * (a.r + b.r) - spread * spread) + 1.66 * threads * threads;
  }

  // The dust between the middle and a place, in the green, off the shade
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
    // Off the plane the depth falls as one over the slope, so between two slopes its logarithm runs straight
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
    // A pixel's width, a length for each of the way to it
    float pixel = size / (u_galaxyEye_focal * u_galaxyZoom_zoom);
    if (abs(way.z) < 0.0006) way.z = way.z < 0.0 ? -0.0006 : 0.0006;
    vec3 eye = u_galaxyEye_at;

    // The stretch of the ray through the galaxy's bounds, a drum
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
    if (to <= from) return;

    // The old stars of the middle as Gaussians of their own lengths, breadths and heights (a multi-Gaussian expansion,
    // Emsellem, Monnet and Bacon 1994), each one's light over any stretch of the ray exact: the middle itself, the
    // bulge in two and the bar; the bar's long thin part, the halo in three, each twice as wide as the last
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

    // The gas and the young stars lie within a slab: a step in it is a share of the height it starts from, so they stand
    // thick where the ray crosses the plane, no longer along the disc than ALONG and near the camera a share of the way
    // from it. Above and below stand the old stars alone, whose light a few steps hold
    float slab = SLAB * u_galaxyBody_thick;
    float slabIn = clamp((-sign(way.z) * slab - eye.z) / way.z, from, to);
    float slabOut = clamp((sign(way.z) * slab - eye.z) / way.z, from, to);
    float fold = FOLD * u_galaxyBody_thick;
    float rise = 2.0 * asinh(SLAB / FOLD) / (u_galaxyAhead_steps * abs(way.z));
    float outside = OUTSIDE_LEAST + floor(OUTSIDE_MORE * (1.0 - smoothstep(0.12, 0.36, abs(way.z))));
    if (slabOut <= slabIn) outside *= 2.0;
    float nearest = clamp(-b / wayAcross, from, to);
    float upright = 1.0 - smoothstep(0.2, 0.42, abs(way.z));
    float before = 0.0;
    float after = 0.0;
    vec2 wayFlat = way.xy / sqrt(wayAcross);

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

      vec3 at = eye + 0.5 * (t0 + t1) * way;
      float r = length(at.xy);
      float cut = 1.0 / (1.0 + exp((r - 17.0) / 1.6));
      float thick = u_galaxyBody_thick;
      // The old disc, bluer as it goes out
      float oldDisc = exp(-r / 3.3) * cut * (layer(z0, z1, OLD_HEIGHT * thick) + 0.10 * layer(z0, z1, THICK_HEIGHT * thick)) * deep;
      vec3 oldLight = mix(u_galaxyOld_colour, vec3(0.86, 0.94, 1.0), smoothstep(2.0, 11.0, r) * 0.72);
      gives += oldLight * oldDisc * 1.35;
      vec3 dims = vec3(0.0);
      if (within && r < 20.0) {
        vec4 over = overAt(at.xy, wayFlat, pixel * 0.5 * (t0 + t1), pixel * t1 * abs(way.z) + sqrt(wayAcross) * deep);
        float sheet = over.a * thick;
        float bright = layer(z0 - sheet, z1 - sheet, YOUNG_SHEET * thick) * deep;
        gives += u_galaxyYoung_colour * (over.g * bright * u_galaxyLight_young);
        float thrown = THROWN * layer(z0, z1, THROWN_HEIGHT * thick);
        if (upright > 0.0) thrown *= mix(1.0, raised(at, way, over.a, pixel * 0.5 * (t0 + t1), deep), upright);
        float depth = u_galaxyLight_dust * (over.r * (1.0 - THROWN) * layer(z0 - sheet, z1 - sheet, DUST_SHEET * thick) + overWide(at.xy, 0.8 * deep * sqrt(wayAcross)) * thrown) * deep;
        dims = depth * DIMS;
        // The disc's light its dust turns to the camera, forward the most (Henyey and Greenstein 1941): it comes from the
        // middle, where most of it is given
        float g = u_galaxyGas_forward;
        float turns = -dot(at, way) / max(length(at), 0.05);
        float sends = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * turns, 1.5);
        gives += (oldLight * exp(-r / 3.3) + u_galaxyYoung_colour * (0.30 * exp(-r / 4.4))) * dims * (u_galaxyGas_scatter * 0.16 * sends);
        // The middle itself lights the dust too, the less the farther, by the square of the way: its Gaussian's whole
        // light over the sphere it has spread to
        float away2 = dot(at, at);
        float middle = u_galaxyLight_core * 0.0012 * u_galaxyGas_scatter * sends / (away2 + 0.01);
        // Either is dimmed by the dust it has come through (the shade), read where it would show at all
        float met = middle > 0.0004 || u_galaxyFront_strength > 0.0 ? shaded(at) : 0.0;
        if (middle > 0.0004) gives += u_galaxyOld_colour * dims * exp(-met * DIMS) * middle;
        if (u_galaxyFront_strength > 0.0) {
          // The light front: what its light has reached throws some of it to the camera, seen as late as that light
          // is longer on its way than the middle's
          float away = sqrt(away2);
          float late = u_galaxyFront_delay * (0.5 * (t0 + t1) - length(eye));
          float since = u_galaxyFront_reach - away - late;
          // It thins out by the square of the way it has gone, 1 at four kiloparsecs, and the gas it lights shines by the
          // square of its density: "clump" is that against the disc's own there
          float clump = min(over.r / (0.68 * exp(-r / 6.2) + 0.01), 4.0);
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
    // No brighter than half floats hold with the stars' light over it, its colour kept: Core at its end is
    light = vec4(sum * min(1.0, 60000.0 / max(max(sum.r, sum.g), max(sum.b, 1.0))), through.g);
  }
`

export const galaxyStarVertexShaderSource = `${HEAD}
${FRAME_GLSL}
${HASH_GLSL}
  uniform sampler2DArray u_galaxyMap;
  uniform vec2 u_resolution;
  uniform float u_pixelRatio;
  out vec2 v_at;
  flat out vec3 v_light;
  // Where in the gas's pattern a cloud of hydrogen is cut from; below 0 a point of light
  flat out vec3 v_cloud;

  float bell (float a, float b) {
    return sqrt(-2.0 * log(max(1.0 - a, 1e-7))) * cos(TAU * b);
  }

  vec4 overAt (vec2 p, float level) {
    return textureLod(u_galaxyMap, vec3(atan(p.y, p.x) / TAU, asinh(length(p) / RINGS) / RING_SPAN, 0.0), level);
  }

  void main () {
    // The lights come by families of 32: a cluster's glow, two clouds of hydrogen, 16 stars of the cluster, 6 blue
    // giants of the field and 7 red ones of the old stars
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
    if (one < 19 && one != 2) {
      vec3 g = draw3(uvec3(family, 11u, seed));
      vec3 h = draw3(uvec3(family, 12u, seed));
      float r = -3.4 * log(max(g.x * g.y, 1e-6));
      if (r > 19.0) return;
      vec2 middle = turned(vec2(r, 0.0), TAU * g.z + drifting(r) * u_galaxyWave_clock);
      over = overAt(middle, 2.0);
      // It shines where stars are being made, and goes out as the arm passes on
      float made = over.g / (making(r) * mix(0.03, 1.0, smoothstep(1.9, 4.5, r)) + 1e-4) * 0.36;
      float there = smoothstep(h.x, h.x + 0.12, pow(made, 1.5));
      if (there <= 0.0) return;
      float power = min(pow(1.0 - h.y, -0.6), 8.0) * there;
      float spread = 0.035 + 0.13 * h.z * h.z;
      if (one == 0) {
        at = vec3(middle, over.a * thick);
        glows = 0.055 * power * sqrt(making(r) / 0.32);
        width = 1.4 * spread;
        colour = u_galaxyYoung_colour;
      } else if (one == 1) {
        // The hydrogen its hottest stars light, beside it where the gas still is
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
        middle += spread * vec2(bell(b.x, b.y), bell(c.x, c.y));
        at = vec3(middle, (over.a + 0.4 * spread * bell(a.x, a.y)) * thick);
        shines = 4.2e-4 * min(pow(1.0 - a.z, -0.7), 9.0) * there;
        colour = mix(u_galaxyYoung_colour, vec3(1.0), 0.3 * c.z);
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
      // Cut a thousandth short of the layer's end, where the last of them leave no edge
      float tall = atanh(clamp(1.998 * b.x - 0.999, -0.999, 0.999));
      if (blue) {
        float made = over.g / (making(r) * mix(0.03, 1.0, smoothstep(1.9, 4.5, r)) + 1e-4) * 0.45;
        shines = 3.0e-4 * min(pow(1.0 - b.y, -0.7), 10.0) * smoothstep(b.z, b.z + 0.15, made) * u_galaxyLight_young;
        at = vec3(middle, over.a * thick + 0.06 * thick * tall);
        colour = mix(u_galaxyYoung_colour, vec3(1.0), 0.4 * c.z);
      } else {
        shines = 5.5e-5 * min(pow(1.0 - b.y, -0.6), 9.0);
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
    vec2 px = vec2(dot(off, u_galaxyRight_to), dot(off, u_galaxyDown_to)) * (u_galaxyEye_focal / ahead) + vec2(u_galaxyRight_middleX, u_galaxyDown_middleY);
    px = u_galaxyZoom_centre + (px - u_galaxyZoom_centre) * u_galaxyZoom_zoom;

    // The dust between it and the camera: the column where its light goes through the sheet, which for a star high over the
    // plane seen from low over it is far from its own place; of the sheet it stands in, the part on the camera's side
    float slope = off.z / sqrt(far2);
    float height = at.z - over.a * thick;
    float side = 0.5 * (1.0 + (slope < 0.0 ? -1.0 : 1.0) * tanh(height / (DUST_SHEET * thick)));
    float crossed = clamp(height / (abs(off.z) < 1e-4 ? 1e-4 : off.z), 0.0, 1.0);
    vec2 through = at.xy - crossed * off.xy;
    float column = dot(through, through) < 400.0 ? overAt(through, 2.0).r : 0.0;
    float depth = column * u_galaxyLight_dust * min(side / max(abs(slope), 0.03), 12.0);
    colour *= exp(-depth * ${vec3(SCREEN_DIMMED)});

    // A star's light is spread over a point of the lens's own width, never less than a pixel's; a wide light keeps its
    // brightness, and past that point its light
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
      // A cloud of hydrogen is ragged once it is wide enough to be seen so: cut from the gas's own pattern
      vec2 swing = texture(u_galaxyTiles, vec3(v_cloud.xy + v_at * 0.026, 1.0)).rg;
      float r = sqrt(away) + 0.5 * swing.x;
      float ragged = exp(-0.8 * r * r * r) * max(0.8 - 0.5 * swing.x, 0.08) * (1.0 - 0.55 * min(swing.y, 1.2));
      shape = mix(shape, ragged, v_cloud.z);
    }
    light = vec4(v_light * shape, 0.0);
  }
`

export const galaxyJoinFragmentShaderSource = `${HEAD}
${declareRows({ galaxyCurve: GALAXY_ROWS.galaxyCurve, galaxyBody: GALAXY_ROWS.galaxyBody })}
  uniform sampler2DArray u_galaxyRays;
  uniform sampler2D u_trails;
  out vec4 joined;

  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

  void main () {
    ivec2 texel = ivec2(gl_FragCoord.xy);
    vec4 light = min(texelFetch(u_galaxyRays, ivec3(texel, 0), 0), 65504.0);
    // A galaxy's middle is ten thousand times as bright as its edge: a picture of one takes the arc sine of its light
    // (Lupton and others 2004), the colours kept
    float all = max(dot(light.rgb, LUMA), 1e-7);
    float shown = asinh(all / u_galaxyCurve_bend) * u_galaxyCurve_scale * u_galaxyBody_brightness;
    // What outshines the picture's white eight times over is a light the lens itself spreads: it goes on as it is, for the
    // bloom to take, where the arc sine would leave a quasar no brighter than the bulge round it
    float over = max(all * u_galaxyCurve_glare - 8.0, 0.0) * u_galaxyBody_brightness;
    vec3 colour = light.rgb / all * (over + pow(shown, ${number(SCREEN_GAMMA)}));
    vec3 trails = clamp(texelFetch(u_trails, texel, 0).rgb, 0.0, 65504.0) * u_galaxyCurve_trail;
    joined = vec4(colour + trails, light.a);
  }
`
