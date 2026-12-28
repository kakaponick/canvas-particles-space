// The Earth's air as light goes through it: what a film's globe (film_globe.ts) is seen through and wears at its edge.
//
// - Three things stand in it, each thinning upward in its own way: the air's molecules, which throw light aside as the
//   fourth power of how blue it is (Rayleigh); aerosol, larger, which throws it mostly onward and nearly all colours alike;
//   and ozone, in a layer thickest some 20 kilometres up, which takes light out of the orange (the Chappuis bands) and throws
//   none. The blue of the edge high up is the first's and, where the Sun is low, the third's.
// - The light is carried in AIR_BANDS bands of the spectrum, not in the screen's three primaries: ozone takes most at 600
//   nanometres, between the red and the green one, and a low Sun's light changes over a few tens of nanometres. A camera's
//   three sensors (sensed) turn the bands into the screen's colours, the Sun seen above the air being white, and not the
//   eye's curves: the eye sees some red in violet light, and a camera or a satellite, whose picture the ground's map is,
//   none. By the eye's the veil over the ground came out purple and the sands under it pink.
// - A ray gathers the sunlight thrown toward the camera all along its way, dimmed on its way in from the Sun and out to the
//   camera, the Earth's own shadow in it. Light thrown more than once is held as the same from every side past its second
//   throw (Hillaire 2020, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique", 5.5): the sum of all
//   the throws, a map of the height and the Sun's own.
// - Three maps hold what is the same for every ray: the sunlight left at a height for a height of the Sun (`through`), the
//   light thrown many times (`thrown`), and what the whole sky over a height lays on what is level there (`sky`). They are drawn
//   anew only when the air changes.
//
// Left out, taken by the operator's standing word of 09.12.2026 on 26.12.2026: the air bends no ray. Nature's bends one that
// grazes the ground by a little over a degree, which lights the lowest 10 kilometres of the edge from a Sun one degree
// further down; it holds where the Sun stands more than two degrees off the horizon. Followed step by step it would double
// the pass.
//
// Numbers. How thick the air is at each height, and the ozone in it, are the US Standard Atmosphere's of 1976: one exponential,
// as games take it, is two to three times too thick at 40 to 50 kilometres, where the edge goes out into the dark. What the
// molecules take out of a ray straight up is Bodhaine's fit (Bodhaine and others 1999, eq. 30). The Sun's spectrum (ASTM G173), ozone's
// cross section at 233 K (University of Bremen), its 300 Dobson units, the aerosol's height, the share of light it throws and
// how far onward are Bruneton's (github.com/ebruneton/precomputed_atmospheric_scattering, demo.cc). The aerosol's depth is
// what MODIS measures over the seas, 0.13 at 550 nanometres (Remer and others 2008), and falls as one over the wavelength.
import { EARTH_KM, SUN_KELVIN } from './units'

/** How high the air is followed, kilometres: past it less than a millionth of it is left */
export const AIR_KM = 110
/** The bands the light is carried in: two of a shader's vectors */
export const AIR_BANDS = 8
const FROM_NM = 400
const BAND_NM = 40

