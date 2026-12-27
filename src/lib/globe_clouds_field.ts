// What of the clouds stands over a place of a film's globe (globe_clouds.ts), for every shader that asks: the maps, laid in two
// layers (globe_clouds_lay.ts), and under the maps' own pixel the shape that goes on by the noise (globe_clouds_noise.ts).
//
// - A layer is a field of columns: an even top, and how far each column stands over it or under it, as the maps measured it; a foot
//   they share; and how thick the column is to light. The lower layer is heaps and sheets of droplets, the higher one, over
//   LAYERS_PART, a veil or a deck of ice.
// - The noise is only what is finer than the maps' pixel, and it is as strong as the maps' own finest waves tell: a cloud's shape
//   changes with distance as the wind's speed does, by the 5/3 law, so the waves the pixel cannot hold have UNDER_PIXEL of what
//   those of one to four pixels have. A level sheet stays level, a field of heaps goes on in smaller ones.
// - It moves a column's top and with it the thickness, which goes as the depth's 5/3 power in a cloud whose water condenses as the
//   air climbs; it is told by the place in all three directions, so a heap's sides are as rough as its crown.
import { NOISE_SIZE, NOISE_SPREAD, NOISE_WAVES } from './globe_clouds_noise'

/** The optical thickness a white place of the clouds' picture stands for, the height a full colour of their heights does and the most
 *  a column's top stands over its layer's even one or under it, kilometres */
export const CLOUD_THICKEST = 150
export const CLOUD_KM = 16
export const CLOUD_LIFT = 1.5
/** The noise's longest wave, in pixels of the clouds' picture: where the picture itself no longer holds one */
export const NOISE_PIXELS = 2.2
// The finer block is so many times finer than the first, turned against it, so the two never repeat together
const FINER = 2.618
/** The root of what the waves too short for a pixel hold of the spread of those one to four pixels long: each octave has 2^(-2/3) of
 *  the one before, so 0.63^2 / (1 - 0.63) over 1 + 0.63 */
export const UNDER_PIXEL = 0.81

