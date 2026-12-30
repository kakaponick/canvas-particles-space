// How a film's globe (film_globe.ts) is drawn: a ray to a pixel, what it meets, and the picture a camera makes of the light. The
// air is air_light.ts's, the rays globe_view.ts's, the clouds globe_clouds.ts's and the sea globe_sea.ts's; here they are laid
// one behind another.
import { AIR_GLSL } from './air_light'
import { CLOUDS_GLSL } from './globe_clouds'
import { PHOTO_GLSL } from './globe_photo'
import { SEA_GLSL } from './globe_sea'
import { RAY_GLSL } from './globe_view'

export const PASS_VERTEX = `#version 300 es
in vec2 a_corner;
void main () { gl_Position = vec4(a_corner, 0.0, 1.0); }`

// The light's bands on the screen
const SHOWN = `
uniform mat2x4 u_seen[3]; // how much of the screen's red, green and blue each band of the light is
vec3 shown (mat2x4 bands) {
  return vec3(dot(u_seen[0][0], bands[0]) + dot(u_seen[0][1], bands[1]), dot(u_seen[1][0], bands[0]) + dot(u_seen[1][1], bands[1]),
    dot(u_seen[2][0], bands[0]) + dot(u_seen[2][1], bands[1]));
}`

// Beside the piece of the frame drawn, the light of the air over black ground straight below, the Sun behind the camera, for a unit
// of the light that falls on the ground there
export const GLOBE_VERTEX = `#version 300 es
precision highp float;
precision highp sampler2D; // as the fragment's: a card's own GL links no two that differ
${AIR_GLSL}${SHOWN}
in vec2 a_corner;
uniform vec4 u_window;   // the piece of the frame drawn, in rayAt's measure, y up: half its sides, then its own middle
uniform vec3 u_print;    // the contrast, how many times the noon veil is taken off, and the power of a colour over its own brightness
out vec2 v_at;
flat out vec3 v_veil;
void main () {
  v_at = a_corner * u_window.xy + u_window.zw;
  v_veil = vec3(0.0);
  if (u_print.y > 0.0) {
    mat2x4 through;
    v_veil = max(shown(airOver(0.0, vec2(0.0, 1.0), vec3(0.0, 0.0, 1.0), 0.0, through)) * PI, 0.0) * u_print.y / dot(shown(sunLeft(0.0, 1.0) + skyOn(0.0, 1.0)), vec3(1.0 / 3.0));
  }
  gl_Position = vec4(a_corner, 0.0, 1.0);
}`