// Every 10 nanometres from 400: the Sun's light above the air, W / m^2 / nm, and ozone's cross section, 1e-25 m^2
const SUNLIGHT = [
  1.72765, 1.73054, 1.6887, 1.61253, 1.91198, 2.03474, 2.02042, 2.02212, 1.93377, 1.95809, 1.91686, 1.8298, 1.8685, 1.8931, 1.85149, 1.8504,
  1.8341, 1.8345, 1.8147, 1.78158, 1.7533, 1.6965, 1.68194, 1.64654, 1.6048, 1.52143, 1.55622, 1.5113, 1.474, 1.4482, 1.41018, 1.36775
]
const OZONE = [
  0.01527, 0.02763, 0.0552, 0.08451, 0.1582, 0.2316, 0.3669, 0.4924, 0.7752, 0.9016, 1.48, 1.602, 2.139, 2.755, 3.091, 3.5,
  4.266, 4.672, 4.398, 4.701, 5.019, 4.305, 3.74, 3.215, 2.662, 2.238, 1.852, 1.473, 1.209, 0.9423, 0.7455, 0.6566
]
// Every KNOT_KM kilometres from the ground: the air's density, kg / m^3, and ozone's molecules, 1e18 / m^3
const KNOT_KM = 5
const DENSITY = [
  1.225, 0.73643, 0.41351, 0.19476, 0.08891, 0.040084, 0.01841, 0.0084634, 0.0039957, 0.0019663, 0.0010269, 0.0005681, 0.00030968, 0.00016321,
  0.000082829, 0.000039921, 0.000018458, 0.0000082196, 0.000003416, 0.000001393, 5.604e-7, 2.325e-7, 9.708e-8
]
const OZONE_HELD = [0.7, 0.575, 1.13, 2.65, 4.77, 4.28, 2.52, 1.4, 0.607, 0.22, 0.066, 0.02, 0.0073, 0.0022, 0.0005, 0, 0, 0, 0, 0, 0, 0, 0]
const AEROSOL_DEPTH = 0.13
const DOBSON_UNITS = 300
/** The air by its height, as the globe reads it: every `km` kilometres its density and its ozone (scripts/laws/air.mjs) */
export const AIR_KNOTS = { km: KNOT_KM, density: DENSITY, ozone: OZONE_HELD } as const
// The height the aerosol thins to 1/e by, kilometres
export const AEROSOL_KM = 1.2
// Kilometres of the air at the ground that weigh what the whole of it does: between two knots its logarithm goes straight
export const AIR_WHOLE = DENSITY.slice(1).reduce((sum, high, i) => sum + KNOT_KM * (DENSITY[i] - high) / Math.log(DENSITY[i] / high), 0) / DENSITY[0]
// Kilometres of its thickest ozone that hold what the whole layer does
const OZONE_MOST = Math.max(...OZONE_HELD)
const OZONE_WHOLE = OZONE_HELD.slice(1).reduce((sum, high, i) => sum + KNOT_KM * (OZONE_HELD[i] + high) / 2, 0) / OZONE_MOST
/** The share of a ray's light, in e's, that the air's molecules take on their whole height: the wavelength in microns */
const moleculesDepth = (micron: number) => {
  const square = micron * micron
  return 0.002152 * (1.0455996 - 341.29061 / square - 0.9023085 * square) / (1 + 0.0027059889 / square - 85.968563 * square)
}

// What a camera's picture shows of light of one wavelength, red, green and blue: its sensors answer round 600, 530 and 460
// nanometres, each over some 80, and what one takes of its neighbours' light is taken back off, as a camera does
const bell = (nm: number, middle: number, wide: number) => Math.exp(-0.5 * ((nm - middle) / wide) ** 2)
const sensed = (nm: number) => {
  const [r, g, b] = [bell(nm, 602, 32), bell(nm, 532, 36), bell(nm, 462, 30)]
  return [1.55 * r - 0.5 * g - 0.05 * b, -0.2 * r + 1.5 * g - 0.3 * b, -0.02 * r - 0.33 * g + 1.35 * b]
}

export interface AirBands {
  // What a kilometre takes out of each band: of the air at the ground by its molecules, by its aerosol there, and of the ozone
  // where it is thickest
  molecules: Float32Array
  aerosol: Float32Array
  ozone: Float32Array
  // Rows of the screen's red, green and blue, linear: how much each band, as bright as the Sun's, gives them. A row sums to 1
  seen: Float32Array
}

/** The air's numbers band by band: `air` and `ozone` are multiples of the Earth's own */
export function airBands (air: number, ozone: number): AirBands {
  const bands: AirBands = {
    molecules: new Float32Array(AIR_BANDS), aerosol: new Float32Array(AIR_BANDS), ozone: new Float32Array(AIR_BANDS), seen: new Float32Array(3 * AIR_BANDS)
  }
  const steps = BAND_NM / 10
  for (let band = 0; band < AIR_BANDS; band++) {
    let light = 0
    for (let k = 0; k < steps; k++) {
      const at = band * steps + k
      const nm = FROM_NM + 10 * at + 5
      const micron = nm / 1000
      // Weighed by the Sun's light there, so a band stands for what is in it
      light += SUNLIGHT[at]
      bands.molecules[band] += SUNLIGHT[at] * moleculesDepth(micron) / AIR_WHOLE * air
      bands.aerosol[band] += SUNLIGHT[at] * AEROSOL_DEPTH / AEROSOL_KM * (0.55 / micron) * air
      bands.ozone[band] += SUNLIGHT[at] * DOBSON_UNITS * 2.687e20 * OZONE[at] * 1e-25 / OZONE_WHOLE * ozone * air
      sensed(nm).forEach((share, row) => { bands.seen[row * AIR_BANDS + band] += SUNLIGHT[at] * share })
    }
    bands.molecules[band] /= light
    bands.aerosol[band] /= light
    bands.ozone[band] /= light
  }
  for (let row = 0; row < 3; row++) {
    let sum = 0
    for (let band = 0; band < AIR_BANDS; band++) sum += bands.seen[row * AIR_BANDS + band]
    for (let band = 0; band < AIR_BANDS; band++) bands.seen[row * AIR_BANDS + band] /= sum
  }
  return bands
}

