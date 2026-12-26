// The shadows of a film's clouds (globe_clouds.ts), along the sun's own way: at 2 degrees a cloud a kilometre high shades 29 kilometres.
//
// - The lower layer's far shadow is a map over the clouds' piece of the world: how high a place must stand there to see the sun over
//   every heap between them. A heap at a distance shades up to the height its top is at, less the climb of the ray on the way, the
//   ground's roundness in it (`climbs`). The map is laid by doubling: each pass takes what the pass before found a step away, twice as
//   far as its own step, so SHADE_PASSES passes reach 2^SHADE_PASSES steps. Its second number is how far off the heap stands, for the
//   sun's disc, half a degree wide, blurs a shadow's edge the more the farther it falls; its third how thick the heap is, for a thin one
//   lets most of the sun through. Between a heap and bare ground it is read halfway, so its texels do not show as steps.
// - What the lower layer throws on toward the ground lands under it, wherever its shadow lies: it is the layer's over the place itself.
// - A place under the clouds' foot sees the sun under them: its ray is followed to the height of the foot first.
// - The higher layer lets light through by its thickness along the ray, which at a low sun crosses it for tens of kilometres.
// The shadows near by, of a heap on itself and its neighbours, are followed at the pixel (globe_clouds_low.ts).
import { FIELD_GLSL } from './globe_clouds_field'

/** Doublings of the shadow map: 2^9 steps of a kilometre, past where the ray of a sun on the horizon leaves the lower layer */
export const SHADE_PASSES = 9
/** Steps of the map a pixel's own march covers, left out of the map's answer there */
export const SHADE_NEAR = 4
// Cuts of the sun's way through the higher layer
const VEIL_CUTS = 20
const LEAVE = 0.06

/** How far the sun's rays have come, and how high, over the round ground */
export const CLIMB_GLSL = `
// The ground's angle to a place far km toward the sun, from one where the sun's height has the tangent steep: how much of the
// Earth's radius, and of a height there, the sun's ray has climbed on the way
float climbs (float far, float steep) {
  float turn = far / GROUND;
  float half_ = sin(0.5 * turn);
  return 2.0 * half_ * half_ + steep * sin(turn);
}
// How far toward the sun its ray from high km climbs to to km
float climbsTo (float high, float to, float steep) {
  float share = max(to - high, 0.0) / (GROUND + to);
  return GROUND * 2.0 * share / max(steep + sqrt(steep * steep + 2.0 * share), 1e-6);
}
vec3 towardSun (vec3 up, vec3 sun, out float steep) {
  float rise = dot(up, sun);
  vec3 level = sun - up * rise;
  float flat_ = max(length(level), 1e-3);
  steep = rise / flat_;
  return level / flat_;
}
vec3 walked (vec3 up, vec3 level, float far) {
  float turn = far / GROUND;
  return up * cos(turn) + level * sin(turn);
}
`

const HEAD = '#version 300 es\nprecision highp float;\nconst float PI = 3.14159265358979;\n'
const PLACE = `
uniform vec2 u_size;
uniform vec3 u_sun;
out vec4 outColor;
vec3 placeAt (vec2 at) {
  vec2 whole = mix(u_cloudBox.xy, u_cloudBox.zw, at);
  float east = (whole.x - 0.5) * 2.0 * PI;
  float north = (0.5 - whole.y) * PI;
  return vec3(cos(north) * vec2(cos(east), sin(east)), sin(north));
}`

/** The shadow map's first pass: the heaps' own tops */
export const tallFragment = (ground: string) => `${HEAD}const float GROUND = ${ground};${FIELD_GLSL}${PLACE}
void main () {
  vec3 up = placeAt(gl_FragCoord.xy / u_size);
  vec4 laid = cloudLaid(gl_FragCoord.xy / u_size, 0.0, 0.0);
  Heap heap = heapAt(up * (GROUND + mix(laid.y, laid.x, 0.5)), up, 1.0, u_cloudGrid.z);
  // Thin cloud shades from lower down; where there is none stands as far under the ground as a top stands over it, so the edge of a shadow,
  // read between the two, lies halfway
  float tall = mix(heap.foot, heap.top, smoothstep(0.3, 3.0, heap.thick));
  outColor = vec4(mix(-laid.x, tall, smoothstep(0.05, 0.5, heap.thick)), 0.0, heap.thick, 1.0);
}`

/** One doubling of it */
export const doubleFragment = (ground: string) => `${HEAD}const float GROUND = ${ground};${FIELD_GLSL}${CLIMB_GLSL}${PLACE}
uniform sampler2D u_cloudShade;
uniform float u_far;
void main () {
  vec2 at = gl_FragCoord.xy / u_size;
  vec4 here = texture(u_cloudShade, at);
  vec3 up = placeAt(at);
  float steep;
  vec3 level = towardSun(up, u_sun, steep);
  vec2 there = cloudPlace(walked(up, level, u_far));
  if (there == clamp(there, 0.0, 1.0)) {
    vec3 found = texture(u_cloudShade, there).rgb;
    float climb = climbs(u_far, steep);
    float high = found.r * (1.0 - climb) - GROUND * climb;
    if (high > here.r) here.rgb = vec3(high, found.g + u_far, found.b);
  }
  outColor = here;
}`