export const FIELD_GLSL = `
// Red how thick the clouds are to light, green the share of it in the higher layer, blue how far the top of the layer that has the
// more of it stands over that layer's even one: the root of it, a half for none
uniform sampler2D u_cloud;
// The lower layer and the higher one: the even top and the foot, km, the thickness round here as ln(1 + t), and how far the shape
// too fine for the picture moves a top, km
uniform highp sampler2DArray u_cloudLaid;
uniform highp sampler3D u_cloudNoise;
uniform vec4 u_cloudBox;        // the pictures' corners' u and v on the whole map; empty without clouds
uniform vec4 u_cloudGrid;       // km a pixel of u_cloud, of u_cloudLaid, of u_cloudShade; and how strong the shape under the picture is
bool cloudy () { return u_cloudBox.z > u_cloudBox.x; }
const float CLOUD_LN = ${Math.log(1 + CLOUD_THICKEST).toFixed(6)};
const float NOISE_FINER = ${FINER};
// Where the pictures hold a place of the world, a unit from its middle, and the kilometres one of their sides is there
vec2 cloudPlace (vec3 up) {
  return (vec2(atan(up.y, up.x) / (2.0 * PI) + 0.5, 0.5 - atan(up.z, length(up.xy)) / PI) - u_cloudBox.xy) / (u_cloudBox.zw - u_cloudBox.xy);
}
vec2 cloudSides (vec3 up) {
  return (u_cloudBox.zw - u_cloudBox.xy) * vec2(2.0 * length(up.xy), 1.0) * PI * GROUND;
}
// The clouds thin out over the last fiftieth of their pictures' side
float cloudEdge (vec2 at) {
  vec2 edge = min(at, 1.0 - at);
  return smoothstep(0.0, 0.02, min(u_cloudBox.z - u_cloudBox.x > 0.999 ? 1.0 : edge.x, edge.y));
}
float cloudLevel (float wide, float grid) { return max(log2(wide / grid), 0.0); }
// A column's thickness, the higher layer's share of it and how far its top stands over the even one, km. Where a pixel is finer than
// the picture's own it is read by a cubic's weights, so the picture's grid does not show
vec3 cloudRead (vec2 at, float wide) {
  float level = cloudLevel(wide, u_cloudGrid.x);
  vec3 found;
  if (level > 0.7) {
    found = textureLod(u_cloud, at, level).rgb;
  } else {
    vec2 size = vec2(textureSize(u_cloud, 0));
    vec2 p = at * size - 0.5;
    vec2 f = fract(p);
    p -= f;
    vec2 a = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
    vec2 b = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
    vec2 d = f * f * f / 6.0;
    vec2 g0 = a + b, g1 = 1.0 - g0;
    vec2 p0 = (p - 0.5 + b / g0) / size, p1 = (p + 1.5 + d / g1) / size;
    found = g0.y * (g0.x * textureLod(u_cloud, p0, 0.0).rgb + g1.x * textureLod(u_cloud, vec2(p1.x, p0.y), 0.0).rgb)
      + g1.y * (g0.x * textureLod(u_cloud, vec2(p0.x, p1.y), 0.0).rgb + g1.x * textureLod(u_cloud, p1, 0.0).rgb);
  }
  float lift = found.b * (255.0 / 127.0) - 1.0;
  return vec3(exp(found.r * CLOUD_LN) - 1.0, found.g, ${CLOUD_LIFT.toFixed(2)} * lift * abs(lift));
}
vec4 cloudLaid (vec2 at, float layer, float wide) { return textureLod(u_cloudLaid, vec3(at, layer), cloudLevel(wide, u_cloudGrid.y)); }
// The noise at a place of the world, km, read at a pixel wide km wide: two blocks, the finer as much weaker as its waves are shorter
float cloudNoise (vec3 p, float wide) {
  float side = ${(NOISE_WAVES * NOISE_PIXELS).toFixed(2)} * u_cloudGrid.x;
  float level = log2(wide * ${NOISE_SIZE}.0 / side);
  float one = textureLod(u_cloudNoise, p / side, max(level, 0.0)).r - 0.5;
  float two = textureLod(u_cloudNoise, p.yzx * (NOISE_FINER / side) + 0.37, max(level + ${Math.log2(FINER).toFixed(4)}, 0.0)).r - 0.5;
  return (one + ${FINER ** (-1 / 3)} * two) * ${(NOISE_SPREAD / Math.hypot(1, FINER ** (-1 / 3))).toFixed(5)};
}
// The height that parts the layers, km: the lower one stands under it whole, the higher one over it
const float LAYERS_PART = 6.0;

struct Heap {
  float top;    // km: nothing of it stands higher
  float foot;
  float thick;  // to light, straight down
  float drawn;  // how much of a veil it is, 0 a heap
  float holds;  // the thickness of a kilometre of it at the place asked for
  float over;   // and how much of it stands over that place
};
// How a heap's thickness lies over its height: even, and thinning out over its crown, a share of it, where dry air is stirred in
Heap heapOf (float top, float foot, float thick, float crown, float drawn, float high) {
  float deep = max(top - foot, 0.02);
  float under = (top - high) / deep;
  float dense = thick / (1.0 - 0.5 * crown);
  return Heap(top, foot, thick, drawn, under > 1.0 ? 0.0 : dense / deep * clamp(under / crown, 0.0, 1.0),
    dense * (under < crown ? 0.5 * pow(max(under, 0.0), 2.0) / crown : min(under, 1.0) - 0.5 * crown));
}
// The layer at the height of the place p, km from the world's middle, for a pixel wide km wide: p's own height tells the noise
Heap heapAt (vec3 p, vec3 up, float high, float wide) {
  vec2 at = cloudPlace(up);
  bool higher = high > LAYERS_PART;
  float ground_ = higher ? LAYERS_PART : 0.1;
  vec4 laid = cloudLaid(at, higher ? 1.0 : 0.0, wide);
  if (laid.z < 0.01) return heapOf(ground_, ground_, 0.0, 0.5, 0.0, high);
  vec3 map = cloudRead(at, wide);
  float whose = higher ? map.y : 1.0 - map.y;
  // A layer thins to nothing before it is left out, or its last hundredth would end in an edge where a low glance goes far through it
  float thick = map.x * whose * cloudEdge(at) * smoothstep(0.01, 0.04, laid.z);
  if (thick < 0.005) return heapOf(laid.y, laid.y, 0.0, 0.5, 0.0, high);
  // The picture tells the lift of the layer that has the more of the column
  float deep = max(laid.x - laid.y, 0.05);
  float fine = u_cloudGrid.w * laid.w * cloudNoise(p, wide);
  float top = max(laid.x + map.z * smoothstep(0.35, 0.65, whose) + fine, laid.y + 0.05);
  thick *= clamp(1.0 + 1.6667 * fine / deep, 0.05, 3.0);
  float drawn = higher ? 1.0 - smoothstep(2.5, 5.0, exp(laid.z) - 1.0) : 0.0;
  return heapOf(top, laid.y, thick, higher ? mix(0.7, 0.9, drawn) : 0.45, drawn, high);
}
`