/** What a camera multiplies its red, green and blue by to print a glowing body of so many kelvin white, its green left alone: 1 1 1 for the Sun */
export function whiteBalance (kelvin: number): readonly [number, number, number] {
  const glows = (nm: number, warm: number) => 1 / (Math.exp(1.438777e7 / (nm * warm)) - 1)
  const seen = [0, 0, 0]
  const suns = [0, 0, 0]
  SUNLIGHT.forEach((light, at) => {
    const nm = FROM_NM + 10 * at + 5
    const more = glows(nm, kelvin) / glows(nm, SUN_KELVIN)
    sensed(nm).forEach((share, row) => {
      suns[row] += light * share
      seen[row] += light * share * more
    })
  })
  const [red, green, blue] = seen.map((light, row) => light / suns[row])
  return [green / red, 1, green / blue]
}

/** The maps' sizes, texels: the sunlight left, the light thrown many times, the sky's by the Sun's cosine and by the height */
export const THROUGH_SIZE = [256, 64] as const
export const THROWN_SIZE = [64, 32] as const
export const SKY_SIZE = [128, 8] as const
// The highest the sky's light is asked for, kilometres: a cloud's top
const SKY_KM = 14

const float = (value: number) => value.toFixed(value % 1 === 0 ? 1 : 6)

// What every pass of the air shares: the air at a height, and the maps' places. A band's numbers go as the 2 columns of a
// mat2x4, whose sums, shares and quotients are taken part by part; `each` is the product taken so
const AIR = `
const float PI = 3.14159265358979;
const float GROUND = ${float(EARTH_KM)};
const float HIGH = ${float(AIR_KM)};
uniform mat2x4 u_molecules;
uniform mat2x4 u_aerosol;
uniform mat2x4 u_ozone;
// The share of the light an aerosol meets that it throws on, how far onward, and what the ground sends back of what
// falls on it, land and sea and cloud together
const float THROWS = 0.9;
const float ONWARD = 0.8;
const float SENT_BACK = 0.3;

mat2x4 each (mat2x4 a, mat2x4 b) { return matrixCompMult(a, b); }
mat2x4 left (mat2x4 depth) { return mat2x4(exp(-depth[0]), exp(-depth[1])); }

// Molecules, aerosol and ozone at a height, shares of their most
const vec2 KNOTS[${DENSITY.length}] = vec2[](${DENSITY.map((density, i) => `vec2(${float(Math.log(density / DENSITY[0]))}, ${float(OZONE_HELD[i] / OZONE_MOST)})`).join(', ')});
vec3 airAt (float high) {
  float at = clamp(high / ${float(KNOT_KM)}, 0.0, ${float(DENSITY.length - 1)} - 0.001);
  int below = int(at);
  vec2 held = mix(KNOTS[below], KNOTS[below + 1], at - float(below));
  return vec3(exp(held.x), exp(-high / ${float(AEROSOL_KM)}), held.y);
}
mat2x4 taken (vec3 air) { return u_molecules * air.x + u_aerosol * air.y + u_ozone * air.z; }

// The height a way \`along\` a ray that leaves \`high\` at the cosine \`up\` to the vertical, without the small difference of two
// great squares
float heightOn (float high, float up, float along) {
  float r = GROUND + high;
  float more = high * (high + 2.0 * GROUND) + along * (along + 2.0 * r * up);
  return more / (sqrt(max(GROUND * GROUND + more, 0.0)) + GROUND);
}
// How far a ray goes to the top of the air
float toTop (float high, float up) {
  float r = GROUND + high;
  float over = (HIGH - high) * (2.0 * GROUND + HIGH + high);
  float side = r * up;
  float root = sqrt(max(side * side + over, 0.0));
  return up > 0.0 ? over / (side + root) : root - side;
}
// How far it goes to the ground, or -1 where it passes over it
float toGround (float high, float up) {
  float r = GROUND + high;
  float under = high * (high + 2.0 * GROUND);
  float side = r * up;
  float root = side * side - under;
  return up < 0.0 && root >= 0.0 ? under / (-side + sqrt(root)) : -1.0;
}

// Where the map of the sunlight left holds a height and a cosine: by the way to the top, which bends as the horizon nears
// (Bruneton 2017)
vec2 throughPlace (float high, float up) {
  float tangent = sqrt(high * (high + 2.0 * GROUND));
  float most = sqrt(HIGH * (HIGH + 2.0 * GROUND));
  float least = HIGH - high;
  float x = clamp((toTop(high, up) - least) / (tangent + most - least), 0.0, 1.0);
  vec2 size = vec2(${THROUGH_SIZE.map(float).join(', ')});
  return (vec2(x, tangent / most) * (size - 1.0) + 0.5) / size;
}
`

