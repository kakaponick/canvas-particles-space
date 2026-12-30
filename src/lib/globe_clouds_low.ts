// The clouds of a film's globe as a ray of the picture goes through them (globe_clouds.ts): the lower layer's heaps and the higher
// layer's veil, both a volume with no surface anywhere.
//
// - The ray comes down to the lower layer in strides as long as the field lets it (the ceiling of globe_clouds_lay.ts, then the heaps'
//   own tops), and through it in steps of about a pixel, where it gathers light and is dimmed by what stands at each place: the
//   heap's thickness spread over its height, thinning out toward its top, whose place the noise moves in all three directions.
// - What a place sends on is told by three thicknesses round it (`cloudGlows`, globe_clouds_light.ts): toward the sun, followed step
//   by step while it is near (SUN_STEPS) and read from the shadow map past that; to the nearest open side, up or back along the ray;
//   and of the whole heap. Over a level cloud these are the slab's own, and the light the ray brings out is the slab's; on the side
//   of a heap that looks at the sun they are a slab's that stands upright.
import { SHADE_NEAR } from './globe_clouds_shade'

// At `fine` 1, and as many times more as it says. The first is where a ray is given up, not what one takes: it ends in the cloud it
// meets or on the ground. One that skims the tops near the horizon goes on over them for a hundred kilometres; given up on its way (at
// 64) it leaves the ground bare in the middle of a cloud, a dark speck a pixel wide
const DOWN_STEPS = 256
const SUN_STEPS = 6
export const FINE_MOST = 8

