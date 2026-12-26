// The sea of a film's globe (film_globe.ts): the sun and the sky its waves throw back, over the colour the map gives its water.
// The globe's shader asks `seaSends` for it where the map of the water says there is any (globe_shader.ts).
//
// - Water is a mirror (Fresnel's law), and the wind breaks it into small ones: their slopes are spread as a bell, a slope's mean
//   square 0.003 + 0.00512 of the wind in metres a second (Cox and Munk 1954, "Measurement of the roughness of the sea surface
//   from photographs of the sun's glitter", the clean sea, along the wind and across it together). A pixel holds them all, so what
//   it sees of the sun is the share of them that stand to throw it into the camera: the glitter's road.
// - Waves hide one another from a low sun and from a camera near the horizon (Smith 1967, by Walter and others' 2007 fit for
//   slopes spread so): without it a low sea would send back more light than falls on it. What they stand in the way of they mirror
//   on: a sea that took no light would send back all of it (scripts/laws/sea.mjs).
// - The wind is not one over a sea: gusts, cells and rolls of the air roughen it by patches, whose glitter a camera sees as dull and
//   bright ones. Between two places r apart it parts as the cube root of r (the middle scales' k^-5/3 law, Nastrom and Gage 1985;
//   over the sea the satellites that measure its wind find a power from a third to a half, King, Vogelzang and Stoffelen 2015), by a
//   sixth of itself over 10 km, which is taken: their winds end at 50. Five octaves of a noise fixed to the world, from 20 km down
//   to a kilometre, lie over the map's own wind (`gusty`).
// - The sky is mirrored in the slopes the camera sees, more of those that lean toward it the nearer the horizon: three rays, at
//   the mean and the spread of these slopes, each followed up through the air in six steps. Against 400 slopes and 40 steps they
//   are off by half a level of 255 in the mean and 8 at most, beside a low sun; four rays of eight steps by 0.3 and 5, for half as
//   much time again.
// - Foam whitens 2.95e-6 of the sea times the wind to 3.52 (Monahan and O'Muircheartaigh 1980) and throws back 0.22 of what
//   falls on it (Koepke 1984).
//
// Left out, all taken by the operator's standing word of 09.12.2026 on 26.12.2026:
// - which way the wind blows. The slopes along it are steeper than those across by a sixth at 7 m/s, so the road is as much wider one
//   way than the other; it holds at every wind, nearest at a weak one. No knob tells the direction, and with one the law would cost
//   nothing more;
// - the clouds in the sky it mirrors: the sea throws back a clear one. It is off under and beside a thick cloud, by the few
//   hundredths of the light a sea mirrors by day and by up to a third of it near the horizon. Followed, each of the three rays would
//   go through the clouds' volume, three times what a pixel of cloud costs;
// - the sums over the sky and over the light thrown from wave to wave, short as told above: against rays followed over the waves the
//   sun's share comes out 3 to 6 hundredths of itself low under 15 degrees, and one to three over 30.

/** The world's water: the picture that tells it, red where there is water, its piece's sides, degrees (west, south, east, north),
 *  and the wind its waves go by, metres a second, of which the picture's green is the share that blows over a place: all of it
 *  over a white one */
export interface GlobeSea {
  picture: ImageBitmap
  box: readonly [number, number, number, number]
  wind: number
}