// The two maps the later passes read, and the light at a place that has the Sun at a height
const MAPS = `
uniform sampler2D u_throughA;
uniform sampler2D u_throughB;
// The sunlight left at a height with the Sun at the cosine \`up\`: none under the horizon, and a share of the Sun's disc on it
mat2x4 sunLeft (float high, float up) {
  float r = GROUND + high;
  float seen = GROUND / r;
  float horizon = -sqrt(max(1.0 - seen * seen, 0.0));
  float disc = 0.004675 * seen;
  float share = smoothstep(-disc, disc, up - horizon);
  if (share <= 0.0) return mat2x4(0.0);
  vec2 at = throughPlace(high, up);
  return mat2x4(texture(u_throughA, at), texture(u_throughB, at)) * share;
}
float moleculesThrow (float turn) { return 3.0 / (16.0 * PI) * (1.0 + turn * turn); }
// Cornette and Shanks 1992
float aerosolThrows (float turn) {
  float g = ONWARD;
  return 3.0 / (8.0 * PI) * (1.0 - g * g) * (1.0 + turn * turn) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * turn, 1.5));
}
`
const THROWN = `
uniform sampler2D u_thrownA;
uniform sampler2D u_thrownB;
// The light thrown many times that reaches a place, for a unit of sunlight: over the Sun's cosine finest at the horizon
mat2x4 thrownAt (float high, float up) {
  vec2 size = vec2(${THROWN_SIZE.map(float).join(', ')});
  vec2 at = (vec2(0.5 + 0.5 * sign(up) * sqrt(abs(up)), sqrt(clamp(high / HIGH, 0.0, 1.0))) * (size - 1.0) + 0.5) / size;
  return mat2x4(texture(u_thrownA, at), texture(u_thrownB, at));
}
`

const HEAD = '#version 300 es\nprecision highp float;\n'
const OUT = 'layout(location = 0) out vec4 outA;\nlayout(location = 1) out vec4 outB;\n'

/** The sunlight left at a height, for each cosine of the Sun to the vertical */
export const THROUGH_FRAGMENT = `${HEAD}${AIR}${OUT}
void main () {
  vec2 size = vec2(${THROUGH_SIZE.map(float).join(', ')});
  vec2 at = (gl_FragCoord.xy - 0.5) / (size - 1.0);
  float most = sqrt(HIGH * (HIGH + 2.0 * GROUND));
  float tangent = at.y * most;
  float high = tangent * tangent / (sqrt(tangent * tangent + GROUND * GROUND) + GROUND);
  float least = HIGH - high;
  float far = least + at.x * (tangent + most - least);
  float up = far <= 0.0 ? 1.0 : clamp((most * most - tangent * tangent - far * far) / (2.0 * (GROUND + high) * far), -1.0, 1.0);
  mat2x4 depth = mat2x4(0.0);
  const int STEPS = 160;
  float stride = far / float(STEPS);
  for (int i = 0; i < STEPS; i++) depth += taken(airAt(max(heightOn(high, up, (float(i) + 0.5) * stride), 0.0))) * stride;
  mat2x4 through = left(depth);
  outA = through[0];
  outB = through[1];
}`

