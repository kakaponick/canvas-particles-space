// The clouds of a film's globe (film_globe.ts) as they stand over the ground, in a volume: what they hide, throw back and shade.
//
// They are read from a box of the world: how thick each is to light and how high its top stands, as satellites measure them.
// The globe's shader asks two things of them (globe_shader.ts):
// - `cloudShade`: the sunlight that reaches a place through the clouds over it, straight and scattered (globe_clouds_shade.ts);
// - `cloudsOver`: the light of all a ray of the picture meets on its way down before the ground, clouds and the air between them.
// Its parts: the light a cloud throws back (globe_clouds_light.ts), what stands over a place (globe_clouds_field.ts) by the maps and
// the noise under them (globe_clouds_noise.ts), and how a ray meets it (globe_clouds_low.ts). globe_clouds_lay.ts lays their maps.
import { FIELD_GLSL } from './globe_clouds_field'
import { CLOUD_LIGHT_GLSL } from './globe_clouds_light'
import { MEET_GLSL } from './globe_clouds_low'
import { SHADE_GLSL } from './globe_clouds_shade'

/** The clouds over a piece of the world: how thick they are to light, how high they stand, and the piece's sides, degrees:
 *  west, south, east, north. A column stands in two layers, one under LAYERS_PART and one over it. Both pictures are laid as a map
 *  is, north up:
 *  - `picture`: red the optical thickness t as ln(1 + t) / ln(1 + CLOUD_THICKEST); green the share of it that stands in the higher
 *    layer; blue how far the top of the layer with the more of it stands over that layer's even top, d: 127 (1 + the root of
 *    |d| / CLOUD_LIFT, with d's sign), 127 for none;
 *  - `heights`: red the higher layer's even top, green its foot, blue the lower one's even top, shares of CLOUD_KM, each going on
 *    smoothly where its layer has no cloud
 *  `detail` is how strong their shape under the picture's own pixel is, 1 nature's, and `fine` how finely a ray goes through them */
export interface GlobeClouds {
  picture: ImageBitmap
  heights: ImageBitmap
  box: readonly [number, number, number, number]
  detail: number
  fine: number
}

// Pieces of the air followed over the clouds, and between a layer of them and the next
const AIR_OVER = 16
const AIR_BETWEEN = 7

export const CLOUDS_GLSL = `${FIELD_GLSL}${CLOUD_LIGHT_GLSL}${SHADE_GLSL}${MEET_GLSL}
// The air a ray that passes near the middle goes down through, from the height from to to, km: the light it gathers there, what
// it had let through before in through, which it dims. way is 1 on its way down, and -1 where it climbs again past its lowest place
mat2x4 airBetween (float near, vec2 side, vec3 sun, float from, float to, float way, inout mat2x4 through) {
  mat2x4 light = mat2x4(0.0);
  bool over = from >= HIGH;
  int pieces = over ? ${AIR_OVER} : ${AIR_BETWEEN};
  float thrownA = moleculesThrow(-sun.z);
  float thrownD = aerosolThrows(-sun.z);
  float before = sqrt(max((GROUND + from - near) * (GROUND + from + near), 0.0));
  float last = sqrt(max((GROUND + to - near) * (GROUND + to + near), 0.0));
  float first = before;
  for (int i = 0; i < pieces; i++) {
    float t = float(i + 1) / float(pieces);
    float high = to + (from - to) * (1.0 - t) * (1.0 - t);
    float after = over ? sqrt(max((GROUND + high - near) * (GROUND + high + near), 0.0)) : mix(first, last, t);
    float z = 0.5 * (before + after);
    float stride = abs(before - after);
    before = after;
    float r = sqrt(near * near + z * z);
    float h = max(((near - GROUND) * (near + GROUND) + z * z) / (r + GROUND), 0.0);
    float up = (near * dot(side, sun.xy) + way * z * sun.z) / r;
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

struct Clouds {
  mat2x4 light;    // toward the camera, for a unit of sunlight, as a matte surface's times pi: the clouds' and the air's before them
  mat2x4 through;  // the air's share of what comes from the height high, that the ray has left
  float left_;     // the clouds' share of it
  float aside;     // the share of the light from under the clouds that they send up scattered, beside what they let straight through
  float high;      // the height the ray is followed down to, km: HIGH where it meets no cloud
};
// All a ray meets before the ground but the air under the last cloud. sun is the sun along the camera's directions and sunOn as
// the ray's own plane holds it; near how near the middle the ray passes, km, and at its place on the frame, whose pixel is gone
// through by several rays where the clouds are gone through finely
Clouds cloudsOver (vec2 at, Ray ray, float near, vec3 sun, vec3 sunOn) {
  Clouds met = Clouds(mat2x4(0.0), mat2x4(vec4(1.0), vec4(1.0)), 1.0, 0.0, HIGH);
  if (near > GROUND + CLOUDS_HIGH) return met;
  vec3 sunward_ = u_turn * sun;
  float side = u_cloudFine < 1.5 ? 1.0 : (u_cloudFine < 3.5 ? 2.0 : 3.0);
  Low low = Low(mat2x4(0.0), 0.0, 0.0, 0.0, mat2x4(0.0), 0.0);
  float weigh = 0.0;
  for (int i = 0; i < int(side * side); i++) {
    // A turned grid, so no two rays share a line or a column
    vec2 cell = (vec2(float(i % int(side)), float(i / int(side))) + 0.5) / side - 0.5;
    Ray one = ray;
    if (side > 1.0) one = rayAt(at + 2.0 * u_look.z * (mat2(0.894, 0.447, -0.447, 0.894) * cell));
    vec3 from = u_turn * meets(one, side > 1.0 ? one.near : near, CLOUDS_HIGH);
    vec3 toward = u_turn * one.toward;
    float wide = one.wide * max(one.back - dot(from, toward), 0.0) / one.back;
    Low each_ = heapsOn(from, toward, sunward_, 1.3 / side * wide / sqrt(max(dot(normalize(from), toward), 0.04)));
    low.light += each_.light / (side * side);
    low.left_ += each_.left_ / (side * side);
    low.beyond += each_.beyond / (side * side);
    low.open += each_.open / (side * side);
    low.aside += each_.aside / (side * side);
    low.high += each_.high * (1.0 - each_.left_);
    weigh += 1.0 - each_.left_;
  }
  low.high /= max(weigh, 1e-4);
  if (low.left_ > 0.996) return met;
  met.high = clamp(low.high, 0.02, CLOUDS_HIGH);
  met.light = airBetween(near, vec2(1.0, 0.0), sunOn, HIGH, met.high, 1.0, met.through) * PI;
  met.light += each(low.light, met.through);
  if (low.open - low.left_ > 0.002) {
    // What stands behind the Earth's edge is seen through all the air of the ray's lowest place, down to it and up again
    mat2x4 through = met.through;
    mat2x4 air = airBetween(near, vec2(1.0, 0.0), sunOn, met.high, 0.0, 1.0, through);
    air += airBetween(near, vec2(1.0, 0.0), sunOn, 0.0, met.high, -1.0, through);
    met.light += each(low.beyond, through) + air * (PI * (low.open - low.left_));
  }
  met.left_ = low.left_;
  met.aside = low.aside;
  return met;
}
`