export const GLOBE_FRAGMENT = `#version 300 es
precision highp float;
precision highp int; // whole numbers of 16 bits unless told, in which the wind's noise is one number everywhere
precision highp sampler2D;
${AIR_GLSL}${SHOWN}${RAY_GLSL}
uniform mat3 u_turn;     // a direction seen from the camera (x right, y up, z toward it) as one on the world (z north)
uniform vec3 u_light;    // the sun's direction, seen from the camera
${CLOUDS_GLSL}${SEA_GLSL}
uniform sampler2D u_map;
uniform sampler2D u_lights; // what gives light of its own by night, where u_lit is 1
uniform float u_lit;
${PHOTO_GLSL}uniform highp sampler2DArray u_near; // the finer maps of pieces of the world, the second over the first, and in alpha how much of a place is water
uniform vec4 u_nearBox[2];  // those pieces on the whole map, their corners' u and v
uniform vec2 u_nearWet;     // 1 for a piece that tells its water
uniform vec3 u_print;
uniform vec4 u_camera;     // what its white balance multiplies red, green and blue by, and the power of the cosine off the lens's axis its light falls by
in vec2 v_at;
flat in vec3 v_veil;
out vec4 outColor;

// The air's blue at sunset and its last red are purer than a screen's own colours, and so hold less than nothing of one of them. It is brought in softly:
// from a twentieth of the brightest on, a colour nears nothing and never comes to it, or where it is cut off a flat band would stand with hard edges
vec3 held (vec3 light) {
  float most = max(light.r, max(light.g, light.b));
  if (most <= 0.0) return vec3(0.0);
  vec3 past = max(0.05 - light / most, 0.0);
  return max(light, most * 0.0025 / (0.05 + past));
}

// The light as the picture holds it, where the ground under an open sky gets \`falls\` of light: its black set on the veil a dark sea would wear
// there, white left white; as a photograph of the place has it (\`told\`); as the lens lets it through and the camera's white balance has it; exposed; its shadows and lights parted over middle grey, 18 hundredths, by how bright a place is, or a
// low sun's faint gold on a cloud would be printed as orange; its colour as far from grey as the print holds it; what is over half of white rolled off toward it, as
// film and a camera do, so a bright cloud keeps its shape; and for a screen
vec3 developed (vec3 light, float falls, vec3 told) {
  vec3 veil = min(v_veil * falls, 0.9);
  vec3 lens = u_camera.rgb * (u_camera.w > 0.0 ? pow(1.0 + dot(v_at, v_at), -0.5 * u_camera.w) : 1.0);
  // Where the veil is all there is, high over the Earth's edge, a tenth stays: with none of its red and green the last of the air would end in a violet line
  vec3 print = max(light - veil, 0.1 * light) / (1.0 - veil) * told * lens * u_look.w;
  float bright = max(dot(print, vec3(0.2126, 0.7152, 0.0722)), 1e-6);
  print = 0.18 * pow(bright / 0.18, u_print.x) * pow(max(print, 1e-7) / bright, vec3(u_print.z));
  return pow(mix(print, 1.0 - 0.5 * exp(1.0 - 2.0 * print), step(0.5, print)), vec3(1.0 / 2.2));
}

// The ground's picture at a place of the whole map, a pixel's steps there along the frame and down it; and in \`wet\` the water the
// finer maps tell there, with how much of the place they tell it for
vec3 paintedAt (vec2 place, vec2 alongX, vec2 alongY, out vec2 wet) {
  vec3 painted = textureGrad(u_map, place, alongX, alongY).rgb;
  wet = vec2(0.0);
  // Each finer map gives way to what lies under it over a thirtieth of its side
  for (int i = 0; i < 2; i++) {
    vec2 across = u_nearBox[i].zw - u_nearBox[i].xy;
    if (across.x <= 0.0) break;
    vec2 at = (place - u_nearBox[i].xy) / across;
    vec2 edge = min(at, 1.0 - at);
    float share = smoothstep(0.0, 0.033, min(edge.x, edge.y));
    if (share <= 0.0) continue;
    vec4 finer = textureGrad(u_near, vec3(at, float(i)), alongX / across, alongY / across);
    painted = mix(painted, finer.rgb, share);
    wet = mix(wet, vec2(finer.a, 1.0), share * u_nearWet[i]);
  }
  return painted;
}

void main () {
  Ray ray = rayAt(v_at);
  float off = ray.near - GROUND;
  // The ball's edge, smoothed over a pixel
  float inside = 1.0 - smoothstep(-0.5 * ray.wide, 0.5 * ray.wide, off);
  vec3 normal = normalize(meets(ray, min(ray.near, GROUND), 0.0));
  vec3 onWorld = u_turn * normal;
  float east = atan(onWorld.y, onWorld.x);
  float north = atan(onWorld.z, length(onWorld.xy));
  // Read across the map's seam at 180 degrees without a line of its smallest level: the longitude's steps
  // are taken from whichever of two readings does not jump there
  float u = east / (2.0 * PI) + 0.5;
  float shifted = fract(u + 0.5);
  float v = 0.5 - north / PI;
  vec2 alongX = vec2(dFdx(u), dFdx(v));
  vec2 alongY = vec2(dFdy(u), dFdy(v));
  vec2 shiftedX = vec2(dFdx(shifted), dFdx(v));
  vec2 shiftedY = vec2(dFdy(shifted), dFdy(v));
  if (abs(shiftedX.x) + abs(shiftedY.x) < abs(alongX.x) + abs(alongY.x)) {
    alongX = shiftedX;
    alongY = shiftedY;
  }
  // Read as if a pixel were 0.8 of itself: the card's blend of a picture's levels blurs more than a pixel does. Against four rays a
  // pixel, Sinai from the station's height is nearest so (off by 2.97 levels of 255; 3.06 read at 1, 3.11 at 0.65), its finest
  // contrast the same within a hundredth
  vec2 finerWet;
  vec3 ground = pow(paintedAt(vec2(u, v), alongX * 0.8, alongY * 0.8, finerWet), vec3(2.2));
  float sun = dot(normal, u_light);
  // The lights of its night: a night map paints the ground a dark blue under them, so only what is lit warm or
  // white in it shines. They come on through the dusk, from the sun on the horizon to 12 degrees under it, the end
  // of nautical twilight
  vec3 lamps = vec3(0.0);
  if (u_lit > 0.5) {
    lamps = textureGrad(u_lights, vec2(u, v), alongX, alongY).rgb;
    lamps = pow(lamps, vec3(2.2)) * smoothstep(0.12, 0.6, lamps.r) * (1.0 - smoothstep(-0.208, 0.0, sun));
  }
  if (u_look.y < 0.5) {
    // The sun lights the ground as a matte surface does, the night keeps a share of it
    vec3 bare = ground * (u_look.x + (1.0 - u_look.x) * max(sun, 0.0));
    outColor = vec4(max(developed(bare, 0.0, vec3(1.0)), pow(min(lamps, 1.0), vec3(1.0 / 2.2))) * inside, inside);
    return;
  }
  if (off > HIGH + ray.wide) {
    outColor = vec4(0.0);
    return;
  }
  // The air changes over a kilometre or two at the edge, less than a pixel of a small globe: there a pixel is the mean of
  // several rays side by side, those that meet the ground and those that pass over it
  int rays = off > -2.0 * ray.wide ? int(clamp(ceil(ray.wide / 1.5), 1.0, 12.0)) : 1;
  mat2x4 direct = sunLeft(0.0, sun) * max(sun, 0.0);
  mat2x4 sky = skyOn(0.0, sun);
  // The print's black is one for the whole picture: a cloud's shadow has the veil of the sunlit air over it as the ground beside it has
  float open = max(dot(shown(direct + sky), vec3(1.0 / 3.0)), 0.0);
  vec2 shade = vec2(1.0, 0.0);
  if (cloudy()) {
    shade = cloudShade(onWorld, 0.0, u_turn * u_light);
    sky += direct * shade.y;
    direct *= shade.x;
  }
  mat2x4 falls = direct + sky;
  mat2x4 sent = mat2x4(0.0);
  vec2 wet = u_waterBox.zw - u_waterBox.xy;
  if (u_wind > 0.0 && wet.x > 0.0 && off < 0.0) {
    vec2 at = (vec2(u, v) - u_waterBox.xy) / wet;
    vec2 water = at == clamp(at, 0.0, 1.0) ? textureGrad(u_water, at, alongX / wet, alongY / wet).rg : vec2(0.0);
    water.x = water.x * (1.0 - finerWet.y) + finerWet.x;
    if (water.x > 0.0) {
      // A pixel holds the more of the sea the lower it is looked at
      float wide = ray.wide / max(dot(normal, ray.toward), 0.02);
      sent = seaSends(normal, ray.toward, u_light, direct, sky, gusty(onWorld, u_wind * water.y, wide)) * water.x;
    }
  }
  // The sun as the ray's own plane holds it: to its side and along it
  vec3 sunOn = vec3(dot(u_light, ray.side), 0.0, dot(u_light, ray.toward));
  vec3 light = vec3(0.0);
  vec3 glows = vec3(0.0);
  float hidden = 0.0;
  float stands = 0.0; // how high over the ground most of the light comes from, km
  for (int i = 0; i < rays; i++) {
    float near = max(ray.near + ((float(i) + 0.5) / float(rays) - 0.5) * ray.wide, 0.0);
    mat2x4 through;
    if (cloudy()) {
      Clouds clouds = cloudsOver(v_at, ray, near, u_light, sunOn);
      if (clouds.high < HIGH) {
        // The clouds and the air before them, and through what they leave the ground under its last kilometres of air, or past the
        // edge all that a clear sky would show behind them
        vec3 behind = vec3(0.0);
        through = clouds.through;
        // The air under the clouds has the light they let down to the ground
        float under = PI * min(shade.x + shade.y, 1.0);
        if (clouds.left_ + clouds.aside > 0.004 && near < GROUND) {
          behind = shown(airBetween(near, vec2(1.0, 0.0), sunOn, clouds.high, 0.0, 1.0, through)) * under + shown(each(sent, through));
          vec3 fallen = max(shown(each(falls, through)) + u_look.x * clamp(shown(through), 0.0, 1.0), 0.0);
          // Straight through the clouds the ground is seen as it is, scattered in them as the mean of what lies round there
          vec2 round_;
          vec3 mean = paintedAt(vec2(u, v), vec2(ASIDE_KM / (2.0 * PI * GROUND * max(cos(north), 0.05)), 0.0), vec2(0.0, ASIDE_KM / (PI * GROUND)), round_);
          light += max(behind + pow(mean, vec3(2.2)) * fallen, 0.0) * clouds.aside;
          behind += ground * fallen;
          glows += lamps * clamp(shown(through), 0.0, 1.0) * clouds.left_;
        } else if (clouds.left_ + clouds.aside > 0.004) {
          through = mat2x4(vec4(1.0), vec4(1.0));
          vec3 before = shown(airBetween(near, vec2(1.0, 0.0), sunOn, HIGH, clouds.high, 1.0, through));
          behind = (shown(airOver(near, vec2(1.0, 0.0), sunOn, 0.0, through)) - before) * under;
          light += behind * clouds.aside;
        }
        light += shown(clouds.light) + behind * clouds.left_;
        hidden += near < GROUND ? 1.0 : 1.0 - clouds.left_;
        stands += clouds.high * (1.0 - clouds.left_);
        continue;
      }
    }
    // A matte surface of all the light's colours sends back what falls on it over pi, so the air's light goes times pi beside it
    vec3 seen = shown(airOver(near, vec2(1.0, 0.0), sunOn, 0.0, through)) * PI;
    vec3 clear = clamp(shown(through), 0.0, 1.0);
    float cover = 1.0;
    if (near < GROUND) {
      seen += ground * max(shown(each(falls, through)) + u_look.x * clear, 0.0) + shown(each(sent, through));
      glows += lamps * clear;
    } else {
      cover = 1.0 - pow(dot(clear, vec3(1.0 / 3.0)), 1.0 / 2.2);
    }
    light += seen;
    hidden += cover;
  }
  stands /= float(rays);
  vec3 spot = meets(ray, min(ray.near, HIGH + GROUND), stands);
  vec3 told = photoTells(u_turn * spot, u_turn * ray.side, u_turn * ray.toward, ray.near, u_turn * u_light, ray.wide * max(ray.back - dot(spot, ray.toward), 0.0) / ray.back);
  vec3 color = max(developed(held(light / float(rays)), open, told), pow(min(glows / float(rays), 1.0), vec3(1.0 / 2.2)));
  // The air's light goes to nothing over many pixels, in steps an eye sees on a dark sky: each is broken by half of itself
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  color = max(color + step(0.002, color) * grain / 255.0, 0.0);
  float cover = max(hidden / float(rays), max(color.r, max(color.g, color.b)));
  outColor = vec4(color, min(cover, 1.0));
}`