/** The light thrown many times, at a height for each cosine of the Sun */
export const THROWN_FRAGMENT = `${HEAD}${AIR}${MAPS}${OUT}
void main () {
  vec2 size = vec2(${THROWN_SIZE.map(float).join(', ')});
  vec2 at = (gl_FragCoord.xy - 0.5) / (size - 1.0);
  float side = 2.0 * at.x - 1.0;
  float up = side * abs(side);
  float high = at.y * at.y * HIGH;
  vec3 sun = vec3(sqrt(max(1.0 - up * up, 0.0)), up, 0.0);
  mat2x4 twice = mat2x4(0.0);
  mat2x4 again = mat2x4(0.0);
  const int ROUND = 8;
  const int STEPS = 24;
  for (int i = 0; i < ROUND * ROUND; i++) {
    float rise = 1.0 - 2.0 * (float(i % ROUND) + 0.5) / float(ROUND);
    float turn = 2.0 * PI * (float(i / ROUND) + 0.5) / float(ROUND);
    float flat_ = sqrt(1.0 - rise * rise);
    vec3 way = vec3(flat_ * cos(turn), rise, flat_ * sin(turn));
    float down = toGround(high, rise);
    float far = down >= 0.0 ? down : toTop(high, rise);
    mat2x4 seen = mat2x4(vec4(1.0), vec4(1.0));
    float before = 0.0;
    for (int k = 0; k < STEPS; k++) {
      // Closer together near the place it starts from
      float next = float(k + 1) / float(STEPS);
      float after = far * next * next;
      float along = 0.5 * (before + after);
      float stride = after - before;
      before = after;
      float h = max(heightOn(high, rise, along), 0.0);
      float cosine = ((GROUND + high) * up + along * dot(way, sun)) / (GROUND + h);
      vec3 air = airAt(h);
      mat2x4 gone = taken(air);
      mat2x4 threw = u_molecules * air.x + u_aerosol * (air.y * THROWS);
      mat2x4 kept = left(gone * stride);
      mat2x4 gained = each(seen, each(threw, (mat2x4(vec4(1.0), vec4(1.0)) - kept) / (gone + mat2x4(vec4(1e-9), vec4(1e-9)))));
      twice += each(gained, sunLeft(h, cosine)) / (4.0 * PI);
      again += gained;
      seen = each(seen, kept);
    }
    if (down >= 0.0) {
      float cosine = ((GROUND + high) * up + down * dot(way, sun)) / GROUND;
      twice += each(seen, sunLeft(0.0, cosine)) * (max(cosine, 0.0) * SENT_BACK / PI);
    }
  }
  float share = 1.0 / float(ROUND * ROUND);
  mat2x4 whole = twice * share / (mat2x4(vec4(1.0), vec4(1.0)) - again * share);
  outA = whole[0];
  outB = whole[1];
}`

/** What the whole sky over a height lays on a level place there, for each cosine of the Sun: at 9 kilometres two thirds of the air lie under it */
export const SKY_FRAGMENT = `${HEAD}${AIR}${MAPS}${THROWN}${OUT}
void main () {
  float side = 2.0 * (gl_FragCoord.x - 0.5) / ${float(SKY_SIZE[0] - 1)} - 1.0;
  float up = side * abs(side);
  float stands = (gl_FragCoord.y - 0.5) * ${float(SKY_KM / (SKY_SIZE[1] - 1))};
  vec3 sun = vec3(sqrt(max(1.0 - up * up, 0.0)), up, 0.0);
  mat2x4 sum = mat2x4(0.0);
  const int RISES = 8;
  const int TURNS = 16;
  const int STEPS = 24;
  for (int i = 0; i < RISES * TURNS; i++) {
    float rise = (float(i % RISES) + 0.5) / float(RISES);
    float turn = 2.0 * PI * (float(i / RISES) + 0.5) / float(TURNS);
    float flat_ = sqrt(1.0 - rise * rise);
    vec3 way = vec3(flat_ * cos(turn), rise, flat_ * sin(turn));
    float bent = dot(way, sun);
    float far = toTop(stands, rise);
    mat2x4 seen = mat2x4(vec4(1.0), vec4(1.0));
    float before = 0.0;
    for (int k = 0; k < STEPS; k++) {
      float next = float(k + 1) / float(STEPS);
      float after = far * next * next;
      float along = 0.5 * (before + after);
      float stride = after - before;
      before = after;
      float h = max(heightOn(stands, rise, along), 0.0);
      float cosine = ((GROUND + stands) * up + along * bent) / (GROUND + h);
      vec3 air = airAt(h);
      mat2x4 gone = taken(air);
      mat2x4 light = each(u_molecules * (air.x * moleculesThrow(bent)) + u_aerosol * (air.y * THROWS * aerosolThrows(bent)), sunLeft(h, cosine)) +
        each(u_molecules * air.x + u_aerosol * (air.y * THROWS), thrownAt(h, cosine));
      mat2x4 kept = left(gone * stride);
      sum += each(seen, each(light, (mat2x4(vec4(1.0), vec4(1.0)) - kept) / (gone + mat2x4(vec4(1e-9), vec4(1e-9))))) * rise;
      seen = each(seen, kept);
    }
  }
  sum *= 2.0 * PI / float(RISES * TURNS);
  outA = sum[0];
  outB = sum[1];
}`