export const SEA_GLSL = `
uniform sampler2D u_water;    // how much of a place is water, and what share of the wind blows over it
uniform vec4 u_waterBox;      // its piece's corners' u and v on the whole map; empty without a sea
uniform float u_wind;         // the wind, m/s
// The wind at \`place\`, a unit of the world, where the map has \`wind\` of it and a pixel holds \`wide\` kilometres of the sea
float gusty (vec3 place, float wind, float wide) {
  float more = 0.0;
  float size = 20.0;
  for (int i = 0; i < 5; i++) {
    float kept = 1.0 - smoothstep(0.25, 0.75, wide / size);
    if (kept <= 0.0) break;
    vec3 at = place * (GROUND / size);
    vec3 cell = floor(at);
    vec3 in_ = at - cell;
    in_ = in_ * in_ * (3.0 - 2.0 * in_);
    float noise = 0.0;
    for (int k = 0; k < 8; k++) {
      ivec3 corner = ivec3(k & 1, (k >> 1) & 1, k >> 2);
      // Jarzynski and Olano 2020, "Hash functions for GPU rendering", pcg3d
      uvec3 v = uvec3(ivec3(cell) + corner) * 1664525u + 1013904223u;
      v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
      v ^= v >> 16u;
      v.x += v.y * v.z;
      vec3 share = mix(1.0 - in_, in_, vec3(corner));
      noise += (float(v.x >> 8u) / 8388608.0 - 1.0) * share.x * share.y * share.z;
    }
    // The noise's own spread is 0.37
    more += noise * kept * pow(size / 10.0, 1.0 / 3.0);
    size *= 0.5;
  }
  return max(wind * (1.0 + 0.07 / 0.37 * more), 0.2);
}
// The share of the light water mirrors at the cosine \`turn\` to its surface's normal
float mirrored (float turn) {
  float g = sqrt(1.34 * 1.34 - 1.0 + turn * turn);
  float a = (g - turn) / (g + turn);
  float b = (turn * (g + turn) - 1.0) / (turn * (g - turn) + 1.0);
  return 0.5 * a * a * (1.0 + b * b);
}
// How much of a ray at the cosine \`up\` to the vertical the waves stand in the way of, times that cosine: \`steep\` is the root of
// the slopes' mean square
float hidden (float up, float steep) {
  float flat_ = steep * sqrt(max(1.0 - up * up, 1e-6));
  float a = up / flat_;
  return a < 1.6 ? flat_ * (1.0 - 1.259 * a + 0.396 * a * a) / (3.535 + 2.181 * a) : 0.0;
}
// How many of the slopes stand to throw the light of \`sun\` toward \`way\`, times the share of it they mirror
float thrownBy (vec3 up, vec3 way, vec3 sun, float square) {
  vec3 halfway = normalize(way + sun);
  float level = max(dot(halfway, up), 1e-3);
  float cosine = level * level;
  return mirrored(max(dot(halfway, sun), 0.0)) * exp((1.0 - 1.0 / cosine) / square) / (square * cosine * cosine);
}
// The mean and the spread of the slopes toward the camera of the water it sees, at the cosine \`rise\` to the vertical
vec2 seenSlopes (float rise, float wind) {
  float spread = sqrt(0.5 * (0.003 + 0.00512 * wind));
  float k = rise / sqrt(max(1.0 - rise * rise, 1e-6)) / spread;
  // A slope is seen by how far it leans toward the camera, and none that leans away past its ray
  float bell = 0.39894228 * exp(-0.5 * min(k * k, 160.0));
  float t = 1.0 / (1.0 + 0.2316419 * k);
  float under = 1.0 - bell * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  float seen = k * under + bell;
  float mean = under / seen;
  return vec2(mean, sqrt(max((k * under + 2.0 * bell) / seen - mean * mean, 0.0))) * spread;
}
// The sun's light the waves send toward the camera, for a unit of it on level water and as a matte surface's times pi
float glitter (vec3 up, vec3 toward, vec3 sun, float wind) {
  float square = 0.003 + 0.00512 * wind;
  float steep = sqrt(square);
  float rise = max(dot(up, toward), 1e-3);
  float high = max(dot(up, sun), 1e-4);
  float before = high + hidden(high, steep);
  float after = rise + hidden(rise, steep);
  float free = 1.0 / (before / high + after / rise - 1.0);
  float lit = high / before;
  float once = thrownBy(up, toward, sun, square);
  // What a wave stands in the way of, and what the first one threw down toward the sea, the next waves mirror on, each leaning as
  // those do that such a ray meets, until it gets out: the sum of all the times it meets one
  float out_ = rise / after;
  float again = mirrored(min(rise + seenSlopes(rise, wind).x, 1.0));
  again *= out_ / (1.0 - again * (1.0 - out_));
  float later = once * max(lit - free, 0.0) + thrownBy(up, toward - 2.0 * rise * up, sun, square) * lit;
  return (once * free + later * again) / (4.0 * rise * high);
}
// The sky's light from the direction at the cosine \`rise\` to the vertical and \`bent\` to the sun, itself at \`high\`: the air's, for a
// unit of sunlight
mat2x4 skyFrom (float rise, float bent, float high) {
  mat2x4 light = mat2x4(0.0);
  mat2x4 through = mat2x4(vec4(1.0), vec4(1.0));
  float far = toTop(0.0, rise);
  float thrownA = moleculesThrow(bent);
  float thrownD = aerosolThrows(bent);
  float before = 0.0;
  const int STEPS = 6;
  for (int k = 0; k < STEPS; k++) {
    float next = float(k + 1) / float(STEPS);
    float after = far * next * next;
    float along = 0.5 * (before + after);
    float stride = after - before;
    before = after;
    float h = max(heightOn(0.0, rise, along), 0.0);
    float cosine = (GROUND * high + along * bent) / (GROUND + h);
    vec3 air = airAt(h);
    mat2x4 gone = taken(air);
    mat2x4 kept = left(gone * stride);
    mat2x4 threw = each(u_molecules * (air.x * thrownA) + u_aerosol * (air.y * THROWS * thrownD), sunLeft(h, cosine)) +
      each(u_molecules * air.x + u_aerosol * (air.y * THROWS), thrownAt(h, cosine));
    light += each(through, each(threw, (mat2x4(vec4(1.0), vec4(1.0)) - kept) / (gone + mat2x4(vec4(1e-9), vec4(1e-9)))));
    through = each(through, kept);
  }
  return light;
}
// The light level water sends toward the camera off its waves, for a unit of sunlight and as a matte surface's times pi:
// \`up\` the vertical there, \`toward\` the camera and \`sun\` the sun, units along the camera's directions; \`direct\` what of the
// sunlight reaches the place, \`sky\` what the whole sky lays on it and \`wind\` the wind there
mat2x4 seaSends (vec3 up, vec3 toward, vec3 sun, mat2x4 direct, mat2x4 sky, float wind) {
  float high = dot(up, sun);
  float rise = max(dot(up, toward), 1e-3);
  mat2x4 sent = (direct + sky) * (0.22 * 2.95e-6 * pow(wind, 3.52));
  if (high > 0.0) sent += direct * glitter(up, toward, sun, wind);
  vec3 across = cross(up, toward);
  across = dot(across, across) > 1e-8 ? normalize(across) : normalize(cross(up, abs(up.x) < 0.7 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
  vec3 ahead = cross(across, up);
  vec2 slope = seenSlopes(rise, wind);
  float side = sqrt(0.5 * (0.003 + 0.00512 * wind));
  // Three places whose mean, and spread both ways, are the slopes' own
  for (int i = 0; i < 3; i++) {
    float along = slope.x + slope.y * (i == 0 ? 1.41421356 : -0.70710678);
    vec3 facet = normalize(up + ahead * along + across * (side * 1.22474487 * float(i == 0 ? 0 : 2 * i - 3)));
    float turn = max(dot(facet, toward), 0.0);
    vec3 way = 2.0 * turn * facet - toward;
    // One thrown down meets the next wave, which throws it on
    float climbs = dot(way, up);
    way += up * (2.0 * max(-climbs, 0.0));
    sent += skyFrom(max(abs(climbs), 0.01), dot(way, sun), high) * (mirrored(turn) * PI / 3.0);
  }
  return sent;
}
`