export const MEET_GLSL = `
// The highest the clouds reach, km
const float CLOUDS_HIGH = 14.0;
// How far the steps toward the sun reach at the least, km
const float SUN_REACH = 4.0;
// The tangent of two degrees
const float SUN_LOW = 0.035;
// The piece of what lies under a cloud whose light it mixes, km: twice the height of a cloud of ice
const float ASIDE_KM = 20.0;
// The light thrown many times goes aside in a cloud, by its depth over the root of the throws it takes to turn (Marshak and others 1995): two
// kilometres in an ice cloud two kilometres deep, two hundred metres in a sheet of water. A place is lit by the cloud's shape smoothed over
// this share of it. Taken as a simplification by the operator's standing word of 09.12.2026 on 26.12.2026: one width for all the light, the few throws
// that stay near and the many that go far left out; at a sun 2 degrees up it keeps the contrast of a mass of ice within a quarter of the photograph's
// (ISS064-E-2941) from a hundred and fifty metres to ten kilometres, and it stops holding for a heap narrower than the light goes, whose shade it leaves too
// dark. Nature's is the light followed from droplet to droplet, hundreds of throws a pixel
const float ASIDE_SHARE = 0.2;
uniform float u_cloudFine;      // how finely the clouds are gone through: 1 as the live page does
uniform sampler2D u_cloudCeil;  // how high the clouds reach round a place, km

// The sunlight's thickness of cloud before a place, by the steps near it
float sunward (vec3 p, vec3 sun, float wide) {
  float before = 0.0;
  // As far whatever the steps' number: each a share longer than the one before
  float many = ceil(${SUN_STEPS}.0 * u_cloudFine);
  float grows = pow(1.8, ${SUN_STEPS}.0 / many);
  float next = (0.1 + 0.3 * wide) * (grows - 1.0) / 0.8;
  float far = 0.0;
  for (int i = 0; i < int(many); i++) {
    vec3 q = p + sun * (far + 0.5 * next);
    float r = length(q);
    float high = r - GROUND;
    before += heapAt(q, q / r, high, max(wide, 0.4 * next)).holds * next;
    far += next;
    next *= grows;
  }
  return before;
}

struct Low {
  mat2x4 light;  // toward the camera, for a unit of sunlight, as a matte surface's times pi
  float left_;   // the share of what lies behind that is seen through
  float aside;   // the share of the light from under the clouds that comes up through them scattered
  float high;    // where most of it comes from, km
  mat2x4 beyond; // the light of what the ray meets past its lowest place, where it climbs again behind the Earth's edge; not in light
  float open;    // and the share it had left at that place
};
// What a ray meets that comes down from from, km from the world's middle, along -toward. slim is a pixel there, km
Low heapsOn (vec3 from, vec3 toward, vec3 sun, float slim) {
  Low low = Low(mat2x4(0.0), 1.0, 0.0, 0.0, mat2x4(0.0), -1.0);
  float on = 0.0;
  float gone = 0.0;      // the thickness the ray has gone through
  float weigh = 0.0;
  float held = 0.0;      // the thickness of a kilometre at the place before, how far back it lies, what stood toward the sun there
  float back = 0.0;
  float before = 0.0;
  float overBefore = 0.0; // what stood over that place
  bool lit = false;
  bool lower = false;
  float open = 1.0;
  bool above = false;    // whether that place lay over its heap
  float passed = -1.0;   // how far the ray had come when it last went back to a heap's top
  float longest = 10.0;  // the next stride, after one that came down inside a cloud
  float slant = 0.0;     // the higher layer's thickness toward the sun past the steps near by
  vec2 veil = vec2(1.0, 0.0);
  mat2x4 falls = mat2x4(0.0), sky = mat2x4(0.0), fed = mat2x4(0.0);
  float under = 0.0;     // the share of the light on the lower layer that it throws up at the higher one, and in fed that light
  float turn = -dot(sun, toward);
  float least = max(0.6 * slim, 0.07) / u_cloudFine;
  int most = int(${DOWN_STEPS}.0 * u_cloudFine);
  for (int i = 0; i < most; i++) {
    vec3 p = from - toward * on;
    float r = length(p);
    vec3 up = p / r;
    float high = r - GROUND;
    float rise = dot(up, toward);
    if (high < 0.1 || (rise < 0.0 && high > CLOUDS_HIGH) || low.left_ < 0.015) break;
    if (rise < 0.0 && low.open < 0.0) low.open = low.left_;
    float ceil_ = textureLod(u_cloudCeil, cloudPlace(up), 0.0).r;
    if (high > ceil_ + 0.02 && rise > 0.0) {
      // Down to where the first of them may stand, no farther than the ceiling read here holds
      on += min((high - ceil_) / max(rise, 0.02), 10.0);
      held = 0.0;
      above = true;
      continue;
    }
    Heap heap = heapAt(p, up, high, slim);
    // One that came down under a heap from over it passed all of it, a heap shallower far off than the least stride goes down: back to its top and
    // through it by tenths as far as it had come, or the shaded ground would stand in a field of clouds as dark specks
    if (above && high < heap.foot && heap.thick > 0.005 && on > passed) {
      passed = on;
      on -= (heap.top - high) / max(rise, 0.02);
      longest = 0.1 * (heap.top - heap.foot) / max(rise, 0.02);
      back = 0.0;
      above = false;
      continue;
    }
    // A stride that ends inside a cloud passed its edge: back to a quarter of it, or what lies deep would be lit as the edge is
    if (held == 0.0 && heap.holds > 0.0 && back > 2.0 * least) {
      on -= 0.75 * back;
      back *= 0.25;
      longest = back;
      continue;
    }
    float thick = 0.5 * (held + heap.holds) * back;
    if (thick > 0.0005) {
      float sunRise = dot(up, sun);
      if (!lit || (high < LAYERS_PART) != lower) {
        lit = true;
        lower = high < LAYERS_PART;
        float steep;
        vec3 level = towardSun(up, sun, steep);
        open = lower ? lowerShade(up, high, ${SHADE_NEAR}.0 * u_cloudGrid.z, level, steep, sunRise).x : 1.0;
        // Through the higher layer the ray goes on to its end: past the steps near by, or for a veil over all of it
        // The layer hides its own tops from a sun nearer the horizon than SUN_LOW less and less: there who sees it over whom is told by tens of
        // metres of their height, finer than the maps hold, and the last light would lie on the clouds in the maps' own contour lines
        slant = higherSlant(up, high, lower ? 0.0 : SUN_REACH, level, steep) * (lower ? 1.0 : smoothstep(0.0, SUN_LOW, steep));
        veil = lower ? higherShade(slant, sunRise) : vec2(1.0, 0.0);
        if (lower) slant = 0.0;
        falls = sunLeft(high, sunRise);
        sky = skyOn(high, sunRise) + falls * (veil.y * max(sunRise, 0.0));
        float even = max(sunRise, 0.03);
        vec4 below = cloudLaid(cloudPlace(up), 0.0, ASIDE_KM);
        under = lower ? 0.0 : cloudBack(exp(below.z) - 1.0, even);
        fed = lower ? mat2x4(0.0) : skyOn(below.x, sunRise) + falls * (max(sunRise, 0.0) * (1.0 - cloudBack(heap.thick, even)));
        before = -1.0;
      }
      // What stands toward the sun here, and at the place before where it was not asked. Light goes farther in a veil than the veil is
      // uneven: it is lit as if it lay level there
      float level_ = heap.over / max(sunRise, 0.03);
      float wide = ASIDE_SHARE * max(heap.top - heap.foot, 0.05) / sqrt(max((1.0 - CLOUD_ONWARD) * heap.thick, 0.25));
      vec3 q = p;
      // As deep under the smoothed top as the place is under its own, or a crest would stand over the smoothed cloud in the open sun
      if (wide > slim && heap.drawn < 0.98) q += up * clamp(heapAt(p, up, high, wide).top - heap.top, -2.0, 2.0);
      wide = max(wide, slim);
      float here = slant + (heap.drawn > 0.98 ? level_ : mix(sunward(q, sun, wide), level_, heap.drawn));
      if (before < 0.0 || held == 0.0) before = heap.drawn > 0.98 ? slant : slant + (1.0 - heap.drawn) * sunward(q + toward * back, sun, wide);
      // Both ends of the step weigh alike here and toward the sun: at a low glance a step goes far deeper along the ray than down
      float near = min(0.5 * ((held == 0.0 ? 0.0 : overBefore) + heap.over), gone + 0.5 * thick);
      float dims = exp(-CLOUD_TURNS * thick);
      float share = low.left_ * (1.0 - dims);
      mat2x4 sends = falls * (share * open * veil.x * cloudGlows(near, 0.5 * (before + here), cloudLeft(thick, before, here), max(heap.thick, 0.02), max(rise, 0.25), turn, sunRise))
        + sky * (share * cloudGlowsSky(near, max(heap.thick, 0.02), max(rise, 0.25)));
      // What the droplets turn aside of the light from below goes on: the lower layer's here, the ground's by the one who asks
      float aside = share * cloudAside(max(heap.thick, 0.02), max(rise, 0.1));
      sends += fed * (aside * under);
      if (rise < 0.0) low.beyond += sends;
      else low.light += sends;
      low.aside += aside * (1.0 - under);
      low.high += share * high;
      weigh += share;
      low.left_ *= dims;
      gone += thick;
      before = here;
    }
    overBefore = heap.over;
    held = heap.holds;
    // On through the cloud by a pixel or so; over it as far as the field lets, under it far down or to the ground
    float gap = high - heap.top;
    above = gap > 0.0;
    if (gap <= 0.0 && high >= heap.foot) {
      back = min(least * (1.0 + 0.25 * gone), 0.6 / u_cloudFine);
      // Through a veil, which is even over its height, as far as it stays as thick: near the Earth's edge the ray is in it for hundreds of kilometres
      // and to its end, no farther: a stride past it counts the last of the veil by half, in a bright line along the edge where the strides are one fewer
      if (heap.drawn > 0.98) back = max(back, min(min(0.2 * (heap.top - heap.foot), rise > 0.0 ? high - heap.foot : heap.top - high) / max(abs(rise), 0.01), 0.5 / max(heap.holds, 0.05)));
    }
    else if (high < heap.foot) back = max((high > LAYERS_PART ? high - LAYERS_PART + 0.01 : 0.35 * high) / max(rise, 0.05), least);
    else back = max(gap / (max(rise, 0.0) + (gap > 1.5 ? 0.25 : 0.55)), least);
    back = min(back, longest);
    if (on + back >= passed) longest *= 2.0;
    on += back;
  }
  low.high = weigh > 0.0 ? low.high / weigh : 0.0;
  if (low.open < 0.0) low.open = low.left_;
  return low;
}
`