/**
 * What a globe's shader asks of the air, seen from far off along parallel rays: `airOver` follows the ray that passes `near`
 * kilometres from the Earth's middle on the side `side` of it, down to the height `floor_` where it meets that (0 the ground,
 * more a cloud's top), gives back the light it gathers for a unit of sunlight and leaves in `through` the share of what lies
 * behind it that is left. A camera anywhere above the air sees the same along each of its own rays. `u_sky` is read by skyOn.
 */
export const AIR_GLSL = `${AIR}${MAPS}${THROWN}
uniform sampler2D u_skyA;
uniform sampler2D u_skyB;
// The sky's light on a level place high km up with the Sun at the cosine up there
mat2x4 skyOn (float high, float up) {
  vec2 size = vec2(${SKY_SIZE.map(float).join(', ')});
  vec2 at = (vec2(0.5 + 0.5 * sign(up) * sqrt(abs(up)), clamp(high / ${float(SKY_KM)}, 0.0, 1.0)) * (size - 1.0) + 0.5) / size;
  return mat2x4(texture(u_skyA, at), texture(u_skyB, at));
}
const int AIR_STEPS = 28;
mat2x4 airOver (float near, vec2 side, vec3 sun, float floor_, out mat2x4 through) {
  mat2x4 light = mat2x4(0.0);
  through = mat2x4(vec4(1.0), vec4(1.0));
  if (near >= GROUND + HIGH) return light;
  bool lands = near < GROUND + floor_;
  float lowest = lands ? floor_ : near - GROUND;
  float thrownA = moleculesThrow(-sun.z);
  float thrownD = aerosolThrows(-sun.z);
  // The ray comes down through the air to the ground or to its lowest place, and from there up and out behind the Earth's
  // edge. Its pieces are even in the root of the height over that place, which is close to even along a grazing ray
  float before = sqrt(max((HIGH + GROUND - near) * (HIGH + GROUND + near), 0.0));
  int pieces = lands ? AIR_STEPS : 2 * AIR_STEPS;
  for (int i = 0; i < pieces; i++) {
    float t = float(AIR_STEPS - 1 - i) / float(AIR_STEPS);
    float high = lowest + (HIGH - lowest) * t * t;
    float after = sign(t) * sqrt(max((GROUND + high - near) * (GROUND + high + near), 0.0));
    if (lands && i == AIR_STEPS - 1) after = sqrt((GROUND + floor_ - near) * (GROUND + floor_ + near));
    float z = 0.5 * (before + after);
    float stride = before - after;
    before = after;
    float r = sqrt(near * near + z * z);
    float h = max(((near - GROUND) * (near + GROUND) + z * z) / (r + GROUND), 0.0);
    float up = (near * dot(side, sun.xy) + z * sun.z) / r;
    vec3 air = airAt(h);
    mat2x4 gone = taken(air);
    mat2x4 kept = left(gone * stride);
    mat2x4 threw = each(u_molecules * (air.x * thrownA) + u_aerosol * (air.y * THROWS * thrownD), sunLeft(h, up)) +
      each(u_molecules * air.x + u_aerosol * (air.y * THROWS), thrownAt(h, up));
    light += each(through, each(threw, (mat2x4(vec4(1.0), vec4(1.0)) - kept) / (gone + mat2x4(vec4(1e-9), vec4(1e-9)))));
    through = each(through, kept);
  }
  return light;
}
`