export const SHADE_GLSL = `${CLIMB_GLSL}
uniform sampler2D u_cloudShade; // how high a place must stand to see the sun over the lower layer, km, how far off what hides it stands and how thick it is
// The share of the sun that comes over the lower layer's heaps and straight through them from near km on, to a place high km up; and the
// share the layer over the place throws on down to it
vec2 lowerShade (vec3 up, float high, float near, vec3 level, float steep, float rise) {
  vec4 laid = cloudLaid(cloudPlace(up), 0.0, 3.0);
  float sun = max(rise, 0.02);
  float over = high < laid.y ? exp(laid.z) - 1.0 : 0.0;
  float down = over > 0.005 ? max(1.0 - cloudBack(over, sun) - exp(-CLOUD_TURNS * over / sun), 0.0) : 0.0;
  float far = max(near, high < laid.y ? climbsTo(high, laid.y, steep) : 0.0);
  float climb = climbs(far, steep);
  float there = (high + GROUND * climb) / max(1.0 - climb, 1e-3);
  vec2 at = cloudPlace(walked(up, level, far));
  if (at != clamp(at, 0.0, 1.0)) return vec2(1.0, down);
  vec3 shade = textureLod(u_cloudShade, at, 0.0).rgb;
  // The map holds a top to some tens of metres: a level sheet would shade itself in rings without the leave of LEAVE km
  float soft = 0.05 + 0.0047 * (shade.g + far) + 0.5 * u_cloudGrid.z * abs(steep);
  return vec2(mix(exp(-CLOUD_TURNS * shade.b / sun), 1.0, smoothstep(-soft, soft, there - shade.r + ${LEAVE})), down);
}
// The higher layer's thickness between a place high km up and the sun, from near km on. The ray is followed through it to its very
// end, at a low sun hundreds of kilometres
float higherSlant (vec3 up, float high, float near, vec3 level, float steep) {
  float in_ = max(near, climbsTo(high, LAYERS_PART + 0.5, steep));
  float out_ = max(climbsTo(high, 12.5, steep), in_ + 0.1);
  float slant = 0.0;
  float reach = out_ - in_;
  for (int i = 0; i < ${VEIL_CUTS}; i++) {
    // Shorter near the place, where it is seen how it stands
    float from = float(i) / ${VEIL_CUTS}.0, to = float(i + 1) / ${VEIL_CUTS}.0;
    float far = in_ + reach * 0.5 * (from * from + to * to);
    float cut = reach * (to * to - from * from);
    vec3 there = walked(up, level, far);
    vec2 at = cloudPlace(there);
    if (at != clamp(at, 0.0, 1.0)) break;
    float climb = climbs(far, steep);
    float stands = (high + GROUND * climb) / max(1.0 - climb, 1e-3);
    vec4 tall = cloudLaid(at, 1.0, cut);
    if (tall.z < 0.01) continue;
    float foot = max(min(tall.y, tall.x - 0.8), LAYERS_PART);
    // How much of the cut lies in it, its own climb smoothed over
    float soft = 0.15 + 0.5 * cut * (abs(steep) + cut / GROUND);
    float held = smoothstep(foot - soft, foot + soft, stands) * (1.0 - smoothstep(tall.x - soft - 0.3, tall.x + soft - 0.3, stands));
    float all = (exp(tall.z) - 1.0) * cloudEdge(at);
    slant += held * all / (tall.x - foot) * cut * sqrt(1.0 + steep * steep);
  }
  return slant;
}
// What such a thickness lets through: straight on, and scattered down
vec2 higherShade (float slant, float rise) {
  float straight = exp(-CLOUD_TURNS * slant);
  float thick = slant * max(rise, 0.02);
  return vec2(straight, thick < 0.005 ? 0.0 : max(1.0 - cloudBack(thick, max(rise, 0.02)) - straight, 0.0));
}
// The share of the sunlight that reaches place, a unit of the world, high kilometres up, with the sun toward sun: straight
// from it, and scattered down by the higher layer
vec2 cloudShade (vec3 place, float high, vec3 sun) {
  float steep;
  vec3 level = towardSun(place, sun, steep);
  if (steep < -0.12) return vec2(0.0);
  float rise = dot(place, sun);
  vec2 through = higherShade(higherSlant(place, high, 0.0, level, steep), rise);
  vec2 low = lowerShade(place, high, 0.0, level, steep, rise);
  return vec2(through.x * low.x, through.y * low.x + (through.x + through.y) * low.y);
}
`
